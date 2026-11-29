import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { nextTick } from 'vue'
import 根组件 from '@/根组件.vue'

async function 建父页() {
  setActivePinia(createPinia())
  const 路由 = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'zhuJieMian', component: { template: '<div />' } },
      { path: '/chat', name: 'liaoTian', component: { template: '<div />' } },
    ],
  })
  void 路由.push('/')
  void 路由.isReady()
  const 发出: Array<Record<string, unknown>> = []
  const 子窗口 = { postMessage: vi.fn((消息: Record<string, unknown>) => 发出.push(消息)) }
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
  const 实例 = 包装.vm as unknown as {
    yingJiaZaiBeiJing: boolean
    grassIframe: HTMLIFrameElement | null
    chuLiBeiJingXiaoXi: (事件: MessageEvent) => void
    beiJingJiuXu: boolean
    beiJingGuaQi: boolean
    boFangYiFa: boolean
    beiJingShiBai: boolean
    beiJingChongShiCiShu: number
  }
  vi.spyOn(实例, 'qiDongBeiJingJiaZai').mockResolvedValue()
  实例.yingJiaZaiBeiJing = true
  await nextTick()
  const 框架 = 包装.find('iframe.grass-bg-iframe').element as HTMLIFrameElement
  Object.defineProperty(框架, 'contentWindow', { value: 子窗口, configurable: true })
  实例.grassIframe = 框架
  const 发消息 = (状态: string, 来源: unknown = 子窗口) => {
    实例.chuLiBeiJingXiaoXi(
      new MessageEvent('message', {
        source: 来源 as MessageEventSource,
        data: { source: 'cao-di-bei-jing', zhuangTai: 状态 },
      }),
    )
  }
  return { 包装, 实例, 发出, 子窗口, 发消息, 路由 }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FPB 父页严格握手交互', () => {
  it('没有可播放通知时不显示、不启动、不提前收尾', async () => {
    const { 包装, 发消息 } = await 建父页()
    发消息('jiu-xu')
    await nextTick()
    expect(包装.find('iframe.grass-bg-iframe').classes()).not.toContain('is-active')
    expect(包装.find('iframe.grass-bg-iframe').attributes('aria-hidden')).toBe('true')
    包装.unmount()
  })

  it('收到可播放后先显示再启动，不同步强制完成', async () => {
    const { 包装, 发消息, 发出 } = await 建父页()
    发消息('jiu-xu')
    await nextTick()
    发消息('ke-bo-fang')
    await nextTick()
    expect({
      已启动: 发出.some((消息) => messageType(消息) === 'grass-wave-start'),
      已收尾: 发出.some((消息) => messageType(消息) === 'grass-reveal-finish'),
    }).toEqual({ 已启动: true, 已收尾: false })
    expect(发出).toContainEqual({ type: 'grass-wave-start', yiJiuXu: true })
    expect(发出.some((消息) => 消息.type === 'grass-reveal-finish')).toBe(false)
    包装.unmount()
  })

  it('丢弃旧窗口和重试空窗期的背景消息', async () => {
    const { 包装, 发消息, 发出 } = await 建父页()
    发消息('jiu-xu', { postMessage: vi.fn() })
    发消息('ke-bo-fang', { postMessage: vi.fn() })
    expect(包装.find('iframe.grass-bg-iframe').classes()).not.toContain('is-active')
    expect(发出.some((消息) => messageType(消息) === 'grass-wave-start')).toBe(false)
    包装.unmount()
  })

  it('重试耗尽后保持失败画面且不显示草地', async () => {
    const { 包装, 实例, 发消息 } = await 建父页()
    实例.beiJingChongShiCiShu = 99
    发消息('shi-bai')
    await nextTick()
    expect(实例.beiJingShiBai).toBe(true)
    expect(包装.find('iframe.grass-bg-iframe').classes()).not.toContain('is-active')
    expect(包装.html()).toContain('草地背景加载失败，请稍后刷新重试')
    包装.unmount()
  })

  it('聊天页期间就绪后返回普通页，会补发启动并播放完整揭示', async () => {
    const { 包装, 实例, 发消息, 发出, 路由 } = await 建父页()
    await 路由.push('/chat')
    await nextTick()
    发消息('jiu-xu')
    await nextTick()
    expect(发出.some((消息) => messageType(消息) === 'grass-wave-start')).toBe(false)
    await 路由.push('/')
    await nextTick()
    expect({
      路由: 路由.currentRoute.value.name,
      暂停: 实例.beiJingGuaQi,
      已就绪: 实例.beiJingJiuXu,
      已启动: 发出.filter((消息) => messageType(消息) === 'grass-wave-start').length,
    }).toEqual({ 路由: 'zhuJieMian', 暂停: false, 已就绪: true, 已启动: 1 })
    expect(发出.some((消息) => messageType(消息) === 'grass-reveal-finish')).toBe(false)
    包装.unmount()
  })
})

function messageType(消息: Record<string, unknown>) {
  return 消息.type
}
