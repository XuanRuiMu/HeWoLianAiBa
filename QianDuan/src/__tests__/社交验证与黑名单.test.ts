import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import type { 用户 } from '@/types/类型定义'

const 路由桩 = vi.hoisted(() => ({
  push: vi.fn(async () => undefined),
  replace: vi.fn(async () => undefined),
  back: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'haoYou', hash: '', params: {} }),
  useRouter: () => 路由桩,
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
  huoQuMingPian: vi.fn(),
  KeJianXingLieBiao: ['gong_kai', 'jin_hao_you', 'jin_bu_fen_ren'],
  shiHeFaKeJianXing: () => false,
}))

vi.mock('@/api/社交', async (yuanShi) => {
  const 原 = await (yuanShi as () => Promise<Record<string, unknown>>)()
  return {
    ...原,
    souSuoHaoYou: vi.fn(async () => []),
    faSongHaoYouShenQing: vi.fn(async () => ({ jie_guo: 'yi_fa_song' })),
    huoQuShouDaoShenQing: vi.fn(async () => []),
    huoQuFaChuShenQing: vi.fn(async () => []),
    jieShouHaoYouShenQing: vi.fn(async () => undefined),
    juJueHaoYouShenQing: vi.fn(async () => undefined),
    huoQuHaoYouLieBiao: vi.fn(async () => []),
    shanChuHaoYou: vi.fn(async () => undefined),
    huoQuHeiMingDan: vi.fn(async () => []),
    laHeiYongHu: vi.fn(async () => ({ jie_chu_hao_you: false })),
    yiChuHeiMingDan: vi.fn(async () => undefined),
    juBaoYongHu: vi.fn(async () => ({ ju_bao_id: 'jb-1' })),
    huoQuYongHuSheZhi: vi.fn(async () => ({
      uid: '11111111-1111-4111-8111-111111111111',
      shou_ji_hao: '13800000000',
      tou_xiang: null,
      qian_ming: null,
      qian_ming_ke_jian_xing: 'gong_kai',
      qian_ming_bai_ming_dan: [],
      liao_tian_bei_jing: 'moRen',
      gong_kai_zhang_hao: true,
      gong_kai_shou_ji_hao: false,
      gong_kai_you_xiang: false,
      bang_ding_you_xiang: '',
      ke_bei_sou_suo: true,
      jia_hao_you_fang_shi: 'yan_zheng_xiao_xi',
      yan_zheng_wen_ti: '',
      yan_zheng_da_an: '',
      gong_kai_bian_hao: 'YHAAAAAAAAAAAAAAAA',
    })),
    baoCunYinSiSheZhi: vi.fn(async () => undefined),
  }
})

vi.mock('@/router/预取', () => ({ quYuQuJiaoJie: () => null }))

vi.mock('@/composables/use页面就绪', () => ({
  use页面就绪: () => ({ 首屏就绪: async () => undefined }),
}))

vi.mock('@/composables/use好友概览', () => ({
  geShiHuaHaoYouShiJian: () => '',
  use好友概览: () => ({
    huoQuZuiJin: () => null,
    huoQuHuoYueTai: () => '离线',
    huoQuHuoYueWenZi: () => '',
    jiaZai: async () => undefined,
    qingKong: () => undefined,
  }),
}))

vi.mock('@/components/浮层对话框.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'FuCengDuiHuaKuang',
      props: { xianShi: Boolean, biaoTi: String, miaoShu: String },
      emits: ['guan-bi'],
      setup(props, { slots }) {
        return () => {
          if (!props.xianShi) return null
          return h('div', { class: 'fu-ceng-stub' }, [
            h('h3', { class: 'fu-ceng-stub-biaoti' }, props.biaoTi || ''),
            slots.default ? slots.default() : null,
            slots.jiaoBu ? slots.jiaoBu() : null,
          ])
        }
      },
    }),
  }
})

import 好友列表页 from '@/views/好友列表.vue'
import 账号与安全页 from '@/views/账号与安全.vue'
import 用户资料卡 from '@/components/用户资料卡.vue'
import {
  baoCunYinSiSheZhi,
  faSongHaoYouShenQing,
  huoQuFaChuShenQing,
  huoQuHaoYouLieBiao,
  huoQuHeiMingDan,
  huoQuShouDaoShenQing,
  huoQuYongHuSheZhi,
  juBaoYongHu,
  laHeiYongHu,
  souSuoHaoYou,
  yiChuHeiMingDan,
} from '@/api/社交'
import { baoCunQianMing, huoQuMingPian } from '@/api/资料'
import { 使用用户仓库 } from '@/stores/用户'

const 对方ID = '22222222-2222-4222-8222-222222222222'

function 建账号(): 用户 {
  return {
    id: '11111111-1111-4111-8111-111111111111',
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

function 建Pinia(): ReturnType<typeof createPinia> {
  const pinia = createPinia()
  setActivePinia(pinia)
  return pinia
}

async function 挂载好友列表() {
  const pinia = 建Pinia()
  const 包 = mount(好友列表页, {
    global: {
      plugins: [pinia],
      stubs: { teleport: true, YongHuZiLiaoKa: true },
    },
  })
  await flushPromises()
  return 包
}

async function 挂载账号页() {
  localStorage.clear()
  const pinia = 建Pinia()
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

function 找按钮(包: ReturnType<typeof mount>, 文案: string) {
  const 按钮 = 包.findAll('button').find((项) => 项.text().trim() === 文案)
  if (!按钮) throw new Error('找不到按钮：' + 文案)
  return 按钮
}

beforeEach(() => {
  vi.clearAllMocks()
  路由桩.push.mockClear()
  路由桩.replace.mockClear()
  路由桩.back.mockClear()
  vi.mocked(souSuoHaoYou).mockResolvedValue([])
  vi.mocked(huoQuShouDaoShenQing).mockResolvedValue([])
  vi.mocked(huoQuHeiMingDan).mockResolvedValue([])
  vi.mocked(faSongHaoYouShenQing).mockResolvedValue({ jie_guo: 'yi_fa_song' })
  vi.mocked(huoQuYongHuSheZhi).mockResolvedValue({
    uid: '11111111-1111-4111-8111-111111111111',
    shou_ji_hao: '13800000000',
    tou_xiang: null,
    qian_ming: null,
    qian_ming_ke_jian_xing: 'gong_kai',
    qian_ming_bai_ming_dan: [],
    liao_tian_bei_jing: 'moRen',
    gong_kai_zhang_hao: true,
    gong_kai_shou_ji_hao: false,
    gong_kai_you_xiang: false,
    bang_ding_you_xiang: '',
    ke_bei_sou_suo: true,
    jia_hao_you_fang_shi: 'yan_zheng_xiao_xi',
    yan_zheng_wen_ti: '',
    yan_zheng_da_an: '',
    gong_kai_bian_hao: 'YHAAAAAAAAAAAAAAAA',
  })
  vi.mocked(baoCunYinSiSheZhi).mockResolvedValue(undefined)
  vi.mocked(laHeiYongHu).mockResolvedValue({ jie_chu_hao_you: false })
  vi.mocked(yiChuHeiMingDan).mockResolvedValue(undefined)
  vi.mocked(juBaoYongHu).mockResolvedValue({ ju_bao_id: 'jb-1' })
})

describe('翻译表新增键与文案门禁', () => {
  it('新增键存在且无单省略号、您、波浪号与半角三点', () => {
    const 键们: Array<[keyof typeof import('@/config/翻译表').fanYi, string]> = [
      ['haoYou', 'yanZhengXiaoXiBiaoTi'],
      ['haoYou', 'yanZhengXiaoXiZhanWei'],
      ['haoYou', 'yanZhengXiaoXiGuoChang'],
      ['haoYou', 'wenTiYanZhengBiaoTi'],
      ['haoYou', 'yanZhengDaAnZhanWei'],
      ['haoYou', 'yanZhengDaAnCuoWuHaiKeChongShi'],
      ['haoYou', 'yanZhengDaiChongShi'],
      ['haoYou', 'chongShi'],
      ['haoYou', 'yiZhuanRenGong'],
      ['haoYou', 'yiTianJiaWeiHaoYou'],
      ['haoYou', 'laHei'],
      ['haoYou', 'yiChuLaHei'],
      ['haoYou', 'juBao'],
      ['haoYou', 'heiMingDan'],
      ['sheZhi', 'keBeiSouSuo'],
      ['sheZhi', 'jiaHaoYouFangShi'],
      ['sheZhi', 'fangShiWuXuYanZheng'],
      ['sheZhi', 'fangShiYanZhengXiaoXi'],
      ['sheZhi', 'fangShiWenTiYanZheng'],
      ['sheZhi', 'yanZhengWenTi'],
      ['sheZhi', 'yanZhengDaAn'],
      ['sheZhi', 'gongKaiBianHao'],
    ]
    for (const [类, 键] of 键们) {
      const 值 = huoQuFanYi(类, 键 as never)
      expect(typeof 值, `${类}.${键}`).toBe('string')
      expect(值.length, `${类}.${键}`).toBeGreaterThan(0)
      expect(值, `${类}.${键}`).not.toContain('...')
      expect(值, `${类}.${键}`).not.toMatch(/(?<!…)…(?!…)/)
      expect(值, `${类}.${键}`).not.toContain('您')
      expect(值, `${类}.${键}`).not.toContain('~')
    }
  })
})

describe('api/社交 新接口契约', () => {
  it('faSongHaoYouShenQing 携带验证消息/答案并返回结果码', async () => {
    vi.resetModules()
    const post = vi.fn().mockResolvedValue({ data: { cheng_gong: true, shu_ju: { cheng_gong: true, jie_guo: 'da_an_cuo_wu', sheng_yu_chong_shi_ci_shu: 1 } } })
    vi.doMock('@/api/请求', () => ({ default: { post, get: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
    const 社交 = await vi.importActual<typeof import('@/api/社交')>('@/api/社交')
    const 结果 = await 社交.faSongHaoYouShenQing(对方ID, { yanZhengDaAn: '红色' })
    expect(post).toHaveBeenCalledWith('/好友/申请', { jieShouZheId: 对方ID, yanZhengDaAn: '红色' })
    expect(结果).toEqual({ jie_guo: 'da_an_cuo_wu', sheng_yu_chong_shi_ci_shu: 1 })
  })

  it('黑名单与举报接口走对应路径', async () => {
    vi.resetModules()
    const get = vi.fn().mockResolvedValue({ data: { cheng_gong: true, shu_ju: { lie_biao: [{ id: 对方ID }] } } })
    const post = vi.fn().mockResolvedValue({ data: { cheng_gong: true, shu_ju: { jie_chu_hao_you: true } } })
    const del = vi.fn().mockResolvedValue({ data: { cheng_gong: true, shu_ju: { cheng_gong: true } } })
    vi.doMock('@/api/请求', () => ({ default: { post, get, put: vi.fn(), delete: del } }))
    const 社交 = await vi.importActual<typeof import('@/api/社交')>('@/api/社交')
    expect(await 社交.huoQuHeiMingDan()).toEqual([{ id: 对方ID }])
    expect(get).toHaveBeenCalledWith('/好友/黑名单')
    expect(await 社交.laHeiYongHu(对方ID)).toEqual({ jie_chu_hao_you: true })
    expect(post).toHaveBeenCalledWith('/好友/黑名单', { yongHuId: 对方ID })
    await 社交.yiChuHeiMingDan(对方ID)
    expect(del).toHaveBeenCalledWith(`/好友/黑名单/${对方ID}`)
    await 社交.juBaoYongHu({ beiJuBaoZheId: 对方ID, yuanYin: 'zha_pian', buChongShuoMing: '说明' })
    expect(post).toHaveBeenCalledWith('/资料/举报', { beiJuBaoZheId: 对方ID, yuanYin: 'zha_pian', buChongShuoMing: '说明' })
  })
})

describe('好友列表：搜索加好友三种验证模式与验证消息展示', () => {
  it('验证消息模式：弹窗输入 ≤50 字并提交，申请列表展示验证消息', async () => {
    vi.mocked(souSuoHaoYou).mockResolvedValue([
      { id: 对方ID, yong_hu_ming: 'duifang', ni_cheng: '对方', tou_xiang: null, qian_ming: null, shou_ji_hao: '139****0002', shi_hao_you: false, jia_hao_you_fang_shi: 'yan_zheng_xiao_xi', yan_zheng_wen_ti: '' },
    ])
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-sou-suo"]').setValue('duifang')
    await 包.get('.quan-zhan-anniu').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="tian-jia-hao-you-anniu"]').trigger('click')
    await nextTick()
    const 输入 = 包.get('[data-testid="yan-zheng-xiao-xi-shu-ru"]')
    expect(输入.attributes('maxlength')).toBe('50')
    expect(输入.attributes('placeholder')).toBe(huoQuFanYi('haoYou', 'yanZhengXiaoXiZhanWei'))
    await 输入.setValue('我是隔壁小王')
    const 弹窗 = 包.get('.fu-ceng-stub')
    const 提交 = 弹窗.findAll('button').find((项) => 项.text().trim() === huoQuFanYi('haoYou', 'faSongShenQing'))
    expect(提交).toBeTruthy()
    await 提交!.trigger('click')
    await flushPromises()
    expect(faSongHaoYouShenQing).toHaveBeenCalledWith(对方ID, { yanZhengXiaoXi: '我是隔壁小王' })
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'shenQingYiFaSong'))
  })

  it('无需验证模式：点击添加好友直接通过并刷新好友列表，搜索结果按钮变为已是好友', async () => {
    vi.mocked(souSuoHaoYou).mockResolvedValue([
      { id: 对方ID, yong_hu_ming: 'duifang', ni_cheng: '对方', tou_xiang: null, qian_ming: null, shou_ji_hao: '139****0002', shi_hao_you: false, jia_hao_you_fang_shi: 'wu_xu_yan_zheng', yan_zheng_wen_ti: '' },
    ])
    vi.mocked(faSongHaoYouShenQing).mockResolvedValue({ jie_guo: 'zi_dong_tong_guo' })
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-sou-suo"]').setValue('duifang')
    await 包.get('.quan-zhan-anniu').trigger('click')
    await flushPromises()
    const 按钮 = 包.get('[data-testid="tian-jia-hao-you-anniu"]')
    expect(按钮.text()).toBe(huoQuFanYi('haoYou', 'tianJiaHaoYou'))
    await 按钮.trigger('click')
    await flushPromises()
    expect(faSongHaoYouShenQing).toHaveBeenCalledWith(对方ID, {})
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'yiTianJiaWeiHaoYou'))
    const 新按钮 = 包.get('[data-testid="tian-jia-hao-you-anniu"]')
    expect(新按钮.text()).toBe(huoQuFanYi('haoYou', 'yiShiHaoYou'))
    expect(新按钮.attributes('disabled')).toBeDefined()
  })

  it('问题验证：展示问题，答错提示可重试 1 次，再答对提示已添加', async () => {
    vi.mocked(souSuoHaoYou).mockResolvedValue([
      { id: 对方ID, yong_hu_ming: 'duifang', ni_cheng: '对方', tou_xiang: null, qian_ming: null, shou_ji_hao: '139****0002', shi_hao_you: false, jia_hao_you_fang_shi: 'wen_ti_yan_zheng', yan_zheng_wen_ti: '我最喜欢的颜色？' },
    ])
    vi.mocked(faSongHaoYouShenQing)
      .mockResolvedValueOnce({ jie_guo: 'da_an_cuo_wu', sheng_yu_chong_shi_ci_shu: 1 })
      .mockResolvedValueOnce({ jie_guo: 'zi_dong_tong_guo' })
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-sou-suo"]').setValue('duifang')
    await 包.get('.quan-zhan-anniu').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="tian-jia-hao-you-anniu"]').trigger('click')
    await nextTick()
    expect(包.text()).toContain('我最喜欢的颜色？')
    await 包.get('[data-testid="yan-zheng-da-an-shu-ru"]').setValue('红色')
    await 找按钮(包, huoQuFanYi('haoYou', 'tiJiaoYanZheng')).trigger('click')
    await flushPromises()
    expect(faSongHaoYouShenQing).toHaveBeenLastCalledWith(对方ID, { yanZhengDaAn: '红色' })
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'yanZhengDaAnCuoWuHaiKeChongShi'))
    await 包.get('[data-testid="yan-zheng-da-an-shu-ru"]').setValue('蓝色')
    await 找按钮(包, huoQuFanYi('haoYou', 'tiJiaoYanZheng')).trigger('click')
    await flushPromises()
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'yiTianJiaWeiHaoYou'))
    const 结果按钮 = 包.get('[data-testid="tian-jia-hao-you-anniu"]')
    expect(结果按钮.text()).toBe(huoQuFanYi('haoYou', 'yiShiHaoYou'))
    expect(结果按钮.attributes('disabled')).toBeDefined()
  })

  it('发出的申请处于待重试态时展示提示与重试按钮，点击重试跳转对象资料页', async () => {
    vi.mocked(huoQuFaChuShenQing).mockResolvedValue([
      { id: 'sq-1', jie_shou_zhe_id: 对方ID, zhuang_tai: 'pending', yong_hu_ming: 'duifang', ni_cheng: '对方', tou_xiang: null, chuang_jian_shi_jian: '2026-12-22T00:00:00Z', yan_zheng_xiao_xi: '', yan_zheng_fang_shi: 'wen_ti_yan_zheng', yan_zheng_zhuang_tai: 'dai_yan_zheng' },
      { id: 'sq-2', jie_shou_zhe_id: '33333333-3333-4333-8333-333333333333', zhuang_tai: 'pending', yong_hu_ming: 'disanren', ni_cheng: '第三人', tou_xiang: null, chuang_jian_shi_jian: '2026-12-22T00:00:00Z', yan_zheng_xiao_xi: '我是小王', yan_zheng_fang_shi: 'yan_zheng_xiao_xi', yan_zheng_zhuang_tai: 'wu' },
    ])
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-xin-de-peng-you"]').trigger('click')
    await flushPromises()
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'yanZhengDaiChongShi'))
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'yiFaSongDengDai'))
    const 重试 = 包.get('[data-testid="fa-chu-chong-shi"]')
    expect(重试.text()).toBe(huoQuFanYi('haoYou', 'chongShi'))
    await 重试.trigger('click')
    expect(路由桩.push).toHaveBeenCalledWith(`/dui-xiang-xin-xi/${对方ID}`)
  })

  it('收到的申请展示验证消息与问题验证待人工标记', async () => {
    vi.mocked(huoQuShouDaoShenQing).mockResolvedValue([
      { id: 'sq-1', shen_qing_zhe_id: 对方ID, yong_hu_ming: 'duifang', ni_cheng: '对方', tou_xiang: null, chuang_jian_shi_jian: '2026-12-22T00:00:00Z', yan_zheng_xiao_xi: '我是隔壁小王', yan_zheng_fang_shi: 'yan_zheng_xiao_xi', yan_zheng_zhuang_tai: 'wu' },
      { id: 'sq-2', shen_qing_zhe_id: '33333333-3333-4333-8333-333333333333', yong_hu_ming: 'disanren', ni_cheng: '第三人', tou_xiang: null, chuang_jian_shi_jian: '2026-12-22T00:00:00Z', yan_zheng_xiao_xi: '', yan_zheng_fang_shi: 'wen_ti_yan_zheng', yan_zheng_zhuang_tai: 'dai_ren_gong' },
    ])
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-xin-de-peng-you"]').trigger('click')
    await nextTick()
    expect(包.text()).toContain('我是隔壁小王')
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'wenTiYanZhengWeiTongGuo'))
  })

  it('黑名单面板：打开时加载，解除拉黑调用接口并刷新', async () => {
    vi.mocked(huoQuHeiMingDan).mockResolvedValue([
      { id: 对方ID, yong_hu_ming: 'duifang', ni_cheng: '对方', tou_xiang: null, chuang_jian_shi_jian: '2026-12-22T00:00:00Z' },
    ])
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-hei-ming-dan-ru-kou"]').trigger('click')
    await flushPromises()
    expect(huoQuHeiMingDan).toHaveBeenCalledTimes(1)
    expect(包.text()).toContain('对方')
    await 找按钮(包, huoQuFanYi('haoYou', 'yiChuLaHei')).trigger('click')
    await flushPromises()
    expect(yiChuHeiMingDan).toHaveBeenCalledWith(对方ID)
  })
})

describe('账号与安全：可被搜索、加好友方式、验证问题与公开编号', () => {
  it('进入隐私 tab 才渲染并加载社交隐私设置，展示公开编号', async () => {
    const 包 = await 挂载账号页()
    expect(包.find('[data-testid="gong-kai-bian-hao"]').exists()).toBe(false)
    await 包.get('#biao-qian-yinSi').trigger('click')
    await flushPromises()
    expect(huoQuYongHuSheZhi).toHaveBeenCalled()
    expect(包.get('[data-testid="gong-kai-bian-hao"]').text()).toContain('YHAAAAAAAAAAAAAAAA')
  })

  it('可被搜索开关按目标值写入', async () => {
    const 包 = await 挂载账号页()
    await 包.get('#biao-qian-yinSi').trigger('click')
    await flushPromises()
    const 开关 = 包.findAll('[role="switch"]').find((项) => 项.attributes('aria-label') === huoQuFanYi('sheZhi', 'keBeiSouSuo'))
    expect(开关).toBeTruthy()
    expect(开关?.attributes('aria-checked')).toBe('true')
    await 开关?.trigger('click')
    await flushPromises()
    expect(baoCunYinSiSheZhi).toHaveBeenCalledWith({ keBeiSouSuo: false })
  })

  it('加好友方式切换与问题验证保存校验', async () => {
    const 包 = await 挂载账号页()
    await 包.get('#biao-qian-yinSi').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="fang-shi-wu_xu_yan_zheng"]').trigger('click')
    await flushPromises()
    expect(baoCunYinSiSheZhi).toHaveBeenLastCalledWith({ jiaHaoYouFangShi: 'wu_xu_yan_zheng' })
    await 包.get('[data-testid="fang-shi-wen_ti_yan_zheng"]').trigger('click')
    await nextTick()
    await 包.get('[data-testid="bao-cun-yan-zheng-wen-ti"]').trigger('click')
    await flushPromises()
    expect(包.text()).toContain(huoQuFanYi('sheZhi', 'yanZhengWenTiBiXu'))
    expect(baoCunYinSiSheZhi).toHaveBeenCalledTimes(1)
    await 包.get('[data-testid="yan-zheng-wen-ti-shu-ru"]').setValue('我最喜欢的颜色？')
    await 包.get('[data-testid="yan-zheng-da-an-shu-ru"]').setValue('蓝色')
    await 包.get('[data-testid="bao-cun-yan-zheng-wen-ti"]').trigger('click')
    await flushPromises()
    expect(baoCunYinSiSheZhi).toHaveBeenLastCalledWith({
      jiaHaoYouFangShi: 'wen_ti_yan_zheng',
      yanZhengWenTi: '我最喜欢的颜色？',
      yanZhengDaAn: '蓝色',
    })
  })

  it('签名可见性选仅部分人可见：勾选白名单好友后保存提交 bai_ming_dan', async () => {
    const 滚动描述符 = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView')
    Object.defineProperty(Element.prototype, 'scrollIntoView', { value: vi.fn(), configurable: true, writable: true })
    try {
      vi.mocked(huoQuHaoYouLieBiao).mockResolvedValue([
        { id: 对方ID, yong_hu_ming: 'duifang', ni_cheng: '对方', tou_xiang: null, qian_ming: null },
      ])
      const 包 = await 挂载账号页()
      await 包.get('#qian-ming textarea').setValue('只给好友看的签名')
      await 包.get(`#qian-ming [role="combobox"][aria-label="${huoQuFanYi('sheZhi', 'keJianXingBiaoTi')}"]`).trigger('click')
      await nextTick()
      const 选项 = Array.from(document.body.querySelectorAll('[role="option"]')).find((项) =>
        项.textContent?.includes(huoQuFanYi('sheZhi', 'keJianXingJinBuFenRen')),
      )
      expect(选项).toBeTruthy()
      ;(选项 as HTMLElement).click()
      await flushPromises()
      await 包.get('#qian-ming .bai-ming-dan-qu [role="checkbox"]').trigger('click')
      await nextTick()
      await 找按钮(包, huoQuFanYi('sheZhi', 'baoCunQianMing')).trigger('click')
      await flushPromises()
      expect(baoCunQianMing).toHaveBeenCalledWith({
        qianMing: '只给好友看的签名',
        keJianXing: 'jin_bu_fen_ren',
        bai_ming_dan: [对方ID],
      })
    } finally {
      if (滚动描述符) Object.defineProperty(Element.prototype, 'scrollIntoView', 滚动描述符)
      else delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView
    }
  })
})

describe('用户资料卡：拉黑与举报按钮', () => {
  function 建名片(覆盖: Record<string, unknown> = {}) {
    return {
      id: 对方ID,
      yong_hu_ming: 'duifang',
      ni_cheng: '对方',
      tou_xiang: null,
      qian_ming: '签名',
      shi_hao_you: true,
      shi_zi_ji: false,
      shi_la_hei: false,
      jia_hao_you_fang_shi: 'yan_zheng_xiao_xi',
      yan_zheng_wen_ti: '',
      ...覆盖,
    }
  }

  async function 挂载资料卡(覆盖: Record<string, unknown> = {}) {
    vi.mocked(huoQuMingPian).mockResolvedValue(建名片(覆盖) as never)
    const 包 = mount(用户资料卡, {
      props: { yongHuId: 对方ID },
      global: { stubs: { teleport: true } },
    })
    await flushPromises()
    return 包
  }

  it('拉黑需确认，确认后调用接口并更新为解除拉黑', async () => {
    vi.mocked(laHeiYongHu).mockResolvedValue({ jie_chu_hao_you: true })
    const 包 = await 挂载资料卡()
    await 包.get('[data-testid="la-hei-anniu"]').trigger('click')
    await nextTick()
    expect(laHeiYongHu).not.toHaveBeenCalled()
    await 找按钮(包, huoQuFanYi('haoYou', 'laHei')).trigger('click')
    await flushPromises()
    expect(laHeiYongHu).toHaveBeenCalledWith(对方ID)
    expect(包.emitted('la-hei')).toEqual([[对方ID]])
    expect(包.get('[data-testid="la-hei-anniu"]').text()).toBe(huoQuFanYi('haoYou', 'yiChuLaHei'))
  })

  it('解除拉黑直接调用接口并通知父级', async () => {
    const 包 = await 挂载资料卡({ shi_la_hei: true, shi_hao_you: false })
    await 包.get('[data-testid="la-hei-anniu"]').trigger('click')
    await flushPromises()
    expect(yiChuHeiMingDan).toHaveBeenCalledWith(对方ID)
    expect(包.emitted('yi-chu-la-hei')).toEqual([[对方ID]])
    expect(包.get('[data-testid="la-hei-anniu"]').text()).toBe(huoQuFanYi('haoYou', 'laHei'))
  })

  it('举报表单选择原因并提交，成功提示已提交', async () => {
    const 包 = await 挂载资料卡()
    await 包.get('[data-testid="ju-bao-anniu"]').trigger('click')
    await nextTick()
    await 包.get('[data-testid="ju-bao-yuan-yin-zha_pian"]').trigger('click')
    await 包.get('[data-testid="ju-bao-shuo-ming"]').setValue('借钱不还')
    await 找按钮(包, huoQuFanYi('haoYou', 'tiJiaoJuBao')).trigger('click')
    await flushPromises()
    expect(juBaoYongHu).toHaveBeenCalledWith({ beiJuBaoZheId: 对方ID, yuanYin: 'zha_pian', buChongShuoMing: '借钱不还' })
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'juBaoYiTiJiao'))
  })

  it('举报未选原因时本地拦截不发请求', async () => {
    const 包 = await 挂载资料卡()
    await 包.get('[data-testid="ju-bao-anniu"]').trigger('click')
    await nextTick()
    await 找按钮(包, huoQuFanYi('haoYou', 'tiJiaoJuBao')).trigger('click')
    await flushPromises()
    expect(juBaoYongHu).not.toHaveBeenCalled()
    expect(包.text()).toContain(huoQuFanYi('haoYou', 'qingXuanZeJuBaoYuanYin'))
  })
})
