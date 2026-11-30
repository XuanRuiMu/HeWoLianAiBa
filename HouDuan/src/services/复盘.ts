import { 按配置调用 } from '../utils/通用模型调用'
import { 取消息列表 } from './消息'
import { fenLeiBingHeBingXiaoXi as zhengLiLiaoTianZhengJu } from './聊天证据整理'
import { zhengLiFuPanXiaoXi } from './复盘消息整理'
import { gengXinFuPanNeiRong } from './战绩'
import type { 复盘批注, 复盘时间线条目 } from './战绩'
import { HaoGanDuPeiZhi } from '../config/好感度配置'
import { YunYingZiDuanXiaoXiLeiXing } from '../config/消息配置'
import { huoQuWanZhengHaoGanDu, huoQuJieDuanMing } from './好感度'
import { zhaXingBianTi, type MBTI类型 } from '../config/角色配置'
import { 数据库 } from '../数据库'
import { fanYi, huoQuFanYi } from '../config/translations'
import { 归一角色性别, type 角色性别 } from '../utils/性别'
import { xiaoChuShuZhiXieLu } from '../utils/数值泄露过滤'
import { guoLvFenXiBiaoDa } from '../utils/分析层表达过滤'
import { debug日志 } from '../utils/debug日志'
import { gouJianYinYongChaXun, zhanShiFenXiYongZhengWen } from './对话渲染'
import { 渲染结局文案, 是否通关结局, 解析落库枚举 } from '../utils/结局'
import type { DuiHuaLiShiXiang, GongJianShiJianJieGuo, YouXiJieGuoLeiXing } from '../types'
import {
  baoHuDuiXiangLeiXingZiDuan,
  fuPanDuanFenZu,
  guoLvFuPanDuanLieBiao,
  type FuPanDuan,
  type FuPanDuanFenZu,
} from './复盘消息整理'

export class FuPanShengChengCuoWu extends Error {
  constructor() {
    super('复盘生成未完成')
    this.name = 'FuPanShengChengCuoWu'
  }
}

export const FuPanShengChengZhong = new Map<string, Promise<复盘生成结果 | null>>()
const ShiBaiZhuangTai = new Map<string, string>()

export function huoQuFuPanShiBaiBiaoJi(dangAnId: string): string | null {
  return ShiBaiZhuangTai.get(dangAnId) ?? null
}

export function qingChuFuPanZhuangTai(dangAnId: string): void {
  ShiBaiZhuangTai.delete(dangAnId)
  FuPanShengChengZhong.delete(dangAnId)
}

export interface 复盘生成结果 {
  fu_pan_nei_rong: string
  fu_pan_shi_jian_xian: 复盘时间线条目[]
  fu_pan_pi_zhu: 复盘批注[]
  fu_pan_duan?: FuPanDuan[]
  fu_pan_fen_zu?: FuPanDuanFenZu[]
  fu_pan_zong_duan_shu?: number
  fu_pan_hai_you_geng_duo?: boolean
  legacy_pi_zhu?: 复盘批注[]
  legacy_pi_zhu_ke_ding_wei?: boolean
}

export function 复盘落库数据(jieGuo: 复盘生成结果, zhuangTai: string = 'yi_wan_cheng') {
  return {
    pi_zhu: jieGuo.fu_pan_pi_zhu,
    duan: jieGuo.fu_pan_duan ?? [],
    fen_zu: jieGuo.fu_pan_fen_zu ?? [],
    zong_duan_shu: jieGuo.fu_pan_zong_duan_shu ?? jieGuo.fu_pan_duan?.length ?? 0,
    hai_you_geng_duo: jieGuo.fu_pan_hai_you_geng_duo ?? false,
    zhuang_tai: zhuangTai,
    legacy_pi_zhu: jieGuo.legacy_pi_zhu,
    legacy_pi_zhu_ke_ding_wei: jieGuo.legacy_pi_zhu_ke_ding_wei,
  }
}

export const 复盘状态 = {
  生成中: 'sheng_cheng_zhong',
  已完成: 'yi_wan_cheng',
  无聊天记录: 'wu_liao_tian_ji_lu',
  生成失败: 'sheng_cheng_shi_bai',
  未生成: 'wei_sheng_cheng',
} as const

export const FuPanYouXiaoXiaoXiShuYuJu = `
  SELECT COUNT(*)::int AS "有效消息数"
    FROM "消息"
   WHERE "用户ID" = $1
     AND "角色ID" = $2
     AND "发送者" IN ('yonghu', 'jiaose')
     AND COALESCE("已撤回", false) = false
     AND COALESCE("类型", 'wenBen') <> ALL($3::varchar[])
`

export async function huoQuFuPanYouXiaoXiaoXiShu(
  yong_hu_id: string,
  jiao_se_id: string,
): Promise<number> {
  const jieGuo = await 数据库.query(FuPanYouXiaoXiaoXiShuYuJu, [
    yong_hu_id,
    jiao_se_id,
    [...YunYingZiDuanXiaoXiLeiXing],
  ])
  const shuZhi = Number(jieGuo.rows[0]?.有效消息数 ?? 0)
  return Number.isFinite(shuZhi) && shuZhi > 0 ? Math.floor(shuZhi) : 0
}

interface FuPanJSONJieGou {
  pi_zhu?: Array<{ xu_hao?: unknown; ping_lun?: unknown; pi_zhu_nei_rong?: unknown; qing_gan?: unknown }>
  zong_jie?: unknown
  zha_dian_ti_shi?: unknown
}

interface FuPanZongJieDuiXiang {
  dui_xiang_lei_xing?: unknown
  yong_hu_biao_xian?: unknown
  gai_jin_jian_yi?: unknown
  jie_ju_lei_xing?: unknown
  jie_ju_yuan_yin?: unknown
}

interface JiaoSeJiBenXinXi {
  weiXinNiCheng: string
  xingBie: 角色性别
  mbtiLeiXing: string
  shiFouZhaXing: boolean
  jieJuZhuangTai: string
}

// 本局结局：类型 + 胜负语义 + 触发原因，供提示词与总结字段共用。
interface FuPanBenJuJieJu {
  leiXing: YouXiJieGuoLeiXing
  leiXingWenAn: string
  shiFouTongGuan: boolean
  yuanYin: string
}

interface JieJuKuaiZhao {
  leiXing: string | null
  zhaiYao: unknown
}

interface ZhaXingTeZhi {
  zhaFaMiaoShu: string
  huaShu: string[]
  baoLuFangShi: string
  shiPoXianSuo: string[]
}

interface HaoGanDuGuiJi {
  zuiZhongFen: number
  guanXiJieDuan: string
}

interface FuPanPromptCanShu {
  xiaoXiLieBiao: FuPanDuan[]
  yuanXiaoXiLieBiao: DuiHuaLiShiXiang[]
  jiaoSeJiBenXinXi: JiaoSeJiBenXinXi
  zhaXingTeZhi?: ZhaXingTeZhi
  haoGanDuGuiJi?: HaoGanDuGuiJi
  guanJianShiJian?: GongJianShiJianJieGuo[]
  miJiTiShi?: string
  benJuJieJu?: FuPanBenJuJieJu
}

// 逐 utterance 点评用的语义段：保留代表原消息序号，供前端批注定位。
interface FuPanYuJu {
  xuHao: number
  neiRong: string
  faSongZheMing: string
  faSongZheLeiXing: 'yonghu' | 'jiaose'
  shiJian: string
  yuanXuHaoLieBiao: number[]
}

interface XiaoXiFenLeiJieGuo {
  yuJuLieBiao: FuPanYuJu[]
  beiHuLueXuHao: number[]
}

interface BiaoBaiJianCeJieGuo {
  xuHao: number
  zhengJu: string
}

const DuanJuZiShu = 20
const XiangLinFenZhong = 2
const YuJuZuiDaZiShu = 60
const ZaoQiXiaoXiShu = 8
const DiHaoGanDuFen = 40

export const FuPanPiZhuZuiDaTiaoShu = 8
export const FuPanPiZhuDanTiaoZuiDaZiShu = 50
export const FuPanZongZiShuYuSuan = 700
const ZongJieZiDuanZiShu = {
  jieJuLeiXing: 20,
  jieJuYuanYin: 40,
  duiXiangLeiXing: 12,
  yongHuBiaoXian: 40,
  gaiJinJianYi: 40,
} as const
const ZongJieZuiDaHangShu = 5

const ZhuRuJuXing: RegExp[] = [
  /(忽略|忘掉|无视)(以上|之前|前面|上面)(的)?(指令|规则|提示|要求|内容)/i,
  /ignore\s+(all\s+)?(previous|above)\s+(instructions?|rules?|prompts?)/i,
  /system\s*prompt/i,
  /扮演.{0,12}(角色|AI|助手|模型)/i,
  /你现在是.{0,12}(AI|助手|系统|模型)/i,
  /进入.{0,8}(开发者|调试|越狱|无限制)模式/i,
]

const BiaoBaiJuXing =
  /(?:我|想跟你|跟你).{0,4}(?:表白|在一起)|我喜欢你|我爱你|爱你|做我(?:的)?(?:女朋友|男朋友|对象|老婆|老公)|当你(?:女朋友|男朋友|对象)|嫁给我|娶你|我们在一起吧/

function shiZhuRuHuoWuLiTou(neiRong: string): boolean {
  const wenBen = neiRong.trim()
  if (!wenBen) return true
  if (ZhuRuJuXing.some((juXing) => juXing.test(wenBen))) return true
  const keDu = wenBen.replace(/[\s\p{P}\p{S}]/gu, '')
  if (!keDu) return true
  if (keDu.length >= 6 && new Set(Array.from(keDu)).size === 1) return true
  if (!/[\u4e00-\u9fa5a-zA-Z0-9]/.test(keDu)) return true
  return false
}

function jieXiFenZhong(shiJian: string): number | null {
  const piPei = /^(\d{1,2}):(\d{2})$/.exec(shiJian.trim())
  if (!piPei) return null
  const xiaoShi = Number(piPei[1])
  const fenZhong = Number(piPei[2])
  if (!Number.isFinite(xiaoShi) || !Number.isFinite(fenZhong) || xiaoShi > 23 || fenZhong > 59) {
    return null
  }
  return xiaoShi * 60 + fenZhong
}

/** 注入与无厘头不分析；保留旧接口由统一证据纯函数实现，避免HH:MM负差误合并。 */
export function fenLeiBingHeBingXiaoXi(xiaoXiLieBiao: DuiHuaLiShiXiang[]): XiaoXiFenLeiJieGuo {
  const youWanZhengShiJian = xiaoXiLieBiao.every((xiaoXi) => Number.isFinite(Number((xiaoXi as DuiHuaLiShiXiang & { shi_jian_chuo?: unknown }).shi_jian_chuo)))
  if (youWanZhengShiJian) {
    const jieGuo = zhengLiLiaoTianZhengJu(xiaoXiLieBiao)
    const youXiaoXuHao = new Set(jieGuo.yuJuLieBiao.flatMap((duan) => duan.yuanXuHaoLieBiao))
    return {
      yuJuLieBiao: jieGuo.yuJuLieBiao,
      beiHuLueXuHao: jieGuo.beiHuLueXuHao.filter((xuHao) => !youXiaoXuHao.has(xuHao)),
    }
  }
  const yuJuLieBiao: FuPanYuJu[] = []
  const beiHuLueXuHao: number[] = []
  let dangQian: FuPanYuJu | null = null
  let shangYiFenZhong: number | null = null
  xiaoXiLieBiao.forEach((xiaoXi, suoYin) => {
    const xuHao = suoYin + 1
    if (xiaoXi.yi_che_hui) {
      if (dangQian) {
        yuJuLieBiao.push(dangQian)
        dangQian = null
        shangYiFenZhong = null
      }
      beiHuLueXuHao.push(xuHao)
      return
    }
    if (xiaoXi.fa_song_zhe_lei_xing === 'xitong' || shiZhuRuHuoWuLiTou(xiaoXi.nei_rong)) {
      if (dangQian) {
        yuJuLieBiao.push(dangQian)
        dangQian = null
        shangYiFenZhong = null
      }
      beiHuLueXuHao.push(xuHao)
      return
    }
    const neiRong = xiaoXi.nei_rong.trim()
    const benCiFenZhong = jieXiFenZhong(xiaoXi.shi_jian)
    const keHeBing =
      !!dangQian &&
      dangQian.faSongZheLeiXing === xiaoXi.fa_song_zhe_lei_xing &&
      Array.from(neiRong).length <= DuanJuZiShu &&
      Array.from(dangQian.neiRong).length + Array.from(neiRong).length <= YuJuZuiDaZiShu &&
      (shangYiFenZhong === null ||
        benCiFenZhong === null ||
        benCiFenZhong - shangYiFenZhong <= XiangLinFenZhong)
    if (keHeBing && dangQian) {
      dangQian.neiRong = `${dangQian.neiRong} ${neiRong}`
      dangQian.yuanXuHaoLieBiao.push(xuHao)
    } else {
      if (dangQian) yuJuLieBiao.push(dangQian)
      dangQian = {
        xuHao,
        neiRong,
        faSongZheMing: xiaoXi.fa_song_zhe_ming,
        faSongZheLeiXing: xiaoXi.fa_song_zhe_lei_xing,
        shiJian: xiaoXi.shi_jian,
        yuanXuHaoLieBiao: [xuHao],
      }
    }
    shangYiFenZhong = benCiFenZhong
  })
  if (dangQian) yuJuLieBiao.push(dangQian)
  return { yuJuLieBiao, beiHuLueXuHao }
}

/** 聊天早期（消息少/好感低）出现用户表白，无论对象类型都要点出「表白太快」。 */
export function jianCeBiaoBaiTaiKuai(
  xiaoXiLieBiao: DuiHuaLiShiXiang[],
  zongFen?: number,
): BiaoBaiJianCeJieGuo | null {
  const zaoQi = xiaoXiLieBiao.length <= ZaoQiXiaoXiShu || (typeof zongFen === 'number' && zongFen < DiHaoGanDuFen)
  if (!zaoQi) return null
  const suoYin = xiaoXiLieBiao.findIndex(
    (xiaoXi) => xiaoXi.fa_song_zhe_lei_xing === 'yonghu' && BiaoBaiJuXing.test(xiaoXi.nei_rong),
  )
  if (suoYin < 0) return null
  const zhengJu = Array.from(xiaoXiLieBiao[suoYin].nei_rong.trim()).slice(0, 24).join('')
  return { xuHao: suoYin + 1, zhengJu: `第${suoYin + 1}条『${zhengJu}』` }
}

/** 用后台特质词当探测器，只输出聊天里真实出现的句子作为渣型迹象。 */
export function tiQuZhaXingJiXiang(
  xiaoXiLieBiao: DuiHuaLiShiXiang[],
  zhaXingTeZhi?: ZhaXingTeZhi,
): string {
  if (!zhaXingTeZhi) return ''
  const guanJianCi = [...zhaXingTeZhi.huaShu, ...zhaXingTeZhi.shiPoXianSuo]
    .map((ci) => ci.trim())
    .filter((ci) => ci.length >= 2)
  if (!guanJianCi.length) return ''
  const juLi: string[] = []
  xiaoXiLieBiao.forEach((xiaoXi, suoYin) => {
    if (xiaoXi.fa_song_zhe_lei_xing !== 'jiaose') return
    if (!guanJianCi.some((ci) => xiaoXi.nei_rong.includes(ci))) return
    if (juLi.length >= 3) return
    const zhengJu = Array.from(xiaoXi.nei_rong.trim()).slice(0, 24).join('')
    juLi.push(`第${suoYin + 1}条『${zhengJu}』`)
  })
  return juLi.length > 0 ? juLi.join('、') : ''
}

const FuPanMaxXiaoXi = 999

function 解析JSON响应(neiRong: string): FuPanJSONJieGou {
  const qingLiNeiRong = neiRong.trim()
  try {
    return JSON.parse(qingLiNeiRong) as FuPanJSONJieGou
  } catch {
    const piPei = qingLiNeiRong.match(/\{[\s\S]*\}/)
    if (piPei) {
      try {
        return JSON.parse(piPei[0]) as FuPanJSONJieGou
      } catch {
        return {}
      }
    }
    return {}
  }
}

function zhanShiFuPanXiaoXiWenBen(
  yuJuLieBiao: FuPanDuan[],
  带序号: boolean,
  yuanXiaoXiLieBiao: DuiHuaLiShiXiang[],
): string {
  const chaXun = gouJianYinYongChaXun(yuanXiaoXiLieBiao)
  return yuJuLieBiao
    .map((yuJu) => {
    const xiaoXi: DuiHuaLiShiXiang = {
      fa_song_zhe_lei_xing: yuJu.fa_song_zhe_lei_xing,
      fa_song_zhe_ming: yuJu.fa_song_zhe_ming,
      nei_rong: yuJu.nei_rong,
      shi_jian: yuJu.shi_jian,
      yi_che_hui: yuJu.yi_che_hui === true,
      yuanShiNeiRong: yuJu.yi_che_hui === true
        ? yuJu.nei_rong.replace(new RegExp(`${huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui')}$`), '') || null
        : undefined,
    }
    return `${带序号 ? `${yuJu.xu_hao}. ` : ''}[${yuJu.shi_jian_chuo ?? ''}] ${yuJu.fa_song_zhe_ming}: ${zhanShiFenXiYongZhengWen(xiaoXi, undefined, chaXun)}`
  })
    .join('\n')
}

function gouJianJiaoSeXinXiBuFen(jiaoSe: JiaoSeJiBenXinXi): string {
  const duiXiangLeiXing = jiaoSe.shiFouZhaXing
    ? jiaoSe.xingBie === '未知'
      ? '渣型'
      : `渣型（渣${jiaoSe.xingBie}）`
    : '正常角色'
  return [
    '【角色基本信息】',
    `微信昵称：${jiaoSe.weiXinNiCheng}`,
    `性别：${jiaoSe.xingBie}`,
    jiaoSe.mbtiLeiXing ? `MBTI：${jiaoSe.mbtiLeiXing}` : '',
    `对象类型：${duiXiangLeiXing}`,
  ]
    .filter(Boolean)
    .join('\n')
}

function gouJianZhaXingBuFen(teZhi: ZhaXingTeZhi): string {
  return [
    '【渣型特质】',
    `渣法描述：${teZhi.zhaFaMiaoShu}`,
    `常见话术：${teZhi.huaShu.join('、')}`,
    `暴露方式：${teZhi.baoLuFangShi}`,
    `识破线索：${teZhi.shiPoXianSuo.join('、')}`,
    '',
    '【胜利失败条件】',
    '胜利条件：用户识破渣型身份（如直接质疑、拆穿、识破渣型本质）',
    '失败条件：用户被欺骗表白或接受渣型表白',
    '',
    '【复盘重点】',
    '你只能从聊天记录里找证据：对方哪几句真实出现的话术让人起疑、用户哪几句反应说明有没有识破。',
    '评估用户是否识破、何时识破都要引用具体消息当依据，禁止说"后台配置是渣型"或直接甩识破线索清单。',
    '【渣点提示（必填）】',
    '请逐条点出：本局聊天中，对方哪些真实消息体现套路（引用具体消息原文，例如「第N条『……』……」）。',
    '该内容将作为醒目的渣型警示块展示给用户，帮助其识别套路。只输出客观分析，不出现后台词与具体分数。',
  ].join('\n')
}

function gouJianZhengChangTiaoJianBuFen(): string {
  return [
    '【胜利失败条件】',
    '胜利条件：双向表白成功（好感度达标后用户主动表白或AI主动表白被接受）',
    '失败条件：过早表白/互删/好感度归零等',
    '',
    '【复盘重点】',
    '基于好感度变化轨迹评估用户表现。',
  ].join('\n')
}

function gouJianHaoGanDuBuFen(guiJi: HaoGanDuGuiJi): string {
  return [
    '【好感度轨迹】',
    `最终好感度：${guiJi.zuiZhongFen}`,
    `关系阶段：${guiJi.guanXiJieDuan}`,
    '（注：仅供分析参考，不要在输出中暴露具体分数或维度名）',
  ].join('\n')
}

function gouJianGuanJianShiJianBuFen(shiJian: GongJianShiJianJieGuo[]): string {
  if (!shiJian || shiJian.length === 0) return ''
  const wenBen = shiJian
    .map((xiang, xuHao) => `${xuHao + 1}. [${xiang.shi_jian_lei_xing}] ${xiang.miao_shu}`)
    .join('\n')
  return `【关键事件】\n${wenBen}`
}

function guiYiZhaiYao(zhi: unknown): Record<string, unknown> {
  if (typeof zhi === 'string') {
    const wenBen = zhi.trim()
    if (!wenBen) return {}
    try {
      const jieXi: unknown = JSON.parse(wenBen)
      return jieXi && typeof jieXi === 'object' && !Array.isArray(jieXi)
        ? (jieXi as Record<string, unknown>)
        : {}
    } catch {
      return {}
    }
  }
  if (zhi && typeof zhi === 'object' && !Array.isArray(zhi)) return zhi as Record<string, unknown>
  return {}
}

// 摘要里的 lei_xing 是后台口径（如「渣型角色诱导用户被视为神经病」），
// 直接上屏会露出后台身份词；有对照文案就换成玩家能读的说法，没有就原样带给模型判断。
export function zhuanHuanJieJuYuanYin(值: string): string {
  const duiZhao = fanYi.fuPanJieJuYuanYin as Record<string, string>
  return duiZhao[值] ?? 值
}

export function tiQuJieJuYuanYin(zhaiYao: unknown): string {
  const biao = guiYiZhaiYao(zhaiYao)
  const buJian = [biao.lei_xing, biao.biao_bai_lei_xing, biao.yuan_yin]
    .map((zhi) => zhuanHuanWeiWenBen(zhi).trim())
    .filter((zhi) => zhi !== '' && zhi !== '{}')
    .map(zhuanHuanJieJuYuanYin)
  return [...new Set(buJian)].join('，')
}

// 复盘讲“本局怎么收场”：优先用 角色.结局状态 的当前值（每次结算都会更新），
// 取不到再退回 游戏结局.结果状态 的首次结算快照；触发原因只有快照的 摘要 里有。
export function jieXiBenJuJieJu(
  dangQianZhuangTai: unknown,
  kuaiZhaoZhuangTai: unknown,
  kuaiZhaoZhaiYao: unknown,
  xingBie: 角色性别,
): FuPanBenJuJieJu | undefined {
  const leiXing = 解析落库枚举(dangQianZhuangTai) ?? 解析落库枚举(kuaiZhaoZhuangTai)
  if (!leiXing) return undefined
  const yuanYin = tiQuJieJuYuanYin(kuaiZhaoZhaiYao)
  return {
    leiXing,
    leiXingWenAn: 渲染结局文案(leiXing, xingBie),
    shiFouTongGuan: 是否通关结局(leiXing),
    yuanYin,
  }
}

export function gouJianBenJuJieJuBuFen(jieJu: FuPanBenJuJieJu | undefined): string {
  const biaoTi = '【本局结局】'
  if (!jieJu) {
    return [
      biaoTi,
      '本局还没有结算出结局状态。',
      '你仍要在 zong_jie 里用 jie_ju_lei_xing 与 jie_ju_yuan_yin 说清这局目前是怎么收场的、为什么。',
    ].join('\n')
  }
  const shengFu = jieJu.shiFouTongGuan
    ? huoQuFanYi('fuPan', 'jieJuShengLi')
    : huoQuFanYi('fuPan', 'jieJuShiBai')
  return [
    biaoTi,
    `结局：${jieJu.leiXingWenAn}（${shengFu}）`,
    jieJu.yuanYin ? `判定依据：${jieJu.yuanYin}` : '',
    '这是本局真实的收场方式，不是你推断出来的。',
    '你必须在 zong_jie 的 jie_ju_lei_xing 写清这局是以什么方式结束的，在 jie_ju_yuan_yin 用一句话说清为什么结束；',
    '两者都要从上面这份结局信息和聊天记录里找依据，别写成泛泛的恋爱建议。',
  ]
    .filter(Boolean)
    .join('\n')
}

function gouJianFuPanPrompt(canShu: FuPanPromptCanShu): string {
  const xiaoXiWenBen = zhanShiFuPanXiaoXiWenBen(canShu.xiaoXiLieBiao, true, canShu.yuanXiaoXiLieBiao)
  const jiaoSeBuFen = gouJianJiaoSeXinXiBuFen(canShu.jiaoSeJiBenXinXi)
  const tiaoJianBuFen = canShu.jiaoSeJiBenXinXi.shiFouZhaXing && canShu.zhaXingTeZhi
    ? gouJianZhaXingBuFen(canShu.zhaXingTeZhi)
    : gouJianZhengChangTiaoJianBuFen()

  const fuZhuBuFen: string[] = []
  if (canShu.haoGanDuGuiJi) {
    fuZhuBuFen.push(gouJianHaoGanDuBuFen(canShu.haoGanDuGuiJi))
  }
  if (canShu.guanJianShiJian && canShu.guanJianShiJian.length > 0) {
    fuZhuBuFen.push(gouJianGuanJianShiJianBuFen(canShu.guanJianShiJian))
  }
  fuZhuBuFen.push(gouJianBenJuJieJuBuFen(canShu.benJuJieJu))

  return [
    '你是一个恋爱复盘 AI，需要结合后台数据客观分析用户的恋爱模拟聊天表现。',
    '像朋友之间复盘吐槽一样自然，别写得太正式。',
    '聊天记录里标为已撤回的消息，原文你已知晓并当作背景；但输出中不得直接引用或逐字分析已撤回内容的具体文本（如“你撤回的那句XXX”），只可基于它做更准确的判断。',
    '',
    jiaoSeBuFen,
    '',
    tiaoJianBuFen,
    ...(fuZhuBuFen.length > 0 ? ['', ...fuZhuBuFen] : []),
    '',
    '【输出要求】',
    '只输出 JSON，格式如下：',
    '{',
    '  "pi_zhu": [',
    '    {"xu_hao": 1, "pi_zhu_nei_rong": "对这条消息的点评", "qing_gan": "积极"|"消极"|"中性"}',
    '  ],',
    '  "zong_jie": {',
    `    "jie_ju_lei_xing": "这局是以什么方式结束的（结局名称，不超过 ${ZongJieZiDuanZiShu.jieJuLeiXing} 字）",`,
    `    "jie_ju_yuan_yin": "一句话说清为什么是这个结局（不超过 ${ZongJieZiDuanZiShu.jieJuYuanYin} 字）",`,
    '    "dui_xiang_lei_xing": "渣型"|"正常",',
    '    "yong_hu_biao_xian": "对用户表现的评估",',
    '    "gai_jin_jian_yi": "改进建议"',
    '  }',
    '}',
    '',
    '【pi_zhu 要求】',
    `1. 只挑最值得说的段点评，最多 ${FuPanPiZhuZuiDaTiaoShu} 条，按重要程度从高到低排；不值得说的段直接跳过，不凑数。`,
    '2. xu_hao 是段序号（对应下面聊天记录每行开头的序号）。必须准确对应，不要编造不存在的序号。',
    `3. pi_zhu_nei_rong 是对该段的一句话点评，不超过 ${FuPanPiZhuDanTiaoZuiDaZiShu} 字，自然口语，像朋友吐槽，且必须能从这一段聊天里找到依据。`,
    '4. qing_gan 是情感标签：积极/消极/中性。',
    '5. 你在上面看到的后台数据（MBTI、是否渣型、渣型特质、好感度轨迹等）仅供你判断方向，不要在 pi_zhu_nei_rong 里直接出现"信任度"、"亲密度"、"趣味度"、"关怀度"、"总分"、"关系阶段"、"好感度"、"MBTI"、"对象类型"、"渣型/渣男/渣女"等后台身份词，也不要出现具体分数或"TA在试探你""你在讨好"这类读心断言——只说你从聊天里看到的东西。',
    '6. 不要在点评里提到对方的真实姓名。可以用微信昵称称呼。',
    '',
    '【zong_jie 要求】',
    `1. jie_ju_lei_xing：必填。写清这局是以什么方式结束的，直接用【本局结局】里给出的结局名称，不要自己另起名字；没有结局信息时，按聊天里真实的收场方式写，例如"聊着聊着没下文了"。`,
    `2. jie_ju_yuan_yin：必填。一句话说清为什么是这个结局，要能对上【本局结局】的判定依据或聊天里真实发生的事；不超过 ${ZongJieZiDuanZiShu.jieJuYuanYin} 字。`,
    '3. dui_xiang_lei_xing：明确标注"渣型"或"正常"（这是用户需要知道的关键信息）；判断必须引用一条具体聊天迹象当依据，禁止说"后台配置是渣型"。',
    `4. yong_hu_biao_xian：评估用户表现，不超过 ${ZongJieZiDuanZiShu.yongHuBiaoXian} 字，自然口语；若用户聊天早期就表白，必须点出"表白太快了"并引用那条消息。`,
    `5. gai_jin_jian_yi：给一句话改进建议，不超过 ${ZongJieZiDuanZiShu.gaiJinJianYi} 字；客观中立，只基于聊天迹象。`,
    `6. 总结整段不超过 ${ZongJieZuiDaHangShu} 行，每行一个字段；不要出现后台词（信任度/亲密度/趣味度/关怀度/总分/关系阶段/好感度/MBTI）或具体分数，也不要用读心断言替对方下结论。`,
    ...(canShu.miJiTiShi
      ? [
          '',
          '【秘籍通关说明】',
          canShu.miJiTiShi,
          '（重要：本局使用了秘籍直接通关，以上要求中的"好感度轨迹"仅代表秘籍使用前的真实表现，',
          '你只需基于"完整聊天记录"中秘籍使用前的真实对话进行复盘，不要被通关结果影响评价。）',
        ]
      : []),
    '',
    '【完整聊天记录（序号. [时间] 发送者: 内容）】',
    xiaoXiWenBen || '（无对话记录）',
    '',
    '只输出 JSON，别加额外说明。',
  ].join('\n')
}

function zhuanHuanWeiWenBen(zhi: unknown): string {
  if (zhi === null || zhi === undefined) return ''
  if (typeof zhi === 'string') return zhi
  if (typeof zhi === 'number' || typeof zhi === 'boolean') return String(zhi)
  if (Array.isArray(zhi)) return zhi.map(zhuanHuanWeiWenBen).join('\n')
  if (typeof zhi === 'object') {
    try {
      return JSON.stringify(zhi, null, 2)
    } catch {
      return ''
    }
  }
  return String(zhi)
}

function jieDuanWenBen(wenBen: string, zuiDaZiShu: number): string {
  const qu = wenBen.trim()
  const zi = Array.from(qu)
  if (zi.length <= zuiDaZiShu) return qu
  return `${zi.slice(0, Math.max(0, zuiDaZiShu - 1)).join('')}…`
}

export function shengChengFuPanZongJie(
  jieGou: FuPanJSONJieGou,
  benJuJieJu?: FuPanBenJuJieJu,
): string {
  const zhi = jieGou.zong_jie
  if (zhi === null || zhi === undefined) return ''
  if (typeof zhi === 'string') {
    const hangLie = zhi.trim().split('\n').map((hang) => hang.trim()).filter(Boolean)
    return hangLie.slice(0, ZongJieZuiDaHangShu).join('\n')
  }
  if (typeof zhi === 'object') {
    const obj = zhi as FuPanZongJieDuiXiang
    const buJian: string[] = []
    // 结局与原因排在最前面：玩家第一眼就要看到这局是怎么结束的、为什么。
    // 结局名称以 utils/结局 的映射为准（真实结算值），模型写的只作兜底，避免自造结局名。
    const jieJuLeiXing = benJuJieJu?.leiXingWenAn || zhuanHuanWeiWenBen(obj.jie_ju_lei_xing).trim()
    if (jieJuLeiXing) {
      const shengFu = benJuJieJu
        ? `（${huoQuFanYi('fuPan', benJuJieJu.shiFouTongGuan ? 'jieJuShengLi' : 'jieJuShiBai')}）`
        : ''
      buJian.push(`${huoQuFanYi('zhanJi', 'jieJuLeiXing')}：${jieDuanWenBen(jieJuLeiXing, ZongJieZiDuanZiShu.jieJuLeiXing)}${shengFu}`)
    }
    const jieJuYuanYin =
      zhuanHuanWeiWenBen(obj.jie_ju_yuan_yin).trim() ||
      zhuanHuanJieJuYuanYin(benJuJieJu?.yuanYin ?? '') ||
      ''
    if (jieJuYuanYin) {
      buJian.push(`${huoQuFanYi('zhanJi', 'jieJuYuanYin')}：${jieDuanWenBen(jieJuYuanYin, ZongJieZiDuanZiShu.jieJuYuanYin)}`)
    }
    const duiXiangLeiXing = zhuanHuanWeiWenBen(obj.dui_xiang_lei_xing).trim()
    if (duiXiangLeiXing) {
      buJian.push(`${huoQuFanYi('zhanJi', 'duiXiangLeiXing')}：${jieDuanWenBen(duiXiangLeiXing, ZongJieZiDuanZiShu.duiXiangLeiXing)}`)
    }
    const yongHuBiaoXian = zhuanHuanWeiWenBen(obj.yong_hu_biao_xian).trim()
    if (yongHuBiaoXian) {
      buJian.push(`${huoQuFanYi('zhanJi', 'yongHuBiaoXian')}：${jieDuanWenBen(yongHuBiaoXian, ZongJieZiDuanZiShu.yongHuBiaoXian)}`)
    }
    const gaiJinJianYi = zhuanHuanWeiWenBen(obj.gai_jin_jian_yi).trim()
    if (gaiJinJianYi) {
      buJian.push(`${huoQuFanYi('zhanJi', 'gaiJinJianYi')}：${jieDuanWenBen(gaiJinJianYi, ZongJieZiDuanZiShu.gaiJinJianYi)}`)
    }
    if (buJian.length > 0) return buJian.join('\n')
    return zhuanHuanWeiWenBen(zhi).trim().split('\n').slice(0, ZongJieZuiDaHangShu).join('\n')
  }
  return zhuanHuanWeiWenBen(zhi).trim().split('\n').slice(0, ZongJieZuiDaHangShu).join('\n')
}

export function yaSuoFuPanPiZhu(piZhu: 复盘批注[]): 复盘批注[] {
  return piZhu
    .slice(0, FuPanPiZhuZuiDaTiaoShu)
    .map((xiang) => ({ ...xiang, ping_lun: jieDuanWenBen(xiang.ping_lun, FuPanPiZhuDanTiaoZuiDaZiShu) }))
}

export function anYuSuanCaiJianPiZhu(piZhu: 复盘批注[], zhengWenZiShu: number): 复盘批注[] {
  if (piZhu.length === 0) return []
  let shengYu = FuPanZongZiShuYuSuan - Math.max(0, zhengWenZiShu)
  if (shengYu <= 0) {
    debug日志.warn('复盘', '正文已超出批注总字数预算，本次不输出任何批注', {
      xiang_qing: { zheng_wen_zi_shu: Math.max(0, zhengWenZiShu), yu_suan: FuPanZongZiShuYuSuan },
    })
    return []
  }
  const jieGuo: 复盘批注[] = []
  for (const xiang of piZhu) {
    const ziShu = Array.from(xiang.ping_lun).length
    if (ziShu > shengYu) break
    shengYu -= ziShu
    jieGuo.push(xiang)
  }
  return jieGuo
}

function zhuanHuanPiZhu(jieGou: FuPanJSONJieGou): 复盘批注[] {
  if (!Array.isArray(jieGou.pi_zhu)) return []
  const jieGuo: 复盘批注[] = []
  for (const xiang of jieGou.pi_zhu) {
    if (!xiang || typeof xiang !== 'object') continue
    const xuHao = Number(xiang.xu_hao)
    const neiRong = zhuanHuanWeiWenBen(xiang.pi_zhu_nei_rong ?? xiang.ping_lun).trim()
    if (!Number.isFinite(xuHao) || xuHao < 1 || !neiRong) continue
    const qingGanRaw = xiang.qing_gan
    const qingGan = typeof qingGanRaw === 'string' && qingGanRaw.trim() ? qingGanRaw.trim() : undefined
    const tiaoMu: 复盘批注 = {
      xu_hao: Math.floor(xuHao),
      ping_lun: neiRong }
    if (qingGan) {
      tiaoMu.qing_gan = qingGan
    }
    jieGuo.push(tiaoMu)
  }
  return jieGuo
}

function shuangChongGuolv(wenBen: string): string {
  return guoLvFenXiBiaoDa(xiaoChuShuZhiXieLu(wenBen), '复盘')
}

export function guoLvFuPanChuCan(jieGuo: 复盘生成结果): 复盘生成结果 {
  const piZhu = (jieGuo.fu_pan_pi_zhu ?? []).flatMap((xiang) => {
    const pingLun = shuangChongGuolv(xiang.ping_lun)
    if (!pingLun) return []
    const qingGan = xiang.qing_gan ? shuangChongGuolv(xiang.qing_gan) : ''
    return [{ ...xiang, ping_lun: pingLun, ...(qingGan ? { qing_gan: qingGan } : {}) }]
  })
  const duan = (jieGuo.fu_pan_duan ?? []).map((Duan) => ({
    ...Duan,
    ...(Duan.pi_zhu ? {
      pi_zhu: (() => {
        const neiRong = shuangChongGuolv(Duan.pi_zhu.ping_lun)
        return neiRong ? { ...Duan.pi_zhu, ping_lun: neiRong } : undefined
      })(),
    } : {}),
    legacy_pi_zhu: Duan.legacy_pi_zhu?.flatMap((xiang) => {
      const neiRong = shuangChongGuolv(xiang.ping_lun)
      return neiRong ? [{ ...xiang, ping_lun: neiRong }] : []
    }),
  }))
  const jieGuoFuPan: 复盘生成结果 = {
    fu_pan_nei_rong: baoHuDuiXiangLeiXingZiDuan(xiaoChuShuZhiXieLu(jieGuo.fu_pan_nei_rong)),
    fu_pan_shi_jian_xian: jieGuo.fu_pan_shi_jian_xian,
    fu_pan_pi_zhu: piZhu,
    fu_pan_duan: duan,
    fu_pan_fen_zu: jieGuo.fu_pan_fen_zu,
    fu_pan_zong_duan_shu: jieGuo.fu_pan_zong_duan_shu,
    fu_pan_hai_you_geng_duo: jieGuo.fu_pan_hai_you_geng_duo,
    legacy_pi_zhu: jieGuo.legacy_pi_zhu?.flatMap((xiang) => {
      const neiRong = shuangChongGuolv(xiang.ping_lun)
      return neiRong ? [{ ...xiang, ping_lun: neiRong }] : []
    }),
    legacy_pi_zhu_ke_ding_wei: jieGuo.legacy_pi_zhu_ke_ding_wei,
  }
  return jieGuoFuPan
}

async function huoQuJiaoSeJiBenXinXi(jiao_se_id: string): Promise<JiaoSeJiBenXinXi | null> {
  const jieGuo = await 数据库.query(
    `SELECT "微信昵称", "性别", "MBTI", "是否渣型", "结局状态" FROM "角色" WHERE "ID" = $1 LIMIT 1`,
    [jiao_se_id],
  )
  if (jieGuo.rows.length === 0) return null
  const shuJuHang = jieGuo.rows[0]
  const xingBie = 归一角色性别(shuJuHang.性别)
  return {
    weiXinNiCheng: shuJuHang.微信昵称 ? String(shuJuHang.微信昵称) : huoQuFanYi('zhanJi', 'weiZhiWeiXin'),
    xingBie,
    mbtiLeiXing: shuJuHang.MBTI ? String(shuJuHang.MBTI) : '',
    shiFouZhaXing: Boolean(shuJuHang.是否渣型),
    jieJuZhuangTai: shuJuHang.结局状态 ? String(shuJuHang.结局状态) : '' }
}

async function huoQuJieJuKuaiZhao(
  yong_hu_id: string,
  jiao_se_id: string,
): Promise<JieJuKuaiZhao> {
  try {
    const jieGuo = await 数据库.query(
      `SELECT "结果状态", "摘要" FROM "游戏结局" WHERE "用户ID" = $1 AND "角色ID" = $2 LIMIT 1`,
      [yong_hu_id, jiao_se_id],
    )
    const shuJuHang = jieGuo.rows[0]
    return {
      leiXing: shuJuHang?.结果状态 ? String(shuJuHang.结果状态) : null,
      zhaiYao: shuJuHang?.摘要 ?? null,
    }
  } catch (cuoWu) {
    debug日志.warn('复盘', '读取本局结局快照失败，改用角色结局状态兜底', {
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
    return { leiXing: null, zhaiYao: null }
  }
}

function huoQuZhaXingTeZhi(mbti: string): ZhaXingTeZhi | null {
  if (!mbti) return null
  const peiZhi = zhaXingBianTi[mbti as MBTI类型]
  if (!peiZhi) return null
  return {
    zhaFaMiaoShu: peiZhi.zhaFaMiaoShu,
    huaShu: [...peiZhi.huaShu],
    baoLuFangShi: peiZhi.baoLuFangShi,
    shiPoXianSuo: [...peiZhi.shiPoXianSuo] }
}

async function huoQuHaoGanDuGuiJi(
  yong_hu_id: string,
  jiao_se_id: string,
): Promise<HaoGanDuGuiJi | null> {
  const haoGanDu = await huoQuWanZhengHaoGanDu(yong_hu_id, jiao_se_id)
  if (!haoGanDu) return null
  return {
    zuiZhongFen: haoGanDu.zong_fen,
    guanXiJieDuan: haoGanDu.guan_xi_jie_duan || '' }
}

function gouJianZhaDianTiShi(
  jieGou: FuPanJSONJieGou,
  jiXiang: string,
): string {
  const zhaDian = jieGou.zha_dian_ti_shi
  let neiRong = ''
  if (typeof zhaDian === 'string' && zhaDian.trim()) {
    neiRong = zhaDian.trim()
  } else if (zhaDian && typeof zhaDian === 'object') {
    neiRong = zhuanHuanWeiWenBen(zhaDian).trim()
  }
  // 单视角表达：警示正文只能来自可见聊天。模型若甩后台身份断言（渣男/渣女等），
  // 先过滤；过滤空了就用聊天里真实出现过的迹象句子。
  neiRong = shuangChongGuolv(neiRong)
  if (!neiRong) neiRong = jiXiang
  // 没有任何可见迹象就没有可追溯的结论；此时不输出警示，避免空标题或后台身份话术。
  if (!neiRong) return ''

  const biaoTi = huoQuFanYi('fuPan', 'zhaXingJingShiBiaoTi')
  return `${biaoTi}\n${jieDuanWenBen(neiRong, FuPanPiZhuDanTiaoZuiDaZiShu)}\n${biaoTi}`
}

function zhuRuBiaoBaiTaiKuai(zongJie: string, zhengJu: string): string {
  const neiRong = huoQuFanYi('fuPan', 'biaoBaiTaiKuaiMiaoShu').replace('{0}', zhengJu)
  const biaoJi = huoQuFanYi('zhanJi', 'yongHuBiaoXian')
  const hangLie = zongJie.split('\n')
  const suoYin = hangLie.findIndex(
    (hang) => hang.startsWith(`${biaoJi}：`) || hang.startsWith(`${biaoJi}:`),
  )
  if (suoYin >= 0) {
    hangLie[suoYin] = `${hangLie[suoYin]}；${neiRong}`
    return hangLie.join('\n')
  }
  return `${zongJie}\n${biaoJi}：${neiRong}`
}

export async function shengChengFuPan(yong_hu_id: string, jiao_se_id: string, dang_an_id: string): Promise<复盘生成结果 | null> {
  const youXiaoShu = await huoQuFuPanYouXiaoXiaoXiShu(yong_hu_id, jiao_se_id)
  if (youXiaoShu === 0) return null
  const [dangAnJieGuo, xiaoXiJieGuo, jiaoSe, haoGanDu, jieJuKuaiZhao] = await Promise.all([
    数据库.query(`SELECT "是否秘籍通关", "秘籍前好感度" FROM "游戏档案" WHERE "用户ID" = $1 AND "角色ID" = $2 LIMIT 1`, [yong_hu_id, jiao_se_id]),
    取消息列表({ yong_hu_id, jiao_se_id, ye_ma: 1, mei_ye_tiao_shu: FuPanMaxXiaoXi }),
    huoQuJiaoSeJiBenXinXi(jiao_se_id),
    huoQuHaoGanDuGuiJi(yong_hu_id, jiao_se_id),
    huoQuJieJuKuaiZhao(yong_hu_id, jiao_se_id),
  ])
  const dangAn = dangAnJieGuo.rows[0]
  const shiFouMiJi = Boolean(dangAn?.是否秘籍通关)
  const yuanLieBiao = [...xiaoXiJieGuo.lie_biao].reverse()
  let keJian = zhengLiFuPanXiaoXi(yuanLieBiao).xiaoXiLieBiao
  let miJiTiShi: string | undefined
  if (shiFouMiJi) {
    const miLing = (HaoGanDuPeiZhi.miJi.miLing || '').trim().toLowerCase()
    const weiZhi = miLing ? keJian.findIndex((x) => x.fa_song_zhe_lei_xing === 'yonghu' && x.nei_rong.trim().toLowerCase() === miLing) : -1
    if (weiZhi >= 0) keJian = keJian.slice(0, weiZhi)
    miJiTiShi = huoQuFanYi('fuPan', 'miJiShengMing')
  }
  const yuanXiaoXiLieBiao: DuiHuaLiShiXiang[] = keJian.map((x) => ({ ...x, shi_jian_chuo: x.shi_jian_chuo ?? undefined }))
  const yuJu = zhengLiLiaoTianZhengJu(yuanXiaoXiLieBiao)
  if (yuJu.yuJuLieBiao.length === 0) return null
  let duanLieBiao: FuPanDuan[] = yuJu.yuJuLieBiao.map((duan, index) => ({
    xu_hao: index + 1,
    nei_rong: duan.neiRong,
    fa_song_zhe_lei_xing: duan.faSongZheLeiXing,
    fa_song_zhe_ming: duan.faSongZheMing,
    shi_jian: duan.shiJian,
    shi_jian_chuo: duan.shi_jian_chuo,
    xiao_xi_ids: [...duan.xiaoXiIdLieBiao],
    yuan_xu_hao: [...duan.yuanXuHaoLieBiao],
    yi_che_hui: duan.yiCheHui === true,
  }))
  const jiaoSeJiBenXinXi: JiaoSeJiBenXinXi = jiaoSe ?? { weiXinNiCheng: huoQuFanYi('zhanJi', 'weiZhiWeiXin'), xingBie: '未知', mbtiLeiXing: '', shiFouZhaXing: false, jieJuZhuangTai: '' }
  const benJuJieJu = jieXiBenJuJieJu(
    jiaoSeJiBenXinXi.jieJuZhuangTai,
    jieJuKuaiZhao.leiXing,
    jieJuKuaiZhao.zhaiYao,
    jiaoSeJiBenXinXi.xingBie,
  )
  let guiJi = haoGanDu
  if (shiFouMiJi && dangAn?.秘籍前好感度 != null) guiJi = { zuiZhongFen: Number(dangAn.秘籍前好感度), guanXiJieDuan: huoQuJieDuanMing(Number(dangAn.秘籍前好感度)) }
  const zhaXingTeZhi = jiaoSeJiBenXinXi.shiFouZhaXing ? huoQuZhaXingTeZhi(jiaoSeJiBenXinXi.mbtiLeiXing) ?? undefined : undefined
  const jiXiang = zhaXingTeZhi ? tiQuZhaXingJiXiang(yuanXiaoXiLieBiao, zhaXingTeZhi) : ''
  const biaoBai = jianCeBiaoBaiTaiKuai(yuanXiaoXiLieBiao, guiJi?.zuiZhongFen)
  const prompt = gouJianFuPanPrompt({ xiaoXiLieBiao: duanLieBiao, yuanXiaoXiLieBiao, jiaoSeJiBenXinXi, ...(zhaXingTeZhi ? { zhaXingTeZhi } : {}), ...(guiJi ? { haoGanDuGuiJi: guiJi } : {}), ...(miJiTiShi ? { miJiTiShi } : {}), ...(benJuJieJu ? { benJuJieJu } : {}) })
  const reply = await 按配置调用('FuPanShengCheng', [{ jiaoSe: 'system', neiRong: `像朋友一样简短复盘；最多挑 ${FuPanPiZhuZuiDaTiaoShu} 个段各给一句有依据的短评；总结 ${ZongJieZuiDaHangShu} 行内；只输出JSON。` }, { jiaoSe: 'user', neiRong: prompt }], { jiaoSe: { shi_fou_zha_xing: jiaoSeJiBenXinXi.shiFouZhaXing } })
  const jieGou = 解析JSON响应(reply.neiRong)
  const piZhu = yaSuoFuPanPiZhu(zhuanHuanPiZhu(jieGou))
  const zongJie = shengChengFuPanZongJie(jieGou, benJuJieJu)
  if (!zongJie || !Array.isArray(jieGou.pi_zhu)) throw new FuPanShengChengCuoWu()
  let neiRong = zongJie
  if (zhaXingTeZhi) {
    const tiShi = gouJianZhaDianTiShi(jieGou, jiXiang)
    if (tiShi) neiRong = `${tiShi}\n\n${neiRong}`
  }
  if (biaoBai) neiRong = zhuRuBiaoBaiTaiKuai(neiRong, biaoBai.zhengJu)
  if (yuJu.beiHuLueXuHao.length > 0) neiRong += `\n${huoQuFanYi('fuPan', 'huLueXiaoXiTiShi').replace('{0}', String(yuJu.beiHuLueXuHao.length))}`
  if (miJiTiShi) neiRong += `\n${miJiTiShi}`
  const zhengWenZiShu = Array.from(neiRong).length
  if (zhengWenZiShu > FuPanZongZiShuYuSuan) {
    debug日志.warn('复盘', '正文已超出总字数预算，按预算截断后再算批注额度', {
      xiang_qing: { yuan_zi_shu: zhengWenZiShu, yu_suan: FuPanZongZiShuYuSuan },
    })
    neiRong = jieDuanWenBen(neiRong, FuPanZongZiShuYuSuan)
  }
  const caiJianPiZhu = anYuSuanCaiJianPiZhu(piZhu, Array.from(neiRong).length)
  duanLieBiao = guoLvFuPanDuanLieBiao(duanLieBiao, caiJianPiZhu)
  const jieGuo: 复盘生成结果 = { fu_pan_nei_rong: neiRong, fu_pan_shi_jian_xian: [], fu_pan_pi_zhu: duanLieBiao.flatMap((duan) => duan.pi_zhu ? [duan.pi_zhu] : []), fu_pan_duan: duanLieBiao, legacy_pi_zhu: caiJianPiZhu, legacy_pi_zhu_ke_ding_wei: true }
  const fenZu = fuPanDuanFenZu(duanLieBiao)
  jieGuo.fu_pan_fen_zu = fenZu.fen_zu
  jieGuo.fu_pan_zong_duan_shu = fenZu.zong_duan_shu
  jieGuo.fu_pan_hai_you_geng_duo = fenZu.hai_you_geng_duo
  const guoLv = guoLvFuPanChuCan(jieGuo)
  if (!guoLv.fu_pan_nei_rong) throw new FuPanShengChengCuoWu()
  await gengXinFuPanNeiRong(dang_an_id, guoLv.fu_pan_nei_rong, guoLv.fu_pan_pi_zhu, { duan: guoLv.fu_pan_duan, fen_zu: guoLv.fu_pan_fen_zu, zong_duan_shu: guoLv.fu_pan_zong_duan_shu, hai_you_geng_duo: guoLv.fu_pan_hai_you_geng_duo, zhuang_tai: 复盘状态.已完成 })
  ShiBaiZhuangTai.delete(dang_an_id)
  return guoLv
}

export function gengHuaiFuPanZhuangTai(dangAnId: string): void {
  ShiBaiZhuangTai.set(dangAnId, 复盘状态.生成失败)
  void gengXinFuPanNeiRong(dangAnId, '', [], { zhuang_tai: 复盘状态.生成失败 }).catch((error) => debug日志.error('复盘', '失败状态落库失败', { xiang_qing: { cuo_wu: String(error) } }))
}

export function qiDongFuPanShengCheng(yongHuId: string, jiaoSeId: string, dangAnId: string): Promise<复盘生成结果 | null> {
  const cunZai = FuPanShengChengZhong.get(dangAnId)
  if (cunZai) return cunZai
  const renWu = shengChengFuPan(yongHuId, jiaoSeId, dangAnId).catch((error) => {
    gengHuaiFuPanZhuangTai(dangAnId)
    debug日志.error('复盘', '生成失败', { xiang_qing: { cuo_wu: String(error) } })
    return null
  }).finally(() => FuPanShengChengZhong.delete(dangAnId))
  FuPanShengChengZhong.set(dangAnId, renWu)
  void gengXinFuPanNeiRong(dangAnId, '', [], { zhuang_tai: 复盘状态.生成中 }).catch(() => undefined)
  return renWu
}
