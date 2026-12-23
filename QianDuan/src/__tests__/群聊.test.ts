import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { huoQuFanYi } from '@/config/翻译表'

const 路由状态 = vi.hoisted(() => ({
  query: {} as Record<string, string>,
  params: {} as Record<string, string>,
  push: vi.fn(async () => {}),
  replace: vi.fn(async () => {}),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'haoYou', hash: '', params: 路由状态.params, query: 路由状态.query }),
  useRouter: () => ({ push: 路由状态.push, replace: 路由状态.replace, back: vi.fn() }),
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

const 社交桩 = vi.hoisted(() => ({
  huoQuHaoYouLieBiao: vi.fn(async () => [] as unknown[]),
  huoQuShouDaoShenQing: vi.fn(async () => [] as unknown[]),
  huoQuFaChuShenQing: vi.fn(async () => [] as unknown[]),
  souSuoHaoYou: vi.fn(async () => [] as unknown[]),
  faSongHaoYouShenQing: vi.fn(async () => ({ jie_guo: 'yi_fa_song' })),
  jieShouHaoYouShenQing: vi.fn(async () => undefined),
  juJueHaoYouShenQing: vi.fn(async () => undefined),
  shanChuHaoYou: vi.fn(async () => undefined),
  huoQuHeiMingDan: vi.fn(async () => [] as unknown[]),
  laHeiYongHu: vi.fn(async () => ({ jie_chu_hao_you: false })),
  yiChuHeiMingDan: vi.fn(async () => undefined),
  juBaoYongHu: vi.fn(async () => ({ ju_bao_id: 'jb-1' })),
  huoQuYongHuSheZhi: vi.fn(async () => ({})),
  baoCunYinSiSheZhi: vi.fn(async () => undefined),
  huoQuHaoYouWeiDu: vi.fn(async () => ({ lie_biao: [] as unknown[] })),
  biaoJiHaoYouQuanBuYiDu: vi.fn(async () => undefined),
  huoQuHaoYouXiaoXi: vi.fn(async () => ({ lieBiao: [], haiYouGengDuo: false })),
}))

vi.mock('@/api/社交', () => 社交桩)

vi.mock('@/api/通知', () => ({
  huoQuTongZhiLieBiao: vi.fn(async () => ({ lie_biao: [], wei_du_shu: 0, wei_du_fen_lei: {} })),
  biaoJiTongZhiYiDu: vi.fn(async () => undefined),
  biaoJiQuanBuTongZhiYiDu: vi.fn(async () => undefined),
  qingLiSuoYouWeiDuTongZhi: vi.fn(async () => ({ qing_li_shu: 0 })),
  huoQuTongZhiPianHao: vi.fn(async () => ({ dui_xiang: { ai: [], hao_you: [] }, pian_hao: [] })),
  sheZhiTongZhiPianHao: vi.fn(async () => undefined),
}))

const 群聊接口桩 = vi.hoisted(() => ({
  huoQuQunLieBiao: vi.fn(async () => [] as unknown[]),
  huoQuWoDeAiLieBiao: vi.fn(async () => [] as unknown[]),
  chuangJianQun: vi.fn(async () => ({ id: 'qun-new', qun_hao: '123456789', ming_cheng: '测试群' })),
  mianDuiMianJianQun: vi.fn(async () => ({
    qun_id: 'qun-9',
    qun_hao: '987654321',
    ming_cheng: '口令群',
    shi_chuang_jian: true,
  })),
  souSuoQun: vi.fn(),
  shenQingJiaQun: vi.fn(async () => ({ jie_guo: 'dai_shen_he' })),
  huoQuQunXiangQing: vi.fn(),
  huoQuQunChengYuan: vi.fn(async () => [] as unknown[]),
  huoQuQunXiaoXi: vi.fn(async () => ({ lieBiao: [], haiYouGengDuo: false })),
  faSongQunXiaoXi: vi.fn(),
  cheHuiQunXiaoXi: vi.fn(async () => undefined),
  biaoJiQunYiDu: vi.fn(async () => undefined),
  huoQuQunShenQingLieBiao: vi.fn(async () => [] as unknown[]),
  shenPiQunShenQing: vi.fn(async () => undefined),
  faBuQunGongGao: vi.fn(async () => undefined),
  bianJiQunGongGao: vi.fn(async () => undefined),
  shanChuQunGongGao: vi.fn(async () => undefined),
  queRenQunGongGao: vi.fn(async () => 1),
  gengXinQunZiLiao: vi.fn(async () => undefined),
  shangChuanQunTouXiang: vi.fn(async () => '/api/媒体/qun-tou'),
  sheZhiQunChengYuanJiaoSe: vi.fn(async () => undefined),
  sheZhiQunChengYuanJinYan: vi.fn(async () => undefined),
  sheZhiQuanYuanJinYan: vi.fn(async () => undefined),
  sheZhiQunNiCheng: vi.fn(async () => undefined),
  sheZhiWoDeQunSheZhi: vi.fn(async () => undefined),
  yiChuQunChengYuan: vi.fn(async () => undefined),
  yaoQingQunChengYuan: vi.fn(async () => ({ zhi_jie_jia_ru: [], dai_shen_he: [], shi_bai: [] })),
  huoQuQunHeiMingDan: vi.fn(async () => [] as unknown[]),
  yiChuQunHeiMingDan: vi.fn(async () => undefined),
  huoQuQunAiSheZhi: vi.fn(async () => [] as unknown[]),
  sheZhiQunAiZhuDong: vi.fn(async () => undefined),
  zhuanRangQunZhu: vi.fn(async () => undefined),
  jieSanQun: vi.fn(async () => undefined),
  tuiQun: vi.fn(async () => undefined),
  shangChuanQunMeiTi: vi.fn(),
  huoQuQunChongBianYuanWen: vi.fn(async () => ''),
  huoQuQunYaoQingKaPian: vi.fn(),
}))

vi.mock('@/api/群聊', () => 群聊接口桩)

vi.mock('@/api/表情', () => ({
  huoQuWoDeBiaoQing: vi.fn(async () => ({ lie_biao: [] })),
  baoCunBiaoQingPaiXu: vi.fn(async () => undefined),
  shanChuBiaoQing: vi.fn(async () => undefined),
  tianJiaBiaoQing: vi.fn(async () => ({ xiang: {}, yiCunZai: false })),
}))

const 假Socket = vi.hoisted(() => {
  const 处理表: Record<string, Array<(...can: unknown[]) => void>> = {}
  return {
    处理表,
    on: vi.fn((shiJian: string, huiDiao: (...can: unknown[]) => void) => {
      处理表[shiJian] = [...(处理表[shiJian] || []), huiDiao]
    }),
    disconnect: vi.fn(),
    emit: vi.fn(),
    connected: true,
    faChu(shiJian: string, shuJu: unknown) {
      for (const huiDiao of 处理表[shiJian] || []) huiDiao(shuJu)
    },
  }
})

vi.mock('socket.io-client', () => ({ io: vi.fn(() => 假Socket) }))

vi.mock('@/utils/令牌存储', () => ({
  duQuLingPai: () => 'fake-token',
}))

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

vi.mock('@/components/表单/勾选框.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'GouXuanKuang',
      props: { 模型值: Boolean, 文案: String },
      emits: ['update:模型值'],
      setup(props, { emit }) {
        return () =>
          h('label', { class: 'gou-xuan-stub' }, [
            h('input', {
              type: 'checkbox',
              checked: props.模型值,
              onChange: (shiJian: Event) =>
                emit('update:模型值', (shiJian.target as HTMLInputElement).checked),
            }),
            h('span', props.文案 || ''),
          ])
      },
    }),
  }
})

import 好友列表页 from '@/views/好友列表.vue'
import 群聊会话页 from '@/views/群聊会话.vue'
import 群资料页 from '@/views/群资料页.vue'
import { 使用群聊仓库 } from '@/stores/群聊'
import { 使用用户仓库 } from '@/stores/用户'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string =>
  readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

function 造群列表项(覆盖: Record<string, unknown> = {}) {
  return {
    id: 'qun-1',
    qun_hao: '123456789',
    ming_cheng: '测试群',
    tou_xiang: null,
    tou_xiang_qian_si: ['/a.png', '/b.png', '/c.png', '/d.png'],
    cheng_yuan_shu: 4,
    ai_shu: 1,
    wo_jiao_se: '群主',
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

function 造群卡片(覆盖: Record<string, unknown> = {}) {
  return {
    id: 'qun-1',
    qun_hao: '123456789',
    ming_cheng: '测试群',
    tou_xiang: null,
    jian_jie: '一个测试群',
    cheng_yuan_shu: 4,
    cheng_yuan_shang_xian: 200,
    jia_qun_fang_shi: 'yanZhengXiaoXi',
    yan_zheng_wen_ti: '',
    yi_zai_qun: false,
    zai_hei_ming_dan: false,
    ...覆盖,
  }
}

async function 挂载好友列表() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const 包 = mount(好友列表页, {
    global: {
      plugins: [pinia],
      stubs: { teleport: true, YongHuZiLiaoKa: true },
    },
  })
  await flushPromises()
  return 包
}

beforeEach(() => {
  vi.clearAllMocks()
  路由状态.query = {}
  路由状态.push.mockClear()
  路由状态.replace.mockClear()
  if (假Socket.处理表) Object.keys(假Socket.处理表).forEach((k) => delete 假Socket.处理表[k])
  社交桩.huoQuHaoYouLieBiao.mockResolvedValue([])
  社交桩.huoQuShouDaoShenQing.mockResolvedValue([])
  社交桩.huoQuFaChuShenQing.mockResolvedValue([])
  社交桩.huoQuHaoYouWeiDu.mockResolvedValue({ lie_biao: [] })
  群聊接口桩.huoQuQunLieBiao.mockResolvedValue([])
  群聊接口桩.huoQuWoDeAiLieBiao.mockResolvedValue([])
  群聊接口桩.chuangJianQun.mockResolvedValue({ id: 'qun-new', qun_hao: '123456789', ming_cheng: '测试群' })
  群聊接口桩.mianDuiMianJianQun.mockResolvedValue({
    qun_id: 'qun-9',
    qun_hao: '987654321',
    ming_cheng: '口令群',
    shi_chuang_jian: true,
  })
  群聊接口桩.shenQingJiaQun.mockResolvedValue({ jie_guo: 'dai_shen_he' })
})

describe('翻译表 qunLiao 与群通知键', () => {
  it('群聊与群通知键存在且无单省略号、您、波浪号与半角三点', () => {
    const 键们: Array<[string, string]> = [
      ['qunLiao', 'haoYouTab'],
      ['qunLiao', 'qunLiaoTab'],
      ['qunLiao', 'chuangJianQunLiao'],
      ['qunLiao', 'jiaRuQunLiao'],
      ['qunLiao', 'mianDuiMianJianQun'],
      ['qunLiao', 'mianDuiMianShuoMing'],
      ['qunLiao', 'qunGongGao'],
      ['qunLiao', 'qunGongGaoFaBu'],
      ['qunLiao', 'qunGongGaoQueRen'],
      ['qunLiao', 'qunShenQingLieBiao'],
      ['qunLiao', 'qunShenQingJieShou'],
      ['qunLiao', 'qunShenQingJuJueBingLaHei'],
      ['qunLiao', 'qunAiSheZhi'],
      ['qunLiao', 'qunHeiMingDan'],
      ['qunLiao', 'qunZhuanRangQunZhu'],
      ['qunLiao', 'qunJieSanQunLiao'],
      ['qunLiao', 'qunTuiChuQunLiao'],
      ['qunLiao', 'qunTongZhiSanTai'],
      ['qunLiao', 'qunTouXiangShangChuan'],
      ['qunLiao', 'qunHaoXu9Wei'],
      ['tongZhi', 'leiXingQunGongGao'],
      ['tongZhi', 'leiXingQunShenQing'],
      ['tongZhi', 'leiXingQunShenQingJieGuo'],
      ['tongZhi', 'leiXingQunBeiYiChu'],
      ['tongZhi', 'leiXingQunJieSan'],
      ['tongZhi', 'leiXingQunZhuanRang'],
      ['tongZhi', 'leiXingQunTuiQun'],
      ['tongZhi', 'leiXingQunYaoQing'],
      ['tongZhi', 'leiXingQunTiJi'],
      ['tongZhi', 'leiXingQunXiaoXi'],
      ['qunLiao', 'qunYinYong'],
      ['qunLiao', 'qunErWeiMa'],
      ['qunLiao', 'qunErWeiMaShuoMing'],
      ['qunLiao', 'qunErWeiMaShengChengShiBai'],
      ['qunLiao', 'qunYaoQingLianJie'],
      ['qunLiao', 'qunFuZhiLianJie'],
      ['qunLiao', 'qunLianJieYiFuZhi'],
      ['qunLiao', 'qunLianJieFuZhiShiBai'],
    ]
    for (const [类, 键] of 键们) {
      const 值 = huoQuFanYi(类 as never, 键 as never)
      expect(typeof 值, `${类}.${键}`).toBe('string')
      expect(值.length, `${类}.${键}`).toBeGreaterThan(0)
      expect(值, `${类}.${键}`).not.toContain('...')
      expect(值, `${类}.${键}`).not.toMatch(/(?<!…)…(?!…)/)
      expect(值, `${类}.${键}`).not.toContain('您')
      expect(值, `${类}.${键}`).not.toContain('~')
    }
  })
})

describe('路由表与页面就绪登记', () => {
  it('群会话与群资料页路由懒加载并命名，邀请链接重定向到好友页群聊面板', () => {
    const 源 = 读源('router/路由表.ts')
    expect(源).toContain("path: 'qun/jiaru/:qunHao'")
    expect(源).toContain("name: 'qunJiaRu'")
    expect(源).toContain("query: { mianban: 'qun', qunHao: String(to.params.qunHao || '') }")
    expect(源).toContain("path: 'qun/:qunId'")
    expect(源).toContain("name: 'qunLiao'")
    expect(源).toContain("path: 'qun/:qunId/zi-liao'")
    expect(源).toContain("name: 'qunZiLiao'")
    expect(源).toContain("@/views/群聊会话.vue")
    expect(源).toContain("@/views/群资料页.vue")
  })

  it('群会话与群资料页接入页面就绪并登记首屏数据锚点', () => {
    const 就绪源 = 读源('__tests__/逐页就绪上报.test.ts')
    expect(就绪源).toContain("'views/群聊会话.vue'")
    expect(就绪源).toContain("'views/群资料页.vue'")
    expect(就绪源).toContain("['views/群聊会话.vue', 'await 首屏加载()']")
    expect(就绪源).toContain("['views/群资料页.vue', 'await 首屏加载()']")
    for (const 文件 of ['views/群聊会话.vue', 'views/群资料页.vue']) {
      const 源 = 读源(文件)
      expect(源).toContain("from '@/composables/use页面就绪'")
      expect(源).toContain('await 首屏加载()')
      expect(源).toContain('await 首屏就绪()')
    }
  })
})

describe('api/群聊 契约', () => {
  it('群列表、创建、面对面、搜索、申请与已读走对应路径与入参', async () => {
    vi.resetModules()
    const get = vi.fn()
    const post = vi.fn()
    const put = vi.fn()
    const del = vi.fn()
    vi.doMock('@/api/请求', () => ({ default: { get, post, put, delete: del } }))
    const 群聊 = await vi.importActual<typeof import('@/api/群聊')>('@/api/群聊')

    get.mockResolvedValueOnce({ data: { cheng_gong: true, shu_ju: { lie_biao: [{ id: 'qun-1' }] } } })
    expect(await 群聊.huoQuQunLieBiao()).toEqual([{ id: 'qun-1' }])
    expect(get).toHaveBeenCalledWith('/群聊/列表')

    get.mockResolvedValueOnce({ data: { cheng_gong: true, shu_ju: { lie_biao: [{ id: 'js-1' }] } } })
    expect(await 群聊.huoQuWoDeAiLieBiao()).toEqual([{ id: 'js-1' }])
    expect(get).toHaveBeenCalledWith('/群聊/我的AI')

    post.mockResolvedValueOnce({
      data: { cheng_gong: true, shu_ju: { qun: { id: 'qun-2', qun_hao: '123456789', ming_cheng: '新群' } } },
    })
    expect(await 群聊.chuangJianQun({ mingCheng: '新群', yongHuIds: ['u-1'], jiaoSeIds: ['js-1'] })).toEqual({
      id: 'qun-2',
      qun_hao: '123456789',
      ming_cheng: '新群',
    })
    expect(post).toHaveBeenCalledWith('/群聊', { mingCheng: '新群', yongHuIds: ['u-1'], jiaoSeIds: ['js-1'] })

    post.mockResolvedValueOnce({
      data: { cheng_gong: true, shu_ju: { qun_id: 'qun-3', qun_hao: '987654321', ming_cheng: '口令群', shi_chuang_jian: true } },
    })
    expect(await 群聊.mianDuiMianJianQun('1234')).toEqual({
      qun_id: 'qun-3',
      qun_hao: '987654321',
      ming_cheng: '口令群',
      shi_chuang_jian: true,
    })
    expect(post).toHaveBeenCalledWith('/群聊/面对面', { kouLing: '1234' })

    get.mockResolvedValueOnce({ data: { cheng_gong: true, shu_ju: { qun: { id: 'qun-1', qun_hao: '123456789' } } } })
    expect(await 群聊.souSuoQun('123456789')).toEqual({ id: 'qun-1', qun_hao: '123456789' })
    expect(get).toHaveBeenCalledWith('/群聊/搜索', { params: { q: '123456789' } })

    post.mockResolvedValueOnce({
      data: { cheng_gong: true, shu_ju: { jie_guo: 'da_an_cuo_wu', sheng_yu_chong_shi_ci_shu: 1 } },
    })
    expect(await 群聊.shenQingJiaQun('qun-1', { yanZhengDaAn: '红色' })).toEqual({
      jie_guo: 'da_an_cuo_wu',
      sheng_yu_chong_shi_ci_shu: 1,
    })
    expect(post).toHaveBeenCalledWith('/群聊/qun-1/申请', { yanZhengDaAn: '红色' })

    put.mockResolvedValueOnce({ data: { cheng_gong: true, shu_ju: {} } })
    await 群聊.biaoJiQunYiDu('qun-1', 12)
    expect(put).toHaveBeenCalledWith('/群聊/qun-1/已读', { xuHao: 12 })

    put.mockResolvedValueOnce({ data: { cheng_gong: true, shu_ju: {} } })
    await 群聊.cheHuiQunXiaoXi('qun-1', 'm-1')
    expect(put).toHaveBeenCalledWith('/群聊/qun-1/消息/m-1/撤回')

    get.mockResolvedValueOnce({ data: { cheng_gong: true, shu_ju: { yuan_wen: '原文' } } })
    expect(await 群聊.huoQuQunChongBianYuanWen('qun-1', 'm-1')).toBe('原文')
    expect(get).toHaveBeenCalledWith('/群聊/qun-1/消息/m-1/重编原文')

    del.mockResolvedValueOnce({ data: { cheng_gong: true, shu_ju: {} } })
    await 群聊.yiChuQunHeiMingDan('qun-1', 'u-9')
    expect(del).toHaveBeenCalledWith('/群聊/qun-1/黑名单/u-9')
  })
})

describe('stores/群聊 socket 监听', () => {
  it('群消息新、撤回、AI状态、资料变更与解散事件驱动仓库状态', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const 仓库 = 使用群聊仓库()
    仓库.qunLieBiao = [造群列表项({ id: 'qun-1', wei_du_shu: 0 })] as never
    仓库.lianJieSocket()
    expect(假Socket.on).toHaveBeenCalled()

    假Socket.faChu('群消息新', {
      id: 'm-1',
      qun_id: 'qun-1',
      xu_hao: 1,
      fa_song_zhe_id: 'u-1',
      fa_song_zhe_lei_xing: '用户',
      fa_song_zhe_ming: '好友甲',
      fa_song_zhe_tou_xiang: null,
      lei_xing: 'wenben',
      nei_rong: '大家好',
      nei_rong_kuai: [],
      mei_ti_id: null,
      mei_ti_url: null,
      mei_ti_lei_bie: null,
      mei_ti_yuan_shi_wen_jian_ming: null,
      mei_ti_da_xiao_zi_jie: null,
      mei_ti_shi_chang_hao_miao: null,
      mei_ti_kuan: null,
      mei_ti_gao: null,
      ti_ji_yong_hu_ids: [],
      ti_ji_jiao_se_ids: [],
      ti_ji_quan_ti: false,
      shi_xi_tong: false,
      yi_che_hui: false,
      che_hui_zhe_id: null,
      che_hui_zhe_lei_xing: null,
      shi_jian_chuo: 1700000001000,
    })
    expect(仓库.qunLieBiao[0].wei_du_shu).toBe(1)
    expect(仓库.qunLieBiao[0].zui_hou_xiao_xi?.zhai_yao).toBe('大家好')
    expect(仓库.zuiXinQunXiaoXi?.id).toBe('m-1')

    仓库.dangQianQunId = 'qun-1'
    仓库.dangQianXiaoXi = [
      {
        id: 'm-2',
        qun_id: 'qun-1',
        xu_hao: 2,
        fa_song_zhe_id: 'u-2',
        fa_song_zhe_lei_xing: '用户',
        fa_song_zhe_ming: '好友乙',
        fa_song_zhe_tou_xiang: null,
        lei_xing: 'wenben',
        nei_rong: '要撤回的消息',
        nei_rong_kuai: [],
        mei_ti_id: null,
        mei_ti_url: null,
        mei_ti_lei_bie: null,
        mei_ti_yuan_shi_wen_jian_ming: null,
        mei_ti_da_xiao_zi_jie: null,
        mei_ti_shi_chang_hao_miao: null,
        mei_ti_kuan: null,
        mei_ti_gao: null,
        ti_ji_yong_hu_ids: [],
        ti_ji_jiao_se_ids: [],
        ti_ji_quan_ti: false,
        shi_xi_tong: false,
        yi_che_hui: false,
        che_hui_zhe_id: null,
        che_hui_zhe_lei_xing: null,
        shi_jian_chuo: 1700000002000,
      },
    ] as never
    假Socket.faChu('群消息撤回', {
      qun_id: 'qun-1',
      xiao_xi_id: 'm-2',
      che_hui_zhe_id: 'u-1',
      shi_guan_li_yuan: true,
      bei_che_hui_zhe_ming: '好友乙',
    })
    expect(仓库.dangQianXiaoXi[0].yi_che_hui).toBe(true)
    expect(仓库.dangQianXiaoXi[0].che_hui_zhe_lei_xing).toBe('guanliyuan')
    expect(仓库.zuiXinCheHui?.xiao_xi_id).toBe('m-2')

    假Socket.faChu('群AI状态', { qun_id: 'qun-1', jiao_se_id: 'js-1', zhuang_tai: 'zheng_zai_shu_ru' })
    expect(仓库.aiShuRuBiao['js-1']).toBe(true)
    假Socket.faChu('群AI状态', { qun_id: 'qun-1', jiao_se_id: 'js-1', zhuang_tai: 'kong_xian' })
    expect(仓库.aiShuRuBiao['js-1']).toBe(false)

    假Socket.faChu('群公告新', { qun_id: 'qun-1', gong_gao_id: 'g-1' })
    expect(仓库.zuiXinGongGao?.gong_gao_id).toBe('g-1')
    假Socket.faChu('群申请新', { qun_id: 'qun-1' })
    expect(仓库.zuiXinShenQing?.qun_id).toBe('qun-1')

    假Socket.faChu('群资料变更', { qun_id: 'qun-1', dong_zuo: 'jie_san' })
    expect(仓库.qunLieBiao.find((x) => x.id === 'qun-1')).toBeUndefined()
  })
})

describe('好友列表：好友与群聊 tab、群列表与建群加群', () => {
  it('默认好友 tab，切到群聊 tab 后展示群号搜索、创建/加入按钮与群列表九宫格', async () => {
    群聊接口桩.huoQuQunLieBiao.mockResolvedValue([
      造群列表项({
        id: 'qun-1',
        ming_cheng: '置顶群',
        zhi_ding: true,
        wei_du_shu: 3,
        zui_hou_xiao_xi: {
          zhai_yao: '晚上好',
          fa_song_zhe_ming: '好友甲',
          lei_xing: 'wenben',
          shi_jian_chuo: 1700000000000,
          shi_xi_tong: false,
          yi_che_hui: false,
        },
      }),
      造群列表项({ id: 'qun-2', ming_cheng: '普通群', wo_jiao_se: '成员', zui_hou_shi_jian: 1700000005000 }),
    ])
    const 包 = await 挂载好友列表()
    expect(包.find('[data-testid="hao-you-tab-hao-you"]').attributes('aria-selected')).toBe('true')
    expect(包.find('[data-testid="hao-you-sou-suo"]').exists()).toBe(true)
    expect(包.find('[data-testid="qun-sou-suo"]').exists()).toBe(false)
    expect(群聊接口桩.huoQuQunLieBiao).not.toHaveBeenCalled()

    await 包.get('[data-testid="hao-you-tab-qun"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.huoQuQunLieBiao).toHaveBeenCalledTimes(1)
    expect(包.find('[data-testid="qun-sou-suo"]').exists()).toBe(true)
    expect(包.find('[data-testid="qun-chuangjian-rukou"]').exists()).toBe(true)
    expect(包.find('[data-testid="qun-jiaru-rukou"]').exists()).toBe(true)
    expect(包.find('[data-testid="hao-you-sou-suo"]').exists()).toBe(false)

    const 条目们 = 包.findAll('.qun-tiao')
    expect(条目们).toHaveLength(2)
    expect(条目们[0].text()).toContain('置顶群')
    expect(条目们[0].text()).toContain(huoQuFanYi('qunLiao', 'qunZhiDing'))
    expect(条目们[0].find('.qun-touxiang-jiugong').exists()).toBe(true)
    expect(条目们[0].find('.qun-tiao-weidu').text()).toBe('3')
    expect(条目们[0].text()).toContain('好友甲: 晚上好')
    expect(条目们[1].text()).toContain('普通群')

    await 包.get('[data-testid="qun-tiao-qun-1"]').trigger('click')
    expect(路由状态.push).toHaveBeenCalledWith('/qun/qun-1')
  })

  it('群号搜索校验 9 位数字，搜到后按验证方式打开加群弹窗并提交验证消息', async () => {
    群聊接口桩.souSuoQun.mockResolvedValue(造群卡片())
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-tab-qun"]').trigger('click')
    await flushPromises()

    await 包.get('[data-testid="qun-sou-suo"]').setValue('123')
    await 包.get('[data-testid="qun-sou-suo-an"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.souSuoQun).not.toHaveBeenCalled()
    expect(包.text()).toContain(huoQuFanYi('qunLiao', 'qunHaoXu9Wei'))

    await 包.get('[data-testid="qun-sou-suo"]').setValue('123456789')
    await 包.get('[data-testid="qun-sou-suo-an"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.souSuoQun).toHaveBeenCalledWith('123456789')
    const 结果 = 包.get('[data-testid="qun-sou-suo-jie-guo"]')
    expect(结果.text()).toContain('测试群')
    expect(结果.text()).toContain(huoQuFanYi('qunLiao', 'jiaRuFangShiYanZhengXiaoXi'))

    await 包.get('[data-testid="qun-sousuo-jiaru"]').trigger('click')
    await flushPromises()
    const 弹窗 = 包.get('.fu-ceng-stub')
    expect(弹窗.text()).toContain('测试群')
    await 包.get('[data-testid="qun-jiaru-xiaoxi"]').setValue('我是小王')
    await 包.get('[data-testid="qun-jiaru-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.shenQingJiaQun).toHaveBeenCalledWith('qun-1', { yanZhengXiaoXi: '我是小王' })
    expect(包.text()).toContain(huoQuFanYi('qunLiao', 'shenQingYiTiJiao'))
  })

  it('问题验证：空答案拦截，答错提示可重试，答对自动通过并进入群聊', async () => {
    群聊接口桩.souSuoQun.mockResolvedValue(
      造群卡片({ jia_qun_fang_shi: 'wenTiYanZheng', yan_zheng_wen_ti: '暗号是什么' }),
    )
    群聊接口桩.shenQingJiaQun
      .mockResolvedValueOnce({ jie_guo: 'da_an_cuo_wu', sheng_yu_chong_shi_ci_shu: 1 })
      .mockResolvedValueOnce({ jie_guo: 'zi_dong_tong_guo' })
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-tab-qun"]').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="qun-sou-suo"]').setValue('123456789')
    await 包.get('[data-testid="qun-sou-suo-an"]').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="qun-sousuo-jiaru"]').trigger('click')
    await flushPromises()
    expect(包.get('.fu-ceng-stub').text()).toContain('暗号是什么')

    await 包.get('[data-testid="qun-jiaru-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.shenQingJiaQun).not.toHaveBeenCalled()
    expect(包.text()).toContain(huoQuFanYi('qunLiao', 'qingTianXieDaAn'))

    await 包.get('[data-testid="qun-jiaru-daan"]').setValue('错')
    await 包.get('[data-testid="qun-jiaru-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.shenQingJiaQun).toHaveBeenLastCalledWith('qun-1', { yanZhengDaAn: '错' })
    expect(包.text()).toContain(huoQuFanYi('qunLiao', 'daAnCuoWuHaiKeChongShi'))

    await 包.get('[data-testid="qun-jiaru-daan"]').setValue('对')
    await 包.get('[data-testid="qun-jiaru-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.shenQingJiaQun).toHaveBeenLastCalledWith('qun-1', { yanZhengDaAn: '对' })
    expect(路由状态.push).toHaveBeenCalledWith('/qun/qun-1')
  })

  it('建群弹窗：选好友与我的AI、校验群名与好友，创建后进入群聊', async () => {
    社交桩.huoQuHaoYouLieBiao.mockResolvedValue([
      { id: 'u-1', yong_hu_ming: 'jia', ni_cheng: '好友甲', tou_xiang: null, qian_ming: null },
    ])
    群聊接口桩.huoQuWoDeAiLieBiao.mockResolvedValue([
      { id: 'js-1', ming_cheng: '我的AI甲', tou_xiang: null, mbti: 'INFP', xing_bie: '女', shi_fou_zha_xing: false },
    ])
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-tab-qun"]').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="qun-chuangjian-rukou"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.huoQuWoDeAiLieBiao).toHaveBeenCalled()
    const 弹窗 = 包.get('.fu-ceng-stub')
    expect(弹窗.text()).toContain('好友甲')
    expect(弹窗.text()).toContain('我的AI甲')

    await 包.get('[data-testid="qun-chuangjian-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.chuangJianQun).not.toHaveBeenCalled()
    expect(包.text()).toContain(huoQuFanYi('qunLiao', 'qingTianQunMing'))

    await 包.get('[data-testid="qun-chuangjian-ming"]').setValue('周末开黑群')
    await 包.get('[data-testid="qun-chuangjian-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.chuangJianQun).not.toHaveBeenCalled()
    expect(包.text()).toContain(huoQuFanYi('qunLiao', 'qingXuanHaoYou'))

    const 勾选们 = 包.findAll('.gou-xuan-stub')
    const 好友勾选 = 勾选们.find((x) => x.text().includes('好友甲'))
    const AI勾选 = 勾选们.find((x) => x.text().includes('我的AI甲'))
    expect(好友勾选).toBeTruthy()
    expect(AI勾选).toBeTruthy()
    await 好友勾选!.find('input').setValue(true)
    await AI勾选!.find('input').setValue(true)
    await 包.get('[data-testid="qun-chuangjian-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.chuangJianQun).toHaveBeenCalledWith({
      mingCheng: '周末开黑群',
      yongHuIds: ['u-1'],
      jiaoSeIds: ['js-1'],
    })
    expect(路由状态.push).toHaveBeenCalledWith('/qun/qun-new')
  })

  it('面对面建群：校验 4 到 6 位数字口令，提交后进入口令群聊', async () => {
    const 包 = await 挂载好友列表()
    await 包.get('[data-testid="hao-you-tab-qun"]').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="qun-chuangjian-rukou"]').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="qun-chuangjian-tab-mianduimian"]').trigger('click')
    await flushPromises()
    await 包.get('[data-testid="qun-mianduimian-kouling"]').setValue('12')
    await 包.get('[data-testid="qun-mianduimian-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.mianDuiMianJianQun).not.toHaveBeenCalled()
    expect(包.text()).toContain(huoQuFanYi('qunLiao', 'mianDuiMianKouLingCuoWu'))

    await 包.get('[data-testid="qun-mianduimian-kouling"]').setValue('1234')
    await 包.get('[data-testid="qun-mianduimian-tijiao"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.mianDuiMianJianQun).toHaveBeenCalledWith('1234')
    expect(路由状态.push).toHaveBeenCalledWith('/qun/qun-9')
  })

  it('query 指定群聊面板与群号时自动切 tab 并搜索', async () => {
    路由状态.query = { mianban: 'qun', qunHao: '123456789' }
    群聊接口桩.souSuoQun.mockResolvedValue(造群卡片())
    const 包 = await 挂载好友列表()
    await flushPromises()
    expect(包.find('[data-testid="hao-you-qun-mian-ban"]').exists()).toBe(true)
    expect(包.get('[data-testid="hao-you-tab-qun"]').attributes('aria-selected')).toBe('true')
    expect(群聊接口桩.souSuoQun).toHaveBeenCalledWith('123456789')
    expect(包.find('[data-testid="qun-sou-suo-jie-guo"]').exists()).toBe(true)
  })
})

describe('群会话页与群资料页源码契约', () => {
  it('群会话页：九宫格群头像、公告条、@ 选择器、AI 输入提示、新消息浮标、撤回重编与资料入口', () => {
    const 源 = 读源('views/群聊会话.vue')
    expect(源).toContain('qun-touxiang-jiugong')
    expect(源).toContain('data-testid="qun-zi-liao-ru-kou"')
    expect(源).toContain('data-testid="qun-gonggao-tiao"')
    expect(源).toContain('data-testid="qun-gonggao-que-ren"')
    expect(源).toContain('data-testid="qun-tiji-an"')
    expect(源).toContain('data-testid="qun-tiji-quanti"')
    expect(源).toContain('qunTiJiQuanTiWuQuanXian')
    expect(源).toContain('data-testid="qun-xin-xiaoxi"')
    expect(源).toContain('qun-zhengzai-shuru')
    expect(源).toContain('qun-chehui-tishi')
    expect(源).toContain('qun-chongbian-an')
    expect(源).toContain('data-testid="qun-tupian-an"')
    expect(源).toContain('data-testid="qun-wenjian-an"')
    expect(源).toContain('data-testid="qun-fasong-an"')
    expect(源).toContain('shangChuanQunMeiTi')
    expect(源).toContain('huoQuQunChongBianYuanWen')
    expect(源).toContain('群聊仓库.lianJieSocket()')
    expect(源).toContain('群聊仓库.sheZhiDangQianYongHu(')
    expect(源).toContain('/zi-liao')
    expect(源).toContain('data-testid="qun-yuyin-an"')
    expect(源).toContain('data-testid="qun-biaoqing-an"')
    expect(源).toContain('qun-yinyong-')
    expect(源).toContain('qun-tiji-qianzhui')
    expect(源).toContain('YinYongTiao')
    expect(源).toContain('YinYongQiPaoKuai')
    expect(源).toContain('YuYinLuYinTiao')
    expect(源).toContain('BiaoQingMianBan')
    expect(源).toContain('use录音')
    expect(源).toContain('chuLiGongGaoZiDongTanChuang')
  })

  it('群资料页：群头像上传、公告发布确认、成员管理、申请审批、AI 设置、黑名单、邀请、转让、退群解散', () => {
    const 源 = 读源('views/群资料页.vue')
    expect(源).toContain('data-testid="qun-touxiang-shangchuan"')
    expect(源).toContain('data-testid="qun-gonggao-fabu"')
    expect(源).toContain('data-testid="qun-gonggao-tijiao"')
    expect(源).toContain('data-testid="qun-shenqing-kuai"')
    expect(源).toContain('qun-shenqing-jieshou-')
    expect(源).toContain('qun-shenqing-jujue-')
    expect(源).toContain('qun-shenqing-jujue-lahei-')
    expect(源).toContain('data-testid="qun-ai-shezhi-kuai"')
    expect(源).toContain('data-testid="qun-heimingdan-kuai"')
    expect(源).toContain('data-testid="qun-yaoqing-rukou"')
    expect(源).toContain('data-testid="qun-zhuanrang-rukou"')
    expect(源).toContain('data-testid="qun-tuichu"')
    expect(源).toContain('data-testid="qun-jiesan"')
    expect(源).toContain('qun-jiaqun-fangshi-')
    expect(源).toContain('qun-santai-')
    expect(源).toContain('data-testid="qun-nicheng-baocun"')
    expect(源).toContain('data-testid="qun-ziliao-baocun"')
    expect(源).toContain('data-testid="qun-queren-tijiao"')
    expect(源).toContain('qunYiChuBingLaHei')
    expect(源).toContain('qunShenQingAiRenShe')
    expect(源).toContain('qunShenQingAiXiTong')
    expect(源).toContain('data-testid="qun-erweima"')
    expect(源).toContain('data-testid="qun-yaoqing-lianjie"')
    expect(源).toContain('data-testid="qun-fuzhi-lianjie"')
    expect(源).toContain('shengChengQrMa')
    expect(源).toContain('群聊仓库.lianJieSocket()')
    expect(源).toContain('群聊仓库.sheZhiDangQianYongHu(')
  })

  it('通知页面识别群通知类型并跳转到群会话或群资料页', () => {
    const 源 = 读源('views/通知页面.vue')
    expect(源).toContain('function shiQunLeiXing')
    expect(源).toContain("leiXing === 'qunGongGao'")
    expect(源).toContain("leiXing === 'qunShenQing'")
    expect(源).toContain("leiXing === 'qunShenQingJieGuo'")
    expect(源).toContain("leiXing === 'qunBeiYiChu'")
    expect(源).toContain("leiXing === 'qunJieSan'")
    expect(源).toContain("leiXing === 'qunZhuanRang'")
    expect(源).toContain("leiXing === 'qunTuiQun'")
    expect(源).toContain("lu.path.startsWith('/qun/')")
    expect(源).toContain('`/qun/${muBiao}/zi-liao`')
    expect(源).toContain('`/qun/${muBiao}`')
    expect(源).not.toContain('qunLiaoZanWeiKaiFang')
  })
})

describe('群会话页与群资料页挂载行为', () => {
  const 群ID = 'qun-1'
  const 甲 = '11111111-1111-4111-8111-111111111111'
  const 乙 = '22222222-2222-4222-8222-222222222222'
  const 角色甲 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

  function 造成员(覆盖: Record<string, unknown> = {}) {
    return {
      id: 'cy-1',
      qun_id: 群ID,
      cheng_yuan_lei_xing: '用户',
      yong_hu_id: 甲,
      jiao_se_id: null,
      jiao_se_gui_shu_yong_hu_id: null,
      jiao_se: '群主',
      qun_ni_cheng: '群主大大',
      ni_cheng: '甲甲',
      tou_xiang: null,
      jin_yan_zhi: null,
      jin_yan_zhong: false,
      jia_ru_fang_shi: '创建',
      jia_ru_shi_jian: 1,
      shi_wo_de_ai: false,
      zhi_dong_fa_yan: false,
      mbti: '',
      xing_bie: '',
      shi_fou_zha_xing: false,
      dui_ju_mo_shi: '',
      ...覆盖,
    }
  }

  function 造公告(覆盖: Record<string, unknown> = {}) {
    return {
      id: 'g-1',
      qun_id: 群ID,
      fa_bu_zhe_id: 甲,
      fa_bu_zhe_ming: '甲甲',
      nei_rong: '群规第一条',
      zhi_ding: true,
      xu_yao_que_ren: true,
      fa_song_gei_xin_cheng_yuan: false,
      que_ren_shu: 0,
      wo_yi_que_ren: false,
      chuang_jian_shi_jian: 1,
      geng_xin_shi_jian: 1,
      ...覆盖,
    }
  }

  function 造群详情(公告们: unknown[] = [], 覆盖: Record<string, unknown> = {}) {
    return {
      id: 群ID,
      qun_hao: '123456789',
      ming_cheng: '测试群',
      tou_xiang: null,
      jian_jie: '',
      qun_zhu_id: 甲,
      qun_zhu_ming: '甲甲',
      cheng_yuan_shu: 3,
      ai_shu: 1,
      cheng_yuan_shang_xian: 200,
      jia_qun_fang_shi: 'wenTiYanZheng',
      yan_zheng_wen_ti: '口令',
      yan_zheng_da_an: '开黑',
      yun_xu_cheng_yuan_yao_qing: true,
      ke_bei_sou_suo: true,
      quan_yuan_jin_yan: false,
      jin_zhi_gai_qun_ni_cheng: false,
      chuang_jian_shi_jian: 1,
      wo: {
        cheng_yuan_id: 'cy-1',
        jiao_se: '群主',
        qun_ni_cheng: '群主大大',
        zhi_ding: false,
        mian_da_rao: false,
        tong_zhi_san_tai: 'genSui',
        shi_qun_zhu: true,
        shi_guan_li_yuan: true,
        zui_hou_yi_du_xu_hao: 0,
      },
      gong_gao_zhi_ding: 公告们[0] ?? null,
      gong_gao_zui_xin: 公告们[0] ?? null,
      gong_gao_lie_biao: 公告们,
      wo_de_ai: [],
      ...覆盖,
    }
  }

  function 造消息(覆盖: Record<string, unknown> = {}) {
    return {
      id: 'm-1',
      xu_hao: 1,
      qun_id: 群ID,
      fa_song_zhe_lei_xing: 'yonghu',
      fa_song_zhe_id: 乙,
      fa_song_zhe_ming: '小乙同学',
      fa_song_zhe_tou_xiang: null,
      fa_song_zhe_jiao_se: '成员',
      qun_ni_cheng: '小乙同学',
      nei_rong: '普通消息',
      lei_xing: 'wenben',
      nei_rong_kuai: [],
      bei_yong_xiao_xi_id: null,
      mei_ti_id: null,
      mei_ti_url: null,
      mei_ti_lei_bie: null,
      mei_ti_yuan_shi_wen_jian_ming: null,
      mei_ti_da_xiao_zi_jie: null,
      mei_ti_shi_chang_hao_miao: null,
      mei_ti_kuan: null,
      mei_ti_gao: null,
      yi_che_hui: false,
      che_hui_zhe_id: null,
      che_hui_zhe_lei_xing: '',
      ti_ji_yong_hu_ids: [],
      ti_ji_jiao_se_ids: [],
      ti_ji_quan_ti: false,
      shi_jian_chuo: 1700000000000,
      shi_xi_tong: false,
      ...覆盖,
    }
  }

  function 设当前用户() {
    const 用户仓库 = 使用用户仓库()
    用户仓库.dangQianYongHu = { id: 甲, ni_cheng: '甲甲' } as never
  }

  async function 挂载群会话(消息们: unknown[], 公告们: unknown[] = []) {
    路由状态.params = { qunId: 群ID }
    const pinia = createPinia()
    setActivePinia(pinia)
    设当前用户()
    群聊接口桩.huoQuQunXiangQing.mockResolvedValue(造群详情(公告们))
    群聊接口桩.huoQuQunChengYuan.mockResolvedValue([
      造成员(),
      造成员({ id: 'cy-2', yong_hu_id: 乙, jiao_se: '成员', qun_ni_cheng: '小乙同学', ni_cheng: '乙乙' }),
      造成员({
        id: 'cy-3',
        cheng_yuan_lei_xing: '角色',
        yong_hu_id: null,
        jiao_se_id: 角色甲,
        jiao_se: '成员',
        qun_ni_cheng: '',
        ni_cheng: '暖暖',
        tou_xiang: '/api/媒体/nuan',
      }),
    ])
    群聊接口桩.huoQuQunXiaoXi.mockResolvedValue({ lieBiao: 消息们, haiYouGengDuo: false })
    const 包 = mount(群聊会话页, { global: { plugins: [pinia], stubs: { teleport: true } } })
    await flushPromises()
    return 包
  }

  async function 挂载群资料() {
    路由状态.params = { qunId: 群ID }
    const pinia = createPinia()
    setActivePinia(pinia)
    设当前用户()
    群聊接口桩.huoQuQunXiangQing.mockResolvedValue(造群详情())
    群聊接口桩.huoQuQunChengYuan.mockResolvedValue([
      造成员(),
      造成员({ id: 'cy-2', yong_hu_id: 乙, jiao_se: '成员', qun_ni_cheng: '小乙同学', ni_cheng: '乙乙' }),
      造成员({
        id: 'cy-3',
        cheng_yuan_lei_xing: '角色',
        yong_hu_id: null,
        jiao_se_id: 角色甲,
        jiao_se: '成员',
        qun_ni_cheng: '',
        ni_cheng: '暖暖',
        tou_xiang: '/api/媒体/nuan',
      }),
    ])
    群聊接口桩.huoQuQunXiaoXi.mockResolvedValue({ lieBiao: [], haiYouGengDuo: false })
    群聊接口桩.huoQuQunShenQingLieBiao.mockResolvedValue([])
    群聊接口桩.huoQuQunHeiMingDan.mockResolvedValue([])
    群聊接口桩.huoQuQunAiSheZhi.mockResolvedValue([])
    群聊接口桩.huoQuWoDeAiLieBiao.mockResolvedValue([])
    const 包 = mount(群资料页, { global: { plugins: [pinia], stubs: { teleport: true } } })
    await flushPromises()
    return 包
  }

  it('群消息显示群昵称、群主角色标、管理员撤回提示与 @ 前缀', async () => {
    const 包 = await 挂载群会话([
      造消息({ id: 'm-1', xu_hao: 1 }),
      造消息({
        id: 'm-2',
        xu_hao: 2,
        fa_song_zhe_id: 乙,
        fa_song_zhe_ming: '乙乙',
        fa_song_zhe_jiao_se: '管理员',
        qun_ni_cheng: '小乙同学',
        nei_rong: '全体注意',
        ti_ji_quan_ti: true,
      }),
      造消息({
        id: 'm-3',
        xu_hao: 3,
        yi_che_hui: true,
        nei_rong: '',
        che_hui_zhe_id: 甲,
        che_hui_zhe_lei_xing: 'guanliyuan',
      }),
    ])
    const 第一条 = 包.get('[data-testid="qun-xiaoxi-m-1"]')
    expect(第一条.text()).toContain('小乙同学')
    const 第二条 = 包.get('[data-testid="qun-xiaoxi-m-2"]')
    expect(第二条.text()).toContain('管理员')
    expect(第二条.text()).toContain('@全体成员')
    const 第三条 = 包.get('[data-testid="qun-xiaoxi-m-3"]')
    expect(第三条.text()).toContain('管理员撤回了小乙同学的消息')
    包.unmount()
  })

  it('引用回复：点击引用显示引用条，发送时携带被引用消息 ID', async () => {
    群聊接口桩.faSongQunXiaoXi.mockResolvedValue(
      造消息({ id: 'm-9', xu_hao: 9, nei_rong: '回复你', bei_yong_xiao_xi_id: 'm-1' }),
    )
    const 包 = await 挂载群会话([造消息({ id: 'm-1', xu_hao: 1 })])
    await 包.get('[data-testid="qun-yinyong-m-1"]').trigger('click')
    await flushPromises()
    expect(包.find('.yinyong-tiao').exists()).toBe(true)
    expect(包.get('.yinyong-tiao').text()).toContain('普通消息')
    await 包.get('[data-testid="qun-shuru-kuang"]').setValue('回复你')
    await 包.get('[data-testid="qun-fasong-an"]').trigger('click')
    await flushPromises()
    expect(群聊接口桩.faSongQunXiaoXi).toHaveBeenCalledWith(
      群ID,
      expect.objectContaining({ neiRong: '回复你', beiYongXiaoXiId: 'm-1' }),
    )
    expect(包.find('.yinyong-tiao').exists()).toBe(false)
    包.unmount()
  })

  it('表情面板插入表情到输入框，语音按钮切换到按住说话', async () => {
    const 包 = await 挂载群会话([造消息()])
    await 包.get('[data-testid="qun-biaoqing-an"]').trigger('click')
    await flushPromises()
    expect(包.find('.emoji-mianban').isVisible()).toBe(true)
    const 表情按钮 = 包.findAll('.emoji-xiangmu')[0]
    expect(表情按钮.exists()).toBe(true)
    await 表情按钮.trigger('click')
    await flushPromises()
    expect((包.get('[data-testid="qun-shuru-kuang"]').element as HTMLTextAreaElement).value).toContain('😀')
    await 包.get('[data-testid="qun-yuyin-an"]').trigger('click')
    await flushPromises()
    expect(包.find('[data-testid="qun-yuyin-anzhu"]').exists()).toBe(true)
    expect(包.find('[data-testid="qun-shuru-kuang"]').exists()).toBe(false)
    包.unmount()
  })

  it('进入群聊自动弹出公告对话框，真人头像点击跳转对象信息页', async () => {
    const 包 = await 挂载群会话([造消息({ id: 'm-1', xu_hao: 1 })], [造公告()])
    expect(包.find('[data-testid="qun-gonggao-g-1"]').exists()).toBe(true)
    路由状态.push.mockClear()
    await 包.get('[data-testid="qun-xiaoxi-m-1"] .qun-touxiang-an').trigger('click')
    expect(路由状态.push).toHaveBeenCalledWith(`/dui-xiang-xin-xi/${乙}`)
    包.unmount()
  })

  it('群资料页：文本输入带自动填充语义、群二维码与邀请链接、成员头像跳转、socket 实时刷新', async () => {
    const 写剪贴板 = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: 写剪贴板 },
      configurable: true,
    })
    const 包 = await 挂载群资料()
    for (const 标识 of ['qun-nicheng-shuru', 'qun-ming-shuru', 'qun-jianjie-shuru', 'qun-wenti-shuru', 'qun-daan-shuru']) {
      expect(包.get(`[data-testid="${标识}"]`).attributes('autocomplete'), 标识).toBe('off')
    }
    expect(包.find('[data-testid="qun-erweima"] svg').exists()).toBe(true)
    expect(包.get('[data-testid="qun-yaoqing-lianjie"]').text()).toContain('/qun/jiaru/123456789')
    await 包.get('[data-testid="qun-fuzhi-lianjie"]').trigger('click')
    await flushPromises()
    expect(写剪贴板).toHaveBeenCalledWith(expect.stringContaining('/qun/jiaru/123456789'))
    expect(包.text()).toContain('链接已复制')

    路由状态.push.mockClear()
    await 包.get('[data-testid="qun-chengyuan-cy-2"] .qun-chengyuan-touxiang-an').trigger('click')
    expect(路由状态.push).toHaveBeenCalledWith(`/dui-xiang-xin-xi/${乙}`)
    await 包.get('[data-testid="qun-chengyuan-cy-3"] .qun-chengyuan-touxiang-an').trigger('click')
    expect(路由状态.push).toHaveBeenCalledWith(`/dui-xiang-xin-xi/${角色甲}`)

    const 刷新前 = 群聊接口桩.huoQuQunXiangQing.mock.calls.length
    假Socket.faChu('群成员变更', { qun_id: 群ID, dong_zuo: 'jia_ru' })
    await flushPromises()
    expect(群聊接口桩.huoQuQunXiangQing.mock.calls.length).toBeGreaterThan(刷新前)
    包.unmount()
  })
})
