import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { Readable } from 'stream'

import { debug日志 } from '../../utils/debug日志'

const { qingQiuMoNi } = vi.hoisted(() => ({ qingQiuMoNi: vi.fn() }))

vi.mock('undici', async (yuanShi) => {
  const zhen = await yuanShi<typeof import('undici')>()
  return { ...zhen, request: qingQiuMoNi }
})

import {
  gouZaoAnQuanChaZhaoQi,
  jieMaZiJie,
  jieXiHTML,
  qingKongJinaZhuangTai,
  shiJinYongDiZhi,
  tiQuHTMLWenBen,
  tiQuPDF,
  tiQuZhengWen,
} from '../多模态/正文提取'
import { zhuaQuWangYe } from '../多模态工具'

const 测试资源 = resolve(__dirname, '测试资源')
const 读文本 = (ming: string): string => readFileSync(resolve(测试资源, ming), 'utf8')
const 读字节 = (ming: string): Buffer => readFileSync(resolve(测试资源, ming))

let 日志: { warn: MockInstance; error: MockInstance; info: MockInstance }

function 模拟响应(statusCode: number, wenBen: string | Buffer = '', biaoTou: Record<string, string> = {}): unknown {
  const ziJie = Buffer.isBuffer(wenBen) ? wenBen : Buffer.from(wenBen)
  return { statusCode, headers: biaoTou, body: Readable.from([ziJie]) }
}

function 模拟抓取(statusCode: number, wenBen: string | Buffer = '', contentType = 'text/html; charset=utf-8'): void {
  qingQiuMoNi.mockImplementation(async () => 模拟响应(statusCode, wenBen, { 'content-type': contentType }))
}

function 启用兜底通道(): void {
  vi.stubEnv('DEEPSEEK_OFFICIAL_API_KEY', 'ceshi-doudi-key')
  vi.stubEnv('DEEPSEEK_OFFICIAL_BASE_URL', 'https://official.test')
}

function 关闭兜底通道(): void {
  vi.stubEnv('DEEPSEEK_OFFICIAL_API_KEY', '')
  vi.stubEnv('DEEPSEEK_OFFICIAL_BASE_URL', 'https://official.test')
}

function 命中日志(piPei: string): boolean {
  return 日志.warn.mock.calls.some((xiang) => xiang[0] === '多模态工具' && String(xiang[1]).includes(piPei))
}

function 取请求头(diJi: number): Record<string, string> {
  const xuanXiang = qingQiuMoNi.mock.calls[diJi][1] as { headers?: Record<string, string> }
  return xuanXiang.headers || {}
}

beforeEach(() => {
  关闭兜底通道()
  qingQiuMoNi.mockReset()
  日志 = {
    warn: vi.spyOn(debug日志, 'warn'),
    error: vi.spyOn(debug日志, 'error'),
    info: vi.spyOn(debug日志, 'info'),
  }
})

afterEach(() => {
  qingKongJinaZhuangTai()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('编码识别', () => {
  it('GBK 页面按 meta 正确解码，乱码全部消除', () => {
    const jieGuo = jieXiHTML(读字节('GBK页面.html'), 'text/html')
    expect(jieGuo.title).toBe('老式政务网站公告')
    expect(jieGuo.neiRong).toContain('冬季安全检查')
    expect(jieGuo.neiRong).toContain('二十四小时值班制度')
    expect(jieGuo.neiRong).not.toContain('\uFFFD')
  })

  it('没有 header 和 meta 的 GBK 页面靠嗅探解码', () => {
    const wenBen = jieMaZiJie(读字节('GBK页面-无声明.html'), 'text/html')
    expect(wenBen).toContain('春季防火')
    expect(wenBen).not.toContain('\uFFFD')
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

describe('HTML 正文抽取：Readability 优先，站点规则与通用打分兜底', () => {
  it('微信公众号长文：Readability 只拿到页头，走 #js_content 站点规则', () => {
    const jieGuo = tiQuHTMLWenBen(读文本('微信长文.html'), 'https://mp.weixin.qq.com/s/abc')
    expect(jieGuo.laiYuan).toBe('站点规则')
    expect(jieGuo.neiRong.length).toBeGreaterThan(1000)
    expect(jieGuo.neiRong).toContain('很多人第一次读到这篇文章时')
    expect(jieGuo.neiRong).not.toContain('页面底部版权与推荐阅读')
    expect(jieGuo.title).toBe('为什么我们总是迟迟不肯行动')
  })

  it('没有 URL 时也能凭 #js_content 容器命中微信规则', () => {
    const jieGuo = tiQuHTMLWenBen(读文本('微信长文.html'))
    expect(jieGuo.laiYuan).toBe('站点规则')
    expect(jieGuo.neiRong).toContain('很多人第一次读到这篇文章时')
  })

  it('普通长文 Readability 直接成功，不混入导航与推荐', () => {
    const jieGuo = tiQuHTMLWenBen(读文本('长文样本.html'), 'https://example.com/post/1')
    expect(jieGuo.laiYuan).toBe('readability')
    expect(jieGuo.title).toBe('一篇普通的文章')
    expect(jieGuo.neiRong).toContain('这是通用正文的第 1 段')
    expect(jieGuo.neiRong).not.toContain('推荐一')
  })

  it('知乎回答按站点规则取 .RichText', () => {
    const jieGuo = tiQuHTMLWenBen(读文本('知乎回答.html'), 'https://www.zhihu.com/question/1')
    expect(jieGuo.neiRong).toContain('长期主义的第 1 个要点')
    expect(jieGuo.neiRong).not.toContain('关注者')
  })

  it('Readability 拿不到可见正文时退通用 Cheerio 正文块打分', () => {
    const jieGuo = tiQuHTMLWenBen(读文本('通用打分.html'), 'https://example.com/hidden')
    expect(jieGuo.laiYuan).toBe('通用打分')
    expect(jieGuo.neiRong).toContain('隐藏正文第 1 段')
  })
})

describe('PDF 抽取', () => {
  it('文字版 PDF 用 unpdf 抽出文本', async () => {
    const jieGuo = await tiQuPDF(读字节('PDF文本.pdf'))
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.neiRong).toContain('PDF extraction test 12345')
  })

  it('无文字 PDF 判定为需 OCR', async () => {
    const jieGuo = await tiQuPDF(读字节('PDF无文字.pdf'))
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('需 OCR')
  })

  it('按 Content-Type 识别 PDF 并端到端返回正文', async () => {
    模拟抓取(200, 读字节('PDF文本.pdf'), 'application/pdf')
    const jieGuo = await tiQuZhengWen('https://example.com/doc.pdf')
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.neiRong).toContain('PDF extraction test 12345')
  })

  it('PDF 被错误标成 octet-stream 时按文件头识别', async () => {
    模拟抓取(200, 读字节('PDF文本.pdf'), 'application/octet-stream')
    const jieGuo = await tiQuZhengWen('https://example.com/download?id=1')
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.neiRong).toContain('PDF extraction test 12345')
  })
})

describe('纯图页', () => {
  it('页面只有图片时明确提示需 OCR，而不是伪造正文', async () => {
    模拟抓取(200, 读文本('纯图页.html'))
    const jieGuo = await tiQuZhengWen('https://example.com/gallery')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toMatch(/图片|OCR/)
  })
})

describe('反爬验证页', () => {
  it('验证页文字不冒充正文，交后续兜底通道处理', async () => {
    模拟抓取(
      200,
      '<html><head><title>未知错误</title></head><body><div>环境异常 当前环境异常，完成验证后即可继续访问。 去验证</div></body></html>',
    )
    const jieGuo = await tiQuZhengWen('https://example.com/protected')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('反爬')
  })
})

describe('SSRF 拦截', () => {
  it.each([
    ['本机 IPv4', 'http://127.0.0.1/'],
    ['内网 10 段', 'http://10.0.0.8/'],
    ['内网 172 段', 'http://172.20.0.1/'],
    ['内网 192 段', 'http://192.168.1.1/'],
    ['云元数据', 'http://169.254.169.254/latest/meta-data/'],
    ['CGNAT', 'http://100.64.0.1/'],
    ['保留 0 段', 'http://0.0.0.0/'],
    ['IPv6 本机', 'http://[::1]/'],
    ['IPv6 链路本地', 'http://[fe80::1]/'],
    ['IPv6 唯一本地', 'http://[fd00::1]/'],
    ['IPv4 映射 IPv6', 'http://[::ffff:127.0.0.1]/'],
    ['localhost', 'http://localhost:3000/'],
    ['内网域名后缀', 'http://router.local/'],
    ['非 http 协议', 'file:///C:/Windows/win.ini'],
  ])('SSRF 拦截：%s', async (_, url) => {
    const jieGuo = await tiQuZhengWen(url)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.juJue).toBe(true)
    expect(jieGuo.ti_shi || '').toMatch(/拒绝|不合法|只允许/)
    expect(qingQiuMoNi).not.toHaveBeenCalled()
  })

  it('DNS 解析到内网时在连接层拦截（防 rebinding）', async () => {
    const chaZhao = gouZaoAnQuanChaZhaoQi(async () => [{ address: '10.0.0.1', family: 4 }])
    const jieGuo = await new Promise<{ cuoWu: Error | null; diZhi: unknown }>((jiejue) => {
      chaZhao('evil.test', {}, (cuoWu, diZhi) => jiejue({ cuoWu, diZhi }))
    })
    expect(jieGuo.cuoWu).toBeInstanceOf(Error)
    expect(jieGuo.cuoWu?.message).toContain('SSRF')
    expect(jieGuo.diZhi).toBe('')
  })

  it('DNS 同时返回公网与内网地址时整体拒绝', async () => {
    const chaZhao = gouZaoAnQuanChaZhaoQi(async () => [
      { address: '93.184.216.34', family: 4 },
      { address: '192.168.1.10', family: 4 },
    ])
    const jieGuo = await new Promise<{ cuoWu: Error | null }>((jiejue) => {
      chaZhao('mixed.test', {}, (cuoWu) => jiejue({ cuoWu }))
    })
    expect(jieGuo.cuoWu).toBeInstanceOf(Error)
    expect(jieGuo.cuoWu?.message).toContain('SSRF')
  })

  it('公网域名返回校验过的 IP，连接直接钉住该地址', async () => {
    const chaZhao = gouZaoAnQuanChaZhaoQi(async () => [
      { address: '93.184.216.34', family: 4 },
      { address: '2606:4700:4700::1111', family: 6 },
    ])
    const danGe = await new Promise<{ cuoWu: Error | null; diZhi: unknown }>((jiejue) => {
      chaZhao('example.com', {}, (cuoWu, diZhi) => jiejue({ cuoWu, diZhi }))
    })
    expect(danGe.cuoWu).toBeNull()
    expect(danGe.diZhi).toBe('93.184.216.34')
    const quanBu = await new Promise<{ cuoWu: Error | null; diZhi: unknown }>((jiejue) => {
      chaZhao('example.com', { all: true }, (cuoWu, diZhi) => jiejue({ cuoWu, diZhi }))
    })
    expect(quanBu.cuoWu).toBeNull()
    expect(Array.isArray(quanBu.diZhi)).toBe(true)
  })

  it('连接层 DNS 校验失败按拒绝处理，不送兜底', async () => {
    启用兜底通道()
    const guanFang = vi.fn()
    vi.stubGlobal('fetch', guanFang)
    qingQiuMoNi.mockRejectedValue(Object.assign(new Error('SSRF 拦截：域名解析到内网或保留地址'), { code: 'SSRF_JIN_ZHI' }))
    const jieGuo = await zhuaQuWangYe('https://evil.test/page')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('内网')
    expect(guanFang).not.toHaveBeenCalled()
  })

  it('内网地址与保留地址纯函数判定', () => {
    const jinZhi = [
      '127.0.0.1',
      '10.1.2.3',
      '172.31.0.1',
      '192.168.0.1',
      '169.254.169.254',
      '100.64.0.1',
      '0.0.0.0',
      '224.0.0.1',
      '255.255.255.255',
      '::1',
      '::',
      'fe80::1',
      'fc00::1',
      '2001:db8::1',
      '::ffff:127.0.0.1',
      '::ffff:7f00:1',
    ]
    const yunXu = ['93.184.216.34', '8.8.8.8', '2606:4700:4700::1111']
    for (const diZhi of jinZhi) expect(shiJinYongDiZhi(diZhi), diZhi).toBe(true)
    for (const diZhi of yunXu) expect(shiJinYongDiZhi(diZhi), diZhi).toBe(false)
  })
})

describe('重定向与请求头', () => {
  it('重定向每一跳都重新校验（首跳公网、次跳内网被拦）', async () => {
    qingQiuMoNi.mockImplementation(async () =>
      模拟响应(302, '', { location: 'http://127.0.0.1/secret', 'content-type': 'text/html' }),
    )
    const jieGuo = await tiQuZhengWen('https://example.com/start')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.juJue).toBe(true)
    expect(jieGuo.ti_shi).toContain('内网')
    expect(qingQiuMoNi).toHaveBeenCalledTimes(1)
  })

  it('重定向超过 5 跳返回明确失败', async () => {
    qingQiuMoNi.mockImplementation(async () => 模拟响应(302, '', { location: '/loop', 'content-type': 'text/html' }))
    const jieGuo = await tiQuZhengWen('https://example.com/loop')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi).toContain('重定向次数过多')
    expect(qingQiuMoNi).toHaveBeenCalledTimes(6)
  })

  it('默认带正常浏览器 UA 与中文 Accept-Language', async () => {
    模拟抓取(200, 读文本('长文样本.html'))
    await tiQuZhengWen('https://example.com/post/1')
    const biaoTou = 取请求头(0)
    expect(biaoTou['user-agent'] || '').toContain('Mozilla/5.0')
    expect(biaoTou['user-agent'] || '').toContain('Chrome/')
    expect(biaoTou['accept-language'] || '').toContain('zh-CN')
  })
})

describe('Jina 兜底：开关、熔断与限额', () => {
  const jinaWenBen =
    'Title: Jina 标题\n\nURL Source: https://example.com/post\n\nMarkdown Content:\nJina 正文段落。'.repeat(30)

  function 模拟双通道(zhiJieZhuangTai: number, jinaZhuangTai: number): void {
    qingQiuMoNi.mockImplementation(async (url: unknown) => {
      if (String(url).includes('r.jina.ai')) {
        return 模拟响应(jinaZhuangTai, jinaZhuangTai === 200 ? jinaWenBen : '', { 'content-type': 'text/plain' })
      }
      return 模拟响应(zhiJieZhuangTai, '', { 'content-type': 'text/html' })
    })
  }

  it('默认关闭：自建失败不调用 Jina', async () => {
    模拟双通道(500, 200)
    const jieGuo = await tiQuZhengWen('https://example.com/post')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(qingQiuMoNi).toHaveBeenCalledTimes(1)
    expect(String(qingQiuMoNi.mock.calls[0][0])).not.toContain('r.jina.ai')
  })

  it('WANG_YE_JINA_DOU_DI=1 时自建失败改走 Jina 并留痕', async () => {
    vi.stubEnv('WANG_YE_JINA_DOU_DI', '1')
    模拟双通道(500, 200)
    const jieGuo = await tiQuZhengWen('https://example.com/post')
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.ti_shi || '').toContain('Jina')
    expect(jieGuo.neiRong).toContain('Jina 正文段落')
    expect(String(qingQiuMoNi.mock.calls[1][0])).toBe('https://r.jina.ai/')
    const jinaQingQiu = qingQiuMoNi.mock.calls[1][1] as { method?: string; body?: string }
    expect(jinaQingQiu.method).toBe('POST')
    expect(JSON.parse(String(jinaQingQiu.body)).url).toBe('https://example.com/post')
    expect(命中日志('兜底通道命中：Jina Reader')).toBe(true)
  })

  it('Jina 返回 CAPTCHA 提示页按失败处理，不冒充正文', async () => {
    vi.stubEnv('WANG_YE_JINA_DOU_DI', '1')
    qingQiuMoNi.mockImplementation(async (url: unknown) => {
      if (String(url).includes('r.jina.ai')) {
        return 模拟响应(
          200,
          'Title: Weixin Official Accounts Platform\n\nURL Source: https://mp.weixin.qq.com/s/x\n\nWarning: This page maybe requiring CAPTCHA, please make sure you are authorized to access this page.\n\nMarkdown Content:\n请完成验证',
          { 'content-type': 'text/plain' },
        )
      }
      return 模拟响应(500, '', { 'content-type': 'text/html' })
    })
    const jieGuo = await tiQuZhengWen('https://mp.weixin.qq.com/s/x')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('Jina 未返回有效正文')
  })

  it('连续失败 3 次后熔断 5 分钟，不再请求 Jina', async () => {
    vi.stubEnv('WANG_YE_JINA_DOU_DI', '1')
    模拟双通道(500, 500)
    for (let ci = 0; ci < 3; ci += 1) await tiQuZhengWen('https://example.com/post')
    const jinZhiQian = qingQiuMoNi.mock.calls.filter((xiang) => String(xiang[0]).includes('r.jina.ai')).length
    expect(jinZhiQian).toBe(3)
    const jieGuo = await tiQuZhengWen('https://example.com/post')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('熔断中')
    const jinZhiHou = qingQiuMoNi.mock.calls.filter((xiang) => String(xiang[0]).includes('r.jina.ai')).length
    expect(jinZhiHou).toBe(3)
  })

  it('每分钟最多 20 次，超限直接返回限额提示', async () => {
    vi.stubEnv('WANG_YE_JINA_DOU_DI', '1')
    模拟双通道(500, 200)
    for (let ci = 0; ci < 20; ci += 1) await tiQuZhengWen('https://example.com/post')
    const jieGuo = await tiQuZhengWen('https://example.com/post')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('限额')
    expect(qingQiuMoNi.mock.calls.filter((xiang) => String(xiang[0]).includes('r.jina.ai'))).toHaveLength(20)
  })
})

describe('DeepSeek 官方兜底衔接', () => {
  it('DEEPSEEK_DOU_DI_QI_YONG=0 时直连失败也不发兜底请求', async () => {
    启用兜底通道()
    vi.stubEnv('DEEPSEEK_DOU_DI_QI_YONG', '0')
    qingQiuMoNi.mockImplementation(async () => 模拟响应(500, '', { 'content-type': 'text/html' }))
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await zhuaQuWangYe('https://example.com/page')
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('兜底已关闭')
    expect(diaoYong).not.toHaveBeenCalled()
  })

  it('自建与 Jina 都失败时走官方兜底并记 warn', async () => {
    启用兜底通道()
    qingQiuMoNi.mockImplementation(async () => 模拟响应(500, '', { 'content-type': 'text/html' }))
    const diaoYong = vi.fn(async (url: string) => {
      if (String(url).includes('official.test')) {
        return new Response(JSON.stringify({ title: '兜底标题', content: '兜底正文' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('', { status: 404 })
    })
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await zhuaQuWangYe('https://example.com/page')
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.title).toBe('兜底标题')
    expect(jieGuo.neiRong).toBe('兜底正文')
    expect(命中日志('兜底通道命中：DeepSeek 官方抓取')).toBe(true)
  })
})
