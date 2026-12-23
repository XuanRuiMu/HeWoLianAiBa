<template>
  <SwitchRoot
    class="kaiguan"
    :class="{ 'kaiguan--kai': 模型值 }"
    :model-value="模型值"
    :disabled="禁用"
    :aria-label="标签 || undefined"
    @update:model-value="chuLiGengXin"
  >
    <SwitchThumb class="kaiguan-qiu" />
  </SwitchRoot>
</template>

<script setup lang="ts">
import { SwitchRoot, SwitchThumb } from '@animate-ui/vue/primitives/reka-ui'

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

function chuLiGengXin(zhi: boolean): void {
  faChu('更新:模型值', zhi === true)
}
</script>

<style>
button.kaiguan[role='switch'] {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  width: var(--kaiguan-kuan);
  height: var(--kaiguan-gao);
  margin: 0;
  padding: 0;
  border: 1px solid var(--biankuang-yanse);
  border-radius: calc(var(--kaiguan-gao) / 2);
  background: var(--kaiguan-gui-dao);
  cursor: pointer;
  transition:
    background-color var(--dongxiao-man) var(--quxian-biao-zhun),
    border-color var(--dongxiao-man) var(--quxian-biao-zhun);
}

button.kaiguan[role='switch'][data-state='checked'] {
  background: var(--kaiguan-gui-dao-kai);
  border-color: var(--kaiguan-gui-dao-kai);
}

button.kaiguan[role='switch'] .kaiguan-qiu {
  position: absolute;
  top: var(--kaiguan-jianxi);
  left: var(--kaiguan-jianxi);
  display: block;
  width: var(--kaiguan-qiu);
  height: var(--kaiguan-qiu);
  border-radius: 50%;
  background: var(--kaiguan-qiu-se);
  box-shadow: var(--yinying-1);
  pointer-events: none;
}

button.kaiguan[role='switch'][data-state='checked'] .kaiguan-qiu {
  left: calc(var(--kaiguan-jianxi) + var(--kaiguan-tuodong));
}

button.kaiguan[role='switch']:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

button.kaiguan[role='switch']:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (prefers-reduced-motion: reduce) {
  button.kaiguan[role='switch'] {
    transition: none;
  }
}
</style>
