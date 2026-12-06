import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { 手机版最短边上限 } from '@/config/设备形态'
import { 粗指针媒体查询 } from '@/utils/录音交互'

function 是粗指针(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(粗指针媒体查询).matches
}

export function 判定手机版(kuan: number, gao: number, 粗指针: boolean): boolean {
  const bian = Math.min(Number(kuan) || 0, Number(gao) || 0)
  return 粗指针 && bian > 0 && bian <= 手机版最短边上限
}

export function 判断手机版(): boolean {
  if (typeof window === 'undefined') return false
  return 判定手机版(window.innerWidth, window.innerHeight, 是粗指针())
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
