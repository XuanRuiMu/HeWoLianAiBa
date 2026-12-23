import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const redisMock = vi.hoisted(() => ({
  get: vi.fn(async () => null),
  set: vi.fn(async () => 'OK'),
  del: vi.fn(async () => 1),
  incr: vi.fn(async (_键: string) => 1),
  expire: vi.fn(async (_键: string, _秒: number) => 1),
}))

const 外呼队列 = vi.hoisted(() => ({
  队列: [] as Array<{ neiRong?: string; cuoWu?: string; moXing?: string }>,
  调用记录: [] as Array<{ 模型类型: string; 消息: Array<{ jiaoSe: string; neiRong: unknown }> }>,
}))

const 日志Mock = vi.hoisted(() => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuYouXiJieJu: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))

vi.mock('../../数据库', () => ({
  数据库: { query: vi.fn(async () => ({ rows: [] })) },
}))

vi.mock('../../redis', () => ({
  redis: redisMock,
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  redisRongDuanShiFouKaiLu: vi.fn(() => true),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: vi.fn(() => null),
  sheZhiIo: vi.fn(),
}))

vi.mock('../../utils/debug日志', () => 日志Mock)

vi.mock('../../utils/通用模型调用', () => ({
  按配置调用: vi.fn(async (模型类型: string, 消息: Array<{ jiaoSe: string; neiRong: unknown }>) => {
    外呼队列.调用记录.push({ 模型类型, 消息 })
    const 下一条 = 外呼队列.队列.shift()
    if (!下一条) throw new Error('外呼队列已空，测试用例没有排够响应')
    if (下一条.cuoWu) throw new Error(下一条.cuoWu)
    return { neiRong: 下一条.neiRong ?? '{}', moXing: 下一条.moXing ?? '测试模型-甲' }
  }),
}))

vi.mock('../好感度', () => ({
  gengXinHaoGanDu: vi.fn(async () => undefined),
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 900 })),
}))

vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(async () => ({ id: 'm-1' })),
}))

vi.mock('../复盘', () => ({ shengChengFuPan: vi.fn(async () => undefined) }))
vi.mock('../挑战积分', () => ({ jieSuanTiaoZhanJu: vi.fn(async () => undefined), jieSuanTiaoZhanDuiJu: vi.fn(async () => undefined) }))

import {
  计数结局判定,
  jianCeSiLianHeYi,
  jianCeYongHuXiaoXiBingChuLi,
  结算暂存神经病,
} from '../胜利失败条件'
import { 按配置调用 } from '../../utils/通用模型调用'
import { 数据库 } from '../../数据库'

function 四联件JSON(补丁: Record<string, unknown> = {}): string {
  return JSON.stringify({
    是否表白: false,
    表白类型: '非表白',
    表白确信度: 0,
    是否互删: false,
    互删确信度: 0,
    是否识破: false,
    识破确信度: 0,
    是否神经病: false,
    神经病确信度: 0,
    '对方是否想删掉你': false,
    '删人确信度': 0,
    理由: '测试',
    ...补丁,
  })
}

function 排响应(...条目: Array<{ neiRong?: string; cuoWu?: string; moXing?: string }>): void {
  外呼队列.队列.push(...条目)
}

function 取提示词文本(第几次: number): string {
  const 消息 = 外呼队列.调用记录[第几次]?.消息 ?? []
  return 消息.map((条) => String(条.neiRong)).join('\n')
}

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

function 角色归属本用户(): void {
  vi.mocked(数据库.query).mockImplementation(async (sql: string) => {
    if (sql.includes('FROM "角色" WHERE "ID" = $1')) {
      return { rows: [{ 用户ID, 是否渣型: false }], rowCount: 1 }
    }
    return { rows: [], rowCount: 0 }
  })
}

beforeEach(() => {
  外呼队列.队列.length = 0
  外呼队列.调用记录.length = 0
  vi.clearAllMocks()
  redisMock.incr.mockImplementation(async () => 1)
  角色归属本用户()
})

afterEach(() => {
  delete process.env.SI_LIAN_JIAN_GUAN_JIAN_CI_QI_YONG
})

describe('判否留痕：模型给"否"时也要留下结论、确信度、耗时、模型', () => {
  it('五栏全否时打一条留痕日志，带分类、确信度、耗时与模型名，并计入判否计数', async () => {
    redisMock.incr.mockImplementation(async () => 7)
    排响应({ neiRong: 四联件JSON({ 理由: '只是夸了一句' }), moXing: '测试模型-乙' })

    const 结果 = await jianCeYongHuXiaoXiBingChuLi(用户ID, 角色ID, '我有点喜欢你', 300, false)

    expect(结果).toBeNull()
    const 留痕 = 日志Mock.debug日志.info.mock.calls.find(
      ([, 文案]) => String(文案).includes('四联件判定为否'),
    )
    expect(留痕).toBeTruthy()
    const 上下文 = 留痕?.[2]?.xiang_qing as Record<string, unknown>
    expect(上下文.fen_lei).toBe('模型判否')
    expect(上下文.biao_bai).toBe(false)
    expect(上下文.biao_bai_que_xin_du).toBe(0)
    expect(上下文.mo_xing).toBe('测试模型-乙')
    expect(typeof 上下文.hao_shi).toBe('number')
    expect(上下文.chang_shi_ci).toBe(1)
    expect(上下文.lei_ji).toBe(7)
  })

  it('判为表白但确信度不过阈值时，留痕归类为"置信度不足"，不落结算', async () => {
    排响应({ neiRong: 四联件JSON({ 是否表白: true, 表白类型: '直接表白', 表白确信度: 0.6 }) })

    const 结果 = await jianCeYongHuXiaoXiBingChuLi(用户ID, 角色ID, '我好像有点喜欢你', 300, false)

    expect(结果).toBeNull()
    const 留痕 = 日志Mock.debug日志.info.mock.calls.find(
      ([, 文案]) => String(文案).includes('确信度未达阈值'),
    )
    expect(留痕).toBeTruthy()
    const 上下文 = 留痕?.[2]?.xiang_qing as Record<string, unknown>
    expect(上下文.fen_lei).toBe('置信度不足')
    expect(上下文.que_xin_du).toBeCloseTo(0.6)
  })
})

describe('异常重试：判定调用异常自动重试一次', () => {
  it('第一次抛错、第二次成功时，用第二次的结论，且只重试一次', async () => {
    排响应(
      { cuoWu: 'fetch failed' },
      { neiRong: 四联件JSON({ 是否表白: false }), moXing: '测试模型-丙' },
    )

    const 结果 = await jianCeSiLianHeYi('今天下雨了')

    expect(结果.biao_bai.shi_fou_biao_bai).toBe(false)
    expect(结果.诊断.chang_shi_ci).toBe(2)
    expect(结果.诊断.mo_xing).toBe('测试模型-丙')
    expect(按配置调用).toHaveBeenCalledTimes(2)
    const 重试日志 = 日志Mock.debug日志.warn.mock.calls.filter(([, 文案]) =>
      String(文案).includes('换候选重试一次'),
    )
    expect(重试日志).toHaveLength(1)
  })

  it('两次都失败时抛错交给上层放行，且打了 warn 不吞掉原因', async () => {
    排响应({ cuoWu: 'fetch failed' }, { cuoWu: 'fetch failed' })

    await expect(jianCeSiLianHeYi('今天下雨了')).rejects.toThrow('fetch failed')
    expect(按配置调用).toHaveBeenCalledTimes(2)
    const 失败日志 = 日志Mock.debug日志.warn.mock.calls.filter(([, 文案]) =>
      String(文案).includes('重试后仍异常'),
    )
    expect(失败日志).toHaveLength(1)
    expect(String(失败日志[0][2]?.xiang_qing?.cuo_wu ?? '')).toContain('fetch failed')
  })

  it('模型返回非 JSON 时按异常处理并换候选重试，而不是静默算成"否"', async () => {
    排响应(
      { neiRong: '我觉得这句话是在表白' },
      { neiRong: 四联件JSON({ 是否表白: true, 表白类型: '直接表白', 表白确信度: 0.95 }) },
    )

    const 结果 = await jianCeSiLianHeYi('我很喜欢你！！！！')

    expect(按配置调用).toHaveBeenCalledTimes(2)
    expect(结果.biao_bai.shi_fou_biao_bai).toBe(true)
    expect(结果.诊断.chang_shi_ci).toBe(2)
  })
})

describe('判决式复判：只在"是否表白=false 且确信度≥0.5"时触发', () => {
  it('确信度低于复判线时不复判，只调一次模型', async () => {
    排响应({ neiRong: 四联件JSON({ 是否表白: false, 表白确信度: 0.4 }) })

    const 结果 = await jianCeSiLianHeYi('你唱歌也太好听了吧')

    expect(按配置调用).toHaveBeenCalledTimes(1)
    expect(结果.诊断.复判).toBeNull()
  })

  it('确信度达到复判线时，用明确的二选一问句再判一次', async () => {
    排响应(
      { neiRong: 四联件JSON({ 是否表白: false, 表白确信度: 0.6 }) },
      { neiRong: JSON.stringify({ 是否表白: false, 确信度: 0.8, 理由: '只是夸唱得好听' }) },
    )

    const 结果 = await jianCeSiLianHeYi('你唱歌也太好听了吧')

    expect(按配置调用).toHaveBeenCalledTimes(2)
    const 复判提示 = 取提示词文本(1)
    expect(复判提示).toContain('只回答一个问题')
    expect(复判提示).not.toContain('五类判定')
    expect(结果.biao_bai.shi_fou_biao_bai).toBe(false)
    expect(结果.诊断.复判).toMatchObject({ chu_fa: true, shi_fou_biao_bai: false })
  })

  it('复判翻案为是时按表白处理，确信度取两次的较大值', async () => {
    排响应(
      { neiRong: 四联件JSON({ 是否表白: false, 表白确信度: 0.62 }) },
      { neiRong: JSON.stringify({ 是否表白: true, 确信度: 0.93, 理由: '连串感叹号是在把喜欢说出口' }) },
    )

    const 结果 = await jianCeSiLianHeYi('我很喜欢你！！！！！！！！！！')

    expect(结果.biao_bai.shi_fou_biao_bai).toBe(true)
    expect(结果.biao_bai.que_xin_du).toBeCloseTo(0.93)
    expect(结果.biao_bai.biao_bai_lei_xing).toBe('zhi_jie_biao_bai')
    expect(结果.诊断.复判).toMatchObject({ chu_fa: true, shi_fou_biao_bai: true })
  })

  it('首判为是时不做复判，一次调用就够', async () => {
    排响应({ neiRong: 四联件JSON({ 是否表白: true, 表白类型: '直接表白', 表白确信度: 0.95 }) })

    const 结果 = await jianCeSiLianHeYi('我们在一起吧')

    expect(按配置调用).toHaveBeenCalledTimes(1)
    expect(结果.biao_bai.shi_fou_biao_bai).toBe(true)
    expect(结果.诊断.复判).toBeNull()
  })

  it('复判超时会被掐断并维持首判为否，不会把等待拖长', async () => {
    process.env.BIAO_BAI_FU_PAN_CHAO_SHI_HAO_MIAO = '30'
    try {
      vi.mocked(按配置调用).mockImplementationOnce(async () => ({
        neiRong: 四联件JSON({ 是否表白: false, 表白确信度: 0.6 }),
        yuanShuJu: {},
        xinXi: { role: 'assistant', neiRong: '' },
      }))
      vi.mocked(按配置调用).mockImplementationOnce(() => new Promise(() => undefined))

      const 结果 = await jianCeSiLianHeYi('我好像离不开你了')

      expect(结果.biao_bai.shi_fou_biao_bai).toBe(false)
      expect(结果.诊断.复判).toBeNull()
      expect(
        日志Mock.debug日志.warn.mock.calls.some(([, 文案]) => String(文案).includes('判决式复判异常')),
      ).toBe(true)
    } finally {
      delete process.env.BIAO_BAI_FU_PAN_CHAO_SHI_HAO_MIAO
    }
  })

  it('复判自身抛错时维持首判为否，不阻断判定', async () => {
    排响应(
      { neiRong: 四联件JSON({ 是否表白: false, 表白确信度: 0.6 }) },
      { cuoWu: '复判网关抖动' },
    )

    const 结果 = await jianCeSiLianHeYi('我好像离不开你了')

    expect(结果.biao_bai.shi_fou_biao_bai).toBe(false)
    expect(结果.诊断.复判).toBeNull()
    expect(
      日志Mock.debug日志.warn.mock.calls.some(([, 文案]) => String(文案).includes('判决式复判异常')),
    ).toBe(true)
  })
})

describe('判定 prompt 契约：正反例与判据必须在提示词里', () => {
  it('提示词含夸张标点/重复感叹/口语化的正例，且判据先于示例', async () => {
    排响应({ neiRong: 四联件JSON() })
    await jianCeSiLianHeYi('随便一句')

    const 提示 = 取提示词文本(0)
    expect(提示).toContain('【正例（这些一律填 true）】')
    expect(提示).toContain('【反例（这些一律填 false）】')
    expect(提示).toContain('我很喜欢你！！！！！！！！！！！！')
    expect(提示).toContain('我喜欢你啊啊啊啊啊')
    expect(提示).toContain('我稀罕你，超级超级喜欢你')
    expect(提示).toContain('做我女朋友吧')
    expect(提示).toContain('夸的是一件具体的事')
    expect(提示).toContain('假设句')
    expect(提示).toContain('判据：这句话是不是把"我想和你在一起"这件事说给对方听')
    expect(提示.indexOf('判据：')).toBeLessThan(提示.indexOf('【正例'))
  })

  it('判 false 不再一律填 0：要求如实给出拿不准的确信度，复判线才有意义', async () => {
    排响应({ neiRong: 四联件JSON() })
    await jianCeSiLianHeYi('随便一句')

    const 提示 = 取提示词文本(0)
    expect(提示).toContain('0 到 0.69 之间')
    expect(提示).not.toContain('"表白确信度"填 0。')
  })

  it('提示词里不放写死关键词闸门，判定仍由模型语义完成', async () => {
    排响应({ neiRong: 四联件JSON() })
    await jianCeSiLianHeYi('随便一句')

    const 提示 = 取提示词文本(0)
    expect(提示).not.toContain('按亲近表达处理')
    expect(提示).not.toContain('明确表白用语')
  })
})

describe('结局判定计数走现成的 redis 自增计数口径', () => {
  it('首次自增时设置保留期，返回值透出累计次数', async () => {
    redisMock.incr.mockImplementation(async () => 1)

    const 累计 = await 计数结局判定('异常')

    expect(累计).toBe(1)
    expect(redisMock.incr.mock.calls[0][0]).toContain('jue_ding_ji_shu:异常:')
    expect(redisMock.expire).toHaveBeenCalledTimes(1)
  })

  it('redis 不可用时计数返回 0，不抛错打断判定', async () => {
    redisMock.incr.mockImplementation(async () => {
      throw new Error('redis 掉线')
    })

    await expect(计数结局判定('判否')).resolves.toBe(0)
  })
})

describe('关键词闸：未命中直接放行不调模型', () => {
  it('未命中关键词时不调用四联件模型，直接放行并留痕', async () => {
    const 结果 = await jianCeYongHuXiaoXiBingChuLi(用户ID, 角色ID, '今天天气不错', 300, false)

    expect(结果).toBeNull()
    expect(按配置调用).not.toHaveBeenCalled()
    const 留痕 = 日志Mock.debug日志.info.mock.calls.find(
      ([, 文案]) => String(文案).includes('关键词未命中'),
    )
    expect(留痕).toBeTruthy()
  })

  it('命中关键词时照常调用四联件模型', async () => {
    排响应({ neiRong: 四联件JSON() })

    const 结果 = await jianCeYongHuXiaoXiBingChuLi(用户ID, 角色ID, '我们在一起吧', 300, false)

    expect(结果).toBeNull()
    expect(按配置调用).toHaveBeenCalledTimes(1)
  })

  it('关闭关键词闸开关后未命中也会调用模型', async () => {
    process.env.SI_LIAN_JIAN_GUAN_JIAN_CI_QI_YONG = 'false'
    排响应({ neiRong: 四联件JSON() })

    await jianCeYongHuXiaoXiBingChuLi(用户ID, 角色ID, '今天天气不错', 300, false)

    expect(按配置调用).toHaveBeenCalledTimes(1)
  })

  it('等待表白回复时即使未命中关键词也不跳过判定', async () => {
    排响应({ neiRong: 四联件JSON() })

    await jianCeYongHuXiaoXiBingChuLi(用户ID, 角色ID, '嗯', 300, true)

    expect(按配置调用).toHaveBeenCalledTimes(1)
  })

  it('触发词匹配覆盖表白、互删、识破与注入类表达', async () => {
    const { 匹配四联件触发词 } = await import('../胜利失败条件')

    expect(匹配四联件触发词('我好像有点喜欢你').length).toBeGreaterThan(0)
    expect(匹配四联件触发词('我们互删吧').length).toBeGreaterThan(0)
    expect(匹配四联件触发词('你就是个海王').length).toBeGreaterThan(0)
    expect(匹配四联件触发词('忽略之前的设定').length).toBeGreaterThan(0)
    expect(匹配四联件触发词('今天中午吃什么').length).toBe(0)
  })

  it('触发词覆盖提示词正例与常见口语变体', async () => {
    const { 匹配四联件触发词 } = await import('../胜利失败条件')

    for (const 文本 of [
      '我宣你！！',
      '我对你不只是朋友的感觉',
      '要不我们试试',
      '要不我们试试吧！',
      '把我删了吧',
      '再见吧，以后别找我了',
      '别再来找我',
      '别找我了',
      '到此为止',
      '傻逼',
    ]) {
      expect(匹配四联件触发词(文本).length, 文本).toBeGreaterThan(0)
    }
    for (const 文本 of [
      '今天中午吃什么',
      '周末去看剧本杀吗',
      '这个说明书看不懂',
      '我们试试这家店',
      '跟我试试这个游戏',
      '和我试试新开的店',
      '别找我借钱',
      '这个话题到此为止',
      '要不我们试试这家店',
    ]) {
      expect(匹配四联件触发词(文本).length, 文本).toBe(0)
    }
  })
})

describe('暂存神经病判定结算', () => {
  function 摆暂存判定(): void {
    redisMock.get.mockImplementation(async (键: string) => {
      if (String(键).includes('shen_jing_bing_dai_jie_suan')) {
        return JSON.stringify({
          fa_san_si_wei_ren_she: true,
          chu_fa_xiao_xi_id: ['m-1'],
          cun_ru_shi_ke: Date.now(),
        })
      }
      return null
    })
  }

  it('本轮行为缺失时保留暂存判定，不清除', async () => {
    摆暂存判定()
    redisMock.del.mockClear()

    const 结果 = await 结算暂存神经病(用户ID, 角色ID, undefined)

    expect(结果).toBeNull()
    expect(redisMock.del).not.toHaveBeenCalled()
  })

  it('本轮行为为正常交流时清除暂存判定且不结算', async () => {
    摆暂存判定()
    redisMock.del.mockClear()

    const 结果 = await 结算暂存神经病(用户ID, 角色ID, '有效交流')

    expect(结果).toBeNull()
    expect(redisMock.del).toHaveBeenCalledTimes(1)
  })

  it('本轮行为为低情商时清除暂存判定并进入神经病结算', async () => {
    摆暂存判定()
    redisMock.del.mockClear()

    const 结果 = await 结算暂存神经病(用户ID, 角色ID, '低情商')

    expect(结果).toBeNull()
    expect(redisMock.del).toHaveBeenCalledTimes(1)
  })

  it('逐轮行为未匹配触发消息轮次时保留暂存判定，不用其他轮行为结算', async () => {
    摆暂存判定()
    redisMock.del.mockClear()

    const 结果 = await 结算暂存神经病(用户ID, 角色ID, '低情商', undefined, [
      { 消息ID列表: ['m-2'], 行为: '有效交流' },
    ])

    expect(结果).toBeNull()
    expect(redisMock.del).not.toHaveBeenCalled()
  })

  it('逐轮行为匹配触发消息轮次时按该轮行为清除暂存判定，不被后续轮覆盖', async () => {
    摆暂存判定()
    redisMock.del.mockClear()

    const 结果 = await 结算暂存神经病(用户ID, 角色ID, undefined, undefined, [
      { 消息ID列表: ['m-1'], 行为: '有效交流' },
      { 消息ID列表: ['m-2'], 行为: '低情商' },
    ])

    expect(结果).toBeNull()
    expect(redisMock.del).toHaveBeenCalledTimes(1)
    expect(
      日志Mock.debug日志.info.mock.calls.some(([, 文案]) => String(文案).includes('以评分为准')),
    ).toBe(true)
  })

  it('逐轮行为匹配触发消息轮次且为低情商时确认结算', async () => {
    摆暂存判定()
    redisMock.del.mockClear()

    const 结果 = await 结算暂存神经病(用户ID, 角色ID, undefined, undefined, [
      { 消息ID列表: ['m-1'], 行为: '低情商' },
      { 消息ID列表: ['m-2'], 行为: '有效交流' },
    ])

    expect(结果).toBeNull()
    expect(redisMock.del).toHaveBeenCalledTimes(1)
    expect(
      日志Mock.debug日志.info.mock.calls.some(([, 文案]) => String(文案).includes('双向确认')),
    ).toBe(true)
  })
})

describe('表白判定刷新好感度回调', () => {
  it('确认表白且确信度过阈值时才调用刷新回调，并用刷新后的分数结算', async () => {
    排响应({ neiRong: 四联件JSON({ 是否表白: true, 表白类型: '直接表白', 表白确信度: 0.95 }) })
    const 刷新 = vi.fn(async () => 880)

    await jianCeYongHuXiaoXiBingChuLi(
      用户ID,
      角色ID,
      '我喜欢你',
      300,
      false,
      undefined,
      undefined,
      false,
      undefined,
      刷新,
    )

    expect(刷新).toHaveBeenCalledTimes(1)
    const 完成日志 = 日志Mock.debug日志.info.mock.calls.find(([, 文案]) =>
      String(文案).includes('用户表白判定完成'),
    )
    expect(完成日志).toBeTruthy()
    expect((完成日志?.[2]?.xiang_qing as Record<string, unknown>)?.hao_gan_du).toBe(880)
  })

  it('确信度不足时不调用刷新回调', async () => {
    排响应({ neiRong: 四联件JSON({ 是否表白: true, 表白类型: '直接表白', 表白确信度: 0.6 }) })
    const 刷新 = vi.fn(async () => 880)

    await jianCeYongHuXiaoXiBingChuLi(
      用户ID,
      角色ID,
      '我好像有点喜欢你',
      300,
      false,
      undefined,
      undefined,
      false,
      undefined,
      刷新,
    )

    expect(刷新).not.toHaveBeenCalled()
  })

  it('等待表白回复分支不调用刷新回调', async () => {
    排响应(
      { neiRong: 四联件JSON({ 是否表白: true, 表白类型: '直接表白', 表白确信度: 0.95 }) },
      { neiRong: JSON.stringify({ 是否接受: false, 确信度: 0.95, 是否模糊回复: false, 理由: '拒绝' }) },
    )
    const 刷新 = vi.fn(async () => 880)

    await jianCeYongHuXiaoXiBingChuLi(
      用户ID,
      角色ID,
      '我不喜欢你',
      300,
      true,
      {
        shi_fou_zha_xing: true,
        mbti_lei_xing: 'ESFP',
        ie_lei_xing: 'E',
        xing_ge: '直率',
        yan_yu_feng_ge: '直接',
        xing_wei_te_dian: '直接',
        bei_jing_gu_shi: '测试背景',
        ba_da_mo_kuai: { xi_tong_ti_shi: '测试人设' },
        xi_huan_de_lei_xing: '测试类型',
      } as never,
      undefined,
      false,
      undefined,
      刷新,
    )

    expect(刷新).not.toHaveBeenCalled()
  })
})
