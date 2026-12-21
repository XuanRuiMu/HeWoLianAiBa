import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { nextTick } from 'vue'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import 根组件 from '@/根组件.vue'

const 项目根 = resolve(__dirname, '../..')

function 读(路径: string): string {
  return readFileSync(resolve(项目根, 路径), 'utf8')
}

type 内部 = Record<string, unknown>

function 建路由() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'zhuye', component: { template: '<div />' } }],
  })
}

function 建盖层(): HTMLElement {
  const 盖 = document.createElement('div')
  盖.className = 'guodu-fugai'
  盖.style.display = 'none'
  document.body.appendChild(盖)
  return 盖
}

async function 建现场(开时 = 0) {
  const 子窗口 = { postMessage: vi.fn() } as unknown as Window
  const 包装 = mount(根组件, {
    global: {
      stubs: {
        CuoWuBianJie: { template: '<div><slot /></div>' },
        DuanWangHengFu: true,
        QuanJuCaiDan: true,
        ShiShiRiJie: true,
        ShiShiRiZhi: true,
        YeMianGuoDuZaiRu: true,
        RouterView: true,
      },
      plugins: [建路由()],
    },
  })
  const 内部 = (包装.vm as unknown as { $: { setupState: 内部 } }).$.setupState
  const 框架 = { contentWindow: 子窗口 } as unknown as HTMLIFrameElement
  内部.grassIframe = 框架
  内部.caoDiYiKaiGong = false
  内部.caoDiShouCiGuoDuJieShu = false
  ;(内部 as { 起时?: number }).起时 = 开时
  await nextTick()
  return { 包装, 内部, 子窗口 }
}

function 取发送(子窗口: Window, 类型: string) {
  const 调 = (子窗口.postMessage as unknown as ReturnType<typeof vi.fn>).mock.calls
  return 调.filter((甲) => (甲[0] as { type?: string } | null)?.type === 类型)
}

afterEach(() => {
  document.querySelectorAll('.guodu-fugai').forEach((甲) => 甲.remove())
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('U16 草地开工门槛与过渡同步', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('过渡进行中不发 grass-go，过渡结束后才发，且只发一次', async () => {
    const { 内部, 子窗口, 包装 } = await 建现场()
    const 盖 = 建盖层()
    盖.style.display = 'block'
    内部.caoDiShouCiGuoDuJieShu = true
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(取发送(子窗口, 'grass-go')).toHaveLength(0)
    盖.style.display = 'none'
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(取发送(子窗口, 'grass-go')).toHaveLength(1)
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    ;(内部.faCaoDiKaiGong as () => void)()
    expect(取发送(子窗口, 'grass-go')).toHaveLength(1)
    包装.unmount()
  })

  it('首屏满站点配置的延时后即便没发生过过渡也开工', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(999999)
    const { 内部, 子窗口, 包装 } = await 建现场()
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(取发送(子窗口, 'grass-go')).toHaveLength(1)
    包装.unmount()
  })

  it('首屏未满延时且没有过渡时不提前开工', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(10)
    const { 内部, 子窗口, 包装 } = await 建现场()
    建盖层()
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(取发送(子窗口, 'grass-go')).toHaveLength(0)
    包装.unmount()
  })

  it('首次过渡只在真到假时置位，淡出中途不置位', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(10)
    const { 内部, 包装 } = await 建现场()
    const 盖 = 建盖层()
    盖.style.display = 'block'
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(内部.caoDiShouCiGuoDuJieShu).toBe(false)
    盖.classList.add('guodu-danchu')
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(内部.caoDiShouCiGuoDuJieShu).toBe(false)
    盖.style.display = 'none'
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(内部.caoDiShouCiGuoDuJieShu).toBe(true)
    包装.unmount()
  })

  it('过渡状态消息只在变化时发送', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(10)
    const { 内部, 子窗口, 包装 } = await 建现场()
    const 盖 = 建盖层()
    盖.style.display = 'block'
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(取发送(子窗口, 'grass-transition')).toHaveLength(1)
    盖.style.display = 'none'
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    const 消息 = 取发送(子窗口, 'grass-transition').map(
      (甲) => (甲[0] as { active: boolean }).active,
    )
    expect(消息).toEqual([true, false])
    包装.unmount()
  })

  it('卸载时清掉过渡轮询定时器', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(10)
    const { 内部, 包装 } = await 建现场()
    expect(内部.caoDiGuoDuDingShiQi).not.toBeNull()
    包装.unmount()
    expect(内部.caoDiGuoDuDingShiQi).toBeNull()
  })

  it('背景重载时复位开工标记，新文档可以重新收到 grass-go', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(999999)
    const { 内部, 子窗口, 包装 } = await 建现场()
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(取发送(子窗口, 'grass-go')).toHaveLength(1)
    ;(内部.chongShiBeiJingJiaZai as () => void)()
    expect(内部.caoDiYiKaiGong).toBe(false)
    ;(内部.tongBuCaoDiGuoDu as () => void)()
    expect(取发送(子窗口, 'grass-go')).toHaveLength(2)
    包装.unmount()
  })
})

interface 假窗记录 {
  注入: string[]
  监听: Map<string, Array<(事: unknown) => void>>
}

function 装引擎注入(查询: string, 父盖层: { display: string } | null, 时钟: { 值: number }) {
  const 记录: 假窗记录 = { 注入: [], 监听: new Map() }
  const 假窗 = {
     location: { search: 查询 },
    parent: 父盖层
      ? { document: { querySelector: () => ({ style: { display: 父盖层.display } }) } }
      : null,
    performance: { now: () => 时钟.值 },
    addEventListener: (类: string, 函: (事: unknown) => void) => {
      const 列 = 记录.监听.get(类) ?? []
      列.push(函)
      记录.监听.set(类, 列)
    },
  }
  const 假文档 = {
    createElement: () => ({ type: '', crossOrigin: '', src: '' }),
    head: {
      appendChild: (节: { src: string }) => {
        记录.注入.push(节.src)
      },
    },
  }
  const 源 = 读('public/grass-bg/scripts/block-02.js')
  new Function('window', 'document', 'URLSearchParams', 'performance', 源)(
    假窗,
    假文档,
    URLSearchParams,
    假窗.performance,
  )
  return 记录
}

describe('U16 草地引擎注入门槛', () => {
  it('收到 grass-go 立即注入，且重复消息不重复注入', () => {
    const 记录 = 装引擎注入('?zhuRuChaoShi=15000', null, { 值: 0 })
    expect(记录.注入).toHaveLength(0)
    const 处理 = 记录.监听.get('message') ?? []
    处理.forEach((函) => 函({ data: { type: 'grass-go' } }))
    处理.forEach((函) => 函({ data: { type: 'grass-go' } }))
    expect(记录.注入).toHaveLength(1)
    expect(记录.注入[0]).toContain('-assets-index-G3tB3Owe-purple.patched.js')
  })

  it('兜底到点时若父页正在过渡，延后注入，不在过渡窗口里起引擎', () => {
    vi.useFakeTimers()
    const 时钟 = { 值: 0 }
    const 父盖层 = { display: 'block' }
    const 记录 = 装引擎注入('?zhuRuChaoShi=15000', 父盖层, 时钟)
    vi.advanceTimersByTime(15000)
    时钟.值 = 15000
    expect(记录.注入).toHaveLength(0)
    父盖层.display = 'none'
    vi.advanceTimersByTime(300)
    expect(记录.注入).toHaveLength(1)
  })

  it('兜底在无过渡时按配置的毫秒数起引擎', () => {
    vi.useFakeTimers()
    const 记录 = 装引擎注入('?zhuRuChaoShi=8000', null, { 值: 0 })
    vi.advanceTimersByTime(7999)
    expect(记录.注入).toHaveLength(0)
    vi.advanceTimersByTime(1)
    expect(记录.注入).toHaveLength(1)
  })
})

describe('U16 草地渲染闸过渡抑制自愈', () => {
  it('过渡抑制超过上限后自动放开，不会永久空白', () => {
    const 时钟 = { 值: 100000 }
    const 监听 = new Map<string, Array<(事: unknown) => void>>()
    const 假窗: Record<string, unknown> = {
      location: { search: '' },
      performance: { now: () => 时钟.值 },
      addEventListener: (类: string, 函: (事: unknown) => void) => {
        const 列 = 监听.get(类) ?? []
        列.push(函)
        监听.set(类, 列)
      },
    }
    假窗.window = 假窗
    const 源 = 读('public/grass-bg/scripts/block-11.js')
    new Function('window', 'document', 'URLSearchParams', 'performance', 'setTimeout', 'setInterval', 源)(
      假窗,
      { createElement: () => ({}) },
      URLSearchParams,
      假窗.performance as { now: () => number },
      () => 0,
      () => 0,
    )
    const 闸 = 假窗.__caoDiYuBianYi as { jian: (根: unknown, 机: unknown) => boolean; 过渡中: boolean }
    expect(闸.过渡中).toBe(false)
    时钟.值 = 200000
    void 闸.jian({}, null)
    ;(监听.get('message') ?? []).forEach((函) => 函({ data: { type: 'grass-transition', active: true } }))
    expect(闸.过渡中).toBe(true)
    时钟.值 = 201000
    expect(闸.jian({}, null)).toBe(true)
    时钟.值 = 206500
    expect(闸.jian({}, null)).toBe(false)
    expect(闸.过渡中).toBe(false)
  })

  it('渲染闸补丁脚本幂等且自检钩子存在', async () => {
    const 包文 = 读('public/grass-bg/references/-assets-index-G3tB3Owe-purple.patched.js')
    expect(包文.split('window.__caoDiYuBianYi&&window.__caoDiYuBianYi.jian(E,W)').length - 1).toBe(1)
  })
})
