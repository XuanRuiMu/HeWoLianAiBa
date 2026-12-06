import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { 计算面板高, 面板档提升 } from '@/composables/use停靠区'
import { 读取键盘高, use键盘高度 } from '@/composables/use键盘高度'

// 需求4 契约：停靠区只有一个，键盘与面板是同一个槽的两种占用。
// 面板占位高 = max(0, 面板自然高 − 键盘高)，所以键盘收起时面板在同一帧补上，
// 不会出现「先塌到 0 再展开」的 10→0→11。

function 装视口(keJian: number, pianYi = 0, suoFang = 1, buJu = 800): void {
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: buJu })
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: {
      height: keJian,
      offsetTop: pianYi,
      scale: suoFang,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    },
  })
}

function 焦点到输入框(): HTMLElement {
  const kuang = document.createElement('div')
  kuang.contentEditable = 'true'
  kuang.setAttribute('contenteditable', 'true')
  kuang.tabIndex = 0
  document.body.appendChild(kuang)
  kuang.focus()
  return kuang
}

function 挂键盘探针() {
  const 探针 = defineComponent({
    setup() {
      use键盘高度()
      return () => h('div', String(读取键盘高()))
    },
  })
  return mount(探针, { attachTo: document.body })
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('停靠区高度桥接', () => {
  it('键盘在时面板只补差，两者高度之和恒等于面板自然高', () => {
    expect(计算面板高(250, 'yi', 220)).toBe(30)
    expect(计算面板高(250, 'yi', 0)).toBe(250)
    expect(计算面板高(250, 'yi', 250)).toBe(0)
    expect(计算面板高(250, 'yi', 320)).toBe(0)
  })

  it('面板关着时高度恒为 0，与键盘无关', () => {
    expect(计算面板高(300, 'wu', 0)).toBe(0)
    expect(计算面板高(300, 'wu', 200)).toBe(0)
  })

  it('只有一个面板档同时成立', () => {
    expect(面板档提升(true, true)).toBe('yi')
    expect(面板档提升(false, true)).toBe('er')
    expect(面板档提升(false, false)).toBe('wu')
  })
})

describe('键盘可见性单一来源', () => {
  it('可编辑元素获得焦点且可视高收缩时给出键盘高度', async () => {
    const 框 = 焦点到输入框()
    expect(document.activeElement).toBe(框)
    装视口(580)
    const 探针 = 挂键盘探针()
    try {
      window.dispatchEvent(new Event('resize'))
      await 探针.vm.$nextTick()
      expect(读取键盘高()).toBe(220)
    } finally {
      探针.unmount()
    }
  })

  it('捏合缩放不当作键盘', async () => {
    焦点到输入框()
    装视口(400, 0, 1.8)
    const 探针 = 挂键盘探针()
    try {
      window.dispatchEvent(new Event('resize'))
      await 探针.vm.$nextTick()
      expect(读取键盘高()).toBe(0)
    } finally {
      探针.unmount()
    }
  })

  it('resizes-content 型浏览器靠布局高基线仍能判出键盘', async () => {
    焦点到输入框()
    装视口(520, 0, 1, 800)
    const 探针 = 挂键盘探针()
    try {
      window.dispatchEvent(new Event('resize'))
      await 探针.vm.$nextTick()
      expect(读取键盘高()).toBe(280)
    } finally {
      探针.unmount()
    }
  })
})
