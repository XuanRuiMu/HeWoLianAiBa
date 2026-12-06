import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { AIYinQingShuChu, ChongTuZhuangTaiMing, DuiHuaLiShiXiang } from '../../types'

const redisMock = vi.hoisted(() => ({
  get: vi.fn(async () => null),
  set: vi.fn(async () => 'OK'),
  del: vi.fn(async () => 1),
  incr: vi.fn(async () => 1),
  expire: vi.fn(async () => 1),
  lpush: vi.fn(async () => 1),
  ltrim: vi.fn(async () => 'OK'),
  lrange: vi.fn(async () => []),
  pexpire: vi.fn(async () => 1),
  publish: vi.fn(async () => 1),
}))

const 历史桩 = vi.hoisted(() => ({
  lieBiao: [] as Array<Record<string, unknown>>,
}))

const chongTuHuMock = vi.hoisted(() => ({
  biaoJiXiaoXiYiDu: vi.fn(async () => undefined),
  diZengFuYanJiShu: vi.fn(async () => 1),
  huaJieChongTu: vi.fn(async () => true),
  huoQuChongTuXinXi: vi.fn(async (): Promise<{ zhuangTai: ChongTuZhuangTaiMing; shiYou: string; shengJiJiShu: number } | null> => null),
  huoQuChongTuZhuangTai: vi.fn(async (): Promise<ChongTuZhuangTaiMing> => 'wu'),
  renSheHuaJieJiaCheng: vi.fn(() => 4),
  shengJiChongTu: vi.fn(async () => ({ chengGong: false, shengJi: false, zhuangTai: null })),
}))

const 评判Mock = vi.hoisted(() => ({
  pingPanHaoGanDuPiLiangNei: vi.fn(async () => {
    throw new Error('本轮不评判好感度')
  }),
  pingPanXiuFu: vi.fn(async () => undefined),
}))

const 日志Mock = vi.hoisted(() => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuSocketShiJian: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuHaoGanDuBianHua: vi.fn(),
}))

vi.mock('../../redis', () => ({
  redis: redisMock,
  daiRongDuanZhiXing: vi.fn(async (_mingCheng: string, dongZuo: () => Promise<unknown>) => dongZuo()),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  tanCeRedisJiuXu: vi.fn(async () => true),
  biaoJiRedisYiTanCeShiBai: vi.fn(),
  gouJianRedisLianJiePeiZhi: vi.fn(() => ({ host: '127.0.0.1', port: 6379 })),
}))
vi.mock('../../数据库', () => ({
  数据库: { query: vi.fn(async () => ({ rows: [], rowCount: 0 })) },
}))
vi.mock('../冲突弧', async (importOriginal) => ({ ...(await importOriginal<typeof import('../冲突弧')>()), ...chongTuHuMock }))
vi.mock('../好感度评判', () => 评判Mock)
vi.mock('../AI引擎', () => ({ yunXingAIYinQing: vi.fn() }))
vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(async (canShu: { nei_rong: string }) => {
    const jiLu = {
      id: `jiaose-${历史桩.lieBiao.length + 1}`,
      fa_song_zhe_lei_xing: 'jiaose',
      fa_song_zhe_ming: '糖糖',
      nei_rong: canShu.nei_rong,
      shi_jian: new Date().toISOString(),
    }
    历史桩.lieBiao.push(jiLu)
    return {
      ...jiLu,
      hui_hua_id: 'j-1',
      fa_song_zhe_id: 'j-1',
      lei_xing: 'wenben',
      shi_jian_chuo: Date.now(),
      yi_du: false,
    }
  }),
  huoQuAIJiaoSeXinXi: vi.fn(async () => ({
    jiao_se_id: 'j-1',
    wei_xin_ming: '糖糖',
    ming_zi: '糖糖',
    re_shen_lei_xing: '快热',
    ie_lei_xing: 'E',
  })),
  huoQuZuiJinDuiHuaLiShi: vi.fn(async () => 历史桩.lieBiao),
}))
vi.mock('../好感度', () => ({
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 400 })),
  gengXinHaoGanDu: vi.fn(async () => ({ cheng_gong: true })),
  huoQuJieDuanXinXi: vi.fn(() => ({ xiaXian: 0 })),
}))
vi.mock('../消息', async (importOriginal) => {
  const shiJi = await importOriginal<typeof import('../消息')>()
  return { ...shiJi, 撤回角色消息: vi.fn(), 保存角色媒体消息: vi.fn() }
})
vi.mock('../认证', () => ({ 按ID查用户: vi.fn(async () => null) }))
vi.mock('../夺舍', () => ({ jiaoSeShiFouBeiDuoShe: vi.fn(async () => false) }))
vi.mock('../亲密度缺席扣减', () => ({ chuLiQueXiKouJian: vi.fn(async () => false) }))
vi.mock('../主动关怀调度器', () => ({ anPaiGuanHuai: vi.fn(async () => undefined) }))
vi.mock('../主动多模态', () => ({ changShiZhuDongShengTu: vi.fn(async () => null) }))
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
vi.mock('../当前心情', () => ({
  duQuDangQianXinQing: vi.fn(async () => null),
  jieGuoXinQing: vi.fn(() => ({ ming: null, qiangDu: 0 })),
  xieRuDangQianXinQing: vi.fn(async () => undefined),
}))
vi.mock('../胜利失败条件', () => ({
  jianCeYongHuXiaoXiBingChuLi: vi.fn(async () => null),
  chuLiAIHuiFuHouJieShuJianCha: vi.fn(async () => null),
  chuLiYouXiJieShu: vi.fn(),
  触发消息已全部撤回: vi.fn(async () => false),
}))
vi.mock('../对话摘要', () => ({
  duQuTongBuZhaiYao: vi.fn(() => ''),
  duQuDuiHuaZhaiYao: vi.fn(async () => null),
  gouJianZhaiYaoZhuRuWenBen: vi.fn(() => ''),
  huanCunTongBuZhaiYao: vi.fn(),
  shengChengBingLuoKuZhaiYao: vi.fn(async () => undefined),
}))
vi.mock('../承诺兑现', () => ({
  提取承诺: vi.fn(async () => undefined),
  获取未兑现承诺: vi.fn(async () => []),
  获取到期未兑现承诺: vi.fn(async () => []),
  构建承诺注入: vi.fn(() => ''),
}))
vi.mock('../头像生成', () => ({ 尝试头像演化: vi.fn(async () => null) }))
vi.mock('../TTS服务', () => ({ 尝试合成语音: vi.fn(async () => null) }))
vi.mock('../TTS概率计算', () => ({ 计算TTS概率: vi.fn(() => ({ 是否触发: false })) }))
vi.mock('../Prompt构建器', async (importOriginal) => {
  const shiJi = await importOriginal<typeof import('../Prompt构建器')>()
  return { ...shiJi, zhunBeiRiCheng: vi.fn(async () => undefined) }
})
vi.mock('../../utils/debug日志', () => 日志Mock)

import { AI回复调度器 } from '../AI回复调度器'
import { yunXingAIYinQing } from '../AI引擎'
import { 保存角色XiaoXi } from '../AI输入准备'

const 等待上限次 = 200
const 等待步长毫秒 = 5

interface 挂起 {
  promise: Promise<void>
  放行: () => void
}

function 造挂起(): 挂起 {
  let 放行 = () => undefined
  const promise = new Promise<void>((resolve) => {
    放行 = resolve
  })
  return { promise, 放行 }
}

async function 直到(条件: () => boolean): Promise<void> {
  for (let i = 0; i < 等待上限次; i += 1) {
    if (条件()) return
    await new Promise((resolve) => setTimeout(resolve, 等待步长毫秒))
  }
  throw new Error('等待超时')
}

function 造历史(faSongZheLeiXing: 'yonghu' | 'jiaose', id: string, neiRong: string): DuiHuaLiShiXiang {
  return {
    id,
    fa_song_zhe_lei_xing: faSongZheLeiXing,
    fa_song_zhe_ming: faSongZheLeiXing === 'yonghu' ? '对方' : '糖糖',
    nei_rong: neiRong,
    shi_jian: new Date().toISOString(),
    shi_jian_chuo: Date.now(),
  }
}

function 回复(文本列表: string[]): AIYinQingShuChu {
  return {
    xiao_xi_lie_biao: 文本列表,
    shi_fou_hui_fu: true,
    shi_fou_che_hui: false,
    jiang_ji_mo_shi: false,
  }
}

let 当前调度器: AI回复调度器 | null = null

function 造调度器() {
  const 发射列表: Array<{ shiJian: string; fuZai: unknown }> = []
  const emit = vi.fn((shiJian: string, fuZai: unknown) => {
    发射列表.push({ shiJian, fuZai })
  })
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const 调度器 = new AI回复调度器('j-1', 'u-1', 'E', io, 0)
  const 内部 = 调度器 as unknown as Record<string, unknown>
  内部.回复延迟毫秒 = 0
  内部.等待间隔 = async () => undefined
  内部.等待表情包后短间隔 = async () => undefined
  内部.更新好感度 = async () => null
  当前调度器 = 调度器
  return { 调度器, 内部, 发射列表 }
}

function 推送文案(发射列表: Array<{ shiJian: string; fuZai: unknown }>): string[] {
  const 文案: string[] = []
  for (const 条 of 发射列表) {
    if (条.shiJian !== '角色回复') continue
    const 事件 = 条.fuZai as { 消息列表?: Array<{ nei_rong?: string }> }
    for (const xiaoXi of 事件.消息列表 ?? []) {
      if (typeof xiaoXi.nei_rong === 'string' && xiaoXi.nei_rong !== '') 文案.push(xiaoXi.nei_rong)
    }
  }
  return 文案
}

beforeEach(() => {
  vi.clearAllMocks()
  历史桩.lieBiao = []
  chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('wu')
})

afterEach(async () => {
  当前调度器?.重置()
  当前调度器 = null
  await new Promise((resolve) => setTimeout(resolve, 等待步长毫秒))
})

describe('新消息打断尚未交付的旧回复', () => {
  it('旧回合还没把回复交给用户时：立刻作废旧回复，旧回合一条都不落库不推送', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '去楼下？')]

    const 旧回复 = 造挂起()
    vi.mocked(yunXingAIYinQing).mockImplementationOnce(async () => {
      await 旧回复.promise
      return 回复(['那我们去楼下吃吧'])
    })

    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(yunXingAIYinQing).mock.calls.length === 1)
    const 旧控制器 = 内部.取消控制器 as AbortController
    const 旧处理ID = 内部.当前处理ID as number

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['那就楼下那家面馆吧']))

    await 调度器.处理用户消息('m-2')

    expect(旧控制器.signal.aborted).toBe(true)
    expect(内部.当前处理ID).toBeGreaterThan(旧处理ID)

    旧回复.放行()
    await 首轮
    await 直到(() => vi.mocked(保存角色XiaoXi).mock.calls.length === 1)

    expect(vi.mocked(保存角色XiaoXi).mock.calls.map(([canShu]) => canShu.nei_rong)).toEqual([
      '那就楼下那家面馆吧',
    ])
    expect(推送文案(发射列表)).toEqual(['那就楼下那家面馆吧'])
  })

  it('打断后重新处理的是旧那条加新那条：新回合焦点同时含两条文案', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '去楼下？')]

    const 旧回复 = 造挂起()
    vi.mocked(yunXingAIYinQing).mockImplementationOnce(async () => {
      await 旧回复.promise
      return 回复(['那我们去楼下吃吧'])
    })
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['下楼吃面，你说去哪就去哪']))

    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(yunXingAIYinQing).mock.calls.length === 1)

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    await 调度器.处理用户消息('m-2')
    await 直到(() => vi.mocked(yunXingAIYinQing).mock.calls.length === 2)

    const 新回合输入 = vi.mocked(yunXingAIYinQing).mock.calls[1][0]
    expect(新回合输入.yong_hu_xin_xiao_xi).toContain('去楼下？')
    expect(新回合输入.yong_hu_xin_xiao_xi).toContain('你说去哪？')
    expect(新回合输入.benLunJiaoDianId).toBeNull()
    expect(内部.本回合已交付).toBe(true)

    旧回复.放行()
    await 首轮
  })

  it('错误分支推送的空列表不算交付，新消息仍然可以直接打断', () => {
    const { 内部 } = 造调度器()
    内部.本回合已交付 = false
    const 推送 = 内部.推送角色回复 as (lieBiao: unknown[], lunCi?: unknown) => void
    推送.call(内部, [], { 处理ID: 1, 驱动消息ID: null })
    expect(内部.本回合已交付).toBe(false)

    推送.call(内部, [{ id: 'x-1', nei_rong: '在的', fa_song_zhe_id: 'j-1', fa_song_zhe_lei_xing: 'jiaose' }], {
      处理ID: 1,
      驱动消息ID: null,
    })
    expect(内部.本回合已交付).toBe(true)
  })
})

describe('已经交付给用户之后到达的新消息排队补答', () => {
  it('本轮已经交付：不打断，收尾时按最后一次交付之后的消息补一轮', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '我们去哪吃饭啊？')]

    const 交付后卡住 = 造挂起()
    内部.更新好感度 = () => 交付后卡住.promise
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['先下楼看看']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.本回合已交付 === true)
    const 控制器 = 内部.取消控制器 as AbortController

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['那就那家新开的面馆']))

    await 调度器.处理用户消息('m-2')

    expect(控制器.signal.aborted).toBe(false)
    expect(内部.处理中).toBe(true)
    expect(vi.mocked(保存角色XiaoXi)).toHaveBeenCalledTimes(1)

    交付后卡住.放行()
    await 直到(() => vi.mocked(保存角色XiaoXi).mock.calls.length === 2)

    expect(vi.mocked(保存角色XiaoXi).mock.calls.map(([canShu]) => canShu.nei_rong)).toEqual([
      '先下楼看看',
      '那就那家新开的面馆',
    ])
    const 补答输入 = vi.mocked(yunXingAIYinQing).mock.calls[1][0]
    expect(补答输入.yong_hu_xin_xiao_xi).toContain('你说去哪？')
    expect(补答输入.yong_hu_xin_xiao_xi).not.toContain('我们去哪吃饭啊')
    expect(推送文案(发射列表)).toEqual(['先下楼看看', '那就那家新开的面馆'])
  })
})
