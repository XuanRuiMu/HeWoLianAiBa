import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { 设备表, 回放, 评, 帧毫秒, 入场最短停留 } from './过渡夹具仿真'
import { 取覆盖表, 取覆盖时刻, 取覆盖进, 未就绪封顶 } from '@/components/页面过渡/过渡渲染'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')
const 快盘毫秒 = 5
const 慢盘毫秒 = 123

describe('FP-23 就绪驱动：进 由素材位置反算，淡出起点就是就绪到达', () => {
  it('取覆盖进 是 取覆盖时刻 的反函数，端点固定，全程单调', () => {
    for (const 表 of [取覆盖表(1.6), 取覆盖表(0.46), 取覆盖表(1), 取覆盖表(0.1)]) {
      const 末 = 表[表.length - 1]
      expect(取覆盖进(0, 表)).toBe(0)
      expect(取覆盖进(末, 表)).toBe(1)
      expect(取覆盖进(-1, 表)).toBe(0)
      expect(取覆盖进(末 + 1, 表)).toBe(1)
      for (let 进 = 0; 进 <= 1.0001; 进 += 0.05) {
        expect(取覆盖进(取覆盖时刻(进, 表), 表), `进=${进.toFixed(2)} 往返不一致`).toBeCloseTo(进, 6)
      }
      let 上一 = -1
      for (let 秒 = 0; 秒 <= 末; 秒 += 0.01) {
        const 进 = 取覆盖进(秒, 表)
        expect(进, `秒=${秒.toFixed(2)} 处回退`).toBeGreaterThanOrEqual(上一)
        上一 = 进
      }
    }
  })

  it.each(设备表)('$名 就绪晚到 300/500/800/1200ms：淡出起点与就绪到达同帧（≤16.7ms）', ({ 名, 比 }) => {
    for (const 就绪 of [300, 500, 800, 1200]) {
      const { 退场开始 } = 回放({ 名, 比, 页面就绪: 就绪, 落位毫秒: 快盘毫秒, 总帧: 500 })
      const 差 = Math.abs(退场开始 - 就绪)
      expect(差, `${名} 就绪 ${就绪}ms 淡出起点 ${退场开始.toFixed(1)}ms，差 ${差.toFixed(1)}ms`).toBeLessThanOrEqual(
        帧毫秒 + 1e-9,
      )
    }
  })

  it.each(设备表)('$名 就绪前 α 单调不减、无平台、无跳变', ({ 名, 比 }) => {
    for (const 就绪 of [300, 500, 800, 1200]) {
      const { 序 } = 回放({ 名, 比, 页面就绪: 就绪, 落位毫秒: 快盘毫秒, 总帧: 500 })
      let 上一 = -1
      for (const 帧 of 序.filter((x) => !x.退场中)) {
        expect(
          帧.罩,
          `${名} 就绪 ${就绪}ms 进=${帧.进.toFixed(3)} 处覆盖回落（回退罩收尾尾部允差 1e-4 = 1/40 个 8bit 级）`,
        ).toBeGreaterThanOrEqual(上一 - 1e-4)
        上一 = 帧.罩
      }
      const 结 = 评(序, 名)
      expect(结.平台.length, `${名} 就绪 ${就绪}ms 就绪前出现平台`).toBe(0)
      expect(结.均匀.length, `${名} 就绪 ${就绪}ms 出现整屏均匀块`).toBe(0)
      expect(结.Δα最大, `${名} 就绪 ${就绪}ms 单帧 Δα=${结.Δα最大}`).toBeLessThanOrEqual(0.05)
    }
  })

  it.each(设备表)('$名 就绪极快 0/1/5ms：淡出起点守住 120ms 地板', ({ 名, 比 }) => {
    for (const 就绪 of [0, 1, 5]) {
      const { 退场开始, 锚点 } = 回放({ 名, 比, 页面就绪: 就绪, 落位毫秒: 快盘毫秒 })
      const 停留 = 退场开始 - 锚点
      expect(停留, `${名} 就绪 ${就绪}ms 入场只停留 ${停留.toFixed(1)}ms`).toBeGreaterThanOrEqual(入场最短停留 - 1e-9)
      expect(停留, `${名} 就绪 ${就绪}ms 地板后不许再拖`).toBeLessThan(入场最短停留 + 帧毫秒 + 1e-9)
    }
  })

  it.each(设备表)('$名 素材播完等就绪：停在末帧、α 不动、不回退、不跳变', ({ 名, 比 }) => {
    const { 序, 退场开始 } = 回放({ 名, 比, 页面就绪: 4000, 落位毫秒: 快盘毫秒, 总帧: 900 })
    const 满 = 序.findIndex((x) => !x.退场中 && x.进 >= 未就绪封顶 - 1e-9)
    expect(满, '素材没有走到封顶').toBeGreaterThan(0)
    const 停段 = 序.slice(满).filter((x) => !x.退场中)
    expect(停段.length, '等就绪那一段没有采样').toBeGreaterThan(30)
    let 上一 = -1
    for (const 帧 of 停段) {
      expect(帧.罩, '等就绪时覆盖回退').toBeGreaterThanOrEqual(上一 - 1e-6)
      上一 = 帧.罩
    }
    const 摆幅 = Math.max(...停段.map((x) => x.罩)) - Math.min(...停段.map((x) => x.罩))
    expect(摆幅, `停在末帧时 α 摆幅 ${摆幅.toExponential(2)}`).toBeLessThanOrEqual(1e-6)
    expect(停段[0].罩, '末帧必须是满罩，不是空屏').toBeGreaterThan(0.9)
    expect(退场开始, '就绪没到就不许提前淡出').toBeGreaterThanOrEqual(4000 - 帧毫秒)
  })

  it.each(设备表)('$名 整段素材：窗口单帧 Δα ≤0.05、平台 0、均匀块 0（快盘与慢盘各一档）', ({ 名, 比 }) => {
    for (const 落位毫秒 of [快盘毫秒, 慢盘毫秒]) {
      const { 序 } = 回放({ 名, 比, 页面就绪: -1, 落位毫秒, 总帧: 500 })
      const 结 = 评(序, 名)
      expect(结.窗内帧数, `${名} 落位 ${落位毫秒}ms 窗口采样点太少`).toBeGreaterThanOrEqual(17)
      expect(结.最大窗内步, `${名} 落位 ${落位毫秒}ms 单帧 Δα=${结.最大窗内步}`).toBeLessThanOrEqual(0.05)
      expect(结.平台.length, `${名} 落位 ${落位毫秒}ms 平台帧`).toBe(0)
      expect(结.均匀.length, `${名} 落位 ${落位毫秒}ms 整屏均匀块`).toBe(0)
    }
  })

  it.each(设备表)('$名 呈现帧率 ≥54 且 ≤62：166Hz 屏不许把呈现全丢给合成器', ({ 名, 比 }) => {
    for (const 帧率 of [60, 120, 166]) {
      const { 呈现, 入场墙钟 } = 回放({
        名,
        比,
        页面就绪: -1,
        落位毫秒: 快盘毫秒,
        总帧: Math.ceil(6600 / (1000 / 帧率)),
        帧率,
      })
      const 率 = 呈现 / (入场墙钟 / 1000)
      expect(率, `${名} ${帧率}Hz 屏上呈现只有 ${率.toFixed(1)}/s`).toBeGreaterThanOrEqual(54)
      expect(率, `${名} ${帧率}Hz 屏上呈现 ${率.toFixed(1)}/s，超过素材 60fps 就是白烧`).toBeLessThanOrEqual(62)
    }
  })

  it('结构：淡出等就绪，节流在 画() 里且复位口径同一处', () => {
    const 预取 = 读源('router/预取.ts')
    const 退场段 = 预取.split('async function tuiChuDengDai(')[1]?.split('\n}')[0] ?? ''
    expect(退场段, '退场等待段没找到').not.toBe('')
    expect(退场段.indexOf('dengDaiJiuXu('), '没等就绪就退场').toBeGreaterThan(-1)
    expect(退场段.indexOf("jieDuan: 'tuiChang'"), '退场必须排在等待就绪之后').toBeGreaterThan(
      退场段.indexOf('dengDaiJiuXu('),
    )
    expect(退场段, '冻结进度必须取真实快照').toContain('取入场进度快照()')
    const 抽 = 读源('components/页面过渡/过渡渲染.ts')
    expect(抽).toContain('const 呈现最小间隔毫秒 = 判据帧毫秒 - 0.5')
    expect(抽, '出图 没有按显示帧节流').toMatch(
      /if \(退场进度 === null && performance\.now\(\) - 上次出图 < 呈现最小间隔毫秒\) \{/,
    )
    const 复位段 = 抽.split('function 复位批次(): void {')[1]?.split('\n}')[0] ?? ''
    expect(复位段, '复位批次 必须清 上次出图').toContain('上次出图 = Number.NEGATIVE_INFINITY')
    const 设尺寸段 = 抽.split('function 设尺寸(')[1]?.split('\n  }')[0] ?? ''
    expect(设尺寸段, '换画布尺寸也必须清 上次出图').toContain('上次出图 = Number.NEGATIVE_INFINITY')
  })
})
