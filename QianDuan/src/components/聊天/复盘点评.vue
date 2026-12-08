<template>
  <div
    class="fupan-pizhu-xiangmu"
    :class="[
      {
        'yonghu-pizhu': faSongZheLeiXing === 'yonghu',
        'jiaose-pizhu': faSongZheLeiXing === 'jiaose',
        'pizhu-positive': qingGanLeiXing === 'positive',
        'pizhu-negative': qingGanLeiXing === 'negative',
        'pizhu-neutral': qingGanLeiXing === 'neutral',
      },
      leiXing === 'duan' ? 'pizhu-duan-ji' : 'pizhu-ju-ji',
    ]"
    :data-testid="`fu-pan-${leiXing}-pi-zhu`"
  >
    <div class="fupan-pizhu-qipao">
      <span class="fupan-pizhu-biaoqian">{{ biaoQian }}</span>
      <span class="fupan-pizhu-neirong">{{ xiang.nei_rong }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import type { PiZhuXiang } from '@/composables/use复盘'

const props = defineProps<{
  xiang: PiZhuXiang
  faSongZheLeiXing: string
  qingGanLeiXing: 'positive' | 'negative' | 'neutral'
  leiXing: 'ju' | 'duan'
}>()

const biaoQian = computed(() =>
  huoQuFanYi(
    'zhanJi',
    props.leiXing === 'duan' ? 'fuPanDuanPiZhuBiaoQian' : 'fuPanJuPiZhuBiaoQian',
  ),
)
</script>

<style scoped>
.fupan-pizhu-xiangmu {
  display: flex;
  margin-bottom: var(--jiange-12);
  margin-top: calc(var(--jiange-xiao) * -1);
  padding: 0 calc(var(--jiange-da) * 2 + var(--jiange-2));
}

.fupan-pizhu-xiangmu.yonghu-pizhu {
  justify-content: flex-end;
}

.fupan-pizhu-xiangmu.jiaose-pizhu {
  justify-content: flex-start;
}

.fupan-pizhu-qipao {
  max-width: min(calc(100% - 126px), 520px);
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: 8px;
  background: rgba(108, 92, 231, 0.12);
  border: 1px solid rgba(108, 92, 231, 0.25);
  border-left-width: 3px;
  font-size: 13px;
  line-height: 1.5;
  word-break: break-word;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
}

.fupan-pizhu-xiangmu.pizhu-ju-ji {
  margin-top: calc(var(--jiange-4) * -1);
  margin-bottom: var(--jiange-xiao);
}

.fupan-pizhu-xiangmu.pizhu-ju-ji .fupan-pizhu-qipao {
  border-left-width: 2px;
  border-style: dashed;
  font-size: 12.5px;
  opacity: 0.92;
}

.fupan-pizhu-xiangmu.pizhu-ju-ji .fupan-pizhu-biaoqian {
  font-size: 10.5px;
  font-weight: 600;
  opacity: 0.85;
}

.fupan-pizhu-xiangmu.pizhu-duan-ji {
  margin-top: var(--jiange-4);
  margin-bottom: var(--jiange-zhong);
}

.fupan-pizhu-xiangmu.pizhu-duan-ji .fupan-pizhu-qipao {
  border-left-width: 4px;
  border-style: solid;
  box-shadow: 0 1px 10px rgba(108, 92, 231, 0.16);
}

.fupan-pizhu-xiangmu.pizhu-duan-ji .fupan-pizhu-biaoqian {
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.fupan-pizhu-xiangmu.pizhu-positive .fupan-pizhu-qipao {
  background: rgba(76, 175, 80, 0.1);
  border-color: rgba(76, 175, 80, 0.3);
  border-left-color: #4caf50;
}

.fupan-pizhu-xiangmu.pizhu-positive .fupan-pizhu-biaoqian {
  color: #4caf50;
}

.fupan-pizhu-xiangmu.pizhu-negative .fupan-pizhu-qipao {
  background: rgba(244, 67, 54, 0.1);
  border-color: rgba(244, 67, 54, 0.3);
  border-left-color: #f44336;
}

.fupan-pizhu-xiangmu.pizhu-negative .fupan-pizhu-biaoqian {
  color: #f44336;
}

.fupan-pizhu-xiangmu.pizhu-neutral .fupan-pizhu-qipao {
  background: rgba(158, 158, 158, 0.1);
  border-color: rgba(158, 158, 158, 0.3);
  border-left-color: #9e9e9e;
}

.fupan-pizhu-xiangmu.pizhu-neutral .fupan-pizhu-biaoqian {
  color: #757575;
}

.fupan-pizhu-biaoqian {
  font-size: 11px;
  font-weight: 700;
  color: var(--yanse-zhanji, #6c5ce7);
  flex-shrink: 0;
}

.fupan-pizhu-neirong {
  color: var(--wenben-zhuse);
  white-space: pre-wrap;
}

@media (max-width: 480px) {
  .fupan-pizhu-qipao {
    max-width: min(calc(100% - 120px), 420px);
  }
}
</style>
