import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { AIYinQingShuChu, DuiHuaLiShiXiang } from '../../types'

import { pingPanHaoGanDuPiLiangNei } from '../好感度评判'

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
  lieBiao: [] as DuiHuaLiShiXiang[],
}))

const chongTuHuMock = vi.hoisted(() => ({
  biaoJiXiaoXiYiDu: vi.fn(async () => undefined),
  diZengFuYanJiShu: vi.fn(async () => 1),
  huaJieChongTu: vi.fn(async () => true),
  huoQuChongTuXinInfo: vi.fn(async (): Promise<{ zhuangTai: string; shiYou: string; shengJiJiShu: number } | null> => null),
  huoQuChongTuZhuangTai: vi.fn(async (): Promise<string> => 'wu'),
  renSheHuaJieJiaCheng: vi.fn(() => 4),
  shengJiChongTu: vi.fn(async () => ({ chengGong: false, shengJi: false, zhuangTai: null })),
}))

const 评判Mock = vi.hoisted(() => ({
  pingPanHaoGanDuPiLiangNei: vi.fn(),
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
      fa_song_zhe_lei_xing: 'jiaose' as const,
      ai_biao_shi: true,
      fa_song_zhe_ming: '糖糖',
      nei_rong: canShu.nei_rong,
      shi_jian: new Date().toISOString(),
    }
    历史桩.lieBiao.push(jiLu)
    return {
      ...jiLu,
      hui_hua_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      fa_song_zhe_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      lei_xing: 'wenben',
      shi_jian_chuo: Date.now(),
      yi_du: false,
    }
  }),
  huoQuAIJiaoSeXinXi: vi.fn(async () => ({
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    wei_xin_ming: '糖糖',
    ming_zi: '糖糖',
    re_shen_lei_xing: '快热',
    ie_lei_xing: 'E',
  })),
  huoQuZuiJinDuiHuaLiShi: vi.fn(async () => 历史桩.lieBiao),
}))
vi.mock('../好感度', () => ({
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 400 })),
  gengXinHaoGanDu: vi.fn(async () => ({ cheng_gong: true, zeng_liang_shi_jian: { xin_ren_du: 5, qin_mi_du: 5, qu_wei_du: 5, guan_huai_du: 5 } })),
  huoQuJieDuanXinXi: vi.fn(() => ({ xiaXian: 0 })),
}))
vi.mock('../消息', async (importOriginal) => {
  const shiJi = await importOriginal<typeof import('../消息')>()
  return {
    ...shiJi,
    撤回角色消息: vi.fn(async () => ({ cheng_gong: true })),
    保存角色媒体消息: vi.fn(),
    消息被撤回且未被看到: vi.fn(async () => false),
  }
})
vi.mock('../表情包选取', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../表情包选取')>()),
  发送表情包消息: vi.fn(),
  解析短名: vi.fn(async (duanMing: string) => ({
    laiYuan: '图库' as const,
    duanMing,
    mingCheng: '',
    jieXiFangShi: '精确' as const,
    shuoMing: '',
    tiaoMu: null,
  })),
}))
vi.mock('../表情包解析', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../表情包解析')>()),
  解析短名: vi.fn(async (duanMing: string) => ({
    laiYuan: '图库' as const,
    duanMing,
    mingCheng: '',
    jieXiFangShi: '精确' as const,
    shuoMing: '',
    tiaoMu: null,
  })),
}))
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
  结算暂存神经病: vi.fn(async () => null),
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
import { 结算暂存神经病, chuLiAIHuiFuHouJieShuJianCha } from '../胜利失败条件'
import type { PingPanJieGuoYuXiShu } from '../好感度评判'

const 等待上限次 = 400
const 等待步长毫秒 = 5

interface 挂起 {
  promise: Promise<void>
  放行: () => void
}

function 造挂起(): 挂起 {
  let 放行: () => void = () => undefined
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

function 好感度评判结果(xinRenDu = 2): PingPanJieGuoYuXiShu {
  return {
    jieGuo: {
      xin_ren_du_bian_hua: xinRenDu,
      qin_mi_du_bian_hua: 2,
      qu_wei_du_bian_hua: 2,
      guan_huai_du_bian_hua: 2,
      li_you: '测试评判',
    },
    xiShu: 1,
    muBiaoQuXian: 0,
    lianXuWeiDaBiao: 0,
    pingJunShuaiJianHou: 0,
  }
}

let 当前调度器: AI回复调度器 | null = null

function 造调度器() {
  const 发射列表: Array<{ shiJian: string; fuZai: unknown }> = []
  const emit = vi.fn((shiJian: string, fuZai: unknown) => {
    发射列表.push({ shiJian, fuZai })
  })
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const 调度器 = new AI回复调度器('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'E', io, 'JS3240C0103E80AE41')
  const 内部 = 调度器 as unknown as Record<string, unknown>
  内部.等待间隔 = async () => undefined
  内部.等待表情包后短间隔 = async () => undefined
  // 保持真实的 更新好感度，以便捕获后台评判；不打桩，由 pingPanHaoGanDuPiLiangNei 控制挂起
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

function 管理员好感度变化次数(发射列表: Array<{ shiJian: string; fuZai: unknown }>): number {
  let n = 0
  for (const 条 of 发射列表) {
    if (条.shiJian === '管理员_好感度变化') n += 1
  }
  return n
}

beforeEach(() => {
  vi.clearAllMocks()
  历史桩.lieBiao = []
  chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('wu')
  vi.mocked(pingPanHaoGanDuPiLiangNei).mockResolvedValue(好感度评判结果())
})

afterEach(async () => {
  当前调度器?.重置()
  当前调度器 = null
  await new Promise((resolve) => setTimeout(resolve, 等待步长毫秒))
})

describe('好感度评判不阻塞主链路', () => {
  it('回复交付后处理中立即清空，新消息可立即开启下一轮，不等待好感度评判', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '我们去哪吃饭啊？')]
    const 评判挂起 = 造挂起()
    let 评判次数 = 0
    vi.mocked(pingPanHaoGanDuPiLiangNei).mockImplementation(async () => {
      评判次数 += 1
      const 本次 = 评判次数
      await 评判挂起.promise
      return 好感度评判结果(本次 === 1 ? 2 : 9)
    })
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['先下楼看看']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.本回合已交付 === true && 内部.处理中 === false)

    // 好感度评判尚未释放，但处理中必须已经清空，新一轮不被阻塞
    expect(内部.处理中).toBe(false)
    expect(推送文案(发射列表)).toEqual(['先下楼看看'])

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['那就那家新开的面馆']))
    await 调度器.处理用户消息('m-2')
    await 直到(() => 推送文案(发射列表).length === 2)
    const 第二轮处理ID = 内部.当前处理ID as number

    // 新消息立即开启第二轮，未被未完成的好感度评判阻塞
    expect(vi.mocked(yunXingAIYinQing)).toHaveBeenCalledTimes(2)
    expect(推送文案(发射列表)).toEqual(['先下楼看看', '那就那家新开的面馆'])

    评判挂起.放行()
    await 直到(() => 管理员好感度变化次数(发射列表) >= 1)
    const 变化事件 = 发射列表.filter((tiao) => tiao.shiJian === '管理员_好感度变化')
    expect(变化事件).toHaveLength(1)
    expect(评判次数).toBe(2)
    const 变化负载 = 变化事件[0].fuZai as { 轮次?: number; 变化?: { 信任?: number } }
    expect(变化负载.轮次).toBe(第二轮处理ID)
    expect(变化负载.变化?.信任).toBe(9)
  })

  it('后台评判释放后，管理员事件与分数更新随后发生', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '我们去哪吃饭啊？')]
    const 评判挂起 = 造挂起()
    vi.mocked(pingPanHaoGanDuPiLiangNei).mockImplementation(async () => {
      await 评判挂起.promise
      return 好感度评判结果()
    })
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['先下楼看看']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.本回合已交付 === true)

    // 释放前不应有管理员_好感度变化（后台尚未执行）
    expect(管理员好感度变化次数(发射列表)).toBe(0)

    评判挂起.放行()
    await 直到(() => 管理员好感度变化次数(发射列表) >= 1)
    await 直到(() => 发射列表.some((tiao) => tiao.shiJian === '好感度增量'))
    expect(vi.mocked(pingPanHaoGanDuPiLiangNei)).toHaveBeenCalledTimes(1)
    const 增量事件 = 发射列表.find((tiao) => tiao.shiJian === '好感度增量')
    expect(增量事件?.fuZai).toMatchObject({ xin_ren_du: 5, qin_mi_du: 5, jiao_se_id: 'JS3240C0103E80AE41' })
  })
})

describe('同一会话后台好感度评判严格按序', () => {
  it('第二个评判在第一个完成后才开始，不并发乱序覆盖', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '我们去哪吃饭啊？')]

    const 评判事件: string[] = []
    let 放行评判1: () => void = () => undefined
    let 放行评判2: () => void = () => undefined
    const 评判挂起1 = new Promise<void>((r) => { 放行评判1 = r })
    const 评判挂起2 = new Promise<void>((r) => { 放行评判2 = r })
    let 调用次数 = 0
    vi.mocked(pingPanHaoGanDuPiLiangNei).mockImplementation(async () => {
      调用次数 += 1
      const n = 调用次数
      评判事件.push(`开始${n}`)
      if (n === 1) await 评判挂起1
      else await 评判挂起2
      评判事件.push(`结束${n}`)
      return 好感度评判结果()
    })
    vi.mocked(yunXingAIYinQing)
      .mockResolvedValueOnce(回复(['先下楼看看']))
      .mockResolvedValueOnce(回复(['那就那家新开的面馆']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.本回合已交付 === true)
    await 直到(() => 调用次数 >= 1)

    // 第一个评判开始并挂起，第二个评判尚未开始
    expect(评判事件).toEqual(['开始1'])

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    await 调度器.处理用户消息('m-2')
    await 直到(() => 推送文案(发射列表).length === 2)
    const 第二轮处理ID = 内部.当前处理ID as number

    // 第二轮交付后，第一个评判仍未释放时，第二个评判不应开始
    expect(评判事件).toEqual(['开始1'])

    放行评判1()
    await 直到(() => 评判事件.includes('结束1'))
    // 第二个评判必须在第一个结束后才开始：结束1 严格早于 开始2
    const idxEnd1 = 评判事件.indexOf('结束1')
    const idxStart2 = 评判事件.indexOf('开始2')
    expect(idxEnd1).toBeGreaterThanOrEqual(0)
    expect(idxStart2).toBeGreaterThan(idxEnd1)

    放行评判2()
    await 直到(() => 评判事件.includes('结束2'))
    expect(评判事件).toEqual(['开始1', '结束1', '开始2', '结束2'])
    await 直到(() => 管理员好感度变化次数(发射列表) === 1)
    const 变化事件 = 发射列表.filter((tiao) => tiao.shiJian === '管理员_好感度变化')
    expect(变化事件).toHaveLength(1)
    expect((变化事件[0].fuZai as { 轮次?: number }).轮次).toBe(第二轮处理ID)
  })
})

describe('后台链不因打断或纯表情包轮丢掉结算检查', () => {
  type 排入结算 = (a: string, b: string[], c: number, d: AbortSignal) => void

  async function 走完后台(内部: Record<string, unknown>): Promise<void> {
    await 内部.好感度后台链
    await 内部.好感度结算链
  }

  it('纯表情包轮没有文字可评判，仍照跑暂存神经病与好感归零结算检查', async () => {
    const { 内部 } = 造调度器()
    const 结算暂存 = vi.mocked(结算暂存神经病)
    const 归零检查 = vi.mocked(chuLiAIHuiFuHouJieShuJianCha)
    结算暂存.mockClear()
    归零检查.mockClear()

    const 排入 = 内部.排入后台好感度结算 as 排入结算
    排入.call(内部, '你发的表情我看到了', [], 内部.当前处理ID as number, new AbortController().signal)
    await 走完后台(内部)

    expect(vi.mocked(pingPanHaoGanDuPiLiangNei)).not.toHaveBeenCalled()
    expect(结算暂存).toHaveBeenCalledTimes(1)
    expect(归零检查).toHaveBeenCalledTimes(1)
  })

  it('评判资格在排入时刻定下：链上任务真正启动前就被新消息打断，仍按本轮评判落库', async () => {
    const { 内部 } = 造调度器()
    const 评判调用: number[] = []
    内部.更新好感度 = async () => {
      评判调用.push(内部.当前处理ID as number)
      return null
    }
    const 结算暂存 = vi.mocked(结算暂存神经病)
    结算暂存.mockClear()

    const 本轮处理ID = 内部.当前处理ID as number
    const 控制器 = new AbortController()
    const 排入 = 内部.排入后台好感度结算 as 排入结算
    排入.call(内部, '我回来了', ['在的'], 本轮处理ID, 控制器.signal)

    内部.当前处理ID = 本轮处理ID + 1
    控制器.abort()
    await 走完后台(内部)

    expect(评判调用).toEqual([本轮处理ID + 1])
    expect(结算暂存).toHaveBeenCalledTimes(1)
  })

  it('本轮已被新消息打断时不再评判好感度，但好感归零结局检查照跑', async () => {
    const { 内部 } = 造调度器()
    const 结算暂存 = vi.mocked(结算暂存神经病)
    const 归零检查 = vi.mocked(chuLiAIHuiFuHouJieShuJianCha)
    结算暂存.mockClear()
    归零检查.mockClear()

    const 旧控制器 = new AbortController()
    旧控制器.abort()
    const 旧处理ID = (内部.当前处理ID as number) - 1
    const 排入 = 内部.排入后台好感度结算 as 排入结算
    排入.call(内部, '我回来了', ['在的'], 旧处理ID, 旧控制器.signal)
    await 走完后台(内部)

    expect(vi.mocked(pingPanHaoGanDuPiLiangNei)).not.toHaveBeenCalled()
    expect(结算暂存).toHaveBeenCalledTimes(1)
    expect(归零检查).toHaveBeenCalledTimes(1)
  })

  it('判定前等的是评判落地，不等慢吞吞的结算检查', async () => {
    const { 内部 } = 造调度器()
    内部.更新好感度 = async () => null
    const 结算暂存 = vi.mocked(结算暂存神经病)
    let 放行结算: () => void = () => undefined
    结算暂存.mockImplementationOnce(
      () =>
        new Promise((jie) => {
          放行结算 = () => jie(null)
        }),
    )

    const 排入 = 内部.排入后台好感度结算 as 排入结算
    排入.call(内部, '我回来了', ['在的'], 内部.当前处理ID as number, new AbortController().signal)
    await 内部.好感度后台链
    await 内部.好感度评判落地链

    const 取分 = 内部.取最新好感总分 as (huiTui: number) => Promise<number>
    expect(await 取分.call(内部, 0)).toBe(400)
    放行结算()
    await 内部.好感度结算链
  })
})
