import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { AIYinQingShuChu, DuiHuaLiShiXiang } from '../../types'

const 历史消息桩 = vi.hoisted(() => ({ lieBiao: [] as DuiHuaLiShiXiang[] }))

vi.mock('../AI引擎', () => ({ yunXingAIYinQing: vi.fn() }))
vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(async () => ({ id: 'm-out' })),
  huoQuAIJiaoSeXinXi: vi.fn(async () => ({
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    wei_xin_ming: '糖糖',
    ming_zi: '糖糖',
    xing_bie: 'nv',
    mbti_lei_xing: 'ENFP',
    ie_lei_xing: 'E',
    re_shen_lei_xing: '快热',
    nian_ling: 21,
    shen_fen: '',
    wai_mao: '',
    xing_ge: '活泼',
    bei_jing_gu_shi: '',
    xi_hao: [],
    yan_yu_feng_ge: '活泼',
    xing_wei_te_dian: '',
    tou_xiang: '',
    xi_huan_de_lei_xing: '',
    jia_ting_bei_jing: '',
    qing_gan_jing_li: '',
    shi_fou_zha_xing: false,
    shi_jie_xin_xi: {},
    ba_da_mo_kuai: {
      ji_ben_xin_xi: '',
      wai_mao: '',
      xing_ge: '',
      bei_jing: '',
      yan_yu: '',
      xing_wei: '',
      guan_xi: '',
      xi_tong_ti_shi: '',
    },
    hua_shu: [],
  })),
  huoQuZuiJinDuiHuaLiShi: vi.fn(async () => 历史消息桩.lieBiao),
}))
vi.mock('../好感度', () => ({
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 400 })),
  gengXinHaoGanDu: vi.fn(async () => undefined),
}))
vi.mock('../消息', async (importOriginal) => {
  const shiJi = await importOriginal<typeof import('../消息')>()
  return { ...shiJi, 保存角色XiaoXi: vi.fn(async () => ({ id: 'm-out' })) }
})
vi.mock('../认证', () => ({ 按ID查用户: vi.fn(async () => null) }))
vi.mock('../夺舍', () => ({ jiaoSeShiFouBeiDuoShe: vi.fn(async () => false) }))
vi.mock('../好感度评判', () => ({ pingPanHaoGanDuPiLiangNei: vi.fn(), pingPanXiuFu: vi.fn() }))
vi.mock('../沉默判定', () => ({
  沉默配置: { 连续沉默最多次数: 1 },
  是问句: vi.fn(() => false),
  是纯应答词: vi.fn(() => false),
  算回应必要性等级: vi.fn(() => 2),
  升级等级: vi.fn(() => 2),
  可不回: vi.fn(() => false),
  算时光秒: vi.fn(() => 2),
  转换时光毫秒: vi.fn(() => 2000),
}))
vi.mock('../承诺兑现', () => ({
  提取承诺: vi.fn(async () => undefined),
  获取未兑现承诺: vi.fn(async () => []),
  获取到期未兑现承诺: vi.fn(async () => []),
  构建承诺注入: vi.fn(() => ''),
}))
vi.mock('../角色日程', () => ({
  zhengZeRiQi: vi.fn(() => ({ riQi: '2026-01-01', xingQi: 4 })),
  duQuRiCheng: vi.fn(async () => null),
  quDangQianHuoDong: vi.fn(() => null),
  renDingKeNengXing: vi.fn(() => 'xian'),
  riChengMiaoShu: vi.fn(() => ''),
}))
vi.mock('../当前心情', () => ({
  duQuDangQianXinQing: vi.fn(async () => null),
  jieGuoXinQing: vi.fn(() => ({ ming: null, qiangDu: 0 })),
  xieRuDangQianXinQing: vi.fn(async () => undefined),
}))
vi.mock('../胜利失败条件', () => ({
  jianCeYongHuXiaoXiBingChuLi: vi.fn(async () => null),
  chuLiAIHuiFuHouJieShuJianCha: vi.fn(async () => null),
  chuLiYouXiJieShu: vi.fn(),
  结算暂存神经病: vi.fn(async () => null),
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuSocketShiJian: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuHaoGanDuBianHua: vi.fn(),
}))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
  },
}))

import { AI回复调度器, sheZhiCeShiTiaoGuo } from '../AI回复调度器'
import { yunXingAIYinQing } from '../AI引擎'
import { debug日志 } from '../../utils/debug日志'

function 造撤回消息(
  buFen: Partial<DuiHuaLiShiXiang> = {},
): DuiHuaLiShiXiang {
  return {
    id: 'w-1',
    fa_song_zhe_lei_xing: 'yonghu',
    fa_song_zhe_ming: '对方',
    nei_rong: '对方撤回了一条消息',
    shi_jian: '12:00',
    yi_che_hui: true,
    yuanShiNeiRong: '其实我今天很难受',
    ...buFen,
  }
}

function 造调度器() {
  const emit = vi.fn()
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const 调度器 = new AI回复调度器('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'E', io, 'JS3240C0103E80AE41')
  const 内部 = 调度器 as unknown as Record<string, unknown>
  return { 调度器, 内部, emit }
}

async function 跑一轮(内部: Record<string, unknown>, 驱动ID: string | null): Promise<void> {
  await (内部.触发AI处理 as (gouDongXiaoXiId: string | null) => Promise<void>)(驱动ID)
}

beforeEach(() => {
  sheZhiCeShiTiaoGuo(true)
  vi.clearAllMocks()
  历史消息桩.lieBiao = [造撤回消息()]
  vi.mocked(yunXingAIYinQing).mockResolvedValue({
    xiao_xi_lie_biao: [],
    shi_fou_hui_fu: false,
    shi_fou_che_hui: false,
    jiang_ji_mo_shi: false,
  } satisfies AIYinQingShuChu)
})

describe('Y5 撤回由 AI 自主判断，代码不代替它沉默', () => {
  it('本轮驱动消息已撤回时仍然进入 AI 生成，不被硬编码拦下', async () => {
    const { 内部 } = 造调度器()
    await 跑一轮(内部, 'w-1')
    expect(vi.mocked(yunXingAIYinQing)).toHaveBeenCalledTimes(1)
  })

  it('交给 AI 的输入里带着撤回原文，AI 能看见撤回状态本身', async () => {
    const { 内部 } = 造调度器()
    await 跑一轮(内部, 'w-1')
    const 输入 = vi.mocked(yunXingAIYinQing).mock.calls[0][0]
    expect(输入.dui_hua_li_shi.some((xiang) => xiang.yi_che_hui === true)).toBe(true)
    expect(String(输入.yong_hu_xin_xiao_xi)).toContain('（已撤回）')
    expect(String(输入.yong_hu_xin_xiao_xi)).toContain('其实我今天很难受')
  })

  it('撤回信息注入留下 debug 级记录，说明注入了哪些要素', async () => {
    const { 内部 } = 造调度器()
    await 跑一轮(内部, 'w-1')
    const 撤回日志 = vi
      .mocked(debug日志.debug)
      .mock.calls.find((tiao) => String(tiao[1]).includes('撤回要素'))
    expect(撤回日志).toBeDefined()
    const 详情 = 撤回日志![2]?.xiang_qing as Record<string, unknown>
    expect(详情.che_hui_tiao_shu).toBe(1)
    const 要素 = (详情.zhu_ru_yao_su as Array<Record<string, unknown>>)[0]
    expect(要素.xiao_xi_id).toBe('w-1')
    expect(要素.载体).toBe('wenben')
    expect(要素.无法辨认).toBe(false)
    expect(要素.原文长度).toBe('其实我今天很难受'.length)
  })

  it('撤回的是语音时注入要素带秒数与无法辨认，不带原文', async () => {
    const { 内部 } = 造调度器()
    历史消息桩.lieBiao = [
      造撤回消息({
        nei_rong: '',
        yuanShiNeiRong: null,
        meiTiLeiBie: 'yuyin',
        meiTiShiChangHaoMiao: 4000,
      }),
    ]
    await 跑一轮(内部, 'w-1')
    const 输入 = vi.mocked(yunXingAIYinQing).mock.calls[0][0]
    expect(String(输入.yong_hu_xin_xiao_xi)).toBe('[语音(4秒)：无法识别具体内容（已撤回）]')
    const 撤回日志 = vi
      .mocked(debug日志.debug)
      .mock.calls.find((tiao) => String(tiao[1]).includes('撤回要素'))
    const 要素 = ((撤回日志![2]?.xiang_qing as Record<string, unknown>).zhu_ru_yao_su as Array<
      Record<string, unknown>
    >)[0]
    expect(要素.秒数).toBe(4)
    expect(要素.无法辨认).toBe(true)
  })

  it('AI 判定不回时走它自己的沉默表现，撤回不是跳过 AI 的理由', async () => {
    const { 内部 } = 造调度器()
    await 跑一轮(内部, 'w-1')
    expect(vi.mocked(yunXingAIYinQing)).toHaveBeenCalledTimes(1)
    expect(内部.连续沉默轮数).toBe(1)
  })
})
