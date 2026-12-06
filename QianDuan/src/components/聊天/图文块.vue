<template>
  <span
    v-for="(kuai, xiaBiao) in kuaiLieBiao"
    :key="xiaBiao"
    class="tuwen-kuai"
    :class="kuai.lei_xing === XiaoXiKuaiLeiXingZhi.tuPian ? 'tuwen-kuai--tu' : 'tuwen-kuai--wen'"
  >
    <TuPianKuai
      v-if="kuai.lei_xing === XiaoXiKuaiLeiXingZhi.tuPian"
      :di-zhi="kuai.mei_ti_url || tuDiZhi"
      :shuo-ming="huoQuFanYi('duoMeiTi', 'tuPianYuLan')"
      :lei-bie="kuai.mei_ti_lei_bie"
      :kuan="kuai.kuan ?? tuKuan"
      :gao="kuai.gao ?? tuGao"
      @click.stop="emit('dian-ji', kuai.mei_ti_url || tuDiZhi)"
      @cuo-wu="emit('cuo-wu', $event)"
    />
    <WenBenNeiLian v-else :nei-rong="kuai.nei_rong ?? ''" />
  </span>
</template>

<script setup lang="ts">
import { huoQuFanYi } from '@/config/翻译表'
import { XiaoXiKuaiLeiXingZhi } from '@/utils/消息内容块'
import WenBenNeiLian from '@/components/聊天/文本内联.vue'
import TuPianKuai from '@/components/聊天/图片块.vue'
import type { XiaoXiKuaiChuCan } from '@/types/类型定义'

withDefaults(
  defineProps<{
    kuaiLieBiao: XiaoXiKuaiChuCan[]
    tuDiZhi?: string | null
    tuKuan?: number | null
    tuGao?: number | null
  }>(),
  {
    tuDiZhi: null,
    tuKuan: null,
    tuGao: null,
  },
)

const emit = defineEmits<{
  (e: 'dian-ji', url: string | null | undefined): void
  (e: 'cuo-wu', shiJian: Event): void
}>()
</script>

<style scoped>
.tuwen-kuai--tu {
  display: block;
}
</style>
