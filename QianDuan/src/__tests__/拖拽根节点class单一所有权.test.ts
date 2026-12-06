import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// 需求3：可拖拽卡片根节点的 class 单一所有权归 SortableJS，Vue 只写 data-*。

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 战绩页 = 读('views/过往战绩.vue')
const 分类管理 = 读('components/战绩分类管理.vue')
const 背景设置 = 读('components/聊天背景设置.vue')

function 取根标签(源: string, 静态类名: string): string {
  const 位 = 源.indexOf(`class="${静态类名}"`)
  expect(位, `找不到 ${静态类名} 根节点`).toBeGreaterThan(-1)
  const 起 = 源.lastIndexOf('<', 位)
  const 末 = 源.indexOf('>', 位)
  return 源.slice(起, 末 + 1)
}

describe('可拖拽卡片根节点不挂响应式绑定', () => {
  it('过往战绩卡片用 data-* 表达选中与扶正', () => {
    const 标签 = 取根标签(战绩页, 'zhanji-kapian')
    expect(标签).not.toContain(':class')
    expect(标签).not.toContain(':style')
    expect(标签).toContain(':data-xuan-zhong=')
    expect(标签).toContain(':data-fu-zheng=')
    expect(战绩页).toContain(".zhanji-kapian[data-xuan-zhong='true'] > .zhanji-kapian-nei")
    expect(战绩页).toContain(".zhanji-kapian[data-fu-zheng='true'] > .zhanji-kapian-nei")
  })

  it('战绩分类标签用 data-jihuo 表达当前分类', () => {
    const 标签 = 取根标签(分类管理, 'fenlei-biao-qian')
    expect(标签).not.toContain(':class')
    expect(标签).toContain(':data-jihuo=')
    expect(分类管理).toContain(".fenlei-biao-qian[data-jihuo='true']")
    expect(分类管理).not.toContain('fenlei-biao-qian--jihuo')
  })

  it('聊天背景卡用 data-xuan 表达当前背景', () => {
    const 位 = 背景设置.indexOf(`:data-xuan="是否当前(模式.键, 项) ? 'true' : 'false'"`)
    expect(位).toBeGreaterThan(-1)
    const 起 = 背景设置.lastIndexOf('<div', 位)
    const 标签 = 背景设置.slice(起, 背景设置.indexOf('>', 位))
    expect(标签).not.toContain('bei-jing-ka--xuan')
    expect(背景设置).toContain(".bei-jing-ka[data-xuan='true']")
  })

  it('原位占位样式仍挂在 sortable-ghost 上，不随状态类迁移丢失', () => {
    expect(战绩页).toContain('.zhanji-kapian.sortable-ghost')
    expect(战绩页).toContain('.zhanji-kapian.sortable-ghost > *')
    expect(背景设置).toContain('.bei-jing-ka--tu.sortable-ghost')
  })
})
