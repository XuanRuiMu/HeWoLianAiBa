import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { 消息信息 } from '../消息'

vi.mock('../AI引擎', () => ({ yunXingAIYinQing: vi.fn() }))
vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(),
  huoQuAIJiaoSeXinXi: vi.fn(async () => ({ jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', wei_xin_ming: '糖糖' })),
  huoQuZuiJinDuiHuaLiShi: vi.fn(async () => []),
}))
vi.mock('../好感度', () => ({
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 400 })),
  gengXinHaoGanDu: vi.fn(async () => undefined),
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
vi.mock('../消息', () => ({
  撤回角色消息: vi.fn(),
  保存角色媒体消息: vi.fn(),
}))
vi.mock('../TTS服务', () => ({ 尝试合成语音: vi.fn(async () => null) }))
vi.mock('../TTS概率计算', () => ({ 计算TTS概率: vi.fn(() => ({ 是否触发: false })) }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuSocketShiJian: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuHaoGanDuBianHua: vi.fn(),
}))

import { AI回复调度器 } from '../AI回复调度器'
import { peiZhi } from '../../config'
import { QwenTTSHeFaYinSe, 分配角色专属音色 } from '../../config/TTS音色配置'
import { 保存角色XiaoXi } from '../AI输入准备'
import { 保存角色媒体消息 } from '../消息'
import { 尝试合成语音 } from '../TTS服务'
import { 计算TTS概率 } from '../TTS概率计算'

interface 发射记录 {
  shiJian: string
  fuZai: unknown
}

interface 调度器内部 {
  获取最新用户消息: () => Promise<string>
  等待间隔: (xinHao: AbortSignal) => Promise<void>
  等待表情包后短间隔: (xinHao: AbortSignal) => Promise<void>
  已送达登记: Map<string, number>
  当前角色: unknown
  发送消息列表: (
    lieBiao: string[],
    xinHao: AbortSignal,
    lunCi: { 处理ID: number; 驱动消息ID: string | null },
    jieGuo: { ce_lue?: unknown },
  ) => Promise<void>
}

function 造文本消息(id: string, neiRong: string): 消息信息 {
  return {
    id,
    hui_hua_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    fa_song_zhe_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    fa_song_zhe_lei_xing: 'jiaose',
    ai_biao_shi: true,
    nei_rong: neiRong,
    lei_xing: 'wenben',
    shi_jian_chuo: Date.now(),
    yi_du: false,
  }
}

function 造调度器() {
  const 发射列表: 发射记录[] = []
  const emit = vi.fn((shiJian: string, fuZai: unknown) => {
    发射列表.push({ shiJian, fuZai })
  })
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const dieDaiQi = new AI回复调度器('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'E', io, 'JS3240C0103E80AE41')
  const 内部 = dieDaiQi as unknown as 调度器内部
  内部.获取最新用户消息 = async () => ''
  内部.等待间隔 = async () => undefined
  内部.等待表情包后短间隔 = async () => undefined
  内部.当前角色 = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', voice_id: 'male-qn-chenqing', ie_lei_xing: 'E' }
  const 推送序列 = (): string[] =>
    发射列表
      .filter((tiao) => tiao.shiJian === '角色回复')
      .flatMap((tiao) => (tiao.fuZai as { 消息列表: 消息信息[] }).消息列表)
      .map((xiaoXi) => `${xiaoXi.lei_xing === 'yuYin' ? '语音' : '文'}:${xiaoXi.nei_rong}`)
  const 运行 = (lieBiao: string[]): Promise<void> =>
    内部.发送消息列表(lieBiao, new AbortController().signal, { 处理ID: 0, 驱动消息ID: null }, {})
  return { 内部, 推送序列, 运行 }
}

beforeEach(() => {
  vi.clearAllMocks()
  let xuHao = 0
  vi.mocked(保存角色XiaoXi).mockImplementation(async (canShu: { nei_rong: string }) => {
    xuHao += 1
    return 造文本消息(`m-${xuHao}`, canShu.nei_rong)
  })
})

describe('FP09 语音与文字不得把同一句话各发一遍', () => {
  it('不触发语音时与改动前一致，全部按文字发出', async () => {
    const { 推送序列, 运行 } = 造调度器()
    vi.mocked(计算TTS概率).mockReturnValue({ 是否触发: false } as unknown as ReturnType<typeof 计算TTS概率>)

    await 运行(['收到'])

    expect(推送序列()).toEqual(['文:收到'])
    expect(尝试合成语音).not.toHaveBeenCalled()
  })

  it('AI语音总开关关闭时全部文本段按文字发出且不走语音链路', async () => {
    const { 推送序列, 运行 } = 造调度器()
    const 原开关 = peiZhi.ttsEnabled
    peiZhi.ttsEnabled = false
    try {
      await 运行(['第一段文字', '第二段文字', '第三段文字'])

      expect(推送序列()).toEqual(['文:第一段文字', '文:第二段文字', '文:第三段文字'])
      expect(计算TTS概率).not.toHaveBeenCalled()
      expect(尝试合成语音).not.toHaveBeenCalled()
      expect(保存角色媒体消息).not.toHaveBeenCalled()
    } finally {
      peiZhi.ttsEnabled = 原开关
    }
  })

  it('触发语音时把角色专属音色传给合成服务，且音色属于 qwen3-tts-flash 合法音色', async () => {
    const { 内部, 推送序列, 运行 } = 造调度器()
    const 原开关 = peiZhi.ttsEnabled
    peiZhi.ttsEnabled = true
    try {
      vi.mocked(计算TTS概率).mockReturnValueOnce({ 是否触发: true } as unknown as ReturnType<typeof 计算TTS概率>)
      vi.mocked(尝试合成语音).mockResolvedValueOnce({ mediaId: 'mf-voice', durationMs: 1200 })
      vi.mocked(保存角色媒体消息).mockResolvedValueOnce({
        ...造文本消息('m-voice', '想你了'),
        lei_xing: 'yuYin',
      })

      await 运行(['想你了'])

      expect(推送序列()).toEqual(['语音:想你了'])
      expect(尝试合成语音).toHaveBeenCalledTimes(1)
      const 参数 = vi.mocked(尝试合成语音).mock.calls[0][0]
      const 当前角色 = 内部.当前角色 as { id: string; xing_bie?: string; voice_id?: string }
      expect(参数.yinSeId).toBe(分配角色专属音色(当前角色))
      expect(QwenTTSHeFaYinSe).toContain(参数.yinSeId)
      expect(参数.roleId).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
      expect(参数.用户ID).toBe('11111111-1111-4111-8111-111111111111')
    } finally {
      peiZhi.ttsEnabled = 原开关
    }
  })
})
