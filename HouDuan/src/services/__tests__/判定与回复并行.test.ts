import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { AIYinQingShuChu, ChongTuZhuangTaiMing, DuiHuaLiShiXiang, YouXiJieShuJieGuo } from '../../types'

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

const 历史桩 = vi.hoisted(() => ({ lieBiao: [] as DuiHuaLiShiXiang[] }))

const chongTuHuMock = vi.hoisted(() => ({
  biaoJiXiaoXiYiDu: vi.fn(async () => undefined),
  diZengFuYanJiShu: vi.fn(async () => 1),
  huaJieChongTu: vi.fn(async () => true),
  huoQuChongTuXinXi: vi.fn(async () => null),
  huoQuChongTuZhuangTai: vi.fn(async (): Promise<ChongTuZhuangTaiMing> => 'wu'),
  renSheHuaJieJiaCheng: vi.fn(() => 4),
  shengJiChongTu: vi.fn(async () => ({ chengGong: false, shengJi: false, zhuangTai: null })),
}))

const 判定桩 = vi.hoisted(() => ({
  jianCe: vi.fn(async (): Promise<YouXiJieShuJieGuo | null> => null),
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
vi.mock('../冲突弧', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../冲突弧')>()),
  ...chongTuHuMock,
}))
vi.mock('../好感度评判', () => ({
  pingPanHaoGanDuPiLiangNei: vi.fn(async () => {
    throw new Error('本轮不评判好感度')
  }),
  pingPanXiuFu: vi.fn(async () => undefined),
}))
vi.mock('../AI引擎', () => ({ yunXingAIYinQing: vi.fn() }))
vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(async (canShu: { nei_rong: string }) => ({
    id: `jiaose-${canShu.nei_rong}`,
    hui_hua_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    fa_song_zhe_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    fa_song_zhe_lei_xing: 'jiaose',
    ai_biao_shi: true,
    fa_song_zhe_ming: '糖糖',
    nei_rong: canShu.nei_rong,
    lei_xing: 'wenben',
    shi_jian_chuo: Date.now(),
    yi_du: false,
  })),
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
  jianCeYongHuXiaoXiBingChuLi: (...canShu: unknown[]) => 判定桩.jianCe(...(canShu as [])),
  chuLiAIHuiFuHouJieShuJianCha: vi.fn(async () => null),
  chuLiYouXiJieShu: vi.fn(),
  触发消息已全部撤回: vi.fn(async () => false),
  结算暂存神经病: vi.fn(async () => null),
  计数结局判定: vi.fn(async () => 1),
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
import { debug日志 } from '../../utils/debug日志'
import { 计数结局判定 } from '../胜利失败条件'

const 公开编号 = 'JS3240C0103E80AE41'
const 用户ID = '11111111-1111-4111-8111-111111111111'

function 造历史(id: string, neiRong: string): DuiHuaLiShiXiang {
  return {
    id,
    fa_song_zhe_lei_xing: 'yonghu',
    fa_song_zhe_ming: '对方',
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

function 造挂起() {
  let 放行: () => void = () => undefined
  const promise = new Promise<void>((jie) => {
    放行 = jie
  })
  return { promise, 放行 }
}

let 当前调度器: AI回复调度器 | null = null

function 造调度器() {
  const 发射列表: Array<{ shiJian: string; fuZai: unknown }> = []
  const emit = vi.fn((shiJian: string, fuZai: unknown) => {
    发射列表.push({ shiJian, fuZai })
  })
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const 调度器 = new AI回复调度器(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    用户ID,
    'E',
    io,
    公开编号,
  )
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

async function 直到(条件: () => boolean): Promise<void> {
  for (let i = 0; i < 300; i += 1) {
    if (条件()) return
    await new Promise((jie) => setTimeout(jie, 5))
  }
  throw new Error('等待超时')
}

beforeEach(() => {
  vi.clearAllMocks()
  历史桩.lieBiao = [造历史('m-1', '我回来了')]
  判定桩.jianCe.mockResolvedValue(null)
  chongTuHuMock.huoQuChongTuZhuangTai.mockResolvedValue('wu')
  vi.mocked(yunXingAIYinQing).mockResolvedValue(回复(['先去洗个澡']))
})

afterEach(async () => {
  当前调度器?.重置()
  当前调度器 = null
  await new Promise((jie) => setTimeout(jie, 5))
})

describe('判定与回复生成同时启动', () => {
  it('判定还没回来时回复已经开始生成，生成完先暂存不落库不推送', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    const 判定挂起 = 造挂起()
    判定桩.jianCe.mockImplementation(async () => {
      await 判定挂起.promise
      return null
    })

    const 本轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(yunXingAIYinQing).mock.calls.length === 1)
    await new Promise((jie) => setTimeout(jie, 30))

    expect(vi.mocked(保存角色XiaoXi)).not.toHaveBeenCalled()
    expect(推送文案(发射列表)).toEqual([])

    判定挂起.放行()
    await 本轮
    await 直到(() => 推送文案(发射列表).length === 1)
    expect(vi.mocked(保存角色XiaoXi)).toHaveBeenCalledTimes(1)
    expect(推送文案(发射列表)).toEqual(['先去洗个澡'])
  })

  it('没有结局时判定一回来就立刻发出暂存的回复', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    await 调度器.处理用户消息('m-1')
    await 直到(() => 推送文案(发射列表).length === 1)
    expect(推送文案(发射列表)).toEqual(['先去洗个澡'])
  })
})

describe('判出结局时丢弃暂存回复', () => {
  it('失败结局且不可继续聊天：暂存回复不落库不推送', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    const 判定挂起 = 造挂起()
    判定桩.jianCe.mockImplementation(async () => {
      await 判定挂起.promise
      return {
        jie_guo_lei_xing: 'shi_bai_guo_zao_biao_bai',
        zhuang_tai_wen_ben: '太早了',
        jie_guo_wen_an: '',
        shi_fou_tong_guan: false,
        ke_ji_xu_liao_tian: false,
        shi_fou_zha_xing: false,
        dang_an_id: null,
      } as YouXiJieShuJieGuo
    })

    const 本轮 = 调度器.处理用户消息('m-1')
    await 直到(() => vi.mocked(yunXingAIYinQing).mock.calls.length === 1)
    判定挂起.放行()
    await 本轮
    await 直到(() => 内部.处理中 === false)
    await new Promise((jie) => setTimeout(jie, 20))

    expect(vi.mocked(保存角色XiaoXi)).not.toHaveBeenCalled()
    expect(推送文案(发射列表)).toEqual([])
    expect(内部.结局已定本回合).toBe(false)
  })

  it('判出结局后 AI 状态收敛到空闲，前端不残留正在输入', async () => {
    const { 调度器, 内部, 发射列表 } = 造调度器()
    判定桩.jianCe.mockResolvedValue({
      jie_guo_lei_xing: 'shi_bai_guo_zao_biao_bai',
      zhuang_tai_wen_ben: '太早了',
      jie_guo_wen_an: '',
      shi_fou_tong_guan: false,
      ke_ji_xu_liao_tian: false,
      shi_fou_zha_xing: false,
      dang_an_id: null,
    } as YouXiJieShuJieGuo)

    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.处理中 === false)
    await new Promise((jie) => setTimeout(jie, 20))

    const 状态序列 = 发射列表
      .filter((条) => 条.shiJian === 'AI状态')
      .map((条) => (条.fuZai as { zhuang_tai: string }).zhuang_tai)
    expect(状态序列).toContain('zheng_zai_shu_ru')
    expect(状态序列.at(-1)).toBe('kong_xian')
  })

  it('恋爱胜利且可继续聊天：暂存回复照发', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    判定桩.jianCe.mockResolvedValue({
      jie_guo_lei_xing: 'sheng_li_ai_qing',
      zhuang_tai_wen_ben: '成了',
      jie_guo_wen_an: '',
      shi_fou_tong_guan: true,
      ke_ji_xu_liao_tian: true,
      shi_fou_zha_xing: false,
      dang_an_id: 'd-1',
    } as YouXiJieShuJieGuo)

    await 调度器.处理用户消息('m-1')
    await 直到(() => 推送文案(发射列表).length === 1)
    expect(推送文案(发射列表)).toEqual(['先去洗个澡'])
  })
})

describe('调度器不拿内部 UUID 顶替公开编号', () => {
  it('构造时没拿到对外编号，事件一律不发并记 error，绝不把内部 ID 推给前端', async () => {
    const 发射列表: Array<{ shiJian: string; fuZai: unknown }> = []
    const emit = vi.fn((shiJian: string, fuZai: unknown) => {
      发射列表.push({ shiJian, fuZai })
    })
    const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
    const 调度器 = new AI回复调度器('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 用户ID, 'E', io)
    当前调度器 = 调度器
    const 内部 = 调度器 as unknown as Record<string, unknown>
    内部.等待间隔 = async () => undefined
    内部.等待表情包后短间隔 = async () => undefined
    内部.更新好感度 = async () => null

    await 调度器.处理用户消息('m-1')
    await 直到(() => 内部.处理中 === false)
    await new Promise((jie) => setTimeout(jie, 20))

    expect(推送文案(发射列表)).toEqual([])
    const 编号类事件 = 发射列表.filter((条) =>
      ['角色回复', 'AI状态', '已读不回'].includes(条.shiJian),
    )
    expect(编号类事件).toEqual([])
    expect(vi.mocked(debug日志.error).mock.calls.some(([leiXing]) => leiXing === '事件出口')).toBe(true)
  })
})

describe('判定异常按无结局放行', () => {
  it('判定抛错时照常发出回复，并打 warn、计入异常计数', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    判定桩.jianCe.mockRejectedValue(new Error('判定服务抖动'))

    await 调度器.处理用户消息('m-1')
    await 直到(() => 推送文案(发射列表).length === 1)

    expect(推送文案(发射列表)).toEqual(['先去洗个澡'])
    const 告警 = vi.mocked(debug日志.warn).mock.calls.filter(([leiXing]) => leiXing === 'AI调度器')
    const 判定告警 = 告警.find(([, wenBen]) => String(wenBen).includes('结局判定'))
    expect(判定告警).toBeTruthy()
    expect(String(判定告警?.[2]?.xiang_qing?.fen_lei)).toBe('判定异常')
    expect(vi.mocked(计数结局判定)).toHaveBeenCalledWith('异常')
  })

  it('判定超时时按"判定超时"归类，不混进异常', async () => {
    const { 调度器, 发射列表 } = 造调度器()
    判定桩.jianCe.mockRejectedValue(new Error('结局判定超时'))

    await 调度器.处理用户消息('m-1')
    await 直到(() => 推送文案(发射列表).length === 1)

    const 告警 = vi.mocked(debug日志.warn).mock.calls.filter(([leiXing]) => leiXing === 'AI调度器')
    const 判定告警 = 告警.find(([, wenBen]) => String(wenBen).includes('结局判定'))
    expect(String(判定告警?.[2]?.xiang_qing?.fen_lei)).toBe('判定超时')
  })
})
