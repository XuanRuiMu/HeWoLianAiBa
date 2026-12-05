import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'

import { debug日志 } from '../../utils/debug日志'
import { douDiQiYong, guanFangAsr, guanFangOcr, guanFangSouSuo, guanFangTts, guanFangZhuaQu } from '../多模态/官方兜底'

let 日志: { info: MockInstance; warn: MockInstance }
let 请求: ReturnType<typeof vi.fn>

function 启用配置(): void {
  vi.stubEnv('DEEPSEEK_OFFICIAL_API_KEY', 'ceshi-doudi-key')
  vi.stubEnv('DEEPSEEK_OFFICIAL_BASE_URL', 'https://official.test')
}

function 命中信息日志(piPei: string): boolean {
  return 日志.info.mock.calls.some((xiang) => xiang[0] === '多模态工具' && String(xiang[1]).includes(piPei))
}

beforeEach(() => {
  vi.stubEnv('DEEPSEEK_DOU_DI_QI_YONG', '')
  启用配置()
  请求 = vi.fn()
  vi.stubGlobal('fetch', 请求)
  日志 = {
    info: vi.spyOn(debug日志, 'info'),
    warn: vi.spyOn(debug日志, 'warn'),
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('DeepSeek 兜底总开关', () => {
  it('未配置时默认开启', () => {
    expect(douDiQiYong()).toBe(true)
  })

  it('0/false/off 都算关闭', () => {
    for (const zhi of ['0', 'false', 'off', 'FALSE']) {
      vi.stubEnv('DEEPSEEK_DOU_DI_QI_YONG', zhi)
      expect(douDiQiYong()).toBe(false)
    }
  })

  it('关闭后五个入口全部短路、零请求、返回兜底已关闭并记 info', async () => {
    vi.stubEnv('DEEPSEEK_DOU_DI_QI_YONG', '0')
    const souSuo = await guanFangSouSuo({ query: '测试', tiaoShu: 3, xuYaoZhengWen: false })
    const zhuaQu = await guanFangZhuaQu('https://example.com/post')
    const ocr = await guanFangOcr({ ziJie: Buffer.from('png'), wenJianMing: 'a.png', mime: 'image/png' })
    const asr = await guanFangAsr(Buffer.from('wav'))
    const tts = await guanFangTts('你好')
    expect(请求).not.toHaveBeenCalled()
    expect(souSuo.ti_shi).toBe('兜底已关闭')
    expect(zhuaQu.ti_shi).toBe('兜底已关闭')
    expect(ocr.ti_shi).toBe('兜底已关闭')
    expect(asr.ti_shi).toBe('兜底已关闭')
    expect(tts.ti_shi).toBe('兜底已关闭')
    expect(日志.warn).not.toHaveBeenCalled()
    expect(命中信息日志('兜底已关闭')).toBe(true)
  })

  it('开启时搜索照常发请求', async () => {
    vi.stubEnv('DEEPSEEK_DOU_DI_QI_YONG', '1')
    请求.mockResolvedValue(new Response(JSON.stringify({ results: [{ title: '条目' }] }), { status: 200 }))
    const jieGuo = await guanFangSouSuo({ query: '测试', tiaoShu: 3, xuYaoZhengWen: false })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.tiaoMu).toHaveLength(1)
    expect(请求).toHaveBeenCalledTimes(1)
  })

  it('开启时抓取照常发请求', async () => {
    vi.stubEnv('DEEPSEEK_DOU_DI_QI_YONG', '1')
    请求.mockResolvedValue(new Response(JSON.stringify({ title: '兜底标题', content: '兜底正文' }), { status: 200 }))
    const jieGuo = await guanFangZhuaQu('https://example.com/post')
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.neiRong).toBe('兜底正文')
  })
})
