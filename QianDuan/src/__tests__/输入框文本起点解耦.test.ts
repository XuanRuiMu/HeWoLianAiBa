import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')
const 输入区源 = 读('components/聊天/图文输入区.vue')
const 令牌源 = 读('styles/设计令牌.css')

function 取规则(源: string, xuanZeQi: string): string {
  const 位 = 源.indexOf(xuanZeQi + ' {')
  if (位 < 0) return ''
  const 末 = 源.indexOf('}', 位)
  return 源.slice(位 + xuanZeQi.length + 1, 末 + 1)
}

describe('输入框文本起点与尾部控件解耦', () => {
  it('编辑区左右内缩只用文本内缩一个令牌，不再叠加热区宽度', () => {
    const 规则 = 取规则(输入区源, '.shuru-kuang')
    expect(规则).toContain('padding: var(--shuru-kuang-shang-xia-neidian) var(--shuru-kuang-zuo-you-neidian)')
    expect(规则).not.toContain('--wai-guan-re-ku')
  })

  it('占位符与正文共用同一内缩，起点一致', () => {
    const 规则 = 取规则(输入区源, '.shuru-kuang.wei-kong::before')
    expect(规则).toContain('left: var(--shuru-kuang-zuo-you-neidian)')
    expect(规则).toContain('top: var(--shuru-kuang-shang-xia-neidian)')
  })

  it('展开按钮进入 flex 尾部槽，视觉盒不再借用 44px 热区高度', () => {
    const 壳 = 取规则(输入区源, '.shuru-kuang-waike')
    expect(壳).toContain('display: flex')
    expect(壳).toContain('align-items: flex-end')
    const 按钮 = 取规则(输入区源, '.zhan-kai-anniu')
    expect(按钮).toContain('position: relative')
    expect(按钮).toContain('height: var(--shuru-danxing-gao-du)')
    expect(按钮).toContain('flex: 0 0 auto')
    expect(按钮).not.toContain('bottom: var(--shuru-kuang-shang-xia-neidian)')
  })

  it('44px 热区由伪元素撑开，触控面积不缩水', () => {
    const 伪 = 取规则(输入区源, '.zhan-kai-anniu::before')
    expect(伪).toContain('width: var(--shuru-anniu-re-ku)')
    expect(伪).toContain('height: var(--shuru-anniu-re-ku)')
  })

  it('输入框高度令牌未被挪用为热区，热区令牌保持原值', () => {
    expect(令牌源).toContain('--shuru-danxing-gao-du: 35px;')
    expect(令牌源).toContain('--shuru-anniu-re-ku: 44px;')
    expect(令牌源).toContain('--shuru-kuang-zuo-you-neidian: 12px;')
  })

  it('热区令牌仍服务于浮层关闭按钮，未被改写语义', () => {
    const 浮层 = 读('components/浮层对话框.vue')
    expect(浮层).toContain('--wai-guan-re-ku')
  })
})
