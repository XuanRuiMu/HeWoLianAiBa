<template>
  <button
    type="button"
    class="tupian-qipao"
    :aria-label="huoQuFanYi('duoMeiTi', 'tuPianYuLan')"
    @click.stop="emit('dian-ji', url)"
  >
    <TuPianKuai
      :di-zhi="url"
      :lei-bie="leiBie"
      :kuan="kuan"
      :gao="gao"
      @cuo-wu="emit('cuo-wu', $event)"
    />
  </button>
</template>

<script setup lang="ts">
import { huoQuFanYi } from '@/config/翻译表'
import TuPianKuai from '@/components/聊天/图片块.vue'

withDefaults(
  defineProps<{
    url?: string
    leiBie?: string | null
    kuan?: number | null
    gao?: number | null
  }>(),
  {
    url: '',
    leiBie: null,
    kuan: null,
    gao: null,
  },
)

const emit = defineEmits<{
  (e: 'dian-ji', url: string): void
  (e: 'cuo-wu', shiJian: Event): void
}>()
</script>

<style scoped>
.tupian-qipao {
  position: relative;
  display: block;
  padding: 0;
  border: none;
  background: transparent;
  cursor: zoom-in;
  line-height: 0;
}
</style>
