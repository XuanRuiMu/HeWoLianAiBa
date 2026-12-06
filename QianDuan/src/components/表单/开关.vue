<template>
  <input
    class="kaiguan"
    type="checkbox"
    role="switch"
    :checked="模型值"
    :disabled="禁用"
    :aria-checked="模型值"
    :aria-label="标签 || undefined"
    @change="处理变更"
  />
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    模型值: boolean
    禁用?: boolean
    标签?: string
  }>(),
  {
    禁用: false,
    标签: '',
  },
)

const faChu = defineEmits<{ (shiJian: '更新:模型值', zhi: boolean): void }>()

function 处理变更(事件: Event): void {
  const 目标 = 事件.target as HTMLInputElement | null
  faChu('更新:模型值', 目标 ? 目标.checked : false)
}
</script>

<style scoped>
.kaiguan {
  appearance: none;
  flex: none;
  width: var(--kaiguan-kuan);
  height: var(--kaiguan-gao);
  margin: 0;
  border: 1px solid var(--biankuang-yanse);
  border-radius: calc(var(--kaiguan-gao) / 2);
  background: var(--kaiguan-gui-dao);
  position: relative;
  cursor: pointer;
  transition:
    background-color var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun),
    border-color var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun);
}

.kaiguan::before {
  content: '';
  position: absolute;
  top: var(--kaiguan-jianxi);
  left: var(--kaiguan-jianxi);
  width: var(--kaiguan-qiu);
  height: var(--kaiguan-qiu);
  border-radius: 50%;
  background: var(--kaiguan-qiu-se);
  transition: transform var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun);
}

.kaiguan:checked {
  background-color: var(--kaiguan-gui-dao-kai);
  border-color: var(--kaiguan-gui-dao-kai);
}

.kaiguan:checked::before {
  transform: translateX(var(--kaiguan-tuodong));
}

.kaiguan:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.kaiguan:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (prefers-reduced-motion: reduce) {
  .kaiguan,
  .kaiguan::before {
    transition: none;
  }
}
</style>
