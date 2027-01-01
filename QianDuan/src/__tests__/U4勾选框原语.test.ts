import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import 勾选框 from '../components/表单/勾选框.vue'
import 登录内容 from '../views/登录内容.vue'
import { 使用认证表单仓库 } from '../stores/认证表单'

const 源 = readFileSync(resolve(__dirname, '../components/表单/勾选框.vue'), 'utf8')
const 样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(源)?.[1] ?? ''

describe('U4 勾选框原语：Animate UI Checkbox 与档位原语', () => {
  it('使用 Animate UI Checkbox 原语并显式传入 0.5s 勾画与退场过渡', () => {
    const 导入块 = /import\s*\{([^}]*)\}\s*from\s*'@animate-ui\/vue\/primitives\/reka-ui'/.exec(源)?.[1] ?? ''
    expect(导入块).toContain('CheckboxRoot')
    expect(导入块).toContain('CheckboxIndicator')
    expect(源).toMatch(/duration:\s*0\.5/)
    expect(源).toMatch(/delay:\s*0/)
    expect(源).toMatch(/ease:\s*\[0,\s*0,\s*0\.58,\s*1\]/)
    expect(源).toMatch(/:transition="[^"]+"/)
    expect(源).toMatch(/:exit-transition="[^"]+"/)
  })

  it('样式走令牌：底色与边框过渡同长 0.5s、44px 热区、焦点环、reduced-motion', () => {
    expect(样式).toMatch(/background-color[^;]*var\(--gouxuan-dongxiao\)/)
    expect(样式).toMatch(/border-color[^;]*var\(--gouxuan-dongxiao\)/)
    expect(样式).toMatch(/cubic-bezier\(0,\s*0,\s*0\.58,\s*1\)/)
    expect(样式).toMatch(/var\(--shuru-anniu-re-ku\)/)
    expect(样式).toMatch(/var\(--jujiao-huan-yanse\)/)
    expect(样式).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    expect(样式).toMatch(/var\(--gouxuan-lan-di\)/)
    expect(样式).toMatch(/var\(--gouxuan-lan-bian\)/)
    expect(样式).toMatch(/var\(--gouxuan-lan-gou\)/)
    expect(样式).toMatch(/var\(--gouxuan-fen-di\)/)
    expect(样式).toMatch(/var\(--gouxuan-fen-bian\)/)
    expect(样式).toMatch(/var\(--gouxuan-fen-gou\)/)
    expect(样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(样式).not.toMatch(/rgba?\(/)
    expect(样式).not.toMatch(/\b\d+(\.\d+)?m?s\b/)
  })

  it('不再用本地勾选次数决定颜色：档位只剩 lan/fen，未传档默认蓝档，取消再勾不自行翻粉', async () => {
    expect(源).not.toContain('gouXuanCiShu')
    expect(源).not.toMatch(/watch\(\s*模型值/)
    expect(源).not.toMatch(/['"]auto['"]/)
    expect(源).toContain("档?: 'lan' | 'fen'")
    expect(源).toContain("档: 'lan'")

    const 包装 = mount(勾选框, { props: { 模型值: false, 文案: '我已阅读并同意' } })
    const 根 = () => 包装.get('button[role="checkbox"]')
    expect(根().attributes('aria-checked')).toBe('false')
    expect(根().classes()).toContain('gou-xuan-kuang--lan')
    expect(根().classes()).not.toContain('gou-xuan-kuang--fen')

    await 根().trigger('click')
    expect(包装.emitted('update:模型值')).toEqual([[true]])
    await 包装.setProps({ 模型值: true })
    expect(根().attributes('aria-checked')).toBe('true')
    expect(根().classes()).toContain('gou-xuan-kuang--lan')

    await 根().trigger('click')
    expect(包装.emitted('update:模型值')).toEqual([[true], [false]])
    await 包装.setProps({ 模型值: false })
    expect(根().classes()).toContain('gou-xuan-kuang--lan')

    await 根().trigger('click')
    expect(包装.emitted('update:模型值')).toEqual([[true], [false], [true]])
    await 包装.setProps({ 模型值: true })
    expect(根().classes()).toContain('gou-xuan-kuang--lan')
    expect(根().classes()).not.toContain('gou-xuan-kuang--fen')
  })

  it('CheckboxIndicator 收到 transition 与 exitTransition 两个 0.5s 对象', () => {
    const 包装 = mount(勾选框, { props: { 模型值: true } })
    const 指示 = 包装.findComponent({ name: 'CheckboxIndicator' })
    expect(指示.exists()).toBe(true)
    expect(指示.props('transition')).toEqual({ duration: 0.5, delay: 0, ease: [0, 0, 0.58, 1] })
    expect(指示.props('exitTransition')).toEqual({ duration: 0.5, delay: 0, ease: [0, 0, 0.58, 1] })
    expect(包装.find('.gou-xuan-gou').exists()).toBe(true)
  })

  it('档位可显式锁定蓝或粉，不受勾选状态影响', async () => {
    const 蓝 = mount(勾选框, { props: { 模型值: false, 档: 'lan' } })
    expect(蓝.get('button[role="checkbox"]').classes()).toContain('gou-xuan-kuang--lan')
    await 蓝.get('button[role="checkbox"]').trigger('click')
    await 蓝.setProps({ 模型值: true })
    expect(蓝.get('button[role="checkbox"]').classes()).toContain('gou-xuan-kuang--lan')

    const 粉 = mount(勾选框, { props: { 模型值: false, 档: 'fen' } })
    expect(粉.get('button[role="checkbox"]').classes()).toContain('gou-xuan-kuang--fen')
    await 粉.get('button[role="checkbox"]').trigger('click')
    await 粉.setProps({ 模型值: true })
    expect(粉.get('button[role="checkbox"]').classes()).toContain('gou-xuan-kuang--fen')
  })

  it('支持不确定态、禁用态与可访问名称', async () => {
    const 半选 = mount(勾选框, { props: { 模型值: false, 不确定: true, 标签: '全选' } })
    const 半选根 = 半选.get('button[role="checkbox"]')
    expect(半选根.attributes('aria-checked')).toBe('mixed')
    expect(半选根.attributes('aria-label')).toBe('全选')

    const 禁用 = mount(勾选框, { props: { 模型值: false, 禁用: true, 文案: '不可改' } })
    const 禁用根 = 禁用.get('button[role="checkbox"]')
    expect(禁用根.attributes('disabled')).toBeDefined()
    expect(禁用根.attributes('aria-label')).toBe('不可改')
    await 禁用根.trigger('click')
    expect(禁用.emitted('update:模型值')).toBeUndefined()

    const 文案 = mount(勾选框, { props: { 模型值: false, 文案: '记住我' } })
    expect(文案.text()).toContain('记住我')
    expect(文案.get('button[role="checkbox"]').attributes('aria-label')).toBe('记住我')
  })
})

describe('认证三勾选框组级配色：三框同色，全空后下一次勾选才翻档', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    setActivePinia(createPinia())
  })

  it('初始档为蓝；三框全勾后取消再勾自动登录，组级档位保持蓝不变', () => {
    const 仓库 = 使用认证表单仓库()
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinZiDongDengLu(true)
    expect([仓库.jiZhuZhangHao, 仓库.jiZhuMiMa, 仓库.ziDongDengLu]).toEqual([true, true, true])
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinZiDongDengLu(false)
    expect([仓库.jiZhuZhangHao, 仓库.jiZhuMiMa, 仓库.ziDongDengLu]).toEqual([true, true, false])
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinZiDongDengLu(true)
    expect(仓库.gouXuanDang).toBe('lan')
  })

  it('三框全取消后保持原档，下一次任意勾选翻为粉档', () => {
    const 仓库 = 使用认证表单仓库()
    仓库.gengXinZiDongDengLu(true)
    仓库.gengXinJiZhuZhangHao(false)
    expect([仓库.jiZhuZhangHao, 仓库.jiZhuMiMa, 仓库.ziDongDengLu]).toEqual([false, false, false])
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinJiZhuMiMa(true)
    expect(仓库.gouXuanDang).toBe('fen')
  })

  it('只勾记住账号：默认蓝，取消再勾变粉', () => {
    const 仓库 = 使用认证表单仓库()
    仓库.gengXinJiZhuZhangHao(true)
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinJiZhuZhangHao(false)
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinJiZhuZhangHao(true)
    expect(仓库.gouXuanDang).toBe('fen')
  })

  it('非全空状态下取消再勾任一框都不翻档；再次全空后下一次勾选翻回蓝档', () => {
    const 仓库 = 使用认证表单仓库()
    仓库.gengXinJiZhuMiMa(true)
    expect([仓库.jiZhuZhangHao, 仓库.jiZhuMiMa]).toEqual([true, true])
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinJiZhuMiMa(false)
    expect(仓库.jiZhuZhangHao).toBe(true)
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinJiZhuMiMa(true)
    expect(仓库.gouXuanDang).toBe('lan')

    仓库.gengXinJiZhuZhangHao(false)
    expect(仓库.gouXuanDang).toBe('lan')
    仓库.gengXinJiZhuMiMa(true)
    expect(仓库.gouXuanDang).toBe('fen')

    仓库.gengXinJiZhuZhangHao(false)
    expect(仓库.gouXuanDang).toBe('fen')
    仓库.gengXinZiDongDengLu(true)
    expect(仓库.gouXuanDang).toBe('lan')
  })

  async function 挂载登录页() {
    const 路由 = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/login', name: 'dengLu', component: { template: '<div />' } },
        { path: '/forgot-password', name: 'wangJiMiMa', component: { template: '<div />' } },
      ],
    })
    await 路由.push('/login')
    await 路由.isReady()
    const pinia = createPinia()
    setActivePinia(pinia)
    const 包装 = mount(登录内容, { global: { plugins: [pinia, 路由] } })
    await flushPromises()
    return 包装
  }

  it('登录页三框运行时：默认蓝，取消再勾不变色，全空后下一次勾选三框一起变粉', async () => {
    const 包装 = await 挂载登录页()
    try {
      const 登录表单 = 包装.get('form[data-form-mode="dengLu"]')
      const 选项们 = () => 登录表单.findAll('button[role="checkbox"]')
      const 档们 = () =>
        选项们().map((项) => 项.classes().find((类) => 类.startsWith('gou-xuan-kuang--')))
      expect(档们()).toEqual(['gou-xuan-kuang--lan', 'gou-xuan-kuang--lan', 'gou-xuan-kuang--lan'])

      await 选项们()[2].trigger('click')
      await flushPromises()
      expect(选项们().map((项) => 项.attributes('aria-checked'))).toEqual(['true', 'true', 'true'])
      expect(档们()).toEqual(['gou-xuan-kuang--lan', 'gou-xuan-kuang--lan', 'gou-xuan-kuang--lan'])

      await 选项们()[2].trigger('click')
      await flushPromises()
      expect(选项们().map((项) => 项.attributes('aria-checked'))).toEqual(['true', 'true', 'false'])
      expect(档们()).toEqual(['gou-xuan-kuang--lan', 'gou-xuan-kuang--lan', 'gou-xuan-kuang--lan'])

      await 选项们()[2].trigger('click')
      await flushPromises()
      expect(选项们().map((项) => 项.attributes('aria-checked'))).toEqual(['true', 'true', 'true'])
      expect(档们()).toEqual(['gou-xuan-kuang--lan', 'gou-xuan-kuang--lan', 'gou-xuan-kuang--lan'])

      await 选项们()[0].trigger('click')
      await flushPromises()
      expect(选项们().map((项) => 项.attributes('aria-checked'))).toEqual(['false', 'false', 'false'])
      expect(档们()).toEqual(['gou-xuan-kuang--lan', 'gou-xuan-kuang--lan', 'gou-xuan-kuang--lan'])

      await 选项们()[0].trigger('click')
      await flushPromises()
      expect(选项们().map((项) => 项.attributes('aria-checked'))).toEqual(['true', 'false', 'false'])
      expect(档们()).toEqual(['gou-xuan-kuang--fen', 'gou-xuan-kuang--fen', 'gou-xuan-kuang--fen'])
    } finally {
      包装.unmount()
    }
  })

  it('登录页运行时：只勾记住账号默认蓝，取消再勾变粉，三框始终同色', async () => {
    const 包装 = await 挂载登录页()
    try {
      const 登录表单 = 包装.get('form[data-form-mode="dengLu"]')
      const 选项们 = () => 登录表单.findAll('button[role="checkbox"]')
      const 档们 = () =>
        选项们().map((项) => 项.classes().find((类) => 类.startsWith('gou-xuan-kuang--')))

      await 选项们()[0].trigger('click')
      await flushPromises()
      expect(选项们().map((项) => 项.attributes('aria-checked'))).toEqual(['true', 'false', 'false'])
      expect(档们()).toEqual(['gou-xuan-kuang--lan', 'gou-xuan-kuang--lan', 'gou-xuan-kuang--lan'])

      await 选项们()[0].trigger('click')
      await flushPromises()
      expect(选项们().map((项) => 项.attributes('aria-checked'))).toEqual(['false', 'false', 'false'])
      expect(档们()).toEqual(['gou-xuan-kuang--lan', 'gou-xuan-kuang--lan', 'gou-xuan-kuang--lan'])

      await 选项们()[0].trigger('click')
      await flushPromises()
      expect(选项们().map((项) => 项.attributes('aria-checked'))).toEqual(['true', 'false', 'false'])
      expect(档们()).toEqual(['gou-xuan-kuang--fen', 'gou-xuan-kuang--fen', 'gou-xuan-kuang--fen'])
    } finally {
      包装.unmount()
    }
  })
})
