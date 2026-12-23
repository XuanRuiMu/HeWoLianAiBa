<template>
  <GouXuanKuang
    class="xing-bie-gou-xuan"
    :class="`xing-bie-gou-xuan--${档}`"
    :模型值="模型值"
    :档="档 === 'nan' ? 'lan' : 'fen'"
    :文案="文案"
    :不确定="不确定"
    :标识="标识"
    :禁用="禁用"
    @update:模型值="模型值 = $event"
  />
</template>

<script setup lang="ts">
import GouXuanKuang from '@/components/表单/勾选框.vue'

const 模型值 = defineModel<boolean>('模型值', { default: false })

withDefaults(
  defineProps<{
    档: 'nan' | 'nv'
    文案: string
    不确定?: boolean
    标识?: string
    禁用?: boolean
  }>(),
  {
    不确定: false,
    标识: '',
    禁用: false,
  },
)
</script>

<style scoped>
.xing-bie-gou-xuan {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-xiao);
  width: 100%;
  padding: var(--jiange-10) 0;
  color: inherit;
  cursor: pointer;
}

.xing-bie-gou-xuan :deep(.gou-xuan-wen-an) {
  color: inherit;
  font-weight: 500;
}
</style>
