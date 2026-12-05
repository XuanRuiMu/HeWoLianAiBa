import { debug日志 } from '../../utils/debug日志'

const RiZhiLeiXing = '多模态工具'
const KaiGuanMing = 'DEEPSEEK_DOU_DI_QI_YONG'
const GuanBiTiShi = '兜底已关闭'
const JiChu = (): string =>
  (process.env.DEEPSEEK_OFFICIAL_BASE_URL || 'https://api.deepseek.com').trim().replace(/\/$/, '').replace(/\/v1$/, '')
const MiYao = (): string => (process.env.DEEPSEEK_OFFICIAL_API_KEY || '').trim()

export function douDiQiYong(): boolean {
  const zhi = (process.env[KaiGuanMing] || '').trim().toLowerCase()
  return !['0', 'false', 'no', 'off'].includes(zhi)
}

function jiLuGuanBi(ming: string): void {
  debug日志.info(RiZhiLeiXing, `兜底已关闭，未发起请求：${ming}`, {
    xiang_qing: { lai_yuan: 'deepseek-official', neng_li: ming, kai_guan: KaiGuanMing },
  })
}

export function guanFangKeYong(): boolean {
  return JiChu() !== '' && MiYao() !== ''
}

export function jiLuDouDiMingZhong(nengLi: string): void {
  if (!douDiQiYong()) return
  debug日志.warn(RiZhiLeiXing, `兜底通道命中：DeepSeek 官方${nengLi}`, {
    xiang_qing: { lai_yuan: 'deepseek-official', neng_li: nengLi, ding_wei: '兜底专用，非主路径' },
  })
}

export interface GuanFangSouSuoJieGuo {
  cheng_gong: boolean
  tiaoMu: Array<Record<string, unknown>>
  ti_shi?: string
}

export async function guanFangSouSuo(canShu: {
  query: string
  tiaoShu: number
  xuYaoZhengWen: boolean
  yuanShiWenTi?: string
}): Promise<GuanFangSouSuoJieGuo> {
  if (!douDiQiYong()) {
    jiLuGuanBi('搜索')
    return { cheng_gong: false, tiaoMu: [], ti_shi: GuanBiTiShi }
  }
  if (!guanFangKeYong()) return { cheng_gong: false, tiaoMu: [], ti_shi: '兜底通道未配置' }
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 30000)
  try {
    const xiangYing = await fetch(`${JiChu()}/v1/tools/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${MiYao()}` },
      body: JSON.stringify({
        query: canShu.query,
        count: canShu.tiaoShu,
        need_content: canShu.xuYaoZhengWen,
        ori_question: canShu.yuanShiWenTi ? String(canShu.yuanShiWenTi).slice(0, 128) : null,
      }),
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '兜底搜索返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return { cheng_gong: false, tiaoMu: [], ti_shi: `兜底搜索返回 ${xiangYing.status}` }
    }
    const shuJu = (await xiangYing.json()) as { results?: Array<Record<string, unknown>> }
    return { cheng_gong: true, tiaoMu: shuJu.results || [] }
  } catch {
    debug日志.warn(RiZhiLeiXing, '兜底搜索请求异常')
    return { cheng_gong: false, tiaoMu: [], ti_shi: '兜底搜索请求异常' }
  } finally {
    clearTimeout(dingShi)
  }
}

export async function guanFangZhuaQu(url: string): Promise<{ cheng_gong: boolean; title: string; neiRong: string; ti_shi?: string }> {
  if (!douDiQiYong()) {
    jiLuGuanBi('抓取')
    return { cheng_gong: false, title: '', neiRong: '', ti_shi: GuanBiTiShi }
  }
  if (!guanFangKeYong()) return { cheng_gong: false, title: '', neiRong: '', ti_shi: '兜底通道未配置' }
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 60000)
  try {
    const xiangYing = await fetch(`${JiChu()}/v1/tools/fetch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${MiYao()}` },
      body: JSON.stringify({ url }),
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '兜底抓取返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return { cheng_gong: false, title: '', neiRong: '', ti_shi: `兜底抓取返回 ${xiangYing.status}` }
    }
    const shuJu = (await xiangYing.json()) as Record<string, unknown>
    const wenBen = String(shuJu.content ?? '')
    if (wenBen.trim() === '') return { cheng_gong: false, title: String(shuJu.title ?? ''), neiRong: '', ti_shi: '兜底抓取未返回正文' }
    return { cheng_gong: true, title: String(shuJu.title ?? ''), neiRong: wenBen }
  } catch {
    debug日志.warn(RiZhiLeiXing, '兜底抓取请求异常')
    return { cheng_gong: false, title: '', neiRong: '', ti_shi: '兜底抓取请求异常' }
  } finally {
    clearTimeout(dingShi)
  }
}

export async function guanFangOcr(canShu: { ziJie: Buffer; wenJianMing: string; mime: string }): Promise<{
  cheng_gong: boolean
  yeShu: number
  wenBen: string
  ti_shi?: string
}> {
  if (!douDiQiYong()) {
    jiLuGuanBi('OCR')
    return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: GuanBiTiShi }
  }
  if (!guanFangKeYong()) return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: '兜底通道未配置' }
  const biaoDan = new FormData()
  biaoDan.append('purpose', 'text_recognition')
  biaoDan.append('file', new Blob([new Uint8Array(canShu.ziJie)], { type: canShu.mime || 'application/octet-stream' }), canShu.wenJianMing || 'file')
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 30000)
  try {
    const xiangYing = await fetch(`${JiChu()}/v1/tools/ocr`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${MiYao()}` },
      body: biaoDan,
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '兜底 OCR 返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: `兜底 OCR 返回 ${xiangYing.status}` }
    }
    const shuJu = (await xiangYing.json()) as {
      page_count?: number
      pages?: Array<{ index?: number; text?: string }>
    }
    const ye = (shuJu.pages || []).slice().sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    const wenBen = ye.map((xiang) => String(xiang.text ?? '')).join('\n\n').trim()
    if (wenBen === '') return { cheng_gong: false, yeShu: shuJu.page_count ?? 0, wenBen: '', ti_shi: '兜底 OCR 未识别到文字' }
    return { cheng_gong: true, yeShu: shuJu.page_count ?? ye.length, wenBen: wenBen.slice(0, 20000) }
  } catch {
    debug日志.warn(RiZhiLeiXing, '兜底 OCR 请求异常')
    return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: '兜底 OCR 请求异常' }
  } finally {
    clearTimeout(dingShi)
  }
}

export async function guanFangAsr(ziJie: Buffer): Promise<{ cheng_gong: boolean; wenBen: string; shiChangHaoMiao: number | null; ti_shi?: string }> {
  if (!douDiQiYong()) {
    jiLuGuanBi('ASR')
    return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: GuanBiTiShi }
  }
  if (!guanFangKeYong()) return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: '兜底通道未配置' }
  const biaoDan = new FormData()
  biaoDan.append('file', new Blob([new Uint8Array(ziJie)], { type: 'audio/wav' }), 'yuyin.wav')
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 120000)
  try {
    const xiangYing = await fetch(`${JiChu()}/v1/tools/asr`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${MiYao()}` },
      body: biaoDan,
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '兜底 ASR 返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: `兜底 ASR 返回 ${xiangYing.status}` }
    }
    const shuJu = (await xiangYing.json()) as { text?: string; duration_ms?: number }
    return {
      cheng_gong: true,
      wenBen: String(shuJu.text ?? '').trim(),
      shiChangHaoMiao: Number(shuJu.duration_ms ?? 0) || null,
    }
  } catch {
    debug日志.warn(RiZhiLeiXing, '兜底 ASR 请求异常')
    return { cheng_gong: false, wenBen: '', shiChangHaoMiao: null, ti_shi: '兜底 ASR 请求异常' }
  } finally {
    clearTimeout(dingShi)
  }
}

export async function guanFangTts(text: string, yinSeId?: string): Promise<{
  cheng_gong: boolean
  yinPin: Buffer | null
  mime: string
  shiChangHaoMiao: number | null
  ti_shi?: string
}> {
  if (!douDiQiYong()) {
    jiLuGuanBi('TTS')
    return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: GuanBiTiShi }
  }
  if (!guanFangKeYong()) return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '兜底通道未配置' }
  const voiceId = yinSeId === 'male-qn-chenqing' || yinSeId === 'tide' ? 'tide' : 'stella'
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), 180000)
  try {
    const xiangYing = await fetch(`${JiChu()}/v1/tools/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${MiYao()}` },
      body: JSON.stringify({ text: text.slice(0, 10000), voice_id: voiceId, format: 'wav', filter_markdown: true }),
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn(RiZhiLeiXing, '兜底 TTS 返回异常状态', { xiang_qing: { zhuang_tai: xiangYing.status } })
      return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: `兜底 TTS 返回 ${xiangYing.status}` }
    }
    const huanChong = Buffer.from(await xiangYing.arrayBuffer())
    if (huanChong.length === 0) return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '兜底 TTS 返回空音频' }
    return { cheng_gong: true, yinPin: huanChong, mime: 'audio/wav', shiChangHaoMiao: null }
  } catch {
    debug日志.warn(RiZhiLeiXing, '兜底 TTS 请求异常')
    return { cheng_gong: false, yinPin: null, mime: '', shiChangHaoMiao: null, ti_shi: '兜底 TTS 请求异常' }
  } finally {
    clearTimeout(dingShi)
  }
}
