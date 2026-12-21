<template>
  <div
    ref="rongQi"
    class="heng-hua-guo-du"
    :class="{ 'heng-hua-guo-du--cheng-man': 属性.高度 === '撑满' }"
    :data-fang-xiang="属性.方向"
    :data-guo-du="属性.过渡"
    :data-gao-du="属性.高度"
  >
    <Transition :name="guoDuMing" @before-enter="接管新页" @after-enter="收尾">
      <div :key="属性.键" class="heng-hua-ye">
        <slot />
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

type 切换方向 = '前进' | '后退'
type 过渡方式 = '横滑' | '淡化'
type 高度模式 = '自适应' | '撑满' | '外层'

const 属性 = withDefaults(
  defineProps<{
    方向?: 切换方向
    键: string | number
    过渡?: 过渡方式
    高度?: 高度模式
  }>(),
  { 方向: '前进', 过渡: '横滑', 高度: '自适应' },
)
const faChu = defineEmits<{ 切换完成: []; 页高: [高度: number] }>()

const rongQi = ref<HTMLElement | null>(null)
const guoDuMing = computed(() => {
  if (属性.过渡 === '淡化') return 'heng-hua-dan'
  return 属性.方向 === '后退' ? 'heng-hua-hou-tui' : 'heng-hua-qian-jin'
})

let 当前页: HTMLElement | null = null
let 尺寸监听: ResizeObserver | null = null
let 已写高 = -1

function 断开监听(): void {
  尺寸监听?.disconnect()
  尺寸监听 = null
}

function 写高(页: HTMLElement): void {
  const rong = rongQi.value
  if (!rong || 属性.高度 === '撑满') return
  const 高 = Math.round(页.offsetHeight * 10) / 10
  if (高 <= 0) return
  if (Math.abs(高 - 已写高) >= 0.5) {
    已写高 = 高
    faChu('页高', 高)
  }
  if (属性.高度 === '自适应' && rong.style.height !== `${高}px`) rong.style.height = `${高}px`
}

function 跟踪页(页: HTMLElement): void {
  if (属性.高度 === '撑满') return
  断开监听()
  当前页 = 页
  已写高 = -1
  if (typeof ResizeObserver === 'function') {
    尺寸监听 = new ResizeObserver(() => {
      if (当前页) 写高(当前页)
    })
    尺寸监听.observe(页)
  }
  写高(页)
}

function 接管新页(元素: Element): void {
  if (元素 instanceof HTMLElement) 跟踪页(元素)
}

function 收尾(元素: Element): void {
  if (元素 instanceof HTMLElement) {
    当前页 = 元素
    写高(元素)
  }
  faChu('切换完成')
}

onMounted(() => {
  const 页 = rongQi.value?.firstElementChild
  if (页 instanceof HTMLElement) 跟踪页(页)
})

onBeforeUnmount(() => {
  当前页 = null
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
