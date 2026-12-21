import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import 结算层 from '@/components/结算层.vue'
import type { JieSuanZhuangTai } from '@/stores/聊天'

const 本目录 = dirname(fileURLToPath(import.meta.url))
const 读源 = (...路径段: string[]) => readFileSync(resolve(本目录, '..', ...路径段), 'utf8')
const 根组件源码 = 读源('根组件.vue')
const 聊天页面源码 = 读源('views/聊天页面.vue')

const 当前会话 = 'JS000000000000A001'
const 别的会话 = 'JS000000000000A002'

function youXiShiJian(fuGai: Record<string, unknown> = {}) {
  return {
    lei_xing: 'shi_bai_fang_qi_tiao_zhan',
    xiao_xi: '你放弃了这局',
    ke_ji_xu_liao_tian: false,
    jie_guo_wen_an: '「那就到这儿吧。」',
    shi_fou_tong_guan: false,
    shi_fou_zha_xing: false,
    dang_an_id: 'dang-an-1',
    ...fuGai,
  }
}

async function 造仓库(zhuangTai: Record<string, unknown> | null = null) {
  const 监听 = new Map<string, (shuJu: unknown) => void>()
  const 连接次数 = { zhi: 0 }
  vi.resetModules()
  vi.doMock('socket.io-client', () => ({
    io: vi.fn(() => {
      连接次数.zhi += 1
      return {
      on: vi.fn((shiJian: string, huiDiao: (shuJu: unknown) => void) => {
        监听.set(shiJian, huiDiao)
      }),
      connected: true,
      emit: vi.fn(),
      disconnect: vi.fn(),
      removeAllListeners: vi.fn(),
      }
    }),
  }))
  vi.doMock('@/stores/用户', () => ({
    使用用户仓库: () => ({ keGuanLiZhiDu: false, nengLieBiao: [], 令牌: 'ling-pai' }),
  }))
  vi.doMock('@/api/聊天', () => ({
    huoQuXiaoXi: vi.fn(async () => ({ lie_biao: [], zong_shu: 0 })),
    faSongXiaoXi: vi.fn(),
    shangChuanMeiTi: vi.fn(),
    DuoMeiTiLeiXingShangChuanLeiBie: { tuPian: 'tuPian' },
    cheHuiXiaoXi: vi.fn(),
    cheHuiWeiSongDaXiaoXi: vi.fn(),
    huoQuCheHuiChongBianYuanWen: vi.fn(),
    huoQuFuWuQiShiJianChuo: vi.fn(),
    biaoJiYiDu: vi.fn(async () => undefined),
    huoQuJiaoSeXiangQing: vi.fn(async () => ({
      jiao_se: null,
      dang_an_zhuang_tai: zhuangTai,
    })),
    huoQuHaoGanDuLeiJiBianHua: vi.fn(async () => ({
      xin_ren_du_bian_hua: 0,
      qin_mi_du_bian_hua: 0,
      qu_wei_du_bian_hua: 0,
      guan_huai_du_bian_hua: 0,
      zong_fen_bian_hua: 0,
    })),
  }))
  setActivePinia(createPinia())
  const { 使用聊天仓库 } = await import('@/stores/聊天')
  const 仓库 = 使用聊天仓库()
  const 收 = (fuGai: Record<string, unknown> = {}) => 监听.get('游戏事件')!(youXiShiJian(fuGai))
  return { 仓库, 监听, 收, 连接次数 }
}

beforeEach(() => {
  sessionStorage.clear()
})

afterEach(() => {
  vi.doUnmock('socket.io-client')
  vi.doUnmock('@/stores/用户')
  vi.doUnmock('@/api/聊天')
})

describe('结算用户级全局连接', () => {
  it('不进聊天页也建立连接并接住结局，全局结算立即有值', async () => {
    const { 仓库, 监听, 收 } = await 造仓库()
    仓库.lianJieQuanJuSocket()
    expect(监听.has('游戏事件')).toBe(true)
    收({ 角色ID: 别的会话 })
    expect(仓库.quanJuJieSuan?.角色ID).toBe(别的会话)
    expect(仓库.quanJuJieSuan?.jie_guo_lei_xing).toBe('shi_bai_fang_qi_tiao_zhan')
  })

  it('重复连接复用同一条连接，不产生第二条 socket', async () => {
    const { 仓库, 连接次数 } = await 造仓库()
    仓库.lianJieQuanJuSocket()
    仓库.lianJieQuanJuSocket()
    仓库.lianJieSocket(当前会话)
    expect(连接次数.zhi).toBe(1)
  })

  it('别的会话结束不串号：不写当前会话系统消息、不置会话结局态，但照样全局弹出', async () => {
    const { 仓库, 收 } = await 造仓库()
    仓库.lianJieQuanJuSocket()
    await 仓库.jiaZaiXiaoXi(当前会话)
    收({ 角色ID: 别的会话 })
    expect(仓库.quanJuJieSuan?.角色ID).toBe(别的会话)
    expect(仓库.youXiYiJieShu).toBe(false)
    expect(仓库.keJiXuLiaoTian).toBe(false)
    expect(仓库.xiaoXiLieBiao).toHaveLength(0)
  })

  it('当前会话结束既写系统消息也弹窗', async () => {
    const { 仓库, 收 } = await 造仓库()
    仓库.lianJieQuanJuSocket()
    await 仓库.jiaZaiXiaoXi(当前会话)
    收({ 角色ID: 当前会话 })
    expect(仓库.quanJuJieSuan?.角色ID).toBe(当前会话)
    expect(仓库.xiaoXiLieBiao.some((xiaoXi) => xiaoXi.lei_xing === 'xitong')).toBe(true)
  })
})

describe('已确认按每次结局记', () => {
  it('同一结局确认后不再弹，同一角色换一种结局仍然弹', async () => {
    const { 仓库, 收 } = await 造仓库()
    仓库.lianJieQuanJuSocket()
    收({ 角色ID: 当前会话 })
    expect(仓库.quanJuJieSuan).not.toBeNull()
    仓库.biaoJiJieSuanYiQueRen()
    仓库.guanBiJieSuanCeng()
    expect(仓库.quanJuJieSuan).toBeNull()

    收({ 角色ID: 当前会话 })
    expect(仓库.quanJuJieSuan).toBeNull()

    收({ 角色ID: 当前会话, lei_xing: 'sheng_li_ai_qing', shi_fou_tong_guan: true })
    expect(仓库.quanJuJieSuan).not.toBeNull()
    expect(仓库.quanJuJieSuan?.jie_guo_lei_xing).toBe('sheng_li_ai_qing')
  })

  it('同角色同结局换一个档案仍算另一次结局', async () => {
    const { 仓库, 收 } = await 造仓库()
    仓库.lianJieQuanJuSocket()
    收({ 角色ID: 当前会话, dang_an_id: 'dang-an-1' })
    仓库.biaoJiJieSuanYiQueRen()
    仓库.guanBiJieSuanCeng()
    收({ 角色ID: 当前会话, dang_an_id: 'dang-an-2' })
    expect(仓库.quanJuJieSuan?.dang_an_id).toBe('dang-an-2')
  })

  it('没确认就关掉，下次仍要弹，但同一次结局只播一次墨迹动画', async () => {
    const { 仓库, 收 } = await 造仓库()
    仓库.lianJieQuanJuSocket()
    收({ 角色ID: 当前会话 })
    expect(仓库.jieSuanBoDongHua).toBe(true)
    仓库.guanBiJieSuanCeng()
    expect(仓库.jieSuanBoDongHua).toBe(false)
    收({ 角色ID: 当前会话 })
    expect(仓库.quanJuJieSuan).not.toBeNull()
    expect(仓库.jieSuanBoDongHua).toBe(false)
  })
})

describe('已确认标记有上限', () => {
  it('同一会话内连续确认 60 次，已确认标记只保留最近 50 条', async () => {
    const { 仓库, 收 } = await 造仓库()
    仓库.lianJieQuanJuSocket()
    for (let xu = 0; xu < 60; xu += 1) {
      收({ 角色ID: 当前会话, dang_an_id: `dang-an-${xu}`, lei_xing: 'sheng_li_ai_qing' })
      仓库.biaoJiJieSuanYiQueRen()
      仓库.guanBiJieSuanCeng()
    }
    let 条数 = 0
    for (let xu = 0; xu < sessionStorage.length; xu += 1) {
      const jian = sessionStorage.key(xu)
      if (jian && jian.startsWith('结算已确认:')) 条数 += 1
    }
    expect(条数).toBe(50)
  })
})

describe('刷新后重建', () => {
  const 已结束档案 = {
    jie_guo_lei_xing_yuan: 'sheng_li_ai_qing',
    you_xi_yi_jie_shu: true,
    shi_fou_tong_guan: true,
    jie_guo_wen_an: '「行吧。」',
    shi_fou_zha_xing: false,
    dang_an_id: 'dang-an-9',
    ke_ji_xu_liao_tian: true,
  }

  it('刷新进入已结束的会话，未确认的结算照弹', async () => {
    const { 仓库 } = await 造仓库(已结束档案)
    仓库.lianJieQuanJuSocket()
    await 仓库.jiaZaiXiaoXi(当前会话)
    expect(仓库.quanJuJieSuan?.jie_guo_lei_xing).toBe('sheng_li_ai_qing')
    expect(仓库.quanJuJieSuan?.dang_an_id).toBe('dang-an-9')
  })

  it('直接进复盘不拿结算弹窗挡住复盘，普通进入照弹', async () => {
    const 甲 = await 造仓库(已结束档案)
    甲.仓库.lianJieQuanJuSocket()
    await 甲.仓库.jiaZaiXiaoXi(当前会话, undefined, { tanChuJieSuan: false })
    expect(甲.仓库.quanJuJieSuan).toBeNull()
    expect(甲.仓库.youXiYiJieShu).toBe(true)

    const 乙 = await 造仓库(已结束档案)
    乙.仓库.lianJieQuanJuSocket()
    await 乙.仓库.jiaZaiXiaoXi(当前会话)
    expect(乙.仓库.quanJuJieSuan).not.toBeNull()
  })

  it('确认过的结局刷新重建后不再弹', async () => {
    const 先 = await 造仓库(已结束档案)
    先.仓库.lianJieQuanJuSocket()
    await 先.仓库.jiaZaiXiaoXi(当前会话)
    expect(先.仓库.quanJuJieSuan).not.toBeNull()
    先.仓库.biaoJiJieSuanYiQueRen()
    先.仓库.guanBiJieSuanCeng()

    const 后 = await 造仓库(已结束档案)
    后.仓库.lianJieQuanJuSocket()
    await 后.仓库.jiaZaiXiaoXi(当前会话)
    expect(后.仓库.quanJuJieSuan).toBeNull()
  })
})

describe('结算层挂在应用根', () => {
  it('结算层没有墨迹层，背景由半透明黑遮罩压暗当前页面', () => {
    const 层 = 读源('components/结算层.vue')
    expect(层).not.toContain('jiesuan-mo')
    expect(层).not.toContain('--jiesuan-mo-jing')
    expect(层).not.toContain('Math.hypot')
    expect(层).not.toContain('已铺墨')
    expect(层).not.toContain('墨径')
    expect(层).toContain('class="jiesuan-zhezhao"')
    expect(层).toMatch(/\.jiesuan-zhezhao \{[^}]*background: rgba\(0, 0, 0, 0\.66\)/)
    expect(层, '遮罩不许加模糊，性能与观感都不需要').not.toContain('backdrop-filter')
    expect(层).not.toContain('blur(')
  })

  it('根组件渲染结算层并接三个去路，聊天页不再自持结算层', () => {
    expect(根组件源码).toContain("import JieSuanCeng from '@/components/结算层.vue'")
    expect(根组件源码).toContain('<JieSuanCeng')
    expect(根组件源码).toContain(':jie-suan="聊天仓库.quanJuJieSuan"')
    expect(根组件源码).toContain(':bo-dong-hua="聊天仓库.jieSuanBoDongHua"')
    for (const 键 of ['qu-fu-pan', 'qu-zhan-ji', 'hui-shou-ye']) {
      expect(根组件源码).toContain(`@${键}="`)
    }
    expect(聊天页面源码).not.toContain('<JieSuanCeng')
    expect(聊天页面源码).not.toContain('结算播动画')
    expect(聊天页面源码).not.toContain('结算已确认:')
  })

  it('根组件建立并收尾用户级连接，去复盘带档案 ID', () => {
    expect(根组件源码).toContain('聊天仓库.lianJieQuanJuSocket()')
    expect(根组件源码).toContain('聊天仓库.duanKaiSocket()')
    expect(根组件源码).toContain('fuPan=1&dangAnId=')
    expect(根组件源码).toContain("router.push('/guo-wang-zhan-ji')")
    expect(根组件源码).toContain("聊天仓库.qingKongZhuangTai()")
  })

  it('去路跳转前先标记已确认再清结算层', () => {
    const 起始 = 根组件源码.indexOf('function quFuPan(')
    expect(起始).toBeGreaterThan(-1)
    const 段 = 根组件源码.slice(起始, 根组件源码.indexOf('function quZhanJi('))
    expect(段.indexOf('聊天仓库.biaoJiJieSuanYiQueRen()')).toBeLessThan(
      段.indexOf('聊天仓库.guanBiJieSuanCeng()'),
    )
  })
})

describe('压暗遮罩与减少动效', () => {
  const 结算: JieSuanZhuangTai = {
    角色ID: 当前会话,
    jie_guo_lei_xing: 'shi_bai_fang_qi_tiao_zhan',
    wen_an: '「那就到这儿吧。」',
    tong_guan: false,
    zha_xing: false,
    dang_an_id: 'dang-an-1',
    ke_jixu_liao_tian: false,
  }

  const 挂 = (boDongHua: boolean) =>
    mount(结算层, {
      props: { jieSuan: 结算, boDongHua },
      global: { stubs: { teleport: true } },
    })

  it('DOM 里只剩遮罩与卡片，遮罩淡入 260ms，层上不再注入墨径变量', async () => {
    const 壳 = 挂(false)
    await nextTick()
    expect(壳.find('.jiesuan-mo').exists()).toBe(false)
    expect(壳.findAll('.jiesuan-mo-dian')).toHaveLength(0)
    expect(壳.find('.jiesuan-zhezhao').exists()).toBe(true)
    expect(壳.get('.jiesuan-ceng').attributes('style'), '结算层不再写内联样式').toBeUndefined()
    const 层 = 读源('components/结算层.vue')
    expect(层).toMatch(/animation: jiesuan-zhezhao-ru var\(--dongxiao-man\) var\(--quxian-biao-zhun\)/)
    expect(读源('styles/动画令牌.css')).toContain('--dongxiao-man: 260ms')
    expect(层).toContain('const 压暗毫秒 = 260')
    壳.unmount()
  })

  it('确认后先播离场过渡再卸载，时长走 260ms 令牌', async () => {
    const 层 = 读源('components/结算层.vue')
    expect(层).toContain('<Transition name="jiesuan-li-chang"')
    expect(层).toContain('@after-leave="离场收尾"')
    const 段 = 层.split('.jiesuan-li-chang-leave-active {')[1]?.split('}')[0] ?? ''
    expect(段).toContain('transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun)')
    expect(读源('styles/动画令牌.css')).toContain('--dongxiao-man: 260ms')
    expect(层).toContain('.jiesuan-li-chang-leave-to {')
  })

  it('弹窗出现即把焦点交给主按钮，键盘用户不必先 Tab 进层', async () => {
    const 壳 = mount(结算层, {
      props: { jieSuan: 结算, boDongHua: false },
      global: { stubs: { teleport: true } },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()
    expect(document.activeElement?.getAttribute('data-testid')).toBe('jie-suan-qu-fupan')
    壳.unmount()
  })

  it('减少动效偏好下不延迟弹窗，卡片随遮罩一起出现', async () => {
    const 原 = window.matchMedia
    window.matchMedia = ((查询: string) => ({
      matches: 查询.includes('prefers-reduced-motion'),
      media: 查询,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
    try {
      const 壳 = 挂(true)
      await nextTick()
      expect(壳.get('.jiesuan-ceng').classes()).not.toContain('jiesuan-ceng--pu')
      expect(壳.find('[data-testid="jie-suan-tan-chuang"]').exists()).toBe(true)
      壳.unmount()
    } finally {
      window.matchMedia = 原
    }
  })

  it('遮罩淡入到约 60% 时弹窗才进场，不再等遮罩盖严', async () => {
    const 源 = 读源('components/结算层.vue')
    expect(源).toContain('const 弹窗进场毫秒 = Math.round(压暗毫秒 * 0.6)')
    vi.useFakeTimers()
    try {
      const 壳 = 挂(true)
      await nextTick()
      expect(壳.find('[data-testid="jie-suan-tan-chuang"]').exists()).toBe(false)
      await vi.advanceTimersByTimeAsync(100)
      expect(壳.find('[data-testid="jie-suan-tan-chuang"]').exists()).toBe(false)
      await vi.advanceTimersByTimeAsync(60)
      expect(壳.find('[data-testid="jie-suan-tan-chuang"]').exists()).toBe(true)
      壳.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
