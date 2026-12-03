import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { 设备表, 回放, 评, 帧毫秒, 入场毫秒 } from './过渡夹具仿真'
import {
  取覆盖表,
  取覆盖时刻,
  取覆盖斜率,
  取漂移容差,
  取播放速率,
  取追帧速率,
  取本帧决策,
  取样资格,
  校正可行,
  夹速率,
} from '@/components/页面过渡/过渡渲染'

const 慢盘毫秒 = 123
const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

describe('FP-11 落位门：一个批次令牌 + 一支旗', () => {
  it.each(设备表)('$名 全程无取消，相邻 seek 间隔 ≥1×实测落位', ({ 名, 比 }) => {
    const { 发, 取消, 最小间隔 } = 回放({ 名, 比, 入场毫秒, 退场毫秒: 0, 落位毫秒: 慢盘毫秒 })
    expect(取消, '上一次寻帧还在飞就重发，慢盘上等于永远落不了位').toBe(0)
    if (发 > 1) expect(最小间隔).toBeGreaterThanOrEqual(慢盘毫秒 - 1e-6)
  })

  it('落位门是运行时量：间隔取上一次 seeked 的实测耗时，不在源码里写死毫秒', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源, '落位耗时必须由 seeked 实测').toMatch(
      /落位耗时 = Math\.min\(落位上限毫秒, Math\.max\(0, performance\.now\(\) - 寻帧起点\)\)/,
    )
    expect(源, '寻帧必须让位于在飞的 seek').toContain('视频.seeking')
    expect(源).not.toMatch(/连帧间隔/)
    expect(源, '落位门的间隔不许写成常量毫秒').not.toMatch(
      /(落位耗时|上次定位)[^\n]*\b\d{2,3}\b(?!\s*\/)/,
    )
  })

  it('取样只认令牌 + 本批已落位：两个门缺一不可，第二个旗标不许参与', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源, '首帧已备 必须删干净').not.toContain('首帧已备')
    expect(源, '取样必须走 取样资格').toContain('取样资格(')
    expect(取样资格(4, 320, true, true, true), 'seek 在飞时不许取样').toBe(false)
    expect(取样资格(4, 320, false, false, true), '令牌不匹配不许取样').toBe(false)
    expect(取样资格(4, 320, false, true, false), '本批未落位不许取样').toBe(false)
    expect(取样资格(0, 320, false, true, true), 'readystate 不足不许取样').toBe(false)
    expect(取样资格(4, 0, false, true, true), '视频宽为 0 不许取样').toBe(false)
    expect(取样资格(4, 320, false, true, true)).toBe(true)
  })

  it('跨批：A 的落位不许给 B 开门（令牌比对）', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源, 'seeked 必须比对令牌').toMatch(/seeked[\s\S]{0,120}在飞令牌 !== 当前令牌\) return/)
    expect(源, '复位批次必须递增令牌').toMatch(/function 复位批次\(\): void \{[\s\S]{0,80}当前令牌 \+= 1/)
    for (const { 名, 比 } of 设备表) {
      const { 序 } = 回放({ 名, 比, 入场毫秒, 退场毫秒: 0, 落位毫秒: 慢盘毫秒 })
      const 首真 = 序.findIndex((x) => x.真帧 && x.进 > 0)
      expect(首真, `${名} 没有取到真实帧`).toBeGreaterThan(0)
      expect(Math.abs(序[首真].罩 - 序[首真 - 1].罩), `${名} 首批仍是上一批末帧`).toBeLessThanOrEqual(0.05)
    }
  })
})

describe('FP-11 容差与追帧：一个量纲（α）', () => {
  it('漂移容差 = 0.05 α 折成素材秒（读斜率），不夹出大于整片的值', () => {
    for (const 表 of [取覆盖表(1.6), 取覆盖表(0.46)]) {
      for (let 进 = 0.005; 进 <= 1; 进 += 0.005) {
        const 斜率 = 取覆盖斜率(进, 表)
        if (!(斜率 > 0)) continue
        expect(取漂移容差(进, 表), '容差必须折合 0.05 α').toBeCloseTo(0.05 * 斜率, 10)
      }
    }
    expect(校正可行(0.4, 3.85), '容差小于整片时允许校正').toBe(true)
    expect(校正可行(4.9, 3.85), '容差大于整片时放弃校正、按顺序播').toBe(false)
    expect(校正可行(0, 3.85)).toBe(false)
  })

  it('追帧容量：窗口 120ms 与 0.05 α/帧 一起封顶，最差斜率下也不越判据', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    const 窗 = 源.match(/const 追帧窗口毫秒 = ([\d.]+)/)
    expect(窗, '追帧窗口常量不见了').not.toBeNull()
    expect(Number(窗![1]), '追帧窗口被放宽，纯漂移项每帧追量会越过 0.021 素材秒').toBe(120)
    expect(源, '追帧窗口不许再导出（无外部消费者）').not.toMatch(/export const 追帧窗口毫秒/)
    expect((0.15 * 帧毫秒) / Number(窗![1]), '纯窗口单帧追量越过 0.021 素材秒').toBeLessThanOrEqual(0.021)
    for (const 比 of [1.6, 0.46, 4, 0.1]) {
      const 表 = 取覆盖表(比)
      for (let 进 = 0.005; 进 <= 1; 进 += 0.005) {
        const 率 = 取播放速率(进, 表)
        const 斜率 = 取覆盖斜率(进, 表)
        if (!(斜率 > 0)) continue
        for (const 差 of [-8, -1, -0.15, 0.02, 0.05, 0.1, 0.149, 1, 8]) {
          const 追 = 取追帧速率(率, 差, 斜率)
          const 单帧α = (Math.abs(追 - 率) / 斜率) * (帧毫秒 / 1000)
          expect(
            单帧α,
            `比=${比} 进=${进.toFixed(3)} 差=${差} 单帧 α 追量 ${单帧α.toFixed(4)} 越过 0.05`,
          ).toBeLessThanOrEqual(0.05 + 1e-9)
        }
      }
    }
  })

  it('每批至多一次校正：注入 300/500/800ms 停顿后仍无硬跳', () => {
    for (const { 名, 比 } of 设备表) {
      for (const 长 of [300, 500, 800]) {
        const { 序, 发 } = 回放({
          名,
          比,
          入场毫秒,
          退场毫秒: 0,
          落位毫秒: 5,
          停顿: [{ 起: 300, 长 }],
        })
        const 结 = 评(序, 名)
        expect(发, `${名} 停顿 ${长}ms 后重发了校正 seek`).toBeLessThanOrEqual(2)
        expect(结.平台.length, `${名} 停顿 ${长}ms 窗内出现冻帧平台`).toBe(0)
        const 首真 = 序.findIndex((x) => x.真帧 && x.进 > 0)
        const 段 = 序.slice(Math.max(0, 首真 - 1), 首真 + 3)
        let 落位步 = 0
        for (let i = 1; i < 段.length; i += 1) 落位步 = Math.max(落位步, Math.abs(段[i].罩 - 段[i - 1].罩))
        expect(落位步, `${名} 停顿 ${长}ms 落位那帧 Δα=${落位步.toFixed(4)} 越过 0.05`).toBeLessThanOrEqual(0.05)
      }
    }
  })

  it('速率能往下写：夹速率 两侧都被压进 [下限, 上限]', () => {
    for (const 值 of [1e9, 24, 16.1, 12, 8, 1, 0.2, 0, -5, Number.NaN]) {
      const 果 = 夹速率(值)
      expect(果).toBeLessThanOrEqual(16)
      expect(果).toBeGreaterThanOrEqual(0.2)
    }
    expect(夹速率(1e9)).toBeLessThan(夹速率(12) + 1e-9)
  })
  it('校正次数已用完仍落后：按顺序追帧抬速率，不 seek，单帧 Δα 不越 0.05', () => {
    const 比 = 1.6
    const 表 = 取覆盖表(比)
    const 进 = 0.5
    const 目标 = 取覆盖时刻(进, 表)
    const 斜率 = 取覆盖斜率(进, 表)
    const 速率 = 取播放速率(进, 表)
    const 决策 = 取本帧决策({
      进,
      目标秒: 目标,
      视频秒: 目标 - 0.3,
      就绪: 4,
      视频宽: 320,
      令牌匹配: true,
      本批已落位: true,
      正在寻帧: false,
      本批已校正: true,
      斜率,
      整片秒: 4,
      速率,
      落位毫秒: 120,
      上次定位: 0,
      现在: 5000,
      时刻: 表,
    })
    expect(决策.寻帧, '校正已用完就不许再 seek，硬跳会在慢盘上抖成一片').toBeUndefined()
    expect(决策.速率, '落后却不追帧，越大落越远，落位等于白做').toBeGreaterThan(速率)
    const 单帧α = (决策.速率 - 速率) * (帧毫秒 / 1000) / 斜率
    expect(单帧α, '追帧单帧 Δα 必须压在 0.05 以内').toBeLessThanOrEqual(0.05 + 1e-9)
    expect(取追帧速率(1, 0.3, 斜率), '追上后不许继续加速').toBeGreaterThan(1)
    expect(取追帧速率(1, 0, 斜率), '已对齐时序必须回落到 1').toBe(1)
  })

})
