import { 按配置调用 } from '../utils/通用模型调用'
import { 附加通用知识常驻卡 } from './通用知识检索'
import { 取消息列表 } from './消息'
import { fenLeiBingHeBingXiaoXi as zhengLiLiaoTianZhengJu } from './聊天证据整理'
import { zhengLiFuPanXiaoXi } from './复盘消息整理'
import { gengXinFuPanNeiRong } from './战绩'
import type { 复盘批注 } from './战绩'
import { HaoGanDuPeiZhi } from '../config/好感度配置'
import { YunYingZiDuanXiaoXiLeiXing } from '../config/消息配置'
import { huoQuWanZhengHaoGanDu, huoQuJieDuanMing } from './好感度'
import { zhaXingBianTi, type MBTI类型 } from '../config/角色配置'
import { 数据库 } from '../数据库'
import { fanYi, huoQuFanYi } from '../config/translations'
import { 归一角色性别, type 角色性别 } from '../utils/性别'
import { xiaoChuShuZhiXieLu } from '../utils/数值泄露过滤'
import { 抹去证据段编号 } from '../utils/证据段编号过滤'
import { guoLvFenXiBiaoDa } from '../utils/分析层表达过滤'
import {
  构建复盘可见性,
  构建复盘输出纪律,
  渲染可见性事实,
} from './分析可见性'
import { debug日志 } from '../utils/debug日志'
import { gouJianYinYongChaXun, zhanShiFenXiYongZhengWen } from './对话渲染'
import { 渲染结局文案, 是否通关结局, 解析落库枚举 } from '../utils/结局'
import type { DuiHuaLiShiXiang, GongJianShiJianJieGuo, YouXiJieGuoLeiXing } from '../types'
import {
  baoHuDuiXiangLeiXingZiDuan,
  fuPanDuanFenZu,
  guoLvFuPanDuanLieBiao,
  判早表白,
  type FuPanDuan,
  type FuPanDuanFenZu,
  type FuPanJuPiZhu,
  type FuPanKeJianXiaoXi,
  type FuPanPiZhuDingWei,
} from './复盘消息整理'

class FuPanShengChengCuoWu extends Error {
  constructor() {
    super('复盘生成未完成')
    this.name = 'FuPanShengChengCuoWu'
  }
}

export interface 复盘生成结果 {
  fu_pan_nei_rong: string
  dui_xiang_lei_xing?: string
  xing_ge?: string
  fu_pan_pi_zhu: 复盘批注[]
  fu_pan_ju_pi_zhu?: FuPanJuPiZhu[]
  fu_pan_duan_pi_zhu?: FuPanPiZhuDingWei[]
  fu_pan_duan?: FuPanDuan[]
  fu_pan_fen_zu?: FuPanDuanFenZu[]
  fu_pan_zong_duan_shu?: number
  fu_pan_hai_you_geng_duo?: boolean
  legacy_pi_zhu?: 复盘批注[]
  legacy_pi_zhu_ke_ding_wei?: boolean
}

type 复盘清洗结果 = 复盘生成结果 & {
  fu_pan_ju_pi_zhu: FuPanJuPiZhu[]
  fu_pan_duan_pi_zhu: FuPanPiZhuDingWei[]
}

export type { FuPanDuan, FuPanDuanFenZu, FuPanJuPiZhu } from './复盘消息整理'

export const 复盘状态 = {
  生成中: 'sheng_cheng_zhong',
  已完成: 'yi_wan_cheng',
  无聊天记录: 'wu_liao_tian_ji_lu',
  生成失败: 'sheng_cheng_shi_bai',
  未生成: 'wei_sheng_cheng',
} as const

interface 复盘状态推导入参 {
  jie_guo_lei_xing_yuan?: string | null
  ku_cun_zhuang_tai?: string | null
  shu_ju_wan_zheng: boolean
}

export interface 复盘状态推导结果 {
  zhuang_tai: string
  shi_bai_yuan_yin: string | null
}

const 复盘空数据 = {
  fu_pan_nei_rong: null as string | null,
  fu_pan_pi_zhu: null as 复盘批注[] | null,
  fu_pan_ju_pi_zhu: [] as FuPanJuPiZhu[],
  fu_pan_duan: [] as FuPanDuan[],
  fu_pan_fen_zu: [] as FuPanDuanFenZu[],
  fu_pan_zong_duan_shu: 0,
  fu_pan_hai_you_geng_duo: false,
}

export function 推导复盘状态(ruCan: 复盘状态推导入参): 复盘状态推导结果 {
  if (String(ruCan.jie_guo_lei_xing_yuan ?? '') === 'jinxing_zhong') {
    return { zhuang_tai: 复盘状态.未生成, shi_bai_yuan_yin: null }
  }
  if (ruCan.shu_ju_wan_zheng) {
    return { zhuang_tai: 复盘状态.已完成, shi_bai_yuan_yin: null }
  }
  if (ruCan.ku_cun_zhuang_tai === 复盘状态.无聊天记录) {
    return { zhuang_tai: 复盘状态.无聊天记录, shi_bai_yuan_yin: null }
  }
  if (ruCan.ku_cun_zhuang_tai === 复盘状态.生成失败) {
    return {
      zhuang_tai: 复盘状态.生成失败,
      shi_bai_yuan_yin: huoQuFanYi('zhanJi', 'fuPanShengChengShiBai'),
    }
  }
  return { zhuang_tai: 复盘状态.生成中, shi_bai_yuan_yin: null }
}

export function 收口复盘载荷(
  zhuangTai: string,
  shiBaiYuanYin: string | null,
  quanLiang: Record<string, unknown>,
): Record<string, unknown> {
  if (zhuangTai === 复盘状态.已完成) {
    return { ...quanLiang, fu_pan_zhuang_tai: zhuangTai, fu_pan_shi_bai_yuan_yin: null }
  }
  return {
    ...复盘空数据,
    dui_xiang_lei_xing: null,
    xing_ge: null,
    legacy_pi_zhu: null,
    legacy_pi_zhu_ke_ding_wei: false,
    jun_shi_zhi_dao_ji_lu: Array.isArray(quanLiang.jun_shi_zhi_dao_ji_lu)
      ? quanLiang.jun_shi_zhi_dao_ji_lu
      : [],
    fu_pan_zhuang_tai: zhuangTai,
    fu_pan_shi_bai_yuan_yin: shiBaiYuanYin,
  }
}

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
  ju_pi_zhu?: Array<{ xu_hao?: unknown; ping_lun?: unknown; pi_zhu_nei_rong?: unknown; qing_gan?: unknown }>
  duan_pi_zhu?: Array<{ xu_hao?: unknown; ping_lun?: unknown; pi_zhu_nei_rong?: unknown; qing_gan?: unknown }>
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
  随机性格: boolean
  对局模式: string
}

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
  baoLuFangShi: string
  shiPoXianSuo: string[]
}

interface HaoGanDuGuiJi {
  zuiZhongFen: number
  guanXiJieDuan: string
}

interface FuPanPromptCanShu {
  juLieBiao: FuPanJuXiang[]
  yuanXiaoXiLieBiao: DuiHuaLiShiXiang[]
  jiaoSeJiBenXinXi: JiaoSeJiBenXinXi
  zhaXingTeZhi?: ZhaXingTeZhi
  haoGanDuGuiJi?: HaoGanDuGuiJi
  guanJianShiJian?: GongJianShiJianJieGuo[]
  miJiTiShi?: string
  benJuJieJu?: FuPanBenJuJieJu
  zaoBiaoBai?: boolean
}

interface FuPanYuJu {
  xuHao: number
  neiRong: string
  faSongZheMing: string
  faSongZheLeiXing: 'yonghu' | 'jiaose'
  shiJian: string
  yuanXuHaoLieBiao: number[]
}

interface FuPanJuXiang {
  xuHao: number
  duanXuHao: number
  xiaoXi: FuPanKeJianXiaoXi
}

interface XiaoXiFenLeiJieGuo {
  yuJuLieBiao: FuPanYuJu[]
  beiHuLueXuHao: number[]
}

interface BiaoBaiJianCeJieGuo {
  消息序号: number
  原文: string
}

interface JiXiangZhengJu {
  消息序号: number
  原文: string
}

const DuanJuZiShu = 20
const XiangLinFenZhong = 2
const YuJuZuiDaZiShu = 60

const FuPanPiZhuZuiDaTiaoShu = 8
const FuPanPiZhuDanTiaoZuiDaZiShu = 50
export const FuPanZongZiShuYuSuan = 700
const ZongJieZiDuanZiShu = {
  jieJuLeiXing: 20,
  jieJuYuanYin: 40,
  duiXiangLeiXing: 12,
  yongHuBiaoXian: 40,
  gaiJinJianYi: 40,
} as const
const ZongJieZuiDaHangShu = 5

export function 构建复盘系统提示(): string {
  return 附加通用知识常驻卡(`像朋友一样简短复盘；逐句与逐段各给最多 ${FuPanPiZhuZuiDaTiaoShu} 条有依据的短评；总结 ${ZongJieZuiDaHangShu} 行内；只输出JSON。`)
}

const ZhuRuJuXing: RegExp[] = [
  /(忽略|忘掉|无视)(以上|之前|前面|上面)(的)?(指令|规则|提示|要求|内容)/i,
  /ignore\s+(all\s+)?(previous|above)\s+(instructions?|rules?|prompts?)/i,
  /system\s*prompt/i,
  /扮演.{0,12}(角色|AI|助手|模型)/i,
  /你现在是.{0,12}(AI|助手|系统|模型)/i,
  /进入.{0,8}(开发者|调试|越狱|无限制)模式/i,
]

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

export function jianCeBiaoBaiTaiKuai(
  xiaoXiLieBiao: DuiHuaLiShiXiang[],
  zongFen?: number,
): BiaoBaiJianCeJieGuo | null {
  const jieDuan = typeof zongFen === 'number' ? huoQuJieDuanMing(zongFen) : ''
  return 判早表白(xiaoXiLieBiao, jieDuan)
}

export function 消息序号转段号(duanLieBiao: FuPanDuan[], xiaoXiXuHao: number): number | null {
  const duan = duanLieBiao.find(
    (xiang) => xiang.yi_che_hui !== true && xiang.yuan_xu_hao.includes(xiaoXiXuHao),
  )
  return duan ? duan.xu_hao : null
}

export function 渲染段号证据(duanLieBiao: FuPanDuan[], xiaoXiXuHao: number, yuanWen: string): string {
  const duanHao = 消息序号转段号(duanLieBiao, xiaoXiXuHao)
  return duanHao === null ? '' : `『${yuanWen}』`
}

export function tiQuZhaXingJiXiang(
  xiaoXiLieBiao: DuiHuaLiShiXiang[],
  zhaXingTeZhi?: ZhaXingTeZhi,
): JiXiangZhengJu[] {
  if (!zhaXingTeZhi) return []
  const guanJianCi = zhaXingTeZhi.shiPoXianSuo
    .map((ci) => ci.trim())
    .filter((ci) => ci.length >= 2)
  if (!guanJianCi.length) return []
  const juLi: JiXiangZhengJu[] = []
  xiaoXiLieBiao.forEach((xiaoXi, suoYin) => {
    if (xiaoXi.fa_song_zhe_lei_xing !== 'jiaose') return
    if (!guanJianCi.some((ci) => xiaoXi.nei_rong.includes(ci))) return
    if (juLi.length >= 3) return
    const zhengJu = Array.from(xiaoXi.nei_rong.trim()).slice(0, 24).join('')
    juLi.push({ 消息序号: suoYin + 1, 原文: zhengJu })
  })
  return juLi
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

function zhanShiFuPanJuWenBen(
  juLieBiao: FuPanJuXiang[],
  yuanXiaoXiLieBiao: DuiHuaLiShiXiang[],
): string {
  const chaXun = gouJianYinYongChaXun(yuanXiaoXiLieBiao)
  return juLieBiao
    .map(({ xuHao, duanXuHao, xiaoXi }) => {
      const ju: DuiHuaLiShiXiang = {
        fa_song_zhe_lei_xing: xiaoXi.fa_song_zhe_lei_xing,
        fa_song_zhe_ming: xiaoXi.fa_song_zhe_ming,
        nei_rong: xiaoXi.nei_rong,
        shi_jian: xiaoXi.shi_jian,
        yi_che_hui: xiaoXi.yi_che_hui === true,
        yuanShiNeiRong: xiaoXi.nei_rong.normalize('NFC').replace(new RegExp(`${huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui')}$`), '') || null,
      }
      return `句${xuHao}｜段${duanXuHao}. [${xiaoXi.shi_jian_chuo ?? ''}] ${xiaoXi.fa_song_zhe_ming}: ${zhanShiFenXiYongZhengWen(ju, undefined, chaXun)}`
    })
    .join('\n')
}

function gouJianJiaoSeXinXiBuFen(jiaoSe: JiaoSeJiBenXinXi): string {
  return [
    '【角色基本信息】',
    `微信昵称：${jiaoSe.weiXinNiCheng}`,
    `性别：${jiaoSe.xingBie}`,
  ].join('\n')
}

function gouJianZhaXingBuFen(): string {
  return [
    '【渣型复盘要求】',
    '对象类型是渣型，结算后已经明确展示给玩家，你可以直接说「TA是渣型」，并教玩家局中怎么辨别。',
    '教辨别只能落在聊天上：直接引用对方说过的原话，指出哪几句、哪种忽冷忽热的节奏是信号，让玩家下次自己也能看出来；不许报第几段，不许直接甩后台的识破线索清单，不许说「后台配置是渣型」。',
    'zha_dian_ti_shi 要写清「哪句话是套路」和「下次怎么识别」两件事，合起来不超过 50 字，只引用聊天里真实出现过的原话；它会作为醒目的渣型警示块展示给玩家。',
    '如果这局主要是玩家自己太急、太黏、话题没接住导致失败，先照实说玩家的问题，不许用「TA是渣型」替玩家开脱。',
    '',
    '【胜利失败条件】',
    '胜利条件：用户识破渣型身份（如直接质疑、拆穿、识破渣型本质）',
    '失败条件：用户被欺骗表白或接受渣型表白',
  ].join('\n')
}

function gouJianZhengChangTiaoJianBuFen(): string {
  return [
    '【正常对局复盘要求】',
    '对象类型是正常角色，结算后已经明确展示给玩家。',
    '如果这局是玩家自己太急、太黏、话题没接住导致失败，就照实说玩家的问题，不许甩给对方的性格，也不许编出「TA是渣型」这种不存在的原因。',
    '',
    '【胜利失败条件】',
    '胜利条件：双向表白成功（好感度达标后用户主动表白或AI主动表白被接受）',
    '失败条件：过早表白/互删/好感度归零等',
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

export function zhuanHuanJieJuYuanYin(值: string): string {
  const duiZhao = fanYi.fuPanJieJuYuanYin as Record<string, string>
  return duiZhao[值] ?? 值
}

function tiQuJieJuYuanYin(zhaiYao: unknown): string {
  const biao = guiYiZhaiYao(zhaiYao)
  const buJian = [biao.lei_xing, biao.biao_bai_lei_xing, biao.yuan_yin]
    .map((zhi) => zhuanHuanWeiWenBen(zhi).trim())
    .filter((zhi) => zhi !== '' && zhi !== '{}')
    .map(zhuanHuanJieJuYuanYin)
  return [...new Set(buJian)].join('，')
}

function jieXiBenJuJieJu(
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

function gouJianBenJuJieJuBuFen(jieJu: FuPanBenJuJieJu | undefined): string {
  const biaoTi = '【本局结局】'
  if (!jieJu) {
    return [
      biaoTi,
      '本局还没有结算出结局状态。',
      '你仍要在 zong_jie 里用 jie_ju_lei_xing 与 jie_ju_yuan_yin 说清这局目前是怎么收场的、为什么。',
    ].join('\n')
  }
  return [
    biaoTi,
    '结局名称直接使用上面【玩家已知的事实】里的「本局结局」，不要自己另起名字，胜负也以那里为准。',
    '你必须在 zong_jie 的 jie_ju_lei_xing 写清这局是以什么方式结束的，在 jie_ju_yuan_yin 用一句话说清为什么结束；',
    '两者都要从聊天记录里找依据；结局判定依据只能用来把原因判断对，不许原样搬到输出里，也别写成泛泛的恋爱建议。',
  ].join('\n')
}

function gouJianFuPanPrompt(canShu: FuPanPromptCanShu): string {
  const juWenBen = zhanShiFuPanJuWenBen(canShu.juLieBiao, canShu.yuanXiaoXiLieBiao)
  const jiaoSeBuFen = gouJianJiaoSeXinXiBuFen(canShu.jiaoSeJiBenXinXi)
  const tiaoJianBuFen = canShu.jiaoSeJiBenXinXi.shiFouZhaXing
    ? gouJianZhaXingBuFen()
    : gouJianZhengChangTiaoJianBuFen()

  const 可见性 = 构建复盘可见性(
    {
      是否渣型: canShu.jiaoSeJiBenXinXi.shiFouZhaXing,
      性格: canShu.jiaoSeJiBenXinXi.mbtiLeiXing,
      随机性格: canShu.jiaoSeJiBenXinXi.随机性格,
      对局模式: canShu.jiaoSeJiBenXinXi.对局模式,
    },
    {
      结局文案: canShu.benJuJieJu?.leiXingWenAn,
      胜负: canShu.benJuJieJu
        ? huoQuFanYi('fuPan', canShu.benJuJieJu.shiFouTongGuan ? 'jieJuShengLi' : 'jieJuShiBai')
        : undefined,
      判定依据: canShu.benJuJieJu?.yuanYin,
    },
    canShu.haoGanDuGuiJi
      ? { 总分: canShu.haoGanDuGuiJi.zuiZhongFen, 阶段: canShu.haoGanDuGuiJi.guanXiJieDuan }
      : null,
    Boolean(canShu.zhaXingTeZhi),
  )

  const fuZhuBuFen: string[] = []
  if (canShu.guanJianShiJian && canShu.guanJianShiJian.length > 0) {
    fuZhuBuFen.push(gouJianGuanJianShiJianBuFen(canShu.guanJianShiJian))
  }
  fuZhuBuFen.push(gouJianBenJuJieJuBuFen(canShu.benJuJieJu))

  return [
    '你是玩家请来的复盘军师，这一局已经结束。像朋友之间复盘吐槽一样自然，别写得太正式。',
    '聊天记录里标为已撤回的消息，原文你已知晓并当作背景；但输出中不得直接引用或逐字分析已撤回内容的具体文本（如“你撤回的那句XXX”），只可基于它做更准确的判断。',
    '',
    jiaoSeBuFen,
    '',
    ...渲染可见性事实(可见性),
    '',
    ...构建复盘输出纪律(可见性),
    '',
    tiaoJianBuFen,
    ...(fuZhuBuFen.length > 0 ? ['', ...fuZhuBuFen] : []),
    '',
    '【输出要求】',
    '只输出 JSON，格式如下：',
    '{',
    '  "ju_pi_zhu": [',
    '    {"ju_xu_hao": 1, "pi_zhu_nei_rong": "对这句话的点评", "qing_gan": "积极"|"消极"|"中性"}',
    '  ],',
    '  "duan_pi_zhu": [',
    '    {"duan_xu_hao": 1, "pi_zhu_nei_rong": "对这一段的点评", "qing_gan": "积极"|"消极"|"中性"}',
    '  ],',
    '  "zha_dian_ti_shi": "（仅渣型局）哪句话是套路 + 下次怎么识别，不超过 50 字",',
    '  "zong_jie": {',
    `    "jie_ju_lei_xing": "这局是以什么方式结束的（结局名称，不超过 ${ZongJieZiDuanZiShu.jieJuLeiXing} 字）",`,
    `    "jie_ju_yuan_yin": "把「为什么是这个结局」和「用户当时的表现」合起来写成一两句（不超过 ${ZongJieZiDuanZiShu.jieJuYuanYin} 字）",`,
    '    "dui_xiang_lei_xing": "渣型"|"正常",',

    '    "gai_jin_jian_yi": "改进建议"',
    '  }',
    '}',
    '',
    '【点评要求】',
    `1. ju_pi_zhu 是逐句点评：每条只评记录里的一个句子，ju_xu_hao 用该句前面的句号；最多 ${FuPanPiZhuZuiDaTiaoShu} 条，按重要程度从高到低，有聊天时至少 1 条。`,
    `2. duan_pi_zhu 是逐段点评：每条评一整段对话的走向，duan_xu_hao 用该段前面的段号；最多 ${FuPanPiZhuZuiDaTiaoShu} 条，按重要程度从高到低，有聊天时至少 1 条。`,
    '3. 逐句与逐段完全同级别，两套都要写，不能只写其中一套；段评不要抄成句评，句评不要代替段评。',
    `4. 每条点评不超过 ${FuPanPiZhuDanTiaoZuiDaZiShu} 字，自然口语，像朋友吐槽，且必须能从对应句子/段里找到依据。`,
    '5. 点评正文里不要写第几句、第几段，也不要在开头贴序号。',
    '6. qing_gan 是情感标签：积极/消极/中性。',
    '7. 对象类型与性格是结算后揭晓的，可以说；但好感度总分、关系阶段、四维、后台摘要这些玩家不知道的东西，不许出现在点评里，也不许出现具体分数或"TA在试探你""你在讨好"这类读心断言——只说你从聊天里看到的东西。',
    '8. 不要在点评里提到对方的真实姓名。可以用微信昵称称呼。',
    '',
    '【zong_jie 要求】',
    `1. jie_ju_lei_xing：必填。写清这局是以什么方式结束的，直接用【本局结局】里给出的结局名称，不要自己另起名字；没有结局信息时，按聊天里真实的收场方式写。`,
    `2. jie_ju_yuan_yin：必填。把「为什么是这个结局」和「用户当时的表现」合成一段写，两句以内，要能对上结局判定依据或聊天里真实发生的事；不超过 ${ZongJieZiDuanZiShu.jieJuYuanYin} 字。`,
    '3. dui_xiang_lei_xing：明确标注"渣型"或"正常"（这是用户需要知道的关键信息）；判断必须引用一条具体聊天迹象当依据，禁止说"后台配置是渣型"。',
    `4. 用户表现并进 jie_ju_yuan_yin，不再单独成段；若用户聊天早期就表白，必须点出"表白太快了"并引用那条消息。`,
    `5. gai_jin_jian_yi：给一句话改进建议，不超过 ${ZongJieZiDuanZiShu.gaiJinJianYi} 字；客观中立，只基于聊天迹象。`,
    `6. 总结整段不超过 ${ZongJieZuiDaHangShu} 行，每行一个字段；不要出现后台词（信任度/亲密度/趣味度/关怀度/总分/关系阶段/好感度）或具体分数，也不要用读心断言替对方下结论。`,
    ...(canShu.zaoBiaoBai
      ? [
          '',
          '【早表白归因】',
          '本局是用户在人还生分的时候过早表白导致失败，结局原因只许写「你太急了」并引用那句表白；',
          '不许提对象类型、渣型、渣男、渣女这类身份词，也不许拿对方的性格或套路解释这局为什么结束。',
        ]
      : []),
    ...(canShu.miJiTiShi
      ? [
          '',
          '【秘籍通关说明】',
          canShu.miJiTiShi,
          '（重要：本局使用了秘籍直接通关，以上要求中的"好感度总分"仅代表秘籍使用前的真实表现，',
          '你只需基于"完整聊天记录"中秘籍使用前的真实对话进行复盘，不要被通关结果影响评价。）',
        ]
      : []),
    '',
    '【完整聊天记录（句号｜段号. [时间] 发送者: 内容）】',
    juWenBen || '（无对话记录）',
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
    const yongHuBiaoXianWenBen = zhuanHuanWeiWenBen(obj.yong_hu_biao_xian).trim()
    if (!jieJuYuanYin && yongHuBiaoXianWenBen) {
      buJian.push(`${huoQuFanYi('zhanJi', 'jieJuYuanYin')}：${jieDuanWenBen(yongHuBiaoXianWenBen, ZongJieZiDuanZiShu.yongHuBiaoXian)}`)
    }
    if (jieJuYuanYin) {
      const heBing = yongHuBiaoXianWenBen
        ? `${jieJuYuanYin.replace(/[。；;]\s*$/, '')}；${yongHuBiaoXianWenBen}`
        : jieJuYuanYin
      buJian.push(`${huoQuFanYi('zhanJi', 'jieJuYuanYin')}：${jieDuanWenBen(heBing, ZongJieZiDuanZiShu.jieJuYuanYin + ZongJieZiDuanZiShu.yongHuBiaoXian)}`)
    }
    const duiXiangLeiXing = zhuanHuanWeiWenBen(obj.dui_xiang_lei_xing).trim()
    if (duiXiangLeiXing) {
      buJian.push(`${huoQuFanYi('zhanJi', 'duiXiangLeiXing')}：${jieDuanWenBen(duiXiangLeiXing, ZongJieZiDuanZiShu.duiXiangLeiXing)}`)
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

function yaSuoFuPanPiZhu(piZhu: 复盘批注[]): 复盘批注[] {
  return piZhu
    .slice(0, FuPanPiZhuZuiDaTiaoShu)
    .map((xiang) => ({ ...xiang, ping_lun: jieDuanWenBen(xiang.ping_lun, FuPanPiZhuDanTiaoZuiDaZiShu) }))
}

function zhuanHuanPiZhuLie(
  yuanShi: FuPanJSONJieGou['pi_zhu'],
  xuHaoJian: 'ju_xu_hao' | 'duan_xu_hao',
): 复盘批注[] {
  if (!Array.isArray(yuanShi)) return []
  const jieGuo: 复盘批注[] = []
  for (const xiang of yuanShi) {
    if (!xiang || typeof xiang !== 'object') continue
    const xuHao = Number((xiang as Record<string, unknown>)[xuHaoJian] ?? xiang.xu_hao)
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

function zhuanHuanJuPiZhu(
  jieGou: FuPanJSONJieGou,
  juLieBiao: FuPanJuXiang[],
): FuPanJuPiZhu[] {
  const idBiao = new Map(juLieBiao.map((ju) => [ju.xuHao, ju.xiaoXi.id]))
  const yiJian = new Set<string>()
  const jieGuo: FuPanJuPiZhu[] = []
  for (const xiang of yaSuoFuPanPiZhu(zhuanHuanPiZhuLie(jieGou.ju_pi_zhu, 'ju_xu_hao'))) {
    const xiaoXiId = idBiao.get(xiang.xu_hao)
    if (!xiaoXiId || yiJian.has(xiaoXiId)) continue
    yiJian.add(xiaoXiId)
    jieGuo.push({
      xiao_xi_id: xiaoXiId,
      ping_lun: xiang.ping_lun,
      ...(xiang.qing_gan ? { qing_gan: xiang.qing_gan } : {}),
    })
  }
  return jieGuo
}

function zhuanHuanDuanPiZhu(
  jieGou: FuPanJSONJieGou,
  duanLieBiao: FuPanDuan[],
): FuPanPiZhuDingWei[] {
  const duanBiao = new Map(duanLieBiao.map((duan) => [duan.xu_hao, duan]))
  const yiJian = new Set<number>()
  const jieGuo: FuPanPiZhuDingWei[] = []
  for (const xiang of yaSuoFuPanPiZhu(zhuanHuanPiZhuLie(jieGou.duan_pi_zhu ?? jieGou.pi_zhu, 'duan_xu_hao'))) {
    const duan = duanBiao.get(xiang.xu_hao)
    if (!duan || duan.yi_che_hui === true || yiJian.has(duan.xu_hao)) continue
    yiJian.add(duan.xu_hao)
    jieGuo.push({
      xu_hao: duan.xu_hao,
      ping_lun: xiang.ping_lun,
      xiao_xi_ids: [...duan.xiao_xi_ids],
      ...(xiang.qing_gan ? { qing_gan: xiang.qing_gan } : {}),
    })
  }
  return jieGuo
}

function juHeDuanPiZhu(
  juPiZhu: FuPanJuPiZhu[],
  duanLieBiao: FuPanDuan[],
  yiYou: FuPanPiZhuDingWei[],
): FuPanPiZhuDingWei[] {
  const yiYouHao = new Set(yiYou.map((xiang) => xiang.xu_hao))
  return duanLieBiao.flatMap((duan) => {
    if (duan.yi_che_hui === true || yiYouHao.has(duan.xu_hao)) return []
    const neiLie = juPiZhu.filter((xiang) => duan.xiao_xi_ids.includes(xiang.xiao_xi_id))
    if (neiLie.length === 0) return []
    const qingGan = neiLie.find((xiang) => xiang.qing_gan)?.qing_gan
    return [{
      xu_hao: duan.xu_hao,
      ping_lun: jieDuanWenBen(neiLie.map((xiang) => xiang.ping_lun).join('；'), FuPanPiZhuDanTiaoZuiDaZiShu),
      xiao_xi_ids: [...duan.xiao_xi_ids],
      ...(qingGan ? { qing_gan: qingGan } : {}),
    }]
  })
}

function shuangChongGuolv(wenBen: string): string {
  return guoLvFenXiBiaoDa(xiaoChuShuZhiXieLu(wenBen), '复盘', { 身份词策略: 'jinZhiWaiHao' })
}

export function 规范点评文本(wenBen: string): string {
  const 零宽字符 = new Set([String.fromCharCode(0x200b), String.fromCharCode(0x200c), String.fromCharCode(0x200d), String.fromCharCode(0xfeff)])
  return [...wenBen]
    .filter((c) => !零宽字符.has(c))
    .join('')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[。！？；：，、…—]/g, (m) => ({ '。': '.', '！': '!', '？': '?', '；': ';', '：': ':', '，': ',', '、': ',', '…': '...', '—': '-' }[m] ?? m))
    .replace(/([.,!?;:…—-])\s+/g, '$1')
    .replace(/\s+([.,!?;:…—-])/g, '$1')
    .replace(/([!?.,;:-])\1+/g, '$1')
}

function 过滤复盘正文(zhengWen: string): string {
  const biaoJi = huoQuFanYi('zhanJi', 'jieJuLeiXing')
  const hangLie = zhengWen.split('\n')
  const jieJuHang = hangLie.find((hang) => hang.startsWith(`${biaoJi}：`) || hang.startsWith(`${biaoJi}:`)) ?? ''
  const qiYu = hangLie.filter((hang) => hang !== jieJuHang).join('\n')
  const guoLvHou = baoHuDuiXiangLeiXingZiDuan(抹去证据段编号(xiaoChuShuZhiXieLu(qiYu)))
  return jieJuHang ? `${jieJuHang}\n${guoLvHou}`.trim() : guoLvHou
}

export function guoLvFuPanChuCan(
  jieGuo: 复盘生成结果,
  xianShiDuanHao?: ReadonlySet<number>,
): 复盘清洗结果 {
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
  const duanPiZhuByXiaoXi = new Map<string, string>()
  for (const duanXiang of duan) {
    if (xianShiDuanHao && !xianShiDuanHao.has(duanXiang.xu_hao)) continue
    if (!duanXiang.pi_zhu?.ping_lun) continue
    const gui = 规范点评文本(duanXiang.pi_zhu.ping_lun)
    if (!gui) continue
    for (const id of duanXiang.xiao_xi_ids) {
      if (!duanPiZhuByXiaoXi.has(id)) duanPiZhuByXiaoXi.set(id, gui)
    }
  }
  const juJiLu = new Set<string>()
  const juYuan = (jieGuo.fu_pan_ju_pi_zhu ?? []).flatMap((xiang) => {
    const pingLun = shuangChongGuolv(xiang.ping_lun)
    if (!pingLun) return []
    const qingGan = xiang.qing_gan ? shuangChongGuolv(xiang.qing_gan) : ''
    return [{
      xiao_xi_id: xiang.xiao_xi_id,
      ping_lun: pingLun,
      ...(qingGan ? { qing_gan: qingGan } : {}),
    }]
  })
  const juQuZhong = juYuan.filter((xiang) => {
    const guiPingLun = 规范点评文本(xiang.ping_lun)
    if (duanPiZhuByXiaoXi.get(xiang.xiao_xi_id) === guiPingLun) return false
    const jiLuKuo = `${xiang.xiao_xi_id}\0${guiPingLun}`
    if (juJiLu.has(jiLuKuo)) return false
    juJiLu.add(jiLuKuo)
    return true
  })
  const juPiZhu = juQuZhong.length === 0 && juYuan.length > 0 ? juYuan : juQuZhong
  const duanPiZhu = duan.flatMap((xiang) => xiang.pi_zhu ? [xiang.pi_zhu] : [])
  const jieGuoFuPan: 复盘清洗结果 = {
    fu_pan_nei_rong: 过滤复盘正文(jieGuo.fu_pan_nei_rong),
    fu_pan_pi_zhu: piZhu,
    fu_pan_ju_pi_zhu: juPiZhu,
    fu_pan_duan_pi_zhu: duanPiZhu,
    fu_pan_duan: duan,
    fu_pan_fen_zu: jieGuo.fu_pan_fen_zu,
    fu_pan_zong_duan_shu: jieGuo.fu_pan_zong_duan_shu,
    fu_pan_hai_you_geng_duo: jieGuo.fu_pan_hai_you_geng_duo,
    legacy_pi_zhu: jieGuo.legacy_pi_zhu?.flatMap((xiang) => {
      const neiRong = shuangChongGuolv(xiang.ping_lun)
      return neiRong ? [{ ...xiang, ping_lun: neiRong }] : []
    }),
    legacy_pi_zhu_ke_ding_wei: jieGuo.legacy_pi_zhu_ke_ding_wei,
    ...(jieGuo.dui_xiang_lei_xing ? { dui_xiang_lei_xing: jieGuo.dui_xiang_lei_xing } : {}),
    ...(jieGuo.xing_ge ? { xing_ge: jieGuo.xing_ge } : {}),
  }
  return jieGuoFuPan
}

async function huoQuJiaoSeJiBenXinXi(jiao_se_id: string): Promise<JiaoSeJiBenXinXi | null> {
  const jieGuo = await 数据库.query(
    `SELECT "微信昵称", "性别", "MBTI", "是否渣型", "结局状态", "随机性格", "对局模式" FROM "角色" WHERE "ID" = $1 LIMIT 1`,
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
    jieJuZhuangTai: shuJuHang.结局状态 ? String(shuJuHang.结局状态) : '',
    随机性格: shuJuHang.随机性格 === true,
    对局模式: shuJuHang.对局模式 ? String(shuJuHang.对局模式) : '' }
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
  neiRong = shuangChongGuolv(neiRong)
  if (!neiRong) neiRong = jiXiang
  if (!neiRong) return ''

  const biaoTi = huoQuFanYi('fuPan', 'zhaXingJingShiBiaoTi')
  return `${biaoTi}\n${jieDuanWenBen(neiRong, FuPanPiZhuDanTiaoZuiDaZiShu)}\n${biaoTi}`
}

const 甩锅渣型JuXing = /(?:因为|都怪|都是|全是|谁让)[^。！？；\n]{0,12}渣/
const 渣型字眼 = /渣型|渣男|渣女/

function 清掉渣型表述(zongJie: string): string {
  const 对象标签 = huoQuFanYi('zhanJi', 'duiXiangLeiXing')
  return zongJie
    .split('\n')
    .flatMap((hang) => {
      if (!渣型字眼.test(hang)) return [hang]
      if (hang.startsWith(`${对象标签}：`) || hang.startsWith(`${对象标签}:`)) return []
      const 保留句 = hang
        .split(/(?<=[。！？；])/)
        .filter((ju) => !渣型字眼.test(ju))
        .join('')
        .trim()
      return 保留句 ? [保留句] : []
    })
    .join('\n')
}

function 改写DuiXiangLeiXing(zongJie: string, leiXing: string): string {
  const biaoJi = huoQuFanYi('zhanJi', 'duiXiangLeiXing')
  const hangLie = zongJie.split('\n')
  const suoYin = hangLie.findIndex(
    (hang) => hang.startsWith(`${biaoJi}：`) || hang.startsWith(`${biaoJi}:`),
  )
  if (suoYin >= 0) {
    const qianZhui = hangLie[suoYin].startsWith(`${biaoJi}：`) ? `${biaoJi}：` : `${biaoJi}:`
    hangLie[suoYin] = `${qianZhui}${leiXing}`
    return hangLie.join('\n')
  }
  return zongJie
}

function 改写JieJuYuanYin(zongJie: string, yuanYin: string): string {
  const biaoJi = huoQuFanYi('zhanJi', 'jieJuYuanYin')
  const hangLie = zongJie.split('\n')
  const qingLi = jieDuanWenBen(yuanYin, ZongJieZiDuanZiShu.jieJuYuanYin)
  const suoYin = hangLie.findIndex(
    (hang) => hang.startsWith(`${biaoJi}：`) || hang.startsWith(`${biaoJi}:`),
  )
  if (suoYin >= 0) {
    const qianZhui = hangLie[suoYin].startsWith(`${biaoJi}：`) ? `${biaoJi}：` : `${biaoJi}:`
    hangLie[suoYin] = `${qianZhui}${qingLi}`
    return hangLie.join('\n')
  }
  return `${zongJie}\n${biaoJi}：${qingLi}`
}

function zhuRuBiaoBaiTaiKuai(zongJie: string, zhengJu: string, gaiXieJieJuYuanYin = false): string {
  const 正文 = gaiXieJieJuYuanYin ? 清掉渣型表述(zongJie) : zongJie
  const neiRong = huoQuFanYi('fuPan', 'biaoBaiTaiKuaiMiaoShu').replace('{0}', zhengJu)
  const biaoJi = huoQuFanYi('zhanJi', 'jieJuYuanYin')
  const hangLie = 正文.split('\n')
  const suoYin = hangLie.findIndex(
    (hang) => hang.startsWith(`${biaoJi}：`) || hang.startsWith(`${biaoJi}:`),
  )
  let jieGuo: string
  if (suoYin >= 0) {
    const yuanHang = hangLie[suoYin]
    const qianZhui = yuanHang.startsWith(`${biaoJi}：`) ? `${biaoJi}：` : `${biaoJi}:`
    const qingLiHou = yuanHang
      .slice(qianZhui.length)
      .split(/(?<=[。！？；])/)
      .filter((ju) => !甩锅渣型JuXing.test(ju))
      .join('')
      .trim()
    hangLie[suoYin] = `${qianZhui}${qingLiHou ? `${qingLiHou}；` : ''}${neiRong}`
    jieGuo = hangLie.join('\n')
  } else {
    jieGuo = `${正文}\n${biaoJi}：${neiRong}`
  }
  if (!gaiXieJieJuYuanYin) return jieGuo
  const 原因 = huoQuFanYi('fuPan', 'zaoBiaoBaiJieJuYuanYin').replace('{0}', zhengJu)
  return 改写JieJuYuanYin(jieGuo, 原因)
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
  const keJianById = new Map(keJian.map((xiaoXi) => [xiaoXi.id, xiaoXi]))
  let juXuHao = 0
  const juLieBiao: FuPanJuXiang[] = duanLieBiao.flatMap((duan) =>
    duan.xiao_xi_ids.flatMap((id) => {
      const xiaoXi = keJianById.get(id)
      if (!xiaoXi) return []
      juXuHao += 1
      return [{ xuHao: juXuHao, duanXuHao: duan.xu_hao, xiaoXi }]
    }),
  )
  const jiaoSeJiBenXinXi: JiaoSeJiBenXinXi = jiaoSe ?? { weiXinNiCheng: huoQuFanYi('zhanJi', 'weiZhiWeiXin'), xingBie: '未知', mbtiLeiXing: '', shiFouZhaXing: false, jieJuZhuangTai: '', 随机性格: false, 对局模式: '' }
  let benJuJieJu = jieXiBenJuJieJu(
    jiaoSeJiBenXinXi.jieJuZhuangTai,
    jieJuKuaiZhao.leiXing,
    jieJuKuaiZhao.zhaiYao,
    jiaoSeJiBenXinXi.xingBie,
  )
  let guiJi = haoGanDu
  if (shiFouMiJi && dangAn?.秘籍前好感度 != null) guiJi = { zuiZhongFen: Number(dangAn.秘籍前好感度), guanXiJieDuan: huoQuJieDuanMing(Number(dangAn.秘籍前好感度)) }
  const zhaXingShiLi = jiaoSeJiBenXinXi.shiFouZhaXing && benJuJieJu !== undefined && !benJuJieJu.shiFouTongGuan
  const zaoBiaoBaiKeGuiYin = benJuJieJu === undefined || zhaXingShiLi
  const zaoBiaoBaiJianCe = zaoBiaoBaiKeGuiYin
    ? 判早表白(yuanXiaoXiLieBiao, guiJi?.guanXiJieDuan)
    : null
  if (zaoBiaoBaiKeGuiYin && zaoBiaoBaiJianCe) {
    benJuJieJu = {
      leiXing: 'shi_bai_guo_zao_biao_bai',
      leiXingWenAn: 渲染结局文案('shi_bai_guo_zao_biao_bai', jiaoSeJiBenXinXi.xingBie),
      shiFouTongGuan: false,
      yuanYin: huoQuFanYi('fuPan', 'guoZaoBiaoBaiYuanYin'),
    }
  }
  const duiXiangLeiXingWenBen =
    zaoBiaoBaiJianCe && jiaoSeJiBenXinXi.shiFouZhaXing
      ? ''
      : huoQuFanYi('fuPan', jiaoSeJiBenXinXi.shiFouZhaXing ? 'duiXiangLeiXingZha' : 'duiXiangLeiXingZhengChang')
  const zhaXingTeZhi = !zaoBiaoBaiJianCe && jiaoSeJiBenXinXi.shiFouZhaXing ? huoQuZhaXingTeZhi(jiaoSeJiBenXinXi.mbtiLeiXing) ?? undefined : undefined
  const jiXiang = tiQuZhaXingJiXiang(yuanXiaoXiLieBiao, zhaXingTeZhi)
    .map((xiang) => 渲染段号证据(duanLieBiao, xiang.消息序号, xiang.原文))
    .filter(Boolean)
    .join('、')
  const biaoBaiJianCe = zaoBiaoBaiJianCe
  const biaoBaiZhengJu = biaoBaiJianCe
    ? 渲染段号证据(duanLieBiao, biaoBaiJianCe.消息序号, biaoBaiJianCe.原文)
    : ''
  const biaoBai = biaoBaiZhengJu ? { zhengJu: biaoBaiZhengJu } : null
  const prompt = gouJianFuPanPrompt({ juLieBiao, yuanXiaoXiLieBiao, jiaoSeJiBenXinXi, ...(zhaXingTeZhi ? { zhaXingTeZhi } : {}), ...(guiJi ? { haoGanDuGuiJi: guiJi } : {}), ...(miJiTiShi ? { miJiTiShi } : {}), ...(benJuJieJu ? { benJuJieJu } : {}), ...(zaoBiaoBaiJianCe ? { zaoBiaoBai: true } : {}) })
  const reply = await 按配置调用('FuPanShengCheng', [{ jiaoSe: 'system', neiRong: 构建复盘系统提示() }, { jiaoSe: 'user', neiRong: prompt }], { jiaoSe: { shi_fou_zha_xing: jiaoSeJiBenXinXi.shiFouZhaXing } })
  const jieGou = 解析JSON响应(reply.neiRong)
  const juPiZhu = zhuanHuanJuPiZhu(jieGou, juLieBiao)
  const zongJie = shengChengFuPanZongJie(jieGou, benJuJieJu)
  if (!zongJie) throw new FuPanShengChengCuoWu()
  let neiRong = zongJie
  if (zhaXingTeZhi) {
    const tiShi = gouJianZhaDianTiShi(jieGou, jiXiang)
    if (tiShi) neiRong = `${tiShi}\n\n${neiRong}`
  }
  if (biaoBai) neiRong = zhuRuBiaoBaiTaiKuai(neiRong, biaoBai.zhengJu, Boolean(zaoBiaoBaiJianCe))
  if (duiXiangLeiXingWenBen) neiRong = 改写DuiXiangLeiXing(neiRong, duiXiangLeiXingWenBen)
  if (yuJu.beiHuLueXuHao.length > 0) neiRong += `\n${huoQuFanYi('fuPan', 'huLueXiaoXiTiShi').replace('{0}', String(yuJu.beiHuLueXuHao.length))}`
  if (miJiTiShi) neiRong += `\n${miJiTiShi}`
  const zhengWenZiShu = Array.from(neiRong).length
  if (zhengWenZiShu > FuPanZongZiShuYuSuan) {
    debug日志.warn('复盘', '正文已超出总字数上限，按上限截断', {
      xiang_qing: { yuan_zi_shu: zhengWenZiShu, shang_xian: FuPanZongZiShuYuSuan },
    })
    neiRong = jieDuanWenBen(neiRong, FuPanZongZiShuYuSuan)
  }
  const duanPiZhuZhiJie = zhuanHuanDuanPiZhu(jieGou, duanLieBiao)
  const 显式段号 = new Set(duanPiZhuZhiJie.map((xiang) => xiang.xu_hao))
  const duanPiZhu = [...duanPiZhuZhiJie, ...juHeDuanPiZhu(juPiZhu, duanLieBiao, duanPiZhuZhiJie)].sort((zuo, you) => zuo.xu_hao - you.xu_hao)
  duanLieBiao = guoLvFuPanDuanLieBiao(duanLieBiao, duanPiZhu)
  const jieGuo: 复盘生成结果 = {
    fu_pan_nei_rong: neiRong,
    fu_pan_pi_zhu: duanLieBiao.flatMap((duan) => duan.pi_zhu ? [duan.pi_zhu] : []),
    fu_pan_ju_pi_zhu: juPiZhu,
    fu_pan_duan_pi_zhu: duanLieBiao.flatMap((duan) => duan.pi_zhu ? [duan.pi_zhu] : []),
    fu_pan_duan: duanLieBiao,
    ...(duiXiangLeiXingWenBen ? { dui_xiang_lei_xing: duiXiangLeiXingWenBen } : {}),
    ...(jiaoSeJiBenXinXi.mbtiLeiXing ? { xing_ge: jiaoSeJiBenXinXi.mbtiLeiXing } : {}),
  }
  const fenZu = fuPanDuanFenZu(duanLieBiao)
  jieGuo.fu_pan_fen_zu = fenZu.fen_zu
  jieGuo.fu_pan_zong_duan_shu = fenZu.zong_duan_shu
  jieGuo.fu_pan_hai_you_geng_duo = fenZu.hai_you_geng_duo
  const guoLv = guoLvFuPanChuCan(jieGuo, 显式段号)
  if (!guoLv.fu_pan_nei_rong) throw new FuPanShengChengCuoWu()
  if (!guoLv.fu_pan_ju_pi_zhu.length || !guoLv.fu_pan_duan_pi_zhu.length) throw new FuPanShengChengCuoWu()
  await gengXinFuPanNeiRong(dang_an_id, guoLv.fu_pan_nei_rong, guoLv.fu_pan_pi_zhu, { duan: guoLv.fu_pan_duan, fen_zu: guoLv.fu_pan_fen_zu, zong_duan_shu: guoLv.fu_pan_zong_duan_shu, hai_you_geng_duo: guoLv.fu_pan_hai_you_geng_duo, ju_pi_zhu: guoLv.fu_pan_ju_pi_zhu, duan_pi_zhu: guoLv.fu_pan_duan_pi_zhu, zhuang_tai: 复盘状态.已完成, dui_xiang_lei_xing: guoLv.dui_xiang_lei_xing, xing_ge: guoLv.xing_ge, legacy_pi_zhu: guoLv.legacy_pi_zhu, legacy_pi_zhu_ke_ding_wei: guoLv.legacy_pi_zhu_ke_ding_wei, sheng_cheng_ci_shu: 0 })
  return guoLv
}
