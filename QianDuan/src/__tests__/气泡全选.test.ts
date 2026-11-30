import { defineComponent, h } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { use气泡全选 } from '@/composables/use气泡全选'

const 宿主 = defineComponent({
  setup() {
    use气泡全选()
    return () => h('div')
  },
})

const yiGuaZai: VueWrapper[] = []

function 挂载(): VueWrapper {
  const 壳 = mount(宿主, { attachTo: document.body })
  yiGuaZai.push(壳)
  return 壳
}

function 建气泡(neiRong: string, waiCeng = true): HTMLElement {
  const 行 = document.createElement('div')
  行.className = 'xiaoxi-xiangmu'
  const 容器 = document.createElement(waiCeng ? 'div' : 'span')
  if (waiCeng) 容器.className = 'qipao-waike'
  const 文本 = document.createElement('span')
  文本.textContent = neiRong
  容器.appendChild(文本)
  行.appendChild(容器)
  document.body.appendChild(行)
  return waiCeng ? 容器 : 行
}

function 按全选(muBiao: Element): KeyboardEvent {
  const shiJian = new KeyboardEvent('keydown', {
    key: 'a',
    ctrlKey: true,
    bubbles: true,
    cancelable: true,
  })
  muBiao.dispatchEvent(shiJian)
  return shiJian
}

function 选区文本(): string {
  return window.getSelection()?.toString() ?? ''
}

afterEach(() => {
  while (yiGuaZai.length > 0) yiGuaZai.pop()?.unmount()
  document.body.replaceChildren()
  window.getSelection()?.removeAllRanges()
})

describe('气泡内 Ctrl+A 只选中该气泡', () => {
  it('气泡内按 Ctrl+A 拦截默认行为，选区只覆盖该气泡内容', () => {
    挂载()
    建气泡('第一句话')
    const 目标气泡 = 建气泡('第二句话')
    const 目标文字 = 目标气泡.querySelector('span') as HTMLElement
    const shiJian = 按全选(目标文字)
    expect(shiJian.defaultPrevented).toBe(true)
    expect(选区文本()).toBe('第二句话')
    expect(选区文本()).not.toContain('第一句话')
  })

  it('气泡内按 Command+A 同样生效，带 Alt 时放行', () => {
    挂载()
    const 气泡 = 建气泡('苹果键')
    const 目标 = 气泡.querySelector('span') as HTMLElement
    const 苹果 = new KeyboardEvent('keydown', {
      key: 'A',
      metaKey: true,
      bubbles: true,
      cancelable: true,
    })
    目标.dispatchEvent(苹果)
    expect(苹果.defaultPrevented).toBe(true)
    expect(选区文本()).toBe('苹果键')
    window.getSelection()?.removeAllRanges()
    const 带Alt = new KeyboardEvent('keydown', {
      key: 'a',
      ctrlKey: true,
      altKey: true,
      bubbles: true,
      cancelable: true,
    })
    目标.dispatchEvent(带Alt)
    expect(带Alt.defaultPrevented).toBe(false)
    expect(选区文本()).toBe('')
  })

  it('无外框消息回落到消息项目容器', () => {
    挂载()
    const 消息项目 = 建气泡('无外框内容', false)
    const 目标 = 消息项目.querySelector('span') as HTMLElement
    const shiJian = 按全选(目标)
    expect(shiJian.defaultPrevented).toBe(true)
    expect(选区文本()).toBe('无外框内容')
  })
})

describe('输入区与空白处不被拦截', () => {
  it('图文输入区内的 Ctrl+A 交给输入框自己处理', () => {
    挂载()
    const 输入区 = document.createElement('div')
    输入区.setAttribute('data-testid', 'tuwen-shuruqu')
    输入区.setAttribute('contenteditable', 'true')
    const 内部 = document.createElement('span')
    内部.textContent = '正在输入'
    输入区.appendChild(内部)
    document.body.appendChild(输入区)
    const shiJian = 按全选(内部)
    expect(shiJian.defaultPrevented).toBe(false)
    expect(选区文本()).toBe('')
  })

  it('输入容器 .shuru-rongqi 内的 Ctrl+A 放行', () => {
    挂载()
    const 容器 = document.createElement('div')
    容器.className = 'shuru-rongqi'
    const 输入 = document.createElement('textarea')
    容器.appendChild(输入)
    document.body.appendChild(容器)
    const shiJian = 按全选(输入)
    expect(shiJian.defaultPrevented).toBe(false)
  })

  it('事件落到文档根但焦点仍在输入区时同样放行', () => {
    挂载()
    建气泡('焦点在别处')
    const 输入区 = document.createElement('div')
    输入区.setAttribute('data-testid', 'tuwen-shuruqu')
    输入区.setAttribute('contenteditable', 'true')
    输入区.tabIndex = 0
    document.body.appendChild(输入区)
    输入区.focus()
    const shiJian = 按全选(document.body)
    expect(shiJian.defaultPrevented).toBe(false)
    expect(选区文本()).toBe('')
  })

  it('页面空白处且没有点过气泡时放行，全页选择保持原生行为', () => {
    挂载()
    建气泡('已存在的消息')
    const 空白 = document.createElement('div')
    空白.textContent = '页面其他位置'
    document.body.appendChild(空白)
    const shiJian = 按全选(空白)
    expect(shiJian.defaultPrevented).toBe(false)
    expect(选区文本()).toBe('')
  })

  it('点过气泡后焦点跑到空白处，仍以最近点击的气泡兜底', () => {
    挂载()
    const 气泡 = 建气泡('兜底内容')
    const 空白 = document.createElement('div')
    空白.textContent = '旁白'
    document.body.appendChild(空白)
    气泡.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    const shiJian = 按全选(空白)
    expect(shiJian.defaultPrevented).toBe(true)
    expect(选区文本()).toBe('兜底内容')
  })

  it('最近点击的气泡被移除后不再兜底', () => {
    挂载()
    const 气泡 = 建气泡('会被删除')
    气泡.dispatchEvent(new Event('click', { bubbles: true }))
    气泡.remove()
    const 空白 = document.createElement('div')
    document.body.appendChild(空白)
    const shiJian = 按全选(空白)
    expect(shiJian.defaultPrevented).toBe(false)
  })
})

describe('监听生命周期', () => {
  it('挂载后注册捕获阶段监听，卸载时对称移除', () => {
    const 添加 = vi.spyOn(document, 'addEventListener')
    const 移除 = vi.spyOn(document, 'removeEventListener')
    const 壳 = 挂载()
    const 键按添加 = 添加.mock.calls.filter(([名称]) => 名称 === 'keydown')
    expect(键按添加.length).toBe(1)
    expect(键按添加[0][2]).toBe(true)
    壳.unmount()
    yiGuaZai.pop()
    const 键按移除 = 移除.mock.calls.filter(([名称]) => 名称 === 'keydown')
    expect(键按移除.length).toBe(1)
    expect(键按移除[0][1]).toBe(键按添加[0][1])
    expect(键按移除[0][2]).toBe(true)
    添加.mockRestore()
    移除.mockRestore()
  })

  it('卸载后气泡内 Ctrl+A 不再被拦截', () => {
    const 壳 = 挂载()
    const 气泡 = 建气泡('卸载后内容')
    const 目标 = 气泡.querySelector('span') as HTMLElement
    expect(按全选(目标).defaultPrevented).toBe(true)
    壳.unmount()
    yiGuaZai.pop()
    window.getSelection()?.removeAllRanges()
    expect(按全选(目标).defaultPrevented).toBe(false)
    expect(选区文本()).toBe('')
  })
})
