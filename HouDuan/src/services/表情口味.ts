import { 表情通用气质, 表情用图倾向配置, 表情载体配置 } from '../config/表情包配置'
import { 取人设文本, 气质记分 } from './人设气质'
import type { AIJiaoSeXinXi } from '../types'

export type BiaoQingYongTuQingXiang = '爱用图' | '平常' | '偏文字'

export interface BiaoQingKouWei {
  qiZhi: string[]
  zhuQiZhi: string
  ciQiZhi: string
  yongTuQingXiang: BiaoQingYongTuQingXiang
}

export function 推导表情口味(jiaoSe?: Partial<AIJiaoSeXinXi>): BiaoQingKouWei {
  const jiFen = 气质记分(jiaoSe)
  const qiZhi = jiFen.length > 0 ? jiFen.map((xiang) => xiang.qiZhi) : [表情通用气质]
  const zhuQiZhi = qiZhi[0]
  const ciQiZhi = qiZhi[1] ?? ''
  const wenBen = 取人设文本(jiaoSe)
  const shuoPianWenZi = 表情用图倾向配置.pianWenZiRenSheCi.some((ci) => wenBen.includes(ci.toLowerCase()))
  const shuoAiYongTu = 表情用图倾向配置.aiYongTuRenSheCi.some((ci) => wenBen.includes(ci.toLowerCase()))
  let yongTuQingXiang: BiaoQingYongTuQingXiang = '平常'
  if (shuoPianWenZi || (!shuoAiYongTu && 表情用图倾向配置.pianWenZiQiZhi.includes(zhuQiZhi))) {
    yongTuQingXiang = '偏文字'
  } else if (shuoAiYongTu || 表情用图倾向配置.aiYongTuQiZhi.includes(zhuQiZhi)) {
    yongTuQingXiang = '爱用图'
  }
  return { qiZhi, zhuQiZhi, ciQiZhi, yongTuQingXiang }
}

function 取世代名(nianLing?: number | null): string {
  if (typeof nianLing !== 'number' || !Number.isFinite(nianLing)) return 表情载体配置.moRenDangMing
  const 整数 = Math.trunc(nianLing)
  const 命中 = 表情载体配置.nianLingFenDang.find((dang) => 整数 < 10 ? false : 整数 <= dang.nianLingShangXian)
  return 命中?.ming ?? 表情载体配置.moRenDangMing
}

function 取许可风格(nianLing?: number | null): readonly string[] {
  const 世代 = 取世代名(nianLing)
  const 命中 = 表情载体配置.nianLingFenDang.find((dang) => dang.ming === 世代)
  return 命中?.yunXuFengGe ?? []
}

export function 推导人设种子键(jiaoSe?: Partial<AIJiaoSeXinXi>): string {
  const 年龄 = typeof jiaoSe?.nian_ling === 'number' && Number.isFinite(jiaoSe.nian_ling) ? jiaoSe.nian_ling : null
  const 气质 = 气质记分(jiaoSe).map((xiang) => xiang.qiZhi)
  const 性格 = [
    typeof jiaoSe?.ie_lei_xing === 'string' ? jiaoSe.ie_lei_xing : '',
    typeof jiaoSe?.re_shen_lei_xing === 'string' ? jiaoSe.re_shen_lei_xing : '',
    typeof jiaoSe?.mbti_lei_xing === 'string' ? jiaoSe.mbti_lei_xing : '',
    typeof jiaoSe?.xing_ge === 'string' ? jiaoSe.xing_ge.slice(0, 40) : '',
  ]
    .filter((xiang) => xiang !== '')
    .join('|')
  return [取世代名(年龄), 年龄 === null ? '' : String(年龄), 气质.join(','), 性格].join('|')
}

function 稳定哈希(wenBen: string): number {
  let 哈希 = 2166136261
  for (let 位 = 0; 位 < wenBen.length; 位 += 1) {
    哈希 ^= wenBen.charCodeAt(位)
    哈希 = Math.imul(哈希, 16777619) >>> 0
  }
  return 哈希 >>> 0
}

export function 挑选爱用图种子(
  条目列表: readonly { duanMing: string; fengGe?: string }[],
  人设种子键: string,
  数量: number,
): string[] {
  const 上限 = Number.isFinite(数量) ? Math.max(0, Math.floor(数量)) : 0
  if (上限 <= 0 || !Array.isArray(条目列表) || 条目列表.length === 0) return []
  const 年龄段 = (人设种子键.split('|')[1] ?? '').trim()
  const 年龄数 = 年龄段 === '' ? undefined : Number(年龄段)
  const 允许风格 = 取许可风格(Number.isFinite(年龄数) ? 年龄数 : undefined)
  const 候选 = 条目列表.filter((xiang) => {
    const 风格 = typeof xiang.fengGe === 'string' ? xiang.fengGe : ''
    if (风格 === '' || 允许风格.length === 0) return true
    return 允许风格.includes(风格)
  })
  const 池 = 候选.length >= 上限 ? 候选 : 条目列表
  return [...new Set(池.map((xiang) => xiang.duanMing))]
    .sort((甲, 乙) => 稳定哈希(`${人设种子键}|${甲}`) - 稳定哈希(`${人设种子键}|${乙}`) || 甲.localeCompare(乙))
    .slice(0, 上限)
}
