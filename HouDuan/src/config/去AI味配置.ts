
function duQuFuDian(ming: string, moRen: number, zuiXiao: number, zuiDa: number): number {
  const yuan = Number(process.env[ming])
  if (!Number.isFinite(yuan)) return moRen
  return Math.max(zuiXiao, Math.min(zuiDa, yuan))
}

function duQuCiBiao(ming: string, moRen: string[]): string[] {
  const yuan = process.env[ming]
  if (yuan === undefined || yuan.trim() === '') return moRen
  try {
    const jieXi = JSON.parse(yuan) as unknown
    if (Array.isArray(jieXi)) {
      const guoLv = jieXi.filter((x): x is string => typeof x === 'string' && x.trim() !== '')
      if (guoLv.length > 0) return guoLv
    }
  } catch {
  }
  return yuan.split(',').map((x) => x.trim()).filter((x) => x !== '')
}

const MoRenCiBiao = [
  '作为 AI',
  '作为AI',
  '作为人工智能',
  '请注意',
  '注意：',
  '总结',
  '根据以上',
  '根据设定',
  '元话语',
]

const MoRenGuoLvCiBiao = [
  '作为 AI',
  '作为AI',
  '作为人工智能',
  '我很乐意帮助',
  '我很乐意为您',
  '我理解你的感受',
  '我理解您的感受',
  '很抱歉为您带来',
  '非常抱歉给您带来',
  '请问有什么可以帮',
  '有什么可以帮助您',
  '希望这能帮到您',
  '作为一个AI',
]

export const AiWeiGuoLvPeiZhi = {
  ciBiao: duQuCiBiao('QU_AI_WEI_GUO_LV_CI_BIAO', MoRenGuoLvCiBiao),
} as const

export interface AiWeiGuoLvJieGuo {
  baoLiu: string[]
  beiFengSha: string[]
}

export function guoLvAiWeiXiaoXi(xiaoXiLieBiao: readonly string[], ciBiao: readonly string[] = AiWeiGuoLvPeiZhi.ciBiao): AiWeiGuoLvJieGuo {
  const baoLiu: string[] = []
  const beiFengSha: string[] = []
  for (const tiao of xiaoXiLieBiao) {
    if (typeof tiao === 'string' && ciBiao.some((ci) => ci && tiao.includes(ci))) {
      beiFengSha.push(tiao)
    } else {
      baoLiu.push(tiao)
    }
  }
  return { baoLiu, beiFengSha }
}

export const QuAiWeiPeiZhi = {
  ciBiao: duQuCiBiao('QU_AI_WEI_CI_BIAO', MoRenCiBiao),
  caiYangBiLi: duQuFuDian('QU_AI_WEI_CAI_YANG_BI_LI', 0.1, 0, 1),
  模型抽检比例: duQuFuDian('QU_AI_WEI_MO_XING_CHOU_JIAN_BI_LI', 0.05, 0, 1),
  huiDuKaiGuan: (process.env['QU_AI_WEI_HUI_DU_QI_YONG'] || '').trim().toLowerCase() !== 'false',
} as const

export interface QuAiWeiJianChaJieGuo {
  mingZhong: string[]
  tongGuo: boolean
}

export function jianChaAiWei(wenBen: string, ciBiao: readonly string[] = QuAiWeiPeiZhi.ciBiao): QuAiWeiJianChaJieGuo {
  const mingZhong: string[] = []
  if (typeof wenBen !== 'string' || !wenBen) return { mingZhong, tongGuo: true }
  for (const ci of ciBiao) {
    if (ci && wenBen.includes(ci) && !mingZhong.includes(ci)) mingZhong.push(ci)
  }
  return { mingZhong, tongGuo: mingZhong.length === 0 }
}

export function panDuanShiFouCaiYang(suiJiShu: number = Math.random()): boolean {
  return suiJiShu < QuAiWeiPeiZhi.caiYangBiLi
}

export function panDuanShiFouMoXingChouJian(suiJiShu: number = Math.random()): boolean {
  return suiJiShu < QuAiWeiPeiZhi.模型抽检比例
}

export const quAiWeiHuiDuGuanJian = 'QU_AI_WEI_HUI_DU'

const TaoHuaCiBiao = [
  '抱抱你',
  '抱紧你',
  '你是最棒的',
  '你真棒',
  '为你骄傲',
  '我永远陪着你',
  '加油哦',
  '你值得被爱',
  '一切都会好起来的',
  '摸摸头',
  '给你一个么么哒',
  '么么哒',
]

export const TaoHuaPeiZhi = {
  ciBiao: duQuCiBiao('TAO_HUA_CI_BIAO', TaoHuaCiBiao),
  caiYangBiLi: duQuFuDian('TAO_HUA_CAI_YANG_BI_LI', 0.5, 0, 1),
} as const

export interface TaoHuaJianChaJieGuo {
  mingZhong: string[]
  tongGuo: boolean
}

export function jianChaTaoHua(wenBen: string, ciBiao: readonly string[] = TaoHuaPeiZhi.ciBiao): TaoHuaJianChaJieGuo {
  const mingZhong: string[] = []
  if (typeof wenBen !== 'string' || !wenBen) return { mingZhong, tongGuo: true }
  for (const ci of ciBiao) {
    if (ci && wenBen.includes(ci) && !mingZhong.includes(ci)) mingZhong.push(ci)
  }
  return { mingZhong, tongGuo: mingZhong.length === 0 }
}

export function panDuanTaoHuaCaiYang(suiJiShu: number = Math.random()): boolean {
  return suiJiShu < TaoHuaPeiZhi.caiYangBiLi
}

const MoRenPaiBiYinDaoCi = [
  '三个词',
  '几个词',
  '三个字',
  '几个字',
  '说到底',
  '总结',
  '归根结底',
]

const MoRenPaiBiJieGouMoShi = [
  '^(.)\\u4e0d\\1$',
  '^(.)\\u4e86\\1$',
  '^\\u6700.',
  '.\\u6700$',
]

export interface PaiBiPeiZhiJieGou {
  yinDaoCi: string[]
  jieGouMoShi: string[]
  zuiXiaoBingLieXiangShu: number
}

export const PaiBiPeiZhi: PaiBiPeiZhiJieGou = {
  yinDaoCi: duQuCiBiao('QU_AI_WEI_PAI_BI_YIN_DAO_CI', MoRenPaiBiYinDaoCi),
  jieGouMoShi: duQuCiBiao('QU_AI_WEI_PAI_BI_JIE_GOU_MO_SHI', MoRenPaiBiJieGouMoShi),
  zuiXiaoBingLieXiangShu: Math.max(2, Math.trunc(duQuFuDian('QU_AI_WEI_PAI_BI_ZUI_XIAO_XIANG', 3, 2, 8))),
}

const BingLieFenGeFu = /[\u3001,\uff0c]/
const YinHaoNeiRong = /[\u300c\u201c"]([^\u300d\u201d"]*)[\u300d\u201d"]|«([^»]*)»|《([^》]*)》/g

function chuQuYinYong(wenBen: string): string {
  return wenBen
    .replace(YinHaoNeiRong, '')
    .replace(/[\u300c\u300d\u201c\u201d"'«»《》]/g, '')
}

function qieFenBingLie(duan: string): string[] {
  return duan
    .split(BingLieFenGeFu)
    .map((xiang) => xiang.trim().replace(/[\u3002\uff01\uff1f!?\uFF0E]/g, ''))
    .filter((xiang) => xiang !== '')
}

function jieGouPiPei(xiang: string, moShi: readonly string[]): boolean {
  for (const yuan of moShi) {
    try {
      if (new RegExp(yuan).test(xiang)) return true
    } catch {
      continue
    }
  }
  return false
}

export function jianChaPaiBi(wenBen: string, peiZhi: PaiBiPeiZhiJieGou = PaiBiPeiZhi): QuAiWeiJianChaJieGuo {
  const mingZhong: string[] = []
  if (typeof wenBen !== 'string' || wenBen.trim() === '') return { mingZhong, tongGuo: true }
  const qingXi = chuQuYinYong(wenBen)
  const zuiXiao = peiZhi.zuiXiaoBingLieXiangShu

  const duanLuoList = qingXi.split(/[\u3002\uff01\uff1f\uff1b\n!?;]/).map((duan) => duan.trim()).filter(Boolean)
  for (const duan of duanLuoList) {
    const xiangLie = qieFenBingLie(duan)
    if (xiangLie.length < zuiXiao) continue

    const jieGouShu = xiangLie.filter((xiang) => jieGouPiPei(xiang, peiZhi.jieGouMoShi)).length
    if (jieGouShu >= 2 && xiangLie.length >= zuiXiao) {
      const biaoJi = `tong_gou_pai_bi:${xiangLie.slice(0, 3).join('|')}`
      if (!mingZhong.includes(biaoJi)) mingZhong.push(biaoJi)
    }

    const changDuJiHe = new Set(xiangLie.map((xiang) => [...xiang].length))
    const quanBuDuan = xiangLie.every((xiang) => {
      const chang = [...xiang].length
      return chang >= 2 && chang <= 4
    })
    if (quanBuDuan && changDuJiHe.size === 1 && xiangLie.length >= zuiXiao) {
      if (!mingZhong.includes('deng_chang_bing_lie')) mingZhong.push('deng_chang_bing_lie')
    }
  }

  for (const ci of peiZhi.yinDaoCi) {
    if (ci && qingXi.includes(ci) && /[\u3001,\uff0c]/.test(qingXi)) {
      const biaoJi = `zong_jie_yin_dao:${ci}`
      if (!mingZhong.includes(biaoJi)) mingZhong.push(biaoJi)
    }
  }

  return { mingZhong, tongGuo: mingZhong.length === 0 }
}
