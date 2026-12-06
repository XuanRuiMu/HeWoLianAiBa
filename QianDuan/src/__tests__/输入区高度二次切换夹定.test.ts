import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import 图文输入区 from '@/components/聊天/图文输入区.vue'

const 折叠上限 = 40
const 展开上限 = 200
const 内容高 = 216
const 单行内容高 = 35

const 原取样式 = window.getComputedStyle

function 装样式桩(): void {
  vi.stubGlobal('getComputedStyle', (yuanSu: Element) => {
    const 元素 = yuanSu as HTMLElement
    const 内联上限 = 元素.style.maxHeight
    const 上限 =
      内联上限 === 'none'
        ? 'none'
        : 内联上限 || `${元素.classList.contains('zhan-kai') ? 展开上限 : 折叠上限}px`
    return {
      maxHeight: 上限,
      minHeight: `${单行内容高}px`,
      lineHeight: '20px',
      fontSize: '16px',
      paddingTop: '8px',
      paddingBottom: '8px',
      transitionDuration: '0.24s',
    } as unknown as CSSStyleDeclaration
  })
}

function 挂载() {
  const 包 = mount(图文输入区, {
    props: {
      kuaiLieBiao: [],
      wenBen: '很长的内容',
      guangBiao: { kuaiId: '', pianYi: 0 },
      zhanWeiFu: '输入消息',
      zuiDaChangDu: 500,
      zhanKai: false,
    },
    attachTo: document.body,
  })
  const 编辑区 = 包.get('[data-testid="tuwen-shuruqu"]').element as HTMLElement
  Object.defineProperty(编辑区, 'scrollHeight', { configurable: true, get: () => 内容高 })
  编辑区.getBoundingClientRect = () =>
    ({ height: 100, width: 300, top: 0, left: 0, bottom: 100, right: 300, x: 0, y: 0 }) as DOMRect
  return { 包, 编辑区 }
}

async function 切到(包: ReturnType<typeof 挂载>['包'], zhanKai: boolean): Promise<void> {
  await 包.setProps({ zhanKai })
  await 包.vm.$nextTick()
  await 包.vm.$nextTick()
}

describe('输入区高度过渡二次切换只夹到当前 CSS 上限', () => {
  afterEach(() => {
    vi.stubGlobal('getComputedStyle', 原取样式)
    vi.unstubAllGlobals()
  })

  it('上一轮残留 max-height:none 时，第二次切换仍夹到折叠上限而不是滚动全高', async () => {
    装样式桩()
    const { 包, 编辑区 } = 挂载()
    try {
      await 切到(包, true)
      expect(编辑区.style.maxHeight, '展开过渡期内联上限让位给过渡').toBe('none')
      expect(parseFloat(编辑区.style.height)).toBe(展开上限)

      await 切到(包, false)
      expect(编辑区.style.height, '收起终高必须夹到折叠上限').toBe(`${折叠上限}px`)
      expect(parseFloat(编辑区.style.height), '不得读成 max-height:none 的滚动全高').not.toBe(
        内容高,
      )
    } finally {
      包.unmount()
    }
  })

  it('连续三次切换都以当前 CSS 上限收尾，展开上限同样生效', async () => {
    装样式桩()
    const { 包, 编辑区 } = 挂载()
    try {
      await 切到(包, true)
      await 切到(包, false)
      expect(parseFloat(编辑区.style.height)).toBe(折叠上限)
      await 切到(包, true)
      expect(编辑区.style.height).toBe(`${展开上限}px`)
      expect(parseFloat(编辑区.style.height)).toBe(Math.min(内容高, 展开上限))
    } finally {
      包.unmount()
    }
  })

  it('重定向过渡时浏览器派发的过渡取消不得摘掉新一轮的内联高度', async () => {
    装样式桩()
    const { 包, 编辑区 } = 挂载()
    try {
      await 切到(包, true)
      ;(编辑区 as HTMLElement & { getAnimations?: () => unknown[] }).getAnimations = () => [
        { transitionProperty: 'height', playState: 'running' },
      ]
      编辑区.dispatchEvent(new Event('transitioncancel'))
      await 包.vm.$nextTick()
      expect(编辑区.style.height, '新一轮还在跑时取消事件必须忽略').toBe(`${展开上限}px`)
      expect(编辑区.style.maxHeight).toBe('none')

      ;(编辑区 as HTMLElement & { getAnimations?: () => unknown[] }).getAnimations = () => []
      编辑区.dispatchEvent(new Event('transitioncancel'))
      await 包.vm.$nextTick()
      expect(编辑区.style.height).toBe('')
    } finally {
      包.unmount()
    }
  })

  it('上一轮迟到的过渡结束不得打断新一轮收拢，真正落位后才清内联高度', async () => {
    装样式桩()
    const { 包, 编辑区 } = 挂载()
    try {
      await 切到(包, true)
      const 完成 = new Event('transitionend')
      Object.defineProperty(完成, 'propertyName', { value: 'height' })

      编辑区.dispatchEvent(完成)
      await 包.vm.$nextTick()
      expect(编辑区.style.height, '过渡未落位就收到旧事件时必须保住内联高度').toBe(`${展开上限}px`)
      expect(编辑区.style.maxHeight).toBe('none')

      编辑区.getBoundingClientRect = () =>
        ({ height: 展开上限, width: 300, top: 0, left: 0, bottom: 0, right: 300, x: 0, y: 0 }) as DOMRect
      编辑区.dispatchEvent(完成)
      await 包.vm.$nextTick()
      expect(编辑区.style.height).toBe('')
      expect(编辑区.style.maxHeight).toBe('')
    } finally {
      包.unmount()
    }
  })
})
