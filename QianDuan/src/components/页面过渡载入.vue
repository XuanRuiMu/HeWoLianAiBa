<template>
  <div
    v-if="zhuangTai.jieDuan !== 'guanBi'"
    class="guodu-fugai"
    :class="{ 'guodu-tuichang': zhuangTai.jieDuan === 'tuiChang' }"
    role="status"
    aria-live="polite"
  >
    <canvas ref="huabu" class="guodu-huabu"></canvas>
    <p v-if="zhuangTai.chaoShi" class="guodu-chaoshi">{{ zhuangTai.wenAn }}</p>
    <span class="guodu-pingmuwai">{{ zhuangTai.wenAn }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  guoDuZhuangTai,
  jieShuGuoDu,
  shangBaoJiuXu,
  shouHuiTuiChangQiDian,
  首帧落锚,
  取入场阶段起点,
  记入场进度,
  dengDaiHaoMiao,
  GuoDuTuiChangShouWeiHaoMiao,
} from '@/router/预取'
import { 使用主题仓库, 浅色值 } from '@/stores/主题'
import { 建渲染器, 取配色, 本批落位, 预热过渡素材, type 渲染器 } from '@/components/页面过渡/过渡渲染'
import { 等待请求空闲 } from '@/api/请求'
import { GuoDuJiuXuPeiZhi } from '@/config/站点配置'

const XinJieDianShangXianHaoMiao = 1600
const TuPianJieMaHaoMiao = 1200
const GuanJianTuPianZuiXiaoChiCun = 8

const huabu = ref<HTMLCanvasElement | null>(null)
const zhuangTai = guoDuZhuangTai
const luYouQi = useRouter()
const 主题仓库 = 使用主题仓库()
const shiQianSe = computed(() => 主题仓库.dangQianZhuti === 浅色值)

const 当前进 = ref(0)
let ranran: 渲染器 | null = null
let bangDingHuabu: HTMLCanvasElement | null = null
let zhen: number | null = null
let 退场锚点批 = -1

function tingZhi(): void {
  if (zhen !== null) {
    cancelAnimationFrame(zhen)
    zhen = null
  }
}

function gengXinChiCun(): void {
  if (!ranran || !huabu.value) return
  const 宽 = window.innerWidth || document.documentElement.clientWidth || 1280
  const 高 = window.innerHeight || document.documentElement.clientHeight || 720
  ranran.设尺寸(宽, 高, window.devicePixelRatio || 1)
}

function huiZhi(): void {
  if (!ranran) return
  let zhuang = zhuangTai.value
  if (zhuang.jieDuan === 'guanBi') {
    退场锚点批 = -1
    return
  }
  const peiSe = 取配色(shiQianSe.value)
  if (zhuang.jieDuan === 'ruChang') {
    退场锚点批 = -1
    if (zhuang.ruChangQiDian <= 0) {
      const 到点 = Date.now() - 取入场阶段起点() >= GuoDuTuiChangShouWeiHaoMiao
      if (到点 || 本批落位()) {
        首帧落锚(zhuang.banBen, Date.now())
        zhuang = zhuangTai.value
      }
    }
    当前进.value = ranran.取入场进度(zhuang.jiuXu, zhuang.banBen)
    记入场进度(当前进.value)
    ranran.画(当前进.value, null, peiSe, zhuang.banBen, zhuang.jiuXu)
    return
  }
  if (退场锚点批 !== zhuang.banBen) {
    退场锚点批 = zhuang.banBen
    if (shouHuiTuiChangQiDian(zhuang.banBen, Date.now())) zhuang = zhuangTai.value
  }
  const shiChang = Math.max(1, zhuang.tuiChangShiChang)
  const tuiJinDu = Math.min(1, Math.max(0, (Date.now() - zhuang.tuiChangQiDian) / shiChang))
  ranran.画(zhuang.dongJieJinDu, tuiJinDu, peiSe, zhuang.banBen)
  if (tuiJinDu >= 1) jieShuGuoDu(zhuang.banBen)
}

function rengZai(): boolean {
  return zhuangTai.value.jieDuan !== 'guanBi'
}

function xunHuan(): void {
  zhen = null
  if (!rengZai()) return
  huiZhi()
  if (rengZai()) zhen = requestAnimationFrame(xunHuan)
}

function kaiXunHuan(): void {
  tingZhi()
  zhen = requestAnimationFrame(xunHuan)
}

function qiDong(): void {
  const 画 = huabu.value
  if (!画) return
  if (ranran && bangDingHuabu !== 画) {
    ranran.释放()
    ranran = null
  }
  if (!ranran) {
    try {
      ranran = 建渲染器(画)
      bangDingHuabu = 画
    } catch {
      ranran = null
      return
    }
  }
  gengXinChiCun()
  huiZhi()
  kaiXunHuan()
}

function quRongQi(): HTMLElement {
  return (document.querySelector('.app-zhuti') as HTMLElement | null) ?? document.body
}

function dengDaiYiZhen(): Promise<void> {
  return new Promise((jieJue) => {
    requestAnimationFrame(() => jieJue())
  })
}

async function dengDaiXinJieDian(jiuJieDian: Set<Element>): Promise<boolean> {
  const qiDian = Date.now()
  while (Date.now() - qiDian < XinJieDianShangXianHaoMiao) {
    await dengDaiYiZhen()
    const dangQian = Array.from(quRongQi().children)
    if (dangQian.some((jieDian) => !jiuJieDian.has(jieDian))) return true
  }
  if (import.meta.env.DEV) console.warn('[过渡就绪] 未观测到目标页新节点，按超时上报')
  return false
}

async function dengDaiZiTi(): Promise<void> {
  const ziTi = document.fonts as FontFaceSet | undefined
  if (!ziTi || typeof ziTi.ready === 'undefined') return
  await ziTi.ready.catch(() => undefined)
}

async function jieMaGuanJianTuPian(): Promise<void> {
  const daiJieMa: Promise<unknown>[] = []
  for (const tuPian of Array.from(document.querySelectorAll('img'))) {
    if (typeof tuPian.decode !== 'function') continue
    if (tuPian.naturalWidth > 0) continue
    if (!tuPian.currentSrc && !tuPian.src) continue
    if (tuPian.getBoundingClientRect().width < GuanJianTuPianZuiXiaoChiCun) continue
    daiJieMa.push(tuPian.decode().catch(() => undefined))
  }
  if (!daiJieMa.length) return
  await Promise.race([Promise.all(daiJieMa), dengDaiHaoMiao(TuPianJieMaHaoMiao)])
}

async function ceJiuXu(banBen: number, tongLuJing: boolean): Promise<void> {
  const jiuJieDian = new Set<Element>(Array.from(quRongQi().children))
  try {
    await nextTick()
    if (!tongLuJing) await dengDaiXinJieDian(jiuJieDian)
    await dengDaiYiZhen()
    await dengDaiYiZhen()
    await dengDaiZiTi()
    await jieMaGuanJianTuPian()
    await 等待请求空闲(GuoDuJiuXuPeiZhi.qingQiuJingMoCiShu, GuoDuJiuXuPeiZhi.qingQiuShangXianHaoMiao)
    await dengDaiYiZhen()
  } catch (cuoWu: unknown) {
    if (import.meta.env.DEV) console.warn('[过渡就绪] 首帧探测失败', cuoWu)
  }
  shangBaoJiuXu(banBen)
}

watch(
  zhuangTai,
  (xin, 旧) => {
    if (xin.jieDuan !== 'guanBi') return
    if (旧 && 旧.jieDuan === 'tuiChang' && ranran) {
      const 进 = Math.min(1, Math.max(0, 旧.dongJieJinDu))
      ranran.画(进, 1, 取配色(shiQianSe.value), xin.banBen, true)
    }
    tingZhi()
  },
  { flush: 'pre' },
)

watch(
  zhuangTai,
  (xin) => {
    if (xin.jieDuan === 'guanBi') return
    qiDong()
  },
  { immediate: true, flush: 'post' },
)

watch(shiQianSe, () => {
  if (ranran && zhuangTai.value.jieDuan !== 'guanBi') {
    huiZhi()
    kaiXunHuan()
  }
})

const qingChuLuYouJianTing = luYouQi.afterEach((to, from) => {
  if (zhuangTai.value.jieDuan !== 'ruChang') return
  void ceJiuXu(zhuangTai.value.banBen, to.path === from.path)
})

onMounted(() => {
  window.addEventListener('resize', gengXinChiCun)
  const 空闲时预热 = (): void => 预热过渡素材()
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(空闲时预热, { timeout: 1200 })
  } else {
    requestAnimationFrame(() => setTimeout(空闲时预热, 0))
  }
  if (zhuangTai.value.jieDuan !== 'guanBi') qiDong()
})

onBeforeUnmount(() => {
  qingChuLuYouJianTing()
  window.removeEventListener('resize', gengXinChiCun)
  tingZhi()
  ranran?.释放()
  ranran = null
})
</script>

<style scoped>
.guodu-fugai {
  position: fixed;
  inset: 0;
  z-index: var(--ceng-guodu);
  overflow: hidden;
  pointer-events: auto;
  background: transparent;
}

.guodu-tuichang {
  pointer-events: none;
}

.guodu-huabu {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.guodu-chaoshi {
  position: absolute;
  left: 50%;
  bottom: var(--jiange-da);
  transform: translateX(-50%);
  margin: 0;
  padding: var(--jiange-xiao) var(--jiange-zhong);
  border-radius: var(--yuanjiao-zhong);
  background: rgba(16, 12, 26, 0.72);
  color: #f4f1ff;
  font-size: var(--ziti-zhong);
  line-height: 1.4;
  white-space: nowrap;
}

.guodu-pingmuwai {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
