import { afterEach, describe, expect, it, vi } from 'vitest'

function 完整响应(正文: string, 模型: string): Response {
  return new Response(JSON.stringify({
    choices: [{ message: { content: 正文, reasoning_content: '' }, finish_reason: 'stop' }],
    model: 模型,
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

function 错误响应(状态: number): Response {
  return new Response(JSON.stringify({ error: { message: `HTTP ${状态}` } }), { status: 状态, headers: { 'Content-Type': 'application/json' } })
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete process.env.XU_KE_ZHEN_SHI_WAI_HU
  delete process.env.MAGPIE_MO_XING_CHI
  delete process.env.MAGPIE_MO_XING_CHI_JI_CHU
  delete process.env.MAGPIE_MO_XING_CHI_MI_YAO
  delete process.env.AI_DAN_CI_CHAO_SHI_HAO_MIAO
  delete process.env.AI_HEDGE_DUI_CHONG_HAO_MIAO
  delete process.env.AI_HEDGE_ZUI_DA_BING_FA
  delete process.env.AI_HEDGE_MEI_MIAO_XIN_QING_QIU
  delete process.env.AI_HEDGE_ZUI_DUO_HOU_XUAN
  delete process.env.MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO
  delete process.env.MAGPIE_MO_XING_CHI_SHI_BAI_SHANG_XIAN
  vi.resetModules()
})

function 配置对冲(覆盖: Record<string, string> = {}): void {
  process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
  process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
  process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
  process.env.AI_DAN_CI_CHAO_SHI_HAO_MIAO = '3000'
  process.env.AI_HEDGE_DUI_CHONG_HAO_MIAO = '100'
  process.env.AI_HEDGE_ZUI_DA_BING_FA = '8'
  process.env.AI_HEDGE_MEI_MIAO_XIN_QING_QIU = '1000'
  process.env.AI_HEDGE_ZUI_DUO_HOU_XUAN = '4'
  process.env.MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO = '60000'
  process.env.MAGPIE_MO_XING_CHI_SHI_BAI_SHANG_XIAN = '2'
  Object.assign(process.env, 覆盖)
}

describe('延迟对冲真实接入', () => {
  it('首个请求超过阈值才补发并采用先返回者', async () => {
    配置对冲()
    const 请求模型: string[] = []
    const 取消: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      请求模型.push(模型)
      if (模型 === 'one') {
        return new Promise<Response>((resolve, reject) => {
          const 定时 = setTimeout(() => resolve(完整响应('慢', 'one')), 500)
          参数.signal?.addEventListener('abort', () => {
            clearTimeout(定时)
            取消.push(模型)
            reject(new DOMException('aborted', 'AbortError'))
          }, { once: true })
        })
      }
      return 完整响应('快', 模型)
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi(['one', 'two'].map((moXing) => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 结果 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('快')
    expect(结果.moXing).toBe('two')
    expect(请求模型).toContain('one')
    expect(请求模型).toContain('two')
    expect(取消).toContain('one')
  })

  it('首个请求在阈值内返回时只打一个上游请求', async () => {
    配置对冲()
    const 请求模型: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      请求模型.push(模型)
      return 完整响应('直接成功', 模型)
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi(['one', 'two', 'three'].map((moXing) => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 结果 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('直接成功')
    expect(请求模型).toEqual(['one'])
  })

  it('首个成员限流失败后立即换下一个，不等待对冲间隔', async () => {
    配置对冲({ AI_HEDGE_DUI_CHONG_HAO_MIAO: '5000' })
    const 请求模型: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      请求模型.push(模型)
      if (模型 === 'one') return 错误响应(429)
      return 完整响应('下一个成功', 模型)
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi(['one', 'two'].map((moXing) => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 开始 = Date.now()
    const 结果 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('下一个成功')
    expect(请求模型).toEqual(['one', 'two'])
    expect(Date.now() - 开始).toBeLessThan(1000)
  })

  it('成功过的成员按健康度优先，后续请求先打它', async () => {
    配置对冲()
    const 请求模型: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      请求模型.push(模型)
      if (模型 === 'one' && 请求模型.filter((m) => m === 'one').length === 1) return 错误响应(429)
      return 完整响应(`成功-${模型}`, 模型)
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi(['one', 'two', 'three'].map((moXing) => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 第一次 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(第一次.neiRong).toBe('成功-two')
    const 第二次请求前 = 请求模型.length
    const 第二次 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '再说一句' }])
    expect(第二次.neiRong).toBe('成功-two')
    expect(请求模型[第二次请求前]).toBe('two')
  })
})
