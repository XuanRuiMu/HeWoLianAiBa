import { beforeEach, describe, expect, it, vi } from 'vitest'

const 按ID查用户 = vi.hoisted(() => vi.fn())
const 告警 = vi.hoisted(() => vi.fn())

vi.mock('@ranshaozhiyun/zhanghao', () => ({ 按ID查用户 }))
vi.mock('../debug日志', () => ({ debug日志: { warn: 告警, error: vi.fn(), info: vi.fn() } }))

import { zhangHaoCunZai } from '../账号存在性'

beforeEach(() => {
  按ID查用户.mockReset()
  告警.mockReset()
})

describe('账号存在性', () => {
  it('查不到用户时判定为不存在', async () => {
    按ID查用户.mockResolvedValue(null)
    await expect(zhangHaoCunZai('0068231c-fdfe-40f1-a465-7b5d994bf3be')).resolves.toBe(false)
  })

  it('查到用户时判定为存在', async () => {
    按ID查用户.mockResolvedValue({ id: 'abc' })
    await expect(zhangHaoCunZai('abc')).resolves.toBe(true)
  })

  it('查询异常时降级放行并留日志', async () => {
    按ID查用户.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:5432'))
    await expect(zhangHaoCunZai('abc')).resolves.toBe(true)
    expect(告警).toHaveBeenCalledTimes(1)
  })
})
