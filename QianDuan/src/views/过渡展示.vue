<template>
  <section class="guodu-zhanshi">
    <header class="zhanshi-tou">
      <h1 class="zhanshi-biaoti">过渡页独立展示</h1>
      <p class="zhanshi-shuoming">独立观察页：不参与任何跳转，仅用于观察过渡动画与就绪握手</p>
    </header>

    <div class="zhanshi-yulan">
      <canvas ref="huabu" class="zhanshi-huabu" :style="画布样式"></canvas>
    </div>

    <div class="zhanshi-kongzhi">
      <button type="button" class="zhanshi-anniu" @click="puTongBoFang">播放一次</button>
      <button
        type="button"
        class="zhanshi-anniu"
        :class="{ 'zhanshi-anniu-xuanzhong': 走满全程 }"
        @click="quanChengBoFang"
      >
        走满全程
      </button>
      <button type="button" class="zhanshi-anniu" @click="tiQianShangBao">立即上报就绪</button>
      <button type="button" class="zhanshi-anniu" @click="quanPingBoFang">全屏真实播放</button>
      <button type="button" class="zhanshi-anniu" @click="tingZhiBoFang">归零</button>
      <button
        v-for="项 in 配色项表"
        :key="项.键"
        type="button"
        class="zhanshi-anniu"
        :class="{ 'zhanshi-anniu-xuanzhong': 配色键 === 项.键 }"
        @click="qieHuanPeiSe(项.键)"
      >
        {{ 项.名 }}
      </button>
      <label class="zhanshi-huakua">
        取样尺寸
        <select v-model="取样键" class="zhanshi-xuanze">
          <option value="跟随">跟随容器</option>
          <option value="手机">手机尺寸</option>
          <option value="桌面">桌面尺寸</option>
        </select>
      </label>
      <label class="zhanshi-huakua">
        就绪延迟
        <select v-model.number="就绪延迟秒" class="zhanshi-xuanze">
          <option :value="0">0秒（缓存命中）</option>
          <option :value="1">1秒</option>
          <option :value="3">3秒</option>
          <option :value="8">8秒</option>
          <option :value="-1">不报就绪</option>
        </select>
      </label>
      <label class="zhanshi-huakua">
        入场 {{ 定入场.toFixed(2) }}
        <input
          v-model.number="定入场"
          class="zhanshi-huakua-kong"
          type="range"
          min="0"
          max="1"
          step="0.01"
          @input="dingGeRuChang"
        />
      </label>
      <label class="zhanshi-huakua">
        退场 {{ 定退场.toFixed(2) }}
        <input
          v-model.number="定退场"
          class="zhanshi-huakua-kong"
          type="range"
          min="0"
          max="1"
          step="0.01"
          @input="dingGeTuiChang"
        />
      </label>
    </div>

    <dl class="zhanshi-dushu">
      <div class="dushu-xiang">
        <dt class="dushu-jian">阶段</dt>
        <dd class="dushu-zhi">{{ jieDuanWenBen }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">入场进度</dt>
        <dd class="dushu-zhi">{{ ruChangJinDuWenBen }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">退场进度</dt>
        <dd class="dushu-zhi">{{ tuiChangJinDuWenBen }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">就绪上报</dt>
        <dd class="dushu-zhi">{{ jiuXuWenBen }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">素材秒</dt>
        <dd class="dushu-zhi">{{ ruChangYiBoHaoMiao }} ms</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">退场时长</dt>
        <dd class="dushu-zhi">{{ tuiChangShiChangHaoMiao }} ms</dd>
      </div>
    </dl>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  GuoDuTuiChangHaoMiao,
  GuoDuTuiChangShouWeiHaoMiao,
  boFangYanShiGuoDu,
  type GuoDuJieDuan,
} from '@/router/预取'
import { 建渲染器, 取覆盖表, 取覆盖时刻, 配色表, type 渲染器 } from '@/components/页面过渡/过渡渲染'

const 取样表: Record<string, { 宽: number; 高: number }> = {
  手机: { 宽: 390, 高: 844 },
  桌面: { 宽: 1440, 高: 900 },
}

const 配色项表 = [
  { 键: '深' as const, 名: '深色方案' },
  { 键: '浅' as const, 名: '浅色方案' },
]

const huabu = ref<HTMLCanvasElement | null>(null)
const 配色键 = ref<'深' | '浅'>('深')
const 就绪延迟秒 = ref(3)
const 取样键 = ref('跟随')
const 定入场 = ref(1)
const 定退场 = ref(0)
const 定帧 = ref(false)

const 画布样式 = computed(() => {
  const 底 = 配色表[配色键.value].底
  const 样 = 取样表[取样键.value]
  if (!样) return { background: 底 }
  return { width: 样.宽 + 'px', height: 样.高 + 'px', right: 'auto', bottom: 'auto', background: 底 }
})

const jieDuan = ref<GuoDuJieDuan>('guanBi')
const ruChangQiDian = ref(0)
const tuiChangQiDian = ref(0)
const tuiChangShiChang = ref(0)
const dongJieJinDu = ref(0)
const jiuXu = ref(false)
const xianZai = ref(Date.now())
const 走满全程 = ref(false)
const 收场入场 = ref(0)
const 收场退场 = ref(0)

let ranran: 渲染器 | null = null
let zhen: number | null = null
let jiuXuDingShiQi: ReturnType<typeof setTimeout> | null = null

const 当前进 = ref(0)
const 批次 = ref(1)

const dangQianBi = computed(() => {
  const 样 = 取样表[取样键.value]
  if (样) return 样.宽 / 样.高
  return (window.innerWidth || 1280) / (window.innerHeight || 720)
})

const ruChangJinDu = computed(() => {
  if (定帧.value) return 定入场.value
  if (jieDuan.value === 'guanBi') return 收场入场.value
  if (jieDuan.value === 'tuiChang') return dongJieJinDu.value
  return 当前进.value
})

const tuiChangJinDu = computed(() => {
  if (定帧.value) return 定退场.value
  if (jieDuan.value === 'guanBi') return 收场退场.value
  if (jieDuan.value !== 'tuiChang') return 0
  return 夹((xianZai.value - tuiChangQiDian.value) / Math.max(1, tuiChangShiChang.value))
})

const jieDuanWenBen = computed(() => {
  if (定帧.value) return '定格'
  if (jieDuan.value === 'ruChang') return '入场'
  if (jieDuan.value === 'tuiChang') return '退场'
  return '关闭'
})

const ruChangJinDuWenBen = computed(() => ruChangJinDu.value.toFixed(3))
const tuiChangJinDuWenBen = computed(() => tuiChangJinDu.value.toFixed(3))
const jiuXuWenBen = computed(() => (jiuXu.value ? '已上报' : '等待中'))
const ruChangYiBoHaoMiao = computed(() =>
  Math.round(取覆盖时刻(ruChangJinDu.value, 取覆盖表(dangQianBi.value)) * 1000),
)
const tuiChangShiChangHaoMiao = computed(() => Math.round(tuiChangShiChang.value))

function 夹(zhi: number): number {
  return Math.min(1, Math.max(0, zhi))
}

function qingLiDingShiQi(): void {
  if (jiuXuDingShiQi === null) return
  clearTimeout(jiuXuDingShiQi)
  jiuXuDingShiQi = null
}

function tingZhiZhen(): void {
  if (zhen !== null) {
    cancelAnimationFrame(zhen)
    zhen = null
  }
}

function chiCunHuaBu(): void {
  const 画 = huabu.value
  if (!画 || !ranran) return
  const ju = 画.getBoundingClientRect()
  const 宽 = Math.max(1, Math.round(ju.width))
  const 高 = Math.max(1, Math.round(ju.height))
  ranran.设尺寸(宽, 高, window.devicePixelRatio || 1)
}

function huiZhi(): void {
  if (!ranran) return
  const peiSe = 配色表[配色键.value]
  if (定帧.value) {
    ranran.画(定入场.value, 定退场.value, peiSe, 批次.value, true)
    return
  }
  if (jieDuan.value === 'ruChang') {
    当前进.value = ranran.取入场进度(jiuXu.value, 批次.value)
    ranran.画(当前进.value, null, peiSe, 批次.value, jiuXu.value)
    if (
      jiuXu.value &&
      Date.now() - ruChangQiDian.value >= GuoDuTuiChangShouWeiHaoMiao &&
      (!走满全程.value || 当前进.value >= 1 - 1e-9)
    ) {
      tuiChang()
    }
    return
  }
  if (jieDuan.value === 'tuiChang') {
    ranran.画(dongJieJinDu.value, tuiChangJinDu.value, peiSe, 批次.value, true)
  }
}

function dingGe(): void {
  qingLiDingShiQi()
  收场入场.value = 0
  收场退场.value = 0
  tingZhiZhen()
  jieDuan.value = 'guanBi'
  定帧.value = true
  chiCunHuaBu()
  huiZhi()
}

function dingGeRuChang(): void {
  定退场.value = 0
  dingGe()
}

function dingGeTuiChang(): void {
  if (定入场.value >= 1) 定入场.value = 1
  dingGe()
}

function xunHuan(): void {
  zhen = null
  xianZai.value = Date.now()
  huiZhi()
  if (jieDuan.value === 'tuiChang' && tuiChangJinDu.value >= 1) {
    收场入场.value = dongJieJinDu.value
    收场退场.value = 1
    jieDuan.value = 'guanBi'
    return
  }
  if (jieDuan.value !== 'guanBi') zhen = requestAnimationFrame(xunHuan)
}

function kaiZhen(): void {
  tingZhiZhen()
  zhen = requestAnimationFrame(xunHuan)
}

function tuiChang(): void {
  if (jieDuan.value !== 'ruChang') return
  tuiChangQiDian.value = Date.now()
  tuiChangShiChang.value = GuoDuTuiChangHaoMiao
  dongJieJinDu.value = 夹(当前进.value)
  jieDuan.value = 'tuiChang'
  kaiZhen()
}

function shangBaoJiuXu(): void {
  if (jieDuan.value !== 'ruChang' || jiuXu.value) return
  jiuXu.value = true
}

function tiQianShangBao(): void {
  qingLiDingShiQi()
  shangBaoJiuXu()
}

function puTongBoFang(): void {
  if (jieDuan.value === 'ruChang' || jieDuan.value === 'tuiChang') return
  走满全程.value = false
  boFang()
}

function quanChengBoFang(): void {
  if (jieDuan.value === 'ruChang' || jieDuan.value === 'tuiChang') return
  走满全程.value = true
  boFang()
}

function boFang(): void {
  qingLiDingShiQi()
  tingZhiZhen()
  jiuXu.value = false
  收场入场.value = 0
  收场退场.value = 0
  定帧.value = false
  批次.value += 1
  当前进.value = 0
  jieDuan.value = 'ruChang'
  ruChangQiDian.value = Date.now()
  tuiChangQiDian.value = 0
  tuiChangShiChang.value = 0
  dongJieJinDu.value = 0
  xianZai.value = ruChangQiDian.value
  kaiZhen()
  if (就绪延迟秒.value >= 0) jiuXuDingShiQi = setTimeout(shangBaoJiuXu, 就绪延迟秒.value * 1000)
}

function quanPingBoFang(): void {
  qingLiDingShiQi()
  tingZhiZhen()
  jieDuan.value = 'guanBi'
  boFangYanShiGuoDu(Math.max(0, 就绪延迟秒.value) * 1000)
}

function tingZhiBoFang(): void {
  qingLiDingShiQi()
  tingZhiZhen()
  jieDuan.value = 'guanBi'
  jiuXu.value = false
  走满全程.value = false
  收场入场.value = 0
  收场退场.value = 0
  tuiChangShiChang.value = 0
  dongJieJinDu.value = 0
  定入场.value = 0
  定退场.value = 0
  dingGe()
}

function qieHuanPeiSe(键: '深' | '浅'): void {
  配色键.value = 键
  huiZhi()
}

function bianHuaChiCun(): void {
  chiCunHuaBu()
  if (jieDuan.value !== 'guanBi' || 定帧.value) huiZhi()
}

watch(取样键, async () => {
  await nextTick()
  chiCunHuaBu()
  huiZhi()
})

onMounted(() => {
  const 画 = huabu.value
  if (!画) return
  try {
    ranran = 建渲染器(画)
  } catch {
    ranran = null
    return
  }
  chiCunHuaBu()
  window.addEventListener('resize', bianHuaChiCun)
})

onBeforeUnmount(() => {
  qingLiDingShiQi()
  tingZhiZhen()
  window.removeEventListener('resize', bianHuaChiCun)
  ranran?.释放()
  ranran = null
})
</script>

<style scoped>
.guodu-zhanshi {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-zhong);
  width: 100%;
  height: 100%;
  padding: var(--jiange-da);
  box-sizing: border-box;
  overflow: auto;
  color: #f4f1ff;
  background: #0b0a14;
}

.zhanshi-tou {
  display: flex;
  align-items: baseline;
  gap: var(--jiange-zhong);
}

.zhanshi-biaoti {
  margin: 0;
  font-size: var(--ziti-da);
}

.zhanshi-shuoming {
  margin: 0;
  font-size: var(--ziti-xiao);
  opacity: 0.7;
}

.zhanshi-yulan {
  position: relative;
  flex: 1;
  min-height: 220px;
  border-radius: var(--yuanjiao-zhong);
  overflow: auto;
  background: #14121f;
}

.zhanshi-huabu {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.zhanshi-kongzhi {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-xiao);
}

.zhanshi-anniu {
  padding: var(--jiange-xiao) var(--jiange-zhong);
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: var(--yuanjiao-xiao);
  background: rgba(255, 255, 255, 0.08);
  color: inherit;
  font-size: var(--ziti-zhong);
  cursor: pointer;
}

.zhanshi-anniu-xuanzhong {
  border-color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.26);
}

.zhanshi-huakua {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  font-size: var(--ziti-xiao);
  white-space: nowrap;
}

.zhanshi-xuanze {
  padding: var(--jiange-6) var(--jiange-xiao);
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: var(--yuanjiao-xiao);
  background: rgba(255, 255, 255, 0.08);
  color: inherit;
  font-size: var(--ziti-xiao);
}

.zhanshi-huakua-kong {
  width: 132px;
  accent-color: #f4c2d4;
}

.zhanshi-dushu {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: var(--jiange-xiao);
  margin: 0;
}

.dushu-xiang {
  display: flex;
  justify-content: space-between;
  gap: var(--jiange-xiao);
  padding: var(--jiange-6) var(--jiange-10);
  border-radius: var(--yuanjiao-xiao);
  background: rgba(255, 255, 255, 0.06);
}

.dushu-jian {
  font-size: var(--ziti-xiao);
  opacity: 0.72;
}

.dushu-zhi {
  margin: 0;
  font-size: var(--ziti-xiao);
  font-variant-numeric: tabular-nums;
}
</style>
