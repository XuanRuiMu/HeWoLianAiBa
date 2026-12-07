import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { 按档解析全部, 声明块清单 } from './主题令牌真源'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')
const 输入区源 = 读('components/聊天/图文输入区.vue')
const 输入栏源 = 读('components/聊天/输入工具栏.vue')
const 引用条源 = 读('components/聊天/引用条.vue')

const 浅色 = 按档解析全部('light', 声明块清单())

function 求几何(原始: string): number {
  const 展开 = (式: string, 深: number): string => {
    const 命中 = /var\(\s*(--[a-z0-9-]+)\s*\)/.exec(式)
    if (!命中) return 式
    if (深 >= 10) throw new Error(`var() 嵌套过深：${式}`)
    const 值 = 浅色.get(命中[1])
    if (值 === undefined) throw new Error(`未定义令牌 ${命中[1]}`)
    return 展开(式.replace(命中[0], 值), 深 + 1)
  }
  const 记号 = 展开(原始, 0).replace(/calc\(/g, '(').replace(/px/g, '').match(/\d*\.?\d+|\+|\-|\*|\/|\(|\)/g) ?? []
  let 位 = 0
  const 因子 = (): number => {
    const 当 = 记号[位]
    if (当 === '(') {
      位++
      const 值 = 加减()
      if (记号[位] !== ')') throw new Error(`括号不匹配：${原始}`)
      位++
      return 值
    }
    if (当 === undefined || !/^\d*\.?\d+$/.test(当)) throw new Error(`无法求值：${原始}`)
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
  if (位 !== 记号.length) throw new Error(`求值残留：${原始}`)
  return 结果
}

function 取规则(源: string, xuanZeQi: string): string {
  const 位 = 源.indexOf(xuanZeQi + ' {')
  if (位 < 0) return ''
  const 末 = 源.indexOf('}', 位)
  return 源.slice(位 + xuanZeQi.length + 1, 末 + 1)
}

function 令牌(名: string): number {
  const 值 = 浅色.get(名)
  if (值 === undefined) throw new Error(`未定义令牌 ${名}`)
  return 求几何(值)
}

describe('输入框宽度预算与槽位常量', () => {
  it('工具栏每个槽位都有单一宽度令牌，且都是定量', () => {
    expect(令牌('--shuru-tubiao-chicun')).toBe(35)
    expect(令牌('--shuru-zhan-kai-kuan-du')).toBe(24)
    expect(令牌('--shuru-shou-ji-cao-kuan-du')).toBe(60)
    expect(令牌('--shuru-zhaikuan-fasong-kuan')).toBeLessThan(令牌('--shuru-shou-ji-cao-kuan-du'))
    expect(输入栏源).not.toMatch(/(?:^|[{;\s])width:\s*\d+px/)
    expect(输入栏源).not.toMatch(/\.shou-ji-cao-wei\s*\{[^}]*width:\s*\d/)
  })

  it('控制行里只有文本框吃剩余宽度，其余兄弟全为定量槽', () => {
    expect(取规则(输入区源, '.shuru-kuang')).toContain('flex: 1 1 auto')
    expect(取规则(输入区源, '.shuru-kuang')).toContain('min-width: 0')
    const 行 = 取规则(输入栏源, '.shuru-cao-kong-hang')
    expect(行).toContain('display: flex')
    expect(行).toContain('flex-wrap: nowrap')
    expect(行).toContain('min-width: 0')
    const 图标组起 = 输入栏源.indexOf('.yuyin-anniu,')
    expect(图标组起).toBeGreaterThan(-1)
    const 图标组 = 输入栏源.slice(图标组起, 输入栏源.indexOf('}', 图标组起))
    expect(图标组, '图标按钮组必须是定量槽').toContain('flex-shrink: 0')
    expect(图标组).toContain('width: var(--shuru-tubiao-chicun)')
    expect(取规则(输入栏源, '.zhan-kai-anniu')).toContain('flex-shrink: 0')
    const 发送槽 = [...输入栏源.matchAll(/\.shou-ji-cao-wei \{[^}]*\}/g)]
      .map((m) => m[0])
      .find((r) => r.includes('flex-shrink'))
    expect(发送槽, '发送槽基规则缺失').toBeDefined()
    expect(发送槽).toContain('flex-shrink: 0')
    expect(发送槽).toContain('width: var(--shuru-shou-ji-cao-kuan-du)')
    expect(取规则(输入栏源, '.zhan-kai-anniu')).toContain('width: var(--shuru-zhan-kai-kuan-du)')
  })

  it('引用条移出控制行，独立成行后不再抢文本框宽度', () => {
    const 模板 = 输入栏源.slice(0, 输入栏源.indexOf('</template>'))
    const 引用槽 = 模板.indexOf('<slot name="yin-yong" />')
    const 控制行 = 模板.indexOf('<div class="shuru-cao-kong-hang">')
    expect(引用槽).toBeGreaterThan(-1)
    expect(控制行).toBeGreaterThan(引用槽)
    const 行体 = 模板.slice(控制行, 模板.lastIndexOf('</div>'))
    expect(行体, '控制行内不得再放引用槽').not.toContain('yin-yong')
    expect(取规则(输入栏源, '.shuru-rongqi')).toContain('flex-direction: column')
    expect(取规则(输入栏源, '.shuru-rongqi')).toContain('align-items: stretch')
    const 引用条 = 取规则(引用条源, '.yinyong-tiao')
    expect(引用条).toContain('width: 100%')
    expect(引用条, '列容器里 flex-basis 会变成高度，必须删').not.toContain('flex-basis')
  })

  it('展开键只在内容超出收起可见区时出现，硬换行两行不出现', () => {
    for (const 页 of ['views/聊天页面.vue', 'views/好友聊天.vue']) {
      const 页源 = 读(页)
      expect(页源).toContain('const zhanKaiKeJian = computed(() => shuRuQuDuoHang.value)')
      expect(页源, '不得再按是否含换行判断可展开').not.toContain('!danHangDang()')
    }
    expect(输入区源).toContain("emit('nei-rong-bian-hua', shiFouDuoHang())")
  })

  it('语音待机时展开槽让出宽度，交给待机按钮', () => {
    const 让位 = 取规则(输入栏源, '.shuru-rongqi.lu-yin-dai-ji .zhan-kai-anniu')
    expect(让位).toContain('display: none')
    expect(输入栏源).toContain(":class=\"{ 'lu-yin-dai-ji': luYinDaiJi }\"")
    const 待机 = 取规则(输入栏源, '.yuyin-zhunbei-waike')
    expect(待机).toContain('flex: 1')
    expect(待机).toContain('min-width: 0')
  })

  it('手机布局三档都留出五字宽度，320 档收紧发送槽与间距', () => {
    const 图标 = 令牌('--shuru-tubiao-chicun')
    const 展开 = 令牌('--shuru-zhan-kai-kuan-du')
    const 手机发送槽 = 令牌('--shuru-shou-ji-cao-kuan-du')
    const 窄屏发送槽 = 令牌('--shuru-zhaikuan-fasong-kuan')
    const 内缩 = 令牌('--shuru-kuang-zuo-you-neidian') * 2
    const 页边 = 令牌('--jiange-10') * 2
    const 浏览器滚动条占位 = 8
    const 字宽 = 令牌('--shuru-kuang-zihao')
    for (const [视口, 发送槽, 间距] of [
      [320, 窄屏发送槽, 令牌('--jiange-4')],
      [360, 窄屏发送槽, 令牌('--jiange-4')],
      [390, 手机发送槽, 令牌('--jiange-xiao')],
    ] as const) {
      const 文本宽 = 视口 - 页边 - (图标 * 2 + 展开 + 发送槽 + 间距 * 4) - 内缩 - 浏览器滚动条占位
      expect(文本宽, `${视口} 下文本框宽不足五字`).toBeGreaterThanOrEqual(字宽 * 5)
    }
    const 压缩块 = 输入栏源.slice(输入栏源.lastIndexOf('@media (max-width: 360px)'))
    expect(压缩块).toContain('width: var(--shuru-zhaikuan-fasong-kuan)')
    expect(压缩块).toContain('gap: var(--jiange-4)')
  })

  it('未展开高度是整两行，判定阈值与令牌同源', () => {
    const 判定源 = /const 收起可见行数 = (\d+)/.exec(输入区源)?.[1]
    expect(判定源).toBe('2')
    expect(令牌('--shuru-changtai-gao-du')).toBeCloseTo(
      令牌('--shuru-kuang-zihao') * 令牌('--shuru-kuang-hangao') * Number(判定源) +
        令牌('--shuru-kuang-shang-xia-neidian') * 2,
      6,
    )
  })

  it('未展开高度是整两行，滚动条槽常驻不参与宽度抖动', () => {
    const 字高 = 令牌('--shuru-kuang-zihao')
    const 行高 = 令牌('--shuru-kuang-hangao')
    const 内缩 = 令牌('--shuru-kuang-shang-xia-neidian')
    expect(令牌('--shuru-changtai-gao-du')).toBeCloseTo(字高 * 行高 * 2 + 内缩 * 2, 6)
    expect(令牌('--shuru-tiao-zong-gao')).toBeCloseTo(
      令牌('--shuru-changtai-gao-du') + 令牌('--shuru-kuang-biankuang') * 2,
      6,
    )
    const 规则 = 取规则(输入区源, '.shuru-kuang')
    expect(规则).toContain('height: var(--shuru-changtai-gao-du)')
    expect(规则).toContain('min-height: var(--shuru-changtai-gao-du)')
    expect(规则).toContain('max-height: var(--shuru-changtai-gao-du)')
    expect(规则).toContain('scrollbar-gutter: stable')
    expect(规则).not.toContain('padding-right')
  })
})
