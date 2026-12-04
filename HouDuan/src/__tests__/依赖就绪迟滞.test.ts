import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../config', () => ({
  peiZhi: { shuJuKuJiuXu: { shiBaiCiShu: 3, shiBaiChuangKouHaoMiao: 180000 } },
}))

vi.mock('../utils/debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  qingLiNeiBuCuoWu: (cuoWu: unknown) => ({ ming_cheng: 'E', cuo_wu: String(cuoWu) }),
}))

import { biaoJiWeiJiuXu, biaoJiYiJiuXu, shiFouJiuXu, 重置就绪状态 } from '../utils/依赖就绪'
import { debug日志 } from '../utils/debug日志'

function 翻转日志(方向?: string): Array<Record<string, unknown>> {
  return vi
    .mocked(debug日志.warn)
    .mock.calls.filter(([leiXing, xiaoXi]) => leiXing === '依赖状态' && xiaoXi === '就绪状态翻转')
    .map(([, , xiangQing]) => ((xiangQing ?? {}) as { xiang_qing?: Record<string, unknown> }).xiang_qing ?? {})
    .filter((xiangQing) => 方向 === undefined || xiangQing.方向 === 方向)
}

function 翻转次数(方向: string): number {
  return 翻转日志(方向).length
}

function 计数日志(): Array<Record<string, unknown>> {
  return vi
    .mocked(debug日志.warn)
    .mock.calls.filter(([leiXing, xiaoXi]) => leiXing === '依赖状态' && String(xiaoXi).startsWith('依赖失败计数未达阈值'))
    .map(([, , xiangQing]) => ((xiangQing ?? {}) as { xiang_qing?: Record<string, unknown> }).xiang_qing ?? {})
}

beforeEach(() => {
  重置就绪状态()
  vi.mocked(debug日志.warn).mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('就绪迟滞：单次失败不翻转', () => {
  it('首次探测成功立即就绪，不需要累计三次', () => {
    biaoJiYiJiuXu('postgres')
    expect(shiFouJiuXu('postgres')).toBe(true)
  })

  it('一次失败只记计数，不翻转', () => {
    biaoJiYiJiuXu('postgres')
    biaoJiWeiJiuXu('postgres', new Error('Connection terminated due to connection timeout'))
    expect(shiFouJiuXu('postgres')).toBe(true)
    expect(翻转次数('转为未就绪')).toBe(0)
    expect(计数日志().some((x) => x.连续次数 === 1)).toBe(true)
  })

  it('两次失败仍不翻转', () => {
    biaoJiYiJiuXu('postgres')
    biaoJiWeiJiuXu('postgres', new Error('e1'))
    biaoJiWeiJiuXu('postgres', new Error('e2'))
    expect(shiFouJiuXu('postgres')).toBe(true)
  })
})

describe('就绪迟滞：连续三次失败才翻转', () => {
  it('第三次失败把组件判为未就绪并留翻转日志', () => {
    biaoJiYiJiuXu('postgres')
    biaoJiWeiJiuXu('postgres', new Error('e1'))
    biaoJiWeiJiuXu('postgres', new Error('e2'))
    biaoJiWeiJiuXu('postgres', new Error('连接被拒绝'))
    expect(shiFouJiuXu('postgres')).toBe(false)
    expect(翻转次数('转为未就绪')).toBe(1)
    const [nei] = 翻转日志('转为未就绪')
    expect(nei.组件).toBe('postgres')
    expect(nei.连续次数).toBe(3)
    expect(String(nei.原因)).toContain('连接被拒绝')
  })

  it('中间成功一次会清零失败计数，需重新累计三次', () => {
    biaoJiYiJiuXu('postgres')
    biaoJiWeiJiuXu('postgres', new Error('e1'))
    biaoJiWeiJiuXu('postgres', new Error('e2'))
    biaoJiYiJiuXu('postgres')
    biaoJiWeiJiuXu('postgres', new Error('e3'))
    biaoJiWeiJiuXu('postgres', new Error('e4'))
    expect(shiFouJiuXu('postgres')).toBe(true)
    biaoJiWeiJiuXu('postgres', new Error('e5'))
    expect(shiFouJiuXu('postgres')).toBe(false)
  })

  it('超出时间窗的失败不累计为连续失败', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-05T00:00:00Z'))
    biaoJiYiJiuXu('postgres')
    biaoJiWeiJiuXu('postgres', new Error('e1'))
    vi.setSystemTime(new Date('2026-12-05T00:03:01Z'))
    biaoJiWeiJiuXu('postgres', new Error('e2'))
    vi.setSystemTime(new Date('2026-12-05T00:03:02Z'))
    biaoJiWeiJiuXu('postgres', new Error('e3'))
    expect(shiFouJiuXu('postgres')).toBe(true)
    biaoJiWeiJiuXu('postgres', new Error('e4'))
    expect(shiFouJiuXu('postgres')).toBe(false)
  })

  it('30 秒节拍的持续故障在 1 分钟内必翻转（覆盖真实探活节拍）', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-05T00:00:00Z'))
    biaoJiYiJiuXu('postgres')
    for (let i = 1; i <= 3; i += 1) {
      vi.setSystemTime(new Date(Date.UTC(2026, 11, 5, 0, 0, i * 30)))
      biaoJiWeiJiuXu('postgres', new Error(`e${i}`))
    }
    expect(shiFouJiuXu('postgres')).toBe(false)
  })

  it('30 秒节拍下连续三次成功也恢复（成功计数不设时间窗）', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-05T00:00:00Z'))
    biaoJiYiJiuXu('postgres')
    for (let i = 1; i <= 3; i += 1) {
      vi.setSystemTime(new Date(Date.UTC(2026, 11, 5, 0, 0, i * 30)))
      biaoJiWeiJiuXu('postgres', new Error(`e${i}`))
    }
    expect(shiFouJiuXu('postgres')).toBe(false)
    for (let i = 4; i <= 6; i += 1) {
      vi.setSystemTime(new Date(Date.UTC(2026, 11, 5, 0, 0, i * 30)))
      biaoJiYiJiuXu('postgres')
    }
    expect(shiFouJiuXu('postgres')).toBe(true)
  })
})

describe('就绪迟滞：恢复路径', () => {
  function 翻转后() {
    biaoJiYiJiuXu('postgres')
    vi.mocked(debug日志.warn).mockReset()
    biaoJiWeiJiuXu('postgres', new Error('e1'))
    biaoJiWeiJiuXu('postgres', new Error('e2'))
    biaoJiWeiJiuXu('postgres', new Error('e3'))
    expect(shiFouJiuXu('postgres')).toBe(false)
  }

  it('翻转后两次成功不恢复', () => {
    翻转后()
    biaoJiYiJiuXu('postgres')
    biaoJiYiJiuXu('postgres')
    expect(shiFouJiuXu('postgres')).toBe(false)
  })

  it('翻转后连续三次成功恢复，并留恢复日志', () => {
    翻转后()
    biaoJiYiJiuXu('postgres')
    biaoJiYiJiuXu('postgres')
    biaoJiYiJiuXu('postgres')
    expect(shiFouJiuXu('postgres')).toBe(true)
    expect(翻转次数('恢复就绪')).toBe(1)
  })

  it('恢复计数被失败打断要重新累计', () => {
    翻转后()
    biaoJiYiJiuXu('postgres')
    biaoJiYiJiuXu('postgres')
    biaoJiWeiJiuXu('postgres', new Error('e4'))
    biaoJiYiJiuXu('postgres')
    biaoJiYiJiuXu('postgres')
    expect(shiFouJiuXu('postgres')).toBe(false)
    biaoJiYiJiuXu('postgres')
    expect(shiFouJiuXu('postgres')).toBe(true)
  })
})

describe('就绪迟滞：组件互不影响', () => {
  it('redis 翻转不影响 postgres', () => {
    biaoJiYiJiuXu('postgres')
    biaoJiYiJiuXu('redis')
    biaoJiWeiJiuXu('redis', new Error('r1'))
    biaoJiWeiJiuXu('redis', new Error('r2'))
    biaoJiWeiJiuXu('redis', new Error('r3'))
    expect(shiFouJiuXu('redis')).toBe(false)
    expect(shiFouJiuXu('postgres')).toBe(true)
  })
})
