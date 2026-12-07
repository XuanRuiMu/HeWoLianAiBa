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
import { 执行分组竞速, 计算竞速总预算毫秒, huoQuJingSuPeiZhi, type JingSuChengYuan } from './竞速模型路由'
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
  xiaoXi: 对话消息[]
}

export interface 调用结果 {
  neiRong: string
  siKaoNeiRong?: string
  yuanShuJu: unknown
  xinXi: { role: string; neiRong: string }
  moXing?: string
  shiYongLiang?: { shuRuToken: number; shuChuToken: number; zongToken: number; mingZhongToken: number }
}

export type 错误分类 = 'keZhongShi' | 'buKeZhongShi'

export interface 分类错误 extends Error {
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
  const yuanXinXi = cuoWu instanceof Error ? cuoWu.message : String(cuoWu)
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
  const fenLeiCuoWu = new Error(yuanXinXi) as 分类错误
  fenLeiCuoWu.fenLei = keZhongShi ? 'keZhongShi' : 'buKeZhongShi'
  if (已继承分类 && zhuangTaiMa !== null) fenLeiCuoWu.zhuangTaiMa = zhuangTaiMa
  return fenLeiCuoWu
}

function tiQuZhuangTaiMa(cuoWu: unknown): number | null {
  const houXuan: unknown[] = [cuoWu]
  if (cuoWu instanceof Error) {
    const mingMing = cuoWu as Error & { status?: unknown; statusCode?: unknown; code?: unknown; cause?: unknown }
    houXuan.push(mingMing.status, mingMing.statusCode, mingMing.code, mingMing.cause)
  } else if (typeof cuoWu === 'object' && cuoWu !== null) {
    const duiXiang = cuoWu as Record<string, unknown>
    houXuan.push(duiXiang['status'], duiXiang['statusCode'], duiXiang['code'])
  }
  for (const xiang of houXuan) {
    const jieGuo = jieXiZhuangTaiMa(xiang)
    if (jieGuo !== null) return jieGuo
  }
  const wenBen = cuoWu instanceof Error ? `${cuoWu.name} ${cuoWu.message}` : String(cuoWu)
  const piPei = wenBen.match(/(?:status|状态码)[^\d]{0,5}(\d{3})|(\d{3})/)
  if (piPei) {
    const shuZhi = Number(piPei[1] ?? piPei[2])
    if (Number.isInteger(shuZhi) && shuZhi >= 400 && shuZhi < 600) return shuZhi
  }
  return null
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

export function huoQuMockTiaoYong(): ((canShu: 调用参数) => Promise<调用结果>) | null {
  return mockTiaoYong
}

let 实例: OpenAI | null = null

export function 构建请求输入<T extends { jiaoSe: string; neiRong: unknown }>(
  xiaoXi: readonly T[],
): Array<{ role: string; content: unknown }> {
  return xiaoXi.map((x) => ({ role: x.jiaoSe, content: x.neiRong }))
}

const 自定义路由: Array<{ piPei: RegExp; miYao: string; jiChu: string; moXing: string }> = []

export interface ZhuBeiLuYouPeiZhi {
  zhu: { jiChu: string; miYao: string; moXing: string }
  bei: { jiChu: string; miYao: string; moXing: string }
}

let zhuBeiLuYou: ZhuBeiLuYouPeiZhi | null = null

function piPeiLuYouUrl(url: string): { miYao: string; jiChu: string; moXing: string } | null {
  for (const xiang of 自定义路由) {
    if (xiang.piPei.test(url)) return { miYao: xiang.miYao, jiChu: xiang.jiChu, moXing: xiang.moXing }
  }
  return null
}

export function zhuCeZiDingYiLuYou(piPei: RegExp, peiZhiXiang: { miYao: string; jiChu: string; moXing: string }): void {
  自定义路由.push({ piPei, ...peiZhiXiang, jiChu: peiZhiXiang.jiChu.replace(/\/$/, '') })
}

export function qingKongZiDingYiLuYou(): void {
  自定义路由.length = 0
  zhuBeiLuYou = null
}

export function daiLiMoXingZhiHuanForTest(peiZhi: ZhuBeiLuYouPeiZhi): void {
  zhuBeiLuYou = peiZhi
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

function 记成员成功(x: ChiChengYuanZhuangTai, haoShi: number): void {
  x.lianXuShiBai = 0
  x.lengQueDaoShiJian = 0
  x.chengGongCiShu += 1
  x.pingJunHaoShi = x.pingJunHaoShi === 0 ? haoShi : Math.round(x.pingJunHaoShi * 0.7 + haoShi * 0.3)
}

function 记成员失败(x: ChiChengYuanZhuangTai): void {
  x.lianXuShiBai += 1
  x.shiBaiCiShu += 1
  if (x.lianXuShiBai >= ShiBaiShangXian) {
    x.lengQueDaoShiJian = Date.now() + LengQueJiChuHaoMiao
    debug日志.warn('模型路由', '模型连续失败进入冷却', {
      xiang_qing: {
        mo_xing: x.moXing,
        lian_xu_shi_bai: x.lianXuShiBai,
        leng_que_miao: Math.round(LengQueJiChuHaoMiao / 1000),
      },
    })
  }
}

export function 模型池快照(): Array<Record<string, unknown>> {
  const xianZai = Date.now()
  return 模型池.map((x) => ({
    模型: x.moXing,
    权重: x.quanZhong,
    冷却中: x.lengQueDaoShiJian > xianZai,
    连续失败: x.lianXuShiBai,
    成功: x.chengGongCiShu,
    失败: x.shiBaiCiShu,
    平均毫秒: x.pingJunHaoShi,
  }))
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
      /* 非 JSON 保持原文 */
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
    return Number.isFinite(yuan) && yuan >= 100 ? Math.min(30000, Math.trunc(yuan)) : 2000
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
    return Number.isFinite(yuan) && yuan >= 1 ? Math.min(8, Math.trunc(yuan)) : 3
  })()
  return { 对冲毫秒: duiChong, 最大并发: bingFa, 每秒新请求: suLv, 最多候选: houXuan }
})()

const 对冲器 = 创建请求对冲器(DuiChongPeiZhi)

interface 竞速候选响应 {
  响应体: string
  实际模型: string
}

function 创建竞速响应(正文: string, 模型: string, 思考 = '', 用量?: Record<string, unknown>, 结束原因 = 'stop'): string {
  const 输出: Array<Record<string, unknown>> = []
  if (思考 !== '') {
    输出.push({ type: 'reasoning', content: [{ type: 'reasoning_text', text: 思考 }] })
  }
  输出.push({ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: 正文 }] })
  return JSON.stringify({
    id: 'race-shim',
    object: 'response',
    model: 模型,
    created_at: Math.floor(Date.now() / 1000),
    status: 结束原因 === 'length' ? 'incomplete' : 'completed',
    incomplete_details: 结束原因 === 'length' ? { reason: 'max_output_tokens' } : undefined,
    output: 输出,
    usage: 用量,
  })
}

function 读取非流式竞速响应(文本: string, 默认模型: string, 通知首响应?: () => void): 竞速候选响应 {
  let 数据: ChatCompletionShimResponse
  try {
    数据 = JSON.parse(文本) as ChatCompletionShimResponse
  } catch {
    throw new Error(`[模型池] ${默认模型} 返回非 JSON：${文本.slice(0, 160)}`)
  }
  if (数据.error) throw new Error(`[模型池] ${默认模型} ${数据.error.message ?? ''}`)
  const 选择 = 数据.choices?.[0]
  const 正文 = 选择?.message?.content
  if (typeof 正文 !== 'string' || 正文.trim() === '') {
    throw new Error(`[模型池] ${默认模型} 返回空正文（${选择?.finish_reason ?? 'unknown'}）`)
  }
  const 实际模型 = typeof 数据.model === 'string' && 数据.model.trim() !== '' ? 数据.model.trim() : 默认模型
  const 响应体 = 创建竞速响应(正文, 实际模型, 选择?.message?.reasoning_content ?? '', 数据.usage, 选择?.finish_reason)
  通知首响应?.()
  return { 响应体, 实际模型 }
}

async function 读取流式竞速响应(
  响应: Response,
  默认模型: string,
  通知首响应: () => void,
  取消信号?: AbortSignal,
): Promise<竞速候选响应> {
  const 内容类型 = 响应.headers.get('content-type') || ''
  if (!内容类型.includes('text/event-stream') || !响应.body) {
    return 读取非流式竞速响应(await 响应.text(), 默认模型, 通知首响应)
  }
  const 读取器 = 响应.body.getReader()
  const 取消读取 = (): void => {
    void 读取器.cancel().catch(() => undefined)
  }
  取消信号?.addEventListener('abort', 取消读取, { once: true })
  const 解码器 = new TextDecoder()
  let 缓存 = ''
  let 正文 = ''
  let 思考 = ''
  let 模型 = 默认模型
  let 结束原因 = 'stop'
  let 用量: Record<string, unknown> | undefined
  let 流式错误: Error | null = null
  let 已通知 = false
  const 通知 = (): void => {
    if (已通知) return
    已通知 = true
    通知首响应()
  }
  const 处理数据 = (数据行: string): void => {
    if (流式错误) return
    if (数据行 === '[DONE]') return
    let 数据: {
      model?: string
      choices?: Array<{ delta?: { content?: string | null; reasoning_content?: string | null }; message?: { content?: string | null; reasoning_content?: string | null }; finish_reason?: string }>
      usage?: Record<string, unknown> | null
      error?: { message?: string }
      status?: string
      response?: { error?: { message?: string } }
    }
    try { 数据 = JSON.parse(数据行) } catch { return }
    if (数据.error) throw new Error(数据.error.message || '流式响应返回错误')
    if (数据.status === 'failed' || 数据.response?.error) {
      流式错误 = new Error(数据.response?.error?.message || '流式响应失败')
      return
    }
    if (数据.status === 'incomplete') {
      流式错误 = new Error('流式响应未完整结束')
      return
    }
    if (typeof 数据.model === 'string' && 数据.model.trim() !== '') 模型 = 数据.model.trim()
    if (数据.usage) 用量 = 数据.usage
    for (const 选择 of 数据.choices || []) {
      const 增量 = 选择.delta || 选择.message
      const 文本 = 增量?.content
      if (typeof 文本 === 'string' && 文本 !== '') {
        正文 += 文本
        通知()
      }
      const 思考增量 = 增量?.reasoning_content
      if (typeof 思考增量 === 'string') 思考 += 思考增量
      if (选择.finish_reason) 结束原因 = 选择.finish_reason
    }
  }
  const 处理文本 = (文本: string): void => {
    缓存 += 文本.replace(/\r\n/g, '\n')
    while (缓存.includes('\n\n')) {
      const 位置 = 缓存.indexOf('\n\n')
      const 帧 = 缓存.slice(0, 位置)
      缓存 = 缓存.slice(位置 + 2)
      const 数据行 = 帧.split('\n').filter((行) => 行.startsWith('data:')).map((行) => 行.slice(5).trim()).join('\n')
      if (数据行 !== '') 处理数据(数据行)
    }
  }
  try {
    while (true) {
      const 项 = await 读取器.read()
      if (项.done) break
      if (流式错误) throw 流式错误
      处理文本(解码器.decode(项.value, { stream: true }))
    }
    处理文本(解码器.decode())
    if (缓存.trim() !== '') 处理文本(`${缓存}\n\n`)
    if (流式错误) throw 流式错误
  } finally {
    取消信号?.removeEventListener('abort', 取消读取)
    读取器.releaseLock()
  }
  if (取消信号?.aborted) throw new DOMException('aborted', 'AbortError')
  if (流式错误) throw 流式错误
  if (正文.trim() === '') throw new Error(`[模型池] ${默认模型} 返回空正文（${结束原因}）`)
  return { 响应体: 创建竞速响应(正文, 模型, 思考, 用量, 结束原因), 实际模型: 模型 }
}

async function zouJingSu(
  可用: ChiChengYuanZhuangTai[],
  yuanBody: Record<string, unknown>,
  chuShiCanShu?: RequestInit,
  waiBuXinHao?: AbortSignal,
): Promise<Response> {
  const peiZhi = huoQuJingSuPeiZhi()
  const 竞速诊断: string[] = []
  const chengYuan: JingSuChengYuan[] = 可用.map((cheng) => ({
    标识: cheng.moXing,
    执行: async (signal: AbortSignal, 通知首响应: () => void): Promise<string> => {
      if (waiBuXinHao?.aborted) throw new DOMException('aborted', 'AbortError')
      if (cheng.lengQueDaoShiJian > Date.now()) throw new DOMException('cooldown', 'AbortError')
      const 竞速组序号 = Math.floor(可用.indexOf(cheng) / peiZhi.每组成员数)
      const heBing = new AbortController()
      const onWai = (): void => heBing.abort(waiBuXinHao?.reason)
      const onNei = (): void => heBing.abort(signal.reason)
      waiBuXinHao?.addEventListener('abort', onWai, { once: true })
      signal.addEventListener('abort', onNei, { once: true })
      const kaiShi = Date.now()
      debug日志.debug('竞速路由', '候选请求开始', { xiang_qing: { 模型: cheng.moXing } })
      try {
        const 基址 = cheng.jiChu.replace(/\/$/, '')
        const 地址 = /\/v1$/.test(基址) ? `${基址}/chat/completions` : `${基址}/v1/chat/completions`
        const 请求体 = zhuanHuanResponsesWeiChat({ ...yuanBody, model: cheng.moXing })
        请求体.stream = true
        请求体.stream_options = { include_usage: true }
        const 代理 = (process.env['AI_MO_XING_DAI_LI'] || '').trim()
        const 附加: Record<string, unknown> = {}
        if (代理 !== '') {
          附加.dispatcher = await huoQuDaiLiFenFaQi(代理)
        }
        const 响应 = await fetch(地址, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cheng.miYao}` },
          body: JSON.stringify(请求体),
          signal: heBing.signal,
          ...附加,
        } as RequestInit)
        if (!响应.ok) {
          const 错误文本 = await 响应.text()
          const 错误 = new Error(`[模型池] ${cheng.moXing} HTTP ${响应.status} ${错误文本.slice(0, 200)}`) as Error & { status?: number }
          错误.status = 响应.status
          throw 错误
        }
        let 已记录首响应 = false
        const 记录首响应 = (): void => {
          if (已记录首响应) return
          已记录首响应 = true
          debug日志.info('竞速路由', '候选首响应', { xiang_qing: { 模型: cheng.moXing, 耗时: Date.now() - kaiShi } })
          通知首响应()
        }
        const 候选 = await 读取流式竞速响应(响应, cheng.moXing, 记录首响应, heBing.signal)
        记成员成功(cheng, Date.now() - kaiShi)
        debug日志.info('竞速路由', '候选完整回复', { xiang_qing: { 模型: 候选.实际模型, 耗时: Date.now() - kaiShi, 首响应: 已记录首响应 } })
        return `${候选.实际模型}\u0000${候选.响应体}`
      } catch (cuoWu) {
        const 已取消 = shiQuXiaoJingSu(cuoWu)
        const 错误对象 = cuoWu as { status?: unknown; code?: unknown } | null
        const 错误状态 = typeof 错误对象?.status === 'number' ? 错误对象.status : undefined
        竞速诊断.push(`${cheng.moXing}[组${竞速组序号}]:${已取消 ? '取消' : 错误状态 ? `HTTP${错误状态}` : String(错误对象?.code || cuoWu).slice(0, 80)}`)
        if (!已取消) {
          记成员失败(cheng)
          debug日志.warn('竞速路由', '候选失败', { xiang_qing: { 模型: cheng.moXing, 耗时: Date.now() - kaiShi, 错误: cuoWu instanceof Error ? cuoWu.message.slice(0, 200) : String(cuoWu).slice(0, 200) } })
        } else {
          debug日志.debug('竞速路由', '候选已取消', { xiang_qing: { 模型: cheng.moXing, 耗时: Date.now() - kaiShi } })
        }
        throw cuoWu
      } finally {
        waiBuXinHao?.removeEventListener('abort', onWai)
        signal.removeEventListener('abort', onNei)
      }
    },
  }))

  let jieGuo
  try {
    jieGuo = await 执行分组竞速(chengYuan, peiZhi, waiBuXinHao)
  } catch (cuoWu) {
    if (cuoWu instanceof DOMException && cuoWu.name === 'AbortError') throw cuoWu
    const 错误 = new Error(`[模型池] 竞速失败：${cuoWu instanceof Error ? cuoWu.message : String(cuoWu)}`) as 分类错误
    错误.fenLei = 'buKeZhongShi'
    debug日志.error('竞速路由', '分组竞速最终失败', { xiang_qing: { 候选数: chengYuan.length, 轮次上限: peiZhi.最多重试轮数 + 1, 每组: peiZhi.每组成员数, 原因: 错误.message, 诊断: 竞速诊断 } })
    throw 错误
  }
  const fenGe = jieGuo.正文.indexOf('\u0000')
  const shiJiMoXing = fenGe >= 0 ? jieGuo.正文.slice(0, fenGe) : ''
  const wenBen = fenGe >= 0 ? jieGuo.正文.slice(fenGe + 1) : jieGuo.正文
  debug日志.info('竞速路由', '分组竞速胜出', {
    xiang_qing: {
      模型: shiJiMoXing,
      轮次: jieGuo.轮次,
      组序号: jieGuo.组序号,
      候选数: chengYuan.length,
      每组: peiZhi.每组成员数,
    },
  })
  return new Response(wenBen, {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'x-dsh-actual-model': shiJiMoXing },
  })
}

function shiQuXiaoJingSu(cuoWu: unknown): boolean {
  if (cuoWu instanceof Error && cuoWu.name === 'AbortError') return true
  const daiMa = (cuoWu as { cause?: { code?: unknown } } | null)?.cause?.code
  if (daiMa === 'ABORT_ERR') return true
  return /abort/i.test(cuoWu instanceof Error ? cuoWu.message : String(cuoWu))
}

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

  const jingSuQiYong = (process.env['AI_JING_SU_QI_YONG'] || '').trim().toLowerCase() === 'true'
  if (jingSuQiYong && 可用.length > 1) {
    return await zouJingSu(可用, yuanBody, chuShiCanShu, waiBuXinHao)
  }
  debug日志.info('模型路由', '竞速未启用或可用成员不足，走对冲回退路径', {
    xiang_qing: { 竞速启用: jingSuQiYong, 可用成员数: 可用.length },
  })

  const houXuan: DuiChongQingQiu[] = 可用.map((chengYuan) => ({
    标识: chengYuan.moXing,
    async 执行(signal: AbortSignal): Promise<string> {
      const kaiShi = Date.now()
      // 外部取消（用户放弃/超时）转发到本路，且不计入成员失败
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
        if (shiQuXiao) throw new DOMException('aborted', 'AbortError')
        记成员失败(chengYuan)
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
    // 访问池成员返回的已是 responses 格式（output[].content[].text），直接透传，不可二次转换
    return new Response(wenBen, {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'x-dsh-actual-model': shiJiMoXing },
    })
  } catch (cuoWu) {
    const 错误 = new Error(`[模型池] 对冲后所有候选均失败：${cuoWu instanceof Error ? cuoWu.message : String(cuoWu)}`) as 分类错误
    错误.fenLei = 'keZhongShi'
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

async function fangWenResponses(
  jiChu: string,
  miYao: string,
  xinBody: Record<string, unknown>,
  chuShiCanShu?: RequestInit,
): Promise<Response> {
  const 基址 = jiChu.replace(/\/$/, '')
  const url = /\/v1$/.test(基址) ? `${基址}/responses` : `${基址}/v1/responses`
  const xiangYing = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${miYao}` },
    body: JSON.stringify(xinBody),
    signal: chuShiCanShu?.signal,
  })
  const 文本 = await xiangYing.text()
  return new Response(文本, { status: xiangYing.status, headers: { 'Content-Type': 'application/json' } })
}

async function _fangWenResponsesKeFuYong(
  jiChu: string,
  miYao: string,
  xinBody: Record<string, unknown>,
  chuShiCanShu?: RequestInit,
): Promise<Response> {
  const xiangYing = await fangWenResponses(jiChu, miYao, xinBody, chuShiCanShu)
  const 文本 = await xiangYing.text()
  return new Response(文本, { status: xiangYing.status, headers: { 'Content-Type': 'application/json' } })
}

async function daiLiMoXingZhiHuan(shuRu: Parameters<typeof fetch>[0], chuShiCanShu?: RequestInit, waiBuXinHao?: AbortSignal): Promise<Response> {
  const url = String(shuRu)
  if (模型池.length > 0) {
    const chuShi = (chuShiCanShu || {}) as RequestInit & { body?: string }
    const yuanBody = JSON.parse(String(chuShi.body || '{}')) as Record<string, unknown>
    return zouMoXingChi(yuanBody, chuShiCanShu, waiBuXinHao)
  }
  if (zhuBeiLuYou) {
    const chuShi = (chuShiCanShu || {}) as RequestInit & { body?: string }
    const yuanBody = JSON.parse(String(chuShi.body || '{}')) as Record<string, unknown>
    const zhuBody = { ...yuanBody, model: zhuBeiLuYou.zhu.moXing }
    const beiBody = zhuanHuanResponsesWeiChat({ ...yuanBody, model: zhuBeiLuYou.bei.moXing })
    let zhuCuoWu = ''
    try {
      const zhuXiangYing = await fangWenResponses(zhuBeiLuYou.zhu.jiChu, zhuBeiLuYou.zhu.miYao, zhuBody, chuShiCanShu)
      const zhuWenBen = await zhuXiangYing.text()
      const zhuShuJu = (await (new Response(zhuWenBen, { status: zhuXiangYing.status, headers: { 'Content-Type': 'application/json' } })).json().catch(() => ({}))) as { error?: { message?: string }; output?: Array<{ content?: Array<{ text?: string }> }> }
      const 有正文 = Array.isArray(zhuShuJu.output) && zhuShuJu.output.some((块) => (块.content || []).some((子) => typeof 子.text === 'string' && 子.text.trim() !== ''))
      if (zhuXiangYing.ok && !zhuShuJu.error && 有正文) return new Response(zhuWenBen, { status: zhuXiangYing.status, headers: { 'Content-Type': 'application/json' } })
      zhuCuoWu = zhuShuJu.error?.message || (有正文 ? `HTTP ${zhuXiangYing.status}` : '主模型返回空正文')
    } catch (cuoWu) {
      zhuCuoWu = String(cuoWu)
    }
    debug日志.warn('模型路由', '主模型调用失败，降级到备用模型', {
      xiang_qing: { zhu: zhuBeiLuYou.zhu.moXing, bei: zhuBeiLuYou.bei.moXing, cuo_wu: zhuCuoWu.slice(0, 200) },
    })
    const beiXiangYing = await fangWenChatCompletion(zhuBeiLuYou.bei.jiChu, zhuBeiLuYou.bei.miYao, zhuBeiLuYou.bei.moXing, beiBody, chuShiCanShu)
    const beiShuJu = (await beiXiangYing.json().catch(() => ({}))) as ChatCompletionShimResponse
    const 备用正文 = String(beiShuJu.choices?.[0]?.message?.content ?? '').trim()
    if (!beiXiangYing.ok || beiShuJu.error || 备用正文 === '') {
      const xinCuo = new Error(
        `[模型路由] 主备均失败 主因(${zhuCuoWu.slice(0, 160)}) 备用(${beiShuJu.error?.message || `HTTP ${beiXiangYing.status}`})`,
      ) as Error & { status?: number; daiMa?: string; xiangYingWenBen?: string }
      xinCuo.status = beiXiangYing.status
      xinCuo.daiMa = `${zhuCuoWu} ${beiShuJu.error?.message ?? ''}`
      xinCuo.xiangYingWenBen = zhuCuoWu
      throw xinCuo
    }
    return chuangJianChatXiangYing(beiShuJu)
  }

  const luYou = piPeiLuYouUrl(url)
  if (luYou) {
    const chuShi = (chuShiCanShu || {}) as RequestInit & { body?: string }
    const yuanBody = JSON.parse(String(chuShi.body || '{}')) as Record<string, unknown>
    const xinBody = zhuanHuanResponsesWeiChat({ ...yuanBody, model: luYou.moXing })
    const xiangYing = await fangWenChatCompletion(luYou.jiChu, luYou.miYao, luYou.moXing, xinBody, chuShiCanShu)
    const shuJu = (await xiangYing.json().catch(() => ({}))) as ChatCompletionShimResponse
    if (!xiangYing.ok || shuJu.error) {
      const xinCuo = new Error(shuJu.error?.message || `HTTP ${xiangYing.status}`) as Error & { status?: number }
      xinCuo.status = xiangYing.status
      throw xinCuo
    }
    return chuangJianChatXiangYing(shuJu)
  }

  return fetch(shuRu, chuShiCanShu)
}

const yiDingZhiFetch = async (shuRu: Parameters<typeof fetch>[0], chuShiCanShu?: Parameters<typeof fetch>[1]): Promise<Response> => {
  const url = String(shuRu)
  let xiangYing: Response
  try {
    xiangYing = 模型池.length > 0 || piPeiLuYouUrl(url) !== null || zhuBeiLuYou !== null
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
    /* 非 JSON 响应体不解析 */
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
    timeout: Math.max(chaoShiHaoMiao, 计算竞速总预算毫秒(模型池.length), 读取最长调用预算毫秒()),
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
const 并发等待队列: Array<() => void> = []

async function 占用并发额度(waiBuXinHao?: AbortSignal): Promise<() => void> {
  if (当前并发数 < MoXingBingFaShangXian) {
    当前并发数 += 1
    return 释放并发额度
  }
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
      const weiZhi = 并发等待队列.indexOf(排队者)
      if (weiZhi >= 0) 并发等待队列.splice(weiZhi, 1)
      juJue(new Error('[通用模型调用] 等待模型并发额度时被取消'))
    }
    const 超时器 = setTimeout(() => {
      if (yiJieShu) return
      yiJieShu = true
      const weiZhi = 并发等待队列.indexOf(排队者)
      if (weiZhi >= 0) 并发等待队列.splice(weiZhi, 1)
      juJue(new Error(`[通用模型调用] 等待模型并发额度超时（${MoXingBingFaDengDaiZuiChangHaoMiao}ms）`))
    }, MoXingBingFaDengDaiZuiChangHaoMiao)
    if (waiBuXinHao) {
      if (waiBuXinHao.aborted) {
        取消排队()
        return
      }
      waiBuXinHao.addEventListener('abort', 取消排队, { once: true })
    }
    并发等待队列.push(排队者)
  })
  当前并发数 += 1
  return 释放并发额度
}

function 释放并发额度(): void {
  当前并发数 = Math.max(0, 当前并发数 - 1)
  const xiaYiWei = 并发等待队列.shift()
  if (xiaYiWei) xiaYiWei()
}

export function 当前模型并发占用数(): number {
  return 当前并发数
}

export function 当前模型并发排队数(): number {
  return 并发等待队列.length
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
      const 竞速启用 = (process.env['AI_JING_SU_QI_YONG'] || '').trim().toLowerCase() === 'true' && 模型池.length > 1
      const benCiChaoShi = (() => {
        if (竞速启用) {
          const 配置 = huoQuJingSuPeiZhi()
          return Math.min(计算竞速总预算毫秒(模型池.length, 配置), Math.max(1, 调用截止时刻 - Date.now()))
        }
        return Math.min(读取单次超时毫秒(模型LeiXing), Math.max(1, 调用截止时刻 - Date.now()))
      })()
      const chaoShiKongZhi = new AbortController()
      chaoShiDingShi = setTimeout(() => chaoShiKongZhi.abort(), benCiChaoShi)
      const youXiaoXinHao = waiBuXinHao
        ? AbortSignal.any([waiBuXinHao, chaoShiKongZhi.signal])
        : chaoShiKongZhi.signal
      释放额度 = await 占用并发额度(youXiaoXinHao)
      const duiLieChangDu = 当前模型并发排队数()
      if (duiLieChangDu > 0) {
        debug日志.debug('通用模型调用', '[AI调用] 模型并发已满，本次排队等待', {
          xiang_qing: { 模型LeiXing, 排队数: duiLieChangDu, 上限: MoXingBingFaShangXian },
        })
      }
  const xiangYing = await keHuDuan.responses.create(
    body as unknown as OpenAI.Responses.ResponseCreateParamsNonStreaming,
    { signal: youXiaoXinHao, ...(竞速启用 ? { timeout: benCiChaoShi } : {}) } as unknown as Record<string, unknown>,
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
              ...(竞速启用 ? { timeout: benCiChaoShi } : {}),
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
        throw cuoWu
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
      xiaoXi,
    },
    模型LeiXing,
    waiBuXinHao,
  )
}