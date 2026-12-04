import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao: vi.fn() }))

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

const 取常量 = (源: string, 名: string): number => {
  const 段 = new RegExp('(?:const|let) ' + 名 + ' = ').exec(源)
  const 尾 = (段 ? 源.slice(段.index + 段[0].length) : '').replace(/^\s+/, '')
  const 配 = /^-?[0-9.]+/.exec(尾)
  expect(配, `${名} 常量不见了`).not.toBeNull()
  return Number(配![0])
}

describe('FP-19 播放速率上限与降级护栏', () => {
  it('速率上限贴着平台硬线：<=16，且每一处写 playbackRate 的值都 <=16', async () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    const 上限 = 取常量(源, '速率初值')
    const 下限 = 取常量(源, '速率下限')
    expect(上限, 'chrome 对 playbackRate 的硬上限是 16，越线直接抛 NotSupportedError').toBeLessThanOrEqual(16)
    expect(上限).toBeGreaterThan(下限)

    const { 取播放速率, 取追帧速率, 取覆盖表, 取覆盖斜率, 夹速率 } = await import(
      '@/components/页面过渡/过渡渲染'
    )
    for (const 比 of [1.6, 0.46, 4, 0.1]) {
      const 表 = 取覆盖表(比)
      for (let 进 = 0; 进 <= 1; 进 += 0.005) {
        const 率 = 取播放速率(进, 表)
        expect(率, `取播放速率(${进.toFixed(3)}) 越过上限`).toBeLessThanOrEqual(16)
        expect(率).toBeGreaterThanOrEqual(下限)
        for (const 差 of [-8, -1, -0.15, -0.005, 0, 0.005, 0.15, 1, 8, 1e6]) {
          const 追 = 取追帧速率(率, 差, 取覆盖斜率(进, 表))
          expect(追, `取追帧速率(${进.toFixed(3)}, ${差}) 越过上限`).toBeLessThanOrEqual(16)
          expect(追).toBeGreaterThanOrEqual(下限)
        }
      }
    }
    for (const 值 of [Number.NaN, Number.POSITIVE_INFINITY, -1e9, 1e9, 24, 16.1, 16]) {
      expect(夹速率(值), '夹速率没有把值压在 [下限, 上限]').toBeLessThanOrEqual(16)
    }
  })

  it('计数只许在 DEV 分支内：生产包不许留任何计数路径', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源, '诊断表必须由 import.meta.env.DEV 三元初始化，生产期落成 null').toContain(
      'export const 诊断: 过渡诊断 | null = import.meta.env.DEV ?',
    )
    const 挂点 = 源.split(String.fromCharCode(10)).filter((行) => 行.includes('__过渡诊断 = 诊断'))
    expect(挂点.length, '诊断表挂到 window 只许可一处').toBe(1)
    expect(挂点[0], '挂点必须在 import.meta.env.DEV 判定之内').toContain('import.meta.env.DEV && 诊断')
    const 行们 = 源.split(String.fromCharCode(10))
    const 计数 = 行们.filter((行) => 行.trim() === '诊断.出图数 += 1')
    expect(计数.length, '出图计数只许可一处').toBe(1)
    const 计数行 = 行们.findIndex((行) => 行.trim() === '诊断.出图数 += 1')
    expect(行们[计数行 - 1].trim(), '计数必须先过 if (诊断)，生产期 诊断 为 null 时整段不执行').toBe('if (诊断) {')
    expect(源, '首帧时刻也只许在同一个 DEV 分支里记').toContain('if (诊断.首图 < 0) 诊断.首图 = performance.now()')
    const 挂点行 = 行们.filter((行) => 行.includes('__过渡诊断 = 诊断'))
    expect(挂点行.length, 'window 挂点只许一处').toBe(1)
    expect(挂点行[0], '挂点必须在 import.meta.env.DEV 判定之内').toContain('if (import.meta.env.DEV && 诊断)')
  })

  it('写点全部收敛到 设播放速率，一个裸写点都不许留', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    const 写点 = 源.match(/视频\.playbackRate =/g) ?? []
    expect(写点.length, '除护栏内的两处写入外不许有裸写点').toBe(2)
    expect(源).toContain('设播放速率(视频, 决策.速率)')
    expect(源, '降级后必须把上限压到安全值').toContain('速率上限 = 速率安全值')
    expect(源, '降级上报只报一次').toContain('报过速率降级')
  })

  it('平台拒收速率时退回安全值 8，只报一次，不打断驱动', async () => {
    const { 设播放速率 } = await import('@/components/页面过渡/过渡渲染')
    const { chuFaCuoWuShangBao } = await import('@/utils/错误上报')
    const 报 = vi.mocked(chuFaCuoWuShangBao)
    报.mockClear()

    let 已收 = 0
    const 假 = {
      值: 1,
      set playbackRate(值: number) {
        if (值 > 8) throw new Error('NotSupportedError')
        this.值 = 值
        已收 += 1
      },
      get playbackRate(): number {
        return this.值
      },
    } as unknown as HTMLVideoElement

    设播放速率(假, 12)
    expect(假.playbackRate, '平台拒收后没有退回安全值 8').toBe(8)
    expect(已收).toBe(1)
    expect(报, '降级没有上报').toHaveBeenCalledTimes(1)
    expect(报.mock.calls[0][0]).toMatchObject({ leiBie: 'ziYuan', fuJia: { laiYuan: 'guoDuSuLv' } })

    设播放速率(假, 12)
    expect(报, '降级重复上报').toHaveBeenCalledTimes(1)
  })
})
