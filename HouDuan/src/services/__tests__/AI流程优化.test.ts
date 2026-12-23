import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../好感度', () => ({
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 400 })),
}))
vi.mock('../冲突弧', () => ({
  huoQuChongTuXinXi: vi.fn(async () => null),
  ChongTuZhuangTaiZhongWen: {},
}))
vi.mock('../好感度缓存', () => ({
  jiSuanXiShu: vi.fn(async () => ({ xiShu: 1, muBiaoQuXian: 0, lianXuWeiDaBiao: 0, pingJunShuaiJianHou: 0 })),
  yingYongHuiHuaBaoDi: vi.fn(async (_huiHuaJian: string, jieGuo: unknown) => jieGuo),
}))
vi.mock('../重试队列', () => ({
  paiRuZhongShiDuiLie: vi.fn(async () => undefined),
}))
vi.mock('../AI输入准备', () => ({
  huoQuZuiJinDuiHuaLiShi: vi.fn(async () => []),
}))

const 受控环境键 = [
  'XU_KE_ZHEN_SHI_WAI_HU',
  'MAGPIE_MO_XING_CHI',
  'MAGPIE_MO_XING_CHI_JI_CHU',
  'MAGPIE_MO_XING_CHI_MI_YAO',
  'AI_DAN_CI_CHAO_SHI_HAO_MIAO',
  'AI_HEDGE_DUI_CHONG_HAO_MIAO',
  'AI_HEDGE_ZUI_DA_BING_FA',
  'AI_HEDGE_MEI_MIAO_XIN_QING_QIU',
  'AI_HEDGE_ZUI_DUO_HOU_XUAN',
  'AI_ZHU_HOU_XUAN_MO_XING',
  'MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO',
  'MAGPIE_MO_XING_CHI_SHI_BAI_SHANG_XIAN',
  'AI_ZhongShiZuiDaCiShu',
  'HE_BING_LIANG_TIAO_QI_YONG',
  'HE_BING_LIANG_TIAO_HUI_DU_BI_LI',
  'HE_BING_LIANG_TIAO_HUI_DU_JIAO_SE',
  'HE_BING_LIANG_TIAO_YUN_XU_HUI_TUI',
  'HE_BING_LIANG_TIAO_ZUI_DA_HUI_TUI_CI_SHU',
]

const 原始环境: Record<string, string | undefined> = {}

beforeEach(() => {
  for (const 键 of 受控环境键) {
    原始环境[键] = process.env[键]
    delete process.env[键]
  }
})

afterEach(() => {
  for (const 键 of 受控环境键) {
    if (原始环境[键] === undefined) delete process.env[键]
    else process.env[键] = 原始环境[键]
  }
  vi.unstubAllGlobals()
  vi.resetModules()
})

function 配置基础环境(覆盖: Record<string, string> = {}): void {
  process.env.XU_KE_ZHEN_SHI_WAI_HU = 'true'
  process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://fake.test'
  process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'test'
  process.env.AI_DAN_CI_CHAO_SHI_HAO_MIAO = '3000'
  process.env.MAGPIE_MO_XING_CHI_LENG_QUE_HAO_MIAO = '60000'
  process.env.MAGPIE_MO_XING_CHI_SHI_BAI_SHANG_XIAN = '2'
  process.env.AI_ZhongShiZuiDaCiShu = '0'
  Object.assign(process.env, 覆盖)
}

function 完整响应(正文: string, 模型: string): Response {
  return new Response(JSON.stringify({
    choices: [{ message: { content: 正文, reasoning_content: '' }, finish_reason: 'stop' }],
    model: 模型,
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

function 限流响应(): Response {
  return new Response(JSON.stringify({ error: { message: 'HTTP 429 rate limited' } }), {
    status: 429,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('Q48 对冲策略与主候选固定', () => {
  it('默认对冲窗口 7000ms、最多候选 2，仅交互三类型允许对冲', async () => {
    配置基础环境()
    vi.resetModules()
    const m = await import('../../utils/通用模型调用')
    const 配置 = m.读取请求对冲配置()
    expect(配置.对冲毫秒).toBe(7000)
    expect(配置.最多候选).toBe(2)
    expect(m.允许对冲调用('DaoYan', '交互')).toBe(true)
    expect(m.允许对冲调用('XieShou', '交互')).toBe(true)
    expect(m.允许对冲调用('HeBing', '交互')).toBe(true)
    expect(m.允许对冲调用('HaoGanDuPingPan', '后台')).toBe(false)
    expect(m.允许对冲调用('AnQuanShenHe', '交互')).toBe(false)
    expect(m.允许对冲调用('SiLianJian', '交互')).toBe(false)
    expect(m.允许对冲调用('XieShou', '后台')).toBe(false)
    expect(m.读取主候选固定模型()).toBe('orcarouter/deepseek/deepseek-v4.1-flash-1214-free')
  })

  it('主候选固定 orcarouter 置顶，失败后按健康排序兜底', async () => {
    配置基础环境()
    vi.resetModules()
    const 请求模型: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model as string
      请求模型.push(模型)
      if (模型 === 'orcarouter/deepseek/deepseek-v4.1-flash-1214-free') return 限流响应()
      return 完整响应('兜底成功', 模型)
    }))
    const m = await import('../../utils/通用模型调用')
    m.zhuCeMoXingChi(
      [
        'opencode-zen/deepseek-v4.1-flash-free',
        'orcarouter/deepseek/deepseek-v4.1-flash-1214-free',
        'numes/deepseek/deepseek-v4.1-flash:free',
      ].map((moXing) => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })),
    )
    const 结果 = await m.按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('兜底成功')
    expect(请求模型[0]).toBe('orcarouter/deepseek/deepseek-v4.1-flash-1214-free')
    expect(请求模型).toHaveLength(2)
    expect(['opencode-zen/deepseek-v4.1-flash-free', 'numes/deepseek/deepseek-v4.1-flash:free']).toContain(请求模型[1])
  })

  it('关闭主候选固定后按健康排序从池顺序开始', async () => {
    配置基础环境({ AI_ZHU_HOU_XUAN_MO_XING: 'off' })
    vi.resetModules()
    const 请求模型: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model as string
      请求模型.push(模型)
      return 完整响应('直接成功', 模型)
    }))
    const m = await import('../../utils/通用模型调用')
    m.zhuCeMoXingChi(
      ['opencode-zen/deepseek-v4.1-flash-free', 'orcarouter/deepseek/deepseek-v4.1-flash-1214-free'].map((moXing) => ({
        moXing,
        jiChu: 'http://fake.test',
        miYao: 'test',
      })),
    )
    await m.按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(请求模型).toEqual(['opencode-zen/deepseek-v4.1-flash-free'])
  })

  it('后台调用候选数=1不补发，交互调用按窗口补发', async () => {
    配置基础环境({ AI_HEDGE_DUI_CHONG_HAO_MIAO: '100', AI_HEDGE_ZUI_DUO_HOU_XUAN: '2' })
    vi.resetModules()
    const 请求模型: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model as string
      请求模型.push(模型)
      if (模型 === 'one') {
        return await new Promise<Response>((resolve, reject) => {
          const 定时 = setTimeout(() => resolve(完整响应('慢', 'one')), 300)
          参数.signal?.addEventListener('abort', () => {
            clearTimeout(定时)
            reject(new DOMException('aborted', 'AbortError'))
          }, { once: true })
        })
      }
      return 完整响应('快', 模型)
    }))
    const m = await import('../../utils/通用模型调用')
    m.zhuCeMoXingChi(['one', 'two'].map((moXing) => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 后台结果 = await m.按配置调用('HaoGanDuPingPan', [{ jiaoSe: 'user', neiRong: '后台' }])
    expect(后台结果.neiRong).toBe('慢')
    expect(请求模型).toEqual(['one'])
    请求模型.length = 0
    const 交互结果 = await m.按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '交互' }])
    expect(交互结果.neiRong).toBe('快')
    expect(请求模型).toEqual(['one', 'two'])
  })

  it('交互调用默认最多候选 2，第三个候选不会被补发', async () => {
    配置基础环境({ AI_HEDGE_DUI_CHONG_HAO_MIAO: '150' })
    vi.resetModules()
    const 请求模型: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 模型 = JSON.parse(String(参数.body)).model as string
      请求模型.push(模型)
      if (模型 === 'one' || 模型 === 'two') {
        const 延迟 = 模型 === 'one' ? 500 : 50
        return await new Promise<Response>((resolve, reject) => {
          const 定时 = setTimeout(() => resolve(完整响应(`慢-${模型}`, 模型)), 延迟)
          参数.signal?.addEventListener('abort', () => {
            clearTimeout(定时)
            reject(new DOMException('aborted', 'AbortError'))
          }, { once: true })
        })
      }
      return 完整响应('快-three', 模型)
    }))
    const m = await import('../../utils/通用模型调用')
    m.zhuCeMoXingChi(['one', 'two', 'three'].map((moXing) => ({ moXing, jiChu: 'http://fake.test', miYao: 'test' })))
    const 结果 = await m.按配置调用('XieShou', [{ jiaoSe: 'user', neiRong: '说一句' }])
    expect(结果.neiRong).toBe('慢-two')
    expect(请求模型).toEqual(['one', 'two'])
  })
})

describe('Q49 合并单跳灰度与参数', () => {
  it('默认灰度 20%，HeBing 保持思考 max 与 32000 tokens', async () => {
    vi.resetModules()
    const { 读取合并两跳配置, 是否走合并两跳, AI配置 } = await import('../../config/AI配置')
    const 配置 = 读取合并两跳配置()
    expect(配置.qiYong).toBe(true)
    expect(配置.huiDuBiLi).toBe(20)
    expect(配置.yunXuHuiTui).toBe(true)
    expect(配置.回退最多次数).toBe(1)
    expect(是否走合并两跳('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')).toBe(false)
    expect(是否走合并两跳('cccccccc-cccc-4ccc-8ccc-cccccccccccc')).toBe(true)
    expect(AI配置.模型.HeBing.最大Tokens).toBe(32000)
    expect(AI配置.模型.HeBing.思考模式).toBe('enabled')
    expect(AI配置.模型.HeBing.思考强度).toBe('max')
    process.env.HE_BING_LIANG_TIAO_HUI_DU_BI_LI = '100'
    expect(读取合并两跳配置().huiDuBiLi).toBe(100)
    expect(是否走合并两跳('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')).toBe(true)
  })
})

describe('Q50 多轮好感度评判批量', () => {
  it('多轮好感度评判合并成一次 HaoGanDuPingPan 调用并解析结果', async () => {
    配置基础环境()
    vi.resetModules()
    const 请求体: Array<Record<string, unknown>> = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 体 = JSON.parse(String(参数.body)) as Record<string, unknown>
      请求体.push(体)
      return 完整响应(
        JSON.stringify({
          行为: '有效交流',
          信任度变化: 3,
          亲密度变化: 2,
          趣味度变化: 1,
          关怀度变化: 4,
          理由: '连续三轮都在认真回应',
        }),
        String(体.model),
      )
    }))
    const 通用 = await import('../../utils/通用模型调用')
    通用.zhuCeMoXingChi([{ moXing: 'one', jiChu: 'http://fake.test', miYao: 'test' }])
    const { pingPanHaoGanDuLunCiPiLiang } = await import('../好感度评判')
    const 结果 = await pingPanHaoGanDuLunCiPiLiang(
      [
        { 用户消息: '今天加班到好晚', 角色回复: ['辛苦了，早点休息'] },
        { 用户消息: '你也是别熬夜', 角色回复: ['知道啦，晚安'] },
      ],
      '对方',
      undefined,
      undefined,
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    )
    expect(请求体).toHaveLength(1)
    expect(请求体[0].model).toBe('one')
    const 消息文本 = JSON.stringify(请求体[0].messages)
    expect(消息文本).toContain('今天加班到好晚')
    expect(消息文本).toContain('你也是别熬夜')
    expect(消息文本).toContain('连续 2 轮')
    expect(消息文本).toContain('逐轮')
    expect(结果.jieGuo.li_you).toBe('连续三轮都在认真回应')
    expect(结果.jieGuo.xin_ren_du_bian_hua).toBeGreaterThan(0)
    const 合计 =
      结果.jieGuo.xin_ren_du_bian_hua +
      结果.jieGuo.qin_mi_du_bian_hua +
      结果.jieGuo.qu_wei_du_bian_hua +
      结果.jieGuo.guan_huai_du_bian_hua
    expect(合计).toBe(50)
  })

  it('模型逐轮输出时按每轮行为分别计分，保持每轮好感语义', async () => {
    配置基础环境()
    vi.resetModules()
    const 请求体: Array<Record<string, unknown>> = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 体 = JSON.parse(String(参数.body)) as Record<string, unknown>
      请求体.push(体)
      return 完整响应(
        JSON.stringify({
          逐轮: [
            { 轮次: 1, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '认真聊' },
            { 轮次: 2, 行为: '严重冒犯', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '辱骂' },
          ],
          理由: '逐轮评判',
        }),
        String(体.model),
      )
    }))
    const 通用 = await import('../../utils/通用模型调用')
    通用.zhuCeMoXingChi([{ moXing: 'one', jiChu: 'http://fake.test', miYao: 'test' }])
    const { pingPanHaoGanDuLunCiPiLiang } = await import('../好感度评判')
    const 结果 = await pingPanHaoGanDuLunCiPiLiang(
      [
        { 用户消息: '第一轮', 角色回复: ['回复一'] },
        { 用户消息: '第二轮', 角色回复: ['回复二'] },
      ],
      '对方',
      undefined,
      undefined,
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    )
    expect(请求体).toHaveLength(1)
    const 合计 =
      结果.jieGuo.xin_ren_du_bian_hua +
      结果.jieGuo.qin_mi_du_bian_hua +
      结果.jieGuo.qu_wei_du_bian_hua +
      结果.jieGuo.guan_huai_du_bian_hua
    expect(合计).toBe(-10)
    expect(结果.jieGuo.行为).toBe('严重冒犯')
    expect(结果.jieGuo.li_you).toBe('逐轮评判')
  })

  it('三轮有效交流按三轮计分，不把三轮压成一轮', async () => {
    配置基础环境()
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 体 = JSON.parse(String(参数.body)) as Record<string, unknown>
      return 完整响应(
        JSON.stringify({
          逐轮: [
            { 轮次: 1, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '一' },
            { 轮次: 2, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '二' },
            { 轮次: 3, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '三' },
          ],
          理由: '三轮都认真',
        }),
        String(体.model),
      )
    }))
    const 通用 = await import('../../utils/通用模型调用')
    通用.zhuCeMoXingChi([{ moXing: 'one', jiChu: 'http://fake.test', miYao: 'test' }])
    const { pingPanHaoGanDuLunCiPiLiang } = await import('../好感度评判')
    const 结果 = await pingPanHaoGanDuLunCiPiLiang(
      [
        { 用户消息: '第一轮', 角色回复: ['回复一'] },
        { 用户消息: '第二轮', 角色回复: ['回复二'] },
        { 用户消息: '第三轮', 角色回复: ['回复三'] },
      ],
      '对方',
      undefined,
      undefined,
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    )
    const 合计 =
      结果.jieGuo.xin_ren_du_bian_hua +
      结果.jieGuo.qin_mi_du_bian_hua +
      结果.jieGuo.qu_wei_du_bian_hua +
      结果.jieGuo.guan_huai_du_bian_hua
    expect(合计).toBe(75)
  })

  it('逐轮数量不足时按缺失轮兜底，不把三轮压成一轮', async () => {
    配置基础环境()
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 体 = JSON.parse(String(参数.body)) as Record<string, unknown>
      return 完整响应(
        JSON.stringify({
          逐轮: [
            { 轮次: 1, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '只给一轮' },
          ],
          理由: '模型少给了两轮',
        }),
        String(体.model),
      )
    }))
    const 通用 = await import('../../utils/通用模型调用')
    通用.zhuCeMoXingChi([{ moXing: 'one', jiChu: 'http://fake.test', miYao: 'test' }])
    const { pingPanHaoGanDuLunCiPiLiang } = await import('../好感度评判')
    const 结果 = await pingPanHaoGanDuLunCiPiLiang(
      [
        { 用户消息: '第一轮', 角色回复: ['回复一'] },
        { 用户消息: '第二轮', 角色回复: ['回复二'] },
        { 用户消息: '第三轮', 角色回复: ['回复三'] },
      ],
      '对方',
      undefined,
      undefined,
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    )
    const 合计 =
      结果.jieGuo.xin_ren_du_bian_hua +
      结果.jieGuo.qin_mi_du_bian_hua +
      结果.jieGuo.qu_wei_du_bian_hua +
      结果.jieGuo.guan_huai_du_bian_hua
    expect(合计).toBe(75)
    expect(结果.逐轮行为).toHaveLength(3)
    expect(结果.逐轮行为?.[0]?.行为).toBe('有效交流')
    expect(结果.逐轮行为?.[1]?.行为).toBeUndefined()
    expect(结果.逐轮行为?.[2]?.行为).toBeUndefined()
  })

  it('中间轮解析失败时逐轮行为仍按原轮次对齐，不把后轮行为错配到前轮消息', async () => {
    配置基础环境()
    vi.resetModules()
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 体 = JSON.parse(String(参数.body)) as Record<string, unknown>
      return 完整响应(
        JSON.stringify({
          逐轮: [
            { 轮次: 1, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '第一轮' },
            { 轮次: 2, 理由: '中间轮既无行为也无变化' },
            { 轮次: 3, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '第三轮' },
          ],
          理由: '中间轮畸形',
        }),
        String(体.model),
      )
    }))
    const 通用 = await import('../../utils/通用模型调用')
    通用.zhuCeMoXingChi([{ moXing: 'one', jiChu: 'http://fake.test', miYao: 'test' }])
    const { pingPanHaoGanDuLunCiPiLiang } = await import('../好感度评判')
    const 结果 = await pingPanHaoGanDuLunCiPiLiang(
      [
        { 用户消息: '第一轮', 角色回复: ['回复一'], 消息ID列表: ['m-1'] },
        { 用户消息: '第二轮', 角色回复: ['回复二'], 消息ID列表: ['m-2'] },
        { 用户消息: '第三轮', 角色回复: ['回复三'], 消息ID列表: ['m-3'] },
      ],
      '对方',
      undefined,
      undefined,
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    )
    const 合计 =
      结果.jieGuo.xin_ren_du_bian_hua +
      结果.jieGuo.qin_mi_du_bian_hua +
      结果.jieGuo.qu_wei_du_bian_hua +
      结果.jieGuo.guan_huai_du_bian_hua
    expect(合计).toBe(75)
    expect(结果.逐轮行为).toHaveLength(3)
    expect(结果.逐轮行为?.[0]?.行为).toBe('有效交流')
    expect(结果.逐轮行为?.[1]?.行为).toBeUndefined()
    expect(结果.逐轮行为?.[2]?.行为).toBe('有效交流')
  })

  it('多轮批量不读取冲突修复字段，避免把正常轮与冲突轮混判', async () => {
    配置基础环境()
    vi.resetModules()
    const 请求体: Array<Record<string, unknown>> = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, 参数: RequestInit) => {
      const 体 = JSON.parse(String(参数.body)) as Record<string, unknown>
      请求体.push(体)
      return 完整响应(
        JSON.stringify({
          逐轮: [
            { 轮次: 1, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '一' },
            { 轮次: 2, 行为: '有效交流', 信任度变化: 0, 亲密度变化: 0, 趣味度变化: 0, 关怀度变化: 0, 理由: '二' },
          ],
          冲突修复: '修复成立',
          理由: '批量',
        }),
        String(体.model),
      )
    }))
    const 通用 = await import('../../utils/通用模型调用')
    通用.zhuCeMoXingChi([{ moXing: 'one', jiChu: 'http://fake.test', miYao: 'test' }])
    const { pingPanHaoGanDuLunCiPiLiang } = await import('../好感度评判')
    const 结果 = await pingPanHaoGanDuLunCiPiLiang(
      [
        { 用户消息: '第一轮', 角色回复: ['回复一'] },
        { 用户消息: '第二轮', 角色回复: ['回复二'] },
      ],
      '对方',
      undefined,
      undefined,
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    )
    expect(结果.xiuFuPanDing).toBeUndefined()
    const 消息文本 = JSON.stringify(请求体[0].messages)
    expect(消息文本).not.toContain('冲突修复判定')
    expect(消息文本).not.toContain('"冲突修复"')
  })

  it('关键词闸覆盖提示词正例与常见口语变体', async () => {
    const { 匹配四联件触发词 } = await import('../胜利失败条件')
    for (const 文本 of ['我宣你！！', '我对你不只是朋友的感觉', '要不我们试试', '要不我们试试吧！', '把我删了吧', '再见吧，以后别找我了', '别再来找我', '别找我了', '到此为止', '傻逼']) {
      expect(匹配四联件触发词(文本).length, 文本).toBeGreaterThan(0)
    }
    for (const 文本 of ['今天中午吃什么', '周末去看剧本杀吗', '这个说明书看不懂', '我们试试这家店', '跟我试试这个游戏', '和我试试新开的店', '别找我借钱', '这个话题到此为止', '要不我们试试这家店']) {
      expect(匹配四联件触发词(文本).length, 文本).toBe(0)
    }
  })
})
