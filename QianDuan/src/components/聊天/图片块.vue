<template>
  <span class="tupian-kuai" :class="{ 'tupian-kuai--cai': 已裁 }" :style="块样式">
    <img
      class="tupian-kuai-tu"
      :src="diZhi"
      :alt="shuoMing"
      loading="lazy"
      decoding="async"
      :style="图样式"
      @load="chuLiZaiRu"
      @error="emit('cuo-wu', $event)"
    />
  </span>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { shiBiaoQingBaoMeiTiLeiBie } from '@/utils/消息内容块'
import { 读取墨迹边界, 计算墨迹裁边 } from '@/utils/图片墨迹'

const props = withDefaults(
  defineProps<{
    diZhi?: string | null
    shuoMing?: string
    leiBie?: string | null
  }>(),
  {
    diZhi: '',
    shuoMing: '',
    leiBie: null,
  },
)

const emit = defineEmits<{
  (e: 'zai-ru'): void
  (e: 'cuo-wu', shiJian: Event): void
}>()

const 最小裁边留白 = 6
const 最大裁边占比 = 0.3

const 块样式 = ref<Record<string, string>>({})
const 图样式 = ref<Record<string, string>>({})
const 已裁 = ref(false)

function 回填宽高比(宽: number, 高: number): void {
  if (!(宽 > 0) || !(高 > 0)) return
  块样式.value = { ...块样式.value, aspectRatio: `${宽} / ${高}` }
}

function 裁透明留白(图: HTMLImageElement): boolean {
  const 图宽 = 图.naturalWidth
  const 图高 = 图.naturalHeight
  if (!(图宽 > 0) || !(图高 > 0)) return false
  const 最大边长 = parseFloat(getComputedStyle(图).maxWidth)
  const 画布 = document.createElement('canvas')
  const 上下文 = 画布.getContext('2d', { willReadFrequently: true })
  if (!上下文) return false
  const 边界 = 读取墨迹边界(图, 上下文)
  if (!边界) return false
  const 结果 = 计算墨迹裁边({
    原图宽: 图宽,
    原图高: 图高,
    边界,
    最大边长,
    最小留白: 最小裁边留白,
    最大留白比: 最大裁边占比,
  })
  if (!结果) return false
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
  return true
}

function chuLiZaiRu(shiJian: Event): void {
  const 图 = shiJian.target
  if (图 instanceof HTMLImageElement) {
    const 已裁边 = shiBiaoQingBaoMeiTiLeiBie(props.leiBie) && 裁透明留白(图)
    if (!已裁边) 回填宽高比(图.naturalWidth, 图.naturalHeight)
  }
  emit('zai-ru')
}
</script>

<style scoped>
.tupian-kuai {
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
