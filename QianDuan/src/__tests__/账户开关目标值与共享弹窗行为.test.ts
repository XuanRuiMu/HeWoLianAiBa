import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import type { 用户 } from '@/types/类型定义'
import { huoQuFanYi } from '@/config/翻译表'

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'zhangHaoAnQuan', hash: '', params: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  onBeforeRouteLeave: () => undefined,
  createWebHistory: () => ({}),
  createRouter: () => ({
    beforeEach: vi.fn(),
    onError: vi.fn(),
    push: vi.fn(async () => {}),
    replace: vi.fn(async () => {}),
  }),
  RouterLink: { name: 'RouterLink', render: () => null },
}))

vi.mock('@/api/认证', () => ({
  dengLu: vi.fn(),
  zhuCe: vi.fn(),
  huoQuYongHuXinXi: vi.fn(),
  zhuXiaoZhangHao: vi.fn(async () => undefined),
  gengGaiYongHuMing: vi.fn(),
  gengGaiMiMa: vi.fn(),
  gengGaiMoRenXingBie: vi.fn(async () => ({ mo_ren_xing_bie: null })),
  gengGaiMoRenDuiXiangXingBie: vi.fn(async () => ({ mu_biao_xing_bie: null })),
  faSongMa: vi.fn(),
  YanZhengMaYongTu: { chongZhiMiMa: 'chongZhiMiMa' },
}))

vi.mock('@/api/资料', () => ({
  baoCunQianMing: vi.fn(),
  shangChuanTouXiang: vi.fn(),
  huoQuFengJinZhuangTai: vi.fn(async () => null),
  tiJiaoShenSu: vi.fn(),
  KeJianXingLieBiao: ['suo_you_ren', 'jin_hao_you', 'jin_bu_fen_ren'],
  shiHeFaKeJianXing: () => false,
}))

vi.mock('@/api/社交', async (yuanShi) => {
  const 原模块 = await (yuanShi as () => Promise<Record<string, unknown>>)()
  return {
    ...原模块,
    huoQuHaoYouLieBiao: vi.fn(async () => []),
    huoQuYongHuSheZhi: vi.fn(async () => ({
      gong_kai_zhang_hao: true,
      gong_kai_shou_ji_hao: false,
      gong_kai_you_xiang: false,
    })),
    baoCunYinSiSheZhi: vi.fn(async () => undefined),
  }
})

vi.mock('@/router/预取', () => ({ quYuQuJiaoJie: () => null }))

import 账号与安全页 from '@/views/账号与安全.vue'
import FuCengDuiHuaKuang from '@/components/浮层对话框.vue'
import QueRenDuiHuaKuang from '@/components/确认对话框.vue'
import { baoCunYinSiSheZhi } from '@/api/社交'
import { zhuXiaoZhangHao } from '@/api/认证'
import { 使用用户仓库 } from '@/stores/用户'

function 建账号(): 用户 {
  return {
    id: 'u-1',
    shou_ji_hao: '13800000000',
    yong_hu_ming: 'ceshi',
    ni_cheng: '测试用户',
    mu_bao_xing_bie: null,
    mo_ren_xing_bie: null,
    mu_biao_xing_bie: null,
    xing_ge_xuan_ze: null,
    ren_she_biao_qian: null,
    yun_xu_zha_nan_zha_nv: false,
    tou_xiang: null,
    sheng_ri: null,
    qian_ming: null,
    jiao_se: null,
    neng_li: [],
    huo_yue_ren_she_id: null,
    hai_wang_fen_shu: 0,
    chuang_jian_shi_jian: '',
    geng_xin_shi_jian: '',
  } as unknown as 用户
}

async function 挂载账号页() {
  localStorage.clear()
  const pinia = createPinia()
  setActivePinia(pinia)
  const 用户仓库 = 使用用户仓库()
  用户仓库.dangQianYongHu = 建账号()
  const 包 = mount(账号与安全页, {
    global: {
      plugins: [pinia],
      stubs: {
        LiaoTianBeiJingSheZhi: true,
        QiPaoXuanZeQi: true,
        LiaoTianYuYan: true,
        RenJiYanZheng: true,
      },
    },
  })
  await flushPromises()
  return 包
}

function 找开关(包: Awaited<ReturnType<typeof 挂载账号页>>, 标签: string) {
  const 元素 = 包
    .findAll('[role="switch"]')
    .find((项) => 项.attributes('aria-label') === 标签)
  if (!元素) throw new Error('找不到开关：' + 标签)
  return 元素
}

describe('需求11：注销共享确认框的行为', () => {
  it('点注销行后共享确认框收到标题/确认文案/操作中，且取消与确认都接回页面', async () => {
    const 包 = await 挂载账号页()
    await 包.get('.zhu-xiao-an-niu').trigger('click')

    const 弹窗 = 包.findComponent(QueRenDuiHuaKuang)
    expect(弹窗.props()).toMatchObject({
      xianShi: true,
      biaoTi: huoQuFanYi('renZheng', 'zhuXiaoQueRen'),
      miaoShu: huoQuFanYi('renZheng', 'zhuXiaoMiaoShu'),
      queRenWenAn: huoQuFanYi('renZheng', 'queRen'),
      quXiaoWenAn: huoQuFanYi('renZheng', 'quXiao'),
      caoZuoZhong: false,
    })

    弹窗.vm.$emit('qu-xiao')
    await nextTick()
    expect(弹窗.props('xianShi')).toBe(false)

    await 包.get('.zhu-xiao-an-niu').trigger('click')
    弹窗.vm.$emit('que-ren')
    await flushPromises()
    expect(vi.mocked(zhuXiaoZhangHao)).toHaveBeenCalledTimes(1)
    包.unmount()
  })
})

describe('浮层对话框：键盘与焦点行为', () => {
  let 归还焦点到: HTMLButtonElement

  function 挂载浮层(caoZuoZhong?: boolean) {
    归还焦点到 = document.createElement('button')
    document.body.appendChild(归还焦点到)
    归还焦点到.focus()
    const 包 = mount(FuCengDuiHuaKuang, {
      props: { xianShi: true, biaoTi: '确认标题', miaoShu: '说明文字' },
      slots: {
        default: '<input id="nei-shu-ru" />',
        jiaoBu: '<button id="jiao-bu-1">一</button><button id="jiao-bu-2">二</button>',
      },
      attachTo: document.body,
    })
    void caoZuoZhong
    return 包
  }

  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('Esc 关闭、Tab 在框内循环、关闭后焦点归还触发元素', async () => {
    const 包 = 挂载浮层()
    await nextTick()
    const 框 = document.querySelector('.fu-ceng-kuang') as HTMLElement
    expect(document.activeElement).toBe(框)

    const 可聚焦 = Array.from(
      框.querySelectorAll<HTMLElement>('button, input'),
    )
    expect(可聚焦).toHaveLength(4)

    可聚焦[3].focus()
    框.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    expect(document.activeElement).toBe(可聚焦[0])

    可聚焦[0].focus()
    框.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
    expect(document.activeElement).toBe(可聚焦[3])

    框.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(包.emitted('guan-bi')).toHaveLength(1)

    await vi.waitFor(() => expect(框.style.opacity).toBe('1'), { timeout: 2500 })
    await 包.setProps({ xianShi: false })
    await vi.waitFor(
      () => {
        expect(document.querySelector('.fu-ceng-kuang')).toBeNull()
        expect(document.activeElement).toBe(归还焦点到)
        expect(document.body.style.overflow).toBe('')
      },
      { timeout: 2500 },
    )
    包.unmount()
  })

  it('操作中禁止点遮罩关闭，空闲时点遮罩取消', async () => {
    const 忙 = mount(QueRenDuiHuaKuang, {
      props: {
        xianShi: true,
        biaoTi: '确认',
        miaoShu: '说明',
        queRenWenAn: '确认',
        quXiaoWenAn: '取消',
        caoZuoZhong: true,
      },
      attachTo: document.body,
    })
    await nextTick()
    await (document.querySelector('.fu-ceng-zhe-zhao') as HTMLElement).click()
    expect(忙.emitted('qu-xiao')).toBeUndefined()
    expect(忙.findAll('button').every((按) => 按.attributes('disabled') !== undefined)).toBe(true)
    忙.unmount()

    const 闲 = mount(QueRenDuiHuaKuang, {
      props: {
        xianShi: true,
        biaoTi: '确认',
        miaoShu: '说明',
        queRenWenAn: '确认',
        quXiaoWenAn: '取消',
      },
      attachTo: document.body,
    })
    await nextTick()
    await (document.querySelector('.fu-ceng-zhe-zhao') as HTMLElement).click()
    expect(闲.emitted('qu-xiao')).toHaveLength(1)
    闲.unmount()
  })
})

describe('需求17：隐私开关按回传的目标值写入并串行化', () => {
  beforeEach(() => {
    vi.mocked(baoCunYinSiSheZhi).mockReset()
    vi.mocked(baoCunYinSiSheZhi).mockImplementation(async () => undefined)
  })

  it('连点两次按目标值 true→false 顺序发请求，前一条未完成时后一条排队', async () => {
    const 待解: Array<() => void> = []
    vi.mocked(baoCunYinSiSheZhi).mockImplementation(
      () => new Promise<void>((jieShu) => { 待解.push(jieShu) }),
    )

    const 包 = await 挂载账号页()
    const 公开账号开关 = 找开关(包, huoQuFanYi('sheZhi', 'gongKaiZhangHao'))
    expect(公开账号开关.attributes('aria-checked')).toBe('true')

    await 公开账号开关.trigger('click')
    await nextTick()
    expect(vi.mocked(baoCunYinSiSheZhi)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(baoCunYinSiSheZhi)).toHaveBeenLastCalledWith({ gongKaiZhangHao: false })

    await 公开账号开关.trigger('click')
    await nextTick()
    expect(vi.mocked(baoCunYinSiSheZhi)).toHaveBeenCalledTimes(1)

    待解.shift()?.()
    await flushPromises()
    expect(vi.mocked(baoCunYinSiSheZhi)).toHaveBeenCalledTimes(2)
    expect(vi.mocked(baoCunYinSiSheZhi).mock.calls).toEqual([
      [{ gongKaiZhangHao: false }],
      [{ gongKaiZhangHao: true }],
    ])
    包.unmount()
  })
})
