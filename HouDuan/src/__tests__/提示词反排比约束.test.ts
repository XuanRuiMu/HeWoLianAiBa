import { describe, expect, it } from 'vitest'
import { gouJianDiYiCeng } from '../services/Prompt构建器'

const diYiCeng = gouJianDiYiCeng()

describe('提示词层：反排比具体化硬约束', () => {
  it('明确禁止把内容归纳成三个词/几个词/X不X并列清单', () => {
    expect(diYiCeng).toContain('三个词')
    expect(diYiCeng).toContain('几个词')
    expect(diYiCeng).toContain('并列清单')
  })

  it('明确要求问喜不喜欢/推不推荐时顺着说一部、一句理由，不给总结陈词', () => {
    expect(diYiCeng).toContain('推不推荐')
    expect(diYiCeng).toContain('一句理由')
    expect(diYiCeng).toContain('总结陈词')
  })

  it('明确要求一句话说完就停，不收尾、不总结自己刚说过的话', () => {
    expect(diYiCeng).toContain('一句话说完就停')
    expect(diYiCeng).toContain('不收尾')
    expect(diYiCeng).toContain('不总结自己刚说过的话')
  })

  it('三条具体约束都落在第一层末段，位于原则性禁令之后', () => {
    const yuanZeJinLing = diYiCeng.indexOf('别把每条都写成共情在前')
    expect(yuanZeJinLing).toBeGreaterThan(-1)
    const GangXingYueShu = diYiCeng.indexOf('别把任何东西归纳成')
    expect(GangXingYueShu).toBeGreaterThan(yuanZeJinLing)
    const moWei = diYiCeng.indexOf('没敲定')
    expect(GangXingYueShu).toBeLessThan(moWei)
  })
})
