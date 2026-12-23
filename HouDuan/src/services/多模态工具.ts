import { debug日志 } from '../utils/debug日志'
import { huoQuDuoMoTaiPeiZhi, huoQuGuiJiLiuDongMiYao, huoQuTTSMiYao } from '../config/多模态配置'
import { 归一QwenYinSe, qwenYinSeZhuanGuiJiYinSe } from '../config/TTS音色配置'
import { tiQuZhengWen } from './多模态/正文提取'
import { ocrShiBieBenDi } from './多模态/图片文字识别'
import type { ASRJieGuo, OCRJieGuo, TTSJieGuo, WangYeSouSuoJieGuo, WangYeSouSuoTiaoMu, ZhuaQuJieGuo } from './多模态/类型'

export type { ASRJieGuo, OCRJieGuo, TTSJieGuo, WangYeSouSuoJieGuo, WangYeSouSuoTiaoMu, ZhuaQuJieGuo }

const RiZhiLeiXing = '多模态工具'
const ZhengChangUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

export async function zhuaQuWangYe(url: string): Promise<ZhuaQuJieGuo> {
  return await tiQuZhengWen(url)
}

export async function ocrShiBieWenJian(canShu: { ziJie: Buffer; wenJianMing: string; mime: string }): Promise<OCRJieGuo> {
  const mime = (canShu.mime || '').split(';')[0].trim().toLowerCase()
  const wenJianMing = (canShu.wenJianMing || '').toLowerCase()
  if (mime === 'application/pdf' || (!mime && wenJianMing.endsWith('.pdf'))) {
    return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: '扫描版 PDF 暂不支持识别，请改用图片格式' }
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
  return { cheng_gong: false, tiaoMu: [], ti_shi: '免费搜索无结果' }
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
  return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: zhiJie.ti_shi ?? '语音识别失败' }
}

interface TTSZhiJieJieGuo extends TTSJieGuo {
  juJue?: boolean
}

const QwenTTSZuiDaZiFu = 600
const GuiJiTTSMoXing = 'FunAudioLLM/CosyVoice2-0.5B'

export function shiWavWenJian(huanChong: Buffer): boolean {
  return (
    huanChong.length >= 44 &&
    huanChong.subarray(0, 4).toString('ascii') === 'RIFF' &&
    huanChong.subarray(8, 12).toString('ascii') === 'WAVE'
  )
}

export function jieXiWavShiChangHaoMiao(huanChong: Buffer): number | null {
  if (!shiWavWenJian(huanChong)) return null
  let pianYi = 12
  let ziJieLv = 0
  let shuJuDaXiao = 0
  while (pianYi + 8 <= huanChong.length) {
    const kuaiId = huanChong.subarray(pianYi, pianYi + 4).toString('ascii')
    const kuaiDaXiao = huanChong.readUInt32LE(pianYi + 4)
    if (kuaiId === 'fmt ' && pianYi + 24 <= huanChong.length) {
      ziJieLv = huanChong.readUInt32LE(pianYi + 16)
    } else if (kuaiId === 'data') {
      shuJuDaXiao = Math.min(kuaiDaXiao, huanChong.length - (pianYi + 8))
      break
    }
    pianYi += 8 + kuaiDaXiao + (kuaiDaXiao % 2)
  }
  if (ziJieLv <= 0 || shuJuDaXiao <= 0) return null
  return Math.max(1, Math.round((shuJuDaXiao / ziJieLv) * 1000))
}

export function 规整WavTouBu(huanChong: Buffer): Buffer {
  if (!shiWavWenJian(huanChong)) return huanChong
  let pianYi = 12
  while (pianYi + 8 <= huanChong.length) {
    const kuaiId = huanChong.subarray(pianYi, pianYi + 4).toString('ascii')
    const kuaiDaXiao = huanChong.readUInt32LE(pianYi + 4)
    if (kuaiId === 'data') {
      const shiJiShuJu = huanChong.length - (pianYi + 8)
      const riffDaXiao = huanChong.readUInt32LE(4)
      if (kuaiDaXiao === shiJiShuJu && riffDaXiao === huanChong.length - 8) return huanChong
      const xin = Buffer.from(huanChong)
      xin.writeUInt32LE(shiJiShuJu, pianYi + 4)
      xin.writeUInt32LE(xin.length - 8, 4)
      return xin
    }
    if (kuaiDaXiao <= 0 || kuaiDaXiao > huanChong.length - (pianYi + 8)) break
    pianYi += 8 + kuaiDaXiao + (kuaiDaXiao % 2)
  }
  return huanChong
}

async function heChengYuYinQwen3(canShu: { text: string; yinSeId?: string; durationMs?: number }): Promise<TTSZhiJieJieGuo> {
  const text = (canShu.text || '').trim()
  if (text === '') return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '文本为空', juJue: true }
  const duoMoTai = huoQuDuoMoTaiPeiZhi()
  const miYao = huoQuTTSMiYao().trim()
  const yinSe = 归一QwenYinSe(canShu.yinSeId)
  const moXing = duoMoTai.ttsMoXing
  if (miYao === '') {
    return {
      cheng_gong: false,
      yinPin: null,
      mime: '',
      shiChangHaoMiao: null,
      ti_shi: '语音合成未配置：缺少百炼密钥',
      laiYuan: '百炼',
      moXing,
      yinSe,
    }
  }
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), duoMoTai.ttsQingQiuChaoShiHaoMiao)
  try {
    const xiangYing = await fetch(duoMoTai.ttsDashScopeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${miYao}` },
      body: JSON.stringify({
        model: moXing,
        input: { text: text.slice(0, QwenTTSZuiDaZiFu), voice: yinSe },
      }),
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '百炼语音合成返回异常状态', {
        xiang_qing: { zhuang_tai: xiangYing.status, mo_xing: moXing, yin_se: yinSe },
      })
      return {
        cheng_gong: false,
        yinPin: null,
        mime: '',
        shiChangHaoMiao: null,
        ti_shi: `语音合成失败：百炼服务返回 ${xiangYing.status}`,
        laiYuan: '百炼',
        moXing,
        yinSe,
      }
    }
    const shuJu = (await xiangYing.json()) as {
      output?: { audio?: { url?: string; data?: string } }
      usage?: { characters?: number }
      code?: string
      message?: string
    }
    const yinPinXinXi = shuJu.output?.audio
    const url = typeof yinPinXinXi?.url === 'string' ? yinPinXinXi.url.trim() : ''
    const base64 = typeof yinPinXinXi?.data === 'string' ? yinPinXinXi.data.trim() : ''
    let huanChong: Buffer | null = null
    if (url !== '') {
      const xiaZai = await fetch(url, { signal: kongZhi.signal })
      if (!xiaZai.ok) {
        debug日志.warn(RiZhiLeiXing, '百炼语音下载失败', { xiang_qing: { zhuang_tai: xiaZai.status } })
        return {
          cheng_gong: false,
          yinPin: null,
          mime: '',
          shiChangHaoMiao: null,
          ti_shi: `语音合成失败：音频下载返回 ${xiaZai.status}`,
          laiYuan: '百炼',
          moXing,
          yinSe,
        }
      }
      huanChong = Buffer.from(await xiaZai.arrayBuffer())
    } else if (base64 !== '') {
      huanChong = Buffer.from(base64, 'base64')
    }
    if (!huanChong || huanChong.length === 0) {
      debug日志.warn(RiZhiLeiXing, '百炼语音合成返回空音频', {
        xiang_qing: { dai_ma: shuJu.code ?? '', ti_shi: String(shuJu.message ?? '').slice(0, 120) },
      })
      return {
        cheng_gong: false,
        yinPin: null,
        mime: '',
        shiChangHaoMiao: null,
        ti_shi: '语音合成失败：返回空音频',
        laiYuan: '百炼',
        moXing,
        yinSe,
      }
    }
    if (!shiWavWenJian(huanChong)) {
      debug日志.warn(RiZhiLeiXing, '百炼语音返回非 WAV 数据', { xiang_qing: { zi_jie: huanChong.length } })
      return {
        cheng_gong: false,
        yinPin: null,
        mime: '',
        shiChangHaoMiao: null,
        ti_shi: '语音合成失败：返回音频不是合法 WAV',
        laiYuan: '百炼',
        moXing,
        yinSe,
      }
    }
    const guiZhengHou = 规整WavTouBu(huanChong)
    const shiChang =
      jieXiWavShiChangHaoMiao(guiZhengHou) ??
      (typeof canShu.durationMs === 'number' && canShu.durationMs > 0 ? Math.round(canShu.durationMs) : null)
    return {
      cheng_gong: true,
      yinPin: guiZhengHou,
      mime: 'audio/wav',
      shiChangHaoMiao: shiChang,
      laiYuan: '百炼',
      moXing,
      yinSe,
      ziFuShu: typeof shuJu.usage?.characters === 'number' ? shuJu.usage.characters : undefined,
    }
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '百炼语音合成请求异常', {
      xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200), mo_xing: moXing, yin_se: yinSe },
    })
    return {
      cheng_gong: false,
      yinPin: null,
      mime: '',
      shiChangHaoMiao: null,
      ti_shi: '语音合成请求异常，请稍后重试',
      laiYuan: '百炼',
      moXing,
      yinSe,
    }
  } finally {
    clearTimeout(dingShi)
  }
}

async function heChengYuYinGuiJiLiuDong(canShu: { text: string; yinSeId?: string; durationMs?: number }): Promise<TTSZhiJieJieGuo> {
  const text = (canShu.text || '').trim()
  if (text === '') return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '文本为空', juJue: true }
  const duoMoTai = huoQuDuoMoTaiPeiZhi()
  const mianFeiKey = huoQuGuiJiLiuDongMiYao().trim()
  const mianFeiBase = duoMoTai.guiJiLiuDongJiChuUrl.trim().replace(/\/$/, '')
  if (mianFeiKey === '' || mianFeiBase === '') {
    return {
      cheng_gong: false,
      yinPin: null,
      mime: '',
      shiChangHaoMiao: null,
      ti_shi: '语音合成未配置：缺少硅基流动密钥或地址',
      laiYuan: '硅基流动',
      moXing: GuiJiTTSMoXing,
    }
  }
  const yinSe = qwenYinSeZhuanGuiJiYinSe(canShu.yinSeId)
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 90000)
  try {
    const xiangYing = await fetch(`${mianFeiBase}/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${mianFeiKey}` },
      body: JSON.stringify({
        model: GuiJiTTSMoXing,
        input: text.slice(0, 10000),
        voice: `${GuiJiTTSMoXing}:${yinSe}`,
        response_format: 'wav',
      }),
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '硅基语音合成返回异常状态', {
        xiang_qing: { zhuang_tai: xiangYing.status, yin_se: yinSe },
      })
      return {
        cheng_gong: false,
        yinPin: null,
        mime: '',
        shiChangHaoMiao: null,
        ti_shi: `语音合成失败：服务返回 ${xiangYing.status}`,
        laiYuan: '硅基流动',
        moXing: GuiJiTTSMoXing,
        yinSe,
      }
    }
    const huanChong = Buffer.from(await xiangYing.arrayBuffer())
    if (huanChong.length === 0) {
      debug日志.warn(RiZhiLeiXing, '硅基语音合成返回空音频')
      return {
        cheng_gong: false,
        yinPin: null,
        mime: '',
        shiChangHaoMiao: null,
        ti_shi: '语音合成失败：返回空音频',
        laiYuan: '硅基流动',
        moXing: GuiJiTTSMoXing,
        yinSe,
      }
    }
    const guiZhengHou = 规整WavTouBu(huanChong)
    const shiChang =
      jieXiWavShiChangHaoMiao(guiZhengHou) ??
      (typeof canShu.durationMs === 'number' && canShu.durationMs > 0 ? Math.round(canShu.durationMs) : null)
    return {
      cheng_gong: true,
      yinPin: guiZhengHou,
      mime: 'audio/wav',
      shiChangHaoMiao: shiChang,
      laiYuan: '硅基流动',
      moXing: GuiJiTTSMoXing,
      yinSe,
    }
  } catch {
    debug日志.warn(RiZhiLeiXing, '硅基语音合成请求异常')
    return {
      cheng_gong: false,
      yinPin: null,
      mime: '',
      shiChangHaoMiao: null,
      ti_shi: '语音合成请求异常，请稍后重试',
      laiYuan: '硅基流动',
      moXing: GuiJiTTSMoXing,
      yinSe,
    }
  } finally {
    clearTimeout(dingShi)
  }
}

export async function heChengYuYin(canShu: { text: string; yinSeId?: string; durationMs?: number }): Promise<TTSJieGuo> {
  const kaiShiHaoMiao = Date.now()
  const duoMoTai = huoQuDuoMoTaiPeiZhi()
  const zhuYao = duoMoTai.ttsTiGongFang
  let zhiJie: TTSZhiJieJieGuo
  if (zhuYao === 'siliconflow') {
    zhiJie = await heChengYuYinGuiJiLiuDong(canShu)
  } else {
    zhiJie = await heChengYuYinQwen3(canShu)
    if (!zhiJie.cheng_gong && !zhiJie.juJue && duoMoTai.ttsHuiTuiQiYong) {
      debug日志.warn(RiZhiLeiXing, '百炼语音合成失败，回退硅基 CosyVoice2', {
        xiang_qing: {
          yuan_yin: zhiJie.ti_shi ?? '',
          yin_se: 归一QwenYinSe(canShu.yinSeId),
        },
      })
      const huiTui = await heChengYuYinGuiJiLiuDong(canShu)
      if (huiTui.cheng_gong) {
        zhiJie = { ...huiTui, huiTui: true }
      } else {
        zhiJie = {
          ...zhiJie,
          ti_shi: `${zhiJie.ti_shi ?? '百炼语音合成失败'}；回退硅基也失败：${huiTui.ti_shi ?? '未知错误'}`,
        }
      }
    }
  }
  if (zhiJie.cheng_gong) {
    debug日志.info(RiZhiLeiXing, '语音合成成功', {
      xiang_qing: {
        lai_yuan: zhiJie.laiYuan ?? (zhuYao === 'siliconflow' ? '硅基流动' : '百炼'),
        mo_xing: zhiJie.moXing ?? '',
        yin_se: zhiJie.yinSe ?? '',
        hao_miao: Date.now() - kaiShiHaoMiao,
        zi_shu: canShu.text.length,
        zi_jie: zhiJie.yinPin?.length ?? 0,
        shi_chang_hao_miao: zhiJie.shiChangHaoMiao ?? null,
        ji_fei_zi_fu: zhiJie.ziFuShu ?? null,
        hui_tui: zhiJie.huiTui === true,
      },
    })
    return zhiJie
  }
  if (zhiJie.juJue) return zhiJie
  debug日志.warn(RiZhiLeiXing, '语音合成失败', {
    xiang_qing: {
      ti_gong_fang: zhuYao,
      mo_xing: duoMoTai.ttsMoXing,
      yin_se: 归一QwenYinSe(canShu.yinSeId),
      ti_shi: zhiJie.ti_shi ?? '语音合成失败',
      hao_miao: Date.now() - kaiShiHaoMiao,
    },
  })
  return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: zhiJie.ti_shi ?? '语音合成失败' }
}
