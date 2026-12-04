import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const chaXunMock = vi.hoisted(() => vi.fn())

vi.mock('../../数据库', () => ({
  数据库: { query: (...c: unknown[]) => chaXunMock(...c) },
}))

import {
  写入主动关怀排期,
  取到期主动关怀排期,
  标记主动关怀排期,
  作废超期主动关怀排期,
} from '../主动关怀排期表'

beforeEach(() => chaXunMock.mockReset())
afterEach(() => vi.restoreAllMocks())

describe('主动关怀排期表', () => {
  it('排期写表：同一对用户角色只允许一条待发，靠部分唯一索引兜底', async () => {
    chaXunMock.mockResolvedValue({ rows: [{ ID: 'pai-1' }] })
    const shiKe = new Date(Date.now() + 3600 * 1000)
    const id = await 写入主动关怀排期({
      用户ID: 'u-1',
      角色ID: 'j-1',
      计划发送时间: shiKe,
      断点类型: 'jiaoSeWenJuWeiDa',
      静默毫秒: 26 * 3600 * 1000,
      时区: 'America/New_York',
      降级试探: true,
    })
    expect(id).toBe('pai-1')
    const [yuJu, canShu] = chaXunMock.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain('INSERT INTO "主动关怀排期"')
    expect(yuJu).toContain(`ON CONFLICT ("用户ID", "角色ID") WHERE "状态" = '待发' DO NOTHING`)
    expect(canShu[0]).toBe('u-1')
    expect(canShu[1]).toBe('j-1')
    expect(canShu[2]).toBe(shiKe.toISOString())
    expect(canShu[3]).toBe('jiaoSeWenJuWeiDa')
    expect(canShu[4]).toBe(26 * 3600 * 1000)
    expect(canShu[5]).toBe('America/New_York')
    expect(canShu[6]).toBe(true)
    expect(canShu[7]).toBe('主动关怀')
  })

  it('已有待发排期时唯一索引冲突返回 null，不抛', async () => {
    chaXunMock.mockResolvedValue({ rows: [] })
    const id = await 写入主动关怀排期({
      用户ID: 'u-1',
      角色ID: 'j-1',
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
      用户ID: 'u-1',
      角色ID: 'j-1',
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
          用户ID: 'u-1',
          角色ID: 'j-1',
          计划发送时间: shiKe.toISOString(),
          状态: '待发',
          断点类型: 'wanJiaQingXuJu',
          静默毫秒: '93600000',
          时区: 'Asia/Tokyo',
          降级试探: false,
          尝试次数: 0,
        },
        { ID: '', 用户ID: 'u-2', 角色ID: 'j-2' },
      ],
    })
    const now = new Date('2026-12-03T10:30:00Z')
    const 到期 = await 取到期主动关怀排期(now, 5)
    expect(到期).toHaveLength(1)
    expect(到期[0]).toMatchObject({
      id: 'pai-1',
      用户ID: 'u-1',
      角色ID: 'j-1',
      状态: '待发',
      断点类型: 'wanJiaQingXuJu',
      静默毫秒: 93600000,
      时区: 'Asia/Tokyo',
      降级试探: false,
    })
    expect(到期[0].计划发送时间.getTime()).toBe(shiKe.getTime())
    const [yuJu, canShu] = chaXunMock.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain(`"状态" = '待发' AND "计划发送时间" <= $1`)
    expect(canShu).toEqual([now.toISOString(), 5])
  })

  it('非法状态与非法断点回落成已放弃 / wu，不把脏数据当排期', async () => {
    chaXunMock.mockResolvedValue({
      rows: [{ ID: 'pai-2', 用户ID: 'u-1', 角色ID: 'j-1', 计划发送时间: new Date().toISOString(), 状态: '什么鬼', 断点类型: '瞎写' }],
    })
    const 到期 = await 取到期主动关怀排期(new Date())
    expect(到期[0].状态).toBe('已放弃')
    expect(到期[0].断点类型).toBe('wu')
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
