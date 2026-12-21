import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

const 登录 = 读('views/登录内容.vue')
const 卡片样式 = 读('styles/认证卡片.css')
const 令牌 = 读('styles/设计令牌.css')

const 登录样式 = (() => {
  const 匹配 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(登录)
  expect(匹配, '登录内容.vue 缺少 style 块').not.toBeNull()
  return (匹配 as RegExpExecArray)[1]
})()

function 取块(块: string, 选择器: string): string {
  const 行首 = 块.indexOf('\n' + 选择器)
  const 裸 = 块.indexOf(选择器)
  expect(裸, '缺少规则块 ' + 选择器).toBeGreaterThan(-1)
  const 起 = 行首 >= 0 ? 行首 : 裸
  const 余 = 块.slice(起)
  return 余.slice(0, 余.indexOf('}') + 1)
}

function 取值(块: string, 属性: string): string | null {
  const 匹配 = new RegExp('(?:^|[;{\\s])' + 属性.replace(/-/g, '\\-') + ':\\s*([^;}]+)').exec(块)
  return 匹配 ? 匹配[1].trim().replace(/\s+/g, ' ') : null
}

const 模板 = 登录.slice(0, 登录.indexOf('<script setup'))

describe('登录三页是一张平铺大纸：三列常驻并排', () => {
  it('模板里恰好三块面板，顺序为登录、注册、非大陆', () => {
    const 位置 = ['denglu-moshi-pane', 'zhuce-moshi-pane', 'feidalu-moshi-pane'].map((类) =>
      模板.indexOf('class="biaodan-moshi-pane ' + 类 + '"'),
    )
    for (const [序, 起] of 位置.entries()) expect(起, `第 ${序 + 1} 块面板缺失`).toBeGreaterThan(-1)
    expect(位置).toEqual([...位置].sort((甲, 乙) => 甲 - 乙))
  })

  it('三张表单常驻：没有 v-if、没有 <Transition> 包裹、没有离场标记', () => {
    expect((模板.match(/<form/g) || []).length).toBe(3)
    expect(模板).not.toMatch(/<form\s+[^>]*v-if/)
    expect(模板).not.toContain('<Transition')
    expect(登录).not.toContain('biaoJiLiChangBiaoDan')
    expect(模板).not.toContain('key="feiDaLu"')
  })

  it('非大陆表单落第三列，且不再嵌在注册面板内', () => {
    const 注册面板起 = 模板.indexOf('class="biaodan-moshi-pane zhuce-moshi-pane"')
    const 非大陆面板起 = 模板.indexOf('class="biaodan-moshi-pane feidalu-moshi-pane"')
    const 非大陆表起 = 模板.indexOf('data-form-mode="feiDaLu"')
    expect(非大陆面板起).toBeGreaterThan(注册面板起)
    expect(非大陆表起).toBeGreaterThan(非大陆面板起)
  })

  it('轨道是重复三列 100%，整组只做横向平移，不再竖向塌陷', () => {
    const 轨 = 取块(登录样式, '.biaodan-xingwei {')
    expect(取值(轨, 'display')).toBe('grid')
    expect(取值(轨, 'grid-template-columns')).toBe('repeat(3, 100%)')
    expect(取值(轨, 'transform')).toBe('translateX(calc(var(--renzheng-ye-xu, 0) * -100%))')
    expect(登录样式).not.toContain('grid-template-rows: 0fr')
    expect(登录样式).not.toContain('shi-fu-yong')
    expect(登录样式).not.toContain('biaodan-qiehuan-')
  })

  it('位移与卡片高度同一条缓动同一时长，且高度由当前页自然高驱动', () => {
    const 轨 = 取块(登录样式, '.biaodan-xingwei {')
    expect(取值(轨, 'height')).toBe('var(--renzheng-ye-gao, auto)')
    const 过度 = 取块(登录样式, '.biaodan-xingwei.ye-gao-jiu-xu {')
    expect(取值(过度, 'transition')).toBe(
      'transform var(--renzheng-qiehuan-shi-chang) var(--quxian-biao-zhun), ' +
        'height var(--renzheng-qiehuan-shi-chang) var(--quxian-biao-zhun)',
    )
    expect(模板).toContain("'--renzheng-ye-gao': yeGao === null ? 'auto' : yeGao + 'px'")
    expect(模板).toContain("'ye-gao-jiu-xu': yeGaoJiuXu")
  })

  it('页序由脚本单点给出，非大陆是第二位移', () => {
    expect(登录).toContain("const YeXuBiao: Record<MoShiLeiXing, number> = { dengLu: 0, zhuCe: 1, feiDaLu: 2 }")
    expect(登录).toContain("const yeXu = computed(() => YeXuBiao[moShi.value])")
    expect(模板).toContain("'--renzheng-ye-xu': yeXu")
    expect(令牌).not.toContain('--renzheng-qiehuan-weiyi')
  })
})

describe('卡片高度跟随当前页自然高，页面几何不变', () => {
  it('面板不设高度、不横竖拉伸，表单保持自身自然高度', () => {
    const 面板 = 取块(登录样式, '.biaodan-moshi-pane {')
    expect(取值(面板, 'min-height')).toBe('0')
    expect(取值(面板, 'min-width')).toBe('0')
    expect(取值(面板, 'overflow')).toBe('hidden')
    expect(面板).not.toContain('display: flex')
    expect(面板).not.toContain('align-self')
    expect(面板).not.toContain('--renzheng-ke-jian-gao')
    expect(登录样式).not.toContain('.biaodan-moshi-pane > form')
    expect(登录样式).not.toContain('space-around')
    expect(登录样式).not.toContain('space-between')
    expect(登录).not.toContain('keJianGao')
  })

  it('页高取自当前页表单实测高，切换前下发、同一批渲染', () => {
    expect(登录).toContain('function liangYeZiRanGao(xinMoShi: MoShiLeiXing): number')
    expect(登录).toContain("dengLu: 'form[data-form-mode=\"dengLu\"]'")
    expect(登录).toContain('tongBuYeGao(xinMoShi)')
    expect(登录.indexOf('tongBuYeGao(xinMoShi)')).toBeLessThan(登录.indexOf('moShi.value = xinMoShi'))
    expect(登录).toContain("(xinMoShi) => tongBuYeGao(xinMoShi),")
  })

  it('卡片自身不再有高度过渡与写高，高度完全由轨道决定', () => {
    const 卡 = 取块(登录样式, '.biaodan-rongqi {')
    expect(取值(卡, 'transition')).toBeNull()
    expect(登录).not.toContain('biaodanRongqi.value.style.height')
  })
})

describe('切换动画：同缓动同时长、降级与焦点', () => {
  it('降级块把整条轨道也一起关掉', () => {
    const 降级起 = 登录样式.indexOf('@media (prefers-reduced-motion: reduce)')
    expect(降级起).toBeGreaterThan(-1)
    const 降级 = 登录样式.slice(降级起)
    expect(降级).toContain('.biaodan-xingwei')
    expect(降级).toContain('transition: none !important')
  })

  it('切换后焦点落到目标页第一个输入框，上一页靠 inert/tabindex 移出', () => {
    expect(登录).toContain("dengLu: '#denglu-shoujihao'")
    expect(登录).toContain("zhuCe: '#zhuce-shoujihao'")
    expect(登录).toContain("feiDaLu: '#feidalu-shoujihao'")
    expect(登录).toContain('void nextTick(() => luoDaoYeShouGeShuRuKuang(xinMoShi))')
    expect(登录).toContain('yuanSu.focus({ preventScroll: true })')
    for (const 模式 of ['dengLu', 'zhuCe', 'feiDaLu']) {
      expect(模板).toContain(`:inert="moShi !== '${模式}'"`)
      expect(模板).toContain(`:tabindex="moShi !== '${模式}' ? '-1' : undefined"`)
    }
  })
})

describe('密码掩码：两条绘制路径同度量', () => {
  it('密码框显式声明字体且不带字距', () => {
    const 卡内 = 取块(登录样式, ":deep(.fenlie-shuru[type='password']) {")
    expect(取值(卡内, 'font-family')).toBe('var(--ziti-jiazu)')
    expect(取值(卡内, 'letter-spacing')).toBe('0')
    const 全局 = 取块(卡片样式, ".fenlie-shuru[type='password'] {")
    expect(取值(全局, 'font-family')).toBe('var(--ziti-jiazu)')
    expect(取值(全局, 'letter-spacing')).toBe('0')
    expect(卡片样式.indexOf(".fenlie-shuru[type='password']")).toBeGreaterThan(
      卡片样式.indexOf('.fenlie-shuru {'),
    )
  })

  it('自动填充命中后复用眼睛那条路强制一次重绘，不丢焦点不动值', () => {
    expect(登录).toContain('function 强制重绘MiMa掩码(yuanSu: HTMLInputElement | null): void')
    expect(登录).toContain("if (!yuanSu || yuanSu.type !== 'password' || yuanSu.value === '') return")
    expect(登录).toContain('yuanSu.focus({ preventScroll: true })')
    expect(登录).toContain('yuanSu.setSelectionRange(xuanQuQi, xuanQuZhong)')
    const 填充 = 登录.slice(登录.indexOf('function chuLiZiDongTianChong'), 登录.indexOf('function tongBuSuoYouHuiTian'))
    expect(填充).toContain('强制重绘MiMa掩码(shuRuKuang)')
    const 同步 = 登录.slice(登录.indexOf('function tongBuSuoYouHuiTian'), 登录.indexOf('function tongBuYeMianKeJianXing'))
    expect(同步).toContain('强制重绘MiMa掩码(yuanSu)')
    expect(同步).toContain("yuanSu.matches(':-webkit-autofill')")
    const 重绘 = 登录.slice(登录.indexOf('function 强制重绘MiMa掩码'), 登录.indexOf('function tongBuShiJiZhi'))
    expect(重绘).not.toContain('submit')
    expect(重绘, '重绘不得改写用户输入值').not.toMatch(/\.value\s*=(?!=)/)
  })
})
