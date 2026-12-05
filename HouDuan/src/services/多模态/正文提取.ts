import { promises as dns } from 'dns'
import { debug日志 } from '../../utils/debug日志'
import type { ZhuaQuJieGuo } from './类型'

const RiZhiLeiXing = '多模态工具'
const ZhengWenShangXian = 20000
const ZhuaQuChaoShiHaoMiao = 20000
const ZhuaQuZuiDaTiaoZhuan = 5
const ZhuaQuZuiDaZiJie = 5 * 1024 * 1024
const ZhengChangUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

function shiNeiWangDiZhi(diZhi: string): boolean {
  const jing = diZhi.trim().toLowerCase()
  if (jing.startsWith('::ffff:')) return shiNeiWangDiZhi(jing.slice(7))
  const si = jing.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (si) {
    const a = Number(si[1])
    const b = Number(si[2])
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true
    if (a >= 224) return true
    return false
  }
  if (jing === '::1' || jing === '::' || jing === '0:0:0:0:0:0:0:1') return true
  if (/^f[cd][0-9a-f]{2}:/.test(jing)) return true
  if (/^fe[89ab][0-9a-f]:/.test(jing)) return true
  return false
}

async function jiaoYanZhuaQuMuBiao(url: URL): Promise<string | null> {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return '只允许 http/https 地址'
  const zhuJi = url.hostname.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (zhuJi === '') return '地址缺少主机名'
  if (zhuJi === 'localhost' || zhuJi.endsWith('.localhost') || zhuJi.endsWith('.local')) return '不允许访问本机或内网地址'
  if (shiNeiWangDiZhi(zhuJi)) return '不允许访问内网地址'
  try {
    const jieXi = await dns.lookup(zhuJi, { all: true, verbatim: true })
    if (jieXi.length === 0) return '域名解析失败'
    if (jieXi.some((xiang) => shiNeiWangDiZhi(xiang.address))) return '域名解析到内网地址'
  } catch {
    return '域名解析失败'
  }
  return null
}

function jieMaShiTi(wenBen: string): string {
  return wenBen
    .replace(/&#x([0-9a-f]+);/gi, (_, shiLiu: string) => String.fromCodePoint(parseInt(shiLiu, 16)))
    .replace(/&#(\d+);/g, (_, shu: string) => String.fromCodePoint(Number(shu)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
}

function chuZhengWen(html: string): string {
  const quKuai = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg|nav|footer|aside)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi, ' ')
  const zhengWen =
    quKuai.match(/<article(?:\s[^>]*)?>[\s\S]*?<\/article>/i)?.[0] ||
    quKuai.match(/<main(?:\s[^>]*)?>[\s\S]*?<\/main>/i)?.[0] ||
    quKuai.match(/<body(?:\s[^>]*)?>[\s\S]*?<\/body>/i)?.[0] ||
    quKuai
  return jieMaShiTi(
    zhengWen
      .replace(/<br(?:\s[^>]*)?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h[1-6]|section|article|blockquote|pre|ul|ol|dl|dd|dt|table)>/gi, '\n')
      .replace(/<\/?t[dh](?:\s[^>]*)?>/gi, ' ')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function jieXiHTML(ziJie: Buffer, contentType: string): { title: string; neiRong: string } {
  const tou = /charset=["']?\s*([\w-]+)/i.exec(contentType)?.[1]
  const qianDuan = ziJie.subarray(0, 4096).toString('latin1')
  const meta = /<meta[^>]+charset=["']?\s*([\w-]+)/i.exec(qianDuan)?.[1]
  const httpDengJia = /<meta[^>]+http-equiv=["']?\s*content-type["']?[^>]*content=["'][^"']*charset=([\w-]+)/i.exec(qianDuan)?.[1]
  const yuanBianMa = (tou || meta || httpDengJia || 'utf-8').toLowerCase()
  const bianMa = yuanBianMa === 'gb2312' || yuanBianMa === 'gbk' ? 'gb18030' : yuanBianMa
  let html = ''
  try {
    html = new TextDecoder(bianMa).decode(ziJie)
  } catch {
    html = new TextDecoder('utf-8').decode(ziJie)
  }
  if (html.includes('\uFFFD')) {
    try {
      const beiYong = new TextDecoder('gb18030').decode(ziJie)
      if (!beiYong.includes('\uFFFD')) html = beiYong
    } catch {
      // keep utf-8
    }
  }
  const title = jieMaShiTi(html.match(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/i)?.[1] || '')
    .replace(/\s+/g, ' ')
    .trim()
  const neiRong = chuZhengWen(html).slice(0, ZhengWenShangXian)
  return { title, neiRong }
}

async function duQuXiangYingZiJie(xiangYing: Response, shangXian: number): Promise<Buffer> {
  const du = xiangYing.body?.getReader()
  if (!du) return Buffer.from(await xiangYing.arrayBuffer()).subarray(0, shangXian)
  const kuai: Uint8Array[] = []
  let zong = 0
  try {
    for (;;) {
      const { done, value } = await du.read()
      if (done) break
      if (!value) continue
      kuai.push(value)
      zong += value.length
      if (zong >= shangXian) {
        await du.cancel()
        break
      }
    }
  } catch {
    // return what was received
  }
  return Buffer.concat(kuai.map((xiang) => Buffer.from(xiang))).subarray(0, shangXian)
}

export interface ZhuaQuZhiJieJieGuo extends ZhuaQuJieGuo {
  juJue?: boolean
}

export async function tiQuZhengWen(url: string): Promise<ZhuaQuZhiJieJieGuo> {
  const muBiao = (url || '').trim()
  if (muBiao === '' || muBiao.length > 8192) return { cheng_gong: false, title: '', neiRong: '', ti_shi: 'URL 不合法', juJue: true }
  let dangQian: URL
  try {
    dangQian = new URL(muBiao)
  } catch {
    return { cheng_gong: false, title: '', neiRong: '', ti_shi: 'URL 不合法', juJue: true }
  }
  const jieZhi = Date.now() + ZhuaQuChaoShiHaoMiao
  for (let tiaoZhuan = 0; tiaoZhuan <= ZhuaQuZuiDaTiaoZhuan; tiaoZhuan += 1) {
    const yuanYin = await jiaoYanZhuaQuMuBiao(dangQian)
    if (yuanYin) return { cheng_gong: false, title: '', neiRong: '', ti_shi: `抓取被拒绝：${yuanYin}`, juJue: true }
    const shengYu = jieZhi - Date.now()
    if (shengYu <= 0) return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取超时' }
    let xiangYing: Response
    try {
      xiangYing = await fetch(dangQian, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': ZhengChangUA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        },
        signal: AbortSignal.timeout(shengYu),
      })
    } catch {
      debug日志.warn(RiZhiLeiXing, '网页抓取请求失败', { xiang_qing: { zhu_ji: dangQian.hostname } })
      return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取请求失败，请检查网络或目标站点' }
    }
    if ([301, 302, 303, 307, 308].includes(xiangYing.status)) {
      const weiZhi = xiangYing.headers.get('location')
      if (!weiZhi) return { cheng_gong: false, title: '', neiRong: '', ti_shi: `抓取失败：重定向缺少目标（${xiangYing.status}）` }
      if (tiaoZhuan === ZhuaQuZuiDaTiaoZhuan) return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：重定向次数过多' }
      try {
        dangQian = new URL(weiZhi, dangQian)
      } catch {
        return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：重定向地址不合法' }
      }
      continue
    }
    if (!xiangYing.ok) {
      return { cheng_gong: false, title: '', neiRong: '', ti_shi: `抓取失败：目标返回 ${xiangYing.status}` }
    }
    const ziJie = await duQuXiangYingZiJie(xiangYing, ZhuaQuZuiDaZiJie)
    if (ziJie.length === 0) return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：目标返回空内容' }
    const contentType = xiangYing.headers.get('content-type') || ''
    if (contentType && !/text\/|application\/(xhtml|xml|json)|charset=/i.test(contentType)) {
      return { cheng_gong: false, title: '', neiRong: '', ti_shi: `抓取失败：不支持的响应类型 ${contentType.split(';')[0].slice(0, 40)}` }
    }
    const jieGuo = jieXiHTML(ziJie, contentType)
    if (jieGuo.neiRong === '') return { cheng_gong: false, title: jieGuo.title, neiRong: '', ti_shi: '抓取失败：未提取到正文' }
    return { cheng_gong: true, title: jieGuo.title, neiRong: jieGuo.neiRong }
  }
  return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：重定向次数过多' }
}
