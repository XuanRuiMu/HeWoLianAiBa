import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Readable } from 'stream'
import { ProxyAgent } from 'undici'

const { qingQiuMoNi, jieXiMoNi } = vi.hoisted(() => ({ qingQiuMoNi: vi.fn(), jieXiMoNi: vi.fn() }))

vi.mock('undici', async (yuanShi) => {
  const zhen = await yuanShi<typeof import('undici')>()
  return { ...zhen, request: qingQiuMoNi }
})

vi.mock('node:dns', async (yuanShi) => {
  const zhen = await yuanShi<typeof import('node:dns')>()
  return { ...zhen, promises: { ...zhen.promises, lookup: jieXiMoNi } }
})

import { debug日志 } from '../../utils/debug日志'
import { qingKongGuoNeiZhuangTai, qingKongJinaZhuangTai, tiQuZhengWen } from '../多模态/正文提取'

const 反爬页 = `<html><head><title>微信公众平台</title></head><body><div id="js_content"><p>环境异常</p><p>当前环境异常，完成验证后即可继续访问。</p><p>${'请完成验证'.repeat(12)}</p></div></body></html>`
const 正文页 = `<html><head><title>公众号文章</title></head><body><div id="js_content"><p>${'这是一篇公众号文章的正文段落。'.repeat(20)}</p></div></body></html>`
const 微信URL = 'https://mp.weixin.qq.com/s/okFL4K3Stu2AUfn1X5Mo1g'
const 模板出口 = 'https://doudou.test/fetch?url={url}'

function 模拟响应(statusCode: number, wenBen: string, biaoTou: Record<string, string> = {}): unknown {
  return { statusCode, headers: biaoTou, body: Readable.from([Buffer.from(wenBen)]) }
}

function 是出口请求(url: unknown): boolean {
  return String(url).startsWith('https://doudou.test/')
}

beforeEach(() => {
  qingQiuMoNi.mockReset()
  jieXiMoNi.mockReset()
  jieXiMoNi.mockResolvedValue([{ address: '101.32.1.1', family: 4 }])
  qingKongGuoNeiZhuangTai()
  qingKongJinaZhuangTai()
})

afterEach(() => {
  qingKongGuoNeiZhuangTai()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('国内出口（中转 API 模板）', () => {
  it('直连判反爬后走出口取到正文', async () => {
    vi.stubEnv('WANG_YE_GUO_NEI_QI_YONG', '1')
    vi.stubEnv('WANG_YE_GUO_NEI_CHU_KOU', 模板出口)
    const riZhi = vi.spyOn(debug日志, 'warn')
    qingQiuMoNi.mockImplementation(async (url: unknown) => {
      if (是出口请求(url)) {
        return 模拟响应(
          200,
          JSON.stringify({ code: 0, data: { title: '出口标题', content: '出口正文'.repeat(30) } }),
          { 'content-type': 'application/json; charset=utf-8' },
        )
      }
      return 模拟响应(200, 反爬页, { 'content-type': 'text/html; charset=utf-8' })
    })
    const jieGuo = await tiQuZhengWen(微信URL)
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.title).toBe('出口标题')
    expect(jieGuo.neiRong).toContain('出口正文')
    expect(jieGuo.ti_shi || '').toContain('国内出口')
    expect(riZhi.mock.calls.some((xiang) => String(xiang[1]).includes('走国内出口成功'))).toBe(true)
    expect(qingQiuMoNi.mock.calls[1][0]).toBe(`${'https://doudou.test/fetch?url='}${encodeURIComponent(微信URL)}`)
  })

  it('出口也失败时把原因带进 ti_shi', async () => {
    vi.stubEnv('WANG_YE_GUO_NEI_QI_YONG', '1')
    vi.stubEnv('WANG_YE_GUO_NEI_CHU_KOU', 模板出口)
    qingQiuMoNi.mockImplementation(async (url: unknown) => {
      if (是出口请求(url)) return 模拟响应(500, 'boom', { 'content-type': 'text/plain' })
      return 模拟响应(200, 反爬页, { 'content-type': 'text/html; charset=utf-8' })
    })
    const jieGuo = await tiQuZhengWen(微信URL)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('国内出口失败：国内出口返回 500')
  })

  it('连续失败 3 次后熔断 5 分钟，不再请求出口', async () => {
    vi.stubEnv('WANG_YE_GUO_NEI_QI_YONG', '1')
    vi.stubEnv('WANG_YE_GUO_NEI_CHU_KOU', 模板出口)
    qingQiuMoNi.mockImplementation(async (url: unknown) => {
      if (是出口请求(url)) return 模拟响应(500, 'boom', { 'content-type': 'text/plain' })
      return 模拟响应(200, 反爬页, { 'content-type': 'text/html; charset=utf-8' })
    })
    for (let ci = 0; ci < 3; ci += 1) await tiQuZhengWen(微信URL)
    expect(qingQiuMoNi.mock.calls.filter((xiang) => 是出口请求(xiang[0]))).toHaveLength(3)
    const jieGuo = await tiQuZhengWen(微信URL)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('熔断中')
    expect(qingQiuMoNi.mock.calls.filter((xiang) => 是出口请求(xiang[0]))).toHaveLength(3)
  })

  it('非微信站点永不走出口', async () => {
    vi.stubEnv('WANG_YE_GUO_NEI_QI_YONG', '1')
    vi.stubEnv('WANG_YE_GUO_NEI_CHU_KOU', 模板出口)
    qingQiuMoNi.mockImplementation(async () => 模拟响应(200, 反爬页, { 'content-type': 'text/html; charset=utf-8' }))
    const jieGuo = await tiQuZhengWen('https://example.com/post')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(qingQiuMoNi.mock.calls.filter((xiang) => 是出口请求(xiang[0]))).toHaveLength(0)
  })

  it('开关为 0 时不请求出口', async () => {
    vi.stubEnv('WANG_YE_GUO_NEI_QI_YONG', '0')
    vi.stubEnv('WANG_YE_GUO_NEI_CHU_KOU', 模板出口)
    qingQiuMoNi.mockImplementation(async () => 模拟响应(200, 反爬页, { 'content-type': 'text/html; charset=utf-8' }))
    const jieGuo = await tiQuZhengWen(微信URL)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(qingQiuMoNi.mock.calls.filter((xiang) => 是出口请求(xiang[0]))).toHaveLength(0)
  })
})

describe('国内出口（正向代理）', () => {
  it('代理模式下用 ProxyAgent 重取并判定正文', async () => {
    vi.stubEnv('WANG_YE_GUO_NEI_QI_YONG', '1')
    vi.stubEnv('WANG_YE_GUO_NEI_CHU_KOU', 'http://127.0.0.1:3128')
    qingQiuMoNi.mockImplementation(async (url: unknown, xuanXiang: { dispatcher?: unknown }) => {
      if (xuanXiang?.dispatcher instanceof ProxyAgent) return 模拟响应(200, 正文页, { 'content-type': 'text/html; charset=utf-8' })
      return 模拟响应(200, 反爬页, { 'content-type': 'text/html; charset=utf-8' })
    })
    const jieGuo = await tiQuZhengWen(微信URL)
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.ti_shi || '').toContain('国内出口')
    const chuKouDiaoYong = qingQiuMoNi.mock.calls.find((xiang) => xiang[1]?.dispatcher instanceof ProxyAgent)
    expect(String(chuKouDiaoYong?.[0])).toBe(微信URL)
  })

  it('代理模式下目标解析到内网时拒绝，不发起代理请求', async () => {
    vi.stubEnv('WANG_YE_GUO_NEI_QI_YONG', '1')
    vi.stubEnv('WANG_YE_GUO_NEI_CHU_KOU', 'http://127.0.0.1:3128')
    jieXiMoNi.mockResolvedValue([{ address: '10.0.0.5', family: 4 }])
    qingQiuMoNi.mockImplementation(async () => 模拟响应(200, 反爬页, { 'content-type': 'text/html; charset=utf-8' }))
    const jieGuo = await tiQuZhengWen(微信URL)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('解析到内网')
    expect(qingQiuMoNi.mock.calls.filter((xiang) => xiang[1]?.dispatcher instanceof ProxyAgent)).toHaveLength(0)
  })
})
