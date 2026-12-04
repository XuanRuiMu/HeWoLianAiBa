import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../config/env', () => ({}))

const 键 = ['MAGPIE_MO_XING_CHI', 'MAGPIE_MO_XING_CHI_JI_CHU', 'MAGPIE_MO_XING_CHI_MI_YAO', 'MAGPIE_ZUI_JIAN_MO_XING', 'AI_JING_SU_QI_YONG', 'XU_KE_ZHEN_SHI_WAI_HU']

afterEach(() => {
  for (const k of 键) delete process.env[k]
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.resetModules()
})

function 装池(): void {
  process.env.MAGPIE_MO_XING_CHI = 'one,two'
  process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
  process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
  process.env.AI_JING_SU_QI_YONG = 'true'
  process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
}

function 桩取回放(请求模型: string[]): void {
  vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
    const 模型 = String((JSON.parse(String(参数.body)) as { model?: unknown }).model ?? '')
    请求模型.push(模型)
    return new Response(JSON.stringify({
      choices: [{ message: { content: '{"heFa":true}' }, finish_reason: 'stop' }],
      model: 模型,
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
}

async function 装载() {
  const 模块 = await import('../通用模型调用')
  模块.zhuCeMoXingChi(['one', 'two'].map((moXing) => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
  return 模块
}

describe('最简任务指定模型组', () => {
  it('配置最简模型时人设审核只发一路请求，不走模型池竞速', async () => {
    装池()
    process.env.MAGPIE_ZUI_JIAN_MO_XING = 'group/magpie-5'
    const 请求模型: string[] = []
    桩取回放(请求模型)
    const { 按配置调用 } = await 装载()
    const 结果 = await 按配置调用('RenSheShenHe', [{ jiaoSe: 'user', neiRong: '只输出 JSON' }])
    expect(结果.neiRong).toBe('{"heFa":true}')
    expect(结果.moXing).toBe('group/magpie-5')
    expect(请求模型).toEqual(['group/magpie-5'])
  })

  it('未配置最简模型时人设审核仍按模型池竞速', async () => {
    装池()
    const 请求模型: string[] = []
    桩取回放(请求模型)
    const { 按配置调用 } = await 装载()
    await 按配置调用('RenSheShenHe', [{ jiaoSe: 'user', neiRong: '只输出 JSON' }])
    expect([...请求模型].sort()).toEqual(['one', 'two'])
  })

  it('其余角色不受最简模型影响，照旧竞速', async () => {
    装池()
    process.env.MAGPIE_ZUI_JIAN_MO_XING = 'group/magpie-5'
    const 请求模型: string[] = []
    桩取回放(请求模型)
    const { 按配置调用 } = await 装载()
    await 按配置调用('KaiChangBaiGaiLv', [{ jiaoSe: 'user', neiRong: '只输出一个整数' }])
    expect([...请求模型].sort()).toEqual(['one', 'two'])
  })

  it('最简模型与池默认同名时不改行为，回到竞速', async () => {
    装池()
    process.env.MAGPIE_ZUI_JIAN_MO_XING = 'one'
    const 请求模型: string[] = []
    桩取回放(请求模型)
    const { 按配置调用 } = await 装载()
    await 按配置调用('RenSheShenHe', [{ jiaoSe: 'user', neiRong: '只输出 JSON' }])
    expect([...请求模型].sort()).toEqual(['one', 'two'])
  })
})
