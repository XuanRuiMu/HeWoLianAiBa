import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { HaoGanDuPeiZhi } from './好感度配置'

function duQu(ming: string, moRen: string = ''): string {
  const wenJianLuJing = process.env[`${ming}_FILE`]
  if (wenJianLuJing) {
    try {
      return fs.readFileSync(wenJianLuJing, 'utf8').trim() || moRen
    } catch {
    }
  }
  const zhi = process.env[ming]
  return zhi === undefined ? moRen : zhi
}

function duQuBuEr(ming: string, moRen: boolean): boolean {
  const zhi = (process.env[ming] || '').trim().toLowerCase()
  if (zhi === '') return moRen
  return zhi === '1' || zhi === 'true' || zhi === 'yes' || zhi === 'on'
}

function duQuZhengShu(ming: string, moRen: number, zuiXiao: number, zuiDa: number): number {
  const yuan = parseInt(duQu(ming, ''), 10)
  if (!Number.isFinite(yuan)) return moRen
  return Math.max(zuiXiao, Math.min(zuiDa, yuan))
}

export type TTSGongYingShang = 'dashscope' | 'siliconflow'

const MoRenTTSDashScopeUrl = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation'

function duQuTTSGongYingShang(): TTSGongYingShang {
  const zhi = duQu('TTS_TI_GONG_FANG', 'dashscope').trim().toLowerCase()
  if (
    zhi === 'siliconflow' ||
    zhi === 'guiji' ||
    zhi === 'guijiliudong' ||
    zhi === '硅基' ||
    zhi === '硅基流动'
  ) {
    return 'siliconflow'
  }
  return 'dashscope'
}

export type ShiPinShengChengFangShi = 'wan' | 'guiji'

function duQuShiPinFangShi(): ShiPinShengChengFangShi {
  const zhi = duQu('SHI_PIN_SHENG_CHENG_FANG_SHI', 'wan').trim().toLowerCase()
  if (zhi === 'guiji' || zhi === 'siliconflow' || zhi === 'guijiliudong') return 'guiji'
  return 'wan'
}

function duQuWanFenBianLv(): string {
  const zhi = duQu('WAN_SHI_PIN_FEN_BIAN_LV', '480P').trim().toUpperCase()
  if (zhi === '480P' || zhi === '720P' || zhi === '1080P') return zhi
  return '480P'
}

const MoRenHuoShanShengTuUrl = 'https://ark.cn-beijing.volces.com/api/v3'

interface ShengTuGongYingShang {
  jiChuUrl: string
  moXing: string
  miYao: string
}

function huoQuShengTuGongYingShang(): ShengTuGongYingShang {
  const huoShanMiYao = duQu('HUO_SHAN_FANG_ZHOU_API_MI_YAO', '').trim()
  const huoShanMoXing = duQu('HUO_SHAN_FANG_ZHOU_SHENG_TU_MO_XING', '').trim()
  if (huoShanMiYao !== '' && huoShanMoXing !== '') {
    return {
      jiChuUrl: duQu('HUO_SHAN_FANG_ZHOU_JI_CHU_URL', MoRenHuoShanShengTuUrl).trim() || MoRenHuoShanShengTuUrl,
      moXing: huoShanMoXing,
      miYao: huoShanMiYao,
    }
  }
  return {
    jiChuUrl: duQu('TU_XIANG_SHENG_CHENG_JI_CHU_URL', 'https://api.siliconflow.cn/v1'),
    moXing: duQu('TU_XIANG_SHENG_CHENG_MO_XING', ''),
    miYao: duQu('TU_XIANG_SHENG_CHENG_API_MI_YAO', ''),
  }
}

interface DuoMoTaiPeiZhi {
  yuYinLiJieQiYong: boolean
  guiJiLiuDongJiChuUrl: string
  guiJiLiuDongYuYinMoXing: string
  ttsTiGongFang: TTSGongYingShang
  ttsMoXing: string
  ttsHuiTuiQiYong: boolean
  ttsDashScopeUrl: string
  ttsQingQiuChaoShiHaoMiao: number
  音频理解启用: boolean
  音频理解基础地址: string
  音频理解模型: string
  音频理解最大字节: number
  shiPinLiJieQiYong: boolean
  tuXiangShengChengQiYong: boolean
  tuXiangShengChengJiChuUrl: string
  tuXiangShengChengMoXing: string
  shiPinShengChengQiYong: boolean
  shiPinShengChengJiChuUrl: string
  shiPinShengChengMoXing: string
  shiPinShengChengFangShi: ShiPinShengChengFangShi
  wanShiPinQiYong: boolean
  wanShiPinJiChuUrl: string
  wanShiPinMoXing: string
  wanShiPinFenBianLv: string
  wanShiPinZuiDaMiao: number
  wanShiPinMoRenMiao: number
  wanShiPinLunXunJianGeHaoMiao: number
  wanShiPinZongChaoShiHaoMiao: number
  shiPinMeiRiShangXian: number
  meiRiShengChengShangXian: number
  qingQiuChaoShiHaoMiao: number
  shengTuChaoShiHaoMiao: number
  shengTuMoRenChiCun: string
  shengTuQuanJuBingFa: number
  shengTuCanKaoTuZuiDaZiJie: number
  shengTuTiShiCiZuiDaZiFu: number
  shiPinTiShiCiZuiDaZiFu: number
  zhuDongShengTuZuiDiZongFen: number
  zhuDongShengTuGaiLv: number
  zhuDongShengTuRiShangXian: number
  zhuDongShengShiPinGaiLv: number
  zhuDongShengShiPinRiShangXian: number
  zhuDongShengShiPinZuiDiZongFen: number
}

export function huoQuDuoMoTaiPeiZhi(): DuoMoTaiPeiZhi {
  const wanShiPinZuiDaMiao = duQuZhengShu('WAN_SHI_PIN_ZUI_DA_MIAO', 6, 2, 6)
  const wanShiPinMoRenMiao = Math.min(
    wanShiPinZuiDaMiao,
    duQuZhengShu('WAN_SHI_PIN_MO_REN_MIAO', 5, 2, 6),
  )
  const zhuDongShengTuZuiDiZongFen = duQuZhengShu(
    'ZHU_DONG_SHENG_TU_ZUI_DI_ZONG_FEN',
    HaoGanDuPeiZhi.jieDuan.aiMei.xiaXian,
    0,
    1000,
  )
  const shengTu = huoQuShengTuGongYingShang()
  return {
    yuYinLiJieQiYong: duQuBuEr('YU_YIN_LI_JIE_QI_YONG', false),
    guiJiLiuDongJiChuUrl: duQu('GUI_JI_LIU_DONG_JI_CHU_URL', 'https://api.siliconflow.cn/v1'),
    guiJiLiuDongYuYinMoXing: duQu('GUI_JI_LIU_DONG_YU_YIN_MO_XING', ''),
    ttsTiGongFang: duQuTTSGongYingShang(),
    ttsMoXing: duQu('TTS_MO_XING', 'qwen3-tts-flash').trim() || 'qwen3-tts-flash',
    ttsHuiTuiQiYong: duQuBuEr('TTS_HUI_TUI_QI_YONG', true),
    ttsDashScopeUrl: duQu('TTS_DASH_SCOPE_URL', MoRenTTSDashScopeUrl).trim() || MoRenTTSDashScopeUrl,
    ttsQingQiuChaoShiHaoMiao: duQuZhengShu('TTS_QING_QIU_CHAO_SHI_HAO_MIAO', 60000, 5000, 180000),
    音频理解启用: duQuBuEr('YIN_PIN_LI_JIE_QI_YONG', false),
    音频理解基础地址: duQu('YIN_PIN_LI_JIE_JI_CHU_URL', ''),
    音频理解模型: duQu('YIN_PIN_LI_JIE_MO_XING', ''),
    音频理解最大字节: duQuZhengShu('YIN_PIN_LI_JIE_ZUI_DA_ZI_JIE', 10485760, 1024, 10485760),
    shiPinLiJieQiYong: duQuBuEr('SHI_PIN_LI_JIE_QI_YONG', false),
    tuXiangShengChengQiYong: duQuBuEr('TU_XIANG_SHENG_CHENG_QI_YONG', true),
    tuXiangShengChengJiChuUrl: shengTu.jiChuUrl,
    tuXiangShengChengMoXing: shengTu.moXing,
    shiPinShengChengQiYong: duQuBuEr('SHI_PIN_SHENG_CHENG_QI_YONG', false),
    shiPinShengChengJiChuUrl: duQu('SHI_PIN_SHENG_CHENG_JI_CHU_URL', 'https://api.siliconflow.cn/v1'),
    shiPinShengChengMoXing: duQu('SHI_PIN_SHENG_CHENG_MO_XING', ''),
    shiPinShengChengFangShi: duQuShiPinFangShi(),
    wanShiPinQiYong: duQuBuEr('WAN_SHI_PIN_QI_YONG', true),
    wanShiPinJiChuUrl: duQu('WAN_SHI_PIN_JI_CHU_URL', 'https://dashscope.aliyuncs.com/api/v1'),
    wanShiPinMoXing: duQu('WAN_SHI_PIN_MO_XING', 'wan3.0-video'),
    wanShiPinFenBianLv: duQuWanFenBianLv(),
    wanShiPinZuiDaMiao,
    wanShiPinMoRenMiao,
    wanShiPinLunXunJianGeHaoMiao: duQuZhengShu('WAN_SHI_PIN_LUN_XUN_JIAN_GE_HAO_MIAO', 6000, 5000, 10000),
    wanShiPinZongChaoShiHaoMiao: duQuZhengShu('WAN_SHI_PIN_ZONG_CHAO_SHI_HAO_MIAO', 300000, 30000, 600000),
    shiPinMeiRiShangXian: duQuZhengShu('SHI_PIN_MEI_RI_SHANG_XIAN', 3, 0, 100),
    meiRiShengChengShangXian: duQuZhengShu('MEI_RI_SHENG_CHENG_SHANG_XIAN', 10, 0, 1000),
    qingQiuChaoShiHaoMiao: duQuZhengShu('DUO_MO_TAI_QING_QIU_CHAO_SHI_HAO_MIAO', 8000, 1000, 60000),
    shengTuChaoShiHaoMiao: duQuZhengShu('SHENG_TU_CHAO_SHI_HAO_MIAO', 60000, 1000, 120000),
    shengTuMoRenChiCun: duQu('SHENG_TU_MO_REN_CHI_CUN', '1536x1536').trim() || '1536x1536',
    shengTuQuanJuBingFa: duQuZhengShu('SHENG_TU_QUAN_JU_BING_FA', 2, 1, 10),
    shengTuCanKaoTuZuiDaZiJie: duQuZhengShu(
      'SHENG_TU_CAN_KAO_TU_ZUI_DA_ZI_JIE',
      20 * 1024 * 1024,
      1024,
      30 * 1024 * 1024,
    ),
    shengTuTiShiCiZuiDaZiFu: duQuZhengShu('SHENG_TU_TI_SHI_CI_ZUI_DA_ZI_FU', 200, 10, 500),
    shiPinTiShiCiZuiDaZiFu: duQuZhengShu('SHI_PIN_TI_SHI_CI_ZUI_DA_ZI_FU', 200, 10, 500),
    zhuDongShengTuZuiDiZongFen,
    zhuDongShengTuGaiLv: Math.max(0, Math.min(1, Number(duQu('ZHU_DONG_SHENG_TU_GAI_LV', '0.08')) || 0)),
    zhuDongShengTuRiShangXian: duQuZhengShu('ZHU_DONG_SHENG_TU_RI_SHANG_XIAN', 3, 0, 100),
    zhuDongShengShiPinGaiLv: Math.max(0, Math.min(1, Number(duQu('ZHU_DONG_SHENG_SHI_PIN_GAI_LV', '0')) || 0)),
    zhuDongShengShiPinRiShangXian: duQuZhengShu('ZHU_DONG_SHENG_SHI_PIN_RI_SHANG_XIAN', 1, 0, 10),
    zhuDongShengShiPinZuiDiZongFen: duQuZhengShu(
      'ZHU_DONG_SHENG_SHI_PIN_ZUI_DI_ZONG_FEN',
      zhuDongShengTuZuiDiZongFen,
      0,
      1000,
    ),
  }
}

export function huoQuGuiJiLiuDongMiYao(): string {
  return duQu('GUI_JI_LIU_DONG_API_MI_YAO', '')
}

export function huoQuYinPinLiJieMiYao(): string {
  return duQu('YIN_PIN_LI_JIE_API_MI_YAO', '')
}

export function huoQuTTSMiYao(): string {
  const zhuanYong = duQu('TTS_API_MI_YAO', '').trim()
  if (zhuanYong !== '') return zhuanYong
  return huoQuYinPinLiJieMiYao()
}

export function huoQuTuXiangShengChengMiYao(): string {
  return huoQuShengTuGongYingShang().miYao
}

export function huoQuShiPinShengChengMiYao(): string {
  return duQu('SHI_PIN_SHENG_CHENG_API_MI_YAO', '')
}

export function huoQuWanShiPinMiYao(): string {
  return duQu('WAN_SHI_PIN_API_MI_YAO', '') || duQu('YIN_PIN_LI_JIE_API_MI_YAO', '')
}

interface DuoMoTaiQianDuanShiTu {
  yuYinLiJieQiYong: boolean
  shiPinLiJieQiYong: boolean
  tuXiangShengChengQiYong: boolean
  shiPinShengChengQiYong: boolean
  meiRiShengChengShangXian: number
}

export function huoQuDuoMoTaiQianDuanShiTu(): DuoMoTaiQianDuanShiTu {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const shiPinKeYong =
    peiZhi.shiPinShengChengFangShi === 'guiji'
      ? peiZhi.shiPinShengChengQiYong && huoQuShiPinShengChengMiYao().trim() !== '' && peiZhi.shiPinShengChengMoXing.trim() !== ''
      : peiZhi.wanShiPinQiYong && huoQuWanShiPinMiYao().trim() !== ''
  return {
    yuYinLiJieQiYong: peiZhi.yuYinLiJieQiYong && huoQuGuiJiLiuDongMiYao().trim() !== '' && peiZhi.guiJiLiuDongYuYinMoXing.trim() !== '',
    shiPinLiJieQiYong: peiZhi.shiPinLiJieQiYong,
    tuXiangShengChengQiYong: peiZhi.tuXiangShengChengQiYong && huoQuTuXiangShengChengMiYao().trim() !== '' && peiZhi.tuXiangShengChengMoXing.trim() !== '',
    shiPinShengChengQiYong: shiPinKeYong,
    meiRiShengChengShangXian: peiZhi.meiRiShengChengShangXian,
  }
}

export function chongZaiDuoMoTaiHuanJing(): string[] {
  const envLuJing = path.join(__dirname, '../../.env')
  const jieGuo = dotenv.config({ path: envLuJing, override: process.env.VITEST !== 'true', quiet: true })
  if (jieGuo.error) return []
  return Object.keys(jieGuo.parsed || {})
}
