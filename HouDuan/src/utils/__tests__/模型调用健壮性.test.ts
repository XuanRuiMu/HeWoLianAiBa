import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../邮件告警', () => ({
  faSongGaoJing: vi.fn(async () => true),
  jiLuAIChengGong: vi.fn(),
  jiLuAIShiBai: vi.fn(),
}))
vi.mock('../debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  jiLuAIJiLu: vi.fn(),
}))

import { debug日志 } from '../debug日志'

type 通用模块 = typeof import('../通用模型调用')
type 快照项 = Record<string, unknown>

const 环境键 = [
  'XU_KE_ZHEN_SHI_WAI_HU',
  'MAGPIE_MO_XING_CHI',
  'MAGPIE_MO_XING_CHI_JI_CHU',
  'MAGPIE_MO_XING_CHI_MI_YAO',
  'MAGPIE_ZUI_JIAN_MO_XING',
  'AI_ZhongShiZuiDaCiShu',
  'AI_XIAN_LIU_ZUI_DA_CHANG_SHI_CI_SHU',
  'AI_BING_FA_XIAN_LIU_TUI_BI_HAO_MIAO',
  'MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO',
  'MAGPIE_MO_XING_CHI_LENG_QUE_ZUI_DA_HAO_MIAO',
  'AI_MO_XING_BING_FA_SHANG_XIAN',
  'AI_MO_XING_BING_FA_DENG_DAI_HAO_MIAO',
  'AI_DAN_CI_CHAO_SHI_HAO_MIAO',
  'AI_HEDGE_DUI_CHONG_HAO_MIAO',
]

beforeEach(() => {
  process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
  process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
  process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
  vi.mocked(debug日志.warn).mockClear()
})

afterEach(() => {
  for (const k of 环境键) delete process.env[k]
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function 装载模块(): Promise<通用模块> {
  return await import('../通用模型调用')
}

function 注册池(m: 通用模块, 成员: Array<{ moXing: string; jiChu?: string; miYao?: string }>): void {
  m.zhuCeMoXingChi(
    成员.map((g) => ({ moXing: g.moXing, jiChu: g.jiChu ?? 'http://fake.test', miYao: g.miYao ?? 'test' })),
  )
}

function 取成员(快照: Array<快照项>, 名: string): 快照项 {
  const 项 = 快照.find((x) => x['模型'] === 名)
  if (!项) throw new Error(`快照中缺少模型 ${名}`)
  return 项
}

function 成功响应(正文: string, 模型: string): Response {
  return new Response(
    JSON.stringify({ choices: [{ message: { content: 正文, reasoning_content: '' }, finish_reason: 'stop' }], model: 模型 }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )
}

function 错误响应(状态: number, 信息: string, 代码?: string): Response {
  return new Response(
    JSON.stringify({ error: { message: 信息, ...(代码 ? { code: 代码 } : {}) } }),
    { status: 状态, headers: { 'Content-Type': 'application/json' } },
  )
}

describe('模型调用健壮性', () => {
  it('A1-1: 404 magpie knows no model 仅发 1 次上游请求并快速抛出 buKeZhongShi，保留根因', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '0'
    const m = await 装载模块()
    const 调用: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        调用.push(String(init?.body))
        return 错误响应(404, 'magpie knows no model group/magpie-6')
      }),
    )
    注册池(m, [{ moXing: 'magpie-6' }])
    let 捕获: unknown = null
    try {
      await m.tiaoYongMoXing({ 模型: 'magpie-6', xiaoXi: [{ jiaoSe: 'user', neiRong: 'hi' }] })
    } catch (e) {
      捕获 = e
    }
    expect(捕获).not.toBeNull()
    const 错 = 捕获 as { fenLei?: string; zhuangTaiMa?: number; message?: string }
    expect(错.fenLei).toBe('buKeZhongShi')
    expect(错.zhuangTaiMa).toBe(404)
    expect(String(错.message)).toContain('magpie knows no model')
    expect(调用.length).toBe(1)
  })

  it('A1-2: 鉴权失败 401 只尝试一次并分类 buKeZhongShi，不泛化为 Connection error', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '0'
    const m = await 装载模块()
    const 调用: number[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        调用.push(1)
        return 错误响应(401, 'Invalid API key')
      }),
    )
    注册池(m, [{ moXing: 'magpie-7' }])
    let 捕获: unknown = null
    try {
      await m.tiaoYongMoXing({ 模型: 'magpie-7', xiaoXi: [{ jiaoSe: 'user', neiRong: 'hi' }] })
    } catch (e) {
      捕获 = e
    }
    const 错 = 捕获 as { fenLei?: string; zhuangTaiMa?: number; message?: string }
    expect(错.fenLei).toBe('buKeZhongShi')
    expect(错.zhuangTaiMa).toBe(401)
    expect(调用.length).toBe(1)
  })

  it('A1-3: 429/5xx/超时仍保留可重试，不立即抛出 buKeZhongShi', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '1'
    process.env.AI_XIAN_LIU_ZUI_DA_CHANG_SHI_CI_SHU = '1'
    process.env.AI_BING_FA_XIAN_LIU_TUI_BI_HAO_MIAO = '1'
    const m = await 装载模块()
    let 调用次数 = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        调用次数 += 1
        return 错误响应(500, 'internal error')
      }),
    )
    注册池(m, [{ moXing: 'magpie-8' }])
    let 捕获: unknown = null
    try {
      await m.tiaoYongMoXing({ 模型: 'magpie-8', xiaoXi: [{ jiaoSe: 'user', neiRong: 'hi' }] })
    } catch (e) {
      捕获 = e
    }
    const 错 = 捕获 as { fenLei?: string; message?: string }
    expect(错.fenLei).toBe('keZhongShi')
    expect(调用次数).toBeGreaterThan(1)
  })

  it('A1-3b: 连接超时等网络错误同样保留可重试，且不让成员进入冷却', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '1'
    const m = await 装载模块()
    let 调用次数 = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        调用次数 += 1
        throw Object.assign(new Error('connect ETIMEDOUT 10.0.0.1:443'), { code: 'ETIMEDOUT' })
      }),
    )
    注册池(m, [{ moXing: 'magpie-9' }])
    let 捕获: unknown = null
    try {
      await m.tiaoYongMoXing({ 模型: 'magpie-9', xiaoXi: [{ jiaoSe: 'user', neiRong: 'hi' }] })
    } catch (e) {
      捕获 = e
    }
    expect(捕获).not.toBeNull()
    const 错 = 捕获 as { fenLei?: string }
    expect(错.fenLei).toBe('keZhongShi')
    expect(调用次数).toBeGreaterThan(1)
    expect(取成员(m.模型池快照(), 'magpie-9')['冷却中']).toBe(false)
  })

  it('A2-1: 连续 429 冷却时长严格递增，成员数不减少，成功清零', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '0'
    process.env.MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO = '15000'
    process.env.MAGPIE_MO_XING_CHI_LENG_QUE_ZUI_DA_HAO_MIAO = '300000'
    const m = await 装载模块()
    注册池(m, [{ moXing: 'a' }, { moXing: 'b' }])
    const err429 = Object.assign(new Error('HTTP 429 rate limited'), { status: 429 }) as Error & { status?: number }

    const 快照1 = m.模型池注入测试失败('a', err429)
    const a1 = 取成员(快照1, 'a')
    expect(a1['连续失败']).toBe(1)
    expect(a1['冷却中']).toBe(true)
    const 冷却到1 = Number(a1['冷却到毫秒'])

    const 快照2 = m.模型池注入测试失败('a', err429)
    const a2 = 取成员(快照2, 'a')
    expect(a2['连续失败']).toBe(2)
    const 冷却到2 = Number(a2['冷却到毫秒'])
    expect(冷却到2).toBeGreaterThan(冷却到1)

    const 快照3 = m.模型池注入测试失败('a', err429)
    const a3 = 取成员(快照3, 'a')
    expect(a3['连续失败']).toBe(3)
    const 冷却到3 = Number(a3['冷却到毫秒'])
    expect(冷却到3).toBeGreaterThan(冷却到2)

    expect(m.模型池规模()).toBe(2)

    const 快照4 = m.模型池注入测试成功('a', 100)
    const a4 = 取成员(快照4, 'a')
    expect(a4['连续失败']).toBe(0)
    expect(a4['冷却中']).toBe(false)
  })

  it('A2-2: 限流额度类冷却比普通超时更久', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '0'
    process.env.MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO = '15000'
    process.env.MAGPIE_MO_XING_CHI_LENG_QUE_ZUI_DA_HAO_MIAO = '300000'
    const m = await 装载模块()
    注册池(m, [{ moXing: '限流' }, { moXing: '超时' }])
    const err限流 = Object.assign(new Error('HTTP 429 quota exceeded'), { status: 429 })
    const err超时 = Object.assign(new Error('ETIMEDOUT connection timeout'), {})

    const 快照限流 = m.模型池注入测试失败('限流', err限流)
    const t限流 = Number(取成员(快照限流, '限流')['冷却到毫秒']) - Date.now()

    const 快照超时 = m.模型池注入测试失败('超时', err超时)
    const t超时 = Number(取成员(快照超时, '超时')['冷却到毫秒']) - Date.now()

    expect(t限流).toBeGreaterThan(t超时)
  })

  it('A2-3: 日志不将仅失败一次误称为连续失败', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '0'
    process.env.MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO = '15000'
    const m = await 装载模块()
    注册池(m, [{ moXing: '单次' }])
    const err = Object.assign(new Error('HTTP 404 not found'), { status: 404 })
    m.模型池注入测试失败('单次', err)
    const 调用文本 = vi.mocked(debug日志.warn).mock.calls.map((c) => JSON.stringify(c)).join(' ')
    expect(vi.mocked(debug日志.warn)).toHaveBeenCalled()
    expect(调用文本).not.toContain('连续失败')
  })

  it('A3-1: sensenova/kimi-k3 请求体 temperature 为 1 并成功', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '0'
    const m = await 装载模块()
    const 请求体: unknown[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        请求体.push(JSON.parse(String(init?.body ?? '{}')))
        return 成功响应('kimi ok', 'sensenova/kimi-k3')
      }),
    )
    注册池(m, [{ moXing: 'sensenova/kimi-k3' }])
    const 结果 = await m.tiaoYongMoXing({
      模型: 'sensenova/kimi-k3',
      wenDu: 0.7,
      xiaoXi: [{ jiaoSe: 'user', neiRong: 'hi' }],
    })
    expect(结果.neiRong).toBe('kimi ok')
    const 最后体 = 请求体[请求体.length - 1] as { temperature?: unknown; model?: string }
    expect(最后体.temperature).toBe(1)
    expect(最后体.model).toBe('sensenova/kimi-k3')
  })

  it('A3-2: 其他模型温度照旧，不受 kimi-k3 适配影响', async () => {
    process.env.AI_ZhongShiZuiDaCiShu = '0'
    const m = await 装载模块()
    const 请求体: unknown[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        请求体.push(JSON.parse(String(init?.body ?? '{}')))
        return 成功响应('other ok', 'moonshot-v1')
      }),
    )
    注册池(m, [{ moXing: 'moonshot-v1' }])
    const 结果 = await m.tiaoYongMoXing({
      模型: 'moonshot-v1',
      wenDu: 0.3,
      xiaoXi: [{ jiaoSe: 'user', neiRong: 'hi' }],
    })
    expect(结果.neiRong).toBe('other ok')
    const 最后体 = 请求体[请求体.length - 1] as { temperature?: unknown }
    expect(最后体.temperature).toBe(0.3)
  })
})
