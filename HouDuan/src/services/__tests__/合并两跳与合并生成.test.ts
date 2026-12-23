import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AIYinQingShuRu, AIYinQingShuChu, DirectorCeLue } from '../../types'

const 模型Mock = vi.hoisted(() => vi.fn())
const directorMock = vi.hoisted(() => vi.fn())
const writerMock = vi.hoisted(() => vi.fn())

vi.mock('../../utils/通用模型调用', async (importOriginal) => {
  const shiJi = await importOriginal<typeof import('../../utils/通用模型调用')>()
  return {
    ...shiJi,
    按配置调用: (...canShu: unknown[]) => 模型Mock(...canShu),
  }
})
vi.mock('../Director', async (importOriginal) => {
  const shiJi = await importOriginal<typeof import('../Director')>()
  return {
    ...shiJi,
    shengChengDirectorCeLue: (...canShu: unknown[]) => directorMock(...canShu),
  }
})
vi.mock('../Writer', () => ({
  shengChengWriterHuiFu: (...canShu: unknown[]) => writerMock(...canShu),
}))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    status: 'ready',
    multi: () => ({ zadd: () => ({ zremrangebyscore: () => ({ expire: () => ({ exec: async () => [] }) }) }), hset: () => ({ expire: () => ({ exec: async () => [] }) }) }),
    zrangebyscore: vi.fn(async () => []),
    hgetall: vi.fn(async () => ({})),
  },
}))
vi.mock('../../数据库', () => ({
  数据库: { query: vi.fn(async () => ({ rows: [] })) },
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

import { yunXingAIYinQing } from '../AI引擎'
import { jieXiHeBingXiangYing, 判断合并路由 } from '../合并生成'
import { 是否走合并两跳, 读取合并两跳配置, 角色分桶 } from '../../config/AI配置'
import { 构建合并提示块, gouJianDirectorPrompt } from '../Prompt构建器'
import { BiaoQingYiZhiWenAn } from '../../config/表情包配置'
import type { 调用结果 } from '../../utils/通用模型调用'

function 造输入(eWai: Partial<AIYinQingShuRu> = {}): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      ming_zi: '陈雨桐',
      wei_xin_ming: '小懒猫',
      xing_bie: 'nv',
      mbti_lei_xing: 'INFP',
      ie_lei_xing: 'I',
      re_shen_lei_xing: '慢热',
      nian_ling: 20,
      shen_fen: '大学生',
      wai_mao: '长发温柔',
      xing_ge: '安静内向',
      bei_jing_gu_shi: '来自杭州的大学生',
      xi_hao: ['阅读'],
      yan_yu_feng_ge: '轻声细语',
      xing_wei_te_dian: '',
      tou_xiang: '🌙',
      xi_huan_de_lei_xing: '温柔的人',
      jia_ting_bei_jing: '独生女',
      qing_gan_jing_li: '没谈过恋爱',
      shi_fou_zha_xing: false,
      shi_jie_xin_xi: { cheng_shi: '杭州' },
      ba_da_mo_kuai: { ji_ben_xin_xi: '', wai_mao: '', xing_ge: '', bei_jing: '', yan_yu: '', xing_wei: '', guan_xi: '', xi_tong_ti_shi: '' },
    },
    hao_gan_du: { xin_ren_du: 60, qin_mi_du: 60, qu_wei_du: 60, guan_huai_du: 60, zong_fen: 240, guan_xi_jie_duan: 'lengDan' },
    dui_hua_li_shi: [
      { id: 'm-1', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '对方', nei_rong: '今天好累啊', shi_jian: '', shi_jian_chuo: Date.now() - 60_000, yi_che_hui: false },
    ],
    yong_hu_xin_xiao_xi: '今天好累啊',
    shi_fou_di_yi_lun: false,
    tu_pian_shou_quan: false,
    ...eWai,
  } as unknown as AIYinQingShuRu
}

function 造策略(eWai: Partial<DirectorCeLue> = {}): DirectorCeLue {
  return {
    yong_hu_yi_tu: '抱怨累',
    qing_gan_fen_xi: '疲惫',
    hui_fu_ce_lue: '轻轻接住',
    shi_fou_hui_fu: true,
    hui_fu_tiao_shu: 1,
    shi_jian_qing_xu: '夜晚',
    shi_fou_che_hui: false,
    ...eWai,
  } as DirectorCeLue
}

function 造合并JSON(
  策略: Record<string, unknown> = {},
  正文: string[] = ['那你早点睡，别硬撑'],
): string {
  return JSON.stringify({
    策略: {
      用户意图: '抱怨累',
      情感分析: '疲惫',
      这条里要接住的点: '',
      回复策略: '轻轻接住',
      是否回复: true,
      回复条数: 1,
      时间情绪: '夜晚',
      是否撤回: false,
      关系变化: '没变',
      心情: '平静',
      心情强度: 25,
      心情理由: '对方说累',
      冲突事件: null,
      不回的理由: '没有',
      要求换语言: null,
      当前话题实体: [],
      需要回想: false,
      是否主动表白: false,
      ...策略,
    },
    回复: 正文,
  })
}

function 模型返回(neiRong: string): 调用结果 {
  return { neiRong, yuanShuJu: {}, xinXi: { role: 'assistant', neiRong } } as 调用结果
}

const 原始环境: Record<string, string | undefined> = {}
const 受控变量 = [
  'HE_BING_LIANG_TIAO_QI_YONG',
  'HE_BING_LIANG_TIAO_HUI_DU_BI_LI',
  'HE_BING_LIANG_TIAO_HUI_DU_JIAO_SE',
  'HE_BING_LIANG_TIAO_YUN_XU_HUI_TUI',
  'HE_BING_LIANG_TIAO_ZUI_DA_HUI_TUI_CI_SHU',
]

beforeEach(() => {
  for (const 键 of 受控变量) {
    原始环境[键] = process.env[键]
    delete process.env[键]
  }
  模型Mock.mockReset()
  directorMock.mockReset()
  writerMock.mockReset()
  directorMock.mockResolvedValue({ cheng_gong: true, ce_lue: 造策略(), yuan_wen: '' })
})

afterEach(() => {
  for (const 键 of 受控变量) {
    if (原始环境[键] === undefined) delete process.env[键]
    else process.env[键] = 原始环境[键]
  }
})

describe('合并输出解析：结构容错', () => {
  it('标准包装：策略 + 回复数组', () => {
    const jieGuo = jieXiHeBingXiangYing(造合并JSON({}, ['那你早点睡', '别硬撑']))
    expect(jieGuo.jieXiChengGong).toBe(true)
    expect(jieGuo.xiaoXiLieBiao).toEqual(['那你早点睡', '别硬撑'])
    expect(jieGuo.ceLue.shi_fou_hui_fu).toBe(true)
    expect(jieGuo.ceLue.hui_fu_tiao_shu).toBe(1)
    expect(jieGuo.ceLue.hui_fu_ce_lue).toBe('轻轻接住')
    expect(jieGuo.ceLue.shi_jian_qing_xu).toBe('夜晚')
    expect(jieGuo.ceLue.xin_qing).toBe('平静')
    expect(jieGuo.ceLue.guan_xi_bian_hua).toBe('没变')
  })

  it('JSON 包在前后文字里也能取出来', () => {
    const jieGuo = jieXiHeBingXiangYing(`好的，这是本轮结果：${造合并JSON()} 以上。`)
    expect(jieGuo.jieXiChengGong).toBe(true)
    expect(jieGuo.xiaoXiLieBiao).toEqual(['那你早点睡，别硬撑'])
  })

  it('JSON 包在 Markdown 代码围栏里也能取出来', () => {
    const jieGuo = jieXiHeBingXiangYing('```json\n' + 造合并JSON() + '\n```')
    expect(jieGuo.jieXiChengGong).toBe(true)
    expect(jieGuo.ceLue.hui_fu_ce_lue).toBe('轻轻接住')
  })

  it('没有「策略」包装的平铺对象也认', () => {
    const 平铺 = JSON.stringify({
      回复策略: '直接回',
      是否回复: true,
      回复条数: 2,
      时间情绪: '下午',
      回复: ['在呢', '刚忙完'],
    })
    const jieGuo = jieXiHeBingXiangYing(平铺)
    expect(jieGuo.jieXiChengGong).toBe(true)
    expect(jieGuo.xiaoXiLieBiao).toEqual(['在呢', '刚忙完'])
    expect(jieGuo.ceLue.hui_fu_tiao_shu).toBe(2)
  })

  it('「回复正文」是带换行的字符串时按行拆条', () => {
    const 结果 = JSON.stringify({
      策略: { 回复策略: '回', 是否回复: true, 回复条数: 2, 时间情绪: '夜晚' },
      回复正文: '在呢\n刚忙完',
    })
    const jieGuo = jieXiHeBingXiangYing(结果)
    expect(jieGuo.jieXiChengGong).toBe(true)
    expect(jieGuo.xiaoXiLieBiao).toEqual(['在呢', '刚忙完'])
  })

  it('缺必需字段时判失败并报出缺哪几个', () => {
    const 缺 = JSON.stringify({ 策略: { 回复策略: '回', 是否回复: true }, 回复: ['嗯'] })
    const jieGuo = jieXiHeBingXiangYing(缺)
    expect(jieGuo.jieXiChengGong).toBe(false)
    expect(jieGuo.cuoWu).toBe('缺少必需字段')
    expect(jieGuo.缺字段).toEqual(['回复条数', '时间情绪'])
  })

  it('多出来的字段不影响解析，但要记下来', () => {
    const 多 = JSON.stringify({
      策略: { 回复策略: '回', 是否回复: true, 回复条数: 1, 时间情绪: '夜晚' },
      回复: ['嗯'],
      备注: '模型自己加的',
    })
    const jieGuo = jieXiHeBingXiangYing(多)
    expect(jieGuo.jieXiChengGong).toBe(true)
    expect(jieGuo.多余字段).toEqual(['备注'])
  })

  it('该回却给了空正文，判失败而不是当成沉默', () => {
    const jieGuo = jieXiHeBingXiangYing(造合并JSON({}, []))
    expect(jieGuo.jieXiChengGong).toBe(false)
    expect(jieGuo.cuoWu).toBe('正文为空')
  })

  it('明说不回且给空数组，算成功', () => {
    const jieGuo = jieXiHeBingXiangYing(
      造合并JSON({ 是否回复: false, 回复条数: 0, 不回的理由: '对话收尾' }, []),
    )
    expect(jieGuo.jieXiChengGong).toBe(true)
    expect(jieGuo.ceLue.shi_fou_hui_fu).toBe(false)
    expect(jieGuo.ceLue.bu_hui_li_you).toBe('对话收尾')
    expect(jieGuo.xiaoXiLieBiao).toEqual([])
  })

  it('完全不是 JSON 时判 JSON 解析失败', () => {
    const jieGuo = jieXiHeBingXiangYing('我觉得她应该先回一句，然后再说别的。')
    expect(jieGuo.jieXiChengGong).toBe(false)
    expect(jieGuo.cuoWu).toBe('JSON解析失败')
  })

  it('空响应判解析失败', () => {
    expect(jieXiHeBingXiangYing('').jieXiChengGong).toBe(false)
    expect(jieXiHeBingXiangYing('   ').cuoWu).toBe('JSON解析失败')
  })

  it('策略里的非法取值按既有规则收敛，不污染字段', () => {
    const jieGuo = jieXiHeBingXiangYing(
      造合并JSON({ 关系变化: '有点更近了', 心情: '飘飘然', 心情强度: 500, 回复条数: 99 }),
    )
    expect(jieGuo.ceLue.guan_xi_bian_hua).toBeUndefined()
    expect(jieGuo.ceLue.xin_qing).toBeUndefined()
    expect(jieGuo.ceLue.xin_qing_qiang_du).toBe(100)
    expect(jieGuo.ceLue.hui_fu_tiao_shu).toBe(5)
  })
})

describe('合并开关与灰度', () => {
  it('默认开合并，默认灰度 20% 按角色分桶', () => {
    const 配置 = 读取合并两跳配置()
    expect(配置.qiYong).toBe(true)
    expect(配置.huiDuBiLi).toBe(20)
    expect(判断合并路由('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa').zou).toBe(false)
    expect(判断合并路由('cccccccc-cccc-4ccc-8ccc-cccccccccccc').zou).toBe(true)
    process.env['HE_BING_LIANG_TIAO_HUI_DU_BI_LI'] = '100'
    expect(判断合并路由('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa').原因).toBe('全量')
  })

  it('总开关关掉后退回两跳', () => {
    process.env['HE_BING_LIANG_TIAO_QI_YONG'] = 'false'
    expect(读取合并两跳配置().qiYong).toBe(false)
    expect(判断合并路由('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa').zou).toBe(false)
  })

  it('比例灰度为 0 时谁都不走合并', () => {
    process.env['HE_BING_LIANG_TIAO_HUI_DU_BI_LI'] = '0'
    expect(是否走合并两跳('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')).toBe(false)
  })

  it('比例灰度为 50 时按角色稳定分桶，同一角色结果不变', () => {
    process.env['HE_BING_LIANG_TIAO_HUI_DU_BI_LI'] = '50'
    const 角色 = ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc']
    for (const id of 角色) {
      const 首次 = 是否走合并两跳(id)
      expect(是否走合并两跳(id)).toBe(首次)
      expect(首次).toBe(角色分桶(id) < 50)
    }
  })

  it('角色名单里的人无视比例，一律走合并', () => {
    process.env['HE_BING_LIANG_TIAO_HUI_DU_BI_LI'] = '0'
    process.env['HE_BING_LIANG_TIAO_HUI_DU_JIAO_SE'] = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa, dddddddd-dddd-4ddd-8ddd-dddddddddddd'
    const 路由 = 判断合并路由('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
    expect(路由.zou).toBe(true)
    expect(路由.原因).toBe('角色名单')
  })

  it('回退默认允许一次，可配次数', () => {
    expect(读取合并两跳配置().yunXuHuiTui).toBe(true)
    expect(读取合并两跳配置().回退最多次数).toBe(1)
    process.env['HE_BING_LIANG_TIAO_ZUI_DA_HUI_TUI_CI_SHU'] = '0'
    expect(读取合并两跳配置().回退最多次数).toBe(0)
  })
})

describe('合并提示词：一次结构化输出，先决策后落笔', () => {
  const 提示块 = 构建合并提示块(造输入(), undefined as never, { 禁止发图: true })

  it('输出格式里「策略」排在「回复」前面', () => {
    const 格式段 = 提示块.yongHu.slice(提示块.yongHu.lastIndexOf('【输出格式】'))
    expect(格式段.indexOf('"策略"')).toBeGreaterThan(-1)
    expect(格式段.indexOf('"回复"')).toBeGreaterThan(格式段.indexOf('"策略"'))
  })

  it('顺序是：分工 → 导演判断要点 → 输出格式', () => {
    const 分工 = 提示块.yongHu.indexOf('【这一轮只有一次输出：先定决策，再写正文】')
    const 规则 = 提示块.yongHu.indexOf('【你要的效果】')
    const 格式 = 提示块.yongHu.indexOf('【输出格式】')
    expect(分工).toBeGreaterThan(-1)
    expect(规则).toBeGreaterThan(分工)
    expect(格式).toBeGreaterThan(规则)
  })

  it('导演的决策约束与写手的写作纪律都在，且只出现一次', () => {
    expect(提示块.xiTong).toContain('【你先是你自己】')
    expect(提示块.xiTong).toContain('【你现在的状态】')
    expect(提示块.yongHu).toContain('【给策略时记得】')
    expect(提示块.yongHu).toContain('【什么情况你可以不回】')
    expect(提示块.yongHu.split('【你要的效果】').length - 1).toBe(1)
    expect(提示块.xiTong.split('【你现在的状态】').length - 1).toBe(1)
  })

  it('写作纪律里禁 JSON 的那句在合并模式下被换掉', () => {
    expect(提示块.xiTong).not.toContain('只输出你要发的消息文字，不解释、不分析、不 JSON。')
    expect(提示块.xiTong).toContain('「回复」里只写你要发给对方的消息本身')
  })

  it('不给候选时注入「这一轮别发表情包」', () => {
    expect(提示块.xiTong).toContain(BiaoQingYiZhiWenAn)
  })

  it('给候选时注入候选块，且不再说别发图', () => {
    const 有候选 = 构建合并提示块(造输入(), undefined as never, {
      表情候选块: '【表情包候选】[表情包:狗头]',
      禁止发图: false,
    })
    expect(有候选.xiTong).toContain('[表情包:狗头]')
    expect(有候选.xiTong).not.toContain(BiaoQingYiZhiWenAn)
    expect(有候选.yongHu).toContain('biao_qing_yi_tu')
  })

  it('落笔前三条硬指标写在输出格式之后（离生成最近）', () => {
    const 位置 = 提示块.yongHu.indexOf('【落笔前最后三件事】')
    expect(位置).toBeGreaterThan(提示块.yongHu.indexOf('【输出格式】'))
    expect(提示块.yongHu.slice(位置)).toContain('每条 8 到 20 个字')
    expect(提示块.yongHu.slice(位置)).toContain('1 条或 2 条')
  })

  it('分工层把「短反应/不展开/一句带过」列为偷懒写法', () => {
    expect(提示块.yongHu).toContain('「不展开」')
    expect(提示块.yongHu).toContain('这样写就重写策略')
  })

  it('导演单独路径的提示词没被拆坏', () => {
    const 导演提示 = gouJianDirectorPrompt(造输入())
    expect(导演提示).toContain('【现在轮到你】你是这场恋爱聊天的导演')
    expect(导演提示).toContain('【输出格式】')
    expect(导演提示).toContain('必须是合法 JSON，不要任何额外内容')
    expect(导演提示).toContain('【给策略时记得】')
    expect(导演提示).toContain('【对方刚发的消息】')
    expect(导演提示).not.toContain('这一轮只有一次输出')
  })
})

describe('引擎走合并单跳', () => {
  beforeEach(() => {
    process.env['HE_BING_LIANG_TIAO_HUI_DU_BI_LI'] = '100'
  })

  it('合并成功时只发一次请求，不再叫 Director 和 Writer', async () => {
    模型Mock.mockResolvedValue(模型返回(造合并JSON({ 回复条数: 2 }, ['那你早点睡，别硬撑了', '明天还要早起上课呢'])))

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(模型Mock).toHaveBeenCalledTimes(1)
    expect(模型Mock.mock.calls[0][0]).toBe('HeBing')
    expect(directorMock).not.toHaveBeenCalled()
    expect(writerMock).not.toHaveBeenCalled()
    expect(结果.xiao_xi_lie_biao).toEqual(['那你早点睡，别硬撑了', '明天还要早起上课呢'])
    expect(结果.ce_lue?.hui_fu_ce_lue).toBe('轻轻接住')
    expect(结果.jiang_ji_mo_shi).toBe(false)
  })

  it('合并说这条不回，就真的不发', async () => {
    模型Mock.mockResolvedValue(模型返回(造合并JSON({ 是否回复: false, 回复条数: 0, 不回的理由: '没什么可回' }, [])))

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(结果.xiao_xi_lie_biao).toEqual([])
    expect(结果.shi_fou_hui_fu).toBe(false)
    expect(writerMock).not.toHaveBeenCalled()
  })

  it('条数闸照旧：导演说一条，正文写三条也按一条发', async () => {
    模型Mock.mockResolvedValue(模型返回(造合并JSON({ 回复条数: 1 }, ['今晚早点睡别熬了', '明天还要上课', '别硬撑'])) )

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(结果.xiao_xi_lie_biao).toEqual(['今晚早点睡别熬了'])
  })

  it('开关关掉时完全不碰合并模型，走回老两跳', async () => {
    process.env['HE_BING_LIANG_TIAO_QI_YONG'] = 'false'
    writerMock.mockResolvedValue({ xiao_xi_lie_biao: ['那你早点睡'], yuan_wen: '' })

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(模型Mock).not.toHaveBeenCalled()
    expect(directorMock).toHaveBeenCalledTimes(1)
    expect(writerMock).toHaveBeenCalledTimes(1)
    expect(结果.xiao_xi_lie_biao).toEqual(['那你早点睡'])
  })
})

describe('合并路径下的质量闸门与回退', () => {
  beforeEach(() => {
    process.env['HE_BING_LIANG_TIAO_HUI_DU_BI_LI'] = '100'
  })

  it('合并正文出戏 → 回退老两跳重新跑这一轮', async () => {
    模型Mock.mockResolvedValue(模型返回(造合并JSON({}, ['我是AI模型，不能聊这个'])))
    writerMock.mockResolvedValue({ xiao_xi_lie_biao: ['那你早点睡吧'], yuan_wen: '' })

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(模型Mock).toHaveBeenCalledTimes(1)
    expect(directorMock).toHaveBeenCalledTimes(1)
    expect(writerMock).toHaveBeenCalledTimes(1)
    expect(结果.xiao_xi_lie_biao).toEqual(['那你早点睡吧'])
  })

  it('合并正文开头复读 → 回退老两跳', async () => {
    模型Mock.mockResolvedValue(模型返回(造合并JSON({}, ['今天上课好累啊，你呢'])))
    writerMock.mockResolvedValue({ xiao_xi_lie_biao: ['早点睡吧'], yuan_wen: '' })

    const 输入 = 造输入({
      dui_hua_li_shi: [
        { id: 'm-0', fa_song_zhe_lei_xing: 'jiaose', nei_rong: '今天上课好累啊，你呢', shi_jian: '', shi_jian_chuo: Date.now() - 120_000, yi_che_hui: false },
        { id: 'm-1', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '今天好累啊', shi_jian: '', shi_jian_chuo: Date.now() - 60_000, yi_che_hui: false },
      ],
    } as unknown as Partial<AIYinQingShuRu>)

    const 结果 = await yunXingAIYinQing(输入) as AIYinQingShuChu

    expect(directorMock).toHaveBeenCalledTimes(1)
    expect(writerMock).toHaveBeenCalledTimes(1)
    expect(结果.xiao_xi_lie_biao).toEqual(['早点睡吧'])
  })

  it('合并输出解析不了 → 回退老两跳', async () => {
    模型Mock.mockResolvedValue(模型返回('我觉得先安慰一下比较好。'))
    writerMock.mockResolvedValue({ xiao_xi_lie_biao: ['那你早点睡'], yuan_wen: '' })

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(directorMock).toHaveBeenCalledTimes(1)
    expect(writerMock).toHaveBeenCalledTimes(1)
    expect(结果.xiao_xi_lie_biao).toEqual(['那你早点睡'])
  })

  it('合并缺必需字段 → 回退老两跳', async () => {
    模型Mock.mockResolvedValue(模型返回(JSON.stringify({ 策略: { 是否回复: true }, 回复: ['嗯'] })))
    writerMock.mockResolvedValue({ xiao_xi_lie_biao: ['那你早点睡'], yuan_wen: '' })

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(directorMock).toHaveBeenCalledTimes(1)
    expect(结果.xiao_xi_lie_biao).toEqual(['那你早点睡'])
  })

  it('关掉回退时，解析失败不悄悄发出去', async () => {
    process.env['HE_BING_LIANG_TIAO_YUN_XU_HUI_TUI'] = 'false'
    模型Mock.mockResolvedValue(模型返回('不是 JSON'))
    writerMock.mockResolvedValue({ xiao_xi_lie_biao: ['不该出现'], yuan_wen: '' })

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(directorMock).not.toHaveBeenCalled()
    expect(结果.jiang_ji_mo_shi).toBe(true)
    expect(结果.cuo_wu_xin_xi).toBeTruthy()
  })

  it('表情包闸门在合并路径下仍生效：危机场景一律判定不发图', async () => {
    模型Mock.mockResolvedValue(
      模型返回(造合并JSON({ biao_qing_yi_tu: '好笑' }, ['撑不住就歇一会', '[表情包:狗头]'])),
    )

    const 结果 = await yunXingAIYinQing(
      造输入({ yong_hu_xin_xiao_xi: '我真的撑不住了，帮帮我' } as unknown as Partial<AIYinQingShuRu>),
    ) as AIYinQingShuChu

    expect(结果.fa_tu_jue_ce?.fa).toBe(false)
    expect(结果.fa_tu_jue_ce?.yuanYin).toBe('危机')
  })

  it('合并正文敷衍（总字数不超过最低线）→ 回退老两跳', async () => {
    模型Mock.mockResolvedValue(模型返回(造合并JSON({}, ['哪有啊'])))
    writerMock.mockResolvedValue({ xiao_xi_lie_biao: ['哪像了，不就话少，我平时就这样'], yuan_wen: '' })

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(directorMock).toHaveBeenCalledTimes(1)
    expect(writerMock).toHaveBeenCalledTimes(1)
    expect(结果.xiao_xi_lie_biao).toEqual(['哪像了，不就话少，我平时就这样'])
  })

  it('对方只回「嗯」这种极简回合，短正文不算敷衍，不回退', async () => {
    模型Mock.mockResolvedValue(模型返回(造合并JSON({ 回复条数: 1 }, ['嗯，早点睡'])))

    const 结果 = await yunXingAIYinQing(造输入({ yong_hu_xin_xiao_xi: '嗯' } as unknown as Partial<AIYinQingShuRu>)) as AIYinQingShuChu

    expect(directorMock).not.toHaveBeenCalled()
    expect(结果.xiao_xi_lie_biao).toEqual(['嗯，早点睡'])
  })

  it('回退后仍走既有出戏重生成，不会把出戏正文发出去', async () => {
    模型Mock.mockResolvedValue(模型返回(造合并JSON({}, ['我是AI'])))
    writerMock
      .mockResolvedValueOnce({ xiao_xi_lie_biao: ['我是一个模型'], yuan_wen: '' })
      .mockResolvedValueOnce({ xiao_xi_lie_biao: ['那你早点睡吧'], yuan_wen: '' })

    const 结果 = await yunXingAIYinQing(造输入()) as AIYinQingShuChu

    expect(directorMock).toHaveBeenCalledTimes(1)
    expect(writerMock).toHaveBeenCalledTimes(2)
    expect(结果.xiao_xi_lie_biao).toEqual(['那你早点睡吧'])
  })
})
