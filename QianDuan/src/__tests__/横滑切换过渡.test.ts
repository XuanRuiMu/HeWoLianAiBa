import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import 横滑切换过渡 from '@/components/横滑切换过渡.vue'

const 源码 = readFileSync(resolve(__dirname, '../components/横滑切换过渡.vue'), 'utf8')

function 取块(yangShi: string, xuanZe: string): string {
  for (const 匹配 of yangShi.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const 选择器们 = 匹配[1].split(',').map((项) => 项.trim())
    if (选择器们.includes(xuanZe)) return 匹配[2]
  }
  throw new Error(`缺少规则 ${xuanZe}`)
}

function 等一帧(): Promise<void> {
  return new Promise((jieshu) => requestAnimationFrame(() => jieshu()))
}

function 取模板(): string {
  const 匹配 = /<template>([\s\S]*)<\/template>/.exec(源码)
  expect(匹配, '组件缺少 template').not.toBeNull()
  return (匹配 as RegExpMatchArray)[1]
}

function 取样式(): string {
  const 匹配 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(源码)
  expect(匹配, '组件缺少 style').not.toBeNull()
  return (匹配 as RegExpMatchArray)[1]
}

function 挂载(方向?: '前进' | '后退', 额外: Record<string, unknown> = {}) {
  return mount(横滑切换过渡, {
    props: { 键: '第一页', ...(方向 ? { 方向 } : {}), ...额外 },
    slots: { default: '<p class="ce-shi-nei-rong">内容</p>' },
    global: { stubs: { transition: false } },
  })
}

async function 切换(方向?: '前进' | '后退', 额外: Record<string, unknown> = {}): Promise<string> {
  const zuJian = 挂载(方向, 额外)
  await nextTick()
  await zuJian.setProps({ 键: '第二页' })
  await nextTick()
  const html = zuJian.html()
  zuJian.unmount()
  return html
}

describe('横滑切换过渡', () => {
  it('默认方向为前进：进入页挂前进类名，后退类名一个都不出现', async () => {
    const html = await 切换()
    expect(html).toMatch(/heng-hua-qian-jin-enter-(active|from)/)
    expect(html).not.toContain('heng-hua-hou-tui')
  })

  it('方向为后退时类名反向', async () => {
    const html = await 切换('后退')
    expect(html).toMatch(/heng-hua-hou-tui-enter-(active|from)/)
    expect(html).not.toContain('heng-hua-qian-jin')
  })

  it('方向 prop 生效并透出到根元素', async () => {
    const zuJian = 挂载()
    expect(zuJian.attributes('data-fang-xiang')).toBe('前进')
    await zuJian.setProps({ 方向: '后退' })
    expect(zuJian.attributes('data-fang-xiang')).toBe('后退')
    zuJian.unmount()
  })

  it('前进从右滑入、向左滑出；后退反向', () => {
    const yangShi = 取样式()
    const 取块 = (xuanZe: string): string => {
      const 匹配 = new RegExp(`${xuanZe}\\s*\\{([^}]*)\\}`).exec(yangShi)
      expect(匹配, `缺少规则 ${xuanZe}`).not.toBeNull()
      return (匹配 as RegExpMatchArray)[1]
    }
    expect(取块('\\.heng-hua-qian-jin-enter-from')).toContain('translateX(100%)')
    expect(取块('\\.heng-hua-qian-jin-leave-to')).toContain('translateX(-100%)')
    expect(取块('\\.heng-hua-hou-tui-enter-from')).toContain('translateX(-100%)')
    expect(取块('\\.heng-hua-hou-tui-leave-to')).toContain('translateX(100%)')
  })

  it('时长与曲线走令牌，组件内不写裸毫秒', () => {
    const yangShi = 取样式()
    expect(yangShi).toContain('var(--dongxiao-man)')
    expect(yangShi).toContain('var(--quxian-biao-zhun)')
    expect(yangShi.match(/transition[^;}]*\b\d+(?:\.\d+)?m?s\b/)).toBeNull()
  })

  it('prefers-reduced-motion 下退化为纯淡入淡出', () => {
    const yangShi = 取样式()
    const qi = yangShi.indexOf('@media (prefers-reduced-motion: reduce)')
    expect(qi).toBeGreaterThan(-1)
    const jieMian = yangShi.slice(qi)
    expect(jieMian).toContain('transform: none')
    expect(jieMian).toContain('transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun)')
  })

  it('切换开始时把容器高度锁到旧页高度，页面不跳动', async () => {
    const 原描述 = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get: () => 320,
    })
    try {
      const zuJian = 挂载()
      await nextTick()
      await zuJian.setProps({ 键: '第二页' })
      await nextTick()
      const rong = zuJian.element as HTMLElement
      expect(rong.style.height).toBe('320px')
      expect(取块(取样式(), '.heng-hua-guo-du'), '高度过渡要落在组件样式里').toContain(
        'height var(--dongxiao-man) var(--quxian-biao-zhun)',
      )
      zuJian.unmount()
    } finally {
      if (原描述) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', 原描述)
    }
  })

  it('反馈弹窗两个页签与步骤切换都走本组件，页面不再用 v-show 硬切', () => {
    const 弹窗 = readFileSync(resolve(__dirname, '../components/意见反馈/反馈弹窗.vue'), 'utf8')
    const 接入 = [...弹窗.matchAll(/:is="横滑切换过渡"/g)]
    expect(接入, '页签、步骤、我的反馈状态三层各接一次').toHaveLength(3)
    expect(弹窗).toContain(':键="页签键"')
    expect(弹窗).toContain(':键="步骤键"')
    expect(弹窗).not.toMatch(/v-show="dangQianBiaoQianYe/)
    expect(弹窗).toContain('dangQianBiaoQianYe.value = ye')
  })

  it('反馈弹窗方向跟随页签序号与步骤前后，提交成功同样走过渡', () => {
    const 弹窗 = readFileSync(resolve(__dirname, '../components/意见反馈/反馈弹窗.vue'), 'utf8')
    expect(弹窗).toContain('页签序[ye] > 页签序[dangQianBiaoQianYe.value] ? \'前进\' : \'后退\'')
    expect(弹窗).toContain("muBiao > dangQianBuZou.value ? '前进' : '后退'")
    expect(弹窗).toContain("chengGongBianHao.value ? 'cheng-gong' : 'tian-xie'")
    expect(弹窗).toContain('@切换完成="页签切换完成"')
    expect(弹窗).toContain('scrollIntoView({ behavior: \'smooth\', block: \'nearest\' })')
  })

  it('淡化模式只做透明度、不位移，供加载态↔列表态这类原地替换使用', async () => {
    const html = await 切换(undefined, { 过渡: '淡化' })
    expect(html).toContain('data-guo-du="淡化"')
    expect(html).toMatch(/heng-hua-dan-enter-(active|from)/)
    expect(html).not.toContain('heng-hua-qian-jin')
    const yangShi = 取样式()
    expect(取块(yangShi, '.heng-hua-dan-enter-from')).toContain('opacity: 0')
    expect(取块(yangShi, '.heng-hua-dan-enter-from')).not.toContain('translate')
    const 全部块 = [...yangShi.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((匹配) =>
      匹配[1].split(',').map((项) => 项.trim()).includes('.heng-hua-dan-leave-active'),
    )
    expect(全部块.some((匹配) => 匹配[2].includes('position: absolute'))).toBe(true)
  })

  it('反馈弹窗的加载态↔列表态走同一套淡化过渡，高度由组件统一过渡', () => {
    const 弹窗 = readFileSync(resolve(__dirname, '../components/意见反馈/反馈弹窗.vue'), 'utf8')
    expect(弹窗).toContain('过渡="淡化"')
    expect(弹窗).toContain(':键="我的反馈状态键"')
    expect(弹窗).toContain("return 'cuo-wu'")
    expect(弹窗).not.toContain('fankui-zhuangtai')
  })

  it('撑满模式给整页级使用：根元素占满、锁高与高度过渡全部让位', async () => {
    const 原描述 = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 320 })
    try {
      const zuJian = 挂载(undefined, { 撑满: true })
      await nextTick()
      expect(zuJian.classes()).toContain('heng-hua-guo-du--cheng-man')
      await zuJian.setProps({ 键: '第二页' })
      await nextTick()
      expect((zuJian.element as HTMLElement).style.height).toBe('')
      zuJian.unmount()
    } finally {
      if (原描述) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', 原描述)
    }
    expect(取块(取样式(), '.heng-hua-guo-du--cheng-man')).toContain('height: 100%')
  })

  it('新页更高时容器直接长到目标高度，不把入场内容裁在旧的矮框里', () => {
    expect(源码, '入场高必须取旧高与新页自然高的较大者').toContain('Math.max(旧高, 新高)')
    expect(源码, '过渡期只跟随变高，避免中途缩回去裁掉入场内容').toContain('if (高 > 当前高() + 1) 动画到(高)')
    expect(源码, '收尾时再从锁定高度平滑收到新页自然高').toContain('动画到(自然高)')
  })

  it('收尾先从锁定高度平滑收到新页自然高，再清内联高，不在切完瞬间跳高', () => {
    const 收尾段 = 源码.slice(源码.indexOf('function 收尾('), 源码.indexOf('watch('))
    const 动画位 = 收尾段.indexOf('动画到(自然高)')
    expect(动画位, '收尾缺少收缩动画').toBeGreaterThan(-1)
    expect(收尾段.indexOf('已完成 = true', 动画位), '先动画后落定').toBeGreaterThan(动画位)
  })

  it('组件不写死任何玩家可见文案', () => {
    const wenBen = 取模板().replace(/<[^>]*>/g, '').replace(/\s+/g, '')
    expect(wenBen).toBe('')
    expect(源码).not.toContain('huoQuFanYi')
  })
})
