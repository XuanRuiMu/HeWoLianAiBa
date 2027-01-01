<template>
  <span ref="neiLianYuanSu" class="wenben-neilian"><span class="wenben-neilian-jixian" aria-hidden="true" /><template v-for="(pian, xiaBiao) in pianDuanLieBiao" :key="xiaBiao"><span v-if="pian.leiXing === 'weiXinBiaoQing'" class="wenben-neilian-biaoqing-kuai" :style="表情框样式"><img class="wenben-neilian-biaoqing" :src="weiXinXiaoBiaoQingURL(pian.neiRong) || ''" :alt="pian.neiRong" :title="pian.neiRong" loading="lazy" decoding="async" :style="tuPianYangShi[xiaBiao]" @load="gengXinKeJianHeJi" /></span><span v-else class="wenben-neilian-wenzi" :style="wenZiYangShi[xiaBiao]">{{ pian.neiRong }}</span></template></span>
</template>

<script lang="ts">
export function 计算字体上升(首行高: number, 字体上: number, 字体下: number, 垂直偏移: number): number {
  return (首行高 + 字体上 - 字体下) / 2 + 垂直偏移
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { weiXinXiaoBiaoQingURL } from '@/config/微信原生表情'
import { qieFenWenBenWeiXinBiaoQing } from '@/utils/微信小表情渲染'
import { 计算图片可见几何, 计算文字可见几何, 片段元素序号表 } from '@/utils/聊天可见内容'
import { 读取墨迹边界 } from '@/utils/图片墨迹'

const props = defineProps<{
  neiRong: string
}>()

const 前导空行 = /^(?:[^\S\r\n]*(?:\r\n|\r|\n))+/

const pianDuanLieBiao = computed(() => {
  const 片段们 = qieFenWenBenWeiXinBiaoQing(props.neiRong)
  const 首段 = 片段们[0]
  if (首段?.leiXing === 'wenZi' && 前导空行.test(首段.neiRong)) {
    片段们[0] = { ...首段, neiRong: 首段.neiRong.replace(前导空行, '') }
  }
  return 片段们
})
const 文字片段序号 = computed(() => 片段元素序号表(pianDuanLieBiao.value, 'wenZi'))
const 表情片段序号 = computed(() => 片段元素序号表(pianDuanLieBiao.value, 'weiXinBiaoQing'))
const neiLianYuanSu = ref<HTMLElement | null>(null)
const wenZiYangShi = reactive<Record<number, Record<string, string>>>({})
const tuPianYangShi = reactive<Record<number, Record<string, string>>>({})
const 表情框样式 = ref<Record<string, string> | undefined>(undefined)
let 字体框高 = 0
let 字体上升 = 0
let 尺寸观察: ResizeObserver | null = null
let 动画帧 = 0

function 安排量测(): void {
  if (动画帧) cancelAnimationFrame(动画帧)
  动画帧 = requestAnimationFrame(() => {
    动画帧 = 0
    gengXinKeJianHeJi()
  })
}

function 建立量测环境(): { 根: HTMLElement; 画布: HTMLCanvasElement; 上下文: CanvasRenderingContext2D } | null {
  const 根 = neiLianYuanSu.value
  if (!根) return null
  const 画布 = document.createElement('canvas')
  const 上下文 = 画布.getContext('2d', { willReadFrequently: true })
  return 上下文 ? { 根, 画布, 上下文 } : null
}

function 设置文字样式(
  元素: HTMLElement,
  序号: number,
  上下文: CanvasRenderingContext2D,
): { 可见高: number; 垂直偏移: number; 字体上: number; 字体下: number } {
  const 文本 = 元素.textContent ?? ''
  if (!文本) return { 可见高: 0, 垂直偏移: 0, 字体上: 0, 字体下: 0 }
  const 样式 = getComputedStyle(元素)
  上下文.font = `${样式.fontStyle} ${样式.fontWeight} ${样式.fontSize} ${样式.fontFamily}`
  const 度量 = 上下文.measureText(文本)
  if (typeof 度量.actualBoundingBoxAscent !== 'number' || typeof 度量.actualBoundingBoxDescent !== 'number') {
    return { 可见高: 0, 垂直偏移: 0, 字体上: 0, 字体下: 0 }
  }
  const 几何 = 计算文字可见几何({
    行高: parseFloat(样式.lineHeight),
    字体上: 度量.fontBoundingBoxAscent,
    字体下: 度量.fontBoundingBoxDescent,
    笔画上: 度量.actualBoundingBoxAscent,
    笔画下: 度量.actualBoundingBoxDescent,
  })
  wenZiYangShi[序号] = Math.abs(几何.垂直偏移) > 0.05 ? { position: 'relative', top: `${几何.垂直偏移}px` } : {}
  return {
    可见高: 几何.可见高度,
    垂直偏移: 几何.垂直偏移,
    字体上: typeof 度量.fontBoundingBoxAscent === 'number' ? 度量.fontBoundingBoxAscent : 0,
    字体下: typeof 度量.fontBoundingBoxDescent === 'number' ? 度量.fontBoundingBoxDescent : 0,
  }
}

function 量测字体框(元素: HTMLElement, 字体上: number, 字体下: number, 垂直偏移: number): void {
  if (字体框高 > 0) return
  const 范围 = document.createRange()
  范围.selectNodeContents(元素)
  const 矩形们 = [...范围.getClientRects()]
  const 首行 = 矩形们[0]
  if (!首行 || 首行.height <= 0) return
  字体框高 = 首行.height
  字体上升 = 字体上 > 0 ? 计算字体上升(首行.height, 字体上, 字体下, 垂直偏移) : 0
}

function 量测文字(): number {
  const 环境 = 建立量测环境()
  if (!环境) return 0
  const { 根, 上下文 } = 环境
  let 共同可见高 = 0
  const 序号表 = 文字片段序号.value
  根.querySelectorAll<HTMLElement>('.wenben-neilian-wenzi').forEach((元素, 序) => {
    const 序号 = 序号表[序]
    if (序号 === undefined) return
    if ((元素.textContent ?? '') === '') {
      wenZiYangShi[序号] = {}
      return
    }
    const 度量 = 设置文字样式(元素, 序号, 上下文)
    量测字体框(元素, 度量.字体上, 度量.字体下, 度量.垂直偏移)
    共同可见高 = Math.max(共同可见高, 度量.可见高)
  })
  return 共同可见高
}

function 量测表情(文字可见高: number): void {
  const 环境 = 建立量测环境()
  if (!环境) return
  const { 根, 上下文 } = 环境
  const 图片元素 = 根.querySelectorAll<HTMLImageElement>('.wenben-neilian-biaoqing')
  const 序号表 = 表情片段序号.value
  图片元素.forEach((图, 序) => {
    const 序号 = 序号表[序]
    if (序号 === undefined) return
    const 边界 = 读取墨迹边界(图, 上下文)
    if (!边界) return
    const 框高 = 字体框高 > 0 ? 字体框高 : (图.parentElement ? parseFloat(getComputedStyle(图.parentElement).height) : 0)
    if (字体上升 > 0 && 框高 > 0) {
      const 新值 = {
        width: `${框高}px`,
        height: `${框高}px`,
        verticalAlign: `${(字体上升 - 框高).toFixed(3)}px`,
      }
      const 旧值 = 表情框样式.value
      if (!旧值 || 旧值.width !== 新值.width || 旧值.verticalAlign !== 新值.verticalAlign) 表情框样式.value = 新值
    }
    const 几何 = 计算图片可见几何({
      行高: 框高,
      目标可见高: 字体框高 > 0 ? 字体框高 : 文字可见高 || 框高,
      原图宽: 图.naturalWidth,
      原图高: 图.naturalHeight,
      透明边界: 边界,
    })
    tuPianYangShi[序号] = {
      width: `${几何.图片宽}px`,
      height: `${几何.图片高}px`,
      left: '0',
      top: '0',
      transform: `translate(${几何.图片左}px, ${几何.图片上}px)`,
    }
  })
}

function gengXinKeJianHeJi(): void {
  const 文字可见高 = 量测文字()
  量测表情(文字可见高)
}

watch(pianDuanLieBiao, () => {
  字体框高 = 0
  字体上升 = 0
  表情框样式.value = undefined
  for (const 键 of Object.keys(wenZiYangShi)) delete wenZiYangShi[Number(键)]
  for (const 键 of Object.keys(tuPianYangShi)) delete tuPianYangShi[Number(键)]
  void nextTick(安排量测)
}, { flush: 'post' })

function 取块级祖先(元素: HTMLElement | null): HTMLElement | null {
  let 当前 = 元素?.parentElement ?? null
  while (当前) {
    if (!getComputedStyle(当前).display.startsWith('inline')) return 当前
    当前 = 当前.parentElement
  }
  return null
}

onMounted(() => {
  const 观察目标 = 取块级祖先(neiLianYuanSu.value)
  if (typeof ResizeObserver === 'function' && 观察目标) {
    尺寸观察 = new ResizeObserver(安排量测)
    尺寸观察.observe(观察目标)
  }
  if (document.fonts?.ready) void document.fonts.ready.then(安排量测)
  安排量测()
})

onBeforeUnmount(() => {
  尺寸观察?.disconnect()
  尺寸观察 = null
  if (动画帧) cancelAnimationFrame(动画帧)
  动画帧 = 0
})
</script>

<style scoped>
/* 换行与断词由气泡容器统一声明（气泡容器的宽度不变量），这里只保留行内排版本身 */
.wenben-neilian {
  display: inline;
}

.wenben-neilian-jixian {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
}

.wenben-neilian-wenzi {
  display: inline;
}

.wenben-neilian-biaoqing-kuai {
  position: relative;
  display: inline-block;
  width: var(--wenben-biaoqing-chicun);
  height: var(--wenben-biaoqing-chicun);
  vertical-align: var(--wenben-biaoqing-chuizhi-duiqi);
}

.wenben-neilian-biaoqing {
  position: absolute;
  display: block;
  left: 0;
  top: 0;
  width: var(--wenben-biaoqing-chicun);
  height: var(--wenben-biaoqing-chicun);
  object-fit: contain;
}
</style>
