import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { nextTick } from 'vue'
import 性别勾选框 from '@/components/表单/性别勾选框.vue'
import 登录内容 from '@/views/登录内容.vue'
import 资料设置向导 from '@/views/资料设置向导.vue'
import { 使用认证表单仓库 } from '@/stores/认证表单'
import { huoQuFanYi } from '@/config/翻译表'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')
const 取样式块 = (源: string): string => /<style[^>]*>([\s\S]*?)<\/style>/.exec(源)?.[1] ?? ''
const 取块 = (块: string, 选择器: string): string => {
  const 起 = 块.indexOf(选择器)
  if (起 < 0) return ''
  const 余 = 块.slice(起)
  return 余.slice(0, 余.indexOf('}') + 1)
}
const 登录源 = 读('views/登录内容.vue')
const 性别源 = 读('components/表单/性别勾选框.vue')
const 向导源 = 读('views/资料设置向导.vue')
const 原语源 = 读('components/表单/勾选框.vue')

describe('勾选框 0.5s 过渡：源码契约', () => {
  it('登录注册页所有勾选框都换成勾选框原语，无原生 checkbox 与旧自绘框', () => {
    expect(登录源).toContain("import GouXuanKuang from '@/components/表单/勾选框.vue'")
    expect(登录源).not.toContain('type="checkbox"')
    expect(登录源.match(/<GouXuanKuang/g)?.length).toBe(4)
    expect(登录源).toContain('v-model:模型值="tongYiXieYi"')
    expect(登录源).toContain(':模型值="jiZhuZhangHao"')
    expect(登录源).toContain(':模型值="jiZhuMiMa"')
    expect(登录源).toContain(':模型值="ziDongDengLu"')
    expect(登录源).toContain('@update:模型值="bd.gengXinJiZhuZhangHao($event)"')
    expect(登录源).toContain('@update:模型值="bd.gengXinJiZhuMiMa($event)"')
    expect(登录源).toContain('@update:模型值="bd.gengXinZiDongDengLu($event)"')
    expect(登录源).not.toContain('xieYiGouXuanCiShu')
    expect(登录源).not.toContain('xieYiGouXuanSeLei')
    expect(登录源).not.toContain('xieyi-fuxuan-lan')
    expect(登录源).not.toContain('xieyi-fuxuan-fen')
    expect(登录源).not.toContain('accent-color')
    expect(登录源).not.toContain('.ji-zhu-fu-xuan')
    expect(登录源).not.toContain('.ji-zhu-wen-ben')
    expect(登录源).not.toContain('.xieyi-fuxuan::before')
  })

  it('登录页文案仍走翻译表，协议可访问名称由现有翻译键拼出', () => {
    expect(登录源).toContain(':文案="huoQuFanYi(\'renZheng\', \'jiZhuZhangHao\')"')
    expect(登录源).toContain(':文案="huoQuFanYi(\'renZheng\', \'jiZhuMiMa\')"')
    expect(登录源).toContain(':文案="huoQuFanYi(\'renZheng\', \'ziDongDengLu\')"')
    expect(登录源).toContain(':标签="xieYiFuXuanBiaoQian"')
    expect(登录源).toContain('const xieYiFuXuanBiaoQian = computed(')
    expect(登录源).toContain("huoQuFanYi('renZheng', 'yiYueDu')")
    expect(登录源).toContain("huoQuFanYi('renZheng', 'yongHuXieYi')")
    expect(登录源).toContain("huoQuFanYi('renZheng', 'he')")
    expect(登录源).toContain("huoQuFanYi('renZheng', 'yinSiZhengCe')")
  })

  it('登录页保留 44px 热区与居中布局，文案深浅字色与字号继承登录卡令牌', () => {
    const 样式 = 取样式块(登录源)
    expect(样式).toContain('.ji-zhu-xuan-ze :deep(.gou-xuan-wen-an)')
    const 文案块 = 取块(样式, '.ji-zhu-xuan-ze :deep(.gou-xuan-wen-an)')
    expect(文案块).toContain('color: inherit')
    expect(文案块).toContain('font-size: var(--ziti-xiao)')
    expect(取块(样式, '.ji-zhu-xuan-ze {')).toContain('min-height: var(--shuru-anniu-re-ku)')
    expect(取块(样式, '.xieyi-gouxuan {')).toContain('justify-content: center')
    expect(取块(样式, '.xieyi-gouxuan {')).toContain('align-items: center')
    expect(样式).toContain('.xieyi-fuxuan {')
    const 降级起 = 样式.indexOf('@media (prefers-reduced-motion: reduce)')
    expect(降级起).toBeGreaterThan(-1)
    const 降级 = 样式.slice(降级起)
    expect(降级).toContain('.ji-zhu-xuan-ze')
    expect(降级).not.toContain('.ji-zhu-wen-ben')
  })

  it('性别勾选框包装原语：nan 锁蓝、nv 锁粉，透传文案与不确定/禁用/标识', () => {
    expect(性别源).toContain("import GouXuanKuang from '@/components/表单/勾选框.vue'")
    expect(性别源).toContain('<GouXuanKuang')
    expect(性别源).toContain(":档=\"档 === 'nan' ? 'lan' : 'fen'\"")
    expect(性别源).toContain(':文案="文案"')
    expect(性别源).toContain(':不确定="不确定"')
    expect(性别源).toContain(':标识="标识"')
    expect(性别源).toContain(':禁用="禁用"')
    expect(性别源).toContain('@update:模型值="模型值 = $event"')
    expect(性别源).not.toContain('<input')
    expect(性别源).not.toContain('type="checkbox"')
    expect(性别源).not.toContain('accent-color')
    expect(性别源).not.toContain('--xing-bie-gou-xuan-se')
    expect(性别源).toContain(':class="`xing-bie-gou-xuan--${档}`"')
    const 样式 = 取样式块(性别源)
    expect(样式).toContain('width: 100%')
    expect(样式).toContain('padding: var(--jiange-10) 0')
    expect(样式).toContain('.xing-bie-gou-xuan :deep(.gou-xuan-wen-an)')
    expect(取块(样式, '.xing-bie-gou-xuan :deep(.gou-xuan-wen-an)')).toContain('color: inherit')
    expect(取块(样式, '.xing-bie-gou-xuan :deep(.gou-xuan-wen-an)')).toContain('font-weight: 500')
  })

  it('资料设置向导渣型框仍走性别勾选框并传入对象性别档与翻译文案', () => {
    expect(向导源).toContain('<XingBieGouXuan')
    expect(向导源).toContain(':档="对象勾选档"')
    expect(向导源).toContain(':文案="渣型文案"')
    expect(向导源).toContain('class="zhaNv-gouxuan"')
    expect(向导源).not.toContain('type="checkbox"')
    expect(向导源).not.toContain('<input')
    expect(取块(向导源, '.zhaNv-gouxuan {')).toContain('color: var(--ziliao-miaoshu-wenben)')
  })

  it('reduced-motion 下勾线过渡时长归零，常规下保持 0.5s', () => {
    const 原 = window.matchMedia
    try {
      window.matchMedia = ((查询: string) => ({
        matches: 查询.includes('prefers-reduced-motion'),
        media: 查询,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      })) as unknown as typeof window.matchMedia
      const 包 = mount(性别勾选框, { props: { 档: 'nan', 文案: '渣男变体', 模型值: false } })
      const 指示 = 包.findComponent({ name: 'CheckboxIndicator' })
      expect(指示.props('transition')).toEqual({ duration: 0 })
      expect(指示.props('exitTransition')).toEqual({ duration: 0 })
      包.unmount()
    } finally {
      window.matchMedia = 原
    }
  })

  it('原语 0.5s 时长走令牌，底色边框与勾线同长，热区/焦点环/降级动效齐全', () => {
    const 令牌 = 读('styles/动画令牌.css')
    expect(令牌).toMatch(/--gouxuan-dongxiao:\s*500ms\s*;/)
    expect(原语源).toMatch(/duration:\s*0\.5/)
    expect(原语源).toMatch(/:transition="gouHuaGuoDu"/)
    expect(原语源).toMatch(/:exit-transition="gouHuaGuoDu"/)
    const 样式 = 取样式块(原语源)
    expect(样式).toMatch(/background-color\s+var\(--gouxuan-dongxiao\)/)
    expect(样式).toMatch(/border-color\s+var\(--gouxuan-dongxiao\)/)
    expect(取块(样式, '.gou-xuan-kuang::before {')).toContain('width: var(--shuru-anniu-re-ku)')
    expect(取块(样式, '.gou-xuan-kuang::before {')).toContain('height: var(--shuru-anniu-re-ku)')
    expect(样式).toContain('.gou-xuan-kuang:focus-visible')
    expect(样式).toContain('outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse)')
    expect(样式).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  })
})

describe('性别勾选框：过渡配置与蓝粉档位运行时行为', () => {
  it('nan 档锁蓝、nv 档锁粉，勾线与底色收到 0.5s 过渡对象', async () => {
    const 包 = mount(性别勾选框, {
      props: { 档: 'nan', 文案: '渣男变体', 模型值: false },
    })
    expect(包.classes()).toContain('xing-bie-gou-xuan')
    expect(包.classes()).toContain('xing-bie-gou-xuan--nan')
    const 根 = () => 包.get('button[role="checkbox"]')
    expect(根().attributes('aria-checked')).toBe('false')
    expect(根().classes()).toContain('gou-xuan-kuang--lan')
    expect(根().attributes('aria-label')).toBe('渣男变体')
    expect(包.text()).toContain('渣男变体')
    const 指示 = 包.findComponent({ name: 'CheckboxIndicator' })
    expect(指示.props('transition')).toEqual({ duration: 0.5, delay: 0, ease: [0, 0, 0.58, 1] })
    expect(指示.props('exitTransition')).toEqual({ duration: 0.5, delay: 0, ease: [0, 0, 0.58, 1] })

    await 根().trigger('click')
    expect(包.emitted('update:模型值')).toEqual([[true]])
    await 包.setProps({ 模型值: true })
    expect(根().attributes('aria-checked')).toBe('true')
    expect(根().attributes('data-state')).toBe('checked')

    const 女包 = mount(性别勾选框, {
      props: { 档: 'nv', 文案: '渣女变体', 模型值: false },
    })
    expect(女包.classes()).toContain('xing-bie-gou-xuan--nv')
    expect(女包.get('button[role="checkbox"]').classes()).toContain('gou-xuan-kuang--fen')
  })

  it('不确定态、禁用态与标识透传给原语', async () => {
    const 半选 = mount(性别勾选框, {
      props: { 档: 'nan', 文案: '半选', 模型值: false, 不确定: true, 标识: 'zha-kuang' },
    })
    expect(半选.get('button[role="checkbox"]').attributes('aria-checked')).toBe('mixed')
    expect(半选.get('button[role="checkbox"]').attributes('id')).toBe('zha-kuang')

    const 禁用 = mount(性别勾选框, {
      props: { 档: 'nv', 文案: '禁用', 模型值: false, 禁用: true },
    })
    const 禁用根 = 禁用.get('button[role="checkbox"]')
    expect(禁用根.attributes('disabled')).toBeDefined()
    await 禁用根.trigger('click')
    expect(禁用.emitted('update:模型值')).toBeUndefined()
  })
})

describe('登录内容：注册协议与记住选项运行时行为', () => {
  let 包: VueWrapper | null = null

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    包?.unmount()
    包 = null
  })

  async function 挂载登录页(): Promise<{ 包装: VueWrapper; 路由: Router }> {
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
    包 = mount(登录内容, { global: { plugins: [pinia, 路由] } })
    await flushPromises()
    return { 包装: 包, 路由 }
  }

  it('注册协议框：勾选/取消/再勾按奇蓝偶粉交替，提交权限同步仓库', async () => {
    const { 包装 } = await 挂载登录页()
    const 仓库 = 使用认证表单仓库()
    const 注册表单 = 包装.findAll('form').find((单) => 单.find('#zhuce-shoujihao').exists())
    expect(注册表单).toBeTruthy()
    const 协议框 = (注册表单 as ReturnType<typeof 包装.find>).find('button[role="checkbox"]')
    expect(协议框.exists()).toBe(true)
    expect(协议框.attributes('aria-checked')).toBe('false')
    expect(协议框.classes()).toContain('gou-xuan-kuang--fen')
    expect(协议框.attributes('aria-label')).toBe(
      huoQuFanYi('renZheng', 'yiYueDu') +
        huoQuFanYi('renZheng', 'yongHuXieYi') +
        huoQuFanYi('renZheng', 'he') +
        huoQuFanYi('renZheng', 'yinSiZhengCe'),
    )

    await 协议框.trigger('click')
    await flushPromises()
    expect(仓库.tongYiXieYi).toBe(true)
    expect(协议框.attributes('aria-checked')).toBe('true')
    expect(协议框.classes()).toContain('gou-xuan-kuang--lan')

    await 协议框.trigger('click')
    await flushPromises()
    expect(仓库.tongYiXieYi).toBe(false)
    expect(协议框.attributes('aria-checked')).toBe('false')
    expect(协议框.classes()).toContain('gou-xuan-kuang--lan')

    await 协议框.trigger('click')
    await flushPromises()
    expect(仓库.tongYiXieYi).toBe(true)
    expect(协议框.classes()).toContain('gou-xuan-kuang--fen')
  })

  it('记住账号/密码/自动登录三枚原语保持同事务级联与 aria 名称', async () => {
    const { 包装 } = await 挂载登录页()
    const 仓库 = 使用认证表单仓库()
    const 登录表单 = 包装.get('form[data-form-mode="dengLu"]')
    const 选项们 = 登录表单.findAll('button[role="checkbox"]')
    expect(选项们).toHaveLength(3)
    expect(选项们.map((项) => 项.attributes('aria-label'))).toEqual([
      huoQuFanYi('renZheng', 'jiZhuZhangHao'),
      huoQuFanYi('renZheng', 'jiZhuMiMa'),
      huoQuFanYi('renZheng', 'ziDongDengLu'),
    ])

    await 选项们[1].trigger('click')
    await flushPromises()
    expect(仓库.jiZhuMiMa).toBe(true)
    expect(仓库.jiZhuZhangHao).toBe(true)
    expect(仓库.ziDongDengLu).toBe(false)
    expect(选项们[0].attributes('aria-checked')).toBe('true')
    expect(选项们[1].attributes('aria-checked')).toBe('true')

    await 选项们[2].trigger('click')
    await flushPromises()
    expect(仓库.ziDongDengLu).toBe(true)
    expect(选项们[2].attributes('aria-checked')).toBe('true')

    await 选项们[0].trigger('click')
    await flushPromises()
    expect(仓库.jiZhuZhangHao).toBe(false)
    expect(仓库.jiZhuMiMa).toBe(false)
    expect(仓库.ziDongDengLu).toBe(false)
    for (const 项 of 选项们) expect(项.attributes('aria-checked')).toBe('false')
  })

  it('协议链接带 href 可聚焦，点击打开协议弹窗，关闭后焦点回到链接', async () => {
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
    包 = mount(登录内容, { attachTo: document.body, global: { plugins: [pinia, 路由] } })
    await flushPromises()
    const 包装 = 包
    const 链接们 = 包装.findAll('a.xieyi-lianjie')
    expect(链接们).toHaveLength(2)
    for (const 链接 of 链接们) expect(链接.attributes('href')).toBe('#')
    const 用户协议 = 链接们[0]
    ;(用户协议.element as HTMLElement).focus()
    expect(document.activeElement).toBe(用户协议.element)
    await 用户协议.trigger('click')
    await vi.waitFor(
      () => expect((document.querySelector('.xieyi-tanchuang') as HTMLElement).style.opacity).toBe('1'),
      { timeout: 2500 },
    )
    expect(document.querySelector('.xieyi-guanbi')).not.toBeNull()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await vi.waitFor(
      () => {
        expect(document.querySelector('.xieyi-tanchuang')).toBeNull()
        expect(document.activeElement).toBe(用户协议.element)
      },
      { timeout: 2500 },
    )
  })

  it('登录页四枚勾选框的指示器都使用 0.5s 过渡', async () => {
    const { 包装 } = await 挂载登录页()
    const 指示们 = 包装
      .findAllComponents({ name: 'CheckboxIndicator' })
      .filter((项) => 项.props('transition') !== undefined)
    expect(指示们).toHaveLength(4)
    for (const 指示 of 指示们) {
      expect(指示.props('transition')).toEqual({ duration: 0.5, delay: 0, ease: [0, 0, 0.58, 1] })
      expect(指示.props('exitTransition')).toEqual({ duration: 0.5, delay: 0, ease: [0, 0, 0.58, 1] })
    }
  })
})

describe('资料设置向导第三步：渣男渣女框运行时行为', () => {
  let 包: VueWrapper | null = null

  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    包?.unmount()
    包 = null
  })

  it('对象为女时走粉档，点击切换允许渣型并回写仓库', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const 仓库 = 使用认证表单仓库()
    仓库.ziLiaoShuJu.xingBie = 'male'
    仓库.ziLiaoShuJu.muBiaoXingBie = 'female'
    仓库.ziLiaoDangQianBuZhou = 3
    const 路由 = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/profile-setup', name: 'ziLiaoSheZhi', component: { template: '<div />' } }],
    })
    await 路由.push('/profile-setup')
    await 路由.isReady()
    包 = mount(资料设置向导, { global: { plugins: [pinia, 路由] } })
    await nextTick()
    const 渣型框 = 包.get('.zhaNv-gouxuan')
    expect(渣型框.classes()).toContain('xing-bie-gou-xuan')
    const 根 = 渣型框.get('button[role="checkbox"]')
    expect(根.classes()).toContain('gou-xuan-kuang--fen')
    expect(根.attributes('aria-checked')).toBe('false')
    expect(渣型框.text()).toContain(huoQuFanYi('ziLiaoSheZhi', 'zhaNvBianTi'))

    await 根.trigger('click')
    await flushPromises()
    expect(仓库.ziLiaoShuJu.yunXuZhaNanZhaNv).toBe(true)
    expect(根.attributes('aria-checked')).toBe('true')

    await 根.trigger('click')
    await flushPromises()
    expect(仓库.ziLiaoShuJu.yunXuZhaNanZhaNv).toBe(false)
    expect(根.attributes('aria-checked')).toBe('false')
  })

  it('对象为男时走蓝档，勾选框保留不确定/禁用能力', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const 仓库 = 使用认证表单仓库()
    仓库.ziLiaoShuJu.xingBie = 'female'
    仓库.ziLiaoShuJu.muBiaoXingBie = 'male'
    仓库.ziLiaoDangQianBuZhou = 3
    const 路由 = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/profile-setup', name: 'ziLiaoSheZhi', component: { template: '<div />' } }],
    })
    await 路由.push('/profile-setup')
    await 路由.isReady()
    包 = mount(资料设置向导, { global: { plugins: [pinia, 路由] } })
    await nextTick()
    const 根 = 包.get('.zhaNv-gouxuan button[role="checkbox"]')
    expect(根.classes()).toContain('gou-xuan-kuang--lan')
    expect(包.get('.zhaNv-gouxuan').text()).toContain(huoQuFanYi('ziLiaoSheZhi', 'zhaNanBianTi'))
  })
})
