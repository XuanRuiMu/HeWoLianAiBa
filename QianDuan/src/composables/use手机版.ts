import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { 手机版最短边上限 } from '@/config/设备形态'
import { 粗指针媒体查询 } from '@/utils/录音交互'

function 是粗指针(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(粗指针媒体查询).matches
}

function 最短边(): number {
  if (typeof window === 'undefined' || !window.screen) return 0
  const kuan = Number(window.screen.width) || 0
  const gao = Number(window.screen.height) || 0
  if (kuan <= 0 || gao <= 0) return 0
  return Math.min(kuan, gao)
}

export function 判断手机版(): boolean {
  const bian = 最短边()
  return 是粗指针() && bian > 0 && bian <= 手机版最短边上限
}

export function use手机版(): Ref<boolean> {
  const 是手机版 = ref(判断手机版())
  const 刷新 = (): void => {
    是手机版.value = 判断手机版()
  }
  onMounted(() => {
    window.addEventListener('resize', 刷新)
    window.addEventListener('orientationchange', 刷新)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('resize', 刷新)
    window.removeEventListener('orientationchange', 刷新)
  })
  return 是手机版
}
