import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { nextTick } from 'vue'
import 根组件 from '@/根组件.vue'

type 归一化位置 = { x: number; y: number }
type 可写记录 = Record<string, unknown>

interface 可见成员 {
  grassIframe: HTMLIFrameElement | null
  yingJiaZaiBeiJing: boolean
  beiJingJiuXu: boolean
  shiYongCaoDiBeiJing: boolean
  luoPanYiTing: boolean
  luoPanZhiZhen: 归一化位置
  luoPanJiZhun: { beta: number; gamma: number } | null
  luoPanYiZhuCe: boolean
  chumoZhong: boolean
  shiFouChuMo: () => boolean
  qiDongBeiJingJiaZai: () => Promise<void>
}

interface 测试现场 {
  包装: ReturnType<typeof mount>
  可见: 可见成员
  位置: 归一化位置
  派发画布事件: ReturnType<typeof vi.fn>
  画布事件记录: () => Array<{ type: string; pointerType?: string }>
  方向监听数: () => number
  授权: (结果: string) => Promise<void>
  派发方向: (beta: number, gamma: number) => void
  派发页面隐藏: (隐藏: boolean) => void
  改路由: (路径: string) => Promise<void>
}

const 恢复队列: Array<() => void> = []

function 保存并覆盖(对象: object, 键: string, 值: unknown) {
  const 原描述 = Object.getOwnPropertyDescriptor(对象, 键)
  恢复队列.push(() => {
    if (原描述) Object.defineProperty(对象, 键, 原描述)
    else delete (对象 as 可写记录)[键]
  })
  Object.defineProperty(对象, 键, { configurable: true, value: 值 })
}

function 建方向事件(beta: number, gamma: number): Event {
  const 事件 = new Event('deviceorientation') as Event & { beta: number; gamma: number }
  Object.defineProperties(事件, {
    beta: { value: beta },
    gamma: { value: gamma },
  })
  return 事件
}

function 建触摸事件(clientX: number, clientY: number): Event {
  const 事件 = new Event('touchmove') as Event & { touches: Array<{ clientX: number; clientY: number }> }
  Object.defineProperty(事件, 'touches', { value: [{ clientX, clientY }] })
  return 事件
}

function 建指针事件(类型: string, 指针类型: string, clientX: number, clientY: number): Event {
  const 事件 = new Event(类型)
  Object.defineProperties(事件, {
    pointerType: { value: 指针类型 },
    clientX: { value: clientX },
    clientY: { value: clientY },
  })
  return 事件
}

async function 建现场(触屏: boolean): Promise<测试现场> {
  setActivePinia(createPinia())
  const 路由 = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'zhuJieMian', component: { template: '<div />' } },
      { path: '/chat', name: 'liaoTian', component: { template: '<div />' } },
    ],
  })
  await 路由.push('/')
  await 路由.isReady()

  保存并覆盖(window, 'matchMedia', vi.fn(() => ({
    matches: 触屏,
    media: '',
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })))
  if (触屏) 保存并覆盖(window, 'ontouchstart', undefined)
  else if ('ontouchstart' in window) {
    const 原描述 = Object.getOwnPropertyDescriptor(window, 'ontouchstart')
    恢复队列.push(() => {
      if (原描述) Object.defineProperty(window, 'ontouchstart', 原描述)
      else delete (window as 可写记录).ontouchstart
    })
    delete (window as 可写记录).ontouchstart
  }
  保存并覆盖(navigator, 'maxTouchPoints', 触屏 ? 5 : 0)

  const 方向目标 = new EventTarget()
  const 方向回调 = new Set<EventListenerOrEventListenerObject>()
  const 原添加 = window.addEventListener.bind(window)
  const 原移除 = window.removeEventListener.bind(window)
  保存并覆盖(window, 'addEventListener', ((类型: string, 回调: EventListenerOrEventListenerObject, 选项?: unknown) => {
    if (类型 === 'deviceorientation') {
      方向回调.add(回调)
      方向目标.addEventListener(类型, 回调, 选项 as boolean | AddEventListenerOptions)
    } else {
      原添加(类型, 回调, 选项 as boolean | AddEventListenerOptions)
    }
  }) as typeof window.addEventListener)
  保存并覆盖(window, 'removeEventListener', ((类型: string, 回调: EventListenerOrEventListenerObject, 选项?: unknown) => {
    if (类型 === 'deviceorientation') {
      方向回调.delete(回调)
      方向目标.removeEventListener(类型, 回调, 选项 as boolean | EventListenerOptions)
    } else {
      原移除(类型, 回调, 选项 as boolean | EventListenerOptions)
    }
  }) as typeof window.removeEventListener)

  let 解析授权: ((结果: string) => void) | null = null
  保存并覆盖(window, 'DeviceOrientationEvent', {
    requestPermission: vi.fn(() => new Promise<string>((解析) => {
      解析授权 = 解析
    })),
  })

  const 位置: 归一化位置 = { x: 0, y: 0 }
  const 画布事件: Array<{ type: string; pointerType?: string }> = []
  const 派发画布事件 = vi.fn((事件: Event & { pointerType?: string }) => {
    画布事件.push({ type: 事件.type, pointerType: 事件.pointerType })
  })
  const 子窗口 = {
    __experience: {
      engine: {
        pointer: { normalizedPosition: 位置 },
        sizes: { width: 400, height: 800 },
        canvas: { dispatchEvent: 派发画布事件 },
      },
    },
    innerWidth: 400,
    innerHeight: 800,
    PointerEvent: undefined,
    PointerEvent: class {
      type: string
      clientX: number
      clientY: number
      pointerType: string
      constructor(类型: string, 选项: { clientX: number; clientY: number; pointerType: string }) {
        this.type = 类型
        this.clientX = 选项.clientX
        this.clientY = 选项.clientY
        this.pointerType = 选项.pointerType
      }
    },
    postMessage: vi.fn(),
  }

  const 包装 = mount(根组件, {
    global: {
      stubs: {
        CuoWuBianJie: { template: '<div><slot /></div>' },
        DuanWangHengFu: true,
        QuanJuCaiDan: true,
        ShiShiRiZhi: true,
        YeMianGuoDuZaiRu: true,
        RouterView: true,
      },
      plugins: [路由],
    },
  })
  const 可见 = 包装.vm as unknown as 可见成员
  vi.spyOn(可见, 'qiDongBeiJingJiaZai').mockResolvedValue(undefined)
  可见.yingJiaZaiBeiJing = true
  await nextTick()
  const 框架 = 包装.find('iframe.grass-bg-iframe').element as HTMLIFrameElement
  Object.defineProperty(框架, 'contentWindow', { configurable: true, value: 子窗口 })
  const 内部 = (可见 as unknown as { $: { setupState: Record<string, unknown> } }).$.setupState
  内部.grassIframe = 框架
  内部.beiJingJiuXu = true
  await nextTick()

  return {
     包装,
     可见,
     位置,
     派发画布事件,
      画布事件记录: () => 画布事件,
      方向监听数: () => 方向回调.size,
    授权: async (结果) => {
      解析授权?.(结果)
      await Promise.resolve()
      await nextTick()
    },
    派发方向: (beta, gamma) => {
      方向目标.dispatchEvent(建方向事件(beta, gamma))
    },
    激活陀螺仪: () => {
      const 内部 = (可见 as unknown as { $: { setupState: Record<string, unknown> } }).$.setupState
      const 确认注册 = 内部.queRenLuoPanZhuCe as (() => void) | undefined
      确认注册?.()
      const 启动 = 内部.qiDongLuoPan as (() => Promise<void>) | undefined
      void 启动?.()
    },
    派发页面隐藏: (隐藏) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: 隐藏 })
      document.dispatchEvent(new Event('visibilitychange'))
    },
    改路由: async (路径) => {
      await 路由.push(路径)
      await nextTick()
    },
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  while (恢复队列.length) 恢复队列.pop()?.()
})

describe('FP-01 草地背景陀螺仪单一输入源', () => {
  it('触摸设备方向事件写入既有归一化位置，主导期间不注入画布第二源', async () => {
    const 现场 = await 建现场(true)
    现场.激活陀螺仪()
    expect(现场.可见.beiJingJiuXu).toBe(true)
    expect(现场.可见.grassIframe).not.toBeNull()
    现场.派发方向(10, 15)
    现场.派发方向(13, 17)
    expect(现场.可见.luoPanYiTing).toBe(true)
    expect(现场.可见.luoPanZhiZhen).toEqual({ x: 0.2, y: -0.3 })
    expect(现场.位置).toEqual({ x: 0.2, y: -0.3 })
    expect(现场.派发画布事件).not.toHaveBeenCalled()
    现场.包装.unmount()
  })

  it('真实指针和触摸到来时让出主导权，并在指针静默窗口后才交还陀螺仪', async () => {
    const 现场 = await 建现场(true)
    现场.激活陀螺仪()
    现场.派发方向(10, 15)
    现场.派发方向(13, 17)
    expect(现场.位置).toEqual({ x: 0.2, y: -0.3 })

    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 100, clientY: 200 }))
    expect(现场.可见.luoPanYiTing).toBe(false)
    expect(现场.位置).toEqual({ x: -0.5, y: 0.5 })

    现场.派发方向(12, 17)
    expect(现场.可见.luoPanYiTing, '指针刚活动，陀螺仪不得立刻抢回主导权').toBe(false)

    await new Promise((res) => setTimeout(res, 300))
    现场.派发方向(12, 17)
    expect(现场.可见.luoPanYiTing, '指针静默超窗口后陀螺仪接管').toBe(true)
    expect(
      现场.位置,
      '让位时已清基准，重新接管须以当前姿态为新基准，避免视角跳变',
    ).toEqual({ x: 0, y: -0 })
    现场.派发方向(15, 20)
    expect(现场.位置).toEqual({ x: 0.3, y: -0.3 })

    window.dispatchEvent(建触摸事件(300, 600))
    expect(现场.可见.luoPanYiTing).toBe(false)
    expect(现场.位置).toEqual({ x: 0.5, y: -0.5 })
    expect(现场.派发画布事件, '手扒草地恢复：触摸主导时需向画布派发 pointermove 驱动草弯曲').toHaveBeenCalled()
    现场.包装.unmount()
  })

  it('页面隐藏清零基准和主导权，权限拒绝注销方向监听', async () => {
    const 现场 = await 建现场(true)
    现场.激活陀螺仪()
    现场.派发方向(10, 15)
    现场.派发方向(13, 17)
    expect(现场.可见.luoPanYiTing).toBe(true)
    expect(现场.可见.luoPanJiZhun).not.toBeNull()
    expect(现场.方向监听数()).toBe(1)

    现场.派发页面隐藏(true)
    expect(现场.可见.luoPanYiTing).toBe(false)
    expect(现场.可见.luoPanJiZhun).toBeNull()
    现场.派发页面隐藏(false)
    expect(现场.可见.luoPanJiZhun).toBeNull()

    await 现场.授权('denied')
    expect(现场.方向监听数(), '权限拒绝后必须注销方向监听').toBe(0)
    expect(现场.可见.luoPanYiZhuCe).toBe(false)
    expect(现场.可见.luoPanYiTing).toBe(false)
    现场.派发方向(7, 8)
    expect(现场.可见.luoPanYiTing).toBe(false)
    现场.包装.unmount()
  })

  it('授权成功保留基准重置，离开草地背景路由清零主导权并注销监听', async () => {
    const 现场 = await 建现场(true)
    现场.激活陀螺仪()
    现场.派发方向(10, 15)
    expect(现场.可见.luoPanJiZhun).not.toBeNull()
    await 现场.授权('granted')
    expect(现场.可见.luoPanJiZhun).toBeNull()
    expect(现场.方向监听数()).toBe(1)

    现场.派发方向(20, 30)
    现场.派发方向(22, 34)
    expect(现场.可见.luoPanYiTing).toBe(true)
    await 现场.改路由('/chat')
    expect(现场.可见.shiYongCaoDiBeiJing).toBe(false)
    expect(现场.方向监听数()).toBe(0)
    expect(现场.可见.luoPanYiTing).toBe(false)
    expect(现场.可见.luoPanJiZhun).toBeNull()
    现场.包装.unmount()
  })

  it('桌面鼠标同时驱动视差与画布草弯曲，且不注册方向监听', async () => {
    const 现场 = await 建现场(false)
    现场.派发方向(10, 15)
    现场.派发方向(13, 17)
    expect(现场.方向监听数()).toBe(0)
    expect(现场.可见.luoPanYiTing).toBe(false)
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 100, clientY: 200 }))
    expect(现场.位置).toEqual({ x: -0.5, y: 0.5 })
    expect(现场.画布事件记录()).toEqual([{ type: 'pointermove', pointerType: 'mouse' }])
    现场.包装.unmount()
  })

  it('桌面鼠标按下同样向画布派发 pointermove，按压不打断草地响应', async () => {
    const 现场 = await 建现场(false)
    window.dispatchEvent(建指针事件('pointermove', 'mouse', 100, 200))
    window.dispatchEvent(建指针事件('pointerdown', 'mouse', 300, 600))
    expect(现场.位置).toEqual({ x: 0.5, y: -0.5 })
    expect(现场.画布事件记录()).toEqual([
      { type: 'pointermove', pointerType: 'mouse' },
      { type: 'pointermove', pointerType: 'mouse' },
    ])
    expect(现场.方向监听数()).toBe(0)
    expect(现场.可见.luoPanYiTing).toBe(false)
    现场.包装.unmount()
  })
})
