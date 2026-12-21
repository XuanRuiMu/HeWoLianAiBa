import { afterEach, describe, expect, it, vi } from 'vitest'

function 成功响应(正文: string): Response {
  return new Response(JSON.stringify({
    choices: [{ message: { content: 正文, reasoning_content: '' }, finish_reason: 'stop' }],
    model: 'one',
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

afterEach(() => {
  vi.unstubAllGlobals()
  for (const 键 of [
    'XU_KE_ZHEN_SHI_WAI_HU',
    'MAGPIE_MO_XING_CHI_JI_CHU',
    'MAGPIE_MO_XING_CHI_MI_YAO',
    'AI_MO_XING_BING_FA_SHANG_XIAN',
    'AI_MO_XING_BING_FA_DENG_DAI_HAO_MIAO',
    'AI_DAN_CI_CHAO_SHI_HAO_MIAO',
    'AI_HEDGE_DUI_CHONG_HAO_MIAO',
  ]) delete process.env[键]
  vi.resetModules()
})

describe('模型并发队列优先级', () => {
  it('前台交互请求越过已在等待的后台评判先拿到并发名额', async () => {
    process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
    process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
    process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
    process.env.AI_MO_XING_BING_FA_SHANG_XIAN = '1'
    process.env.AI_MO_XING_BING_FA_DENG_DAI_HAO_MIAO = '5000'
    process.env.AI_DAN_CI_CHAO_SHI_HAO_MIAO = '5000'
    process.env.AI_HEDGE_DUI_CHONG_HAO_MIAO = '500'
    const 等待中的: Array<{ 文本: string; 放行: (值: Response) => void }> = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 体 = JSON.parse(String(参数.body)) as { messages?: Array<{ content?: string }> }
      const 文本 = JSON.stringify(体.messages ?? [])
      return await new Promise<Response>((resolve) => {
        等待中的.push({ 文本, 放行: resolve })
      })
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi([{ moXing: 'one', jiChu: 'http://fake.test', miYao: 'test' }])
    const 前台首个 = 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '第一句前台' }])
    while (等待中的.length < 1) await new Promise((resolve) => setTimeout(resolve, 5))
    const 后台 = 按配置调用('HaoGanDuPingPan', [{ jiaoSe: 'user', neiRong: '后台好感度评判' }])
    const 前台后续 = 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '第二句前台' }])
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(等待中的).toHaveLength(1)
    等待中的[0].放行(成功响应('第一句回复'))
    while (等待中的.length < 2) await new Promise((resolve) => setTimeout(resolve, 5))
    expect(等待中的[1].文本).toContain('第二句前台')
    expect(等待中的[1].文本).not.toContain('后台好感度评判')
    等待中的[1].放行(成功响应('第二句回复'))
    while (等待中的.length < 3) await new Promise((resolve) => setTimeout(resolve, 5))
    expect(等待中的[2].文本).toContain('后台好感度评判')
    等待中的[2].放行(成功响应('{"信任度变化":0,"亲密度变化":0,"趣味度变化":0,"关怀度变化":0,"理由":"无"}'))
    const [结果1, 结果2, 结果3] = await Promise.all([前台首个, 前台后续, 后台])
    expect(结果1.neiRong).toBe('第一句回复')
    expect(结果2.neiRong).toBe('第二句回复')
    expect(结果3.neiRong).toContain('信任度变化')
  })
})
