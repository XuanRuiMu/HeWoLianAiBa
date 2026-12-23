import OpenAI from 'openai'
import {
  AI配置,
  huoQuMoRenMoXingMing,
  huoQuZuiJianMoXingMing,
  读取单次超时毫秒,
  读取调用总预算毫秒,
  读取最长调用预算毫秒,
} from '../config/AI配置'
import { 通用知识结束标记, 通用知识开始标记, 用户内容结束标记, 用户内容开始标记 } from '../config/通用知识库'
import { peiZhi } from '../config'
import { huoQuFanYi } from '../config/translations'
import { jiSuanAIChanShu, type 参数上下文 } from '../config/AI参数策略'
import { jiLuAIJiLu, debug日志 } from './debug日志'
import { chuangJianRiZhiYinQing } from './日志引擎'
import { guJiTokenShu } from './token估算'
import { 创建请求对冲器, type DuiChongQingQiu, type DuiChongPeiZhi } from './请求对冲'
import { chuShiHuaMoXingLuYou } from '../services/模型路由'

export type 对话块 =
  | { type: 'input_text'; text: string }
  | { type: 'input_image'; image_url: string; detail?: 'low' | 'high' | 'auto' }

export interface 对话消息 {
  jiaoSe: 'system' | 'user' | 'assistant'
  neiRong: string | 对话块[]
}

export interface 调用参数 {
  模型?: string
  wenDu?: number
  top_p?: number
  最大Tokens?: number
  响应格式?: { type: 'json_object' | 'text' }
  思考模式?: 'enabled' | 'disabled'
  思考强度?: string
  上下文预算?: number
  优先级?: 调用优先级
  xiaoXi: 对话消息[]
}

export type 调用优先级 = '交互' | '后台'

export interface 调用结果 {
  neiRong: string
  siKaoNeiRong?: string
  yuanShuJu: unknown
  xinXi: { role: string; neiRong: string }
  moXing?: string
  shiYongLiang?: { shuRuToken: number; shuChuToken: number; zongToken: number; mingZhongToken: number }
}

type 错误分类 = 'keZhongShi' | 'buKeZhongShi'

interface 分类错误 extends Error {
  fenLei: 错误分类
  zhuangTaiMa?: number
}

const 可重试最大次数 = AI配置.zhongShi.keZhongShiZuiDaCiShu
const KongXiangYingZuiDaCiShu = AI配置.kongXiangYing.zuiDaCiShu
const RongDuanLianXuShiBaiYuZhi = AI配置.zhongShi.rongDuanLianXuShiBaiYuZhi
const RongDuanLengQueHaoMiao = AI配置.zhongShi.rongDuanLengQueHaoMiao

let rongDuanKaiQiShiJian = 0
let lianXuShiBaiCiShu = 0

const 代理分发器缓存 = new Map<string, unknown>()

async function huoQuDaiLiFenFaQi(代理: string): Promise<unknown> {
  const 已有 = 代理分发器缓存.get(代理)
  if (已有) return 已有
  const { ProxyAgent } = await import('undici')
  const 分发器 = new ProxyAgent(代理)
  代理分发器缓存.set(代理, 分发器)
  return 分发器
}

export function chongZhiRongDuan(): void {
  rongDuanKaiQiShiJian = 0
  lianXuShiBaiCiShu = 0
}

function rongDuanShiFouKaiQi(): boolean {
  if (!rongDuanKaiQiShiJian) return false
  if (Date.now() - rongDuanKaiQiShiJian > RongDuanLengQueHaoMiao) {
    rongDuanKaiQiShiJian = 0
    lianXuShiBaiCiShu = 0
    return false
  }
  return true
}

function jiLuChengGongRongDuan(): void {
  lianXuShiBaiCiShu = 0
}

function jiLuShiBaiRongDuan(): void {
  lianXuShiBaiCiShu += 1
  if (lianXuShiBaiCiShu >= RongDuanLianXuShiBaiYuZhi) {
    rongDuanKaiQiShiJian = Date.now()
  }
}

function fenLeiDiaoYongCuoWu(cuoWu: unknown): 分类错误 {
  const yuanXinXi = 取根因消息(cuoWu)
  const zhuangTaiMa = tiQuZhuangTaiMa(cuoWu)
  let keZhongShi = zhuangTaiMa === null ? true : zhuangTaiMa === 429 || zhuangTaiMa >= 500
  let 已继承分类 = false
  const 已检查 = new Set<unknown>()
  let 当前: unknown = cuoWu
  while (当前 && typeof 当前 === 'object' && !已检查.has(当前)) {
    已检查.add(当前)
    const 值 = 当前 as { fenLei?: unknown; cause?: unknown }
    if (值.fenLei === 'keZhongShi' || 值.fenLei === 'buKeZhongShi') {
      keZhongShi = 值.fenLei === 'keZhongShi'
      已继承分类 = true
      break
    }
    当前 = 值.cause
  }
  if (!已继承分类 && zhuangTaiMa !== null && zhuangTaiMa >= 400 && zhuangTaiMa < 500 && zhuangTaiMa !== 429) keZhongShi = false
  if (!已继承分类 && zhuangTaiMa === null && /404|401|403|422|not found|invalid|unauthorized|forbidden/i.test(yuanXinXi)) keZhongShi = false
  const fenLeiCuoWu = new Error(yuanXinXi) as 分类错误
  fenLeiCuoWu.fenLei = keZhongShi ? 'keZhongShi' : 'buKeZhongShi'
  if (zhuangTaiMa !== null) fenLeiCuoWu.zhuangTaiMa = zhuangTaiMa
  return fenLeiCuoWu
}

function tiQuZhuangTaiMa(cuoWu: unknown): number | null {
  const 收集: unknown[] = [cuoWu]
  const 已访问 = new Set<unknown>()
  let 索引 = 0
  while (索引 < 收集.length) {
    const 当前 = 收集[索引++]
    if (当前 === null || typeof 当前 !== 'object') continue
    if (已访问.has(当前)) continue
    已访问.add(当前)
    const 对象 = 当前 as Record<string, unknown>
    for (const 键 of ['status', 'statusCode', 'code', 'zhuangTaiMa']) {
      const jieGuo = jieXiZhuangTaiMa(对象[键])
      if (jieGuo !== null) return jieGuo
    }
    const 原因 = 对象['cause']
    if (原因 !== null && typeof 原因 === 'object') 收集.push(原因)
  }
  const wenBen = cuoWu instanceof Error ? `${cuoWu.name} ${cuoWu.message}` : String(cuoWu)
  const piPei = wenBen.match(/(?:http|status|状态码)[^\d]{0,6}(\d{3})\b/i)
  if (piPei) {
    const shuZhi = Number(piPei[1])
    if (Number.isInteger(shuZhi) && shuZhi >= 400 && shuZhi < 600) return shuZhi
  }
  return null
}

function 取根因消息(cuoWu: unknown): string {
  let 当前: unknown = cuoWu
  const 已访问 = new Set<unknown>()
  while (当前 !== null && typeof 当前 === 'object' && !已访问.has(当前)) {
    已访问.add(当前)
    if (当前 instanceof Error) {
      const 消息 = String(当前.message || '')
      if (消息 !== '' && 消息 !== 'Connection error.' && !/^Connection error\b/.test(消息)) return 消息
      当前 = (当前 as { cause?: unknown }).cause
    } else {
      break
    }
  }
  return cuoWu instanceof Error ? cuoWu.message : String(cuoWu)
}

function jieXiZhuangTaiMa(zhi: unknown): number | null {
  if (typeof zhi === 'number' && Number.isInteger(zhi) && zhi >= 400 && zhi < 600) return zhi
  if (typeof zhi === 'string') {
    const piPei = zhi.match(/(\d{3})/)
    if (piPei) {
      const shuZhi = Number(piPei[1])
      if (shuZhi >= 400 && shuZhi < 600) return shuZhi
    }
  }
  return null
}

function jiSuanTuiBiHaoMiao(changCi: number): number {
  return Math.min(AI配置.zhongShi.tuiBiJiChuHaoMiao * 2 ** changCi, AI配置.zhongShi.tuiBiZuiDaHaoMiao)
}

const BingFaXianLiuTuiBiJiChuHaoMiao = (() => {
  const yuan = Number(process.env['AI_BING_FA_XIAN_LIU_TUI_BI_HAO_MIAO'])
  if (!Number.isFinite(yuan) || yuan < 500) return 15000
  return Math.min(120000, Math.trunc(yuan))
})()

const XianLiuZuiDaChangShiCiShu = (() => {
  const yuan = Number(process.env['AI_XIAN_LIU_ZUI_DA_CHANG_SHI_CI_SHU'])
  if (!Number.isFinite(yuan) || yuan < 1) return 8
  return Math.min(20, Math.trunc(yuan))
})()

function shiBingFaXianLiu(cuoWu: unknown): boolean {
  const e = cuoWu as { daiMa?: unknown; xiangYingWenBen?: unknown; status?: unknown } | null
  const wenBen = [
    cuoWu instanceof Error ? cuoWu.message : String(cuoWu),
    typeof e?.daiMa === 'string' ? e.daiMa : '',
    typeof e?.xiangYingWenBen === 'string' ? e.xiangYingWenBen : '',
  ].join(' ')
  if (e?.status === 429) return true
  return /concurrency_limit_exceeded|too many concurrent|并发.*上限|concurrency limit|rate_limit/i.test(wenBen)
}

function jiSuanBingFaTuiBiHaoMiao(changCi: number): number {
  return Math.min(BingFaXianLiuTuiBiJiChuHaoMiao * 1.5 ** changCi, 120000)
}

function dengDai(haoMiao: number): Promise<void> {
  return new Promise((jieJue) => setTimeout(jieJue, haoMiao))
}

function tiQuShiYongLiang(
  xiangYing: unknown,
): { shuRuToken: number; shuChuToken: number; zongToken: number; mingZhongToken: number } | undefined {
  const yuan = xiangYing as {
    usage?: {
      input_tokens?: unknown
      output_tokens?: unknown
      total_tokens?: unknown
      prompt_tokens?: unknown
      completion_tokens?: unknown
      input_tokens_details?: { cached_tokens?: unknown } | null
      prompt_cache_hit_tokens?: unknown
    } | null
  }
  const yongLiang = yuan?.usage
  if (!yongLiang || typeof yongLiang !== 'object') return undefined
  const shuRu = Number(yongLiang.input_tokens ?? yongLiang.prompt_tokens ?? NaN)
  const shuChu = Number(yongLiang.output_tokens ?? yongLiang.completion_tokens ?? NaN)
  const zong = Number(yongLiang.total_tokens ?? NaN)
  if (!Number.isFinite(shuRu) && !Number.isFinite(shuChu) && !Number.isFinite(zong)) return undefined
  const shuRuZheng = Number.isFinite(shuRu) ? Math.max(0, Math.floor(shuRu)) : 0
  const shuChuZheng = Number.isFinite(shuChu) ? Math.max(0, Math.floor(shuChu)) : 0
  const mingZhong = Number(yongLiang.input_tokens_details?.cached_tokens ?? yongLiang.prompt_cache_hit_tokens ?? 0)
  return {
    shuRuToken: shuRuZheng,
    shuChuToken: shuChuZheng,
    zongToken: Number.isFinite(zong) ? Math.max(0, Math.floor(zong)) : shuRuZheng + shuChuZheng,
    mingZhongToken: Number.isFinite(mingZhong)
      ? Math.min(shuRuZheng, Math.max(0, Math.floor(mingZhong)))
      : 0,
  }
}

let mockTiaoYong: ((canShu: 调用参数) => Promise<调用结果>) | null = null

export function sheZhiMockTiaoYong(
  mock: ((canShu: 调用参数) => Promise<调用结果>) | null,
): void {
  mockTiaoYong = mock
}

let 实例: OpenAI | null = null

export function 构建请求输入<T extends { jiaoSe: string; neiRong: unknown }>(
  xiaoXi: readonly T[],
): Array<{ role: string; content: unknown }> {
  return xiaoXi.map((x) => ({ role: x.jiaoSe, content: x.neiRong }))
}

export interface ChiChengYuanPeiZhi {
  moXing: string
  jiChu: string
  miYao: string
  quanZhong?: number
}

interface ChiChengYuanZhuangTai {
  moXing: string
  jiChu: string
  miYao: string
  quanZhong: number
  lianXuShiBai: number
  lengQueDaoShiJian: number
  pingJunHaoShi: number
  chengGongCiShu: number
  shiBaiCiShu: number
}

const 模型池: ChiChengYuanZhuangTai[] = []

const LengQueJiChuHaoMiao = (() => {
  const yuan = Number(process.env['MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO'])
  if (!Number.isFinite(yuan) || yuan < 1000) return 30000
  return Math.min(600000, Math.trunc(yuan))
})()

const LengQueZuiDaHaoMiao = (() => {
  const yuan = Number(process.env['MAGPIE_MO_XING_CHI_LENG_QUE_ZUI_DA_HAO_MIAO'])
  if (!Number.isFinite(yuan) || yuan < 1000) return 600000
  return Math.trunc(yuan)
})()

const ShiBaiShangXian = (() => {
  const yuan = Number(process.env['MAGPIE_MO_XING_CHI_SHI_BAI_SHANG_XIAN'])
  if (!Number.isFinite(yuan) || yuan < 1) return 2
  return Math.min(10, Math.trunc(yuan))
})()

export function zhuCeMoXingChi(chengYuan: ChiChengYuanPeiZhi[]): void {
  模型池.length = 0
  for (const xiang of chengYuan) {
    const ming = String(xiang.moXing || '').trim()
    if (ming === '') continue
    const quant = typeof xiang.quanZhong === 'number' && Number.isFinite(xiang.quanZhong) && xiang.quanZhong > 0
      ? xiang.quanZhong
      : 1
    模型池.push({
      moXing: ming,
      jiChu: String(xiang.jiChu || '').replace(/\/$/, ''),
      miYao: String(xiang.miYao || ''),
      quanZhong: quant,
      lianXuShiBai: 0,
      lengQueDaoShiJian: 0,
      pingJunHaoShi: 0,
      chengGongCiShu: 0,
      shiBaiCiShu: 0,
    })
  }
}

export function qingKongMoXingChi(): void {
  模型池.length = 0
}

export function 模型池规模(): number {
  return 模型池.length
}

function 取可用成员(): ChiChengYuanZhuangTai[] {
  const xianZai = Date.now()
  return 模型池.filter((x) => x.lengQueDaoShiJian <= xianZai)
}

function 按健康排序(成员: ChiChengYuanZhuangTai[]): ChiChengYuanZhuangTai[] {
  const 分数 = (x: ChiChengYuanZhuangTai): number => {
    const 平均毫秒 = x.pingJunHaoShi > 0 ? x.pingJunHaoShi : 60_000
    if (x.chengGongCiShu > 0) return 平均毫秒 + x.lianXuShiBai * 2_000
    if (x.shiBaiCiShu === 0) return 1_000_000
    return 2_000_000 + x.shiBaiCiShu * 60_000 + 平均毫秒
  }
  return [...成员].sort((a, b) => 分数(a) - 分数(b))
}

const 主候选固定模型默认 = 'orcarouter/deepseek/deepseek-v4.1-flash-1214-free'

export function 读取主候选固定模型(): string {
  const 原值 = process.env['AI_ZHU_HOU_XUAN_MO_XING']
  if (原值 === undefined) return 主候选固定模型默认
  const 规范 = 原值.trim()
  if (规范 === '') return 主候选固定模型默认
  const 小写 = 规范.toLowerCase()
  if (小写 === 'off' || 小写 === 'false' || 小写 === '0' || 小写 === 'none' || 小写 === '关闭') return ''
  return 规范
}

function 固定主候选排序(成员: ChiChengYuanZhuangTai[]): ChiChengYuanZhuangTai[] {
  const 主候选 = 读取主候选固定模型()
  if (主候选 === '') return 成员
  const 命中 = 成员.filter((x) => x.moXing === 主候选)
  if (命中.length === 0) return 成员
  return [...命中, ...成员.filter((x) => x.moXing !== 主候选)]
}

function 记成员成功(x: ChiChengYuanZhuangTai, haoShi: number): void {
  x.lianXuShiBai = 0
  x.lengQueDaoShiJian = 0
  x.chengGongCiShu += 1
  x.pingJunHaoShi = x.pingJunHaoShi === 0 ? haoShi : Math.round(x.pingJunHaoShi * 0.7 + haoShi * 0.3)
}

function 是限流或额度错误(cuoWu: unknown): boolean {
  const 错 = cuoWu as { status?: unknown; daiMa?: unknown; message?: unknown } | null
  const 状态 = Number(错?.status)
  if (状态 === 429) return true
  const 文本 = `${typeof 错?.daiMa === 'string' ? 错.daiMa : ''} ${typeof 错?.message === 'string' ? 错.message : ''}`.toLowerCase()
  return /rate.?limit|quota|credit|insufficient|余额不足|额度/i.test(文本)
}

function 是可重试网络错误(cuoWu: unknown): boolean {
  if (cuoWu === undefined) return false
  const 错 = cuoWu as { status?: unknown; message?: unknown } | null
  const 状态 = Number(错?.status)
  if (状态 !== null && 状态 >= 500) return true
  const 文本 = `${typeof 错?.message === 'string' ? 错.message : ''}`.toLowerCase()
  return /timeout|etimedout|econnrefused|enotfound|connection/i.test(文本)
}

function 是否应立刻冷却(cuoWu: unknown): boolean {
  const 错 = cuoWu as { status?: unknown; daiMa?: unknown; message?: unknown } | null
  const 状态 = Number(错?.status)
  if ([401, 402, 403, 404].includes(状态)) return true
  const 文本 = `${typeof 错?.daiMa === 'string' ? 错.daiMa : ''} ${typeof 错?.message === 'string' ? 错.message : ''}`
  return /http\s*(401|402|403|404)\b|unauthorized|forbidden|not found/i.test(文本)
}

function 解析重试毫秒(cuoWu: unknown): number | null {
  const 错 = cuoWu as { status?: unknown; daiMa?: unknown; message?: unknown; headers?: unknown } | null
  const 文本 = [
    typeof 错?.message === 'string' ? 错.message : '',
    typeof 错?.daiMa === 'string' ? 错.daiMa : '',
  ].join(' ')
  const piPei = 文本.match(/retry.?after[:=]\s*(\d+)/i)
  if (piPei) return Math.max(0, Number(piPei[1])) * 1000
  return null
}

function 记成员失败(x: ChiChengYuanZhuangTai, 立即冷却: boolean = false, cuoWu?: unknown): void {
  x.lianXuShiBai += 1
  x.shiBaiCiShu += 1
  const 可用 = 立即冷却 || x.lianXuShiBai >= ShiBaiShangXian
  if (!可用) return
  if (!立即冷却 && 是可重试网络错误(cuoWu)) return
  let 基础毫秒 = LengQueJiChuHaoMiao
  if (是限流或额度错误(cuoWu)) 基础毫秒 = Math.max(基础毫秒, 30000)
  const 重试毫秒 = 解析重试毫秒(cuoWu ?? null)
  if (重试毫秒 !== null && 重试毫秒 > 基础毫秒) 基础毫秒 = 重试毫秒
  const 指数 = Math.min(x.lianXuShiBai - 1, 30)
  let 冷却毫秒 = Math.floor(基础毫秒 * 2 ** 指数)
  if (冷却毫秒 > LengQueZuiDaHaoMiao) 冷却毫秒 = LengQueZuiDaHaoMiao
  x.lengQueDaoShiJian = Date.now() + 冷却毫秒
  debug日志.warn('模型路由', `模型失败进入冷却（第 ${x.lianXuShiBai} 次失败）`, {
    xiang_qing: {
      mo_xing: x.moXing,
      lian_xu_shi_bai: x.lianXuShiBai,
      leng_que_miao: Math.round(冷却毫秒 / 1000),
    },
  })
}

export function 模型池快照(): Array<Record<string, unknown>> {
  const xianZai = Date.now()
  return 模型池.map((x) => ({
    模型: x.moXing,
    权重: x.quanZhong,
    冷却中: x.lengQueDaoShiJian > xianZai,
    冷却到毫秒: x.lengQueDaoShiJian,
    连续失败: x.lianXuShiBai,
    成功: x.chengGongCiShu,
    失败: x.shiBaiCiShu,
    平均毫秒: x.pingJunHaoShi,
  }))
}

export function 模型池注入测试失败(moXing: string, cuoWu?: unknown): Array<Record<string, unknown>> {
  const x = 模型池.find((项) => 项.moXing === moXing)
  if (x) 记成员失败(x, true, cuoWu)
  return 模型池快照()
}

export function 模型池注入测试成功(moXing: string, haoShi: number): Array<Record<string, unknown>> {
  const x = 模型池.find((项) => 项.moXing === moXing)
  if (x) 记成员成功(x, haoShi)
  return 模型池快照()
}

async function 访问池成员(
  chengYuan: ChiChengYuanZhuangTai,
  yuanBody: Record<string, unknown>,
  chuShiCanShu?: RequestInit,
): Promise<Response> {
  const xinBody = zhuanHuanResponsesWeiChat({ ...yuanBody, model: chengYuan.moXing })
  const 响应 = await fangWenChatCompletion(chengYuan.jiChu, chengYuan.miYao, chengYuan.moXing, xinBody, chuShiCanShu)
  const 响应文本 = await 响应.text()
  if (!响应.ok) {
    const 错 = new Error(`[模型池] ${chengYuan.moXing} HTTP ${响应.status} ${响应文本.slice(0, 200)}`) as Error & {
      status?: number
      daiMa?: string
      xiangYingWenBen?: string
    }
    错.status = 响应.status
    错.xiangYingWenBen = 响应文本
    try {
      const j = JSON.parse(响应文本) as { error?: { code?: string; message?: string } }
      错.daiMa = String(j?.error?.code ?? '')
      错.message = `[模型池] ${chengYuan.moXing} HTTP ${响应.status} ${j?.error?.message ?? 响应文本.slice(0, 160)}`
    } catch {
    }
    throw 错
  }
  let 解析结果: unknown
  try {
    解析结果 = JSON.parse(响应文本)
  } catch {
    throw new Error(`[模型池] ${chengYuan.moXing} 返回非 JSON：${响应文本.slice(0, 160)}`)
  }
  const 空检查 = 解析结果 as ChatCompletionShimResponse
  if (空检查?.error) {
    const 错 = new Error(`[模型池] ${chengYuan.moXing} ${空检查.error.message ?? ''}`) as Error & { daiMa?: string }
    错.daiMa = ''
    throw 错
  }
  const 第一条 = 空检查?.choices?.[0]
  const 正文 = 第一条?.message?.content
  if (typeof 正文 !== 'string' || 正文.trim() === '') {
    const 原因 = String(第一条?.finish_reason ?? 'unknown')
    const 错 = new Error(`[模型池] ${chengYuan.moXing} 返回空正文（${原因}）`) as Error & { daiMa?: string; xiangYingWenBen?: string }
    错.daiMa = 'EMPTY_CONTENT'
    错.xiangYingWenBen = 响应文本
    throw 错
  }
  const 响应体 = chuangJianChatXiangYing(空检查)
  return new Response(await 响应体.text(), {
    status: 响应体.status,
    headers: { ...Object.fromEntries(响应体.headers.entries()), 'x-dsh-actual-model': chengYuan.moXing },
  })
}

const DuiChongPeiZhi: DuiChongPeiZhi = (() => {
  const duiChong = (() => {
    const yuan = Number(process.env['AI_HEDGE_DUI_CHONG_HAO_MIAO'])
    return Number.isFinite(yuan) && yuan >= 100 ? Math.min(30000, Math.trunc(yuan)) : 7000
  })()
  const bingFa = (() => {
    const yuan = Number(process.env['AI_HEDGE_ZUI_DA_BING_FA'])
    return Number.isFinite(yuan) && yuan >= 1 ? Math.min(64, Math.trunc(yuan)) : 24
  })()
  const suLv = (() => {
    const yuan = Number(process.env['AI_HEDGE_MEI_MIAO_XIN_QING_QIU'])
    return Number.isFinite(yuan) && yuan >= 1 ? Math.min(200, Math.trunc(yuan)) : 40
  })()
  const houXuan = (() => {
    const yuan = Number(process.env['AI_HEDGE_ZUI_DUO_HOU_XUAN'])
    return Number.isFinite(yuan) && yuan >= 1 ? Math.min(8, Math.trunc(yuan)) : 2
  })()
  return { 对冲毫秒: duiChong, 最大并发: bingFa, 每秒新请求: suLv, 最多候选: houXuan }
})()

export function 读取请求对冲配置(): DuiChongPeiZhi {
  return { ...DuiChongPeiZhi }
}

const 允许对冲模型类型 = new Set(['DaoYan', 'XieShou', 'HeBing'])

export function 允许对冲调用(模型LeiXing: string, 优先级: 调用优先级): boolean {
  return 优先级 === '交互' && 允许对冲模型类型.has(模型LeiXing)
}

const 对冲器 = 创建请求对冲器(DuiChongPeiZhi)

async function zouMoXingChi(
  yuanBody: Record<string, unknown>,
  chuShiCanShu?: RequestInit,
  waiBuXinHao?: AbortSignal,
): Promise<Response> {
  const zuiJianMoXing = huoQuZuiJianMoXingMing()
  const zhiDingMoXing = String(yuanBody.model ?? '').trim()
  if (zuiJianMoXing !== huoQuMoRenMoXingMing() && zhiDingMoXing === zuiJianMoXing) {
    debug日志.info('模型路由', '最简任务指定模型，跳过模型池', { xiang_qing: { mo_xing: zuiJianMoXing } })
    return 访问池成员({ ...模型池[0], moXing: zuiJianMoXing }, yuanBody, chuShiCanShu)
  }
  const 可用 = 取可用成员()
  if (可用.length === 0) {
    const 错误 = new Error('[模型池] 所有成员均在冷却中，本次无可用模型') as 分类错误
    错误.fenLei = 'buKeZhongShi'
    throw 错误
  }

  const 排序后可用 = 固定主候选排序(按健康排序(可用))
  const 调用上下文 = (yuanBody['__diaoYongShangXiaWen'] ?? {}) as { 模型LeiXing?: unknown; 优先级?: unknown }
  const 模型LeiXing = typeof 调用上下文.模型LeiXing === 'string' ? 调用上下文.模型LeiXing : ''
  const 调用优先级: 调用优先级 =
    调用上下文.优先级 === '后台' ? '后台' : 调用上下文.优先级 === '交互' ? '交互' : 默认调用优先级(模型LeiXing)
  const yunXuDuiChong = 允许对冲调用(模型LeiXing, 调用优先级)
  const 候选成员 = yunXuDuiChong
    ? 排序后可用.slice(0, Math.max(1, DuiChongPeiZhi.最多候选))
    : 排序后可用.slice(0, 1)
  debug日志.info('模型路由', yunXuDuiChong ? '交互调用走延迟对冲' : '后台调用单候选不对冲', {
    xiang_qing: {
      模型LeiXing,
      优先级: 调用优先级,
      可用成员数: 排序后可用.length,
      候选数: 候选成员.length,
      候选顺序: 候选成员.map((x) => x.moXing),
      ...(yunXuDuiChong ? { 对冲毫秒: DuiChongPeiZhi.对冲毫秒, 最多候选: DuiChongPeiZhi.最多候选 } : {}),
    },
  })

  const 最后错误: unknown[] = []

  const houXuan: DuiChongQingQiu[] = 候选成员.map((chengYuan) => ({
    标识: chengYuan.moXing,
    async 执行(signal: AbortSignal): Promise<string> {
      const kaiShi = Date.now()
      if (waiBuXinHao?.aborted) throw new DOMException('aborted', 'AbortError')
      const heBing = new AbortController()
      const onWai = () => heBing.abort()
      waiBuXinHao?.addEventListener('abort', onWai, { once: true })
      const onNei = () => heBing.abort()
      signal.addEventListener('abort', onNei, { once: true })
      const fuZhiCanShu: RequestInit = { ...(chuShiCanShu || {}), signal: heBing.signal }
      try {
        const 响应 = await 访问池成员(chengYuan, yuanBody, fuZhiCanShu)
        const haoShi = Date.now() - kaiShi
        记成员成功(chengYuan, haoShi)
        return `${响应.headers.get('x-dsh-actual-model') || chengYuan.moXing}\u0000${await 响应.text()}`
      } catch (cuoWu) {
        const cuoWuWen = cuoWu instanceof Error ? cuoWu.message : String(cuoWu)
        const shiQuXiao = waiBuXinHao?.aborted === true || heBing.signal.aborted ||
          cuoWu instanceof DOMException && cuoWu.name === 'AbortError' || /aborted/i.test(cuoWuWen)
        if (!shiQuXiao) 最后错误.push(cuoWu)
        if (shiQuXiao) throw new DOMException('aborted', 'AbortError')
        记成员失败(chengYuan, 是否应立刻冷却(cuoWu), cuoWu)
        debug日志.warn('模型路由', '对冲成员失败，等待其他候选', {
          xiang_qing: { mo_xing: chengYuan.moXing, hao_shi: Date.now() - kaiShi, cuo_wu: cuoWuWen.slice(0, 160) },
        })
        throw cuoWu
      } finally {
        waiBuXinHao?.removeEventListener('abort', onWai)
        signal.removeEventListener('abort', onNei)
      }
    },
  }))

  try {
    const jieGuo = await 对冲器.执行(houXuan)
    const fenGe = jieGuo.indexOf('\u0000')
    const shiJiMoXing = fenGe >= 0 ? jieGuo.slice(0, fenGe) : ''
    const wenBen = fenGe >= 0 ? jieGuo.slice(fenGe + 1) : jieGuo
    return new Response(wenBen, {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'x-dsh-actual-model': shiJiMoXing },
    })
  } catch (cuoWu) {
    const 分类错误对象 = 最后错误.length > 0 ? fenLeiDiaoYongCuoWu(最后错误[最后错误.length - 1]) : fenLeiDiaoYongCuoWu(cuoWu)
    const 候选消息 = 最后错误.length > 0 ? String((最后错误[最后错误.length - 1] as Error | { message?: unknown } | null)?.message ?? cuoWu) : String(cuoWu)
    const 错误 = new Error(`[模型池] 对冲后所有候选均失败：${候选消息}`) as 分类错误
    错误.fenLei = 分类错误对象.fenLei
    错误.zhuangTaiMa = 分类错误对象.zhuangTaiMa
    throw 错误
  }
}

async function fangWenChatCompletion(
  jiChu: string,
  miYao: string,
  moXing: string,
  xinBody: Record<string, unknown>,
  chuShiCanShu?: RequestInit,
): Promise<Response> {
  const 基址 = jiChu.replace(/\/$/, '')
  const url = /\/v1$/.test(基址) ? `${基址}/chat/completions` : `${基址}/v1/chat/completions`
  const 代理 = (process.env['AI_MO_XING_DAI_LI'] || '').trim()
  const 附加: Record<string, unknown> = {}
  if (代理 !== '') {
    附加.dispatcher = await huoQuDaiLiFenFaQi(代理)
  }
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${miYao}` },
    body: JSON.stringify({ ...xinBody, model: moXing }),
    signal: chuShiCanShu?.signal,
    ...附加,
  } as RequestInit)
}

async function daiLiMoXingZhiHuan(shuRu: Parameters<typeof fetch>[0], chuShiCanShu?: RequestInit, waiBuXinHao?: AbortSignal): Promise<Response> {
  if (模型池.length === 0) return fetch(shuRu, chuShiCanShu)
  const chuShi = (chuShiCanShu || {}) as RequestInit & { body?: string }
  const yuanBody = JSON.parse(String(chuShi.body || '{}')) as Record<string, unknown>
  return zouMoXingChi(yuanBody, chuShiCanShu, waiBuXinHao)
}

const yiDingZhiFetch = async (shuRu: Parameters<typeof fetch>[0], chuShiCanShu?: Parameters<typeof fetch>[1]): Promise<Response> => {
  let xiangYing: Response
  try {
    xiangYing = 模型池.length > 0
      ? await daiLiMoXingZhiHuan(shuRu, chuShiCanShu, chuShiCanShu?.signal ?? undefined)
      : await fetch(shuRu, chuShiCanShu)
  } catch (yuanCuoWu) {
    const yuanWenBen = yuanCuoWu instanceof Error ? yuanCuoWu.message : String(yuanCuoWu)
    debug日志.warn('通用模型调用', '[AI调用] 模型接口请求抛出异常', {
      xiang_qing: { yuan_wen: yuanWenBen.slice(0, 300) },
    })
    throw yuanCuoWu
  }
  if (xiangYing.ok) return xiangYing
  const wenBen = await xiangYing.text().catch(() => '')
  debug日志.warn('通用模型调用', '[AI调用] 模型接口返回非 2xx', {
    xiang_qing: { zhuang_tai_ma: xiangYing.status, wen_ben: wenBen.slice(0, 300) },
  })
  const cuoWu = new Error(`[模型接口] HTTP ${xiangYing.status} ${wenBen.slice(0, 300)}`) as Error & {
    status?: number
    statusCode?: number
    daiMa?: string
    xiangYingWenBen?: string
  }
  cuoWu.status = xiangYing.status
  cuoWu.statusCode = xiangYing.status
  cuoWu.xiangYingWenBen = wenBen
  try {
    const shuJu = JSON.parse(wenBen) as { error?: { code?: string; type?: string; message?: string } }
    if (shuJu?.error?.code) cuoWu.daiMa = String(shuJu.error.code)
    else if (shuJu?.error?.type) cuoWu.daiMa = String(shuJu.error.type)
  } catch {
  }
  throw cuoWu
}
export function 获取通用模型调用(): OpenAI {
  if (实例) return 实例
  const api密钥 = peiZhi.moRenMoXing.api密钥 || AI配置.moRenMoXing.api密钥
  const 原始地址 = peiZhi.moRenMoXing.基础地址 || AI配置.moRenMoXing.基础地址
  const 规范地址 = /\/v1\/?$/.test(原始地址.replace(/\/$/, '')) ? 原始地址.replace(/\/$/, '') : `${原始地址.replace(/\/$/, '')}/v1`

  const chaoShiHaoMiao = (() => {
    const yuan = Number(process.env['AI_MO_XING_QING_QIU_CHAO_SHI_HAO_MIAO'])
    if (!Number.isFinite(yuan) || yuan < 30000) return 45 * 1000
    return Math.min(1800000, Math.trunc(yuan))
  })()

  实例 = new OpenAI({
    apiKey: api密钥,
    baseURL: 规范地址,
    timeout: Math.max(chaoShiHaoMiao, 读取最长调用预算毫秒()),
    maxRetries: 0,
    fetch: yiDingZhiFetch,
  })
  return 实例
}

type ChatCompletionShimResponse = {
  model?: string
  choices?: Array<{ message?: { content?: string | null; reasoning_content?: string }; finish_reason?: string }>
  usage?: Record<string, unknown>
  error?: { message?: string }
}

function 是否需强制温度等一(moXing: string): boolean {
  const 名 = String(moXing ?? '').toLowerCase()
  return /sensenova[\s/]*kimi[\s-]*k3|kimi[\s-]*k3/.test(名)
}

function 适配模型温度(moXing: string, body: Record<string, unknown>): void {
  if (!是否需强制温度等一(moXing)) return
  if (typeof body.temperature === 'number') body.temperature = 1
}

function zhuanHuanResponsesWeiChat(yuanBody: Record<string, unknown>): Record<string, unknown> {
  const shuRu = yuanBody.input as Array<{ role?: string; content?: unknown }> | undefined
  const messages = Array.isArray(shuRu)
    ? shuRu.map((x) => ({
        role: x.role,
        content: Array.isArray(x.content)
          ? (x.content as Array<{ type: string; text?: string; image_url?: { url: string } }>).map((kuai) =>
              kuai.type === 'input_text'
                ? { type: 'text', text: kuai.text }
                : kuai.type === 'input_image'
                  ? { type: 'image_url', image_url: kuai.image_url }
                  : kuai,
            )
          : x.content,
      }))
    : []
  const xinBody: Record<string, unknown> = { model: yuanBody.model, messages }
  const jsonFormat = (yuanBody.text as { format?: { type?: string } } | undefined)?.format?.type === 'json_object'
  if (jsonFormat) {
    const yiHanJson = messages.some((m) => typeof m.content === 'string' && /json/i.test(m.content))
    if (yiHanJson) xinBody.response_format = { type: 'json_object' }
    if (!yiHanJson) {
      const zuiHou = messages[messages.length - 1]
      if (zuiHou && typeof zuiHou.content === 'string') {
        zuiHou.content = `${zuiHou.content}\n请只输出 JSON 对象，不要输出其他文字。`
      }
      xinBody.response_format = { type: 'json_object' }
    }
  }
  if (typeof yuanBody.temperature === 'number') xinBody.temperature = yuanBody.temperature
  if (typeof yuanBody.top_p === 'number') xinBody.top_p = yuanBody.top_p
  适配模型温度(String(xinBody.model ?? ''), xinBody)
  if (yuanBody.max_output_tokens) xinBody.max_tokens = yuanBody.max_output_tokens
  const effort = (yuanBody.reasoning as { effort?: string } | undefined)?.effort
  if (effort && effort !== 'none') xinBody.reasoning_effort = effort === 'max' ? 'high' : effort
  return xinBody
}

function chuangJianChatXiangYing(shuJu: ChatCompletionShimResponse): Response {
  const neiRong = shuJu.choices?.[0]?.message?.content ?? ''
  const yongLiang = shuJu.usage
  const xinTi = {
    id: 'chat-shim',
    object: 'response',
    model: typeof shuJu.model === 'string' && shuJu.model.trim() !== '' ? shuJu.model : undefined,
    created_at: Math.floor(Date.now() / 1000),
    status: 'completed',
    output: [
      { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: neiRong }] },
    ],
    usage: yongLiang
      ? {
          input_tokens: Number(yongLiang.prompt_tokens ?? 0) || 0,
          output_tokens: Number(yongLiang.completion_tokens ?? 0) || 0,
          total_tokens: Number(yongLiang.total_tokens ?? 0) || 0,
          input_tokens_details: { cached_tokens: Number(yongLiang.prompt_cache_hit_tokens ?? 0) || 0 },
        }
      : undefined,
  }
  return new Response(JSON.stringify(xinTi), { status: 200, headers: { 'Content-Type': 'application/json' } })
}
export function 重置通用模型调用(): void {
  实例 = null
}

export async function 自检模型名可用(): Promise<boolean> {
  const jiChu = String(process.env.MAGPIE_MO_XING_CHI_JI_CHU || peiZhi.moRenMoXing.基础地址 || AI配置.moRenMoXing.基础地址).replace(/\/$/, '')
  const qiYongMoXing = String(process.env.MAGPIE_MO_XING_CHI || peiZhi.moRenMoXing.模型 || AI配置.moRenMoXing.模型).trim()
  const shiGuanFangDuanDian = /api\.deepseek\.com/.test(jiChu)
  const shiGuanFangMingMing = /^deepseek-/i.test(qiYongMoXing)
  if (!shiGuanFangDuanDian || !shiGuanFangMingMing) {
    return true
  }
  const miYao = String(peiZhi.moRenMoXing.api密钥 || AI配置.moRenMoXing.api密钥 || '').trim()
  if (!miYao || !jiChu) return true
  try {
    const xiangYing = await fetch(`${jiChu}/v1/models`, {
      headers: { Authorization: `Bearer ${miYao}` },
      signal: AbortSignal.timeout(15 * 1000),
    })
    if (!xiangYing.ok) {
      debug日志.warn('通用模型调用', `模型名自检跳过：/v1/models 返回 ${xiangYing.status}`)
      return true
    }
    const shuJu = (await xiangYing.json()) as { data?: Array<{ id?: unknown }> }
    const keYong = (shuJu.data ?? []).map((m) => String(m.id ?? '')).filter(Boolean)
    if (keYong.length === 0 || keYong.includes(qiYongMoXing)) return true
    const neiRong = `当前模型名=${qiYongMoXing} 不在官方可用模型列表 [${keYong.join(', ')}] 中，AI 调用将返回 400。请改为官方在册模型名。`
    debug日志.error('通用模型调用', '模型名自检失败：配置的模型名不在官方可用列表', { xiang_qing: { nei_rong: neiRong } })
    const { faSongGaoJing } = await import('./邮件告警')
    void faSongGaoJing('ai_mo_xing_ming_shi_xiao', 'AI 模型名已失效', neiRong).catch(() => undefined)
    return false
  } catch (cuoWu) {
    debug日志.warn('通用模型调用', '模型名自检跳过：拉取 /v1/models 异常', {
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
    return true
  }
}

const 图片固定Token = 1024

function 估算Token(neiRong: string | 对话块[]): number {
  if (typeof neiRong === 'string') return guJiTokenShu(neiRong)
  return neiRong.reduce((zong, kuai) => {
    if (kuai.type === 'input_text') return zong + guJiTokenShu(kuai.text)
    return zong + 图片固定Token
  }, 0)
}

interface 保护区间 {
  kaiShi: number
  jieShu: number
  wenBen: string
}

function tiQu保护区间(
  wenBen: string,
  kaiShiBiaoJi: string,
  jieShuBiaoJi: string,
  zuiHou = false,
): 保护区间 | null {
  const kaiShi = zuiHou ? wenBen.lastIndexOf(kaiShiBiaoJi) : wenBen.indexOf(kaiShiBiaoJi)
  if (kaiShi < 0) return null
  const jieShuWeiZhi = wenBen.indexOf(jieShuBiaoJi, kaiShi + kaiShiBiaoJi.length)
  if (jieShuWeiZhi < 0) return null
  const jieShu = jieShuWeiZhi + jieShuBiaoJi.length
  return { kaiShi, jieShu, wenBen: wenBen.slice(kaiShi, jieShu) }
}

function yiChuQuJian(wenBen: string, quJian: 保护区间 | null): string {
  return quJian ? wenBen.replace(quJian.wenBen, '') : wenBen
}

function jieQuZhiYuSuan(wenBen: string, yuSuan: number, congWei = false): string {
  if (yuSuan <= 0 || wenBen === '') return ''
  let di = 0
  let gao = wenBen.length
  while (di < gao) {
    const zhong = Math.ceil((di + gao) / 2)
    const houXuan = congWei ? wenBen.slice(-zhong) : wenBen.slice(0, zhong)
    if (估算Token(houXuan) <= yuSuan) di = zhong
    else gao = zhong - 1
  }
  return congWei ? wenBen.slice(-di) : wenBen.slice(0, di)
}

function hanYouZhiShi(neiRong: string | 对话块[]): boolean {
  return typeof neiRong === 'string'
    ? neiRong.includes(通用知识开始标记)
    : neiRong.some((kuai) => kuai.type === 'input_text' && kuai.text.includes(通用知识开始标记))
}

function yaSuoZhiShiWenBen(wenBen: string, yuSuan: number): string {
  if (估算Token(wenBen) <= yuSuan) return wenBen
  const zhiShi = tiQu保护区间(wenBen, 通用知识开始标记, 通用知识结束标记)
  if (!zhiShi) return wenBen
  const yongHu = tiQu保护区间(wenBen, 用户内容开始标记, 用户内容结束标记, true)
  const guDing = [zhiShi.wenBen, yongHu?.wenBen || ''].filter(Boolean).join('\n')
  const shengYu = Math.max(0, yuSuan - 估算Token(guDing) - 4)
  const qiTa = yiChuQuJian(yiChuQuJian(wenBen, zhiShi), yongHu)
  const qianZhui = jieQuZhiYuSuan(qiTa, Math.floor(shengYu / 2))
  const houZhui = jieQuZhiYuSuan(qiTa, shengYu - 估算Token(qianZhui), true)
  return [qianZhui, zhiShi.wenBen, houZhui, yongHu?.wenBen || ''].filter(Boolean).join('\n')
}

function yaSuoZhiShiNeiRong(neiRong: string | 对话块[], yuSuan: number): string | 对话块[] {
  if (估算Token(neiRong) <= yuSuan) return neiRong
  if (typeof neiRong === 'string') return yaSuoZhiShiWenBen(neiRong, yuSuan)
  const zhiShiSuoYin = neiRong.findIndex(
    (kuai) => kuai.type === 'input_text' && kuai.text.includes(通用知识开始标记),
  )
  if (zhiShiSuoYin < 0) return neiRong
  const zhiShiKuai = neiRong[zhiShiSuoYin]
  if (zhiShiKuai.type !== 'input_text') return neiRong
  const zuiXiaoZhiShi: 对话块 = { type: 'input_text', text: yaSuoZhiShiWenBen(zhiShiKuai.text, 0) }
  let qiTa = neiRong.filter((_, suoYin) => suoYin !== zhiShiSuoYin)
  const zuiXiaoToken = () => 估算Token([zuiXiaoZhiShi, ...qiTa])
  while (zuiXiaoToken() > yuSuan && qiTa.some((kuai) => kuai.type === 'input_image')) {
    const suoYin = qiTa.findIndex((kuai) => kuai.type === 'input_image')
    qiTa = qiTa.filter((_, index) => index !== suoYin)
  }
  while (zuiXiaoToken() > yuSuan && qiTa.length > 0) {
    qiTa = qiTa.slice(1)
  }
  const qiTaToken = 估算Token(qiTa)
  const yaSuoHou: 对话块 = {
    type: 'input_text',
    text: yaSuoZhiShiWenBen(zhiShiKuai.text, Math.max(0, yuSuan - qiTaToken)),
  }
  return [yaSuoHou, ...qiTa]
}

export function 预算保护(xiaoXi: 对话消息[], yuSuan?: number): 对话消息[] {
  const yuSuanZhi = yuSuan ?? AI配置.prompt.shangXiaWenTokenYuSuan
  if (!yuSuanZhi || yuSuanZhi <= 0) return xiaoXi
  const xiTong = xiaoXi.filter((x) => x.jiaoSe === 'system')
  let qiTa = xiaoXi.filter((x) => x.jiaoSe !== 'system')
  const xiTongJi = xiTong.reduce((s, x) => s + 估算Token(x.neiRong), 0)
  const jiSuan = () => xiTongJi + qiTa.reduce((s, x) => s + 估算Token(x.neiRong), 0)
  while (qiTa.length > 1 && jiSuan() > yuSuanZhi) {
    qiTa = qiTa.slice(1)
  }
  const zuiHouSuoYin = qiTa.length - 1
  if (zuiHouSuoYin >= 0 && jiSuan() > yuSuanZhi && hanYouZhiShi(qiTa[zuiHouSuoYin].neiRong)) {
    const qiTaToken = xiTongJi + qiTa.reduce(
      (zong, xiang, suoYin) => zong + (suoYin === zuiHouSuoYin ? 0 : 估算Token(xiang.neiRong)),
      0,
    )
    qiTa[zuiHouSuoYin] = {
      ...qiTa[zuiHouSuoYin],
      neiRong: yaSuoZhiShiNeiRong(qiTa[zuiHouSuoYin].neiRong, Math.max(0, yuSuanZhi - qiTaToken)),
    }
  }
  if (jiSuan() > yuSuanZhi) {
    debug日志.warn(
      '通用模型调用',
      `[AI调用] 上下文估算 ${jiSuan()} token 已超预算 ${yuSuanZhi}，且单条消息无法再裁；请核对历史条数与消息长度上限`,
    )
  }
  return [...xiTong, ...qiTa]
}

function 提取响应(xiangYing: unknown): { neiRong: string; siKaoNeiRong: string } {
  const xiangYingZhi = xiangYing as { output?: Array<Record<string, unknown>>; status?: string }
  let neiRong = ''
  let siKaoNeiRong = ''
  for (const xiangMu of xiangYingZhi.output || []) {
    const type = xiangMu.type
    const fenPianLieBiao = (Array.isArray(xiangMu.content) ? xiangMu.content : []) as Array<Record<string, unknown>>
    if (type === 'message') {
      for (const fenPian of fenPianLieBiao) {
        if (fenPian.type === 'output_text') neiRong += (fenPian.text as string) || ''
      }
    } else if (type === 'reasoning') {
      for (const fenPian of fenPianLieBiao) {
        if (fenPian.type === 'reasoning_text') siKaoNeiRong += (fenPian.text as string) || ''
      }
    }
  }
  return { neiRong: neiRong.trim(), siKaoNeiRong: siKaoNeiRong.trim() }
}

function shiFouJinZhiCeShiWaiHu(): boolean {
  return process.env.VITEST === 'true' && process.env.XU_KE_ZHEN_SHI_WAI_HU !== 'true'
}

const 推理余量Tokens = (() => {
  const yuan = Number(process.env['AI_TUI_LI_YU_LIANG_TOKENS'])
  if (!Number.isFinite(yuan) || yuan < 0) return 1024
  return Math.min(16000, Math.trunc(yuan))
})()

export function 读取推理余量Tokens(): number {
  return 推理余量Tokens
}

const MoXingBingFaShangXian = (() => {
  const yuan = Number(process.env['AI_MO_XING_BING_FA_SHANG_XIAN'])
  if (!Number.isFinite(yuan) || yuan < 1) return 2
  return Math.min(16, Math.trunc(yuan))
})()

const MoXingBingFaDengDaiZuiChangHaoMiao = (() => {
  const yuan = Number(process.env['AI_MO_XING_BING_FA_DENG_DAI_HAO_MIAO'])
  if (!Number.isFinite(yuan) || yuan < 1000) return 180000
  return Math.min(600000, Math.trunc(yuan))
})()

let 当前并发数 = 0
const 交互并发等待队列: Array<() => void> = []
const 后台并发等待队列: Array<() => void> = []

const 后台默认模型类型 = new Set([
  'HaoGanDuPingPan',
  'JiYiZhaiYao',
  'FuPanShengCheng',
  'RiChengShengCheng',
  'AnQuanShenHe',
  'SiLianJian',
  'JiaoSeJingGaoFanYing',
  'JieShouBiaoBaiJianCe',
  'BiaoBaiJianCe',
  'HuShanJianCe',
  'ShiPoJianCe',
  'ShenJingBingJianCe',
  'TuPianShenHe',
])

function 默认调用优先级(模型LeiXing: string): 调用优先级 {
  return 后台默认模型类型.has(模型LeiXing) ? '后台' : '交互'
}

async function 占用并发额度(waiBuXinHao?: AbortSignal, 优先级: 调用优先级 = '交互'): Promise<() => void> {
  if (当前并发数 < MoXingBingFaShangXian) {
    当前并发数 += 1
    return 释放并发额度
  }
  const 队列 = 优先级 === '后台' ? 后台并发等待队列 : 交互并发等待队列
  await new Promise<void>((jieJue, juJue) => {
    let yiJieShu = false
    const 排队者 = (): void => {
      if (yiJieShu) return
      yiJieShu = true
      clearTimeout(超时器)
      waiBuXinHao?.removeEventListener('abort', 取消排队)
      jieJue()
    }
    const 取消排队 = (): void => {
      if (yiJieShu) return
      yiJieShu = true
      clearTimeout(超时器)
      const weiZhi = 队列.indexOf(排队者)
      if (weiZhi >= 0) 队列.splice(weiZhi, 1)
      juJue(new Error('[通用模型调用] 等待模型并发额度时被取消'))
    }
    const 超时器 = setTimeout(() => {
      if (yiJieShu) return
      yiJieShu = true
      const weiZhi = 队列.indexOf(排队者)
      if (weiZhi >= 0) 队列.splice(weiZhi, 1)
      juJue(new Error(`[通用模型调用] 等待模型并发额度超时（${MoXingBingFaDengDaiZuiChangHaoMiao}ms）`))
    }, MoXingBingFaDengDaiZuiChangHaoMiao)
    if (waiBuXinHao) {
      if (waiBuXinHao.aborted) {
        取消排队()
        return
      }
      waiBuXinHao.addEventListener('abort', 取消排队, { once: true })
    }
    队列.push(排队者)
  })
  当前并发数 += 1
  return 释放并发额度
}

function 释放并发额度(): void {
  当前并发数 = Math.max(0, 当前并发数 - 1)
  const xiaYiWei = 交互并发等待队列.shift() ?? 后台并发等待队列.shift()
  if (xiaYiWei) xiaYiWei()
}

export function 当前模型并发占用数(): number {
  return 当前并发数
}

export function 当前模型并发排队数(): number {
  return 交互并发等待队列.length + 后台并发等待队列.length
}

export async function tiaoYongMoXing(
  canShu: 调用参数,
  模型LeiXing: string = 'MoXing',
  waiBuXinHao?: AbortSignal,
): Promise<调用结果> {
  if (mockTiaoYong) {
    return mockTiaoYong(canShu)
  }
  if (shiFouJinZhiCeShiWaiHu()) {
    throw new Error(
      `[通用模型调用] VITEST 测试环境禁止真实外呼（模型LeiXing=${模型LeiXing}）：请用 sheZhiMockTiaoYong 注入 mock，或显式设置 XU_KE_ZHEN_SHI_WAI_HU=true 允许联调`,
    )
  }

  const kaiShiShiJian = Date.now()
  const keHuDuan = 获取通用模型调用()
  let 请求模型 = canShu.模型 || AI配置.moRenMoXing.模型
  let 模型 = 请求模型
  const 响应格式 = canShu.响应格式 || { type: 'text' as const }
  const 调用优先级 = canShu.优先级 ?? 默认调用优先级(模型LeiXing)

  if (peiZhi.kaiFaMoShi) {
    debug日志.debug('通用模型调用', '[AI参数] 最终生效参数', {
      xiang_qing: {
        模型LeiXing,
        模型,
        请求模型,
        wenDu: canShu.wenDu,
        top_p: canShu.top_p,
        最大Tokens: canShu.最大Tokens,
        思考模式: canShu.思考模式,
        思考强度: canShu.思考强度,
      },
    })
  }

  const shiJiXiaoXi = 预算保护(canShu.xiaoXi, canShu.上下文预算)

  const shuRuXiang = 构建请求输入(shiJiXiaoXi)

  if (chuangJianRiZhiYinQing().isLevelEnabled('debug') && (process.env['TI_SHI_CI_RI_ZHI_QI_YONG'] || '').trim().toLowerCase() === 'true') {
    const 输入文本 = shuRuXiang.map((xiaoXi) => {
      if (typeof xiaoXi.content === 'string') return `${xiaoXi.role}: ${xiaoXi.content}`
      if (Array.isArray(xiaoXi.content)) {
        return `${xiaoXi.role}: ${xiaoXi.content.map((kuai) => {
          if (typeof kuai !== 'object' || kuai === null) return ''
          const kuaiObj = kuai as Record<string, unknown>
          if (typeof kuaiObj.text === 'string') return kuaiObj.text
          return '[媒体]'
        }).join('')}`
      }
      return `${xiaoXi.role}: [空内容]`
    }).join('\n')
    debug日志.debug('通用模型调用', '[AI输入] 完整模型提示词', {
      xiang_qing: { 模型LeiXing, 内容: 输入文本 },
    })
  }

  const body: Record<string, unknown> = {
    model: 模型,
    input: shuRuXiang,
    ...(模型池.length > 0 ? { __diaoYongShangXiaWen: { 模型LeiXing, 优先级: 调用优先级 } } : {}),
  }
  if (响应格式.type === 'json_object') {
    const zuiHou = shuRuXiang[shuRuXiang.length - 1]
    if (zuiHou && typeof zuiHou.content === 'string' && !/json/i.test(zuiHou.content)) {
      zuiHou.content = `${zuiHou.content}\n请只输出 JSON 对象，不要输出其他文字。`
    }
    body.text = { format: { type: 'json_object' } }
  }
  const qingQiuXuanXiang: Record<string, unknown> = {}
  if (waiBuXinHao) {
    qingQiuXuanXiang.signal = waiBuXinHao
  }
  if (canShu.思考模式 === 'enabled') {
    body.reasoning = { effort: canShu.思考强度 || 'max' }
  } else if (canShu.思考模式 === 'disabled') {
    body.reasoning = { effort: 'none' }
  }
  if (typeof canShu.最大Tokens === 'number' && canShu.最大Tokens > 0) {
    body.max_output_tokens = canShu.最大Tokens + 读取推理余量Tokens()
  }
  if (typeof canShu.wenDu === 'number') body.temperature = canShu.wenDu
  if (typeof canShu.top_p === 'number') body.top_p = canShu.top_p
  适配模型温度(模型, body)

  let zuiHouCuoWu: unknown = null
  let kongXiangYingCiShu = 0
  const 长测自主恢复 = (process.env['AI_CHANG_CE_ZI_ZHU_HUI_FU'] || '').trim().toLowerCase() === 'true'
  const 自主恢复上限毫秒 = Math.max(60_000, Number(process.env['AI_CHANG_CE_HUI_FU_SHANG_XIAN_HAO_MIAO'] || '900000') || 900000)
  const 自主恢复起点 = Date.now()
  if (waiBuXinHao?.aborted) {
    throw new Error('[通用模型调用] 调用已取消，不再发起外呼')
  }
  const jianChaQuXiao = (): void => {
    if (waiBuXinHao?.aborted) {
      throw new Error('[通用模型调用] 调用已取消，中止重试等待')
    }
  }
  const 调用截止时刻 = kaiShiShiJian + 读取调用总预算毫秒(模型LeiXing)
  for (let changCi = 0; changCi <= 可重试最大次数; changCi++) {
    jianChaQuXiao()
    if (Date.now() >= 调用截止时刻) break
    if (rongDuanShiFouKaiQi()) {
      if (长测自主恢复 && Date.now() - 自主恢复起点 < 自主恢复上限毫秒) {
        await dengDai(Math.min(RongDuanLengQueHaoMiao, 20_000))
        changCi -= 1
        continue
      }
      const rongDuanCuoWu = new Error(huoQuFanYi('AI', 'aiDiaoYongShiBai')) as 分类错误
      rongDuanCuoWu.fenLei = 'buKeZhongShi'
      throw rongDuanCuoWu
    }
    let 释放额度: (() => void) | null = null
    let chaoShiDingShi: ReturnType<typeof setTimeout> | null = null
    try {
      const benCiChaoShi = Math.min(读取单次超时毫秒(模型LeiXing), Math.max(1, 调用截止时刻 - Date.now()))
      const chaoShiKongZhi = new AbortController()
      chaoShiDingShi = setTimeout(() => chaoShiKongZhi.abort(), benCiChaoShi)
      const youXiaoXinHao = waiBuXinHao
        ? AbortSignal.any([waiBuXinHao, chaoShiKongZhi.signal])
        : chaoShiKongZhi.signal
      释放额度 = await 占用并发额度(youXiaoXinHao, 调用优先级)
      const duiLieChangDu = 当前模型并发排队数()
      if (duiLieChangDu > 0) {
        debug日志.debug('通用模型调用', '[AI调用] 模型并发已满，本次排队等待', {
          xiang_qing: { 模型LeiXing, 排队数: duiLieChangDu, 上限: MoXingBingFaShangXian },
        })
      }
  const xiangYing = await keHuDuan.responses.create(
    body as unknown as OpenAI.Responses.ResponseCreateParamsNonStreaming,
    { signal: youXiaoXinHao } as unknown as Record<string, unknown>,
  )
  释放额度()
  释放额度 = null
  const 实际模型 = (xiangYing as unknown as { model?: unknown }).model ?? (xiangYing as unknown as Response).headers?.get?.('x-dsh-actual-model')
  if (typeof 实际模型 === 'string' && 实际模型.trim() !== '') 模型 = 实际模型.trim()
  if (typeof (xiangYing as unknown as { model?: unknown }).model !== 'string') {
    debug日志.debug('通用模型调用', '[AI调用] 上游响应未带模型名，使用配置模型', {
      xiang_qing: { 模型LeiXing, 模型 },
    })
  }

  let zhongXinXiangYing = xiangYing
      while (提取响应(zhongXinXiangYing).neiRong.trim() === '' && kongXiangYingCiShu < KongXiangYingZuiDaCiShu) {
        kongXiangYingCiShu += 1
        debug日志.warn('通用模型调用', '[AI调用] 响应为空，退避后重试', {
          xiang_qing: { 模型LeiXing, 模型, ciShu: kongXiangYingCiShu },
        })
        const deng = Math.min(AI配置.kongXiangYing.tuiBiJiChuHaoMiao * kongXiangYingCiShu, AI配置.kongXiangYing.tuiBiZuiDaHaoMiao)
        if (waiBuXinHao) {
          if (waiBuXinHao.aborted) throw new Error('[通用模型调用] 调用已取消，中止重试等待')
          await Promise.race([
            dengDai(deng),
            new Promise((_, juJue) => {
              if (waiBuXinHao.aborted) { juJue(new Error('[通用模型调用] 调用已取消，中止重试等待')); return }
              waiBuXinHao.addEventListener('abort', () => juJue(new Error('[通用模型调用] 调用已取消，中止重试等待')), { once: true })
            }),
          ])
        } else {
          await dengDai(deng)
        }
        const chongShiChaoShiKongZhi = new AbortController()
        const chongShiDingShi = setTimeout(() => chongShiChaoShiKongZhi.abort(), benCiChaoShi)
        try {
          zhongXinXiangYing = await keHuDuan.responses.create(
            body as unknown as OpenAI.Responses.ResponseCreateParamsNonStreaming,
            {
              signal: waiBuXinHao
                ? AbortSignal.any([waiBuXinHao, chongShiChaoShiKongZhi.signal])
                : chongShiChaoShiKongZhi.signal,
            } as unknown as Record<string, unknown>,
          )
        } finally {
          clearTimeout(chongShiDingShi)
        }
      }

      const { neiRong, siKaoNeiRong } = 提取响应(zhongXinXiangYing)
      const 最终模型 = (zhongXinXiangYing as unknown as { model?: unknown }).model
      if (typeof 最终模型 === 'string' && 最终模型.trim() !== '') 模型 = 最终模型.trim()
      const shiYongLiang = tiQuShiYongLiang(zhongXinXiangYing)

      debug日志.debug('通用模型调用', '[AI输出] 模型完整回复', {
        xiang_qing: { 模型LeiXing, 内容: neiRong },
      })

      if (peiZhi.kaiFaMoShi && siKaoNeiRong) {
        debug日志.debug('通用模型调用', '[AI思考过程]', {
          xiang_qing: { si_kao_zi_shu: siKaoNeiRong.length, 内容: siKaoNeiRong, 模型 },
        })
      }
      if ((zhongXinXiangYing as { status?: string }).status === 'incomplete') {
        const buWanZheng = (zhongXinXiangYing as { incomplete_details?: { reason?: string } }).incomplete_details
        debug日志.warn(
          '通用模型调用',
          '[AI调用] 响应被截断（达到 max_output_tokens），思考强度可能过高或上限偏低',
          { xiang_qing: { 模型LeiXing, 原因: buWanZheng?.reason ?? '', 上限: body.max_output_tokens } },
        )
      }

      const haoShi = Date.now() - kaiShiShiJian
      jiLuAIJiLu(模型LeiXing, 模型, haoShi, true)
      jiLuChengGongRongDuan()

      const { jiLuAIChengGong } = await import('./邮件告警')
      jiLuAIChengGong()

      if (shiYongLiang) {
        void import('../services/用量统计').then(({ jiLuShiYongLiang }) => jiLuShiYongLiang({
          模型类型: 模型LeiXing,
          模型,
          shuRuToken: shiYongLiang.shuRuToken,
          shuChuToken: shiYongLiang.shuChuToken,
          zongToken: shiYongLiang.zongToken,
          mingZhongToken: shiYongLiang.mingZhongToken,
        })).catch(() => {})
      }

      return {
        neiRong,
        siKaoNeiRong,
        yuanShuJu: zhongXinXiangYing,
        xinXi: { role: 'assistant', neiRong: neiRong },
        moXing: 模型,
        shiYongLiang,
      }
    } catch (cuoWu) {
      if (waiBuXinHao?.aborted) {
        throw cuoWu
      }
      const fenLeiCuoWu = fenLeiDiaoYongCuoWu(cuoWu)
      zuiHouCuoWu = cuoWu
      {
        const e = cuoWu as Error & { status?: unknown; statusCode?: unknown; code?: unknown; type?: unknown; error?: unknown; cause?: unknown }
        debug日志.warn('通用模型调用', '[AI调用] 底层错误原始信息', {
          xiang_qing: {
            模型LeiXing,
            模型,
            ming: e?.name ?? '',
            xiao_xi: String(e?.message ?? cuoWu).slice(0, 300),
            status: String(e?.status ?? ''),
            statusCode: String(e?.statusCode ?? ''),
            code: String(e?.code ?? ''),
            type: String(e?.type ?? ''),
            cause: String(e?.cause ?? '').slice(0, 200),
            分类: fenLeiCuoWu.fenLei,
            识别限流: shiBingFaXianLiu(cuoWu),
          },
        })
      }
      if (fenLeiCuoWu.fenLei === 'buKeZhongShi') {
        const haoShi = Date.now() - kaiShiShiJian
        const cuoWuXinXi = cuoWu instanceof Error ? cuoWu.message : String(cuoWu)
        jiLuAIJiLu(模型LeiXing, 模型, haoShi, false, cuoWuXinXi)
        jiLuShiBaiRongDuan()
        void import('./邮件告警').then(({ jiLuAIShiBai }) => jiLuAIShiBai(cuoWuXinXi)).catch(() => {})
        throw fenLeiCuoWu
      }
      const shiXianLiu = shiBingFaXianLiu(cuoWu)
      const shiZhongZhuanCuoWu = /中转失败|urlopen error|Provider returned error/i.test(
        cuoWu instanceof Error ? cuoWu.message : String(cuoWu),
      )
      const 本次可重试上限 = shiXianLiu || shiZhongZhuanCuoWu
        ? Math.max(可重试最大次数, XianLiuZuiDaChangShiCiShu)
        : 可重试最大次数
      if (shiXianLiu) {
        debug日志.warn('通用模型调用', '[AI调用] 中转并发限流，长退避后重试', {
          xiang_qing: { 模型LeiXing, 模型, ciShu: changCi + 1, 上限: MoXingBingFaShangXian, 占用: 当前并发数 },
        })
      } else if (shiZhongZhuanCuoWu) {
        debug日志.warn('通用模型调用', '[AI调用] 中转服务异常，加长重试', {
          xiang_qing: { 模型LeiXing, 模型, ciShu: changCi + 1 },
        })
      }
      if (changCi >= 本次可重试上限) {
        if (长测自主恢复 && Date.now() - 自主恢复起点 < 自主恢复上限毫秒) {
          changCi -= 1
          await dengDai(20_000)
          continue
        }
        break
      }
      const tuiBiHaoMiao = shiXianLiu
        ? jiSuanBingFaTuiBiHaoMiao(changCi)
        : shiZhongZhuanCuoWu
          ? Math.min(3000 * 2 ** changCi, 30000)
          : jiSuanTuiBiHaoMiao(changCi)
      if (waiBuXinHao) {
        if (waiBuXinHao.aborted) throw new Error('[通用模型调用] 调用已取消，中止重试等待')
        await Promise.race([
          dengDai(tuiBiHaoMiao),
          new Promise((_, juJue) => {
            if (waiBuXinHao.aborted) { juJue(new Error('[通用模型调用] 调用已取消，中止重试等待')); return }
            waiBuXinHao.addEventListener('abort', () => juJue(new Error('[通用模型调用] 调用已取消，中止重试等待')), { once: true })
          }),
        ])
      } else {
        await dengDai(tuiBiHaoMiao)
      }
    } finally {
      if (chaoShiDingShi) {
        clearTimeout(chaoShiDingShi)
        chaoShiDingShi = null
      }
      if (释放额度) {
        释放额度()
        释放额度 = null
      }
    }
  }
  const haoShi = Date.now() - kaiShiShiJian
  const cuoWuXinXi = zuiHouCuoWu instanceof Error ? zuiHouCuoWu.message : String(zuiHouCuoWu)
  jiLuAIJiLu(模型LeiXing, 模型, haoShi, false, cuoWuXinXi)
  jiLuShiBaiRongDuan()
  void import('./邮件告警').then(({ jiLuAIShiBai }) => jiLuAIShiBai(cuoWuXinXi)).catch(() => {})
  throw fenLeiDiaoYongCuoWu(zuiHouCuoWu)
}

export function 按配置调用(
  模型LeiXing: keyof typeof AI配置.模型,
  xiaoXi: 对话消息[],
  shangXiaWen?: 参数上下文,
  waiBuXinHao?: AbortSignal,
  优先级?: 调用优先级,
): Promise<调用结果> {
  if (模型池.length === 0) chuShiHuaMoXingLuYou()
  const 模型CanShu = jiSuanAIChanShu(模型LeiXing, shangXiaWen)
  return tiaoYongMoXing(
    {
      模型: 模型CanShu.模型,
      wenDu: 模型CanShu.wenDu,
      top_p: 模型CanShu.top_p,
      最大Tokens: 模型CanShu.最大Tokens,
      响应格式: 模型CanShu.响应格式,
      思考模式: 模型CanShu.思考模式,
      思考强度: 模型CanShu.思考强度,
      上下文预算: 模型CanShu.上下文预算,
      优先级,
      xiaoXi,
    },
    模型LeiXing,
    waiBuXinHao,
  )
}
