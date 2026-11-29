import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../config/env', () => ({}))
vi.mock('../config/AI配置', () => ({
  AI配置: {
    moRenMoXing: { api密钥: 'test', 基础地址: 'http://fake.test', 模型: 'one' },
    zhongShi: { keZhongShiZuiDaCiShu: 3, rongDuanLianXuShiBaiYuZhi: 10, rongDuanLengQueHaoMiao: 60000 },
    kongXiangYing: { zuiDaCiShu: 0, tuiBiJiChuHaoMiao: 1, tuiBiZuiDaHaoMiao: 1 },
  },
  huoQuMoRenMoXingMing: () => 'one',
}))

function 流式响应(片段: string, 模型: string, 首段延迟: number, 是否卡住 = false): Response {
  let 控制器: ReadableStreamDefaultController<Uint8Array>
  const 定时器 = new Set<ReturnType<typeof setTimeout>>()
  const 安排 = (动作: () => void, 延迟: number): void => {
    const 定时 = setTimeout(() => { 定时器.delete(定时); 动作() }, 延迟)
    定时器.add(定时)
  }
  const 流 = new ReadableStream<Uint8Array>({
    start(值) {
      控制器 = 值
      安排(() => {
        控制器.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ choices: [{ delta: { content: 片段 } }], model: 模型 })}\n\n`))
        if (!是否卡住) {
          安排(() => {
            控制器.enqueue(new TextEncoder().encode('data: [DONE]\n\n'))
            控制器.close()
          }, 10)
        }
      }, 首段延迟)
    },
    cancel() { 定时器.forEach(clearTimeout); 定时器.clear() },
  })
  return new Response(流, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete process.env.XU_KE_ZHEN_SHI_WAI_HU
  delete process.env.AI_JING_SU_QI_YONG
  delete process.env.MAGPIE_MO_XING_CHI
  delete process.env.MAGPIE_MO_XING_CHI_JI_CHU
  delete process.env.MAGPIE_MO_XING_CHI_MI_YAO
  delete process.env.AI_DAN_CI_CHAO_SHI_HAO_MIAO
  delete process.env.AI_JING_SU_MEI_ZU_CHENG_YUAN_SHU
  delete process.env.AI_JING_SU_SHOU_ZI_CHUANG_KOU_HAO_MIAO
  delete process.env.AI_JING_SU_QUAN_CHENG_CHUANG_KOU_HAO_MIAO
  delete process.env.AI_JING_SU_CHONG_SHI_CHUANG_KOU_HAO_MIAO
  delete process.env.AI_JING_SU_ZUI_DUO_CHONG_SHI_LUN_SHU
  vi.resetModules()
})

describe('竞速路由真实接入', () => {
  it('首段正文先到者胜出，立即取消其他请求并返回完整回复', async () => {
    process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
    process.env.AI_JING_SU_QI_YONG = 'true'
    process.env.MAGPIE_MO_XING_CHI = 'one,two,three'
    process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
    process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
    const 取消: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      参数.signal?.addEventListener('abort', () => 取消.push(模型))
      if (模型 === 'one') return 流式响应('慢', 'one', 200, true)
      return 流式响应('快', 模型, 10)
    }))
    const { 按配置调用, zhuCeMoXingChi, 获取通用模型调用 } = await import('../通用模型调用')
    zhuCeMoXingChi(['one', 'two', 'three'].map(moXing => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 开始 = Date.now()
    const 结果 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('快')
    expect(结果.moXing).toBe('two')
    expect(Date.now() - 开始).toBeLessThan(180)
    expect(取消).toContain('one')
    expect((获取通用模型调用() as unknown as { timeout: number }).timeout).toBeGreaterThan(45000)
  })

  it('一次性完整JSON先返回也能胜出', async () => {
    process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
    process.env.AI_JING_SU_QI_YONG = 'true'
    process.env.MAGPIE_MO_XING_CHI = 'one,two'
    process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
    process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      if (模型 === 'one') await new Promise(resolve => setTimeout(resolve, 100))
      return new Response(JSON.stringify({ choices: [{ message: { content: '完整结果' }, finish_reason: 'stop' }], model: 模型 }), { status: 200 })
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi(['one', 'two'].map(moXing => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 结果 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('完整结果')
    expect(结果.moXing).toBe('two')
  })

  it('竞速启用时外层十五秒超时不会提前中断分组轮换', async () => {
    process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
    process.env.AI_JING_SU_QI_YONG = 'true'
    process.env.AI_JING_SU_SHOU_ZI_CHUANG_KOU_HAO_MIAO = '250'
    process.env.AI_JING_SU_CHONG_SHI_CHUANG_KOU_HAO_MIAO = '400'
    process.env.MAGPIE_MO_XING_CHI = 'a,b,c,d,e,f'
    process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
    process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      if (模型 === 'f') return 流式响应('后续组', 'f', 5)
      return await new Promise<Response>((_, reject) => {
        参数.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      })
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi(['a', 'b', 'c', 'd', 'e', 'f'].map(moXing => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 开始 = Date.now()
    const 结果 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('后续组')
    expect(Date.now() - 开始).toBeLessThan(5000)
  })

  it('竞速内部两轮都失败后直接报错，不再触发外层重试', async () => {
    process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
    process.env.AI_JING_SU_QI_YONG = 'true'
    process.env.AI_JING_SU_SHOU_ZI_CHUANG_KOU_HAO_MIAO = '150'
    process.env.AI_JING_SU_CHONG_SHI_CHUANG_KOU_HAO_MIAO = '250'
    process.env.MAGPIE_MO_XING_CHI = 'one,two'
    process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
    process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
    const 请求次数: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      请求次数.push(模型)
      return await new Promise<Response>((_, reject) => {
        const 错误 = new Error('aborted', { cause: new Error('aborted') })
        参数.signal?.addEventListener('abort', () => reject(错误), { once: true })
      })
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi(['one', 'two'].map(moXing => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    await expect(按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])).rejects.toThrow()
    expect(请求次数.filter(模型 => 模型 === 'one')).toHaveLength(2)
    expect(请求次数.filter(模型 => 模型 === 'two')).toHaveLength(2)
    expect(请求次数).toHaveLength(4)
  })

  it('首段后上游报告失败时换组，迟到正文不能胜出', async () => {
    process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
    process.env.AI_JING_SU_QI_YONG = 'true'
    process.env.AI_JING_SU_MEI_ZU_CHENG_YUAN_SHU = '1'
    process.env.MAGPIE_MO_XING_CHI = 'one,two'
    process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
    process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model
      if (模型 === 'two') return 流式响应('后续组', 'two', 5)
      const 流 = new ReadableStream<Uint8Array>({
        start(控制器) {
          控制器.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"首段"}}]}\n\n' +
            'data: {"status":"failed","response":{"error":{"message":"上游失败"}}}\n\n' +
            'data: {"choices":[{"delta":{"content":"迟到"}}]}\n\n'))
          控制器.close()
        },
      })
      return new Response(流, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const { 按配置调用, zhuCeMoXingChi } = await import('../通用模型调用')
    zhuCeMoXingChi(['one', 'two'].map(moXing => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 结果 = await 按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('后续组')
  })
})
