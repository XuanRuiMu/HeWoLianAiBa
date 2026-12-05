import { promises as dnsPromise } from 'node:dns'
import { BlockList, isIP } from 'node:net'
import chardet from 'chardet'
import { load, type CheerioAPI } from 'cheerio'
import { Readability } from '@mozilla/readability'
import { parseHTML } from 'linkedom'
import { Agent, ProxyAgent, request, type Dispatcher } from 'undici'
import { debug日志 } from '../../utils/debug日志'
import type { ZhuaQuJieGuo } from './类型'

const RiZhiLeiXing = '多模态工具'
const ZhengWenShangXian = 20000
const ZhuaQuChaoShiHaoMiao = 20000
const ZhuaQuZuiDaTiaoZhuan = 5
const ZhuaQuZuiDaZiJie = 5 * 1024 * 1024
const ZhengWenYuZhi = 400
const ZhanDianGuiZeZuiDiZiShu = 80
const JinaMeiFenZhongShangXian = 20
const JinaLianXuShiBaiShangXian = 3
const JinaJinYongHaoMiao = 5 * 60 * 1000
const ZhengChangUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

const JinZhiIPv4: Array<[string, number]> = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
]

const JinZhiIPv6: Array<[string, number]> = [
  ['::', 96],
  ['::1', 128],
  ['64:ff9b::', 96],
  ['64:ff9b:1::', 48],
  ['100::', 64],
  ['2001::', 32],
  ['2002::', 16],
  ['2001:db8::', 32],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
]

const JinZhiWangDuan = new BlockList()
for (const [wangDuan, qianZhui] of JinZhiIPv4) JinZhiWangDuan.addSubnet(wangDuan, qianZhui, 'ipv4')
for (const [wangDuan, qianZhui] of JinZhiIPv6) JinZhiWangDuan.addSubnet(wangDuan, qianZhui, 'ipv6')

function tiQuYingSheIPv4(diZhi: string): string | null {
  const dianFen = /^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/i.exec(diZhi)
  if (dianFen) return dianFen[1]
  const shiLiu = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(diZhi)
  if (shiLiu) {
    const gao = parseInt(shiLiu[1], 16)
    const di = parseInt(shiLiu[2], 16)
    return `${gao >> 8}.${gao & 255}.${di >> 8}.${di & 255}`
  }
  return null
}

export function shiJinYongDiZhi(diZhi: string): boolean {
  const guiFan = diZhi.trim().toLowerCase()
  const jiaZu = isIP(guiFan)
  if (jiaZu === 4) return JinZhiWangDuan.check(guiFan, 'ipv4')
  if (jiaZu === 6) {
    const yingShe = tiQuYingSheIPv4(guiFan)
    if (yingShe !== null) return shiJinYongDiZhi(yingShe)
    return JinZhiWangDuan.check(guiFan, 'ipv6')
  }
  return true
}

function guiFanZhuJi(wangZhi: string): string {
  try {
    return new URL(wangZhi).hostname.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
  } catch {
    return ''
  }
}

function jiaoYanZhuaQuURL(url: URL): string | null {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return '只允许 http/https 地址'
  if (url.username !== '' || url.password !== '') return '不允许携带凭据的地址'
  const zhuJi = url.hostname.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (zhuJi === '') return '地址缺少主机名'
  if (zhuJi.includes('%')) return '不允许携带区域标识的地址'
  if (
    zhuJi === 'localhost' ||
    zhuJi.endsWith('.localhost') ||
    zhuJi.endsWith('.local') ||
    zhuJi.endsWith('.internal') ||
    zhuJi.endsWith('.home.arpa')
  ) {
    return '不允许访问本机或内网地址'
  }
  if (isIP(zhuJi) !== 0 && shiJinYongDiZhi(zhuJi)) return '不允许访问内网或保留地址'
  return null
}

type DNSJieXi = (zhuJi: string) => Promise<Array<{ address: string; family: number }>>
type ChaZhaoHuiDiao = (cuoWu: Error | null, diZhi: string | Array<{ address: string; family: number }>, jiaZu: number) => void

export function gouZaoAnQuanChaZhaoQi(
  jieXi: DNSJieXi = (zhuJi) => dnsPromise.lookup(zhuJi, { all: true, verbatim: true }),
): (zhuJi: string, xuanXiang: unknown, huiDiao: ChaZhaoHuiDiao) => void {
  return (zhuJi, xuanXiang, huiDiao) => {
    jieXi(zhuJi)
      .then((diZhiLie) => {
        if (diZhiLie.length === 0) {
          huiDiao(Object.assign(new Error('SSRF 拦截：域名解析失败'), { code: 'SSRF_JIN_ZHI' }), '', 0)
          return
        }
        if (diZhiLie.some((xiang) => shiJinYongDiZhi(xiang.address))) {
          huiDiao(Object.assign(new Error('SSRF 拦截：域名解析到内网或保留地址'), { code: 'SSRF_JIN_ZHI' }), '', 0)
          return
        }
        const yaoQiuJiaZu =
          typeof xuanXiang === 'object' && xuanXiang !== null && 'family' in xuanXiang
            ? Number((xuanXiang as { family?: number }).family || 0)
            : 0
        const keXuan = yaoQiuJiaZu === 4 || yaoQiuJiaZu === 6 ? diZhiLie.filter((xiang) => xiang.family === yaoQiuJiaZu) : diZhiLie
        if (keXuan.length === 0) {
          huiDiao(Object.assign(new Error('SSRF 拦截：域名解析失败'), { code: 'SSRF_JIN_ZHI' }), '', 0)
          return
        }
        const yaoQiuQuanBu = typeof xuanXiang === 'object' && xuanXiang !== null && (xuanXiang as { all?: boolean }).all === true
        if (yaoQiuQuanBu) {
          huiDiao(
            null,
            keXuan.map((xiang) => ({ address: xiang.address, family: xiang.family })),
            0,
          )
          return
        }
        huiDiao(null, keXuan[0].address, keXuan[0].family)
      })
      .catch((cuoWu) => {
        huiDiao(cuoWu instanceof Error ? cuoWu : new Error(String(cuoWu)), '', 0)
      })
  }
}

const AnQuanDiaoDuQi = new Agent({
  connect: {
    lookup: gouZaoAnQuanChaZhaoQi(),
    timeout: 10000,
  },
})

function shiSSRFJieZhi(cuoWu: unknown): boolean {
  if (!(cuoWu instanceof Error)) return false
  const daiMa = (cuoWu as { code?: string }).code || ''
  const yuanYin = (cuoWu as { cause?: unknown }).cause
  const wenBen = `${cuoWu.message} ${yuanYin instanceof Error ? yuanYin.message : ''}`
  return daiMa === 'SSRF_JIN_ZHI' || wenBen.includes('SSRF 拦截')
}

function guiYiBianMa(ming: string): string {
  const guiFan = ming.trim().toLowerCase().replace(/^["']|["']$/g, '')
  if (guiFan === '') return ''
  if (guiFan === 'utf8' || guiFan === 'utf-8') return 'utf-8'
  if (guiFan === 'gb2312' || guiFan === 'gbk' || guiFan === 'gb18030' || guiFan === 'x-gbk' || guiFan === 'gb_2312-80') return 'gb18030'
  if (guiFan === 'iso-8859-1' || guiFan === 'latin1' || guiFan === 'latin-1') return 'windows-1252'
  if (guiFan === 'big5' || guiFan === 'big5-hkscs') return 'big5'
  return guiFan
}

function changShiJieMa(ziJie: Buffer, bianMa: string): string | null {
  try {
    return new TextDecoder(bianMa).decode(ziJie)
  } catch {
    return null
  }
}

function shiZhenUTF8(ziJie: Buffer): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(ziJie)
  } catch {
    return null
  }
}

export function jieMaZiJie(ziJie: Buffer, contentType: string): string {
  const qianDuan = ziJie.subarray(0, 8192).toString('latin1')
  const tou = /charset\s*=\s*["']?\s*([\w-]+)/i.exec(contentType)?.[1] || ''
  const httpDengJia =
    /<meta[^>]+http-equiv\s*=\s*["']?\s*content-type["']?[^>]*content\s*=\s*["'][^"']*charset\s*=\s*([\w-]+)/i.exec(qianDuan)?.[1] || ''
  const meta = /<meta[^>]+charset\s*=\s*["']?\s*([\w-]+)/i.exec(qianDuan)?.[1] || ''
  const touLie = [tou, httpDengJia, meta].map(guiYiBianMa).filter((xiang) => xiang !== '')
  for (const bianMa of touLie) {
    const wenBen = changShiJieMa(ziJie, bianMa)
    if (wenBen !== null && !wenBen.includes('\uFFFD')) return wenBen
  }
  const utf8 = shiZhenUTF8(ziJie)
  if (utf8 !== null) return utf8
  const ceShi = guiYiBianMa(chardet.detect(ziJie.subarray(0, 65536)) || '')
  const houXuan: string[] = []
  for (const bianMa of [ceShi, 'gb18030', 'big5', 'windows-1252']) {
    if (bianMa !== '' && !houXuan.includes(bianMa) && !touLie.includes(bianMa)) houXuan.push(bianMa)
  }
  let zuiHao = ''
  let zuiShao = Number.POSITIVE_INFINITY
  for (const bianMa of houXuan) {
    const wenBen = changShiJieMa(ziJie, bianMa)
    if (wenBen === null) continue
    const luanMaShu = (wenBen.match(/\uFFFD/g) || []).length
    if (luanMaShu === 0) return wenBen
    if (luanMaShu < zuiShao) {
      zuiShao = luanMaShu
      zuiHao = wenBen
    }
  }
  const diYi = changShiJieMa(ziJie, touLie[0] || 'utf-8')
  return zuiHao !== '' ? zuiHao : diYi !== null ? diYi : zuiHao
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

function guiFanHuaWenBen(wenBen: string): string {
  return wenBen
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function jieXiShiTi(html: string): string {
  return guiFanHuaWenBen(
    jieMaShiTi(
      html
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<(script|style|noscript|template|svg|iframe)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<br(?:\s[^>]*)?>/gi, '\n')
        .replace(/<\/(p|div|li|tr|h[1-6]|section|article|blockquote|pre|ul|ol|dl|dd|dt|table|figcaption)>/gi, '\n')
        .replace(/<\/?t[dh](?:\s[^>]*)?>/gi, ' ')
        .replace(/<[^>]*>/g, ''),
    ),
  )
}

function zhengWenZiShu(wenBen: string): number {
  return wenBen.replace(/\s+/g, '').length
}

function tiQuBiaoTi(html: string): string {
  const ogQian = /<meta[^>]+property\s*=\s*["']og:title["'][^>]*content\s*=\s*["']([^"']*)["']/i.exec(html)?.[1]
  const ogHou = /<meta[^>]+content\s*=\s*["']([^"']*)["'][^>]*property\s*=\s*["']og:title["']/i.exec(html)?.[1]
  const biaoTi = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]
  return guiFanHuaWenBen(jieMaShiTi(ogQian || ogHou || biaoTi || '')).replace(/\s+/g, ' ')
}

function tiQuReadability(html: string): { title: string; wenBen: string } {
  try {
    const { document } = parseHTML(html)
    const wenDang = document as unknown as {
      querySelectorAll: (xuanZeQi: string) => ArrayLike<{ remove: () => void }>
    }
    Array.from(wenDang.querySelectorAll('style, link[rel="stylesheet"], script, noscript, template, svg, iframe')).forEach((jieDian) =>
      jieDian.remove(),
    )
    const wenZhang = new Readability(document as never, { charThreshold: 0 }).parse()
    if (!wenZhang) return { title: '', wenBen: '' }
    const wenBen = jieXiShiTi(String(wenZhang.content || wenZhang.textContent || ''))
    return { title: guiFanHuaWenBen(String(wenZhang.title || '')).replace(/\s+/g, ' '), wenBen }
  } catch {
    return { title: '', wenBen: '' }
  }
}

interface ZhanDianGuiZe {
  ming: string
  zhuJi?: RegExp
  cunZai?: string
  xuanZeQi: string[]
}

const FanPaZhiShiCi = [/环境异常/, /完成验证/, /请输入验证码/, /访问过于频繁/, /安全验证/, /人机验证/, /未知错误/, /请开启\s*JavaScript/i]

function shiFanPaYe(wenBen: string): boolean {
  if (zhengWenZiShu(wenBen) >= 300) return false
  return FanPaZhiShiCi.some((zhiShi) => zhiShi.test(wenBen))
}

const ZhanDianGuiZeBiao: ZhanDianGuiZe[] = [
  { ming: '微信公众号', zhuJi: /(^|\.)mp\.weixin\.qq\.com$/i, xuanZeQi: ['#js_content'] },
  { ming: '知乎', zhuJi: /(^|\.)zhihu\.com$/i, xuanZeQi: ['.RichText', '.Post-RichText', 'article'] },
  { ming: '豆瓣', zhuJi: /(^|\.)douban\.com$/i, xuanZeQi: ['#link-report', '.note', '.subject-content', 'article'] },
  { ming: '微信图文容器', cunZai: '#js_content', xuanZeQi: ['#js_content'] },
]

function tiQuZhanDianGuiZe($: CheerioAPI, wangZhi: string): string {
  const zhuJi = guiFanZhuJi(wangZhi)
  for (const guiZe of ZhanDianGuiZeBiao) {
    if (guiZe.zhuJi && (zhuJi === '' || !guiZe.zhuJi.test(zhuJi))) continue
    if (guiZe.cunZai && $(guiZe.cunZai).length === 0) continue
    for (const xuanZeQi of guiZe.xuanZeQi) {
      const jieDian = $(xuanZeQi).first()
      if (jieDian.length === 0) continue
      const wenBen = jieXiShiTi($.html(jieDian))
      if (zhengWenZiShu(wenBen) >= ZhanDianGuiZeZuiDiZiShu) return wenBen
    }
  }
  return ''
}

function tiQuTongYongZhengWen($: CheerioAPI): string {
  let zuiHao = ''
  let zuiGao = 0
  $('article, main, section, div').each((_, jieDian) => {
    const xuanZe = $(jieDian)
    const wenBen = guiFanHuaWenBen(xuanZe.text())
    if (zhengWenZiShu(wenBen) < 120) return
    const lianJieZiShu = xuanZe.find('a').text().length
    const lianJieMiDu = lianJieZiShu / Math.max(1, wenBen.length)
    if (lianJieMiDu > 0.5) return
    const duanLuoShu = xuanZe.find('p, li, h1, h2, h3, h4, h5, h6, blockquote, pre').length
    const fen = wenBen.length * (1 - lianJieMiDu) + Math.min(duanLuoShu, 50) * 30
    if (fen > zuiGao) {
      zuiGao = fen
      zuiHao = $.html(jieDian)
    }
  })
  return zuiHao === '' ? '' : jieXiShiTi(zuiHao)
}

export interface HTMLWenBenJieGuo {
  title: string
  neiRong: string
  laiYuan: string
  tuPianShu: number
}

export function tiQuHTMLWenBen(html: string, wangZhi = ''): HTMLWenBenJieGuo {
  const tuPianShu = (html.match(/<img\b/gi) || []).length
  const yueDu = tiQuReadability(html)
  const biaoTi = yueDu.title || tiQuBiaoTi(html)
  if (zhengWenZiShu(yueDu.wenBen) >= ZhengWenYuZhi) {
    return { title: biaoTi, neiRong: yueDu.wenBen.slice(0, ZhengWenShangXian), laiYuan: 'readability', tuPianShu }
  }
  const $ = load(html)
  $('script, style, noscript, template, svg, iframe').remove()
  const guiZe = tiQuZhanDianGuiZe($, wangZhi)
  if (zhengWenZiShu(guiZe) >= ZhanDianGuiZeZuiDiZiShu) {
    return { title: biaoTi, neiRong: guiZe.slice(0, ZhengWenShangXian), laiYuan: '站点规则', tuPianShu }
  }
  const tongYong = tiQuTongYongZhengWen($)
  if (tongYong !== '' && (zhengWenZiShu(tongYong) >= ZhengWenYuZhi || zhengWenZiShu(tongYong) > zhengWenZiShu(yueDu.wenBen))) {
    return { title: biaoTi, neiRong: tongYong.slice(0, ZhengWenShangXian), laiYuan: '通用打分', tuPianShu }
  }
  return { title: biaoTi, neiRong: yueDu.wenBen.slice(0, ZhengWenShangXian), laiYuan: 'readability', tuPianShu }
}

export function jieXiHTML(ziJie: Buffer, contentType: string, wangZhi = ''): { title: string; neiRong: string } {
  const jieGuo = tiQuHTMLWenBen(jieMaZiJie(ziJie, contentType), wangZhi)
  return { title: jieGuo.title, neiRong: jieGuo.neiRong }
}

async function duQuLiu(liu: AsyncIterable<Uint8Array>, shangXian: number): Promise<Buffer> {
  const kuai: Buffer[] = []
  let zong = 0
  for await (const kuaiZi of liu) {
    const huanChong = Buffer.isBuffer(kuaiZi) ? kuaiZi : Buffer.from(kuaiZi)
    kuai.push(huanChong)
    zong += huanChong.length
    if (zong >= shangXian) break
  }
  return Buffer.concat(kuai, zong).subarray(0, shangXian)
}

function quBiaoTou(biaoTou: Record<string, string | string[] | undefined>, ming: string): string {
  const zhi = biaoTou[ming]
  if (Array.isArray(zhi)) return zhi[0] || ''
  return zhi || ''
}

function shiPDFLeiXing(contentType: string, ziJie: Buffer): boolean {
  if (/application\/pdf/i.test(contentType)) return true
  return ziJie.subarray(0, 5).toString('latin1') === '%PDF-'
}

function yunXuLeiXing(contentType: string): boolean {
  const leiXing = contentType.split(';')[0].trim().toLowerCase()
  if (leiXing === '') return true
  if (leiXing.startsWith('text/')) return true
  if (['application/xhtml+xml', 'application/xml', 'application/json', 'application/pdf'].includes(leiXing)) return true
  return leiXing.endsWith('+xml') || leiXing.endsWith('+json')
}

export async function tiQuPDF(ziJie: Buffer): Promise<ZhuaQuZhiJieJieGuo> {
  try {
    const { extractText } = await import('unpdf')
    const jieGuo = await extractText(new Uint8Array(ziJie), { mergePages: true })
    const wenBen = guiFanHuaWenBen(String(jieGuo.text || ''))
    if (wenBen === '') return { cheng_gong: false, title: '', neiRong: '', ti_shi: 'PDF 未抽出文字：疑似扫描版，需 OCR' }
    return { cheng_gong: true, title: '', neiRong: wenBen.slice(0, ZhengWenShangXian) }
  } catch {
    return { cheng_gong: false, title: '', neiRong: '', ti_shi: 'PDF 解析失败：需 OCR 或人工处理' }
  }
}

let jinaShiJianCuo: number[] = []
let jinaLianXuShiBai = 0
let jinaJinYongZhi = 0

export function qingKongJinaZhuangTai(): void {
  jinaShiJianCuo = []
  jinaLianXuShiBai = 0
  jinaJinYongZhi = 0
}

function jinaDouDiQiYong(): boolean {
  return (process.env.WANG_YE_JINA_DOU_DI || '').trim() === '1'
}

function jinaShiBai(tiShi: string): ZhuaQuJieGuo {
  jinaLianXuShiBai += 1
  if (jinaLianXuShiBai >= JinaLianXuShiBaiShangXian) {
    jinaJinYongZhi = Date.now() + JinaJinYongHaoMiao
    jinaLianXuShiBai = 0
  }
  return { cheng_gong: false, title: '', neiRong: '', ti_shi: tiShi }
}

function jieXiJinaWenBen(wenBen: string): { title: string; neiRong: string } {
  let shengYu = wenBen.replace(/\r\n/g, '\n').trim()
  let biaoTi = ''
  const biaoTiPiPei = /^Title:\s*(.*)$/m.exec(shengYu)
  if (biaoTiPiPei) biaoTi = biaoTiPiPei[1].trim()
  const zhengWenQi = shengYu.search(/^Markdown Content:\s*$/m)
  if (zhengWenQi >= 0) shengYu = shengYu.slice(zhengWenQi + 'Markdown Content:'.length)
  shengYu = shengYu
    .replace(/^(URL Source|Final URL|Warning):\s*.*$/gm, '')
    .replace(/^Markdown Content:\s*$/gm, '')
  return { title: biaoTi, neiRong: guiFanHuaWenBen(shengYu).slice(0, ZhengWenShangXian) }
}

async function jinaTiQu(url: string): Promise<ZhuaQuJieGuo> {
  const xianZai = Date.now()
  if (xianZai < jinaJinYongZhi) return { cheng_gong: false, title: '', neiRong: '', ti_shi: 'Jina 熔断中' }
  jinaShiJianCuo = jinaShiJianCuo.filter((shiJian) => xianZai - shiJian < 60000)
  if (jinaShiJianCuo.length >= JinaMeiFenZhongShangXian) {
    return { cheng_gong: false, title: '', neiRong: '', ti_shi: 'Jina 每分钟限额已用尽' }
  }
  jinaShiJianCuo.push(xianZai)
  try {
    const xiangYing = await request('https://r.jina.ai/', {
      method: 'POST',
      dispatcher: AnQuanDiaoDuQi,
      headers: {
        'content-type': 'application/json',
        'user-agent': ZhengChangUA,
        accept: 'text/plain,text/markdown;q=0.9,*/*;q=0.5',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      body: JSON.stringify({ url }),
      headersTimeout: 30000,
      bodyTimeout: 30000,
      signal: AbortSignal.timeout(40000),
    })
    const ziJie = await duQuLiu(xiangYing.body as unknown as AsyncIterable<Uint8Array>, ZhuaQuZuiDaZiJie)
    if (xiangYing.statusCode < 200 || xiangYing.statusCode >= 300) {
      debug日志.warn(RiZhiLeiXing, 'Jina 兜底返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.statusCode } })
      return jinaShiBai(`Jina 返回 ${xiangYing.statusCode}`)
    }
    const jieGuo = jieXiJinaWenBen(ziJie.toString('utf8'))
    if (zhengWenZiShu(jieGuo.neiRong) < 50) return jinaShiBai('Jina 未返回有效正文')
    jinaLianXuShiBai = 0
    debug日志.warn(RiZhiLeiXing, '兜底通道命中：Jina Reader', {
      xiang_qing: { lai_yuan: 'jina-reader', ding_wei: '兜底专用，非主路径' },
    })
    return { cheng_gong: true, title: jieGuo.title, neiRong: jieGuo.neiRong, ti_shi: '来源：Jina Reader 兜底' }
  } catch {
    debug日志.warn(RiZhiLeiXing, 'Jina 兜底请求异常')
    return jinaShiBai('Jina 请求异常')
  }
}

const GuoNeiLianXuShiBaiShangXian = 3
const GuoNeiJinYongHaoMiao = 5 * 60 * 1000
const GuoNeiZuiDiZiShu = 100

let guoNeiLianXuShiBai = 0
let guoNeiJinYongZhi = 0
let guoNeiDaiLiHuanCun: { diZhi: string; diaoDuQi: ProxyAgent } | null = null

export function qingKongGuoNeiZhuangTai(): void {
  guoNeiLianXuShiBai = 0
  guoNeiJinYongZhi = 0
  guoNeiDaiLiHuanCun = null
}

function guoNeiChuKouDiZhi(): string {
  return (process.env.WANG_YE_GUO_NEI_CHU_KOU || '').trim()
}

function guoNeiChuKouQiYong(): boolean {
  return (process.env.WANG_YE_GUO_NEI_QI_YONG || '').trim() === '1' && guoNeiChuKouDiZhi() !== ''
}

function shiWeiXinZhuJi(zhuJi: string): boolean {
  return zhuJi.trim().toLowerCase() === 'mp.weixin.qq.com'
}

function shiMoBanChuKou(diZhi: string): boolean {
  return diZhi.includes('{url}')
}

function quDaiLiDiaoDuQi(diZhi: string): ProxyAgent {
  if (!guoNeiDaiLiHuanCun || guoNeiDaiLiHuanCun.diZhi !== diZhi) {
    guoNeiDaiLiHuanCun = { diZhi, diaoDuQi: new ProxyAgent(diZhi) }
  }
  return guoNeiDaiLiHuanCun.diaoDuQi
}

function guoNeiShiBai(tiShi: string): ZhuaQuZhiJieJieGuo {
  guoNeiLianXuShiBai += 1
  if (guoNeiLianXuShiBai >= GuoNeiLianXuShiBaiShangXian) {
    guoNeiJinYongZhi = Date.now() + GuoNeiJinYongHaoMiao
    guoNeiLianXuShiBai = 0
    debug日志.warn(RiZhiLeiXing, '国内出口连续失败，熔断 5 分钟', { xiang_qing: { ti_shi: tiShi } })
  }
  return { cheng_gong: false, title: '', neiRong: '', ti_shi: tiShi }
}

function jieXiJSONDuiXiang(wenBen: string): Record<string, unknown> | null {
  try {
    const jieGuo = JSON.parse(wenBen) as unknown
    return jieGuo !== null && typeof jieGuo === 'object' ? (jieGuo as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function jieXiChuKouWenBen(wenBen: string): { title: string; neiRong: string } {
  const jian = wenBen.replace(/^\uFEFF/, '').trim()
  if (jian.startsWith('{') || jian.startsWith('[')) {
    const shuJu = jieXiJSONDuiXiang(jian)
    if (shuJu) {
      const neiRongCeng = (shuJu.data && typeof shuJu.data === 'object' ? shuJu.data : shuJu) as Record<string, unknown>
      const zhengWen = String(neiRongCeng.content ?? neiRongCeng.markdown ?? shuJu.content ?? shuJu.markdown ?? '')
      if (zhengWen.trim() !== '') {
        return { title: String(neiRongCeng.title ?? shuJu.title ?? ''), neiRong: guiFanHuaWenBen(zhengWen) }
      }
    }
  }
  const biaoTi = /^#\s+(.+)$/m.exec(jian)?.[1]?.trim() || ''
  return { title: biaoTi, neiRong: guiFanHuaWenBen(jian) }
}

async function zhiXingGuoNeiZhuaQu(url: string): Promise<ZhuaQuZhiJieJieGuo> {
  const chuKou = guoNeiChuKouDiZhi()
  if (Date.now() < guoNeiJinYongZhi) return { cheng_gong: false, title: '', neiRong: '', ti_shi: '国内出口熔断中' }
  const moBan = shiMoBanChuKou(chuKou)
  let qingQiuURL = ''
  let diaoDuQi: Dispatcher = AnQuanDiaoDuQi
  if (moBan) {
    qingQiuURL = chuKou.split('{url}').join(encodeURIComponent(url))
  } else {
    let daiLi: URL
    try {
      daiLi = new URL(chuKou)
    } catch {
      return guoNeiShiBai('国内出口地址不合法')
    }
    if (daiLi.protocol !== 'http:' && daiLi.protocol !== 'https:') return guoNeiShiBai('国内出口地址不合法')
    const muBiao = new URL(url)
    const yanZheng = jiaoYanZhuaQuURL(muBiao)
    if (yanZheng) return { cheng_gong: false, title: '', neiRong: '', ti_shi: `抓取被拒绝：${yanZheng}`, juJue: true }
    try {
      const diZhiLie = await dnsPromise.lookup(muBiao.hostname, { all: true, verbatim: true })
      if (diZhiLie.length === 0 || diZhiLie.some((xiang) => shiJinYongDiZhi(xiang.address))) {
        return guoNeiShiBai('国内出口目标解析到内网或保留地址')
      }
    } catch {
      return guoNeiShiBai('国内出口目标解析失败')
    }
    qingQiuURL = muBiao.toString()
    diaoDuQi = quDaiLiDiaoDuQi(chuKou)
  }
  try {
    const kaiShiHaoMiao = Date.now()
    const xiangYing = await request(qingQiuURL, {
      method: 'GET',
      dispatcher: diaoDuQi,
      headers: {
        'user-agent': ZhengChangUA,
        accept: 'text/html,application/xhtml+xml,application/json,text/markdown,text/plain;q=0.9,*/*;q=0.8',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      headersTimeout: 20000,
      bodyTimeout: 20000,
      signal: AbortSignal.timeout(25000),
    })
    const ziJie = await duQuLiu(xiangYing.body as unknown as AsyncIterable<Uint8Array>, ZhuaQuZuiDaZiJie)
    if (xiangYing.statusCode < 200 || xiangYing.statusCode >= 300) {
      debug日志.warn(RiZhiLeiXing, '国内出口返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.statusCode } })
      return guoNeiShiBai(`国内出口返回 ${xiangYing.statusCode}`)
    }
    const contentType = quBiaoTou(xiangYing.headers as Record<string, string | string[] | undefined>, 'content-type')
    const jieGuo = moBan
      ? jieXiChuKouWenBen(new TextDecoder('utf-8').decode(ziJie))
      : tiQuHTMLWenBen(jieMaZiJie(ziJie, contentType), url)
    if (shiFanPaYe(jieGuo.neiRong)) return guoNeiShiBai('国内出口仍返回反爬或验证页')
    if (zhengWenZiShu(jieGuo.neiRong) < GuoNeiZuiDiZiShu) return guoNeiShiBai('国内出口未返回有效正文')
    guoNeiLianXuShiBai = 0
    debug日志.warn(RiZhiLeiXing, '走国内出口成功', {
      xiang_qing: {
        lai_yuan: moBan ? 'relay' : 'proxy',
        ding_wei: '兜底专用，非主路径',
        hao_miao: Date.now() - kaiShiHaoMiao,
        zi_shu: zhengWenZiShu(jieGuo.neiRong),
      },
    })
    return {
      cheng_gong: true,
      title: jieGuo.title,
      neiRong: jieGuo.neiRong.slice(0, ZhengWenShangXian),
      ti_shi: '来源：国内出口',
    }
  } catch {
    debug日志.warn(RiZhiLeiXing, '国内出口请求异常')
    return guoNeiShiBai('国内出口请求异常')
  }
}

function shiTiaoZhuanZhuangTai(zhuangTai: number): boolean {
  return [301, 302, 303, 307, 308].includes(zhuangTai)
}

async function zhiXingZhuaQu(chuShi: URL): Promise<ZhuaQuZhiJieJieGuo> {
  let dangQian = chuShi
  const jieZhi = Date.now() + ZhuaQuChaoShiHaoMiao
  for (let tiaoZhuan = 0; tiaoZhuan <= ZhuaQuZuiDaTiaoZhuan; tiaoZhuan += 1) {
    const yuanYin = jiaoYanZhuaQuURL(dangQian)
    if (yuanYin) return { cheng_gong: false, title: '', neiRong: '', ti_shi: `抓取被拒绝：${yuanYin}`, juJue: true }
    const shengYu = jieZhi - Date.now()
    if (shengYu <= 0) return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取超时' }
    let xiangYing: Awaited<ReturnType<typeof request>>
    try {
      xiangYing = await request(dangQian, {
        method: 'GET',
        dispatcher: AnQuanDiaoDuQi,
        headers: {
          'user-agent': ZhengChangUA,
          accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
        },
        headersTimeout: Math.min(shengYu, 15000),
        bodyTimeout: Math.min(shengYu, 15000),
        signal: AbortSignal.timeout(shengYu),
      })
    } catch (cuoWu) {
      if (shiSSRFJieZhi(cuoWu)) {
        return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取被拒绝：域名解析到内网或保留地址', juJue: true }
      }
      debug日志.warn(RiZhiLeiXing, '网页抓取请求失败', { xiang_qing: { zhu_ji: dangQian.hostname } })
      return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取请求失败，请检查网络或目标站点' }
    }
    let ziJie: Buffer
    try {
      ziJie = await duQuLiu(xiangYing.body as unknown as AsyncIterable<Uint8Array>, ZhuaQuZuiDaZiJie)
    } catch {
      ziJie = Buffer.alloc(0)
    }
    if (shiTiaoZhuanZhuangTai(xiangYing.statusCode)) {
      const weiZhi = quBiaoTou(xiangYing.headers as Record<string, string | string[] | undefined>, 'location')
      if (weiZhi === '') {
        return { cheng_gong: false, title: '', neiRong: '', ti_shi: `抓取失败：重定向缺少目标（${xiangYing.statusCode}）` }
      }
      if (tiaoZhuan === ZhuaQuZuiDaTiaoZhuan) return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：重定向次数过多' }
      try {
        dangQian = new URL(weiZhi, dangQian)
      } catch {
        return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：重定向地址不合法' }
      }
      continue
    }
    if (xiangYing.statusCode < 200 || xiangYing.statusCode >= 300) {
      return { cheng_gong: false, title: '', neiRong: '', ti_shi: `抓取失败：目标返回 ${xiangYing.statusCode}` }
    }
    if (ziJie.length === 0) return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：目标返回空内容' }
    const contentType = quBiaoTou(xiangYing.headers as Record<string, string | string[] | undefined>, 'content-type')
    if (shiPDFLeiXing(contentType, ziJie)) return await tiQuPDF(ziJie)
    if (!yunXuLeiXing(contentType)) {
      return {
        cheng_gong: false,
        title: '',
        neiRong: '',
        ti_shi: `抓取失败：不支持的响应类型 ${contentType.split(';')[0].slice(0, 40)}`,
      }
    }
    const html = jieMaZiJie(ziJie, contentType)
    const leiXing = contentType.split(';')[0].trim().toLowerCase()
    const shiHTMLWenDang =
      leiXing === 'text/html' ||
      leiXing === 'application/xhtml+xml' ||
      leiXing === 'application/xml' ||
      leiXing === 'text/xml' ||
      (leiXing === '' && /<(?:!doctype\s+html|html|body)\b/i.test(html))
    if (shiHTMLWenDang) {
      const jieGuo = tiQuHTMLWenBen(html, dangQian.toString())
      if (shiFanPaYe(jieGuo.neiRong)) {
        return { cheng_gong: false, title: jieGuo.title, neiRong: '', ti_shi: '抓取失败：目标站点返回反爬或验证页，需换通道' }
      }
      if (zhengWenZiShu(jieGuo.neiRong) < 20) {
        if (jieGuo.tuPianShu > 0) {
          return { cheng_gong: false, title: jieGuo.title, neiRong: '', ti_shi: '抓取失败：页面主要为图片，未提取到有效文字，需 OCR 或视觉模型' }
        }
        return { cheng_gong: false, title: jieGuo.title, neiRong: '', ti_shi: '抓取失败：未提取到正文' }
      }
      return { cheng_gong: true, title: jieGuo.title, neiRong: jieGuo.neiRong }
    }
    const wenBen = leiXing === 'text/plain' ? guiFanHuaWenBen(html) : jieXiShiTi(html)
    if (wenBen === '') return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：未提取到正文' }
    return { cheng_gong: true, title: tiQuBiaoTi(html), neiRong: wenBen.slice(0, ZhengWenShangXian) }
  }
  return { cheng_gong: false, title: '', neiRong: '', ti_shi: '抓取失败：重定向次数过多' }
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
  const zhiJie = await zhiXingZhuaQu(dangQian)
  if (zhiJie.cheng_gong || zhiJie.juJue) return zhiJie
  const guoNei =
    guoNeiChuKouQiYong() && shiWeiXinZhuJi(dangQian.hostname) ? await zhiXingGuoNeiZhuaQu(dangQian.toString()) : null
  if (guoNei?.cheng_gong) {
    return { ...guoNei, ti_shi: `自建直连失败（${zhiJie.ti_shi || '未知原因'}），已用国内出口获取` }
  }
  const guoNeiTiShi = guoNei ? `；国内出口失败：${guoNei.ti_shi || '未知原因'}` : ''
  if (!jinaDouDiQiYong()) {
    if (guoNei === null) return zhiJie
    return { cheng_gong: false, title: zhiJie.title, neiRong: '', ti_shi: `${zhiJie.ti_shi || '抓取失败'}${guoNeiTiShi}` }
  }
  const jina = await jinaTiQu(dangQian.toString())
  if (jina.cheng_gong) return { ...jina, ti_shi: `自建提取失败（${zhiJie.ti_shi || '未知原因'}），已用 Jina Reader 兜底` }
  return {
    cheng_gong: false,
    title: jina.title || zhiJie.title,
    neiRong: '',
    ti_shi: `${zhiJie.ti_shi || '抓取失败'}${guoNeiTiShi}；Jina 兜底失败：${jina.ti_shi || '未知原因'}`,
  }
}
