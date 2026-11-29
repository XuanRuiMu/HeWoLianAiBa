<template>
  <img
    v-if="shiTu"
    class="touxiang"
    role="img"
    draggable="false"
    :src="tuDiZhi"
    :alt="tiHuanWenBen"
    loading="lazy"
    decoding="async"
    @error="chuLiError"
  />
  <span
    v-else
    class="touxiang touxiang--zi"
    role="img"
    draggable="false"
    :aria-label="tiHuanWenBen"
    >{{ moRenZi }}</span>
</template>

<script lang="ts">
export const MoRenZi = { jiaose: '?', yonghu: '?', duiju: '?' } as const
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { shiTuPianDiZhi } from '@/utils/头像'

const props = defineProps<{
  touXiang?: string | null
  moRenZi?: string
  shenFen?: 'jiaose' | 'yonghu' | 'duiju'
}>()

const chuCuoWu = defineEmits<{ error: [] }>()
const jiaZaiShiBai = ref(false)

function chuLiError() {
  jiaZaiShiBai.value = true
  chuCuoWu('error')
}

watch(
  () => props.touXiang,
  () => {
    jiaZaiShiBai.value = false
  },
)

const shiTu = computed(() => shiTuPianDiZhi(props.touXiang) && !jiaZaiShiBai.value)
const tuDiZhi = computed(() => props.touXiang ?? '')
const moRenZi = computed(
  () => props.moRenZi?.trim() || (props.shenFen ? MoRenZi[props.shenFen] : ''),
)
const tiHuanWenBen = huoQuFanYi('haoYou', 'touXiang')
</script>

<style scoped>
.touxiang {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
}

.touxiang--zi {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  white-space: nowrap;
}
</style>
