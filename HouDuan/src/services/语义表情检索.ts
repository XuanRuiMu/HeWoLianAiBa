import { 生成向量 } from './嵌入服务'
import { 取全部启用, type 表情包条目 } from './表情包库'
import { 取允许集, 打分排序, type DaiPaiXu } from './表情包筛选'
import { 时段冲突, type ShiDuanChangShi } from './表情包时段'
import { YuYiJianSuoPeiZhi, 表情运行标签, 表情爱用图配置 } from '../config/表情包配置'
import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'
import type { BiaoQingKouWei } from './表情口味'

export interface 语义候选参数 {
  query: string
  yunXuFengGe: readonly string[]
  guanXiJieDuanXuHao: number
  renSheQiZhi: readonly string[]
  excludeDuanMing: readonly string[]
  shuLiang: number
  yiTu?: string
  shiDuanChangShi?: ShiDuanChangShi
  kouWei?: BiaoQingKouWei
  yunXuQingXu?: readonly string[] | null
  aiYongTuQuanZhong?: ReadonlyMap<string, number> | null
  zhongZi?: string
}

const 本地向量缓存 = new Map<string, number[]>()

function 哈希比例(zhongZi: string): number {
  if (zhongZi === '') return 0.5
  let haXi = 2166136261
  for (let wei = 0; wei < zhongZi.length; wei += 1) {
    haXi ^= zhongZi.charCodeAt(wei)
    haXi = Math.imul(haXi, 16777619) >>> 0
  }
  haXi ^= haXi >>> 16
  haXi = Math.imul(haXi, 0x7feb352d) >>> 0
  haXi ^= haXi >>> 15
  haXi = Math.imul(haXi, 0x846ca68b) >>> 0
  haXi ^= haXi >>> 16
  return (haXi >>> 0) / 4294967296
}

function 应注入新图(zhongZi: string): boolean {
  return 哈希比例(`${zhongZi}|xin_tu_zhu_ru`) < 表情爱用图配置.xinTuZhuRuBiLi
}

function 挑选新图(
  允许集: readonly 表情包条目[],
  偏好: ReadonlyMap<string, number> | null | undefined,
  已有: readonly 表情包条目[],
  数量: number,
  zhongZi: string,
): 表情包条目 | null {
  if (!应注入新图(zhongZi) || 数量 <= 0) return null
  const 已在候选 = new Set(已有.map((xiang) => xiang.duanMing))
  const 新图 = 允许集.filter((xiang) => {
    if (已在候选.has(xiang.duanMing)) return false
    const 权重 = 偏好?.get(xiang.duanMing)
    return typeof 权重 !== 'number' || !Number.isFinite(权重) || 权重 <= 表情爱用图配置.xinTuQuanZhongShangXian
  })
  if (新图.length === 0) return null
  const 序号 = Math.floor(哈希比例(`${zhongZi}|xin_tu_xuan`) * 新图.length) % 新图.length
  return 新图[序号] ?? null
}

function 取意图标签(query: string): string {
  return 表情运行标签.find((biaoQian) => query.includes(biaoQian)) ?? ''
}

function 文本相关分(tiaoMu: 表情包条目, guanJianZi: readonly string[]): number {
  if (guanJianZi.length === 0) return 0
  const wenBen = `${tiaoMu.duanMing} ${tiaoMu.miaoShu} ${tiaoMu.qingXuBiaoQian} ${tiaoMu.shiYongChangJing}`
  let fen = 0
  for (const zi of guanJianZi) {
    if (zi !== '' && wenBen.includes(zi)) fen += 1
  }
  return fen
}

function 按文本相关取前(允许集: readonly 表情包条目[], guanJianZi: readonly string[], shangXian: number): 表情包条目[] {
  const xianZhi = Math.max(1, Math.min(shangXian, 允许集.length))
  if (允许集.length <= xianZhi) return [...允许集]
  const ciLie = guanJianZi.filter((zi) => zi.trim() !== '')
  if (ciLie.length === 0) return 允许集.slice(0, xianZhi)
  return [...允许集]
    .map((tiaoMu) => ({ tiaoMu, fen: 文本相关分(tiaoMu, ciLie) }))
    .sort((jia, yi) => yi.fen - jia.fen || jia.tiaoMu.duanMing.localeCompare(yi.tiaoMu.duanMing))
    .slice(0, xianZhi)
    .map((xiang) => xiang.tiaoMu)
}

function 余弦距离(jia: readonly number[], yi: readonly number[]): number {
  if (jia.length === 0 || jia.length !== yi.length) return Number.POSITIVE_INFINITY
  let dianJi = 0
  let jiaChang = 0
  let yiChang = 0
  for (let i = 0; i < jia.length; i += 1) {
    dianJi += jia[i] * yi[i]
    jiaChang += jia[i] * jia[i]
    yiChang += yi[i] * yi[i]
  }
  if (jiaChang <= 0 || yiChang <= 0) return Number.POSITIVE_INFINITY
  return 1 - dianJi / (Math.sqrt(jiaChang) * Math.sqrt(yiChang))
}

function 登记向量(jian: string, xiangLiang: number[]): void {
  本地向量缓存.set(jian, xiangLiang)
  if (本地向量缓存.size <= YuYiJianSuoPeiZhi.benDiHuanCunShangXian) return
  const guoQi = 本地向量缓存.keys().next().value
  if (typeof guoQi === 'string') 本地向量缓存.delete(guoQi)
}

function 取向量键(tiaoMu: 表情包条目): string {
  return `${tiaoMu.duanMing}|${tiaoMu.sha256}`
}

function 转条目(hang: Record<string, unknown>, benDi: Map<string, 表情包条目>): 表情包条目 | null {
  const duanMing = String(hang['短名'] ?? '').trim()
  if (duanMing === '') return null
  const tiaoMu = benDi.get(duanMing)
  if (!tiaoMu) return null
  return {
    ...tiaoMu,
    miaoShu: typeof hang['描述'] === 'string' && hang['描述'] !== '' ? String(hang['描述']) : tiaoMu.miaoShu,
    qingXuBiaoQian: typeof hang['情绪标签'] === 'string' && hang['情绪标签'] !== '' ? String(hang['情绪标签']) : tiaoMu.qingXuBiaoQian,
    shiYongChangJing: typeof hang['适用场景'] === 'string' && hang['适用场景'] !== '' ? String(hang['适用场景']) : tiaoMu.shiYongChangJing,
    sha256: typeof hang['SHA256'] === 'string' && hang['SHA256'] !== '' ? String(hang['SHA256']) : tiaoMu.sha256,
    mime: typeof hang['MIME'] === 'string' && hang['MIME'] !== '' ? String(hang['MIME']) : tiaoMu.mime,
  }
}

async function 数据库召回(
  允许集: readonly 表情包条目[],
  向量: readonly number[],
  数量: number,
): Promise<DaiPaiXu[]> {
  const benDi = new Map(允许集.map((tiaoMu) => [tiaoMu.duanMing, tiaoMu]))
  const mingLieBiao = 允许集.map((tiaoMu) => tiaoMu.duanMing)
  const yuJu = `
    SELECT "短名", "描述", "情绪标签", "适用场景", "SHA256", "MIME", ("向量" <=> $2::vector) AS ju_li
      FROM "系统表情"
     WHERE "启用" = true
       AND "向量" IS NOT NULL
       AND "短名" = ANY($1::text[])
     ORDER BY ju_li
     LIMIT $3::int
  `
  const jieGuo = await 数据库.query(yuJu, [mingLieBiao, JSON.stringify(向量), 数量])
  const hangLie: DaiPaiXu[] = []
  let guiHangShu = 0
  for (const hang of jieGuo.rows as Record<string, unknown>[]) {
    const tiaoMu = 转条目(hang, benDi)
    if (!tiaoMu) {
      guiHangShu += 1
      continue
    }
    const juLi = Number(hang['ju_li'])
    if (!Number.isFinite(juLi)) continue
    hangLie.push({ tiaoMu, juLi })
  }
  if (guiHangShu > 0) {
    debug日志.warn('语义表情检索', '数据库返回了图库里不存在的幽灵行，已跳过', {
      xiang_qing: { gui_hang_shu: guiHangShu },
    })
  }
  return hangLie
}

async function 本地召回(允许集: readonly 表情包条目[], 向量: readonly number[], guanJianZi: readonly string[]): Promise<DaiPaiXu[]> {
  const houXuan = 按文本相关取前(允许集, guanJianZi, YuYiJianSuoPeiZhi.benDiZhaoHuiShangXian)
  const yiHuanCun = new Map<string, number[]>()
  const daiShengCheng: 表情包条目[] = []
  for (const tiaoMu of houXuan) {
    const jian = 取向量键(tiaoMu)
    const huanCun = 本地向量缓存.get(jian)
    if (huanCun) yiHuanCun.set(jian, huanCun)
    else daiShengCheng.push(tiaoMu)
  }
  if (daiShengCheng.length > 0) {
    const shengChengJieGuo = await 生成向量(daiShengCheng.map((tiaoMu) => `${tiaoMu.duanMing} ${tiaoMu.miaoShu}`))
    for (let i = 0; i < daiShengCheng.length; i += 1) {
      const xiangLiang = shengChengJieGuo[i]
      if (!Array.isArray(xiangLiang) || xiangLiang.length === 0) continue
      const jian = 取向量键(daiShengCheng[i])
      yiHuanCun.set(jian, xiangLiang)
      登记向量(jian, xiangLiang)
    }
  }
  const jieGuo: DaiPaiXu[] = []
  for (const tiaoMu of houXuan) {
    const xiangLiang = yiHuanCun.get(取向量键(tiaoMu))
    if (!xiangLiang) continue
    const juLi = 余弦距离(向量, xiangLiang)
    if (!Number.isFinite(juLi)) continue
    jieGuo.push({ tiaoMu, juLi })
  }
  return jieGuo
}

export async function 语义候选(params: 语义候选参数): Promise<表情包条目[]> {
  if (!Number.isFinite(params.shuLiang) || params.shuLiang <= 0) return []
  const yiTu = typeof params.yiTu === 'string' && params.yiTu.trim() !== '' ? params.yiTu.trim() : 取意图标签(params.query)
  let 向量: number[] | undefined
  try {
    向量 = (await 生成向量([params.query]))[0]
  } catch (cuoWu) {
    debug日志.error('语义表情检索', '本地向量生成失败，本轮不选表情包（无兜底）', {
      xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return []
  }
  if (!Array.isArray(向量) || 向量.length === 0) return []

  const quanBu = await 取全部启用()
  const shaiXuanCanShu = {
    yunXuFengGe: params.yunXuFengGe,
    guanXiJieDuanXuHao: params.guanXiJieDuanXuHao,
    renSheQiZhi: params.renSheQiZhi,
    yiTu,
    zuiJinDuanMing: params.excludeDuanMing,
    shiDuanChangShi: params.shiDuanChangShi,
    kouWei: params.kouWei,
    yunXuQingXu: params.yunXuQingXu,
    aiYongTuQuanZhong: params.aiYongTuQuanZhong,
  }
  const yunXuJi = 取允许集(quanBu, shaiXuanCanShu)
  if (yunXuJi.length === 0) {
    debug日志.debug('语义表情检索', '按当前关系阶段与人设没有可用的表情包', {
      xiang_qing: {
        guan_xi_jie_duan_xu_hao: params.guanXiJieDuanXuHao,
        feng_ge_shu: params.yunXuFengGe.length,
        qi_zhi_shu: params.renSheQiZhi.length,
      },
    })
    return []
  }

  const zhaoHuiShu = Math.max(params.shuLiang, Math.min(yunXuJi.length, params.shuLiang * YuYiJianSuoPeiZhi.zhaoHuiBeiShu))
  let paiXu: DaiPaiXu[] = []
  try {
    paiXu = await 数据库召回(yunXuJi, 向量, zhaoHuiShu)
  } catch (cuoWu) {
    debug日志.warn('语义表情检索', '数据库语义检索不可用，改用本地库向量检索', {
      xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
  if (paiXu.length === 0) {
    try {
      paiXu = await 本地召回(yunXuJi, 向量, params.query.split(/[\s,，。]+/u).filter((zi) => zi.length >= 2))
    } catch (cuoWu) {
      debug日志.warn('语义表情检索', '本地语义检索失败，本轮不给表情包', {
        xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) },
      })
      return []
    }
  }
  const juLiNei = paiXu.filter((xiang) => xiang.juLi < YuYiJianSuoPeiZhi.juLiShangXian)
  const daFenYuan = juLiNei.length > 0 ? juLiNei : paiXu
  const jieGuo = 打分排序(daFenYuan, shaiXuanCanShu)
  const 新图 = 挑选新图(yunXuJi, params.aiYongTuQuanZhong, jieGuo, params.shuLiang, params.zhongZi ?? '')
  if (新图) {
    const 位置 = Math.max(0, Math.floor(哈希比例(`${params.zhongZi ?? ''}|xin_tu_wei`) * Math.min(jieGuo.length + 1, params.shuLiang)))
    jieGuo.splice(位置, 0, 新图)
    debug日志.debug('语义表情检索', '低频注入了一张没发过的新图', {
      xiang_qing: { duan_ming: 新图.duanMing, wei_zhi: 位置 },
    })
  }
  if (jieGuo.length > 0) {
    const shiDuanChangShi = params.shiDuanChangShi
    const shiDuanChongTuShu = shiDuanChangShi
      ? jieGuo.filter((tiaoMu) => 时段冲突(tiaoMu, shiDuanChangShi)).length
      : 0
    debug日志.debug('语义表情检索', '表情包候选已算出', {
      xiang_qing: {
        yun_xu_shu: yunXuJi.length,
        pai_xu_shu: paiXu.length,
        jie_guo_shu: jieGuo.length,
        shi_duan: shiDuanChangShi?.shiDuan ?? '',
        shi_duan_chong_tu_shu: shiDuanChongTuShu,
        zhu_qi_zhi: params.kouWei?.zhuQiZhi ?? '',
        yong_tu_qing_xiang: params.kouWei?.yongTuQingXiang ?? '',
      },
    })
  }
  return jieGuo.slice(0, params.shuLiang)
}
