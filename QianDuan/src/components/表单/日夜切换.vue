<template>
  <label
    class="theme-switch riye-qiehuan"
    :class="{ 'riye-jian-dong': jianDongXiao }"
    @click="chuLiDianJi"
  >
    <input
      class="theme-switch__checkbox"
      type="checkbox"
      role="switch"
      :checked="anSe"
      :aria-checked="anSe"
      :aria-label="biaoQian || undefined"
    />
    <span class="theme-switch__container" aria-hidden="true">
      <Cloud class="theme-switch__cloud" :size="12" :stroke-width="1.8" />
      <Star class="theme-switch__star" :size="10" :stroke-width="1.8" />
      <span class="theme-switch__thumb">
        <Sun v-if="!anSe" :size="13" :stroke-width="1.8" />
        <Moon v-else :size="13" :stroke-width="1.8" />
      </span>
    </span>
  </label>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Cloud, Moon, Star, Sun } from '@lucide/vue'
import { jianShaoDongXiaoGuo } from '@/utils/动效偏好'

withDefaults(
  defineProps<{
    anSe: boolean
    biaoQian?: string
  }>(),
  {
    biaoQian: '',
  },
)

const faChu = defineEmits<{ (shiJian: 'qie-huan', zuoBiao: { x: number; y: number }): void }>()

const jianDongXiao = computed(() => jianShaoDongXiaoGuo())

function quDianJiZuoBiao(shiJian: MouseEvent): { x: number; y: number } {
  if (shiJian.detail !== 0) return { x: shiJian.clientX, y: shiJian.clientY }
  const muBiao = shiJian.currentTarget as HTMLElement | null
  const juXing = muBiao?.getBoundingClientRect?.()
  if (juXing && (juXing.width > 0 || juXing.height > 0)) {
    return { x: juXing.left + juXing.width / 2, y: juXing.top + juXing.height / 2 }
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

function chuLiDianJi(shiJian: MouseEvent): void {
  shiJian.preventDefault()
  faChu('qie-huan', quDianJiZuoBiao(shiJian))
}
</script>

<style scoped>
.theme-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
  cursor: pointer;
  flex: none;
}

.theme-switch__checkbox {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  opacity: 0;
}

.theme-switch__container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 56px;
  height: 28px;
  padding: 0 var(--jiange-6);
  box-sizing: border-box;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--lan-700) 26%, transparent);
  background: linear-gradient(135deg, var(--lan-400), var(--lan-500));
  color: var(--chunbai-yanse);
  box-shadow: var(--yinying-1);
  overflow: hidden;
  transition:
    background var(--dongxiao-man) var(--quxian-tan-chu),
    border-color var(--dongxiao-man) var(--quxian-tan-chu);
}

.theme-switch:hover .theme-switch__container {
  border-color: color-mix(in srgb, var(--lan-600) 48%, transparent);
}

.theme-switch__checkbox:focus-visible + .theme-switch__container {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.theme-switch__checkbox:checked + .theme-switch__container {
  background: linear-gradient(
    135deg,
    var(--lan-700),
    color-mix(in srgb, var(--lan-700) 72%, var(--qiangdiao))
  );
  border-color: color-mix(in srgb, var(--lan-300) 38%, transparent);
}

.theme-switch__cloud,
.theme-switch__star {
  position: absolute;
  top: 50%;
  z-index: 1;
  transition:
    opacity var(--dongxiao-man) var(--quxian-biao-zhun),
    transform var(--dongxiao-man) var(--quxian-tan-chu);
}

.theme-switch__cloud {
  right: var(--jiange-6);
  opacity: 1;
  transform: translateY(-50%);
}

.theme-switch__star {
  left: var(--jiange-6);
  opacity: 0;
  transform: translateY(-50%) scale(0.6) rotate(-12deg);
}

.theme-switch__checkbox:checked + .theme-switch__container .theme-switch__cloud {
  opacity: 0;
  transform: translateY(-50%) translateX(4px) scale(0.7);
}

.theme-switch__checkbox:checked + .theme-switch__container .theme-switch__star {
  opacity: 1;
  transform: translateY(-50%) scale(1) rotate(0deg);
}

.theme-switch__thumb {
  position: absolute;
  top: 50%;
  left: 3px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--chunbai-yanse);
  color: var(--qiangdiao);
  box-shadow: var(--yinying-1);
  transform: translate(0, -50%);
  transition:
    transform var(--dongxiao-man) var(--quxian-tan-chu),
    background var(--dongxiao-man) var(--quxian-tan-chu),
    color var(--dongxiao-man) var(--quxian-tan-chu);
}

.theme-switch__checkbox:checked + .theme-switch__container .theme-switch__thumb {
  background: var(--lan-300);
  color: var(--lan-700);
  transform: translate(28px, -50%);
}

.riye-jian-dong .theme-switch__container,
.riye-jian-dong .theme-switch__cloud,
.riye-jian-dong .theme-switch__star,
.riye-jian-dong .theme-switch__thumb {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .theme-switch__container,
  .theme-switch__cloud,
  .theme-switch__star,
  .theme-switch__thumb {
    transition: none;
  }
}
</style>

<style>
::view-transition-old(root),
::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}

::view-transition-old(root) {
  z-index: 1;
}

::view-transition-new(root) {
  z-index: 2;
}
</style>
