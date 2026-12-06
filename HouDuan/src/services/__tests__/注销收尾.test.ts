import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn() }))
const 删文件桩 = vi.hoisted(() => vi.fn(async () => undefined))
const 记录桩 = vi.hoisted(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }))
const 连接器 = vi.hoisted(() => ({ huoQuIo: vi.fn() }))

const 内存键 = vi.hoisted(() => new Map<string, string>())

function 转正则(模式: string): RegExp {
  const 转义 = 模式.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${转义}$`)
}

const 扫描 = vi.hoisted(() => vi.fn())
const 删除 = vi.hoisted(() => vi.fn())

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))
vi.mock('../媒体存储', () => ({ shanChuMeiTiWenJian: 删文件桩 }))
vi.mock('../../utils/debug日志', () => ({ debug日志: 记录桩 }))
vi.mock('../../socket/io', () => 连接器)
vi.mock('../../redis', () => ({ redis: { scan: 扫描, del: 删除 } }))

import { 执行注销收尾 } from '../注销收尾'
import { 用户键模式 } from '../../config/用户缓存键'

const 用户ID = '11111111-2222-4333-8444-555555555555'

beforeEach(() => {
  内存键.clear()
  数据库桩.query.mockReset()
  删文件桩.mockClear()
  记录桩.warn.mockClear()
  连接器.huoQuIo.mockReset()
  连接器.huoQuIo.mockReturnValue(null)
  扫描.mockReset()
  删除.mockReset()
  扫描.mockImplementation(async (游标: string, _命令: string, 模式: string, _数量键: string, 数量: string) => {
    const 命中 = [...内存键.keys()].filter((键) => 转正则(模式).test(键)).sort()
    const 起 = Number(游标)
    const 段 = 命中.slice(起, 起 + Number(数量))
    const 下一个 = 起 + Number(数量) < 命中.length ? String(起 + Number(数量)) : '0'
    return [下一个, 段]
  })
  删除.mockImplementation(async (...键们: string[]) => {
    let 个数 = 0
    for (const 键 of 键们) if (内存键.delete(键)) 个数 += 1
    return 个数
  })
})

describe('注销收尾清 Redis 用户键', () => {
  it('清单里每条模式都能命中并删掉对应用户键', async () => {
    const 模式们 = 用户键模式(用户ID)
    expect(模式们.length).toBeGreaterThanOrEqual(19)
    for (const 模式 of 模式们) {
      const 键 = 模式.replace('*', '样例')
      内存键.set(键, '1')
      const 结果 = await 执行注销收尾(用户ID, [])
      expect(内存键.has(键), `模式 ${模式} 没能命中 ${键}`).toBe(false)
      expect(结果.清理Redis键数).toBe(1)
    }
  })

  it('覆盖账号违规与等待表白两个曾经漏掉的键', async () => {
    内存键.set(`账号违规:${用户ID}`, '3')
    内存键.set(`deng_dai_biao_bai:${用户ID}:角色甲`, String(Date.now()))
    const 结果 = await 执行注销收尾(用户ID, [])
    expect(结果.清理Redis键数).toBe(2)
    expect(内存键.size).toBe(0)
  })

  it('SCAN 游标翻页：超过 200 个键也全部清掉', async () => {
    for (let 序 = 0; 序 < 450; 序 += 1) {
      内存键.set(`军师记录:${用户ID}:角色${序}`, String(序))
    }
    const 结果 = await 执行注销收尾(用户ID, [])
    expect(内存键.size).toBe(0)
    expect(结果.清理Redis键数).toBe(450)
    expect(扫描.mock.calls.length).toBeGreaterThan(2)
  })

  it('别的用户的键不受影响', async () => {
    内存键.set(`账号违规:${用户ID}`, '1')
    内存键.set('账号违规:另一个用户', '2')
    await 执行注销收尾(用户ID, [])
    expect(内存键.has('账号违规:另一个用户')).toBe(true)
  })
})

describe('注销收尾删媒体', () => {
  it('sha 组里仍有别的行引用时跳过删盘', async () => {
    数据库桩.query.mockResolvedValue({ rows: [{ '?column?': 1 }], rowCount: 1 })
    const 结果 = await 执行注销收尾(用户ID, ['a'.repeat(64)])
    expect(结果.删除媒体数).toBe(0)
    expect(删文件桩).not.toHaveBeenCalled()
  })

  it('无其他引用时按 sha 删盘', async () => {
    数据库桩.query.mockResolvedValue({ rows: [], rowCount: 0 })
    const sha = 'b'.repeat(64)
    const 结果 = await 执行注销收尾(用户ID, [sha, sha])
    expect(数据库桩.query.mock.calls[0][1]).toEqual([sha])
    expect(删文件桩).toHaveBeenCalledTimes(2)
    expect(结果.删除媒体数).toBe(2)
  })
})

describe('注销收尾各步互不拖累', () => {
  it('断开连接抛错不影响清 Redis 与删媒体', async () => {
    连接器.huoQuIo.mockReturnValue({
      in: () => ({ fetchSockets: async () => Promise.reject(new Error('socket 掉线')) }),
    })
    数据库桩.query.mockResolvedValue({ rows: [], rowCount: 0 })
    内存键.set(`账号违规:${用户ID}`, '1')
    const 结果 = await 执行注销收尾(用户ID, ['c'.repeat(64)])
    expect(结果.断开连接数).toBe(0)
    expect(结果.清理Redis键数).toBe(1)
    expect(结果.删除媒体数).toBe(1)
    expect(记录桩.warn).toHaveBeenCalled()
  })

  it('删媒体抛错不影响清 Redis', async () => {
    数据库桩.query.mockResolvedValue({ rows: [], rowCount: 0 })
    删文件桩.mockRejectedValueOnce(new Error('磁盘只读'))
    内存键.set(`账号违规:${用户ID}`, '1')
    const 结果 = await 执行注销收尾(用户ID, ['d'.repeat(64)])
    expect(结果.删除媒体数).toBe(0)
    expect(结果.清理Redis键数).toBe(1)
  })
})
