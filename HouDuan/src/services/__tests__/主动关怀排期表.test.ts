import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const chaXunMock = vi.hoisted(() => vi.fn())

vi.mock('../../数据库', () => ({
  数据库: { query: (...c: unknown[]) => chaXunMock(...c) },
}))

import {
  写入主动关怀排期,
  取到期主动关怀排期,
  标记主动关怀排期,
  延后主动关怀排期,
  作废超期主动关怀排期,
} from '../主动关怀排期表'

beforeEach(() => chaXunMock.mockReset())
afterEach(() => vi.restoreAllMocks())

describe('主动关怀排期表', () => {
  it('排期写表：同一对用户角色只允许一条待发，靠部分唯一索引兜底', async () => {
    chaXunMock.mockResolvedValue({ rows: [{ ID: 'pai-1' }] })
    const shiKe = new Date(Date.now() + 3600 * 1000)
    const id = await 写入主动关怀排期({
      用户ID: '11111111-1111-4111-8111-111111111111',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      计划发送时间: shiKe,
      断点类型: 'wu',
      静默毫秒: 26 * 3600 * 1000,
      时区: 'America/New_York',
      降级试探: true,
    })
    expect(id).toBe('pai-1')
    const [yuJu, canShu] = chaXunMock.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain('INSERT INTO "主动关怀排期"')
    expect(yuJu).toContain(`ON CONFLICT ("用户ID", "角色ID") WHERE "状态" = '待发' DO NOTHING`)
    expect(canShu[0]).toBe('11111111-1111-4111-8111-111111111111')
    expect(canShu[1]).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
    expect(canShu[2]).toBe(shiKe.toISOString())
    expect(canShu[3]).toBe('wu')
    expect(canShu[4]).toBe(26 * 3600 * 1000)
    expect(canShu[5]).toBe('America/New_York')
    expect(canShu[6]).toBe(true)
    expect(canShu[7]).toBe('主动关怀')
  })

  it('已有待发排期时唯一索引冲突返回 null，不抛', async () => {
    chaXunMock.mockResolvedValue({ rows: [] })
    const id = await 写入主动关怀排期({
      用户ID: '11111111-1111-4111-8111-111111111111',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      计划发送时间: new Date(),
      断点类型: 'wu',
      静默毫秒: 20 * 3600 * 1000,
      时区: 'Asia/Shanghai',
    })
    expect(id).toBeNull()
  })

  it('写入异常时返回 null，不把巡检带崩', async () => {
    chaXunMock.mockResolvedValue(undefined)
    const id = await 写入主动关怀排期({
      用户ID: '11111111-1111-4111-8111-111111111111',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      计划发送时间: new Date(),
      断点类型: 'wu',
      静默毫秒: 20 * 3600 * 1000,
      时区: 'Asia/Shanghai',
    })
    expect(id).toBeNull()
  })

  it('巡检读库：只取到点的待发行，字段映射完整', async () => {
    const shiKe = new Date('2026-12-03T10:00:00Z')
    chaXunMock.mockResolvedValue({
      rows: [
        {
          ID: 'pai-1',
          用户ID: '11111111-1111-4111-8111-111111111111',
          角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          计划发送时间: shiKe.toISOString(),
          状态: '待发',
          断点类型: 'wu',
          静默毫秒: '93600000',
          时区: 'Asia/Tokyo',
          降级试探: false,
          尝试次数: 0,
        },
        { ID: '', 用户ID: '22222222-2222-4222-8222-222222222222', 角色ID: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' },
      ],
    })
    const now = new Date('2026-12-03T10:30:00Z')
    const 到期 = await 取到期主动关怀排期(now, 5)
    expect(到期).toHaveLength(1)
    expect(到期[0]).toMatchObject({
      id: 'pai-1',
      用户ID: '11111111-1111-4111-8111-111111111111',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      状态: '待发',
      断点类型: 'wu',
      静默毫秒: 93600000,
      时区: 'Asia/Tokyo',
      降级试探: false,
    })
    expect(到期[0].计划发送时间.getTime()).toBe(shiKe.getTime())
    const [yuJu, canShu] = chaXunMock.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain(`"状态" = '待发' AND "计划发送时间" <= $1`)
    expect(canShu).toEqual([now.toISOString(), 5])
  })

  it('非法状态回落成已放弃；断点类型死列按原值透传，不再做白名单判定', async () => {
    chaXunMock.mockResolvedValue({
      rows: [{ ID: 'pai-2', 用户ID: '11111111-1111-4111-8111-111111111111', 角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 计划发送时间: new Date().toISOString(), 状态: '什么鬼', 断点类型: '瞎写' }],
    })
    const 到期 = await 取到期主动关怀排期(new Date())
    expect(到期[0].状态).toBe('已放弃')
    expect(到期[0].断点类型).toBe('瞎写')
  })

  it('标记状态时累加尝试次数并写完成时间', async () => {
    chaXunMock.mockResolvedValue({ rowCount: 1 })
    await 标记主动关怀排期('已发', 'pai-1')
    const [yuJu, canShu] = chaXunMock.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain('UPDATE "主动关怀排期"')
    expect(yuJu).toContain('"尝试次数" = "尝试次数" + 1')
    expect(yuJu).toContain('"完成时间" = NOW()')
    expect(canShu).toEqual(['pai-1', '已发', null])
  })

  it('延后重试：把待发行的计划时间推后并累加尝试次数，延后次数用尽返回 false', async () => {
    chaXunMock.mockResolvedValue({ rowCount: 1 })
    const xiaCi = new Date('2026-12-03T12:00:00Z')
    expect(await 延后主动关怀排期('pai-1', xiaCi, '单发闸门已被占用')).toBe(true)
    const [yuJu, canShu] = chaXunMock.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain('UPDATE "主动关怀排期"')
    expect(yuJu).toContain('"计划发送时间" = $2')
    expect(yuJu).toContain(`"状态" = '待发' AND "尝试次数" < $4`)
    expect(canShu[0]).toBe('pai-1')
    expect(canShu[1]).toBe(xiaCi.toISOString())
    expect(canShu[3]).toBe(2)
    chaXunMock.mockResolvedValue({ rowCount: 0 })
    expect(await 延后主动关怀排期('pai-1', xiaCi, '单发闸门已被占用')).toBe(false)
  })

  it('作废超期待发：只动 48 小时前就该发而没发的行', async () => {
    chaXunMock.mockResolvedValue({ rowCount: 2 })
    const now = new Date('2026-12-03T10:00:00Z')
    const shu = await 作废超期主动关怀排期(now)
    expect(shu).toBe(2)
    const [yuJu, canShu] = chaXunMock.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain(`WHERE "状态" = '待发' AND "计划发送时间" < $1`)
    expect(canShu[0]).toBe(new Date(now.getTime() - 48 * 3600 * 1000).toISOString())
  })
})
