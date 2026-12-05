<template>
  <div
    ref="rongQi"
    class="qiehuan-mianban"
    :class="{ 'qiehuan-mianban--dan': danDuDongHua }"
    :style="{ height: mianBanGao + 'px' }"
    @transitionend="chuLiGuoDuJieShu"
  >
    <div
      ref="yiCeng"
      class="qiehuan-ceng"
      :class="{ xianshi: dangQian === 'yi' }"
      :aria-hidden="dangQian !== 'yi'"
      :inert="dangQian !== 'yi'"
    >
      <slot name="yi" />
    </div>
    <div
      ref="erCeng"
      class="qiehuan-ceng"
      :class="{ xianshi: dangQian === 'er' }"
      :aria-hidden="dangQian !== 'er'"
      :inert="dangQian !== 'er'"
    >
      <slot name="er" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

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

.qiehuan-ceng {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--zhuye-wen-zi-yan-shi, 200ms) var(--quxian-tan-chu, ease);
}

.qiehuan-ceng.xianshi {
  pointer-events: auto;
  opacity: 1;
}

.qiehuan-mianban--dan .qiehuan-ceng {
  opacity: 1;
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .qiehuan-mianban {
    transition: none;
  }

  .qiehuan-ceng {
    transition: none;
  }
}
</style>
