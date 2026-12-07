import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { 设备表, 回放, 评, 帧毫秒, 入场最短停留 } from './过渡夹具仿真'

const 六档 = [1, 5, 41, 123, 250, 369]
const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

const 冷启步 = (名: string, 比: number, 落位毫秒: number): number => {
  const { 序 } = 回放({ 名, 比, 页面就绪: -1, 落位毫秒, 总帧: 500 })
  const 首真 = 序.findIndex((x) => x.真帧)
  const 段 = 序.slice(Math.max(0, 首真 - 1), 首真 + 3)
  let 最大 = 0
  for (let i = 1; i < 段.length; i += 1) 最大 = Math.max(最大, Math.abs(段[i].罩 - 段[i - 1].罩))
  return 最大
}

describe('FP-18 冷启落锚：入场进度在「本批真的有一帧」之后才由素材自己走', () => {
  it.each(设备表)('$名 六档落位 1/5/41/123/250/369ms 冷启单帧 Δα ≤0.05', ({ 名, 比 }) => {
    for (const 落位毫秒 of 六档) {
      const 步 = 冷启步(名, 比, 落位毫秒)
      expect(步, `${名} 落位 ${落位毫秒}ms 冷启单帧 Δα=${步.toFixed(4)} 越过 0.05`).toBeLessThanOrEqual(0.05)
    }
  })

  it.each(设备表)('$名 六档落位窗口内都不许出现 ≥2 帧平台', ({ 名, 比 }) => {
    for (const 落位毫秒 of 六档) {
      const { 序 } = 回放({ 名, 比, 页面就绪: -1, 落位毫秒, 总帧: 500 })
      const 结 = 评(序, 名)
      expect(结.窗内帧数, `${名} 落位 ${落位毫秒}ms 窗口内采样点太少`).toBeGreaterThanOrEqual(17)
      expect(结.平台.length, `${名} 落位 ${落位毫秒}ms 窗口内冻帧：${JSON.stringify(结.平台.slice(0, 3))}`).toBe(0)
      expect(结.均匀.length, `${名} 落位 ${落位毫秒}ms 窗口内整屏均匀铺墨`).toBe(0)
    }
  })

  it.each(设备表)('$名 落位前 进=0 走透明；锚点不早于 120ms 地板也不晚于落位+1 帧', ({ 名, 比 }) => {
    for (const 落位毫秒 of [1, 123, 369]) {
      const { 序, 锚点 } = 回放({ 名, 比, 页面就绪: -1, 落位毫秒, 总帧: 500 })
      const 落位帧 = 序.find((x) => x.真帧)
      expect(落位帧, `${名} 落位 ${落位毫秒}ms 没有真实帧`).toBeTruthy()
      const 落位时刻 = 落位帧!.n * 帧毫秒
      expect(锚点, `${名} 落位 ${落位毫秒}ms 锚点早于落位（A 的落位给 B 开门）`).toBeGreaterThanOrEqual(
        Math.min(落位时刻, 入场最短停留) - 帧毫秒,
      )
      expect(锚点, `${名} 落位 ${落位毫秒}ms 锚点太晚`).toBeLessThanOrEqual(
        Math.max(落位时刻, 入场最短停留) + 帧毫秒,
      )
      const 落位前 = 序.filter((x) => x.n * 帧毫秒 < Math.min(落位时刻, 入场最短停留) - 帧毫秒)
      for (const 帧 of 落位前) expect(帧.罩, `${名} 落位前铺了墨`).toBe(0)
    }
  })

  it.each(设备表)('$名 入场墙钟不再固定：就绪晚到多久，入场就走多久（无 1000ms 定长）', ({ 名, 比 }) => {
    const 短 = 回放({ 名, 比, 页面就绪: 300, 落位毫秒: 5, 总帧: 500 })
    const 长 = 回放({ 名, 比, 页面就绪: 1600, 落位毫秒: 5, 总帧: 500 })
    expect(短.退场开始, '就绪 300ms 必须在 300ms 那一帧淡出').toBeLessThanOrEqual(300 + 帧毫秒 + 1e-9)
    expect(长.退场开始, '就绪 1600ms 时必须还在入场里，不许 1000ms 定长强退').toBeGreaterThan(1000)
    expect(长.冻结点).toBeGreaterThan(短.冻结点)
  })

  it('入场进度由视频位置反算：源码里没有入场总时长，也没有按墙钟折进度的写法', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入).toContain('ranran.取入场进度(')
    expect(载入).toContain('记入场进度(')
    expect(载入, '入场总时长 必须删干净').not.toContain('入场总时长')
    expect(载入).not.toContain('GuoDuRuChangHaoMiao')
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    expect(渲染).toContain('export function 取覆盖进(')
    expect(渲染).toContain('function 取入场进度(页面就绪: boolean, banBen: number): number')
    expect(渲染, '入场必须能铺到 1，遮罩才可能全不透明').toContain('export const 未就绪封顶 = 1')
    expect(渲染, '入场不再有总时长字段').not.toContain('入场总时长')
    const 预取 = 读源('router/预取.ts')
    expect(预取).toContain('export function 首帧落锚')
    expect(预取).toMatch(/首帧落锚[\s\S]{0,320}当\.ruChangQiDian > 0\) return false/)
    expect(预取, '落锚前 ruChangQiDian 必须是 0').toContain('ruChangQiDian: 0,')
  })
})
