import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import 按钮 from '../components/按钮.vue'
import 开关 from '../components/表单/开关.vue'

const 按钮源 = readFileSync(resolve(__dirname, '../components/按钮.vue'), 'utf8')
const 按钮样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(按钮源)?.[1] ?? ''
const 开关源 = readFileSync(resolve(__dirname, '../components/表单/开关.vue'), 'utf8')
const 开关样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(开关源)?.[1] ?? ''

describe('U4 按钮原语：Animate UI Button 底座与四级语义', () => {
  it('底座使用 Animate UI Button，按压缩放 0.97，支持 as-child', () => {
    expect(按钮源).toMatch(/import\s*\{\s*Button\s*\}\s*from\s*'@animate-ui\/vue\/primitives\/buttons\/button'/)
    expect(按钮源).toMatch(/tapScale:\s*0\.97/)
    expect(按钮源).toMatch(/asChild:\s*props\.asChild/)
  })

  it('四级与三尺寸样式走语义令牌，热区、焦点环、reduced-motion 齐全', () => {
    for (const 类名 of ['anniu-yuan', 'anniu-yuan--zhu', 'anniu-yuan--ci', 'anniu-yuan--ruo', 'anniu-yuan--wei-xian', 'anniu-yuan--biao-zhun', 'anniu-yuan--jin-cou', 'anniu-yuan--ren-zheng', 'anniu-yuan--man']) {
      expect(按钮样式, `缺样式 ${类名}`).toContain(`.${类名}`)
    }
    for (const 令牌 of ['--zhuse', '--zhuse-wenben', '--zhuse-shen', '--zhuse-dan', '--zhuse-rou', '--biankuang-yanse', '--weixian-di', '--weixian-di-hover', '--shuru-anniu-re-ku', '--yuanjiao-xiao', '--yinying-1', '--yinying-2', '--zhuse-guangyun', '--jujiao-huan-yanse']) {
      expect(按钮样式, `缺令牌消费 ${令牌}`).toContain(`var(${令牌})`)
    }
    expect(按钮样式).toMatch(/letter-spacing:\s*0\.08em/)
    expect(按钮样式).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    expect(按钮样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(按钮样式).not.toMatch(/rgba?\(/)
    expect(按钮样式).not.toMatch(/\b\d+(\.\d+)?m?s\b/)
  })

  it('默认主级标准尺寸并透传点击；层级、尺寸、撑满与加载态可切换', async () => {
    const 点击 = vi.fn()
    const 默认 = mount(按钮, { props: { onClick: 点击 }, slots: { default: '保存' } })
    const 根 = 默认.get('button')
    expect(根.classes()).toEqual(expect.arrayContaining(['anniu-yuan', 'anniu-yuan--zhu', 'anniu-yuan--biao-zhun']))
    expect(根.attributes('type')).toBe('button')
    expect(根.text()).toBe('保存')
    await 根.trigger('click')
    expect(点击).toHaveBeenCalledTimes(1)
    expect(默认.findComponent({ name: 'ButtonContent' }).props('tapScale')).toBe(0.97)

    const 次 = mount(按钮, { props: { 层级: '次', 尺寸: '紧凑' }, slots: { default: '取消' } })
    expect(次.get('button').classes()).toEqual(expect.arrayContaining(['anniu-yuan--ci', 'anniu-yuan--jin-cou']))
    const 弱 = mount(按钮, { props: { 层级: '弱' }, slots: { default: '稍后' } })
    expect(弱.get('button').classes()).toContain('anniu-yuan--ruo')
    const 危险 = mount(按钮, { props: { 层级: '危险', 尺寸: '认证', 撑满: true }, slots: { default: '注销' } })
    expect(危险.get('button').classes()).toEqual(expect.arrayContaining(['anniu-yuan--wei-xian', 'anniu-yuan--ren-zheng', 'anniu-yuan--man']))
  })

  it('禁用与加载中阻止点击并暴露状态', async () => {
    const 点击 = vi.fn()
    const 禁用 = mount(按钮, { props: { 禁用: true, onClick: 点击 }, slots: { default: '提交' } })
    expect(禁用.get('button').attributes('disabled')).toBeDefined()
    await 禁用.get('button').trigger('click')
    expect(点击).not.toHaveBeenCalled()

    const 加载 = mount(按钮, { props: { 加载中: true, onClick: 点击 }, slots: { default: '提交中' } })
    const 根 = 加载.get('button')
    expect(根.attributes('disabled')).toBeDefined()
    expect(根.attributes('aria-busy')).toBe('true')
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
    expect(链接.classes()).toEqual(expect.arrayContaining(['anniu-yuan', 'anniu-yuan--ci', 'anniu-yuan--biao-zhun']))
    expect(链接.attributes('href')).toBe('#/denglu')
    expect(链接.attributes('type')).toBeUndefined()
    await 链接.trigger('click')
    expect(点击).toHaveBeenCalledTimes(1)
  })

  it('asChild 禁用或加载中时拦截点击、阻止冒泡与默认跳转', () => {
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
})

describe('U4 开关原语：Animate UI Switch 替换原生复选框', () => {
  it('使用 Animate UI Switch，滑块与令牌样式保留', () => {
    expect(开关源).toMatch(/import\s*\{[^}]*SwitchRoot[^}]*SwitchThumb[^}]*\}\s*from\s*'@animate-ui\/vue\/primitives\/reka-ui'/)
    expect(开关样式).toMatch(/button\.kaiguan\[role='switch'\]\[data-state='checked'\]/)
    for (const 令牌 of ['--kaiguan-kuan', '--kaiguan-gao', '--kaiguan-qiu', '--kaiguan-gui-dao', '--kaiguan-gui-dao-kai', '--kaiguan-qiu-se', '--jujiao-huan-yanse']) {
      expect(开关样式, `缺令牌消费 ${令牌}`).toContain(`var(${令牌})`)
    }
    expect(开关样式).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    expect(开关样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(开关样式).not.toMatch(/rgba?\(/)
    expect(开关样式).not.toMatch(/\b\d+(\.\d+)?m?s\b/)
  })

  it('渲染 button[role=switch] 与滑块，点击发出 更新:模型值，受控切换反映状态', async () => {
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
    expect(包装.findComponent({ name: 'AnimatedSwitchThumb' }).exists()).toBe(true)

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
