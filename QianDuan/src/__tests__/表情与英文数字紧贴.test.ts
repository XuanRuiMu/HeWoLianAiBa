import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import 气泡容器 from '@/components/聊天/气泡容器.vue'
import 文本内联 from '@/components/聊天/文本内联.vue'
import { qieFenWenBenWeiXinBiaoQing } from '@/utils/微信小表情渲染'

const 空白正则 = /^[ \t\r\n\u3000]+$/

const 微信用例: Array<[string, string]> = [
  ['晚安😊', '晚安😊'],
  ['OK👍', 'OK👍'],
  ['2026🎉', '2026🎉'],
  ['hello [微笑] world', 'hello  world'],
  ['OK[OK]', 'OK'],
  ['🎉2026[666]', '🎉2026'],
]

function 挂载(neiRong: string) {
  const 包 = mount(气泡容器, { props: {}, slots: { default: () => h(文本内联, { neiRong }) } })
  const 行 = 包.get('.wenben-neilian').element as HTMLElement
  return { 包, 行 }
}

function 取段元素(行: HTMLElement): HTMLElement[] {
  return Array.from(行.children as HTMLCollectionOf<HTMLElement>).filter(
    (元素) =>
      元素.classList.contains('wenben-neilian-wenzi') || 元素.classList.contains('wenben-neilian-biaoqing-kuai'),
  )
}

function 取段层文本节点(行: HTMLElement): Text[] {
  return Array.from(行.childNodes).filter((节点): 节点 is Text => 节点.nodeType === 3)
}

describe('表情与英文数字之间不留空格', () => {
  it.each(微信用例)('渲染 %s 时行内没有带空白的文本节点', (neiRong, qiWangWenZi) => {
    const { 包, 行 } = 挂载(neiRong)
    const 带空白节点 = 取段层文本节点(行).filter((节点) => (节点.textContent ?? '') !== '')
    expect(带空白节点).toHaveLength(0)
    expect(行.textContent).toBe(qiWangWenZi)
    包.unmount()
  })

  it.each(微信用例)('渲染 %s 时文字段与表情段之间只有零宽锚点', (neiRong) => {
    const { 包, 行 } = 挂载(neiRong)
    const 段元素 = 取段元素(行)
    expect(段元素.length).toBeGreaterThan(0)
    for (const 节点 of 取段层文本节点(行)) {
      expect(节点.textContent).toBe('')
      expect(节点.length).toBe(0)
    }
    for (let 序 = 1; 序 < 段元素.length; 序 += 1) {
      let 前驱: Node | null = 段元素[序].previousSibling
      while (前驱 && 前驱.nodeType === 3 && (前驱.textContent ?? '') === '') 前驱 = 前驱.previousSibling
      expect(前驱).toBe(段元素[序 - 1])
    }
    包.unmount()
  })

  it.each(微信用例)('切片拼回与原文逐字相等，不增删任何空格', (neiRong) => {
    const 拼回 = qieFenWenBenWeiXinBiaoQing(neiRong)
      .map((片段) => (片段.leiXing === 'weiXinBiaoQing' ? `[${片段.neiRong}]` : 片段.neiRong))
      .join('')
    expect(拼回).toBe(neiRong)
  })

  it('原文自带的空格原样落在文字段里', () => {
    const { 包, 行 } = 挂载('hello [微笑] world')
    const 段元素 = 取段元素(行)
    expect(段元素[0].textContent).toBe('hello ')
    expect(段元素[2].textContent).toBe(' world')
    expect(行.textContent).toBe('hello  world')
    包.unmount()
  })

  it('中文与表情之间原本的空格也原样保留', () => {
    const { 包, 行 } = 挂载('晚安 [微笑] 好梦')
    expect(行.textContent).toBe('晚安  好梦')
    expect(取段元素(行)[0].textContent).toBe('晚安 ')
    包.unmount()
  })
})
