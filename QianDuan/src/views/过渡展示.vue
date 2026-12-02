<template>
  <section class="guodu-zhanshi">
    <header class="zhanshi-tou">
      <h1 class="zhanshi-biaoti">过渡页独立展示</h1>
      <p class="zhanshi-shuoming">独立观察页：不参与任何跳转，仅用于观察过渡动画与就绪握手</p>
    </header>

    <div class="zhanshi-yulan">
      <canvas ref="huabu" class="zhanshi-huabu"></canvas>
    </div>

    <div class="zhanshi-kongzhi">
      <button type="button" class="zhanshi-anniu" @click="boFang">播放一次</button>
      <button type="button" class="zhanshi-anniu" @click="tiQianShangBao">立即上报就绪</button>
      <button type="button" class="zhanshi-anniu" @click="quanPingBoFang">全屏真实播放</button>
      <button type="button" class="zhanshi-anniu" @click="tingZhiBoFang">归零</button>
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
        <dt class="dushu-jian">入场已播</dt>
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
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  GuoDuRuChangHaoMiao,
  GuoDuRuChangZuiDuanHaoMiao,
  GuoDuTuiChangHaoMiao,
  boFangYanShiGuoDu,
  type GuoDuJieDuan,
} from '@/router/预取'
import { 建渲染器, 取配色, type 渲染器 } from '@/components/页面过渡/过渡渲染'
import { 使用主题仓库, 浅色值 } from '@/stores/主题'

const MoNiJiuXuHaoMiao = 260

const huabu = ref<HTMLCanvasElement | null>(null)
const 主题仓库 = 使用主题仓库()
const shiQianSe = computed(() => 主题仓库.dangQianZhuti === 浅色值)

const jieDuan = ref<GuoDuJieDuan>('guanBi')
const ruChangQiDian = ref(0)
const tuiChangQiDian = ref(0)
const tuiChangShiChang = ref(0)
const dongJieJinDu = ref(0)
const jiuXu = ref(false)
const xianZai = ref(Date.now())

let ranran: 渲染器 | null = null
let zhen: number | null = null
let jiuXuDingShiQi: ReturnType<typeof setTimeout> | null = null

const ruChangJinDu = computed(() => {
  if (jieDuan.value === 'guanBi') return 0
  if (jieDuan.value === 'tuiChang') return dongJieJinDu.value
  return 夹((xianZai.value - ruChangQiDian.value) / GuoDuRuChangHaoMiao)
})

const tuiChangJinDu = computed(() => {
  if (jieDuan.value !== 'tuiChang') return 0
  return 夹((xianZai.value - tuiChangQiDian.value) / Math.max(1, tuiChangShiChang.value))
})

const jieDuanWenBen = computed(() => {
  if (jieDuan.value === 'ruChang') return '入场'
  if (jieDuan.value === 'tuiChang') return '退场'
  return '关闭'
})

const ruChangJinDuWenBen = computed(() => ruChangJinDu.value.toFixed(3))
const tuiChangJinDuWenBen = computed(() => tuiChangJinDu.value.toFixed(3))
const jiuXuWenBen = computed(() => (jiuXu.value ? '已上报' : '等待中'))
const ruChangYiBoHaoMiao = computed(() => Math.round(ruChangJinDu.value * GuoDuRuChangHaoMiao))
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
  const peiSe = 取配色(shiQianSe.value)
  if (jieDuan.value === 'ruChang') {
    ranran.画(ruChangJinDu.value, null, peiSe)
    return
  }
  if (jieDuan.value === 'tuiChang') {
    ranran.画(dongJieJinDu.value, tuiChangJinDu.value, peiSe)
  }
}

function xunHuan(): void {
  zhen = null
  xianZai.value = Date.now()
  huiZhi()
  if (jieDuan.value === 'tuiChang' && tuiChangJinDu.value >= 1) {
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
  dongJieJinDu.value = 夹((tuiChangQiDian.value - ruChangQiDian.value) / GuoDuRuChangHaoMiao)
  jieDuan.value = 'tuiChang'
  kaiZhen()
}

function shangBaoJiuXu(): void {
  if (jieDuan.value !== 'ruChang' || jiuXu.value) return
  jiuXu.value = true
  const zuiZaoTuiChang = ruChangQiDian.value + GuoDuRuChangZuiDuanHaoMiao
  jiuXuDingShiQi = setTimeout(tuiChang, Math.max(0, zuiZaoTuiChang - Date.now()))
}

function tiQianShangBao(): void {
  qingLiDingShiQi()
  shangBaoJiuXu()
}

function boFang(): void {
  qingLiDingShiQi()
  tingZhiZhen()
  jiuXu.value = false
  jieDuan.value = 'ruChang'
  ruChangQiDian.value = Date.now()
  tuiChangQiDian.value = 0
  tuiChangShiChang.value = 0
  dongJieJinDu.value = 0
  xianZai.value = ruChangQiDian.value
  kaiZhen()
  jiuXuDingShiQi = setTimeout(shangBaoJiuXu, MoNiJiuXuHaoMiao)
}

function quanPingBoFang(): void {
  qingLiDingShiQi()
  tingZhiZhen()
  jieDuan.value = 'guanBi'
  boFangYanShiGuoDu(MoNiJiuXuHaoMiao)
}

function tingZhiBoFang(): void {
  qingLiDingShiQi()
  tingZhiZhen()
  jieDuan.value = 'guanBi'
  jiuXu.value = false
  tuiChangShiChang.value = 0
  dongJieJinDu.value = 0
}

function bianHuaChiCun(): void {
  chiCunHuaBu()
  if (jieDuan.value !== 'guanBi') huiZhi()
}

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
  overflow: hidden;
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
