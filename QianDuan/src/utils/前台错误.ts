import axios from 'axios'
import { huoQuFanYi } from '@/config/翻译表'
import {QianTaiDaiMa, daiMaHuoQuTongYongDaiMa, guiYiQianTaiDaiMa, huoQuLianAiMa, huoQuWenBenLeiXing, moRenKeChongShi, xianShiLianAiMa, type LianAiMa, type QianTaiWenBenLeiXing} from '@/config/前台错误码'

interface HouTaiCuoWuBaoFeng {
  code?: string
  message?: string
  ti_shi?: string
  traceId?: string
  retryable?: boolean
  retryAfterMs?: number
}

type QianTaiCuoWuYuanLeiXing = 'houTai' | 'wangLuo' | 'chaoShi' | 'xieYi' | 'quXiao' | 'weiZhi'

export interface QianTaiCuoWuXinXi {
  code: QianTaiDaiMa
  lianAiMa: LianAiMa
  lianAiWenAn: string
  yingXiang: string
  xiaYiBu: string
  retryable: boolean
  traceId: string | null
  retryAfterMs: number | null
  httpStatus: number | null
  qingQiuFangFa: string | null
  leiXing: QianTaiWenBenLeiXing
  yuanLeiXing: QianTaiCuoWuYuanLeiXing
  houTaiBaoFeng: HouTaiCuoWuBaoFeng | null
  jiuDaiMa: string | null
  zhongShiCiShu: number
  xianShi: boolean
  xianShiDaiMa: boolean
}

export class QianTaiCuoWu extends Error implements QianTaiCuoWuXinXi {
  readonly code: QianTaiDaiMa
  readonly lianAiMa: LianAiMa
  readonly lianAiWenAn: string
  readonly yingXiang: string
  readonly xiaYiBu: string
  readonly retryable: boolean
  readonly traceId: string | null
  readonly retryAfterMs: number | null
  readonly httpStatus: number | null
  readonly qingQiuFangFa: string | null
  readonly leiXing: QianTaiWenBenLeiXing
  readonly yuanLeiXing: QianTaiCuoWuYuanLeiXing
  readonly houTaiBaoFeng: HouTaiCuoWuBaoFeng | null
  readonly jiuDaiMa: string | null
  zhongShiCiShu: number
  readonly xianShi: boolean
  readonly xianShiDaiMa: boolean
  cuo_wu_ma: QianTaiDaiMa

  constructor(xinXi: QianTaiCuoWuXinXi, yuanShiCuoWu?: unknown) {
    super(xinXi.lianAiWenAn)
    this.name = 'QianTaiCuoWu'
    this.code = xinXi.code
    this.lianAiMa = xinXi.lianAiMa
    this.lianAiWenAn = xinXi.lianAiWenAn
    this.yingXiang = xinXi.yingXiang
    this.xiaYiBu = xinXi.xiaYiBu
    this.retryable = xinXi.retryable
    this.traceId = xinXi.traceId
    this.retryAfterMs = xinXi.retryAfterMs
    this.httpStatus = xinXi.httpStatus
    this.qingQiuFangFa = xinXi.qingQiuFangFa
    this.leiXing = xinXi.leiXing
    this.yuanLeiXing = xinXi.yuanLeiXing
    this.houTaiBaoFeng = xinXi.houTaiBaoFeng
    this.jiuDaiMa = xinXi.jiuDaiMa
    this.zhongShiCiShu = xinXi.zhongShiCiShu
    this.xianShi = xinXi.xianShi
    this.xianShiDaiMa = xinXi.xianShiDaiMa
    this.cuo_wu_ma = xinXi.code
    if (yuanShiCuoWu !== undefined) this.cause = yuanShiCuoWu
  }
}

export function shiQianTaiCuoWu(zhi: unknown): zhi is QianTaiCuoWu {
  return zhi instanceof QianTaiCuoWu
}

export function shiHuiHuaYiShiXiao(cuoWu: Pick<QianTaiCuoWu, 'code' | 'httpStatus'>): boolean {
  if (cuoWu.httpStatus === 401) return true
  return cuoWu.httpStatus === 404 && cuoWu.code === QianTaiDaiMa.RESOURCE_NOT_FOUND
}


function duQuWenBenLeiXing(leiXing: QianTaiWenBenLeiXing): { yingXiang: string; xiaYiBu: string } {
  switch (leiXing) {
    case 'qingQiu':
      return {
        yingXiang: huoQuFanYi('tongYong', 'qingQiuWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'qingQiuWenTiXiaYiBu'),
      }
    case 'wangLuo':
      return {
        yingXiang: huoQuFanYi('tongYong', 'wangLuoWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'wangLuoWenTiXiaYiBu'),
      }
    case 'chaoShi':
      return {
        yingXiang: huoQuFanYi('tongYong', 'chaoShiWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'chaoShiWenTiXiaYiBu'),
      }
    case 'fangWen':
      return {
        yingXiang: huoQuFanYi('tongYong', 'xieYiWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'xieYiWenTiXiaYiBu'),
      }
    case 'jianQuan':
      return {
        yingXiang: huoQuFanYi('tongYong', 'jianQuanWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'jianQuanWenTiXiaYiBu'),
      }
    case 'pingZheng':
      return {
        yingXiang: huoQuFanYi('tongYong', 'pingZhengWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'pingZhengWenTiXiaYiBu'),
      }
    case 'quanXian':
      return {
        yingXiang: huoQuFanYi('tongYong', 'quanXianWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'quanXianWenTiXiaYiBu'),
      }
    case 'ziYuan':
      return {
        yingXiang: huoQuFanYi('tongYong', 'ziYuanWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'ziYuanWenTiXiaYiBu'),
      }
    case 'chongTu':
      return {
        yingXiang: huoQuFanYi('tongYong', 'chongTuWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'chongTuWenTiXiaYiBu'),
      }
    case 'pinFan':
      return {
        yingXiang: huoQuFanYi('tongYong', 'pinFanWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'pinFanWenTiXiaYiBu'),
      }
    case 'fuWu':
      return {
        yingXiang: huoQuFanYi('tongYong', 'fuWuWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'fuWuWenTiXiaYiBu'),
      }
    case 'jiaoSe':
      return {
        yingXiang: huoQuFanYi('tongYong', 'jiaoSeWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'jiaoSeWenTiXiaYiBu'),
      }
    case 'zhanJi':
      return {
        yingXiang: huoQuFanYi('tongYong', 'zhanJiWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'zhanJiWenTiXiaYiBu'),
      }
    case 'quXiao':
      return {
        yingXiang: huoQuFanYi('tongYong', 'qingQiuWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'qingQiuWenTiXiaYiBu'),
      }
    case 'tongYong':
    default:
      return {
        yingXiang: huoQuFanYi('tongYong', 'tongYongWenTiYingXiang'),
        xiaYiBu: huoQuFanYi('tongYong', 'tongYongWenTiXiaYiBu'),
      }
  }
}

function duQuBaoFeng(shuJu: unknown): HouTaiCuoWuBaoFeng | null {
  if (typeof shuJu !== 'object' || shuJu === null) return null
  const duiXiang = shuJu as Record<string, unknown>
  const code = typeof duiXiang.code === 'string' ? duiXiang.code : undefined
  const message = typeof duiXiang.message === 'string' ? duiXiang.message : undefined
  const ti_shi = typeof duiXiang.ti_shi === 'string' ? duiXiang.ti_shi : undefined
  const traceId = typeof duiXiang.traceId === 'string' ? duiXiang.traceId : undefined
  const retryable = typeof duiXiang.retryable === 'boolean' ? duiXiang.retryable : undefined
  const retryAfterMs =
    typeof duiXiang.retryAfterMs === 'number' && Number.isFinite(duiXiang.retryAfterMs)
      ? duiXiang.retryAfterMs
      : undefined
  return { code, message, ti_shi, traceId, retryable, retryAfterMs }
}

function anQuanTraceId(zhi: unknown): string | null {
  if (typeof zhi !== 'string') return null
  const jingZheng = zhi.trim()
  if (!jingZheng || jingZheng.length > 128 || !/^[A-Za-z0-9._:-]+$/.test(jingZheng)) return null
  return jingZheng
}

function duQuJiuDaiMa(shuJu: unknown, yuanShiCuoWu?: unknown): string | null {
  const duiXiang = (zhi: unknown) => {
    if (typeof zhi !== 'object' || zhi === null) return null
    const zhi2 = (zhi as Record<string, unknown>).cuo_wu_ma
    return typeof zhi2 === 'string' && zhi2 ? zhi2 : null
  }
  return duiXiang(shuJu) || duiXiang(yuanShiCuoWu)
}

function duQuFangFa(zhi: unknown): string | null {
  if (typeof zhi !== 'object' || zhi === null) return null
  const fangFa = (zhi as { config?: { method?: unknown } }).config?.method
  return typeof fangFa === 'string' ? fangFa.toUpperCase() : null
}

function duQuZhuangTai(zhi: unknown): number | null {
  if (typeof zhi !== 'object' || zhi === null) return null
  const zhuangTai = (zhi as { response?: { status?: unknown } }).response?.status
  return typeof zhuangTai === 'number' && Number.isFinite(zhuangTai) ? zhuangTai : null
}

function duQuShuJu(zhi: unknown): unknown {
  if (typeof zhi !== 'object' || zhi === null) return undefined
  return (zhi as { response?: { data?: unknown } }).response?.data
}

interface ChuangJianQianTaiCuoWuCanShu {
  leiXing?: QianTaiWenBenLeiXing
  yuanLeiXing?: QianTaiCuoWuYuanLeiXing
  code?: QianTaiDaiMa
  retryable?: boolean
  traceId?: string | null
  retryAfterMs?: number | null
  httpStatus?: number | null
  qingQiuFangFa?: string | null
  houTaiBaoFeng?: HouTaiCuoWuBaoFeng | null
  jiuDaiMa?: string | null
  zhongShiCiShu?: number
  yingXiang?: string
  xiaYiBu?: string
}

const 可透出业务提示的错误码 = new Set<QianTaiDaiMa>([
  QianTaiDaiMa.RESOURCE_CONFLICT,
  QianTaiDaiMa.AUTH_PASSWORD_RESET_FAILED,
  QianTaiDaiMa.AUTH_PASSWORD_CHANGE_FAILED,
])

const 危险业务提示 = /[\\/<>]|[A-Za-z]{4,}|sql|stack|select|insert|update|delete|postgres|redis|password|token|jwt/i

function huoQuHouTaiYeWuTiShi(baoFeng: HouTaiCuoWuBaoFeng | null, daiMa: QianTaiDaiMa): string | null {
  if (!baoFeng || !可透出业务提示的错误码.has(daiMa)) return null
  const tiShi = baoFeng.ti_shi?.trim()
  if (!tiShi || tiShi.length > 120) return null
  if (!/^[\u4e00-\u9fa5]/.test(tiShi)) return null
  if (危险业务提示.test(tiShi)) return null
  return tiShi
}

export function chuangJianQianTaiCuoWu(
  canShu: ChuangJianQianTaiCuoWuCanShu = {},
  yuanShiCuoWu?: unknown,
): QianTaiCuoWu {
  const code = canShu.code || QianTaiDaiMa.WEI_ZHI
  const lianAiMa = huoQuLianAiMa(code)
  const leiXing = canShu.leiXing || huoQuWenBenLeiXing(code)
  const wenBen = duQuWenBenLeiXing(leiXing)
  const houTaiBaoFeng = canShu.houTaiBaoFeng || null
  const yeWuTiShi = huoQuHouTaiYeWuTiShi(houTaiBaoFeng, code)
  const traceId = anQuanTraceId(canShu.traceId ?? houTaiBaoFeng?.traceId)
  const retryAfterMs =
    typeof canShu.retryAfterMs === 'number' && Number.isFinite(canShu.retryAfterMs)
      ? Math.min(120000, Math.max(0, Math.round(canShu.retryAfterMs)))
      : typeof houTaiBaoFeng?.retryAfterMs === 'number'
        ? Math.min(120000, Math.max(0, Math.round(houTaiBaoFeng.retryAfterMs)))
        : null
  return new QianTaiCuoWu(
    {
      code,
      lianAiMa,
      lianAiWenAn: yeWuTiShi ?? huoQuFanYi('lianAi', lianAiMa),
      yingXiang:
        canShu.yingXiang ||
        (code === QianTaiDaiMa.RESOURCE_CONFLICT && yeWuTiShi ? yeWuTiShi : wenBen.yingXiang),
      xiaYiBu: canShu.xiaYiBu || wenBen.xiaYiBu,
      retryable: canShu.retryable ?? moRenKeChongShi(code),
      traceId,
      retryAfterMs,
      httpStatus: canShu.httpStatus ?? null,
      qingQiuFangFa: canShu.qingQiuFangFa ?? null,
      leiXing,
      yuanLeiXing: canShu.yuanLeiXing ?? 'weiZhi',
      houTaiBaoFeng,
      jiuDaiMa: canShu.jiuDaiMa ?? null,
      zhongShiCiShu: Math.max(1, canShu.zhongShiCiShu || 1),
      xianShi: code !== QianTaiDaiMa.QU_XIAO,
      xianShiDaiMa: xianShiLianAiMa(code),
    },
    yuanShiCuoWu,
  )
}

function shiXieYiCuoWu(zhi: unknown): boolean {
  return zhi instanceof SyntaxError || (zhi instanceof Error && zhi.name === 'SyntaxError')
}

function shiQuXiaoCuoWu(zhi: unknown): boolean {
  if (typeof zhi !== 'object' || zhi === null) return false
  const duiXiang = zhi as { code?: unknown; name?: unknown }
  return duiXiang.code === 'ERR_CANCELED' || duiXiang.name === 'CanceledError' || duiXiang.name === 'AbortError'
}

export function guiYiBaoFengTraceId(baoFeng: HouTaiCuoWuBaoFeng | null, touWenBen?: unknown): string | null {
  const ziFuTou = anQuanTraceId(baoFeng?.traceId)
  if (ziFuTou) return ziFuTou
  if (typeof touWenBen !== 'object' || touWenBen === null) return null
  const tou = touWenBen as {
    response?: { headers?: Record<string, unknown> }
    config?: { headers?: Record<string, unknown> }
  }
  return (
    anQuanTraceId(tou.response?.headers?.['x-request-id']) ||
    anQuanTraceId(tou.response?.headers?.['x-trace-id']) ||
    anQuanTraceId(tou.config?.headers?.['X-Request-Id']) ||
    null
  )
}

export function 归一前台错误(zhi: unknown): QianTaiCuoWu {
  if (shiQianTaiCuoWu(zhi)) return zhi
  const zhuangTai = duQuZhuangTai(zhi)
  const shuJu = duQuShuJu(zhi)
  const baoFeng = duQuBaoFeng(shuJu)
  const jiuDaiMa = duQuJiuDaiMa(shuJu, zhi)
  const qingQiuFangFa = duQuFangFa(zhi)
  const traceId = guiYiBaoFengTraceId(baoFeng, zhi)
  if (shiQuXiaoCuoWu(zhi)) {
    return chuangJianQianTaiCuoWu(
      {
        code: QianTaiDaiMa.QU_XIAO,
        retryable: false,
        traceId,
        httpStatus: zhuangTai,
        qingQiuFangFa,
        houTaiBaoFeng: baoFeng,
        jiuDaiMa,
        yuanLeiXing: 'quXiao',
      },
      zhi,
    )
  }
  const houTaiDaiMa = guiYiQianTaiDaiMa(baoFeng?.code) || guiYiQianTaiDaiMa(jiuDaiMa)
  const youZhiDingDaiMa = Boolean(baoFeng?.code || jiuDaiMa)
  const duiXiangFu =
    typeof shuJu === 'object' && shuJu !== null && !Array.isArray(shuJu)
      ? (shuJu as Record<string, unknown>)
      : null
  const youBaoFengZiDian = Boolean(
    duiXiangFu &&
      ('cheng_gong' in duiXiangFu || 'code' in duiXiangFu || 'cuo_wu_ma' in duiXiangFu),
  )
  if (
    shiXieYiCuoWu(zhi) ||
    (zhuangTai !== null &&
      zhuangTai < 400 &&
      shuJu !== undefined &&
      baoFeng === null &&
      !youBaoFengZiDian)
  ) {
    const daiMa = QianTaiDaiMa.XIE_YI
    return chuangJianQianTaiCuoWu(
      {
        code: daiMa,
        retryable: moRenKeChongShi(daiMa),
        traceId,
        httpStatus: zhuangTai,
        qingQiuFangFa,
        houTaiBaoFeng: baoFeng,
        jiuDaiMa,
        yuanLeiXing: 'xieYi',
      },
      zhi,
    )
  }
  if (zhuangTai === null && (houTaiDaiMa || baoFeng || jiuDaiMa)) {
    const daiMa = houTaiDaiMa || QianTaiDaiMa.WEI_ZHI
    return chuangJianQianTaiCuoWu(
      {
        code: daiMa,
        retryable: baoFeng?.retryable ?? moRenKeChongShi(daiMa),
        traceId,
        retryAfterMs: baoFeng?.retryAfterMs ?? null,
        qingQiuFangFa,
        houTaiBaoFeng: baoFeng,
        jiuDaiMa,
        yuanLeiXing: 'houTai',
      },
      zhi,
    )
  }
  if (zhuangTai === null) {
    const axiosTong = axios.isAxiosError(zhi)
    const axiosDaiMa = typeof zhi === 'object' && zhi !== null ? (zhi as { code?: unknown }).code : undefined
    const chaoShi =
      axiosDaiMa === 'ECONNABORTED' || axiosDaiMa === 'ETIMEDOUT' || axiosDaiMa === 'ERR_CANCELED'
    const benJiLiXian = axiosTong && typeof navigator !== 'undefined' && navigator.onLine === false
    const daiMa = !axiosTong
      ? QianTaiDaiMa.WEI_ZHI
      : benJiLiXian
        ? QianTaiDaiMa.LI_XIAN
        : chaoShi
          ? QianTaiDaiMa.CHAO_SHI
          : QianTaiDaiMa.WANG_LUO
    return chuangJianQianTaiCuoWu(
      {
        code: daiMa,
        retryable: axiosTong || moRenKeChongShi(daiMa),
        traceId,
        qingQiuFangFa,
        houTaiBaoFeng: baoFeng,
        jiuDaiMa,
        yuanLeiXing: !axiosTong ? 'weiZhi' : chaoShi && !benJiLiXian ? 'chaoShi' : 'wangLuo',
      },
      zhi,
    )
  }
  const daiMa =
    houTaiDaiMa ||
    (youZhiDingDaiMa ? QianTaiDaiMa.WEI_ZHI : daiMaHuoQuTongYongDaiMa(zhuangTai)) ||
    QianTaiDaiMa.WEI_ZHI
  return chuangJianQianTaiCuoWu(
    {
      code: daiMa,
      retryable: baoFeng?.retryable ?? moRenKeChongShi(daiMa),
      traceId,
      retryAfterMs: baoFeng?.retryAfterMs ?? null,
      httpStatus: zhuangTai,
      qingQiuFangFa,
      houTaiBaoFeng: baoFeng,
      jiuDaiMa,
      yuanLeiXing: 'houTai',
    },
    zhi,
  )
}

export function tiQuCuoWuWenBen(cuoWu: unknown, moRenWenAn: string): string {
  if (shiQianTaiCuoWu(cuoWu)) {
    const benDiWenAn = cuoWu.lianAiWenAn?.trim()
    if (benDiWenAn && /^[\u4e00-\u9fa5]/.test(benDiWenAn)) return benDiWenAn
    return moRenWenAn
  }
  if (cuoWu instanceof Error) {
    const wenAn = cuoWu.message.trim()
    if (/^[\u4e00-\u9fa5]/.test(wenAn)) return wenAn
  }
  return moRenWenAn
}
