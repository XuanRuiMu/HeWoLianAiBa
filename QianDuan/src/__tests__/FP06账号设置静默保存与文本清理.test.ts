import { beforeEach, describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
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
  zhuXiaoZhangHao: vi.fn(),
  gengGaiYongHuMing: vi.fn(),
  gengGaiMiMa: vi.fn(),
  gengGaiMoRenXingBie: vi.fn(async () => ({ mo_ren_xing_bie: 'male' })),
  gengGaiMoRenDuiXiangXingBie: vi.fn(async () => ({ mu_biao_xing_bie: 'male' })),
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

vi.mock('@/api/社交', () => ({ huoQuHaoYouLieBiao: vi.fn(async () => []) }))

vi.mock('@/router/预取', () => ({ quYuQuJiaoJie: () => null }))

import 账号与安全页 from '@/views/账号与安全.vue'
import { 使用用户仓库 } from '@/stores/用户'
import { gengGaiMoRenXingBie, gengGaiMoRenDuiXiangXingBie } from '@/api/认证'

const dangQianMuLu = __dirname

function 建账号(性别: {
  mo_ren_xing_bie: 用户['mo_ren_xing_bie']
  mu_biao_xing_bie: 用户['mu_biao_xing_bie']
}): 用户 {
  return {
    id: 'u-1',
    shou_ji_hao: '13800000000',
    yong_hu_ming: 'ceshi',
    ni_cheng: '测试用户',
    mu_biao_xing_bie: null,
    mo_ren_xing_bie: null,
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
    ...性别,
  } as unknown as 用户
}

function du(relativePath: string): string {
  return readFileSync(resolve(dangQianMuLu, relativePath), 'utf8')
}

function 翻译表源码(): string {
  return du('../config/翻译表.ts')
}

describe('FP06 账号设置：文本清理', () => {
  it('需求9：默认对象性别描述不再含"可在此修改"', () => {
    const miaoShu = huoQuFanYi('caidan', 'moRenDuiXiangMiaoShu')
    expect(miaoShu).not.toContain('可在此修改')
    expect(miaoShu).toBe('普通模式第二步将默认选中该性别')
  })

  it('需求12：搜索行与名片的冗余文本及翻译键已删除', () => {
    const 账号页 = du('../views/账号与安全.vue')
    expect(账号页).not.toContain('souSuoBiaoTi')
    expect(账号页).not.toContain('mingPianGuanMing')
    expect(账号页).not.toContain('guan-ming')
    expect(账号页).not.toContain('搜索设置</')
    expect(翻译表源码()).not.toContain("souSuoBiaoTi: '搜索设置'")
    expect(翻译表源码()).not.toContain("mingPianGuanMing: '植物园访客名片'")
  })

  it('需求12：用户名描述不再含"修改后即时生效"', () => {
    const miaoShu = huoQuFanYi('sheZhi', 'yongHuMingMiaoShu')
    expect(miaoShu).not.toContain('即时生效')
    expect(miaoShu).toBe('用户名1-30个字符')
  })

  it('需求14：签名可见性下拉外标签保留、菜单内标题与虚线入口移除', () => {
    const 账号页 = du('../views/账号与安全.vue')
    expect(账号页).toContain("<span>{{ huoQuFanYi('sheZhi', 'keJianXingBiaoTi') }}</span>")
    expect(账号页).toContain(`:aria-biao-qian="huoQuFanYi('sheZhi', 'keJianXingBiaoTi')"`)
    expect(账号页).not.toContain(`:biao-qian="huoQuFanYi('sheZhi', 'keJianXingBiaoTi')"`)
  })
})

describe('FP06 账号设置：离页静默保存', () => {
  const 账号页 = du('../views/账号与安全.vue')

  it('需求10：性别卡确定按钮与保存函数全部删除', () => {
    expect(账号页).not.toContain('xingbie-baocun')
    expect(账号页).not.toContain('baoCunMoRenXingBie')
    expect(账号页).not.toContain('baoCunMoRenDuiXiangXingBie')
    expect(账号页).not.toContain('moRenXingBieBaoCunZhong')
    expect(账号页).not.toContain('moRenDuiXiangBaoCunZhong')
    expect(账号页).not.toContain('fenQuanCuoWu.moRenXingBie')
  })

  it('需求10+点两次还原：两组卡各走具名切换函数，模板内不再直写赋值', () => {
    expect(账号页).not.toMatch(/@click="moRenXingBieXuanZhong\s*=/)
    expect(账号页).not.toMatch(/@click="moRenDuiXiangXuanZhong\s*=/)
    expect(账号页.match(/@click="点选默认性别\('male'\)"/g)?.length).toBe(1)
    expect(账号页.match(/@click="点选默认性别\('female'\)"/g)?.length).toBe(1)
    expect(账号页.match(/@click="点选默认对象性别\('male'\)"/g)?.length).toBe(1)
    expect(账号页.match(/@click="点选默认对象性别\('female'\)"/g)?.length).toBe(1)
    expect(账号页).toContain('function 点选默认性别(值: XingBie): void')
    expect(账号页).toContain('function 点选默认对象性别(值: XingBie): void')
    expect(账号页).toContain('function 切换性别选择(当前值: XingBie | null, 目标值: XingBie)')
    expect(账号页).toContain('return 当前值 === 目标值 ? null : 目标值')
  })

  it('需求10：以服务端快照做脏标记，未变更不发请求', () => {
    expect(账号页).toContain('const xingBieFuWuQiKuaiZhao')
    expect(账号页).toContain('function xingBieYouWeiBaoCun')
    expect(账号页).toContain('if (!gengXingBie && !gengDuiXiang) return')
    expect(账号页).not.toContain('moRenXingBieXuanZhong.value !== null &&')
    expect(账号页).not.toContain('moRenDuiXiangXuanZhong.value !== null &&')
    expect(账号页).toContain(
      'xingBie: moRenXingBieXuanZhong.value !== xingBieFuWuQiKuaiZhao.moRenXingBie',
    )
    expect(账号页).toContain(
      'duiXiang: moRenDuiXiangXuanZhong.value !== xingBieFuWuQiKuaiZhao.moRenDuiXiang',
    )
    expect(账号页).toContain('if (!用户仓库.dangQianYongHu) return')
  })

  it('需求10：路由离开与卸载双钩静默保存且防重入', () => {
    const 离开段 = 账号页.slice(
      账号页.indexOf('onBeforeUnmount(() => {'),
      账号页.indexOf('const fengJinZhuangTai'),
    )
    expect(离开段).toContain('void jingMoBaoCunXingBie()')
    expect(账号页.match(/void jingMoBaoCunXingBie\(\)/g)?.length).toBe(2)
    expect(账号页).toContain('if (xingBieJingMoBaoCunZhong) return')
  })

  it('需求10：保存成功后仅同步用户仓库，无强制刷新', () => {
    const 保存段 = 账号页.slice(
      账号页.indexOf('async function jingMoBaoCunXingBie'),
      账号页.indexOf('const keYiBaoCunMiMa'),
    )
    expect(保存段).toContain('用户仓库.tongBuZiLiao({ mo_ren_xing_bie: xinXi.mo_ren_xing_bie })')
    expect(保存段).toContain('用户仓库.tongBuZiLiao({ mu_biao_xing_bie: xinXi.mu_biao_xing_bie })')
    expect(保存段).not.toContain('jiaZaiYongHu')
    expect(账号页).not.toContain('location.reload')
    expect(账号页).not.toContain('router.go(0)')
  })

  it('需求10：保存失败走静默错误通道，不伪报成功', () => {
    const 保存段 = 账号页.slice(
      账号页.indexOf('async function jingMoBaoCunXingBie'),
      账号页.indexOf('const keYiBaoCunMiMa'),
    )
    expect(保存段).toContain('前端日志.error')
    expect(保存段).not.toContain("baoCunChengGong")
  })

  it('需求10：挂载与 watch 共用同一回填函数，用户晚到也回填两张卡', () => {
    const 回填段 = 账号页.slice(
      账号页.indexOf('function 回填默认性别卡'),
      账号页.indexOf('function xingBieYouWeiBaoCun'),
    )
    expect(回填段).toContain('const 账号 = 用户仓库.dangQianYongHu')
    expect(回填段).toContain('if (!账号) return')
    expect(回填段).toContain('用户形态(账号.mo_ren_xing_bie)')
    expect(回填段).toContain('用户形态(账号.mu_biao_xing_bie)')
    expect(回填段).toContain('moRenXingBieXuanZhong.value = 服务端自身性别')
    expect(回填段).toContain('moRenDuiXiangXuanZhong.value = 服务端对象性别')
    expect(回填段).toContain('xingBieFuWuQiKuaiZhao.moRenXingBie = 服务端自身性别')
    expect(回填段).toContain('xingBieFuWuQiKuaiZhao.moRenDuiXiang = 服务端对象性别')
    const 挂载起点 = 账号页.search(/onMounted\((?:async )?\(\) => \{/)
    expect(挂载起点, '找不到 onMounted 挂载段').toBeGreaterThan(-1)
    const 调用段 = 账号页.slice(挂载起点, 账号页.indexOf('onBeforeUnmount(() => {'))
    expect(调用段.match(/回填默认性别卡\(\)/g)?.length).toBe(2)
    expect(调用段).toContain('() => 用户仓库.dangQianYongHu')
  })

  it('需求10：用户仓库支持性别字段同步', () => {
    const 用户仓库 = du('../stores/用户.ts')
    expect(用户仓库).toContain('mo_ren_xing_bie?: 用户[\'mo_ren_xing_bie\']')
    expect(用户仓库).toContain('mu_biao_xing_bie?: 用户[\'mu_biao_xing_bie\']')
  })
})

describe('FP06 账号设置：进入页不自动下拉', () => {
  it('需求11：锚点滚动逻辑全部移除', () => {
    const 账号页 = du('../views/账号与安全.vue')
    expect(账号页).not.toContain('gunDongDaoMaoDian')
    expect(账号页).not.toContain('scrollIntoView')
    expect(账号页).not.toContain('锚点到标签')
    expect(账号页).not.toContain('route.hash')
  })
})

describe('FP06 账号设置：头像形状统一为聊天页圆角方形', () => {
  const 账号页 = du('../views/账号与安全.vue')

  it('需求15：名片头像与我的头像预览均为 6px 圆角方形', () => {
    const blob段 = 账号页.slice(账号页.indexOf('.blob-tou {'), 账号页.indexOf('.ming-pian-wen'))
    expect(blob段).toContain('border-radius: 6px')
    expect(blob段).not.toContain('42%')
    const yulan段 = 账号页.slice(账号页.indexOf('.yulan-wei {'), 账号页.indexOf('.ti-shi-wen'))
    expect(yulan段).toContain('border-radius: 6px')
    expect(yulan段).not.toContain('42%')
  })

  it('需求15：形状与聊天页消息头像基准一致', () => {
    const 消息行 = du('../components/聊天/消息行.vue')
    const 基准段 = 消息行.slice(
      消息行.indexOf('.xiaoxi-wei {'),
      消息行.indexOf('.yonghu-xiaoxi .xiaoxi-wei'),
    )
    expect(基准段).toContain('border-radius: 6px')
    expect(基准段).toContain('overflow: hidden')
  })
})

describe('FP06 账号设置：默认性别卡在用户晚到时回填', () => {
  async function 挂载账号页(账号: 用户 | null) {
    localStorage.clear()
    const pinia = createPinia()
    setActivePinia(pinia)
    const 用户仓库 = 使用用户仓库()
    用户仓库.dangQianYongHu = 账号
    const 包 = mount(账号与安全页, { global: { plugins: [pinia] }, shallow: true })
    await flushPromises()
    return { 包, 用户仓库 }
  }

  it('用户先空后到：直达刷新装载账号后两张卡自动回填', async () => {
    const { 包, 用户仓库 } = await 挂载账号页(null)
    expect(包.findAll('.xingbie-kapian.beiXuanZhong')).toHaveLength(0)

    用户仓库.dangQianYongHu = 建账号({ mo_ren_xing_bie: 'female', mu_biao_xing_bie: '男' })
    await nextTick()

    const 选中 = 包.findAll('.xingbie-kapian.beiXuanZhong')
    expect(选中).toHaveLength(2)
    expect(选中.map((卡) => 卡.attributes('data-xuan-xing-bie'))).toEqual(['nv', 'nan'])
    包.unmount()
  })

  it('用户已点选但未保存时，账号再次刷新不覆盖本地选择', async () => {
    const { 包, 用户仓库 } = await 挂载账号页(null)
    用户仓库.dangQianYongHu = 建账号({ mo_ren_xing_bie: 'female', mu_biao_xing_bie: '男' })
    await nextTick()

    const 卡们 = 包.findAll('.xingbie-kapian')
    await 卡们[0].trigger('click')
    expect(卡们[0].classes()).toContain('beiXuanZhong')
    expect(卡们[1].classes()).not.toContain('beiXuanZhong')

    用户仓库.dangQianYongHu = 建账号({ mo_ren_xing_bie: 'female', mu_biao_xing_bie: '男' })
    await nextTick()

    expect(卡们[0].classes()).toContain('beiXuanZhong')
    expect(卡们[1].classes()).not.toContain('beiXuanZhong')
    包.unmount()
  })
})

describe('FP06 账号设置：点两次性别回到未设置', () => {
  function 重置性别接口(): void {
    vi.mocked(gengGaiMoRenXingBie).mockReset()
    vi.mocked(gengGaiMoRenXingBie).mockImplementation(
      async (值) => ({ mo_ren_xing_bie: 值 }) as unknown as 用户,
    )
    vi.mocked(gengGaiMoRenDuiXiangXingBie).mockReset()
    vi.mocked(gengGaiMoRenDuiXiangXingBie).mockImplementation(
      async (值) =>
        ({ mu_biao_xing_bie: 值 === 'male' ? '男' : 值 === 'female' ? '女' : null }) as unknown as 用户,
    )
  }

  async function 挂载账号页(账号: 用户 | null) {
    localStorage.clear()
    const pinia = createPinia()
    setActivePinia(pinia)
    const 用户仓库 = 使用用户仓库()
    用户仓库.dangQianYongHu = 账号
    const 包 = mount(账号与安全页, { global: { plugins: [pinia] }, shallow: true })
    await flushPromises()
    return { 包, 用户仓库 }
  }

  beforeEach(() => {
    重置性别接口()
  })

  it('再点已选中的同一项＝取消选择，aria 同步为未选中，离页提交未设置', async () => {
    const { 包 } = await 挂载账号页(建账号({ mo_ren_xing_bie: 'male', mu_biao_xing_bie: null }))
    expect(包.findAll('.xingbie-kapian')[0].classes()).toContain('beiXuanZhong')
    expect(包.findAll('.xingbie-kapian')[0].attributes('aria-checked')).toBe('true')

    await 包.findAll('.xingbie-kapian')[0].trigger('click')

    expect(包.findAll('.xingbie-kapian')[0].classes()).not.toContain('beiXuanZhong')
    expect(包.findAll('.xingbie-kapian')[0].attributes('aria-checked')).toBe('false')
    expect(包.findAll('.xingbie-kapian.beiXuanZhong')).toHaveLength(0)

    包.unmount()
    await flushPromises()
    expect(vi.mocked(gengGaiMoRenXingBie)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(gengGaiMoRenXingBie)).toHaveBeenCalledWith(null)
  })

  it('第一次点击未选中项＝选中，离页把该性别提交上去', async () => {
    const { 包 } = await 挂载账号页(建账号({ mo_ren_xing_bie: null, mu_biao_xing_bie: null }))
    expect(包.findAll('.xingbie-kapian')).toHaveLength(4)
    expect(包.findAll('.xingbie-kapian.beiXuanZhong')).toHaveLength(0)

    await 包.findAll('.xingbie-kapian')[3].trigger('click')

    expect(包.findAll('.xingbie-kapian')[3].classes()).toContain('beiXuanZhong')
    包.unmount()
    await flushPromises()
    expect(vi.mocked(gengGaiMoRenDuiXiangXingBie)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(gengGaiMoRenDuiXiangXingBie)).toHaveBeenCalledWith('female')
  })

  it('刷新回填后两张卡仍是未设置，且不会误提交', async () => {
    const { 包, 用户仓库 } = await 挂载账号页(null)
    expect(包.findAll('.xingbie-kapian.beiXuanZhong')).toHaveLength(0)

    用户仓库.dangQianYongHu = 建账号({ mo_ren_xing_bie: null, mu_biao_xing_bie: null })
    await nextTick()

    expect(包.findAll('.xingbie-kapian.beiXuanZhong')).toHaveLength(0)
    expect(包.text()).toContain(huoQuFanYi('caidan', 'moRenXingBieWeiSheZhi'))
    包.unmount()
    await flushPromises()
    expect(vi.mocked(gengGaiMoRenXingBie)).not.toHaveBeenCalled()
    expect(vi.mocked(gengGaiMoRenDuiXiangXingBie)).not.toHaveBeenCalled()
  })

  it('用户尚未装载时点卡不提交，避免把未登录状态写成未设置', async () => {
    const { 包 } = await 挂载账号页(null)
    await 包.findAll('.xingbie-kapian')[0].trigger('click')

    包.unmount()
    await flushPromises()
    expect(vi.mocked(gengGaiMoRenXingBie)).not.toHaveBeenCalled()
  })
})
