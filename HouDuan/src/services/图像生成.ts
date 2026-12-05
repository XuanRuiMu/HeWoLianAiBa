import { debug日志 } from '../utils/debug日志'
import { huoQuFanYi } from '../config/translations'
import { huoQuDuoMoTaiPeiZhi, huoQuTuXiangShengChengMiYao } from '../config/多模态配置'
import { redis } from '../redis'

export interface ShengTuJieGuo {
  cheng_gong: boolean
  tuPianZiJie?: Buffer
  mime?: string
  ti_shi?: string
}

type ShengTuMock = ((canShu: { tiShiCi: string; 用户ID: string }) => Promise<ShengTuJieGuo>) | null

let shengTuMock: ShengTuMock = null

export function sheZhiShengTuMock(fn: ShengTuMock): void {
  shengTuMock = fn
}

export interface ShengTuJieKouCanShu {
  tiShiCi: string
  fuMianTiShiCi?: string
  tuXiangChiCun?: string
}

export async function diaoYongShengTuJieKou(canShu: ShengTuJieKouCanShu): Promise<ShengTuJieGuo> {
  const kaiShiHaoMiao = Date.now()
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const miYao = huoQuTuXiangShengChengMiYao()
  if (!peiZhi.tuXiangShengChengQiYong || miYao.trim() === '' || peiZhi.tuXiangShengChengMoXing.trim() === '') {
    return { cheng_gong: false, ti_shi: huoQuFanYi('liaoTian', 'duoMoTaiFuWuBuKeYong') }
  }
  const jiChu = peiZhi.tuXiangShengChengJiChuUrl.replace(/\/$/, '')
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), peiZhi.qingQiuChaoShiHaoMiao)
  try {
    const qingQiuTi: Record<string, unknown> = {
      model: peiZhi.tuXiangShengChengMoXing,
      prompt: canShu.tiShiCi,
    }
    if (canShu.fuMianTiShiCi && canShu.fuMianTiShiCi.trim() !== '') {
      qingQiuTi['negative_prompt'] = canShu.fuMianTiShiCi.trim()
    }
    if (canShu.tuXiangChiCun && canShu.tuXiangChiCun.trim() !== '') {
      qingQiuTi['image_size'] = canShu.tuXiangChiCun.trim()
    }
    const xiangYing = await fetch(`${jiChu}/images/generations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${miYao}` },
      body: JSON.stringify(qingQiuTi),
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) {
      debug日志.warn('图像生成', '生图服务返回非成功状态，已降级', { xiang_qing: { zhuang_tai_ma: xiangYing.status, ti_shi_ci_chang: canShu.tiShiCi.length } })
      return { cheng_gong: false, ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai') }
    }
    const shuJu = (await xiangYing.json()) as Record<string, unknown>
    const b64 =
      (shuJu['b64_json'] as string) ||
      (((shuJu['data'] as Array<Record<string, unknown>>)?.[0]?.['b64_json']) as string) ||
      ''
    if (b64) {
      const tuPianZiJie = Buffer.from(b64, 'base64')
      debug日志.info('图像生成', '图像生成成功', {
        xiang_qing: { mo_xing: peiZhi.tuXiangShengChengMoXing, hao_miao: Date.now() - kaiShiHaoMiao, zi_jie: tuPianZiJie.length, lai_yuan: 'b64' },
      })
      return { cheng_gong: true, tuPianZiJie, mime: 'image/png' }
    }
    const tuURL =
      (((shuJu['images'] as Array<Record<string, unknown>>)?.[0]?.['url']) as string) ||
      (((shuJu['data'] as Array<Record<string, unknown>>)?.[0]?.['url']) as string) ||
      ''
    if (!tuURL) {
      return { cheng_gong: false, ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai') }
    }
    clearTimeout(dingShi)
    const { yanZhengYuanChengURL, liuShiXiaZaiYuanChengWenJian } = await import('../utils/远端拉取')
    const urlHeFa = await yanZhengYuanChengURL(tuURL)
    if (!urlHeFa.he_fa) {
      return { cheng_gong: false, ti_shi: urlHeFa.ti_shi }
    }
    const linShiLuJing = `${require('os').tmpdir()}/shengtu-${Date.now()}-${Math.random().toString(36).slice(2)}.bin`
    const xiaZai = await liuShiXiaZaiYuanChengWenJian(tuURL, linShiLuJing)
    if (!xiaZai.cheng_gong) {
      return { cheng_gong: false, ti_shi: xiaZai.ti_shi || huoQuFanYi('liaoTian', 'shengTuShiBai') }
    }
    try {
      const tuPianZiJie = await require('fs').promises.readFile(linShiLuJing)
      if (!tuPianZiJie.length) {
        return { cheng_gong: false, ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai') }
      }
      debug日志.info('图像生成', '图像生成成功', {
        xiang_qing: { mo_xing: peiZhi.tuXiangShengChengMoXing, hao_miao: Date.now() - kaiShiHaoMiao, zi_jie: tuPianZiJie.length, lai_yuan: 'url' },
      })
      return { cheng_gong: true, tuPianZiJie, mime: xiaZai.mime.startsWith('image/') ? xiaZai.mime : 'image/png' }
    } finally {
      await require('fs').promises.unlink(linShiLuJing).catch(() => undefined)
    }
  } catch (cuoWu) {
    debug日志.warn('图像生成', '生图调用失败，已降级', { xiang_qing: { cuo_wu: String(cuoWu), ti_shi_ci_chang: canShu.tiShiCi.length } })
    return { cheng_gong: false, ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai') }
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

export function yanZhengShengTuTiShiCi(tiShiCi: unknown): { heFa: boolean; qingXiHou: string; ti_shi?: string } {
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
