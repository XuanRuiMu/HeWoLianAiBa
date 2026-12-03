import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')
const 渲染源 = (): string => 读源('components/页面过渡/过渡渲染.ts')
const 计 = (源: string, 模: RegExp): number => (源.match(模) ?? []).length

describe('FP-20 结构不变量：单一定义点、单一自增点、单一取帧点、单一样本门', () => {
  it('复位批次 全仓定义数 == 1，且闭包里不许再有一份遮蔽模块那份', () => {
    const 源 = 渲染源()
    expect(计(源, /function 复位批次\(\): void \{/g), '复位批次 出现了两份，闭包那份会遮住模块那份').toBe(1)
    const 定义处 = 源.indexOf('function 复位批次(): void {')
    const 此前缩进 = 源.slice(源.lastIndexOf('\n', 定义处) + 1, 定义处)
    expect(此前缩进, '复位批次 必须是模块级的，不许缩进进 建渲染器 里').toBe('')
  })

  it('当前令牌 的自增点 == 1，且那一处就在 复位批次 体内', () => {
    const 源 = 渲染源()
    expect(计(源, /当前令牌 \+= 1/g), '当前令牌 有第二个自增点，令牌就不再是批次的唯一凭据').toBe(1)
    const 体内 = 源.split('function 复位批次(): void {')[1]?.split('\n}')[0] ?? ''
    expect(体内, '自增不在 复位批次 体内').toContain('当前令牌 += 1')
    expect(体内, '复位必须清在飞令牌').toContain('在飞令牌 = -1')
    for (const 项 of ['本批已落位 = false', '本批已校正 = false', '落位耗时 = 0', '寻帧起点 = -1', '上次定位 = Number.NEGATIVE_INFINITY', '混合权重 = 0', '上帧是遮罩 = false', '上帧备妥 = false', '跨帧剩余 = 0']) {
      expect(体内, `复位批次 漏清 ${项}`).toContain(项)
    }
  })

  it('视频.currentTime = 全仓 == 1 处，且 定位() 的调用点逐一可列', () => {
    const 源 = 渲染源()
    expect(计(源, /视频\.currentTime = /g), '只许 定位() 里一处写 currentTime').toBe(1)
    const 定位定义 = 源.split('function 定位(视频: HTMLVideoElement, 秒: number): boolean {')[1]?.split('\n}')[0] ?? ''
    expect(定位定义, '那一处必须在 定位 体内').toContain('视频.currentTime = 秒')
    const 调用点 = 源.match(/定位\(视频, [^)]*\)/g) ?? []
    expect(调用点.slice().sort(), '定位 的调用点只许四处：停住、退场定帧、决策寻帧、释放归零').toEqual(
      ['定位(视频, 决策.寻帧)', '定位(视频, 秒)', '定位(视频, 目标)', '定位(视频, 时刻表[0] ?? 0)'].sort(),
    )
  })

  it('决策.取样 的消费者 == 1 处，出图 不许自己重算样本门', () => {
    const 源 = 渲染源()
    expect(计(源, /本帧取样 = 决策\.取样/g), '决策.取样 必须被驱动真存下来').toBe(1)
    const 出图段 = 源.split('function 出图(')[1]?.split('\n  }')[0] ?? ''
    expect(出图段, '出图 必须只读 本帧取样').toContain('const 可取样 = 视频 !== null && 本帧取样')
    expect(出图段, '出图 里不许再自己算 readyState 门槛').not.toMatch(/readyState/)
    expect(出图段, '出图 里不许再调 取样资格').not.toContain('取样资格(')
  })

  it('视频.playbackRate = 全部落在 设播放速率 内', () => {
    const 源 = 渲染源()
    expect(计(源, /视频\.playbackRate = /g), '写点数量变了').toBe(2)
    const 体内 = 源.split('export function 设播放速率(')[1]?.split('\n}\n')[0] ?? ''
    expect(体内, '设播放速率 体内应有两处写点').toContain('视频.playbackRate = 安全')
    expect(体内).toContain('视频.playbackRate = 夹速率(值)')
    expect(源.replace(体内, ''), '设播放速率 之外出现裸写点').not.toMatch(/视频\.playbackRate = /)
  })
})
