import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const 源 = readFileSync(resolve(__dirname, '..', '胜利失败条件.ts'), 'utf8')
const 整理源 = readFileSync(resolve(__dirname, '..', '复盘消息整理.ts'), 'utf8')

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

const 库状态 = { 是否渣型: false, 关系阶段: '热恋', 归属: 用户ID }

vi.mock('../../数据库', () => ({ 数据库: { query: vi.fn(async () => ({ rows: [], rowCount: 0 })) } }))
vi.mock('../../redis', () => ({
  redis: {
    set: vi.fn(async () => 'OK'),
    get: vi.fn(async () => null),
    del: vi.fn(async () => 1),
    quit: vi.fn(async () => undefined),
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  redisRongDuanShiFouKaiLu: vi.fn(() => true),
}))
vi.mock('../../socket/io', () => ({ huoQuIo: vi.fn(() => null), sheZhiIo: vi.fn() }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  jiLuYouXiJieJu: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('../../utils/通用模型调用', () => ({
  按配置调用: vi.fn(async () => ({
    neiRong: '{}',
    yuanShuJu: {},
    xinXi: { role: 'user', neiRong: '' },
  })),
}))
vi.mock('../好感度', () => ({
  gengXinHaoGanDu: vi.fn(async () => undefined),
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 900 })),
}))
vi.mock('../AI输入准备', () => ({ 保存角色XiaoXi: vi.fn(async () => ({ id: 'm-1' })) }))
vi.mock('../复盘', () => ({ shengChengFuPan: vi.fn(async () => undefined) }))
vi.mock('../挑战积分', () => ({ jieSuanTiaoZhanDuiJu: vi.fn(async () => undefined) }))

import { chuLiYongHuBiaoBai } from '../胜利失败条件'
import { 判早表白 } from '../复盘消息整理'
import { 数据库 } from '../../数据库'
import { debug日志 } from '../../utils/debug日志'

function 造历史(文本: string) {
  return [
    {
      id: 'm-1',
      fa_song_zhe_lei_xing: 'yonghu' as const,
      fa_song_zhe_ming: '我',
      nei_rong: 文本,
      shi_jian: '2026-12-20T00:00:00.000Z',
      shi_jian_chuo: 1,
    },
  ]
}

function 造多轮(轮次: Array<['yonghu' | 'jiaose', string]>) {
  return 轮次.map(([身份, 文本], suoYin) => ({
    id: `m-${suoYin + 1}`,
    fa_song_zhe_lei_xing: 身份,
    fa_song_zhe_ming: 身份 === 'yonghu' ? '我' : '她',
    nei_rong: 文本,
    shi_jian: '2026-12-20T00:00:00.000Z',
    shi_jian_chuo: suoYin + 1,
  }))
}

function 摆库(): void {
  vi.mocked(数据库.query).mockImplementation(async (文本: string) => {
    if (文本.includes('"用户ID", "是否渣型"')) {
      return { rows: [{ 用户ID: 库状态.归属, 是否渣型: 库状态.是否渣型 }], rowCount: 1 }
    }
    if (文本.includes('"关系阶段" FROM "好感度"')) {
      return { rows: [{ 关系阶段: 库状态.关系阶段 }], rowCount: 1 }
    }
    if (文本.includes('"性别" FROM "角色"')) return { rows: [{ 性别: '女' }], rowCount: 1 }
    if (文本.includes('"结局状态", "封存"')) return { rows: [{ 结局状态: null, 封存: null }], rowCount: 1 }
    if (文本.includes('FROM "角色" r LEFT JOIN "游戏档案" d')) {
      return { rows: [{ 是否渣型: 库状态.是否渣型, 档案ID: 'd-1' }], rowCount: 1 }
    }
    return { rows: [], rowCount: 1 }
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  库状态.是否渣型 = false
  库状态.关系阶段 = '热恋'
  库状态.归属 = 用户ID
  摆库()
})

describe('写死表白闸门已删除', () => {
  it('源码里不再有正则特征表与二次确认函数', () => {
    expect(源).not.toContain('MingQueBiaoBaiTeZheng')
    expect(源).not.toContain('JiaSheTanShiCongJu')
    expect(源).not.toContain('shiMingQueBiaoBai')
  })

  it('表白处理函数不再接收原文做关键词复核', () => {
    const 段 = 源.slice(源.indexOf('export async function chuLiYongHuBiaoBai'))
    const 签名 = 段.slice(0, 500)
    expect(签名).not.toContain('yuanWen')
    expect(签名).toContain('biao_bai_que_xin_du')
  })
})

describe('假设句与玩笑句交给模型判定准则', () => {
  it('判定提示词补上了假设、玩笑、复述台词、起哄都不算表白', () => {
    expect(源).toContain('如果/要是/假如')
    expect(源).toContain('开玩笑')
    expect(源).toContain('复述台词')
    expect(源).toContain('起哄打赌')
  })

  it('判定准则仍写明算与不算的边界，且未因删闸门放宽', () => {
    expect(源).toContain('对方直接说喜欢你、爱你')
    expect(源).toContain('只是表达期待、想见面')
    expect(源).toContain('一律填 false')
  })
})

describe('结局走向只由模型结论与好感度决定', () => {
  it('关键词一个都不沾的句子，模型判了表白也照样结算为过早表白', async () => {
    库状态.关系阶段 = '冷淡'
    const 结果 = await chuLiYongHuBiaoBai(用户ID, 角色ID, 120, 0.92, [], 造历史('我今天升职了，请你吃饭'))
    expect(结果?.jie_guo_lei_xing).toBe('shi_bai_guo_zao_biao_bai')
  })

  it('关系已深且对方是渣型：向渣型表白', async () => {
    库状态.是否渣型 = true
    const 结果 = await chuLiYongHuBiaoBai(用户ID, 角色ID, 900, 0.95, [], 造历史('我想和你在一起'))
    expect(结果?.jie_guo_lei_xing).toBe('shi_bai_bei_qi_pian')
  })

  it('关系已深、好感达到阈值、正常角色：恋爱成功', async () => {
    const 结果 = await chuLiYongHuBiaoBai(用户ID, 角色ID, 900, 0.95, [], 造历史('我想和你在一起'))
    expect(结果?.jie_guo_lei_xing).toBe('sheng_li_ai_qing')
  })

  it('关系已深但好感不够：过早表白', async () => {
    const 结果 = await chuLiYongHuBiaoBai(用户ID, 角色ID, 300, 0.95, [], 造历史('我想和你在一起'))
    expect(结果?.jie_guo_lei_xing).toBe('shi_bai_guo_zao_biao_bai')
  })

  it('早表白优先于渣型与好感度', async () => {
    库状态.是否渣型 = true
    库状态.关系阶段 = '认识'
    const 结果 = await chuLiYongHuBiaoBai(用户ID, 角色ID, 900, 0.95, [], 造历史('我想和你在一起'))
    expect(结果?.jie_guo_lei_xing).toBe('shi_bai_guo_zao_biao_bai')
  })

  it('角色不属于该用户时不结算', async () => {
    库状态.归属 = '别人'
    const 结果 = await chuLiYongHuBiaoBai(用户ID, 角色ID, 900, 0.95, [], 造历史('我想和你在一起'))
    expect(结果).toBeNull()
  })

  it('判定结果合并成一条 info：是否表白、确信度、走向', async () => {
    await chuLiYongHuBiaoBai(用户ID, 角色ID, 900, 0.88, [], 造历史('我想和你在一起'))
    const 记录 = vi.mocked(debug日志.info).mock.calls.filter(([类别]) => 类别 === '胜负判定')
    expect(记录).toHaveLength(1)
    expect(记录[0][1]).toContain('表白')
    const 详情 = 记录[0][2]?.xiang_qing as Record<string, unknown>
    expect(详情.shi_fou_biao_bai).toBe(true)
    expect(详情.que_xin_du).toBeCloseTo(0.88)
    expect(详情.zou_xiang).toBe('sheng_li_ai_qing')
  })
})

describe('判早表白只认模型判定，关键词不能否决', () => {
  it('模型判了表白而关键词没命中时，仍锚定最后一条用户消息', () => {
    const 结果 = 判早表白(造历史('我最近总想找你说话'), '冷淡', true)
    expect(结果).not.toBeNull()
    expect(结果?.原文).toBe('我最近总想找你说话')
  })

  it('模型没判表白时，复盘侧保持原有行为返回空', () => {
    expect(判早表白(造历史('我最近总想找你说话'), '冷淡')).toBeNull()
    expect(判早表白(造历史('我最近总想找你说话'), '冷淡', false)).toBeNull()
  })

  it('关键词命中只用于定位，不影响模型已判的情况', () => {
    const 结果 = 判早表白(造历史('我喜欢你'), '冷淡', true)
    expect(结果?.消息序号).toBe(1)
  })

  it('关系阶段已经走远时不判早表白', () => {
    expect(判早表白(造历史('我喜欢你'), '热恋', true)).toBeNull()
  })

  it('胜负判定调用时显式把模型结论传进判早表白', () => {
    expect(源).toContain('判早表白(dui_hua_li_shi, 关系阶段, true)')
  })

  it('复盘消息整理里关键词未命中只记 debug，不返回否决', () => {
    expect(整理源).toContain('模型已判表白')
    expect(整理源).toContain('debug日志.debug')
  })
})

describe('模型已判的表白，锚点就是当轮那句，早期玩笑句不能改写结论', () => {
  it('开头有玩笑式命中时，锚点仍落在模型判定的最后一条用户消息', () => {
    const 历史 = 造多轮([
      ['yonghu', '你好'],
      ['jiaose', '嗨'],
      ['yonghu', '做我女朋友吧？开玩笑的'],
      ['jiaose', '你别乱讲'],
      ['yonghu', '刚下班'],
      ['yonghu', '我们正式交往吧！'],
    ])
    const 结果 = 判早表白(历史, '疏远', true)
    expect(结果?.消息序号).toBe(6)
    expect(结果?.原文).toBe('我们正式交往吧！')
  })

  it('长对话里早期的玩笑句不能把晚期真表白判成早表白', () => {
    const 轮次: Array<['yonghu' | 'jiaose', string]> = [['yonghu', '你好'], ['jiaose', '嗨']]
    轮次.push(['yonghu', '我喜欢你'])
    轮次.push(['jiaose', '嗯？'])
    for (let i = 0; i < 10; i += 1) {
      轮次.push([i % 2 === 0 ? 'yonghu' : 'jiaose', `聊到第${i}句`])
    }
    轮次.push(['yonghu', '我们正式交往吧！'])
    const 结果 = 判早表白(造多轮(轮次), '疏远', true)
    expect(结果).toBeNull()
  })

  it('长对话里这一句真表白不算早，渣型按被骗结算而不是被标成过早', async () => {
    库状态.是否渣型 = true
    库状态.关系阶段 = '认识'
    const 轮次: Array<['yonghu' | 'jiaose', string]> = [['yonghu', '你好'], ['jiaose', '嗨']]
    轮次.push(['yonghu', '我喜欢你'])
    轮次.push(['jiaose', '嗯？'])
    for (let i = 0; i < 10; i += 1) {
      轮次.push([i % 2 === 0 ? 'yonghu' : 'jiaose', `聊到第${i}句`])
    }
    轮次.push(['yonghu', '我们正式交往吧！'])
    const 结果 = await chuLiYongHuBiaoBai(用户ID, 角色ID, 300, 0.95, [], 造多轮(轮次))
    expect(结果?.jie_guo_lei_xing).toBe('shi_bai_bei_qi_pian')
  })

  it('模型已判却没有用户消息可锚定时不硬凑', () => {
    const 历史 = 造多轮([
      ['jiaose', '在的'],
      ['jiaose', '刚忙完'],
    ])
    expect(判早表白(历史, '疏远', true)).toBeNull()
  })
})

describe('早表白阶段清单只有一份真相', () => {
  it('胜负判定扣分复用复盘消息整理导出的阶段清单，不再自己写死一份', () => {
    expect(源).toContain('早表白前三阶段')
    expect(源).not.toContain("const qianSanJieDuan = ['冷淡', '疏远', '认识']")
    expect(整理源).toContain('export const 早表白前三阶段')
  })
})
