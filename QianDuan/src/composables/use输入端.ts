import { onBeforeUnmount, ref } from 'vue'
import { 预测触摸设备 } from '@/utils/录音交互'

export const 窄屏断点像素 = 767

export const 手机端媒体查询 = `(hover: none) and (pointer: coarse), (max-width: ${窄屏断点像素}px)`

export function use输入端() {
  const shiShouJiDuan = ref(预测触摸设备())

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const chaXun = window.matchMedia(手机端媒体查询)
    const gengXin = (): void => {
      shiShouJiDuan.value = chaXun.matches
    }
    gengXin()
    if (typeof chaXun.addEventListener === 'function') {
      chaXun.addEventListener('change', gengXin)
      onBeforeUnmount(() => chaXun.removeEventListener('change', gengXin))
    }
  }

  return { shiShouJiDuan }
}
