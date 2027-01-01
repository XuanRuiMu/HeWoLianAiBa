import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import 图文输入区 from '@/components/聊天/图文输入区.vue'
import 输入工具栏 from '@/components/聊天/输入工具栏.vue'
import { 按档解析全部, 声明块清单 } from './主题令牌真源'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 输入区源 = 读('components/聊天/图文输入区.vue')
const 输入栏源 = 读('components/聊天/输入工具栏.vue')
const 令牌源 = 读('styles/设计令牌.css')

let 内容高 = 216

const 块们 = 声明块清单()
const 浅色 = 按档解析全部('light', 块们)
const 深色 = 按档解析全部('dark', 块们)

function 展开令牌(式: string, 表: Map<string, string>, 深度 = 0): string {
  const 命中 = /var\(\s*(--[a-z0-9-]+)\s*\)/.exec(式)
  if (!命中) return 式
  if (深度 >= 10) throw new Error(`var() 嵌套过深：${式}`)
  const 值 = 表.get(命中[1])
  if (值 === undefined) throw new Error(`未定义令牌 ${命中[1]}`)
  return 展开令牌(式.replace(命中[0], 值), 表, 深度 + 1)
}

function 求值(式: string): number {
  const 记号 = 式.match(/\d*\.?\d+|\+|\-|\*|\/|\(|\)/g) ?? []
  let 位 = 0
  const 因子 = (): number => {
    const 当 = 记号[位]
    if (当 === '(') {
      位++
      const 值 = 加减()
      if (记号[位] !== ')') throw new Error(`括号不匹配：${式}`)
      位++
      return 值
    }
    if (当 === undefined || !/^\d*\.?\d+$/.test(当)) throw new Error(`无法求值：${式}`)
    位++
    return Number(当)
  }
  const 乘除 = (): number => {
    let 值 = 因子()
    while (记号[位] === '*' || 记号[位] === '/') {
      const 算 = 记号[位++]
      值 = 算 === '*' ? 值 * 因子() : 值 / 因子()
    }
    return 值
  }
  const 加减 = (): number => {
    let 值 = 乘除()
    while (记号[位] === '+' || 记号[位] === '-') {
      const 算 = 记号[位++]
      值 = 算 === '+' ? 值 + 乘除() : 值 - 乘除()
    }
    return 值
  }
  const 结果 = 加减()
  if (位 !== 记号.length) throw new Error(`求值残留：${式}`)
  return 结果
}

function 求几何(原始: string): number {
  const 展开 = 展开令牌(原始, 浅色)
  const 净 = 展开.replace(/calc\(/g, '(').replace(/px/g, '')
  const 值 = 求值(净)
  if (!Number.isFinite(值)) throw new Error(`求值失败：${原始}`)
  return 值
}

function 取规则(源: string, xuanZeQi: string): string {
  const 命中 = new RegExp(`${xuanZeQi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[^}]*\\}`).exec(源)
  return 命中 ? 命中[0] : ''
}

function 取声明(规则: string, shuXing: string): string {
  const 命中 = new RegExp(`(?:^|[{;\\s])${shuXing}\\s*:\\s*([^;]+);`).exec(规则)
  return 命中 ? 命中[1].trim() : ''
}

function 取块体(源: string, 起: number): string {
  let 层 = 1
  for (let 位 = 起; 位 < 源.length; 位++) {
    if (源[位] === '{') 层++
    else if (源[位] === '}') {
      层--
      if (层 === 0) return 源.slice(起, 位)
    }
  }
  return ''
}

const 令牌名 = (值: string): string => {
  const 命中 = /^var\(\s*(--[a-z0-9-]+)\s*\)$/.exec(值)
  if (!命中) throw new Error(`不是纯令牌引用：${值}`)
  return 命中[1]
}

function 外高(规则: string): number {
  const 盒 = 取声明(规则, 'box-sizing')
  const 边 = 取声明(规则, 'border')
  const 边宽 = 边 && 边 !== 'none' ? 求几何(边.split(/\s+/)[0]) : 0
  const 高 = 取声明(规则, 'height') || 取声明(规则, 'min-height')
  expect(高, '控件外壳必须有高度声明').not.toBe('')
  const 内 = 求几何(高)
  return 盒 === 'border-box' ? 内 : 内 + 边宽 * 2
}

describe('文本输入框与语音待机框外高完全相等', () => {
  it('总高令牌只声明一次：单行高度 + 两侧边框，深浅两档同值', () => {
    const 出现 = [...令牌源.matchAll(/--shuru-tiao-zong-gao\s*:/g)].length
    expect(出现, '总高令牌必须全文件只声明一次（共用 :root）').toBe(1)
    const 值 = 浅色.get('--shuru-tiao-zong-gao') ?? ''
    expect(值, '浅色档缺总高令牌').not.toBe('')
    expect(深色.get('--shuru-tiao-zong-gao'), '深浅两档总高不一致').toBe(值)
    expect(值).toContain('var(--shuru-changtai-gao-du)')
    expect(值).toContain('var(--shuru-kuang-biankuang) * 2')
    expect(求几何(值)).toBeCloseTo(
      求几何('var(--shuru-changtai-gao-du)') + 求几何('var(--shuru-kuang-biankuang)') * 2,
      6,
    )
  })

  it('两态外壳都只引用同一总高令牌，且边框同源挂在外壳', () => {
    const 文本壳 = 取规则(输入区源, '.shuru-kuang-waike')
    const 语音壳 = 取规则(输入栏源, '.yuyin-zhunbei-waike')
    expect(文本壳, '文本外壳规则缺失').not.toBe('')
    expect(语音壳, '语音外壳规则缺失').not.toBe('')
    for (const [名, 规则] of [
      ['文本外壳', 文本壳],
      ['语音外壳', 语音壳],
    ] as const) {
      expect(取声明(规则, 'min-height') || 取声明(规则, 'height'), `${名}未消费总高令牌`).toBe(
        'var(--shuru-tiao-zong-gao)',
      )
      expect(取声明(规则, 'border'), `${名}边框未挂外壳`).toBe(
        'var(--shuru-kuang-biankuang) solid var(--shuru-quyu-biankuang)',
      )
      expect(取声明(规则, 'border-radius'), `${名}圆角不同源`).toBe('var(--shuru-kuang-yuanjiao)')
      expect(取声明(规则, 'box-sizing'), `${名}盒模型口径必须显式`).toBe('border-box')
    }
  })

  it('语音待机按钮自身无边框无高度字面量，几何全部交给外壳', () => {
    const 按钮 = 取规则(输入栏源, '.yuyin-zhunbei-an')
    expect(按钮, '语音待机按钮规则缺失').not.toBe('')
    expect(取声明(按钮, 'border')).toBe('none')
    expect(取声明(按钮, 'height')).toBe('')
    expect(取声明(按钮, 'min-height')).toBe('')
    expect(按钮).not.toContain('--shuru-kuang-biankuang')
    expect(输入栏源).not.toMatch(/\bheight:\s*3[56]px/)
    expect(输入区源).not.toMatch(/\bmin-height:\s*3[56]px/)
  })

  it('桌面与窄屏都没有第二处高度覆盖，两态在任何断点下同源', () => {
    for (const [名, 源] of [
      ['图文输入区', 输入区源],
      ['输入工具栏', 输入栏源],
    ] as const) {
      for (const 断点 of [...源.matchAll(/@media[^{]*\{/g)]) {
        const 起 = (断点.index ?? 0) + 断点[0].length
        const 段 = 取块体(源, 起)
        expect(段.length, `${名} 的 ${断点[0].trim()} 块体解析失败`).toBeGreaterThan(0)
        expect(段, `${名} 的 ${断点[0].trim()} 内改了高度，破坏两态一致`).not.toMatch(
          /(?:^|[{;\s])(?:min-)?height\s*:/,
        )
      }
    }
  })

  it('窄屏不再给语音待机按钮换字号与字距，任何断点下与文本框同字同高', () => {
    const 按钮 = 取规则(输入栏源, '.yuyin-zhunbei-an')
    const 文本框 = 取规则(输入区源, '.shuru-kuang')
    expect(取声明(按钮, 'font-size'), '语音按钮必须吃文本框字号令牌').toBe(
      'var(--shuru-kuang-zihao)',
    )
    expect(取声明(文本框, 'font-size'), '文本框必须吃同一字号令牌').toBe(
      取声明(按钮, 'font-size'),
    )
    expect(取声明(按钮, 'line-height')).toBe('var(--shuru-kuang-hangao)')
    expect(求几何('var(--ziti-da)'), '旧覆盖确实比文本框字号更大，会撑高外壳').toBeGreaterThan(
      求几何('var(--shuru-kuang-zihao)'),
    )
    for (const 断点 of [...输入栏源.matchAll(/@media[^{]*\{/g)]) {
      const 起 = (断点.index ?? 0) + 断点[0].length
      const 段 = 取块体(输入栏源, 起)
      expect(段.length, `${断点[0].trim()} 块体解析失败`).toBeGreaterThan(0)
      expect(段, `${断点[0].trim()} 内改了语音待机按钮字号或字距，窄屏会两行撑高`).not.toMatch(
        /\.yuyin-zhunbei-an[^{}]*\{[^}]*(?:font-size|letter-spacing)\s*:/,
      )
    }
    expect(输入栏源, '480px 断点内不得再出现语音按钮覆盖').not.toMatch(
      /@media\s*\(\s*max-width:\s*480px\s*\)/,
    )
  })

  it('挂载两态实测：外壳可视外高相等且都等于总高令牌，边框盒模型推导一致', () => {
    const 令牌样式 = document.createElement('style')
    令牌样式.textContent = 令牌源
    document.head.appendChild(令牌样式)
    const 文本 = mount(图文输入区, {
      props: {
        kuaiLieBiao: [],
        wenBen: '',
        guangBiao: { kuaiId: '', pianYi: 0 },
        zhanWeiFu: '输入消息',
        zuiDaChangDu: 500,
      },
      attachTo: document.body,
    })
    const 语音 = mount(输入工具栏, {
      props: {
        faSongWenZi: '发送',
        luYinBiaoTi: '语音',
        biaoQingBiaoTi: '表情',
        gengDuoBiaoTi: '更多',
        luYinDaiJi: true,
      },
      attachTo: document.body,
    })
    try {
      const 文本壳 = 文本.get('.shuru-kuang-waike')
      const 语音壳 = 语音.get('.yuyin-zhunbei-waike')
      expect(文本壳.element.getBoundingClientRect().height).toBe(
        语音壳.element.getBoundingClientRect().height,
      )
      const 文本样式 = getComputedStyle(文本壳.element)
      const 语音样式 = getComputedStyle(语音壳.element)
      const 取高度 = (样式: CSSStyleDeclaration): string =>
        样式.minHeight && 样式.minHeight !== 'auto' ? 样式.minHeight : 样式.height
      const 文本高 = 取高度(文本样式)
      const 语音高 = 取高度(语音样式)
      const 令牌 = 令牌名(取声明(取规则(输入区源, '.shuru-kuang-waike'), 'min-height'))
      const 令牌值 = 求几何(`var(${令牌})`)
      expect(文本高, '文本态未消费总高令牌').toBe(`${令牌值}px`)
      expect(语音高, '语音态未消费总高令牌').toBe(文本高)
      expect(文本样式.minHeight, '文本态未消费总高令牌').toBe(`${令牌值}px`)
      expect(文本样式.boxSizing).toBe(语音样式.boxSizing)
      expect(文本样式.boxSizing).toBe('border-box')
      expect(语音壳.attributes('class')).toContain('xian-shi')
      expect(语音.find('.yuyin-zhunbei-an').exists()).toBe(true)

      const 文本外高 = 外高(取规则(输入区源, '.shuru-kuang-waike'))
      const 语音外高 = 外高(取规则(输入栏源, '.yuyin-zhunbei-waike'))
      expect(文本外高, '文本态外高与令牌推导不一致').toBeCloseTo(令牌值, 6)
      expect(语音外高, '语音态外高与令牌推导不一致').toBeCloseTo(令牌值, 6)
      expect(文本外高).toBeCloseTo(语音外高, 6)
      expect(令牌值).toBeCloseTo(36.2, 6)

      const 边宽 = 求几何('var(--shuru-kuang-biankuang)')
      const 单行内容高 = 求几何('var(--shuru-changtai-gao-du)')
      const 语音按钮 = getComputedStyle(语音.find('.yuyin-zhunbei-an').element)
      expect(语音按钮.borderTopWidth, '语音按钮自身不再画边框').toBe('0px')
      expect(语音按钮.paddingTop, '语音按钮上下内缩与文本输入框同源').toBe(
        getComputedStyle(文本.get('.shuru-kuang').element).paddingTop,
      )
      expect(取声明(取规则(输入栏源, '.yuyin-zhunbei-an'), 'padding')).toBe(
        'var(--shuru-kuang-shang-xia-neidian) var(--shuru-kuang-zuo-you-neidian)',
      )
      expect(getComputedStyle(语音壳.element).borderRadius).toBe(
        getComputedStyle(文本壳.element).borderRadius,
      )
      expect(令牌值 - 边宽 * 2, '外壳扣掉两侧边框后必须等于单行内容高').toBeCloseTo(单行内容高, 6)
      const 字高 = 求几何('var(--shuru-kuang-zihao)')
      expect(单行内容高).toBeGreaterThan(0)
      expect(字高).toBe(16)
      expect(单行内容高).toBeCloseTo(
        字高 * 求几何('var(--shuru-kuang-hangao)') + 求几何('var(--shuru-kuang-shang-xia-neidian)') * 2,
        6,
      )
    } finally {
      文本.unmount()
      语音.unmount()
      令牌样式.remove()
    }
  })

  it('强断言能失败：任一侧改回裸高度或把边框吃进按钮，外高推导立刻不等', () => {
    const 原规则 = 取规则(输入栏源, '.yuyin-zhunbei-waike')
    expect(外高(原规则)).toBeCloseTo(36.2, 6)
    const 旧写法 = 原规则
      .replace('min-height: var(--shuru-tiao-zong-gao);', 'height: var(--shuru-kongzhi-gao-du);')
      .replace('border: var(--shuru-kuang-biankuang) solid var(--shuru-quyu-biankuang);', 'border: none;')
    expect(旧写法, '反例构造失败：未替换到旧写法').not.toBe(原规则)
    expect(外高(旧写法), '旧写法（35px 无边框）必须推导出不同外高').toBe(35)
    expect(外高(旧写法)).not.toBeCloseTo(外高(取规则(输入区源, '.shuru-kuang-waike')), 6)
  })

  it('展开态内容变短时高度跟着收，只收到一行与可用高度之间', async () => {
    const 原取样式 = window.getComputedStyle
    const 原范围矩 = Range.prototype.getBoundingClientRect
    Range.prototype.getBoundingClientRect = () =>
      ({
        height: Math.max(0, 内容高 - 16),
        width: 300,
        top: 0,
        left: 0,
        bottom: 0,
        right: 300,
        x: 0,
        y: 0,
      }) as DOMRect
    vi.stubGlobal('getComputedStyle', (元素: Element) =>
      ({
        maxHeight: (元素 as HTMLElement).classList.contains('zhan-kai') ? '400px' : '35px',
        minHeight: '35px',
        lineHeight: '20px',
        fontSize: '16px',
        paddingTop: '8px',
        paddingBottom: '8px',
        transitionDuration: '0.18s',
        transitionProperty: 'height',
      }) as unknown as CSSStyleDeclaration,
    )
    内容高 = 216
    const 包 = mount(图文输入区, {
      props: {
        kuaiLieBiao: [],
        wenBen: '一段内容',
        guangBiao: { kuaiId: '', pianYi: 0 },
        zhanWeiFu: '输入消息',
        zuiDaChangDu: 500,
        zhanKai: false,
      },
      attachTo: document.body,
    })
    const 编辑区 = 包.get('[data-testid="tuwen-shuruqu"]').element as HTMLElement
    Object.defineProperty(编辑区, 'scrollHeight', {
      configurable: true,
      get: () => {
        const 内联 = 编辑区.style.height
        const 底 = 内联 === '' || 内联 === 'auto' ? 0 : Number.parseFloat(内联) || 0
        return Math.max(内容高, 底)
      },
    })
    编辑区.getBoundingClientRect = () =>
      ({
        height: Number.parseFloat(编辑区.style.height) || 35,
        width: 300,
        top: 0,
        left: 0,
        bottom: 0,
        right: 300,
        x: 0,
        y: 0,
      }) as DOMRect
    try {
      await 包.setProps({ zhanKai: true })
      await 包.vm.$nextTick()
      await 包.vm.$nextTick()
      expect(编辑区.style.height, '展开时按内容高铺开').toBe('216px')
      内容高 = 96
      编辑区.dispatchEvent(new Event('input'))
      await new Promise((迟) => setTimeout(迟, 80))
      expect(编辑区.style.height, '内容变短后高度必须跟着收，不能停在旧高度').toBe('96px')
      内容高 = 900
      编辑区.dispatchEvent(new Event('input'))
      await new Promise((迟) => setTimeout(迟, 80))
      const 收后 = Number.parseFloat(编辑区.style.height)
      expect(收后, '超出可用高度必须钳住，不能按 900 撑出去').toBeLessThan(900)
      expect(收后, '钳制下限仍是一行高').toBeGreaterThanOrEqual(35)
      expect(收后, '钳制上限是视口物理余量').toBeLessThanOrEqual(window.innerHeight)
    } finally {
      包.unmount()
      Range.prototype.getBoundingClientRect = 原范围矩
      vi.stubGlobal('getComputedStyle', 原取样式)
      vi.unstubAllGlobals()
    }
  })
})

describe('R12 语音待机态展开键保留占位且隐身', () => {
  it('语音态不再用 display:none 移除展开键，显隐只走 visibility', () => {
    expect(输入栏源).not.toContain('.shuru-rongqi.lu-yin-dai-ji .zhan-kai-anniu')
    expect(输入栏源).not.toMatch(/\.lu-yin-dai-ji[^{]*\{[^}]*display:\s*none/)
    const 按钮 = 取规则(输入栏源, '.zhan-kai-anniu')
    expect(按钮).toContain('display: flex')
    expect(按钮).toContain('visibility: hidden')
    expect(按钮).toContain('width: var(--shuru-zhan-kai-kuan-du)')
    expect(按钮).toContain('min-width: var(--shuru-zhan-kai-kuan-du)')
    expect(按钮).not.toContain('display: none')
    expect(取规则(输入栏源, '.zhan-kai-anniu.ke-jian')).toContain('visibility: visible')
  })

  it('语音待机挂载后展开键仍在控制行内占位，不可交互但未被移除', () => {
    const 样式 = document.createElement('style')
    样式.textContent = /<style scoped>([\s\S]*?)<\/style>/.exec(输入栏源)?.[1] ?? ''
    document.head.appendChild(样式)
    const 包 = mount(输入工具栏, {
      props: {
        faSongWenZi: '发送',
        luYinBiaoTi: '语音',
        biaoQingBiaoTi: '表情',
        gengDuoBiaoTi: '更多',
        keZhanKai: true,
        luYinDaiJi: true,
      },
      attachTo: document.body,
    })
    try {
      const 钮 = 包.get('[data-testid="zhan-kai-anniu"]')
      expect(钮.classes()).not.toContain('ke-jian')
      expect(钮.attributes('aria-hidden')).toBe('true')
      expect(钮.attributes('tabindex')).toBe('-1')
      const 钮样式 = getComputedStyle(钮.element)
      expect(钮样式.display, '语音态把展开键移出布局会挤掉占位').not.toBe('none')
      expect(钮样式.visibility, '语音态只隐身仍占位').toBe('hidden')
      const 行 = 包.get('.shuru-cao-kong-hang').element
      expect([...行.children]).toContain(钮.element)
      const 表情 = 包.get('[data-testid="biaoqing-anniu"]').element
      expect(钮.element.compareDocumentPosition(表情) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    } finally {
      包.unmount()
      样式.remove()
    }
  })
})
