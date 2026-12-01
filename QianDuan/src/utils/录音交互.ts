export const 粗指针媒体查询 = '(hover: none) and (pointer: coarse)'

export type 录音交互方式 = 'anZhu' | 'dianJi'

export interface 录音命中结果 {
  shangHuaQuXiao: boolean
  zhuanWenZi: boolean
}

export interface 矩形盒 {
  left: number
  top: number
  right: number
  bottom: number
  width: number
  height: number
}

export function 点落在矩形内(
  dian: { x: number; y: number } | null | undefined,
  juXing: 矩形盒 | null | undefined,
): boolean {
  if (!dian || !juXing) return false
  if (!(juXing.width > 0) || !(juXing.height > 0)) return false
  return (
    dian.x >= juXing.left &&
    dian.x <= juXing.right &&
    dian.y >= juXing.top &&
    dian.y <= juXing.bottom
  )
}

export function 是触摸指针(shiJian: { pointerType?: string } | null | undefined): boolean {
  return shiJian?.pointerType === 'touch'
}

export function 有指针类型(shiJian: { pointerType?: string } | null | undefined): boolean {
  return typeof shiJian?.pointerType === 'string' && shiJian.pointerType !== ''
}

export function 预测触摸设备(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia(粗指针媒体查询).matches
  } catch {
    return false
  }
}

export function 录音交互方式(shiJian: { pointerType?: string } | null | undefined): 录音交互方式 {
  if (有指针类型(shiJian)) {
    return 是触摸指针(shiJian) ? 'anZhu' : 'dianJi'
  }
  return 预测触摸设备() ? 'anZhu' : 'dianJi'
}

let benCiJiaoHuLaiYuan: 录音交互方式 | null = null

export function sheZhiJiaoHuLaiYuan(shiJian: { pointerType?: string } | null | undefined): 录音交互方式 {
  benCiJiaoHuLaiYuan = 录音交互方式(shiJian)
  return benCiJiaoHuLaiYuan
}

export function huoQuJiaoHuLaiYuan(): 录音交互方式 | null {
  return benCiJiaoHuLaiYuan
}

export function qingChuJiaoHuLaiYuan(): void {
  benCiJiaoHuLaiYuan = null
}
