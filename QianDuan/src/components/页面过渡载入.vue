<template>
  <div
    v-if="zhuangTai.jieDuan !== 'guanBi'"
    class="guodu-fugai"
    :class="{ 'guodu-tuichang': zhuangTai.jieDuan === 'tuiChang' }"
    role="status"
    aria-live="polite"
  >
    <div class="guodu-di" :style="{ background: 底色, opacity: 底透明 }"></div>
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
import { 开始等待页面就绪 } from '@/router/页面就绪'
import { 使用主题仓库, 浅色值 } from '@/stores/主题'
import { 建渲染器, 取配色, 本批落位, 预热过渡素材, type 渲染器 } from '@/components/页面过渡/过渡渲染'

const XinJieDianShangXianHaoMiao = 4000
const ZiTiDengDaiShangXianHaoMiao = 1500
const TuPianDengDaiShangXianHaoMiao = 2500
const GuoChangDengDaiShangXianHaoMiao = 700
const ShuJuJiuXuTiShiHaoMiao = 8000

const huabu = ref<HTMLCanvasElement | null>(null)
const zhuangTai = guoDuZhuangTai
const luYouQi = useRouter()
const 主题仓库 = 使用主题仓库()
const shiQianSe = computed(() => 主题仓库.dangQianZhuti === 浅色值)

const 当前进 = ref(0)
const 底色 = computed(() => 取配色(shiQianSe.value).底)
const 底透明 = ref(1)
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
    底透明.value = 1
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
  底透明.value = 1 - tuiJinDu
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

function 取页面容器(): HTMLElement {
  return (document.querySelector('.app-zhuti') as HTMLElement | null) ?? document.body
}

function dengDaiYiZhen(): Promise<void> {
  return new Promise((jieJue) => {
    requestAnimationFrame(() => jieJue())
  })
}

async function dengDaiXinJieDian(jiuJieDian: Set<Element>): Promise<void> {
  const qiDian = Date.now()
  let yiTiShi = false
  for (;;) {
    await dengDaiYiZhen()
    const dangQian = Array.from(取页面容器().children)
    if (dangQian.some((jieDian) => !jiuJieDian.has(jieDian))) return
    if (!yiTiShi && Date.now() - qiDian >= XinJieDianShangXianHaoMiao) {
      yiTiShi = true
      if (import.meta.env.DEV) console.warn('[过渡就绪] 目标页节点迟迟未挂载，继续等待')
    }
  }
}

async function dengDaiGuoChang(jieDian: Element): Promise<void> {
  const 元素 = jieDian as HTMLElement
  const 样式 = getComputedStyle(元素)
  const 时长 = Number.parseFloat(样式.transitionDuration) || 0
  if (时长 <= 0) return
  await Promise.race([
    new Promise<void>((jieJue) => {
      const ting = (): void => {
        元素.removeEventListener('transitionend', ting)
        jieJue()
      }
      元素.addEventListener('transitionend', ting, { once: true })
    }),
    dengDaiHaoMiao(GuoChangDengDaiShangXianHaoMiao),
  ])
}

async function dengDaiZiTi(): Promise<void> {
  const 字体 = document.fonts
  if (!字体 || typeof 字体.ready?.then !== 'function') return
  await Promise.race([字体.ready.then(() => undefined), dengDaiHaoMiao(ZiTiDengDaiShangXianHaoMiao)])
}

async function dengDaiShouPingTuPian(): Promise<void> {
  const 容器 = 取页面容器()
  const 视口高 = window.innerHeight || 800
  const 候选 = Array.from(容器.querySelectorAll('img')).filter((tu) => {
    const 框 = tu.getBoundingClientRect()
    if (框.width === 0 || 框.height === 0) return false
    return 框.top < 视口高 && 框.bottom > 0
  })
  const 等待 = 候选.map((tu) => {
    if (tu.complete) return Promise.resolve()
    return Promise.race([
      new Promise<void>((jieJue) => {
        const ting = (): void => {
          tu.removeEventListener('load', ting)
          tu.removeEventListener('error', ting)
          jieJue()
        }
        tu.addEventListener('load', ting, { once: true })
        tu.addEventListener('error', ting, { once: true })
      }),
      dengDaiHaoMiao(TuPianDengDaiShangXianHaoMiao),
    ])
  })
  await Promise.all(等待)
}

async function dengDaiShouYeShuJu(): Promise<void> {
  const 目 = luYouQi.currentRoute.value
  if (!目.meta?.shouYeJiuXu) return
  const 提时 = setTimeout(() => {
    if (import.meta.env.DEV) console.warn('[过渡就绪] 首屏数据超过 8 秒仍未就绪', 目.path)
  }, ShuJuJiuXuTiShiHaoMiao)
  try {
    await 开始等待页面就绪(目.path, 取入场阶段起点())
  } finally {
    clearTimeout(提时)
  }
}

async function ceJiuXu(banBen: number, tongLuJing: boolean): Promise<void> {
  const jiuJieDian = new Set<Element>(Array.from(取页面容器().children))
  try {
    await nextTick()
    if (!tongLuJing) await dengDaiXinJieDian(jiuJieDian)
    const 新节点 = Array.from(取页面容器().children).filter((jieDian) => !jiuJieDian.has(jieDian))
    if (!tongLuJing && 新节点[0]) await dengDaiGuoChang(新节点[0])
    await dengDaiZiTi()
    await dengDaiShouPingTuPian()
    await dengDaiShouYeShuJu()
    await dengDaiYiZhen()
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

.guodu-di {
  position: absolute;
  inset: 0;
  display: block;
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
