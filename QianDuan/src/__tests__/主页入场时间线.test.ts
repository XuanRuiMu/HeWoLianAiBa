import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { 使用用户仓库 } from '@/stores/用户'
import { 主页入场 } from '@/config/设计令牌'

const { 路由推 } = vi.hoisted(() => ({ 路由推: vi.fn(async () => undefined) }))

vi.mock('vue-router', async (importOriginal) => {
  const 实际 = await importOriginal<typeof import('vue-router')>()
  return { ...实际, useRouter: () => ({ push: 路由推 }) }
})

import 主页内容 from '@/views/主页内容.vue'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string): string =>
  readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

describe('主页入场时间线', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('按绝对时间逐个暴露元素，间隔恒定', () => {
    const 仓 = 使用用户仓库()
    仓.qiDongZhuYeRuChang()
    expect(仓.主页入场序号).toBe(0)
    vi.advanceTimersByTime(主页入场.首元素延迟 - 1)
    expect(仓.主页入场序号).toBe(0)
    vi.advanceTimersByTime(1)
    expect(仓.主页入场序号).toBe(1)
    for (let 序 = 2; 序 <= 主页入场.元素总数; 序 += 1) {
      vi.advanceTimersByTime(主页入场.元素间隔)
      expect(仓.主页入场序号).toBe(序)
    }
  })

  it('重置后未到期的定时器全部作废', () => {
    const 仓 = 使用用户仓库()
    仓.qiDongZhuYeRuChang()
    vi.advanceTimersByTime(主页入场.首元素延迟)
    expect(仓.主页入场序号).toBe(1)
    仓.zhongZhiZhuYeRuChang()
    vi.advanceTimersByTime(主页入场.元素间隔 * 主页入场.元素总数 + 主页入场.首元素延迟)
    expect(仓.主页入场序号).toBe(0)
  })

  it('重复启动不会叠加两套时间线', () => {
    const 仓 = 使用用户仓库()
    仓.qiDongZhuYeRuChang()
    vi.advanceTimersByTime(主页入场.首元素延迟 - 100)
    仓.qiDongZhuYeRuChang()
    vi.advanceTimersByTime(101)
    expect(仓.主页入场序号).toBe(0)
    vi.advanceTimersByTime(主页入场.首元素延迟)
    expect(仓.主页入场序号).toBe(1)
  })
})

function 设减少动效(减少: boolean): void {
  window.matchMedia = ((查询: string) => ({
    matches: 减少 && 查询.includes('prefers-reduced-motion'),
    media: 查询,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

describe('主页模式卡切换过渡', () => {
  const 原MatchMedia = window.matchMedia
  let 壳: VueWrapper | null = null

  beforeEach(() => {
    vi.clearAllMocks()
    路由推.mockClear()
    setActivePinia(createPinia())
    document.documentElement.classList.remove('mo-shi-jiang-ji-dan-ru', 'mo-shi-zhuan-chang-zhong')
    delete (document as Document & { startViewTransition?: unknown }).startViewTransition
    vi.useRealTimers()
  })

  afterEach(() => {
    壳?.unmount()
    壳 = null
    window.matchMedia = 原MatchMedia
    delete (document as Document & { startViewTransition?: unknown }).startViewTransition
    document.documentElement.classList.remove('mo-shi-jiang-ji-dan-ru', 'mo-shi-zhuan-chang-zhong')
    vi.useRealTimers()
  })

  function 挂主页(): VueWrapper {
    const pinia = createPinia()
    setActivePinia(pinia)
    壳 = mount(主页内容, { global: { plugins: [pinia] }, attachTo: document.body })
    return 壳
  }

  it('模式卡与目标页共享 view-transition-name，View Transition 只动具名元素且不污染 root', () => {
    const 主页 = 读('views/主页内容.vue')
    const 向导 = 读('views/资料设置向导.vue')
    const 挑战 = 读('views/挑战主页.vue')
    const 过渡 = 读('styles/步骤过渡.css')
    const 日夜 = 读('components/表单/日夜切换.vue')
    expect(主页).toContain("import { jianShaoDongXiaoGuo } from '@/utils/动效偏好'")
    expect(主页).toContain("typeof document.startViewTransition === 'function'")
    expect(主页).toContain('document.startViewTransition(')
    expect(主页).toContain("router.push('/profile-setup')")
    expect(主页).toContain("router.push('/tiao-zhan')")
    expect(主页).toContain("getPropertyValue('--dongxiao-man')")
    expect(主页).toContain('await nextTick()')
    expect(主页).toContain("const 模式转场类 = 'mo-shi-zhuan-chang-zhong'")
    expect(主页).toContain('gen.classList.add(模式转场类)')
    expect(主页).toContain('gen.classList.remove(模式转场类)')
    expect(主页).not.toContain('view-transition-name:')
    expect(向导).not.toContain('view-transition-name:')
    expect(挑战).not.toContain('view-transition-name:')
    expect(过渡).toMatch(
      /\.mo-shi-zhuan-chang-zhong \.zhuye-quyu\s*\{\s*view-transition-name:\s*zhuye-quyu;/,
    )
    expect(过渡).toMatch(
      /\.mo-shi-zhuan-chang-zhong \.putong-moshi-kapian\s*\{\s*view-transition-name:\s*pu-tong-mo-shi;/,
    )
    expect(过渡).toMatch(
      /\.mo-shi-zhuan-chang-zhong \.tiaozhan-moshi-kapian\s*\{\s*view-transition-name:\s*tiao-zhan-mo-shi;/,
    )
    expect(过渡).toMatch(
      /\.mo-shi-zhuan-chang-zhong \.ziliao-shezhi\s*\{\s*view-transition-name:\s*pu-tong-mo-shi;/,
    )
    expect(过渡).toMatch(
      /\.mo-shi-zhuan-chang-zhong \.tiaozhan-yemian\s*\{\s*view-transition-name:\s*tiao-zhan-mo-shi;/,
    )
    expect(过渡).not.toMatch(/::view-transition-(?:old|new|group)\(root\)/)
    expect(过渡).not.toContain('::view-transition-group(*)')
    expect(过渡).not.toContain('::view-transition-old(*)')
    expect(过渡).not.toContain('::view-transition-new(*)')
    expect(过渡).toContain('::view-transition-group(pu-tong-mo-shi)')
    expect(过渡).toContain('::view-transition-group(tiao-zhan-mo-shi)')
    expect(过渡).toContain('::view-transition-old(pu-tong-mo-shi)')
    expect(过渡).toContain('::view-transition-new(pu-tong-mo-shi)')
    expect(过渡).toContain('::view-transition-old(tiao-zhan-mo-shi)')
    expect(过渡).toContain('::view-transition-new(tiao-zhan-mo-shi)')
    expect(过渡).toContain('::view-transition-group(zhuye-quyu)')
    expect(过渡).toContain('::view-transition-old(zhuye-quyu)')
    expect(过渡).toMatch(/animation:[^;]*var\(--dongxiao-(?:biaozhun|man)\)/)
    expect(过渡).toContain('.mo-shi-jiang-ji-dan-ru .ziliao-shezhi')
    expect(过渡).toContain('.mo-shi-jiang-ji-dan-ru .tiaozhan-yemian')
    expect(过渡).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*::view-transition-group\(pu-tong-mo-shi\),/,
    )
    expect(日夜).toContain('::view-transition-old(root)')
    expect(日夜).toContain('animation: none;')
  })

  it('点击普通/挑战模式卡走 document.startViewTransition，回调等待 router.push 与 nextTick 后完成', async () => {
    let 解析首跳: (() => void) | null = null
    const 回调们: Array<Promise<void>> = []
    路由推.mockImplementationOnce(
      () =>
        new Promise<void>((jieJue) => {
          解析首跳 = jieJue
        }),
    )
    const 调用时带类: boolean[] = []
    const 启动 = vi.fn((回调: () => void | Promise<void>) => {
      调用时带类.push(document.documentElement.classList.contains('mo-shi-zhuan-chang-zhong'))
      const 承诺 = Promise.resolve(回调())
      回调们.push(承诺)
      return {
        ready: Promise.resolve(),
        finished: 承诺,
        updateCallbackDone: 承诺,
        skipTransition: vi.fn(),
      }
    })
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: 启动,
    })
    const 包 = 挂主页()
    await 包.get('.putong-moshi-kapian').trigger('click')
    await flushPromises()
    expect(启动).toHaveBeenCalledTimes(1)
    expect(路由推).toHaveBeenCalledWith('/profile-setup')
    expect(调用时带类[0], '抓取旧快照前必须已挂模式转场类').toBe(true)
    expect(回调们, '启动 mock 必须保留回调 Promise').toHaveLength(1)
    let 首跳回调完成 = false
    回调们[0].then(() => {
      首跳回调完成 = true
    })
    await flushPromises()
    expect(首跳回调完成, 'router.push 未完成时过渡回调不得提前 resolve').toBe(false)
    expect(document.documentElement.classList.contains('mo-shi-zhuan-chang-zhong')).toBe(true)
    解析首跳?.()
    await flushPromises()
    expect(首跳回调完成, 'router.push 与 nextTick 完成后过渡回调才 resolve').toBe(true)
    expect(document.documentElement.classList.contains('mo-shi-zhuan-chang-zhong')).toBe(false)

    路由推.mockImplementationOnce(async () => undefined)
    await 包.get('.tiaozhan-moshi-kapian').trigger('click')
    await flushPromises()
    expect(启动).toHaveBeenCalledTimes(2)
    expect(路由推).toHaveBeenCalledWith('/tiao-zhan')
    expect(调用时带类[1]).toBe(true)
    expect(回调们).toHaveLength(2)
    await 回调们[1]
    await flushPromises()
    expect(document.documentElement.classList.contains('mo-shi-zhuan-chang-zhong')).toBe(false)
  })

  it('prefers-reduced-motion 下直接跳转，不调用 View Transition 也不挂降级淡入', async () => {
    const 启动 = vi.fn()
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: 启动,
    })
    设减少动效(true)
    const 包 = 挂主页()
    await 包.get('.putong-moshi-kapian').trigger('click')
    await flushPromises()
    expect(启动).not.toHaveBeenCalled()
    expect(路由推).toHaveBeenCalledWith('/profile-setup')
    expect(document.documentElement.classList.contains('mo-shi-jiang-ji-dan-ru')).toBe(false)
  })

  it('不支持 View Transition 时直接跳转，慢路由解析后按动画令牌清理降级淡入类', async () => {
    vi.useFakeTimers()
    const 令牌样式 = document.createElement('style')
    令牌样式.textContent = 读('styles/动画令牌.css')
    document.head.appendChild(令牌样式)
    let 解析跳转: (() => void) | null = null
    路由推.mockImplementationOnce(
      () =>
        new Promise<void>((jieJue) => {
          解析跳转 = jieJue
        }),
    )
    try {
      const 包 = 挂主页()
      await 包.get('.putong-moshi-kapian').trigger('click')
      expect(路由推).toHaveBeenCalledWith('/profile-setup')
      expect(document.documentElement.classList.contains('mo-shi-jiang-ji-dan-ru')).toBe(true)
      vi.advanceTimersByTime(1000)
      expect(
        document.documentElement.classList.contains('mo-shi-jiang-ji-dan-ru'),
        '慢 chunk 未解析前不得提前摘类',
      ).toBe(true)
      解析跳转?.()
      await vi.advanceTimersByTimeAsync(0)
      await 包.vm.$nextTick()
      expect(document.documentElement.classList.contains('mo-shi-jiang-ji-dan-ru')).toBe(true)
      vi.advanceTimersByTime(259)
      expect(document.documentElement.classList.contains('mo-shi-jiang-ji-dan-ru')).toBe(true)
      vi.advanceTimersByTime(1)
      expect(document.documentElement.classList.contains('mo-shi-jiang-ji-dan-ru')).toBe(false)
    } finally {
      令牌样式.remove()
    }
  })
})
