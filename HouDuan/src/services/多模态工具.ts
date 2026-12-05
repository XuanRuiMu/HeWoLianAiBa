import { debug日志 } from '../utils/debug日志'
import { huoQuDuoMoTaiPeiZhi, huoQuGuiJiLiuDongMiYao } from '../config/多模态配置'
import { tiQuZhengWen } from './多模态/正文提取'
import { ocrShiBieBenDi } from './多模态/图片文字识别'
import { jieZhiFuDu, kongBaiHuanJue } from './多模态/OCR守卫'
import { guanFangAsr, guanFangKeYong, guanFangOcr, guanFangSouSuo, guanFangTts, guanFangZhuaQu, jiLuDouDiMingZhong } from './多模态/官方兜底'
import type { ASRJieGuo, OCRJieGuo, TTSJieGuo, WangYeSouSuoJieGuo, WangYeSouSuoTiaoMu, ZhuaQuJieGuo } from './多模态/类型'

export type { ASRJieGuo, OCRJieGuo, TTSJieGuo, WangYeSouSuoJieGuo, WangYeSouSuoTiaoMu, ZhuaQuJieGuo }

const RiZhiLeiXing = '多模态工具'
const ZhengChangUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

export async function zhuaQuWangYe(url: string): Promise<ZhuaQuJieGuo> {
  const zhiJie = await tiQuZhengWen(url)
  if (zhiJie.cheng_gong || zhiJie.juJue) return zhiJie
  if (!guanFangKeYong()) return { ...zhiJie, ti_shi: `${zhiJie.ti_shi ?? '抓取失败'}；兜底通道未配置` }
  jiLuDouDiMingZhong('抓取')
  const guanFang = await guanFangZhuaQu(url)
  if (guanFang.cheng_gong) return guanFang
  return {
    cheng_gong: false,
    title: guanFang.title || zhiJie.title,
    neiRong: '',
    ti_shi: `直连失败：${zhiJie.ti_shi ?? '未知原因'}；兜底失败：${guanFang.ti_shi ?? '未知原因'}`,
  }
}

export async function ocrShiBieWenJian(canShu: { ziJie: Buffer; wenJianMing: string; mime: string }): Promise<OCRJieGuo> {
  const mime = (canShu.mime || '').split(';')[0].trim().toLowerCase()
  const wenJianMing = (canShu.wenJianMing || '').toLowerCase()
  if (mime === 'application/pdf' || (!mime && wenJianMing.endsWith('.pdf'))) {
    if (!guanFangKeYong()) {
      return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: '扫描版 PDF 需要兜底 OCR，但兜底通道未配置' }
    }
    jiLuDouDiMingZhong('OCR（扫描版 PDF）')
    const guanFang = await guanFangOcr(canShu)
    if (!guanFang.cheng_gong) return guanFang
    if (kongBaiHuanJue(canShu.ziJie, guanFang.wenBen, guanFang.yeShu)) {
      debug日志.warn(RiZhiLeiXing, 'PDF OCR 空白页守卫拦截', { xiang_qing: { zi_shu: guanFang.wenBen.length, ye_shu: guanFang.yeShu } })
      return { cheng_gong: false, yeShu: guanFang.yeShu, wenBen: '', ti_shi: '空白页守卫：PDF 返回文本疑似编造' }
    }
    const jie = jieZhiFuDu(guanFang.wenBen)
    if (jie.beiJieZhi) debug日志.warn(RiZhiLeiXing, 'PDF OCR 复读守卫截断', { xiang_qing: { ye_shu: guanFang.yeShu } })
    return { ...guanFang, wenBen: jie.wenBen.slice(0, 20000) }
  }
  return await ocrShiBieBenDi(canShu)
}

function huoQuMianFeiSouSuoDaiLi(): string {
  return (process.env.SOU_SUO_DAI_LI || '').trim()
}

function jieXiDdgLite(html: string): Array<{ title: string; url: string; snippet: string; site_name: string; date: string }> {
  const jieGuo: Array<{ title: string; url: string; snippet: string; site_name: string; date: string }> = []
  const linkReg = /<a\s+rel="nofollow"\s+href="(?:https?:)?\/\/duckduckgo\.com\/l\/\?uddg=([^"&]+)[^"]*"[^>]*class='result-link'[^>]*>([\s\S]*?)<\/a>/gi
  let m: RegExpExecArray | null
  while ((m = linkReg.exec(html)) !== null) {
    let url = ''
    try { url = decodeURIComponent(m[1]) } catch { continue }
    const title = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    if (!/^https?:\/\//i.test(url) || !title) continue
    let snippet = ''
    const snipZhengZe = new RegExp(`<td\\s+class='result-snippet'>([\\s\\S]{0,600}?)</td>`)
    const snip = html.slice(m.index, m.index + 1200).match(snipZhengZe) || html.match(snipZhengZe)
    if (snip) snippet = snip[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    let site = ''
    try { site = new URL(url).hostname.replace(/^www\./, '') } catch { site = '' }
    const riQi = snippet.match(/(\d{4}-\d{2}-\d{2}|\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2})/)
    jieGuo.push({ title, url, snippet, site_name: site, date: riQi ? riQi[1] : '' })
  }
  return jieGuo
}

async function souSuoDdgLite(query: string, tiaoShu: number): Promise<WangYeSouSuoTiaoMu[]> {
  const daiLi = huoQuMianFeiSouSuoDaiLi()
  const url = `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 25000)
  try {
    const tou: Record<string, string> = { 'User-Agent': ZhengChangUA }
    let dispatcher: unknown
    if (daiLi) {
      const { ProxyAgent } = await import('undici')
      dispatcher = new ProxyAgent(daiLi)
    }
    const xiangYing = await fetch(url, {
      method: 'GET',
      headers: tou,
      signal: kongZhi.signal,
      ...(dispatcher ? ({ dispatcher } as Record<string, unknown>) : {}),
    } as RequestInit)
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, 'DDG 搜索返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return []
    }
    const html = await xiangYing.text()
    return jieXiDdgLite(html).slice(0, tiaoShu).map((x) => ({
      title: x.title, url: x.url, snippet: x.snippet, summary: x.snippet, content: x.snippet,
      site_name: x.site_name || null, date: x.date || null, authority: 0, rerank_score: 0,
    }))
  } catch {
    debug日志.warn(RiZhiLeiXing, 'DDG 搜索请求失败')
    return []
  } finally {
    clearTimeout(dingShi)
  }
}

async function souSuoBing(query: string, tiaoShu: number): Promise<WangYeSouSuoTiaoMu[]> {
  const url = `https://cn.bing.com/search?q=${encodeURIComponent(query)}`
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 25000)
  try {
    const xiangYing = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': ZhengChangUA },
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, 'Bing 搜索返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return []
    }
    const html = await xiangYing.text()
    const jieGuo: WangYeSouSuoTiaoMu[] = []
    const reg = /<h2><a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a><\/h2>/gi
    let m: RegExpExecArray | null
    while ((m = reg.exec(html)) !== null && jieGuo.length < tiaoShu) {
      const urlTiao = m[1].startsWith('/') ? `https://cn.bing.com${m[1]}` : m[1]
      if (!/^https?:\/\//i.test(urlTiao)) continue
      const title = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
      if (!title) continue
      let site = ''
      try { site = new URL(urlTiao).hostname.replace(/^www\./, '') } catch { site = '' }
      jieGuo.push({
        title, url: urlTiao, snippet: '', summary: '', content: '',
        site_name: site || null, date: null, authority: 0, rerank_score: 0,
      })
    }
    return jieGuo
  } catch {
    debug日志.warn(RiZhiLeiXing, 'Bing 搜索请求失败')
    return []
  } finally {
    clearTimeout(dingShi)
  }
}

function guiYiGuanFangSouSuoTiaoMu(xiang: Record<string, unknown>): WangYeSouSuoTiaoMu {
  return {
    title: String(xiang.title ?? ''),
    url: String(xiang.url ?? ''),
    snippet: String(xiang.snippet ?? ''),
    summary: String(xiang.summary ?? ''),
    content: String(xiang.content ?? ''),
    site_name: xiang.site_name == null ? null : String(xiang.site_name),
    date: xiang.date == null ? null : String(xiang.date),
    authority: Number(xiang.authority ?? 0) || 0,
    rerank_score: Number(xiang.rerank_score ?? 0) || 0,
  }
}

export async function souSuoWangYe(canShu: {
  query: string
  tiaoShu?: number
  xuYaoZhengWen?: boolean
  yuanShiWenTi?: string
}): Promise<WangYeSouSuoJieGuo> {
  const query = (canShu.query || '').trim()
  if (query === '' || query.length > 128) return { cheng_gong: false, tiaoMu: [], ti_shi: '搜索词为空或超长' }
  const gongJu = (process.env.SOU_SUO_GONG_JU || 'bing').trim().toLowerCase()
  const shiDdg = gongJu === 'ddg'
  const tiaoShu = Math.max(1, Math.min(20, canShu.tiaoShu ?? 8))
  const shouXuan = shiDdg ? souSuoDdgLite : souSuoBing
  const ciXuan = shiDdg ? souSuoBing : souSuoDdgLite
  const shouPi = await shouXuan(query, tiaoShu)
  if (shouPi.length > 0) return { cheng_gong: true, tiaoMu: shouPi }
  const beiYong = await ciXuan(query, tiaoShu)
  if (beiYong.length > 0) return { cheng_gong: true, tiaoMu: beiYong }
  if (!guanFangKeYong()) return { cheng_gong: false, tiaoMu: [], ti_shi: '免费搜索无结果，兜底通道未配置' }
  jiLuDouDiMingZhong('搜索')
  const guanFang = await guanFangSouSuo({
    query,
    tiaoShu,
    xuYaoZhengWen: canShu.xuYaoZhengWen === true,
    yuanShiWenTi: canShu.yuanShiWenTi,
  })
  const tiaoMu = guanFang.tiaoMu.map(guiYiGuanFangSouSuoTiaoMu)
  if (guanFang.cheng_gong && tiaoMu.length > 0) return { cheng_gong: true, tiaoMu }
  return { cheng_gong: false, tiaoMu: [], ti_shi: `免费搜索无结果；兜底失败：${guanFang.ti_shi ?? '无结果'}` }
}

interface ASRZhiJieJieGuo extends ASRJieGuo {
  juJue?: boolean
}

async function shiBieYuYinGuiJiLiuDong(canShu: { wavZiJie: Buffer }): Promise<ASRZhiJieJieGuo> {
  if (!canShu.wavZiJie.length) return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: '音频为空', juJue: true }
  const duoMoTai = huoQuDuoMoTaiPeiZhi()
  const mianFeiKey = huoQuGuiJiLiuDongMiYao().trim()
  const mianFeiBase = duoMoTai.guiJiLiuDongJiChuUrl.trim().replace(/\/$/, '')
  const mianFeiModel = duoMoTai.guiJiLiuDongYuYinMoXing.trim()
  if (mianFeiKey === '' || mianFeiBase === '' || mianFeiModel === '') {
    return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: '语音识别未配置：缺少硅基流动密钥、地址或模型' }
  }
  const biaoDan = new FormData()
  biaoDan.append('file', new Blob([new Uint8Array(canShu.wavZiJie)], { type: 'audio/wav' }), 'yuyin.wav')
  biaoDan.append('model', mianFeiModel)
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 120000)
  try {
    const xiangYing = await fetch(`${mianFeiBase}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${mianFeiKey}` },
      body: biaoDan,
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '语音识别返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: `语音识别失败：服务返回 ${xiangYing.status}` }
    }
    const shuJu = (await xiangYing.json()) as { text?: string; duration?: number }
    const wenBen = String(shuJu.text ?? '').trim()
    return {
      cheng_gong: true,
      wenBen,
      shiChangHaoMiao: Number(shuJu.duration ?? 0) > 0 ? Math.round(Number(shuJu.duration) * 1000) : null,
    }
  } catch {
    debug日志.warn(RiZhiLeiXing, '语音识别请求异常')
    return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: '语音识别请求异常，请稍后重试' }
  } finally {
    clearTimeout(dingShi)
  }
}

export async function shiBieYuYin(canShu: { wavZiJie: Buffer }): Promise<ASRJieGuo> {
  const kaiShiHaoMiao = Date.now()
  const zhiJie = await shiBieYuYinGuiJiLiuDong(canShu)
  if (zhiJie.cheng_gong) {
    debug日志.info(RiZhiLeiXing, '语音识别成功', {
      xiang_qing: {
        lai_yuan: '硅基流动',
        mo_xing: huoQuDuoMoTaiPeiZhi().guiJiLiuDongYuYinMoXing,
        hao_miao: Date.now() - kaiShiHaoMiao,
        zi_shu: zhiJie.wenBen.length,
      },
    })
    return zhiJie
  }
  if (zhiJie.juJue) return zhiJie
  if (!guanFangKeYong()) return { ...zhiJie, ti_shi: `${zhiJie.ti_shi ?? '语音识别失败'}；兜底通道未配置` }
  jiLuDouDiMingZhong('ASR')
  const guanFang = await guanFangAsr(canShu.wavZiJie)
  if (guanFang.cheng_gong) {
    debug日志.info(RiZhiLeiXing, '语音识别成功', {
      xiang_qing: { lai_yuan: 'deepseek-official', mo_xing: 'tools/asr', hao_miao: Date.now() - kaiShiHaoMiao, zi_shu: guanFang.wenBen.length },
    })
    return guanFang
  }
  return {
    cheng_gong: false,
    wenBen: '',
    shiChangHaoMiao: null,
    ti_shi: `免费通道失败：${zhiJie.ti_shi ?? '未知原因'}；兜底失败：${guanFang.ti_shi ?? '未知原因'}`,
  }
}

interface TTSZhiJieJieGuo extends TTSJieGuo {
  juJue?: boolean
}

async function heChengYuYinGuiJiLiuDong(canShu: { text: string; yinSeId?: string; durationMs?: number }): Promise<TTSZhiJieJieGuo> {
  const text = (canShu.text || '').trim()
  if (text === '') return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '文本为空', juJue: true }
  const duoMoTai = huoQuDuoMoTaiPeiZhi()
  const mianFeiKey = huoQuGuiJiLiuDongMiYao().trim()
  const mianFeiBase = duoMoTai.guiJiLiuDongJiChuUrl.trim().replace(/\/$/, '')
  if (mianFeiKey === '' || mianFeiBase === '') {
    return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '语音合成未配置：缺少硅基流动密钥或地址' }
  }
  const yinSe = canShu.yinSeId === 'male-qn-chenqing' || canShu.yinSeId === 'tide' ? 'benjamin' : 'anna'
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 90000)
  try {
    const xiangYing = await fetch(`${mianFeiBase}/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${mianFeiKey}` },
      body: JSON.stringify({
        model: 'FunAudioLLM/CosyVoice2-0.5B',
        input: text.slice(0, 10000),
        voice: `FunAudioLLM/CosyVoice2-0.5B:${yinSe}`,
        response_format: 'wav',
      }),
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '语音合成返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: `语音合成失败：服务返回 ${xiangYing.status}` }
    }
    const huanChong = Buffer.from(await xiangYing.arrayBuffer())
    if (huanChong.length === 0) {
      debug日志.warn(RiZhiLeiXing, '语音合成返回空音频')
      return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '语音合成失败：返回空音频' }
    }
    return {
      cheng_gong: true,
      yinPin: huanChong,
      mime: 'audio/wav',
      shiChangHaoMiao: typeof canShu.durationMs === 'number' && canShu.durationMs > 0 ? Math.round(canShu.durationMs) : null,
    }
  } catch {
    debug日志.warn(RiZhiLeiXing, '语音合成请求异常')
    return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '语音合成请求异常，请稍后重试' }
  } finally {
    clearTimeout(dingShi)
  }
}

export async function heChengYuYin(canShu: { text: string; yinSeId?: string; durationMs?: number }): Promise<TTSJieGuo> {
  const kaiShiHaoMiao = Date.now()
  const zhiJie = await heChengYuYinGuiJiLiuDong(canShu)
  if (zhiJie.cheng_gong) {
    debug日志.info(RiZhiLeiXing, '语音合成成功', {
      xiang_qing: {
        lai_yuan: '硅基流动',
        mo_xing: 'FunAudioLLM/CosyVoice2-0.5B',
        hao_miao: Date.now() - kaiShiHaoMiao,
        zi_shu: canShu.text.length,
        zi_jie: zhiJie.yinPin?.length ?? 0,
      },
    })
    return zhiJie
  }
  if (zhiJie.juJue) return zhiJie
  if (!guanFangKeYong()) return { ...zhiJie, ti_shi: `${zhiJie.ti_shi ?? '语音合成失败'}；兜底通道未配置` }
  jiLuDouDiMingZhong('TTS')
  const guanFang = await guanFangTts(canShu.text, canShu.yinSeId)
  if (guanFang.cheng_gong) {
    debug日志.info(RiZhiLeiXing, '语音合成成功', {
      xiang_qing: {
        lai_yuan: 'deepseek-official',
        mo_xing: 'tools/tts',
        hao_miao: Date.now() - kaiShiHaoMiao,
        zi_shu: canShu.text.length,
        zi_jie: guanFang.yinPin?.length ?? 0,
      },
    })
    return {
      ...guanFang,
      shiChangHaoMiao:
        typeof canShu.durationMs === 'number' && canShu.durationMs > 0 ? Math.round(canShu.durationMs) : guanFang.shiChangHaoMiao,
    }
  }
  return {
    cheng_gong: false,
    yinPin: null,
    mime: '',
    shiChangHaoMiao: null,
    ti_shi: `免费通道失败：${zhiJie.ti_shi ?? '未知原因'}；兜底失败：${guanFang.ti_shi ?? '未知原因'}`,
  }
}
