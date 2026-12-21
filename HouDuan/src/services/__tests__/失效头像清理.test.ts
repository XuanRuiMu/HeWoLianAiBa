import { describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({
  query: vi.fn(async (..._canShu: unknown[]) => ({ rows: [{ ID: '11111111-1111-4111-8111-111111111111' }], rowCount: 1 })),
}))
vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))

import { 清理失效头像 } from '../媒体巡检'

describe('失效头像清理', () => {
  it('只清「引用存在但媒体行已丢」的头像，并返回条数', async () => {
    const tiao = await 清理失效头像()
    expect(tiao).toBe(1)
    const yuJu = String(数据库桩.query.mock.calls[0][0])
    expect(yuJu).toContain('UPDATE "用户"')
    expect(yuJu).toContain(`"头像" LIKE '/api/媒体/%'`)
    expect(yuJu).toContain('NOT EXISTS')
    expect(yuJu).toContain('FROM "媒体文件"')
    expect(yuJu).toContain('"头像" = NULL')
  })

  it('数据库报错时不抛，返回 0', async () => {
    数据库桩.query.mockRejectedValueOnce(new Error('boom'))
    expect(await 清理失效头像()).toBe(0)
  })
})
