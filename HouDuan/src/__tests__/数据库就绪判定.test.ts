import { beforeEach, describe, expect, it, vi } from 'vitest'

const { 当前查询, 收到语句 } = vi.hoisted(() => ({
  当前查询: { fn: null as null | (() => Promise<unknown>) },
  收到语句: [] as unknown[][],
}))

vi.mock('pg', () => {
  class 假池 {
    query(...canShu: unknown[]): Promise<unknown> {
      收到语句.push(canShu)
      return 当前查询.fn!()
    }
    connect(...canShu: unknown[]): Promise<unknown> {
      收到语句.push(canShu)
      return 当前查询.fn!()
    }
    on(): void {}
  }
  return { Pool: 假池 }
})

vi.mock('../config', () => ({
  peiZhi: {
    shuJuKuLianJie: 'postgresql://lianaiba@127.0.0.1:5432/lianaiba',
    shuJuKuLianChi: {
      zuiDa: 4,
      lianJieChaoShiHaoMiao: 1000,
      kongXianChaoShiHaoMiao: 1000,
      yuJuChaoShiHaoMiao: 1000,
    },
    shuJuKuJiuXu: { shiBaiCiShu: 3, shiBaiChuangKouHaoMiao: 180000 },
  },
}))

vi.mock('../utils/debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  qingLiNeiBuCuoWu: (cuoWu: unknown) => ({ ming_cheng: 'E', cuo_wu: String(cuoWu) }),
}))

import { 数据库, tanCeShuJuKuJiuXu } from '../数据库'
import { biaoJiYiJiuXu, biaoJiWeiJiuXu, shiFouJiuXu, 重置就绪状态 } from '../utils/依赖就绪'
import { debug日志 } from '../utils/debug日志'

function 造错误(文案: string, 代码?: string): Error {
  const 错误 = new Error(文案)
  if (代码) (错误 as Error & { code?: string }).code = 代码
  return 错误
}

function 错误类型(): string[] {
  return vi.mocked(debug日志.error).mock.calls.map(([leiXing]) => String(leiXing))
}

beforeEach(() => {
  收到语句.length = 0
  重置就绪状态()
  biaoJiYiJiuXu('postgres')
  vi.mocked(debug日志.info).mockReset()
  vi.mocked(debug日志.warn).mockReset()
  vi.mocked(debug日志.error).mockReset()
})

describe('数据库连接就绪判定', () => {
  it('查询成功时把集合同步标记为就绪', async () => {
    当前查询.fn = async () => ({ rows: [{ ok: 1 }] })
    await 数据库.query('SELECT 1')
    expect(shiFouJiuXu('postgres')).toBe(true)
  })

  it('列不存在只记语句失败，不把整个数据库判定为不可用', async () => {
    当前查询.fn = async () => {
      throw 造错误('column "来源" does not exist', '42703')
    }
    await expect(数据库.query('SELECT "来源"')).rejects.toThrow('来源')
    expect(shiFouJiuXu('postgres')).toBe(true)
    expect(错误类型()).toContain('数据库查询')
    expect(错误类型()).not.toContain('数据库连接池')
  })

  it('表不存在同样不触发未就绪', async () => {
    当前查询.fn = async () => {
      throw 造错误('relation "用户" does not exist', '42P01')
    }
    await expect(数据库.query('SELECT 1 FROM "用户"')).rejects.toThrow()
    expect(shiFouJiuXu('postgres')).toBe(true)
  })

  it('单次连接被拒绝只记计数，不把数据库判定为不可用', async () => {
    当前查询.fn = async () => {
      throw 造错误('connect ECONNREFUSED 127.0.0.1:5432', 'ECONNREFUSED')
    }
    await expect(数据库.query('SELECT 1')).rejects.toThrow()
    expect(shiFouJiuXu('postgres')).toBe(true)
    expect(错误类型()).toContain('数据库连接池')
  })

  it('连续三次连接被拒绝才把数据库标记为不可用', async () => {
    当前查询.fn = async () => {
      throw 造错误('connect ECONNREFUSED 127.0.0.1:5432', 'ECONNREFUSED')
    }
    for (let i = 0; i < 3; i += 1) {
      await expect(数据库.query('SELECT 1')).rejects.toThrow()
    }
    expect(shiFouJiuXu('postgres')).toBe(false)
    expect(错误类型()).toContain('数据库连接池')
  })

  it('连接池空闲错误按同样口径累计，单次不翻转', () => {
    biaoJiWeiJiuXu('postgres', new Error('Connection terminated due to connection timeout'))
    expect(shiFouJiuXu('postgres')).toBe(true)
  })

  it('连续三次认证失败才标记不可用', async () => {
    当前查询.fn = async () => {
      throw 造错误('password authentication failed for user "lianaiba"', '28P01')
    }
    for (let i = 0; i < 3; i += 1) {
      await expect(数据库.query('SELECT 1')).rejects.toThrow()
    }
    expect(shiFouJiuXu('postgres')).toBe(false)
  })

  it('一次语句缺陷之后成功查询仍把就绪置回', async () => {
    当前查询.fn = async () => {
      throw 造错误('column "来源" does not exist', '42703')
    }
    await expect(数据库.query('SELECT "来源"')).rejects.toThrow()
    当前查询.fn = async () => ({ rows: [{ ok: 1 }] })
    await 数据库.query('SELECT 1')
    expect(shiFouJiuXu('postgres')).toBe(true)
  })

  it('探测用与业务表无关的语句，不依赖任何业务列', async () => {
    当前查询.fn = async () => ({ rows: [{ ok: 1 }] })
    expect(await tanCeShuJuKuJiuXu()).toBe(true)
    expect(收到语句[0][0]).toBe('SELECT 1')
  })

  it('探测连续三次失败才把数据库标记为不可用', async () => {
    当前查询.fn = async () => {
      throw 造错误('connect ETIMEDOUT 127.0.0.1:5432', 'ETIMEDOUT')
    }
    expect(await tanCeShuJuKuJiuXu()).toBe(false)
    expect(shiFouJiuXu('postgres')).toBe(true)
    await tanCeShuJuKuJiuXu()
    expect(await tanCeShuJuKuJiuXu()).toBe(false)
    expect(shiFouJiuXu('postgres')).toBe(false)
  })
})
