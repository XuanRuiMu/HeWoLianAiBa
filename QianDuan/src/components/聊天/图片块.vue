<template>
  <span class="tupian-kuai" :class="{ 'tupian-kuai--cai': 已裁 }" :style="块样式">
    <span v-if="!yiJiaZai" class="tupian-kuai-gujia" aria-hidden="true" />
    <img
      class="tupian-kuai-tu"
      :class="{ 'tupian-kuai-tu--wei-xian': !yiJiaZai }"
      :src="diZhi"
      :alt="shuoMing"
      loading="lazy"
      decoding="async"
      :style="图样式"
      @load="chuLiZaiRu"
      @error="chuLiCuoWu"
    />
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { shiBiaoQingBaoMeiTiLeiBie } from '@/utils/消息内容块'
import {
  读取墨迹边界,
  计算墨迹裁边,
  读取媒体比例,
  记录媒体比例,
  判定动图,
  图片裁边规格,
  缺省占位比,
} from '@/utils/图片墨迹'

const props = withDefaults(
  defineProps<{
    diZhi?: string | null
    shuoMing?: string
    leiBie?: string | null
    kuan?: number | null
    gao?: number | null
  }>(),
  {
    diZhi: '',
    shuoMing: '',
    leiBie: null,
    kuan: null,
    gao: null,
  },
)

const emit = defineEmits<{
  (e: 'zai-ru'): void
  (e: 'cuo-wu', shiJian: Event): void
}>()

const 块样式 = ref<Record<string, string>>({})
const 图样式 = ref<Record<string, string>>({})
const 已裁 = ref(false)
const yiJiaZai = ref(false)
const 是否表情包 = computed(() => shiBiaoQingBaoMeiTiLeiBie(props.leiBie))
let 载入代数 = 0

function 应用盒子(块宽: number, 块高: number): void {
  if (!(块宽 > 0) || !(块高 > 0)) return
  块样式.value = {
    width: `min(var(--tuwen-tu-zuidabian), ${块宽}px)`,
    aspectRatio: `${块宽} / ${块高}`,
  }
}

function 取传入尺寸(): { 宽: number; 高: number } | null {
  const 宽 = props.kuan
  const 高 = props.gao
  if (typeof 宽 !== 'number' || typeof 高 !== 'number') return null
  if (!(宽 > 0) || !(高 > 0)) return null
  return { 宽, 高 }
}

function 回填占位(地址: string): void {
  const 传入 = 取传入尺寸()
  if (传入) {
    const 缩放 = Math.min(1, 图片裁边规格.最大边长 / 传入.宽, 图片裁边规格.最大边长 / 传入.高)
    应用盒子(传入.宽 * 缩放, 传入.高 * 缩放)
    return
  }
  const 已知 = 读取媒体比例(地址)
  if (已知) {
    const 缩放 = Math.min(1, 图片裁边规格.最大边长 / 已知.宽, 图片裁边规格.最大边长 / 已知.高)
    应用盒子(已知.宽 * 缩放 * 已知.墨迹宽比, 已知.高 * 缩放 * 已知.墨迹高比)
    return
  }
  const 比 = 是否表情包.value ? 缺省占位比.表情包 : 缺省占位比.图片
  块样式.value =
    比 >= 1
      ? { width: 'var(--tuwen-tu-zuidabian)', aspectRatio: String(比) }
      : { height: 'var(--tuwen-tu-zuidabian)', aspectRatio: String(比) }
}

function 回填宽高比(): void {
  块样式.value = {}
}

function 裁透明留白(图: HTMLImageElement): ReturnType<typeof 计算墨迹裁边> {
  const 图宽 = 图.naturalWidth
  const 图高 = 图.naturalHeight
  if (!(图宽 > 0) || !(图高 > 0)) return null
  const 画布 = document.createElement('canvas')
  const 上下文 = 画布.getContext('2d', { willReadFrequently: true })
  if (!上下文) return null
  const 边界 = 读取墨迹边界(图, 上下文)
  if (!边界) return null
  const 结果 = 计算墨迹裁边({
    原图宽: 图宽,
    原图高: 图高,
    边界,
    最大边长: 图片裁边规格.最大边长,
    最小留白: 图片裁边规格.最小留白,
    最大留白比: 图片裁边规格.最大留白比,
  })
  if (!结果) return null
  块样式.value = {
    width: `${结果.块宽}px`,
    height: `${结果.块高}px`,
    aspectRatio: `${结果.块宽} / ${结果.块高}`,
  }
  图样式.value = {
    width: `${结果.显示宽}px`,
    height: `${结果.显示高}px`,
    left: `${-结果.裁左}px`,
    top: `${-结果.裁上}px`,
  }
  已裁.value = true
  return 结果
}

async function chuLiZaiRu(shiJian: Event): Promise<void> {
  const 图 = shiJian.target
  if (!(图 instanceof HTMLImageElement)) return
  const 代数 = 载入代数
  const 地址 = props.diZhi ?? ''
  const 动图 = 是否表情包.value ? await 判定动图(地址) : false
  if (代数 !== 载入代数) return
  const 结果 = 是否表情包.value && !动图 ? 裁透明留白(图) : null
  if (结果) {
    记录媒体比例(地址, 图.naturalWidth, 图.naturalHeight, 结果.块宽 / 结果.显示宽, 结果.块高 / 结果.显示高)
  } else {
    回填宽高比()
    记录媒体比例(地址, 图.naturalWidth, 图.naturalHeight)
  }
  yiJiaZai.value = true
  emit('zai-ru')
}

function chuLiCuoWu(shiJian: Event): void {
  yiJiaZai.value = true
  emit('cuo-wu', shiJian)
}

watch(
  () => props.diZhi,
  () => {
    载入代数 += 1
    yiJiaZai.value = false
    已裁.value = false
    图样式.value = {}
    回填占位(props.diZhi ?? '')
  },
  { immediate: true },
)

watch(
  () => [props.kuan, props.gao] as const,
  () => {
    if (yiJiaZai.value) return
    回填占位(props.diZhi ?? '')
  },
)
</script>

<style scoped>
.tupian-kuai {
  position: relative;
  display: block;
  line-height: 0;
}

.tupian-kuai-tu {
  display: block;
  max-width: var(--tuwen-tu-zuidabian);
  max-height: var(--tuwen-tu-zuidabian);
  border-radius: var(--yuanjiao-xiao);
  cursor: zoom-in;
  -webkit-touch-callout: none;
}

.tupian-kuai-tu--wei-xian {
  position: absolute;
  left: 0;
  top: 0;
  visibility: hidden;
}

.tupian-kuai-gujia {
  display: block;
  width: 100%;
  height: 100%;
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
  .tupian-kuai-gujia {
    animation: none;
  }
}

.tupian-kuai--cai {
  position: relative;
  overflow: hidden;
  border-radius: var(--yuanjiao-xiao);
}

.tupian-kuai--cai .tupian-kuai-tu {
  position: absolute;
  max-width: none;
  max-height: none;
}
</style>
