import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { 设备表, 回放, 帧毫秒, 入场毫秒, 退场毫秒 } from './过渡夹具仿真'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')
const 快盘毫秒 = 5

describe('FP-15 退场 420ms：逐帧淡出上限与关层 α 归零', () => {
  it.each(设备表)('$名 退场逐帧 Δα ≤ 帧毫秒/420，末帧 α ≤0.02', ({ 名, 比 }) => {
    const { 序 } = 回放({ 名, 比, 入场毫秒, 退场毫秒, 落位毫秒: 快盘毫秒 })
    const 退 = 序.filter((x) => x.退场中)
    expect(退.length, '退场帧太少，判据不成立').toBeGreaterThanOrEqual(24)
    const 窗帧 = 退场毫秒 / 帧毫秒
    const 上界 = 1 / (窗帧 - 1)
    let 最大步 = 0
    for (let i = 1; i < 退.length; i += 1) 最大步 = Math.max(最大步, Math.abs(退[i].罩 - 退[i - 1].罩))
    expect(最大步, `${名} 退场单帧 Δα=${最大步.toFixed(4)} 越过 420ms 固定时长的淡出上界`).toBeLessThanOrEqual(
      上界,
    )
    expect(退[退.length - 1].罩, `${名} 退场末帧 α 没归零，关层会整屏墨直切`).toBeLessThanOrEqual(0.02)
  })

  it('关层前以 退场进度=1 补画一帧，不靠 540ms 定时器直切', () => {
    const 源 = 读源('components/页面过渡载入.vue')
    expect(源, '关层没有补画 α=0').toContain('旧.jieDuan === \'tuiChang\'')
    expect(源, '补画没有走 退场进度=1').toContain('ranran.画(进, 1,')
    expect(源, '补画必须在 canvas 还挂着时跑，flush: pre 早于 v-if 摘除').toContain("{ flush: 'pre' }")
  })

  it('退场不再由 420+120 的旧定时器从旧起点硬关层，锚点后移会重排', () => {
    const 源 = 读源('router/预取.ts')
    expect(源).toContain('anPaiTuiChangGuanBi')
    expect(源).toContain('shouHuiTuiChangQiDian')
    expect(源, '自关定时器没跟着新锚点重排').toContain('起点 + GuoDuTuiChangHaoMiao + GuoDuTuiChangShouWeiHaoMiao')
    expect(源, '锚点重设后必须重排定时器').toMatch(/shouHuiTuiChangQiDian[\s\S]{0,400}anPaiTuiChangGuanBi/)
  })
})
