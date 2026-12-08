import { computed, ref } from 'vue'
import type { Router } from 'vue-router'
import { huoQuFuPan, 复盘状态, type 复盘批注项, type 复盘句点评项, type 复盘响应, type 复盘段项 } from '@/api/聊天'
import { huoQuFanYi } from '@/config/翻译表'
import type { 消息 } from '@/types/类型定义'

export interface PiZhuXiang {
  xu_hao: number
  nei_rong: string
  qing_gan?: string
}

export interface ZongJieFenKuai {
  biaoTi: string
  neiRong: string
  jingGao: boolean
  jieJu: boolean
}

export type FuPanDengDaiZhuangTai = 'guanBi' | 'jianCha' | 'shengCheng'

interface Use复盘依赖 {
  luYou: Pick<Router, 'push'>
  huoQuXiaoXiLieBiao: () => 消息[]
  qingKongZhuangTai: () => void
}

const FuPanChongShiHaoMiao = 3000
const FuPanZuiDaDengDaiHaoMiao = 15 * 1000

export function use复盘(yiLai: Use复盘依赖) {
  const fuPanMoShi = ref(false)
  const fuPanZongJie = ref<string | null>(null)
  const fuPanDengDaiZhuangTai = ref<FuPanDengDaiZhuangTai>('guanBi')
  const fuPanWuLiaoTianJiLu = ref(false)
  const fuPanDangAnId = ref<string | null>(null)
  const fuPanDuiXiangLeiXing = ref<string | null>(null)
  const fuPanXingGe = ref<string | null>(null)
  const fuPanDuan = ref<复盘段项[]>([])
  const fuPanJuPiZhu = ref<复盘句点评项[]>([])
  const fuPanZongDuanShu = ref(0)
  const fuPanYouGengDuo = ref(false)
  let fuPanQingQiuId = 0

  function huoQuQingGanLeiXing(qingGan?: string): 'positive' | 'negative' | 'neutral' {
    if (!qingGan) return 'neutral'
    const zhi = qingGan.trim().toLowerCase()
    if (zhi === 'positive' || zhi === '积极') return 'positive'
    if (zhi === 'negative' || zhi === '消极') return 'negative'
    return 'neutral'
  }

  const juPiZhuMap = computed<Map<string, PiZhuXiang>>(() => {
    const biao = new Map<string, PiZhuXiang>()
    for (const xiang of fuPanJuPiZhu.value) {
      if (!xiang.xiao_xi_id || !xiang.ping_lun.trim()) continue
      biao.set(xiang.xiao_xi_id, {
        xu_hao: 0,
        nei_rong: xiang.ping_lun,
        ...(xiang.qing_gan ? { qing_gan: xiang.qing_gan } : {}),
      })
    }
    return biao
  })

  const duanPiZhuMap = computed<Map<string, PiZhuXiang>>(() => {
    const biao = new Map<string, PiZhuXiang>()
    const keJian = new Set(yiLai.huoQuXiaoXiLieBiao().map((xiaoXi) => xiaoXi.id))
    const zhuangRu = (xiang: 复盘批注项): void => {
      const keJianIds = (xiang.xiao_xi_ids ?? []).filter((id) => keJian.has(id))
      const mao = keJianIds.at(-1)
      if (!mao || biao.has(mao)) return
      biao.set(mao, {
        xu_hao: xiang.xu_hao,
        nei_rong: xiang.ping_lun,
        ...(xiang.qing_gan ? { qing_gan: xiang.qing_gan } : {}),
      })
    }
    for (const duan of fuPanDuan.value) {
      if (duan.pi_zhu) zhuangRu(duan.pi_zhu)
    }
    return biao
  })

  function huoQuJuPiZhu(xiaoXiId: string): PiZhuXiang | null {
    return juPiZhuMap.value.get(xiaoXiId) ?? null
  }

  function huoQuDuanPiZhu(xiaoXiId: string): PiZhuXiang | null {
    return duanPiZhuMap.value.get(xiaoXiId) ?? null
  }

  const yuanShiZongJieFenKuai = computed<ZongJieFenKuai[] | null>(() => {
    if (!fuPanZongJie.value) return null
    const wenBen = fuPanZongJie.value.trim()
    if (!wenBen) return null

    const ziDuanMingChen = [
      huoQuFanYi('zhanJi', 'jieJuLeiXing'),
      huoQuFanYi('zhanJi', 'jieJuYuanYin'),
      huoQuFanYi('zhanJi', 'duiXiangLeiXing'),
      huoQuFanYi('zhanJi', 'yongHuBiaoXian'),
      huoQuFanYi('zhanJi', 'guanJianZhuanZheDian'),
      huoQuFanYi('zhanJi', 'gaiJinJianYi'),
    ]

    const youZiDuan = ziDuanMingChen.some(
      (ming) => wenBen.includes(ming + '：') || wenBen.includes(ming + ':'),
    )
    if (!youZiDuan) return null

    const hangLie = wenBen
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean)
    const jieGuo: ZongJieFenKuai[] = []
    let dangQianBiaoTi = ''
    let dangQianNeiRong = ''

    function yaRuDangQian(): void {
      if (!dangQianBiaoTi) return
      jieGuo.push({
        biaoTi: dangQianBiaoTi,
        neiRong: dangQianNeiRong.trim(),
        jingGao:
          dangQianBiaoTi === huoQuFanYi('zhanJi', 'duiXiangLeiXing') &&
          dangQianNeiRong.includes(huoQuFanYi('zhanJi', 'zhaXing')),
        jieJu:
          dangQianBiaoTi === huoQuFanYi('zhanJi', 'jieJuLeiXing') ||
          dangQianBiaoTi === huoQuFanYi('zhanJi', 'jieJuYuanYin'),
      })
    }

    for (const hang of hangLie) {
      const piPeiMing = ziDuanMingChen.find(
        (ming) => hang.startsWith(ming + '：') || hang.startsWith(ming + ':'),
      )
      if (piPeiMing) {
        yaRuDangQian()
        dangQianBiaoTi = piPeiMing
        const qianZhui = hang.startsWith(piPeiMing + '：') ? piPeiMing + '：' : piPeiMing + ':'
        dangQianNeiRong = hang.slice(qianZhui.length).trim()
      } else if (dangQianBiaoTi) {
        dangQianNeiRong += '\n' + hang
      }
    }
    yaRuDangQian()

    const yongHuBiaoXianMing = huoQuFanYi('zhanJi', 'yongHuBiaoXian')
    const biaoXianKuai = jieGuo.find((kuai) => kuai.biaoTi === yongHuBiaoXianMing)
    if (biaoXianKuai) {
      const jieJuKuai = jieGuo.find((kuai) => kuai.biaoTi === huoQuFanYi('zhanJi', 'jieJuYuanYin'))
      if (jieJuKuai && biaoXianKuai.neiRong) {
        jieJuKuai.neiRong = `${jieJuKuai.neiRong.replace(/[。；;]\s*$/, '')}；${biaoXianKuai.neiRong}`
      }
      const weiZhi = jieGuo.indexOf(biaoXianKuai)
      jieGuo.splice(weiZhi, 1)
    }

    return jieGuo.length > 0 ? jieGuo : null
  })

  const 结构字段标题 = computed<Map<string, string>>(() => {
    const ji = new Map<string, string>()
    if (fuPanDuiXiangLeiXing.value) {
      ji.set(huoQuFanYi('zhanJi', 'duiXiangLeiXing'), fuPanDuiXiangLeiXing.value)
    }
    if (fuPanXingGe.value) {
      ji.set(huoQuFanYi('guanLiJianKong', 'xingGe'), fuPanXingGe.value)
    }
    return ji
  })

  const fuPanZhaXingTiShi = computed<string>(() => {
    const kuai = (yuanShiZongJieFenKuai.value ?? []).find((xiang) => xiang.jingGao)
    if (!kuai) return ''
    const yiYou = (fuPanDuiXiangLeiXing.value ?? '').trim()
    const sheng = yiYou ? kuai.neiRong.replace(yiYou, '').replace(/^[：:、，,。；;\s—\-]+/, '').trim() : kuai.neiRong
    return sheng.length >= 2 ? kuai.neiRong : ''
  })

  const fuPanZongJieFenKuai = computed<ZongJieFenKuai[] | null>(() => {
    const yuan = yuanShiZongJieFenKuai.value
    if (!yuan) return null
    const yiCaiYong = 结构字段标题.value
    const caiYongZha = Boolean(fuPanZhaXingTiShi.value)
    const sheng = yuan.filter((kuai) => {
      const jieGouZhi = yiCaiYong.get(kuai.biaoTi)?.trim()
      if (jieGouZhi && kuai.neiRong.trim() === jieGouZhi) return false
      if (kuai.jingGao && caiYongZha) return false
      return true
    })
    return sheng.length > 0 ? sheng : null
  })

  const fuPanGuDingZiDuan = computed<Array<{ biaoTi: string; neiRong: string }>>(() =>
    Array.from(结构字段标题.value, ([biaoTi, neiRong]) => ({ biaoTi, neiRong })),
  )

  const fuPanJieJuFenKuai = computed<ZongJieFenKuai[]>(() =>
    (fuPanZongJieFenKuai.value ?? []).filter((fenKuai) => fenKuai.jieJu),
  )

  const fuPanQiTaFenKuai = computed<ZongJieFenKuai[]>(() =>
    (fuPanZongJieFenKuai.value ?? []).filter((fenKuai) => !fenKuai.jieJu && !fenKuai.jingGao),
  )

  function yingYongWuLiaoTianJiLu(): void {
    fuPanWuLiaoTianJiLu.value = true
    fuPanDengDaiZhuangTai.value = 'guanBi'
    fuPanZongJie.value = null
  }

  function qingLiFuPanShuJu(): void {
    fuPanDuiXiangLeiXing.value = null
    fuPanXingGe.value = null
    fuPanZongJie.value = null
    fuPanDuan.value = []
    fuPanJuPiZhu.value = []
    fuPanZongDuanShu.value = 0
    fuPanYouGengDuo.value = false
  }

  async function dengDaiFuPanWanCheng(dangAnId: string): Promise<复盘响应 | null> {
    const benCiId = ++fuPanQingQiuId
    fuPanDangAnId.value = dangAnId
    fuPanWuLiaoTianJiLu.value = false
    fuPanDengDaiZhuangTai.value = 'jianCha'
    qingLiFuPanShuJu()
    let shuJu: 复盘响应 | null = null
    let dengDai = FuPanChongShiHaoMiao
    while (fuPanQingQiuId === benCiId) {
      try {
        shuJu = await huoQuFuPan(dangAnId)
      } catch {
        shuJu = null
      }
      if (fuPanQingQiuId !== benCiId) return null
      if (shuJu) {
        if (shuJu.fu_pan_zhuang_tai === 复盘状态.无聊天记录) {
          yingYongWuLiaoTianJiLu()
          return null
        }
        if (shuJu.fu_pan_zhuang_tai === 复盘状态.已完成) return shuJu
      }
      fuPanDengDaiZhuangTai.value = 'shengCheng'
      await new Promise((jieJue) => setTimeout(jieJue, shuJu ? dengDai : FuPanChongShiHaoMiao))
      if (fuPanQingQiuId !== benCiId) return null
      dengDai = Math.min(FuPanZuiDaDengDaiHaoMiao, Math.round(dengDai * 1.5))
    }
    return null
  }

  function yingYongFuPanShuJu(shuJu: 复盘响应): void {
    fuPanWuLiaoTianJiLu.value = false
    fuPanDuan.value = Array.isArray(shuJu.fu_pan_duan) ? shuJu.fu_pan_duan : []
    fuPanJuPiZhu.value = Array.isArray(shuJu.fu_pan_ju_pi_zhu) ? shuJu.fu_pan_ju_pi_zhu : []
    fuPanZongDuanShu.value = shuJu.fu_pan_zong_duan_shu ?? fuPanDuan.value.length
    fuPanYouGengDuo.value = shuJu.fu_pan_hai_you_geng_duo === true
    if (shuJu.fu_pan_zhuang_tai === 复盘状态.已完成 && shuJu.fu_pan_nei_rong) {
      fuPanZongJie.value = shuJu.fu_pan_nei_rong
      const kuoZhan = shuJu as 复盘响应 & { dui_xiang_lei_xing?: string | null; xing_ge?: string | null }
      fuPanDuiXiangLeiXing.value = (kuoZhan.dui_xiang_lei_xing || '').trim() || null
      fuPanXingGe.value = (kuoZhan.xing_ge || '').trim() || null
    }
  }

  function jieShuFuPanDengDai(): void {
    fuPanDengDaiZhuangTai.value = 'guanBi'
  }

  function zhongZhiFuPanDengDai(): void {
    fuPanQingQiuId++
  }

  function tuiChuFuPan() {
    fuPanMoShi.value = false
    fuPanDengDaiZhuangTai.value = 'guanBi'
    fuPanWuLiaoTianJiLu.value = false
    fuPanDangAnId.value = null
    fuPanQingQiuId++
    qingLiFuPanShuJu()
    yiLai.qingKongZhuangTai()
    yiLai.luYou.push('/guo-wang-zhan-ji')
  }

  return {
    fuPanMoShi,
    fuPanZongJie,
    fuPanDengDaiZhuangTai,
    fuPanWuLiaoTianJiLu,
    fuPanDangAnId,
    huoQuJuPiZhu,
    huoQuDuanPiZhu,
    huoQuQingGanLeiXing,
    fuPanZongJieFenKuai,
    fuPanGuDingZiDuan,
    fuPanZhaXingTiShi,
    fuPanJieJuFenKuai,
    fuPanQiTaFenKuai,
    dengDaiFuPanWanCheng,
    yingYongFuPanShuJu,
    jieShuFuPanDengDai,
    zhongZhiFuPanDengDai,
    fuPanDuan,
    tuiChuFuPan,
  }
}
