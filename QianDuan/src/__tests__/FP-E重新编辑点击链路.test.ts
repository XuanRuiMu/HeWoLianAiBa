import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import { quKongHangShou } from '@/utils/消息内容块'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import 聊天页面 from '@/views/聊天页面.vue'
import 好友聊天 from '@/views/好友聊天.vue'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')
const 行源 = 读('components/聊天/消息行.vue')
const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')
const 仓库源 = 读('stores/聊天.ts')
const 撤回重编源 = 读('composables/撤回重编.ts')

function 规则体(源: string, 选择器: string): string {
  const 转义 = 选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const 匹 = new RegExp(`${转义}\\s*\\{([^}]*)\\}`).exec(源)
  return 匹 ? 匹[1] : ''
}

const { 拉取消息, 拉取角色详情, 标记已读, 取重编原文, 取服务器时间, 发送消息 } = vi.hoisted(() => ({
  拉取消息: vi.fn(),
  拉取角色详情: vi.fn(),
  标记已读: vi.fn(async () => undefined),
  取重编原文: vi.fn(),
  取服务器时间: vi.fn(),
  发送消息: vi.fn(),
}))

const { 拉取好友消息, 取好友重编原文, 取好友列表, 取名片 } = vi.hoisted(() => ({
  拉取好友消息: vi.fn(),
  取好友重编原文: vi.fn(),
  取好友列表: vi.fn(async () => []),
  取名片: vi.fn(async () => ({ qi_pao_zi_ji: null })),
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

vi.mock('@/api/聊天', async () => {
  const yuan = await vi.importActual<typeof import('@/api/聊天')>('@/api/聊天')
  return {
    ...yuan,
    huoQuXiaoXi: 拉取消息,
    huoQuJiaoSeXiangQing: 拉取角色详情,
    biaoJiYiDu: 标记已读,
    huoQuCheHuiChongBianYuanWen: 取重编原文,
    huoQuFuWuQiShiJianChuo: 取服务器时间,
    faSongXiaoXi: 发送消息,
  }
})

vi.mock('@/api/社交', async () => {
  const yuan = await vi.importActual<typeof import('@/api/社交')>('@/api/社交')
  return {
    ...yuan,
    huoQuHaoYouXiaoXi: 拉取好友消息,
    huoQuHaoYouChongBianYuanWen: 取好友重编原文,
    huoQuHaoYouLieBiao: 取好友列表,
    biaoJiHaoYouYiDu: vi.fn(async () => undefined),
  }
})

vi.mock('@/api/资料', async () => {
  const yuan = await vi.importActual<typeof import('@/api/资料')>('@/api/资料')
  return { ...yuan, huoQuMingPian: 取名片 }
})

const HuiHuaId = '22222222-2222-4222-8222-222222222222'
const HaoYouId = '44444444-4444-4444-8444-444444444444'
const WoDeId = '55555555-5555-4555-8555-555555555555'
const CheHuiXiaoXiId = '66666666-6666-4666-8666-666666666666'
const 撤回原文 = '我其实一直在等你的消息'

async function 等稳定() {
  for (let ci = 0; ci < 10; ci++) await flushPromises()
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

async function 挂聊天页(路径 = `/chat/${HuiHuaId}`) {
  const pinia = createPinia()
  setActivePinia(pinia)
  vi.spyOn(使用用户设置仓库(), 'jiaZai').mockResolvedValue(undefined)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/chat/:huiHuaId', component: { template: '<div />' } },
      { path: '/guo-wang-zhan-ji', component: { template: '<div />' } },
      { path: '/', component: { template: '<div />' } },
    ],
  })
  await router.push(路径)
  await router.isReady()
  const 包 = mount(聊天页面, {
    attachTo: document.body,
    global: { plugins: [pinia, router], renderStubDefaultSlot: true },
  })
  await 等稳定()
  return 包
}

async function 挂好友页() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const 用户 = 使用用户仓库()
  ;(用户 as unknown as { dangQianYongHu: unknown }).dangQianYongHu = {
    id: WoDeId,
    ni_cheng: '我',
    yong_hu_ming: 'wo',
    tou_xiang: null,
  }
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
  return 包
}

const 撤回消息 = () => ({
  id: CheHuiXiaoXiId,
  hui_hua_id: HuiHuaId,
  fa_song_zhe_id: 'u1',
  fa_song_zhe_lei_xing: 'yonghu',
  nei_rong: huoQuFanYi('liaoTian', 'ninCheHuiLeYiTiaoXiaoXi'),
  lei_xing: 'wenben',
  shi_jian_chuo: Date.now() - 10_000,
  yi_du: true,
  yi_che_hui: true,
})

const 好友撤回消息 = () => ({
  id: CheHuiXiaoXiId,
  fa_song_zhe_id: WoDeId,
  fa_song_zhe_lei_xing: 'yonghu',
  jie_shou_zhe_id: HaoYouId,
  nei_rong: huoQuFanYi('liaoTian', 'ninCheHuiLeYiTiaoXiaoXi'),
  lei_xing: 'wenben',
  yi_che_hui: true,
  yi_du: true,
  shi_jian_chuo: Date.now() - 10_000,
  mei_ti_id: null,
  mei_ti_url: null,
  nei_rong_kuai: null,
  bei_yong_xiao_xi_id: null,
})

beforeEach(() => {
  window.sessionStorage.clear()
  const 现在 = Date.now()
  拉取消息.mockReset()
  取重编原文.mockReset()
  取服务器时间.mockReset()
  发送消息.mockReset()
  拉取角色详情.mockResolvedValue({ jiao_se: null, dang_an_zhuang_tai: null })
  拉取消息.mockResolvedValue({
    lie_biao: [撤回消息()],
    zong_shu: 1,
    hai_you_geng_duo: false,
    fuWuQiShiJianChuo: 现在,
  })
  取重编原文.mockResolvedValue({ yuanWen: 撤回原文, fuWuQiShiJianChuo: 现在 })
  取服务器时间.mockResolvedValue(现在)
  拉取好友消息.mockReset()
  取好友重编原文.mockReset()
  拉取好友消息.mockResolvedValue({ lieBiao: [好友撤回消息()], haiYouGengDuo: false })
  取好友重编原文.mockResolvedValue({ yuanWen: 撤回原文, fuWuQiShiJianChuo: 现在 })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('撤回重新编辑：点得动、填得回、看得见', () => {
  it('聊天页：撤回提示渲染出重新编辑链接，点击后原文填回输入框且不发送', async () => {
    const 聚焦 = vi.spyOn(HTMLElement.prototype, 'focus')
    const 包 = await 挂聊天页()
    const 链接 = 包.find('.chehui-chongbian-lianjie')
    expect(链接.exists()).toBe(true)
    expect(链接.text()).toBe(huoQuFanYi('liaoTian', 'chongXinBianJi'))

    await 链接.trigger('click')
    await 等稳定()

    expect(取重编原文).toHaveBeenCalledWith(HuiHuaId, CheHuiXiaoXiId)
    expect(发送消息).not.toHaveBeenCalled()
    const 输入框 = 包.find('[data-testid="tuwen-shuruqu"]')
    expect(quKongHangShou(输入框.element.textContent ?? '')).toBe(撤回原文)
    expect(聚焦.mock.contexts).toContain(输入框.element)
    expect(光标在末尾(输入框.element)).toBe(true)
    包.unmount()
  })

  it('好友页：没有服务器校时也会自取服务器时间，链接出现并可回填', async () => {
    const 包 = await 挂好友页()
    const 链接 = 包.find('.chehui-chongbian-lianjie')
    expect(链接.exists()).toBe(true)
    expect(取服务器时间).toHaveBeenCalled()

    await 链接.trigger('click')
    await 等稳定()

    expect(取好友重编原文).toHaveBeenCalledWith(CheHuiXiaoXiId)
    const 输入框 = 包.find('[data-testid="tuwen-shuruqu"]')
    expect(quKongHangShou(输入框.element.textContent ?? '')).toBe(撤回原文)
    包.unmount()
  })

  it('有草稿时先走既有覆盖确认：拒绝则输入框不动，同意则覆盖', async () => {
    const 包 = await 挂聊天页()
    const 输入框 = 包.find('[data-testid="tuwen-shuruqu"]')
    输入框.element.textContent = '旧草稿'
    输入框.element.dispatchEvent(new Event('input', { bubbles: true }))
    await 等稳定()

    const 确认 = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await 包.find('.chehui-chongbian-lianjie').trigger('click')
    await 等稳定()
    expect(确认).toHaveBeenCalledWith(huoQuFanYi('liaoTian', 'chongBianFuGaiQueRen'))
    expect(quKongHangShou(输入框.element.textContent ?? '')).toBe('旧草稿')

    确认.mockReturnValue(true)
    await 包.find('.chehui-chongbian-lianjie').trigger('click')
    await 等稳定()
    expect(quKongHangShou(输入框.element.textContent ?? '')).toBe(撤回原文)
    包.unmount()
  })

  it('复盘模式下重新编辑不生效，不请求原文也不改输入框', async () => {
    const 包 = await 挂聊天页(`/chat/${HuiHuaId}?fuPan=1&dangAnId=${HuiHuaId}`)
    const 链接 = 包.find('.chehui-chongbian-lianjie')
    if (链接.exists()) await 链接.trigger('click')
    await 等稳定()
    expect(取重编原文).not.toHaveBeenCalled()
    const 输入框 = 包.find('[data-testid="tuwen-shuruqu"]')
    expect(输入框.exists()).toBe(false)
    包.unmount()
  })

  it('取原文失败时不静默：给出翻译表提示，输入框保持原样，链接仍可再点', async () => {
    取重编原文.mockRejectedValue(new Error('网络断了'))
    const 包 = await 挂聊天页()
    await 包.find('.chehui-chongbian-lianjie').trigger('click')
    await 等稳定()
    expect(包.text()).toContain(huoQuFanYi('liaoTian', 'chongBianQuYuanWenShiBai'))
    expect(quKongHangShou(包.find('[data-testid="tuwen-shuruqu"]').element.textContent ?? '')).toBe('')
    expect(包.find('.chehui-chongbian-lianjie').exists()).toBe(true)
    包.unmount()
  })

  it('样式层钉住：链接有 44px 热区、可点击、且提示行不叠绝对定位遮挡层', () => {
    const 链接体 = 规则体(行源, '.chehui-chongbian-lianjie')
    expect(链接体).toContain('position: relative')
    expect(链接体).toContain('touch-action: manipulation')
    expect(链接体).not.toContain('pointer-events: none')
    expect(行源).toContain('.chehui-chongbian-lianjie::before')
    const 热区体 = 规则体(行源, '.chehui-chongbian-lianjie::before')
    expect(热区体).toContain('height: var(--wai-guan-re-ku)')
    expect(热区体).toContain('min-width: var(--wai-guan-re-ku)')
    expect(规则体(行源, '.chehui-tishi')).not.toContain('pointer-events: none')
    expect(规则体(行源, '.chehui-tishi')).not.toContain('position: absolute')
    expect(规则体(行源, '.xiaoxi-xiangmu')).not.toContain('pointer-events: none')
    expect(规则体(行源, '.xiaoxi-liebiao')).toBe('')
  })

  it('单一真源：两页与仓库共用同一套撤回重编实现，且各自只注入取原文与校时', () => {
    expect(聊天页源).toContain('聊天仓库.dianJiChongXinBianJi')
    expect(聊天页源).not.toContain('const chongBianKeYongJiHe = ref(new Set')
    expect(好友页源).toContain('chuangJianCheHuiChongBian')
    expect(好友页源).not.toContain('const chongBianKeYongJiHe = ref(new Set')
    expect(仓库源).toContain('chuangJianCheHuiChongBian')
    expect(仓库源).toContain('huoQuCheHuiChongBianYuanWen')
    expect(仓库源).toContain('chongBian.quChongBianYuanWen')
    expect(好友页源).toContain('huoQuHaoYouChongBianYuanWen')
    expect(撤回重编源).toContain('export function chuangJianCheHuiChongBian')
    expect(撤回重编源).toContain('huoQuFuWuQiShiJianChuo')
  })
})
