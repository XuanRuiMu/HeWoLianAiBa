<script lang="ts">
import { cloneVNode, defineComponent, h, inject, mergeProps, resolveComponent, type PropType, type VNode } from 'vue'

const 层级角色表: Record<string, string> = {
  主: 'zhu',
  次: 'ci',
  弱: 'ruo',
  危险: 'weixian',
}

const 层级类表: Record<string, string> = {
  主: 'zhu',
  次: 'ci',
  弱: 'ruo',
  危险: 'wei-xian',
}

const 尺寸表: Record<string, string> = {
  标准: 'biao-zhun',
  紧凑: 'jin-cou',
  认证: 'ren-zheng',
}

type 悬停状态 = {
  animations: Animation[]
  raf: number
  target: number
  startRate: number
  elapsed: number
  duration: number
  lastTs: number
}

const 悬停缓冲毫秒 = 260
const 悬停状态表 = new WeakMap<Element, 悬停状态>()
let 旧按钮已初始化 = false

const 缓动 = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)

function 是加载圆环(a: Animation): boolean {
  const 名 = (a as CSSAnimation).animationName || ''
  if (名.startsWith('progress-circular')) return true
  const 目标 = a.effect && 'target' in a.effect ? (a.effect as KeyframeEffect).target : null
  return Boolean(目标 && 目标 instanceof Element && 目标.closest('.v-progress-circular'))
}

function 收集受管动画(el: Element, state: 悬停状态 | null): Animation[] {
  if (typeof el.getAnimations !== 'function') return []
  const 当前 = el.getAnimations({ subtree: true })
  return 当前.filter((a) => {
    if (是加载圆环(a)) return false
    if (a.playState === 'paused' || a.playbackRate === 0) return true
    if (state && state.animations.includes(a)) return true
    return false
  })
}

function 应用速率(anims: Animation[], rate: number): void {
  for (const a of anims) a.playbackRate = rate
}

function 停表(state: 悬停状态): void {
  if (state.raf) {
    cancelAnimationFrame(state.raf)
    state.raf = 0
  }
}

function 启动缓冲(state: 悬停状态, target: number): void {
  停表(state)
  const anims = state.animations.filter((a) => a.playState !== 'idle')
  if (!anims.length) return
  state.animations = anims
  const 运行中 = anims.some((a) => a.playState === 'running')
  const startRate = 运行中 ? Math.max(0, Math.min(1, anims[0].playbackRate)) : 0
  if (target === 0 && startRate <= 0.001) {
    应用速率(anims, 0)
    for (const a of anims) {
      if (a.playState !== 'paused') a.pause()
    }
    return
  }
  if (target === 1) {
    for (const a of anims) {
      if (a.playState !== 'running') {
        a.playbackRate = 0
        a.play()
      }
    }
  }
  state.startRate = startRate
  state.target = target
  state.elapsed = 0
  state.lastTs = performance.now()
  state.duration = Math.max(60, 悬停缓冲毫秒 * Math.abs(target - startRate))
  if (typeof requestAnimationFrame !== 'function') {
    应用速率(anims, target)
    if (target === 0) for (const a of anims) a.pause()
    return
  }
  const tick = (now: number) => {
    const dtMs = Math.min(1000, Math.max(0, now - state.lastTs))
    state.lastTs = now
    state.elapsed += Math.min(50, dtMs)
    const t = Math.max(0, Math.min(1, state.elapsed / state.duration))
    const eased = 缓动(t)
    const rate = state.startRate + (state.target - state.startRate) * eased
    应用速率(anims, rate)
    if (t < 1) {
      state.raf = requestAnimationFrame(tick)
    } else {
      state.raf = 0
      应用速率(anims, state.target)
      if (state.target === 0) {
        for (const a of anims) a.pause()
      }
    }
  }
  state.raf = requestAnimationFrame(tick)
}

function 获取状态(el: Element): 悬停状态 {
  let state = 悬停状态表.get(el)
  if (!state) {
    state = { animations: [], raf: 0, target: 0, startRate: 0, elapsed: 0, duration: 0, lastTs: 0 }
    悬停状态表.set(el, state)
  }
  return state
}

function 跳过悬停(el: Element): boolean {
  if (el.matches('.m3a-role--weixian, .m3a-role--jinyong, .m3a-role--ruo, .is-hover-preview, :disabled, [aria-disabled="true"]')) return true
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
  return false
}

function 处理进入(el: Element): void {
  if (跳过悬停(el)) return
  const state = 获取状态(el)
  const anims = 收集受管动画(el, state)
  if (anims.length) state.animations = anims
  if (!state.animations.length) return
  启动缓冲(state, 1)
}

function 处理离开(el: Element): void {
  if (跳过悬停(el)) return
  const state = 悬停状态表.get(el)
  if (!state) return
  const anims = state.animations.filter((a) => a.playState !== 'idle')
  if (!anims.length) return
  state.animations = anims
  启动缓冲(state, 0)
}

export function chuShiHuaJiuAnNiuXuanFuHuanChong(根: Document | Element = document): void {
  if (旧按钮已初始化 || typeof document === 'undefined') return
  旧按钮已初始化 = true
  const 处理 = (事件: Event) => {
    const 指针事件 = 事件 as PointerEvent
    const 目标 = 指针事件.target instanceof Element ? 指针事件.target.closest('.anniu-zhuyao, .anniu-que-ren, .anniu-fu-zhu, .suofang-anniu') : null
    if (!目标 || !根.contains(目标)) return
    const 相关 = 指针事件.relatedTarget instanceof Node ? 指针事件.relatedTarget : null
    if (相关 && 目标.contains(相关)) return
    if (事件.type === 'pointerover') 处理进入(目标)
    else 处理离开(目标)
  }
  document.addEventListener('pointerover', 处理)
  document.addEventListener('pointerout', 处理)
}

function 拦截点击(事件: MouseEvent): void {
  事件.preventDefault()
  事件.stopPropagation()
}

export default defineComponent({
  name: '按钮',
  inheritAttrs: false,
  props: {
    层级: { type: String as PropType<'主' | '次' | '弱' | '危险'>, default: '主' },
    尺寸: { type: String as PropType<'标准' | '紧凑' | '认证'>, default: '标准' },
    类型: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
    禁用: { type: Boolean, default: false },
    加载中: { type: Boolean, default: false },
    asChild: { type: Boolean, default: false },
    撑满: { type: Boolean, default: false },
    预览: { type: String as PropType<'' | 'hover' | 'active'>, default: '' },
  },
  setup(props, { slots, attrs }) {
    const 有Vuetify = inject(Symbol.for('vuetify:theme'), null) !== null
    const VBtn组件 = 有Vuetify ? resolveComponent('VBtn') : null
    return () => {
      const 透传 = { ...(attrs as Record<string, unknown>) }
      const 原生禁用 = Boolean(透传.disabled)
      delete 透传.disabled
      const 原点击 = 透传.onClick
      delete 透传.onClick
      const 禁用态 = props.禁用 || props.加载中 || 原生禁用
      const 角色 = props.加载中 ? 'jiazai' : 禁用态 ? 'jinyong' : (层级角色表[props.层级] ?? 'zhu')
      const 层级类 = 层级类表[props.层级] ?? 'zhu'
      const 尺寸类 = 尺寸表[props.尺寸] ?? 'biao-zhun'
      const 按钮类 = [
        'm3a-btn',
        'm3a-btn--' + 角色,
        'anniu-yuan',
        'anniu-yuan--' + 层级类,
        'anniu-yuan--' + 尺寸类,
      ]
      if (props.撑满) 按钮类.push('anniu-yuan--man')
      const 包裹类 = ['m3a-wrap', 'm3a-role--' + 角色, 'anniu-yuan--' + 尺寸类]
      if (props.撑满) 包裹类.push('m3a-wrap--man')
      if (props.预览 === 'hover') 包裹类.push('is-hover-preview')
      if (props.预览 === 'active') 包裹类.push('is-active-preview')
      const 点击处理 = 禁用态 ? 拦截点击 : 原点击
      const 公共属性 = mergeProps(
        透传,
        { class: 按钮类, onClick: 点击处理 },
        禁用态 ? { 'aria-disabled': 'true' } : {},
        props.加载中 ? { 'aria-busy': 'true' } : {},
      )
      const 包裹属性: Record<string, unknown> = {
        class: 包裹类,
        'data-m3a-role': 角色,
        'data-m3a-size': props.尺寸,
        'data-preview': props.预览 || 'none',
        onPointerenter: (事件: PointerEvent) => {
          const 当前 = 事件.currentTarget
          if (当前 instanceof Element) 处理进入(当前)
        },
        onPointerleave: (事件: PointerEvent) => {
          const 当前 = 事件.currentTarget
          if (当前 instanceof Element) 处理离开(当前)
        },
      }
      if (props.asChild) {
        const 子节点 = slots.default?.()[0] as VNode | undefined
        if (子节点) {
          const 子属性 = mergeProps(
            { class: 按钮类 },
            透传,
            { onClick: 点击处理 },
            禁用态 ? { 'aria-disabled': 'true' } : {},
            props.加载中 ? { 'aria-busy': 'true' } : {},
          )
          const 克隆 = cloneVNode(子节点, 子属性)
          return h('span', 包裹属性, [h('span', { class: 'm3a-frame' }, [克隆])])
        }
      }
      if (有Vuetify) {
        const 按钮属性 = mergeProps(公共属性, {
          type: props.类型,
          disabled: 禁用态,
          loading: props.加载中,
          variant: 'flat',
          size: 'large',
        })
        return h('span', 包裹属性, [
          h('span', { class: 'm3a-frame' }, [h(VBtn组件!, 按钮属性, { default: () => slots.default?.() })]),
        ])
      }
      const 回退属性 = mergeProps(公共属性, {
        type: props.类型,
        disabled: 禁用态,
      })
      return h('span', 包裹属性, [
        h('span', { class: 'm3a-frame' }, [h('button', 回退属性, slots.default?.())]),
      ])
    }
  },
})
</script>

<style scoped>
.m3a-wrap {
  --m3a-btn-min: var(--anniu-kuan);
  --m3a-btn-pad: var(--anniu-nei-ju);
  --m3a-btn-height: var(--anniu-gao);
  --m3a-btn-font: var(--anniu-zihao);
  --m3a-btn-zi-ju: var(--anniu-zi-ju);
  --m3a-frame-pad: 1px;
  --m3a-bg: linear-gradient(180deg, var(--m3a-d-top) 0%, var(--m3a-d-mid) 55%, var(--m3a-d-bot) 100%);
  --m3a-fg: #eceef2;
  --m3a-rim: linear-gradient(135deg, #ffffff70 0%, #ffffff24 28%, #3a3e47 54%, #ffffff57 80%, #23252b 100%);
  --m3a-bevel: inset 0 1px 0 #ffffff29, inset 0 -1px 0 #00000080;
  --m3a-c1: var(--m3a-d-c1);
  --m3a-c2: var(--m3a-d-c2);
  --m3a-c3: var(--m3a-d-c3);
  --m3a-bright: 1.08;
  --m3a-shadow: #0000008c;
  --m3a-glow: #a0beff14;
  --m3a-anim: m3a-breathe;
  --m3a-dur-btn: var(--m3a-dur);
  --m3a-bg-size: 100% 100%;
  --m3a-bg-pos: 0 0;
  --m3a-bg-repeat: no-repeat;
  --m3a-sheen: #ffffff73;
  position: relative;
  display: inline-flex;
  max-width: 100%;
  vertical-align: middle;
  transition: transform var(--m3a-guodu-tai) cubic-bezier(0.22, 1, 0.36, 1), filter var(--m3a-guodu-lv) ease;
}

.m3a-wrap.m3a-role--ci {
  --m3a-bg: linear-gradient(180deg, #262932 0%, #1c1f26 55%, #14161b 100%);
  --m3a-fg: #eef0f4;
  --m3a-rim: linear-gradient(135deg, #b9c0cc 0%, #7e8695 26%, #4e5562 50%, #a5adbb 76%, #6e7685 100%);
  --m3a-bevel: inset 0 1px 0 #fff3, inset 0 -1px 0 #00000080, inset 0 0 0 1px #ffffff14;
  --m3a-frame-pad: 2px;
  --m3a-c1: var(--m3a-d-ci-c1);
  --m3a-c2: var(--m3a-d-ci-c2);
  --m3a-c3: var(--m3a-d-ci-c3);
  --m3a-bright: 1.06;
  --m3a-shadow: #00000080;
  --m3a-glow: #ffffff14;
  --m3a-sheen: #ffffff1f;
}

.m3a-wrap.m3a-role--weixian {
  --m3a-rim: linear-gradient(135deg, #c98f90 0%, #7f353d 28%, #3d1318 54%, #b06f73 80%, #52202a 100%);
  --m3a-bg: repeating-linear-gradient(135deg, #9c4a52 0 3px, #1a0709 3px 6px), linear-gradient(180deg, #3a1116 0%, #260b0f 55%, #170608 100%);
  --m3a-bg-size: 8.5px 8.5px, 100% 100%;
  --m3a-bg-repeat: repeat-y, no-repeat;
  --m3a-fg: #f2dada;
  --m3a-bevel: inset 0 1px 0 #ffd2d229, inset 0 -1px 0 #0009;
  --m3a-c1: var(--m3a-d-wx-c1);
  --m3a-c2: var(--m3a-d-wx-c2);
  --m3a-c3: var(--m3a-d-wx-c3);
  --m3a-bright: 1.05;
  --m3a-shadow: #0000008c;
  --m3a-glow: #ff5a5a1a;
}

.m3a-wrap.m3a-role--jinyong {
  --m3a-rim: linear-gradient(135deg, #262830 0%, #17191e 50%, #1f2127 100%);
  --m3a-bg: linear-gradient(135deg, #101115 0%, #08090b 100%);
  --m3a-fg: #ffffff42;
  --m3a-bevel: inset 0 1px 0 #ffffff0d;
  --m3a-c1: var(--m3a-d-jy-c1);
  --m3a-c2: var(--m3a-d-jy-c2);
  --m3a-c3: var(--m3a-d-jy-c3);
  --m3a-bright: 1;
  --m3a-shadow: #0000;
  --m3a-glow: #fff0;
}

.m3a-wrap.m3a-role--jiazai {
  --m3a-rim: linear-gradient(135deg, #a9c4e6 0%, #5f7fa8 28%, #2c3f59 54%, #8fb0d4 80%, #1f2e44 100%);
  --m3a-bg: linear-gradient(180deg, #16202e 0%, #0e1520 55%, #080c13 100%);
  --m3a-fg: #dbe8f8;
  --m3a-bevel: inset 0 1px 0 #d2e6ff29, inset 0 -1px 0 #0000008c;
  --m3a-c1: var(--m3a-d-dl-c1);
  --m3a-c2: var(--m3a-d-dl-c2);
  --m3a-c3: var(--m3a-d-dl-c3);
  --m3a-anim: m3a-flow;
  --m3a-dur-btn: var(--m3a-flow-dur);
  --m3a-bright: 1.06;
  --m3a-shadow: #0000008c;
  --m3a-glow: #78b4ff1a;
}

.m3a-wrap.m3a-role--ruo {
  --m3a-bg: linear-gradient(180deg, #ffffff0f 0%, #ffffff05 100%);
  --m3a-fg: #b4bcda;
  --m3a-rim: linear-gradient(135deg, #ffffff4d 0%, #ffffff1a 28%, #2a2d36 54%, #ffffff38 80%, #1a1c22 100%);
  --m3a-bevel: inset 0 1px 0 #ffffff14;
  --m3a-c1: transparent;
  --m3a-c2: transparent;
  --m3a-c3: transparent;
  --m3a-bright: 1.04;
  --m3a-shadow: #00000059;
  --m3a-glow: #ffffff0a;
}

:root[data-theme='light'] .m3a-wrap {
  --m3a-bg: radial-gradient(120% 150% at 50% 0%, transparent 35%, var(--m3a-vig) 100%), linear-gradient(180deg, var(--m3a-l-top) 0%, var(--m3a-l-mid) 52%, var(--m3a-l-bot) 100%);
  --m3a-fg: #0e0f12;
  --m3a-rim: linear-gradient(135deg, #fff 0%, #7c8494 26%, #f6f8fb 50%, #596070 74%, #d3d8e1 100%);
  --m3a-bevel: inset 0 1px 0 #ffffffd9, inset 0 -1px 0 #0003;
  --m3a-c1: var(--m3a-l-c1);
  --m3a-c2: var(--m3a-l-c2);
  --m3a-c3: var(--m3a-l-c3);
  --m3a-bright: 1.04;
  --m3a-shadow: #0f121c42;
  --m3a-glow: #fff6;
  --m3a-anim: m3a-breathe;
  --m3a-dur-btn: var(--m3a-dur);
}

:root[data-theme='light'] .m3a-wrap.m3a-role--ci {
  --m3a-bg: radial-gradient(120% 150% at 50% 0%, transparent 38%, var(--m3a-vig) 100%), linear-gradient(180deg, #e9ecf2 0%, #d2d7e1 55%, #b6bdcc 100%);
  --m3a-fg: #14161b;
  --m3a-rim: linear-gradient(135deg, #fff 0%, #8e96a6 26%, #f7f9fc 48%, #5d6576 74%, #d9dee7 100%);
  --m3a-bevel: inset 0 1px 0 #ffffffe6, inset 0 -1px 0 #00000029;
  --m3a-frame-pad: 2px;
  --m3a-c1: var(--m3a-l-ci-c1);
  --m3a-c2: var(--m3a-l-ci-c2);
  --m3a-c3: var(--m3a-l-ci-c3);
  --m3a-bright: 1.04;
  --m3a-shadow: #0f121c3d;
  --m3a-glow: #ffffff59;
  --m3a-sheen: #5a698c4d;
}

:root[data-theme='light'] .m3a-wrap.m3a-role--weixian {
  --m3a-rim: linear-gradient(135deg, #fff 0%, #9a9faa 28%, #2a2c33 54%, #e8eaef 80%, #5a5e68 100%);
  --m3a-bg: repeating-linear-gradient(135deg, #f5f6f8 0 3px, #0b0c0f 3px 6px), linear-gradient(180deg, #1e2025 0%, #0b0c0f 100%);
  --m3a-bg-size: 8.5px 8.5px, 100% 100%;
  --m3a-bg-repeat: repeat-y, no-repeat;
  --m3a-fg: #f7f8fa;
  --m3a-bevel: inset 0 1px 0 #ffffff42, inset 0 -1px 0 #000000a6;
  --m3a-c1: var(--m3a-l-wx-c1);
  --m3a-c2: var(--m3a-l-wx-c2);
  --m3a-c3: var(--m3a-l-wx-c3);
  --m3a-bright: 1.1;
  --m3a-shadow: #0006;
  --m3a-glow: #ffffff2e;
}

:root[data-theme='light'] .m3a-wrap.m3a-role--jinyong {
  --m3a-rim: linear-gradient(135deg, #e4e5e9 0%, #c6c8cf 50%, #d9dbe0 100%);
  --m3a-bg: linear-gradient(135deg, #e6e7eb 0%, #cfd1d7 100%);
  --m3a-fg: #1213185c;
  --m3a-bevel: inset 0 1px 0 #fff9;
  --m3a-c1: var(--m3a-l-jy-c1);
  --m3a-c2: var(--m3a-l-jy-c2);
  --m3a-c3: var(--m3a-l-jy-c3);
  --m3a-bright: 1;
  --m3a-shadow: #0000;
  --m3a-glow: #fff0;
}

:root[data-theme='light'] .m3a-wrap.m3a-role--ruo {
  --m3a-bg: linear-gradient(180deg, #ffffff80 0%, #ffffff2e 100%);
  --m3a-fg: #14161b;
  --m3a-rim: linear-gradient(135deg, #fff 0%, #8e96a6 26%, #f7f9fc 48%, #5d6576 74%, #d9dee7 100%);
  --m3a-bevel: inset 0 1px 0 #ffffff99;
  --m3a-c1: transparent;
  --m3a-c2: transparent;
  --m3a-c3: transparent;
  --m3a-bright: 1.03;
  --m3a-shadow: #0f121c2e;
  --m3a-glow: #ffffff33;
}

.m3a-wrap.anniu-yuan--biao-zhun {
  --m3a-btn-height: var(--anniu-gao);
  --m3a-btn-min: var(--anniu-kuan);
  --m3a-btn-pad: var(--anniu-nei-ju);
  --m3a-btn-font: var(--anniu-zihao);
  --m3a-btn-zi-ju: var(--anniu-zi-ju);
}

.m3a-wrap.anniu-yuan--jin-cou {
  --m3a-btn-height: var(--anniu-gao-jin-cou);
  --m3a-btn-min: 0;
  --m3a-btn-pad: var(--anniu-nei-ju-jin-cou);
  --m3a-btn-font: var(--anniu-zihao-jin-cou);
  --m3a-btn-zi-ju: 0.03em;
}

.m3a-wrap.anniu-yuan--ren-zheng {
  --m3a-btn-height: var(--anniu-gao-ren-zheng);
  --m3a-btn-min: var(--anniu-kuan-ren-zheng);
  --m3a-btn-pad: var(--anniu-nei-ju-ren-zheng);
  --m3a-btn-font: var(--anniu-zihao-ren-zheng);
  --m3a-btn-zi-ju: 0.08em;
}

.m3a-wrap.m3a-role--weixian.anniu-yuan--biao-zhun {
  --m3a-btn-min: var(--anniu-kuan-wei-xian);
  --m3a-btn-pad: var(--anniu-nei-ju-wei-xian);
}

.m3a-wrap.m3a-role--ruo {
  --m3a-btn-min: 0;
}

.m3a-frame {
  position: relative;
  display: inline-flex;
  max-width: 100%;
  padding: var(--m3a-frame-pad);
  clip-path: var(--m3a-shape);
  background-image: var(--m3a-rim);
  background-size: 200% 100%;
  background-position: 0% 50%;
  background-repeat: no-repeat;
  isolation: isolate;
}

.m3a-btn {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--m3a-btn-height);
  min-width: var(--m3a-btn-min);
  padding: var(--m3a-btn-pad);
  border: 0;
  border-radius: 0;
  font-family: inherit;
  font-size: var(--m3a-btn-font);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: var(--m3a-btn-zi-ju);
  text-transform: none;
  text-indent: 0;
  overflow: hidden;
  isolation: isolate;
  clip-path: var(--m3a-shape);
  color: var(--m3a-fg);
  background-color: transparent;
  background-image: var(--m3a-bg);
  background-size: var(--m3a-bg-size);
  background-position: var(--m3a-bg-pos);
  background-repeat: var(--m3a-bg-repeat);
  box-shadow: var(--m3a-bevel);
  cursor: pointer;
  transition: color var(--m3a-guodu-se) ease, background-color var(--m3a-guodu-se) ease, box-shadow var(--m3a-guodu-se) ease, filter var(--m3a-guodu-liang) ease;
}

.m3a-btn.v-btn {
  --v-btn-height: var(--m3a-btn-height);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--m3a-btn-height);
  min-width: var(--m3a-btn-min);
  padding: var(--m3a-btn-pad);
  border: 0;
  border-radius: 0;
  font-family: inherit;
  font-size: var(--m3a-btn-font);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: var(--m3a-btn-zi-ju);
  text-transform: none;
  text-indent: 0;
  overflow: hidden;
  isolation: isolate;
  clip-path: var(--m3a-shape);
  color: var(--m3a-fg);
  background-color: transparent;
  background-image: var(--m3a-bg);
  background-size: var(--m3a-bg-size);
  background-position: var(--m3a-bg-pos);
  background-repeat: var(--m3a-bg-repeat);
  box-shadow: var(--m3a-bevel);
  transition: color var(--m3a-guodu-se) ease, background-color var(--m3a-guodu-se) ease, box-shadow var(--m3a-guodu-se) ease, filter var(--m3a-guodu-liang) ease;
}

.m3a-btn.v-btn > .v-btn__overlay,
.m3a-btn.v-btn > .v-btn__underlay {
  display: none;
}

.m3a-btn.v-btn > .v-btn__content {
  position: relative;
  z-index: 2;
}

.m3a-btn.v-btn > .v-btn__loader {
  z-index: 2;
}

.m3a-btn:focus-visible,
.m3a-btn.v-btn:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.m3a-btn.v-btn:focus-visible::after {
  opacity: 0;
}

.m3a-btn::before {
  content: '';
  position: absolute;
  inset: -50%;
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(ellipse var(--m3a-rx) var(--m3a-ry) at var(--m3a-x) var(--m3a-y), var(--m3a-c1) 0%, var(--m3a-c2) var(--m3a-soft-2), var(--m3a-c3) var(--m3a-soft-3), transparent var(--m3a-soft-4));
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
  translate: 0 0;
  animation: var(--m3a-anim) var(--m3a-dur-btn) ease-in-out infinite;
  transition: translate var(--m3a-guodu-yi) ease;
  will-change: transform, opacity;
}

.m3a-btn::after {
  content: '';
  position: absolute;
  top: -40%;
  bottom: -40%;
  left: 0;
  width: 50%;
  height: auto;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
  border: 0;
  border-radius: 0;
  background: linear-gradient(100deg, transparent 0%, var(--m3a-sheen) 50%, transparent 100%);
  transform: translate(-60%) skew(-20deg);
}

.m3a-wrap:not(.m3a-role--jinyong):hover,
.m3a-wrap:not(.m3a-role--jinyong).is-hover-preview {
  filter: drop-shadow(0 6px 14px var(--m3a-shadow)) drop-shadow(0 0 10px var(--m3a-glow));
  transform: translateY(-1px);
}

.m3a-wrap:not(.m3a-role--jinyong):hover .m3a-btn,
.m3a-wrap:not(.m3a-role--jinyong).is-hover-preview .m3a-btn {
  filter: brightness(var(--m3a-bright));
}

.m3a-wrap:not(.m3a-role--jinyong):hover .m3a-btn::before,
.m3a-wrap:not(.m3a-role--jinyong).is-hover-preview .m3a-btn::before {
  translate: 0 3px;
}

.m3a-wrap:not(.m3a-role--jinyong):not(.m3a-role--weixian):not(.is-hover-preview) .m3a-btn {
  animation: m3a-hover-bright var(--m3a-dur-hover) ease-in-out infinite;
  animation-play-state: paused;
}

.m3a-wrap:not(.m3a-role--jinyong):not(.m3a-role--weixian).is-hover-preview .m3a-btn {
  animation: m3a-hover-bright var(--m3a-dur-hover) ease-in-out infinite;
}

.m3a-wrap:not(.m3a-role--jinyong):not(.m3a-role--weixian):not(.is-hover-preview) .m3a-frame {
  animation: m3a-rim-flow var(--m3a-dur-rim) ease-in-out infinite alternate;
  animation-play-state: paused;
}

.m3a-wrap:not(.m3a-role--jinyong):not(.m3a-role--weixian).is-hover-preview .m3a-frame {
  animation: m3a-rim-flow var(--m3a-dur-rim) ease-in-out infinite alternate;
}

.m3a-wrap:not(.m3a-role--jinyong):not(.m3a-role--weixian):not(.m3a-role--jiazai):not(.is-hover-preview) .m3a-btn::before {
  animation-name: m3a-hover-drift;
  animation-duration: var(--m3a-dur-hover);
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  animation-play-state: paused;
}

.m3a-wrap:not(.m3a-role--jinyong):not(.m3a-role--weixian):not(.m3a-role--jiazai).is-hover-preview .m3a-btn::before {
  animation-name: m3a-hover-drift;
  animation-duration: var(--m3a-dur-hover);
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.m3a-wrap.m3a-role--ci:not(.is-hover-preview) .m3a-btn::after {
  animation: m3a-sheen var(--m3a-dur-sheen) ease-in-out infinite;
  animation-play-state: paused;
}

.m3a-wrap.m3a-role--ci.is-hover-preview .m3a-btn::after {
  animation: m3a-sheen var(--m3a-dur-sheen) ease-in-out infinite;
}

.m3a-wrap.m3a-role--weixian .m3a-btn::before {
  animation: none;
}

.m3a-wrap.m3a-role--ruo .m3a-btn::before {
  animation: none;
  opacity: 0;
}

.m3a-wrap.m3a-role--ruo .m3a-btn::after {
  animation: none;
}

.m3a-wrap.m3a-role--ruo .m3a-btn,
.m3a-wrap.m3a-role--ruo .m3a-frame {
  animation: none;
}

.m3a-wrap.m3a-role--ruo:hover,
.m3a-wrap.m3a-role--ruo.is-hover-preview {
  filter: drop-shadow(0 4px 10px var(--m3a-shadow));
  transform: translateY(-1px);
}

.m3a-wrap.m3a-role--ruo:hover .m3a-btn,
.m3a-wrap.m3a-role--ruo.is-hover-preview .m3a-btn {
  filter: brightness(var(--m3a-bright));
}

.m3a-wrap:not(.m3a-role--jinyong):active,
.m3a-wrap:not(.m3a-role--jinyong).is-active-preview {
  filter: brightness(0.95) drop-shadow(0 2px 5px var(--m3a-shadow));
  transform: translateY(0) scale(0.985);
}

.m3a-wrap:not(.m3a-role--jinyong):has(.m3a-btn:active) {
  filter: brightness(0.95) drop-shadow(0 2px 5px var(--m3a-shadow));
  transform: translateY(0) scale(0.985);
}

.m3a-wrap.m3a-role--jinyong .m3a-btn,
.m3a-wrap.m3a-role--jinyong .m3a-btn.v-btn.v-btn--disabled,
.m3a-wrap.m3a-role--jinyong .m3a-btn:disabled {
  opacity: 1;
  color: var(--m3a-fg);
  background-color: transparent;
  background-image: var(--m3a-bg);
  background-size: var(--m3a-bg-size);
  background-repeat: var(--m3a-bg-repeat);
  box-shadow: var(--m3a-bevel);
  filter: none;
  cursor: not-allowed;
}

.m3a-wrap.m3a-role--jinyong .m3a-btn::before {
  opacity: 0.35;
  animation: none;
  transform: translate3d(0, 0, 0);
}

.m3a-wrap.m3a-role--jiazai .m3a-btn,
.m3a-wrap.m3a-role--jiazai .m3a-btn.v-btn.v-btn--disabled,
.m3a-wrap.m3a-role--jiazai .m3a-btn:disabled {
  opacity: 1;
  color: var(--m3a-fg);
  background-color: transparent;
  background-image: var(--m3a-bg);
  background-size: var(--m3a-bg-size);
  background-repeat: var(--m3a-bg-repeat);
  box-shadow: var(--m3a-bevel);
  filter: none;
  cursor: progress;
}

.m3a-wrap--man {
  display: flex;
  width: 100%;
}

.m3a-wrap--man .m3a-frame {
  display: flex;
  width: 100%;
}

.m3a-wrap--man .m3a-btn {
  flex: 1 1 auto;
  width: 100%;
}

@media (prefers-reduced-motion: reduce) {
  .m3a-wrap,
  .m3a-btn,
  .m3a-btn::before {
    transition: none;
  }

  .m3a-btn,
  .m3a-btn::before,
  .m3a-btn::after,
  .m3a-frame {
    animation: none;
  }
}
</style>
