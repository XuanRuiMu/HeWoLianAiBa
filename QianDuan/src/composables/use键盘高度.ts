import { computed, onBeforeUnmount, onMounted, readonly, ref, type ComputedRef, type Ref } from 'vue'

export const 键盘最小高度 = 80

const 基线 = ref(0)
const 键盘高 = ref(0)
let 监听人数 = 0

function keBianJi(): boolean {
  if (typeof document === 'undefined') return false
  const huo = document.activeElement as HTMLElement | null
  if (!huo) return false
  if (huo.isContentEditable) return true
  const keBianJiShuXing = huo.getAttribute?.('contenteditable')
  if (keBianJiShuXing === 'true' || keBianJiShuXing === '') return true
  const biaoQian = huo.tagName
  return biaoQian === 'INPUT' || biaoQian === 'TEXTAREA' || biaoQian === 'SELECT'
}

function shiChuZhiZhen(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(hover: none) and (pointer: coarse)').matches
}

function 记基线(buJu: number): void {
  if (!(buJu > 0)) return
  if (键盘高.value === 0) 基线.value = Math.max(基线.value, buJu)
}

function 重算(): void {
  if (typeof window === 'undefined') return
  const buJu = window.innerHeight
  const shiJiao = window.visualViewport
  const keJian = shiJiao ? shiJiao.height : buJu
  const pianYi = shiJiao ? shiJiao.offsetTop : 0
  const suoFang = shiJiao ? shiJiao.scale : 1
  记基线(buJu)
  const jiXian = 基线.value || buJu
  const 差 = jiXian - (keJian + pianYi)
  const chengLi = suoFang === 1 && (shiChuZhiZhen() || keBianJi()) && 差 >= 键盘最小高度
  键盘高.value = chengLi ? Math.round(差) : 0
}

function 重置基线(): void {
  基线.value = 0
  键盘高.value = 0
  重算()
}

function 挂监听(): void {
  window.addEventListener('resize', 重算)
  window.addEventListener('orientationchange', 重置基线)
  window.addEventListener('focusin', 重算)
  window.addEventListener('focusout', 重算)
  window.visualViewport?.addEventListener('resize', 重算)
  window.visualViewport?.addEventListener('scroll', 重算)
}

function 摘监听(): void {
  window.removeEventListener('resize', 重算)
  window.removeEventListener('orientationchange', 重置基线)
  window.removeEventListener('focusin', 重算)
  window.removeEventListener('focusout', 重算)
  window.visualViewport?.removeEventListener('resize', 重算)
  window.visualViewport?.removeEventListener('scroll', 重算)
}

export function use键盘高度(): {
  键盘高: Readonly<Ref<number>>
  键盘可见: ComputedRef<boolean>
  刷新: () => void
} {
  onMounted(() => {
    监听人数 += 1
    if (监听人数 === 1) 挂监听()
    重算()
  })
  onBeforeUnmount(() => {
    监听人数 -= 1
    if (监听人数 === 0) 摘监听()
  })
  return {
    键盘高: readonly(键盘高),
    键盘可见: computed(() => 键盘高.value > 0),
    刷新: 重算,
  }
}

export function 读取键盘高(): number {
  return 键盘高.value
}
