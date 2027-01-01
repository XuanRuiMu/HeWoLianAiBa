<template>
  <div
    ref="rongQi"
    class="qiehuan-mianban"
    :class="{ 'qiehuan-mianban--dan': danDuDongHua, 'qiehuan-mianban--gen-jian': 键盘高 > 0 }"
    :style="{ height: xianShiGao + 'px' }"
    @transitionend="chuLiGuoDuJieShu"
  >
    <Transition name="qiehuan-mianban-ceng">
      <div
        v-show="danDuDongHua || dangQian === 'yi'"
        ref="yiCeng"
        class="qiehuan-ceng"
        :aria-hidden="dangQian !== 'yi'"
        :inert="dangQian !== 'yi'"
      >
        <slot name="yi" />
      </div>
    </Transition>
    <Transition name="qiehuan-mianban-ceng">
      <div
        v-show="danDuDongHua || dangQian === 'er'"
        ref="erCeng"
        class="qiehuan-ceng"
        :aria-hidden="dangQian !== 'er'"
        :inert="dangQian !== 'er'"
      >
        <slot name="er" />
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { use键盘高度 } from '@/composables/use键盘高度'
import { 计算面板高 } from '@/composables/use停靠区'

export type 面板档 = 'yi' | 'er' | 'wu'

const props = withDefaults(
  defineProps<{
    dangQian: 面板档
    danDuDongHua?: boolean
  }>(),
  { danDuDongHua: false },
)
const emit = defineEmits<{ (e: 'gao-bian', gao: number): void }>()

const rongQi = ref<HTMLElement | null>(null)
const yiCeng = ref<HTMLElement | null>(null)
const erCeng = ref<HTMLElement | null>(null)
const mianBanGao = ref(0)
const 无键盘自然高 = ref(0)
const { 键盘高 } = use键盘高度()
const 基准自然高 = computed(() =>
  键盘高.value > 0 ? 无键盘自然高.value : mianBanGao.value,
)
const xianShiGao = computed(() => 计算面板高(基准自然高.value, props.dangQian, 键盘高.value))
watch(键盘高, (gao) => {
  if (gao === 0) 无键盘自然高.value = mianBanGao.value
})
let guanChaQi: ResizeObserver | null = null

function dangQianCeng(): HTMLElement | null {
  if (props.dangQian === 'yi') return yiCeng.value
  if (props.dangQian === 'er') return erCeng.value
  return null
}

function liangGao(): void {
  const ceng = dangQianCeng()
  const gao = ceng ? Math.ceil(ceng.getBoundingClientRect().height) : 0
  if (gao === mianBanGao.value) return
  mianBanGao.value = gao
  if (键盘高.value === 0) 无键盘自然高.value = gao
  emit('gao-bian', gao)
}

function chuLiGuoDuJieShu(shiJian: TransitionEvent): void {
  if (shiJian.target !== rongQi.value || shiJian.propertyName !== 'height') return
  emit('gao-bian', mianBanGao.value)
}

watch(
  () => props.dangQian,
  async () => {
    await nextTick()
    liangGao()
  },
  { flush: 'post' },
)

onMounted(() => {
  if (typeof ResizeObserver === 'function') {
    guanChaQi = new ResizeObserver(() => liangGao())
    if (yiCeng.value) guanChaQi.observe(yiCeng.value)
    if (erCeng.value) guanChaQi.observe(erCeng.value)
  }
  liangGao()
})

onBeforeUnmount(() => {
  guanChaQi?.disconnect()
  guanChaQi = null
})
</script>

<style scoped>
.qiehuan-mianban {
  position: relative;
  overflow: hidden;
  width: 100%;
  transition: height var(--moshi-kapian-dong-xiao) var(--quxian-tan-chu, ease);
  box-sizing: border-box;
}

.qiehuan-mianban--gen-jian {
  transition: none;
}

.qiehuan-ceng {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
}

.qiehuan-mianban--dan .qiehuan-ceng {
  opacity: 1;
  transform: none;
  transition: none;
}

.qiehuan-mianban-ceng-enter-active,
.qiehuan-mianban-ceng-leave-active {
  transition:
    opacity var(--dongxiao-biaozhun) var(--quxian-tan-chu, ease),
    transform var(--dongxiao-biaozhun) var(--quxian-tan-chu, ease);
}

.qiehuan-mianban-ceng-leave-active {
  pointer-events: none;
}

.qiehuan-mianban-ceng-enter-from,
.qiehuan-mianban-ceng-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (prefers-reduced-motion: reduce) {
  .qiehuan-mianban {
    transition: none;
  }

  .qiehuan-mianban-ceng-enter-active,
  .qiehuan-mianban-ceng-leave-active {
    transition: none;
  }

  .qiehuan-mianban-ceng-enter-from,
  .qiehuan-mianban-ceng-leave-to {
    opacity: 1;
    transform: none;
  }
}
</style>
