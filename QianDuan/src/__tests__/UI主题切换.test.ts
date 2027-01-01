import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { nextTick } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import 日夜切换 from '@/components/表单/日夜切换.vue'
import 全局菜单 from '@/components/全局菜单.vue'
import { 使用主题仓库, 主题键, 浅色值, 暗色值 } from '@/stores/主题'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string): string =>
  readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')
const 菜单源 = 读('components/全局菜单.vue')
const 切换源 = 读('components/表单/日夜切换.vue')

function 取模板(源: string): string {
  const 匹配 = /<template>([\s\S]*)<\/template>/.exec(源)
  if (!匹配) throw new Error('缺少 template')
  return 匹配[1]
}

function 取样式(源: string): string {
  return [...源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((项) => 项[1]).join('\n')
}

const 菜单模板 = 取模板(菜单源)
const 切换模板 = 取模板(切换源)
const 切换样式 = 取样式(切换源)

const 原始RAF = (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame
const 原始CAF = (globalThis as { cancelAnimationFrame?: unknown }).cancelAnimationFrame

function 设置动画帧桩(): void {
  Object.defineProperty(globalThis, 'requestAnimationFrame', {
    configurable: true,
    writable: true,
    value: (回调: FrameRequestCallback) => window.setTimeout(() => 回调(0), 0),
  })
  Object.defineProperty(globalThis, 'cancelAnimationFrame', {
    configurable: true,
    writable: true,
    value: (标识: number) => window.clearTimeout(标识),
  })
}

function 还原动画帧(): void {
  if (原始RAF === undefined) {
    delete (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame
  } else {
    Object.defineProperty(globalThis, 'requestAnimationFrame', {
      configurable: true,
      writable: true,
      value: 原始RAF,
    })
  }
  if (原始CAF === undefined) {
    delete (globalThis as { cancelAnimationFrame?: unknown }).cancelAnimationFrame
  } else {
    Object.defineProperty(globalThis, 'cancelAnimationFrame', {
      configurable: true,
      writable: true,
      value: 原始CAF,
    })
  }
}

async function 挂载菜单(): Promise<VueWrapper> {
  const pinia = createPinia()
  setActivePinia(pinia)
  const 路由 = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'zhuJieMian', component: { template: '<div />' } },
      { path: '/chat/:huiHuaId', name: 'liaoTian', component: { template: '<div />' } },
      { path: '/tong-zhi', name: 'tongZhi', component: { template: '<div />' } },
    ],
  })
  await 路由.push('/')
  await 路由.isReady()
  const 壳 = mount(全局菜单, { global: { plugins: [pinia, 路由] }, attachTo: document.body })
  await nextTick()
  return 壳
}

function 造点击事件(x: number, y: number, detail = 1): MouseEvent {
  return new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, detail })
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  设置动画帧桩()
})

afterEach(() => {
  还原动画帧()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.body.replaceChildren()
})

describe('顶部主题切换源码锚点', () => {
  it('全局菜单用日夜切换组件替换旧太阳月亮按钮并保留全部测试锚点', () => {
    const 右区起点 = 菜单模板.indexOf('<div class="caidan-you">')
    const 右区终点 = 菜单模板.indexOf('<component', 右区起点)
    const 右区 = 菜单模板.slice(右区起点, 右区终点)
    expect(右区).toContain('<RiYeQieHuan')
    expect(右区).toContain(':an-se="主题仓库.dangQianZhuti === 暗色值"')
    expect(右区).toContain(':biao-qian="zhutiAnNiuBiaoTi"')
    expect(右区).toContain('@qie-huan="qieHuanZhuti"')
    expect(右区).toContain('data-ding-lan-yuan="zhuTi"')
    expect(右区).toContain('class="zhuti-qiehuan-anniu dian-ji-qu-44"')
    expect(右区).toContain(':title="zhutiAnNiuBiaoTi"')
    expect(右区).toContain(':aria-label="zhutiAnNiuBiaoTi"')
    expect(右区).not.toContain('zhuti-tubiao')
    expect(右区).not.toContain('M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5')
    expect(右区).not.toContain('M12 2v2M12 20v2')
    expect(菜单模板).not.toContain('zhuti-tubiao')
    expect(菜单源).toContain("import RiYeQieHuan from '@/components/表单/日夜切换.vue'")
    expect(菜单源).toContain("import { 使用主题仓库, 浅色值, 暗色值 } from '@/stores/主题'")
  })

  it('全局菜单的切换函数走 View Transition 圆形扩散并保留即时降级', () => {
    expect(菜单源).toContain('document.startViewTransition')
    expect(菜单源).toContain('circle(0px at ${dian.x}px ${dian.y}px)')
    expect(菜单源).toContain('circle(${banJing}px at ${dian.x}px ${dian.y}px)')
    expect(菜单源).toContain('Math.hypot')
    expect(菜单源).toContain('duration: 520')
    expect(菜单源).toContain("easing: 'ease-in-out'")
    expect(菜单源).toContain("pseudoElement: '::view-transition-new(root)'")
    expect(菜单源).toContain('jianShaoDongXiaoGuo()')
    expect(菜单源).toContain('主题仓库.qieHuanZhuti(xinZhuTi)')
  })

  it('日夜切换组件使用 Lucide 图标与设计令牌，不再硬编码天空配色', () => {
    for (const 锚 of [
      'class="theme-switch riye-qiehuan"',
      'class="theme-switch__checkbox"',
      'class="theme-switch__container"',
      'class="theme-switch__cloud"',
      'class="theme-switch__star"',
      'class="theme-switch__thumb"',
      'role="switch"',
    ]) {
      expect(切换模板, 锚).toContain(锚)
    }
    expect(切换源).toContain("from '@lucide/vue'")
    for (const 图标 of ['Cloud', 'Moon', 'Star', 'Sun']) {
      expect(切换源, `缺图标 ${图标}`).toContain(图标)
    }
    expect(切换模板).not.toContain('<svg')
    expect(切换模板).not.toContain('<path')
    expect(切换源).toContain("from '@/utils/动效偏好'")
    expect(切换源).toContain('jianShaoDongXiaoGuo()')
    expect(切换源).toContain('riye-jian-dong')
    expect(切换样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(切换样式).not.toMatch(/rgba?\(/)
    for (const 令牌 of [
      'var(--lan-400)',
      'var(--lan-500)',
      'var(--lan-700)',
      'var(--chunbai-yanse)',
      'var(--qiangdiao)',
      'var(--dongxiao-man)',
      'var(--quxian-tan-chu)',
      'var(--jujiao-huan-yanse)',
    ]) {
      expect(切换样式, `缺令牌消费 ${令牌}`).toContain(令牌)
    }
    expect(切换样式).toContain('@media (prefers-reduced-motion: reduce)')
    for (const 声明 of [
      '::view-transition-old(root)',
      '::view-transition-new(root)',
      'mix-blend-mode: normal',
      'z-index: 2',
    ]) {
      expect(切换样式, 声明).toContain(声明)
    }
  })

  it('日夜切换样式不含裸时长，全部过渡走自定义属性', () => {
    const 裸时长: string[] = []
    for (const 匹配 of 切换样式.matchAll(
      /(?:^|[;{}\s])((?:transition|animation)(?:-[a-z-]+)?)\s*:\s*([^;}]+)/g,
    )) {
      const 值 = 匹配[2].replace(/\s+/g, ' ').trim()
      if (/\b\d+(?:\.\d+)?m?s\b/.test(值.replace(/var\([^)]*\)/g, ''))) {
        裸时长.push(`${匹配[1]}: ${值}`)
      }
    }
    expect(裸时长).toEqual([])
  })
})

describe('日夜切换组件行为', () => {
  it('渲染天空胶囊结构并随 anSe 反映勾选状态', async () => {
    const 壳 = mount(日夜切换, { props: { anSe: false, biaoQian: '切换深色模式' } })
    try {
      expect(壳.find('.theme-switch').exists()).toBe(true)
      expect(壳.find('.theme-switch__container').exists()).toBe(true)
      expect(壳.find('.theme-switch__cloud').exists()).toBe(true)
      expect(壳.find('.theme-switch__star').exists()).toBe(true)
      expect(壳.find('.theme-switch__thumb svg.lucide-sun').exists()).toBe(true)
      const 勾选 = 壳.get('.theme-switch__checkbox')
      expect(勾选.attributes('type')).toBe('checkbox')
      expect(勾选.attributes('role')).toBe('switch')
      expect(勾选.attributes('aria-label')).toBe('切换深色模式')
      expect((勾选.element as HTMLInputElement).checked).toBe(false)
      await 壳.setProps({ anSe: true })
      expect((勾选.element as HTMLInputElement).checked).toBe(true)
      expect(勾选.attributes('aria-checked')).toBe('true')
      expect(壳.find('.theme-switch__thumb svg.lucide-moon').exists()).toBe(true)
    } finally {
      壳.unmount()
    }
  })

  it('点击胶囊阻止原生勾选并按鼠标坐标发出切换事件', () => {
    const 壳 = mount(日夜切换, { props: { anSe: false } })
    try {
      const 点击 = 造点击事件(321, 123)
      壳.get('.theme-switch').element.dispatchEvent(点击)
      expect(点击.defaultPrevented).toBe(true)
      expect(壳.emitted('qie-huan')).toHaveLength(1)
      expect(壳.emitted('qie-huan')?.[0]?.[0]).toEqual({ x: 321, y: 123 })
    } finally {
      壳.unmount()
    }
  })

  it('键盘触发（detail 为 0）从胶囊中心发出坐标', () => {
    const 壳 = mount(日夜切换, { props: { anSe: false }, attachTo: document.body })
    try {
      const 标签 = 壳.get('.theme-switch')
      标签.element.getBoundingClientRect = () =>
        ({
          left: 100,
          top: 20,
          width: 56,
          height: 25,
          right: 156,
          bottom: 45,
          x: 100,
          y: 20,
          toJSON: () => ({}),
        }) as DOMRect
      const 点击 = 造点击事件(0, 0, 0)
      标签.element.dispatchEvent(点击)
      expect(壳.emitted('qie-huan')?.[0]?.[0]).toEqual({ x: 128, y: 32.5 })
    } finally {
      壳.unmount()
    }
  })
})

describe('全局菜单主题切换集成', () => {
  it('顶部胶囊保留锚点并在不支持 View Transition 时即时切换主题', async () => {
    const 壳 = await 挂载菜单()
    try {
      const 容器 = 壳.get('.zhuti-qiehuan-anniu')
      expect(容器.attributes('data-ding-lan-yuan')).toBe('zhuTi')
      expect(容器.classes()).toContain('dian-ji-qu-44')
      expect(容器.attributes('title')).toBe('切换浅色模式')
      expect(容器.attributes('aria-label')).toBe('切换浅色模式')
      expect(容器.find('.theme-switch').exists()).toBe(true)
      expect(容器.find('.theme-switch__container').exists()).toBe(true)
      const 仓库 = 使用主题仓库()
      expect(仓库.dangQianZhuti).toBe(暗色值)
      容器.get('.theme-switch').element.dispatchEvent(造点击事件(640, 26))
      await nextTick()
      expect(仓库.dangQianZhuti).toBe(浅色值)
      expect(localStorage.getItem(主题键)).toBe(浅色值)
      expect(document.documentElement.getAttribute('data-theme')).toBe('light')
      expect(容器.attributes('title')).toBe('切换深色模式')
      expect((容器.get('.theme-switch__checkbox').element as HTMLInputElement).checked).toBe(false)
    } finally {
      壳.unmount()
    }
  })

  it('支持 View Transition 时从点击坐标扩散圆形并切换主题', async () => {
    const 动画 = vi.fn()
    const 启动 = vi.fn((回调: () => void | Promise<void>) => {
      void Promise.resolve(回调())
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
        updateCallbackDone: Promise.resolve(),
        skipTransition: vi.fn(),
      }
    })
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: 启动,
    })
    Object.defineProperty(document.documentElement, 'animate', {
      configurable: true,
      writable: true,
      value: 动画,
    })
    const 壳 = await 挂载菜单()
    try {
      const 仓库 = 使用主题仓库()
      const 胶囊 = 壳.get('.zhuti-qiehuan-anniu .theme-switch')
      胶囊.element.dispatchEvent(造点击事件(420, 180))
      await nextTick()
      await Promise.resolve()
      await Promise.resolve()
      await Promise.resolve()
      expect(启动).toHaveBeenCalledTimes(1)
      expect(仓库.dangQianZhuti).toBe(浅色值)
      expect(document.documentElement.getAttribute('data-theme')).toBe('light')
      expect(动画).toHaveBeenCalledTimes(1)
      const [关键帧, 选项] = 动画.mock.calls[0] as [Record<string, unknown>, Record<string, unknown>]
      const 半径 = Math.hypot(
        Math.max(420, window.innerWidth - 420),
        Math.max(180, window.innerHeight - 180),
      )
      expect(关键帧).toEqual({
        clipPath: ['circle(0px at 420px 180px)', `circle(${半径}px at 420px 180px)`],
      })
      expect(选项).toEqual({
        duration: 520,
        easing: 'ease-in-out',
        pseudoElement: '::view-transition-new(root)',
      })
    } finally {
      壳.unmount()
      delete (document as Document & { startViewTransition?: unknown }).startViewTransition
      delete (document.documentElement as HTMLElement & { animate?: unknown }).animate
    }
  })

  it('prefers-reduced-motion 时跳过 View Transition 即时切换', async () => {
    const 启动 = vi.fn()
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: 启动,
    })
    const 原MatchMedia = window.matchMedia
    window.matchMedia = ((查询: string) => ({
      matches: 查询.includes('prefers-reduced-motion'),
      media: 查询,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
    const 壳 = await 挂载菜单()
    try {
      const 仓库 = 使用主题仓库()
      壳.get('.zhuti-qiehuan-anniu .theme-switch').element.dispatchEvent(造点击事件(500, 200))
      await nextTick()
      expect(启动).not.toHaveBeenCalled()
      expect(仓库.dangQianZhuti).toBe(浅色值)
      expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    } finally {
      壳.unmount()
      window.matchMedia = 原MatchMedia
      delete (document as Document & { startViewTransition?: unknown }).startViewTransition
    }
  })

  it('跨标签 storage 事件同步后胶囊勾选状态跟随主题仓库', async () => {
    const 壳 = await 挂载菜单()
    try {
      const 仓库 = 使用主题仓库()
      仓库.chuShiHua()
      const 勾选 = 壳.get('.theme-switch__checkbox').element as HTMLInputElement
      expect(勾选.checked).toBe(true)
      window.dispatchEvent(new StorageEvent('storage', { key: 主题键, newValue: 浅色值 }))
      await nextTick()
      expect(仓库.dangQianZhuti).toBe(浅色值)
      expect(document.documentElement.getAttribute('data-theme')).toBe('light')
      expect(勾选.checked).toBe(false)
    } finally {
      壳.unmount()
    }
  })
})
