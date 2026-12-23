import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import 消息行 from '@/components/聊天/消息行.vue'
import 气泡容器 from '@/components/聊天/气泡容器.vue'
import 文本内联 from '@/components/聊天/文本内联.vue'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 消息行源 = 读('components/聊天/消息行.vue')
const 文本内联源 = 读('components/聊天/文本内联.vue')
const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')

const 已挂载: VueWrapper[] = []

function 造消息行(文本: string, 选项: { 本人?: boolean; 可重编?: boolean; 撤回文本?: string } = {}) {
  return h(
    消息行,
    {
      shiBenRen: 选项.本人 === true,
      xianShiTouXiang: true,
      moRenZi: '?',
      shenFen: 选项.本人 ? 'yonghu' : 'jiaose',
      cheHuiWenBen: 选项.撤回文本 ?? '',
      keChongBian: 选项.可重编 === true,
    },
    {
      default: () =>
        h(气泡容器, { shiBenRen: 选项.本人 === true }, { default: () => h(文本内联, { neiRong: 文本 }) }),
    },
  )
}

function 挂载两行(选项: { 第二行撤回?: boolean } = {}) {
  const 壳 = defineComponent({
    setup() {
      return () =>
        h('div', { class: 'xiaoxi-liebiao' }, [
          造消息行('第一段消息内容'),
          选项.第二行撤回
            ? 造消息行('', { 撤回文本: '对方撤回了一条消息', 可重编: true })
            : 造消息行('第二段消息内容', { 本人: true }),
        ])
    },
  })
  const 包 = mount(壳, { attachTo: document.body })
  已挂载.push(包)
  return 包
}

function 跨行选区(根元素: HTMLElement): Selection {
  const 片段 = 根元素.querySelectorAll('.wenben-neilian-wenzi')
  const 起节点 = 片段[0]?.firstChild
  const 止节点 = 片段[1]?.firstChild
  if (!起节点 || !止节点) throw new Error('缺少可选中文字片段')
  const 范围 = document.createRange()
  范围.setStart(起节点, 0)
  范围.setEnd(止节点, 止节点.textContent?.length ?? 0)
  const 选区 = window.getSelection()
  if (!选区) throw new Error('无选区能力')
  选区.removeAllRanges()
  选区.addRange(范围)
  return 选区
}

function 单行选区(根元素: HTMLElement): Selection {
  const 节点 = 根元素.querySelector('.wenben-neilian-wenzi')?.firstChild
  if (!节点) throw new Error('缺少可选中文字片段')
  const 范围 = document.createRange()
  范围.setStart(节点, 0)
  范围.setEnd(节点, 节点.textContent?.length ?? 0)
  const 选区 = window.getSelection()
  if (!选区) throw new Error('无选区能力')
  选区.removeAllRanges()
  选区.addRange(范围)
  return 选区
}

function 按下(目标: Element, button = 0): MouseEvent {
  const 事件 = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button })
  目标.dispatchEvent(事件)
  return 事件
}

function 选区文本(): string {
  return window.getSelection()?.toString() ?? ''
}

afterEach(() => {
  while (已挂载.length > 0) 已挂载.pop()?.unmount()
  document.body.replaceChildren()
  window.getSelection()?.removeAllRanges()
})

describe('聊天文本选中后点击背景取消选中', () => {
  it('跨两条消息选中文本后，在消息行背景按下鼠标立刻取消选中', () => {
    const 包 = 挂载两行()
    const 行们 = 包.element.querySelectorAll('.xiaoxi-xiangmu')
    const 选区 = 跨行选区(包.element as HTMLElement)
    expect(选区文本()).toContain('第一段消息内容')
    expect(选区文本()).toContain('第二段消息内容')
    按下(行们[0] as Element)
    expect(选区.rangeCount).toBe(0)
    expect(选区文本()).toBe('')
  })

  it('单条消息内选中文本后，在消息行背景按下鼠标同样立刻取消选中', () => {
    const 包 = 挂载两行()
    const 行们 = 包.element.querySelectorAll('.xiaoxi-xiangmu')
    const 选区 = 单行选区(包.element as HTMLElement)
    expect(选区文本()).toBe('第一段消息内容')
    按下(行们[0] as Element)
    expect(选区.rangeCount).toBe(0)
    expect(选区文本()).toBe('')
  })

  it('跨两条消息选中文本后，在头像上按下鼠标立刻取消选中', () => {
    const 包 = 挂载两行()
    const 头像 = 包.element.querySelector('.xiaoxi-wei .touxiang')
    expect(头像).not.toBeNull()
    const 选区 = 跨行选区(包.element as HTMLElement)
    按下(头像 as Element)
    expect(选区.rangeCount).toBe(0)
    expect(选区文本()).toBe('')
  })

  it('点击另一条消息的气泡文字不抢浏览器原生处理，选区保持到浏览器接管', () => {
    const 包 = 挂载两行()
    const 片段 = 包.element.querySelectorAll('.wenben-neilian-wenzi')
    const 选区 = 跨行选区(包.element as HTMLElement)
    const 事件 = 按下(片段[1] as Element)
    expect(事件.defaultPrevented).toBe(false)
    expect(选区.rangeCount).toBe(1)
    expect(选区文本()).toContain('第二段消息内容')
  })

  it('点击气泡外框内边距不抢浏览器原生处理', () => {
    const 包 = 挂载两行()
    const 气泡 = 包.element.querySelector('.qipao-neirong')
    const 选区 = 跨行选区(包.element as HTMLElement)
    按下(气泡 as Element)
    expect(选区.rangeCount).toBe(1)
  })

  it('点击行内 contenteditable 输入区域不清选区，输入交互不受影响', () => {
    const 壳 = defineComponent({
      setup() {
        return () =>
          h('div', { class: 'xiaoxi-liebiao' }, [
            造消息行('第一段消息内容'),
            h(消息行, { xianShiTouXiang: false }, {
              default: () => h('div', { class: 'shuru-kuang', contenteditable: 'true' }, '正在输入'),
            }),
          ])
      },
    })
    const 包 = mount(壳, { attachTo: document.body })
    已挂载.push(包)
    const 输入 = 包.element.querySelector('.shuru-kuang') as HTMLElement
    const 片段 = 包.element.querySelector('.wenben-neilian-wenzi')?.firstChild
    if (!片段 || !输入.firstChild) throw new Error('缺少选区节点')
    const 范围 = document.createRange()
    范围.setStart(片段, 0)
    范围.setEnd(输入.firstChild, 输入.firstChild.textContent?.length ?? 0)
    const 选区 = window.getSelection()
    if (!选区) throw new Error('无选区能力')
    选区.removeAllRanges()
    选区.addRange(范围)
    按下(输入)
    expect(选区.rangeCount).toBe(1)
  })

  it('点击行内撤回重编按钮清选区，且按钮点击事件照常触发', async () => {
    const 包 = 挂载两行({ 第二行撤回: true })
    const 按钮 = 包.element.querySelector('.chehui-chongbian-lianjie') as HTMLButtonElement
    expect(按钮).not.toBeNull()
    const 选区 = 单行选区(包.element as HTMLElement)
    按下(按钮)
    expect(选区.rangeCount).toBe(0)
    按钮.click()
    await Promise.resolve()
    const 行们 = 包.findAllComponents(消息行)
    expect(行们[1]?.emitted('chongXinBianJi')).toHaveLength(1)
  })

  it('非主键按下（右键）不清选区，右键菜单复制选区文本不受影响', () => {
    const 包 = 挂载两行()
    const 行们 = 包.element.querySelectorAll('.xiaoxi-xiangmu')
    const 选区 = 跨行选区(包.element as HTMLElement)
    按下(行们[0] as Element, 2)
    expect(选区.rangeCount).toBe(1)
    expect(选区文本()).toContain('第一段消息内容')
  })

  it('没有选区或选区折叠时在行背景按下不报错', () => {
    const 包 = 挂载两行()
    const 行们 = 包.element.querySelectorAll('.xiaoxi-xiangmu')
    expect(() => 按下(行们[0] as Element)).not.toThrow()
    expect(window.getSelection()?.rangeCount ?? 0).toBe(0)

    const 节点 = 包.element.querySelector('.wenben-neilian-wenzi')?.firstChild
    if (!节点) throw new Error('缺少可选中文字片段')
    const 范围 = document.createRange()
    范围.setStart(节点, 2)
    范围.setEnd(节点, 4)
    范围.collapse(true)
    const 选区 = window.getSelection()
    if (!选区) throw new Error('无选区能力')
    选区.removeAllRanges()
    选区.addRange(范围)
    expect(选区.isCollapsed).toBe(true)
    expect(选区.rangeCount).toBe(1)
    expect(() => 按下(行们[0] as Element)).not.toThrow()
    expect(选区.rangeCount).toBe(1)
    expect(选区.isCollapsed).toBe(true)
    expect(选区文本()).toBe('')
  })
})

describe('聊天页与好友聊天页同源处理契约', () => {
  it('消息行根容器挂 mousedown 清选区处理，并保留原有 user-select 分工', () => {
    expect(消息行源).toContain('@mousedown=')
    expect(消息行源).toContain('removeAllRanges')
    expect(消息行源).toContain('user-select: none')
    expect(消息行源).toContain('user-select: text')
    expect(消息行源).toContain('.qipao-waike')
    expect(消息行源).toContain('closest(')
  })

  it('AI 聊天页与好友聊天页都通过共享消息行组件处理', () => {
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页).toContain("import XiaoXiHang from '@/components/聊天/消息行.vue'")
      expect(页).toContain('<XiaoXiHang')
    }
  })

  it('文本内联不把文字片段设为不可选中', () => {
    expect(文本内联源).not.toContain('user-select: none')
    expect(文本内联源).not.toContain('-webkit-user-select: none')
  })
})
