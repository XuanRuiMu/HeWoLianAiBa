import { defineStore } from 'pinia'
import { ref } from 'vue'
import { io, Socket } from 'socket.io-client'
import * as 通知接口 from '@/api/通知'
import type {
  TongZhiDuiXiangLeiXing,
  TongZhiPianHaoDuiXiang,
  TongZhiPianHaoXiang,
  TongZhiPianHaoZhuangTai,
  TongZhiXiang,
} from '@/api/通知'
import type { HaoYouXiaoXiTuiSong } from '@/api/社交'
import { 使用好友仓库 } from '@/stores/好友'
import { duQuLingPai } from '@/utils/令牌存储'
import { 归一前台错误 } from '@/utils/前台错误'
import { chuFaCuoWuShangBao } from '@/utils/错误上报'

export const 使用通知仓库 = defineStore('通知', () => {
  const tongZhiLieBiao = ref<TongZhiXiang[]>([])
  const weiDuShu = ref(0)
  const weiDuFenLei = ref<Record<string, number>>({})
  const yiJiaZaiGuo = ref(false)
  const dangQianLeiXing = ref('')
  const pianHaoLieBiao = ref<TongZhiPianHaoXiang[]>([])
  const pianHaoDuiXiang = ref<TongZhiPianHaoDuiXiang>({ ai: [], hao_you: [], qun: [] })
  const pianHaoJiaZaiZhong = ref(false)
  const socketLianJie = ref<Socket | null>(null)
  let jiaZaiDaiCi = 0
  let shangCiChengGongLeiXing = ''

  async function jiaZaiTongZhi(leiXing?: string) {
    const guiYi = leiXing === undefined ? dangQianLeiXing.value : leiXing
    dangQianLeiXing.value = guiYi
    const daiCi = ++jiaZaiDaiCi
    try {
      const shuJu = await 通知接口.huoQuTongZhiLieBiao(50, guiYi || undefined)
      if (daiCi !== jiaZaiDaiCi) return
      tongZhiLieBiao.value = shuJu.lie_biao
      weiDuShu.value = shuJu.wei_du_shu
      weiDuFenLei.value = shuJu.wei_du_fen_lei ?? {}
      yiJiaZaiGuo.value = true
      shangCiChengGongLeiXing = guiYi
    } catch (cuoWu: unknown) {
      if (daiCi !== jiaZaiDaiCi) return
      dangQianLeiXing.value = shangCiChengGongLeiXing
      throw 归一前台错误(cuoWu)
    }
  }

  async function qieHuanLeiXing(leiXing: string) {
    const guiYi = leiXing || ''
    if (dangQianLeiXing.value === guiYi && yiJiaZaiGuo.value) return
    await jiaZaiTongZhi(guiYi)
  }

  function zhongZhiLeiXingShaiXuan() {
    dangQianLeiXing.value = ''
    shangCiChengGongLeiXing = ''
    jiaZaiDaiCi += 1
  }

  function shuaXinTongZhiBiao() {
    jiaZaiTongZhi().catch((cuoWu: unknown) => {
      chuFaCuoWuShangBao({
        leiBie: 'chengNuo',
        cuoWu,
        shiJianChuo: Date.now(),
        fuJia: { lai_yuan: 'tong_zhi_biao_shua_xin' },
      })
    })
  }

  function lianJieSocket() {
    const 令牌 = duQuLingPai()
    if (!令牌 || socketLianJie.value) return

    const xieYiLianJie = io({
      path: '/socket.io',
      auth: { token: 令牌 },
      transports: ['websocket', 'polling'],
    })

    xieYiLianJie.on('通知新', (tongZhi: TongZhiXiang) => {
      const leiXing = tongZhi.lei_xing ?? 'xiTongGongGao'
      const yiCun = tongZhiLieBiao.value.some((xiang) => xiang.id === tongZhi.id)
      if (!yiCun && (!dangQianLeiXing.value || leiXing === dangQianLeiXing.value)) {
        tongZhiLieBiao.value = [tongZhi, ...tongZhiLieBiao.value]
      }
      if (!tongZhi.yi_du && !yiCun) {
        weiDuShu.value += 1
        weiDuFenLei.value = {
          ...weiDuFenLei.value,
          [leiXing]: (weiDuFenLei.value[leiXing] ?? 0) + 1,
        }
      }
    })

    xieYiLianJie.on('好友消息新', (xiaoXi: HaoYouXiaoXiTuiSong) => {
      try {
        使用好友仓库().jieShouHaoYouXiaoXi(xiaoXi)
      } catch {
        void 0
      }
    })

    socketLianJie.value = xieYiLianJie
  }

  function duanKaiSocket() {
    socketLianJie.value?.disconnect()
    socketLianJie.value = null
  }

  async function biaoJiYiDu(tongZhiId: string) {
    const tongZhi = tongZhiLieBiao.value.find((xiang) => xiang.id === tongZhiId)
    if (!tongZhi || tongZhi.yi_du) return
    const jiuShiJian = tongZhi.yi_du_shi_jian
    const leiXing = tongZhi.lei_xing ?? 'xiTongGongGao'
    const jiuFenLei = { ...weiDuFenLei.value }
    tongZhi.yi_du = true
    tongZhi.yi_du_shi_jian = new Date().toISOString()
    weiDuShu.value = Math.max(0, weiDuShu.value - 1)
    if ((weiDuFenLei.value[leiXing] ?? 0) > 0) {
      weiDuFenLei.value = {
        ...weiDuFenLei.value,
        [leiXing]: (weiDuFenLei.value[leiXing] ?? 0) - 1,
      }
    }
    try {
      await 通知接口.biaoJiTongZhiYiDu(tongZhiId)
    } catch (cuoWu: unknown) {
      tongZhi.yi_du = false
      tongZhi.yi_du_shi_jian = jiuShiJian
      weiDuShu.value += 1
      weiDuFenLei.value = jiuFenLei
      throw cuoWu
    }
  }

  async function biaoJiQuanBuYiDu() {
    if (weiDuShu.value === 0) return
    const jiuLieBiao = tongZhiLieBiao.value
    const jiuWeiDuShu = weiDuShu.value
    const jiuFenLei = { ...weiDuFenLei.value }
    const yiDuShiJian = new Date().toISOString()
    tongZhiLieBiao.value = jiuLieBiao.map((tongZhi) => ({
      ...tongZhi,
      yi_du: true,
      yi_du_shi_jian: tongZhi.yi_du_shi_jian || yiDuShiJian,
    }))
    weiDuShu.value = 0
    weiDuFenLei.value = {}
    try {
      await 通知接口.biaoJiQuanBuTongZhiYiDu()
    } catch (cuoWu: unknown) {
      tongZhiLieBiao.value = jiuLieBiao
      weiDuShu.value = jiuWeiDuShu
      weiDuFenLei.value = jiuFenLei
      throw cuoWu
    }
  }

  async function qingLiSuoYouWeiDu(): Promise<number> {
    const jiuLieBiao = tongZhiLieBiao.value
    const jiuWeiDuShu = weiDuShu.value
    const jiuFenLei = { ...weiDuFenLei.value }
    const yiDuShiJian = new Date().toISOString()
    tongZhiLieBiao.value = jiuLieBiao.map((tongZhi) => ({
      ...tongZhi,
      yi_du: true,
      yi_du_shi_jian: tongZhi.yi_du_shi_jian || yiDuShiJian,
    }))
    weiDuShu.value = 0
    weiDuFenLei.value = {}
    try {
      if (typeof 通知接口.qingLiSuoYouWeiDuTongZhi === 'function') {
        const jieGuo = await 通知接口.qingLiSuoYouWeiDuTongZhi()
        return jieGuo?.qing_li_shu ?? jiuWeiDuShu
      }
      if (typeof 通知接口.biaoJiQuanBuTongZhiYiDu === 'function') {
        await 通知接口.biaoJiQuanBuTongZhiYiDu()
      }
      return jiuWeiDuShu
    } catch (cuoWu: unknown) {
      tongZhiLieBiao.value = jiuLieBiao
      weiDuShu.value = jiuWeiDuShu
      weiDuFenLei.value = jiuFenLei
      throw cuoWu
    }
  }

  async function jiaZaiPianHao(): Promise<void> {
    if (typeof 通知接口.huoQuTongZhiPianHao !== 'function') return
    pianHaoJiaZaiZhong.value = true
    try {
      const jieGuo = await 通知接口.huoQuTongZhiPianHao()
      const duiXiang = jieGuo?.dui_xiang
      pianHaoDuiXiang.value = {
        ai: duiXiang?.ai ?? [],
        hao_you: duiXiang?.hao_you ?? [],
        qun: duiXiang?.qun ?? [],
      }
      pianHaoLieBiao.value = jieGuo?.pian_hao ?? []
    } catch {
      void 0
    } finally {
      pianHaoJiaZaiZhong.value = false
    }
  }

  async function sheZhiPianHao(
    leiXing: TongZhiDuiXiangLeiXing,
    duiXiangId: string,
    zhuangTai: TongZhiPianHaoZhuangTai,
  ): Promise<void> {
    const jiuLieBiao = pianHaoLieBiao.value.map((xiang) => ({ ...xiang }))
    const xinLieBiao = jiuLieBiao.filter(
      (xiang) => !(xiang.dui_xiang_lei_xing === leiXing && xiang.dui_xiang_id === duiXiangId),
    )
    xinLieBiao.push({ dui_xiang_lei_xing: leiXing, dui_xiang_id: duiXiangId, zhuang_tai: zhuangTai })
    pianHaoLieBiao.value = xinLieBiao
    try {
      if (typeof 通知接口.sheZhiTongZhiPianHao === 'function') {
        await 通知接口.sheZhiTongZhiPianHao({
          dui_xiang_lei_xing: leiXing,
          dui_xiang_id: duiXiangId,
          zhuang_tai: zhuangTai,
        })
      }
    } catch (cuoWu: unknown) {
      pianHaoLieBiao.value = jiuLieBiao
      throw cuoWu
    }
  }

  return {
    tongZhiLieBiao,
    weiDuShu,
    weiDuFenLei,
    yiJiaZaiGuo,
    dangQianLeiXing,
    pianHaoLieBiao,
    pianHaoDuiXiang,
    pianHaoJiaZaiZhong,
    jiaZaiTongZhi,
    qieHuanLeiXing,
    zhongZhiLeiXingShaiXuan,
    shuaXinTongZhiBiao,
    lianJieSocket,
    duanKaiSocket,
    biaoJiYiDu,
    biaoJiQuanBuYiDu,
    qingLiSuoYouWeiDu,
    jiaZaiPianHao,
    sheZhiPianHao,
  }
})
