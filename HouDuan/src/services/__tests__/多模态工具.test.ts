import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

import { debug日志 } from '../../utils/debug日志'
import { jieXiHTML } from '../多模态/正文提取'
import { heChengYuYin, ocrShiBieWenJian, shiBieYuYin, souSuoWangYe, zhuaQuWangYe } from '../多模态工具'

const GBK样本 = Buffer.from(
  'PCFkb2N0eXBlIGh0bWw+PGh0bWw+PGhlYWQ+PG1ldGEgY2hhcnNldD0iZ2JrIj48dGl0bGU+1tDOxLHqzOI8L3RpdGxlPjxzdHlsZT4uYXtjb2xvcjpyZWR9PC9zdHlsZT48L2hlYWQ+PGJvZHk+PG5hdj61vLq9wKy7+DwvbmF2PjxoMT7V/c7EtdrSu7bOPC9oMT48cD7E47rDo6zKwL3nIEFCQyAxMjOhozwvcD48c2NyaXB0PnZhciBzZWNyZXQ9Ir3Fsb7ArLv4Ijwvc2NyaXB0Pjxmb290ZXI+0rO9xcCsu/g8L2Zvb3Rlcj48L2JvZHk+PC9odG1sPg==',
  'base64',
)

const OCR样本路径 = resolve(__dirname, '测试资源/OCR样本.png')
const 空白页路径 = resolve(__dirname, '测试资源/空白页.png')

let 日志: { warn: MockInstance; error: MockInstance; info: MockInstance }

function 模拟Bing(html: string): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })),
  )
}

function 启用兜底通道(): void {
  vi.stubEnv('DEEPSEEK_OFFICIAL_API_KEY', 'ceshi-doudi-key')
  vi.stubEnv('DEEPSEEK_OFFICIAL_BASE_URL', 'https://official.test')
}

function 关闭兜底通道(): void {
  vi.stubEnv('DEEPSEEK_OFFICIAL_API_KEY', '')
  vi.stubEnv('DEEPSEEK_OFFICIAL_BASE_URL', 'https://official.test')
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

function 命中兜底日志(): boolean {
  return 日志.warn.mock.calls.some((xiang) => xiang[0] === '多模态工具' && String(xiang[1]).includes('兜底通道命中'))
}

function 命中日志(piPei: string): boolean {
  return 日志.warn.mock.calls.some((xiang) => xiang[0] === '多模态工具' && String(xiang[1]).includes(piPei))
}

beforeEach(() => {
  关闭兜底通道()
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

describe('网页抓取：真实地址与 SSRF 拦截', () => {
  it(
    '抓取真实可访问 URL 成功',
    async () => {
      const jieGuo = await zhuaQuWangYe('https://example.com/')
      expect(jieGuo.cheng_gong).toBe(true)
      expect(jieGuo.title.toLowerCase()).toContain('example')
      expect(jieGuo.neiRong.length).toBeGreaterThan(20)
      expect(jieGuo.neiRong.length).toBeLessThanOrEqual(20000)
    },
    30000,
  )

  it.each([
    ['本机 IPv4', 'http://127.0.0.1/'],
    ['内网 10 段', 'http://10.0.0.8/'],
    ['内网 172 段', 'http://172.20.0.1/'],
    ['内网 192 段', 'http://192.168.1.1/'],
    ['云元数据', 'http://169.254.169.254/latest/meta-data/'],
    ['localhost', 'http://localhost:3000/'],
    ['IPv6 本机', 'http://[::1]/'],
    ['内网域名后缀', 'http://router.local/'],
    ['非 http 协议', 'file:///C:/Windows/win.ini'],
  ])('SSRF 拦截：%s', async (_, url) => {
    const jieGuo = await zhuaQuWangYe(url)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toMatch(/拒绝|不合法|只允许/)
  })

  it('SSRF 拦截的地址不送兜底通道', async () => {
    启用兜底通道()
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await zhuaQuWangYe('http://169.254.169.254/latest/meta-data/')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(diaoYong).not.toHaveBeenCalled()
  })

  it('重定向每一跳都重新校验（首跳公网、次跳内网被拦）', async () => {
    const diaoYong = vi.fn(async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/secret' } }))
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await zhuaQuWangYe('http://203.0.113.1/start')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi).toContain('内网')
    expect(diaoYong).toHaveBeenCalledTimes(1)
  })

  it('重定向超过 5 跳返回明确失败', async () => {
    const diaoYong = vi.fn(async () => new Response(null, { status: 302, headers: { location: '/loop' } }))
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await zhuaQuWangYe('http://203.0.113.1/loop')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi).toContain('重定向次数过多')
    expect(diaoYong).toHaveBeenCalledTimes(6)
  })

  it('直连失败时走兜底抓取并记 warn', async () => {
    启用兜底通道()
    const diaoYong = vi.fn(async (url: string) => {
      if (String(url).includes('official.test')) {
        return new Response(JSON.stringify({ title: '兜底标题', content: '兜底正文' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('', { status: 500 })
    })
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await zhuaQuWangYe('http://203.0.113.1/page')
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.title).toBe('兜底标题')
    expect(jieGuo.neiRong).toBe('兜底正文')
    expect(diaoYong).toHaveBeenCalledTimes(2)
    expect(命中兜底日志()).toBe(true)
  })
})

describe('网页抓取：编码识别与标签剥离', () => {
  it('GBK 页面按 meta 正确解码，剥离 script/style/nav/footer', () => {
    const jieGuo = jieXiHTML(GBK样本, 'text/html')
    expect(jieGuo.title).toBe('中文标题')
    expect(jieGuo.neiRong).toContain('正文第一段')
    expect(jieGuo.neiRong).toContain('你好，世界 ABC 123。')
    expect(jieGuo.neiRong).not.toContain('导航垃圾')
    expect(jieGuo.neiRong).not.toContain('脚本垃圾')
    expect(jieGuo.neiRong).not.toContain('页脚垃圾')
  })

  it('UTF-8 页面按响应头解码并保留实体字符', () => {
    const html = '<html><head><title>标题 &amp; 名称</title></head><body><script>x()</script><main><p>第一段&nbsp;文本</p></main></body></html>'
    const jieGuo = jieXiHTML(Buffer.from(html, 'utf8'), 'text/html; charset=utf-8')
    expect(jieGuo.title).toBe('标题 & 名称')
    expect(jieGuo.neiRong).toBe('第一段 文本')
  })

  it('正文最多保留 20000 字', () => {
    const html = `<html><body><p>${'字'.repeat(25000)}</p></body></html>`
    const jieGuo = jieXiHTML(Buffer.from(html, 'utf8'), 'text/html; charset=utf-8')
    expect(jieGuo.neiRong.length).toBe(20000)
  })
})

describe('网页搜索：免费通道优先、非法配置回落与兜底', () => {
  it('SOU_SUO_GONG_JU 非法值统一退回 Bing', async () => {
    vi.stubEnv('SOU_SUO_GONG_JU', 'deepseek-已弃用')
    模拟Bing('<html><body><h2><a href="https://example.com/a">结果一</a></h2></body></html>')
    const jieGuo = await souSuoWangYe({ query: '测试搜索' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.tiaoMu[0].title).toBe('结果一')
    const url = String((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0])
    expect(url).toContain('cn.bing.com/search')
  })

  it('两个免费源都无结果时走兜底搜索并记 warn', async () => {
    vi.stubEnv('SOU_SUO_GONG_JU', 'bing')
    启用兜底通道()
    const diaoYong = vi.fn(async (url: string) => {
      if (String(url).includes('/v1/tools/search')) {
        return new Response(JSON.stringify({ results: [{ title: '兜底结果', url: 'https://example.com/b' }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('<html><body>没有结果</body></html>', { status: 200, headers: { 'content-type': 'text/html' } })
    })
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await souSuoWangYe({ query: '测试搜索' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.tiaoMu[0].title).toBe('兜底结果')
    expect(命中兜底日志()).toBe(true)
  })

  it('免费源与兜底都无结果时返回失败与提示', async () => {
    vi.stubEnv('SOU_SUO_GONG_JU', 'bing')
    启用兜底通道()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })))
    const jieGuo = await souSuoWangYe({ query: '测试搜索' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi).toContain('兜底失败')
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

  it('图片两路都失败时不走 DeepSeek 兜底', async () => {
    启用本地OCR()
    启用兜底通道()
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

describe('OCR：扫描版 PDF 走 DeepSeek 兜底', () => {
  it('扫描 PDF 走兜底出字并记 warn', async () => {
    启用兜底通道()
    const diaoYong = vi.fn(async (url: string) => {
      if (String(url).includes('/v1/tools/ocr')) {
        return new Response(JSON.stringify({ page_count: 1, pages: [{ index: 0, text: '扫描文字' }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('', { status: 404 })
    })
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await ocrShiBieWenJian({ ziJie: Buffer.alloc(50000), wenJianMing: 'scan.pdf', mime: 'application/pdf' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.wenBen).toBe('扫描文字')
    expect(命中兜底日志()).toBe(true)
  })

  it('PDF 空白页守卫拦截编造文本', async () => {
    启用兜底通道()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ page_count: 1, pages: [{ index: 0, text: 'Politik '.repeat(500) }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })),
    )
    const jieGuo = await ocrShiBieWenJian({ ziJie: Buffer.alloc(5000), wenJianMing: 'blank.pdf', mime: 'application/pdf' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('空白页')
  })
})

describe('ASR / TTS：免费通道优先与兜底语义', () => {
  it('ASR 免费通道与兜底都没配置时直接失败并给出中文提示', async () => {
    vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', '')
    关闭兜底通道()
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await shiBieYuYin({ wavZiJie: Buffer.from([1, 2, 3]) })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('兜底通道未配置')
    expect(diaoYong).not.toHaveBeenCalled()
  })

  it('TTS 免费通道与兜底都没配置时直接失败并给出中文提示', async () => {
    vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', '')
    关闭兜底通道()
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await heChengYuYin({ text: '测试' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('兜底通道未配置')
    expect(diaoYong).not.toHaveBeenCalled()
  })

  it('ASR 免费通道失败时走兜底并记 warn，不泄露密钥', async () => {
    vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', 'sk-测试-密钥-123')
    vi.stubEnv('GUI_JI_LIU_DONG_JI_CHU_URL', 'https://sf.test/v1')
    vi.stubEnv('GUI_JI_LIU_DONG_YU_YIN_MO_XING', 'ceshi-asr')
    启用兜底通道()
    const diaoYong = vi.fn(async (url: string) => {
      if (String(url).includes('/v1/tools/asr')) {
        return new Response(JSON.stringify({ text: '兜底语音', duration_ms: 1200 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('upstream error', { status: 503 })
    })
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await shiBieYuYin({ wavZiJie: Buffer.from([1, 2, 3]) })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.wenBen).toBe('兜底语音')
    expect(JSON.stringify(jieGuo)).not.toContain('sk-测试-密钥-123')
    expect(命中兜底日志()).toBe(true)
  })

  it('TTS 免费通道失败时走兜底并记 warn，不泄露密钥', async () => {
    vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', 'sk-测试-密钥-123')
    vi.stubEnv('GUI_JI_LIU_DONG_JI_CHU_URL', 'https://sf.test/v1')
    启用兜底通道()
    const diaoYong = vi.fn(async (url: string) => {
      if (String(url).includes('/v1/tools/tts')) return new Response(Buffer.from('RIFF0000WAVE'), { status: 200 })
      return new Response('upstream error', { status: 500 })
    })
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await heChengYuYin({ text: '测试', durationMs: 1500 })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.yinPin?.toString()).toBe('RIFF0000WAVE')
    expect(jieGuo.shiChangHaoMiao).toBe(1500)
    expect(JSON.stringify(jieGuo)).not.toContain('sk-测试-密钥-123')
    expect(命中兜底日志()).toBe(true)
  })
})
