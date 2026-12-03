import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { 设备表, 回放, 评, 帧毫秒, 入场毫秒, 入场最短停留 } from './过渡夹具仿真'

const 六档 = [1, 5, 41, 123, 250, 369]
const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

const 冷启步 = (名: string, 比: number, 落位毫秒: number): number => {
  const { 序 } = 回放({ 名, 比, 入场毫秒, 退场毫秒: 0, 落位毫秒, 总帧: 80 })
  const 首真 = 序.findIndex((x) => x.真帧)
  const 段 = 序.slice(Math.max(0, 首真 - 1), 首真 + 3)
  let 最大 = 0
  for (let i = 1; i < 段.length; i += 1) 最大 = Math.max(最大, Math.abs(段[i].罩 - 段[i - 1].罩))
  return 最大
}

describe('FP-18 冷启落锚：入场钟在「本批真的有一帧」之后才走（基准由 过渡展示.vue 定帧滑杆逐帧拍出，非被测代码自产）', () => {
  it.each(设备表)('$名 六档落位 1/5/41/123/250/369ms 冷启单帧 Δα ≤0.05', ({ 名, 比 }) => {
    for (const 落位毫秒 of 六档) {
      const 步 = 冷启步(名, 比, 落位毫秒)
      expect(步, `${名} 落位 ${落位毫秒}ms 冷启单帧 Δα=${步.toFixed(4)} 越过 0.05`).toBeLessThanOrEqual(0.05)
    }
  })

  it.each(设备表)('$名 六档落位窗口内都不许出现 ≥2 帧平台（手机 0.063 单帧步是素材硬边，非落位跳变）', ({ 名, 比 }) => {
    for (const 落位毫秒 of 六档) {
      const { 序 } = 回放({ 名, 比, 入场毫秒, 退场毫秒: 0, 落位毫秒, 总帧: 80 })
      const 结 = 评(序, 名)
      expect(结.窗内帧数, `${名} 落位 ${落位毫秒}ms 窗口内采样点太少`).toBeGreaterThanOrEqual(45)
      expect(结.平台.length, `${名} 落位 ${落位毫秒}ms 窗口内冻帧：${JSON.stringify(结.平台.slice(0, 3))}`).toBe(0)
      expect(结.均匀.length, `${名} 落位 ${落位毫秒}ms 窗口内整屏均匀铺墨`).toBe(0)
    }
  })

  it.each(设备表)('$名 落位前 进=0 走透明、不入场钟；锚点不早于 120ms 地板也不晚于落位+1 帧', ({ 名, 比 }) => {
    for (const 落位毫秒 of [1, 123, 369]) {
      const { 序, 锚点 } = 回放({ 名, 比, 入场毫秒, 退场毫秒: 0, 落位毫秒, 总帧: 80 })
      const 落位帧 = 序.find((x) => x.真帧)
      expect(落位帧, `${名} 落位 ${落位毫秒}ms 没有真实帧`).toBeTruthy()
      const 落位时刻 = 落位帧!.n * 帧毫秒
      expect(锚点, `${名} 落位 ${落位毫秒}ms 锚点早于落位（A 的落位给 B 开门）`).toBeGreaterThanOrEqual(
        Math.min(落位时刻, 入场最短停留) - 帧毫秒,
      )
      expect(锚点, `${名} 落位 ${落位毫秒}ms 锚点太晚`).toBeLessThanOrEqual(Math.max(落位时刻, 入场最短停留) + 帧毫秒)
      const 落位前 = 序.filter((x) => x.n * 帧毫秒 < Math.min(落位时刻, 入场最短停留) - 帧毫秒)
      for (const 帧 of 落位前) expect(帧.罩, `${名} 落位前铺了墨`).toBe(0)
    }
  })

  it.each(设备表)('$名 入场墙钟 1000ms ±10%，最短停留地板仍是 120ms', ({ 名, 比 }) => {
    for (const 落位毫秒 of [1, 123, 369]) {
      const { 序, 锚点 } = 回放({ 名, 比, 入场毫秒, 退场毫秒: 0, 落位毫秒, 总帧: 80 })
      expect(锚点, '锚点必须是首帧落位（或地板）之后的正数').toBeGreaterThan(0)
      const 满 = 序.find((x) => x.进 >= 1)
      expect(满, '入场没有走满').toBeTruthy()
      const 墙钟 = 满!.n * 帧毫秒 - 锚点
      expect(墙钟, `${名} 落位 ${落位毫秒}ms 入场墙钟 ${墙钟.toFixed(1)}ms`).toBeGreaterThanOrEqual(900)
      expect(墙钟).toBeLessThanOrEqual(1100)
      expect(入场最短停留).toBe(120)
    }
  })

  it('锚点由本批落位驱动：预取读 本批落位()，不许再有 首帧已备 这类跨批旗标', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入).toContain('本批落位()')
    expect(载入).not.toContain('首帧已落位')
    expect(载入).not.toContain('首帧已备')
    expect(载入).toMatch(/锚 > 0 \? Math\.min\(1, Math\.max\(0, \(Date\.now\(\) - 锚\) \/ GuoDuRuChangHaoMiao\)\) : 0/)
    const 预取 = 读源('router/预取.ts')
    expect(预取).toContain('export function 首帧落锚')
    expect(预取).toMatch(/首帧落锚[\s\S]{0,320}当\.ruChangQiDian > 0\) return false/)
    expect(预取, '落锚前 ruChangQiDian 必须是 0').toContain('ruChangQiDian: 0,')
  })
})
