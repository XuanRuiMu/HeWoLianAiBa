import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { debug日志 } from '../../utils/debug日志'
import { heChengYuYin, jieXiWavShiChangHaoMiao, shiWavWenJian, 规整WavTouBu } from '../多模态工具'

let 日志: { warn: MockInstance; info: MockInstance; error: MockInstance }

function 造Wav(shiChangHaoMiao: number, ziJieLv = 16000): Buffer {
  const shuJuZiJie = Math.max(2, Math.round((ziJieLv * shiChangHaoMiao) / 1000))
  const huanChong = Buffer.alloc(44 + shuJuZiJie)
  huanChong.write('RIFF', 0, 'ascii')
  huanChong.writeUInt32LE(36 + shuJuZiJie, 4)
  huanChong.write('WAVE', 8, 'ascii')
  huanChong.write('fmt ', 12, 'ascii')
  huanChong.writeUInt32LE(16, 16)
  huanChong.writeUInt16LE(1, 20)
  huanChong.writeUInt16LE(1, 22)
  huanChong.writeUInt32LE(8000, 24)
  huanChong.writeUInt32LE(ziJieLv, 28)
  huanChong.writeUInt16LE(2, 32)
  huanChong.writeUInt16LE(16, 34)
  huanChong.write('data', 36, 'ascii')
  huanChong.writeUInt32LE(shuJuZiJie, 40)
  return huanChong
}

function 造Json(xiangYing: unknown, zhuangTai = 200): Response {
  return new Response(JSON.stringify(xiangYing), {
    status: zhuangTai,
    headers: { 'content-type': 'application/json' },
  })
}

function 造音频(xiangYing: Buffer, zhuangTai = 200): Response {
  return new Response(new Uint8Array(xiangYing), {
    status: zhuangTai,
    headers: { 'content-type': 'audio/wav' },
  })
}

function 命中日志(jiBie: 'warn' | 'info' | 'error', piPei: string): boolean {
  return 日志[jiBie].mock.calls.some((xiang) => xiang[0] === '多模态工具' && String(xiang[1]).includes(piPei))
}

function 启用百炼(覆盖: Record<string, string> = {}): void {
  vi.stubEnv('TTS_TI_GONG_FANG', 'dashscope')
  vi.stubEnv('TTS_MO_XING', 'qwen3-tts-flash')
  vi.stubEnv('TTS_HUI_TUI_QI_YONG', 'true')
  vi.stubEnv('TTS_DASH_SCOPE_URL', 'https://dashscope.test/tts')
  vi.stubEnv('TTS_QING_QIU_CHAO_SHI_HAO_MIAO', '60000')
  vi.stubEnv('TTS_API_MI_YAO', '')
  vi.stubEnv('YIN_PIN_LI_JIE_API_MI_YAO', 'ali-key')
  vi.stubEnv('GUI_JI_LIU_DONG_API_MI_YAO', 'sf-key')
  vi.stubEnv('GUI_JI_LIU_DONG_JI_CHU_URL', 'https://sf.test/v1')
  for (const [ming, zhi] of Object.entries(覆盖)) vi.stubEnv(ming, zhi)
}

beforeEach(() => {
  日志 = {
    warn: vi.spyOn(debug日志, 'warn'),
    info: vi.spyOn(debug日志, 'info'),
    error: vi.spyOn(debug日志, 'error'),
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('WAV 校验与时长解析', () => {
  it('合法 WAV 通过校验并解析出字节率对应时长', () => {
    const wav = 造Wav(1500)
    expect(shiWavWenJian(wav)).toBe(true)
    expect(jieXiWavShiChangHaoMiao(wav)).toBe(1500)
  })

  it('非 WAV 或截断数据返回 null', () => {
    expect(shiWavWenJian(Buffer.from('<html>error</html>'))).toBe(false)
    expect(jieXiWavShiChangHaoMiao(Buffer.from('not a wav'))).toBeNull()
    expect(jieXiWavShiChangHaoMiao(Buffer.alloc(20))).toBeNull()
  })

  it('百炼流式占位头（RIFF/data 大小为 0x7FFFFFxx）会被规整成真实字节数', () => {
    const wav = 造Wav(1000)
    wav.writeUInt32LE(0x7fffffbf, 4)
    wav.writeUInt32LE(0x7fffff9b, 40)
    const guiZheng = 规整WavTouBu(wav)
    expect(guiZheng).not.toBe(wav)
    expect(guiZheng.readUInt32LE(4)).toBe(guiZheng.length - 8)
    expect(guiZheng.readUInt32LE(40)).toBe(guiZheng.length - 44)
    expect(jieXiWavShiChangHaoMiao(guiZheng)).toBe(1000)
    expect(wav.readUInt32LE(40)).toBe(0x7fffff9b)
  })

  it('头部本来就正确的 WAV 原样返回', () => {
    const wav = 造Wav(800)
    expect(规整WavTouBu(wav)).toBe(wav)
    expect(规整WavTouBu(Buffer.from('not wav'))).toEqual(Buffer.from('not wav'))
  })
})

describe('百炼 qwen3-tts-flash 主通道', () => {
  it('默认走百炼：请求体/鉴权/音色正确，audio.url 立刻下载成字节，不把过期 URL 留在结果里', async () => {
    启用百炼()
    const wav = 造Wav(1200)
    const diaoYong = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url === 'https://dashscope.test/tts') {
        return 造Json({
          status_code: 200,
          output: { audio: { url: 'https://oss.test/tts/a.wav?Expires=1', data: '' } },
          usage: { characters: 12 },
        })
      }
      if (url === 'https://oss.test/tts/a.wav?Expires=1') return 造音频(wav)
      return new Response('', { status: 404 })
    })
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '今天也想你', yinSeId: 'Cherry', durationMs: 9999 })

    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.yinPin?.equals(wav)).toBe(true)
    expect(jieGuo.mime).toBe('audio/wav')
    expect(jieGuo.shiChangHaoMiao).toBe(1200)
    expect(jieGuo.laiYuan).toBe('百炼')
    expect(jieGuo.moXing).toBe('qwen3-tts-flash')
    expect(jieGuo.yinSe).toBe('Cherry')
    expect(jieGuo.ziFuShu).toBe(12)
    expect(JSON.stringify(jieGuo)).not.toContain('oss.test')

    expect(diaoYong).toHaveBeenCalledTimes(2)
    const [diYiUrl, diYiInit] = diaoYong.mock.calls[0]
    expect(diYiUrl).toBe('https://dashscope.test/tts')
    expect(diYiInit?.method).toBe('POST')
    expect((diYiInit?.headers as Record<string, string>).Authorization).toBe('Bearer ali-key')
    const qingQiuTi = JSON.parse(String(diYiInit?.body)) as { model: string; input: { text: string; voice: string } }
    expect(qingQiuTi).toEqual({ model: 'qwen3-tts-flash', input: { text: '今天也想你', voice: 'Cherry' } })

    const [diErUrl, diErInit] = diaoYong.mock.calls[1]
    expect(diErUrl).toBe('https://oss.test/tts/a.wav?Expires=1')
    expect((diErInit?.headers as Record<string, string> | undefined)?.Authorization).toBeUndefined()
    expect(命中日志('info', '语音合成成功')).toBe(true)
  })

  it('下载到的流式占位头 WAV 会先规整再返回，时长按真实数据字节计算', async () => {
    启用百炼()
    const wav = 造Wav(1000)
    wav.writeUInt32LE(0x7fffffbf, 4)
    wav.writeUInt32LE(0x7fffff9b, 40)
    const diaoYong = vi.fn(async (url: string) => {
      if (url === 'https://dashscope.test/tts') {
        return 造Json({ output: { audio: { url: 'https://oss.test/stream.wav' } }, usage: { characters: 2 } })
      }
      return 造音频(wav)
    })
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '你好', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.shiChangHaoMiao).toBe(1000)
    expect(jieGuo.yinPin?.readUInt32LE(4)).toBe((jieGuo.yinPin?.length ?? 0) - 8)
    expect(jieGuo.yinPin?.readUInt32LE(40)).toBe((jieGuo.yinPin?.length ?? 0) - 44)
  })

  it('角色专属音色透传到 input.voice', async () => {
    启用百炼()
    const wav = 造Wav(600)
    const diaoYong = vi.fn(async (url: string) => {
      if (url === 'https://dashscope.test/tts') {
        return 造Json({ output: { audio: { url: 'https://oss.test/b.wav' } }, usage: { characters: 4 } })
      }
      return 造音频(wav)
    })
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '你好', yinSeId: 'Katerina' })
    expect(jieGuo.cheng_gong).toBe(true)
    const qingQiuTi = JSON.parse(String((diaoYong.mock.calls[0][1] as RequestInit).body)) as {
      input: { voice: string }
    }
    expect(qingQiuTi.input.voice).toBe('Katerina')
  })

  it('旧音色 ID 会被归一到合法 qwen 音色', async () => {
    启用百炼()
    const wav = 造Wav(500)
    const diaoYong = vi.fn(async (url: string) => {
      if (url === 'https://dashscope.test/tts') {
        return 造Json({ output: { audio: { url: 'https://oss.test/c.wav' } }, usage: { characters: 2 } })
      }
      return 造音频(wav)
    })
    vi.stubGlobal('fetch', diaoYong)

    await heChengYuYin({ text: '嗯', yinSeId: 'male-qn-chenqing' })
    const qingQiuTi = JSON.parse(String((diaoYong.mock.calls[0][1] as RequestInit).body)) as {
      input: { voice: string }
    }
    expect(qingQiuTi.input.voice).toBe('Ethan')
  })

  it('文本超过 600 字符时按接口上限截断', async () => {
    启用百炼()
    const wav = 造Wav(500)
    const diaoYong = vi.fn(async (url: string) => {
      if (url === 'https://dashscope.test/tts') {
        return 造Json({ output: { audio: { url: 'https://oss.test/d.wav' } }, usage: { characters: 600 } })
      }
      return 造音频(wav)
    })
    vi.stubGlobal('fetch', diaoYong)

    await heChengYuYin({ text: '啊'.repeat(700), yinSeId: 'Cherry' })
    const qingQiuTi = JSON.parse(String((diaoYong.mock.calls[0][1] as RequestInit).body)) as {
      input: { text: string }
    }
    expect(qingQiuTi.input.text.length).toBe(600)
  })

  it('没有 audio.url 时兼容 output.audio.data 的 base64 音频', async () => {
    启用百炼()
    const wav = 造Wav(800)
    const diaoYong = vi.fn(async () =>
      造Json({ output: { audio: { url: '', data: wav.toString('base64') } }, usage: { characters: 6 } }),
    )
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '测试一下', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.yinPin?.equals(wav)).toBe(true)
    expect(diaoYong).toHaveBeenCalledTimes(1)
  })

  it('缺少百炼密钥时直接失败且不外发请求', async () => {
    启用百炼({ YIN_PIN_LI_JIE_API_MI_YAO: '', TTS_HUI_TUI_QI_YONG: 'false' })
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '测试', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('缺少百炼密钥')
    expect(diaoYong).not.toHaveBeenCalled()
  })

  it('TTS_API_MI_YAO 可覆盖百炼密钥', async () => {
    启用百炼({ TTS_API_MI_YAO: 'tts-only-key' })
    const wav = 造Wav(500)
    const diaoYong = vi.fn(async (url: string) => {
      if (url === 'https://dashscope.test/tts') {
        return 造Json({ output: { audio: { url: 'https://oss.test/e.wav' } }, usage: { characters: 2 } })
      }
      return 造音频(wav)
    })
    vi.stubGlobal('fetch', diaoYong)

    await heChengYuYin({ text: '嗯', yinSeId: 'Cherry' })
    expect((diaoYong.mock.calls[0][1] as RequestInit).headers).toMatchObject({ Authorization: 'Bearer tts-only-key' })
  })

  it('空文本直接拒绝，不请求接口', async () => {
    启用百炼()
    const diaoYong = vi.fn()
    vi.stubGlobal('fetch', diaoYong)
    const jieGuo = await heChengYuYin({ text: '   ', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi).toBe('文本为空')
    expect(diaoYong).not.toHaveBeenCalled()
  })
})

describe('提供方切换与硅基 CosyVoice2 回退', () => {
  it('TTS_TI_GONG_FANG=siliconflow 时只走硅基，按 qwen 音色性别选 anna / benjamin', async () => {
    启用百炼({ TTS_TI_GONG_FANG: 'siliconflow' })
    const wav = 造Wav(900)
    const diaoYong = vi.fn(async () => 造音频(wav))
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '想你了', yinSeId: 'Moon' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.laiYuan).toBe('硅基流动')
    expect(jieGuo.moXing).toBe('FunAudioLLM/CosyVoice2-0.5B')
    expect(jieGuo.yinSe).toBe('benjamin')
    expect(jieGuo.shiChangHaoMiao).toBe(900)
    expect(diaoYong).toHaveBeenCalledTimes(1)
    const [url, init] = diaoYong.mock.calls[0]
    expect(url).toBe('https://sf.test/v1/audio/speech')
    const qingQiuTi = JSON.parse(String(init?.body)) as { model: string; voice: string; response_format: string }
    expect(qingQiuTi.model).toBe('FunAudioLLM/CosyVoice2-0.5B')
    expect(qingQiuTi.voice).toBe('FunAudioLLM/CosyVoice2-0.5B:benjamin')
    expect(qingQiuTi.response_format).toBe('wav')
  })

  it('百炼失败时自动回退硅基并标记 huiTui', async () => {
    启用百炼()
    const wav = 造Wav(700)
    const diaoYong = vi.fn(async (url: string) => {
      if (url === 'https://dashscope.test/tts') return new Response('upstream error', { status: 500 })
      if (url === 'https://sf.test/v1/audio/speech') return 造音频(wav)
      return new Response('', { status: 404 })
    })
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '回退测试', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.laiYuan).toBe('硅基流动')
    expect(jieGuo.huiTui).toBe(true)
    expect(jieGuo.yinPin?.equals(wav)).toBe(true)
    expect(diaoYong.mock.calls.map((xiang) => String(xiang[0]))).toEqual([
      'https://dashscope.test/tts',
      'https://sf.test/v1/audio/speech',
    ])
    expect(命中日志('warn', '回退硅基 CosyVoice2')).toBe(true)
  })

  it('关闭回退时百炼失败即失败，不再请求硅基', async () => {
    启用百炼({ TTS_HUI_TUI_QI_YONG: 'false' })
    const diaoYong = vi.fn(async () => new Response('upstream error', { status: 500 }))
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '失败测试', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('百炼服务返回 500')
    expect(diaoYong).toHaveBeenCalledTimes(1)
    expect(命中日志('warn', '语音合成失败')).toBe(true)
  })

  it('audio.url 下载失败时按失败处理（关闭回退）', async () => {
    启用百炼({ TTS_HUI_TUI_QI_YONG: 'false' })
    const diaoYong = vi.fn(async (url: string) => {
      if (url === 'https://dashscope.test/tts') {
        return 造Json({ output: { audio: { url: 'https://oss.test/gone.wav' } }, usage: { characters: 2 } })
      }
      return new Response('not found', { status: 404 })
    })
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '下载失败', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('音频下载返回 404')
    expect(命中日志('warn', '百炼语音下载失败')).toBe(true)
  })

  it('下载到的不是合法 WAV 时拒绝落库', async () => {
    启用百炼({ TTS_HUI_TUI_QI_YONG: 'false' })
    const diaoYong = vi.fn(async (url: string) => {
      if (url === 'https://dashscope.test/tts') {
        return 造Json({ output: { audio: { url: 'https://oss.test/bad.wav' } }, usage: { characters: 2 } })
      }
      return new Response('<html>bad gateway</html>', { status: 200 })
    })
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '坏数据', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('不是合法 WAV')
    expect(命中日志('warn', '返回非 WAV 数据')).toBe(true)
  })

  it('百炼返回 200 但无音频数据时失败', async () => {
    启用百炼({ TTS_HUI_TUI_QI_YONG: 'false' })
    const diaoYong = vi.fn(async () => 造Json({ output: { audio: { url: '', data: '' } }, usage: { characters: 0 } }))
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '空音频', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('返回空音频')
  })

  it('百炼与硅基都失败时合并两段失败原因', async () => {
    启用百炼()
    const diaoYong = vi.fn(async () => new Response('upstream error', { status: 503 }))
    vi.stubGlobal('fetch', diaoYong)

    const jieGuo = await heChengYuYin({ text: '都失败', yinSeId: 'Cherry' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi || '').toContain('百炼服务返回 503')
    expect(jieGuo.ti_shi || '').toContain('回退硅基也失败')
    expect(diaoYong).toHaveBeenCalledTimes(2)
  })
})
