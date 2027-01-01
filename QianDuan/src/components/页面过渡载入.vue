<template>
  <div
    v-show="状.jieDuan !== 'guanBi'"
    class="guodu-fugai"
    :class="{ 'guodu-danchu': 淡出中 }"
    :style="{ '--guodu-danchu': `${GuoDuDanChuHaoMiao}ms` }"
    role="status"
    aria-live="polite"
    @transitionend="接收过渡结束"
  >
    <canvas ref="画布" class="guodu-huabu"></canvas>
    <span class="guodu-pingmuwai">{{ 屏外文案 }}</span>
  </div>
</template>

<script setup lang="ts">
import { 前端日志 } from '@/utils/前端日志'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  GuoDuDanChuHaoMiao,
  GuoDuJiuXuYingDouDiHaoMiao,
  GuoDuTuPianShangXianHaoMiao,
  GuoDuXinJieDianShangXianHaoMiao,
  GuoDuZiTiShangXianHaoMiao,
  dengDaiHaoMiao,
  guoDuZhuangTai,
  shangBaoJiuXu,
  取呼吸相位,
  取铺墨进度,
  取路由过渡批,
  取过渡批起点,
  结束淡出,
  type GuoDuZhuangTai,
} from '@/router/预取'
import { 开始等待页面就绪, 是否声明就绪 } from '@/router/页面就绪'
import { 使用主题仓库, 浅色值 } from '@/stores/主题'
import { 建渲染器, 取配色, type 渲染器 } from '@/components/页面过渡/过渡渲染'
import { huoQuFanYi } from '@/config/翻译表'

const 状 = guoDuZhuangTai
const 淡出中 = computed(() => 状.value.jieDuan === 'danChu')
const 画布 = ref<HTMLCanvasElement | null>(null)
const 屏外文案 = huoQuFanYi('guoDuZaiRu', 'moRen')
const 主题仓库 = 使用主题仓库()
const 路由 = useRouter()

let 渲染: 渲染器 | null = null
let 绑定画布: HTMLCanvasElement | null = null
let 已起播批 = -1
let 帧: number | null = null

function 取容器(): HTMLElement | null {
  return document.querySelector('.app-zhuti') as HTMLElement | null
}

function 设尺寸(): void {
  if (!渲染) return
  const 宽 = window.innerWidth || document.documentElement.clientWidth || 1280
  const 高 = window.innerHeight || document.documentElement.clientHeight || 720
  渲染.设尺寸(宽, 高, window.devicePixelRatio || 1)
}

function 释放渲染(): void {
  渲染?.释放()
  渲染 = null
  绑定画布 = null
  已起播批 = -1
}

function 准备渲染(): void {
  const 目标 = 画布.value
  if (!目标) {
    释放渲染()
    return
  }
  if (!渲染 || 绑定画布 !== 目标) {
    释放渲染()
    try {
      渲染 = 建渲染器(目标)
      绑定画布 = 目标
    } catch {
      渲染 = null
      return
    }
    设尺寸()
  }
}

function 绘制(): void {
  const 当: GuoDuZhuangTai = 状.value
  if (当.jieDuan === 'guanBi' || !渲染) return
  if (当.banBen !== 已起播批) {
    已起播批 = 当.banBen
    if (当.jieDuan === 'puMo') 渲染.起播(当.puMoShiChang)
  }
  渲染.画(
    取铺墨进度(当),
    取配色(主题仓库.dangQianZhuti === 浅色值),
    当.banBen,
    取呼吸相位(当),
    当.jieDuan === 'danChu',
  )
}

function 循环(): void {
  帧 = null
  const 当 = 状.value
  if (当.jieDuan === 'guanBi') return
  绘制()
  if (当.jieDuan === 'danChu') return
  帧 = requestAnimationFrame(循环)
}

function 起环(): void {
  if (帧 === null) 帧 = requestAnimationFrame(循环)
}

function 停环(): void {
  if (帧 === null) return
  cancelAnimationFrame(帧)
  帧 = null
}

function 接收过渡结束(事: TransitionEvent): void {
  if (事.target !== 事.currentTarget || 事.propertyName !== 'opacity') return
  if (状.value.jieDuan !== 'danChu') return
  结束淡出(状.value.banBen)
}

function 记警告(点: string): void {
  前端日志.warn('过渡就绪', '就绪点上报', 点)
}

function 等一帧(): Promise<void> {
  return new Promise((jieJue) => {
    if (typeof requestAnimationFrame !== 'function') {
      setTimeout(jieJue, 16)
      return
    }
    requestAnimationFrame(() => jieJue())
  })
}

async function 等挂载(旧节点: Set<Element>): Promise<void> {
  const 起点 = Date.now()
  for (;;) {
    await 等一帧()
    const 当前 = Array.from(取容器()?.children ?? [])
    if (!当前.length) return
    if (当前.some((节点) => !旧节点.has(节点))) return
    if (Date.now() - 起点 >= GuoDuXinJieDianShangXianHaoMiao) {
      记警告('目标页节点迟迟未挂载，按了结放行')
      return
    }
  }
}

async function 等字体(): Promise<void> {
  const 字体 = document.fonts
  if (!字体 || 字体.status === 'loaded' || typeof 字体.ready?.then !== 'function') return
  let 超时 = false
  await Promise.race([
    字体.ready.then(() => undefined),
    dengDaiHaoMiao(GuoDuZiTiShangXianHaoMiao).then(() => {
      超时 = true
    }),
  ])
  if (超时) 记警告('字体就绪超过上限，按了结放行')
}

async function 等首屏图片(): Promise<void> {
  const 视口高 = window.innerHeight || 800
  const 容器 = 取容器()
  if (!容器) return
  const 候选 = Array.from(容器.querySelectorAll('img')).filter((图) => {
    if (图.loading === 'lazy' || 图.getAttribute('loading') === 'lazy') return false
    const 框 = 图.getBoundingClientRect()
    if (框.width === 0 || 框.height === 0) return false
    return 框.top < 视口高 && 框.bottom > 0
  })
  const 未完成 = 候选.filter((图) => !图.complete)
  if (!未完成.length) return
  let 超时 = false
  await Promise.race([
    Promise.all(
      未完成.map(
        (图) =>
          new Promise<void>((jieJue) => {
            const 收 = (): void => {
              图.removeEventListener('load', 收)
              图.removeEventListener('error', 收)
              jieJue()
            }
            图.addEventListener('load', 收, { once: true })
            图.addEventListener('error', 收, { once: true })
          }),
      ),
    ),
    dengDaiHaoMiao(GuoDuTuPianShangXianHaoMiao).then(() => {
      超时 = true
    }),
  ])
  if (超时) 记警告('首屏关键图片超过上限，按了结放行')
}

async function 等页面上报(路径: string): Promise<void> {
  let 超时 = false
  await Promise.race([
    开始等待页面就绪(路径, 取过渡批起点()),
    dengDaiHaoMiao(GuoDuJiuXuYingDouDiHaoMiao).then(() => {
      超时 = true
    }),
  ])
  if (超时) 记警告('页面上报就绪超过硬兜底，按了结放行')
}

async function 探测就绪(banBen: number, 路径: string, 同路径: boolean): Promise<void> {
  if (状.value.banBen !== banBen || 状.value.jieDuan === 'guanBi') return
  const 旧节点 = new Set<Element>(Array.from(取容器()?.children ?? []))
  try {
    await nextTick()
    const 挂载就绪 = (async () => {
      if (!同路径) await 等挂载(旧节点)
      await 等一帧()
      await 等一帧()
    })()
    await Promise.all([挂载就绪, 等字体(), 等首屏图片()])
    const 元 = 路由.currentRoute.value.meta as Record<string, unknown> | undefined
    const 需页面上报 = 是否声明就绪(路径) || 元?.shouYeJiuXu === true
    if (需页面上报) await 等页面上报(路径)
  } catch (cuoWu: unknown) {
    记警告(`就绪探测失败 ${String(cuoWu)}`)
  }
  shangBaoJiuXu(banBen)
}

const 清afterEach = 路由.afterEach((to, from) => {
  const 当 = 状.value
  if (当.jieDuan === 'guanBi') return
  if (当.banBen !== 取路由过渡批()) return
  void 探测就绪(当.banBen, to.path, to.path === from.path)
})

watch(
  () => 状.value.jieDuan,
  (段) => {
    if (段 === 'danChu' || 段 === 'yiGaiYan') 渲染?.冻结()
  },
  { flush: 'sync' },
)

watch(
  状,
  async (新) => {
    if (新.jieDuan === 'guanBi') {
      停环()
      return
    }
    await nextTick()
    准备渲染()
    绘制()
    起环()
  },
  { immediate: true, flush: 'post' },
)

onMounted(() => {
  window.addEventListener('resize', 设尺寸)
  准备渲染()
  if (状.value.jieDuan !== 'guanBi') {
    绘制()
    起环()
  }
})

onBeforeUnmount(() => {
  清afterEach()
  window.removeEventListener('resize', 设尺寸)
  停环()
  释放渲染()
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
  opacity: 1;
  will-change: opacity;
}

.guodu-danchu {
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--guodu-danchu) linear;
}

.guodu-huabu {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.guodu-pingmuwai {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .guodu-danchu {
    transition: none;
  }
}
</style>
