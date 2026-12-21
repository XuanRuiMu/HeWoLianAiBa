<template>
  <div
    ref="rongQi"
    class="heng-hua-guo-du"
    :class="{ 'heng-hua-guo-du--cheng-man': 撑满 }"
    :data-fang-xiang="方向"
    :data-guo-du="过渡"
  >
    <Transition :name="guoDuMing" @before-enter="准备新页" @after-enter="收尾">
      <div :key="键" class="heng-hua-ye">
        <slot />
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

type 切换方向 = '前进' | '后退'
type 过渡方式 = '横滑' | '淡化'

const 属性 = withDefaults(defineProps<{ 方向?: 切换方向; 键: string | number; 过渡?: 过渡方式; 撑满?: boolean }>(), {
  方向: '前进',
  过渡: '横滑',
  撑满: false,
})
const faChu = defineEmits<{ 切换完成: [] }>()

const rongQi = ref<HTMLElement | null>(null)
const guoDuMing = computed(() => {
  if (属性.过渡 === '淡化') return 'heng-hua-dan'
  return 属性.方向 === '后退' ? 'heng-hua-hou-tui' : 'heng-hua-qian-jin'
})

let 已完成 = true
let 当前页元素: HTMLElement | null = null
let 尺寸监听: ResizeObserver | null = null
let 旧高 = 0
let 收尾定时: ReturnType<typeof setTimeout> | null = null
let 落定次数 = 0

function 清定时(): void {
  if (收尾定时 !== null) {
    clearTimeout(收尾定时)
    收尾定时 = null
  }
}

function 取时长毫秒(): number {
  const rong = rongQi.value
  if (!rong) return 0
  const 原 = getComputedStyle(rong).getPropertyValue('--dongxiao-man').trim()
  const 数 = Number.parseFloat(原)
  if (!Number.isFinite(数)) return 0
  return 原.endsWith('ms') ? 数 : 原.endsWith('s') ? 数 * 1000 : 数
}

function 断开监听(): void {
  尺寸监听?.disconnect()
  尺寸监听 = null
}

function 当前高(): number {
  return rongQi.value ? rongQi.value.getBoundingClientRect().height : 0
}

function 动画到(高度: number): void {
  const rong = rongQi.value
  if (!rong || 已完成 || 高度 <= 0 || 属性.撑满) return
  const 目标 = `${高度}px`
  if (rong.style.height === 目标) return
  rong.style.height = 目标
}

function 清空高度(): void {
  const rong = rongQi.value
  if (!rong || 属性.撑满) return
  清定时()
  rong.style.transition = 'none'
  rong.style.height = ''
  void rong.offsetHeight
  rong.style.transition = ''
}

function 监听尺寸(ye: HTMLElement): void {
  断开监听()
  if (typeof ResizeObserver !== 'function') return
  尺寸监听 = new ResizeObserver(() => {
    if (ye !== 当前页元素) return
    const 高 = ye.offsetHeight
    if (已完成) {
      动画到(高)
      return
    }
    if (高 > 当前高() + 1) 动画到(高)
  })
  尺寸监听.observe(ye)
}

function 准备新页(ye: Element): void {
  if (!(ye instanceof HTMLElement) || 属性.撑满) return
  清定时()
  当前页元素 = ye
  const 新高 = ye.offsetHeight
  const rong = rongQi.value
  if (rong && 新高 > 0) {
    const 起始 = Math.max(旧高, 新高)
    rong.style.transition = 'none'
    rong.style.height = `${起始}px`
    void rong.offsetHeight
    rong.style.transition = ''
  }
  监听尺寸(ye)
  void nextTick(() => {
    if (已完成 || ye !== 当前页元素) return
    const 自然高 = ye.offsetHeight
    if (自然高 > 当前高() + 1) 动画到(自然高)
  })
}

function 收尾(ye: Element): void {
  if (已完成 || ye !== 当前页元素) return
  const 自然高 = (ye as HTMLElement).offsetHeight
  if (属性.撑满 || 当前高() <= 自然高 + 1) {
    已完成 = true
    清空高度()
    faChu('切换完成')
    return
  }
  动画到(自然高)
  已完成 = true
  落定次数 = 0
  安排落定(ye as HTMLElement)
  faChu('切换完成')
}

function 安排落定(ye: HTMLElement): void {
  清定时()
  收尾定时 = setTimeout(() => {
    收尾定时 = null
    const 最新 = ye.offsetHeight
    if (落定次数 < 2 && 最新 > 0 && Math.abs(最新 - 当前高()) > 1) {
      落定次数 += 1
      动画到(最新)
      安排落定(ye)
      return
    }
    清空高度()
  }, 取时长毫秒() + 40)
}

watch(
  () => 属性.键,
  () => {
    const rong = rongQi.value
    if (!rong) return
    已完成 = false
    清定时()
    断开监听()
    旧高 = rong.getBoundingClientRect().height
    if (属性.撑满) return
    rong.style.transition = 'none'
    rong.style.height = 旧高 > 0 ? `${旧高}px` : ''
    void rong.offsetHeight
    rong.style.transition = ''
  },
  { flush: 'pre' },
)

onBeforeUnmount(() => {
  已完成 = true
  清定时()
  断开监听()
})
</script>

<style scoped>
.heng-hua-guo-du {
  position: relative;
  flex: none;
  min-width: 0;
  min-height: 0;
  overflow: clip;
  transition: height var(--dongxiao-man) var(--quxian-biao-zhun);
}

.heng-hua-guo-du--cheng-man {
  flex: 1 1 auto;
  height: 100%;
}

.heng-hua-ye {
  min-width: 0;
}

.heng-hua-guo-du--cheng-man .heng-hua-ye {
  height: 100%;
}

.heng-hua-qian-jin-enter-active,
.heng-hua-qian-jin-leave-active,
.heng-hua-hou-tui-enter-active,
.heng-hua-hou-tui-leave-active,
.heng-hua-dan-enter-active,
.heng-hua-dan-leave-active {
  transition:
    transform var(--dongxiao-man) var(--quxian-biao-zhun),
    opacity var(--dongxiao-man) var(--quxian-biao-zhun);
  will-change: transform, opacity;
}

.heng-hua-qian-jin-leave-active,
.heng-hua-hou-tui-leave-active,
.heng-hua-dan-leave-active {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  pointer-events: none;
}

.heng-hua-qian-jin-enter-from {
  transform: translateX(100%);
  opacity: 0;
}

.heng-hua-qian-jin-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}

.heng-hua-hou-tui-enter-from {
  transform: translateX(-100%);
  opacity: 0;
}

.heng-hua-hou-tui-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

.heng-hua-dan-enter-from,
.heng-hua-dan-leave-to {
  opacity: 0;
}

.heng-hua-dan-enter-active,
.heng-hua-dan-leave-active {
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .heng-hua-guo-du {
    transition: none !important;
  }

  .heng-hua-qian-jin-enter-active,
  .heng-hua-qian-jin-leave-active,
  .heng-hua-hou-tui-enter-active,
  .heng-hua-hou-tui-leave-active,
  .heng-hua-dan-enter-active,
  .heng-hua-dan-leave-active {
    transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
  }

  .heng-hua-qian-jin-enter-from,
  .heng-hua-qian-jin-leave-to,
  .heng-hua-hou-tui-enter-from,
  .heng-hua-hou-tui-leave-to {
    transform: none;
  }
}
</style>
