import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import 按钮 from '../components/按钮.vue'
import 开关 from '../components/表单/开关.vue'

const 按钮源 = readFileSync(resolve(__dirname, '../components/按钮.vue'), 'utf8')
const 按钮样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(按钮源)?.[1] ?? ''
const 开关源 = readFileSync(resolve(__dirname, '../components/表单/开关.vue'), 'utf8')
const 开关样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(开关源)?.[1] ?? ''

describe('U4 按钮原语：Vuetify VBtn 承载 M03-A 顶光舞台', () => {
  it('入口注册 Vuetify 与 VBtn，按钮组件解析全局 VBtn 并保留降级原生按钮', () => {
    const 入口源 = readFileSync(resolve(__dirname, '../入口.ts'), 'utf8')
    expect(入口源.indexOf("import 'vuetify/styles'")).toBe(0)
    expect(入口源).toMatch(/import\s*\{\s*createVuetify\s*\}\s*from\s*'vuetify'/)
    expect(入口源).toMatch(/import\s*\{\s*VBtn\s*\}\s*from\s*'vuetify\/components\/VBtn'/)
    expect(入口源).toMatch(/createVuetify\(\s*\{\s*components:\s*\{\s*VBtn\s*\}\s*\}\s*\)/)
    expect(入口源).toMatch(/app\.use\(vuetify\)/)
    expect(入口源).toContain('chuShiHuaJiuAnNiuXuanFuHuanChong')
    expect(按钮源).toContain("resolveComponent('VBtn')")
    expect(按钮源).not.toMatch(/from\s*'vuetify\/components\/VBtn'/)
    expect(按钮源).toContain("inject(Symbol.for('vuetify:theme'), null)")
  })

  it('四级与三尺寸样式走 M03-A 语义令牌，焦点环、reduced-motion 与切角齐全', () => {
    for (const 类名 of ['m3a-wrap', 'm3a-frame', 'm3a-btn', 'm3a-role--ci', 'm3a-role--ruo', 'm3a-role--weixian', 'm3a-role--jinyong', 'm3a-role--jiazai', 'anniu-yuan--biao-zhun', 'anniu-yuan--jin-cou', 'anniu-yuan--ren-zheng', 'm3a-wrap--man']) {
      expect(按钮样式, `缺样式 ${类名}`).toContain(`.${类名}`)
    }
    for (const 令牌 of ['--m3a-shape', '--m3a-dur', '--m3a-dur-hover', '--m3a-guodu-tai', '--m3a-d-c1', '--m3a-l-c1', '--m3a-d-ci-c1', '--m3a-l-ci-c1', '--m3a-d-wx-c1', '--m3a-l-wx-c1', '--m3a-d-jy-c1', '--m3a-l-jy-c1', '--m3a-d-dl-c1', '--anniu-gao', '--anniu-kuan', '--anniu-gao-jin-cou', '--anniu-gao-ren-zheng', '--anniu-kuan-wei-xian', '--jujiao-huan-yanse']) {
      expect(按钮样式, `缺令牌消费 ${令牌}`).toContain(`var(${令牌})`)
    }
    expect(按钮样式).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    expect(按钮样式).toContain('animation-play-state: paused')
    expect(按钮样式).toContain('is-hover-preview')
    expect(按钮样式).toContain('is-active-preview')
    expect(按钮源).toContain('const 悬停缓冲毫秒 = 260')
    expect(按钮源).toContain('0.5 - 0.5 * Math.cos(Math.PI * t)')
  })

  it('默认主级标准尺寸并透传点击；层级、尺寸、撑满与预览态可切换', async () => {
    const 点击 = vi.fn()
    const 默认 = mount(按钮, { props: { onClick: 点击 }, slots: { default: '保存' } })
    const 根 = 默认.get('button')
    expect(根.classes()).toEqual(expect.arrayContaining(['m3a-btn', 'anniu-yuan', 'anniu-yuan--zhu', 'anniu-yuan--biao-zhun']))
    expect(根.attributes('type')).toBe('button')
    expect(根.text()).toBe('保存')
    expect(默认.get('.m3a-wrap').classes()).toEqual(expect.arrayContaining(['m3a-wrap', 'm3a-role--zhu']))
    expect(默认.get('.m3a-wrap').attributes('data-m3a-role')).toBe('zhu')
    await 根.trigger('click')
    expect(点击).toHaveBeenCalledTimes(1)

    const 次 = mount(按钮, { props: { 层级: '次', 尺寸: '紧凑' }, slots: { default: '取消' } })
    expect(次.get('button').classes()).toEqual(expect.arrayContaining(['anniu-yuan--ci', 'anniu-yuan--jin-cou', 'm3a-btn--ci']))
    expect(次.get('.m3a-wrap').classes()).toContain('m3a-role--ci')
    const 弱 = mount(按钮, { props: { 层级: '弱' }, slots: { default: '稍后' } })
    expect(弱.get('button').classes()).toContain('anniu-yuan--ruo')
    expect(弱.get('.m3a-wrap').classes()).toContain('m3a-role--ruo')
    const 危险 = mount(按钮, { props: { 层级: '危险', 尺寸: '认证', 撑满: true }, slots: { default: '注销' } })
    expect(危险.get('button').classes()).toEqual(expect.arrayContaining(['anniu-yuan--wei-xian', 'anniu-yuan--ren-zheng', 'anniu-yuan--man']))
    expect(危险.get('.m3a-wrap').classes()).toEqual(expect.arrayContaining(['m3a-role--weixian', 'm3a-wrap--man']))
    const 预览 = mount(按钮, { props: { 层级: '次', 预览: 'hover' }, slots: { default: '预览' } })
    expect(预览.get('.m3a-wrap').classes()).toContain('is-hover-preview')
    expect(预览.get('.m3a-wrap').attributes('data-preview')).toBe('hover')
  })

  it('禁用与加载中阻止点击并暴露状态', async () => {
    const 点击 = vi.fn()
    const 禁用 = mount(按钮, { props: { 禁用: true, onClick: 点击 }, slots: { default: '提交' } })
    expect(禁用.get('button').attributes('disabled')).toBeDefined()
    expect(禁用.get('button').attributes('aria-disabled')).toBe('true')
    expect(禁用.get('.m3a-wrap').classes()).toContain('m3a-role--jinyong')
    await 禁用.get('button').trigger('click')
    expect(点击).not.toHaveBeenCalled()

    const 加载 = mount(按钮, { props: { 加载中: true, onClick: 点击 }, slots: { default: '提交中' } })
    const 根 = 加载.get('button')
    expect(根.attributes('disabled')).toBeDefined()
    expect(根.attributes('aria-busy')).toBe('true')
    expect(加载.get('.m3a-wrap').classes()).toContain('m3a-role--jiazai')
    await 根.trigger('click')
    expect(点击).not.toHaveBeenCalled()
  })

  it('asChild 时把按钮外观与行为落到子元素（如 RouterLink 渲染的 a）', async () => {
    const 点击 = vi.fn()
    const 包装 = mount(按钮, {
      props: { asChild: true, 层级: '次', onClick: 点击 },
      slots: { default: '<a class="zidingyi-lianjie" href="#/denglu">去登录</a>' },
    })
    const 链接 = 包装.get('a.zidingyi-lianjie')
    expect(链接.classes()).toEqual(expect.arrayContaining(['m3a-btn', 'anniu-yuan', 'anniu-yuan--ci', 'anniu-yuan--biao-zhun']))
    expect(链接.attributes('href')).toBe('#/denglu')
    expect(链接.attributes('type')).toBeUndefined()
    await 链接.trigger('click')
    expect(点击).toHaveBeenCalledTimes(1)
  })

  it('asChild 禁用或加载中时拦截点击、阻止冒泡与默认跳转', async () => {
    for (const 状态 of [{ 禁用: true }, { 加载中: true }]) {
      const 点击 = vi.fn()
      const 父点击 = vi.fn()
      const 包装 = mount({
        components: { AnNiu: 按钮 },
        template:
          '<div class="waiceng" @click="父点击"><AnNiu as-child :禁用="禁用" :加载中="加载中" @click="点击"><a class="zidingyi-lianjie" href="#/denglu">去登录</a></AnNiu></div>',
        setup: () => ({ 点击, 父点击, 禁用: Boolean(状态.禁用), 加载中: Boolean(状态.加载中) }),
      })
      const 链接 = 包装.get('a.zidingyi-lianjie')
      expect(链接.attributes('aria-disabled')).toBe('true')
      if (状态.加载中) expect(链接.attributes('aria-busy')).toBe('true')
      const 事件 = new MouseEvent('click', { bubbles: true, cancelable: true })
      链接.element.dispatchEvent(事件)
      expect(事件.defaultPrevented).toBe(true)
      expect(点击).not.toHaveBeenCalled()
      expect(父点击).not.toHaveBeenCalled()
    }
  })

  it('有 Vuetify 主题注入时用 VBtn 承载，并透传 variant、size、loading、disabled 与 type', async () => {
    const 点击 = vi.fn()
    const 假VBtn = defineComponent({
      name: 'VBtn',
      inheritAttrs: false,
      props: {
        variant: { type: String, default: '' },
        size: { type: String, default: '' },
        loading: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        type: { type: String, default: 'button' },
      },
      setup(props, { attrs, slots }) {
        return () => h('button', { ...attrs, type: props.type, disabled: props.disabled || props.loading, class: ['v-btn', attrs.class] }, slots.default?.())
      },
    })
    const 包装 = mount(按钮, {
      props: { 层级: '主', 类型: 'submit', 加载中: true, onClick: 点击 },
      slots: { default: '提交中' },
      global: {
        provide: { [Symbol.for('vuetify:theme')]: {} },
        components: { VBtn: 假VBtn },
      },
    })
    const 假 = 包装.findComponent({ name: 'VBtn' })
    expect(假.exists()).toBe(true)
    expect(假.props('variant')).toBe('flat')
    expect(假.props('size')).toBe('large')
    expect(假.props('loading')).toBe(true)
    expect(假.props('disabled')).toBe(true)
    expect(假.props('type')).toBe('submit')
    const 根 = 包装.get('button')
    expect(根.classes()).toEqual(expect.arrayContaining(['v-btn', 'm3a-btn', 'anniu-yuan', 'anniu-yuan--zhu']))
    expect(根.attributes('type')).toBe('submit')
    expect(根.attributes('disabled')).toBeDefined()
    expect(根.attributes('aria-busy')).toBe('true')
    await 根.trigger('click')
    expect(点击).not.toHaveBeenCalled()
  })
})

describe('U4 开关原语：Vuetify VSwitch 承载并保留无插件降级', () => {
  it('使用 Vuetify VSwitch，检测主题注入并保留原生降级与令牌样式', () => {
    expect(开关源).toContain("from 'vuetify/dist/vuetify.js'")
    expect(开关源).toContain('Vuetify组件')
    expect(开关源).toContain('.VSwitch')
    expect(开关源).toContain("inject(Symbol.for('vuetify:theme'), null)")
    expect(开关源).toContain("'button'")
    expect(开关源).toContain("role: 'switch'")
    expect(开关源).toContain("'data-state'")
    expect(开关源).toContain("'kaiguan-qiu'")
    expect(开关样式).toMatch(/button\.kaiguan\[role='switch'\]\[data-state='checked'\]/)
    expect(开关样式).toContain('.kaiguan.v-switch')
    for (const 令牌 of ['--kaiguan-kuan', '--kaiguan-gao', '--kaiguan-qiu', '--kaiguan-gui-dao', '--kaiguan-gui-dao-kai', '--kaiguan-qiu-se', '--jujiao-huan-yanse']) {
      expect(开关样式, `缺令牌消费 ${令牌}`).toContain(`var(${令牌})`)
    }
    expect(开关样式).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    expect(开关样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(开关样式).not.toMatch(/rgba?\(/)
    expect(开关样式).not.toMatch(/\b\d+(\.\d+)?m?s\b/)
  })

  it('无 Vuetify 插件时降级渲染 button[role=switch] 与滑块，点击发出 更新:模型值，受控切换反映状态', async () => {
    const 包装 = mount(开关, { props: { 模型值: false, 标签: '公开资料' } })
    const 根 = () => 包装.get('button[role="switch"]')
    expect(根().classes()).toContain('kaiguan')
    expect(根().attributes('aria-checked')).toBe('false')
    expect(根().attributes('aria-label')).toBe('公开资料')
    expect(根().attributes('data-state')).toBe('unchecked')
    expect(根().classes()).not.toContain('kaiguan--kai')
    expect(包装.find('.kaiguan-qiu').exists()).toBe(true)

    await 根().trigger('click')
    expect(包装.emitted('更新:模型值')).toEqual([[true]])
    await 包装.setProps({ 模型值: true })
    expect(根().attributes('aria-checked')).toBe('true')
    expect(根().attributes('data-state')).toBe('checked')
    expect(根().classes()).toContain('kaiguan--kai')

    await 根().trigger('click')
    expect(包装.emitted('更新:模型值')).toEqual([[true], [false]])
  })

  it('禁用态不可切换', async () => {
    const 包装 = mount(开关, { props: { 模型值: true, 禁用: true } })
    const 根 = 包装.get('button[role="switch"]')
    expect(根.attributes('disabled')).toBeDefined()
    await 根.trigger('click')
    expect(包装.emitted('更新:模型值')).toBeUndefined()
  })
})
