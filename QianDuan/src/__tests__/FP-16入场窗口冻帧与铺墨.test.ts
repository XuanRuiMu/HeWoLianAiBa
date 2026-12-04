import { describe, expect, it } from 'vitest'
import { 设备表, 回放, 评 } from './过渡夹具仿真'

const 快盘毫秒 = 5
const 慢就绪 = 4000
const 六档落位 = [5, 41, 123, 250, 369]

describe('FP-16 入场窗口内的冻帧与铺墨判据（进∈[0.05,0.9)，素材按自身节奏走完）', () => {
  it.each(设备表)('$名 窗口内不许出现 ≥2 帧平台，且不许出现整屏均匀色块帧', ({ 名, 比 }) => {
    for (const 落位毫秒 of 六档落位) {
      const { 序 } = 回放({ 名, 比, 页面就绪: 慢就绪, 落位毫秒, 总帧: 500 })
      const 结 = 评(序, 名)
      expect(结.窗内帧数, `${名} 落位 ${落位毫秒}ms 窗口内采样点太少`).toBeGreaterThanOrEqual(17)
      expect(
        结.平台.length,
        `${名} 落位 ${落位毫秒}ms 有 ${结.平台.length} 处冻帧平台：${JSON.stringify(结.平台.slice(0, 3))}`,
      ).toBe(0)
      expect(
        结.均匀.length,
        `${名} 落位 ${落位毫秒}ms 有 ${结.均匀.length} 帧整屏均匀铺墨：${JSON.stringify(结.均匀.slice(0, 3))}`,
      ).toBe(0)
    }
  })

  it.each(设备表)('$名 入场覆盖单调不减且首末都有可见变化', ({ 名, 比 }) => {
    const { 序 } = 回放({ 名, 比, 页面就绪: 慢就绪, 落位毫秒: 快盘毫秒, 总帧: 500 })
    expect(评(序, 名).窗内帧数).toBeGreaterThanOrEqual(17)
    let 上一 = -1
    for (const 帧 of 序.filter((x) => !x.退场中 && x.进 >= 0.05 && x.进 < 0.9)) {
      expect(帧.罩, `${名} 进=${帧.进.toFixed(4)} 处覆盖回落`).toBeGreaterThanOrEqual(上一 - 1e-6)
      上一 = 帧.罩
    }
    expect(上一).toBeGreaterThan(0.6)
  })
})

describe('FP-16 就绪极快（缓存命中）：不铺满墨、也不闪', () => {
  it.each(设备表)('$名 就绪 0/1/5ms 三档：进场几乎不着墨、无均匀块、无平台、真退场', ({ 名, 比 }) => {
    for (const 页面就绪 of [0, 1, 5]) {
      const { 序 } = 回放({ 名, 比, 页面就绪, 落位毫秒: 快盘毫秒 })
      const 结 = 评(序, 名)
      expect(结.均匀.length, `${名} 就绪 ${页面就绪}ms 出现均匀块`).toBe(0)
      expect(结.平台.length, `${名} 就绪 ${页面就绪}ms 出现平台`).toBe(0)
      expect(结.Δα最大, `${名} 就绪 ${页面就绪}ms 单帧跳变`).toBeLessThanOrEqual(0.05)
      expect(序.some((x) => x.退场中), `${名} 极快就绪也要真退场一次`).toBe(true)
      const 进最大 = 序.reduce((m, x) => Math.max(m, x.进), 0)
      expect(进最大, `${名} 就绪极快时不许把整屏铺满墨`).toBeLessThan(0.5)
    }
  })
})
