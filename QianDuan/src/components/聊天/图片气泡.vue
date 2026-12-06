<template>
  <button
    type="button"
    class="tupian-qipao"
    :aria-label="huoQuFanYi('duoMeiTi', 'tuPianYuLan')"
    @click.stop="emit('dian-ji', url)"
  >
    <span v-if="!yiJiaZai" class="tupian-gujia" aria-hidden="true" />
    <TuPianKuai
      :class="{ 'yincang-tu': !yiJiaZai }"
      :di-zhi="url"
      @zai-ru="yiJiaZai = true"
      @cuo-wu="emit('cuo-wu', $event)"
    />
  </button>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import TuPianKuai from '@/components/聊天/图片块.vue'

const props = withDefaults(
  defineProps<{
    url?: string
  }>(),
  {
    url: '',
  },
)

const emit = defineEmits<{
  (e: 'dian-ji', url: string): void
  (e: 'cuo-wu', shiJian: Event): void
}>()

const yiJiaZai = ref(false)

watch(
  () => props.url,
  () => {
    yiJiaZai.value = false
  },
)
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

.yincang-tu {
  visibility: hidden;
  position: absolute;
}

.tupian-gujia {
  display: block;
  width: var(--xiaoxi-tu-pingmian-chicun);
  height: var(--xiaoxi-tu-pingmian-chicun);
  border-radius: var(--yuanjiao-xiao);
  background: var(--touxiang-beijing-moren);
  animation: tupianGujiaShanshuo 1.2s ease-in-out infinite;
}

@keyframes tupianGujiaShanshuo {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tupian-gujia {
    animation: none;
  }
}
</style>
