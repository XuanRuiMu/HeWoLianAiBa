import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../config/env', () => ({}))

const 键 = ['AI_TUI_LI_YU_LIANG_TOKENS']

afterEach(() => {
  for (const k of 键) delete process.env[k]
  vi.resetModules()
})

async function 装载() {
  process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://magpie.test'
  process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
  process.env.MAGPIE_MO_XING_CHI = 'kv-x'
  process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
  vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
    const 体 = JSON.parse(String(参数.body)) as { max_tokens?: number; model?: string }
    return new Response(JSON.stringify({
      choices: [{ message: { content: '好的' }, finish_reason: 'stop' }],
      model: 体.model,
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
  const 模块 = await import('../通用模型调用')
  const { chuShiHuaMoXingLuYou } = await import('../../services/模型路由')
  chuShiHuaMoXingLuYou()
  return 模块
}

async function 取请求体(模块: Awaited<ReturnType<typeof 装载>>): Promise<{ max_tokens?: number }> {
  await 模块.按配置调用('RenSheShenHe', [{ jiaoSe: 'user', neiRong: '审核' }])
  const 调 = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls
  return JSON.parse(String(调[调.length - 1][1].body)) as { max_tokens?: number }
}

describe('推理余量', () => {
  it('默认在任务最大输出之外追加 1024 tokens 给 reasoning', async () => {
    const 模块 = await 装载()
    expect(模块.读取推理余量Tokens()).toBe(1024)
    const 体 = await 取请求体(模块)
    expect(体.max_tokens).toBe(3024)
  })

  it('环境变量可调，0 关闭追加', async () => {
    process.env['AI_TUI_LI_YU_LIANG_TOKENS'] = '0'
    vi.resetModules()
    const 模块 = await 装载()
    expect(模块.读取推理余量Tokens()).toBe(0)
    const 体 = await 取请求体(模块)
    expect(体.max_tokens).toBe(2000)
  })

  it('非法与超上限取值被夹住', async () => {
    process.env['AI_TUI_LI_YU_LIANG_TOKENS'] = '999999'
    vi.resetModules()
    const 模块 = await 装载()
    expect(模块.读取推理余量Tokens()).toBe(16000)
  })
})
