import { describe, expect, it } from 'vitest'
import { 设备表, 回放, 评, 入场毫秒, 退场毫秒 } from './过渡夹具仿真'

const 快盘毫秒 = 5

describe('FP-16 入场窗口内的冻帧与铺墨判据（进∈[0.05,0.9)）', () => {
  it.each(设备表)('$名 窗口内不许出现 ≥2 帧平台，且不许出现整屏均匀色块帧', ({ 名, 比 }) => {
    const { 序 } = 回放({ 名, 比, 入场毫秒, 退场毫秒, 落位毫秒: 快盘毫秒 })
    const 结 = 评(序, 名)
    expect(结.窗内帧数, '窗口内采样点太少，判据不成立').toBeGreaterThanOrEqual(45)
    expect(
      结.平台.length,
      `${名} 有 ${结.平台.length} 处冻帧平台（素材已换帧而 α 不动）：${JSON.stringify(结.平台.slice(0, 3))}`,
    ).toBe(0)
    expect(
      结.均匀.length,
      `${名} 有 ${结.均匀.length} 帧整屏均匀铺墨：${JSON.stringify(结.均匀.slice(0, 3))}`,
    ).toBe(0)
  })

  it.each(设备表)('$名 入场覆盖单调不减且首末都有可见变化（手机 0.063 单帧步是素材硬边，非落位跳变）', ({ 名, 比 }) => {
    const { 序 } = 回放({ 名, 比, 入场毫秒, 退场毫秒, 落位毫秒: 快盘毫秒 })
    let 上一 = -1
    for (const 帧 of 序.filter((x) => !x.退场中 && x.进 >= 0.05 && x.进 < 0.9)) {
      expect(帧.罩, `${名} 进=${帧.进.toFixed(4)} 处覆盖回落`).toBeGreaterThanOrEqual(上一 - 1e-6)
      上一 = 帧.罩
    }
    expect(上一).toBeGreaterThan(0.6)
  })
})

describe('FP-16 就绪=0：整段按回退遮罩，不出现整屏均匀铺墨', () => {
  it.each(设备表)('$名 未就绪时覆盖不减、无均匀块帧', ({ 名, 比 }) => {
    const { 序 } = 回放({ 名, 比, 入场毫秒, 退场毫秒, 落位毫秒: 快盘毫秒, 就绪: 0 })
    let 上一 = -1
    for (const 帧 of 序.filter((x) => !x.退场中)) {
      expect(帧.罩).toBeGreaterThanOrEqual(上一 - 1e-6)
      上一 = 帧.罩
    }
    const 结 = 评(序, 名)
    expect(结.均匀.length, `${名} 未就绪时出现均匀块帧`).toBe(0)
    expect(结.平台.length, `${名} 未就绪时出现冻帧平台`).toBe(0)
  })
})
