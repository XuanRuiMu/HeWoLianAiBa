import {
  YuYiJianSuoPeiZhi,
  表情爱用图配置,
  表情阶段宽松风格,
  表情圈层仅大众气质,
  表情圈层门槛阶段,
  表情圈层门槛标签,
  表情关系阶段顺序,
  表情通用气质,
  表情口味权重,
} from '../config/表情包配置'
import { 时段冲突, type ShiDuanChangShi } from './表情包时段'
import type { BiaoQingKouWei } from './表情口味'
import type { 表情包条目 } from './表情包库'

export interface ShaiXuanCanShu {
  yunXuFengGe: readonly string[]
  guanXiJieDuanXuHao: number
  renSheQiZhi: readonly string[]
  yiTu: string
  zuiJinDuanMing: readonly string[]
  shiDuanChangShi?: ShiDuanChangShi
  kouWei?: BiaoQingKouWei
  yunXuQingXu?: readonly string[] | null
  aiYongTuQuanZhong?: ReadonlyMap<string, number> | null
}

export interface DaiPaiXu {
  tiaoMu: 表情包条目
  juLi: number
}

const 大众门槛 = 表情圈层门槛标签[0]

function 风格允许(tiaoMu: 表情包条目, yunXuFengGe: readonly string[]): boolean {
  const fengGe = typeof tiaoMu.fengGe === 'string' ? tiaoMu.fengGe : ''
  if (fengGe === '') return true
  if (yunXuFengGe.length === 0) return true
  return yunXuFengGe.includes(fengGe)
}

function 阶段允许(tiaoMu: 表情包条目, canShu: ShaiXuanCanShu): boolean {
  const xiaXian = typeof tiaoMu.guanXiJieDuanXiaXian === 'number' ? tiaoMu.guanXiJieDuanXiaXian : 0
  if (xiaXian <= canShu.guanXiJieDuanXuHao) return true
  const fengGe = typeof tiaoMu.fengGe === 'string' ? tiaoMu.fengGe : ''
  const men = tiaoMu.quanCengMenKan ?? 大众门槛
  return 表情阶段宽松风格.includes(fengGe) && men === 大众门槛
}

function 气质允许(tiaoMu: 表情包条目, renSheQiZhi: readonly string[]): boolean {
  const tiaoMuQiZhi =
    Array.isArray(tiaoMu.renSheQiZhi) && tiaoMu.renSheQiZhi.length > 0 ? tiaoMu.renSheQiZhi : [表情通用气质]
  if (tiaoMuQiZhi.includes(表情通用气质)) return true
  if (renSheQiZhi.length === 0 || renSheQiZhi.includes(表情通用气质)) return true
  return tiaoMuQiZhi.some((qiZhi) => renSheQiZhi.includes(qiZhi))
}

function 情绪允许(tiaoMu: 表情包条目, yunXuQingXu?: readonly string[] | null): boolean {
  if (!Array.isArray(yunXuQingXu) || yunXuQingXu.length === 0) return true
  const qingXu = typeof tiaoMu.qingXuBiaoQian === 'string' ? tiaoMu.qingXuBiaoQian : ''
  return yunXuQingXu.includes(qingXu)
}

function 圈层允许(tiaoMu: 表情包条目, canShu: ShaiXuanCanShu): boolean {
  const men = tiaoMu.quanCengMenKan ?? 大众门槛
  if (men === 大众门槛) return true
  if (!表情圈层门槛标签.includes(men)) return false
  if (canShu.renSheQiZhi.length === 1 && canShu.renSheQiZhi[0] === 表情圈层仅大众气质) return false
  const menXuHao = 表情关系阶段顺序.indexOf(表情圈层门槛阶段[men] ?? '')
  return menXuHao >= 0 && canShu.guanXiJieDuanXuHao >= menXuHao
}

export function 取允许集(quanBu: readonly 表情包条目[], canShu: ShaiXuanCanShu): 表情包条目[] {
  if (!Array.isArray(quanBu) || quanBu.length === 0) return []
  const paiChu = new Set(canShu.zuiJinDuanMing)
  return quanBu.filter(
    (tiaoMu) =>
      tiaoMu.qiYong &&
      !paiChu.has(tiaoMu.duanMing) &&
      风格允许(tiaoMu, canShu.yunXuFengGe) &&
      阶段允许(tiaoMu, canShu) &&
      气质允许(tiaoMu, canShu.renSheQiZhi) &&
      情绪允许(tiaoMu, canShu.yunXuQingXu) &&
      圈层允许(tiaoMu, canShu),
  )
}

function 意图命中(tiaoMu: 表情包条目, yiTu: string): boolean {
  return yiTu !== '' && tiaoMu.qingXuBiaoQian === yiTu
}

function 气质命中(tiaoMu: 表情包条目, renSheQiZhi: readonly string[]): boolean {
  if (!Array.isArray(tiaoMu.renSheQiZhi) || tiaoMu.renSheQiZhi.length === 0) return false
  if (tiaoMu.renSheQiZhi.includes(表情通用气质)) return false
  return tiaoMu.renSheQiZhi.some((qiZhi) => renSheQiZhi.includes(qiZhi))
}

const 相似度到百分 = 100

const 权重到百分 = 10

export function 打分排序(houXuan: readonly DaiPaiXu[], canShu: ShaiXuanCanShu): 表情包条目[] {
  if (!Array.isArray(houXuan) || houXuan.length === 0) return []
  const yiTuFen = YuYiJianSuoPeiZhi.yiTuJiaFen * 权重到百分
  const qiZhiFen = YuYiJianSuoPeiZhi.ciDuanJiaFen * 权重到百分
  const zhuKouWeiFen = 表情口味权重.zhuQiZhiJiaFen * 权重到百分
  const ciKouWeiFen = 表情口味权重.ciQiZhiJiaFen * 权重到百分
  const shiDuanFaFen = 表情口味权重.shiDuanChongTuFaFen * 权重到百分
  return [...houXuan]
    .map((xiang) => {
      const xiangSiDu = Number.isFinite(xiang.juLi) ? Math.max(0, 1 - xiang.juLi) * 相似度到百分 : 0
      let fen = xiangSiDu
      if (意图命中(xiang.tiaoMu, canShu.yiTu)) fen += yiTuFen
      if (canShu.kouWei) {
        const kouWei = canShu.kouWei
        const tiaoMuQiZhi = Array.isArray(xiang.tiaoMu.renSheQiZhi) ? xiang.tiaoMu.renSheQiZhi : []
        if (kouWei.zhuQiZhi !== 表情通用气质 && tiaoMuQiZhi.includes(kouWei.zhuQiZhi)) fen += zhuKouWeiFen
        else if (kouWei.ciQiZhi !== '' && tiaoMuQiZhi.includes(kouWei.ciQiZhi)) fen += ciKouWeiFen
      } else if (气质命中(xiang.tiaoMu, canShu.renSheQiZhi)) {
        fen += qiZhiFen
      }
      const 偏好权重 = canShu.aiYongTuQuanZhong?.get(xiang.tiaoMu.duanMing)
      if (typeof 偏好权重 === 'number' && Number.isFinite(偏好权重)) {
        fen += (偏好权重 - 1) * 表情爱用图配置.aiYongTuJiaFen
      }
      if (canShu.shiDuanChangShi && 时段冲突(xiang.tiaoMu, canShu.shiDuanChangShi)) fen -= shiDuanFaFen
      return { tiaoMu: xiang.tiaoMu, fen }
    })
    .sort((jia, yi) => yi.fen - jia.fen || jia.tiaoMu.duanMing.localeCompare(yi.tiaoMu.duanMing))
    .map((xiang) => xiang.tiaoMu)
}
