import { describe, expect, it, vi } from 'vitest'

describe('发送层人格约束', () => {
  it('短名为空时直接丢弃，不查库不落库', async () => {
    vi.resetModules()
    const 查库 = vi.fn()
    vi.doMock('../表情包选取', async (yuan) => {
      const shiJi = await yuan<typeof import('../表情包选取')>()
      return { ...shiJi, 查找表情按短名: 查库 }
    })
    const { 发送表情包消息 } = await import('../表情包选取')
    const 结果 = await 发送表情包消息('u-1', 'j-1', '   ')
    expect(结果).toBeNull()
    expect(查库).not.toHaveBeenCalled()
  })

  it('短名查不到对应表情时本条丢弃，不做兜底替换', async () => {
    vi.resetModules()
    vi.doMock('../表情包选取', async (yuan) => {
      const shiJi = await yuan<typeof import('../表情包选取')>()
      return { ...shiJi, 查找表情按短名: vi.fn(async () => null) }
    })
    const { 发送表情包消息 } = await import('../表情包选取')
    const 结果 = await 发送表情包消息('u-1', 'j-1', '不存在的梗图')
    expect(结果).toBeNull()
  })
})
