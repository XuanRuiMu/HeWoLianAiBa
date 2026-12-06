import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { ChongTuZhuangTaiMing } from '../../types'

const redisMock = vi.hoisted(() => ({
  get: vi.fn(async () => null),
  set: vi.fn(async () => 'OK'),
  del: vi.fn(async () => 1),
}))

const chongTuHuMock = vi.hoisted(() => ({
  ChongTuWanFaPeiZhi: { shengJiXinQingQiangDu: 90, huaJieXinQingQiangDu: 15, huaJieXinQingMing: '平静', shengJiXinQingMing: '生气', shengQiXingTaiZuiDiQiangDu: 60, kuaiReHuaJieJiaCheng: 6, manReHuaJieJiaCheng: 3, moRenHuaJieJiaCheng: 4, xiuFuPanDuanPinKongChuangKouHaoMiao: 60000, xiuFuPanDuanPinKongShangXian: 3, xiuFuPanDuanLianXuShiBaiYuZhi: 3 },
  ChongTuZhuangTaiZhongWen: { wu: '无冲突', lengZhan: '冷战', huiBi: '回避', yiDuBuHui: '已读不回' },
  biaoJiXiaoXiYiDu: vi.fn(async () => undefined),
  diZengFuYanJiShu: vi.fn(async () => 1),
  huaJieChongTu: vi.fn(async () => true),
  huoQuChongTuXinXi: vi.fn(async (): Promise<{ zhuangTai: ChongTuZhuangTaiMing; shiYou: string; shengJiJiShu: number } | null> => null),
  huoQuChongTuZhuangTai: vi.fn(async (): Promise<ChongTuZhuangTaiMing> => 'wu'),
  renSheHuaJieJiaCheng: vi.fn(() => 4),
  shengJiChongTu: vi.fn(async () => ({ chengGong: false, shengJi: false, zhuangTai: null })),
}))

const 评判Mock = vi.hoisted(() => ({
  pingPanHaoGanDuPiLiangNei: vi.fn(),
  pingPanXiuFu: vi.fn(),
}))

const 日志Mock = vi.hoisted(() => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuSocketShiJian: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuHaoGanDuBianHua: vi.fn(),
}))

vi.mock('../../redis', () => ({
  redis: redisMock,
  daiRongDuanZhiXing: vi.fn(async (_m: string, d: () => Promise<unknown>) => d()),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  tanCeRedisJiuXu: vi.fn(async () => true),
  biaoJiRedisYiTanCeShiBai: vi.fn(),
  gouJianRedisLianJiePeiZhi: vi.fn(() => ({ host: '127.0.0.1', port: 6379 })),
}))
vi.mock('../冲突弧', () => chongTuHuMock)
vi.mock('../好感度评判', () => 评判Mock)
vi.mock('../AI引擎', () => ({ yunXingAIYinQing: vi.fn() }))
vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(async () => null),
  huoQuAIJiaoSeXinXi: vi.fn(async () => ({ jiao_se_id: 'j-1', wei_xin_ming: '糖糖' })),
  huoQuZuiJinDuiHuaLiShi: vi.fn(async () => []),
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
vi.mock('../../数据库', () => ({ 数据库: { query: vi.fn(async () => ({ rows: [] })) } }))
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
}))
vi.mock('../对话摘要', () => ({
  duQuTongBuZhaiYao: vi.fn(() => ''),
  duQuDuiHuaZhaiYao: vi.fn(async () => null),
  gouJianZhaiYaoZhuRuWenBen: vi.fn(() => ''),
  huanCunTongBuZhaiYao: vi.fn(),
  shengChengBingLuoKuZhaiYao: vi.fn(async () => undefined),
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
import { 保存角色XiaoXi } from '../AI输入准备'
import { chuLiYouXiJieShu } from '../胜利失败条件'
import { XiaoXiPeiZhi } from '../../config/消息配置'
import { 作废会话在途回合, 清空调度器在途登记 } from '../调度器在途登记'

function 造调度器() {
  const emit = vi.fn()
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const 调度器 = new AI回复调度器('j-1', 'u-1', 'E', io)
  const 内部 = 调度器 as unknown as Record<string, unknown>
  内部.计算间隔 = () => 0
  内部.获取最新消息文本 = async () => '对不起我错了'
  return { 调度器, 内部 }
}

beforeEach(() => {
  vi.clearAllMocks()
  清空调度器在途登记()
  chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('wu')
  chongTuHuMock.huaJieChongTu.mockResolvedValue(true)
})

describe('已读不回死锁：用户持续真诚道歉必须在有限轮内拿到回复', () => {
  it('频控超限那一轮直接放行，不静默', async () => {
    const { 调度器 } = 造调度器()
    chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('yiDuBuHui')
    评判Mock.pingPanXiuFu.mockResolvedValue('wuGuan')
    const 时刻 = (调度器 as unknown as { 修复判定调用时刻: number[] })
    时刻.修复判定调用时刻 = [Date.now(), Date.now(), Date.now()]

    const 被拦 = await (调度器 as unknown as { 已读不回闸前置检查: (id: string) => Promise<boolean> }).已读不回闸前置检查('m-1')

    expect(被拦).toBe(false)
    expect((调度器 as unknown as { 修复判定频控跳过: boolean }).修复判定频控跳过).toBe(true)
  })

  it('连续三次判定失败后自动放行，不会无限冷处理', async () => {
    const { 调度器 } = 造调度器()
    chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('yiDuBuHui')
    评判Mock.pingPanXiuFu.mockResolvedValue(undefined)
    const 闸 = 调度器 as unknown as { 已读不回闸前置检查: (id: string) => Promise<boolean>; 修复判定调用时刻: number[] }

    const 结果: boolean[] = []
    for (let i = 0; i < 4; i++) {
      闸.修复判定调用时刻 = []
      结果.push(await 闸.已读不回闸前置检查(`m-${i}`))
    }

    expect(结果[0]).toBe(true)
    expect(结果[1]).toBe(true)
    expect(结果[2]).toBe(false)
  })

  it('判定成功一轮立刻清零失败计数，不会把历史失败带到化解之后', async () => {
    const { 调度器, 内部 } = 造调度器()
    chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('yiDuBuHui')
    评判Mock.pingPanXiuFu.mockResolvedValueOnce(undefined).mockResolvedValueOnce('chengLi')
    const 闸 = 调度器 as unknown as { 已读不回闸前置检查: (id: string) => Promise<boolean>; 修复判定调用时刻: number[] }

    闸.修复判定调用时刻 = []
    await 闸.已读不回闸前置检查('m-1')
    expect(内部.修复判定连续失败).toBe(1)

    闸.修复判定调用时刻 = []
    const 放行 = await 闸.已读不回闸前置检查('m-2')

    expect(放行).toBe(false)
    expect(内部.修复判定连续失败).toBe(0)
    expect(chongTuHuMock.huaJieChongTu).toHaveBeenCalledTimes(1)
  })
})

describe('处理中标志不会永久卡死', () => {
  it('重置后处理中必然为 false，可继续处理新消息', () => {
    const { 调度器, 内部 } = 造调度器()
    内部.处理中 = true
    调度器.重置()
    expect(内部.处理中).toBe(false)
  })

  it('处理中且一次都没交付时，新消息打断旧回合：控制器被 abort、当前处理ID 递增、不排队等待', async () => {
    const { 调度器, 内部 } = 造调度器()
    const 取消控制器 = new AbortController()
    内部.处理中 = true
    内部.本回合已交付 = false
    内部.取消控制器 = 取消控制器
    内部.当前处理ID = 5
    内部.检测用户消息并决定后续 = async () => undefined

    await 调度器.处理用户消息('m-9')

    expect(取消控制器.signal.aborted).toBe(true)
    expect(内部.当前处理ID).toBeGreaterThan(5)
    expect(内部.取消控制器).toBeNull()
  })

  it('处理中但已经把回复交付给用户时，新消息排队等本轮收尾，不打断也不丢状态', async () => {
    const { 调度器, 内部 } = 造调度器()
    const 取消控制器 = new AbortController()
    内部.处理中 = true
    内部.本回合已交付 = true
    内部.取消控制器 = 取消控制器
    内部.当前处理ID = 5

    await 调度器.处理用户消息('m-10')

    expect(取消控制器.signal.aborted).toBe(false)
    expect(内部.当前处理ID).toBe(5)
    expect(内部.处理中).toBe(true)
  })
})

describe('打断期间的连发计数', () => {
  it('打断照常累计到预警条数并发出预警，计数随即清零', async () => {
    const { 调度器, 内部 } = 造调度器()
    vi.mocked(保存角色XiaoXi).mockResolvedValueOnce({
      id: 'y-1',
      hui_hua_id: 'j-1',
      fa_song_zhe_id: 'j-1',
      fa_song_zhe_lei_xing: 'jiaose',
      ai_biao_shi: true,
      nei_rong: '你还在吗',
      lei_xing: 'wenben',
      shi_jian_chuo: Date.now(),
      yi_du: false,
    })
    内部.处理中 = true
    内部.本回合已交付 = false
    内部.取消控制器 = new AbortController()
    内部.自上一条角色消息以来的用户消息计数 = XiaoXiPeiZhi.lianFaYuJingTiaoShu - 1

    await 调度器.处理用户消息('m-11')

    expect(vi.mocked(保存角色XiaoXi)).toHaveBeenCalledTimes(1)
    expect(内部.自上一条角色消息以来的用户消息计数).toBe(0)
  })

  it('打断不计入判负：打断前已达阈值前一条也不判负', async () => {
    const { 调度器, 内部 } = 造调度器()
    内部.处理中 = true
    内部.本回合已交付 = false
    内部.取消控制器 = new AbortController()
    内部.连发判负累计数 = XiaoXiPeiZhi.lianFaMianDaRaoTiaoShu - 1
    内部.检测用户消息并决定后续 = async () => undefined

    await 调度器.处理用户消息('m-12')

    expect(chuLiYouXiJieShu).not.toHaveBeenCalled()
    expect(内部.连发判负累计数).toBe(XiaoXiPeiZhi.lianFaMianDaRaoTiaoShu - 1)
  })

  it('没在生成时连发到判负阈值照常判负', async () => {
    const { 调度器, 内部 } = 造调度器()
    内部.连发判负累计数 = XiaoXiPeiZhi.lianFaMianDaRaoTiaoShu - 1
    内部.自上一条角色消息以来的用户消息计数 = 0

    await 调度器.处理用户消息('m-13')

    expect(chuLiYouXiJieShu).toHaveBeenCalledWith('u-1', 'j-1', 'shi_bai_mian_da_rao')
  })
})

describe('删除会话作废在途回合', () => {
  it('按会话作废后当前处理ID 递增、取消控制器被 abort，在途落库因此走已作废撤回', () => {
    const { 调度器, 内部 } = 造调度器()
    const 取消控制器 = new AbortController()
    内部.处理中 = true
    内部.当前处理ID = 7
    内部.取消控制器 = 取消控制器

    const 作废数 = 作废会话在途回合('u-1', 'j-1')

    expect(作废数).toBeGreaterThanOrEqual(1)
    expect(Number(内部.当前处理ID)).toBeGreaterThan(7)
    expect(取消控制器.signal.aborted).toBe(true)
    expect(内部.处理中).toBe(false)
    expect(调度器).toBeTruthy()
  })

  it('没有在途调度器的会话返回 0，不误伤别的会话', () => {
    造调度器()
    expect(作废会话在途回合('u-1', 'j-9')).toBe(0)
  })
})
