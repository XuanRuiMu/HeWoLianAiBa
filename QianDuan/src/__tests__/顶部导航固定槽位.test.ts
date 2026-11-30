import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory, type Router } from 'vue-router'
import { nextTick } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import 全局菜单 from '@/components/全局菜单.vue'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用聊天仓库 } from '@/stores/聊天'
import { teZhengKaiGuanCuoWu } from '@/utils/TeZhengKaiGuan'
import { chuangJianQianTaiCuoWu } from '@/utils/前台错误'
import { QianTaiDaiMa } from '@/config/前台错误码'

const { 刷新当前页面 } = vi.hoisted(() => ({ 刷新当前页面: vi.fn() }))

vi.mock('@/utils/页面刷新', () => ({ 刷新当前页面, 强制刷新当前页面: vi.fn() }))

beforeEach(() => {
  刷新当前页面.mockClear()
  window.history.replaceState(null, '')
})

const 源码根 = resolve(__dirname, '..')
const 菜单源 = readFileSync(resolve(源码根, 'components/全局菜单.vue'), 'utf8')

function 取样式块(源: string): string {
  return [...源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
    .map((匹) => 匹[1])
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
}

function 取模板块(源: string): string {
  const 匹 = /<template>([\s\S]*)<\/template>/.exec(源)
  if (!匹) throw new Error('全局菜单.vue 缺少 <template> 块')
  return 匹[1]
}

function 声明值(样式: string, 选择器: string, 属性: string): string[] {
  const 出: string[] = []
  for (const 规则 of 样式.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const 命中 = 规则[1]
      .split(',')
      .some((部) => 部.trim().replace(/:hover|:focus-visible/g, '') === 选择器)
    if (!命中) continue
    for (const 声明 of 规则[2].matchAll(/(?:^|;)\s*([a-zA-Z-]+)\s*:\s*([^;]+)/g)) {
      if (声明[1].toLowerCase() === 属性) 出.push(声明[2].trim())
    }
  }
  return 出
}

const 样式 = 取样式块(菜单源)
const 模板 = 取模板块(菜单源)

describe('要求3 顶部导航：三按钮在所有页面参与统一空间判断，放不下才收进更多菜单', () => {
  it('返回/主页/撤销固定槽位在全部页面渲染，不得按页面类型整体移除', () => {
    expect(模板).not.toMatch(/v-if="!shiLiaoTianLei"[\s\S]{0,80}class="fanhui-cao-wei"/)
    expect(模板).toMatch(
      /class="fanhui-cao-wei"[\s\S]{0,120}:class="\{ yincang: !导航三钮可见 \|\| !mingLingKeJian\('fanHui'\) \}"/,
    )
    expect(声明值(样式, '.fanhui-cao-wei', 'width')).toEqual(['var(--daohanglan-cao-wei-kuan)'])
    expect(声明值(样式, '.fanhui-cao-wei', 'flex')).toEqual(['none'])
    expect(声明值(样式, '.fanhui-cao-wei.yincang', 'display')).toEqual(['none'])
  })

  it('固定槽位内从左到右依次为返回、主页、撤销，图标方向正确', () => {
    const 槽位起点 = 模板.indexOf('class="fanhui-cao-wei"')
    const 槽位块 = 模板.slice(槽位起点, 模板.indexOf('</button>', 模板.indexOf('class="chexiao-anniu', 槽位起点)))
    const 返回位 = 槽位块.indexOf('class="fanhui-anniu')
    const 主页位 = 槽位块.indexOf('class="zhuye-anniu')
    const 撤销位 = 槽位块.indexOf('class="chexiao-anniu')
    expect(返回位).toBeGreaterThanOrEqual(0)
    expect(主页位).toBeGreaterThan(返回位)
    expect(撤销位).toBeGreaterThan(主页位)
    expect(槽位块.slice(撤销位)).toMatch(/M9 5l7 7-7 7/)
    expect(槽位块.slice(返回位, 主页位)).toMatch(/M15 5l-7 7 7 7/)
  })

  it('更多按钮仍在最左，个人信息按钮移入右区靠右，浮层按左对齐展开', () => {
    const 左区起点 = 模板.indexOf('<div class="caidan-zuo">')
    const 中区起点 = 模板.indexOf('<div class="caidan-zhong">')
    const 右区起点 = 模板.indexOf('<div class="caidan-you">')
    const 左区 = 模板.slice(左区起点, 中区起点)
    const 右区 = 模板.slice(右区起点)
    expect(左区.indexOf('ref="qitaChuFaQi"')).toBeGreaterThanOrEqual(0)
    expect(左区.indexOf('ref="yongHuChuFaQi"')).toBe(-1)
    expect(右区.indexOf('ref="yongHuChuFaQi"')).toBeGreaterThanOrEqual(0)
    for (const 选择器 of ['class="junshi-anniu"', 'class="zhuti-qiehuan-anniu', 'class="tongzhi-anniu"', 'class="banben-wenben"']) {
      const 位置 = 右区.indexOf(选择器)
      if (位置 >= 0) expect(右区.indexOf('ref="yongHuChuFaQi"')).toBeGreaterThan(位置)
    }
    expect(菜单源).toMatch(/使用浮层定位\(qitaChuFaQi,\s*qitaFuCeng,\s*\{\s*duiQi:\s*'zuo',/)
    expect(菜单源).toMatch(/使用浮层定位\(yongHuChuFaQi,\s*yongHuFuCeng,\s*\{\s*duiQi:\s*'you',/)
  })

  it('聊天类页面三按钮在更多菜单中有可操作入口', () => {
    const 更多菜单 = 模板.slice(模板.indexOf(':id="qitaCaiDanId"'))
    for (const 类 of ['fanhui-anniu', 'zhuye-anniu', 'chexiao-anniu']) {
      expect(更多菜单).toContain(类)
    }
    expect(更多菜单).toContain('data-testid="qita-caidan-fan-hui"')
    expect(更多菜单).toContain('data-testid="qita-caidan-zhu-ye"')
    expect(更多菜单).toContain('data-testid="qita-caidan-che-xiao"')
  })

  it('槽位宽度由三枚按钮尺寸与两个间距档推导，无第二处字面量', () => {
    expect(样式).toMatch(
      /--daohanglan-cao-wei-kuan:\s*calc\(var\(--daohanglan-anniu-chi\) \* 3 \+ var\(--jiange-xiao\) \* 2\)/,
    )
    for (const 选择器 of ['.fanhui-anniu', '.zhuye-anniu', '.chexiao-anniu']) {
      expect(声明值(样式, 选择器, 'width')).toEqual(['var(--daohanglan-anniu-chi)'])
      expect(声明值(样式, 选择器, 'height')).toEqual(['var(--daohanglan-anniu-chi)'])
    }
  })

  it('桌面三栏等宽居中，标题回流且由左右等宽留白维持光学居中', () => {
    expect(声明值(样式, '.caidan-neirong', 'grid-template-columns')).toEqual([
      'minmax(0, 1fr) auto minmax(0, 1fr)',
    ])
    expect(声明值(样式, '.caidan-zhong', 'justify-content')).toEqual(['center'])
    expect(声明值(样式, '.liaotian-biaoti-zu', 'position')).toEqual([])
    expect(声明值(样式, '.liaotian-biaoti-zu', 'left')).toEqual([])
    expect(声明值(样式, '.liaotian-biaoti-zu', 'transform')).toEqual([])
  })
})

describe('要求2 顶部导航：只留图标，不留文字标签', () => {
  it('返回/主页/更多的文字标签与其显隐规则全部删除', () => {
    for (const 死类 of ['fanhui-wenzi', 'zhuye-wenzi', 'qita-wenzi']) {
      expect(菜单源, `残留 ${死类}`).not.toContain(死类)
    }
    expect(菜单源).not.toMatch(/\.caidan-zuo\s*\{[^}]*gap:\s*var\(--jiange-da\)/)
  })

  it('图标按钮保留 title 与 aria-label 作为可读名称', () => {
    expect(模板).toMatch(/class="fanhui-anniu[\s\S]{0,220}?:title="huoQuFanYi\('caidan', 'fanHui'\)"/)
    expect(模板).toMatch(
      /class="fanhui-anniu[\s\S]{0,260}?:aria-label="huoQuFanYi\('caidan', 'fanHui'\)"/,
    )
    expect(模板).toMatch(/class="zhuye-anniu[\s\S]{0,220}?:aria-label="huoQuFanYi\('caidan', 'zhuYe'\)"/)
    expect(模板).toMatch(
      /class="chexiao-anniu[\s\S]{0,420}?:title="huoQuFanYi\('caidan', 'cheXiao'\)"/,
    )
    expect(模板).toMatch(
      /class="chexiao-anniu[\s\S]{0,460}?:aria-label="huoQuFanYi\('caidan', 'cheXiao'\)"/,
    )
    expect(模板).toMatch(/class="qita-xuanxiang[\s\S]{0,400}?:aria-label="huoQuFanYi\('caidan', 'gengDuo'\)"/)
    expect(模板).toMatch(
      /class="yonghu-xuanxiang[\s\S]{0,400}?:aria-label="huoQuFanYi\('caidan', 'zhangHaoSheZhi'\)"/,
    )
  })
})

describe('要求3 顶部导航：非聊天页中间完全空出', () => {
  it('页面标题 h1 与路由标题映射整体删除', () => {
    for (const 死标识 of ['ye-mian-biao-ti', 'dangQianYeMianBiaoTi', 'fanYiBiaoTiDuiZhao']) {
      expect(菜单源, `残留 ${死标识}`).not.toContain(死标识)
    }
  })

  it('中区只有军师按钮与标题组，标题受自身 max-width 约束不外溢', () => {
    const 中区 = 模板.slice(
      模板.indexOf('<div class="caidan-zhong">'),
      模板.indexOf('<div class="caidan-you">'),
    )
    expect(中区).toContain('class="junshi-anniu"')
    expect(中区).toContain('class="liaotian-biaoti-zu"')
    expect(声明值(样式, '.jiaose-mingcheng-caidan', 'overflow')).toEqual(['visible'])
    expect(声明值(样式, '.jiaose-mingcheng-caidan', 'text-overflow')).toEqual([])
    expect(声明值(样式, '.jiaose-mingcheng-caidan', 'white-space')).toEqual(['normal'])
    expect(样式).not.toMatch(/\.jiaose-mingcheng-caidan\s*\{[^}]*max-width:\s*(?:80px|70px)/)
    expect(样式).not.toMatch(/@media\s*\(max-width:\s*374px\)\s*\{\s*\.jiaose-mingcheng-caidan/)
  })

  it('会话名在回流布局中光学居中：军师左侧、等宽隐形占位右侧', () => {
    expect(声明值(样式, '.liaotian-biaoti-zu', 'max-width')).toEqual([
      'var(--liaotian-biaoti-kuan)',
    ])
    expect(声明值(样式, '.jiaose-mingcheng-caidan', 'word-break')).toEqual(['break-all'])
    expect(声明值(样式, '.caidan-zhong', 'pointer-events')).toEqual([])
    expect(声明值(样式, '.junshi-dui-chen', 'visibility')).toEqual(['hidden'])
    const 中区 = 模板.slice(
      模板.indexOf('<div class="caidan-zhong">'),
      模板.indexOf('<div class="caidan-you">'),
    )
    const 军师位 = 中区.indexOf('class="junshi-anniu"')
    const 标题位 = 中区.indexOf('class="liaotian-biaoti-zu"')
    const 占位位 = 中区.indexOf('class="junshi-dui-chen"')
    expect(军师位).toBeGreaterThanOrEqual(0)
    expect(标题位).toBeGreaterThan(军师位)
    expect(占位位).toBeGreaterThan(标题位)
  })
})

const 空路由 = { path: '/', component: { template: '<div />' } }

async function 挂载完整于(名字: string): Promise<{ 壳: VueWrapper; 路由: Router }> {
  const 路由 = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'zhuJieMian', component: 空路由.component },
      { path: '/login', name: 'dengLu', component: 空路由.component },
      { path: '/guo-wang-zhan-ji', name: 'guoWangZhanJi', component: 空路由.component },
      { path: '/qi-pao-she-zhi', name: 'qiPaoSheZhi', component: 空路由.component },
      { path: '/chat/:huiHuaId', name: 'liaoTian', component: 空路由.component },
    ],
  })
  await 路由.push({ name: 名字, params: 名字 === 'liaoTian' ? { huiHuaId: 'ce-shi' } : {} })
  await 路由.isReady()
  const 壳 = mount(全局菜单, { global: { plugins: [createPinia(), 路由] }, attachTo: document.body })
  return { 壳, 路由 }
}

async function 挂载于(名字: string): Promise<VueWrapper> {
  return (await 挂载完整于(名字)).壳
}

describe('要求1 头像槽位跨页面结构一致', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  it('主页、战绩页与登录页都渲染同宽槽位，主页三钮可见而登录页三钮隐藏', async () => {
    const 主页 = await 挂载完整于('zhuJieMian')
    const 战绩 = await 挂载完整于('guoWangZhanJi')
    const 登录 = await 挂载完整于('dengLu')
    try {
      for (const { 壳 } of [主页, 战绩, 登录]) {
        const 槽位 = 壳.get('.fanhui-cao-wei')
        expect(槽位.exists()).toBe(true)
        expect(壳.findAll('.yonghu-xuanxiang')).toHaveLength(1)
        expect(壳.findAll('.chexiao-anniu')).toHaveLength(1)
        const 左区 = 壳.get('.caidan-zuo').element
        const 右区 = 壳.get('.caidan-you').element
        expect(左区.contains(壳.get('.yonghu-xuanxiang').element)).toBe(false)
        expect(右区.contains(壳.get('.yonghu-xuanxiang').element)).toBe(true)
      }
      for (const { 壳 } of [主页, 战绩]) {
        expect(壳.findAll('.fanhui-anniu.yincang')).toHaveLength(0)
        expect(壳.findAll('.zhuye-anniu.yincang')).toHaveLength(0)
        expect(壳.findAll('.chexiao-anniu.yincang')).toHaveLength(0)
      }
      expect(登录.壳.get('.fanhui-cao-wei').classes()).toContain('yincang')
    } finally {
      主页.壳.unmount()
      战绩.壳.unmount()
      登录.壳.unmount()
    }
  })

  it('非聊天页中区无内容，聊天页三钮在主栏参与空间判断且玄仍在右区', async () => {
    const 战绩 = await 挂载于('guoWangZhanJi')
    const 气泡 = await 挂载于('qiPaoSheZhi')
    const 聊天 = await 挂载于('liaoTian')
    try {
      for (const 壳 of [战绩, 气泡]) {
        expect(壳.get('.caidan-zhong').element.children).toHaveLength(0)
        expect(壳.get('.caidan-zhong').text()).toBe('')
      }
      expect(聊天.get('.caidan-zhong').element.children).toHaveLength(0)
      expect(聊天.find('.fanhui-cao-wei').exists(), '聊天页三钮不得被结构性移除').toBe(true)
      expect(聊天.get('.caidan-you').element.contains(聊天.get('.yonghu-xuanxiang').element)).toBe(true)
      expect(聊天.find('.qita-xuanxiang').exists()).toBe(true)
    } finally {
      战绩.unmount()
      气泡.unmount()
      聊天.unmount()
    }
  })
})

describe('要求7 撤销键与主页键行为', () => {
  it('撤销键在主页可见，无前进历史时保持可见但禁用且不触发前进', async () => {
    const { 壳, 路由 } = await 挂载完整于('zhuJieMian')
    const 前进 = vi.spyOn(路由, 'forward')
    try {
      const 撤销 = 壳.get('.chexiao-anniu')
      expect(撤销.classes()).not.toContain('yincang')
      expect(撤销.attributes('disabled')).toBeDefined()
      expect(撤销.attributes('aria-disabled')).toBe('true')
      expect(撤销.attributes('title')).toBe('撤销')
      await 撤销.trigger('click')
      expect(前进).not.toHaveBeenCalled()
    } finally {
      壳.unmount()
    }
  })

  it('popstate 报告可前进历史后撤销键启用并调用 router.forward', async () => {
    const { 壳, 路由 } = await 挂载完整于('guoWangZhanJi')
    const 前进 = vi.spyOn(路由, 'forward')
    try {
      expect(壳.get('.chexiao-anniu').attributes('disabled')).toBeDefined()
      const 历史状态 = { forward: '/guo-wang-zhan-ji' }
      window.history.replaceState(历史状态, '')
      window.dispatchEvent(new PopStateEvent('popstate', { state: 历史状态 }))
      await nextTick()
      const 撤销 = 壳.get('.chexiao-anniu')
      expect(撤销.attributes('disabled')).toBeUndefined()
      expect(撤销.attributes('aria-disabled')).toBe('false')
      await 撤销.trigger('click')
      expect(前进).toHaveBeenCalledTimes(1)
    } finally {
      壳.unmount()
    }
  })

  it('主页点击主页按钮刷新当前页面，不再重复跳转', async () => {
    const { 壳, 路由 } = await 挂载完整于('zhuJieMian')
    const 跳转 = vi.spyOn(路由, 'push')
    try {
      await 壳.get('.zhuye-anniu').trigger('click')
      expect(刷新当前页面).toHaveBeenCalledTimes(1)
      expect(跳转).not.toHaveBeenCalled()
    } finally {
      壳.unmount()
    }
  })

  it('非主页点击主页按钮回到主页，不触发刷新', async () => {
    const { 壳, 路由 } = await 挂载完整于('guoWangZhanJi')
    const 跳转 = vi.spyOn(路由, 'push')
    try {
      await 壳.get('.zhuye-anniu').trigger('click')
      expect(跳转).toHaveBeenCalledWith('/')
      expect(刷新当前页面).not.toHaveBeenCalled()
    } finally {
      壳.unmount()
    }
  })
})

describe('FP-04 顶栏收纳：需求求和判定，低优先级先收，放得下绝不收', () => {
  async function 挂载几何菜单(名字: 'liaoTian' | 'zhuJieMian' = 'liaoTian') {
    vi.useFakeTimers()
    vi.stubGlobal('requestAnimationFrame', (回调: FrameRequestCallback) =>
      window.setTimeout(() => 回调(0), 0),
    )
    vi.stubGlobal('cancelAnimationFrame', (标识: number) => window.clearTimeout(标识))
    let 触发尺寸变化 = (): void => undefined
    const 活动尺寸观察器 = new Set<可控尺寸观察器>()
    class 可控尺寸观察器 implements ResizeObserver {
      private readonly 回调: ResizeObserverCallback
      constructor(回调: ResizeObserverCallback) {
        this.回调 = 回调
        活动尺寸观察器.add(this)
      }
      observe(元素: Element): void {
        if (元素.classList.contains('caidan-neirong')) {
          触发尺寸变化 = (): void => this.回调([], this)
        }
      }
      unobserve(): void {}
      disconnect(): void {
        活动尺寸观察器.delete(this)
      }
    }
    vi.stubGlobal('ResizeObserver', 可控尺寸观察器)
    const 添加监听 = vi.spyOn(window, 'addEventListener')
    const 移除监听 = vi.spyOn(window, 'removeEventListener')
    const 监听数量 = (类型: string): number => {
      const 已添加 = new Set(
        添加监听.mock.calls.filter(([名称]) => 名称 === 类型).map(([, 回调]) => 回调),
      )
      return (
        已添加.size -
        移除监听.mock.calls.filter(([名称, 回调]) => 名称 === 类型 && 已添加.has(回调)).length
      )
    }
    const pinia = createPinia()
    setActivePinia(pinia)
    const 用户 = 使用用户仓库()
    用户.dangQianYongHu = { id: 'yong-hu', ni_cheng: '测试用户' } as never
    const 聊天 = 使用聊天仓库()
    聊天.jiaoSeXinXi = { id: 'jiao-se', wei_xin_ming: '一个用于验证布局稳定性的很长对象名称' } as never
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'zhuJieMian', component: 空路由.component },
        { path: '/chat/:huiHuaId', name: 'liaoTian', component: 空路由.component },
        { path: '/tong-zhi', name: 'tongZhi', component: 空路由.component },
        { path: '/zhang-hao-an-quan', name: 'zhangHaoAnQuan', component: 空路由.component },
      ],
    })
    await router.push(
      名字 === 'liaoTian' ? { name: 'liaoTian', params: { huiHuaId: 'ce-shi' } } : { name: 名字 },
    )
    await router.isReady()
    const 壳 = mount(全局菜单, { global: { plugins: [pinia, router] }, attachTo: document.body })
    const 内容 = 壳.get('.caidan-neirong').element as HTMLElement
    let 可用宽度 = 250
    Object.defineProperty(内容, 'clientWidth', { configurable: true, get: () => 可用宽度 })
    内容.getBoundingClientRect = () =>
      ({ left: 0, right: 可用宽度, width: 可用宽度, top: 0, bottom: 52, height: 52, x: 0, y: 0 }) as DOMRect
    const 等待测量 = async (): Promise<void> => {
      for (let 次数 = 0; 次数 < 8; 次数 += 1) {
        await vi.advanceTimersByTimeAsync(60)
        await nextTick()
      }
    }
    const 稳定测量 = async (): Promise<void> => {
      触发尺寸变化()
      await 等待测量()
    }
    return {
      壳,
      router,
      pinia,
      稳定测量,
      等待测量,
      监听数量,
      活动尺寸观察器数量: (): number => 活动尺寸观察器.size,
      触发尺寸变化: (): void => 触发尺寸变化(),
      设置宽度: (宽度: number): void => {
        可用宽度 = 宽度
      },
      清理: (): void => {
        壳.unmount()
        teZhengKaiGuanCuoWu.value = null
        document.body.replaceChildren()
        vi.clearAllTimers()
        vi.useRealTimers()
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
      },
    }
  }

  interface 可见状态 {
    军师: boolean
    三钮: boolean
    主题: boolean
    通知: boolean
    版本: boolean
  }

  function 期望可见(壳: VueWrapper, 状态: 可见状态): void {
    expect(壳.find('.junshi-anniu').exists(), '中区军师按钮').toBe(状态.军师)
    expect(
      壳.get('.fanhui-cao-wei').classes().includes('yincang'),
      '返回/主页/撤销固定槽位',
    ).toBe(!状态.三钮)
    expect(壳.find('.zhuti-qiehuan-anniu').exists(), '主题').toBe(状态.主题)
    expect(壳.find('.tongzhi-anniu').exists(), '通知').toBe(状态.通知)
    expect(壳.find('.banben-wenben').exists(), '版本号').toBe(状态.版本)
    expect(壳.find('.qita-xuanxiang').exists(), '更多入口永不被收').toBe(true)
    expect(
      壳.get('.yonghu-xuanxiang').classes().includes('yincang'),
      '玄入口永不被收',
    ).toBe(false)
  }

  function 档状态(档: number, 聊天: boolean): 可见状态 {
    return {
      军师: 聊天 && 档 <= 3,
      三钮: 档 <= 4,
      主题: 档 <= 2,
      通知: 档 <= 1,
      版本: 档 <= 0,
    }
  }

  it('宽屏聊天页把全部按钮放在外面，一个都不收，三钮不再走聊天页特权', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(0, true))
      expect(环境.壳.get('.caidan-zhong').element.children.length).toBeGreaterThanOrEqual(2)
      expect(环境.壳.get('.jiaose-mingcheng-caidan').text()).toBe('一个用于验证布局稳定性的很长对象名称')
    } finally {
      环境.清理()
    }
  })

  it('窄屏按低优先级先收：版本→通知→主题→军师→返回，只收真正换得下空间的档', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      for (const [宽度, 档] of [
        [900, 0],
        [800, 1],
        [700, 2],
        [500, 4],
        [300, 5],
      ] as const) {
        环境.设置宽度(宽度)
        await 环境.稳定测量()
        期望可见(环境.壳, 档状态(档, true))
      }
    } finally {
      环境.清理()
    }
  })

  it('空间回涨严格恢复：来回跨越多个档位不抖动，重复测量结果不变且不留定时器', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      const 序列 = [
        [900, 0],
        [700, 2],
        [300, 5],
        [700, 2],
        [900, 0],
      ] as const
      for (const [宽度, 档] of 序列) {
        环境.设置宽度(宽度)
        await 环境.稳定测量()
        期望可见(环境.壳, 档状态(档, true))
      }
      const 首次维度 = 环境.壳.get('.caidan-zhong').element.children.length
      await 环境.稳定测量()
      await 环境.稳定测量()
      expect(环境.壳.get('.caidan-zhong').element.children.length).toBe(首次维度)
      期望可见(环境.壳, 档状态(0, true))
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      环境.清理()
    }
  })

  it('被收进菜单的按钮在更多菜单里都有等价入口，还放得下时菜单不重复放', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      await 环境.壳.get('.qita-xuanxiang').trigger('keydown', { key: 'ArrowDown' })
      await nextTick()
      await nextTick()
      for (const 标识 of ['jun-shi', 'zhu-ti', 'tong-zhi', 'ban-ben']) {
        expect(
          document.querySelector(`[data-testid="qita-caidan-${标识}"]`),
          `主栏已显示时菜单不应重复 ${标识}`,
        ).toBeNull()
      }
      for (const 标识 of ['fan-hui', 'zhu-ye', 'che-xiao']) {
        expect(document.querySelector(`[data-testid="qita-caidan-${标识}"]`)).toBeNull()
      }
      document.querySelector<HTMLElement>('.qita-caidan-fuceng')?.remove()
    } finally {
      环境.清理()
    }
  })

  it('最小顶栏把五项命令与三钮全部归入可键盘操作的更多菜单，军师命令同源并关闭浮层', async () => {
    const 环境 = await 挂载几何菜单()
    const 军师事件 = vi.fn()
    window.addEventListener('junshi-zhankai', 军师事件)
    try {
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(5, true))
      await 环境.壳.get('.qita-xuanxiang').trigger('keydown', { key: 'ArrowDown' })
      await nextTick()
      await nextTick()
      for (const 标识 of ['jun-shi', 'ge-ren', 'zhu-ti', 'tong-zhi', 'ban-ben']) {
        expect(document.querySelector(`[data-testid="qita-caidan-${标识}"]`)).not.toBeNull()
      }
      for (const 标识 of ['fan-hui', 'zhu-ye', 'che-xiao']) {
        expect(document.querySelector(`[data-testid="qita-caidan-${标识}"]`)).not.toBeNull()
      }
      expect(document.activeElement?.getAttribute('role')).toBe('menuitem')
      expect(document.querySelector('[data-testid="qita-caidan-ban-ben"]')?.textContent).toContain('版本号')
      expect(
        Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter(
          (元素) => 元素.textContent?.trim() === '账号设置',
        ),
      ).toHaveLength(1)
      const 军师菜单项 = document.querySelector<HTMLButtonElement>('[data-testid="qita-caidan-jun-shi"]')
      expect(军师菜单项).not.toBeNull()
      军师菜单项?.click()
      expect(军师事件).toHaveBeenCalledTimes(1)
      await nextTick()
      expect(document.querySelector('.qita-caidan-fuceng')).toBeNull()
    } finally {
      window.removeEventListener('junshi-zhankai', 军师事件)
      环境.清理()
    }
  })

  it('非聊天页同样先收低优先级，宽屏三钮可见且菜单不重复主页入口', async () => {
    const 环境 = await 挂载几何菜单('zhuJieMian')
    try {
      环境.设置宽度(760)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(0, false))
      await 环境.壳.get('.qita-xuanxiang').trigger('keydown', { key: 'ArrowDown' })
      await nextTick()
      await nextTick()
      expect(document.querySelector('[data-testid="qita-caidan-zhu-ye"]')).toBeNull()
      await 环境.壳.get('.zhuye-anniu').trigger('click')
      expect(刷新当前页面).toHaveBeenCalledTimes(1)
      document.querySelector<HTMLElement>('.qita-caidan-fuceng')?.remove()

      环境.设置宽度(700)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(0, false))

      环境.设置宽度(600)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(1, false))

      环境.设置宽度(300)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(5, false))

      环境.设置宽度(760)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(0, false))
    } finally {
      环境.清理()
    }
  })

  it('卸载后观察回调与待执行帧全部失效，不再产生测量任务', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      await 环境.稳定测量()
      环境.壳.unmount()
      expect(vi.getTimerCount()).toBe(0)
      环境.触发尺寸变化()
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      环境.清理()
    }
  })

  it('标题再长也只在自身收窄，不参与判定挤掉可操作项', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      const 标题 = 环境.壳.get('.jiaose-mingcheng-caidan').element as HTMLElement
      Object.defineProperty(标题, 'clientWidth', { configurable: true, get: () => 80 })
      Object.defineProperty(标题, 'scrollWidth', { configurable: true, get: () => 1000 })
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(0, true))
      expect(标题.textContent).toBe('一个用于验证布局稳定性的很长对象名称')
      expect(声明值(样式, '.jiaose-mingcheng-caidan', 'overflow')).toEqual(['visible'])
      expect(声明值(样式, '.jiaose-mingcheng-caidan', 'text-overflow')).toEqual([])
    } finally {
      环境.清理()
    }
  })

  it('中区军师按钮出现时计入需求，宽度不够就收掉低优先级而不是让标题溢出', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(0, true))
      expect(环境.壳.find('.junshi-anniu').exists()).toBe(true)
      环境.设置宽度(500)
      await 环境.稳定测量()
      expect(环境.壳.find('.junshi-anniu').exists()).toBe(false)
      expect(环境.壳.get('.fanhui-cao-wei').classes()).not.toContain('yincang')
    } finally {
      环境.清理()
    }
  })

  it('特征开关错误动态出现和消失时无需尺寸回调也按优先级重测', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(0, true))
      teZhengKaiGuanCuoWu.value = chuangJianQianTaiCuoWu({ code: QianTaiDaiMa.WANG_LUO })
      await 环境.等待测量()
      expect(环境.壳.find('.junshi-kaiGuanWeiQueRen').exists()).toBe(true)
      expect(
        环境.壳.find('.banben-wenben').exists() && 环境.壳.find('.tongzhi-anniu').exists(),
        '错误条占用右侧宽度后必须先收低优先级',
      ).toBe(false)
      teZhengKaiGuanCuoWu.value = null
      await 环境.等待测量()
      expect(环境.壳.find('.junshi-kaiGuanWeiQueRen').exists()).toBe(false)
      期望可见(环境.壳, 档状态(0, true))
    } finally {
      环境.清理()
    }
  })

  it('对方输入提示动态出现和消失时无需尺寸回调也按优先级重测', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      期望可见(环境.壳, 档状态(0, true))
      const 聊天 = 使用聊天仓库(环境.pinia)
      聊天.aiZhuangTai = 'zheng_zai_shu_ru'
      await 环境.等待测量()
      expect(环境.壳.find('.duifang-shuru-tishi').exists()).toBe(true)
      expect(环境.壳.get('.duifang-shuru-tishi').text()).toBe('对方正在输入...')
      期望可见(环境.壳, 档状态(0, true))
      聊天.aiZhuangTai = 'kong_xian'
      await vi.advanceTimersByTimeAsync(1000)
      await 环境.等待测量()
      expect(环境.壳.find('.duifang-shuru-tishi').exists()).toBe(false)
      期望可见(环境.壳, 档状态(0, true))
    } finally {
      环境.清理()
    }
  })

  it.each(['.yonghu-xuanxiang', '.qita-xuanxiang'])('菜单打开途中关闭后不恢复 Observer、帧或 DOM 监听', async (选择器) => {
    const 环境 = await 挂载几何菜单()
    try {
      await 环境.稳定测量()
      const 原尺寸观察器数量 = 环境.活动尺寸观察器数量()
      const 原缩放监听数量 = 环境.监听数量('resize')
      const 触发器 = 环境.壳.get(选择器).element as HTMLButtonElement
      触发器.click()
      触发器.click()
      await 环境.等待测量()
      expect(触发器.getAttribute('aria-expanded')).toBe('false')
      expect(环境.活动尺寸观察器数量()).toBe(原尺寸观察器数量)
      expect(环境.监听数量('resize')).toBe(原缩放监听数量)
      expect(环境.监听数量('scroll')).toBe(0)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      环境.清理()
    }
  })

  it('菜单打开途中卸载后不恢复 Observer、帧或 DOM 监听', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      await 环境.稳定测量()
      const 触发器 = 环境.壳.get('.qita-xuanxiang').element as HTMLButtonElement
      触发器.click()
      环境.壳.unmount()
      await 环境.等待测量()
      expect(环境.活动尺寸观察器数量()).toBe(0)
      expect(环境.监听数量('resize')).toBe(0)
      expect(环境.监听数量('scroll')).toBe(0)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      环境.清理()
    }
  })
})

describe('R2/R4 导航收叙根因回归', () => {
  it('P1 三入口不参与收纳序列，按低优先级先收排列，玄恒显且排在右区最后', () => {
    expect(菜单源).toMatch(
      /const mingLingShunXu = \['banBen', 'tongZhi', 'zhuTi', 'junShi', 'fanHui'\] as const/,
    )
    expect(菜单源).not.toMatch(/mingLingKeJian\('geRen'\)/)
    expect(模板).toMatch(/aria-hidden="false"[\s\S]{0,120}tabindex="0"/)
    const 右区 = 模板.slice(模板.indexOf('<div class="caidan-you">'))
    expect(右区.lastIndexOf('ref="yongHuChuFaQi"')).toBeGreaterThan(右区.indexOf('class="banben-wenben"'))
  })

  it('复制源为纯计算值且不含副标题，副标题禁止选中', () => {
    expect(模板).toMatch(/:data-fu-zhi-ming="xianShiJiaoSeMing"/)
    expect(模板).toMatch(/class="duifang-shuru-tishi bu-ke-xuan-ze"/)
    expect(声明值(样式, '.bu-ke-xuan-ze', 'user-select')).toEqual(['none'])
    const 标题块 = 模板.slice(模板.indexOf('class="jiaose-mingcheng-caidan"'), 模板.indexOf('duifang-shuru-tishi'))
    expect(标题块).not.toContain('{{ duiFangShuRuWenAn }}')
  })

  it('手机视口保留微信名文字，不再隐藏', () => {
    const 手机规则 = /@media \(max-width: 767px\) \{[\s\S]*?\n {2}\}/.exec(样式)?.[0] ?? ''
    expect(手机规则).not.toMatch(/\.yonghu-mingcheng\s*\{[^}]*display:\s*none/)
  })

  it('标题宽度预算与收纳魔数取自站点配置', () => {
    expect(菜单源).toContain("import { DaoHangPeiZhi, yingYongBanBen } from '@/config/站点配置'")
    expect(菜单源).not.toMatch(/Math\.max\(88,/)
    const 配置 = readFileSync(resolve(源码根, 'config/站点配置.ts'), 'utf8')
    for (const 键 of [
      'biaoTiZuiXiaoKuanDu',
      'biaoTiYuLiang',
      'shouNaRongCha',
      'shouNaDangWeiShu',
      'anNiuChiCun',
      'neiJianGe',
      'lieJianGe',
      'junShiKuanDu',
      'banBenKuanDu',
      'yongHuKuanDu',
      'xinXiTiaoKuanDu',
    ]) {
      expect(配置).toContain(键)
    }
    expect(配置).toMatch(/shouNaDangWeiShu:\s*5/)
  })

  it('收纳判据是需求求和，不再用 scrollWidth / rect 越界把布局当尺子', () => {
    expect(菜单源).not.toContain('scrollWidth')
    expect(菜单源).not.toContain('quYuRect')
    expect(菜单源).toMatch(/function 取需求\(档: number\)/)
    expect(菜单源).toMatch(/需\.侧 \* 2/)
    expect(菜单源).not.toMatch(/while \(jiHeKeRongNa\(\)/)
  })

  it('data-shou-na-dang 无 CSS 消费者时不再挂在导航根节点上', () => {
    expect(模板).not.toContain('data-shou-na-dang')
  })
})
