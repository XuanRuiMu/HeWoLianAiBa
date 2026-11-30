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

  it('展开按钮绝对定位在输入框右端，默认隐藏且按内容显示', () => {
    const 壳 = 取规则(输入区源, '.shuru-kuang-waike')
    expect(壳).toContain('position: relative')
    const 按钮 = 取规则(输入区源, '.zhan-kai-anniu')
    expect(按钮).toContain('position: absolute')
    expect(按钮).toContain('right: var(--shuru-zhan-kai-anniu-you-jian-ju)')
    expect(按钮).toContain('bottom: var(--shuru-kuang-shang-xia-neidian)')
    expect(按钮).toContain('width: var(--shuru-zhan-kai-anniu-chicun)')
    expect(按钮).toContain('height: var(--shuru-zhan-kai-anniu-chicun)')
    expect(按钮).toContain('opacity: 0')
    expect(按钮).toContain('pointer-events: none')
    expect(按钮).not.toContain('position: relative')
    expect(按钮).not.toContain('flex: 0 0 auto')
    const 可见 = 取规则(输入区源, '.zhan-kai-anniu.ke-jian')
    expect(可见).toContain('opacity: 1')
    expect(可见).toContain('pointer-events: auto')
    expect(输入区源).toContain(':class="{ \'yi-zhan-kai\': zhanKai, \'ke-jian\': !danHangDang }"')
  })

  it('文本右内边距为绝对定位按钮留位，占位符与正文共用起点', () => {
    const 规则 = 取规则(输入区源, '.shuru-kuang')
    expect(规则).toContain('padding: var(--shuru-kuang-shang-xia-neidian) var(--shuru-kuang-zuo-you-neidian)')
    expect(规则).toContain('padding-right: var(--shuru-zhan-kai-anniu-zhan-wei-kuan)')
    expect(规则).toContain('overflow-y: auto')
    expect(令牌源).toContain('--shuru-zhan-kai-anniu-zhan-wei-kuan:')
    expect(令牌源).toContain('--shuru-zhan-kai-anniu-you-jian-ju:')
    expect(令牌源).toContain('--shuru-zhan-kai-anniu-chicun:')
  })

  it('点击展开按钮通过事件接回共享状态，两聊天页共用同一状态源', () => {
    expect(输入区源).toContain('data-testid="zhan-kai-anniu"')
    expect(输入区源).toContain("emit('qie-huan-zhan-kai')")
    expect(输入区源).toContain('@click="emit(\'qie-huan-zhan-kai\')"')
    for (const 页面 of ['views/聊天页面.vue', 'views/好友聊天.vue']) {
      const 页源 = 读(页面)
      expect(页源).toContain(':zhan-kai="shuRuKuangZhanKai"')
      expect(页源).toContain('@qie-huan-zhan-kai="qieHuanZhanKaiDang"')
      expect(页源).toContain('use输入区展开档')
      expect(页源).toContain('duoHang: shuRuQuDuoHang')
    }
    const 展开档源 = 读('composables/use输入区展开档.ts')
    expect(展开档源).toContain('shuRuKuangZhanKai.value = !shuRuKuangZhanKai.value')
    expect(展开档源).toContain('if (shuRuKuangZhanKai.value && danHangDang())')
  })

  it('输入框高度令牌未被挪用为热区，热区令牌保持原值', () => {
    expect(令牌源).toContain('--shuru-danxing-gao-du: 35px;')
    expect(令牌源).toContain('--shuru-anniu-re-ku: 44px;')
    expect(令牌源).toContain('--shuru-kuang-zuo-you-neidian: 12px;')
  })

  it('通用热区令牌仍服务于浮层关闭按钮，未被改写语义', () => {
    const 浮层 = 读('components/浮层对话框.vue')
    expect(浮层).toContain('--wai-guan-re-ku')
  })
})
