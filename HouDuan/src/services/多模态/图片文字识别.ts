import { debug日志 } from '../../utils/debug日志'
import { huoQuDuoMoTaiPeiZhi, huoQuGuiJiLiuDongMiYao } from '../../config/多模态配置'
import type { OCRJieGuo } from './类型'
import { changDuBiYiChang, chaYiChaoYuZhi, jieZhiFuDu, kongBaiHuanJue, wenBenChaYiBi } from './OCR守卫'

const RiZhiLeiXing = '多模态工具'
const ZhengWenShangXian = 20000
const TuPianZuiDaZiJie = 8 * 1024 * 1024
const DanYeChaoShiHaoMiao = 15000
const ZhuLuMoXing = 'PaddlePaddle/PaddleOCR-VL-1.5'
const CiXuanMoXing = 'qwen-vl-ocr'
const CiXuanJiChuMoRen = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const OCRTiShi = '请逐字识别图片中的全部文字，按原始行顺序输出。不要翻译、不要解释、不要补充，只输出识别到的文字。'

export interface OCRZhiJieJieGuo extends OCRJieGuo {
  juJue?: boolean
}

interface ShiJueJieGuo {
  cheng_gong: boolean
  wenBen: string
  ti_shi?: string
}

function shuiMian(haoMiao: number): Promise<void> {
  return new Promise((jieChu) => setTimeout(jieChu, haoMiao))
}

async function qingQiuShiJue(
  jiChu: string,
  miYao: string,
  moXing: string,
  ziJie: Buffer,
  mime: string,
): Promise<ShiJueJieGuo> {
  let zuiHou = 'OCR 请求失败'
  for (let ci = 0; ci < 3; ci += 1) {
    if (ci > 0) await shuiMian(ci === 1 ? 1000 : 3000)
    const kongZhi = new AbortController()
    const dingShi = setTimeout(() => kongZhi.abort(), DanYeChaoShiHaoMiao)
    try {
      const xiangYing = await fetch(`${jiChu}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${miYao}` },
        body: JSON.stringify({
          model: moXing,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: OCRTiShi },
                { type: 'image_url', image_url: { url: `data:${mime};base64,${ziJie.toString('base64')}` } },
              ],
            },
          ],
          max_tokens: 4000,
          temperature: 0,
        }),
        signal: kongZhi.signal,
      })
      if (xiangYing.status === 429 || xiangYing.status >= 500) {
        zuiHou = `OCR 服务返回 ${xiangYing.status}`
        debug日志.warn(RiZhiLeiXing, 'OCR 服务返回可重试状态', { xiang_qing: { mo_xing: moXing, zhuang_tai: xiangYing.status, di_ji_ci: ci + 1 } })
        continue
      }
      if (!xiangYing.ok) {
        debug日志.warn(RiZhiLeiXing, 'OCR 服务返回异常状态', { xiang_qing: { mo_xing: moXing, zhuang_tai: xiangYing.status } })
        return { cheng_gong: false, wenBen: '', ti_shi: `OCR 服务返回 ${xiangYing.status}` }
      }
      const shuJu = (await xiangYing.json()) as {
        choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>
      }
      const neiRong = shuJu.choices?.[0]?.message?.content
      const wenBen =
        typeof neiRong === 'string'
          ? neiRong
          : Array.isArray(neiRong)
            ? neiRong.map((xiang) => (typeof xiang?.text === 'string' ? xiang.text : '')).join('')
            : ''
      const qingXi = wenBen.replace(/\r\n/g, '\n').trim()
      if (qingXi === '') return { cheng_gong: false, wenBen: '', ti_shi: 'OCR 未识别到文字' }
      return { cheng_gong: true, wenBen: qingXi }
    } catch {
      zuiHou = 'OCR 请求超时或网络异常'
      debug日志.warn(RiZhiLeiXing, 'OCR 请求异常', { xiang_qing: { mo_xing: moXing, di_ji_ci: ci + 1 } })
    } finally {
      clearTimeout(dingShi)
    }
  }
  return { cheng_gong: false, wenBen: '', ti_shi: zuiHou }
}

async function renShiZhuLu(ziJie: Buffer, mime: string): Promise<ShiJueJieGuo> {
  const duoMoTai = huoQuDuoMoTaiPeiZhi()
  const miYao = huoQuGuiJiLiuDongMiYao().trim()
  const jiChu = duoMoTai.guiJiLiuDongJiChuUrl.trim().replace(/\/$/, '')
  if (miYao === '' || jiChu === '') return { cheng_gong: false, wenBen: '', ti_shi: '硅基流动未配置' }
  return await qingQiuShiJue(jiChu, miYao, ZhuLuMoXing, ziJie, mime)
}

async function renShiCiXuan(ziJie: Buffer, mime: string): Promise<ShiJueJieGuo> {
  const miYao = (process.env.YIN_PIN_LI_JIE_API_MI_YAO || '').trim()
  const jiChu = (process.env.YIN_PIN_LI_JIE_JI_CHU_URL || CiXuanJiChuMoRen).trim().replace(/\/$/, '')
  const moXing = (process.env.OCR_GAO_ZHI_LIANG_MO_XING || '').trim() || CiXuanMoXing
  if (miYao === '' || jiChu === '') return { cheng_gong: false, wenBen: '', ti_shi: '阿里百炼未配置' }
  return await qingQiuShiJue(jiChu, miYao, moXing, ziJie, mime)
}

function shouWei(ziJie: Buffer, jieGuo: ShiJueJieGuo, laiYuan: string): ShiJueJieGuo {
  if (!jieGuo.cheng_gong) return jieGuo
  const guiFan = jieGuo.wenBen.replace(/[\s，。！？：:；;、（）()【】\[\]“”"']/g, '')
  if (/^(图片中无文字内容?|图片中没有文字|图片无文字|未识别到文字|未检测到文字|空内容|无文字|没有文字)$/.test(guiFan)) {
    return { cheng_gong: false, wenBen: '', ti_shi: 'OCR 未识别到文字' }
  }
  if (kongBaiHuanJue(ziJie, jieGuo.wenBen)) {
    debug日志.warn(RiZhiLeiXing, 'OCR 空白页守卫拦截', { xiang_qing: { lai_yuan: laiYuan, zi_shu: jieGuo.wenBen.length } })
    return { cheng_gong: false, wenBen: '', ti_shi: '空白页守卫：返回文本疑似编造' }
  }
  if (changDuBiYiChang(ziJie, jieGuo.wenBen)) {
    debug日志.warn(RiZhiLeiXing, 'OCR 长度比守卫告警', { xiang_qing: { lai_yuan: laiYuan, zi_shu: jieGuo.wenBen.length } })
  }
  const jie = jieZhiFuDu(jieGuo.wenBen)
  if (jie.beiJieZhi) {
    debug日志.warn(RiZhiLeiXing, 'OCR 复读守卫截断', { xiang_qing: { lai_yuan: laiYuan } })
  }
  if (jie.wenBen === '') return { cheng_gong: false, wenBen: '', ti_shi: 'OCR 未识别到文字' }
  return { cheng_gong: true, wenBen: jie.wenBen.slice(0, ZhengWenShangXian) }
}

export async function ocrShiBieBenDi(canShu: { ziJie: Buffer; wenJianMing: string; mime: string }): Promise<OCRZhiJieJieGuo> {
  if (!canShu.ziJie.length) return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: '文件为空', juJue: true }
  const mime = (canShu.mime || '').split(';')[0].trim().toLowerCase()
  if (!/^image\//.test(mime)) {
    return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: `不支持的文件类型：${mime || '未知'}`, juJue: true }
  }
  if (canShu.ziJie.length > TuPianZuiDaZiJie) {
    return { cheng_gong: false, yeShu: 0, wenBen: '', ti_shi: '图片过大，单张不能超过 8MB', juJue: true }
  }
  const zhu = shouWei(canShu.ziJie, await renShiZhuLu(canShu.ziJie, mime), '硅基流动')
  const ci = shouWei(canShu.ziJie, await renShiCiXuan(canShu.ziJie, mime), '阿里百炼')
  if (zhu.cheng_gong && ci.cheng_gong) {
    if (chaYiChaoYuZhi(zhu.wenBen, ci.wenBen)) {
      debug日志.warn(RiZhiLeiXing, 'OCR 交叉校验差异超阈值，取主路', {
        xiang_qing: { cha_yi_bi: Number(wenBenChaYiBi(zhu.wenBen, ci.wenBen).toFixed(3)), zhu_zi_shu: zhu.wenBen.length, ci_zi_shu: ci.wenBen.length },
      })
    }
    return { cheng_gong: true, yeShu: 1, wenBen: zhu.wenBen }
  }
  if (zhu.cheng_gong) {
    debug日志.warn(RiZhiLeiXing, 'OCR 交叉校验通道不可用，采用主路', { xiang_qing: { ci_shi: ci.ti_shi } })
    return { cheng_gong: true, yeShu: 1, wenBen: zhu.wenBen }
  }
  if (ci.cheng_gong) {
    debug日志.warn(RiZhiLeiXing, 'OCR 主路失败，采用次选', { xiang_qing: { zhu_shi: zhu.ti_shi } })
    return { cheng_gong: true, yeShu: 1, wenBen: ci.wenBen }
  }
  return {
    cheng_gong: false,
    yeShu: 0,
    wenBen: '',
    ti_shi: `OCR 失败：主路${zhu.ti_shi ?? '未知原因'}；次选${ci.ti_shi ?? '未知原因'}`,
  }
}
