import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

import { debug日志 } from '../../utils/debug日志'
import { heChengYuYin, ocrShiBieWenJian, shiBieYuYin, souSuoWangYe } from '../多模态工具'

const OCR样本路径 = resolve(__dirname, '测试资源/OCR样本.png')
const 空白页路径 = resolve(__dirname, '测试资源/空白页.png')

let 日志: { warn: MockInstance; error: MockInstance; info: MockInstance }

function 模拟Bing(html: string): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })),
  )
}

function 启用本地OCR(): void {
  vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', 'sf-key')
  vi.stubEnv('GUI_JI_LIU_DONG_JI_CHU_URL', 'https://sf.test/v1')
  vi.stubEnv('YIN_PIN_LI_JIE_API_MI_YAO', 'ali-key')
  vi.stubEnv('YIN_PIN_LI_JIE_JI_CHU_URL', 'https://dashscope.test/v1')
  vi.stubEnv('OCR_GAO_ZHI_LIANG_MO_XING', '')
}

function shiJueXiangYing(wenBen: string): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content: wenBen } }] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

function 模拟两路OCR(zhu: string | number, ci: string | number): MockInstance {
  const diaoYong = vi.fn(async (url: string, _init?: RequestInit) => {
    if (String(url).includes('sf.test')) return typeof zhu === 'string' ? shiJueXiangYing(zhu) : new Response('', { status: zhu })
    if (String(url).includes('dashscope.test')) return typeof ci === 'string' ? shiJueXiangYing(ci) : new Response('', { status: ci })
    return new Response('', { status: 404 })
  })
  vi.stubGlobal('fetch', diaoYong)
  return diaoYong as unknown as MockInstance
}

function 命中日志(piPei: string): boolean {
  return 日志.warn.mock.calls.some((xiang) => xiang[0] === '多模态工具' && String(xiang[1]).includes(piPei))
}

beforeEach(() => {
  日志 = {
    warn: vi.spyOn(debug日志, 'warn'),
    error: vi.spyOn(debug日志, 'error'),
    info: vi.spyOn(debug日志, 'info'),
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('网页搜索：免费通道优先与非法配置回落', () => {
  it('SOU_SUO_GONG_JU 非法值统一退回 Bing', async () => {
    vi.stubEnv('SOU_SUO_GONG_JU', 'deepseek-已弃用')
    模拟Bing('<html><body><h2><a href="https://example.com/a">结果一</a></h2></body></html>')
    const jieGuo = await souSuoWangYe({ query: '测试搜索' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.tiaoMu[0].title).toBe('结果一')
    const url = String((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0])
    expect(url).toContain('cn.bing.com/search')
  })

  it('两个免费源都无结果时返回失败与提示，不再外发兜底请求', async () => {
    vi.stubEnv('SOU_SUO_GONG_JU', 'bing')
    const diaoYong = vi.fn<(shuRu: unknown, canShu?: unknown) => Promise<Response>>(async () => new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } }))
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await souSuoWangYe({ query: '测试搜索' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi).toContain('免费搜索无结果')
    const urlLie = diaoYong.mock.calls.map((xiang) => String(xiang[0]))
    expect(urlLie.some((url) => url.includes('tools/search'))).toBe(false)
  })
})

describe('OCR：主路、次选与交叉校验', () => {
  it('硅基主路出字，与阿里次选交叉校验后取主路', async () => {
    启用本地OCR()
    const diaoYong = 模拟两路OCR('主路文字', '主路文字')
    const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(OCR样本路径), wenJianMing: 'ocr.png', mime: 'image/png' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.wenBen).toBe('主路文字')
    expect(jieGuo.yeShu).toBe(1)
    const qingQiu = diaoYong.mock.calls[0][1] as RequestInit
    const qingQiuTi = JSON.parse(String(qingQiu.body)) as { model: string; messages: Array<{ content: Array<Record<string, unknown>> }> }
    expect(qingQiuTi.model).toBe('PaddlePaddle/PaddleOCR-VL-1.5')
    const tuPian = qingQiuTi.messages[0].content[1].image_url as { url: string }
    expect(tuPian.url).toMatch(/^data:image\/png;base64,/)
    const moXing = diaoYong.mock.calls.map((xiang) => (JSON.parse(String((xiang[1] as RequestInit).body)) as { model: string }).model)
    expect(moXing).toContain('qwen-vl-ocr')
  })

  it('两路文本差异超阈值时取主路并记 warn', async () => {
    启用本地OCR()
    模拟两路OCR('七日', '三日')
    const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(OCR样本路径), wenJianMing: 'ocr.png', mime: 'image/png' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.wenBen).toBe('七日')
    expect(命中日志('交叉校验差异超阈值')).toBe(true)
  })

  it('主路失败时采用次选出字并记 warn', async () => {
    启用本地OCR()
    模拟两路OCR(400, '次选文字')
    const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(OCR样本路径), wenJianMing: 'ocr.png', mime: 'image/png' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.wenBen).toBe('次选文字')
    expect(命中日志('主路失败，采用次选')).toBe(true)
  })

  it('次选失败时主路仍出字并记 warn', async () => {
    启用本地OCR()
    模拟两路OCR('主路文字', 400)
    const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(OCR样本路径), wenJianMing: 'ocr.png', mime: 'image/png' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.wenBen).toBe('主路文字')
    expect(命中日志('交叉校验通道不可用')).toBe(true)
  })

  it('空白页守卫拦截编造文本', async () => {
    启用本地OCR()
    模拟两路OCR('Politik '.repeat(500), 400)
    const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(空白页路径), wenJianMing: 'blank.png', mime: 'image/png' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('空白页')
    expect(命中日志('空白页守卫拦截')).toBe(true)
  })

  it('复读守卫截断重复行并记 warn', async () => {
    启用本地OCR()
    const fuDu = Array.from({ length: 10 }, () => '重复行').join('\n')
    模拟两路OCR(fuDu, fuDu)
    const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(OCR样本路径), wenJianMing: 'ocr.png', mime: 'image/png' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.wenBen.split('\n').length).toBe(5)
    expect(命中日志('复读守卫截断')).toBe(true)
  })

  it('长度比守卫超阈值时记 warn 但仍返回结果', async () => {
    启用本地OCR()
    const changWen = Array.from({ length: 20000 }, (_, i) => String.fromCharCode(0x4e00 + (i % 1000))).join('')
    模拟两路OCR(changWen, changWen)
    const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(OCR样本路径), wenJianMing: 'ocr.png', mime: 'image/png' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(命中日志('长度比守卫告警')).toBe(true)
  })

  it('图片两路都失败时不外发兜底请求', async () => {
    启用本地OCR()
    const diaoYong = 模拟两路OCR(400, 400)
    const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(OCR样本路径), wenJianMing: 'ocr.png', mime: 'image/png' })
    expect(jieGuo.cheng_gong).toBe(false)
    const urlLie = diaoYong.mock.calls.map((xiang) => String(xiang[0]))
    expect(urlLie.some((url) => url.includes('/v1/tools/ocr'))).toBe(false)
  })

  it('不支持的文件类型直接拒绝', async () => {
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await ocrShiBieWenJian({ ziJie: Buffer.from('x'), wenJianMing: 'a.txt', mime: 'text/plain' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('不支持')
    expect(diaoYong).not.toHaveBeenCalled()
  })

  it.skipIf((process.env.GUI_JI_LIU_DONG_API_MI_YAO || '').trim() === '')(
    '真实图片 OCR 出字（硅基主路）',
    async () => {
      const jieGuo = await ocrShiBieWenJian({ ziJie: readFileSync(OCR样本路径), wenJianMing: 'OCR样本.png', mime: 'image/png' })
      expect(jieGuo.cheng_gong).toBe(true)
      expect(jieGuo.wenBen).toContain('测试图片')
      expect(jieGuo.wenBen).toContain('1234567890')
      expect(jieGuo.wenBen).toContain('和我恋爱吧')
    },
    180000,
  )
})

describe('OCR：扫描版 PDF 明确不支持', () => {
  it('扫描 PDF 直接返回中文不支持提示，不外发请求', async () => {
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await ocrShiBieWenJian({ ziJie: Buffer.alloc(50000), wenJianMing: 'scan.pdf', mime: 'application/pdf' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('不支持')
    expect(diaoYong).not.toHaveBeenCalled()
  })
})

describe('ASR / TTS：免费通道为主，失败即明确失败', () => {
  it('ASR 免费通道未配置时直接失败并给出中文提示', async () => {
    vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', '')
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await shiBieYuYin({ wavZiJie: Buffer.from([1, 2, 3]) })
    expect(jieGuo.cheng_gong).toBe(false)
    expect((jieGuo.ti_shi || '').trim().length).toBeGreaterThan(0)
    expect(diaoYong).not.toHaveBeenCalled()
  })

  it('TTS 免费通道未配置时直接失败并给出中文提示', async () => {
    vi.stubEnv('TTS_TI_GONG_FANG', 'siliconflow')
    vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', '')
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await heChengYuYin({ text: '测试' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect((jieGuo.ti_shi || '').trim().length).toBeGreaterThan(0)
    expect(diaoYong).not.toHaveBeenCalled()
  })

  it('ASR 免费通道失败时不再外发兜底请求，且不泄露密钥', async () => {
    vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', 'sk-测试-密钥-123')
    vi.stubEnv('GUI_JI_LIU_DONG_JI_CHU_URL', 'https://sf.test/v1')
    vi.stubEnv('GUI_JI_LIU_DONG_YU_YIN_MO_XING', 'ceshi-asr')
    const diaoYong = vi.fn<(shuRu: unknown, canShu?: unknown) => Promise<Response>>(async () => new Response('upstream error', { status: 503 }))
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await shiBieYuYin({ wavZiJie: Buffer.from([1, 2, 3]) })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(JSON.stringify(jieGuo)).not.toContain('sk-测试-密钥-123')
    const urlLie = diaoYong.mock.calls.map((xiang) => String(xiang[0]))
    expect(urlLie.some((url) => url.includes('tools/'))).toBe(false)
  })

  it('TTS 免费通道失败时不再外发兜底请求，且不泄露密钥', async () => {
    vi.stubEnv('TTS_TI_GONG_FANG', 'siliconflow')
    vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', 'sk-测试-密钥-123')
    vi.stubEnv('GUI_JI_LIU_DONG_JI_CHU_URL', 'https://sf.test/v1')
    const diaoYong = vi.fn<(shuRu: unknown, canShu?: unknown) => Promise<Response>>(async () => new Response('upstream error', { status: 500 }))
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await heChengYuYin({ text: '测试', durationMs: 1500 })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(JSON.stringify(jieGuo)).not.toContain('sk-测试-密钥-123')
    const urlLie = diaoYong.mock.calls.map((xiang) => String(xiang[0]))
    expect(urlLie.some((url) => url.includes('tools/'))).toBe(false)
  })
})
