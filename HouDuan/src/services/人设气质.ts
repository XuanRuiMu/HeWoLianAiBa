import { 表情人设气质词库 } from '../config/表情包配置'
import type { AIJiaoSeXinXi } from '../types'

export interface 气质记分项 {
  qiZhi: string
  fen: number
}

export function 取人设文本(jiaoSe?: Partial<AIJiaoSeXinXi>): string {
  if (!jiaoSe) return ''
  return [
    jiaoSe.xing_ge,
    jiaoSe.yan_yu_feng_ge,
    jiaoSe.xing_wei_te_dian,
    jiaoSe.bei_jing_gu_shi,
    jiaoSe.mbti_lei_xing,
    Array.isArray(jiaoSe.hua_shu) ? jiaoSe.hua_shu.join('') : '',
  ]
    .filter((x): x is string => typeof x === 'string')
    .join(' ')
    .toLowerCase()
}

export function 气质记分(jiaoSe?: Partial<AIJiaoSeXinXi>): 气质记分项[] {
  const wenBen = 取人设文本(jiaoSe)
  if (wenBen === '') return []
  const mbti = typeof jiaoSe?.mbti_lei_xing === 'string' ? jiaoSe.mbti_lei_xing.trim().toLowerCase() : ''
  const jiFen: 气质记分项[] = []
  for (const [qiZhi, ciLie] of Object.entries(表情人设气质词库)) {
    let fen = 0
    for (const ci of ciLie) {
      const jian = ci.trim().toLowerCase()
      if (jian === '' || !wenBen.includes(jian)) continue
      fen += jian === mbti ? 3 : 1
    }
    if (fen > 0) jiFen.push({ qiZhi, fen })
  }
  return jiFen.sort((jia, yi) => yi.fen - jia.fen)
}

export function tuiDaoRenSheQiZhi(jiaoSe?: Partial<AIJiaoSeXinXi>): string[] {
  const jiFen = 气质记分(jiaoSe)
  if (jiFen.length === 0) return ['通用']
  return jiFen.map((xiang) => xiang.qiZhi)
}
