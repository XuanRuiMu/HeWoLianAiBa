import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import 气泡容器 from '@/components/聊天/气泡容器.vue'
import 文本内联 from '@/components/聊天/文本内联.vue'
import { 片段元素序号表 } from '@/utils/聊天可见内容'
import { h } from 'vue'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')
const 文本内联源 = 读('components/聊天/文本内联.vue')

function 挂载文字气泡(neiRong: string, shiBenRen = false, wenZiNeiJu = true) {
  return mount(气泡容器, {
    props: { shiBenRen, wenZiNeiJu },
    slots: { default: () => h(文本内联, { neiRong }) },
  })
}

function 取规则(选择器: string): string {
  const 命中 = new RegExp(`${选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[^}]*\\}`).exec(文本内联源)
  return 命中 ? 命中[0] : ''
}

describe('聊天气泡统一内容布局', () => {
  it.each(['你好', '[微笑]', '你好[微笑]', '[微笑][捂脸]'])('内容%s共用同一内容层', (内容) => {
    const 包 = 挂载文字气泡(内容)
    const 内容层 = 包.get('.qipao-neirong-neirong')
    expect(内容层.find('.wenben-neilian').exists()).toBe(true)
    expect(内容层.findAll('img.wenben-neilian-biaoqing').length).toBe(
      (内容.match(/\[微笑\]|\[捂脸\]/g) ?? []).length,
    )
    expect(包.findAll('.qipao-neirong-neirong')).toHaveLength(1)
    包.unmount()
  })

  it('文字与表情在同一行内格式化上下文里顺排，不再靠图片底部对齐基线', () => {
    const 包 = 挂载文字气泡('你好[微笑]')
    expect(包.get('.wenben-neilian').classes()).toHaveLength(1)
    expect(包.get('.wenben-neilian-wenzi').text()).toBe('你好')
    expect(包.get('.wenben-neilian-biaoqing').attributes('src')).toBe('/wechat-emojis/face/微笑.png')
    expect(包.text()).toContain('你好')
    const 行内容器 = 取规则('.wenben-neilian')
    expect(行内容器).toContain('display: inline')
    expect(行内容器).not.toContain('flex')
    expect(行内容器).not.toContain('column-gap')
    const 表情块 = 取规则('.wenben-neilian-biaoqing-kuai')
    expect(表情块).toContain('display: inline-block')
    expect(表情块).toContain('width: var(--wenben-biaoqing-chicun)')
    expect(表情块).toContain('height: var(--wenben-biaoqing-chicun)')
    expect(表情块).toContain('vertical-align: var(--wenben-biaoqing-chuizhi-duiqi)')
    expect(表情块).not.toContain('px')
    expect(文本内联源).not.toContain("transform: `translateY(")
  })

  it('文字光学偏移改用相对定位，行内元素上的位移不会被浏览器丢弃', () => {
    expect(文本内联源).toContain("position: 'relative'")
    expect(文本内联源).toContain("top: `${几何.垂直偏移}px`")
  })

  it('尺寸观察挂在块级祖先上，行内元素不会因为量到 0×0 而停止回调', () => {
    expect(文本内联源).toContain('取块级祖先(neiLianYuanSu.value)')
    expect(文本内联源).toContain("display.startsWith('inline')")
    expect(文本内联源).not.toContain('尺寸观察.observe(neiLianYuanSu.value)')
  })

  it('段序号到元素序号的映射由纯函数给出，文字在前的消息也能拿到表情几何', () => {
    const 片段 = [
      { leiXing: 'wenZi' },
      { leiXing: 'weiXinBiaoQing' },
      { leiXing: 'wenZi' },
      { leiXing: 'weiXinBiaoQing' },
    ]
    expect(片段元素序号表(片段, 'wenZi')).toEqual([0, 2])
    expect(片段元素序号表(片段, 'weiXinBiaoQing')).toEqual([1, 3])
    expect(片段元素序号表([{ leiXing: 'weiXinBiaoQing' }], 'wenZi')).toEqual([])
    expect(片段元素序号表([], 'weiXinBiaoQing')).toEqual([])
    expect(文本内联源).toContain('片段元素序号表')
    expect(文本内联源.match(/序号表\[序\]/g) ?? []).toHaveLength(2)
  })

  it('气泡内容宽度与换行只有一处声明：气泡容器定策略，文本内联只保留行内排版', () => {
    const 容器源 = 读('components/聊天/气泡容器.vue')
    const 容器规则 = new RegExp('\\.qipao-neirong \\{[^}]*\\}').exec(容器源)?.[0] ?? ''
    expect(容器规则).toContain('box-sizing: border-box')
    expect(容器规则).toContain('max-width: 100%')
    expect(容器规则).toContain('min-width: 0')
    expect(容器规则).toContain('white-space: pre-wrap')
    expect(容器规则).toContain('overflow-wrap: anywhere')
    expect(容器规则).toContain('word-break: normal')
    const 子项规则 = new RegExp('\\.qipao-neirong > \\*,\\n\\.qipao-neirong-neirong > \\* \\{[^}]*\\}').exec(容器源)?.[0] ?? ''
    expect(子项规则).toContain('min-width: 0')
    expect(子项规则).toContain('max-width: 100%')
    for (const 源 of [文本内联源, 读('components/聊天/图文块.vue')]) {
      expect(源).not.toContain('overflow-wrap')
      expect(源).not.toContain('word-break')
      expect(源).not.toContain('white-space')
    }
  })

  it('语音气泡保留自己的内容结构，不套文字内容层', () => {
    const 包 = mount(气泡容器, {
      props: { wenZiNeiJu: false },
      slots: { default: '<span class="yuyin-neirong">5″</span>' },
    })
    expect(包.find('.qipao-neirong-neirong').exists()).toBe(false)
    expect(包.get('.yuyin-neirong').text()).toBe('5″')
    包.unmount()
  })

  it.each([true, false])('本人状态%s只改变外观，不改变内容层', (本人) => {
    const 包 = 挂载文字气泡('[微笑]', 本人)
    expect(包.get('.qipao-neirong').classes()).toContain(本人 ? 'qipao-neirong--benren' : 'qipao-neirong--jiaose')
    expect(包.findAll('.qipao-neirong-neirong')).toHaveLength(1)
    包.unmount()
  })
})
