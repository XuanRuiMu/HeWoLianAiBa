import './env'
import { 读取生产竞速池成员 } from '../services/模型母本'

const 写手思考 =
  (process.env['WRITER_SI_KAO_QI_YONG'] || 'false').trim().toLowerCase() === 'true'

const 写手温度 = Math.min(
  2,
  Math.max(0, parseFloat(process.env.WRITER_WENDU || '0.9') || 0.9),
)

export interface MoXingCanShu {
  模型: string
  wenDu?: number
  top_p?: number
  最大Tokens?: number
  思考模式?: 'enabled' | 'disabled'
  思考强度?: string
  上下文预算?: number
  响应格式?: {
    type: 'json_object' | 'text'
  }
}

export function huoQuMoRenMoXingMing(): string {
  const ming = (process.env.MAGPIE_MO_XING_CHI || '').split(',')
    .map((xiang) => (xiang.split('|')[0] || '').trim())
    .find((xiang) => xiang !== '')
  const zhiDing = (process.env.MAGPIE_MO_XING_MING || '').trim()
  if (ming) return ming
  if (zhiDing) return zhiDing
  const muBen = 读取生产竞速池成员()
  return muBen.是否可用 ? muBen.成员[0] : 'kilo-auto/free'
}

export function huoQuZuiJianMoXingMing(): string {
  const ming = (process.env['MAGPIE_ZUI_JIAN_MO_XING'] || '').trim()
  return ming || huoQuMoRenMoXingMing()
}

const ShangXiaWenTokenYuSuan = 60000

export const 压缩阈值占上下文比例 = 0.6

const 最近历史窗口条数默认 = 200

const 摘要素材单轮Token上限默认 = 10000

export function 读取最近历史窗口条数(): number {
  const peiZhiZhi = (process.env['ZUI_JIN_LI_SHI_CHUANG_KOU'] || '').trim()
  const shuZhi = Number(peiZhiZhi)
  return Number.isInteger(shuZhi) && shuZhi > 0 ? shuZhi : 最近历史窗口条数默认
}

function 读取素材单轮Token上限(): number {
  const peiZhiZhi = (process.env['ZHAI_YAO_MEI_LUN_SU_CAI_TOKEN'] || '').trim()
  if (peiZhiZhi === '') return 摘要素材单轮Token上限默认
  const shuZhi = Number(peiZhiZhi)
  return Number.isFinite(shuZhi) && shuZhi >= 0 ? Math.floor(shuZhi) : 摘要素材单轮Token上限默认
}

export const 摘要默认最大字符 = 3000

export function 计算压缩阈值(上下文预算: number): number {
  const yuSuan = Number(上下文预算)
  if (!Number.isFinite(yuSuan) || yuSuan <= 0) return 1
  return Math.max(1, Math.floor(yuSuan * 压缩阈值占上下文比例))
}

function 读取压缩阈值(上下文预算: number): number {
  const peiZhiZhi = (process.env['YA_SUO_TOKEN_YU_ZHI'] || '').trim()
  const shuZhi = Number(peiZhiZhi)
  return Number.isFinite(shuZhi) && shuZhi > 0 ? Math.floor(shuZhi) : 计算压缩阈值(上下文预算)
}

function 读取摘要最大字符(): number {
  const peiZhiZhi = (process.env['ZHAI_YAO_ZUI_DA_ZI_FU'] || '').trim()
  const shuZhi = Number(peiZhiZhi)
  return Number.isFinite(shuZhi) && shuZhi > 0 ? Math.floor(shuZhi) : 摘要默认最大字符
}

export const AI配置 = {
  moRenMoXing: {
    api密钥: process.env.MAGPIE_MO_XING_CHI_MI_YAO || '',
    基础地址: process.env.MAGPIE_MO_XING_CHI_JI_CHU || 'http://127.0.0.1:3425',
    模型: huoQuMoRenMoXingMing(),
  },

  模型: {
    DaoYan: {
      模型: huoQuMoRenMoXingMing(),
      top_p: 0.95,
      最大Tokens: 32000,
      思考模式: 'enabled',
      思考强度: 'max',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    XieShou: {
      模型: huoQuMoRenMoXingMing(),
      最大Tokens: 4000,
      思考模式: 写手思考 ? 'enabled' : 'disabled',
      ...(写手思考
        ? { 思考强度: process.env['WRITER_SI_KAO_QIANG_DU'] || 'max' }
        : { wenDu: 写手温度 }),
    } as MoXingCanShu,

    HeBing: {
      模型: huoQuMoRenMoXingMing(),
      top_p: 0.95,
      最大Tokens: 32000,
      思考模式: 'enabled',
      思考强度: 'max',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    QingGanFenXi: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.2,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    RiChengShengCheng: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0,
      最大Tokens: 4000,
      思考模式: 'disabled',
      响应格式: { type: 'text' },
    } as MoXingCanShu,

    HaoGanDuPingPan: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.2,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    JiYiZhaiYao: {
      模型: huoQuMoRenMoXingMing(),
      top_p: 0.95,
      最大Tokens: 32000,
      思考模式: 'enabled',
      思考强度: 'max',
      上下文预算: 900000,
    } as MoXingCanShu,

    AnQuanShenHe: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    RenSheShenHe: {
      模型: huoQuZuiJianMoXingMing(),
      wenDu: 0,
      最大Tokens: 2000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    GuanJianShiJian: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.2,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    WenJianShengCheng: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.4,
      top_p: 0.9,
      最大Tokens: 16000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
      上下文预算: 16000,
    } as MoXingCanShu,

    JunShiQiuZhu: {
      模型: huoQuMoRenMoXingMing(),
      top_p: 0.95,
      最大Tokens: 64000,
      思考模式: 'enabled',
      思考强度: 'max',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    BiaoBaiJianCe: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    HuShanJianCe: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    ShiPoJianCe: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    JieShouBiaoBaiJianCe: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    ShenJingBingJianCe: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    TuPianShenHe: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    SiLianJian: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    JiaoSeJingGaoFanYing: {
      模型: huoQuMoRenMoXingMing(),
      wenDu: 0.1,
      最大Tokens: 32000,
      思考模式: 'disabled',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    KaiChangBai: {
      模型: huoQuMoRenMoXingMing(),
      top_p: 0.95,
      最大Tokens: 16000,
      思考模式: 'enabled',
      思考强度: 'max',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

    FuPanShengCheng: {
      模型: huoQuMoRenMoXingMing(),
      top_p: 0.95,
      最大Tokens: 64000,
      思考模式: 'enabled',
      思考强度: 'max',
      响应格式: { type: 'json_object' },
    } as MoXingCanShu,

  },

  prompt: {
    liShiXiaoXiShuLiang: 200,
    junShiLiShiXiaoXiShuLiang: 100,
    liShiCaiDuanBuZhang: 1,
    zhuRuYuSuanZiFu: (() => {
      const jieXi = parseInt(process.env.ZHU_RU_YU_SUAN_ZI_FU || '600000', 10)
      return Number.isFinite(jieXi) && jieXi > 0 ? jieXi : 600000
    })(),
    zhuRuZuiShaoBaoLiuTiaoShu: 20,
    shangXiaWenTokenYuSuan: ShangXiaWenTokenYuSuan,
    benLunTuXiangZuiDuoZhuRuShu: 8,
    jiaoSeChenJinZhiLing: '【从现在起，你就是TA】',
    kaiChangBaiFaSongGaiLv: 0.5,
    kaiChangBaiZhuDongDangWei: {
      主动型: 0.85,
      中间型: 0.35,
      被动型: 0.05,
      极被动型: 0.02,
    } as Record<string, number>,
    kaiChangBaiMoRenZhuDongDangWei: '中间型',
    zuiJinLiShiChuangKou: 读取最近历史窗口条数(),
  },

  haoGanDu: {
    xinRenQuanZhong: 0.35,
    qinMiQuanZhong: 0.25,
    quWeiQuanZhong: 0.2,
    guanHuaiQuanZhong: 0.2,
    zuiDaBianHua: 60,
    zuiXiaoBianHua: -60,
    zongFenShangXian: 1000,
    zongFenXiaXian: 0,
  },

  zhongShi: {
    keZhongShiZuiDaCiShu: (() => {
      const yuan = Number(process.env['AI_ZhongShiZuiDaCiShu'])
      return Number.isInteger(yuan) && yuan >= 0 && yuan <= 10 ? yuan : 4
    })(),
    tuiBiJiChuHaoMiao: 1000,
    tuiBiZuiDaHaoMiao: 4000,
    rongDuanLianXuShiBaiYuZhi: 8,
    rongDuanLengQueHaoMiao: 30 * 1000,
  },

  kongXiangYing: {
    zuiDaCiShu: 3,
    tuiBiJiChuHaoMiao: 5000,
    tuiBiZuiDaHaoMiao: 20000,
  },

  biaoBai: {
    zhuDongYuZhi: 800,
  },

  zhaiYao: {
    zuiDaZiFu: 读取摘要最大字符(),
    yaSuoTokenYuZhi: 读取压缩阈值(ShangXiaWenTokenYuSuan),
    meiLunSuCaiTokenShangXian: 读取素材单轮Token上限(),
    piLiangTiaoShu: 1000,
    zuiDaPiCi: 3200,
    suoTtlMiao: 10 * 60,
  },

  huiXiang: {
    zuiDaDuanLuo: 12,
    meiDuanZuiDaZiShu: 120,
    zuiDaCiShu: 24,
    shuangFangMeiCeTiaoShu: 6,
    zuiDaShuCha: 1500,
  },

  响应格式: {
    wenBen: 'text',
    json: 'json_object',
  },
} as const

interface 模型灰度分组 {
  mingCheng: string
  biLi: number
  思考强度?: string
}

interface 模型灰度策略 {
  qiYong: boolean
  fenZu: 模型灰度分组[]
}

export interface 合并两跳配置 {
  qiYong: boolean
  huiDuBiLi: number
  huiDuJiaoSe: readonly string[]
  yunXuHuiTui: boolean
  回退最多次数: number
}

const 合并默认回退最多次数 = 1

function 读开关(键名: string, moRen: boolean): boolean {
  const 原值 = (process.env[键名] || '').trim().toLowerCase()
  if (原值 === '') return moRen
  return 原值 === '1' || 原值 === 'true' || 原值 === 'yes' || 原值 === 'on'
}

export function 读取合并两跳配置(): 合并两跳配置 {
  const 比例原 = (process.env['HE_BING_LIANG_TIAO_HUI_DU_BI_LI'] || '').trim()
  const 比例 = 比例原 === '' ? 100 : Math.max(0, Math.min(100, Number(比例原) || 0))
  const 名单 = (process.env['HE_BING_LIANG_TIAO_HUI_DU_JIAO_SE'] || '')
    .split(/[,，\s]+/)
    .map((xiang) => xiang.trim())
    .filter((xiang) => xiang !== '')
  const 次数原 = Number(process.env['HE_BING_LIANG_TIAO_ZUI_DA_HUI_TUI_CI_SHU'])
  return {
    qiYong: 读开关('HE_BING_LIANG_TIAO_QI_YONG', true),
    huiDuBiLi: 比例,
    huiDuJiaoSe: 名单,
    yunXuHuiTui: 读开关('HE_BING_LIANG_TIAO_YUN_XU_HUI_TUI', true),
    回退最多次数: Number.isInteger(次数原) && 次数原 >= 0 ? 次数原 : 合并默认回退最多次数,
  }
}

export function 角色分桶(jiaoSeId: string): number {
  const 种子 = typeof jiaoSeId === 'string' ? jiaoSeId.trim() : ''
  if (种子 === '') return 0
  let 哈希 = 2166136261
  for (let 位 = 0; 位 < 种子.length; 位 += 1) {
    哈希 ^= 种子.charCodeAt(位)
    哈希 = Math.imul(哈希, 16777619) >>> 0
  }
  哈希 ^= 哈希 >>> 16
  哈希 = Math.imul(哈希, 0x7feb352d) >>> 0
  哈希 ^= 哈希 >>> 15
  哈希 = Math.imul(哈希, 0x846ca68b) >>> 0
  哈希 ^= 哈希 >>> 16
  return (哈希 >>> 0) % 100
}

export function 是否走合并两跳(
  jiaoSeId: string,
  配置: 合并两跳配置 = 读取合并两跳配置(),
): boolean {
  if (!配置.qiYong) return false
  const 种子 = typeof jiaoSeId === 'string' ? jiaoSeId.trim() : ''
  if (种子 !== '' && 配置.huiDuJiaoSe.includes(种子)) return true
  if (配置.huiDuBiLi >= 100) return true
  if (配置.huiDuBiLi <= 0) return false
  return 角色分桶(种子) < 配置.huiDuBiLi
}

function duQuHuiDu(模型类型: string, moRenFenZu: 模型灰度分组[]): 模型灰度策略 {
  const kaiGuan = (process.env[`HUI_DU_${模型类型.toUpperCase()}_QI_YONG`] || '').trim().toLowerCase()
  const qiYong = kaiGuan === '1' || kaiGuan === 'true' || kaiGuan === 'yes' || kaiGuan === 'on'
  if (!qiYong) return { qiYong: false, fenZu: moRenFenZu.slice(0, 1) }
  const yuanWen = process.env[`HUI_DU_${模型类型.toUpperCase()}_FEN_ZU`]
  if (!yuanWen) return { qiYong: true, fenZu: moRenFenZu }
  try {
    const jieXi = JSON.parse(yuanWen) as 模型灰度分组[]
    const guoLv = jieXi.filter((zu) => typeof zu.mingCheng === 'string' && typeof zu.biLi === 'number' && zu.biLi > 0)
    if (guoLv.length === 0) return { qiYong: true, fenZu: moRenFenZu }
    return { qiYong: true, fenZu: guoLv }
  } catch {
    return { qiYong: true, fenZu: moRenFenZu }
  }
}

function xuanZeHuiDuFenZu(
  ceLue: 模型灰度策略,
  suiJiShu: number = Math.random(),
): 模型灰度分组 {
  const zong = ceLue.fenZu.reduce((he, zu) => he + zu.biLi, 0)
  let leiJi = 0
  for (const zu of ceLue.fenZu) {
    leiJi += zu.biLi / zong
    if (suiJiShu < leiJi) return zu
  }
  return ceLue.fenZu[ceLue.fenZu.length - 1]
}

const 模型灰度策略: Record<string, 模型灰度策略> = {
  DaoYan: duQuHuiDu('DaoYan', [
    { mingCheng: 'gaoJingQueMax', biLi: 100, 思考强度: 'max' },
  ]),
  JunShiQiuZhu: duQuHuiDu('JunShiQiuZhu', [
    { mingCheng: 'jiZhun', biLi: 100, 思考强度: 'max' },
  ]),
  KaiChangBai: duQuHuiDu('KaiChangBai', [
    { mingCheng: 'chenJinMax', biLi: 100, 思考强度: 'max' },
  ]),
  JiYiZhaiYao: duQuHuiDu('JiYiZhaiYao', [
    { mingCheng: 'wenDingMax', biLi: 100, 思考强度: 'max' },
  ]),
  FuPanShengCheng: duQuHuiDu('FuPanShengCheng', [
    { mingCheng: 'fuPanMax', biLi: 100, 思考强度: 'max' },
  ]),
}

const 单次超时默认毫秒: Record<string, number> = {
  HeBing: 90_000,
  XieShou: 30_000,
  RenSheShenHe: 40_000,
  AnQuanShenHe: 30_000,
  QingGanFenXi: 60_000,
  HaoGanDuPingPan: 60_000,
  GuanJianShiJian: 60_000,
  DaoYan: 90_000,
  JunShiQiuZhu: 120_000,
  WenJianShengCheng: 60_000,
  RiChengShengCheng: 30_000,
  FuPanShengCheng: 120_000,
  JiYiZhaiYao: 150_000,
}

const 单次超时兜底毫秒 = 45_000
const 单次超时下限毫秒 = 5_000
const 单次超时上限毫秒 = 600_000
const 重试余量默认毫秒 = 30_000
const 重试余量上限毫秒 = 300_000

function 读取时限毫秒(键名: string, 下限: number, 上限: number): number | null {
  const 原值 = Number(process.env[键名])
  if (!Number.isFinite(原值) || 原值 < 下限) return null
  return Math.min(上限, Math.trunc(原值))
}

export function 读取单次超时毫秒(模型类型: string): number {
  const 专用 = 读取时限毫秒(`AI_DAN_CI_CHAO_SHI_HAO_MIAO_${模型类型}`, 单次超时下限毫秒, 单次超时上限毫秒)
  if (专用 !== null) return 专用
  const 通用 = 读取时限毫秒('AI_DAN_CI_CHAO_SHI_HAO_MIAO', 单次超时下限毫秒, 单次超时上限毫秒)
  if (通用 !== null) return 通用
  return 单次超时默认毫秒[模型类型] ?? 单次超时兜底毫秒
}

export function 读取调用总预算毫秒(模型类型: string): number {
  const 余量 = 读取时限毫秒('AI_CHONG_SHI_YU_LIANG_HAO_MIAO', 0, 重试余量上限毫秒) ?? 重试余量默认毫秒
  return 读取单次超时毫秒(模型类型) + 余量
}

export function 读取最长调用预算毫秒(): number {
  return Object.keys(AI配置.模型).reduce((zuiDa, 类型) => Math.max(zuiDa, 读取调用总预算毫秒(类型)), 0)
}

export function yingYongHuiDuCanShu(
  模型类型: string,
  jiChu: MoXingCanShu,
  suiJiShu: number = Math.random(),
): MoXingCanShu {
  const ceLue = 模型灰度策略[模型类型]
  if (!ceLue || !ceLue.qiYong) return jiChu
  const fenZu = xuanZeHuiDuFenZu(ceLue, suiJiShu)
  return {
    ...jiChu,
    思考强度: fenZu.思考强度 || jiChu.思考强度,
  }
}
