import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { io, type Socket } from 'socket.io-client'
import * as 群聊接口 from '@/api/群聊'
import type {
  QunChengYuan,
  QunGongGao,
  QunLieBiaoXiang,
  QunXiangQing,
  QunXiaoXi,
} from '@/api/群聊'
import { duQuLingPai } from '@/utils/令牌存储'

export interface QunCheHuiShiJian {
  qun_id: string
  xiao_xi_id: string
  che_hui_zhe_id: string
  shi_guan_li_yuan: boolean
  bei_che_hui_zhe_ming: string
}

export interface QunAiZhuangTaiShiJian {
  qun_id: string
  jiao_se_id: string
  zhuang_tai: 'zheng_zai_shu_ru' | 'kong_xian'
}

export interface QunBianGengShiJian {
  qun_id: string
  dong_zuo?: string
  gong_gao_id?: string
}

export const 使用群聊仓库 = defineStore('群聊', () => {
  const qunLieBiao = ref<QunLieBiaoXiang[]>([])
  const yiChuShiHua = ref(false)
  const jiaZaiZhong = ref(false)
  const cuoWu = ref('')
  const dangQianQunId = ref('')
  const dangQianXunQing = ref<QunXiangQing | null>(null)
  const dangQianChengYuan = ref<QunChengYuan[]>([])
  const dangQianXiaoXi = ref<QunXiaoXi[]>([])
  const haiYouGengDuo = ref(false)
  const aiShuRuBiao = ref<Record<string, boolean>>({})
  const zuiXinQunXiaoXi = ref<QunXiaoXi | null>(null)
  const zuiXinCheHui = ref<QunCheHuiShiJian | null>(null)
  const zuiXinBianGeng = ref<QunBianGengShiJian | null>(null)
  const zuiXinGongGao = ref<QunBianGengShiJian | null>(null)
  const zuiXinShenQing = ref<QunBianGengShiJian | null>(null)
  const socketLianJie = ref<Socket | null>(null)
  const dangQianYongHuId = ref('')

  const zongWeiDuShu = computed(() =>
    qunLieBiao.value.reduce((he, xiang) => he + (xiang.mian_da_rao ? 0 : xiang.wei_du_shu), 0),
  )

  function yingSheLieBiaoXiang(xiaoXi: QunXiaoXi): void {
    const xiang = qunLieBiao.value.find((x) => x.id === xiaoXi.qun_id)
    if (!xiang) return
    xiang.zui_hou_xiao_xi = {
      zhai_yao: xiaoXi.nei_rong.slice(0, 50),
      fa_song_zhe_ming: xiaoXi.fa_song_zhe_ming,
      lei_xing: xiaoXi.lei_xing,
      shi_jian_chuo: xiaoXi.shi_jian_chuo,
      shi_xi_tong: xiaoXi.shi_xi_tong,
      yi_che_hui: xiaoXi.yi_che_hui,
    }
    xiang.zui_hou_shi_jian = xiaoXi.shi_jian_chuo
    const shiZiJiFaDe =
      xiaoXi.fa_song_zhe_lei_xing === 'yonghu' &&
      Boolean(dangQianYongHuId.value) &&
      xiaoXi.fa_song_zhe_id === dangQianYongHuId.value
    if (xiaoXi.qun_id !== dangQianQunId.value && !xiaoXi.shi_xi_tong && !shiZiJiFaDe) {
      xiang.wei_du_shu += 1
      if (
        xiaoXi.ti_ji_quan_ti ||
        xiaoXi.ti_ji_yong_hu_ids.length > 0 ||
        xiaoXi.ti_ji_jiao_se_ids.length > 0
      ) {
        xiang.ti_ji_shu += 1
      }
    }
  }

  async function chuShiHua(): Promise<void> {
    if (yiChuShiHua.value || jiaZaiZhong.value) return
    jiaZaiZhong.value = true
    cuoWu.value = ''
    try {
      qunLieBiao.value = await 群聊接口.huoQuQunLieBiao()
      yiChuShiHua.value = true
    } catch (e: unknown) {
      cuoWu.value = e instanceof Error ? e.message : ''
      throw e
    } finally {
      jiaZaiZhong.value = false
    }
  }

  async function shuaXinQunLieBiao(): Promise<void> {
    try {
      qunLieBiao.value = await 群聊接口.huoQuQunLieBiao()
      yiChuShiHua.value = true
      cuoWu.value = ''
    } catch (e: unknown) {
      cuoWu.value = e instanceof Error ? e.message : ''
      throw e
    }
  }

  async function jinRuQun(qunId: string): Promise<void> {
    dangQianQunId.value = qunId
    dangQianXunQing.value = null
    dangQianChengYuan.value = []
    dangQianXiaoXi.value = []
    haiYouGengDuo.value = false
    aiShuRuBiao.value = {}
    const [xiangQing, chengYuan, xiaoXiJieGuo] = await Promise.all([
      群聊接口.huoQuQunXiangQing(qunId),
      群聊接口.huoQuQunChengYuan(qunId),
      群聊接口.huoQuQunXiaoXi(qunId, { limit: 30 }),
    ])
    dangQianXunQing.value = xiangQing
    dangQianChengYuan.value = chengYuan
    dangQianXiaoXi.value = xiaoXiJieGuo.lieBiao
    haiYouGengDuo.value = xiaoXiJieGuo.haiYouGengDuo
  }

  async function shuaXinDangQianQun(): Promise<void> {
    if (!dangQianQunId.value) return
    const qunId = dangQianQunId.value
    const [xiangQing, chengYuan] = await Promise.all([
      群聊接口.huoQuQunXiangQing(qunId),
      群聊接口.huoQuQunChengYuan(qunId),
    ])
    if (dangQianQunId.value !== qunId) return
    dangQianXunQing.value = xiangQing
    dangQianChengYuan.value = chengYuan
  }

  async function jiaZaiGengZao(): Promise<void> {
    if (!dangQianQunId.value || !dangQianXiaoXi.value.length) return
    const qunId = dangQianQunId.value
    const zuiXiaoXuHao = Math.min(...dangQianXiaoXi.value.map((x) => x.xu_hao))
    const jieGuo = await 群聊接口.huoQuQunXiaoXi(qunId, { before: zuiXiaoXuHao, limit: 30 })
    if (dangQianQunId.value !== qunId) return
    const yiYou = new Set(dangQianXiaoXi.value.map((x) => x.id))
    const xinZeng = jieGuo.lieBiao.filter((x) => !yiYou.has(x.id))
    dangQianXiaoXi.value = [...xinZeng, ...dangQianXiaoXi.value]
    haiYouGengDuo.value = jieGuo.haiYouGengDuo
  }

  async function shuaXinZuiXinXiaoXi(): Promise<void> {
    if (!dangQianQunId.value) return
    const qunId = dangQianQunId.value
    const zuiDaXuHao = dangQianXiaoXi.value.length
      ? Math.max(...dangQianXiaoXi.value.map((x) => x.xu_hao))
      : 0
    const jieGuo = await 群聊接口.huoQuQunXiaoXi(qunId, { after: zuiDaXuHao, limit: 50 })
    if (dangQianQunId.value !== qunId) return
    jieShouXinXiaoXi(jieGuo.lieBiao)
  }

  function jieShouXinXiaoXi(lieBiao: QunXiaoXi[]): void {
    const yiYou = new Set(dangQianXiaoXi.value.map((x) => x.id))
    const xinZeng = lieBiao.filter((x) => !yiYou.has(x.id))
    if (!xinZeng.length) return
    dangQianXiaoXi.value = [...dangQianXiaoXi.value, ...xinZeng].sort((a, b) => a.xu_hao - b.xu_hao)
  }

  async function faSongXiaoXi(
    canShu: Parameters<typeof 群聊接口.faSongQunXiaoXi>[1],
  ): Promise<QunXiaoXi> {
    const qunId = dangQianQunId.value
    const xiaoXi = await 群聊接口.faSongQunXiaoXi(qunId, canShu)
    jieShouXinXiaoXi([xiaoXi])
    zuiXinQunXiaoXi.value = xiaoXi
    yingSheLieBiaoXiang(xiaoXi)
    return xiaoXi
  }

  async function cheHuiXiaoXi(xiaoXiId: string): Promise<void> {
    const qunId = dangQianQunId.value
    await 群聊接口.cheHuiQunXiaoXi(qunId, xiaoXiId)
    const muBiao = dangQianXiaoXi.value.find((x) => x.id === xiaoXiId)
    if (muBiao) {
      muBiao.yi_che_hui = true
      muBiao.nei_rong = ''
      muBiao.nei_rong_kuai = []
    }
  }

  async function biaoJiYiDu(): Promise<void> {
    if (!dangQianQunId.value || !dangQianXiaoXi.value.length) return
    const qunId = dangQianQunId.value
    const zuiDaXuHao = Math.max(...dangQianXiaoXi.value.map((x) => x.xu_hao))
    const xiang = qunLieBiao.value.find((x) => x.id === qunId)
    if (xiang && xiang.wei_du_shu === 0 && xiang.ti_ji_shu === 0) return
    if (xiang) {
      xiang.wei_du_shu = 0
      xiang.ti_ji_shu = 0
    }
    try {
      await 群聊接口.biaoJiQunYiDu(qunId, zuiDaXuHao)
    } catch {
      void 0
    }
  }

  async function qingLiSuoYouWeiDu(): Promise<number> {
    const jiuLieBiao = qunLieBiao.value.map((xiang) => ({ ...xiang }))
    const jiuZong = zongWeiDuShu.value
    qunLieBiao.value = qunLieBiao.value.map((xiang) => ({ ...xiang, wei_du_shu: 0, ti_ji_shu: 0 }))
    try {
      const yiDuShu = await 群聊接口.biaoJiQuanBuQunYiDu()
      return typeof yiDuShu === 'number' ? yiDuShu : jiuZong
    } catch (cuoWu: unknown) {
      qunLieBiao.value = jiuLieBiao
      throw cuoWu
    }
  }

  function jieShouQunXiaoXi(xiaoXi: QunXiaoXi): void {
    if (xiaoXi.qun_id === dangQianQunId.value) {
      jieShouXinXiaoXi([xiaoXi])
    }
    yingSheLieBiaoXiang(xiaoXi)
    zuiXinQunXiaoXi.value = xiaoXi
  }

  function jieShouCheHui(shiJian: QunCheHuiShiJian): void {
    if (shiJian.qun_id === dangQianQunId.value) {
      const muBiao = dangQianXiaoXi.value.find((x) => x.id === shiJian.xiao_xi_id)
      if (muBiao) {
        muBiao.yi_che_hui = true
        muBiao.nei_rong = ''
        muBiao.nei_rong_kuai = []
        muBiao.che_hui_zhe_id = shiJian.che_hui_zhe_id
        muBiao.che_hui_zhe_lei_xing = shiJian.shi_guan_li_yuan ? 'guanliyuan' : 'benren'
      }
    }
    zuiXinCheHui.value = shiJian
  }

  function jieShouAiZhuangTai(shiJian: QunAiZhuangTaiShiJian): void {
    if (shiJian.qun_id !== dangQianQunId.value) return
    aiShuRuBiao.value = {
      ...aiShuRuBiao.value,
      [shiJian.jiao_se_id]: shiJian.zhuang_tai === 'zheng_zai_shu_ru',
    }
  }

  function lianJieSocket(): void {
    const 令牌 = duQuLingPai()
    if (!令牌 || socketLianJie.value) return
    const xieYiLianJie = io({
      path: '/socket.io',
      auth: { token: 令牌 },
      transports: ['websocket', 'polling'],
    })
    xieYiLianJie.on('群消息新', (xiaoXi: QunXiaoXi) => {
      if (!xiaoXi || typeof xiaoXi !== 'object') return
      jieShouQunXiaoXi(xiaoXi)
    })
    xieYiLianJie.on('群消息撤回', (shiJian: QunCheHuiShiJian) => {
      if (!shiJian || typeof shiJian !== 'object') return
      jieShouCheHui(shiJian)
    })
    xieYiLianJie.on('群成员变更', (shiJian: QunBianGengShiJian) => {
      if (!shiJian || typeof shiJian !== 'object') return
      zuiXinBianGeng.value = shiJian
      if (shiJian.qun_id === dangQianQunId.value) {
        void shuaXinDangQianQun().catch(() => undefined)
      }
    })
    xieYiLianJie.on('群资料变更', (shiJian: QunBianGengShiJian) => {
      if (!shiJian || typeof shiJian !== 'object') return
      zuiXinBianGeng.value = shiJian
      if (shiJian.dong_zuo === 'jie_san') {
        qunLieBiao.value = qunLieBiao.value.filter((x) => x.id !== shiJian.qun_id)
        if (shiJian.qun_id === dangQianQunId.value) {
          dangQianQunId.value = ''
          dangQianXunQing.value = null
          dangQianChengYuan.value = []
          dangQianXiaoXi.value = []
          haiYouGengDuo.value = false
        }
        return
      }
      if (shiJian.qun_id === dangQianQunId.value) {
        void shuaXinDangQianQun().catch(() => undefined)
      }
    })
    xieYiLianJie.on('群公告新', (shiJian: QunBianGengShiJian) => {
      if (!shiJian || typeof shiJian !== 'object') return
      zuiXinGongGao.value = shiJian
      if (shiJian.qun_id === dangQianQunId.value) {
        void shuaXinDangQianQun().catch(() => undefined)
      }
    })
    xieYiLianJie.on('群申请新', (shiJian: QunBianGengShiJian) => {
      if (!shiJian || typeof shiJian !== 'object') return
      zuiXinShenQing.value = shiJian
    })
    xieYiLianJie.on('群AI状态', (shiJian: QunAiZhuangTaiShiJian) => {
      if (!shiJian || typeof shiJian !== 'object') return
      jieShouAiZhuangTai(shiJian)
    })
    socketLianJie.value = xieYiLianJie
  }

  function duanKaiSocket(): void {
    socketLianJie.value?.disconnect()
    socketLianJie.value = null
  }

  function qingKong(): void {
    dangQianQunId.value = ''
    dangQianXunQing.value = null
    dangQianChengYuan.value = []
    dangQianXiaoXi.value = []
    haiYouGengDuo.value = false
    aiShuRuBiao.value = {}
    zuiXinQunXiaoXi.value = null
    zuiXinCheHui.value = null
    zuiXinBianGeng.value = null
    zuiXinGongGao.value = null
    zuiXinShenQing.value = null
  }

  function qingKongLieBiao(): void {
    qunLieBiao.value = []
    yiChuShiHua.value = false
    cuoWu.value = ''
  }

  function sheZhiDangQianYongHu(yongHuId: string): void {
    if (!yongHuId) return
    if (dangQianYongHuId.value && dangQianYongHuId.value !== yongHuId) {
      duanKaiSocket()
      qingKong()
      qingKongLieBiao()
    }
    dangQianYongHuId.value = yongHuId
  }

  return {
    qunLieBiao,
    yiChuShiHua,
    jiaZaiZhong,
    cuoWu,
    dangQianQunId,
    dangQianXunQing,
    dangQianChengYuan,
    dangQianXiaoXi,
    haiYouGengDuo,
    aiShuRuBiao,
    zuiXinQunXiaoXi,
    zuiXinCheHui,
    zuiXinBianGeng,
    zuiXinGongGao,
    zuiXinShenQing,
    socketLianJie,
    dangQianYongHuId,
    zongWeiDuShu,
    chuShiHua,
    shuaXinQunLieBiao,
    jinRuQun,
    shuaXinDangQianQun,
    jiaZaiGengZao,
    shuaXinZuiXinXiaoXi,
    jieShouXinXiaoXi,
    faSongXiaoXi,
    cheHuiXiaoXi,
    biaoJiYiDu,
    qingLiSuoYouWeiDu,
    jieShouQunXiaoXi,
    jieShouCheHui,
    jieShouAiZhuangTai,
    lianJieSocket,
    duanKaiSocket,
    qingKong,
    qingKongLieBiao,
    sheZhiDangQianYongHu,
  }
})
