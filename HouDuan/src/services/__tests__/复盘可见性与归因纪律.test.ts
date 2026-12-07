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
vi.mock('../文档文本提取', () => ({ buQiWenJianTiQuWenBen: vi.fn(async (lieBiao: unknown) => lieBiao) }))
vi.mock('../../utils/通用模型调用', () => ({ 按配置调用: 调用模型 }))

import { shengChengFuPan, 消息序号转段号, 渲染段号证据 } from '../复盘'
import type { FuPanDuan } from '../复盘消息整理'

const YongHu = '11111111-1111-4111-8111-111111111111'
const JiaoSe = '22222222-2222-4222-8222-222222222222'
const DangAn = '33333333-3333-4333-8333-333333333333'

function kuShuJuXiaoXi(neiRong: string, faSongZhe: 'yonghu' | 'jiaose' = 'yonghu', fenZhong = 0) {
  return {
    id: neiRong,
    hui_hua_id: JiaoSe,
    fa_song_zhe_id: YongHu,
    fa_song_zhe_lei_xing: faSongZhe,
    ai_biao_shi: false,
    nei_rong: neiRong,
    lei_xing: 'wenBen',
    shi_jian_chuo: Date.parse('2026-10-28T12:00:00.000Z') + fenZhong * 60 * 1000,
    yi_du: true,
    yi_che_hui: false,
  }
}

let haoGanDuXiang: Record<string, unknown> = {
  信任度: 150, 亲密度: 110, 趣味度: 90, 关怀度: 80, 总分: 430, 关系阶段: '熟悉', 互动次数: 9,
}

function 造查询(角色行: Record<string, unknown>, 结局行: Record<string, unknown> = {}) {
  查询
    .mockResolvedValueOnce({ rows: [{ 有效消息数: 3 }] })
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [角色行] })
    .mockResolvedValueOnce({ rows: [haoGanDuXiang] })
    .mockResolvedValueOnce({ rows: [结局行] })
}

function 造回复(zongJie: Record<string, unknown>) {
  调用模型.mockResolvedValueOnce({
    neiRong: JSON.stringify({
      ju_pi_zhu: [{ ju_xu_hao: 3, pi_zhu_nei_rong: '这句太急了', qing_gan: '消极' }],
      duan_pi_zhu: [{ duan_xu_hao: 1, pi_zhu_nei_rong: '这段推进得太快', qing_gan: '消极' }],
      zong_jie: zongJie,
    }),
  })
}

beforeEach(() => {
  查询.mockReset()
  消息列表.mockReset()
  调用模型.mockReset()
  落库.mockClear()
  消息列表.mockResolvedValue({
    lie_biao: [
      kuShuJuXiaoXi('在吗', 'yonghu', 0),
      kuShuJuXiaoXi('刚忙完，你呢', 'jiaose', 1),
      kuShuJuXiaoXi('我喜欢你，做我女朋友吧', 'yonghu', 2),
    ],
    zong_shu: 3,
  })
})

describe('复盘输入按已知与未知分区', () => {
  it('对象类型与性格在已知，好感度、判定依据与渣型特质在未知', async () => {
    造查询(
      {
        微信昵称: '对方',
        性别: '女',
        MBTI: 'ISTJ',
        是否渣型: true,
        结局状态: 'sheng_li_shi_po',
        随机性格: false,
        对局模式: 'putong',
      },
      { 结果状态: 'sheng_li_shi_po', 摘要: { lei_xing: '用户识破渣型' } },
    )
    造回复({
      dui_xiang_lei_xing: '渣型',
      yong_hu_biao_xian: '后半段开始怀疑TA',
      gai_jin_jian_yi: '下次注意TA总说忙',
    })

    await shengChengFuPan(YongHu, JiaoSe, DangAn)

    const 提示 = String(调用模型.mock.calls[0][1][1].neiRong)
    const [已知段, 未知段] = 提示.split('【玩家不知道的事实')
    expect(已知段).toContain('- [玩家已知] 渣型：是')
    expect(已知段).toContain('- [玩家已知] 性格：ISTJ')
    expect(未知段).toContain('好感度总分与关系阶段')
    expect(未知段).toContain('430')
    expect(未知段).toContain('结局判定依据')
    expect(未知段).toContain('渣型特质清单')
    expect(提示).toContain('教玩家局中怎么辨别渣型')
    expect(提示).toContain('归因纪律')
  })

  it('性格按随机或排位生成时，复盘仍然按结算后已知处理', async () => {
    造查询({
      微信昵称: '对方',
      性别: '女',
      MBTI: 'ISTJ',
      是否渣型: false,
      结局状态: '',
      随机性格: true,
      对局模式: 'tiaozhan',
    })
    造回复({
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '节奏还行',
      gai_jin_jian_yi: '继续保持',
    })

    await shengChengFuPan(YongHu, JiaoSe, DangAn)

    const 提示 = String(调用模型.mock.calls[0][1][1].neiRong)
    const [已知段] = 提示.split('【玩家不知道的事实')
    expect(已知段).toContain('- [玩家已知] 性格：ISTJ')
    expect(已知段).toContain('- [玩家已知] 渣型：否')
  })
})

describe('复盘归因纪律兜底', () => {
  it('玩家自己太急时，把用户表现里的甩锅渣型句子删掉并补上表白太快', async () => {
    haoGanDuXiang = {
      信任度: 80, 亲密度: 70, 趣味度: 50, 关怀度: 50, 总分: 250, 关系阶段: '认识', 互动次数: 3,
    }
    造查询(
      {
        微信昵称: '对方',
        性别: '女',
        MBTI: 'ISTJ',
        是否渣型: true,
        结局状态: 'shi_bai_bei_zha_xing_qi_pian',
        随机性格: false,
        对局模式: 'putong',
      },
      { 结果状态: 'shi_bai_bei_zha_xing_qi_pian', 摘要: { lei_xing: '用户被欺骗表白' } },
    )
    造回复({
      dui_xiang_lei_xing: '渣型',
      yong_hu_biao_xian: '都是因为TA是渣型才失败的',
      gai_jin_jian_yi: '多聊几天再说',
    })

    const 结果 = await shengChengFuPan(YongHu, JiaoSe, DangAn)
    const 正文 = 结果?.fu_pan_nei_rong || ''
    const 结局原因 = 正文.split('\n').find((hang) => hang.startsWith('结局原因：')) || ''

    expect(结局原因).not.toContain('都是因为TA是渣型')
    expect(结局原因).toContain('你太急了')
    expect(结局原因).toContain('『我喜欢你')
    expect(结局原因).not.toContain('第3段')
    expect(正文).not.toContain('用户表现：')
  })
})

describe('段号与消息号统一', () => {
  const 段列表: FuPanDuan[] = [
    {
      xu_hao: 1,
      nei_rong: '在吗',
      fa_song_zhe_lei_xing: 'yonghu',
      fa_song_zhe_ming: '你',
      shi_jian: '12:00',
      shi_jian_chuo: 1,
      xiao_xi_ids: ['a'],
      yuan_xu_hao: [1],
    },
    {
      xu_hao: 2,
      nei_rong: '刚忙完，你呢',
      fa_song_zhe_lei_xing: 'jiaose',
      fa_song_zhe_ming: '对方',
      shi_jian: '12:01',
      shi_jian_chuo: 2,
      xiao_xi_ids: ['b'],
      yuan_xu_hao: [2],
    },
    {
      xu_hao: 3,
      nei_rong: '我喜欢你',
      fa_song_zhe_lei_xing: 'yonghu',
      fa_song_zhe_ming: '你',
      shi_jian: '12:02',
      shi_jian_chuo: 3,
      xiao_xi_ids: ['c'],
      yuan_xu_hao: [3],
    },
  ]

  it('消息序号映射到它所在的段号，找不到或已撤回返回 null', () => {
    expect(消息序号转段号(段列表, 2)).toBe(2)
    expect(消息序号转段号(段列表, 99)).toBeNull()
    expect(消息序号转段号([{ ...段列表[0], yi_che_hui: true }], 1)).toBeNull()
  })

  // 需求6 变更：玩家可见文案不再报「第几段」，只引用原话。
  // 旧契约断言输出「第N段『…』」已作废；定位仍靠消息序号，只是不出现在文案里。
  it('渲染证据只引用原话，不报段号', () => {
    expect(渲染段号证据(段列表, 3, '我喜欢你')).toBe('『我喜欢你』')
    expect(渲染段号证据(段列表, 99, '找不到')).toBe('')
    expect(渲染段号证据(段列表, 3, '我喜欢你')).not.toContain('段')
  })

  it('一条消息被合并进更长的段时，证据仍只给原话', () => {
    const 合并段: FuPanDuan[] = [
      {
        ...段列表[0],
        xu_hao: 1,
        nei_rong: '在吗 刚忙完',
        xiao_xi_ids: ['a', 'b'],
        yuan_xu_hao: [1, 2],
      },
    ]
    expect(渲染段号证据(合并段, 2, '刚忙完')).toBe('『刚忙完』')
  })
})
