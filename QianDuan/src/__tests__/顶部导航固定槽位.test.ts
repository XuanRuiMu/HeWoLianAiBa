import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory, type Router } from 'vue-router'
import { nextTick } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import 全局菜单 from '@/components/全局菜单.vue'
import 日夜切换 from '@/components/表单/日夜切换.vue'
import 天气图标 from '@/components/天气图标.vue'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用聊天仓库 } from '@/stores/聊天'
import { teZhengKaiGuanCuoWu } from '@/utils/TeZhengKaiGuan'
import { chuangJianQianTaiCuoWu } from '@/utils/前台错误'
import { QianTaiDaiMa } from '@/config/前台错误码'
import {
  计算顶栏布局,
  顶部菜单优先级表,
  type 顶栏元素项,
  type 顶栏显示条件,
} from '@/config/顶部菜单优先级'
import { DaoHangPeiZhi } from '@/config/站点配置'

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
  it('返回/主页/撤销的显隐只由优先级表与页面条件决定，按元素单独收进更多菜单', () => {
    expect(模板).not.toMatch(/v-if="!shiLiaoTianLei"[\s\S]{0,80}class="fanhui-anniu"/)
    for (const [标识, 类] of [
      ['fanHui', 'fanhui-anniu'],
      ['zhuYe', 'zhuye-anniu'],
      ['cheXiao', 'chexiao-anniu'],
    ] as const) {
      const 条件位 = 模板.indexOf(`v-if="元素可见('${标识}')"`)
      const 类位 = 模板.indexOf(`class="${类}`, 条件位)
      expect(条件位).toBeGreaterThanOrEqual(0)
      expect(类位).toBeGreaterThan(条件位)
      expect(类位 - 条件位).toBeLessThan(120)
      expect(声明值(样式, `.${类}`, 'width')).toEqual(['var(--daohanglan-anniu-chi)'])
      expect(声明值(样式, `.${类}`, 'flex')).toEqual(['none'])
    }
    expect(样式, '显隐交给模板条件，不再保留 display:none 死规则').not.toContain('.yincang')
  })

  it('左组顺序为更多、返回、主页、撤销、军师，图标方向正确', () => {
    const 左区起点 = 模板.indexOf('<div class="caidan-zuo">')
    const 左区 = 模板.slice(左区起点, 模板.indexOf('<div class="caidan-zhong">'))
    const 更多位 = 左区.indexOf('ref="qitaChuFaQi"')
    const 返回位 = 左区.indexOf('class="fanhui-anniu')
    const 主页位 = 左区.indexOf('class="zhuye-anniu')
    const 撤销位 = 左区.indexOf('class="chexiao-anniu')
    const 军师位 = 左区.indexOf('class="junshi-anniu')
    expect(更多位).toBeGreaterThanOrEqual(0)
    expect(返回位).toBeGreaterThan(更多位)
    expect(主页位).toBeGreaterThan(返回位)
    expect(撤销位).toBeGreaterThan(主页位)
    expect(军师位).toBeGreaterThan(撤销位)
    expect(左区.slice(撤销位, 军师位)).toContain('<ChevronRight')
    expect(左区.slice(返回位, 主页位)).toContain('<ChevronLeft')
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
    expect(左区).toContain('class="junshi-anniu"')
    expect(右区.indexOf('class="junshi-anniu"'), '军师已移入左组，不得再出现在右区').toBe(-1)
    for (const 选择器 of [
      'class="zhuti-qiehuan-anniu dian-ji-qu-44"',
      'class="tongzhi-anniu dian-ji-qu-44"',
      'class="banben-wenben"',
    ]) {
      expect(右区.indexOf(选择器)).toBeGreaterThanOrEqual(0)
      expect(右区.indexOf('ref="yongHuChuFaQi"')).toBeGreaterThan(右区.indexOf(选择器))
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

  it('三枚按钮各占一枚工具栏按钮宽，左组间距只有一个令牌，不再有整块槽位宽度', () => {
    for (const 选择器 of ['.fanhui-anniu', '.zhuye-anniu', '.chexiao-anniu']) {
      expect(声明值(样式, 选择器, 'width')).toEqual(['var(--daohanglan-anniu-chi)'])
      expect(声明值(样式, 选择器, 'height')).toEqual(['var(--daohanglan-anniu-chi)'])
    }
    expect(声明值(样式, '.caidan-zuo', 'gap')).toEqual(['var(--jiange-xiao)'])
    expect(样式).not.toContain('--daohanglan-cao-wei-kuan')
    expect(菜单源).not.toContain('fanhui-cao-wei')
  })

  it('军师按钮常驻 DOM，收起只做不可见处理，收纳判据才能量到真实宽度', () => {
    expect(模板).toMatch(/v-if="junShiKeYong"[\s\S]{0,160}class="junshi-anniu"/)
    expect(模板).toMatch(
      /class="junshi-anniu"[\s\S]{0,120}:class="\{ 'junshi-shou-qi': !元素可见\('junShi'\) \}"/,
    )
    expect(模板, '军师不得再用会从 DOM 摘掉的渲染条件').not.toMatch(/v-if="xianShiJunShi"/)
    const 收起规则 = '.junshi-anniu.junshi-shou-qi'
    expect(声明值(样式, 收起规则, 'position')).toEqual(['absolute'])
    expect(声明值(样式, 收起规则, 'visibility')).toEqual(['hidden'])
    expect(声明值(样式, 收起规则, 'pointer-events')).toEqual(['none'])
    expect(声明值(样式, 收起规则, 'display'), '不得用 display:none 让宽度量不到').toEqual([])
    expect(声明值(样式, 收起规则, 'width')).toEqual([])
  })

  it('左右两栏各按内容宽度排布，中央标题绝对居中且宽度由收纳结果约束', () => {
    expect(声明值(样式, '.caidan-neirong', 'display')).toEqual(['flex'])
    expect(声明值(样式, '.caidan-neirong', 'position')).toEqual(['relative'])
    expect(声明值(样式, '.caidan-zhong', 'position')).toEqual(['absolute'])
    expect(声明值(样式, '.caidan-zhong', 'left')).toEqual(['50%'])
    expect(声明值(样式, '.caidan-zhong', 'transform')).toEqual(['translateX(-50%)'])
    expect(声明值(样式, '.caidan-zhong', 'max-width')).toEqual(['var(--liaotian-biaoti-kuan)'])
    expect(声明值(样式, '.caidan-you', 'margin-left')).toEqual(['auto'])
    expect(声明值(样式, '.caidan-zuo', 'flex')).toEqual(['0 1 auto'])
    expect(声明值(样式, '.liaotian-biaoti-zu', 'position')).toEqual([])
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

const 图标导入 = /import\s*\{([^}]*)\}\s*from\s*'@lucide\/vue'/.exec(菜单源)?.[1] ?? ''
const 图标名集 = new Set(
  图标导入
    .split(',')
    .map((名) => 名.trim())
    .filter(Boolean),
)

describe('U7 顶部菜单图标统一为 Lucide', () => {
  it('逐图标从 @lucide/vue 导入，顶栏与下拉不再有手写内联 SVG', () => {
    expect(图标名集.size, '缺 @lucide/vue 逐图标导入').toBeGreaterThanOrEqual(15)
    for (const 名 of [
      'Menu',
      'ChevronLeft',
      'ChevronRight',
      'House',
      'Sparkles',
      'MessageSquareWarning',
      'Volume2',
      'Bell',
      'Moon',
      'FileText',
      'ShieldCheck',
      'LogOut',
      'Settings',
      'Trophy',
      'Users',
      'ChevronDown',
    ]) {
      expect(图标名集.has(名), `缺图标导入 ${名}`).toBe(true)
    }
    expect(模板).not.toContain('<svg')
    expect(模板).not.toContain('<path')
    expect(模板).not.toMatch(/M\d+(?:\.\d+)?\s+\d+/)
    for (const 相对 of ['components/表单/日夜切换.vue', 'components/天气图标.vue']) {
      const 源 = readFileSync(resolve(源码根, 相对), 'utf8')
      const 子模板 = /<template>([\s\S]*)<\/template>/.exec(源)?.[1] ?? ''
      expect(子模板, `${相对} 仍有手写内联 SVG`).not.toContain('<svg')
      expect(子模板, `${相对} 仍有手写路径`).not.toContain('<path')
    }
  })

  it('日夜切换与天气图标纳入 Lucide 与令牌体系，减少动效走统一入口', async () => {
    const 日夜源 = readFileSync(resolve(源码根, 'components/表单/日夜切换.vue'), 'utf8')
    const 天气源 = readFileSync(resolve(源码根, 'components/天气图标.vue'), 'utf8')
    expect(日夜源).toContain("from '@lucide/vue'")
    expect(日夜源).toContain("from '@/utils/动效偏好'")
    expect(日夜源).toContain('jianShaoDongXiaoGuo()')
    expect(天气源).toContain("from '@lucide/vue'")
    expect(天气源).toContain('CloudRain')
    expect(天气源).toContain('CloudSun')
    const 日夜样式 = 取样式块(日夜源)
    expect(日夜样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(日夜样式).not.toMatch(/rgba?\(/)
    expect(日夜样式).toContain('@media (prefers-reduced-motion: reduce)')
    const 日夜壳 = mount(日夜切换, { props: { anSe: false, biaoQian: '切换深色模式' } })
    try {
      expect(日夜壳.find('.theme-switch').exists()).toBe(true)
      expect(日夜壳.find('.theme-switch__container').exists()).toBe(true)
      expect(日夜壳.find('.theme-switch__checkbox').attributes('role')).toBe('switch')
      expect(日夜壳.find('.theme-switch__thumb svg.lucide-sun').exists()).toBe(true)
      await 日夜壳.setProps({ anSe: true })
      expect(日夜壳.find('.theme-switch__thumb svg.lucide-moon').exists()).toBe(true)
    } finally {
      日夜壳.unmount()
    }
    const 晴壳 = mount(天气图标, { props: { yuShui: false } })
    try {
      expect(晴壳.find('svg.lucide-cloud-sun').exists()).toBe(true)
    } finally {
      晴壳.unmount()
    }
    const 雨壳 = mount(天气图标, { props: { yuShui: true } })
    try {
      expect(雨壳.find('svg.lucide-cloud-rain').exists()).toBe(true)
    } finally {
      雨壳.unmount()
    }
    const 原 = window.matchMedia
    window.matchMedia = ((查询: string) => ({
      matches: 查询.includes('prefers-reduced-motion'),
      media: 查询,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
    try {
      const 减动壳 = mount(日夜切换, { props: { anSe: false } })
      try {
        expect(减动壳.find('.theme-switch').classes()).toContain('riye-jian-dong')
      } finally {
        减动壳.unmount()
      }
    } finally {
      window.matchMedia = 原
    }
  })

  it('所有 Lucide 图标统一 size=18、stroke-width=1.8、颜色 currentColor', () => {
    const 标签们 = [...模板.matchAll(/<([A-Z][A-Za-z0-9]*)\b[^>]*\/?>/g)].filter((匹) =>
      图标名集.has(匹[1]),
    )
    expect(标签们.length, '模板里没有渲染 Lucide 图标').toBeGreaterThanOrEqual(15)
    for (const 匹 of 标签们) {
      const 标签 = 匹[0]
      expect(标签, `${匹[1]} 缺 size=18`).toContain(':size="18"')
      expect(标签, `${匹[1]} 缺 stroke-width=1.8`).toContain(':stroke-width="1.8"')
      expect(标签, `${匹[1]} 缺 currentColor`).toMatch(/(?:stroke|color)="currentColor"/)
    }
  })

  it('顶栏图标按钮收敛为一套令牌驱动的尺寸/圆角/hover/active/focus/阴影', () => {
    const 共用起 = 样式.indexOf('.qita-xuanxiang,')
    expect(共用起, '缺顶栏按钮共用样式块').toBeGreaterThan(-1)
    const 共用块 = 样式.slice(共用起, 样式.indexOf('}', 共用起) + 1)
    for (const 选择器 of [
      '.qita-xuanxiang',
      '.fanhui-anniu',
      '.zhuye-anniu',
      '.chexiao-anniu',
      '.fankui-anniu',
      '.yushui-anniu',
      '.shengyin-anniu',
      '.tongzhi-anniu',
    ]) {
      expect(共用块, `共用按钮块缺 ${选择器}`).toContain(选择器)
    }
    expect(共用块).toContain('width: var(--daohanglan-anniu-chi);')
    expect(共用块).toContain('height: var(--daohanglan-anniu-chi);')
    expect(共用块).toContain('border-radius: var(--yuanjiao-xiao);')
    expect(共用块).toContain('border: none;')
    expect(共用块).toContain('background: transparent;')
    expect(共用块).toContain('box-shadow: var(--yinying-1);')
    expect(样式).toMatch(/\.qita-xuanxiang:hover,[\s\S]{0,500}background:\s*var\(--daohanglan-hover\);/)
    expect(样式).toMatch(
      /\.qita-xuanxiang:active,[\s\S]{0,500}background:\s*var\(--daohanglan-zhongbeijing\);/,
    )
    expect(样式).toMatch(
      /\.qita-xuanxiang:focus-visible,[\s\S]{0,600}outline:\s*var\(--jujiao-huan-kuan-du\) solid var\(--jujiao-huan-yanse\);/,
    )
  })

  it('四端视口：桌面/平板/横屏手机/竖屏手机断点、安全区与可收缩约束齐全', () => {
    expect(样式).toContain('@media (max-width: 767px)')
    expect(样式).toContain('@media (max-width: 440px)')
    expect(样式).toContain('padding-top: var(--anquan-quyu-shang)')
    expect(样式).toContain('var(--daohanglan-gao-du-zhai)')
    expect(声明值(样式, '.caidan-neirong', 'max-width')).toEqual(['1200px'])
    expect(声明值(样式, '.caidan-zuo', 'min-width')).toEqual(['0'])
    expect(声明值(样式, '.caidan-you', 'min-width')).toEqual(['0'])
  })
})

describe('要求3 顶部导航：非聊天页中间完全空出', () => {
  it('页面标题 h1 与路由标题映射整体删除', () => {
    for (const 死标识 of ['ye-mian-biao-ti', 'dangQianYeMianBiaoTi', 'fanYiBiaoTiDuiZhao']) {
      expect(菜单源, `残留 ${死标识}`).not.toContain(死标识)
    }
  })

  it('中区只装标题组，军师不再占用中区，标题受自身 max-width 约束不外溢', () => {
    const 中区 = 模板.slice(
      模板.indexOf('<div class="caidan-zhong">'),
      模板.indexOf('<div class="caidan-you">'),
    )
    expect(中区).toContain('class="liaotian-biaoti-zu"')
    expect(中区, '军师已移入左组，中区不得再出现军师按钮').not.toContain('class="junshi-anniu"')
    expect(中区).not.toContain('junshi')
    expect(声明值(样式, '.jiaose-mingcheng-caidan', 'overflow')).toEqual(['visible'])
    expect(声明值(样式, '.jiaose-mingcheng-caidan', 'text-overflow')).toEqual([])
    expect(声明值(样式, '.jiaose-mingcheng-caidan', 'white-space')).toEqual(['normal'])
    expect(样式).not.toMatch(/\.jiaose-mingcheng-caidan\s*\{[^}]*max-width:\s*(?:80px|70px)/)
    expect(样式).not.toMatch(/@media\s*\(max-width:\s*374px\)\s*\{\s*\.jiaose-mingcheng-caidan/)
  })

  it('会话名居中由中区绝对定位维持，军师留在左组，左右两栏不再互相预留空白', () => {
    expect(声明值(样式, '.liaotian-biaoti-zu', 'max-width')).toEqual([
      'var(--liaotian-biaoti-kuan)',
    ])
    expect(声明值(样式, '.jiaose-mingcheng-caidan', 'word-break')).toEqual(['break-all'])
    expect(声明值(样式, '.caidan-zhong', 'pointer-events')).toEqual(['none'])
    expect(菜单源, '对称占位已删除').not.toContain('junshi-dui-chen')
    expect(声明值(样式, '.junshi-anniu', 'margin-left'), '军师不再靠 auto 边距挪位').toEqual([])
    const 左区 = 模板.slice(
      模板.indexOf('<div class="caidan-zuo">'),
      模板.indexOf('<div class="caidan-zhong">'),
    )
    const 中区 = 模板.slice(
      模板.indexOf('<div class="caidan-zhong">'),
      模板.indexOf('<div class="caidan-you">'),
    )
    expect(左区).toContain('class="junshi-anniu"')
    expect(中区).toContain('class="liaotian-biaoti-zu"')
    expect(模板.indexOf('class="junshi-anniu"')).toBeLessThan(
      模板.indexOf('class="liaotian-biaoti-zu"'),
    )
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

  it('主页与战绩页渲染同一组顶栏按钮，登录页由页面条件收掉三钮', async () => {
    const 主页 = await 挂载完整于('zhuJieMian')
    const 战绩 = await 挂载完整于('guoWangZhanJi')
    const 登录 = await 挂载完整于('dengLu')
    try {
      for (const { 壳 } of [主页, 战绩]) {
        for (const 选择器 of ['.fanhui-anniu', '.zhuye-anniu', '.chexiao-anniu']) {
          expect(壳.find(选择器).exists(), 选择器).toBe(true)
        }
        expect(壳.findAll('.yonghu-xuanxiang')).toHaveLength(1)
        expect(壳.findAll('.chexiao-anniu')).toHaveLength(1)
        const 左区 = 壳.get('.caidan-zuo').element
        const 右区 = 壳.get('.caidan-you').element
        expect(左区.contains(壳.get('.yonghu-xuanxiang').element)).toBe(false)
        expect(右区.contains(壳.get('.yonghu-xuanxiang').element)).toBe(true)
        expect(右区.querySelector('.junshi-anniu'), '军师在左组').toBeNull()
      }
      for (const 选择器 of ['.fanhui-anniu', '.zhuye-anniu', '.chexiao-anniu']) {
        expect(登录.壳.find(选择器).exists(), `登录页 ${选择器}`).toBe(false)
      }
      expect(登录.壳.find('.qita-xuanxiang').exists(), '登录页仍留更多入口').toBe(true)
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
      for (const 选择器 of ['.fanhui-anniu', '.zhuye-anniu', '.chexiao-anniu']) {
        expect(聊天.find(选择器).exists(), `聊天页 ${选择器} 不得被结构性移除`).toBe(true)
      }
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
  const 桌面元素宽: Array<[string, number]> = [
    ['.qita-xuanxiang', 36],
    ['.fanhui-anniu', 36],
    ['.zhuye-anniu', 36],
    ['.chexiao-anniu', 36],
    ['.junshi-anniu', 96],
    ['.yonghu-xuanxiang', 116],
    ['.zhuti-qiehuan-anniu', 36],
    ['.tongzhi-anniu', 36],
    ['.banben-wenben', 62],
    ['.shengyin-anniu', 36],
    ['.yushui-anniu', 36],
    ['.fankui-anniu', 36],
  ]
  const 手机元素宽: Array<[string, number]> = [
    ['.qita-xuanxiang', 36],
    ['.fanhui-anniu', 36],
    ['.zhuye-anniu', 36],
    ['.chexiao-anniu', 36],
    ['.junshi-anniu', 46],
    ['.yonghu-xuanxiang', 115],
    ['.zhuti-qiehuan-anniu', 36],
    ['.tongzhi-anniu', 36],
    ['.banben-wenben', 62],
    ['.shengyin-anniu', 36],
    ['.yushui-anniu', 36],
    ['.fankui-anniu', 36],
  ]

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
    const 元素宽表 = new Map<string, number>()
    const 应用宽表 = (表: Array<[string, number]>): void => {
      元素宽表.clear()
      for (const [选择器, 宽] of 表) 元素宽表.set(选择器.slice(1), 宽)
    }
    应用宽表(手机元素宽)
    const 原型取矩形 = Element.prototype.getBoundingClientRect
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      for (const [类名, 宽] of 元素宽表) {
        if (this.classList.contains(类名)) {
          return {
            width: 宽,
            height: 48,
            top: 0,
            left: 0,
            right: 宽,
            bottom: 48,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          } as DOMRect
        }
      }
      return 原型取矩形.call(this)
    })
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
        应用宽表(宽度 >= 768 ? 桌面元素宽 : 手机元素宽)
      },
      设置元素宽: (选择器: string, 宽: number): void => {
        元素宽表.set(选择器.slice(1), 宽)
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
    顶栏: string[]
    聊天页?: boolean
  }

  const 按钮判据: Array<[string, string]> = [
    ['fanHui', '.fanhui-anniu'],
    ['zhuYe', '.zhuye-anniu'],
    ['cheXiao', '.chexiao-anniu'],
    ['zhuTi', '.zhuti-qiehuan-anniu'],
    ['tongZhi', '.tongzhi-anniu'],
    ['banBen', '.banben-wenben'],
    ['shengYin', '.shengyin-anniu'],
    ['yuShui', '.yushui-anniu'],
    ['fanKui', '.fankui-anniu'],
  ]

  function 期望可见(壳: VueWrapper, 状态: 可见状态): void {
    const 应有 = new Set(状态.顶栏)
    for (const [标识, 选择器] of 按钮判据) {
      expect(壳.find(选择器).exists(), `顶栏 ${标识}`).toBe(应有.has(标识))
    }
    const 军师按钮 = 壳.find('.junshi-anniu')
    if (状态.聊天页 === false) {
      expect(军师按钮.exists(), '非聊天页不渲染军师').toBe(false)
    } else {
      expect(军师按钮.exists(), '军师收起时必须仍留在 DOM 里（否则量不到真实宽度）').toBe(true)
      expect(军师按钮.classes().includes('junshi-shou-qi'), '军师收起状态').toBe(
        !应有.has('junShi'),
      )
    }
    expect(壳.find('.qita-xuanxiang').exists(), '更多入口永不被收').toBe(true)
    expect(壳.find('.yonghu-xuanxiang').exists(), '账号入口永不被收').toBe(true)
  }

  type 测量页 = 'liaoTian' | 'zhuJieMian'
  const 标题自然宽 = 0
  const 菜单项列表 = 顶部菜单优先级表.filter(
    (项) => !项.常驻 && 项.所属 !== '中',
  )

  function 条件成立模拟(条件: 顶栏显示条件, 页: 测量页): boolean {
    switch (条件) {
      case 'wuTiaoJian':
      case 'yiDengLu':
      case 'feiDengLuYe':
        return true
      case 'youHuiHuaMing':
      case 'liaoTianJunShi':
        return 页 === 'liaoTian'
      case 'youCaoDiBeiJing':
        return 页 !== 'liaoTian'
    }
    return false
  }

  function 期望布局(页: 测量页, 可用宽: number): { 可见: string[]; 左宽: number; 右宽: number; 标题宽: number } {
    const 宽源 = new Map(
      (可用宽 >= 768 ? 桌面元素宽 : 手机元素宽).map(([选择器, 宽]) => [选择器, 宽]),
    )
    const 标题目标 =
      页 === 'liaoTian'
        ? Math.min(
            DaoHangPeiZhi.biaoTiShouNaKuanDu,
            Math.max(DaoHangPeiZhi.biaoTiZuiXiaoKuanDu, 标题自然宽),
          )
        : 0
    const 候选 = 顶部菜单优先级表
      .filter((项) => 条件成立模拟(项.条件, 页))
      .map((项: 顶栏元素项) => ({
        标识: 项.标识,
        所属: 项.所属,
        编号: 项.编号,
        常驻: 项.常驻,
        宽: 项.标识 === 'biaoTi' ? 标题目标 : (宽源.get(项.选择器) ?? 项.预算宽),
      }))
    const 布局 = 计算顶栏布局({
      可用宽,
      列间距: DaoHangPeiZhi.lieJianGe,
      组间距: DaoHangPeiZhi.neiJianGe,
      候选,
      标题宽: 标题目标,
      标题最小宽: DaoHangPeiZhi.biaoTiZuiXiaoKuanDu,
    })
    return { 可见: [...布局.可见], 左宽: 布局.左宽, 右宽: 布局.右宽, 标题宽: 布局.标题宽 }
  }

  function 期望顶栏(页: 测量页, 可用宽: number): string[] {
    return 期望布局(页, 可用宽).可见
  }

  const 菜单测试标识 = (标识: string): string =>
    `qita-caidan-${
      标识 === 'yuShui'
        ? 'zhu-ye-yu-shui'
        : 标识.replace(/[A-Z]/g, (字: string) => `-${字.toLowerCase()}`)
    }`

  async function 打开更多(壳: VueWrapper): Promise<void> {
    await 壳.get('.qita-xuanxiang').trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    await nextTick()
    await vi.advanceTimersByTimeAsync(300)
  }

  async function 关闭更多(): Promise<void> {
    const 浮层 = document.querySelector<HTMLElement>('.qita-caidan-fuceng')
    if (浮层) {
      浮层.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    }
    await nextTick()
    await vi.advanceTimersByTimeAsync(400)
    document.querySelector<HTMLElement>('.qita-caidan-fuceng')?.remove()
  }

  function 检查更多(页: 测量页, 顶栏: string[]): void {
    const 顶 = new Set(顶栏)
    const 实际菜单标识: string[] = []
    for (const 项 of 菜单项列表) {
      const 应显示 = 条件成立模拟(项.条件, 页) && !顶.has(项.标识)
      const 节点 = document.querySelector(`[data-testid="${菜单测试标识(项.标识)}"]`)
      expect(节点 !== null, `更多菜单 ${项.标识}`).toBe(应显示)
      if (节点) 实际菜单标识.push(项.标识)
    }
    expect(实际菜单标识.some((标识) => 顶.has(标识)), '顶栏与更多菜单不得重复').toBe(false)
  }

  async function 断言更多菜单(壳: VueWrapper, 页: 测量页, 顶栏: string[]): Promise<void> {
    await 打开更多(壳)
    检查更多(页, 顶栏)
    await 关闭更多()
  }

  const 聊天全开 = [
    'fanHui',
    'zhuYe',
    'cheXiao',
    'junShi',
    'zhuTi',
    'tongZhi',
    'banBen',
    'shengYin',
    'fanKui',
  ]
  it('宽屏聊天页把全部按钮放在外面，一个都不收，中区只留标题', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      期望可见(环境.壳, { 顶栏: 聊天全开 })
      expect(环境.壳.get('.caidan-zhong').element.children).toHaveLength(1)
      expect(环境.壳.find('.caidan-zhong .junshi-anniu').exists()).toBe(false)
      expect(环境.壳.get('.caidan-zuo').element.contains(环境.壳.get('.junshi-anniu').element)).toBe(true)
      expect(环境.壳.get('.jiaose-mingcheng-caidan').text()).toBe('一个用于验证布局稳定性的很长对象名称')
    } finally {
      环境.清理()
    }
  })

  it('窄屏按优先级表装填：编号小的优先保留，整条元素放不下才收进更多菜单', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      for (const 宽度 of [900, 650, 500, 350, 320]) {
        环境.设置宽度(宽度)
        await 环境.稳定测量()
        const 顶栏 = 期望顶栏('liaoTian', 宽度)
        期望可见(环境.壳, { 顶栏 })
        await 断言更多菜单(环境.壳, 'liaoTian', 顶栏)
      }
    } finally {
      环境.清理()
    }
  })

  it('空间回涨严格恢复：来回跨越多个优先级档不抖动，重复测量结果不变且不留定时器', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      for (const 宽度 of [900, 500, 320, 500, 900]) {
        环境.设置宽度(宽度)
        await 环境.稳定测量()
        const 顶栏 = 期望顶栏('liaoTian', 宽度)
        期望可见(环境.壳, { 顶栏 })
        await 断言更多菜单(环境.壳, 'liaoTian', 顶栏)
      }
      const 首次维度 = 环境.壳.get('.caidan-zhong').element.children.length
      await 环境.稳定测量()
      await 环境.稳定测量()
      expect(环境.壳.get('.caidan-zhong').element.children.length).toBe(首次维度)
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

  it('最小顶栏只留更多、军师与账号，其余全部归入可键盘操作的更多菜单', async () => {
    const 环境 = await 挂载几何菜单()
    const 军师事件 = vi.fn()
    window.addEventListener('junshi-zhankai', 军师事件)
    try {
      环境.设置宽度(330)
      await 环境.稳定测量()
      const 顶栏 = 期望顶栏('liaoTian', 330)
      期望可见(环境.壳, { 顶栏 })
      await 打开更多(环境.壳)
      检查更多('liaoTian', 顶栏)
      expect(document.activeElement?.getAttribute('role')).toBe('menuitem')
      expect(document.querySelector('[data-testid="qita-caidan-ban-ben"]')?.textContent).toContain('版本号')
      const 菜单文字 = Array.from(
        document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
      ).map((元素) => 元素.textContent?.trim() ?? '')
      for (const 重复项 of ['账号设置', '好友', '过往战绩', '退出登录']) {
        expect(菜单文字, `左侧展开菜单不得再出现「${重复项}」`).not.toContain(重复项)
      }
      expect(document.querySelector('[data-testid="qita-caidan-tui-chu"]')).toBeNull()
      await 环境.壳.get('.junshi-anniu').trigger('click')
      expect(军师事件).toHaveBeenCalledTimes(1)
      await nextTick()
      expect(document.querySelector('.qita-caidan-fuceng')).toBeNull()
      await 关闭更多()
    } finally {
      window.removeEventListener('junshi-zhankai', 军师事件)
      环境.清理()
    }
  })

  it('非聊天页同样按优先级装填，宽度回涨严格恢复且菜单不重复主页入口', async () => {
    const 环境 = await 挂载几何菜单('zhuJieMian')
    try {
      const 检查 = async (宽度: number): Promise<void> => {
        环境.设置宽度(宽度)
        await 环境.稳定测量()
        const 顶栏 = 期望顶栏('zhuJieMian', 宽度)
        期望可见(环境.壳, { 顶栏, 聊天页: false })
        await 断言更多菜单(环境.壳, 'zhuJieMian', 顶栏)
      }
      await 检查(760)
      await 环境.壳.get('.zhuye-anniu').trigger('click')
      expect(刷新当前页面).toHaveBeenCalledTimes(1)
      for (const 宽度 of [700, 560, 400, 300, 760]) await 检查(宽度)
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

  it('标题只在自身预算内伸缩：上限 260、下限 88，不挤掉可操作项', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      期望可见(环境.壳, { 顶栏: 聊天全开 })
      const 标题 = 环境.壳.get('.jiaose-mingcheng-caidan').element as HTMLElement
      const 内容 = 环境.壳.get('.caidan-neirong').element as HTMLElement
      expect(Number.parseFloat(内容.style.getPropertyValue('--liaotian-biaoti-kuan'))).toBe(
        DaoHangPeiZhi.biaoTiZuiXiaoKuanDu,
      )
      expect(标题.textContent).toBe('一个用于验证布局稳定性的很长对象名称')
      expect(声明值(样式, '.jiaose-mingcheng-caidan', 'overflow')).toEqual(['visible'])
      expect(声明值(样式, '.jiaose-mingcheng-caidan', 'text-overflow')).toEqual([])
      expect(声明值(样式, '.caidan-zhong', 'max-width')).toEqual(['var(--liaotian-biaoti-kuan)'])
      环境.设置宽度(330)
      await 环境.稳定测量()
      const 窄标题宽 = Number.parseFloat(
        内容.style.getPropertyValue('--liaotian-biaoti-kuan'),
      )
      expect(窄标题宽 === 0 || 窄标题宽 >= DaoHangPeiZhi.biaoTiZuiXiaoKuanDu).toBe(true)
    } finally {
      环境.清理()
    }
  })

  it('390px 手机：军师指导优先保住，返回、主页、撤销与主题让位进更多菜单', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(369)
      await 环境.稳定测量()
      const 顶栏 = 期望顶栏('liaoTian', 369)
      期望可见(环境.壳, { 顶栏 })
      expect(环境.壳.get('.caidan-zuo').element.contains(环境.壳.get('.junshi-anniu').element)).toBe(
        true,
      )
      expect(环境.壳.get('.junshi-anniu').text()).toBe('军师指导军师')
      await 断言更多菜单(环境.壳, 'liaoTian', 顶栏)

      环境.设置宽度(320)
      await 环境.稳定测量()
      const 窄顶栏 = 期望顶栏('liaoTian', 320)
      期望可见(环境.壳, { 顶栏: 窄顶栏 })
      expect(环境.壳.find('.junshi-anniu').exists(), '仍留在 DOM').toBe(true)
      await 断言更多菜单(环境.壳, 'liaoTian', 窄顶栏)

      环境.设置宽度(280)
      await 环境.稳定测量()
      const 更窄顶栏 = 期望顶栏('liaoTian', 280)
      期望可见(环境.壳, { 顶栏: 更窄顶栏 })
      await 断言更多菜单(环境.壳, 'liaoTian', 更窄顶栏)
      环境.设置宽度(240)
      await 环境.稳定测量()
      const 极窄顶栏 = 期望顶栏('liaoTian', 240)
      期望可见(环境.壳, { 顶栏: 极窄顶栏 })
      expect(环境.壳.get('.junshi-anniu').classes().includes('junshi-shou-qi')).toBe(
        !极窄顶栏.includes('junShi'),
      )
    } finally {
      环境.清理()
    }
  })

  it('有令牌但用户信息为空时，更多菜单保留退出登录兜底，右菜单不复存在', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      const 用户 = 使用用户仓库(环境.pinia)
      用户.dangQianYongHu = null
      用户.令牌 = 'ling-pai-ce-shi'
      环境.设置宽度(900)
      await 环境.稳定测量()
      await 环境.壳.get('.qita-xuanxiang').trigger('keydown', { key: 'ArrowDown' })
      await nextTick()
      await nextTick()
      expect(document.querySelector('.yonghu-caidan-fuceng'), '用户信息为空时没有个人菜单').toBeNull()
      const 退出项 = document.querySelector<HTMLButtonElement>('[data-testid="qita-caidan-tui-chu"]')
      expect(退出项, '不得出现登出入口消失').not.toBeNull()
      expect(退出项?.textContent?.trim()).toBe('退出登录')
      document.querySelector<HTMLElement>('.qita-caidan-fuceng')?.remove()
    } finally {
      环境.清理()
    }
  })

  it('军师开关拉取失败时军师入口直接不出现，恢复后回流且不再有错误条元素', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      期望可见(环境.壳, { 顶栏: 聊天全开 })
      teZhengKaiGuanCuoWu.value = chuangJianQianTaiCuoWu({ code: QianTaiDaiMa.WANG_LUO })
      await 环境.等待测量()
      expect(环境.壳.find('.junshi-anniu').exists(), '军师开关失败时不渲染军师').toBe(false)
      expect(环境.壳.find('.junshi-kaiGuanWeiQueRen').exists(), '错误条已整块删除').toBe(false)
      expect(环境.壳.get('.caidan-zuo').element.contains(环境.壳.get('.qita-xuanxiang').element)).toBe(
        true,
      )
      teZhengKaiGuanCuoWu.value = null
      await 环境.等待测量()
      expect(环境.壳.find('.junshi-anniu').exists(), '开关恢复后军师回流').toBe(true)
      期望可见(环境.壳, { 顶栏: 聊天全开 })
    } finally {
      环境.清理()
    }
  })

  it('对方输入提示动态出现和消失时无需尺寸回调也按优先级重测', async () => {
    const 环境 = await 挂载几何菜单()
    try {
      环境.设置宽度(900)
      await 环境.稳定测量()
      期望可见(环境.壳, { 顶栏: 聊天全开 })
      const 聊天 = 使用聊天仓库(环境.pinia)
      聊天.aiZhuangTai = 'zheng_zai_shu_ru'
      await 环境.等待测量()
      expect(环境.壳.find('.duifang-shuru-tishi').exists()).toBe(true)
      expect(环境.壳.get('.duifang-shuru-tishi').text()).toBe('对方正在输入...')
      期望可见(环境.壳, { 顶栏: 聊天全开 })
      聊天.aiZhuangTai = 'kong_xian'
      await vi.advanceTimersByTimeAsync(1000)
      await 环境.等待测量()
      expect(环境.壳.find('.duifang-shuru-tishi').exists()).toBe(false)
      期望可见(环境.壳, { 顶栏: 聊天全开 })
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
  it('收纳顺序只认优先级表，代码里不再留第二份顺序表', () => {
    expect(菜单源, '旧顺序表已删除').not.toContain('mingLingShunXu')
    expect(菜单源, '旧档位判据已删除').not.toContain('mingLingKeJian')
    expect(菜单源).toContain("from '@/config/顶部菜单优先级'")
    const 优先级源 = readFileSync(resolve(源码根, 'config/顶部菜单优先级.ts'), 'utf8')
    expect(优先级源).toMatch(/\.sort\(\(甲, 乙\) => 甲\.编号 - 乙\.编号\)/)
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

  it('标题宽度预算取自站点配置，按钮宽度预算全部落在优先级表里', () => {
    expect(菜单源).toContain("import { DaoHangPeiZhi, yingYongBanBen } from '@/config/站点配置'")
    const 配置 = readFileSync(resolve(源码根, 'config/站点配置.ts'), 'utf8')
    for (const 键 of [
      'biaoTiZuiXiaoKuanDu',
      'biaoTiShouNaKuanDu',
      'anNiuChiCun',
      'banBenKuanDu',
      'junShiKuanDu',
      'yongHuKuanDu',
    ]) {
      expect(配置).toContain(键)
    }
    expect(菜单源, '标题上下限必须由配置驱动').toMatch(/DaoHangPeiZhi\.biaoTiZuiXiaoKuanDu/)
    expect(菜单源, '按钮预算由优先级表给，不再散落在模板判据里').toMatch(/取需宽\(项\)/)
  })

  it('收纳判据是实测宽度加实测间距的贪心装填，不用 scrollWidth / rect 越界把布局当尺子', () => {
    expect(菜单源).not.toContain('scrollWidth')
    expect(菜单源).not.toContain('quYuRect')
    expect(菜单源).toMatch(/计算顶栏布局\(\{/)
    expect(菜单源, '装填由优先级表里的纯函数统一裁决').toContain('计算顶栏布局')
    const 装填源 = readFileSync(resolve(源码根, 'config/顶部菜单优先级.ts'), 'utf8')
    expect(装填源, '常驻项无论如何都要入栈').toMatch(/项\.常驻 \|\| 加后组宽/)
    expect(菜单源, '间距读真实计算样式').toMatch(
      /读取间距\('\.caidan-neirong', DaoHangPeiZhi\.lieJianGe\)/,
    )
    expect(菜单源, '间距读真实计算样式').toMatch(/读取间距\('\.caidan-zuo', DaoHangPeiZhi\.neiJianGe\)/)
  })

  it('data-shou-na-dang 无 CSS 消费者时不再挂在导航根节点上', () => {
    expect(模板).not.toContain('data-shou-na-dang')
  })
})
