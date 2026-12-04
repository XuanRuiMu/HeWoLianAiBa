import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

describe('FP-12 兜底旗标与复位口径', () => {
  it('批次变、进归零、释放三处都走同一个复位，六项一起清', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    const 复位段 = 源.split('function 复位批次(): void {')[1]?.split('\n}')[0] ?? ''
    expect(复位段, '复位段没找到').not.toBe('')
    for (const 键 of ['当前令牌 += 1', '本批已落位 = false', '本批已校正 = false', '落位耗时 = 0', '寻帧起点 = -1', '上次定位 = Number.NEGATIVE_INFINITY']) {
      expect(复位段, `复位没有清 ${键}`).toContain(键)
    }
    expect(复位段, '首帧已备 这种跨批旗标必须删掉').not.toContain('首帧已备')
    const 调用处 = (源.match(/复位批次\(\)/g) ?? []).length
    expect(调用处, '复位必须至少三处调用（批变/进归零/释放）').toBeGreaterThanOrEqual(3)
    expect(源, '批次变必须复位').toMatch(/banBen !== 当前批次[\s\S]{0,80}复位批次\(\)/)
    expect(源, '进归零必须复位').toMatch(/进 <= 归零阈[\s\S]{0,160}复位批次\(\)/)
  })

  it('释放() 掉缓存：共享视频摘 DOM 置空、报过视频错与速率降级都清', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    const 释放段 = 源.split('function 释放(): void {')[1]?.split('\n  }')[0] ?? ''
    expect(释放段).toContain('共享视频.remove()')
    expect(释放段).toContain('共享视频 = null')
    expect(释放段).toContain('报过视频错 = false')
    expect(释放段).toContain('报过速率降级 = false')
    expect(释放段).toContain('速率上限 = 速率初值')
    expect(释放段, '释放没有复位批次').toContain('复位批次()')
    expect(源, '回退遮罩不许被改成透明').toContain('取回退罩')
    expect(源, '空批次必须留一条上报').toContain('guoDuHuiTuiMo:')
  })

  it('落位前不铺墨、落位后 ≤3 帧把回退罩权重收到 0（大遮罩下以 0.05 α/帧 优先，收罩可能到第 4 帧）', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源).toContain('const 混合帧数 = 3')
    expect(源, '落位后必须按帧收权重').toMatch(
      /if \(可取样 && 混合权重 > 0\) 混合权重 = 取下一混合权重\(混合权重, 取回退罩\(进\)\)/,
    )
    expect(源, '混合期间真帧必须让位给回退罩').toContain('淡值 * (1 - 混)')
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入, '入场进度必须由视频位置反算，不许再按墙钟折算').toMatch(
      /当前进\.value = ranran\.取入场进度\(zhuang\.jiuXu, zhuang\.banBen\)/,
    )
    expect(载入, '入场进度必须写进就绪快照，退场冻结用它').toContain('记入场进度(当前进.value)')
    expect(载入, '载入组件不许再引用墙钟入场总时长').not.toContain('入场总时长')
  })
})
