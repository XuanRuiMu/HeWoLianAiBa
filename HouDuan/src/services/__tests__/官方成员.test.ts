import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../config/env', () => ({}))

const 键 = [
  'MAGPIE_MO_XING_CHI',
  'MAGPIE_MO_XING_CHI_JI_CHU',
  'MAGPIE_MO_XING_CHI_MI_YAO',
  'MAGPIE_ZUI_JIAN_MO_XING',
  'DEEPSEEK_OFFICIAL_BASE_URL',
  'DEEPSEEK_OFFICIAL_API_KEY',
  'AI_HEDGE_DUI_CHONG_HAO_MIAO',
  'XU_KE_ZHEN_SHI_WAI_HU',
]

afterEach(() => {
  for (const k of 键) delete process.env[k]
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.resetModules()
})

function 装环境(池: string): void {
  process.env.MAGPIE_MO_XING_CHI = 池
  process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://magpie.test'
  process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'magpie-key'
  process.env.MAGPIE_ZUI_JIAN_MO_XING = 'deepseek-chat'
  process.env.AI_HEDGE_DUI_CHONG_HAO_MIAO = '30000'
  process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
}

async function 发一次并记录请求(): Promise<{ 地址: string; 密钥: string }[]> {
  const 请求: Array<{ 地址: string; 密钥: string }> = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, 参数: RequestInit) => {
    const 头 = (参数.headers ?? {}) as Record<string, string>
    请求.push({ 地址: String(url), 密钥: String(头.Authorization || 头.authorization || '') })
    return new Response(JSON.stringify({
      choices: [{ message: { content: '你好' }, finish_reason: 'stop' }],
      model: 'deepseek-flash',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
  const 模块 = await import('../../utils/通用模型调用')
  const { chuShiHuaMoXingLuYou } = await import('../模型路由')
  chuShiHuaMoXingLuYou()
  await 模块.按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '在吗' }])
  return 请求
}

describe('模型池官方成员后缀', () => {
  it('带 @官方 的成员改走官方直连地址与官方密钥', async () => {
    装环境('deepseek-chat@官方,group/magpie-4')
    process.env.DEEPSEEK_OFFICIAL_API_KEY = 'official-key'
    process.env.DEEPSEEK_OFFICIAL_BASE_URL = 'https://api.deepseek.com/v1'
    const 请求 = await 发一次并记录请求()
    expect(请求.length).toBeGreaterThan(0)
    expect(请求[0].地址).toContain('https://api.deepseek.com/v1/chat/completions')
    expect(请求[0].密钥).toContain('official-key')
    expect(请求.some((x) => x.地址.includes('magpie.test'))).toBe(false)
  })

  it('缺官方密钥时跳过该成员，回落到中转成员', async () => {
    装环境('deepseek-chat@官方,group/magpie-4')
    const 请求 = await 发一次并记录请求()
    expect(请求.length).toBeGreaterThan(0)
    expect(请求[0].地址).toContain('http://magpie.test')
    expect(请求[0].密钥).toContain('magpie-key')
  })
})
