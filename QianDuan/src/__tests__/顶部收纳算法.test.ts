import { describe, expect, it } from 'vitest'
import { 计算顶栏布局, type 顶栏布局候选 } from '@/config/顶部菜单优先级'

const 常驻: 顶栏布局候选[] = [
  { 标识: 'yongHu', 所属: '右', 编号: 1, 常驻: true, 宽: 116 },
  { 标识: 'gengDuo', 所属: '左', 编号: 2, 常驻: true, 宽: 36 },
]

function 造候选(表: Array<[string, '左' | '中' | '右', number, number]>): 顶栏布局候选[] {
  return [
    ...常驻,
    ...表.map(([标识, 所属, 编号, 宽]) => ({ 标识, 所属, 编号, 常驻: false, 宽 })),
  ]
}

const 聊天页候选 = 造候选([
  ['junShi', '左', 3, 96],
  ['biaoTi', '中', 4, 260],
  ['zhuTi', '右', 5, 36],
  ['tongZhi', '右', 6, 36],
  ['banBen', '右', 10, 62],
  ['shengYin', '右', 11, 36],
  ['fanKui', '右', 13, 36],
])

function 布局(可用宽: number, 候选 = 聊天页候选) {
  return 计算顶栏布局({
    可用宽,
    列间距: 12,
    组间距: 8,
    候选,
    标题宽: 260,
    标题最小宽: 88,
  })
}

describe('顶栏收纳算法', () => {
  it('左右两栏各按自身需求占位，右栏宽、左栏窄也能同时放下', () => {
    const 结果 = 布局(1100)
    expect([...结果.可见]).toEqual(
      expect.arrayContaining(['gengDuo', 'junShi', 'tongZhi', 'banBen', 'shengYin', 'fanKui', 'yongHu']),
    )
    expect(结果.左宽).toBe(36 + 8 + 96)
    expect(结果.右宽).toBe(116 + 8 + 36 + 8 + 36 + 8 + 62 + 8 + 36 + 8 + 36)
    expect(结果.标题宽).toBe(260)
  })

  it('放得下绝不收：总量够时一个都不掉', () => {
    const 结果 = 布局(1400)
    const 侧栏候选 = 聊天页候选.filter((项) => 项.所属 !== '中').map((项) => 项.标识)
    expect([...结果.可见].sort()).toEqual(侧栏候选.sort())
    expect(结果.标题宽).toBe(260)
  })

  it('低优先级先收：越窄掉的编号越大，常驻与高优先级留到最后', () => {
    const 宽序列 = [1100, 900, 760, 700, 620, 520, 420]
    let 上一轮 = Number.POSITIVE_INFINITY
    for (const 宽 of 宽序列) {
      const 结果 = 布局(宽)
      const 可见标识 = new Set(结果.可见)
      const 掉队编号 = 聊天页候选
        .filter((项) => !项.常驻 && 项.所属 !== '中' && !可见标识.has(项.标识))
        .map((项) => 项.编号)
      if (掉队编号.length > 0) {
        expect(Math.max(...掉队编号), `${宽}px 掉的最大编号`).toBeLessThanOrEqual(上一轮)
        上一轮 = Math.max(...掉队编号)
      }
      expect(可见标识.has('gengDuo')).toBe(true)
      expect(可见标识.has('yongHu')).toBe(true)
    }
  })

  it('标题不与两侧重叠：居中安全宽之外的余量不发给标题', () => {
    for (const 宽 of [600, 760, 900, 1200]) {
      const 结果 = 布局(宽)
      if (结果.标题宽 === 0) continue
      const 安全宽 = 宽 - Math.max(结果.左宽, 结果.右宽) * 2 - 12 * 2
      expect(结果.标题宽).toBeLessThanOrEqual(安全宽 + 0.001)
      expect(结果.左宽 + 结果.右宽 + 12 * 2 + 结果.标题宽).toBeLessThanOrEqual(宽)
    }
  })

  it('同一输入反复计算得到同一结果，不会越收越少', () => {
    const 首 = 布局(660)
    for (let 次 = 0; 次 < 5; 次 += 1) {
      const 又 = 布局(660)
      expect([...又.可见].sort()).toEqual([...首.可见].sort())
      expect(又.标题宽).toBe(首.标题宽)
    }
  })

  it('没有标题时把空间全给两侧', () => {
    const 结果 = 计算顶栏布局({
      可用宽: 600,
      列间距: 12,
      组间距: 8,
      候选: 常驻.concat([
        { 标识: 'junShi', 所属: '左', 编号: 3, 常驻: false, 宽: 96 },
        { 标识: 'tongZhi', 所属: '右', 编号: 6, 常驻: false, 宽: 36 },
      ]),
      标题宽: 0,
      标题最小宽: 88,
    })
    expect(结果.标题宽).toBe(0)
    expect([...结果.可见]).toEqual(expect.arrayContaining(['junShi', 'tongZhi']))
  })
})
