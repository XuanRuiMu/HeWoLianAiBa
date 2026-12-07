import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import { 复盘状态 } from '@/api/聊天'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import 聊天页面 from '@/views/聊天页面.vue'

const { 拉取复盘, 拉取消息, 拉取角色详情, 标记已读 } = vi.hoisted(() => ({
  拉取复盘: vi.fn(),
  拉取消息: vi.fn(),
  拉取角色详情: vi.fn(),
  标记已读: vi.fn(async () => undefined),
}))

vi.mock('@/router/预取', async () => {
  const yuan = await vi.importActual<typeof import('@/router/预取')>('@/router/预取')
  return {
    ...yuan,
    boFangYanShiGuoDu: vi.fn(() => 1),
    jieShuGuoDu: vi.fn(),
    guoDuZhuangTai: { value: { jieDuan: 'guanBi' } },
  }
})

vi.mock('@/api/聊天', async () => {
  const yuan = await vi.importActual<typeof import('@/api/聊天')>('@/api/聊天')
  return {
    ...yuan,
    huoQuFuPan: 拉取复盘,
    huoQuXiaoXi: 拉取消息,
    huoQuJiaoSeXiangQing: 拉取角色详情,
    biaoJiYiDu: 标记已读,
  }
})

const HuiHuaId = '22222222-2222-4222-8222-222222222222'
const DangAnId = '33333333-3333-4333-8333-333333333333'

const 小结 = [
  '本局结局：对方被你搞懵了（胜利）',
  '结局原因：两条消息都太跳，对方没看懂',
  '对象类型：正常',
  '用户表现：发得太随意',
  '改进建议：先说清楚在聊什么',
].join('\n')

function zaoFuPanXiangYing(fuGai: Record<string, unknown> = {}) {
  return {
    fu_pan_nei_rong: null,
    fu_pan_pi_zhu: null,
    fu_pan_ju_pi_zhu: [],
    jun_shi_zhi_dao_ji_lu: [],
    guan_jian_shi_jian: [],
    fu_pan_zhuang_tai: 复盘状态.已完成,
    ...fuGai,
  }
}

async function daiDengJieShu() {
  for (let ci = 0; ci < 12; ci++) await flushPromises()
}

async function guaZai() {
  const pinia = createPinia()
  setActivePinia(pinia)
  vi.spyOn(使用用户设置仓库(), 'jiaZai').mockResolvedValue(undefined)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/chat/:huiHuaId', component: { template: '<div />' } },
      { path: '/guo-wang-zhan-ji', component: { template: '<div />' } },
    ],
  })
  await router.push({ path: `/chat/${HuiHuaId}`, query: { fuPan: '1', dangAnId: DangAnId } })
  await router.isReady()
  const wrapper = shallowMount(聊天页面, { global: { plugins: [pinia, router], renderStubDefaultSlot: true } })
  await daiDengJieShu()
  return wrapper
}

beforeEach(() => {
  拉取复盘.mockReset()
  拉取消息.mockReset()
  拉取角色详情.mockReset()
  标记已读.mockClear()
  拉取消息.mockResolvedValue({ lie_biao: [], zong_shu: 0, hai_you_geng_duo: false })
  拉取角色详情.mockResolvedValue({ jiao_se: null, dang_an_zhuang_tai: null })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('聊天页把本局结局放在显眼位置', () => {
  it('结局块单独渲染，文案与原因都在，且排在对象类型之前', async () => {
    拉取复盘.mockResolvedValue(zaoFuPanXiangYing({ fu_pan_nei_rong: 小结, fu_pan_pi_zhu: [] }))

    const wrapper = await guaZai()
    const jieJu = wrapper.find('[data-testid="fu-pan-jie-ju"]')

    expect(jieJu.exists()).toBe(true)
    expect(jieJu.text()).toContain(huoQuFanYi('zhanJi', 'jieJuLeiXing'))
    expect(jieJu.text()).toContain('对方被你搞懵了（胜利）')
    expect(jieJu.text()).toContain(huoQuFanYi('zhanJi', 'jieJuYuanYin'))
    expect(jieJu.text()).toContain('两条消息都太跳，对方没看懂')

    const quanWen = wrapper.get('[data-testid="fu-pan-zong-jie"]').text()
    expect(quanWen.indexOf(huoQuFanYi('zhanJi', 'jieJuLeiXing'))).toBeLessThan(quanWen.indexOf(huoQuFanYi('zhanJi', 'duiXiangLeiXing')))
    expect(quanWen.indexOf(huoQuFanYi('zhanJi', 'jieJuYuanYin'))).toBeLessThan(quanWen.indexOf(huoQuFanYi('zhanJi', 'duiXiangLeiXing')))
    expect(quanWen).toContain(huoQuFanYi('zhanJi', 'gaiJinJianYi'))

    wrapper.unmount()
  })

  it('旧文稿没有结局字段时不渲染结局块，其它分块照常', async () => {
    拉取复盘.mockResolvedValue(zaoFuPanXiangYing({ fu_pan_nei_rong: '对象类型：正常\n用户表现：稳\n改进建议：继续' }))

    const wrapper = await guaZai()

    expect(wrapper.find('[data-testid="fu-pan-jie-ju"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="fu-pan-zong-jie"]').text()).toContain(huoQuFanYi('zhanJi', 'duiXiangLeiXing'))

    wrapper.unmount()
  })
})
