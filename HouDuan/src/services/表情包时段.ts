import {
  表情时段常识配置,
  表情时段关键词,
  表情时段提示前缀,
  type BiaoQingShiDuan,
} from '../config/表情包配置'
import { jiSuanShiJianChangJing, type ShiJianDuan } from '../config/时间场景配置'
import type { 表情包条目 } from './表情包库'

const 段映射: Readonly<Record<ShiJianDuan, BiaoQingShiDuan>> = {
  shenYe: '深夜',
  lingChen: '深夜',
  qingChen: '早晨',
  shangWu: '上午',
  zhengWu: '中午',
  wuHou: '下午',
  bangWan: '晚上',
  yeWan: '深夜',
}

export interface ShiDuanChangShi {
  shiDuan: BiaoQingShiDuan
  xiaoShi: number
  jinYongBiaoQian: readonly string[]
  tiShiWenAn: string
}

function tianChong(moBan: string, zhi: Readonly<Record<string, string>>): string {
  let jieGuo = moBan
  for (const [jian, zhiXiang] of Object.entries(zhi)) {
    jieGuo = jieGuo.split(`{${jian}}`).join(zhiXiang)
  }
  return jieGuo
}

export function 取表情时段常识(riQi: Date = new Date()): ShiDuanChangShi {
  const jiZhun = riQi instanceof Date && Number.isFinite(riQi.getTime()) ? riQi : new Date()
  const changJing = jiSuanShiJianChangJing(jiZhun)
  const shiDuan = 段映射[changJing.duan] ?? '中午'
  const xiaoShi = Number.isFinite(changJing.xiaoShi) ? changJing.xiaoShi : 12
  return {
    shiDuan,
    xiaoShi,
    jinYongBiaoQian: 表情时段常识配置.jinYong[shiDuan],
    tiShiWenAn: `${tianChong(表情时段提示前缀, {
      shi_duan: shiDuan,
      xiao_shi: String(xiaoShi),
    })}${表情时段常识配置.panDuan[shiDuan]}`,
  }
}

export function 取条目时段标签(tiaoMu: Pick<表情包条目, 'shiYongChangJing'>): string[] {
  const wenBen = typeof tiaoMu?.shiYongChangJing === 'string' ? tiaoMu.shiYongChangJing : ''
  if (wenBen.trim() === '') return []
  const biaoQian: string[] = []
  for (const [ming, ciLie] of Object.entries(表情时段关键词)) {
    if (ciLie.some((ci) => wenBen.includes(ci))) biaoQian.push(ming)
  }
  return biaoQian
}

export function 时段冲突(
  tiaoMu: Pick<表情包条目, 'shiYongChangJing'>,
  changShi: ShiDuanChangShi,
): boolean {
  const biaoQian = 取条目时段标签(tiaoMu)
  if (biaoQian.length === 0) return false
  return biaoQian.every((ming) => changShi.jinYongBiaoQian.includes(ming))
}
