import { computed, ref } from 'vue'
import type { Router } from 'vue-router'
import { huoQuFuPan, 复盘状态, type 复盘批注项, type 复盘响应, type 复盘段项 } from '@/api/聊天'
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

interface Use复盘依赖 {
  luYou: Pick<Router, 'push'>
  huoQuXiaoXiLieBiao: () => 消息[]
  qingKongZhuangTai: () => void
}

export function use复盘(yiLai: Use复盘依赖) {
  const fuPanMoShi = ref(false)
  const fuPanPiZhu = ref<复盘批注项[] | null>(null)
  const fuPanZongJie = ref<string | null>(null)
  const fuPanJiaZaiZhong = ref(false)
  const fuPanWuLiaoTianJiLu = ref(false)
  const fuPanDangAnId = ref<string | null>(null)
  const fuPanDuiXiangLeiXing = ref<string | null>(null)
  const fuPanXingGe = ref<string | null>(null)
  const fuPanDuan = ref<复盘段项[]>([])
  const fuPanFenZu = ref<复盘响应['fu_pan_fen_zu']>([])
  const fuPanZongDuanShu = ref(0)
  const fuPanYouGengDuo = ref(false)
  let fuPanQingQiuId = 0

  const piZhuMap = computed<Map<string, PiZhuXiang>>(() => {
    const biao = new Map<string, PiZhuXiang>()
    for (const duan of fuPanDuan.value) {
      const zhi = duan.pi_zhu
      if (!zhi || !Array.isArray(duan.xiao_xi_ids) || duan.xiao_xi_ids.length === 0) continue
      const moWei = duan.xiao_xi_ids[duan.xiao_xi_ids.length - 1]
      biao.set(moWei, { xu_hao: duan.xu_hao, nei_rong: zhi.ping_lun, qing_gan: zhi.qing_gan })
    }
    return biao
  })

  function huoQuPiZhuByXiaoXiId(xiaoXiId: string): PiZhuXiang | null {
    return piZhuMap.value.get(xiaoXiId) ?? null
  }

  const xiaoXiDaoXuHaoMap = computed<Map<string, number>>(() => {
    const biao = new Map<string, number>()
    for (const [id, xiang] of piZhuMap.value) biao.set(id, xiang.xu_hao)
    return biao
  })

  function huoQuQingGanLeiXing(qingGan?: string): 'positive' | 'negative' | 'neutral' {
    if (!qingGan) return 'neutral'
    const zhi = qingGan.trim().toLowerCase()
    if (zhi === 'positive' || zhi === '积极') return 'positive'
    if (zhi === 'negative' || zhi === '消极') return 'negative'
    return 'neutral'
  }

  const fuPanZongJieFenKuai = computed<ZongJieFenKuai[] | null>(() => {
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

  const fuPanGuDingZiDuan = computed<Array<{ biaoTi: string; neiRong: string }>>(() => {
    const jieGuo: Array<{ biaoTi: string; neiRong: string }> = []
    if (fuPanDuiXiangLeiXing.value) {
      jieGuo.push({ biaoTi: huoQuFanYi('zhanJi', 'duiXiangLeiXing'), neiRong: fuPanDuiXiangLeiXing.value })
    }
    if (fuPanXingGe.value) {
      jieGuo.push({ biaoTi: huoQuFanYi('guanLiJianKong', 'xingGe'), neiRong: fuPanXingGe.value })
    }
    return jieGuo
  })

  const fuPanJieJuFenKuai = computed<ZongJieFenKuai[]>(() =>
    (fuPanZongJieFenKuai.value ?? []).filter((fenKuai) => fenKuai.jieJu),
  )

  const fuPanZhaXingTiShi = computed<string>(() =>
    (fuPanZongJieFenKuai.value ?? []).find((fenKuai) => fenKuai.jingGao)?.neiRong ?? '',
  )

  const fuPanQiTaFenKuai = computed<ZongJieFenKuai[]>(() =>
    (fuPanZongJieFenKuai.value ?? []).filter((fenKuai) => !fenKuai.jieJu && !fenKuai.jingGao),
  )

  function yingYongWuLiaoTianJiLu(): void {
    fuPanWuLiaoTianJiLu.value = true
    fuPanPiZhu.value = null
    fuPanZongJie.value = null
    fuPanJiaZaiZhong.value = false
  }

  async function jiaZaiFuPanShuJu(dangAnId: string) {
    const benCiId = ++fuPanQingQiuId
    fuPanDangAnId.value = dangAnId
    fuPanWuLiaoTianJiLu.value = false
    fuPanJiaZaiZhong.value = true
    fuPanDuiXiangLeiXing.value = null
    fuPanXingGe.value = null
    fuPanPiZhu.value = null
    fuPanZongJie.value = null
    fuPanDuan.value = []
    fuPanFenZu.value = []
    fuPanZongDuanShu.value = 0
    fuPanYouGengDuo.value = false
    try {
      let shuJu = await huoQuFuPan(dangAnId)
      let dengDai = 3000
      const jieZhi = Date.now() + 10 * 60 * 1000
      while (
        fuPanQingQiuId === benCiId &&
        shuJu.fu_pan_zhuang_tai !== 复盘状态.已完成 &&
        Date.now() < jieZhi
      ) {
        await new Promise((jieJue) => setTimeout(jieJue, dengDai))
        if (fuPanQingQiuId !== benCiId) return
        shuJu = await huoQuFuPan(dangAnId)
        dengDai = Math.min(30000, Math.round(dengDai * 1.5))
      }
      if (fuPanQingQiuId !== benCiId) return
      fuPanDuan.value = Array.isArray(shuJu.fu_pan_duan) ? shuJu.fu_pan_duan : []
      fuPanFenZu.value = Array.isArray(shuJu.fu_pan_fen_zu)
        ? shuJu.fu_pan_fen_zu
        : fuPanDuan.value.length > 0
          ? [{ id: 'zu-1', fan_wei: { qi: 1, zhi: fuPanDuan.value.length }, duan_lie_biao: fuPanDuan.value, mo_ren_zhan_kai: true }]
          : []
      fuPanZongDuanShu.value = shuJu.fu_pan_zong_duan_shu ?? fuPanDuan.value.length
      fuPanYouGengDuo.value = shuJu.fu_pan_hai_you_geng_duo === true
      if (shuJu.fu_pan_zhuang_tai === 复盘状态.已完成 && shuJu.fu_pan_nei_rong) {
        fuPanPiZhu.value = shuJu.fu_pan_pi_zhu
        fuPanZongJie.value = shuJu.fu_pan_nei_rong
        const kuoZhan = shuJu as 复盘响应 & { dui_xiang_lei_xing?: string | null; xing_ge?: string | null }
        fuPanDuiXiangLeiXing.value = (kuoZhan.dui_xiang_lei_xing || '').trim() || null
        fuPanXingGe.value = (kuoZhan.xing_ge || '').trim() || null
      }
    } catch {
      yingYongWuLiaoTianJiLu()
    } finally {
      if (fuPanQingQiuId === benCiId) fuPanJiaZaiZhong.value = false
    }
  }

  function tuiChuFuPan() {
    fuPanMoShi.value = false
    fuPanDuiXiangLeiXing.value = null
    fuPanXingGe.value = null
    fuPanPiZhu.value = null
    fuPanZongJie.value = null
    fuPanJiaZaiZhong.value = false
    fuPanWuLiaoTianJiLu.value = false
    fuPanDangAnId.value = null
    fuPanQingQiuId++
    yiLai.qingKongZhuangTai()
    yiLai.luYou.push('/guo-wang-zhan-ji')
  }

  return {
    fuPanMoShi,
    fuPanPiZhu,
    fuPanZongJie,
    fuPanJiaZaiZhong,
    fuPanWuLiaoTianJiLu,
    fuPanDangAnId,
    xiaoXiDaoXuHaoMap,
    piZhuMap,
    huoQuPiZhuByXiaoXiId,
    huoQuQingGanLeiXing,
    fuPanZongJieFenKuai,
    fuPanGuDingZiDuan,
    fuPanZhaXingTiShi,
    fuPanJieJuFenKuai,
    fuPanQiTaFenKuai,
    jiaZaiFuPanShuJu,
    fuPanDuan,
    tuiChuFuPan,
  }
}
