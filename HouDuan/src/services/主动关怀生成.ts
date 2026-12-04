import { 按配置调用 } from '../utils/通用模型调用'
import { redis } from '../redis'
import { debug日志 } from '../utils/debug日志'
import { shiQuXianZaiShiJian } from '../config/语言与时区'
import { 构建主动关怀提示, type GuanHuaiTiShiShuRu } from './Prompt构建器'
import { 附加通用知识常驻卡 } from './通用知识检索'
import type { DuiHuaLiShiXiang } from '../types'

const MoXingMing = 'XieShou' as const

export function 构建主动关怀系统提示(): string {
  return 附加通用知识常驻卡('你在给聊天对象发一条主动的关心消息。只输出要发给对方的那条消息文字。')
}

export const GuanHuaiZuiDaZiShu = 80
export const FuDuXiangSiDuYuZhi = 0.5

// 判据不是「断了多久」，是「上一轮断在哪儿」：角色问句没被答 / 玩家情绪句 / 明确收尾。
export type GuanHuaiDuanDianLeiXing = 'jiaoSeWenJuWeiDa' | 'wanJiaQingXuJu' | 'mingQueShouWei' | 'wu'

export interface GuanHuaiTiShiShuRuKuoZhan extends GuanHuaiTiShiShuRu {
  断点?: GuanHuaiDuanDianLeiXing
  降级试探?: boolean
}

const ShouWeiGuanJianJu: readonly string[] = [
  '晚安', '睡了', '先睡', '去睡', '睡觉了', '先忙', '先这样', '不聊了', '拜拜', '再见',
  '回头聊', '晚点聊', '改天聊', '我去上课', '我去上班', '下班再说', '待会儿聊', '先挂了',
  'good night', 'gn', 'bye', 'ttyl',
]

const QingXuGuanJianJu: readonly string[] = [
  '累', '烦', '难过', '难受', '委屈', '想哭', '哭了', '伤心', '崩溃', '焦虑', '压力',
  '孤独', '失眠', '郁闷', 'emo', '心疼', '生气', '气死', '不开心', '不爽', '害怕', '紧张',
  '好开心', '太开心', '激动', '兴奋',
]

function zuiHouYiTiaoKeYong(liShi: DuiHuaLiShiXiang[]): DuiHuaLiShiXiang | null {
  for (let i = liShi.length - 1; i >= 0; i--) {
    const xiaoXi = liShi[i]
    if (!xiaoXi || xiaoXi.yi_che_hui) continue
    if (String(xiaoXi.nei_rong || '').trim() === '') continue
    return xiaoXi
  }
  return null
}

function shiWenJu(neiRong: string): boolean {
  const wen = (neiRong || '').trim()
  if (wen === '') return false
  if (/[?？]\s*$/.test(wen)) return true
  return /(吗|呢|么|好不好|行不行|要不要|是不是)\s*[。…~～!！]*$/.test(wen)
}

function shiShouWei(neiRong: string): boolean {
  const wen = (neiRong || '').trim().toLowerCase()
  if (wen === '') return false
  return ShouWeiGuanJianJu.some((ju) => wen.includes(ju))
}

function shiQingXu(neiRong: string): boolean {
  const wen = (neiRong || '').trim().toLowerCase()
  if (wen === '') return false
  return QingXuGuanJianJu.some((ju) => wen.includes(ju))
}

export function panDuanGuanHuaiDuanDian(liShi: DuiHuaLiShiXiang[]): GuanHuaiDuanDianLeiXing {
  const zuiHou = zuiHouYiTiaoKeYong(liShi)
  if (!zuiHou) return 'wu'
  const neiRong = String(zuiHou.nei_rong || '')
  if (zuiHou.fa_song_zhe_lei_xing === 'jiaose') {
    if (shiWenJu(neiRong)) return 'jiaoSeWenJuWeiDa'
    const wanJiaShangYiJu = [...liShi].reverse().find(
      (xiaoXi) => xiaoXi.fa_song_zhe_lei_xing === 'yonghu' && !xiaoXi.yi_che_hui,
    )
    if (wanJiaShangYiJu && shiShouWei(String(wanJiaShangYiJu.nei_rong || ''))) return 'mingQueShouWei'
    return 'wu'
  }
  if (shiShouWei(neiRong)) return 'mingQueShouWei'
  if (shiQingXu(neiRong)) return 'wanJiaQingXuJu'
  return 'wu'
}

const DuanDianTiShi: Record<GuanHuaiDuanDianLeiXing, readonly string[]> = {
  jiaoSeWenJuWeiDa: [
    '【上一轮断在哪儿】上一轮你问的那句 TA 没接。别再追问、别再提那个问题，也别装作没问过；换个不用回答的说法，轻轻递一句过去。',
  ],
  wanJiaQingXuJu: [
    '【上一轮断在哪儿】上一轮 TA 说了一句带着情绪的话，话头就停在那儿。这次先接住那句情绪本身，别催、别问东问西、别讲道理。',
  ],
  mingQueShouWei: [
    '【上一轮断在哪儿】上一轮是 TA 主动收的尾（去忙/去睡/回头聊）。别把话头硬拽回来，一两句轻轻的，等不等回应都行。',
  ],
  wu: [],
}

const JiangJiTiShi: readonly string[] = [
  '【这条是低强度试探】你已经很久没等到 TA 了。放低强度：不追问去处、不索取回应、不算旧账，一句话就够，TA 不回也不追。',
]

const GuanHuaiWenAnQianZhui = 'guan_huai_wen_an:'
const GuanHuaiWenAnBaoLiuTiaoShu = 5
const GuanHuaiWenAnYouXiaoMiao = 30 * 24 * 3600

export async function huoQuZuiJinGuanHuaiWenAn(yongHuId: string, jiaoSeId: string): Promise<string[]> {
  try {
    const jian = `${GuanHuaiWenAnQianZhui}${yongHuId}:${jiaoSeId}`
    const jiLu = await redis.lrange(jian, 0, GuanHuaiWenAnBaoLiuTiaoShu - 1)
    return jiLu.map((wen) => String(wen || '')).filter((wen) => wen !== '')
  } catch (cuoWu) {
    debug日志.warn('主动关怀生成', '读取最近关怀记录失败，本次按无历史处理', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return []
  }
}

export async function baoCunGuanHuaiWenAn(yongHuId: string, jiaoSeId: string, neiRong: string): Promise<void> {
  try {
    const jian = `${GuanHuaiWenAnQianZhui}${yongHuId}:${jiaoSeId}`
    await redis.lpush(jian, neiRong)
    await redis.ltrim(jian, 0, GuanHuaiWenAnBaoLiuTiaoShu - 1)
    await redis.expire(jian, GuanHuaiWenAnYouXiaoMiao)
  } catch (cuoWu) {
    debug日志.warn('主动关怀生成', '保存关怀记录失败，防复读历史可能缺失', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

export function dangQianShiDuanMiaoShu(now: Date, shiQu?: unknown): string {
  const xiaoShi = shiQu === undefined ? now.getHours() : shiQuXianZaiShiJian(shiQu, now).xiaoShi
  if (xiaoShi >= 5 && xiaoShi < 8) return '清早'
  if (xiaoShi >= 8 && xiaoShi < 12) return '上午'
  if (xiaoShi >= 12 && xiaoShi < 14) return '中午'
  if (xiaoShi >= 14 && xiaoShi < 18) return '下午'
  if (xiaoShi >= 18 && xiaoShi < 23) return '晚上'
  return '深夜'
}

function sanYuanZuHe(wenBen: string): Set<string> {
  const ganJing = (wenBen || '').replace(/\s+/g, '')
  const zu = new Set<string>()
  if (ganJing.length === 0) return zu
  if (ganJing.length < 3) {
    zu.add(ganJing)
    return zu
  }
  for (let i = 0; i + 3 <= ganJing.length; i++) zu.add(ganJing.slice(i, i + 3))
  return zu
}

export function guanHuaiXiangSiDu(xinWenBen: string, liShiWenBenLieBiao: string[]): number {
  const xin = sanYuanZuHe(xinWenBen)
  if (xin.size === 0) return 0
  let zuiDa = 0
  for (const liShi of liShiWenBenLieBiao) {
    const jiu = sanYuanZuHe(liShi)
    if (jiu.size === 0) continue
    let jiaoJi = 0
    for (const zu of xin) {
      if (jiu.has(zu)) jiaoJi++
    }
    const bingJi = xin.size + jiu.size - jiaoJi
    if (bingJi <= 0) continue
    const du = jiaoJi / bingJi
    if (du > zuiDa) zuiDa = du
  }
  return zuiDa
}

export async function shengChengGuanHuaiNeiRong(shuRu: GuanHuaiTiShiShuRuKuoZhan): Promise<string | null> {
  try {
    const tiShi = [
      构建主动关怀提示(shuRu),
      ...(DuanDianTiShi[shuRu.断点 ?? 'wu'] ?? []),
      ...(shuRu.降级试探 === true ? JiangJiTiShi : []),
    ]
      .filter((hang) => hang.trim() !== '')
      .join('\n')
    const xiangYing = await 按配置调用(MoXingMing, [
      { jiaoSe: 'system', neiRong: 构建主动关怀系统提示() },
      { jiaoSe: 'user', neiRong: tiShi },
    ])
    const neiRong = (xiangYing.neiRong || '').trim()
    if (neiRong === '') {
      debug日志.warn('主动关怀生成', '模型输出为空，按生成失败处理', {
        xiang_qing: { jiao_se_id: shuRu.jiao_se.id },
      })
      return null
    }
    if (neiRong.length > GuanHuaiZuiDaZiShu) {
      debug日志.warn('主动关怀生成', '生成内容超过80字上限，拒收', {
        xiang_qing: { jiao_se_id: shuRu.jiao_se.id, zi_shu: neiRong.length, shang_xian: GuanHuaiZuiDaZiShu },
      })
      return null
    }
    return neiRong
  } catch (cuoWu) {
    debug日志.warn('主动关怀生成', '关怀内容生成失败', {
      xiang_qing: { jiao_se_id: shuRu.jiao_se.id, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return null
  }
}
