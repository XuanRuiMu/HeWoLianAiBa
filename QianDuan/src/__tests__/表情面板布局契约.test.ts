import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 组件源 = readFileSync(resolve(__dirname, '../components/聊天/表情面板.vue'), 'utf8')
const 聊天页源 = readFileSync(resolve(__dirname, '../views/聊天页面.vue'), 'utf8')
const 翻译源 = readFileSync(resolve(__dirname, '../config/翻译表.ts'), 'utf8')
const 令牌源 = readFileSync(resolve(__dirname, '../styles/设计令牌.css'), 'utf8')

function 取规则(源: string, 选择器: string): string {
  const 转义 = 选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const 命中 = new RegExp(`${转义}\\s*\\{([^}]*)\\}`).exec(源)
  expect(命中, `缺少样式规则：${选择器}`).not.toBeNull()
  return 命中?.[1] ?? ''
}

function 取模板(源: string): string {
  const 起点 = 源.indexOf('<template>')
  const 终点 = 源.lastIndexOf('</template>')
  return 源.slice(起点, 终点)
}

describe('FP-02 表情面板标题固定与尺寸契约', () => {
  it('两页表情面板都分离固定标题区与独立滚动内容区', () => {
    for (const [名称, 源] of [
      ['好友页', 组件源],
      ['聊天页', 聊天页源],
    ] as const) {
      const 模板 = 取模板(源)
      const 标题位置 = 模板.indexOf('class="mianban-biaoti-qu"')
      const 内容位置 = 模板.indexOf('class="mianban-neirong"')
      expect(标题位置, `${名称}缺少固定标题区`).toBeGreaterThan(-1)
      expect(内容位置, `${名称}缺少独立滚动区`).toBeGreaterThan(标题位置)
      expect(模板.slice(标题位置, 内容位置), `${名称}固定标题区缺少分类切换`).toContain('mianban-tab')
      expect(取规则(源, '.emoji-mianban')).toContain('display: flex')
      expect(取规则(源, '.emoji-mianban')).toContain('flex-direction: column')
      expect(取规则(源, '.mianban-biaoti-qu')).toContain('flex-shrink: 0')
      expect(取规则(源, '.mianban-neirong')).toContain('overflow-y: auto')
      expect(取规则(源, '.mianban-neirong')).toContain('min-height: 0')
      expect(取规则(源, '.mianban-neirong')).toContain('-webkit-overflow-scrolling: touch')
    }
  })

  it('两页一级标题与微信表情标题都来自翻译表', () => {
    for (const 键 of ['emojiBiaoQian', 'biaoQingBaoBiaoQian', 'weiXinXiaoBiaoQing']) {
      expect(翻译源).toContain(`${键}:`)
      expect(组件源).toContain(`huoQuFanYi('duoMeiTi', '${键}')`)
      expect(聊天页源).toContain(`huoQuFanYi('duoMeiTi', '${键}')`)
    }
  })

  it('两页 emoji 与微信表情使用同一套响应式网格，不再固定八列小格', () => {
    for (const [名称, 源] of [
      ['好友页', 组件源],
      ['聊天页', 聊天页源],
    ] as const) {
      const 模板 = 取模板(源)
      expect(模板, `${名称}缺少统一 emoji 网格`).toContain('class="emoji-biaoqing-wangge"')
      expect(模板, `${名称}缺少微信表情图标标题`).toContain('class="weixin-biaoqing-biaoti"')
      const emoji规则 = 取规则(源, '.emoji-biaoqing-wangge')
      const 微信规则 = 取规则(源, '.weixin-biaoqing-wangge')
      expect(emoji规则).toContain('repeat(auto-fill, minmax(var(--shouji-biaoqing-ge-kuan, var(--biaoqing-ge-zui-xiao-kuan)), 1fr))')
      expect(微信规则).toContain('repeat(auto-fill, minmax(var(--shouji-biaoqing-ge-kuan, var(--biaoqing-ge-zui-xiao-kuan)), 1fr))')
      expect(源).not.toMatch(/repeat\(8,\s*1fr\)/)
      expect(源).not.toContain('max-width: 36px')
      expect(取规则(源, '.emoji-xiangmu')).toContain('width: 100%')
      expect(取规则(源, '.weixin-biaoqing-xiangmu')).toContain('width: 100%')
    }
  })

  it('两页二级标题在滚动内容内吸顶，分区保持清晰', () => {
    for (const [名称, 源] of [
      ['好友页', 组件源],
      ['聊天页', 聊天页源],
    ] as const) {
      const 微信标题 = 取规则(源, '.weixin-biaoqing-biaoti')
      const 分区标题 = 取规则(源, '.fenqu-biaoti')
      expect(微信标题, `${名称}微信表情标题未吸顶`).toContain('position: sticky')
      expect(微信标题).toContain('top: 0')
      expect(分区标题, `${名称}表情包分区标题未吸顶`).toContain('position: sticky')
      expect(分区标题).toContain('top: 0')
    }
  })

  it('面板高度由令牌统一控制，展开收起使用平滑过渡', () => {
    expect(令牌源).toContain('--biaoqing-mianban-gao-du:')
    expect(令牌源).toContain('--biaoqing-ge-zui-xiao-kuan:')
    expect(令牌源).toContain('--biaoqing-ge-zui-da-kuan:')
    for (const [名称, 源] of [
      ['好友页', 组件源],
      ['聊天页', 聊天页源],
    ] as const) {
      expect(取规则(源, '.emoji-mianban')).toContain('max-height: var(--biaoqing-mianban-gao-du)')
      expect(源).toContain('transition: opacity')
      expect(源).toContain('transform: translateY')
      expect(源).toContain('prefers-reduced-motion: reduce')
    }
  })

  it('横屏矮屏保留固定标题并收紧内容区高度', () => {
    for (const [名称, 源] of [
      ['好友页', 组件源],
      ['聊天页', 聊天页源],
    ] as const) {
      const 起点 = 源.indexOf('@media (orientation: landscape) and (max-height: 480px)')
      expect(起点, `${名称}缺少横屏矮屏规则`).toBeGreaterThan(-1)
      const 片段 = 源.slice(起点, 源.indexOf('</style>', 起点))
      expect(片段).toContain('clamp(72px')
      expect(片段).toContain('.mianban-neirong')
    }
  })
})
