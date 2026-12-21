import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { 复盘状态 } from '@/api/聊天'
import { use复盘 } from '@/composables/use复盘'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import { 标记页面就绪 } from '@/router/页面就绪'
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

vi.mock('@/router/页面就绪', () => ({
  声明页面就绪: vi.fn(),
  标记页面就绪: vi.fn(),
  撤销页面就绪: vi.fn(),
  开始等待页面就绪: vi.fn(() => Promise.resolve()),
  是否声明就绪: vi.fn(() => true),
}))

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

function xiangYing(fuGai: Record<string, unknown> = {}) {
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

function xiaoXi(id: string, neiRong: string, faSongZhe: 'yonghu' | 'jiaose') {
  return {
    id,
    hui_hua_id: HuiHuaId,
    fa_song_zhe_id: 'u-1',
    fa_song_zhe_lei_xing: faSongZhe,
    nei_rong: neiRong,
    lei_xing: 'wenben' as const,
    shi_jian_chuo: Date.UTC(2026, 11, 7, 10, 0),
    yi_du: true,
    yi_che_hui: false,
  }
}

function chuangJian() {
  return use复盘({ luYou: { push: vi.fn() }, huoQuXiaoXiLieBiao: () => [], qingKongZhuangTai: vi.fn() })
}

beforeEach(() => {
  拉取复盘.mockReset()
  拉取消息.mockReset()
  拉取角色详情.mockReset()
  标记已读.mockClear()
  拉取消息.mockResolvedValue({
    lie_biao: [xiaoXi('m-2', '刚忙完', 'jiaose'), xiaoXi('m-1', '你好呀', 'yonghu')],
    zong_shu: 2,
    hai_you_geng_duo: false,
  })
  拉取角色详情.mockResolvedValue({ jiao_se: null, dang_an_zhuang_tai: null })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('复盘生成态', () => {
  it('未完成时进入生成中等待态，完成后等待过渡退场再关闭', async () => {
    vi.useFakeTimers()
    const fuPan = chuangJian()
    拉取复盘
      .mockResolvedValueOnce(xiangYing({ fu_pan_zhuang_tai: 复盘状态.生成中 }))
      .mockResolvedValueOnce(xiangYing({ fu_pan_nei_rong: '结局原因：你太急了', fu_pan_zhuang_tai: 复盘状态.已完成 }))

    const renWu = fuPan.dengDaiFuPanWanCheng(DangAnId)
    await flushPromises()
    expect(fuPan.fuPanDengDaiZhuangTai.value).toBe('shengCheng')

    await vi.advanceTimersByTimeAsync(3000)
    const shuJu = await renWu
    expect(shuJu?.fu_pan_zhuang_tai).toBe(复盘状态.已完成)
    expect(fuPan.fuPanDengDaiZhuangTai.value).toBe('shengCheng')

    fuPan.yingYongFuPanShuJu(shuJu!)
    fuPan.jieShuFuPanDengDai()
    expect(fuPan.fuPanDengDaiZhuangTai.value).toBe('guanBi')
    expect(fuPan.fuPanZongJie.value).toContain('你太急了')
  })

  it('无聊天记录直接结束等待，不进入过渡态', async () => {
    const fuPan = chuangJian()
    拉取复盘.mockResolvedValueOnce(xiangYing({ fu_pan_zhuang_tai: 复盘状态.无聊天记录 }))

    const shuJu = await fuPan.dengDaiFuPanWanCheng(DangAnId)

    expect(shuJu).toBeNull()
    expect(fuPan.fuPanWuLiaoTianJiLu.value).toBe(true)
    expect(fuPan.fuPanDengDaiZhuangTai.value).toBe('guanBi')
  })
  it('首次请求失败不撤等待层，恢复后继续拿到已完成数据', async () => {
    vi.useFakeTimers()
    const fuPan = chuangJian()
    拉取复盘
      .mockRejectedValueOnce(new Error('网络抖动'))
      .mockResolvedValueOnce(xiangYing({ fu_pan_nei_rong: '结局原因：你太急了', fu_pan_zhuang_tai: 复盘状态.已完成 }))

    const renWu = fuPan.dengDaiFuPanWanCheng(DangAnId)
    await flushPromises()
    expect(fuPan.fuPanDengDaiZhuangTai.value).toBe('shengCheng')

    await vi.advanceTimersByTimeAsync(3000)
    const shuJu = await renWu
    expect(shuJu?.fu_pan_zhuang_tai).toBe(复盘状态.已完成)
  })

})

describe('逐句与逐段点评同时渲染', () => {
  it('句评挂在对应句子下，段评挂在段末，二者都出现', async () => {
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
    拉取复盘.mockResolvedValue(
      xiangYing({
        fu_pan_nei_rong: '对象类型：正常',
        fu_pan_ju_pi_zhu: [{ xiao_xi_id: 'm-1', ping_lun: '开场很自然', qing_gan: '积极' }],
        fu_pan_duan: [
          {
            xu_hao: 1,
            nei_rong: '你好呀 刚忙完',
            xiao_xi_ids: ['m-1', 'm-2'],
            pi_zhu: { xu_hao: 1, ping_lun: '这一段接得不错', xiao_xi_ids: ['m-1', 'm-2'], qing_gan: '中性' },
          },
        ],
      }),
    )

    const wrapper = shallowMount(聊天页面, {
      global: { plugins: [pinia, router], renderStubDefaultSlot: true, stubs: { FuPanDianPing: false } },
    })
    for (let ci = 0; ci < 16; ci++) await flushPromises()

    const dianPing = wrapper.findAll('[data-testid="fu-pan-dian-ping"]')
    expect(dianPing).toHaveLength(2)
    expect(dianPing[0].text()).toContain('开场很自然')
    expect(dianPing[1].text()).toContain('这一段接得不错')
    expect(wrapper.text().indexOf('开场很自然')).toBeLessThan(wrapper.text().indexOf('这一段接得不错'))

    wrapper.unmount()
  })
})

describe('复盘页就绪上报时机', () => {
  async function 挂载() {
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
    return { pinia, router }
  }

  it('复盘数据与消息渲染完成后才上报就绪，且只上报一次', async () => {
    vi.mocked(标记页面就绪).mockClear()
    const { pinia, router } = await 挂载()
    拉取复盘.mockResolvedValue(
      xiangYing({
        fu_pan_nei_rong: '对象类型：正常',
        fu_pan_ju_pi_zhu: [{ xiao_xi_id: 'm-1', ping_lun: '开场很自然', qing_gan: '积极' }],
        fu_pan_duan: [
          {
            xu_hao: 1,
            nei_rong: '你好呀 刚忙完',
            xiao_xi_ids: ['m-1', 'm-2'],
            pi_zhu: { xu_hao: 1, ping_lun: '这一段接得不错', xiao_xi_ids: ['m-1', 'm-2'], qing_gan: '中性' },
          },
        ],
      }),
    )
    const wrapper = shallowMount(聊天页面, {
      global: { plugins: [pinia, router], renderStubDefaultSlot: true, stubs: { FuPanDianPing: false } },
    })
    for (let ci = 0; ci < 16; ci++) await flushPromises()

    expect(wrapper.findAll('[data-testid="fu-pan-dian-ping"]')).toHaveLength(2)
    expect(标记页面就绪).toHaveBeenCalledTimes(1)
    expect(标记页面就绪).toHaveBeenCalledWith(`/chat/${HuiHuaId}`)
    wrapper.unmount()
  })

  it('复盘还在生成中时也上报就绪，让等待门露出来，不把墨层卡到兜底', async () => {
    vi.mocked(标记页面就绪).mockClear()
    const { pinia, router } = await 挂载()
    拉取复盘.mockResolvedValue(xiangYing({ fu_pan_zhuang_tai: 复盘状态.生成中 }))
    const wrapper = shallowMount(聊天页面, {
      global: { plugins: [pinia, router], renderStubDefaultSlot: true, stubs: { FuPanDianPing: false } },
    })
    for (let ci = 0; ci < 10; ci++) await flushPromises()
    await new Promise((jieJue) => setTimeout(jieJue, 900))
    for (let ci = 0; ci < 6; ci++) await flushPromises()

    expect(wrapper.find('[data-testid="fu-pan-deng-dai-men"]').exists()).toBe(true)
    expect(标记页面就绪).toHaveBeenCalledTimes(1)
    expect(标记页面就绪).toHaveBeenCalledWith(`/chat/${HuiHuaId}`)
    wrapper.unmount()
  })
})

describe('复盘生成中门禁', () => {
  it('页面只显示等待文案，不加载聊天消息', async () => {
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
    拉取复盘.mockResolvedValue(xiangYing({ fu_pan_zhuang_tai: 复盘状态.生成中 }))

    const wrapper = shallowMount(聊天页面, {
      global: { plugins: [pinia, router], renderStubDefaultSlot: true, stubs: { FuPanDianPing: false } },
    })
    for (let ci = 0; ci < 10; ci++) await flushPromises()

    const men = wrapper.find('[data-testid="fu-pan-deng-dai-men"]')
    expect(men.exists()).toBe(true)
    expect(men.text()).toContain('复盘正在生成...')
    expect(wrapper.findAll('[data-testid="fu-pan-dian-ping"]')).toHaveLength(0)
    expect(拉取消息).not.toHaveBeenCalled()

    wrapper.unmount()
  })

  it('生成失败时失败文案与重试按钮留在屏幕上，同样不加载聊天消息', async () => {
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
    拉取复盘.mockResolvedValue(xiangYing({ fu_pan_zhuang_tai: 复盘状态.生成失败, fu_pan_shi_bai_yuan_yin: '复盘生成失败，请重试' }))

    const wrapper = shallowMount(聊天页面, {
      global: { plugins: [pinia, router], renderStubDefaultSlot: true, stubs: { FuPanDianPing: false } },
    })
    for (let ci = 0; ci < 10; ci++) await flushPromises()

    const men = wrapper.find('[data-testid="fu-pan-deng-dai-men"]')
    expect(men.exists()).toBe(true)
    expect(men.text()).toContain('复盘生成失败，请重试')
    expect(wrapper.find('[data-testid="fu-pan-deng-dai-chong-shi"]').exists()).toBe(true)
    expect(拉取消息).not.toHaveBeenCalled()

    wrapper.unmount()
  })

  it('点重试后真的重走加载路径：拉到齐全复盘就渲染点评并收起等待门', async () => {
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
    拉取复盘.mockResolvedValueOnce(xiangYing({ fu_pan_zhuang_tai: 复盘状态.生成失败, fu_pan_shi_bai_yuan_yin: '复盘生成失败，请重试' }))

    const wrapper = shallowMount(聊天页面, {
      global: { plugins: [pinia, router], renderStubDefaultSlot: true, stubs: { FuPanDianPing: false } },
    })
    for (let ci = 0; ci < 10; ci++) await flushPromises()
    expect(wrapper.find('[data-testid="fu-pan-deng-dai-chong-shi"]').exists()).toBe(true)

    拉取复盘.mockResolvedValue(
      xiangYing({
        fu_pan_nei_rong: '对象类型：正常',
        fu_pan_ju_pi_zhu: [{ xiao_xi_id: 'm-1', ping_lun: '开场很自然', qing_gan: '积极' }],
        fu_pan_duan: [
          {
            xu_hao: 1,
            nei_rong: '你好呀 刚忙完',
            xiao_xi_ids: ['m-1', 'm-2'],
            pi_zhu: { xu_hao: 1, ping_lun: '这一段接得不错', xiao_xi_ids: ['m-1', 'm-2'], qing_gan: '中性' },
          },
        ],
      }),
    )
    await wrapper.find('[data-testid="fu-pan-deng-dai-chong-shi"]').trigger('click')
    for (let ci = 0; ci < 16; ci++) await flushPromises()

    expect(拉取消息).toHaveBeenCalledTimes(1)
    expect(wrapper.findAll('[data-testid="fu-pan-dian-ping"]')).toHaveLength(2)
    expect(wrapper.find('[data-testid="fu-pan-deng-dai-men"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="fu-pan-zong-jie"]').exists()).toBe(true)

    wrapper.unmount()
  })
})
