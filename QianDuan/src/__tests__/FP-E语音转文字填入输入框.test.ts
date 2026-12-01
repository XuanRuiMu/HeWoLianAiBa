import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import { XiaoXiPeiZhi } from '@/config/消息配置'
import { quKongHangShou } from '@/utils/消息内容块'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import 聊天页面 from '@/views/聊天页面.vue'
import 好友聊天 from '@/views/好友聊天.vue'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')

const { 录音依赖, 上传媒体, 转写音频, 上传好友媒体 } = vi.hoisted(() => ({
  录音依赖: [] as Array<Record<string, unknown>>,
  上传媒体: vi.fn(),
  转写音频: vi.fn(),
  上传好友媒体: vi.fn(),
}))

vi.mock('socket.io-client', () => ({
  io: () => ({
    on: () => undefined,
    emit: () => undefined,
    disconnect: () => undefined,
    removeAllListeners: () => undefined,
    connected: false,
  }),
}))

vi.mock('@/composables/use录音', async () => {
  const { ref } = await import('vue')
  return {
    use录音: (yiLai: Record<string, unknown>) => {
      录音依赖.push(yiLai)
      return {
        luYinMoShi: ref(false),
        luYinZhong: ref(false),
        luYinMiao: ref(0),
        luYinShangHuaQuXiao: ref(false),
        luYinHuaDongZhuanWenZi: ref(false),
        luYinBoXing: ref<number[]>([]),
        qieHuanLuYinMoShi: () => undefined,
        guanBiLuYinMoShi: () => undefined,
        zhunBeiLuYin: () => undefined,
        qingLiLuYinZiYuan: () => undefined,
        wanChengLuYin: async () => undefined,
        kaiShiLuYin: async () => undefined,
        dianJiLuYin: () => undefined,
        songKaiLuYin: () => undefined,
        zhuanWenZiLuYin: () => undefined,
        quXiaoLuYin: () => undefined,
        chuLiLuYinYiDong: () => undefined,
      }
    },
  }
})

const { 拉取消息, 拉取角色详情, 标记已读, 发送消息, 拉取好友消息 } = vi.hoisted(() => ({
  拉取消息: vi.fn(),
  拉取角色详情: vi.fn(),
  标记已读: vi.fn(async () => undefined),
  发送消息: vi.fn(),
  拉取好友消息: vi.fn(),
}))

vi.mock('@/api/聊天', async () => {
  const yuan = await vi.importActual<typeof import('@/api/聊天')>('@/api/聊天')
  return {
    ...yuan,
    huoQuXiaoXi: 拉取消息,
    huoQuJiaoSeXiangQing: 拉取角色详情,
    biaoJiYiDu: 标记已读,
    faSongXiaoXi: 发送消息,
    shangChuanMeiTi: 上传媒体,
    zhuanXieYuYin: 转写音频,
  }
})

vi.mock('@/api/社交', async () => {
  const yuan = await vi.importActual<typeof import('@/api/社交')>('@/api/社交')
  return {
    ...yuan,
    huoQuHaoYouXiaoXi: 拉取好友消息,
    shangChuanHaoYouMeiTi: 上传好友媒体,
    huoQuHaoYouLieBiao: vi.fn(async () => []),
    biaoJiHaoYouYiDu: vi.fn(async () => undefined),
  }
})

vi.mock('@/api/资料', async () => {
  const yuan = await vi.importActual<typeof import('@/api/资料')>('@/api/资料')
  return { ...yuan, huoQuMingPian: vi.fn(async () => ({ qi_pao_zi_ji: null })) }
})

const HuiHuaId = '22222222-2222-4222-8222-222222222222'
const HaoYouId = '44444444-4444-4444-8444-444444444444'
const 转写结果 = '我今天路过那家店，想起你说过的话'

async function 等稳定() {
  for (let ci = 0; ci < 12; ci++) await flushPromises()
}

function 光标在末尾(编辑器: Element): boolean {
  const 选择 = window.getSelection()
  if (!选择 || 选择.rangeCount === 0) return false
  const 范围 = 选择.getRangeAt(0)
  if (!范围.collapsed) return false
  if (!编辑器.contains(范围.startContainer)) return false
  const 前段 = document.createRange()
  前段.selectNodeContents(编辑器)
  前段.setEnd(范围.startContainer, 范围.startOffset)
  return quKongHangShou(前段.toString()) === quKongHangShou(编辑器.textContent ?? '')
}

beforeEach(() => {
  录音依赖.length = 0
  window.sessionStorage.clear()
  上传媒体.mockResolvedValue({ mediaId: 'media-1', sha256: 'x', mime: 'audio/webm', daXiao: 10, leiBie: 'yuyin', yuanShiWenJianMing: 'a.webm', mei_ti_url: null })
  上传好友媒体.mockResolvedValue({ mediaId: 'media-2', sha256: 'x', mime: 'audio/webm', daXiao: 10, leiBie: 'yuyin', yuanShiWenJianMing: 'a.webm', mei_ti_url: null })
  转写音频.mockResolvedValue(转写结果)
  拉取消息.mockResolvedValue({ lie_biao: [], zong_shu: 0, hai_you_geng_duo: false, fuWuQiShiJianChuo: Date.now() })
  拉取角色详情.mockResolvedValue({ jiao_se: null, dang_an_zhuang_tai: null })
  拉取好友消息.mockResolvedValue({ lieBiao: [], haiYouGengDuo: false })
  发送消息.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('语音转文字：文字进输入框，不直接发送', () => {
  it('聊天页：转写成功后输入框等于转写文本、聚焦、且没有调用发送接口', async () => {
    const 聚焦 = vi.spyOn(HTMLElement.prototype, 'focus')
    const pinia = createPinia()
    setActivePinia(pinia)
    vi.spyOn(使用用户设置仓库(), 'jiaZai').mockResolvedValue(undefined)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/chat/:huiHuaId', component: { template: '<div />' } }],
    })
    await router.push({ path: `/chat/${HuiHuaId}` })
    await router.isReady()
    const 包 = mount(聊天页面, {
      attachTo: document.body,
      global: { plugins: [pinia, router], renderStubDefaultSlot: true },
    })
    await 等稳定()

    const 依赖 = 录音依赖[录音依赖.length - 1]
    expect(typeof 依赖['faSongZhuanWenZi']).toBe('function')
    const 成功 = await (依赖['faSongZhuanWenZi'] as (b: Blob, f: unknown) => Promise<boolean>)(
      new Blob(['x'], { type: 'audio/webm' }),
      { shiChangHaoMiao: 1500, wenJianMing: 'a.webm' },
    )
    await 等稳定()

    expect(成功).toBe(true)
    expect(发送消息).not.toHaveBeenCalled()
    const 输入框 = 包.find('[data-testid="tuwen-shuruqu"]')
    expect(输入框.exists()).toBe(true)
    expect(输入框.text()).toBe(转写结果)
    expect(聚焦.mock.contexts).toContain(输入框.element)
    expect(光标在末尾(输入框.element)).toBe(true)
    expect(转写结果.length).toBeLessThanOrEqual(XiaoXiPeiZhi.zuiDaXiaoXiChangDu)
    包.unmount()
  })

  it('好友页：转写成功后输入框等于转写文本、聚焦、且没有调用发送接口', async () => {
    const 聚焦 = vi.spyOn(HTMLElement.prototype, 'focus')
    const pinia = createPinia()
    setActivePinia(pinia)
    vi.spyOn(使用用户设置仓库(), 'jiaZai').mockResolvedValue(undefined)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/hao-you/:haoYouId', component: { template: '<div />' } },
        { path: '/hao-you', component: { template: '<div />' } },
      ],
    })
    await router.push({ path: `/hao-you/${HaoYouId}` })
    await router.isReady()
    const 包 = mount(好友聊天, {
      attachTo: document.body,
      global: { plugins: [pinia, router], renderStubDefaultSlot: true },
    })
    await 等稳定()

    const 依赖 = 录音依赖[录音依赖.length - 1]
    expect(typeof 依赖['faSongZhuanWenZi']).toBe('function')
    const 成功 = await (依赖['faSongZhuanWenZi'] as (b: Blob, f: unknown) => Promise<boolean>)(
      new Blob(['x'], { type: 'audio/webm' }),
      { shiChangHaoMiao: 1500, wenJianMing: 'a.webm' },
    )
    await 等稳定()

    expect(成功).toBe(true)
    expect(发送消息).not.toHaveBeenCalled()
    const 输入框 = 包.find('[data-testid="tuwen-shuruqu"]')
    expect(输入框.exists()).toBe(true)
    expect(输入框.text()).toBe(转写结果)
    expect(聚焦.mock.contexts).toContain(输入框.element)
    expect(光标在末尾(输入框.element)).toBe(true)
    包.unmount()
  })

  it('转写为空或失败时返回 false，输入框保持原样，仍走既有失败提示', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    vi.spyOn(使用用户设置仓库(), 'jiaZai').mockResolvedValue(undefined)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/chat/:huiHuaId', component: { template: '<div />' } }],
    })
    await router.push({ path: `/chat/${HuiHuaId}` })
    await router.isReady()
    const 包 = mount(聊天页面, {
      attachTo: document.body,
      global: { plugins: [pinia, router], renderStubDefaultSlot: true },
    })
    await 等稳定()
    const 依赖 = 录音依赖[录音依赖.length - 1]
    转写音频.mockResolvedValue('   ')
    const 成功 = await (依赖['faSongZhuanWenZi'] as (b: Blob, f: unknown) => Promise<boolean>)(
      new Blob(['x'], { type: 'audio/webm' }),
      { shiChangHaoMiao: 1500, wenJianMing: 'a.webm' },
    )
    await 等稳定()
    expect(成功).toBe(false)
    expect(发送消息).not.toHaveBeenCalled()
    const 输入框 = 包.find('[data-testid="tuwen-shuruqu"]')
    expect(quKongHangShou(输入框.element.textContent ?? '')).toBe('')
    包.unmount()
  })

  it('两页源码：转文字路径不再调用任何发送接口，且沿用配置上限而非裸 500', () => {
    for (const 源 of [聊天页源, 好友页源]) {
      expect(源).toContain('tianRuZhuanWenZi(wenBen)')
      expect(源).toContain('XiaoXiPeiZhi.zuiDaXiaoXiChangDu')
      expect(源).not.toMatch(/faSongXiaoXi\(wenBen/)
      expect(源).not.toMatch(/faSongYiDuanWenBen\(wenBen\.trim\(\)/)
      expect(源).not.toContain('slice(0, 500)')
    }
    expect(转写音频).toBeDefined()
    expect(huoQuFanYi('liaoTian', 'yuYinZhuanWenZiShiBai')).toBeTruthy()
  })
})
