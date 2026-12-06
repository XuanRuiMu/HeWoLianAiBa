import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'
import JunShiZhiDao from '@/components/军师指导.vue'
import 军师指导分段 from '@/components/军师指导分段.vue'
import 路由 from '@/router/路由表'
import { huoQuFanYi } from '@/config/翻译表'
import { JunShiZhiDaoDuanDingYi } from '../../../HouDuan/src/config/军师配置'
import { JunShiZongZiShuShangXian } from '../../../HouDuan/src/services/军师求助'

const api = await import('@/api/聊天')

const 军师 = {
  id: 'xuanRuiMu',
  mingCheng: '玄锐暮',
  fuBiaoTi: '会看人的天津军师',
  biaoQian: '天津损友',
  miaoShu: '笑着损你，损完给你一句能用的',
  touXiang: '图片/军师头像/军师玄锐暮头像.png',
}

const 记录 = {
  jian_yi: '那个地方我也去过\n周末要不要一起去看看',
  jian_yi_fen_duan: {
    dangQianJuMian: '聊到周末去哪玩了，TA两次都接了你的话头',
    xiaYiBuZenMeHui: '那个地方我也去过\n周末要不要一起去看看',
    weiShenMeZheMeLiao: '',
    kanDaoDeJiXiang: 'TA最后问你去哪玩了，是在找共同话题；这三次都是TA先起的话',
    guLi: '',
  },
  shi_jian: '2026-12-05 10:00',
  jiao_se_id: '123e4567-e89b-12d3-a456-426614174000',
  jiao_se_ming_zi: '林知夏',
  jun_shi_id: 'xuanRuiMu',
  jun_shi_ming_chen: '玄锐暮',
  jun_shi_tou_xiang: '',
  liao_tian_ji_lu: [
    { jiao_se: '用户', nei_rong: '周末去哪玩', shi_jian: '12:00', yi_che_hui: false },
  ],
}

function 创建路由() {
  return createRouter({
    history: createWebHistory(),
    routes: [{ path: '/', name: 'liaoTianYe', component: { template: '<div />' } }],
  })
}

async function 挂载面板() {
  vi.spyOn(api, 'huoQuJunShiLieBiao').mockResolvedValue([军师])
  vi.spyOn(api, 'huoQuJunShiJiLu').mockResolvedValue([记录])
  vi.spyOn(api, 'huoQuJunShiZhiDaoZhuangTai').mockResolvedValue({
    zhuangTai: null,
    keZaiCiZhiDao: true,
    youLiaoTianJiLu: true,
  })
  const 包 = mount(JunShiZhiDao, {
    props: { jiaoSeId: '123e4567-e89b-12d3-a456-426614174000' },
    global: { plugins: [createPinia(), 创建路由()] },
  })
  await flushPromises()
  return 包
}

beforeEach(() => {
  vi.restoreAllMocks()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('军师三段字数上限', () => {
  it('当前局面 72、关键提醒 96、下一步 40，不再把两三句截成省略号', () => {
    const 定义 = Object.fromEntries(
      JunShiZhiDaoDuanDingYi.map((段) => [段.ziDuan, 段.zuiDaZiShu]),
    )
    expect(定义).toEqual({
      dangQianJuMian: 72,
      xiaYiBuZenMeHui: 40,
      kanDaoDeJiXiang: 96,
    })
  })

  it('整段拼接总限 240，高于三段上限之和，不会被二次截断', () => {
    const 段上限之和 = JunShiZhiDaoDuanDingYi.reduce((和, 段) => 和 + 段.zuiDaZiShu, 0)
    expect(JunShiZongZiShuShangXian).toBe(240)
    expect(JunShiZongZiShuShangXian).toBeGreaterThanOrEqual(段上限之和)
  })
})

describe('详情不丢依据', () => {
  it('当前局面与关键提醒同时渲染', async () => {
    const 包 = await 挂载面板()
    await 包.find('.zhidao-jilu-anniu').trigger('click')
    await flushPromises()
    await 包.findAll('.zhidao-jilu-xiangmu')[0].trigger('click')
    await flushPromises()

    const 当前局面 = 包.find('[data-duan="dangQianJuMian"]')
    const 关键提醒 = 包.find('[data-duan="kanDaoDeJiXiang"]')
    expect(当前局面.exists()).toBe(true)
    expect(关键提醒.exists()).toBe(true)
    expect(当前局面.text()).toContain('TA两次都接了你的话头')
    expect(关键提醒.text()).toContain('是在找共同话题')
  })
})

describe('进详情与返回列表滚动复位', () => {
  it('列表滚过一段后进详情，容器回到顶部，返回列表也回到顶部', async () => {
    const 包 = await 挂载面板()
    await 包.find('.zhidao-jilu-anniu').trigger('click')
    await flushPromises()

    const 列表容器 = 包.find('.zhidao-jilu-neirong')
    const 详情容器 = 包.find('.junshi-neirong')
    列表容器.element.scrollTop = 400
    详情容器.element.scrollTop = 400

    await 包.findAll('.zhidao-jilu-xiangmu')[0].trigger('click')
    await flushPromises()
    expect(详情容器.element.scrollTop).toBe(0)

    详情容器.element.scrollTop = 400
    await 包.find('.jilu-fanhui-anniu').trigger('click')
    await flushPromises()
    expect(包.find('.zhidao-jilu-neirong').element.scrollTop).toBe(0)
    expect(详情容器.element.scrollTop).toBe(0)
  })
})

describe('路由防回归', () => {
  it('路由表不含指导记录详情独立路由', () => {
    const 路由键 = 路由.getRoutes().flatMap((项) => [String(项.name ?? ''), 项.path.toLowerCase()])
    expect(路由键.some((键) => 键.includes('junshijiluxiangqing'))).toBe(false)
    expect(路由键.some((键) => 键.includes('junshi-jilu'))).toBe(false)
  })
})

describe('旧记录兼容渲染', () => {
  it('五段时代记录里的为什么这么聊与鼓励照常显示', () => {
    const 包 = mount(军师指导分段, {
      props: {
        fenDuan: {
          dangQianJuMian: 'TA开始主动找话题',
          xiaYiBuZenMeHui: '那你周末想去哪',
          weiShenMeZheMeLiao: 'TA连着两次先起话头，说明有兴趣',
          kanDaoDeJiXiang: 'TA回得比之前快',
          guLi: '节奏不错，别急着表白',
        },
        zhengDuan: '',
      },
    })
    const 为什么 = 包.find('[data-duan="weiShenMeZheMeLiao"]')
    const 鼓励 = 包.find('[data-duan="guLi"]')
    expect(为什么.exists()).toBe(true)
    expect(为什么.text()).toContain(huoQuFanYi('junShi', 'weiShenMeZheMeLiao'))
    expect(为什么.text()).toContain('TA连着两次先起话头')
    expect(鼓励.exists()).toBe(true)
    expect(鼓励.text()).toContain(huoQuFanYi('junShi', 'guLi'))
    expect(鼓励.text()).toContain('别急着表白')
  })

  it('新记录两键为空时这两段不渲染', () => {
    const 包 = mount(军师指导分段, {
      props: {
        fenDuan: {
          dangQianJuMian: 'TA开始主动找话题',
          xiaYiBuZenMeHui: '那你周末想去哪',
          weiShenMeZheMeLiao: '',
          kanDaoDeJiXiang: 'TA回得比之前快',
          guLi: '',
        },
        zhengDuan: '',
      },
    })
    expect(包.find('[data-duan="weiShenMeZheMeLiao"]').exists()).toBe(false)
    expect(包.find('[data-duan="guLi"]').exists()).toBe(false)
  })
})

describe('关键提醒口径与旧记录顺序', () => {
  const 五段 = {
    dangQianJuMian: 'TA开始主动找话题',
    xiaYiBuZenMeHui: '那你周末想去哪',
    weiShenMeZheMeLiao: 'TA连着两次先起话头，说明有兴趣',
    kanDaoDeJiXiang: 'TA回得比之前快',
    guLi: '节奏不错，别急着表白',
  }

  it('第三段标题按后端语义显示关键提醒', () => {
    expect(huoQuFanYi('junShi', 'kanDaoDeJiXiang')).toBe('关键提醒')
    const 包 = mount(军师指导分段, { props: { fenDuan: 五段, zhengDuan: '' } })
    expect(包.find('[data-duan="kanDaoDeJiXiang"] .duan-biaoti').text()).toBe('关键提醒')
  })

  it('旧五段记录按 当前局面 → 为什么这么聊 → 我看到的迹象 → 鼓励 排列', () => {
    const 包 = mount(军师指导分段, { props: { fenDuan: 五段, zhengDuan: '' } })
    expect(包.findAll('.junshi-duan-canyao').map((项) => 项.attributes('data-duan'))).toEqual([
      'dangQianJuMian',
      'weiShenMeZheMeLiao',
      'kanDaoDeJiXiang',
      'guLi',
    ])
  })
})
