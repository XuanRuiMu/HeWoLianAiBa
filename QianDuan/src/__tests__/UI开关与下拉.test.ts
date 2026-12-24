import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { createVuetify } from 'vuetify'
import { components as Vuetify组件 } from 'vuetify/dist/vuetify.js'
import 开关 from '@/components/表单/开关.vue'
import 下拉选择器 from '@/components/表单/下拉选择器.vue'
import 更多面板 from '@/components/聊天/更多面板.vue'
import 过渡展示 from '@/views/过渡展示.vue'

if (typeof window !== 'undefined' && !window.visualViewport) {
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: {
      width: 1280,
      height: 900,
      offsetLeft: 0,
      offsetTop: 0,
      pageLeft: 0,
      pageTop: 0,
      scale: 1,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    },
  })
}

const Vuetify组件表 = Vuetify组件 as unknown as Record<string, unknown>
const VSwitch = Vuetify组件表.VSwitch
const VSelect = Vuetify组件表.VSelect
const 原生选择标签 = '<' + 'select'
const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8')
const 开关源 = 读('components/表单/开关.vue')
const 下拉源 = 读('components/表单/下拉选择器.vue')
const 更多面板源 = 读('components/聊天/更多面板.vue')
const 过渡展示源 = 读('views/过渡展示.vue')

function 建Vuetify() {
  return createVuetify({ components: { VSwitch, VSelect } })
}

function 挂载(组件: unknown, 选项: Record<string, unknown> = {}) {
  const 全局 = (选项.global ?? {}) as Record<string, unknown>
  return mount(组件 as never, {
    ...选项,
    attachTo: document.body,
    global: {
      ...全局,
      plugins: [建Vuetify(), ...((全局.plugins ?? []) as unknown[])],
    },
  } as never)
}

function 取菜单条目(): HTMLElement[] {
  const 菜单们 = Array.from(document.body.querySelectorAll('.xiala-caidan'))
  const 菜单 = 菜单们[菜单们.length - 1]
  if (!菜单) return []
  return Array.from(菜单.querySelectorAll('.v-list-item')) as HTMLElement[]
}

function 遍历源文件(目录: string, 累加: string[] = []): string[] {
  for (const 项 of readdirSync(目录)) {
    const 全 = join(目录, 项)
    if (statSync(全).isDirectory()) {
      if (项 === 'node_modules' || 项 === '__tests__') continue
      遍历源文件(全, 累加)
    } else if (项.endsWith('.vue') || 项.endsWith('.ts')) {
      累加.push(全)
    }
  }
  return 累加
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('UI 开关：真实 Vuetify VSwitch', () => {
  it('渲染 VSwitch 并保留 role=switch、aria-checked、data-state、.kaiguan、.kaiguan-qiu', async () => {
    const 包装 = 挂载(开关, { props: { 模型值: false, 标签: '公开资料' } })
    expect(包装.findComponent(VSwitch).exists()).toBe(true)
    const 根 = 包装.find('.v-switch')
    expect(根.exists()).toBe(true)
    expect(根.classes()).toContain('kaiguan')
    expect(根.attributes('data-state')).toBe('unchecked')
    const 输入 = 包装.get('input[role="switch"]')
    expect(输入.attributes('aria-checked')).toBe('false')
    expect(输入.attributes('aria-label')).toBe('公开资料')
    expect(包装.find('.v-switch__thumb').exists()).toBe(true)
    expect(包装.find('.v-switch__thumb .kaiguan-qiu').exists()).toBe(true)

    await 输入.trigger('click')
    expect(包装.emitted('更新:模型值')).toEqual([[true]])
    await 包装.setProps({ 模型值: true })
    expect(包装.get('.v-switch').attributes('data-state')).toBe('checked')
    expect(包装.get('.v-switch').classes()).toContain('kaiguan--kai')
    expect(包装.get('input[role="switch"]').attributes('aria-checked')).toBe('true')

    await 包装.get('input[role="switch"]').trigger('click')
    expect(包装.emitted('更新:模型值')).toEqual([[true], [false]])
    包装.unmount()
  })

  it('禁用态带 disabled 且点击不发出更新', async () => {
    const 包装 = 挂载(开关, { props: { 模型值: true, 禁用: true } })
    const 输入 = 包装.get('input[role="switch"]')
    expect(输入.attributes('disabled')).toBeDefined()
    await 输入.trigger('click')
    expect(包装.emitted('更新:模型值')).toBeUndefined()
    包装.unmount()
  })

  it('样式走设计令牌覆盖 Vuetify 默认色，白色圆点过渡与 reduced-motion 齐全', () => {
    expect(开关源).toContain("from 'vuetify/dist/vuetify.js'")
    expect(开关源).toContain('Vuetify组件')
    expect(开关源).toContain('.VSwitch')
    expect(开关源).toContain("inject(Symbol.for('vuetify:theme'), null)")
    expect(开关源).not.toContain('--v-theme-primary')
    expect(开关源).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    expect(开关源).not.toContain('rgba(')
    expect(开关源).not.toContain('rgb(')
    for (const 令牌 of ['--kaiguan-kuan', '--kaiguan-gao', '--kaiguan-jianxi', '--kaiguan-qiu', '--kaiguan-tuodong', '--kaiguan-gui-dao', '--kaiguan-gui-dao-kai', '--kaiguan-qiu-se', '--jujiao-huan-yanse']) {
      expect(开关源, `缺令牌消费 ${令牌}`).toContain(`var(${令牌})`)
    }
    expect(开关源).toContain('transform: translateX(var(--kaiguan-tuodong))')
    expect(开关源).toContain('@media (prefers-reduced-motion: reduce)')
    expect(开关源).not.toMatch(/[0-9]+(\.[0-9]+)?m?s/)
  })
})

describe('UI 下拉：真实 Vuetify VSelect', () => {
  const 时长选项 = [
    { 值: 2, 文本: '2秒' },
    { 值: 3, 文本: '3秒' },
    { 值: 4, 文本: '4秒' },
    { 值: 5, 文本: '5秒' },
    { 值: 6, 文本: '6秒' },
  ]

  it('渲染 VSelect，打开菜单展示全部选项，选中后回传数字原值', async () => {
    const 包装 = 挂载(下拉选择器, { props: { modelValue: 5, 选项: 时长选项, 标签: '时长' } })
    expect(包装.findComponent(VSelect).exists()).toBe(true)
    const 根 = 包装.find('.v-select')
    expect(根.exists()).toBe(true)
    expect(根.classes()).toContain('xiala-xuanzeqi')
    expect(包装.get('input').attributes('aria-label')).toBe('时长')
    expect(包装.get('.v-select__selection-text').text()).toBe('5秒')

    await 包装.get('.v-field').trigger('mousedown')
    await flushPromises()
    const 条目 = 取菜单条目()
    expect(条目.map((项) => 项.textContent?.trim())).toEqual(['2秒', '3秒', '4秒', '5秒', '6秒'])
    const 六秒 = 条目.find((项) => 项.textContent?.includes('6秒'))
    expect(六秒).toBeTruthy()
    六秒!.click()
    await flushPromises()
    expect(包装.emitted('update:modelValue')).toEqual([[6]])
    包装.unmount()
  })

  it('字符串选项回传字符串，禁用态不可打开菜单', async () => {
    const 比例选项 = [
      { 值: '16:9', 文本: '横屏16:9' },
      { 值: '9:16', 文本: '竖屏9:16' },
      { 值: '1:1', 文本: '方形1:1' },
    ]
    const 包装 = 挂载(下拉选择器, { props: { modelValue: '16:9', 选项: 比例选项, 标签: '比例' } })
    expect(包装.get('.v-select__selection-text').text()).toBe('横屏16:9')
    await 包装.get('.v-field').trigger('mousedown')
    await flushPromises()
    const 竖屏 = 取菜单条目().find((项) => 项.textContent?.includes('竖屏9:16'))
    expect(竖屏).toBeTruthy()
    竖屏!.click()
    await flushPromises()
    expect(包装.emitted('update:modelValue')).toEqual([['9:16']])
    包装.unmount()

    const 禁用包 = 挂载(下拉选择器, { props: { modelValue: 5, 选项: 时长选项, 标签: '时长', 禁用: true } })
    expect(禁用包.get('input').attributes('disabled')).toBeDefined()
    await 禁用包.get('.v-field').trigger('mousedown')
    await flushPromises()
    expect(document.body.querySelector('.xiala-caidan')).toBeNull()
    禁用包.unmount()
  })

  it('无 Vuetify 时降级原生 select，选项文本与数字回传保持兼容', async () => {
    const 包装 = mount(下拉选择器, { props: { modelValue: 5, 选项: 时长选项, 标签: '时长' } })
    const 选择 = 包装.get('select.xiala-xuanzeqi')
    expect((选择.element as HTMLSelectElement).value).toBe('5')
    expect(选择.findAll('option').map((项) => 项.text())).toEqual(['2秒', '3秒', '4秒', '5秒', '6秒'])
    await 选择.setValue('6')
    expect(包装.emitted('update:modelValue')).toEqual([[6]])
    包装.unmount()
  })

  it('样式走设计令牌与 xiala 皮肤，无默认蓝、无裸色值、无裸时长', () => {
    expect(下拉源).toContain("from 'vuetify/dist/vuetify.js'")
    expect(下拉源).toContain('Vuetify组件')
    expect(下拉源).toContain('.VSelect')
    expect(下拉源).toContain("inject(Symbol.for('vuetify:theme'), null)")
    expect(下拉源).toContain("contentClass: 'xiala-caidan'")
    expect(下拉源).not.toContain('--v-theme-primary')
    expect(下拉源).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    expect(下拉源).not.toContain('rgba(')
    expect(下拉源).not.toContain('rgb(')
    for (const 令牌 of ['--xiala-beijing', '--xiala-biankuang', '--xiala-yinying', '--xiala-wenben', '--xiala-hover-beijing', '--xiala-hover-wenben', '--zhuse', '--zhuse-dan', '--shuru-quyu-biankuang', '--beijing-kaopian', '--wenben-zhuse', '--wenben-ciuse', '--jujiao-huan-yanse', '--yuanjiao-xiao', '--yuanjiao-zhong']) {
      expect(下拉源, `缺令牌消费 ${令牌}`).toContain(`var(${令牌})`)
    }
    expect(下拉源).toContain('@media (prefers-reduced-motion: reduce)')
    expect(下拉源).not.toMatch(/[0-9]+(\.[0-9]+)?m?s/)
  })
})

describe('更多面板与过渡展示改用 VSelect', () => {
  it('更多面板视频参数区为 2 个 VSelect，选中后提交数字时长与字符串比例', async () => {
    const 面板 = 挂载(更多面板, { props: { zhanKai: true } })
    const 入口 = 面板.findAll('.gengduo-rukou')
    expect(入口).toHaveLength(4)
    await 入口[3].trigger('click')
    const 选择们 = 面板.findAll('.shipin-canshu-xuan')
    expect(选择们).toHaveLength(2)
    expect(面板.findAllComponents(VSelect)).toHaveLength(2)
    expect(面板.findAll('.v-select')).toHaveLength(2)
    expect(面板.findAll('.v-select__selection-text').map((项) => 项.text())).toEqual(['5秒', '横屏16:9'])

    await 面板.find('.shengcheng-xuqiu').setValue('傍晚的海边')
    await 选择们[0].find('.v-field').trigger('mousedown')
    await flushPromises()
    const 六秒 = 取菜单条目().find((项) => 项.textContent?.includes('6秒'))
    expect(六秒).toBeTruthy()
    六秒!.click()
    await flushPromises()
    await 选择们[1].find('.v-field').trigger('mousedown')
    await flushPromises()
    const 竖屏 = 取菜单条目().find((项) => 项.textContent?.includes('竖屏9:16'))
    expect(竖屏).toBeTruthy()
    竖屏!.click()
    await flushPromises()
    await 面板.find('.shengcheng-kaishi').trigger('click')
    expect(面板.emitted('sheng-cheng-shi-pin')?.[0]).toEqual([
      { tiShiCi: '傍晚的海边', shiChang: 6, biLi: '9:16' },
    ])
    面板.unmount()
  })

  it('过渡展示就绪延迟为 1 个 VSelect，6 项文案保持', async () => {
    const 包装 = 挂载(过渡展示)
    expect(包装.findComponent(VSelect).exists()).toBe(true)
    expect(包装.findAll('.v-select')).toHaveLength(1)
    expect(包装.get('.v-select__selection-text').text()).toBe('3秒')
    await 包装.get('.v-field').trigger('mousedown')
    await flushPromises()
    expect(取菜单条目().map((项) => 项.textContent?.trim())).toEqual([
      '0秒（缓存命中）',
      '0.1秒（半截墨迹）',
      '1秒',
      '3秒',
      '8秒',
      '不报就绪',
    ])
    包装.unmount()
  })

  it('全站源码无原生 select 标签，两处页面均接入下拉选择器', () => {
    const 命中: string[] = []
    for (const 文件 of 遍历源文件(源码根)) {
      if (readFileSync(文件, 'utf8').includes(原生选择标签)) 命中.push(文件)
    }
    expect(命中).toEqual([])
    expect(更多面板源).not.toContain(原生选择标签)
    expect(过渡展示源).not.toContain(原生选择标签)
    expect(下拉源).not.toContain(原生选择标签)
    expect(更多面板源).toContain("import XiaLaXuanZeQi from '@/components/表单/下拉选择器.vue'")
    expect(更多面板源).toContain('v-model.number="shiPinShiChang"')
    expect(更多面板源).toContain(':选项="shiChangXuanXiang"')
    expect(更多面板源).toContain(':选项="biLiXuanXiang"')
    expect(过渡展示源).toContain("import XiaLaXuanZeQi from '@/components/表单/下拉选择器.vue'")
    expect(过渡展示源).toContain('v-model.number="就绪延迟秒"')
    expect(过渡展示源).toContain(':选项="就绪延迟选项"')
  })
})
