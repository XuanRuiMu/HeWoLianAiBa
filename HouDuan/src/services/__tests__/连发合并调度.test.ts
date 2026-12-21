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
  lieBiao: [] as DuiHuaLiShiXiang[],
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
  gengXinHaoGanDu: vi.fn(async () => ({ cheng_gong: true })),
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
import { 保存角色XiaoXi } from '../AI输入准备'
import { 发送表情包消息 } from '../表情包选取'
import { 撤回角色消息, 保存角色媒体消息 } from '../消息'
import type { 消息信息 } from '../消息'
import { quBenLunLianFaJiaoDian } from '../对话渲染'
import { chuLiYouXiJieShu } from '../胜利失败条件'
import { 尝试合成语音 } from '../TTS服务'
import { 计算TTS概率 } from '../TTS概率计算'
import { debug日志, jiLuXiaoXiCaoZuo } from '../../utils/debug日志'
import { peiZhi } from '../../config'

const 等待上限次 = 200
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
  vi.mocked(发送表情包消息).mockReset()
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

    推送.call(内部, [{ id: 'x-1', nei_rong: '在的', fa_song_zhe_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', fa_song_zhe_lei_xing: 'jiaose' }], {
      处理ID: 1,
      驱动消息ID: null,
    })
    expect(内部.本回合已交付).toBe(true)
  })
})

describe('已经交付给用户之后到达的新消息排队补答', () => {
  it('本轮还在发后半段：新消息排队、控制器不断，本轮收尾后排队那条真的被补答', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '我们去哪吃饭啊？')]

    const 表情包挂起 = 造挂起()
    let 表情包调用 = 0
    vi.mocked(发送表情包消息).mockImplementation(async (_yongHu: string, _jiaoSe: string, duanMing: string) => {
      表情包调用 += 1
      if (表情包调用 === 1) await 表情包挂起.promise
      return {
        leiXing: '图库' as const,
        xiaoXi: 造图片消息(`t-${duanMing}`, duanMing),
        jieXi: { laiYuan: '图库' as const, duanMing, mingCheng: '', jieXiFangShi: '精确' as const, shuoMing: '', tiaoMu: null },
      }
    })
    vi.mocked(yunXingAIYinQing)
      .mockResolvedValueOnce(回复(['第一段', '[表情包:猫猫头]']))
      .mockResolvedValueOnce(回复(['你说去哪？那就去楼下吃']))

    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => 推送文案(发射列表).length === 1 && 内部.处理中 === true)
    expect(推送文案(发射列表)).toEqual(['第一段'])

    const 本轮处理ID = 内部.当前处理ID as number
    const 本轮控制器 = 内部.取消控制器 as AbortController

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    await 调度器.处理用户消息('m-2')

    expect(本轮控制器.signal.aborted).toBe(false)
    expect(内部.处理中).toBe(true)
    expect(内部.当前处理ID).toBe(本轮处理ID)
    expect(vi.mocked(yunXingAIYinQing)).toHaveBeenCalledTimes(1)

    表情包挂起.放行()
    await 首轮
    await 直到(() => 推送文案(发射列表).length === 3)
    expect(推送文案(发射列表)).toEqual(['第一段', '[表情包:猫猫头]', '你说去哪？那就去楼下吃'])
    expect(vi.mocked(yunXingAIYinQing)).toHaveBeenCalledTimes(2)
    expect(vi.mocked(yunXingAIYinQing).mock.calls[1][0].yong_hu_xin_xiao_xi).toContain('你说去哪？')
    expect(vi.mocked(yunXingAIYinQing).mock.calls[1][0].yong_hu_xin_xiao_xi).not.toContain('我们去哪吃饭啊')
    expect(vi.mocked(保存角色XiaoXi).mock.calls.map(([canShu]) => (canShu as { nei_rong: string }).nei_rong)).toEqual([
      '第一段',
      '你说去哪？那就去楼下吃',
    ])
    await 直到(() => 内部.处理中 === false)
    await new Promise((resolve) => setTimeout(resolve, 30))
  })

  it('本轮已经交付：不打断，收尾时按最后一次交付之后的消息补一轮，新消息不被好感度评判阻塞', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '我们去哪吃饭啊？')]

    const 交付后卡住 = 造挂起()
    内部.更新好感度 = () => 交付后卡住.promise
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['先下楼看看']))

    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.本回合已交付 === true)
    await 直到(() => 内部.处理中 === false)

    expect(内部.处理中).toBe(false)
    expect(vi.mocked(保存角色XiaoXi)).toHaveBeenCalledTimes(1)

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['那就那家新开的面馆']))

    await 调度器.处理用户消息('m-2')
    await 直到(() => vi.mocked(保存角色XiaoXi).mock.calls.length === 2)

    expect(vi.mocked(保存角色XiaoXi).mock.calls.map(([canShu]) => canShu.nei_rong)).toEqual([
      '先下楼看看',
      '那就那家新开的面馆',
    ])
    const 补答输入 = vi.mocked(yunXingAIYinQing).mock.calls[1][0]
    expect(补答输入.yong_hu_xin_xiao_xi).toContain('你说去哪？')
    expect(补答输入.yong_hu_xin_xiao_xi).not.toContain('我们去哪吃饭啊')
    expect(推送文案(发射列表)).toEqual(['先下楼看看', '那就那家新开的面馆'])

    交付后卡住.放行()
    await new Promise((resolve) => setTimeout(resolve, 50))
  })
})

function 造图片消息(id: string, duanMing: string): 消息信息 {
  return {
    ...造角色消息(`[表情包:${duanMing}]`, 'biaoQingBao'),
    id,
    nei_rong_kuai: [{ lei_xing: 'tupian', mei_ti_lei_bie: 'biaoqingshu', duan_ming: duanMing }],
  } as 消息信息
}

function 造角色消息(neiRong: string, leiXing = 'wenben') {
  return {
    id: `jiaose-${neiRong}`,
    hui_hua_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    fa_song_zhe_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    fa_song_zhe_lei_xing: 'jiaose' as const,
    ai_biao_shi: true,
    nei_rong: neiRong,
    lei_xing: leiXing,
    shi_jian_chuo: Date.now(),
    yi_du: false,
  }
}

describe('落库窗口里被判作废后的收敛', () => {
  it('文字已写进库才判出作废：撤回这条收敛、不推送，用户刷新也看不到旧文案', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '去楼下？')]

    const 旧落库 = 造挂起()
    vi.mocked(保存角色XiaoXi).mockImplementationOnce(async (canShu: { nei_rong: string }) => {
      await 旧落库.promise
      return 造角色消息(canShu.nei_rong)
    })
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['那我们去楼下吃吧']))

    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(保存角色XiaoXi).mock.calls.length === 1)

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['那就楼下那家面馆吧']))
    await 调度器.处理用户消息('m-2')
    await 直到(() => 推送文案(发射列表).length === 1)

    旧落库.放行()
    await 首轮
    await 直到(() => vi.mocked(撤回角色消息).mock.calls.length === 1)

    expect(推送文案(发射列表)).toEqual(['那就楼下那家面馆吧'])
    expect(vi.mocked(撤回角色消息)).toHaveBeenCalledWith({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      xiao_xi_id: 'jiaose-那我们去楼下吃吧',
    })
    expect(vi.mocked(保存角色XiaoXi).mock.calls.map(([canShu]) => canShu.nei_rong)).toEqual([
      '那我们去楼下吃吧',
      '那就楼下那家面馆吧',
    ])
  })

  it('表情包已入库才判出作废：同样撤回收敛，本轮表情包账不增也不推送', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '笑死我了')]

    const 旧发图 = 造挂起()
    vi.mocked(发送表情包消息).mockImplementationOnce(async (_yongHu: string, _jiaoSe: string, duanMing: string) => {
      await 旧发图.promise
      return {
        leiXing: '图库' as const,
        xiaoXi: 造角色消息('', 'tupian'),
        jieXi: {
          laiYuan: '图库' as const,
          duanMing,
          mingCheng: '',
          jieXiFangShi: '精确' as const,
          shuoMing: '',
          tiaoMu: null,
        },
      }
    })
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['[表情包:狗头]']))

    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(发送表情包消息).mock.calls.length === 1)
    const 旧处理ID = 内部.当前处理ID as number

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说啥'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['就这张']))
    await 调度器.处理用户消息('m-2')
    await 直到(() => 推送文案(发射列表).length === 1)

    旧发图.放行()
    await 首轮
    await 直到(() => vi.mocked(撤回角色消息).mock.calls.length === 1)

    expect(推送文案(发射列表)).toEqual(['就这张'])
    expect(vi.mocked(撤回角色消息)).toHaveBeenCalledWith({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      xiao_xi_id: 'jiaose-',
    })
    const 取账 = 内部.取本轮已发表情包数 as (id: number) => number
    expect(取账.call(内部, 旧处理ID)).toBe(0)
  })

  it('定向撤回只命中旧消息，新回合已落库的那条一条都不动', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '去楼下？')]

    const 旧落库 = 造挂起()
    vi.mocked(保存角色XiaoXi).mockImplementationOnce(async (canShu: { nei_rong: string }) => {
      await 旧落库.promise
      return 造角色消息(canShu.nei_rong)
    })
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['那我们去楼下吃吧']))

    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(保存角色XiaoXi).mock.calls.length === 1)

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['那就楼下那家面馆吧']))
    await 调度器.处理用户消息('m-2')
    await 直到(() => 推送文案(发射列表).length === 1)

    旧落库.放行()
    await 首轮
    await 直到(() => vi.mocked(撤回角色消息).mock.calls.length === 1)

    const 新回合消息 = 历史桩.lieBiao.filter((xiaoXi) => xiaoXi.fa_song_zhe_lei_xing === 'jiaose').at(-1)
    const 撤回参数 = vi.mocked(撤回角色消息).mock.calls[0][0]
    expect(撤回参数.xiao_xi_id).toBe('jiaose-那我们去楼下吃吧')
    expect(撤回参数.xiao_xi_id).not.toBe(新回合消息?.id)
    expect(vi.mocked(撤回角色消息)).toHaveBeenCalledTimes(1)
  })

  it('表白已入库才判出作废：定向撤回表白这条，不推送也不进等待表白状态', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '你喜欢我吗？')]

    const 旧落库 = 造挂起()
    vi.mocked(保存角色XiaoXi).mockImplementationOnce(async (canShu: { nei_rong: string }) => {
      await 旧落库.promise
      return 造角色消息(canShu.nei_rong)
    })
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce({
      ...回复(['我喜欢你']),
      ce_lue: { shi_fou_zhu_dong_biao_bai: true } as unknown as AIYinQingShuChu['ce_lue'],
    })

    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(保存角色XiaoXi).mock.calls.length === 1)

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '真的吗'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['真的']))
    await 调度器.处理用户消息('m-2')
    await 直到(() => 推送文案(发射列表).length === 1)

    旧落库.放行()
    await 首轮
    await 直到(() => vi.mocked(撤回角色消息).mock.calls.length === 1)

    expect(推送文案(发射列表)).toEqual(['真的'])
    expect(vi.mocked(撤回角色消息)).toHaveBeenCalledWith({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      xiao_xi_id: 'jiaose-我喜欢你',
    })
  })

  it('语音已入库才判出作废：定向撤回这条语音，语音行不留在对话里', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '想听你的声音')]
    const 原开关 = peiZhi.ttsEnabled
    peiZhi.ttsEnabled = true
    try {
      vi.mocked(计算TTS概率).mockReturnValueOnce({ 是否触发: true } as unknown as ReturnType<typeof 计算TTS概率>)
      vi.mocked(尝试合成语音).mockResolvedValueOnce({ mediaId: 'mf-1', durationMs: 1200 })
      const 旧落库 = 造挂起()
      vi.mocked(保存角色媒体消息).mockImplementationOnce(async () => {
        await 旧落库.promise
        return 造角色消息('想听你的声音', 'yuYin')
      })
      vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['想听你的声音']))

      const 首轮 = 调度器.处理用户消息('m-1')
      await 直到(() => vi.mocked(保存角色媒体消息).mock.calls.length === 1)

      历史桩.lieBiao.push(造历史('yonghu', 'm-2', '还是发文字吧'))
      vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['好']))
      await 调度器.处理用户消息('m-2')
      await 直到(() => 推送文案(发射列表).length === 1)

      旧落库.放行()
      await 首轮
      await 直到(() => vi.mocked(撤回角色消息).mock.calls.length === 1)

      expect(推送文案(发射列表)).toEqual(['好'])
      expect(vi.mocked(撤回角色消息)).toHaveBeenCalledWith({
        yong_hu_id: '11111111-1111-4111-8111-111111111111',
        jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        xiao_xi_id: 'jiaose-想听你的声音',
      })
      expect(vi.mocked(保存角色XiaoXi)).not.toHaveBeenCalledWith(
        expect.objectContaining({ nei_rong: '想听你的声音' }),
      )
    } finally {
      peiZhi.ttsEnabled = 原开关
    }
  })

  it('AI语音总开关关闭时整段按文字发出，不进语音落库路径也不撤回收敛', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '晚上好')]
    const 原开关 = peiZhi.ttsEnabled
    peiZhi.ttsEnabled = false
    try {
      vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['晚上好呀']))

      await 调度器.处理用户消息('m-1')
      await 直到(() => 推送文案(发射列表).length === 1)

      expect(推送文案(发射列表)).toEqual(['晚上好呀'])
      expect(vi.mocked(计算TTS概率)).not.toHaveBeenCalled()
      expect(vi.mocked(尝试合成语音)).not.toHaveBeenCalled()
      expect(vi.mocked(保存角色媒体消息)).not.toHaveBeenCalled()
      expect(vi.mocked(撤回角色消息)).not.toHaveBeenCalled()
    } finally {
      peiZhi.ttsEnabled = 原开关
    }
  })
})

describe('作废消息撤回的结果分级', () => {
  it('撤回失败记 warn，带消息ID与原因，且不写成功的撤回操作日志', async () => {
    const { 内部 } = 造调度器()
    vi.mocked(撤回角色消息).mockResolvedValueOnce({ cheng_gong: false, ti_shi: '超过可撤回时限' })
    const 收敛 = 内部.收敛已作废落库消息 as (处理ID: number, xiaoXiId: string) => Promise<void>

    await 收敛.call(内部, 7, 'x-old')

    expect(vi.mocked(撤回角色消息)).toHaveBeenCalledWith({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      xiao_xi_id: 'x-old',
    })
    expect(vi.mocked(debug日志.warn)).toHaveBeenCalledWith(
      'AI调度器',
      expect.stringContaining('撤回失败'),
      expect.objectContaining({
        xiang_qing: expect.objectContaining({ xiao_xi_id: 'x-old', yuan_yin: '超过可撤回时限' }),
      }),
    )
    expect(vi.mocked(jiLuXiaoXiCaoZuo)).not.toHaveBeenCalledWith(
      '角色消息撤回',
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything(),
    )
    expect(vi.mocked(debug日志.info)).not.toHaveBeenCalledWith(
      'AI调度器',
      expect.stringContaining('已撤回这条消息收敛'),
      expect.anything(),
    )
  })

  it('撤回成功记 info 与撤回操作日志，消息ID一致', async () => {
    const { 内部 } = 造调度器()
    const 收敛 = 内部.收敛已作废落库消息 as (处理ID: number, xiaoXiId: string) => Promise<void>

    await 收敛.call(内部, 8, 'x-new')

    expect(vi.mocked(jiLuXiaoXiCaoZuo)).toHaveBeenCalledWith('角色消息撤回', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'jiaose', {
      xiao_xi_id: 'x-new',
    })
    expect(vi.mocked(debug日志.info)).toHaveBeenCalledWith(
      'AI调度器',
      expect.stringContaining('已撤回这条消息收敛'),
      expect.objectContaining({ xiang_qing: expect.objectContaining({ xiao_xi_id: 'x-new' }) }),
    )
    expect(vi.mocked(debug日志.warn)).not.toHaveBeenCalled()
  })
})

describe('被作废的角色消息不再截断连发焦点', () => {
  it('历史尾部是 [用户, 角色, 用户] 时 null 焦点合并仍同时拿到两条用户消息', () => {
    const 历史 = [
      造历史('yonghu', 'm-1', '去楼下？'),
      { ...造历史('jiaose', 'r-1', '那我们先下楼'), yi_che_hui: true },
      造历史('yonghu', 'm-2', '你说去哪？'),
    ]

    const 焦点 = quBenLunLianFaJiaoDian(历史, null)

    expect(焦点?.xiaoXiLieBiao.map((xiaoXi) => xiaoXi.id)).toEqual(['m-1', 'm-2'])
  })
})

describe('收尾续答与新消息并发', () => {
  it('收尾读历史期间新消息已经起了一轮：好感度评判不阻塞新消息，不再叠加续答那一轮，新回合焦点含两条', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('yonghu', 'm-1', '我们去哪吃饭啊？')]
    const 好感度卡住 = 造挂起()
    内部.更新好感度 = () => 好感度卡住.promise
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['先下楼看看']))

    const 投递 = vi.spyOn(调度器, '处理用户消息')
    const 原读取首条 = (内部.读取未答段首条ID as (...args: unknown[]) => Promise<string | null>).bind(调度器)
    const 读历史卡住 = 造挂起()
    let 收尾已卡住 = false
    内部.读取未答段首条ID = async () => {
      收尾已卡住 = true
      await 读历史卡住.promise
      return 原读取首条()
    }

    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => 内部.本回合已交付 === true && 收尾已卡住)
    expect(内部.处理中).toBe(false)

    历史桩.lieBiao.push(造历史('yonghu', 'm-2', '你说去哪？'))
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复([]))
    await 调度器.处理用户消息('m-2')

    读历史卡住.放行()
    await 首轮
    await 直到(() => 内部.处理中 === false)
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(vi.mocked(yunXingAIYinQing)).toHaveBeenCalledTimes(2)
    expect(vi.mocked(保存角色XiaoXi)).toHaveBeenCalledTimes(1)
    expect(投递).toHaveBeenCalledTimes(2)
    expect(推送文案(发射列表)).toEqual(['先下楼看看'])
    const 新回合输入 = vi.mocked(yunXingAIYinQing).mock.calls[1][0]
    expect(新回合输入.yong_hu_xin_xiao_xi).toContain('你说去哪？')
    expect(新回合输入.yong_hu_xin_xiao_xi).not.toContain('我们去哪吃饭啊')
    expect(内部.处理中).toBe(false)

    好感度卡住.放行()
    await new Promise((resolve) => setTimeout(resolve, 50))
  })
})

describe('打断风暴落在接管后到重置前的空档', () => {
  it('三条连发只起一轮、只落库推送一次、连发判负计数不再累加', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    历史桩.lieBiao = [造历史('jiaose', 'r-0', '刚到家'), 造历史('yonghu', 'm-1', '在吗')]

    const 首轮卡住 = 造挂起()
    vi.mocked(yunXingAIYinQing).mockImplementationOnce(async () => {
      await 首轮卡住.promise
      return 回复(['在呢'])
    })
    const 首轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(yunXingAIYinQing).mock.calls.length === 1)
    const 判负基线 = 内部.连发判负累计数 as number

    const 闸门卡住 = 造挂起()
    chongTuHuMock.huoQuChongTuZhuangTai.mockImplementationOnce(async () => {
      await 闸门卡住.promise
      return 'wu'
    })
    历史桩.lieBiao.push(
      造历史('yonghu', 'm-2', '下楼吧'),
      造历史('yonghu', 'm-3', '快点'),
      造历史('yonghu', 'm-4', '别磨蹭'),
    )
    vi.mocked(yunXingAIYinQing).mockResolvedValueOnce(回复(['好，楼下等你']))

    const 风暴 = [调度器.处理用户消息('m-2'), 调度器.处理用户消息('m-3'), 调度器.处理用户消息('m-4')]
    闸门卡住.放行()
    await Promise.all(风暴)
    await 直到(() => 推送文案(发射列表).length === 1)
    await 直到(() => 内部.处理中 === false)

    首轮卡住.放行()
    await 首轮
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(vi.mocked(yunXingAIYinQing)).toHaveBeenCalledTimes(2)
    expect(vi.mocked(保存角色XiaoXi)).toHaveBeenCalledTimes(1)
    expect(推送文案(发射列表)).toEqual(['好，楼下等你'])
    expect(vi.mocked(chuLiYouXiJieShu)).not.toHaveBeenCalledWith('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'shi_bai_mian_da_rao')
    expect(内部.连发判负累计数).toBeLessThanOrEqual(判负基线)
    const 合并回合输入 = vi.mocked(yunXingAIYinQing).mock.calls[1][0]
    expect(合并回合输入.yong_hu_xin_xiao_xi).toContain('别磨蹭')
    expect(合并回合输入.benLunJiaoDianId).toBeNull()
  })
})
