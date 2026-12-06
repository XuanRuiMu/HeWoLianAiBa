<template>
  <img
    class="tupian-kuai"
    :src="diZhi"
    :alt="shuoMing"
    loading="lazy"
    decoding="async"
    @load="emit('zai-ru')"
    @error="emit('cuo-wu', $event)"
  />
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    diZhi?: string | null
    shuoMing?: string
  }>(),
  {
    diZhi: '',
    shuoMing: '',
  },
)

const emit = defineEmits<{
  (e: 'zai-ru'): void
  (e: 'cuo-wu', shiJian: Event): void
}>()
</script>

<style scoped>
.tupian-kuai {
  display: block;
  max-width: var(--tuwen-tu-zuidakuan);
  max-height: var(--tuwen-tu-zuida-gao);
  border-radius: var(--yuanjiao-xiao);
  cursor: zoom-in;
  -webkit-touch-callout: none;
}
</style>
