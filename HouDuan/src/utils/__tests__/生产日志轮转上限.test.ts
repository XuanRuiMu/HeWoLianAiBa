import { describe, expect, it } from 'vitest'
import { gouJianShengChanTargets } from '../日志引擎'

type ShengChanXuanXiang = {
  file: string
  frequency: string
  size: string
  mkdir: boolean
  limit: { count: number }
}

function jieXiRongLiang(zhi: string): number {
  const piPei = /^([\d.]+)([kmgb]?)$/.exec(zhi)
  if (!piPei) throw new Error(`无法解析容量：${zhi}`)
  const beiShuBiao: Record<string, number> = { k: 1024, m: 1024 ** 2, g: 1024 ** 3, b: 1, '': 1024 ** 2 }
  return Number(piPei[1]) * beiShuBiao[piPei[2]]
}

describe('生产日志轮转上限', () => {
  const targets = gouJianShengChanTargets('C:/logs/debug.log')
  const xuanXiang = targets[0].options as ShengChanXuanXiang

  it('生产只挂一个 pino-roll 目标，按天与体积双条件轮转', () => {
    expect(targets).toHaveLength(1)
    expect(targets[0].target).toContain('pino-roll')
    expect(targets[0].level).toBe('trace')
    expect(xuanXiang.file).toBe('C:/logs/debug.log')
    expect(xuanXiang.frequency).toBe('daily')
    expect(xuanXiang.mkdir).toBe(true)
  })

  it('单文件 100MB，历史保留 5 个', () => {
    expect(jieXiRongLiang(xuanXiang.size)).toBe(100 * 1024 * 1024)
    expect(xuanXiang.limit.count).toBe(5)
  })

  it('最坏磁盘占用为活动文件加 5 个历史文件，合计 600MB', () => {
    expect((xuanXiang.limit.count + 1) * jieXiRongLiang(xuanXiang.size)).toBe(600 * 1024 * 1024)
  })
})
