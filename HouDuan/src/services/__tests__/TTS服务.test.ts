import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import type { Readable } from 'stream'

vi.mock('../多模态工具', () => ({ heChengYuYin: vi.fn() }))
vi.mock('../媒体存储', () => ({ liuShiBaoCunMeiTi: vi.fn() }))
vi.mock('../../utils/邮件告警', () => ({ faSongGaoJing: vi.fn(async () => true) }))

import { debug日志 } from '../../utils/debug日志'
import { heChengYuYin } from '../多模态工具'
import { liuShiBaoCunMeiTi } from '../媒体存储'
import { faSongGaoJing } from '../../utils/邮件告警'
import { guJiShiChangHaoMiao, 尝试合成语音 } from '../TTS服务'

let 日志: { warn: MockInstance; info: MockInstance; error: MockInstance }

function 造Wav(ziJieShu = 3200): Buffer {
  return Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(ziJieShu - 4, 7)])
}

function 读流(keDuLiu: Readable): Promise<Buffer> {
  return new Promise((jieJue, juJue) => {
    const kuai: Buffer[] = []
    keDuLiu.on('data', (xiang: Buffer | string) => kuai.push(Buffer.isBuffer(xiang) ? xiang : Buffer.from(xiang)))
    keDuLiu.on('end', () => jieJue(Buffer.concat(kuai)))
    keDuLiu.on('error', juJue)
  })
}

function 命中日志(jiBie: 'warn' | 'info' | 'error', piPei: string): boolean {
  return 日志[jiBie].mock.calls.some((xiang) => xiang[0] === 'TTS服务' && String(xiang[1]).includes(piPei))
}

beforeEach(() => {
  vi.clearAllMocks()
  日志 = {
    warn: vi.spyOn(debug日志, 'warn'),
    info: vi.spyOn(debug日志, 'info'),
    error: vi.spyOn(debug日志, 'error'),
  }
  vi.mocked(liuShiBaoCunMeiTi).mockResolvedValue({
    mediaId: 'media-1',
    sha256: 'a'.repeat(64),
    mime: 'audio/wav',
    daXiao: 3200,
    leiBie: 'yuyin',
    yuanShiWenJianMing: 'tts.wav',
    kuan: null,
    gao: null,
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('语音时长估算', () => {
  it('按每秒 4 字估算，最短 500ms', () => {
    expect(guJiShiChangHaoMiao('')).toBe(500)
    expect(guJiShiChangHaoMiao('你')).toBe(500)
    expect(guJiShiChangHaoMiao('你好')).toBe(500)
    expect(guJiShiChangHaoMiao('一二三四')).toBe(1000)
    expect(guJiShiChangHaoMiao('一二三四五六七八')).toBe(2000)
    expect(guJiShiChangHaoMiao('一二三四五六七八九十一二三四五六七八九十')).toBe(5000)
  })
})

describe('TTS 合成与落库', () => {
  it('合成成功后把 WAV 字节写入媒体存储，文件名 .wav、mime audio/wav、时长取真实 WAV 时长', async () => {
    const wav = 造Wav()
    vi.mocked(heChengYuYin).mockResolvedValue({
      cheng_gong: true,
      yinPin: wav,
      mime: 'audio/wav',
      shiChangHaoMiao: 1234,
      laiYuan: '百炼',
      moXing: 'qwen3-tts-flash',
      yinSe: 'Cherry',
      ziFuShu: 20,
    })

    const jieGuo = await 尝试合成语音({ text: '今天也想你', yinSeId: 'Cherry', roleId: 'role-1', 用户ID: 'user-1' })

    expect(jieGuo).toEqual({ mediaId: 'media-1', durationMs: 1234 })
    expect(heChengYuYin).toHaveBeenCalledWith({
      text: '今天也想你',
      yinSeId: 'Cherry',
      durationMs: guJiShiChangHaoMiao('今天也想你'),
    })
    expect(liuShiBaoCunMeiTi).toHaveBeenCalledTimes(1)
    const [liu, wenJianMing, mime, leiBie, yongHuId, shiChang] = vi.mocked(liuShiBaoCunMeiTi).mock.calls[0]
    expect(wenJianMing).toMatch(/^tts_role-1_\d+\.wav$/)
    expect(mime).toBe('audio/wav')
    expect(leiBie).toBe('yuyin')
    expect(yongHuId).toBe('user-1')
    expect(shiChang).toBe(1234)
    expect((await 读流(liu)).equals(wav)).toBe(true)
    expect(命中日志('info', '语音合成成功')).toBe(true)
    expect(faSongGaoJing).not.toHaveBeenCalled()
  })

  it('合成结果没有真实时长时回落到字数估算，并写入媒体记录', async () => {
    const wav = 造Wav()
    vi.mocked(heChengYuYin).mockResolvedValue({
      cheng_gong: true,
      yinPin: wav,
      mime: 'audio/wav',
      shiChangHaoMiao: null,
      laiYuan: '百炼',
      moXing: 'qwen3-tts-flash',
      yinSe: 'Cherry',
    })

    const jieGuo = await 尝试合成语音({ text: '一二三四五六七八', yinSeId: 'Cherry', roleId: 'role-2', 用户ID: 'user-2' })

    expect(jieGuo).toEqual({ mediaId: 'media-1', durationMs: 2000 })
    expect(vi.mocked(liuShiBaoCunMeiTi).mock.calls[0][5]).toBe(2000)
  })

  it('mime 缺失时按 audio/wav 落库', async () => {
    vi.mocked(heChengYuYin).mockResolvedValue({
      cheng_gong: true,
      yinPin: 造Wav(),
      mime: '',
      shiChangHaoMiao: 800,
    })

    await 尝试合成语音({ text: '测试', yinSeId: 'Cherry', roleId: 'role-3', 用户ID: 'user-3' })
    expect(vi.mocked(liuShiBaoCunMeiTi).mock.calls[0][2]).toBe('audio/wav')
  })

  it('旧音色 ID 在进入合成前归一到合法 qwen 音色', async () => {
    vi.mocked(heChengYuYin).mockResolvedValue({
      cheng_gong: true,
      yinPin: 造Wav(),
      mime: 'audio/wav',
      shiChangHaoMiao: 600,
    })

    await 尝试合成语音({ text: '测试', yinSeId: 'female-shaonv', roleId: 'role-4', 用户ID: 'user-4' })
    expect(vi.mocked(heChengYuYin).mock.calls[0][0].yinSeId).toBe('Cherry')

    await 尝试合成语音({ text: '测试', yinSeId: 'male-qn-chenqing', roleId: 'role-5', 用户ID: 'user-5' })
    expect(vi.mocked(heChengYuYin).mock.calls[1][0].yinSeId).toBe('Ethan')

    await 尝试合成语音({ text: '测试', yinSeId: 'Momo', roleId: 'role-6', 用户ID: 'user-6' })
    expect(vi.mocked(heChengYuYin).mock.calls[2][0].yinSeId).toBe('Momo')
  })
})

describe('失败降级为文字（不阻断回复）', () => {
  it('合成返回失败时尝试合成语音返回 null，不落库，记 warn 并告警', async () => {
    vi.mocked(heChengYuYin).mockResolvedValue({
      cheng_gong: false,
      yinPin: null,
      mime: '',
      shiChangHaoMiao: null,
      ti_shi: '语音合成失败：百炼服务返回 500',
    })

    const jieGuo = await 尝试合成语音({ text: '降级测试', yinSeId: 'Cherry', roleId: 'role-7', 用户ID: 'user-7' })

    expect(jieGuo).toBeNull()
    expect(liuShiBaoCunMeiTi).not.toHaveBeenCalled()
    expect(命中日志('warn', '语音合成失败，已降级为文字')).toBe(true)
    expect(命中日志('error', '语音落库失败')).toBe(false)
    expect(faSongGaoJing).toHaveBeenCalledWith(
      'tts_he_cheng_shi_bai',
      'TTS合成失败降级',
      expect.stringContaining('百炼服务返回 500'),
    )
  })

  it('合成抛异常时同样降级为 null 并记 warn', async () => {
    vi.mocked(heChengYuYin).mockRejectedValue(new Error('network down'))

    const jieGuo = await 尝试合成语音({ text: '异常测试', yinSeId: 'Cherry', roleId: 'role-8', 用户ID: 'user-8' })

    expect(jieGuo).toBeNull()
    expect(liuShiBaoCunMeiTi).not.toHaveBeenCalled()
    expect(命中日志('warn', '语音合成异常，已降级为文字')).toBe(true)
    expect(faSongGaoJing).toHaveBeenCalledWith(
      'tts_he_cheng_shi_bai',
      'TTS合成失败降级',
      expect.stringContaining('network down'),
    )
  })

  it('媒体落库失败时降级为 null，记 error 并告警', async () => {
    vi.mocked(heChengYuYin).mockResolvedValue({
      cheng_gong: true,
      yinPin: 造Wav(),
      mime: 'audio/wav',
      shiChangHaoMiao: 900,
    })
    vi.mocked(liuShiBaoCunMeiTi).mockRejectedValue(new Error('disk full'))

    const jieGuo = await 尝试合成语音({ text: '落库失败', yinSeId: 'Cherry', roleId: 'role-9', 用户ID: 'user-9' })

    expect(jieGuo).toBeNull()
    expect(命中日志('error', '语音落库失败，已降级为文字')).toBe(true)
    expect(faSongGaoJing).toHaveBeenCalledWith(
      'tts_luo_ku_shi_bai',
      'TTS语音落库失败降级',
      expect.stringContaining('disk full'),
    )
  })
})
