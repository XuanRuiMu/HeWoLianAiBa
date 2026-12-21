import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import 提示带 from '@/components/提示带.vue'
import { 使用聊天仓库 } from '@/stores/聊天'
import { fanYi, huoQuFanYi } from '@/config/翻译表'
import {
  faSongXiaoXi as faSongXiaoXiApi,
  huoQuHaoGanDuLeiJiBianHua,
  huoQuJiaoSeXiangQing,
  huoQuXiaoXi,
} from '@/api/聊天'

vi.mock('@/api/聊天')

const 本目录 = dirname(fileURLToPath(import.meta.url))
const 读源 = (...路径段: string[]) => readFileSync(resolve(本目录, '..', ...路径段), 'utf8')
const 聊天仓库源码 = 读源('stores/聊天.ts')
const 聊天页面源码 = 读源('views/聊天页面.vue')
const 提示带源码 = 读源('components/提示带.vue')

const WeiDu = fanYi.zhanJi.haoGanDuWeiDu

function wuWei(
  fuGai: Partial<Record<'xinRen' | 'qinMi' | 'quWei' | 'guanHuai', number>> = {},
) {
  return [
    { mingCheng: WeiDu.xinRenBianHua, shuZhi: fuGai.xinRen ?? 0 },
    { mingCheng: WeiDu.qinMiBianHua, shuZhi: fuGai.qinMi ?? 0 },
    { mingCheng: WeiDu.quWeiBianHua, shuZhi: fuGai.quWei ?? 0 },
    { mingCheng: WeiDu.guanHuaiBianHua, shuZhi: fuGai.guanHuai ?? 0 },
  ]
}

function zengLiangShiJian(shiJianId: string, fuGai: Record<string, number | string> = {}) {
  return {
    shi_jian_id: shiJianId,
    jiao_se_id: 'j-1',
    xin_ren_du_bian_hua: (fuGai.xin_ren_du_bian_hua as number) ?? 0,
    qin_mi_du_bian_hua: (fuGai.qin_mi_du_bian_hua as number) ?? 0,
    qu_wei_du_bian_hua: (fuGai.qu_wei_du_bian_hua as number) ?? 0,
    guan_huai_du_bian_hua: (fuGai.guan_huai_du_bian_hua as number) ?? 0,
    zong_fen_bian_hua: (fuGai.zong_fen_bian_hua as number) ?? 0,
    ...(fuGai.jiao_se_id ? { jiao_se_id: fuGai.jiao_se_id } : {}),
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  vi.clearAllMocks()
  vi.mocked(huoQuXiaoXi).mockResolvedValue({ lie_biao: [], zong_shu: 0 } as never)
  vi.mocked(huoQuJiaoSeXiangQing).mockResolvedValue({
    jiao_se: null,
    dang_an_zhuang_tai: null,
  } as never)
  vi.mocked(huoQuHaoGanDuLeiJiBianHua).mockResolvedValue({
    lun_ci_shu: 0,
    xin_ren_du_bian_hua: 0,
    qin_mi_du_bian_hua: 0,
    qu_wei_du_bian_hua: 0,
    guan_huai_du_bian_hua: 0,
    zong_fen_bian_hua: 0,
  })
})

describe('聊天好感度增量只读接收', () => {
  it('会话加载后四维变化标签即刻可见且全部为0', async () => {
    const 仓库 = 使用聊天仓库()
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual([])
    await 仓库.jiaZaiXiaoXi('j-1')
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei())
    expect(仓库.haoGanDuZengLiangBiaoQian).toHaveLength(4)
    expect(仓库.haoGanDuZengLiangBiaoQian.every((xiang) => xiang.shuZhi === 0)).toBe(true)
  })

  it('合法事件只改变对应维度，其余维度保持0，总分变化不展示', async () => {
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.jieShouHaoGanDuZengLiang(
      zengLiangShiJian('e-1', { qin_mi_du_bian_hua: 2, zong_fen_bian_hua: 3 }),
    )
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei({ qinMi: 2 }))
    expect(仓库.haoGanDuZengLiangBiaoQian).toHaveLength(4)
    expect(仓库.haoGanDuZengLiangBiaoQian.some((xiang) => xiang.mingCheng === WeiDu.zongFenBianHua)).toBe(false)
    expect(仓库.haoGanDuZengLiangBiaoQian[0]).toEqual({
      mingCheng: WeiDu.xinRenBianHua,
      shuZhi: 0,
    })
    expect(仓库.haoGanDuZengLiangBiaoQian[2]).toEqual({ mingCheng: WeiDu.quWeiBianHua, shuZhi: 0 })
  })

  it('同一事件ID重复投递不重复累加展示', async () => {
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    const shiJian = zengLiangShiJian('e-tong', { qin_mi_du_bian_hua: 2, zong_fen_bian_hua: 2 })
    仓库.jieShouHaoGanDuZengLiang(shiJian)
    仓库.jieShouHaoGanDuZengLiang(shiJian)
    仓库.jieShouHaoGanDuZengLiang({ ...shiJian })
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei({ qinMi: 2 }))
  })

  it('连续delta只显示净变化', async () => {
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.jieShouHaoGanDuZengLiang(
      zengLiangShiJian('e-a', {
        xin_ren_du_bian_hua: 2,
        qin_mi_du_bian_hua: 3,
        zong_fen_bian_hua: 5,
      }),
    )
    仓库.jieShouHaoGanDuZengLiang(
      zengLiangShiJian('e-b', {
        xin_ren_du_bian_hua: -1,
        qin_mi_du_bian_hua: -1,
        zong_fen_bian_hua: -2,
      }),
    )
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei({ xinRen: 1, qinMi: 2 }))
  })

  it('非当前会话、畸形或越权负载一律忽略', async () => {
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.jieShouHaoGanDuZengLiang(
      zengLiangShiJian('e-ta', { zong_fen_bian_hua: 9, jiao_se_id: 'j-2' } as never),
    )
    仓库.jieShouHaoGanDuZengLiang(null)
    仓库.jieShouHaoGanDuZengLiang('x')
    仓库.jieShouHaoGanDuZengLiang({ jiao_se_id: 'j-1', zong_fen_bian_hua: 5 })
    仓库.jieShouHaoGanDuZengLiang({ ...zengLiangShiJian('e-xiao', { zong_fen_bian_hua: 1.5 }) })
    仓库.jieShouHaoGanDuZengLiang({
      ...zengLiangShiJian('e-lei', { zong_fen_bian_hua: 1 }),
      zong_fen: 800,
      shi_fou_zha_xing: true,
      li_you: '内部理由',
      hu_dong_ci_shu: 66,
    })
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei())
  })

  it('全零事件可被接收且幂等，四维保持0', async () => {
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.jieShouHaoGanDuZengLiang(zengLiangShiJian('e-ling'))
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei())
    仓库.jieShouHaoGanDuZengLiang(zengLiangShiJian('e-ling'))
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei())
    仓库.jieShouHaoGanDuZengLiang(zengLiangShiJian('e-hou', { qin_mi_du_bian_hua: 1 }))
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei({ qinMi: 1 }))
  })

  it('重新载入会话时从数据库恢复从开始到现在的累计变化', async () => {
    vi.mocked(huoQuHaoGanDuLeiJiBianHua).mockResolvedValueOnce({
      lun_ci_shu: 9,
      xin_ren_du_bian_hua: 12,
      qin_mi_du_bian_hua: 8,
      qu_wei_du_bian_hua: 6,
      guan_huai_du_bian_hua: 4,
      zong_fen_bian_hua: 30,
    })
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    expect(huoQuHaoGanDuLeiJiBianHua).toHaveBeenCalledWith('j-1')
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(
      wuWei({ xinRen: 12, qinMi: 8, quWei: 6, guanHuai: 4 }),
    )
  })

  it('发送新消息不再清空累计变化，断线重进前后数值连续', async () => {
    vi.mocked(faSongXiaoXiApi).mockResolvedValue({
      xiaoXi: { id: 's-1', hui_hua_id: 'j-1', lei_xing: 'wenben', nei_rong: 'hi' },
    } as never)
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.jieShouHaoGanDuZengLiang(zengLiangShiJian('e-1', { zong_fen_bian_hua: 2 }))
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei())
    await 仓库.faSongXiaoXi('新一轮')
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei())
  })

  it('累计变化接口失败不影响聊天首屏，本轮仍可从实时事件继续累计', async () => {
    vi.mocked(huoQuHaoGanDuLeiJiBianHua).mockRejectedValueOnce(new Error('网络失败'))
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    expect(仓库.jiaZaiShiBai).toBe(false)
    仓库.jieShouHaoGanDuZengLiang(zengLiangShiJian('e-fail', { qin_mi_du_bian_hua: 1 }))
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei({ qinMi: 1 }))
  })

  it('切换会话与清空状态都会复位增量展示且不残留上一会话数值', async () => {
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.jieShouHaoGanDuZengLiang(
      zengLiangShiJian('e-1', { zong_fen_bian_hua: 2, qin_mi_du_bian_hua: 4 }),
    )
    await 仓库.jiaZaiXiaoXi('j-2')
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei())
    expect(仓库.haoGanDuZengLiangBiaoQian.some((xiang) => xiang.shuZhi !== 0)).toBe(false)
    仓库.jieShouHaoGanDuZengLiang(zengLiangShiJian('e-2', { zong_fen_bian_hua: 1 }))
    仓库.qingKongZhuangTai()
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual([])
  })

  it('socket订阅好感度增量事件且客户端提交路径不存在', () => {
    expect(聊天仓库源码).toContain("xieYiLianJie.on('好感度增量'")
    expect(聊天仓库源码).toContain('jieShouHaoGanDuZengLiang')
    expect(聊天仓库源码).not.toContain('faBuHaoGanDu')
  })
})

describe('AI声明行增量标签展示', () => {
  function guaZai(zengLiang?: { mingCheng: string; shuZhi: number }[]) {
    return mount(提示带, { props: { zengLiang } })
  }

  it('增量标签与AI声明同一行内展示且正负分色', () => {
    const 包 = guaZai([
      { mingCheng: WeiDu.qinMiBianHua, shuZhi: 2 },
      { mingCheng: WeiDu.guanHuaiBianHua, shuZhi: -1 },
    ])
    const rongQi = 包.find('.tishi-dai')
    expect(rongQi.exists()).toBe(true)
    const shengMing = 包.find('.tishi-dai-shengming')
    const zengLiangQu = 包.find('.tishi-dai-zengliang')
    expect(shengMing.exists()).toBe(true)
    expect(zengLiangQu.exists()).toBe(true)
    expect(shengMing.element.parentElement).toBe(rongQi.element)
    expect(zengLiangQu.element.parentElement).toBe(rongQi.element)
    expect(shengMing.text()).toContain(huoQuFanYi('tongYong', 'aiTiShiTiao'))
    const xiangMu = 包.findAll('.tishi-dai-zengliang-xiang')
    expect(xiangMu).toHaveLength(2)
    expect(xiangMu[0].text()).toBe(`${WeiDu.qinMiBianHua} +2`)
    expect(xiangMu[1].text()).toBe(`${WeiDu.guanHuaiBianHua} -1`)
    expect(xiangMu[0].classes()).toContain('zheng')
    expect(xiangMu[1].classes()).toContain('fu')
    包.unmount()
  })

  it('四维变化全0时渲染 +0 且使用中性色，正负仍分色', () => {
    const 包 = guaZai(wuWei())
    const xiangMu = 包.findAll('.tishi-dai-zengliang-xiang')
    expect(xiangMu).toHaveLength(4)
    expect(xiangMu.map((xiang) => xiang.text())).toEqual([
      `${WeiDu.xinRenBianHua} +0`,
      `${WeiDu.qinMiBianHua} +0`,
      `${WeiDu.quWeiBianHua} +0`,
      `${WeiDu.guanHuaiBianHua} +0`,
    ])
    for (const xiang of xiangMu) {
      expect(xiang.classes()).toContain('ling')
      expect(xiang.classes()).not.toContain('zheng')
      expect(xiang.classes()).not.toContain('fu')
    }
    包.unmount()
  })

  it('0值中性class无动画且红色负值仍带fu', () => {
    const 包 = guaZai([
      { mingCheng: WeiDu.xinRenBianHua, shuZhi: 0 },
      { mingCheng: WeiDu.quWeiBianHua, shuZhi: -3 },
    ])
    const xiangMu = 包.findAll('.tishi-dai-zengliang-xiang')
    expect(xiangMu[0].text()).toBe(`${WeiDu.xinRenBianHua} +0`)
    expect(xiangMu[0].classes()).toContain('ling')
    expect(xiangMu[1].text()).toBe(`${WeiDu.quWeiBianHua} -3`)
    expect(xiangMu[1].classes()).toContain('fu')
    expect(提示带源码).toContain('.tishi-dai-zengliang-xiang.ling')
    expect(提示带源码).toMatch(/\.tishi-dai-zengliang-xiang\.ling\s*\{[^}]*animation:\s*none/)
    包.unmount()
  })

  it('无增量时不渲染标签区域，不破坏既有军师页面用法', () => {
    const 包 = guaZai()
    expect(包.find('.tishi-dai-zengliang').exists()).toBe(false)
    expect(包.find('.tishi-dai-shengming').text()).toContain(huoQuFanYi('tongYong', 'aiTiShiTiao'))
    包.unmount()
  })

  it('标签不换行断行、动画克制并尊重reduced-motion', () => {
    expect(提示带源码).toContain('white-space: nowrap')
    expect(提示带源码).toContain('@media (prefers-reduced-motion: reduce)')
    expect(提示带源码).toMatch(/animation:[^;]*;/)
  })

  it('聊天页面把仓库净变化标签传入提示带', () => {
    expect(聊天页面源码).toContain(':zeng-liang=')
  })
})

describe('好感度增量监听注册', () => {
  function zhuCeMocks(keGuanLiZhiDu: boolean) {
    const jianTing = new Map<string, (shuJu: unknown) => void>()
    vi.resetModules()
    vi.doMock('socket.io-client', () => ({
      io: vi.fn(() => ({
        on: vi.fn((shiJian: string, huiDiao: (shuJu: unknown) => void) => {
          jianTing.set(shiJian, huiDiao)
        }),
        connected: false,
        emit: vi.fn(),
        disconnect: vi.fn(),
        removeAllListeners: vi.fn(),
      })),
    }))
    vi.doMock('@/stores/用户', () => ({
      使用用户仓库: () => ({ keGuanLiZhiDu, nengLieBiao: [] }),
    }))
    return jianTing
  }

  it('普通玩家（非管理员）建立socket后监听已注册且能收到增量', async () => {
    const jianTing = zhuCeMocks(false)
    const { 使用聊天仓库: cangKu } = await import('@/stores/聊天')
    setActivePinia(createPinia())
    const 仓库 = cangKu()
    仓库.lianJieSocket('j-9')
    expect(jianTing.has('好感度增量')).toBe(true)
    await 仓库.jiaZaiXiaoXi('j-9')
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei())
    jianTing.get('好感度增量')!(
      zengLiangShiJian('e-wan', { qin_mi_du_bian_hua: 2, jiao_se_id: 'j-9' }),
    )
    expect(仓库.haoGanDuZengLiangBiaoQian).toEqual(wuWei({ qinMi: 2 }))
  })

  it('管理员监控订阅保持门槛：非管理员不注册管理员事件', async () => {
    const jianTing = zhuCeMocks(false)
    const { 使用聊天仓库: cangKu } = await import('@/stores/聊天')
    setActivePinia(createPinia())
    const 仓库 = cangKu()
    仓库.lianJieSocket('j-9')
    expect(jianTing.has('管理员_构建过程')).toBe(false)
    expect(jianTing.has('好感度增量')).toBe(true)
  })
})

describe('socket游戏事件角色过滤', () => {
  function zhuCeYouXiMocks() {
    const jianTing = new Map<string, (shuJu: unknown) => void>()
    vi.resetModules()
    vi.doMock('socket.io-client', () => ({
      io: vi.fn(() => ({
        on: vi.fn((shiJian: string, huiDiao: (shuJu: unknown) => void) => {
          jianTing.set(shiJian, huiDiao)
        }),
        connected: false,
        emit: vi.fn(),
        disconnect: vi.fn(),
        removeAllListeners: vi.fn(),
      })),
    }))
    vi.doMock('@/stores/用户', () => ({
      使用用户仓库: () => ({ keGuanLiZhiDu: false, nengLieBiao: [] }),
    }))
    return { jianTing }
  }

  function youXiShiJian(fuGai: Record<string, unknown> = {}) {
    return {
      lei_xing: 'jie_shu',
      xiao_xi: '本局结束',
      ke_ji_xu_liao_tian: true,
      ...fuGai,
    }
  }

  it('角色ID匹配当前会话才处理游戏事件', async () => {
    const { jianTing } = zhuCeYouXiMocks()
    const { 使用聊天仓库: cangKu } = await import('@/stores/聊天')
    setActivePinia(createPinia())
    const 仓库 = cangKu()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.lianJieSocket('j-1')
    expect(jianTing.has('游戏事件')).toBe(true)
    jianTing.get('游戏事件')!(youXiShiJian({ 角色ID: 'j-1' }))
    expect(仓库.youXiYiJieShu).toBe(true)
    expect(仓库.keJiXuLiaoTian).toBe(true)
    expect(仓库.quanJuJieSuan?.jie_guo_lei_xing).toBe('jie_shu')
    expect(仓库.xiaoXiLieBiao.some((xiaoXi) => xiaoXi.lei_xing === 'xitong')).toBe(true)
  })

  it('角色ID不匹配当前会话不串号：只走全局结算，不写本会话', async () => {
    const { jianTing } = zhuCeYouXiMocks()
    const { 使用聊天仓库: cangKu } = await import('@/stores/聊天')
    setActivePinia(createPinia())
    const 仓库 = cangKu()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.lianJieSocket('j-1')
    jianTing.get('游戏事件')!(youXiShiJian({ 角色ID: 'j-2' }))
    expect(仓库.youXiYiJieShu).toBe(false)
    expect(仓库.keJiXuLiaoTian).toBe(false)
    expect(仓库.quanJuJieSuan?.角色ID).toBe('j-2')
    expect(仓库.xiaoXiLieBiao).toHaveLength(0)
  })

  it('旧消息无角色ID保持兼容放行', async () => {
    const { jianTing } = zhuCeYouXiMocks()
    const { 使用聊天仓库: cangKu } = await import('@/stores/聊天')
    setActivePinia(createPinia())
    const 仓库 = cangKu()
    await 仓库.jiaZaiXiaoXi('j-1')
    仓库.lianJieSocket('j-1')
    jianTing.get('游戏事件')!(youXiShiJian())
    expect(仓库.youXiYiJieShu).toBe(true)
    expect(仓库.keJiXuLiaoTian).toBe(true)
    expect(仓库.quanJuJieSuan?.wen_an).toBe('本局结束')
  })
})

describe('AI消息发送失败增量重拉', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(huoQuXiaoXi).mockResolvedValue({ lie_biao: [], zong_shu: 0 } as never)
    vi.mocked(huoQuJiaoSeXiangQing).mockResolvedValue({
      jiao_se: null,
      dang_an_zhuang_tai: null,
    } as never)
    vi.mocked(huoQuHaoGanDuLeiJiBianHua).mockResolvedValue({
      lun_ci_shu: 0,
      xin_ren_du_bian_hua: 0,
      qin_mi_du_bian_hua: 0,
      qu_wei_du_bian_hua: 0,
      guan_huai_du_bian_hua: 0,
      zong_fen_bian_hua: 0,
    })
  })

  function xiaoXi(id: string, neiRong: string, fuGai: Record<string, unknown> = {}) {
    return {
      id,
      hui_hua_id: 'j-1',
      fa_song_zhe_id: 'j-1',
      fa_song_zhe_lei_xing: 'jiaose',
      nei_rong: neiRong,
      lei_xing: 'wenben',
      shi_jian_chuo: 1000 + Number(id.replace(/\D/g, '') || 0),
      yi_du: true,
      ...fuGai,
    }
  }

  it('发送失败后重拉最新一页，幂等合并不重复', async () => {
    vi.mocked(huoQuXiaoXi).mockResolvedValueOnce({ lie_biao: [], zong_shu: 0 } as never)
    vi.mocked(faSongXiaoXiApi).mockRejectedValueOnce(new Error('请求超时'))
    vi.mocked(huoQuXiaoXi).mockResolvedValueOnce({
      lie_biao: [xiaoXi('a-1', 'AI回复一'), xiaoXi('a-2', 'AI回复二')],
      zong_shu: 2,
    } as never)
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    await 仓库.faSongXiaoXi('你好')
    await Promise.resolve()
    await Promise.resolve()
    expect(huoQuXiaoXi).toHaveBeenCalledTimes(2)
    const zuiHouYiCi = vi.mocked(huoQuXiaoXi).mock.calls[1]
    expect(zuiHouYiCi[0]).toBe('j-1')
    expect(zuiHouYiCi[1]).toBe(1)
    expect(zuiHouYiCi[2]).toBe(20)
    expect(zuiHouYiCi[3]).toBeUndefined()
    expect(仓库.xiaoXiLieBiao.filter((xiaoXi) => xiaoXi.id === 'a-1')).toHaveLength(1)
    expect(仓库.xiaoXiLieBiao.filter((xiaoXi) => xiaoXi.nei_rong === '你好')).toHaveLength(1)
    expect(仓库.xiaoXiLieBiao.filter((xiaoXi) => xiaoXi.id === 'a-2')).toHaveLength(1)
    void 仓库.jiaZaiXiaoXi('j-1')
    expect(仓库.xiaoXiLieBiao.some((xiaoXi) => xiaoXi.id === 'a-1')).toBe(false)
  })

  it('短时间多次失败只重拉一次，避免重复请求风暴', async () => {
    vi.mocked(huoQuXiaoXi).mockResolvedValue({ lie_biao: [], zong_shu: 0 } as never)
    vi.mocked(faSongXiaoXiApi).mockRejectedValue(new Error('请求超时'))
    const 仓库 = 使用聊天仓库()
    await 仓库.jiaZaiXiaoXi('j-1')
    await 仓库.faSongXiaoXi('第一条')
    const 重拉前调用数 = vi.mocked(huoQuXiaoXi).mock.calls.length
    expect(重拉前调用数).toBe(2)
    await 仓库.faSongXiaoXi('第二条')
    await Promise.resolve()
    await Promise.resolve()
    expect(huoQuXiaoXi).toHaveBeenCalledTimes(重拉前调用数)
  })
})
