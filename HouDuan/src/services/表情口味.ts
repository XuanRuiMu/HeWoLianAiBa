import { 表情通用气质, 表情用图倾向配置 } from '../config/表情包配置'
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
