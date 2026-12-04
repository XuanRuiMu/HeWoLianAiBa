import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { 设备表, 回放, 评, 取窗口最大步 } from './过渡夹具仿真'
import { 取跨帧帧数, 取下一跨帧剩余 } from '@/components/页面过渡/过渡渲染'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

const 三档 = [
  { 场景: '缓存命中', 设: { 停顿: [{ 起: 120, 长: 300 }] } },
  { 场景: '走满全程', 设: {} },
  { 场景: '慢盘123ms', 设: { 落位毫秒: 123 } },
]

describe('FP-20 落位跨帧：缓存命中/慢盘/停顿三档落位都不产生台阶', () => {
  it.each(设备表)('$名 三档窗口内单帧 Δα ≤0.05，平台 0，均匀块 0', ({ 名, 比 }) => {
    for (const { 场景, 设 } of 三档) {
      const { 序 } = 回放({ 名, 比, 页面就绪: -1, 落位毫秒: 5, ...设, 总帧: 500 } as never)
      const 结 = 评(序, 名)
      expect(结.窗内帧数, `${名} ${场景} 窗口内采样点太少`).toBeGreaterThanOrEqual(17)
      expect(结.最大窗内步, `${名} ${场景} 窗口单帧 Δα=${结.最大窗内步}`).toBeLessThanOrEqual(0.05)
      expect(结.平台.length, `${名} ${场景} 冻帧平台`).toBe(0)
      expect(结.均匀.length, `${名} ${场景} 整屏均匀块`).toBe(0)
    }
  })

  it.each(设备表)('$名 首帧落位那一帧没有台阶（进 由视频位置给出，不是从 0 硬切到对齐点）', ({ 名, 比 }) => {
    for (const { 场景, 设 } of 三档) {
      const { 序 } = 回放({ 名, 比, 页面就绪: -1, 落位毫秒: 5, ...设, 总帧: 500 } as never)
      const 首真 = 序.findIndex((x) => x.真帧 && x.进 > 0)
      if (首真 < 1) continue
      expect(
        Math.abs(序[首真].罩 - 序[首真 - 1].罩),
        `${名} ${场景} 落位那帧 Δα=${Math.abs(序[首真].罩 - 序[首真 - 1].罩).toFixed(4)}`,
      ).toBeLessThanOrEqual(0.05)
    }
  })

  it('跨帧两端都是真实帧：上一张真实贴图仍在，新帧来自当前取样', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源, '跨帧必须记住上一张真实帧的位置').toContain('上帧视频秒 = 视频!.currentTime')
    expect(源, '旧贴图必须与新贴图同程序两遍画').toContain('gl.bindTexture(gl.TEXTURE_2D, 旧贴图)')
    expect(源, '2D 路必须按像素在两张真实帧之间插值').toContain(
      '(1 - 跨) * 上帧字节[i + k] + 跨 * 字节[i + k]',
    )
  })

  it('叠加顺序：先按帧做回退罩混合，再在两张已上墨的帧之间按跨帧权重收', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    const 取样上传 = 源.indexOf('pixelStorei(gl.UNPACK_FLIP_Y_WEBGL')
    const 两遍画 = 源.indexOf('if (跨 > 0 && 有上帧) {')
    expect(取样上传, '取样上传必须早于跨帧两遍画').toBeGreaterThan(0)
    expect(两遍画, '跨帧两遍画必须在取样上传之后').toBeGreaterThan(取样上传)
    const 出图段 = 源.split('function 出图(')[1]?.split('\n  }')[0] ?? ''
    expect(出图段.indexOf('const 混 = 可取样 ? 混合权重 : 0'), '回退罩混合必须先算').toBeLessThan(
      出图段.indexOf('const 跨 = 可取样 && 有上帧 ? 跨帧权重 : 0'),
    )
  })

  it('跨帧权重由 取本帧决策 给出，令牌变了不许起跨帧', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源).toContain('跨帧权重 = 决策.跨帧权重')
    const 复位段 = 源.split('function 复位批次(): void {')[1]?.split('\n}')[0] ?? ''
    expect(复位段, '复位批次必须清掉跨帧状态，旧批次不许跨帧').toContain('上帧备妥 = false')
    expect(复位段).toContain('跨帧剩余 = 0')
    expect(取跨帧帧数(0.008), '半帧以内的推进不许起跨帧').toBe(0)
    expect(取跨帧帧数(1 / 60), '素材自己一帧的硬边也要摊成两帧').toBe(2)
    expect(取跨帧帧数(0.05), '跳了 3 帧素材至少摊 3 帧').toBe(3)
    expect(取跨帧帧数(0.651), '再大的跳也不许超过 4 帧').toBe(4)
    expect(取下一跨帧剩余(2)).toBe(1)
    expect(取下一跨帧剩余(0)).toBe(0)
  })

  it('B-1 每批只校正一次：同一批第二次该校正场景生产模块必须返 寻帧=undefined', async () => {
    const { 取本帧决策, 取覆盖表, 取覆盖时刻, 取覆盖斜率, 取播放速率 } = await import(
      '@/components/页面过渡/过渡渲染'
    )
    const 表 = 取覆盖表(1.6)
    const 进 = 0.4
    const 基准 = {
      进,
      目标秒: 取覆盖时刻(进, 表) + 0.3,
      视频秒: 取覆盖时刻(进, 表),
      就绪: 4,
      视频宽: 320,
      令牌匹配: true,
      本批已落位: true,
      正在寻帧: false,
      本批已校正: false,
      斜率: 取覆盖斜率(进, 表),
      整片秒: 4,
      速率: 取播放速率(进, 表),
      落位毫秒: 120,
      上次定位: 0,
      现在: 1000,
      时刻: 表,
      上帧视频秒: Number.NaN,
      上帧备妥: false,
      跨帧权重: 0,
      跨帧帧数: 0,
      跨帧剩余: 0,
    }
    const 首 = 取本帧决策(基准)
    expect(首.寻帧, '第一批该校正却没 seek').toBeDefined()
    const 再 = 取本帧决策({ ...基准, 本批已校正: true, 现在: 9000 })
    expect(再.寻帧, '同一批校正用完之后又 seek 了一次，慢盘上等于每帧重发').toBeUndefined()
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源, '本批已校正 只能经由 步进校正 写一次').toContain(
      '本批已校正 = 步进校正(本批已校正, 定位(视频, 决策.寻帧))',
    )
    const 驱动段 = 源.split('function 驱动(进: number')[1]?.split('\n  }')[0] ?? ''
    expect((驱动段.match(/定位\(视频,/g) ?? []).length, '驱动里只许退场定帧与本批落位两处 定位()').toBe(2)
  })
})
