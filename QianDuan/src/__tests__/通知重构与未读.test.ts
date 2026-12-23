import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent, h, reactive } from 'vue'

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

vi.mock('socket.io-client', () => ({
  io: (...can: unknown[]) => {
    接口桩.io(...can)
    return 接口桩.socket
  },
}))

const 群聊接口桩 = vi.hoisted(() => ({
  huoQuQunLieBiao: vi.fn(),
  biaoJiQunYiDu: vi.fn(),
  biaoJiQuanBuQunYiDu: vi.fn(),
}))

vi.mock('@/api/群聊', () => ({
  huoQuQunLieBiao: (...can: unknown[]) => 群聊接口桩.huoQuQunLieBiao(...can),
  biaoJiQunYiDu: (...can: unknown[]) => 群聊接口桩.biaoJiQunYiDu(...can),
  biaoJiQuanBuQunYiDu: (...can: unknown[]) => 群聊接口桩.biaoJiQuanBuQunYiDu(...can),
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
import { 使用用户仓库 } from '@/stores/用户'
import { 使用好友仓库, gouJianHaoYouXiaoXi } from '@/stores/好友'
import { 使用聊天仓库 } from '@/stores/聊天'
import { 使用反馈仓库 } from '@/stores/反馈'
import { 使用战绩仓库 } from '@/stores/战绩'
import 通知页面 from '@/views/通知页面.vue'
import 过往战绩 from '@/views/过往战绩.vue'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')
const 通知源码 = 读('views/通知页面.vue')
const 好友列表源码 = 读('views/好友列表.vue')
const 好友聊天源码 = 读('views/好友聊天.vue')
const 战绩源码 = 读('views/过往战绩.vue')
const 菜单源码 = 读('components/全局菜单.vue')
const 反馈仓库源码 = 读('stores/反馈.ts')
const 反馈弹窗源码 = 读('components/意见反馈/反馈弹窗.vue')
const 聊天页面源码 = 读('views/聊天页面.vue')

const 我 = '11111111-1111-4111-8111-111111111111'
const 对方 = '22222222-2222-4222-8222-222222222222'
const 角色A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const 反馈ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

function 造通知(覆盖: Record<string, unknown>) {
  return {
    id: 'n-0',
    fa_song_zhe_id: null,
    jie_shou_zhe_id: 我,
    biao_ti: '通知',
    nei_rong: '内容',
    yi_du: true,
    chuang_jian_shi_jian: '2026-12-20T10:00:00.000Z',
    yi_du_shi_jian: null,
    lei_xing: 'xiTongGongGao',
    mu_biao_id: null,
    dui_xiang_lei_xing: null,
    dui_xiang_id: null,
    ...覆盖,
  }
}

const 样例通知 = [
  造通知({ id: 'n-1', biao_ti: '新的好友申请', nei_rong: '对方请求添加你为好友', yi_du: false, lei_xing: 'haoYouShenQing', mu_biao_id: 对方, dui_xiang_lei_xing: 'haoYou', dui_xiang_id: 对方 }),
  造通知({ id: 'n-2', biao_ti: '反馈有新进展', nei_rong: '已修复该问题', yi_du: false, lei_xing: 'fanKuiJieGuo', mu_biao_id: 反馈ID }),
  造通知({ id: 'n-3', biao_ti: '小暖发来一条消息', nei_rong: '今天过得怎么样', yi_du: true, lei_xing: 'aiXiaoXi', mu_biao_id: 'JS0000000000000001', dui_xiang_lei_xing: 'ai', dui_xiang_id: 角色A }),
  造通知({ id: 'n-4', biao_ti: '系统公告', nei_rong: '版本已更新', yi_du: true, lei_xing: 'xiTongGongGao' }),
]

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
  接口桩.huoQuTongZhiLieBiao.mockResolvedValue({ lie_biao: 样例通知.map((x) => ({ ...x })), wei_du_shu: 2 })
  接口桩.biaoJiTongZhiYiDu.mockResolvedValue(undefined)
  接口桩.biaoJiQuanBuTongZhiYiDu.mockResolvedValue(undefined)
  接口桩.qingLiSuoYouWeiDuTongZhi.mockResolvedValue({ qing_li_shu: 2 })
  接口桩.huoQuTongZhiPianHao.mockResolvedValue({
    dui_xiang: {
      ai: [{ id: 角色A, ming_cheng: '小暖', tou_xiang: null }],
      hao_you: [{ id: 对方, ming_cheng: '对方', tou_xiang: null }],
    },
    pian_hao: [{ dui_xiang_lei_xing: 'ai', dui_xiang_id: 角色A, zhuang_tai: 'qiangZhiKai' }],
  })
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
  群聊接口桩.huoQuQunLieBiao.mockResolvedValue([])
  群聊接口桩.biaoJiQunYiDu.mockResolvedValue(undefined)
  群聊接口桩.biaoJiQuanBuQunYiDu.mockResolvedValue(0)
  接口桩.socket.on.mockReset()
  接口桩.socket.disconnect.mockReset()
  接口桩.socket.emit.mockReset()
  接口桩.socket.connected = true
  接口桩.io.mockReset()
})

describe('翻译表新增通知文案', () => {
  const 期望: Array<[string, string]> = [
    ['quanBu', '全部'],
    ['leiXingHaoYouShenQing', '好友申请'],
    ['leiXingHaoYouShenQingJieGuo', '申请结果'],
    ['leiXingXiTongGongGao', '系统公告'],
    ['leiXingZhangHaoAnQuan', '账号安全'],
    ['leiXingFanKuiJieGuo', '反馈结果'],
    ['leiXingQunYaoQing', '群邀请'],
    ['leiXingQunTiJi', '群提及'],
    ['leiXingHaoYouXiaoXi', '好友消息'],
    ['leiXingAiXiaoXi', 'AI消息'],
    ['leiXingQunXiaoXi', '群消息'],
    ['tongZhiSheZhi', '通知设置'],
    ['aiJiaoSe', 'AI角色'],
    ['haoYou', '好友'],
    ['genSuiMoRen', '跟随默认'],
    ['qiangZhiKai', '强制开启'],
    ['qiangZhiGuan', '强制关闭'],
    ['qingLiSuoYouWeiDu', '一键清理所有未读消息'],
    ['xiangQing', '通知详情'],
    ['guanBi', '关闭'],
  ]

  it('类型标签、筛选、设置三态与清理文案齐全', () => {
    for (const [jian, zhi] of 期望) {
      expect(huoQuFanYi('tongZhi', jian as never), jian).toBe(zhi)
    }
  })

  it('新增文案不触发玩家可见文本禁词', () => {
    const 禁词 = /\.\.\.|(?<!…)…(?!…)|您|~|！{2,}|出错了|未知错误|请稍后重试|稍后再试|开小差|\{\{|\}\}|undefined|null|NaN|\[object /
    for (const [jian] of 期望) {
      const 值 = huoQuFanYi('tongZhi', jian as never)
      expect(禁词.test(值), `${jian}：${值}`).toBe(false)
      expect(/[一-鿿] +[A-Za-z0-9]|[A-Za-z0-9] +[一-鿿]/.test(值), `${jian}：${值}`).toBe(false)
    }
  })
})

describe('通知仓库：清理未读、偏好与好友消息转发', () => {
  it('一键清理未读先清本地再调接口，失败整表回退', async () => {
    const 仓库 = 使用通知仓库()
    await 仓库.jiaZaiTongZhi()
    expect(仓库.weiDuShu).toBe(2)
    接口桩.qingLiSuoYouWeiDuTongZhi.mockRejectedValueOnce(new Error('500'))
    await expect(仓库.qingLiSuoYouWeiDu()).rejects.toThrow('500')
    expect(仓库.weiDuShu).toBe(2)
    expect(仓库.tongZhiLieBiao.filter((x) => !x.yi_du)).toHaveLength(2)
    接口桩.qingLiSuoYouWeiDuTongZhi.mockResolvedValueOnce({ qing_li_shu: 2 })
    const 条数 = await 仓库.qingLiSuoYouWeiDu()
    expect(条数).toBe(2)
    expect(仓库.weiDuShu).toBe(0)
    expect(仓库.tongZhiLieBiao.every((x) => x.yi_du)).toBe(true)
  })

  it('加载偏好与设置偏好走接口并维护本地三态，失败回退', async () => {
    const 仓库 = 使用通知仓库()
    await 仓库.jiaZaiPianHao()
    expect(仓库.pianHaoDuiXiang.ai.map((x) => x.id)).toEqual([角色A])
    expect(仓库.pianHaoLieBiao).toEqual([{ dui_xiang_lei_xing: 'ai', dui_xiang_id: 角色A, zhuang_tai: 'qiangZhiKai' }])

    接口桩.sheZhiTongZhiPianHao.mockRejectedValueOnce(new Error('500'))
    await expect(仓库.sheZhiPianHao('ai', 角色A, 'qiangZhiGuan')).rejects.toThrow('500')
    expect(仓库.pianHaoLieBiao.find((x) => x.dui_xiang_id === 角色A)?.zhuang_tai).toBe('qiangZhiKai')

    await 仓库.sheZhiPianHao('ai', 角色A, 'qiangZhiGuan')
    expect(接口桩.sheZhiTongZhiPianHao).toHaveBeenCalledWith({
      dui_xiang_lei_xing: 'ai',
      dui_xiang_id: 角色A,
      zhuang_tai: 'qiangZhiGuan',
    })
    expect(仓库.pianHaoLieBiao.find((x) => x.dui_xiang_id === 角色A)?.zhuang_tai).toBe('qiangZhiGuan')
  })

  it('socket 收到好友消息新时转交好友仓库累计未读', () => {
    localStorage.setItem('令牌', 'abc')
    const 通知仓库 = 使用通知仓库()
    const 好友仓库 = 使用好友仓库()
    通知仓库.lianJieSocket()
    const 处理 = 接口桩.socket.on.mock.calls.find(([shiJian]) => shiJian === '好友消息新')?.[1] as
      | ((xiaoXi: Record<string, unknown>) => void)
      | undefined
    expect(处理).toBeTypeOf('function')
    处理?.({
      id: 'm-1',
      fa_song_zhe_id: 对方,
      jie_shou_zhe_id: 我,
      nei_rong: '在吗',
      lei_xing: 'wenben',
      shi_jian_chuo: 1700000000000,
    })
    expect(好友仓库.haoYouWeiDuBiao[对方]).toBe(1)
    expect(好友仓库.zuiXinHaoYouXiaoXi?.id).toBe('m-1')
  })

  it('初始加载在途时切换类型，旧响应不覆盖新筛选结果', async () => {
    const 仓库 = 使用通知仓库()
    let 兑付旧!: (zhi: unknown) => void
    const 旧约定 = new Promise((jie) => {
      兑付旧 = jie
    })
    接口桩.huoQuTongZhiLieBiao
      .mockReturnValueOnce(旧约定)
      .mockResolvedValueOnce({
        lie_biao: [样例通知[0]],
        wei_du_shu: 1,
        wei_du_fen_lei: { haoYouShenQing: 1 },
      })
    const 初始 = 仓库.jiaZaiTongZhi()
    await 仓库.qieHuanLeiXing('haoYouShenQing')
    expect(仓库.dangQianLeiXing).toBe('haoYouShenQing')
    expect(仓库.tongZhiLieBiao.map((x) => x.id)).toEqual(['n-1'])
    兑付旧({
      lie_biao: 样例通知,
      wei_du_shu: 2,
      wei_du_fen_lei: { haoYouShenQing: 1, fanKuiJieGuo: 1 },
    })
    await 初始
    expect(仓库.dangQianLeiXing).toBe('haoYouShenQing')
    expect(仓库.tongZhiLieBiao.map((x) => x.id)).toEqual(['n-1'])
    expect(仓库.weiDuFenLei).toEqual({ haoYouShenQing: 1 })
  })

  it('首次加载成功后切换筛选失败回退当前类型，重试可再次请求并成功', async () => {
    const 仓库 = 使用通知仓库()
    await 仓库.jiaZaiTongZhi()
    expect(仓库.dangQianLeiXing).toBe('')
    expect(仓库.tongZhiLieBiao).toHaveLength(4)

    接口桩.huoQuTongZhiLieBiao.mockRejectedValueOnce(new Error('500'))
    await expect(仓库.qieHuanLeiXing('haoYouShenQing')).rejects.toThrow()
    expect(仓库.dangQianLeiXing).toBe('')
    expect(仓库.tongZhiLieBiao).toHaveLength(4)

    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 1,
      wei_du_fen_lei: { haoYouShenQing: 1 },
    })
    await 仓库.qieHuanLeiXing('haoYouShenQing')
    expect(仓库.dangQianLeiXing).toBe('haoYouShenQing')
    expect(仓库.tongZhiLieBiao.map((x) => x.id)).toEqual(['n-1'])
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, 'haoYouShenQing')
  })

  it('刷新通知徽标保留当前筛选并更新未读计数', async () => {
    const 仓库 = 使用通知仓库()
    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 2,
      wei_du_fen_lei: { haoYouShenQing: 1, fanKuiJieGuo: 1 },
    })
    await 仓库.qieHuanLeiXing('haoYouShenQing')
    expect(仓库.dangQianLeiXing).toBe('haoYouShenQing')
    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 1,
      wei_du_fen_lei: { haoYouShenQing: 1 },
    })
    仓库.shuaXinTongZhiBiao()
    await flushPromises()
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, 'haoYouShenQing')
    expect(仓库.dangQianLeiXing).toBe('haoYouShenQing')
    expect(仓库.weiDuShu).toBe(1)
    expect(仓库.weiDuFenLei).toEqual({ haoYouShenQing: 1 })
    expect(仓库.tongZhiLieBiao.map((x) => x.id)).toEqual(['n-1'])
  })

  it('无参重载保留当前筛选，切回全部仍重置筛选', async () => {
    const 仓库 = 使用通知仓库()
    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 1,
      wei_du_fen_lei: { haoYouShenQing: 1 },
    })
    await 仓库.qieHuanLeiXing('haoYouShenQing')
    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 1,
      wei_du_fen_lei: { haoYouShenQing: 1 },
    })
    await 仓库.jiaZaiTongZhi()
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, 'haoYouShenQing')
    expect(仓库.dangQianLeiXing).toBe('haoYouShenQing')
    await 仓库.qieHuanLeiXing('')
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, undefined)
    expect(仓库.dangQianLeiXing).toBe('')
    expect(仓库.tongZhiLieBiao).toHaveLength(4)
  })

  it('通知新 按当前筛选过滤列表，但未读总数与分类计数照常累加', async () => {
    localStorage.setItem('令牌', 'abc')
    const 仓库 = 使用通知仓库()
    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 1,
      wei_du_fen_lei: { haoYouShenQing: 1 },
    })
    await 仓库.jiaZaiTongZhi('haoYouShenQing')
    expect(仓库.tongZhiLieBiao.map((x) => x.id)).toEqual(['n-1'])
    仓库.lianJieSocket()
    const 处理 = 接口桩.socket.on.mock.calls.find(([shiJian]) => shiJian === '通知新')?.[1] as
      | ((x: Record<string, unknown>) => void)
      | undefined
    expect(处理).toBeTypeOf('function')
    处理?.(造通知({ id: 'n-9', lei_xing: 'xiTongGongGao', yi_du: false }))
    expect(仓库.tongZhiLieBiao.some((x) => x.id === 'n-9')).toBe(false)
    expect(仓库.weiDuShu).toBe(2)
    expect(仓库.weiDuFenLei.xiTongGongGao).toBe(1)
    处理?.(造通知({ id: 'n-10', lei_xing: 'haoYouShenQing', yi_du: false }))
    expect(仓库.tongZhiLieBiao[0].id).toBe('n-10')
    expect(仓库.weiDuShu).toBe(3)
    expect(仓库.weiDuFenLei.haoYouShenQing).toBe(2)
  })

  it('登出重置通知筛选且不发请求，重新登录刷新按全部加载', async () => {
    const 仓库 = 使用通知仓库()
    const 用户仓库 = 使用用户仓库()
    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 1,
      wei_du_fen_lei: { haoYouShenQing: 1 },
    })
    await 仓库.qieHuanLeiXing('haoYouShenQing')
    expect(仓库.dangQianLeiXing).toBe('haoYouShenQing')
    const 调用数 = 接口桩.huoQuTongZhiLieBiao.mock.calls.length
    用户仓库.tuiChuDengLu()
    expect(仓库.dangQianLeiXing).toBe('')
    expect(接口桩.huoQuTongZhiLieBiao.mock.calls.length).toBe(调用数)
    仓库.shuaXinTongZhiBiao()
    await flushPromises()
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, undefined)
    expect(仓库.dangQianLeiXing).toBe('')
  })

  it('会话清空同样重置通知筛选，旧账号在途响应作废', async () => {
    const 仓库 = 使用通知仓库()
    const 用户仓库 = 使用用户仓库()
    let 兑付旧!: (zhi: unknown) => void
    接口桩.huoQuTongZhiLieBiao.mockReturnValueOnce(
      new Promise((jie) => {
        兑付旧 = jie
      }),
    )
    const 在途 = 仓库.jiaZaiTongZhi('haoYouShenQing')
    expect(仓库.dangQianLeiXing).toBe('haoYouShenQing')
    expect(用户仓库.清空用户状态()).toBe(true)
    expect(仓库.dangQianLeiXing).toBe('')
    兑付旧({ lie_biao: 样例通知, wei_du_shu: 2, wei_du_fen_lei: { haoYouShenQing: 1 } })
    await 在途
    expect(仓库.dangQianLeiXing).toBe('')
    expect(仓库.tongZhiLieBiao).toEqual([])
    expect(仓库.weiDuShu).toBe(0)
  })
})

describe('好友仓库：未读角标与一键清理', () => {
  it('初始化从好友列表读取未读数，实时消息累加，进入聊天清除', async () => {
    const 仓库 = 使用好友仓库()
    接口桩.huoQuHaoYouLieBiao.mockResolvedValueOnce([
      { id: 对方, yong_hu_ming: 'duifang', ni_cheng: '对方', tou_xiang: null, qian_ming: null, wei_du_shu: 2 },
    ])
    await 仓库.chuShiHua()
    expect(仓库.haoYouWeiDuBiao).toEqual({ [对方]: 2 })
    expect(仓库.weiDuZongShu).toBe(2)

    仓库.jieShouHaoYouXiaoXi({
      id: 'm-2',
      fa_song_zhe_id: 对方,
      jie_shou_zhe_id: 我,
      nei_rong: '睡了吗',
      lei_xing: 'wenben',
      shi_jian_chuo: 1700000001000,
    })
    expect(仓库.haoYouWeiDuBiao[对方]).toBe(3)
    expect(仓库.weiDuZongShu).toBe(3)

    仓库.qingChuHaoYouWeiDu(对方)
    expect(仓库.haoYouWeiDuBiao[对方]).toBeUndefined()
    expect(仓库.weiDuZongShu).toBe(0)
  })

  it('刷新未读汇总与一键清理接口联动，失败回退', async () => {
    const 仓库 = 使用好友仓库()
    接口桩.huoQuHaoYouWeiDu.mockResolvedValueOnce({
      zong_shu: 4,
      lie_biao: [{ hao_you_id: 对方, wei_du_shu: 4 }],
    })
    await 仓库.shuaXinWeiDu()
    expect(仓库.haoYouWeiDuBiao).toEqual({ [对方]: 4 })
    expect(仓库.weiDuZongShu).toBe(4)

    接口桩.biaoJiHaoYouQuanBuYiDu.mockRejectedValueOnce(new Error('500'))
    await expect(仓库.qingLiSuoYouWeiDu()).rejects.toThrow('500')
    expect(仓库.haoYouWeiDuBiao).toEqual({ [对方]: 4 })

    接口桩.biaoJiHaoYouQuanBuYiDu.mockResolvedValueOnce({ yi_du_shu: 4 })
    const 条数 = await 仓库.qingLiSuoYouWeiDu()
    expect(条数).toBe(4)
    expect(仓库.haoYouWeiDuBiao).toEqual({})
    expect(仓库.weiDuZongShu).toBe(0)
  })
})

describe('通知页面：类型筛选、分组、跳转与三态设置', () => {
  async function 挂载通知页() {
    const pinia = createPinia()
    setActivePinia(pinia)
    const 路由 = 造路由()
    await 路由.push('/tong-zhi')
    await 路由.isReady()
    const 包 = mount(通知页面, { global: { plugins: [pinia, 路由] } })
    await flushPromises()
    return { 包, 路由, pinia }
  }

  it('类型筛选 chips 齐全，点击切换筛选类型', async () => {
    const { 包 } = await 挂载通知页()
    const chips = 包.findAll('.leixing-chip')
    expect(chips).toHaveLength(18)
    expect(chips[0].text()).toBe(huoQuFanYi('tongZhi', 'quanBu'))
    const 好友申请 = 包.find('[data-testid="leixing-chip-haoYouShenQing"]')
    expect(好友申请.exists()).toBe(true)
    await 好友申请.trigger('click')
    await flushPromises()
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, 'haoYouShenQing')
    for (const 类型 of ['qunGongGao', 'qunShenQing', 'qunShenQingJieGuo', 'qunBeiYiChu', 'qunJieSan', 'qunZhuanRang', 'qunTuiQun']) {
      expect(包.find(`[data-testid="leixing-chip-${类型}"]`).exists(), 类型).toBe(true)
    }
    const 退群 = 包.find('[data-testid="leixing-chip-qunTuiQun"]')
    await 退群.trigger('click')
    await flushPromises()
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, 'qunTuiQun')
    包.unmount()
  })

  it('设置筛选后好友聊天标已读刷新徽标，返回通知页筛选保持', async () => {
    const { 包, pinia } = await 挂载通知页()
    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 2,
      wei_du_fen_lei: { haoYouShenQing: 1, fanKuiJieGuo: 1 },
    })
    await 包.find('[data-testid="leixing-chip-haoYouShenQing"]').trigger('click')
    await flushPromises()
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, 'haoYouShenQing')
    expect(包.find('[data-testid="leixing-chip-haoYouShenQing"]').classes()).toContain('leixing-chip--xuan')
    包.unmount()

    const 通知仓库 = 使用通知仓库()
    接口桩.huoQuTongZhiLieBiao.mockResolvedValueOnce({
      lie_biao: [样例通知[0]],
      wei_du_shu: 1,
      wei_du_fen_lei: { haoYouShenQing: 1 },
    })
    通知仓库.shuaXinTongZhiBiao()
    await flushPromises()
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenLastCalledWith(50, 'haoYouShenQing')
    expect(通知仓库.dangQianLeiXing).toBe('haoYouShenQing')
    expect(通知仓库.weiDuShu).toBe(1)

    const 路由 = 造路由()
    await 路由.push('/tong-zhi')
    await 路由.isReady()
    const 返回包 = mount(通知页面, { global: { plugins: [pinia, 路由] } })
    await flushPromises()
    const 选中 = 返回包.find('[data-testid="leixing-chip-haoYouShenQing"]')
    expect(选中.classes()).toContain('leixing-chip--xuan')
    expect(选中.attributes('aria-selected')).toBe('true')
    expect(返回包.find('[data-testid="leixing-chip-quanBu"]').classes()).not.toContain('leixing-chip--xuan')
    expect(返回包.find('[data-testid="tongzhi-xiang-n-1"]').exists()).toBe(true)
    expect(返回包.find('[data-testid="tongzhi-xiang-n-2"]').exists()).toBe(false)
    返回包.unmount()
  })

  it('按类型分组渲染并显示类型标签', async () => {
    const { 包 } = await 挂载通知页()
    expect(包.findAll('.tongzhi-fenzu')).toHaveLength(4)
    const 标题 = 包.findAll('.fenzu-biaoti').map((x) => x.text())
    expect(标题).toEqual(['好友申请', '反馈结果', 'AI消息', '系统公告'])
    expect(包.find('[data-testid="tongzhi-xiang-n-1"] .tongzhi-leixing-biaoqian').text()).toBe('好友申请')
    包.unmount()
  })

  it('点击通知按类型跳转：好友申请到申请面板、反馈结果打开我的反馈、AI消息进聊天、公告开详情', async () => {
    const { 包, 路由, pinia } = await 挂载通知页()
    await 包.find('[data-testid="tongzhi-xiang-n-1"]').trigger('click')
    await flushPromises()
    expect(接口桩.biaoJiTongZhiYiDu).toHaveBeenCalledWith('n-1')
    expect(路由.currentRoute.value.path).toBe('/hao-you')
    expect(路由.currentRoute.value.query.mianban).toBe('shenQing')

    await 路由.push('/tong-zhi')
    await 包.find('[data-testid="tongzhi-xiang-n-2"]').trigger('click')
    await flushPromises()
    const 反馈仓库 = 使用反馈仓库()
    expect(反馈仓库.tanChuangXianShi).toBe(true)
    expect(反馈仓库.daiKaiBiaoQianYe).toBe('woDe')

    await 路由.push('/tong-zhi')
    await 包.find('[data-testid="tongzhi-xiang-n-3"]').trigger('click')
    await flushPromises()
    expect(路由.currentRoute.value.path).toBe('/chat/JS0000000000000001')

    await 路由.push('/tong-zhi')
    await 包.find('[data-testid="tongzhi-xiang-n-4"]').trigger('click')
    await flushPromises()
    const 详情浮层 = document.body.querySelector('.tongzhi-xiangqing-fuceng')
    expect(详情浮层).not.toBeNull()
    expect(详情浮层?.textContent ?? '').toContain('版本已更新')
    ;(document.body.querySelector('.tongzhi-xiangqing-guanbi') as HTMLElement).click()
    await flushPromises()
    await new Promise((jie) => setTimeout(jie, 30))
    expect(document.body.querySelector('.tongzhi-xiangqing-fuceng')).toBeNull()
    void pinia
    包.unmount()
  })

  it('加群结果通知：被拒绝走详情浮层不跳群页，已通过跳群会话', async () => {
    const 群ID = '33333333-3333-4333-8333-333333333333'
    接口桩.huoQuTongZhiLieBiao.mockResolvedValue({
      lie_biao: [
        造通知({ id: 'n-q1', biao_ti: '加群申请未通过', nei_rong: '你加入群聊「周末开黑群」的申请未通过', yi_du: true, lei_xing: 'qunShenQingJieGuo', mu_biao_id: null, dui_xiang_lei_xing: 'qun', dui_xiang_id: 群ID }),
        造通知({ id: 'n-q2', biao_ti: '加群申请已通过', nei_rong: '你加入群聊「周末开黑群」的申请已通过', yi_du: true, lei_xing: 'qunShenQingJieGuo', mu_biao_id: 群ID, dui_xiang_lei_xing: 'qun', dui_xiang_id: 群ID }),
      ],
      wei_du_shu: 0,
    })
    const { 包, 路由 } = await 挂载通知页()
    await 包.find('[data-testid="tongzhi-xiang-n-q1"]').trigger('click')
    await flushPromises()
    expect(路由.currentRoute.value.path).toBe('/tong-zhi')
    const 详情浮层 = document.body.querySelector('.tongzhi-xiangqing-fuceng')
    expect(详情浮层).not.toBeNull()
    expect(详情浮层?.textContent ?? '').toContain('加群申请未通过')
    ;(document.body.querySelector('.tongzhi-xiangqing-guanbi') as HTMLElement).click()
    await flushPromises()
    await new Promise((jie) => setTimeout(jie, 30))
    await 包.find('[data-testid="tongzhi-xiang-n-q2"]').trigger('click')
    await flushPromises()
    expect(路由.currentRoute.value.path).toBe(`/qun/${群ID}`)
    包.unmount()
  })

  it('通知设置面板展示 AI 角色与好友对象，三态按钮调用设置接口', async () => {
    const { 包 } = await 挂载通知页()
    await 包.find('.shezhi-anniu').trigger('click')
    await flushPromises()
    expect(接口桩.huoQuTongZhiPianHao).toHaveBeenCalledTimes(1)
    expect(document.body.querySelectorAll('.shezhi-duixiang')).toHaveLength(2)
    const 当前 = document.body.querySelector(
      '[data-testid="shezhi-ai-' + 角色A + '-qiangZhiKai"]',
    ) as HTMLElement | null
    expect(当前).not.toBeNull()
    expect(当前?.classList.contains('shezhi-zhuangtai--xuan')).toBe(true)
    ;(document.body.querySelector(
      '[data-testid="shezhi-ai-' + 角色A + '-qiangZhiGuan"]',
    ) as HTMLElement).click()
    await flushPromises()
    expect(接口桩.sheZhiTongZhiPianHao).toHaveBeenCalledWith({
      dui_xiang_lei_xing: 'ai',
      dui_xiang_id: 角色A,
      zhuang_tai: 'qiangZhiGuan',
    })
    包.unmount()
  })
})

describe('好友列表与好友聊天接入未读', () => {
  it('好友列表支持 query 直达申请面板、未读角标与三态开关', () => {
    expect(好友列表源码).toContain("route.query?.mianban === 'shenQing'")
    expect(好友列表源码).toContain("dangQianMianBan.value = 'shenQing'")
    expect(好友列表源码).toContain('hao-you-tiao-ke')
    expect(好友列表源码).toContain('hao-you-weidu-jiaobiao')
    expect(好友列表源码).toContain('hao-you-tongzhi-san-tai')
    expect(好友列表源码).toContain('sheZhiHaoYouTongZhi')
    expect(好友列表源码).toContain('shuaXinWeiDu')
    expect(好友列表源码).toContain('shuaXinTongZhiBiao')
    expect(好友列表源码).toContain('weiDuFengDing')
    expect(好友列表源码).toContain("from '@/components/按钮.vue'")
    expect(好友列表源码.match(/<TransitionGroup tag="ul" name="hao-you-lie-biao" class="lie-biao">/g)).toHaveLength(2)
    expect(好友列表源码.match(/<\/TransitionGroup>/g)).toHaveLength(4)
  })

  it('好友聊天监听最新好友消息并实时合并、标已读、清未读', () => {
    expect(好友聊天源码).toContain('zuiXinHaoYouXiaoXi')
    expect(好友聊天源码).toContain('qingChuHaoYouWeiDu')
    expect(好友聊天源码).toContain('biaoJiHaoYouYiDu')
    expect(好友聊天源码).toContain('gouJianHaoYouXiaoXi')
    expect(好友聊天源码).toContain('xiaoXiLieBiao.value =')
  })

  it('好友聊天标记已读成功后刷新全局通知徽标', () => {
    expect(好友聊天源码).toContain("import { 使用通知仓库 } from '@/stores/通知'")
    expect(好友聊天源码).toContain('const 通知仓库 = 使用通知仓库()')
    expect(好友聊天源码.match(/通知仓库\.shuaXinTongZhiBiao\(\)/g)?.length ?? 0).toBeGreaterThanOrEqual(2)
  })

  it('好友消息实时载荷转换：长文本不截断，媒体/内容块/引用字段完整保留', () => {
    const 长文 = '这是一条超过五十个字的好友消息'.repeat(4)
    const 消息 = gouJianHaoYouXiaoXi({
      id: 'm-9',
      fa_song_zhe_id: 对方,
      jie_shou_zhe_id: 我,
      nei_rong: 长文,
      lei_xing: 'tupian',
      shi_jian_chuo: 1700000002000,
      mei_ti_id: 'media-1',
      mei_ti_url: '/api/媒体/abc',
      mei_ti_lei_bie: 'tupian',
      mei_ti_yuan_shi_wen_jian_ming: '照片.png',
      mei_ti_da_xiao_zi_jie: 2048,
      mei_ti_shi_chang_hao_miao: 3200,
      mei_ti_kuan: 800,
      mei_ti_gao: 600,
      nei_rong_kuai: [{ lei_xing: 'tupian', mei_ti_id: 'media-1', mei_ti_url: '/api/媒体/abc' } as never],
      bei_yong_xiao_xi_id: 'm-1',
    })
    expect(消息.nei_rong).toBe(长文)
    expect(消息.fa_song_zhe_lei_xing).toBe('duifang')
    expect(消息.mei_ti_id).toBe('media-1')
    expect(消息.mei_ti_url).toBe('/api/媒体/abc')
    expect(消息.mei_ti_lei_bie).toBe('tupian')
    expect(消息.mei_ti_yuan_shi_wen_jian_ming).toBe('照片.png')
    expect(消息.mei_ti_da_xiao_zi_jie).toBe(2048)
    expect(消息.mei_ti_shi_chang_hao_miao).toBe(3200)
    expect(消息.mei_ti_kuan).toBe(800)
    expect(消息.mei_ti_gao).toBe(600)
    expect(消息.nei_rong_kuai).toHaveLength(1)
    expect(消息.bei_yong_xiao_xi_id).toBe('m-1')
  })
})

describe('过往战绩：未读红点与一键清理', () => {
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

  it('左上角红点显示通知未读与好友未读合计并封顶，点击进入通知页', async () => {
    const { 包, 路由, pinia } = await 挂载战绩页()
    const 通知仓库 = 使用通知仓库()
    const 好友仓库 = 使用好友仓库()
    通知仓库.weiDuShu = 3
    好友仓库.haoYouWeiDuBiao = { [对方]: 4 }
    await flushPromises()
    const 红点 = 包.find('.zhanji-hongdian')
    expect(红点.exists()).toBe(true)
    expect(红点.text()).toContain('7')
    expect(红点.attributes('aria-label')).toContain('7')
    await 红点.trigger('click')
    await flushPromises()
    expect(路由.currentRoute.value.path).toBe('/tong-zhi')
    expect(接口桩.huoQuTongZhiLieBiao).toHaveBeenCalled()
    expect(接口桩.huoQuHaoYouWeiDu).toHaveBeenCalled()
    void pinia
    包.unmount()
  })

  it('一键清理按钮调用两仓库清理并提示清理条数，全部已读后红点消失', async () => {
    const { 包 } = await 挂载战绩页()
    const 通知仓库 = 使用通知仓库()
    const 好友仓库 = 使用好友仓库()
    通知仓库.weiDuShu = 2
    好友仓库.haoYouWeiDuBiao = { [对方]: 4 }
    接口桩.biaoJiHaoYouQuanBuYiDu.mockResolvedValueOnce({ yi_du_shu: 4 })
    await flushPromises()
    const 按钮 = 包.find('.zhanji-qingli-anniu')
    expect(按钮.exists()).toBe(true)
    expect(按钮.text()).toBe(huoQuFanYi('tongZhi', 'qingLiSuoYouWeiDu'))
    await 按钮.trigger('click')
    await flushPromises()
    expect(接口桩.qingLiSuoYouWeiDuTongZhi).toHaveBeenCalled()
    expect(接口桩.biaoJiHaoYouQuanBuYiDu).toHaveBeenCalled()
    expect(通知仓库.weiDuShu).toBe(0)
    expect(好友仓库.weiDuZongShu).toBe(0)
    expect(包.find('.zhanji-qingli-tishi').text()).toContain('6')
    expect(包.find('.zhanji-hongdian').exists()).toBe(false)
    包.unmount()
  })

  it('红点去重：好友消息通知未读与好友未读只算一次', async () => {
    const { 包 } = await 挂载战绩页()
    const 通知仓库 = 使用通知仓库()
    const 好友仓库 = 使用好友仓库()
    通知仓库.weiDuShu = 5
    通知仓库.weiDuFenLei = { haoYouXiaoXi: 2, xiTongGongGao: 3 }
    好友仓库.haoYouWeiDuBiao = { [对方]: 3 }
    await flushPromises()
    const 红点 = 包.find('.zhanji-hongdian')
    expect(红点.exists()).toBe(true)
    expect(红点.text()).toContain('6')
    expect(红点.attributes('aria-label')).toContain('6')
    包.unmount()
  })

  it('一键清理提示条数同样去重好友消息通知', async () => {
    const { 包 } = await 挂载战绩页()
    const 通知仓库 = 使用通知仓库()
    const 好友仓库 = 使用好友仓库()
    通知仓库.weiDuShu = 2
    通知仓库.weiDuFenLei = { haoYouXiaoXi: 2 }
    好友仓库.haoYouWeiDuBiao = { [对方]: 4 }
    接口桩.qingLiSuoYouWeiDuTongZhi.mockResolvedValueOnce({ qing_li_shu: 2 })
    接口桩.biaoJiHaoYouQuanBuYiDu.mockResolvedValueOnce({ yi_du_shu: 4 })
    await flushPromises()
    await 包.find('.zhanji-qingli-anniu').trigger('click')
    await flushPromises()
    expect(包.find('.zhanji-qingli-tishi').text()).toContain('4')
    expect(包.find('.zhanji-hongdian').exists()).toBe(false)
    包.unmount()
  })
})

describe('聊天仓库：SPA 离开聊天页清理当前会话', () => {
  it('liKaiLiaoTian 仅对当前会话 emit 离开聊天 并允许重新加入', () => {
    localStorage.setItem('令牌', 'abc')
    const 仓库 = 使用聊天仓库()
    接口桩.socket.connected = true
    接口桩.socket.emit.mockClear()
    仓库.lianJieSocket(角色A)
    expect(接口桩.socket.emit).toHaveBeenCalledWith('加入聊天', 角色A)
    接口桩.socket.emit.mockClear()
    仓库.liKaiLiaoTian('别的会话')
    expect(接口桩.socket.emit).not.toHaveBeenCalled()
    仓库.liKaiLiaoTian(角色A)
    expect(接口桩.socket.emit).toHaveBeenCalledWith('离开聊天', 角色A)
    接口桩.socket.emit.mockClear()
    仓库.liKaiLiaoTian(角色A)
    expect(接口桩.socket.emit).not.toHaveBeenCalled()
    仓库.lianJieSocket(角色A)
    expect(接口桩.socket.emit).toHaveBeenCalledWith('加入聊天', 角色A)
  })

  it('聊天页面在 onDeactivated 调用 liKaiLiaoTian，onActivated 重新加入聊天', () => {
    expect(聊天页面源码).toContain('onDeactivated(')
    expect(聊天页面源码).toContain('聊天仓库.liKaiLiaoTian(benYeHuiHuaId)')
    expect(聊天页面源码).toContain('聊天仓库.lianJieSocket(huiHuaId)')
  })
})

describe('全局菜单与反馈直达', () => {
  it('全局菜单通知徽标带未读条数无障碍标签', () => {
    expect(菜单源码).toContain('weiDuHongDian')
    expect(菜单源码).toContain(':aria-label="tongZhiAnNiuBiaoQian"')
    expect(菜单源码).toContain('weiDuFengDing')
  })

  it('反馈仓库支持直达我的反馈页签，弹窗打开时读取指定页签', () => {
    const 仓库 = 使用反馈仓库()
    仓库.daKaiFanKui('woDe')
    expect(仓库.tanChuangXianShi).toBe(true)
    expect(仓库.daiKaiBiaoQianYe).toBe('woDe')
    仓库.guanBiFanKui()
    expect(仓库.tanChuangXianShi).toBe(false)
    expect(仓库.daiKaiBiaoQianYe).toBeNull()
    expect(反馈仓库源码).toContain("daKaiFanKui(biaoQianYe: 'tiJiao' | 'woDe' = 'tiJiao')")
    expect(反馈弹窗源码).toContain('反馈仓库.daiKaiBiaoQianYe')
  })

  it('通知页面保留既有门禁锚点', () => {
    expect(通知源码).toContain("from '@/utils/未读封顶'")
    expect(通知源码).toContain('await jiaZaiTongZhi()')
    expect(通知源码).toContain('await 首屏就绪()')
    expect(通知源码).toContain('xianShiJiaZai: false')
    expect(通知源码).toContain('class="weidu-jiaochi"')
    expect(通知源码).toContain('class="weidu-yuandian"')
    expect(通知源码).toContain('class="yidu-anniu"')
    expect(通知源码).toContain('class="quanbu-anniu"')
    expect(通知源码).toContain('class="tongzhi-dengdai"')
    expect(通知源码).toContain('class="kong-tubiao"')
    expect(通知源码).toContain('class="tongzhi-shijian"')
  })
})
