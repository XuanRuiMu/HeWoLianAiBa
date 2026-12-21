import { XiaoXiPeiZhi } from '../config/消息配置'
import { 类别到消息类型 } from '../config/媒体配置'
import { meiTiZhanShiWenBen, shiTuXiangLeiBie } from './AI视觉辅助'
import { yanZhengUUID } from '../utils/验证'
import { 清洗玩家文本 } from '../utils/控制字符'
import { debug日志 } from '../utils/debug日志'
import { 短名转UUID } from './表情包库'

export const 消息块LeiXing = { wenZi: 'wenzi', tuPian: 'tupian' } as const

export type 消息块LeiXing = (typeof 消息块LeiXing)[keyof typeof 消息块LeiXing]

export interface 消息块 {
  lei_xing: 消息块LeiXing
  nei_rong?: string
  mei_ti_id?: string
}

type KuaiDiuQiYuanYin =
  | 'kuai_fei_dui_xiang'
  | 'lei_xing_wu_ren'
  | 'wen_zi_chao_chang'
  | 'mei_ti_id_bu_he_fa'
  | 'kuaishu_chao_xian'
  | 'tupianshu_chao_xian'
  | 'mei_ti_bu_cun_zai'
  | 'mei_ti_wu_quan_xian'
  | 'mei_ti_lei_bie_bu_fu'

interface QingLiTiJiaoJieGuo {
  kuai: 消息块[] | null
  diuQi: KuaiDiuQiYuanYin[]
  chaoXian: boolean
  daiPanDingMeiTiId: string[]
}

function xiaoXiKuaiPeiZhi() {
  return {
    zuiDaKuaiShu: XiaoXiPeiZhi.neiRongKuaiZuiDaKuaiShu,
    zuiDaTuPianShu: XiaoXiPeiZhi.neiRongKuaiZuiDaTuPianShu,
    danKuaiZuiDaZiShu: XiaoXiPeiZhi.zuiDaXiaoXiChangDu,
    ziShuZongShangXian: XiaoXiPeiZhi.zuiDaXiaoXiChangDu,
  }
}

function meiTiLeiBieDaoKuaiXiaoXiLeiXing(leiBie: string): string | null {
  return (类别到消息类型 as Record<string, string | undefined>)[leiBie] ?? null
}

function 取块数组(zhi: unknown, changDing: string): unknown[] | null {
  if (Array.isArray(zhi)) return zhi
  if (typeof zhi === 'string' && zhi.trim() !== '') {
    try {
      const jieXi = JSON.parse(zhi) as unknown
      if (Array.isArray(jieXi)) return jieXi
    } catch {
      debug日志.warn('消息内容块', '提交的内容块不是合法 JSON 数组，按未携带处理', {
        xiang_qing: { chang_ding: changDing, ti_jiao_lei_xing: 'string' },
      })
      return null
    }
    debug日志.warn('消息内容块', '提交的内容块 JSON 不是数组，按未携带处理', {
      xiang_qing: { chang_ding: changDing },
    })
  }
  return null
}

function isKuaiLeiXing(zhi: unknown): zhi is 消息块LeiXing {
  return zhi === 消息块LeiXing.wenZi || zhi === 消息块LeiXing.tuPian
}

const 已告警库内块消息 = new Set<string>()
const 已告警库内块上限 = 4096

function 应告警库内块(xiaoXiId: string): boolean {
  if (已告警库内块消息.has(xiaoXiId)) return false
  if (已告警库内块消息.size >= 已告警库内块上限) {
    const 最早 = 已告警库内块消息.values().next().value
    if (最早 !== undefined) 已告警库内块消息.delete(最早)
  }
  已告警库内块消息.add(xiaoXiId)
  return true
}

function 归一化块类型(zhi: unknown): 消息块LeiXing | null {
  if (isKuaiLeiXing(zhi)) return zhi
  if (typeof zhi !== 'string') return null
  const xiaoXie = zhi.trim().toLowerCase()
  if (
    xiaoXie === 'wenzi' ||
    xiaoXie === 'wenben' ||
    xiaoXie === 'text' ||
    xiaoXie === '文字' ||
    xiaoXie === '文本'
  ) {
    return 消息块LeiXing.wenZi
  }
  if (
    xiaoXie === 'tupian' ||
    xiaoXie === 'image' ||
    xiaoXie === 'img' ||
    xiaoXie === 'picture' ||
    xiaoXie === '图片'
  ) {
    return 消息块LeiXing.tuPian
  }
  return null
}

function 取块类型(xiang: Record<string, unknown>): 消息块LeiXing | null {
  for (const jian of ['lei_xing', 'leiXing', 'type', '类型', 'kuai_lei_xing']) {
    const leiXing = 归一化块类型(xiang[jian])
    if (leiXing !== null) return leiXing
  }
  return null
}

function 取块文本(xiang: Record<string, unknown>): string {
  for (const jian of ['nei_rong', 'neiRong', 'text', 'content', '内容']) {
    const zhi = xiang[jian]
    if (typeof zhi === 'string') return zhi
  }
  return ''
}

function 取块媒体Id(xiang: Record<string, unknown>): string {
  for (const jian of ['mei_ti_id', 'meiTiId', 'mediaId', 'media_id', '媒体ID']) {
    const zhi = xiang[jian]
    if (typeof zhi === 'string' && zhi.trim() !== '') return zhi.trim()
  }
  return ''
}

function 取块短名(xiang: Record<string, unknown>): string {
  for (const jian of ['duan_ming', 'duanMing', '短名']) {
    const zhi = xiang[jian]
    if (typeof zhi === 'string' && zhi.trim() !== '') return zhi.trim()
  }
  return ''
}

function 解析可能字符串(zhi: unknown): unknown {
  if (typeof zhi !== 'string') return zhi
  const jianHua = zhi.trim()
  if (jianHua === '') return zhi
  try {
    return JSON.parse(jianHua) as unknown
  } catch {
    return zhi
  }
}

export function qingLiTiJiaoKuai(zhi: unknown, changDing = '消息发送'): QingLiTiJiaoJieGuo {
  const peiZhi = xiaoXiKuaiPeiZhi()
  const diuQi: KuaiDiuQiYuanYin[] = []
  const kuai: 消息块[] = []
  const daiPanDingMeiTiId: string[] = []

  const shuZu = 取块数组(zhi, changDing)
  if (shuZu === null) {
    return { kuai: null, diuQi, chaoXian: false, daiPanDingMeiTiId }
  }
  if (shuZu.length === 0) {
    return { kuai: null, diuQi, chaoXian: false, daiPanDingMeiTiId }
  }
  if (shuZu.length > peiZhi.zuiDaKuaiShu) {
    diuQi.push('kuaishu_chao_xian')
    return { kuai: [], diuQi, chaoXian: true, daiPanDingMeiTiId }
  }

  let ziShu = 0
  let tuPianShu = 0
  for (const yuan of shuZu) {
    const yuanJieXi = 解析可能字符串(yuan)
    if (typeof yuanJieXi !== 'object' || yuanJieXi === null || Array.isArray(yuanJieXi)) {
      diuQi.push('kuai_fei_dui_xiang')
      continue
    }
    const xiang = yuanJieXi as Record<string, unknown>
    const leiXing = 取块类型(xiang)
    if (leiXing === null) {
      diuQi.push('lei_xing_wu_ren')
      continue
    }
    if (leiXing === 消息块LeiXing.tuPian) {
      const meiTiId = 取块媒体Id(xiang)
      if (!meiTiId || !yanZhengUUID(meiTiId)) {
        diuQi.push('mei_ti_id_bu_he_fa')
        continue
      }
      if (tuPianShu >= peiZhi.zuiDaTuPianShu) {
        diuQi.push('tupianshu_chao_xian')
        continue
      }
      tuPianShu += 1
      if (!daiPanDingMeiTiId.includes(meiTiId)) daiPanDingMeiTiId.push(meiTiId)
      kuai.push({ lei_xing: 消息块LeiXing.tuPian, mei_ti_id: meiTiId })
      continue
    }
    const yuanWen = 取块文本(xiang)
    const wenZi = 清洗玩家文本(yuanWen)
    if (wenZi === '') {
      continue
    }
    if (wenZi.length > peiZhi.danKuaiZuiDaZiShu || ziShu + wenZi.length > peiZhi.ziShuZongShangXian) {
      diuQi.push('wen_zi_chao_chang')
      return { kuai: [], diuQi, chaoXian: true, daiPanDingMeiTiId }
    }
    ziShu += wenZi.length
    kuai.push({ lei_xing: 消息块LeiXing.wenZi, nei_rong: wenZi })
  }

  return { kuai, diuQi, chaoXian: false, daiPanDingMeiTiId }
}

export function yingYongMeiTiPanDing(
  kuai: 消息块[],
  meiTiXinXi: Map<string, { lei_bie: string; suo_shu: boolean }>,
): { baoLiu: 消息块[]; diuQi: KuaiDiuQiYuanYin[] } {
  const baoLiu: 消息块[] = []
  const diuQi: KuaiDiuQiYuanYin[] = []
  for (const xiang of kuai) {
    if (xiang.lei_xing !== 消息块LeiXing.tuPian) {
      baoLiu.push(xiang)
      continue
    }
    const xinXi = meiTiXinXi.get(xiang.mei_ti_id ?? '')
    if (!xinXi) {
      diuQi.push('mei_ti_bu_cun_zai')
      continue
    }
    if (!xinXi.suo_shu) {
      diuQi.push('mei_ti_wu_quan_xian')
      continue
    }
    if (!shiTuXiangLeiBie(xinXi.lei_bie)) {
      diuQi.push('mei_ti_lei_bie_bu_fu')
      continue
    }
    baoLiu.push(xiang)
  }
  return { baoLiu, diuQi }
}

function shunXuKeDuWenBen(
  kuai: 消息块[],
  xuanXiang?: { leiBieLeiXing?: (meiTiId: string | undefined) => string | undefined; yiCheHui?: boolean },
): string {
  let jieGuo = ''
  for (const xiang of kuai) {
    if (xiang.lei_xing === 消息块LeiXing.wenZi) {
      jieGuo += xiang.nei_rong ?? ''
      continue
    }
    const leiBie = xuanXiang?.leiBieLeiXing?.(xiang.mei_ti_id) ?? 'tupian'
    jieGuo +=
      meiTiZhanShiWenBen(leiBie, { yiCheHui: Boolean(xuanXiang?.yiCheHui) }) ??
      meiTiZhanShiWenBen('tupian', { yiCheHui: Boolean(xuanXiang?.yiCheHui) })
  }
  return jieGuo
}

export interface 兼容剪映 {
  nei_rong: string
  lei_xing: string
  mei_ti_id: string | null
}

export function paiShengJianRong(
  kuai: 消息块[],
  meiTiXinXi: Map<string, { lei_bie: string }> = new Map(),
): 兼容剪映 {
  const leiBieOf = (meiTiId: string | undefined) =>
    meiTiId ? meiTiXinXi.get(meiTiId)?.lei_bie : undefined
  const tuPianKuai = kuai.find((xiang) => xiang.lei_xing === 消息块LeiXing.tuPian)
  const youWenZi = kuai.some((xiang) => xiang.lei_xing === 消息块LeiXing.wenZi)
  const shouTuPianLeiBie = tuPianKuai ? leiBieOf(tuPianKuai.mei_ti_id) : undefined
  if (!youWenZi && shouTuPianLeiBie) {
    const leiXing = meiTiLeiBieDaoKuaiXiaoXiLeiXing(shouTuPianLeiBie)
    if (leiXing) {
      return { nei_rong: '', lei_xing: leiXing, mei_ti_id: tuPianKuai?.mei_ti_id ?? null }
    }
  }
  return {
    nei_rong: shunXuKeDuWenBen(kuai, { leiBieLeiXing: leiBieOf }),
    lei_xing: 'wenben',
    mei_ti_id: tuPianKuai?.mei_ti_id ?? null,
  }
}

interface LiShiHangZiDuan {
  nei_rong: string
  lei_xing: string
  mei_ti_id: string | null
}

export function leiXingDaoMeiTiLeiBie(leiXing: string): string | null {
  for (const [leiBie, xiaoXiLeiXing] of Object.entries(类别到消息类型)) {
    if (xiaoXiLeiXing === leiXing) return leiBie
  }
  return null
}

export function fanGouKuai(xiang: LiShiHangZiDuan): 消息块[] {
  const jieGuo: 消息块[] = []
  const wuWenBenLeiBie = xiang.lei_xing === 'wenben' ? null : leiXingDaoMeiTiLeiBie(xiang.lei_xing)
  const shiTuPian = wuWenBenLeiBie !== null && shiTuXiangLeiBie(wuWenBenLeiBie)
  if (shiTuPian && xiang.mei_ti_id) {
    jieGuo.push({ lei_xing: 消息块LeiXing.tuPian, mei_ti_id: xiang.mei_ti_id })
  }
  if (xiang.nei_rong !== '') {
    jieGuo.push({ lei_xing: 消息块LeiXing.wenZi, nei_rong: xiang.nei_rong })
  }
  if (jieGuo.length === 0) {
    jieGuo.push({ lei_xing: 消息块LeiXing.wenZi, nei_rong: '' })
  }
  return jieGuo
}

export function qingLiLuoKuKuai(zhi: unknown, xiaoXiId: string): 消息块[] | null {
  const jieXiHou = 解析可能字符串(zhi)
  const shuZu = Array.isArray(jieXiHou) ? jieXiHou : null
  if (!shuZu) {
    if (zhi !== undefined && zhi !== null) {
      if (应告警库内块(xiaoXiId)) {
        debug日志.warn('消息内容块', '库内内容块形状非数组，回退为按行反构', {
          xiang_qing: { xiao_xi_id: xiaoXiId },
        })
      } else {
        debug日志.debug('消息内容块', '库内内容块形状非数组，已降噪', {
          xiang_qing: { xiao_xi_id: xiaoXiId },
        })
      }
    }
    return null
  }
  const jieGuo: 消息块[] = []
  for (const yuan of shuZu) {
    const yuanJieXi = 解析可能字符串(yuan)
    if (typeof yuanJieXi !== 'object' || yuanJieXi === null || Array.isArray(yuanJieXi)) continue
    const xiang = yuanJieXi as Record<string, unknown>
    const leiXing = 取块类型(xiang)
    if (leiXing === null) continue
    if (leiXing === 消息块LeiXing.tuPian) {
      const meiTiId = 取块媒体Id(xiang)
      if (meiTiId && yanZhengUUID(meiTiId)) {
        jieGuo.push({ lei_xing: 消息块LeiXing.tuPian, mei_ti_id: meiTiId })
        continue
      }
      const duanMing = 取块短名(xiang)
      if (duanMing !== '') {
        jieGuo.push({ lei_xing: 消息块LeiXing.tuPian, mei_ti_id: 短名转UUID(duanMing) })
      }
      continue
    }
    const wenZi = 取块文本(xiang)
    jieGuo.push({ lei_xing: 消息块LeiXing.wenZi, nei_rong: wenZi })
  }
  if (jieGuo.length === 0) {
    if (应告警库内块(xiaoXiId)) {
      debug日志.warn('消息内容块', '库内内容块无一可解析，回退为按行反构', {
        xiang_qing: { xiao_xi_id: xiaoXiId, yuan_shi_kuai_shu: shuZu.length },
      })
    } else {
      debug日志.debug('消息内容块', '库内内容块无一可解析，已降噪', {
        xiang_qing: { xiao_xi_id: xiaoXiId, yuan_shi_kuai_shu: shuZu.length },
      })
    }
    return null
  }
  return jieGuo
}

export function jiLuKuaiDiuQi(diuQi: KuaiDiuQiYuanYin[], changDing: string, 用户ID?: string): void {
  if (diuQi.length === 0) return
  const zhiFangTu: Record<string, number> = {}
  for (const yin of diuQi) zhiFangTu[yin] = (zhiFangTu[yin] ?? 0) + 1
  debug日志.warn('消息内容块', '内容块脏数据已丢弃', {
    xiang_qing: { chang_ding: changDing, yong_hu_id: 用户ID ?? '', diu_qi: zhiFangTu },
  })
}

export function kuaiShenHeWenBen(kuai: 消息块[]): string {
  return kuai
    .filter((xiang) => xiang.lei_xing === 消息块LeiXing.wenZi)
    .map((xiang) => xiang.nei_rong ?? '')
    .join('')
}

export function shiTuWenHunPaiKuai(kuai: 消息块[] | null | undefined): boolean {
  if (!kuai || kuai.length < 2) return false
  const youWenZi = kuai.some((xiang) => xiang.lei_xing === 消息块LeiXing.wenZi)
  const youTuPian = kuai.some((xiang) => xiang.lei_xing === 消息块LeiXing.tuPian)
  return youWenZi && youTuPian
}

export function diuQiDaoCuoWuJian(diuQi: KuaiDiuQiYuanYin[]): 'meiTiBuCunZai' | 'meiTiWuQuanXian' | 'xiaoXiNeiRongWeiKong' {
  if (diuQi.includes('mei_ti_wu_quan_xian')) return 'meiTiWuQuanXian'
  if (
    diuQi.includes('mei_ti_bu_cun_zai') ||
    diuQi.includes('mei_ti_lei_bie_bu_fu') ||
    diuQi.includes('mei_ti_id_bu_he_fa')
  ) {
    return 'meiTiBuCunZai'
  }
  return 'xiaoXiNeiRongWeiKong'
}
