import { describe, expect, it, vi } from 'vitest'

describe('发送层人格约束', () => {
  it('短名为空时直接丢弃，不查库不落库', async () => {
    vi.resetModules()
    const 查库 = vi.fn()
    vi.doMock('../表情包选取', async (yuan) => {
      const shiJi = await yuan<typeof import('../表情包选取')>()
      return { ...shiJi }
    })
    const { 发送表情包消息 } = await import('../表情包选取')
    const 结果 = await 发送表情包消息('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '   ')
    expect(结果).toBeNull()
    expect(查库).not.toHaveBeenCalled()
  })

  it('短名查不到对应表情时本条丢弃，不做兜底替换', async () => {
    vi.resetModules()
    vi.doMock('../表情包选取', async (yuan) => {
      const shiJi = await yuan<typeof import('../表情包选取')>()
      return { ...shiJi }
    })
    const 解析 = vi.fn(async () => ({
      laiYuan: '未命中' as const,
      duanMing: '不存在的梗图',
      mingCheng: '',
      jieXiFangShi: '未命中' as const,
      shuoMing: '测试注入：图库与微信表情都没有',
      tiaoMu: null,
    }))
    vi.doMock('../表情包解析', async (yuan) => {
      const shiJi = await yuan<typeof import('../表情包解析')>()
      return { ...shiJi, 解析短名: 解析 }
    })
    const { 发送表情包消息 } = await import('../表情包选取')
    const 结果 = await 发送表情包消息('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '不存在的梗图')
    expect(解析, '必须真的按短名查过一次').toHaveBeenCalledWith('不存在的梗图')
    expect(结果).toBeNull()
  })
})
