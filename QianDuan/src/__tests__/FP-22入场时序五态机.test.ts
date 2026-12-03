import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { 取本帧阶段, 取本帧决策, 取覆盖表, 取覆盖时刻, 取覆盖斜率, 取播放速率 } from '@/components/页面过渡/过渡渲染'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

describe('FP-22 入场时序五态机：未就绪 → 首次定位 → 已落位 → 追帧 → 定帧', () => {
  it('五态逐条可达，且互斥：同一组输入只落一个态', () => {
    expect(取本帧阶段({ 进: 0.001, 就绪: 4, 视频宽: 320, 退场进度: null, 本批已落位: false, 本批已校正: false })).toBe('未就绪')
    expect(取本帧阶段({ 进: 0.4, 就绪: 0, 视频宽: 320, 退场进度: null, 本批已落位: false, 本批已校正: false })).toBe('未就绪')
    expect(取本帧阶段({ 进: 0.4, 就绪: 4, 视频宽: 0, 退场进度: null, 本批已落位: false, 本批已校正: false })).toBe('未就绪')
    expect(取本帧阶段({ 进: 0.4, 就绪: 4, 视频宽: 320, 退场进度: null, 本批已落位: false, 本批已校正: false })).toBe('首次定位')
    expect(取本帧阶段({ 进: 0.4, 就绪: 4, 视频宽: 320, 退场进度: null, 本批已落位: true, 本批已校正: false })).toBe('已落位')
    expect(取本帧阶段({ 进: 0.4, 就绪: 4, 视频宽: 320, 退场进度: null, 本批已落位: true, 本批已校正: true })).toBe('追帧')
    expect(取本帧阶段({ 进: 1, 就绪: 4, 视频宽: 320, 退场进度: null, 本批已落位: true, 本批已校正: true })).toBe('定帧')
    expect(取本帧阶段({ 进: 0.4, 就绪: 4, 视频宽: 320, 退场进度: 0.2, 本批已落位: true, 本批已校正: false })).toBe('定帧')
  })

  it('阶段只由 取本帧决策 的返回值推进，驱动里只有一处写点', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect((源.match(/^\s+阶段 = /gm) ?? []).length, '阶段的写点必须只有两处：复位回未就绪、驱动从决策推进').toBe(2)
    expect(源).toContain('阶段 = 决策.阶段')
    expect(源).toContain("let 阶段: 入场阶段 = '未就绪'")
    const 复位段 = 源.split('function 复位批次(): void {')[1]?.split('\n}')[0] ?? ''
    expect(复位段, '复位批次 必须把阶段打回未就绪').toContain("阶段 = '未就绪'")
    expect(源, '驱动 不许自己赋别的阶段名').not.toMatch(/^\s+阶段 = '(?!未就绪)/m)
  })

  it('决策返回的阶段与同一组输入下的态一致', () => {
    const 表 = 取覆盖表(1.6)
    const 进 = 0.4
    const 决策 = 取本帧决策({
      进,
      目标秒: 取覆盖时刻(进, 表),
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
      本批已落位: true,
      上帧视频秒: Number.NaN,
      上帧备妥: false,
      跨帧权重: 0,
      跨帧帧数: 0,
      跨帧剩余: 0,
      退场进度: null,
    })
    expect(决策.阶段).toBe('已落位')
    expect(决策.寻帧, '已对齐时不 seek').toBeUndefined()
  })
})
