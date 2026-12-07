import { beforeEach, describe, expect, it, vi } from 'vitest'

const { 查询, 消息列表, 调用模型, 落库 } = vi.hoisted(() => ({
  查询: vi.fn(),
  消息列表: vi.fn(),
  调用模型: vi.fn(),
  落库: vi.fn(async () => undefined),
}))

vi.mock('../../数据库', () => ({
  数据库: {
    query: 查询,
    connect: vi.fn(async () => ({ release: () => undefined, query: vi.fn() })),
  },
}))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    keys: vi.fn(async () => []),
    hget: vi.fn(async () => null),
    hset: vi.fn(async () => 1),
    sadd: vi.fn(async () => 1),
    smembers: vi.fn(async () => []),
    lrange: vi.fn(async () => []),
  },
}))
vi.mock('../../socket/io', () => ({ huoQuIo: vi.fn(() => null) }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  jiLuAIJiLu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('../消息', () => ({ 取消息列表: 消息列表 }))
vi.mock('../战绩', () => ({ gengXinFuPanNeiRong: 落库 }))
vi.mock('../关键事件提取', () => ({ tiQuBingLuoKuGuanJianShiJian: vi.fn(async () => []) }))
vi.mock('../文档文本提取', () => ({ buQiWenJianTiQuWenBen: vi.fn(async (列: unknown) => 列) }))
vi.mock('../../utils/通用模型调用', () => ({ 按配置调用: 调用模型 }))

import { guoLvFenXiBiaoDa } from '../../utils/分析层表达过滤'
import { shengChengFuPan } from '../复盘'

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = '22222222-2222-4222-8222-222222222222'
const 档案ID = '33333333-3333-4333-8333-333333333333'

function 消息(内容: string, 发送者: 'yonghu' | 'jiaose' = 'yonghu', 分钟 = 0) {
  return {
    id: 内容,
    hui_hua_id: 角色ID,
    fa_song_zhe_id: 用户ID,
    fa_song_zhe_lei_xing: 发送者,
    ai_biao_shi: false,
    nei_rong: 内容,
    lei_xing: 'wenBen',
    shi_jian_chuo: Date.parse('2026-10-28T12:00:00.000Z') + 分钟 * 60 * 1000,
    yi_du: true,
    yi_che_hui: false,
  }
}

function 造查询(阶段: string, 总分: number, 是否渣型: boolean, 有效数: number) {
  查询
    .mockResolvedValueOnce({ rows: [{ 有效消息数: 有效数 }] })
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({
      rows: [{ 微信昵称: '对方', 性别: '女', MBTI: 'ISTJ', 是否渣型, 结局状态: 是否渣型 ? 'shi_bai_bei_zha_xing_qi_pian' : '', 随机性格: false, 对局模式: 'putong' }],
    })
    .mockResolvedValueOnce({ rows: [{ 信任度: 100, 亲密度: 90, 趣味度: 60, 关怀度: 50, 总分, 关系阶段: 阶段, 互动次数: 5 }] })
    .mockResolvedValueOnce({ rows: [{ 结果状态: 是否渣型 ? 'shi_bai_bei_zha_xing_qi_pian' : 'shi_bai_guo_zao_biao_bai', 摘要: {} }] })
}

function 造回复() {
  调用模型.mockResolvedValueOnce({
    neiRong: JSON.stringify({
      ju_pi_zhu: [{ ju_xu_hao: 1, pi_zhu_nei_rong: '这句开场有点敷衍', qing_gan: '消极' }],
      duan_pi_zhu: [{ duan_xu_hao: 1, pi_zhu_nei_rong: '第一段来得太急', qing_gan: '消极' }],
      zha_dian_ti_shi: '对方这句话是套路，下次先看TA有没有主动付出',
      zong_jie: {
        对象类型是: '渣型',
        用户表现: '都是因为TA是渣型才失败的',
        jie_ju_lei_xing: '被渣型套路了',
        jie_ju_yuan_yin: '因为TA是渣型所以这局失败',
        dui_xiang_lei_xing: '渣型',
        yong_hu_biao_xian: '都是因为TA是渣型才失败的',
        gai_jin_jian_yi: '别急着交心',
      },
    }),
  })
}

beforeEach(() => {
  查询.mockReset()
  消息列表.mockReset()
  调用模型.mockReset()
  落库.mockClear()
})

describe('军师输出过滤=拍板第 13 条', () => {
  function 过滤(文本: string) {
    return guoLvFenXiBiaoDa(文本, '军师·当前局面', { 身份词策略: 'quanBuYunXu' })
  }

  it('「你们是朋友，别急着表白。」原样通过', () => {
    expect(过滤('你们是朋友，别急着表白。')).toBe('你们是朋友，别急着表白。')
  })

  it('「你的亲密度是120分」被拦下', () => {
    expect(过滤('你的亲密度是120分')).not.toContain('120')
  })

  it('「她对你的好感有七八成」原样通过', () => {
    expect(过滤('她对你的好感有七八成')).toBe('她对你的好感有七八成')
  })

  it('「她不是真心喜欢你」原样通过', () => {
    expect(过滤('她不是真心喜欢你')).toBe('她不是真心喜欢你')
  })
})

describe('复盘=拍板第 15、16 条', () => {
  it('早表白+渣型：结句只说「你太急了」，整段不出现渣型，服务端字段不泄露对象类型', async () => {
    造查询('认识', 250, true, 3)
    消息列表.mockResolvedValueOnce({
      lie_biao: [消息('你好', 'yonghu', 0), 消息('嗨', 'jiaose', 1), 消息('我喜欢你，做我女朋友吧', 'yonghu', 2)],
      zong_shu: 3,
    })
    造回复()

    const 结果 = await shengChengFuPan(用户ID, 角色ID, 档案ID)
    const 正文 = 结果?.fu_pan_nei_rong || ''

    expect(正文).toContain('你太急了')
    expect(正文).not.toContain('渣型')
    expect(结果?.dui_xiang_lei_xing).toBeUndefined()
    expect(结果?.xing_ge).toBe('ISTJ')
  })

  it('非早表白+渣型：结局、套路与对象类型都被说清，服务端字段算好', async () => {
    造查询('热恋', 720, true, 20)
    消息列表.mockResolvedValueOnce({
      lie_biao: Array.from({ length: 19 }, (_, 序) => 消息(`聊第${序}句`, 序 % 2 === 0 ? 'yonghu' : 'jiaose', 序))
        .concat([消息('我喜欢你，做我女朋友吧', 'yonghu', 19)]),
      zong_shu: 20,
    })
    调用模型.mockResolvedValueOnce({
      neiRong: JSON.stringify({
        ju_pi_zhu: [{ ju_xu_hao: 20, pi_zhu_nei_rong: '这句话来得太急', qing_gan: '消极' }],
        duan_pi_zhu: [{ duan_xu_hao: 1, pi_zhu_nei_rong: '这段节奏一路升温', qing_gan: '中性' }],
        zha_dian_ti_shi: '第20段『我喜欢你，做我女朋友吧』是套路，下次先看TA有没有主动付出',
        zong_jie: { jie_ju_lei_xing: '被渣型套路了', jie_ju_yuan_yin: '对方一直在诱导投入', dui_xiang_lei_xing: '渣型', yong_hu_biao_xian: '表白太早', gai_jin_jian_yi: '别再急着交心' },
      }),
    })

    const 结果 = await shengChengFuPan(用户ID, 角色ID, 档案ID)
    const 正文 = 结果?.fu_pan_nei_rong || ''

    expect(正文).toContain('对象类型：渣型')
    expect(正文).toContain('渣型警示')
    expect(结果?.dui_xiang_lei_xing).toBe('渣型')
    expect(结果?.xing_ge).toBe('ISTJ')
  })
})
