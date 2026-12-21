import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { AIYinQingShuChu, DuiHuaLiShiXiang } from '../../types'

const 历史消息桩 = vi.hoisted(() => ({ lieBiao: [] as DuiHuaLiShiXiang[] }))

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn() }))

vi.mock('../../数据库', () => ({
  数据库: { query: (...can: unknown[]) => 数据库桩.query(...can), connect: vi.fn() },
}))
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
import { 消息被撤回且未被看到 } from '../消息'

function 造已读撤回(): DuiHuaLiShiXiang {
  return {
    id: 'w-1',
    fa_song_zhe_lei_xing: 'yonghu',
    fa_song_zhe_ming: '对方',
    nei_rong: '对方撤回了一条消息',
    shi_jian: '12:00',
    yi_du: true,
    yi_che_hui: true,
    yuanShiNeiRong: '其实我今天很难受',
    che_hui_shi_jian: '12:01',
  }
}

function 造调度器() {
  const emit = vi.fn()
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const 调度器 = new AI回复调度器('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'E', io, 'JS3240C0103E80AE41')
  const 内部 = 调度器 as unknown as Record<string, unknown>
  return { 调度器, 内部 }
}

beforeEach(() => {
  sheZhiCeShiTiaoGuo(true)
  vi.clearAllMocks()
  历史消息桩.lieBiao = [造已读撤回()]
  数据库桩.query.mockResolvedValue({
    rows: [{ 已撤回: true, 已读: true, 发送者: 'yonghu' }],
    rowCount: 1,
  })
  vi.mocked(yunXingAIYinQing).mockResolvedValue({
    xiao_xi_lie_biao: [],
    shi_fou_hui_fu: false,
    shi_fou_che_hui: false,
    jiang_ji_mo_shi: false,
  } satisfies AIYinQingShuChu)
})

describe('撤回但已读：撤回不是没发生，照常进入这一轮调度', () => {
  it('守卫对已读撤回判 false，不拦下这一轮', async () => {
    await expect(消息被撤回且未被看到('w-1')).resolves.toBe(false)
  })

  it('已读撤回仍会触发 AI 处理，焦点带着这条进模型', async () => {
    const { 内部 } = 造调度器()
    await (内部.触发AI处理 as (gouDongXiaoXiId: string | null) => Promise<void>)('w-1')

    expect(vi.mocked(yunXingAIYinQing)).toHaveBeenCalledTimes(1)
    const 输入 = vi.mocked(yunXingAIYinQing).mock.calls[0][0]
    expect(输入.benLunJiaoDianId).toBe('w-1')
    expect(String(输入.yong_hu_xin_xiao_xi)).toContain('其实我今天很难受')
    expect(String(输入.yong_hu_xin_xiao_xi)).toContain('（已撤回）')
  })

  it('检测阶段就调度到 AI 处理，不被撤回守卫提前掐掉', async () => {
    const { 内部 } = 造调度器()
    const 触发 = vi.fn(async () => undefined)
    内部.触发AI处理 = 触发
    内部.当前检测ID = 1
    await (内部.检测用户消息并决定后续 as (jianCeID: number, gouDongID: string | null) => Promise<void>)(1, 'w-1')

    expect(触发).toHaveBeenCalledTimes(1)
    expect(触发).toHaveBeenCalledWith('w-1')
  })
})
