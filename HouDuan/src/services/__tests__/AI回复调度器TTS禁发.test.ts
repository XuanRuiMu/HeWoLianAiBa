import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const 根 = resolve(__dirname, '../..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 调度器源 = 读('services/AI回复调度器.ts')
const 配置源 = 读('config/index.ts')

describe('FP04 AI禁发语音', () => {
  const yuanTTS = process.env.TTS_ENABLED
  const yuanNodeEnv = process.env.NODE_ENV

  beforeEach(() => {
    vi.resetModules()
    process.env.NODE_ENV = 'test'
  })

  afterEach(() => {
    vi.resetModules()
    if (yuanTTS === undefined) delete process.env.TTS_ENABLED
    else process.env.TTS_ENABLED = yuanTTS
    if (yuanNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = yuanNodeEnv
  })

  describe('对外可见输出：默认配置行为', () => {
    it('未显式配置 TTS_ENABLED 时默认关闭，并让调度器 gate 读取到关闭', async () => {
      delete process.env.TTS_ENABLED
      const { peiZhi } = await import('../../config')
      expect(peiZhi.ttsEnabled).toBe(false)
      const { shiTTSQiYong } = await import('../../config/TTS触发配置')
      expect(shiTTSQiYong()).toBe(false)
    })

    it('显式打开 TTS_ENABLED=true 时 gate 才放行', async () => {
      process.env.TTS_ENABLED = 'true'
      const { peiZhi } = await import('../../config')
      expect(peiZhi.ttsEnabled).toBe(true)
      const { shiTTSQiYong } = await import('../../config/TTS触发配置')
      expect(shiTTSQiYong()).toBe(true)
    })

    it('TTS_ENABLED 为其他值时 gate 保持关闭', async () => {
      process.env.TTS_ENABLED = '1'
      const { shiTTSQiYong } = await import('../../config/TTS触发配置')
      expect(shiTTSQiYong()).toBe(false)
    })
  })

  describe('硬 gate 落在合成与落库之前', () => {
    it('尝试改走语音入口先判 gate 且关闭时立即 return null', () => {
      const 方法起点 = 调度器源.indexOf('private async 尝试改走语音(')
      expect(方法起点).toBeGreaterThan(-1)
      const 方法体 = 调度器源.slice(方法起点, 方法起点 + 1400)
      const gate位置 = 方法体.indexOf('if (!shiTTSQiYong())')
      const 合成位置 = 方法体.indexOf('尝试合成语音')
      expect(gate位置).toBeGreaterThan(-1)
      expect(gate位置).toBeLessThan(合成位置)
      expect(合成位置).toBeGreaterThan(-1)
      const gate前段 = 方法体.slice(0, 合成位置)
      expect(gate前段).toContain('return null')
      expect(gate前段).not.toContain('保存角色媒体消息')
      expect(调度器源.indexOf('保存角色媒体消息')).toBeGreaterThan(-1)
    })

    it('方法体保留以便日后恢复，没有删除语音合成分支', () => {
      const 方法起点 = 调度器源.indexOf('private async 尝试改走语音(')
      const 方法体 = 调度器源.slice(方法起点, 调度器源.indexOf('private async 同步用户语言', 方法起点))
      expect(方法体).toContain('转换TTS文本')
      expect(方法体).toContain('计算TTS概率')
      expect(方法体).toContain('尝试合成语音')
    })
  })

  describe('配置开关真正被消费', () => {
    it('config/index.ts 默认 false 且调度器直接读取 peiZhi.ttsEnabled', () => {
      expect(配置源).toContain("huoQuHuanJingBianLiang('TTS_ENABLED', 'false')")
      const 触发配置源 = 读('config/TTS触发配置.ts')
      expect(触发配置源).toContain("import { peiZhi } from './index'")
      expect(触发配置源).toContain('return peiZhi.ttsEnabled === true')
      expect(调度器源).toContain('shiTTSQiYong')
    })
  })

  describe('空值与异常输入', () => {
    it('ttsEnabled 非布尔值时 gate 视作关闭', async () => {
      const { shiTTSQiYong } = await import('../../config/TTS触发配置')
      const 配置 = await import('../../config')
      const peiZhi = 配置.peiZhi as unknown as Record<string, unknown>
      const yuan = peiZhi.ttsEnabled
      try {
        peiZhi.ttsEnabled = 'true'
        expect(shiTTSQiYong()).toBe(false)
        peiZhi.ttsEnabled = null
        expect(shiTTSQiYong()).toBe(false)
      } finally {
        peiZhi.ttsEnabled = yuan
      }
    })
  })
})
