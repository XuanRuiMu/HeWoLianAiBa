import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { huoQuFanYi } from '@/config/翻译表'

const 我 = '11111111-1111-4111-8111-111111111111'
const 对方 = '22222222-2222-4222-8222-222222222222'
const 我公开 = 'YHAAAAAAAAAAAAAAAA'
const 对方公开 = 'YHBBBBBBBBBBBBBBBB'
const 角色甲 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

const 路由桩 = vi.hoisted(() => ({
  push: vi.fn(async () => undefined),
  replace: vi.fn(async () => undefined),
  back: vi.fn(),
  route: { params: {} as Record<string, string>, query: {}, name: '', path: '/' },
}))

vi.mock('vue-router', () => ({
  useRoute: () => 路由桩.route,
  useRouter: () => ({ push: 路由桩.push, replace: 路由桩.replace, back: 路由桩.back }),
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
  huoQuAiDuiXiangZiLiao: vi.fn(),
  KeJianXingLieBiao: ['gong_kai', 'jin_hao_you', 'jin_bu_fen_ren', 'bu_ke_jian', 'jin_zi_ji'],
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
    huoQuHaoYouXiaoXi: vi.fn(async () => ({ lieBiao: [], haiYouGengDuo: false })),
    huoQuHaoYouChongBianYuanWen: vi.fn(),
    biaoJiHaoYouYiDu: vi.fn(async () => undefined),
    faSongHaoYouXiaoXi: vi.fn(),
    cheHuiHaoYouXiaoXi: vi.fn(),
    shangChuanHaoYouMeiTi: vi.fn(),
    shanChuHaoYou: vi.fn(async () => undefined),
    huoQuHeiMingDan: vi.fn(async () => []),
    laHeiYongHu: vi.fn(async () => ({ jie_chu_hao_you: false })),
    yiChuHeiMingDan: vi.fn(async () => undefined),
    juBaoYongHu: vi.fn(async () => ({ ju_bao_id: 'jb-1' })),
    huoQuYongHuSheZhi: vi.fn(async () => ({
      uid: 我,
      shou_ji_hao: '13800000000',
      tou_xiang: null,
      qian_ming: '我的签名',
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

vi.mock('socket.io-client', () => ({
  io: () => ({
    on: () => undefined,
    emit: () => undefined,
    disconnect: () => undefined,
    removeAllListeners: () => undefined,
    connected: false,
  }),
}))

vi.mock('@/api/聊天', async () => {
  const yuan = await vi.importActual<typeof import('@/api/聊天')>('@/api/聊天')
  return {
    ...yuan,
    huoQuXiaoXi: vi.fn(async () => ({ lie_biao: [], zong_shu: 0, hai_you_geng_duo: false, fuWuQiShiJianChuo: Date.now() })),
    huoQuJiaoSeXiangQing: vi.fn(async () => ({ jiao_se: null, dang_an_zhuang_tai: null })),
    biaoJiYiDu: vi.fn(async () => undefined),
    huoQuCheHuiChongBianYuanWen: vi.fn(),
    huoQuFuWuQiShiJianChuo: vi.fn(async () => Date.now()),
    faSongXiaoXi: vi.fn(),
  }
})

vi.mock('@/api/通知', () => ({
  huoQuTongZhiLieBiao: vi.fn(async () => ({ lie_biao: [], wei_du_shu: 0, wei_du_fen_lei: {} })),
  biaoJiTongZhiYiDu: vi.fn(async () => undefined),
  biaoJiQuanBuTongZhiYiDu: vi.fn(async () => undefined),
  qingLiSuoYouWeiDuTongZhi: vi.fn(async () => ({ qing_li_shu: 0 })),
  huoQuTongZhiPianHao: vi.fn(async () => ({ dui_xiang: { ai: [], hao_you: [], qun: [] }, pian_hao: [] })),
  sheZhiTongZhiPianHao: vi.fn(async () => undefined),
}))

vi.mock('@/router/预取', () => ({ quYuQuJiaoJie: () => null }))

vi.mock('@/composables/use页面就绪', () => ({
  use页面就绪: () => ({ 首屏就绪: async () => undefined }),
}))

vi.mock('@/components/按钮.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'AnNiu',
      props: { 层级: String, 尺寸: String, 禁用: Boolean, 加载中: Boolean, 撑满: Boolean },
      setup(props, { slots, attrs }) {
        return () =>
          h(
            'button',
            { ...attrs, type: 'button', disabled: Boolean(props.禁用 || props.加载中) },
            slots.default?.(),
          )
      },
    }),
  }
})

vi.mock('@/components/浮层对话框.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'FuCengDuiHuaKuang',
      props: { xianShi: Boolean, biaoTi: String, miaoShu: String, kuan: String, dianJiZheZhaoGuanBi: Boolean },
      emits: ['guan-bi'],
      setup(props, { slots }) {
        return () => {
          if (!props.xianShi) return null
          return h('div', { class: 'fu-ceng-stub', role: 'dialog' }, [
            h('h3', { class: 'fu-ceng-stub-biaoti' }, props.biaoTi || ''),
            props.miaoShu ? h('p', { class: 'fu-ceng-stub-miaoshu' }, props.miaoShu) : null,
            slots.default ? slots.default() : null,
            slots.jiaoBu ? h('div', { class: 'fu-ceng-stub-jiaobu' }, slots.jiaoBu()) : null,
          ])
        }
      },
    }),
  }
})

vi.mock('@/components/确认对话框.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'QueRenDuiHuaKuang',
      props: {
        xianShi: Boolean,
        biaoTi: String,
        miaoShu: String,
        queRenWenAn: String,
        quXiaoWenAn: String,
        weiXian: Boolean,
        caoZuoZhong: Boolean,
      },
      emits: ['que-ren', 'qu-xiao'],
      setup(props, { emit }) {
        return () => {
          if (!props.xianShi) return null
          return h('div', { class: 'que-ren-stub', role: 'dialog' }, [
            h('h3', { class: 'que-ren-stub-biaoti' }, props.biaoTi || ''),
            h('p', { class: 'que-ren-stub-miaoshu' }, props.miaoShu || ''),
            h(
              'button',
              { type: 'button', 'data-testid': 'que-ren-qu-xiao', onClick: () => emit('qu-xiao') },
              props.quXiaoWenAn || '',
            ),
            h(
              'button',
              { type: 'button', 'data-testid': 'que-ren-que-ren', onClick: () => emit('que-ren') },
              props.queRenWenAn || '',
            ),
          ])
        }
      },
    }),
  }
})

import 消息行 from '@/components/聊天/消息行.vue'
import 用户资料卡 from '@/components/用户资料卡.vue'
import 个人信息页 from '@/views/个人信息页.vue'
import 对象信息页 from '@/views/对象信息页.vue'
import 聊天页面 from '@/views/聊天页面.vue'
import 好友聊天 from '@/views/好友聊天.vue'
import { 使用通知仓库 } from '@/stores/通知'
import {
  huoQuHaoYouXiaoXi,
  biaoJiHaoYouYiDu,
  huoQuHaoYouLieBiao,
  faSongHaoYouXiaoXi,
} from '@/api/社交'
import { 使用好友仓库 } from '@/stores/好友'
import { 使用会话标题仓库 } from '@/stores/会话标题'
import { huoQuXiaoXi } from '@/api/聊天'
import { 使用资料仓库 } from '@/stores/资料'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import { huoQuAiDuiXiangZiLiao, huoQuMingPian } from '@/api/资料'
import {
  faSongHaoYouShenQing,
  huoQuYongHuSheZhi,
  juBaoYongHu,
  laHeiYongHu,
  yiChuHeiMingDan,
} from '@/api/社交'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

const 未找到错误 = () => ({
  response: {
    status: 404,
    data: { cheng_gong: false, cuo_wu_ma: 'WEI_ZHAO_DAO', code: 'RESOURCE_NOT_FOUND' },
  },
})

const ai资料 = {
  lei_xing: 'ai' as const,
  bian_hao: 'JS0123456789ABCDEF',
  wei_xin_ming: '知夏',
  tou_xiang: null,
  qian_ming: '把心事写进风里。',
  qian_ming_gong_kai: true,
  shi_zi_ji: false,
}

const 自己ai资料 = {
  ...ai资料,
  wei_xin_ming: undefined,
  shi_zi_ji: true,
  ming_zi: '林知夏',
  xing_bie: 'nv',
  nian_ling: 24,
  mbti: 'INFP',
  biao_qian: ['INFP', '调停者', '女生'],
  geng_duo_zi_liao: {
    wai_mao: '长发，笑起来有梨涡',
    xing_ge: '安静温柔，慢热',
    xi_hao: ['画画', '看展', '散步'],
    jia_ting_bei_jing: '父母都是老师，家庭和睦',
    qing_gan_jing_li: '谈过一段校园恋爱',
    yan_yu_feng_ge: '轻声细语，句尾常带语气词',
  },
}

function 真人名片(覆盖: Record<string, unknown> = {}) {
  return {
    id: 对方公开,
    bian_hao: 对方公开,
    yong_hu_ming: '对方',
    ni_cheng: '对方',
    tou_xiang: null,
    qian_ming: '对方签名',
    shi_hao_you: false,
    shi_zi_ji: false,
    shi_la_hei: false,
    jia_hao_you_fang_shi: 'yan_zheng_xiao_xi',
    yan_zheng_wen_ti: '',
    ...覆盖,
  }
}

function 挂载对象页(id: string) {
  路由桩.route.params = { id }
  return mount(对象信息页)
}

beforeEach(() => {
  setActivePinia(createPinia())
  路由桩.push.mockClear()
  路由桩.replace.mockClear()
  路由桩.back.mockClear()
  路由桩.route.params = {}
  vi.mocked(huoQuAiDuiXiangZiLiao).mockReset()
  vi.mocked(huoQuMingPian).mockReset()
  vi.mocked(faSongHaoYouShenQing).mockReset()
  vi.mocked(faSongHaoYouShenQing).mockResolvedValue({ jie_guo: 'yi_fa_song' })
  vi.mocked(laHeiYongHu).mockReset()
  vi.mocked(laHeiYongHu).mockResolvedValue({ jie_chu_hao_you: false })
  vi.mocked(yiChuHeiMingDan).mockReset()
  vi.mocked(yiChuHeiMingDan).mockResolvedValue(undefined)
  vi.mocked(juBaoYongHu).mockReset()
  vi.mocked(juBaoYongHu).mockResolvedValue({ ju_bao_id: 'jb-1' })
  vi.mocked(huoQuHaoYouLieBiao).mockReset()
  vi.mocked(huoQuHaoYouLieBiao).mockResolvedValue([])
  vi.mocked(huoQuHaoYouXiaoXi).mockReset()
  vi.mocked(huoQuHaoYouXiaoXi).mockResolvedValue({ lieBiao: [], haiYouGengDuo: false } as never)
  vi.mocked(faSongHaoYouXiaoXi).mockReset()
  vi.mocked(faSongHaoYouXiaoXi).mockResolvedValue(undefined as never)
  vi.mocked(biaoJiHaoYouYiDu).mockReset()
  vi.mocked(biaoJiHaoYouYiDu).mockResolvedValue(undefined as never)
})

describe('翻译表 ziLiao 段', () => {
  const 键列表 = [
    'geRenXinXi',
    'duiXiangXinXi',
    'bianHao',
    'qianMing',
    'zanWuQianMing',
    'qianMingYiYinCang',
    'bianJiZiLiao',
    'fanHui',
    'jiaZaiZhong',
    'jiaZaiShiBai',
    'chongXinJiaZai',
    'buCunZai',
    'gengDuoZiLiao',
    'zhanKaiGengDuo',
    'shouQiGengDuo',
    'waiMao',
    'xingGe',
    'aiHao',
    'jiaTingBeiJing',
    'qingGanJingLi',
    'yanYuFengGe',
    'zanWu',
    'faXiaoXi',
    'jiaHaoYou',
    'yiFaSongShenQing',
    'yiChengWeiHaoYou',
    'jiaHaoYouShiBai',
    'yanZhengXiaoXi',
    'yanZhengXiaoXiZhanWei',
    'yanZhengWenTi',
    'yanZhengDaAn',
    'yanZhengDaAnZhanWei',
    'yanZhengDaAnCuoWu',
    'tiJiao',
    'quXiao',
    'laHei',
    'yiChuLaHei',
    'laHeiQueRenBiaoTi',
    'laHeiQueRenMiaoShu',
    'laHeiShiBai',
    'yiChuLaHeiShiBai',
    'juBao',
    'juBaoYuanYin',
    'juBaoShuoMingZhanWei',
    'tiJiaoJuBao',
    'juBaoYiTiJiao',
    'juBaoTiJiaoShiBai',
    'qingXuanZeJuBaoYuanYin',
    'juBaoYuanYinZhaPian',
    'juBaoYuanYinYanHan',
    'juBaoYuanYinSeQing',
    'juBaoYuanYinGuangGao',
    'juBaoYuanYinWeiXian',
    'juBaoYuanYinQiTa',
    'aiJiaoSe',
    'yongHuJiaoSe',
    'xingBieNan',
    'xingBieNv',
    'nianLing',
    'chaKanZiLiao',
  ] as const

  it('每个键都有非空文案且通过 FP16/FP05 文本门禁', () => {
    for (const 键 of 键列表) {
      const 文案 = huoQuFanYi('ziLiao', 键)
      expect(typeof 文案, 键).toBe('string')
      expect(文案.trim().length, 键).toBeGreaterThan(0)
    }
    const 源 = 读源('config/翻译表.ts')
    const 段起 = 源.indexOf('  ziLiao: {')
    expect(段起, '翻译表缺少 ziLiao 段').toBeGreaterThan(-1)
    const 段尾 = 源.indexOf('\n  },', 段起)
    expect(段尾).toBeGreaterThan(段起)
    const 段 = 源.slice(段起, 段尾)
    for (const 键 of 键列表) expect(段, `ziLiao 段缺 ${键}`).toContain(`${键}:`)
    expect(段).not.toMatch(/\.\.\./)
    expect(段).not.toMatch(/(?<!…)…(?!…)/)
    expect(段).not.toContain('您')
    expect(段).not.toContain('~')
    expect(段).not.toMatch(/啦|呀|哦|呢~|吧~/)
    expect(段).not.toMatch(/！{2,}/)
    expect(段).not.toMatch(/\{\{|\}\}|undefined|null|NaN|\[object /)
    expect(段).not.toMatch(/[一-鿿] +[A-Za-z0-9]|[A-Za-z0-9] +[一-鿿]/)
  })
})

describe('消息行头像点击', () => {
  it('开启 keDianJiTouXiang 时头像包在按钮里，点击派发 dianJiTouXiang', async () => {
    const 包装 = mount(消息行, {
      props: { xianShiTouXiang: true, keDianJiTouXiang: true, touXiang: null, moRenZi: '我' },
      slots: { default: '<span class="qipao-waike">你好</span>' },
    })
    expect(包装.find('.xiaoxi-wei .touxiang').exists()).toBe(true)
    const 按钮 = 包装.find('.xiaoxi-wei button.xiaoxi-touxiang-anniu')
    expect(按钮.exists()).toBe(true)
    await 按钮.trigger('click')
    expect(包装.emitted('dianJiTouXiang')).toHaveLength(1)
  })

  it('默认不开启时头像保持原结构且不派发点击', async () => {
    const 包装 = mount(消息行, {
      props: { xianShiTouXiang: true, touXiang: null, moRenZi: '我' },
      slots: { default: '<span class="qipao-waike">你好</span>' },
    })
    expect(包装.find('.xiaoxi-wei .touxiang').exists()).toBe(true)
    expect(包装.find('.xiaoxi-wei button.xiaoxi-touxiang-anniu').exists()).toBe(false)
    await 包装.find('.xiaoxi-wei .touxiang').trigger('click')
    expect(包装.emitted('dianJiTouXiang')).toBeUndefined()
  })
})

describe('聊天页头像跳转契约', () => {
  async function 等稳定() {
    for (let ci = 0; ci < 10; ci++) await flushPromises()
  }

  function 造聊天消息(覆盖: Record<string, unknown> = {}) {
    return {
      id: 'm-1',
      hui_hua_id: 角色甲,
      fa_song_zhe_id: 角色甲,
      fa_song_zhe_lei_xing: 'jiaose',
      nei_rong: '你好',
      lei_xing: 'wenben',
      shi_jian_chuo: Date.now() - 5000,
      yi_du: true,
      yi_che_hui: false,
      ...覆盖,
    }
  }

  function 造好友消息(覆盖: Record<string, unknown> = {}) {
    return {
      id: 'hm-1',
      fa_song_zhe_id: 对方,
      fa_song_zhe_lei_xing: 'duifang',
      jie_shou_zhe_id: 我,
      nei_rong: '在吗',
      lei_xing: 'wenben',
      shi_jian_chuo: Date.now() - 5000,
      yi_du: true,
      yi_che_hui: false,
      mei_ti_id: null,
      mei_ti_url: null,
      nei_rong_kuai: null,
      bei_yong_xiao_xi_id: null,
      ...覆盖,
    }
  }

  it('聊天页面挂载后点击 AI 头像跳转对象信息页，点击用户头像跳转个人信息页', async () => {
    vi.mocked(huoQuXiaoXi).mockResolvedValue({
      lie_biao: [造聊天消息({ id: 'm-1', fa_song_zhe_id: 角色甲, fa_song_zhe_lei_xing: 'jiaose' })],
      zong_shu: 1,
      hai_you_geng_duo: false,
      fuWuQiShiJianChuo: Date.now(),
    } as never)
    路由桩.route.params = { huiHuaId: 角色甲 }
    const 甲包 = mount(聊天页面, { attachTo: document.body })
    await 等稳定()
    const 甲按钮 = 甲包.find('.xiaoxi-touxiang-anniu')
    expect(甲按钮.exists()).toBe(true)
    await 甲按钮.trigger('click')
    expect(路由桩.push).toHaveBeenCalledWith(`/dui-xiang-xin-xi/${encodeURIComponent(角色甲)}`)
    甲包.unmount()

    路由桩.push.mockClear()
    vi.mocked(huoQuXiaoXi).mockResolvedValue({
      lie_biao: [造聊天消息({ id: 'm-2', fa_song_zhe_id: 我, fa_song_zhe_lei_xing: 'yonghu', nei_rong: '嗨' })],
      zong_shu: 1,
      hai_you_geng_duo: false,
      fuWuQiShiJianChuo: Date.now(),
    } as never)
    const 乙包 = mount(聊天页面, { attachTo: document.body })
    await 等稳定()
    const 乙按钮 = 乙包.find('.xiaoxi-touxiang-anniu')
    expect(乙按钮.exists()).toBe(true)
    await 乙按钮.trigger('click')
    expect(路由桩.push).toHaveBeenCalledWith('/ge-ren-xin-xi')
    乙包.unmount()
  })

  it('好友聊天挂载后点击对方头像跳转对象信息页，点击本人头像跳转个人信息页，已读后刷新通知徽标', async () => {
    const 用户 = 使用用户仓库()
    用户.dangQianYongHu = { id: 我, ni_cheng: '我', yong_hu_ming: 'wo', tou_xiang: null } as never
    const 通知仓库 = 使用通知仓库()
    const 徽标刷新 = vi.spyOn(通知仓库, 'shuaXinTongZhiBiao').mockImplementation(() => undefined)
    vi.mocked(huoQuHaoYouXiaoXi).mockResolvedValue({
      lieBiao: [造好友消息({ id: 'hm-1', fa_song_zhe_id: 对方, fa_song_zhe_lei_xing: 'duifang' })],
      haiYouGengDuo: false,
    } as never)
    路由桩.route.params = { haoYouId: 对方公开 }
    const 甲包 = mount(好友聊天, { attachTo: document.body })
    await 等稳定()
    expect(huoQuHaoYouXiaoXi).toHaveBeenCalledWith(对方公开, expect.any(Number))
    expect(biaoJiHaoYouYiDu).toHaveBeenCalledWith(对方公开)
    expect(徽标刷新).toHaveBeenCalled()
    const 甲按钮 = 甲包.find('.xiaoxi-touxiang-anniu')
    expect(甲按钮.exists()).toBe(true)
    await 甲按钮.trigger('click')
    expect(路由桩.push).toHaveBeenCalledWith(`/dui-xiang-xin-xi/${encodeURIComponent(对方公开)}`)
    甲包.unmount()

    路由桩.push.mockClear()
    vi.mocked(huoQuHaoYouXiaoXi).mockResolvedValue({
      lieBiao: [造好友消息({ id: 'hm-2', fa_song_zhe_id: 我, fa_song_zhe_lei_xing: 'yonghu', nei_rong: '在的' })],
      haiYouGengDuo: false,
    } as never)
    const 乙包 = mount(好友聊天, { attachTo: document.body })
    await 等稳定()
    const 乙按钮 = 乙包.find('.xiaoxi-touxiang-anniu')
    expect(乙按钮.exists()).toBe(true)
    await 乙按钮.trigger('click')
    expect(路由桩.push).toHaveBeenCalledWith('/ge-ren-xin-xi')
    乙包.unmount()
    徽标刷新.mockRestore()
  })

  it('公开编号路由进入好友聊天：展示昵称头像与顶栏标题，实时消息纳入并清除内部UUID未读，发送拉取参数正确', async () => {
    const 用户 = 使用用户仓库()
    用户.dangQianYongHu = { id: 我, ni_cheng: '我', yong_hu_ming: 'wo', tou_xiang: null } as never
    const 通知仓库 = 使用通知仓库()
    const 徽标刷新 = vi.spyOn(通知仓库, 'shuaXinTongZhiBiao').mockImplementation(() => undefined)
    const 好友仓库 = 使用好友仓库()
    vi.mocked(huoQuHaoYouLieBiao).mockResolvedValue([
      {
        id: 对方,
        ni_cheng: '好友甲',
        yong_hu_ming: 'duifang',
        tou_xiang: 'https://example.com/duifang.png',
        qian_ming: null,
        gong_kai_bian_hao: 对方公开,
      },
    ] as never)
    vi.mocked(huoQuMingPian).mockResolvedValue({
      id: 对方公开,
      bian_hao: 对方公开,
      yong_hu_ming: 'duifang',
      ni_cheng: '好友甲',
      tou_xiang: null,
      qian_ming: null,
      shi_hao_you: true,
      shi_zi_ji: false,
      qi_pao_zi_ji: null,
    } as never)
    vi.mocked(huoQuHaoYouXiaoXi).mockResolvedValue({
      lieBiao: [
        造好友消息({
          id: 'hm-1',
          fa_song_zhe_id: 对方,
          fa_song_zhe_lei_xing: 'duifang',
          nei_rong: '在吗',
        }),
      ],
      haiYouGengDuo: false,
    } as never)
    路由桩.route.params = { haoYouId: 对方公开 }
    const 包装 = mount(好友聊天, { attachTo: document.body })
    try {
      await 等稳定()
      expect(使用会话标题仓库().biaoTi).toBe('好友甲')
      expect(包装.find('.xiaoxi-touxiang-anniu img.touxiang').attributes('src')).toBe(
        'https://example.com/duifang.png',
      )
      expect(huoQuHaoYouXiaoXi).toHaveBeenCalledWith(对方公开, expect.any(Number))
      expect(biaoJiHaoYouYiDu).toHaveBeenCalledWith(对方公开)

      好友仓库.haoYouWeiDuBiao = { [对方]: 2 }
      好友仓库.jieShouHaoYouXiaoXi({
        id: 'hm-socket',
        fa_song_zhe_id: 对方,
        jie_shou_zhe_id: 我,
        nei_rong: '实时消息',
        lei_xing: 'wenben',
        shi_jian_chuo: Date.now(),
      } as never)
      await 等稳定()
      expect(包装.text()).toContain('实时消息')
      expect(好友仓库.haoYouWeiDuBiao[对方]).toBeUndefined()
      expect(好友仓库.weiDuZongShu).toBe(0)
      expect(biaoJiHaoYouYiDu).toHaveBeenLastCalledWith(对方公开)

      const 输入框 = 包装.find('[data-testid="tuwen-shuruqu"]')
      输入框.element.textContent = '新消息'
      输入框.element.dispatchEvent(new Event('input', { bubbles: true }))
      await 等稳定()
      await 包装.find('[data-testid="fasong-anniu"]').trigger('click')
      await 等稳定()
      expect(faSongHaoYouXiaoXi).toHaveBeenCalledWith(对方公开, '新消息', expect.any(String), undefined, {
        beiYongXiaoXiId: null,
      })
      expect(huoQuHaoYouXiaoXi).toHaveBeenCalledWith(对方公开, expect.any(Number))
      expect(徽标刷新).toHaveBeenCalled()
    } finally {
      包装.unmount()
      徽标刷新.mockRestore()
    }
  })

  it('内部UUID路由进入好友聊天：昵称头像默认字与实时消息清除UUID未读不回归', async () => {
    const 用户 = 使用用户仓库()
    用户.dangQianYongHu = { id: 我, ni_cheng: '我', yong_hu_ming: 'wo', tou_xiang: null } as never
    const 通知仓库 = 使用通知仓库()
    const 徽标刷新 = vi.spyOn(通知仓库, 'shuaXinTongZhiBiao').mockImplementation(() => undefined)
    const 好友仓库 = 使用好友仓库()
    vi.mocked(huoQuHaoYouLieBiao).mockResolvedValue([
      {
        id: 对方,
        ni_cheng: '好友乙',
        yong_hu_ming: 'duifang',
        tou_xiang: null,
        qian_ming: null,
        gong_kai_bian_hao: 对方公开,
      },
    ] as never)
    vi.mocked(huoQuHaoYouXiaoXi).mockResolvedValue({
      lieBiao: [
        造好友消息({
          id: 'hm-uuid',
          fa_song_zhe_id: 对方,
          fa_song_zhe_lei_xing: 'duifang',
          nei_rong: 'UUID路由消息',
        }),
      ],
      haiYouGengDuo: false,
    } as never)
    路由桩.route.params = { haoYouId: 对方 }
    const 包装 = mount(好友聊天, { attachTo: document.body })
    try {
      await 等稳定()
      expect(使用会话标题仓库().biaoTi).toBe('好友乙')
      expect(包装.find('.xiaoxi-touxiang-anniu .touxiang--zi').text()).toBe('好')
      expect(huoQuHaoYouXiaoXi).toHaveBeenCalledWith(对方, expect.any(Number))
      expect(biaoJiHaoYouYiDu).toHaveBeenCalledWith(对方)

      好友仓库.haoYouWeiDuBiao = { [对方]: 1 }
      好友仓库.jieShouHaoYouXiaoXi({
        id: 'hm-uuid-socket',
        fa_song_zhe_id: 对方,
        jie_shou_zhe_id: 我,
        nei_rong: 'UUID实时消息',
        lei_xing: 'wenben',
        shi_jian_chuo: Date.now(),
      } as never)
      await 等稳定()
      expect(包装.text()).toContain('UUID实时消息')
      expect(好友仓库.haoYouWeiDuBiao[对方]).toBeUndefined()
      expect(好友仓库.weiDuZongShu).toBe(0)
      expect(biaoJiHaoYouYiDu).toHaveBeenLastCalledWith(对方)
    } finally {
      包装.unmount()
      徽标刷新.mockRestore()
    }
  })

  it('路由表声明个人信息页与对象信息页，并登记到逐页就绪接入页面', () => {
    const 路由源 = 读源('router/路由表.ts')
    expect(路由源).toContain("path: 'ge-ren-xin-xi'")
    expect(路由源).toContain("name: 'geRenXinXi'")
    expect(路由源).toContain('@/views/个人信息页.vue')
    expect(路由源).toContain("path: 'dui-xiang-xin-xi/:id'")
    expect(路由源).toContain("name: 'duiXiangXinXi'")
    expect(路由源).toContain('@/views/对象信息页.vue')

    const 就绪源 = 读源('__tests__/逐页就绪上报.test.ts')
    expect(就绪源).toContain("'views/个人信息页.vue'")
    expect(就绪源).toContain("'views/对象信息页.vue'")

    const 个人源 = 读源('views/个人信息页.vue')
    expect(个人源).toContain("import { use页面就绪 } from '@/composables/use页面就绪'")
    expect(个人源).toContain('首屏就绪()')
    const 对象源 = 读源('views/对象信息页.vue')
    expect(对象源).toContain("import { use页面就绪 } from '@/composables/use页面就绪'")
    expect(对象源).toContain('首屏就绪()')
  })
})

describe('个人信息页', () => {
  it('展示头像昵称 UUID 编号与签名，编辑资料跳账号与安全，返回可回退', async () => {
    const 包装 = mount(个人信息页)
    const 用户仓库 = 使用用户仓库()
    用户仓库.dangQianYongHu = {
      id: 我,
      yong_hu_ming: 'wo',
      ni_cheng: '我我',
      tou_xiang: null,
      qian_ming: '我的签名',
    } as never
    await flushPromises()
    const 文本 = 包装.text()
    expect(文本).toContain('我我')
    expect(文本).toContain(我)
    expect(文本).toContain('我的签名')
    expect(文本).toContain(huoQuFanYi('ziLiao', 'geRenXinXi'))

    await 包装.find('[data-testid="bian-ji-zi-liao"]').trigger('click')
    expect(路由桩.push).toHaveBeenCalledWith('/zhang-hao-an-quan')

    await 包装.find('[data-testid="fan-hui"]').trigger('click')
    expect(路由桩.back).toHaveBeenCalled()
  })

  it('没有签名时展示占位文案', async () => {
    vi.mocked(huoQuYongHuSheZhi).mockResolvedValueOnce({
      uid: 我,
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
    } as never)
    const 包装 = mount(个人信息页)
    const 用户仓库 = 使用用户仓库()
    用户仓库.dangQianYongHu = {
      id: 我,
      yong_hu_ming: 'wo',
      ni_cheng: '我我',
      tou_xiang: null,
      qian_ming: null,
    } as never
    await flushPromises()
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'zanWuQianMing'))
  })
})

describe('资料仓库', () => {
  it('AI 编号命中对象资料接口，不再查真人名片', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(ai资料)
    const 仓库 = 使用资料仓库()
    await 仓库.jiaZai(角色甲)
    expect(仓库.ziLiao?.lei_xing).toBe('ai')
    expect(仓库.ziLiao?.bian_hao).toBe('JS0123456789ABCDEF')
    expect(仓库.ziLiao?.wei_xin_ming).toBe('知夏')
    expect(仓库.ziLiao?.ming_zi).toBe('')
    expect(仓库.ziLiao?.biao_qian).toEqual([])
    expect(仓库.ziLiao?.geng_duo_zi_liao).toBeNull()
    expect(huoQuMingPian).not.toHaveBeenCalled()
  })

  it('对象资料接口返回 null 时回落到真人名片并映射字段，公开编号取名片 bian_hao', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(真人名片({ shi_hao_you: true }) as never)
    const 仓库 = 使用资料仓库()
    await 仓库.jiaZai('YHBBBBBBBBBBBBBBBB')
    expect(huoQuAiDuiXiangZiLiao).toHaveBeenCalledWith('YHBBBBBBBBBBBBBBBB')
    expect(huoQuMingPian).toHaveBeenCalledWith('YHBBBBBBBBBBBBBBBB')
    expect(仓库.ziLiao?.lei_xing).toBe('yong_hu')
    expect(仓库.ziLiao?.bian_hao).toBe(对方公开)
    expect(仓库.ziLiao?.bian_hao).not.toBe(对方)
    expect(仓库.ziLiao?.wei_xin_ming).toBe('')
    expect(仓库.ziLiao?.ming_zi).toBe('对方')
    expect(仓库.ziLiao?.shi_hao_you).toBe(true)
  })

  it('两边都查不到时资料为空且不报错；其他错误进入错误态', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockRejectedValue(未找到错误())
    const 仓库 = 使用资料仓库()
    await 仓库.jiaZai(对方)
    expect(仓库.ziLiao).toBeNull()
    expect(仓库.cuoWu).toBeNull()

    vi.mocked(huoQuMingPian).mockRejectedValue({
      response: { status: 200, data: { cheng_gong: false, cuo_wu_ma: 'WEI_ZHAO_DAO', code: 'RESOURCE_NOT_FOUND' } },
    })
    await 仓库.jiaZai('JS0123456789ABCDEF')
    expect(仓库.ziLiao).toBeNull()
    expect(仓库.cuoWu).toBeNull()

    vi.mocked(huoQuAiDuiXiangZiLiao).mockRejectedValue({
      response: { status: 500, data: { cheng_gong: false, code: 'INTERNAL_ERROR' } },
    })
    await 仓库.jiaZai(对方)
    expect(仓库.cuoWu).not.toBeNull()
  })
})

describe('对象信息页 · AI', () => {
  it('非本人 AI 资料页展示微信名、编号与签名，不泄露标签与更多资料，无加好友/拉黑/举报/发消息', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(ai资料)
    const 包装 = 挂载对象页(角色甲)
    await flushPromises()
    expect(包装.get('.zi-liao-mingcheng').text()).toBe('知夏')
    expect(包装.find('[data-testid="bian-hao"]').text()).toContain('JS0123456789ABCDEF')
    expect(包装.find('[data-testid="qian-ming"]').text()).toContain('把心事写进风里。')
    const 文本 = 包装.text()
    expect(文本).not.toContain('INFP')
    expect(文本).not.toContain('24')
    expect(包装.find('[data-testid="geng-duo-zi-liao"]').exists()).toBe(false)
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(false)
    expect(包装.find('[data-testid="la-hei-anniu"]').exists()).toBe(false)
    expect(包装.find('[data-testid="ju-bao-anniu"]').exists()).toBe(false)
    expect(包装.find('[data-testid="fa-xiao-xi"]').exists()).toBe(false)
  })

  it('自己的 AI 有发消息按钮与完整资料，点击发消息进入聊天页', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(自己ai资料)
    const 包装 = 挂载对象页(角色甲)
    await flushPromises()
    expect(包装.get('.zi-liao-mingcheng').text()).toBe('林知夏')
    const 文本 = 包装.text()
    expect(文本).toContain('INFP')
    expect(文本).toContain('24')
    const 展开按钮 = 包装.find('[data-testid="geng-duo-zi-liao"]')
    expect(展开按钮.exists()).toBe(true)
    expect(展开按钮.attributes('aria-expanded')).toBe('false')
    await 展开按钮.trigger('click')
    const 更多 = 包装.find('[data-testid="geng-duo-nei-rong"]')
    expect(更多.exists()).toBe(true)
    const 更多文本 = 更多.text()
    expect(更多文本).toContain(huoQuFanYi('ziLiao', 'waiMao'))
    expect(更多文本).toContain('长发，笑起来有梨涡')
    expect(更多文本).toContain(huoQuFanYi('ziLiao', 'xingGe'))
    expect(更多文本).toContain('安静温柔，慢热')
    expect(更多文本).toContain(huoQuFanYi('ziLiao', 'aiHao'))
    expect(更多文本).toContain('画画、看展、散步')
    expect(更多文本).toContain(huoQuFanYi('ziLiao', 'jiaTingBeiJing'))
    expect(更多文本).toContain('父母都是老师，家庭和睦')
    expect(更多文本).toContain(huoQuFanYi('ziLiao', 'qingGanJingLi'))
    expect(更多文本).toContain('谈过一段校园恋爱')
    expect(更多文本).toContain(huoQuFanYi('ziLiao', 'yanYuFengGe'))
    expect(更多文本).toContain('轻声细语，句尾常带语气词')
    expect(展开按钮.attributes('aria-expanded')).toBe('true')
    await 展开按钮.trigger('click')
    expect(包装.find('[data-testid="geng-duo-nei-rong"]').exists()).toBe(false)

    const 发消息 = 包装.find('[data-testid="fa-xiao-xi"]')
    expect(发消息.exists()).toBe(true)
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(false)
    expect(包装.find('[data-testid="la-hei-anniu"]').exists()).toBe(false)
    expect(包装.find('[data-testid="ju-bao-anniu"]').exists()).toBe(false)
    await 发消息.trigger('click')
    expect(路由桩.push).toHaveBeenCalledWith(`/chat/${角色甲}`)
  })

  it('他人 AI 签名隐藏时不泄露内容，展示隐藏提示', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue({
      ...ai资料,
      qian_ming: null,
      qian_ming_gong_kai: false,
    })
    const 包装 = 挂载对象页(角色甲)
    await flushPromises()
    expect(包装.find('[data-testid="qian-ming"]').text()).toContain(huoQuFanYi('ziLiao', 'qianMingYiYinCang'))
    expect(包装.text()).not.toContain('把心事写进风里。')
  })

  it('不存在的对象展示空态', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockRejectedValue(未找到错误())
    const 包装 = 挂载对象页('99999999-9999-4999-8999-999999999999')
    await flushPromises()
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'buCunZai'))
  })

  it('直访生成 AI 编号时名片返回 200 WEI_ZHAO_DAO，页面展示空态而非加载失败', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockRejectedValue({
      response: { status: 200, data: { cheng_gong: false, cuo_wu_ma: 'WEI_ZHAO_DAO', code: 'RESOURCE_NOT_FOUND' } },
    })
    const 包装 = 挂载对象页('JS0123456789ABCDEF')
    await flushPromises()
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'buCunZai'))
    expect(包装.text()).not.toContain(huoQuFanYi('ziLiao', 'jiaZaiShiBai'))
  })
})

describe('用户资料卡', () => {
  it('展示公开编号而不是内部 UUID 前 8 位', async () => {
    vi.mocked(huoQuMingPian).mockResolvedValue(真人名片({ shi_hao_you: true }) as never)
    const 包装 = mount(用户资料卡, { props: { yongHuId: 对方公开 } })
    await flushPromises()
    expect(huoQuMingPian).toHaveBeenCalledWith(对方公开)
    expect(包装.text()).toContain(对方公开)
    expect(包装.text()).not.toContain(对方.slice(0, 8))
    expect(包装.text()).not.toContain('UID：')
  })
})

describe('对象信息页 · 真人', () => {
  it('路由参数为内部 UUID 时仍展示名片公开编号而非内部 UUID', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(
      真人名片({ id: 对方, bian_hao: 对方公开, shi_hao_you: true }) as never,
    )
    const 包装 = 挂载对象页(对方)
    await flushPromises()
    expect(huoQuMingPian).toHaveBeenCalledWith(对方)
    expect(包装.get('[data-testid="bian-hao"]').text()).toBe(对方公开)
    expect(包装.text()).not.toContain(对方)
  })

  it('好友展示发消息与拉黑/举报，展示公开编号，点击发消息进好友聊天', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(真人名片({ shi_hao_you: true }) as never)
    const 包装 = 挂载对象页(对方公开)
    await flushPromises()
    expect(包装.get('[data-testid="bian-hao"]').text()).toBe(对方公开)
    expect(包装.text()).not.toContain(对方)
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(false)
    expect(包装.find('[data-testid="la-hei-anniu"]').exists()).toBe(true)
    expect(包装.find('[data-testid="ju-bao-anniu"]').exists()).toBe(true)
    const 发消息 = 包装.find('[data-testid="fa-xiao-xi"]')
    expect(发消息.exists()).toBe(true)
    await 发消息.trigger('click')
    expect(路由桩.push).toHaveBeenCalledWith(`/hao-you/${对方公开}`)
  })

  it('自己看自己不展示任何操作按钮，展示公开编号而非内部 UUID', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(
      真人名片({ id: 我, bian_hao: 我公开, shi_zi_ji: true, shi_hao_you: false }) as never,
    )
    const 包装 = 挂载对象页(我)
    await flushPromises()
    expect(包装.get('[data-testid="bian-hao"]').text()).toBe(我公开)
    expect(包装.text()).not.toContain(我)
    expect(包装.find('[data-testid="fa-xiao-xi"]').exists()).toBe(false)
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(false)
    expect(包装.find('[data-testid="la-hei-anniu"]').exists()).toBe(false)
    expect(包装.find('[data-testid="ju-bao-anniu"]').exists()).toBe(false)
  })

  it('经公开编号进入对象页，非好友验证消息模式：填验证消息提交后提示已发送', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(真人名片() as never)
    const 包装 = 挂载对象页(对方公开)
    await flushPromises()
    expect(huoQuMingPian).toHaveBeenCalledWith(对方公开)
    const 加好友 = 包装.find('[data-testid="jia-hao-you"]')
    expect(加好友.exists()).toBe(true)
    await 加好友.trigger('click')
    expect(包装.find('.fu-ceng-stub').exists()).toBe(true)
    await 包装.find('[data-testid="yan-zheng-xiao-xi"]').setValue('我是小明')
    await 包装.find('[data-testid="ti-jiao-jia-hao-you"]').trigger('click')
    await flushPromises()
    expect(faSongHaoYouShenQing).toHaveBeenCalledWith(对方公开, { yanZhengXiaoXi: '我是小明' })
    expect(包装.find('.fu-ceng-stub').exists()).toBe(false)
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'yiFaSongShenQing'))
  })

  it('非好友问题验证模式：空答案本地拦截并提示请填写验证答案，不发请求', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(
      真人名片({ jia_hao_you_fang_shi: 'wen_ti_yan_zheng', yan_zheng_wen_ti: '我最喜欢的颜色？' }) as never,
    )
    const 包装 = 挂载对象页(对方公开)
    await flushPromises()
    await 包装.find('[data-testid="jia-hao-you"]').trigger('click')
    await 包装.find('[data-testid="ti-jiao-jia-hao-you"]').trigger('click')
    await flushPromises()
    expect(faSongHaoYouShenQing).not.toHaveBeenCalled()
    expect(包装.find('.fu-ceng-stub').exists()).toBe(true)
    expect(包装.text()).toContain(huoQuFanYi('sheZhi', 'yanZhengDaAnBiXu'))
    expect(包装.text()).not.toContain(huoQuFanYi('ziLiao', 'jiaHaoYouShiBai'))
  })

  it('非好友问题验证模式：答错提示重试，答对成为好友', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(
      真人名片({ jia_hao_you_fang_shi: 'wen_ti_yan_zheng', yan_zheng_wen_ti: '我最喜欢的颜色？' }) as never,
    )
    vi.mocked(faSongHaoYouShenQing).mockResolvedValueOnce({ jie_guo: 'da_an_cuo_wu' })
    const 包装 = 挂载对象页(对方公开)
    await flushPromises()
    await 包装.find('[data-testid="jia-hao-you"]').trigger('click')
    expect(包装.find('[data-testid="yan-zheng-wen-ti"]').text()).toContain('我最喜欢的颜色？')
    await 包装.find('[data-testid="yan-zheng-da-an"]').setValue('蓝色')
    await 包装.find('[data-testid="ti-jiao-jia-hao-you"]').trigger('click')
    await flushPromises()
    expect(faSongHaoYouShenQing).toHaveBeenCalledWith(对方公开, { yanZhengDaAn: '蓝色' })
    expect(包装.find('.fu-ceng-stub').exists()).toBe(true)
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'yanZhengDaAnCuoWu'))

    vi.mocked(faSongHaoYouShenQing).mockResolvedValueOnce({ jie_guo: 'zi_dong_tong_guo' })
    await 包装.find('[data-testid="yan-zheng-da-an"]').setValue('红色')
    await 包装.find('[data-testid="ti-jiao-jia-hao-you"]').trigger('click')
    await flushPromises()
    expect(包装.find('.fu-ceng-stub').exists()).toBe(false)
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'yiChengWeiHaoYou'))
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(false)
    expect(包装.find('[data-testid="fa-xiao-xi"]').exists()).toBe(true)
  })

  it('非好友无需验证模式：点击加好友直接发送并成为好友', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(真人名片({ jia_hao_you_fang_shi: 'wu_xu_yan_zheng' }) as never)
    vi.mocked(faSongHaoYouShenQing).mockResolvedValue({ jie_guo: 'zi_dong_tong_guo' })
    const 包装 = 挂载对象页(对方公开)
    await flushPromises()
    await 包装.find('[data-testid="jia-hao-you"]').trigger('click')
    await flushPromises()
    expect(faSongHaoYouShenQing).toHaveBeenCalledWith(对方公开, {})
    expect(包装.find('.fu-ceng-stub').exists()).toBe(false)
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'yiChengWeiHaoYou'))
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(false)
  })

  it('拉黑需确认，确认后隐藏加好友并可解除拉黑', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(真人名片() as never)
    const 包装 = 挂载对象页(对方公开)
    await flushPromises()
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(true)
    await 包装.find('[data-testid="la-hei-anniu"]').trigger('click')
    expect(包装.find('.que-ren-stub').exists()).toBe(true)
    expect(laHeiYongHu).not.toHaveBeenCalled()
    await 包装.find('[data-testid="que-ren-que-ren"]').trigger('click')
    await flushPromises()
    expect(laHeiYongHu).toHaveBeenCalledWith(对方公开)
    expect(包装.find('.que-ren-stub').exists()).toBe(false)
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(false)
    expect(包装.find('[data-testid="la-hei-anniu"]').text()).toContain(huoQuFanYi('ziLiao', 'yiChuLaHei'))

    await 包装.find('[data-testid="la-hei-anniu"]').trigger('click')
    await flushPromises()
    expect(yiChuHeiMingDan).toHaveBeenCalledWith(对方公开)
    expect(包装.find('[data-testid="la-hei-anniu"]').text()).toContain(huoQuFanYi('ziLiao', 'laHei'))
    expect(包装.find('[data-testid="jia-hao-you"]').exists()).toBe(true)
  })

  it('举报需选原因，提交后提示已提交', async () => {
    vi.mocked(huoQuAiDuiXiangZiLiao).mockResolvedValue(null)
    vi.mocked(huoQuMingPian).mockResolvedValue(真人名片() as never)
    const 包装 = 挂载对象页(对方公开)
    await flushPromises()
    await 包装.find('[data-testid="ju-bao-anniu"]').trigger('click')
    expect(包装.find('.fu-ceng-stub').exists()).toBe(true)
    await 包装.find('[data-testid="ti-jiao-ju-bao"]').trigger('click')
    await flushPromises()
    expect(juBaoYongHu).not.toHaveBeenCalled()
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'qingXuanZeJuBaoYuanYin'))
    await 包装.find('[data-testid="ju-bao-yuan-yin-zha_pian"]').trigger('click')
    await 包装.find('[data-testid="ju-bao-shuo-ming"]').setValue('骗钱')
    await 包装.find('[data-testid="ti-jiao-ju-bao"]').trigger('click')
    await flushPromises()
    expect(juBaoYongHu).toHaveBeenCalledWith({
      beiJuBaoZheId: 对方公开,
      yuanYin: 'zha_pian',
      buChongShuoMing: '骗钱',
    })
    expect(包装.find('.fu-ceng-stub').exists()).toBe(false)
    expect(包装.text()).toContain(huoQuFanYi('ziLiao', 'juBaoYiTiJiao'))
  })
})

describe('api/资料 对象资料契约', () => {
  it('huoQuAiDuiXiangZiLiao 请求 /资料/对象/:id，未找到映射为 null，其他错误抛出', async () => {
    vi.resetModules()
    vi.doUnmock('@/api/资料')
    const get = vi.fn()
    vi.doMock('@/api/请求', () => ({ default: { get, put: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
    const 模块 = await import('@/api/资料')
    get.mockResolvedValueOnce({ data: { cheng_gong: true, shu_ju: ai资料 } })
    const 结果 = await 模块.huoQuAiDuiXiangZiLiao(角色甲)
    expect(get).toHaveBeenCalledWith(`/资料/对象/${角色甲}`)
    expect(结果?.bian_hao).toBe('JS0123456789ABCDEF')
    expect(结果?.wei_xin_ming).toBe('知夏')

    get.mockRejectedValueOnce(未找到错误())
    await expect(模块.huoQuAiDuiXiangZiLiao(对方)).resolves.toBeNull()

    get.mockRejectedValueOnce({
      response: { status: 500, data: { cheng_gong: false, code: 'INTERNAL_ERROR' } },
    })
    await expect(模块.huoQuAiDuiXiangZiLiao(对方)).rejects.toBeTruthy()
    vi.doUnmock('@/api/请求')
    vi.resetModules()
  })
})
