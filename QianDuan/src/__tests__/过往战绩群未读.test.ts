import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent, h } from 'vue'

const 接口桩 = vi.hoisted(() => ({
  huoQuTongZhiLieBiao: vi.fn(),
  biaoJiTongZhiYiDu: vi.fn(),
  biaoJiQuanBuTongZhiYiDu: vi.fn(),
  qingLiSuoYouWeiDuTongZhi: vi.fn(),
  huoQuTongZhiPianHao: vi.fn(),
  sheZhiTongZhiPianHao: vi.fn(),
  souSuoHaoYou: vi.fn(),
  huoQuShouDaoShenQing: vi.fn(),
  huoQuFaChuShenQing: vi.fn(),
  huoQuHaoYouLieBiao: vi.fn(),
  huoQuHeiMingDan: vi.fn(),
  laHeiYongHu: vi.fn(),
  yiChuHeiMingDan: vi.fn(),
  huoQuHaoYouWeiDu: vi.fn(),
  biaoJiHaoYouQuanBuYiDu: vi.fn(),
  huoQuQunLieBiao: vi.fn(),
  biaoJiQunYiDu: vi.fn(),
  biaoJiQuanBuQunYiDu: vi.fn(),
  socket: { on: vi.fn(), disconnect: vi.fn(), emit: vi.fn(), connected: true },
  io: vi.fn(),
}))

vi.mock('@/api/通知', () => ({
  huoQuTongZhiLieBiao: (...can: unknown[]) => 接口桩.huoQuTongZhiLieBiao(...can),
  biaoJiTongZhiYiDu: (...can: unknown[]) => 接口桩.biaoJiTongZhiYiDu(...can),
  biaoJiQuanBuTongZhiYiDu: (...can: unknown[]) => 接口桩.biaoJiQuanBuTongZhiYiDu(...can),
  qingLiSuoYouWeiDuTongZhi: (...can: unknown[]) => 接口桩.qingLiSuoYouWeiDuTongZhi(...can),
  huoQuTongZhiPianHao: (...can: unknown[]) => 接口桩.huoQuTongZhiPianHao(...can),
  sheZhiTongZhiPianHao: (...can: unknown[]) => 接口桩.sheZhiTongZhiPianHao(...can),
}))

vi.mock('@/api/社交', () => ({
  souSuoHaoYou: (...can: unknown[]) => 接口桩.souSuoHaoYou(...can),
  huoQuShouDaoShenQing: (...can: unknown[]) => 接口桩.huoQuShouDaoShenQing(...can),
  huoQuFaChuShenQing: (...can: unknown[]) => 接口桩.huoQuFaChuShenQing(...can),
  huoQuHaoYouLieBiao: (...can: unknown[]) => 接口桩.huoQuHaoYouLieBiao(...can),
  huoQuHeiMingDan: (...can: unknown[]) => 接口桩.huoQuHeiMingDan(...can),
  laHeiYongHu: (...can: unknown[]) => 接口桩.laHeiYongHu(...can),
  yiChuHeiMingDan: (...can: unknown[]) => 接口桩.yiChuHeiMingDan(...can),
  huoQuHaoYouWeiDu: (...can: unknown[]) => 接口桩.huoQuHaoYouWeiDu(...can),
  biaoJiHaoYouQuanBuYiDu: (...can: unknown[]) => 接口桩.biaoJiHaoYouQuanBuYiDu(...can),
}))

vi.mock('@/api/群聊', () => ({
  huoQuQunLieBiao: (...can: unknown[]) => 接口桩.huoQuQunLieBiao(...can),
  biaoJiQunYiDu: (...can: unknown[]) => 接口桩.biaoJiQunYiDu(...can),
  biaoJiQuanBuQunYiDu: (...can: unknown[]) => 接口桩.biaoJiQuanBuQunYiDu(...can),
}))

vi.mock('socket.io-client', () => ({
  io: (...can: unknown[]) => {
    接口桩.io(...can)
    return 接口桩.socket
  },
}))

vi.mock('@/api/聊天', () => ({
  huoQuXiaoXi: vi.fn(),
  faSongXiaoXi: vi.fn(),
  shangChuanMeiTi: vi.fn(),
  DuoMeiTiLeiXingShangChuanLeiBie: {},
  cheHuiXiaoXi: vi.fn(),
  cheHuiWeiSongDaXiaoXi: vi.fn(),
  huoQuCheHuiChongBianYuanWen: vi.fn(),
  huoQuFuWuQiShiJianChuo: vi.fn(),
  biaoJiYiDu: vi.fn(),
  huoQuJiaoSeXiangQing: vi.fn(),
  huoQuHaoGanDuLeiJiBianHua: vi.fn(),
}))

vi.mock('vue-draggable-plus', () => ({
  VueDraggable: defineComponent({
    name: 'VueDraggable',
    props: {
      modelValue: { type: Array, default: () => [] },
      disabled: { type: Boolean, default: false },
      animation: { type: Number, default: 0 },
      delay: { type: Number, default: 0 },
      delayOnTouchOnly: { type: Boolean, default: false },
      filter: { type: String, default: '' },
      preventOnFilter: { type: Boolean, default: false },
      ghostClass: { type: String, default: '' },
      chosenClass: { type: String, default: '' },
      dragClass: { type: String, default: '' },
      fallbackClass: { type: String, default: '' },
      forceFallback: { type: Boolean, default: false },
      fallbackOnBody: { type: Boolean, default: false },
    },
    emits: ['start', 'update:modelValue', 'end'],
    setup(_props: Record<string, unknown>, { slots }) {
      return () => h('div', { class: 'draggable-stub' }, slots.default?.())
    },
  }),
}))

import { huoQuFanYi } from '@/config/翻译表'
import { 使用通知仓库 } from '@/stores/通知'
import { 使用好友仓库 } from '@/stores/好友'
import { 使用群聊仓库 } from '@/stores/群聊'
import { 使用战绩仓库 } from '@/stores/战绩'
import 过往战绩 from '@/views/过往战绩.vue'

const 我 = '11111111-1111-4111-8111-111111111111'
const 对方 = '22222222-2222-4222-8222-222222222222'

function 造群项(覆盖: Record<string, unknown> = {}) {
  return {
    id: 'qun-1',
    qun_hao: '123456789',
    ming_cheng: '测试群',
    tou_xiang: null,
    tou_xiang_qian_si: [],
    cheng_yuan_shu: 3,
    ai_shu: 0,
    wo_jiao_se: '成员',
    wo_qun_ni_cheng: '',
    zhi_ding: false,
    mian_da_rao: false,
    tong_zhi_san_tai: 'genSui',
    wei_du_shu: 0,
    ti_ji_shu: 0,
    zui_hou_xiao_xi: null,
    zui_hou_shi_jian: 1700000000000,
    ...覆盖,
  }
}

function 造路由() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/tong-zhi', component: { template: '<div />' } },
      { path: '/hao-you', component: { template: '<div />' } },
      { path: '/hao-you/:haoYouId', component: { template: '<div />' } },
      { path: '/chat/:huiHuaId', component: { template: '<div />' } },
      { path: '/zhang-hao-an-quan', component: { template: '<div />' } },
      { path: '/qun/:qunId', component: { template: '<div />' } },
    ],
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  document.body.innerHTML = ''
  setActivePinia(createPinia())
  接口桩.huoQuTongZhiLieBiao.mockResolvedValue({ lie_biao: [], wei_du_shu: 0, wei_du_fen_lei: {} })
  接口桩.biaoJiTongZhiYiDu.mockResolvedValue(undefined)
  接口桩.biaoJiQuanBuTongZhiYiDu.mockResolvedValue(undefined)
  接口桩.qingLiSuoYouWeiDuTongZhi.mockResolvedValue({ qing_li_shu: 0 })
  接口桩.huoQuTongZhiPianHao.mockResolvedValue({ dui_xiang: { ai: [], hao_you: [], qun: [] }, pian_hao: [] })
  接口桩.sheZhiTongZhiPianHao.mockResolvedValue(undefined)
  接口桩.souSuoHaoYou.mockResolvedValue([])
  接口桩.huoQuShouDaoShenQing.mockResolvedValue([])
  接口桩.huoQuFaChuShenQing.mockResolvedValue([])
  接口桩.huoQuHaoYouLieBiao.mockResolvedValue([])
  接口桩.huoQuHeiMingDan.mockResolvedValue([])
  接口桩.laHeiYongHu.mockResolvedValue({ jie_chu_hao_you: false })
  接口桩.yiChuHeiMingDan.mockResolvedValue(undefined)
  接口桩.huoQuHaoYouWeiDu.mockResolvedValue({ zong_shu: 0, lie_biao: [] })
  接口桩.biaoJiHaoYouQuanBuYiDu.mockResolvedValue({ yi_du_shu: 0 })
  接口桩.huoQuQunLieBiao.mockResolvedValue([])
  接口桩.biaoJiQunYiDu.mockResolvedValue(undefined)
  接口桩.biaoJiQuanBuQunYiDu.mockResolvedValue(0)
  接口桩.socket.on.mockReset()
  接口桩.socket.disconnect.mockReset()
  接口桩.socket.emit.mockReset()
  接口桩.socket.connected = true
  接口桩.io.mockReset()
})

async function 挂载战绩页() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const 战绩仓库 = 使用战绩仓库()
  战绩仓库.fenLeiZhuangTai = 'chengGong'
  战绩仓库.dangAnLieBiao = []
  const 路由 = 造路由()
  await 路由.push('/')
  await 路由.isReady()
  const 包 = mount(过往战绩, { global: { plugins: [pinia, 路由] } })
  await flushPromises()
  return { 包, 路由, pinia }
}

describe('过往战绩：群聊未读接入红点与一键清理', () => {
  it('挂载时刷新群列表，红点合计通知、好友与群聊未读且排除免打扰群', async () => {
    接口桩.huoQuQunLieBiao.mockResolvedValue([
      造群项({ id: 'qun-a', wei_du_shu: 3 }),
      造群项({ id: 'qun-b', wei_du_shu: 5, mian_da_rao: true }),
      造群项({ id: 'qun-c', wei_du_shu: 2 }),
    ])
    const { 包 } = await 挂载战绩页()
    const 通知仓库 = 使用通知仓库()
    const 好友仓库 = 使用好友仓库()
    const 群聊仓库 = 使用群聊仓库()
    expect(接口桩.huoQuQunLieBiao).toHaveBeenCalled()
    expect(群聊仓库.zongWeiDuShu).toBe(5)
    通知仓库.weiDuShu = 1
    好友仓库.haoYouWeiDuBiao = { [对方]: 4 }
    await flushPromises()
    const 红点 = 包.find('.zhanji-hongdian')
    expect(红点.exists()).toBe(true)
    expect(红点.text()).toContain('10')
    expect(红点.attributes('aria-label')).toContain('10')
    包.unmount()
  })

  it('一键清理清空群聊未读并把群未读数计入提示条数', async () => {
    接口桩.huoQuQunLieBiao.mockResolvedValue([
      造群项({ id: 'qun-a', wei_du_shu: 3 }),
      造群项({ id: 'qun-b', wei_du_shu: 2 }),
    ])
    const { 包 } = await 挂载战绩页()
    const 通知仓库 = 使用通知仓库()
    const 好友仓库 = 使用好友仓库()
    const 群聊仓库 = 使用群聊仓库()
    通知仓库.weiDuShu = 2
    好友仓库.haoYouWeiDuBiao = { [对方]: 4 }
    接口桩.qingLiSuoYouWeiDuTongZhi.mockResolvedValueOnce({ qing_li_shu: 2 })
    接口桩.biaoJiHaoYouQuanBuYiDu.mockResolvedValueOnce({ yi_du_shu: 4 })
    接口桩.biaoJiQuanBuQunYiDu.mockResolvedValueOnce(5)
    await flushPromises()
    const 按钮 = 包.find('.zhanji-qingli-anniu')
    expect(按钮.text()).toBe(huoQuFanYi('tongZhi', 'qingLiSuoYouWeiDu'))
    await 按钮.trigger('click')
    await flushPromises()
    expect(接口桩.biaoJiQuanBuQunYiDu).toHaveBeenCalled()
    expect(群聊仓库.zongWeiDuShu).toBe(0)
    expect(群聊仓库.qunLieBiao.every((x) => x.wei_du_shu === 0 && x.ti_ji_shu === 0)).toBe(true)
    expect(包.find('.zhanji-qingli-tishi').text()).toContain('11')
    expect(包.find('.zhanji-hongdian').exists()).toBe(false)
    包.unmount()
  })

  it('群 @ 一条：通知 qunTiJi 未读 1 + 群未读 1 → 红点 1、清理提示 1', async () => {
    接口桩.huoQuQunLieBiao.mockResolvedValue([造群项({ id: 'qun-a', wei_du_shu: 1, ti_ji_shu: 1 })])
    const { 包 } = await 挂载战绩页()
    const 通知仓库 = 使用通知仓库()
    const 群聊仓库 = 使用群聊仓库()
    通知仓库.weiDuShu = 1
    通知仓库.weiDuFenLei = { qunTiJi: 1 }
    await flushPromises()
    expect(群聊仓库.zongWeiDuShu).toBe(1)
    const 红点 = 包.find('.zhanji-hongdian')
    expect(红点.exists()).toBe(true)
    expect(红点.find('.zhanji-hongdian-shu').text()).toBe('1')
    接口桩.qingLiSuoYouWeiDuTongZhi.mockResolvedValueOnce({ qing_li_shu: 1 })
    接口桩.biaoJiQuanBuQunYiDu.mockResolvedValueOnce(1)
    await 包.find('.zhanji-qingli-anniu').trigger('click')
    await flushPromises()
    expect(包.find('.zhanji-qingli-tishi').text()).toBe(huoQuFanYi('tongZhi', 'qingLiWanCheng').replace('{shu}', '1'))
    expect(包.find('.zhanji-hongdian').exists()).toBe(false)
    包.unmount()
  })

  it('群消息通知 qunXiaoXi 与群未读去重，aiXiaoXi 通知不扣', async () => {
    接口桩.huoQuQunLieBiao.mockResolvedValue([造群项({ id: 'qun-a', wei_du_shu: 1 })])
    const { 包 } = await 挂载战绩页()
    const 通知仓库 = 使用通知仓库()
    通知仓库.weiDuShu = 3
    通知仓库.weiDuFenLei = { qunXiaoXi: 1, aiXiaoXi: 1, xiTongGongGao: 1 }
    await flushPromises()
    expect(包.find('.zhanji-hongdian-shu').text()).toBe('3')
    包.unmount()
  })

  it('群聊清理接口失败时回退本地未读并提示清理失败', async () => {
    接口桩.huoQuQunLieBiao.mockResolvedValue([造群项({ id: 'qun-a', wei_du_shu: 3 })])
    const { 包 } = await 挂载战绩页()
    const 群聊仓库 = 使用群聊仓库()
    expect(群聊仓库.zongWeiDuShu).toBe(3)
    接口桩.biaoJiQuanBuQunYiDu.mockRejectedValueOnce(new Error('500'))
    await 包.find('.zhanji-qingli-anniu').trigger('click')
    await flushPromises()
    expect(群聊仓库.zongWeiDuShu).toBe(3)
    expect(包.find('.zhanji-qingli-tishi').text()).toBe(huoQuFanYi('tongZhi', 'qingLiShiBai'))
    包.unmount()
  })

  it('群聊仓库清理接口未返回条数时回退本地未读合计', async () => {
    const 群聊仓库 = 使用群聊仓库()
    接口桩.huoQuQunLieBiao.mockResolvedValue([造群项({ id: 'qun-a', wei_du_shu: 3 })])
    await 群聊仓库.chuShiHua()
    接口桩.biaoJiQuanBuQunYiDu.mockResolvedValueOnce(undefined)
    const 条数 = await 群聊仓库.qingLiSuoYouWeiDu()
    expect(条数).toBe(3)
    expect(群聊仓库.zongWeiDuShu).toBe(0)
  })
})
