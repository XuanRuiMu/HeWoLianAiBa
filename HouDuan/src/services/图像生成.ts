import fs from 'fs'
import os from 'os'
import { debug日志 } from '../utils/debug日志'
import { huoQuFanYi } from '../config/translations'
import { huoQuDuoMoTaiPeiZhi, huoQuTuXiangShengChengMiYao } from '../config/多模态配置'
import { redis } from '../redis'

export interface ShengTuCanKaoTu {
  ziJie: Buffer
  mime: string
  kuan?: number | null
  gao?: number | null
}

interface ShengTuJieGuo {
  cheng_gong: boolean
  tuPianZiJie?: Buffer
  mime?: string
  ti_shi?: string
  cuo_wu_ma?: string
}

type ShengTuMock = ((canShu: { tiShiCi: string; 用户ID: string }) => Promise<ShengTuJieGuo>) | null

let shengTuMock: ShengTuMock = null

interface ShengTuJieKouCanShu {
  tiShiCi: string
  fuMianTiShiCi?: string
  tuXiangChiCun?: string
  canKaoTu?: ShengTuCanKaoTu
}

const HUO_SHAN_ZUI_DA_ZONG_XIANG_SU = 2_610_000
const HUO_SHAN_ZUI_XIAO_ZONG_XIANG_SU = 921_600
const HUO_SHAN_ZUI_DA_BI = 16
const HUO_SHAN_ZUI_XIAO_BI = 1 / 16
const HUO_SHAN_CAN_KAO_TU_ZUI_DA_ZI_JIE = 30 * 1024 * 1024
const HUO_SHAN_MO_REN_CHI_CUN = '1536x1536'
const CanKaoTuMimeBaiMingDan = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

const HUO_SHAN_1_5K_CHI_CUN: ReadonlyArray<{ bi: number; chiCun: string }> = [
  { bi: 1, chiCun: '1536x1536' },
  { bi: 4 / 3, chiCun: '1792x1344' },
  { bi: 3 / 4, chiCun: '1344x1792' },
  { bi: 16 / 9, chiCun: '2048x1152' },
  { bi: 9 / 16, chiCun: '1152x2048' },
  { bi: 3 / 2, chiCun: '1872x1248' },
  { bi: 2 / 3, chiCun: '1248x1872' },
  { bi: 21 / 9, chiCun: '2352x1008' },
]

export function shiHuoShanShengTuXieYi(jiChuUrl: string, moXing: string): boolean {
  const mo = moXing.trim().toLowerCase()
  if (mo.startsWith('doubao-seedream') || mo.startsWith('seedream')) return true
  try {
    const zhuJi = new URL(jiChuUrl).hostname.toLowerCase()
    return zhuJi.endsWith('volces.com') || zhuJi.includes('ark.cn-beijing')
  } catch {
    return false
  }
}

function chiCunHeFa(kuan: number, gao: number): boolean {
  if (!Number.isInteger(kuan) || !Number.isInteger(gao) || kuan <= 0 || gao <= 0) return false
  const zongXiangSu = kuan * gao
  if (zongXiangSu < HUO_SHAN_ZUI_XIAO_ZONG_XIANG_SU || zongXiangSu > HUO_SHAN_ZUI_DA_ZONG_XIANG_SU) return false
  const bi = kuan / gao
  return bi >= HUO_SHAN_ZUI_XIAO_BI && bi <= HUO_SHAN_ZUI_DA_BI
}

function anBiLiXuanChiCun(kuan: number, gao: number): string | null {
  if (!(kuan > 0) || !(gao > 0)) return null
  const bi = Math.min(HUO_SHAN_ZUI_DA_BI, Math.max(HUO_SHAN_ZUI_XIAO_BI, kuan / gao))
  let zuiJia = HUO_SHAN_1_5K_CHI_CUN[0]
  let zuiXiaoCha = Number.POSITIVE_INFINITY
  for (const xiang of HUO_SHAN_1_5K_CHI_CUN) {
    const cha = Math.abs(Math.log(bi / xiang.bi))
    if (cha < zuiXiaoCha) {
      zuiXiaoCha = cha
      zuiJia = xiang
    }
  }
  return zuiJia.chiCun
}

export function xuanZeHuoShanShengTuChiCun(
  qingQiuChiCun: string | undefined,
  canKaoTu?: { kuan?: number | null; gao?: number | null },
  moRenChiCun?: string,
): string {
  const moRen = (() => {
    const zhi = (moRenChiCun ?? '').trim()
    const piPei = /^(\d{2,5})x(\d{2,5})$/i.exec(zhi)
    if (piPei && chiCunHeFa(Number(piPei[1]), Number(piPei[2]))) return `${Number(piPei[1])}x${Number(piPei[2])}`
    return HUO_SHAN_MO_REN_CHI_CUN
  })()
  const zhiDing = (qingQiuChiCun ?? '').trim()
  const piPei = /^(\d{2,5})x(\d{2,5})$/i.exec(zhiDing)
  if (piPei) {
    const kuan = Number(piPei[1])
    const gao = Number(piPei[2])
    if (chiCunHeFa(kuan, gao)) return `${kuan}x${gao}`
  }
  const canKaoKuan = Number(canKaoTu?.kuan ?? 0)
  const canKaoGao = Number(canKaoTu?.gao ?? 0)
  if (canKaoKuan > 0 && canKaoGao > 0) {
    const anBiLi = anBiLiXuanChiCun(canKaoKuan, canKaoGao)
    if (anBiLi) return anBiLi
  }
  return moRen
}

function gouJianHuoShanQingQiuTi(
  canShu: ShengTuJieKouCanShu,
  moXing: string,
  moRenChiCun: string,
): Record<string, unknown> {
  const fuMian = (canShu.fuMianTiShiCi ?? '').trim()
  const tiShiCi = fuMian === '' ? canShu.tiShiCi : `${canShu.tiShiCi}\n画面中不要出现：${fuMian}`
  const qingQiuTi: Record<string, unknown> = {
    model: moXing,
    prompt: tiShiCi,
    size: xuanZeHuoShanShengTuChiCun(canShu.tuXiangChiCun, canShu.canKaoTu, moRenChiCun),
    output_format: 'png',
    response_format: 'url',
    watermark: false,
  }
  if (canShu.canKaoTu) {
    const mime = canShu.canKaoTu.mime.trim().toLowerCase()
    qingQiuTi['image'] = `data:${mime};base64,${canShu.canKaoTu.ziJie.toString('base64')}`
  }
  return qingQiuTi
}

function yanZhengCanKaoTu(canKaoTu: ShengTuCanKaoTu): { heFa: boolean; ti_shi?: string; cuo_wu_ma?: string } {
  const mime = String(canKaoTu.mime || '').trim().toLowerCase()
  if (!CanKaoTuMimeBaiMingDan.has(mime)) {
    return { heFa: false, ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuBuZhiChi'), cuo_wu_ma: 'SHENG_TU_CAN_KAO_TU_BU_ZHI_CHI' }
  }
  if (!canKaoTu.ziJie || canKaoTu.ziJie.length === 0) {
    return { heFa: false, ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuWuXiao'), cuo_wu_ma: 'SHENG_TU_CAN_KAO_TU_WU_XIAO' }
  }
  if (canKaoTu.ziJie.length > HUO_SHAN_CAN_KAO_TU_ZUI_DA_ZI_JIE) {
    return { heFa: false, ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuGuoDa'), cuo_wu_ma: 'SHENG_TU_CAN_KAO_TU_GUO_DA' }
  }
  return { heFa: true }
}

async function duQuCuoWuWenBen(xiangYing: Response): Promise<string> {
  try {
    const yuanWen = await xiangYing.text()
    try {
      const jieXi = JSON.parse(yuanWen) as Record<string, unknown>
      const cuoWuDui = jieXi['error'] as Record<string, unknown> | undefined
      return String(cuoWuDui?.['message'] ?? jieXi['message'] ?? yuanWen).slice(0, 300)
    } catch {
      return yuanWen.slice(0, 300)
    }
  } catch {
    return ''
  }
}

export async function diaoYongShengTuJieKou(canShu: ShengTuJieKouCanShu): Promise<ShengTuJieGuo> {
  const kaiShiHaoMiao = Date.now()
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const miYao = huoQuTuXiangShengChengMiYao()
  if (!peiZhi.tuXiangShengChengQiYong || miYao.trim() === '' || peiZhi.tuXiangShengChengMoXing.trim() === '') {
    return { cheng_gong: false, ti_shi: huoQuFanYi('liaoTian', 'duoMoTaiFuWuBuKeYong') }
  }
  const jiChu = peiZhi.tuXiangShengChengJiChuUrl.replace(/\/$/, '')
  const moXing = peiZhi.tuXiangShengChengMoXing
  const shiHuoShan = shiHuoShanShengTuXieYi(jiChu, moXing)
  const xieYi = shiHuoShan ? 'huoShan' : 'guiJi'
  const chaoShi = peiZhi.shengTuChaoShiHaoMiao ?? peiZhi.qingQiuChaoShiHaoMiao ?? 60000
  const moRenChiCun = peiZhi.shengTuMoRenChiCun ?? HUO_SHAN_MO_REN_CHI_CUN
  if (canShu.canKaoTu) {
    const canKaoYanZheng = yanZhengCanKaoTu(canShu.canKaoTu)
    if (!canKaoYanZheng.heFa) {
      debug日志.warn('图像生成', '参考图校验未通过，已拦截', {
        xiang_qing: { xie_yi: xieYi, cuo_wu_ma: canKaoYanZheng.cuo_wu_ma ?? '', zi_jie: canShu.canKaoTu.ziJie?.length ?? 0 },
      })
      return { cheng_gong: false, ti_shi: canKaoYanZheng.ti_shi, cuo_wu_ma: canKaoYanZheng.cuo_wu_ma }
    }
    if (!shiHuoShan) {
      debug日志.warn('图像生成', '当前生图协议不支持参考图编辑，已拦截', {
        xiang_qing: { xie_yi: xieYi, mo_xing: moXing },
      })
      return {
        cheng_gong: false,
        ti_shi: huoQuFanYi('liaoTian', 'shengTuTuPianBianJiBuZhiChi'),
        cuo_wu_ma: 'SHENG_TU_TU_PIAN_BIAN_JI_BU_ZHI_CHI',
      }
    }
  }
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), chaoShi)
  try {
    const qingQiuTi: Record<string, unknown> = shiHuoShan
      ? gouJianHuoShanQingQiuTi(canShu, moXing, moRenChiCun)
      : (() => {
          const ti: Record<string, unknown> = {
            model: moXing,
            prompt: canShu.tiShiCi,
          }
          if (canShu.fuMianTiShiCi && canShu.fuMianTiShiCi.trim() !== '') {
            ti['negative_prompt'] = canShu.fuMianTiShiCi.trim()
          }
          if (canShu.tuXiangChiCun && canShu.tuXiangChiCun.trim() !== '') {
            ti['image_size'] = canShu.tuXiangChiCun.trim()
          }
          return ti
        })()
    const xiangYing = await fetch(`${jiChu}/images/generations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${miYao}` },
      body: JSON.stringify(qingQiuTi),
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      const cuoWuWenBen = await duQuCuoWuWenBen(xiangYing)
      debug日志.warn('图像生成', '生图服务返回非成功状态，已降级', {
        xiang_qing: {
          xie_yi: xieYi,
          mo_xing: moXing,
          zhuang_tai_ma: xiangYing.status,
          cuo_wu: cuoWuWenBen,
          hao_miao: Date.now() - kaiShiHaoMiao,
          ti_shi_ci_chang: canShu.tiShiCi.length,
          you_can_kao_tu: Boolean(canShu.canKaoTu),
        },
      })
      return {
        cheng_gong: false,
        ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai'),
        cuo_wu_ma: 'SHENG_TU_SHANG_YOU_SHI_BAI',
      }
    }
    const shuJu = (await xiangYing.json()) as Record<string, unknown>
    const b64 =
      (shuJu['b64_json'] as string) ||
      (((shuJu['data'] as Array<Record<string, unknown>>)?.[0]?.['b64_json']) as string) ||
      ''
    if (b64) {
      const tuPianZiJie = Buffer.from(b64, 'base64')
      if (!tuPianZiJie.length) {
        return {
          cheng_gong: false,
          ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai'),
          cuo_wu_ma: 'SHENG_TU_SHANG_YOU_SHI_BAI',
        }
      }
      debug日志.info('图像生成', '图像生成成功', {
        xiang_qing: {
          xie_yi: xieYi,
          mo_xing: moXing,
          chi_cun: shiHuoShan ? qingQiuTi['size'] : canShu.tuXiangChiCun ?? '',
          hao_miao: Date.now() - kaiShiHaoMiao,
          zi_jie: tuPianZiJie.length,
          lai_yuan: 'b64',
          you_can_kao_tu: Boolean(canShu.canKaoTu),
        },
      })
      return { cheng_gong: true, tuPianZiJie, mime: 'image/png' }
    }
    const tuURL =
      (((shuJu['images'] as Array<Record<string, unknown>>)?.[0]?.['url']) as string) ||
      (((shuJu['data'] as Array<Record<string, unknown>>)?.[0]?.['url']) as string) ||
      ''
    if (!tuURL) {
      debug日志.warn('图像生成', '生图服务未返回图片地址或图片数据', {
        xiang_qing: { xie_yi: xieYi, mo_xing: moXing, hao_miao: Date.now() - kaiShiHaoMiao },
      })
      return {
        cheng_gong: false,
        ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai'),
        cuo_wu_ma: 'SHENG_TU_SHANG_YOU_SHI_BAI',
      }
    }
    clearTimeout(dingShi)
    const { yanZhengYuanChengURL, liuShiXiaZaiYuanChengWenJian } = await import('../utils/远端拉取')
    const urlHeFa = await yanZhengYuanChengURL(tuURL)
    if (!urlHeFa.he_fa) {
      debug日志.warn('图像生成', '生图结果地址校验未通过，已拦截', {
        xiang_qing: { xie_yi: xieYi, mo_xing: moXing, ti_shi: urlHeFa.ti_shi },
      })
      return { cheng_gong: false, ti_shi: urlHeFa.ti_shi, cuo_wu_ma: 'SHENG_TU_YUAN_CHENG_BU_HE_FA' }
    }
    const linShiLuJing = `${os.tmpdir()}/shengtu-${Date.now()}-${Math.random().toString(36).slice(2)}.bin`
    const xiaZai = await liuShiXiaZaiYuanChengWenJian(tuURL, linShiLuJing)
    if (!xiaZai.cheng_gong) {
      debug日志.warn('图像生成', '生图结果下载失败，已降级', {
        xiang_qing: { xie_yi: xieYi, mo_xing: moXing, ti_shi: xiaZai.ti_shi ?? '', hao_miao: Date.now() - kaiShiHaoMiao },
      })
      return {
        cheng_gong: false,
        ti_shi: xiaZai.ti_shi || huoQuFanYi('liaoTian', 'shengTuShiBai'),
        cuo_wu_ma: 'SHENG_TU_SHANG_YOU_SHI_BAI',
      }
    }
    try {
      const tuPianZiJie = await fs.promises.readFile(linShiLuJing)
      if (!tuPianZiJie.length) {
        return {
          cheng_gong: false,
          ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai'),
          cuo_wu_ma: 'SHENG_TU_SHANG_YOU_SHI_BAI',
        }
      }
      debug日志.info('图像生成', '图像生成成功', {
        xiang_qing: {
          xie_yi: xieYi,
          mo_xing: moXing,
          chi_cun: shiHuoShan ? qingQiuTi['size'] : canShu.tuXiangChiCun ?? '',
          hao_miao: Date.now() - kaiShiHaoMiao,
          zi_jie: tuPianZiJie.length,
          lai_yuan: 'url',
          you_can_kao_tu: Boolean(canShu.canKaoTu),
        },
      })
      return { cheng_gong: true, tuPianZiJie, mime: xiaZai.mime.startsWith('image/') ? xiaZai.mime : 'image/png' }
    } finally {
      await fs.promises.unlink(linShiLuJing).catch(() => undefined)
    }
  } catch (cuoWu) {
    const zhongDuan = cuoWu instanceof Error && (cuoWu.name === 'AbortError' || cuoWu.name === 'TimeoutError')
    debug日志.warn('图像生成', zhongDuan ? '生图请求超时，已降级' : '生图调用失败，已降级', {
      xiang_qing: {
        xie_yi: xieYi,
        mo_xing: moXing,
        cuo_wu: String(cuoWu),
        chao_shi_hao_miao: chaoShi,
        hao_miao: Date.now() - kaiShiHaoMiao,
        ti_shi_ci_chang: canShu.tiShiCi.length,
        you_can_kao_tu: Boolean(canShu.canKaoTu),
      },
    })
    return {
      cheng_gong: false,
      ti_shi: huoQuFanYi('liaoTian', zhongDuan ? 'shengTuChaoShi' : 'shengTuShiBai'),
      cuo_wu_ma: zhongDuan ? 'SHENG_TU_CHAO_SHI' : 'SHENG_TU_SHANG_YOU_SHI_BAI',
    }
  } finally {
    clearTimeout(dingShi)
  }
}

function huoQuRiQi(): string {
  return new Date().toISOString().slice(0, 10)
}

const peiENeiCun = new Map<string, { count: number; resetTime: number }>()

function qingXiTiShiCi(tiShiCi: unknown, shangXian: number): string {
  if (typeof tiShiCi !== 'string') return ''
  return tiShiCi.trim().slice(0, shangXian)
}

function yanZhengShengTuTiShiCi(tiShiCi: unknown): { heFa: boolean; qingXiHou: string; ti_shi?: string } {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const qingXiHou = qingXiTiShiCi(tiShiCi, peiZhi.shengTuTiShiCiZuiDaZiFu)
  if (!qingXiHou) return { heFa: false, qingXiHou: '', ti_shi: huoQuFanYi('liaoTian', 'xiaoXiNeiRongWeiKong') }
  return { heFa: true, qingXiHou }
}

export async function jianChaShengTuPeiE(用户ID: string): Promise<{ yunXu: boolean }> {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const jian = `sheng_cheng_ji_fei:${用户ID}:${huoQuRiQi()}:tuxiang`
  try {
    const yiYong = await redis.incr(jian)
    if (yiYong === 1) await redis.expire(jian, 2 * 24 * 60 * 60)
    return { yunXu: yiYong <= peiZhi.meiRiShengChengShangXian }
  } catch {
    const xianZai = Date.now()
    for (const [k, v] of peiENeiCun) {
      if (xianZai > v.resetTime) peiENeiCun.delete(k)
    }
    const jiLu = peiENeiCun.get(jian)
    if (!jiLu) {
      peiENeiCun.set(jian, { count: 1, resetTime: xianZai + 24 * 60 * 60 * 1000 })
      return { yunXu: 1 <= peiZhi.meiRiShengChengShangXian }
    }
    jiLu.count += 1
    return { yunXu: jiLu.count <= peiZhi.meiRiShengChengShangXian }
  }
}

export async function huiTuiShengTuPeiE(用户ID: string): Promise<void> {
  const jian = `sheng_cheng_ji_fei:${用户ID}:${huoQuRiQi()}:tuxiang`
  try {
    await redis.decr(jian)
  } catch {
    const jiLu = peiENeiCun.get(jian)
    if (jiLu && jiLu.count > 0) jiLu.count -= 1
  }
}

export async function shengChengTuXiang(canShu: { tiShiCi: string; 用户ID: string }): Promise<ShengTuJieGuo> {
  if (shengTuMock) return shengTuMock(canShu)
  const yanZheng = yanZhengShengTuTiShiCi(canShu.tiShiCi)
  if (!yanZheng.heFa) return { cheng_gong: false, ti_shi: yanZheng.ti_shi || huoQuFanYi('liaoTian', 'xiaoXiNeiRongWeiKong') }
  const peiE = await jianChaShengTuPeiE(canShu.用户ID)
  if (!peiE.yunXu) return { cheng_gong: false, ti_shi: huoQuFanYi('liaoTian', 'shengTuPeiEYongJin') }
  const jieGuo = await diaoYongShengTuJieKou({ tiShiCi: yanZheng.qingXiHou })
  if (!jieGuo.cheng_gong) {
    await huiTuiShengTuPeiE(canShu.用户ID)
    return jieGuo
  }
  return jieGuo
}
