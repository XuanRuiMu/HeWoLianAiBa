export const 粗指针媒体查询 = '(hover: none) and (pointer: coarse)'

export function 是触摸指针(shiJian: { pointerType?: string } | null | undefined): boolean {
  return shiJian?.pointerType === 'touch'
}

export function 预测触摸设备(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia(粗指针媒体查询).matches
  } catch {
    return false
  }
}

export type 录音交互方式 = 'anZhu' | 'dianJi'

export function 录音交互方式(shiJian: { pointerType?: string } | null | undefined): 录音交互方式 {
  if (shiJian && typeof shiJian.pointerType === 'string' && shiJian.pointerType !== '') {
    return 是触摸指针(shiJian) ? 'anZhu' : 'dianJi'
  }
  return 预测触摸设备() ? 'anZhu' : 'dianJi'
}
