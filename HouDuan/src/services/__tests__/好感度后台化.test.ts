import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { AIYinQingShuChu, DuiHuaLiShiXiang } from '../../types'

import { pingPanHaoGanDuLunCiPiLiang, pingPanHaoGanDuPiLiangNei } from '../好感度评判'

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
  pingPanHaoGanDuLunCiPiLiang: vi.fn(),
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
  判断四联件触发: vi.fn((xiaoXi: string) => ({ chuFa: /喜欢|表白|互删/.test(xiaoXi), mingZhong: [] })),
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

import { AI回复调度器, 作废活跃回合, 取出回合角色消息ID } from '../AI回复调度器'
import { yunXingAIYinQing } from '../AI引擎'
import { 结算暂存神经病, chuLiAIHuiFuHouJieShuJianCha, jianCeYongHuXiaoXiBingChuLi } from '../胜利失败条件'
import { gengXinHaoGanDu, huoQuWanZhengHaoGanDu } from '../好感度'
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

function 好感度评判结果(
  xinRenDu = 2,
  行为?: PingPanJieGuoYuXiShu['jieGuo']['行为'],
): PingPanJieGuoYuXiShu {
  return {
    jieGuo: {
      xin_ren_du_bian_hua: xinRenDu,
      qin_mi_du_bian_hua: 2,
      qu_wei_du_bian_hua: 2,
      guan_huai_du_bian_hua: 2,
      ...(行为 ? { 行为 } : {}),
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
  redisMock.get.mockResolvedValue(null)
  chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('wu')
  vi.mocked(huoQuWanZhengHaoGanDu).mockResolvedValue({ zong_fen: 400 })
  vi.mocked(gengXinHaoGanDu).mockResolvedValue({
    cheng_gong: true,
    zeng_liang_shi_jian: { xin_ren_du: 5, qin_mi_du: 5, qu_wei_du: 5, guan_huai_du: 5 },
  } as never)
  vi.mocked(pingPanHaoGanDuPiLiangNei).mockResolvedValue(好感度评判结果())
  vi.mocked(pingPanHaoGanDuLunCiPiLiang).mockResolvedValue(好感度评判结果())
  vi.mocked(jianCeYongHuXiaoXiBingChuLi).mockResolvedValue(null)
  vi.mocked(结算暂存神经病).mockResolvedValue(null)
  vi.mocked(chuLiAIHuiFuHouJieShuJianCha).mockResolvedValue(null)
})

afterEach(async () => {
  delete process.env.HAO_GAN_DU_PI_LIANG_LUN_SHU
  当前调度器?.重置()
  当前调度器 = null
  await new Promise((resolve) => setTimeout(resolve, 等待步长毫秒))
})

describe('好感度评判不阻塞主链路', () => {
  beforeEach(() => {
    process.env.HAO_GAN_DU_PI_LIANG_LUN_SHU = '1'
  })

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
  beforeEach(() => {
    process.env.HAO_GAN_DU_PI_LIANG_LUN_SHU = '1'
  })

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
  beforeEach(() => {
    process.env.HAO_GAN_DU_PI_LIANG_LUN_SHU = '1'
  })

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

describe('好感度评判默认每 3 轮批量一次', () => {
  type 排入结算 = (a: string, b: string[], c: number, d: AbortSignal) => void

  it('前两轮只入批不调模型，第三轮合并成一次多轮评判并按本轮行为确认神经病', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    vi.mocked(pingPanHaoGanDuLunCiPiLiang).mockResolvedValue(好感度评判结果(7, '有效交流'))
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '第一轮消息')]
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['第一轮回复']))
    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.本回合已交付 === true && 内部.处理中 === false)
    await 直到(() => (内部.待批量好感度轮次 as unknown[]).length === 1)
    expect(vi.mocked(pingPanHaoGanDuLunCiPiLiang)).not.toHaveBeenCalled()

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '第二轮消息'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['第二轮回复']))
    await 调度器.处理用户消息('m-2')
    await 直到(() => (内部.待批量好感度轮次 as unknown[]).length === 2)
    expect(vi.mocked(pingPanHaoGanDuLunCiPiLiang)).not.toHaveBeenCalled()

    历史桩.lieBiao.push(造历史('yonghu', 'm-3', '第三轮消息'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['第三轮回复']))
    await 调度器.处理用户消息('m-3')
    await 直到(() => vi.mocked(pingPanHaoGanDuLunCiPiLiang).mock.calls.length === 1)
    await 直到(() => 管理员好感度变化次数(发射列表) >= 1)

    expect(vi.mocked(pingPanHaoGanDuPiLiangNei)).not.toHaveBeenCalled()
    const 批次 = vi.mocked(pingPanHaoGanDuLunCiPiLiang).mock.calls[0][0] as Array<{ 用户消息: string; 角色回复: string[] }>
    expect(批次.map((轮) => 轮.用户消息)).toEqual(['第一轮消息', '第二轮消息', '第三轮消息'])
    expect(批次[2].角色回复).toEqual(['第三轮回复'])
    const 第三轮处理ID = 内部.当前处理ID as number
    const 变化事件 = 发射列表.filter((条) => 条.shiJian === '管理员_好感度变化')
    expect((变化事件.at(-1)?.fuZai as { 轮次?: number }).轮次).toBe(第三轮处理ID)
    expect(vi.mocked(gengXinHaoGanDu)).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      expect.objectContaining({ 行为: '有效交流' }),
      1,
      0,
      0,
      3,
    )
    const 神经病调用 = vi.mocked(结算暂存神经病).mock.calls
    expect(神经病调用.length).toBe(3)
    expect(神经病调用[0]?.[2]).toBeUndefined()
    expect(神经病调用[1]?.[2]).toBeUndefined()
    expect(神经病调用[2]?.[2]).toBe('有效交流')
  })

  it('存在暂存神经病判定时该轮立即评判，用本轮行为交叉确认而不等批末', async () => {
    const { 调度器, 内部 } = 造调度器()
    redisMock.get.mockImplementation(async (键: string) => {
      if (String(键).includes('shen_jing_bing_dai_jie_suan')) {
        return JSON.stringify({ fa_san_si_wei_ren_she: true, chu_fa_xiao_xi_id: ['m-1'], cun_ru_shi_ke: Date.now() })
      }
      return null
    })
    vi.mocked(pingPanHaoGanDuPiLiangNei).mockResolvedValue(好感度评判结果(3, '低情商'))
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '神经病消息')]
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['回复']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(pingPanHaoGanDuPiLiangNei).mock.calls.length === 1)
    await 直到(() => vi.mocked(结算暂存神经病).mock.calls.length >= 1)

    expect(vi.mocked(pingPanHaoGanDuLunCiPiLiang)).not.toHaveBeenCalled()
    expect(vi.mocked(结算暂存神经病).mock.calls.at(-1)?.[2]).toBe('低情商')
    expect(内部.待批量好感度轮次).toEqual([])
  })

  it('冲突弧内按每轮即时评判，不进入 3 轮批量', async () => {
    const { 调度器, 内部 } = 造调度器()
    chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('lengZhan')
    vi.mocked(pingPanHaoGanDuPiLiangNei).mockResolvedValue(好感度评判结果(4, '客套'))
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '冲突弧消息')]
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['回复']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(pingPanHaoGanDuPiLiangNei).mock.calls.length === 1)

    expect(vi.mocked(pingPanHaoGanDuLunCiPiLiang)).not.toHaveBeenCalled()
    expect(内部.待批量好感度轮次).toEqual([])
  })

  it('表白判定通过回调先 flush 待批轮次，判定读取到刷新后的总分', async () => {
    const { 调度器 } = 造调度器()
    const 顺序: string[] = []
    let 当前总分 = 400
    let 判定用分 = -1
    let 回调返回分 = -1
    vi.mocked(huoQuWanZhengHaoGanDu).mockImplementation(async () => ({ zong_fen: 当前总分 }))
    vi.mocked(gengXinHaoGanDu).mockImplementation(async () => {
      当前总分 = 800
      顺序.push('落库')
      return {
        cheng_gong: true,
        zeng_liang_shi_jian: { xin_ren_du: 5, qin_mi_du: 5, qu_wei_du: 5, guan_huai_du: 5 },
      } as never
    })
    vi.mocked(pingPanHaoGanDuLunCiPiLiang).mockImplementation(async () => {
      顺序.push('flush')
      return 好感度评判结果(7, '有效交流')
    })
    vi.mocked(jianCeYongHuXiaoXiBingChuLi).mockImplementation(async (...args: unknown[]) => {
      顺序.push('判定开始')
      判定用分 = Number(args[3])
      const 刷新回调 = args[9] as (() => Promise<number>) | undefined
      if (刷新回调) 回调返回分 = await 刷新回调()
      顺序.push('判定结束')
      return null
    })
    const 内部 = 调度器 as unknown as Record<string, unknown>
    内部.待批量好感度轮次 = [
      { 用户消息: '第一轮消息', 角色回复: ['第一轮回复'], 消息ID列表: ['m-1'] },
      { 用户消息: '第二轮消息', 角色回复: ['第二轮回复'], 消息ID列表: ['m-2'] },
    ]
    历史桩.lieBiao = [
      造历史('yonghu', 'm-1', '第一轮消息'),
      造历史('jiaose', 'r-1', '第一轮回复'),
      造历史('yonghu', 'm-2', '第二轮消息'),
      造历史('jiaose', 'r-2', '第二轮回复'),
      造历史('yonghu', 'm-3', '我喜欢你'),
    ]
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['表白回复']))

    await 调度器.处理用户消息('m-3')
    await 直到(() => 顺序.includes('判定结束'))

    expect(顺序.slice(0, 4)).toEqual(['判定开始', 'flush', '落库', '判定结束'])
    expect(判定用分).toBe(400)
    expect(回调返回分).toBe(800)
  })

  it('低分时归零结局检查前先 flush 待批轮次，再执行归零检查', async () => {
    const { 内部 } = 造调度器()
    const 顺序: string[] = []
    vi.mocked(huoQuWanZhengHaoGanDu).mockResolvedValue({ zong_fen: 100 })
    vi.mocked(pingPanHaoGanDuPiLiangNei).mockImplementation(async () => {
      顺序.push('flush评判')
      return 好感度评判结果(1, '严重冒犯')
    })
    vi.mocked(chuLiAIHuiFuHouJieShuJianCha).mockImplementation(async () => {
      顺序.push('归零检查')
      return null
    })
    const 排入 = 内部.排入后台好感度结算 as 排入结算
    排入.call(内部, '我回来了', ['在的'], 内部.当前处理ID as number, new AbortController().signal)
    await 内部.好感度后台链
    await 内部.好感度结算链

    expect(顺序).toEqual(['flush评判', '归零检查'])
  })

  it('回复交付后处理中=false 撤回已入批消息，待批轮次被移除且后续批量不评分该轮', async () => {
    const { 调度器, 内部 } = 造调度器()
    vi.mocked(pingPanHaoGanDuLunCiPiLiang).mockResolvedValue({
      ...好感度评判结果(5, '有效交流'),
      逐轮行为: [{ 行为: '有效交流' }, { 行为: '有效交流' }, { 行为: '有效交流' }],
    })
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '第一轮消息')]
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['第一轮回复']))
    await 调度器.处理用户消息('m-1')
    await 直到(
      () =>
        内部.本回合已交付 === true &&
        内部.处理中 === false &&
        (内部.待批量好感度轮次 as unknown[]).length === 1,
    )

    await expect(
      作废活跃回合(
        '11111111-1111-4111-8111-111111111111',
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        'm-1',
      ),
    ).resolves.toBe(false)
    expect(内部.待批量好感度轮次).toEqual([])
    expect((内部.已作废用户消息ID as Map<string, number>).has('m-1')).toBe(true)

    const 后续轮次 = [
      ['m-2', '第二轮消息', '第二轮回复'],
      ['m-3', '第三轮消息', '第三轮回复'],
      ['m-4', '第四轮消息', '第四轮回复'],
    ] as const
    for (let i = 0; i < 后续轮次.length; i += 1) {
      const [id, 文本, 回复文本] = 后续轮次[i]
      历史桩.lieBiao.push(造历史('yonghu', id, 文本))
      vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复([回复文本]))
      await 调度器.处理用户消息(id)
      await 直到(
        () =>
          vi.mocked(yunXingAIYinQing).mock.calls.length === i + 2 && 内部.处理中 === false,
      )
      if (i < 后续轮次.length - 1) {
        await 直到(() => (内部.待批量好感度轮次 as unknown[]).length === i + 1)
      }
    }
    await 直到(() => vi.mocked(pingPanHaoGanDuLunCiPiLiang).mock.calls.length === 1)

    const 批次 = vi.mocked(pingPanHaoGanDuLunCiPiLiang).mock.calls[0][0] as Array<{
      用户消息: string
      角色回复: string[]
    }>
    expect(批次.map((轮) => 轮.用户消息)).toEqual(['第二轮消息', '第三轮消息', '第四轮消息'])
    expect(批次.some((轮) => 轮.用户消息 === '第一轮消息')).toBe(false)
    expect(vi.mocked(gengXinHaoGanDu)).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      expect.objectContaining({ 行为: '有效交流' }),
      1,
      0,
      0,
      3,
    )
  })

  it('重置默认清理待批量轮次，作废活跃回合含合并成员时作废整轮并清理待批量', async () => {
    const { 调度器, 内部 } = 造调度器()
    内部.待批量好感度轮次 = [{ 用户消息: '旧轮', 角色回复: ['旧回复'] }]
    调度器.重置()
    expect(内部.待批量好感度轮次).toEqual([])

    内部.处理中 = true
    内部.当前处理ID = 5
    内部.当前驱动消息ID = null
    const 取消控制器 = new AbortController()
    内部.取消控制器 = 取消控制器
    内部.当前回合用户消息ID列表 = ['m-1', 'm-2']
    内部.待批量好感度轮次 = [{ 用户消息: '旧轮', 角色回复: ['旧回复'], 消息ID列表: ['m-1'] }]
    历史桩.lieBiao = [造历史('yonghu', 'm-1', 'B违规'), 造历史('yonghu', 'm-2', 'C正常')]
    const 续答 = vi.fn(async () => undefined)
    内部.处理用户消息 = 续答

    await expect(作废活跃回合(
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'm-1',
      { 包含合并成员: true, 清理待批量: true },
    )).resolves.toBe(true)
    expect(取消控制器.signal.aborted).toBe(true)
    expect(内部.处理中).toBe(false)
    expect(内部.待批量好感度轮次).toEqual([])
    await 直到(() => 续答.mock.calls.length === 1)
    expect(续答).toHaveBeenCalledWith('m-2')
    expect(续答).not.toHaveBeenCalledWith('m-1')
  })

  it('作废回合默认 flush 待批轮次而不是丢弃', async () => {
    const { 调度器, 内部 } = 造调度器()
    内部.处理中 = true
    内部.当前处理ID = 5
    内部.当前驱动消息ID = 'm-1'
    内部.待批量好感度轮次 = [
      { 用户消息: '待批消息', 角色回复: ['待批回复'] },
    ]
    历史桩.lieBiao = []
    const 续答 = vi.fn(async () => undefined)
    内部.处理用户消息 = 续答

    await expect(调度器.作废回合('m-1')).resolves.toBe(true)

    expect(vi.mocked(pingPanHaoGanDuPiLiangNei)).toHaveBeenCalledTimes(1)
    expect(内部.待批量好感度轮次).toEqual([])
  })

  it('结局成立时清理待批量轮次，不跨局残留', async () => {
    const { 内部 } = 造调度器()
    内部.待批量好感度轮次 = [{ 用户消息: '旧轮', 角色回复: ['旧回复'] }]
    vi.mocked(结算暂存神经病).mockResolvedValue({ jie_guo_lei_xing: 'sheng_li_ai_qing' } as never)
    const 检查 = 内部.后台结算检查 as (行为?: string) => Promise<void>
    await 检查.call(内部, undefined)
    expect(内部.待批量好感度轮次).toEqual([])
  })

  it('冲突弧内即时评判只结算当前轮，之前待批的正常轮单独 flush 且不混入多轮批量', async () => {
    const { 调度器, 内部 } = 造调度器()
    chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('lengZhan')
    const 评判顺序: string[] = []
    vi.mocked(pingPanHaoGanDuPiLiangNei).mockImplementation(async (用户消息: string) => {
      评判顺序.push(用户消息)
      if (用户消息 === '冲突弧消息') {
        return { ...好感度评判结果(4, '客套'), xiuFuPanDing: 'chengLi' as const }
      }
      return 好感度评判结果(2, '有效交流')
    })
    内部.待批量好感度轮次 = [
      { 用户消息: '旧正常轮', 角色回复: ['旧正常回复'], 消息ID列表: ['m-old'] },
    ]
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '冲突弧消息')]
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['回复']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(pingPanHaoGanDuPiLiangNei).mock.calls.length === 2)
    await 直到(() => (内部.待批量好感度轮次 as unknown[]).length === 0)

    expect(vi.mocked(pingPanHaoGanDuLunCiPiLiang)).not.toHaveBeenCalled()
    expect(评判顺序).toEqual(['旧正常轮', '冲突弧消息'])
    expect(vi.mocked(pingPanHaoGanDuPiLiangNei).mock.calls.map((调用) => 调用[7])).toEqual([true, false])
    expect(chongTuHuMock.huaJieChongTu).toHaveBeenCalledTimes(1)
  })

  it('安全清理只移除违规消息对应待批轮次，保留之前正常轮，且非处理中同样生效', async () => {
    const { 调度器, 内部 } = 造调度器()
    内部.处理中 = false
    内部.待批量好感度轮次 = [
      { 用户消息: '正常轮', 角色回复: ['正常回复'], 消息ID列表: ['m-normal'] },
      { 用户消息: '违规轮', 角色回复: ['违规回复'], 消息ID列表: ['m-bad'] },
    ]

    await expect(调度器.作废回合('m-bad', { 清理待批量: true })).resolves.toBe(false)

    expect(内部.待批量好感度轮次).toEqual([
      { 用户消息: '正常轮', 角色回复: ['正常回复'], 消息ID列表: ['m-normal'] },
    ])
    expect((内部.已作废用户消息ID as Map<string, number>).has('m-bad')).toBe(true)
  })

  it('清理待批量后已排队的后台评判任务不再把轮次写回队列', async () => {
    const { 内部 } = 造调度器()
    const 排入 = 内部.排入后台好感度结算 as 排入结算
    内部.当前回合用户消息ID列表 = ['m-1']
    排入.call(内部, '待清理消息', ['待清理回复'], 内部.当前处理ID as number, new AbortController().signal)
    ;(内部.清空待批量好感度 as () => void).call(内部)
    await 内部.好感度后台链
    await 内部.好感度结算链

    expect(内部.待批量好感度轮次).toEqual([])
    expect(vi.mocked(pingPanHaoGanDuPiLiangNei)).not.toHaveBeenCalled()
  })

  it('真实回复落库后按用户消息登记角色消息 ID，供安全审核精确撤回', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '你好呀')]
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['你好']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.本回合已交付 === true && 内部.处理中 === false)

    const 登记 = 取出回合角色消息ID(
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'm-1',
    )
    expect(登记.已登记).toBe(true)
    expect(登记.角色消息ID列表).toEqual(['jiaose-2'])
  })

  it('清理待批量后已进入模型调用的评判结果不再落库', async () => {
    const { 调度器, 内部 } = 造调度器()
    const 挂起 = 造挂起()
    vi.mocked(pingPanHaoGanDuPiLiangNei).mockImplementation(async () => {
      await 挂起.promise
      return 好感度评判结果(7, '有效交流')
    })
    const 结算 = 内部.结算好感度批次 as (本批: unknown[], 处理ID: number) => Promise<unknown>
    const 任务 = 结算.call(
      内部,
      [{ 用户消息: '违规轮', 角色回复: ['违规回复'], 消息ID列表: ['m-bad'] }],
      内部.当前处理ID as number,
    )
    await 直到(() => vi.mocked(pingPanHaoGanDuPiLiangNei).mock.calls.length === 1)
    await 调度器.作废回合('m-bad', { 清理待批量: true })
    挂起.放行()
    await 任务

    expect(vi.mocked(gengXinHaoGanDu)).not.toHaveBeenCalled()
  })

  it('合并轮无回复后新轮回复只登记到新轮，旧轮消息不携带新回复', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '第一句'), 造历史('yonghu', 'm-2', '第二句')]
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复([]))
    await 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(yunXingAIYinQing).mock.calls.length === 1 && 内部.处理中 === false)
    expect(取出回合角色消息ID('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'm-1')).toEqual({
      已登记: true,
      角色消息ID列表: [],
    })

    历史桩.lieBiao.push(造历史('yonghu', 'm-3', '第三句'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['新轮回复']))
    await 调度器.处理用户消息('m-3')
    await 直到(() => 内部.本回合已交付 === true && 内部.处理中 === false)

    const 新轮登记 = 取出回合角色消息ID('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'm-3')
    expect(新轮登记.已登记).toBe(true)
    expect(新轮登记.角色消息ID列表).toHaveLength(1)
    expect(取出回合角色消息ID('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'm-1').角色消息ID列表).toEqual([])
    expect(取出回合角色消息ID('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'm-2').角色消息ID列表).toEqual([])
  })

  it('合并轮无回复后新轮与续答新回复只登记到各自轮次，不串到旧消息', () => {
    const { 内部 } = 造调度器()
    const 记录 = 内部.记录本轮角色消息ID as (id: string) => void
    内部.当前回合用户消息ID列表 = ['m-1', 'm-2']
    记录.call(内部, 'r-1')
    内部.当前回合用户消息ID列表 = ['m-3']
    记录.call(内部, 'r-2')
    内部.当前回合用户消息ID列表 = ['m-2']
    记录.call(内部, 'r-3')

    const 查 = (id: string) =>
      取出回合角色消息ID('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', id)
    expect(查('m-1')).toEqual({ 已登记: true, 角色消息ID列表: ['r-1'] })
    expect(查('m-2')).toEqual({ 已登记: true, 角色消息ID列表: ['r-1', 'r-3'] })
    expect(查('m-3')).toEqual({ 已登记: true, 角色消息ID列表: ['r-2'] })
    expect(查('m-unknown')).toEqual({ 已登记: false, 角色消息ID列表: [] })
  })
})
