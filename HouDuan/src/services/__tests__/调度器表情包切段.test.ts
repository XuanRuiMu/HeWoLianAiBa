import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { 消息信息 } from '../消息'

vi.mock('../AI引擎', () => ({ yunXingAIYinQing: vi.fn() }))
vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(),
  huoQuAIJiaoSeXinXi: vi.fn(async () => ({ jiao_se_id: 'j-1', wei_xin_ming: '糖糖' })),
  huoQuZuiJinDuiHuaLiShi: vi.fn(async () => []),
}))
vi.mock('../好感度', () => ({
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 400 })),
  gengXinHaoGanDu: vi.fn(async () => undefined),
  huoQuJieDuanXinXi: vi.fn(() => ({ ming: '朋友', xiaXian: 0, shangXian: 1000 })),
}))
vi.mock('../认证', () => ({ 按ID查用户: vi.fn(async () => null) }))
vi.mock('../夺舍', () => ({ jiaoSeShiFouBeiDuoShe: vi.fn(async () => false) }))
vi.mock('../好感度评判', () => ({ pingPanHaoGanDuPiLiangNei: vi.fn() }))
vi.mock('../胜利失败条件', () => ({
  jianCeYongHuXiaoXiBingChuLi: vi.fn(async () => null),
  chuLiAIHuiFuHouJieShuJianCha: vi.fn(async () => null),
  chuLiYouXiJieShu: vi.fn(),
}))
vi.mock('../表情包选取', () => ({ 发送表情包消息: vi.fn() }))
vi.mock('../对话摘要', () => ({
  duQuTongBuZhaiYao: vi.fn(() => ''),
  duQuDuiHuaZhaiYao: vi.fn(async () => null),
  shengChengBingLuoKuZhaiYao: vi.fn(async () => undefined),
  gouJianZhaiYaoZhuRuWenBen: vi.fn(() => ''),
  huanCunTongBuZhaiYao: vi.fn(() => undefined),
}))
vi.mock('../头像生成', () => ({ 尝试头像演化: vi.fn(async () => undefined) }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuSocketShiJian: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuHaoGanDuBianHua: vi.fn(),
}))

import { AI回复调度器 } from '../AI回复调度器'
import { 保存角色XiaoXi } from '../AI输入准备'
import { 发送表情包消息 } from '../表情包选取'
import { huoQuZuiJinDuiHuaLiShi } from '../AI输入准备'
import { BiaoQingBaoYunXing } from '../../config/表情包配置'
import { burstChangJianGeJiZhunHaoMiao } from '../../config/角色配置'
import { 清空进程内记录 } from '../表情包限流'

interface 发射记录 {
  shiJian: string
  fuZai: unknown
}

interface 调度器内部 {
  获取最新用户消息: () => Promise<string>
  等待间隔: (xinHao: AbortSignal) => Promise<void>
  等待表情包后短间隔: (xinHao: AbortSignal) => Promise<void>
  已送达登记: Map<string, number>
  最近表情包短名: string[]
  当前处理ID: number
  发送消息列表: (
    lieBiao: string[],
    xinHao: AbortSignal,
    lunCi: { 处理ID: number; 驱动消息ID: string | null },
    jieGuo: { ce_lue?: unknown; fa_tu_jue_ce?: { fa: boolean; yuanYin: string; qiangDu: '高' | '中' | '低' } },
  ) => Promise<void>
}

function 造文本消息(id: string, neiRong: string): 消息信息 {
  return {
    id,
    hui_hua_id: 'j-1',
    fa_song_zhe_id: 'j-1',
    fa_song_zhe_lei_xing: 'jiaose',
    ai_biao_shi: true,
    nei_rong: neiRong,
    lei_xing: 'wenben',
    shi_jian_chuo: Date.now(),
    yi_du: false,
  }
}

function 造图片消息(id: string, duanMing: string): 消息信息 {
  return {
    ...造文本消息(id, `[表情包:${duanMing}]`),
    lei_xing: 'biaoQingBao',
    nei_rong_kuai: [
      { lei_xing: 'tupian', mei_ti_lei_bie: 'biaoqingshu', duan_ming: duanMing },
    ],
  } as 消息信息
}

function 造调度器() {
  const 发射列表: 发射记录[] = []
  const emit = vi.fn((shiJian: string, fuZai: unknown) => {
    发射列表.push({ shiJian, fuZai })
  })
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const dieDaiQi = new AI回复调度器('j-1', 'u-1', 'E', io, 0)
  const 内部 = dieDaiQi as unknown as 调度器内部
  内部.获取最新用户消息 = async () => ''
  内部.等待间隔 = async () => undefined
  内部.等待表情包后短间隔 = async () => undefined
  const 推送序列 = (): string[] =>
    发射列表
      .filter((tiao) => tiao.shiJian === '角色回复')
      .flatMap((tiao) => (tiao.fuZai as { 消息列表: 消息信息[] }).消息列表)
      .map((xiaoXi) => {
        const duanMing = String(xiaoXi.nei_rong_kuai?.[0]?.duan_ming ?? '')
        if (duanMing !== '') return `图:${duanMing}`
        return `文:${xiaoXi.nei_rong}`
      })
  const 运行 = (lieBiao: string[], 处理ID = 0): Promise<void> => {
    内部.当前处理ID = 处理ID
    return 内部.发送消息列表(lieBiao, new AbortController().signal, { 处理ID, 驱动消息ID: null }, {})
  }
  return { 内部, 推送序列, 运行 }
}

beforeEach(() => {
  vi.clearAllMocks()
  清空进程内记录()
  vi.mocked(huoQuZuiJinDuiHuaLiShi).mockResolvedValue([])
  let xuHao = 0
  vi.mocked(保存角色XiaoXi).mockImplementation(async (canShu: { nei_rong: string }) => {
    xuHao += 1
    return 造文本消息(`m-${xuHao}`, canShu.nei_rong)
  })
  vi.mocked(发送表情包消息).mockImplementation(async (_yongHu: string, _jiaoSe: string, duanMing: string) => ({
    leiXing: '图库' as const,
    xiaoXi: 造图片消息(`t-${duanMing}`, duanMing),
    jieXi: {
      laiYuan: '图库' as const,
      duanMing,
      mingCheng: '',
      jieXiFangShi: '精确' as const,
      shuoMing: '',
      tiaoMu: null,
    },
  }))
})

describe('调度器按段发送表情包', () => {
  it('一行里文字与表情包交替时按原顺序分段发出，文字段不残留标记', async () => {
    const { 推送序列, 运行 } = 造调度器()

    await 运行(['无语[表情包:熊猫头无语]我跟你说'])

    expect(推送序列()).toEqual(['文:无语', '图:熊猫头无语', '文:我跟你说'])
    expect(vi.mocked(保存角色XiaoXi).mock.calls.map(([canShu]) => (canShu as { nei_rong: string }).nei_rong)).toEqual([
      '无语',
      '我跟你说',
    ])
    expect(vi.mocked(发送表情包消息).mock.calls.map(([, , duanMing]) => duanMing)).toEqual(['熊猫头无语'])
    for (const [canShu] of vi.mocked(保存角色XiaoXi).mock.calls) {
      const wenBen = (canShu as { nei_rong: string }).nei_rong
      expect(wenBen).not.toContain('表情包')
      expect(wenBen).not.toContain('[')
      expect(wenBen).not.toContain(']')
    }
  })

  it('纯表情包一行只发一张图，不落文字', async () => {
    const { 推送序列, 运行 } = 造调度器()

    await 运行(['[表情包:狗头]'])

    expect(推送序列()).toEqual(['图:狗头'])
    expect(保存角色XiaoXi).not.toHaveBeenCalled()
  })

  it('表情包有单轮上限：默认只发 1 张，其余丢弃但保留收尾文字', async () => {
    const { 推送序列, 运行 } = 造调度器()
    const 图 = Array.from({ length: 6 }, (_, xu) => `[表情包:图${xu + 1}]`).join('')

    await 运行([`${图}收尾话`])

    expect(vi.mocked(发送表情包消息).mock.calls).toHaveLength(1)
    const 序列 = 推送序列()
    expect(序列.filter((xiang) => xiang.startsWith('图:'))).toHaveLength(1)
    expect(序列[序列.length - 1]).toBe('文:收尾话')
  })

  it('表情包段发送失败时只丢这一段，后续文字段照常发出', async () => {
    const { 推送序列, 运行 } = 造调度器()
    vi.mocked(发送表情包消息).mockResolvedValue(null)

    await 运行(['无语[表情包:熊猫头无语]我跟你说'])

    expect(推送序列()).toEqual(['文:无语', '文:我跟你说'])
    expect(发送表情包消息).toHaveBeenCalledTimes(1)
  })

  it('表情包段与紧随其后的下一段之间走短间隔，其余段走普通间隔', async () => {
    const { 内部, 运行 } = 造调度器()
    const 间隔序列: string[] = []
    内部.等待间隔 = async () => {
      间隔序列.push('普通')
    }
    内部.等待表情包后短间隔 = async () => {
      间隔序列.push('短')
    }

    await 运行(['无语[表情包:熊猫头无语]我跟你说'])

    expect(间隔序列).toEqual(['普通', '短'])
    expect(BiaoQingBaoYunXing.biaoQingBaoHouDuanJianGe.jiZhun).toBeLessThan(burstChangJianGeJiZhunHaoMiao.E)
  })

  it('微信表情留在文字里，不当表情包发送', async () => {
    const { 推送序列, 运行 } = 造调度器()

    await 运行(['春霞真美丽[表情:微信玫瑰][表情:微信玫瑰]有你真是我们的福气[表情:微信强]'])

    expect(发送表情包消息).not.toHaveBeenCalled()
    expect(推送序列()).toEqual(['文:春霞真美丽[玫瑰][玫瑰]有你真是我们的福气[强]'])
  })

  it('emoji 表情留在文字里，夹在句中', async () => {
    const { 推送序列, 运行 } = 造调度器()

    await 运行(['今天好开心[表情:emoji大笑]真的'])

    expect(发送表情包消息).not.toHaveBeenCalled()
    expect(推送序列()).toEqual(['文:今天好开心😆真的'])
  })

  it('表情与表情包同一条里混排时，表情跟文字走、表情包独立成条', async () => {
    const { 推送序列, 运行 } = 造调度器()

    await 运行(['太逗了[表情:微信呲牙][表情包:狗头]哈哈哈'])

    expect(推送序列()).toEqual(['文:太逗了[呲牙]', '图:狗头', '文:哈哈哈'])
  })

  it('同一文字段重复出现时按去重丢弃，表情包段不参与文本去重', async () => {
    const { 内部, 推送序列, 运行 } = 造调度器()

    await 运行(['收到', '收到'])
    expect(推送序列()).toEqual(['文:收到'])
    expect([...内部.已送达登记.keys()]).toEqual(['收到'])

    const 第二轮 = 造调度器()
    await 第二轮.运行(['[表情包:狗头]'])
    expect(第二轮.推送序列()).toEqual(['图:狗头'])
    expect([...第二轮.内部.已送达登记.keys()]).toEqual([])
  })
})

describe('表情包频控与兜底', () => {
  it('只发一个微信小表情的一轮不算空白，不会再补一条重复的', async () => {
    const { 推送序列, 运行 } = 造调度器()
    vi.mocked(发送表情包消息).mockResolvedValue({
      leiXing: '微信表情',
      xiaoXi: 造文本消息('w-1', '[捂脸]'),
      jieXi: {
        laiYuan: '微信表情',
        duanMing: '',
        mingCheng: '捂脸',
        jieXiFangShi: '微信名',
        shuoMing: '',
        tiaoMu: null,
      },
    })

    await 运行(['[表情包:wx_捂脸]'])

    expect(推送序列()).toEqual(['文:[捂脸]'])
    expect(vi.mocked(保存角色XiaoXi)).not.toHaveBeenCalled()
    expect(vi.mocked(发送表情包消息)).toHaveBeenCalledTimes(1)
  })

  it('同一条短名在 24 小时内不重复发第二遍', async () => {
    const { 推送序列, 运行 } = 造调度器()
    vi.mocked(发送表情包消息).mockImplementation(async (_yongHu: string, _jiaoSe: string, duanMing: string) => ({
      leiXing: '图库' as const,
      xiaoXi: 造图片消息(`t-${duanMing}`, duanMing),
      jieXi: {
        laiYuan: '图库' as const,
        duanMing,
        mingCheng: '',
        jieXiFangShi: '精确' as const,
        shuoMing: '',
        tiaoMu: null,
      },
    }))

    await 运行(['[表情包:狗头]'], 1)
    await 运行(['[表情包:狗头]'], 2)

    expect(推送序列().filter((xiang) => xiang.startsWith('图:'))).toHaveLength(1)
    expect(vi.mocked(发送表情包消息)).toHaveBeenCalledTimes(1)
  })

  it('每小时上限挡住第 5 张，前面 4 张照发', async () => {
    const { 推送序列, 运行 } = 造调度器()
    vi.mocked(发送表情包消息).mockImplementation(async (_yongHu: string, _jiaoSe: string, duanMing: string) => ({
      leiXing: '图库' as const,
      xiaoXi: 造图片消息(`t-${duanMing}`, duanMing),
      jieXi: {
        laiYuan: '图库' as const,
        duanMing,
        mingCheng: '',
        jieXiFangShi: '精确' as const,
        shuoMing: '',
        tiaoMu: null,
      },
    }))

    for (let xuHao = 1; xuHao <= 5; xuHao += 1) {
      await 运行([`[表情包:图${xuHao}]`], xuHao)
    }

    expect(vi.mocked(发送表情包消息)).toHaveBeenCalledTimes(4)
    expect(推送序列().filter((xiang) => xiang.startsWith('图:'))).toHaveLength(4)
  })

  it('整轮只有一张发不出去的表情包时，用兜底表情补一条而不是让玩家收空', async () => {
    const { 推送序列, 运行 } = 造调度器()
    vi.mocked(发送表情包消息).mockResolvedValue(null)

    await 运行(['[表情包:镇库之宝]'])

    const 序列 = 推送序列()
    expect(序列).toHaveLength(1)
    expect(序列[0].startsWith('文:[')).toBe(true)
    expect(vi.mocked(保存角色XiaoXi)).toHaveBeenCalledTimes(1)
  })

describe('限流跨实例与兜底闸门', () => {
  const 图库实现 = async (_yongHu: string, _jiaoSe: string, duanMing: string) => ({
    leiXing: '图库' as const,
    xiaoXi: 造图片消息(`t-${duanMing}`, duanMing),
    jieXi: {
      laiYuan: '图库' as const,
      duanMing,
      mingCheng: '',
      jieXiFangShi: '精确' as const,
      shuoMing: '',
      tiaoMu: null,
    },
  })

  it('断开重连换了调度器实例，每小时上限照样生效', async () => {
    vi.mocked(发送表情包消息).mockImplementation(图库实现)
    const 第一段 = 造调度器()
    for (let xuHao = 1; xuHao <= 5; xuHao += 1) {
      await 第一段.运行([`[表情包:图${xuHao}]`], xuHao)
    }
    expect(vi.mocked(发送表情包消息)).toHaveBeenCalledTimes(4)

    const 重连后 = 造调度器()
    await 重连后.运行(['[表情包:换一张]'], 9)
    expect(vi.mocked(发送表情包消息)).toHaveBeenCalledTimes(4)
  })

  it('断开重连后，同一张图仍在 24 小时内不重复发', async () => {
    vi.mocked(发送表情包消息).mockImplementation(图库实现)
    await 造调度器().运行(['[表情包:狗头]'], 1)

    const 重连后 = 造调度器()
    await 重连后.运行(['[表情包:狗头]'], 2)

    expect(vi.mocked(发送表情包消息)).toHaveBeenCalledTimes(1)
  })

  it('系统判定不发时，模型自己写的表情包标记被拦下', async () => {
    const { 推送序列, 内部 } = 造调度器()
    vi.mocked(发送表情包消息).mockImplementation(图库实现)
    内部.当前处理ID = 1

    await 内部.发送消息列表(
      ['[表情包:狗头]'],
      new AbortController().signal,
      { 处理ID: 1, 驱动消息ID: null },
      { fa_tu_jue_ce: { fa: false, yuanYin: '判定不发', qiangDu: '低' } },
    )

    expect(vi.mocked(发送表情包消息)).not.toHaveBeenCalled()
    expect(推送序列()).toHaveLength(0)
  })

  it('总开关关着时，整轮只有表情包也不会补兜底表情', async () => {
    const { 推送序列, 运行 } = 造调度器()
    vi.mocked(发送表情包消息).mockResolvedValue(null)
    const 原值 = BiaoQingBaoYunXing.daKai
    ;(BiaoQingBaoYunXing as { daKai: boolean }).daKai = false
    try {
      await 运行(['[表情包:镇库之宝]'])
    } finally {
      ;(BiaoQingBaoYunXing as { daKai: boolean }).daKai = 原值
    }

    expect(推送序列()).toHaveLength(0)
    expect(vi.mocked(保存角色XiaoXi)).not.toHaveBeenCalled()
  })

  it('对方刚发过的那张不会被原样回敬', async () => {
    const { 推送序列, 内部 } = 造调度器()
    vi.mocked(发送表情包消息).mockImplementation(图库实现)
    vi.mocked(huoQuZuiJinDuiHuaLiShi).mockResolvedValue([
      {
        id: 'u-msg-1',
        fa_song_zhe_lei_xing: 'yonghu',
        fa_song_zhe_ming: '玩家',
        nei_rong: '[表情包:狗头]',
        lei_xing: 'wenben',
        shi_jian: '2026-12-02T00:00:00.000Z',
      },
    ])
    内部.当前处理ID = 3

    await 内部.发送消息列表(['[表情包:狗头]'], new AbortController().signal, { 处理ID: 3, 驱动消息ID: null }, {})

    expect(vi.mocked(发送表情包消息)).not.toHaveBeenCalled()
    expect(推送序列()).toHaveLength(0)
  })

  it('微信小表情跨轮不重复发同一个', async () => {
    const { 推送序列, 运行 } = 造调度器()
    vi.mocked(发送表情包消息).mockImplementation(async (_yongHu: string, _jiaoSe: string, duanMing: string) => ({
      leiXing: '微信表情' as const,
      xiaoXi: 造文本消息(`w-${duanMing}`, `[${duanMing}]`),
      jieXi: {
        laiYuan: '微信表情' as const,
        duanMing: '',
        mingCheng: duanMing,
        jieXiFangShi: '微信名' as const,
        shuoMing: '',
        tiaoMu: null,
      },
    }))

    await 运行(['[表情包:捂脸]'], 1)
    await 运行(['[表情包:捂脸]'], 2)

    const 微信条 = 推送序列().filter((xiang) => xiang === '文:[捂脸]')
    expect(微信条).toHaveLength(1)
  })
})

})
