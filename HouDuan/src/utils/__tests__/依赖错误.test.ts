import { describe, expect, it } from 'vitest'
import { CuoWuDaiMa } from '../../config/错误码注册表'
import {
  依赖不可用错误,
  依赖对应错误码,
  包装依赖调用,
  推断依赖来源,
  是否依赖可用性错误,
  是依赖不可用错误,
} from '../依赖错误'

describe('依赖错误归类', () => {
  it('把底层异常包装成带依赖名的错误并保留原始原因', async () => {
    const 原始 = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), {
      code: 'ECONNREFUSED',
    })
    const 错误 = await 包装依赖调用('postgres', () => Promise.reject(原始)).catch((e) => e)
    expect(是依赖不可用错误(错误)).toBe(true)
    expect((错误 as 依赖不可用错误).依赖).toBe('postgres')
    expect((错误 as 依赖不可用错误).原始错误).toBe(原始)
    expect((错误 as 依赖不可用错误).cause).toBe(原始)
  })

  it('已经是依赖错误时不重复包装', async () => {
    const 原错误 = new 依赖不可用错误('redis', new Error('NOAUTH'))
    const 错误 = await 包装依赖调用('postgres', () => Promise.reject(原错误)).catch((e) => e)
    expect(错误).toBe(原错误)
  })

  it('依赖名映射到各自的 503 错误码', () => {
    expect(依赖对应错误码('postgres')).toBe(CuoWuDaiMa.DEPENDENCY_POSTGRES_UNAVAILABLE)
    expect(依赖对应错误码('redis')).toBe(CuoWuDaiMa.DEPENDENCY_REDIS_UNAVAILABLE)
  })

  it('能从未包装的数据库错误里识别依赖来源', () => {
    expect(推断依赖来源(Object.assign(new Error('password authentication failed'), { code: '28P01' }))).toBe('postgres')
    expect(推断依赖来源(Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:6379'), { code: 'ECONNREFUSED' }))).toBe('redis')
    expect(推断依赖来源(Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), { code: 'ECONNREFUSED' }))).toBe('postgres')
    expect(推断依赖来源(Object.assign(new Error('NOAUTH Authentication required.'), { code: 'NOAUTH' }))).toBe('redis')
  })

  it('普通业务异常不会被误判为依赖故障', () => {
    expect(推断依赖来源(new Error('账号或密码错误'))).toBeNull()
    expect(推断依赖来源(null)).toBeNull()
    expect(推断依赖来源('ECONNREFUSED')).toBeNull()
  })

  it('表或列不存在属于语句缺陷，不当作依赖故障', () => {
    const 列不存在 = Object.assign(new Error('column "来源" does not exist'), {
      code: '42703',
      severity: 'ERROR',
    })
    const 表不存在 = Object.assign(new Error('relation "用户" does not exist'), {
      code: '42P01',
      severity: 'ERROR',
    })
    expect(推断依赖来源(列不存在)).toBeNull()
    expect(推断依赖来源(表不存在)).toBeNull()
    expect(是否依赖可用性错误(列不存在)).toBe(false)
    expect(是否依赖可用性错误(表不存在)).toBe(false)
  })

  it('语法错、约束冲突、语句超时都不代表连接不可用', () => {
    for (const 代码 of ['42601', '23505', '23503', '22P02', '57014', '40001']) {
      const 错误 = Object.assign(new Error(`失败 ${代码}`), { code: 代码, severity: 'ERROR' })
      expect(是否依赖可用性错误(错误)).toBe(false)
      expect(推断依赖来源(错误)).toBeNull()
    }
  })

  it('连接层故障才判定依赖不可用', () => {
    for (const 代码 of ['28P01', '3D000', '57P03', '53300', '08006', 'NOAUTH', 'ECONNREFUSED', 'ETIMEDOUT']) {
      expect(是否依赖可用性错误(Object.assign(new Error(`失败 ${代码}`), { code: 代码 }))).toBe(true)
    }
    expect(是否依赖可用性错误(new Error('Cannot use a pool after calling end on the pool'))).toBe(true)
    expect(是否依赖可用性错误(new Error('server closed the connection unexpectedly'))).toBe(true)
    expect(是否依赖可用性错误(new 依赖不可用错误('redis', new Error('x')))).toBe(true)
  })

  it('仅有 severity 字段不构成依赖故障证据', () => {
    expect(是否依赖可用性错误({ severity: 'ERROR', message: '任意业务错误' })).toBe(false)
  })

  it('文案里出现 postgres 字样不被当作连接故障', () => {
    expect(推断依赖来源(new Error('用户在 postgres 练习场答错了'))).toBeNull()
    expect(是否依赖可用性错误(new Error('用户在 postgres 练习场答错了'))).toBe(false)
  })
})
