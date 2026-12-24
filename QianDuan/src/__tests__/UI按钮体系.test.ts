import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import 按钮, { chuShiHuaJiuAnNiuXuanFuHuanChong } from '../components/按钮.vue'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8')
const 按钮源 = 读('components/按钮.vue')
const 按钮样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(按钮源)?.[1] ?? ''
const 全局样式 = 读('styles/全局.css')
const 设计令牌 = 读('styles/设计令牌.css')
const 入口源 = 读('入口.ts')
const 包 = JSON.parse(读('../package.json')) as { dependencies: Record<string, string> }

function 取规则(源: string, 选择器: string): string {
  const 命中 = new RegExp(`${选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[^}]*\\}`).exec(源)
  return 命中 ? 命中[0] : ''
}

function 拆规则(源: string): Array<{ 选择器: string; 规则体: string }> {
  const 结果: Array<{ 选择器: string; 规则体: string }> = []
  const 正则 = /([^{}]+)\{([^{}]*)\}/g
  let 命中: RegExpExecArray | null
  while ((命中 = 正则.exec(源))) {
    结果.push({ 选择器: 命中[1].trim(), 规则体: 命中[2] })
  }
  return 结果
}

describe('UI 按钮体系：Vuetify 3.13.8 + M03-A 顶光舞台', () => {
  it('精确安装 Vuetify 3.13.8，入口先引样式并注册 VBtn 与旧按钮悬停缓冲', () => {
    expect(包.dependencies.vuetify).toBe('3.13.8')
    expect(入口源.indexOf("import 'vuetify/styles'")).toBe(0)
    expect(入口源).toMatch(/import\s*\{\s*createVuetify\s*\}\s*from\s*'vuetify'/)
    expect(入口源).toMatch(/import\s*\{\s*VBtn\s*\}\s*from\s*'vuetify\/components\/VBtn'/)
    expect(入口源).toMatch(/createVuetify\(\s*\{\s*components:\s*\{\s*VBtn\s*\}\s*\}\s*\)/)
    expect(入口源).toMatch(/app\.use\(vuetify\)/)
    expect(入口源).toContain("import('./components/按钮.vue')")
    expect(入口源).toContain('chuShiHuaJiuAnNiuXuanFuHuanChong(document)')
  })

  it('M03-A 参数与明暗令牌齐全，切角 8px 且时长走算式令牌', () => {
    for (const 片段 of [
      '--m3a-dur: calc(10 * 1s);',
      '--m3a-flow-dur: calc(var(--m3a-dur) * 0.6);',
      '--m3a-dur-hover: calc(var(--m3a-dur) * 0.32);',
      '--m3a-dur-rim: calc(var(--m3a-dur) * 0.26);',
      '--m3a-dur-sheen: calc(var(--m3a-dur) * 0.26);',
      '--m3a-rx: 54%;',
      '--m3a-ry: 64%;',
      '--m3a-x: 50%;',
      '--m3a-y: 25%;',
      '--m3a-soft-2: 27%;',
      '--m3a-soft-3: 51%;',
      '--m3a-soft-4: 82%;',
      '--m3a-shift-y: 6.4%;',
      '--m3a-scale-max: 1.086;',
      '--m3a-op-min: 0.81;',
      '--m3a-qie-jiao: 8px;',
      '--m3a-vig: rgba(18, 24, 38, 0.23);',
      '--m3a-l-top: #b9beca;',
      '--m3a-l-mid: #a7adba;',
      '--m3a-l-bot: #9399a9;',
      '--m3a-l-c1: rgba(255, 255, 255, 0.78);',
      '--m3a-l-c2: rgba(255, 255, 255, 0.51);',
      '--m3a-l-c3: rgba(255, 255, 255, 0.23);',
      '--m3a-l-ci-c1: rgba(255, 255, 255, 0.76);',
      '--m3a-l-ci-c2: rgba(255, 255, 255, 0.47);',
      '--m3a-l-ci-c3: rgba(255, 255, 255, 0.2);',
      '--m3a-l-wx-c1: rgba(255, 255, 255, 0.16);',
      '--m3a-l-wx-c2: rgba(255, 255, 255, 0.08);',
      '--m3a-l-wx-c3: rgba(255, 255, 255, 0.03);',
      '--m3a-l-jy-c1: rgba(255, 255, 255, 0.39);',
      '--m3a-l-jy-c2: rgba(255, 255, 255, 0.17);',
      '--m3a-l-jy-c3: rgba(255, 255, 255, 0.06);',
      '--m3a-d-top: #121318;',
      '--m3a-d-mid: #0e0f13;',
      '--m3a-d-bot: #0a0b0d;',
      '--m3a-d-c1: rgba(214, 228, 255, 0.2);',
      '--m3a-d-c2: rgba(214, 228, 255, 0.12);',
      '--m3a-d-c3: rgba(214, 228, 255, 0.05);',
      '--m3a-d-ci-c1: rgba(255, 255, 255, 0.09);',
      '--m3a-d-ci-c2: rgba(255, 255, 255, 0.05);',
      '--m3a-d-ci-c3: rgba(255, 255, 255, 0.02);',
      '--m3a-d-wx-c1: rgba(255, 170, 170, 0.17);',
      '--m3a-d-wx-c2: rgba(255, 140, 140, 0.09);',
      '--m3a-d-wx-c3: rgba(255, 120, 120, 0.04);',
      '--m3a-d-jy-c1: rgba(255, 255, 255, 0.05);',
      '--m3a-d-jy-c2: rgba(255, 255, 255, 0.02);',
      '--m3a-d-jy-c3: rgba(255, 255, 255, 0.01);',
      '--m3a-d-dl-c1: rgba(150, 205, 255, 0.23);',
      '--m3a-d-dl-c2: rgba(150, 205, 255, 0.12);',
      '--m3a-d-dl-c3: rgba(150, 205, 255, 0.05);',
      '--anniu-gao: 44px;',
      '--anniu-kuan: 124px;',
      '--anniu-nei-ju: 0 calc(var(--jiange-zhong) + var(--jiange-2));',
      '--anniu-zihao: 14px;',
      '--anniu-zi-ju: 0.05em;',
      '--anniu-gao-jin-cou: 32px;',
      '--anniu-nei-ju-jin-cou: 0 var(--jiange-10);',
      '--anniu-zihao-jin-cou: 12px;',
      '--anniu-gao-ren-zheng: 48px;',
      '--anniu-kuan-ren-zheng: 160px;',
      '--anniu-nei-ju-ren-zheng: 0 var(--jiange-da);',
      '--anniu-zihao-ren-zheng: 15px;',
      '--anniu-kuan-wei-xian: 136px;',
      '--anniu-nei-ju-wei-xian: 0 calc(var(--jiange-zhong) + var(--jiange-2)) 0 calc(var(--jiange-da) + var(--jiange-2));',
    ]) {
      expect(设计令牌, 片段).toContain(片段)
    }
    expect(设计令牌).toContain('--m3a-shape: polygon(var(--m3a-qie-jiao) 0, calc(100% - var(--m3a-qie-jiao)) 0, 100% var(--m3a-qie-jiao), 100% calc(100% - var(--m3a-qie-jiao)), calc(100% - var(--m3a-qie-jiao)) 100%, var(--m3a-qie-jiao) 100%, 0 calc(100% - var(--m3a-qie-jiao)), 0 var(--m3a-qie-jiao));')
  })

  it('全局复位恢复平铺背景，旧按钮类同步为 M03-A 且滤镜分层不被动画覆盖', () => {
    const 全局复位 = /(?:^|\n)\*,\s*\n\*::before,\s*\n\*::after\s*\{([^}]*)\}/.exec(全局样式)?.[1] ?? ''
    expect(全局复位).toContain('background-repeat: repeat;')

    expect(全局样式).toContain(':root[data-theme] .anniu-zhuyao {')
    expect(全局样式).toContain(":root[data-theme='light'] .anniu-zhuyao {")
    expect(全局样式).toContain('button.anniu-que-ren')
    expect(全局样式).toContain('button.anniu-fu-zhu')
    expect(全局样式).toContain('button.suofang-anniu')
    expect(全局样式).toContain('button.anniu-wei-xian')
    expect(全局样式).toContain('clip-path: var(--m3a-shape);')
    expect(全局样式).toContain('var(--weixian-di)')
    expect(全局样式).toContain('var(--weixian-di-hover)')
    expect(全局样式).toContain('var(--zhuse-wenben)')
    for (const 关键帧 of ['m3a-breathe', 'm3a-flow', 'm3a-hover-drift', 'm3a-hover-bright', 'm3a-rim-flow', 'm3a-sheen']) {
      expect(全局样式, 关键帧).toContain(`@keyframes ${关键帧}`)
    }

    expect(全局样式).not.toContain('animation: m3a-hover-bright')
    const 旧按钮悬停 = 取规则(全局样式, ':root[data-theme] button.anniu-que-ren:hover:not(:disabled),\n:root[data-theme] button.anniu-fu-zhu:hover:not(:disabled),\n:root[data-theme] button.suofang-anniu:hover:not(:disabled)')
    expect(旧按钮悬停).toContain('filter: brightness(var(--m3a-bright)) drop-shadow(0 6px 14px var(--m3a-d-shadow)) drop-shadow(0 0 10px var(--m3a-d-glow));')
    const 旧按钮按下 = 取规则(全局样式, ':root[data-theme] button.anniu-que-ren:active:not(:disabled),\n:root[data-theme] button.anniu-fu-zhu:active:not(:disabled),\n:root[data-theme] button.suofang-anniu:active:not(:disabled)')
    expect(旧按钮按下).toContain('filter: brightness(0.95) drop-shadow(0 2px 5px var(--m3a-d-shadow));')
    expect(旧按钮按下).toContain('animation: none;')
    const 旧按钮禁用 = 取规则(全局样式, ':root[data-theme] button.anniu-que-ren:disabled,\n:root[data-theme] button.anniu-fu-zhu:disabled,\n:root[data-theme] button.suofang-anniu:disabled')
    expect(旧按钮禁用).toContain('animation: none;')
    const 危险悬停 = 取规则(全局样式, ':root[data-theme] button.anniu-wei-xian:hover:not(:disabled)')
    expect(危险悬停).toContain('filter: brightness(var(--m3a-bright)) drop-shadow(0 6px 14px var(--m3a-d-wx-shadow)) drop-shadow(0 0 10px var(--m3a-d-wx-glow));')
    const 危险按下 = 取规则(全局样式, ':root[data-theme] button.anniu-wei-xian:active:not(:disabled)')
    expect(危险按下).toContain('filter: brightness(0.95) drop-shadow(0 2px 5px var(--m3a-d-wx-shadow));')
    expect(危险按下).toContain('animation: none;')

    const 主按钮聚光 = 取规则(全局样式, ':root[data-theme] .anniu-zhuyao::before')
    expect(主按钮聚光).toContain('top: -50%;')
    expect(主按钮聚光).toContain('left: -50%;')
    expect(主按钮聚光).toContain('width: 200%;')
    expect(主按钮聚光).toContain('height: 200%;')
    const 主按钮悬停聚光 = 取规则(全局样式, ":root[data-theme] .anniu-zhuyao:hover:not(:disabled):not([aria-busy='true'])::before")
    expect(主按钮悬停聚光).toContain('top: -50%;')
    expect(主按钮悬停聚光).toContain('left: -50%;')
    expect(主按钮悬停聚光).toContain('width: 200%;')
    expect(主按钮悬停聚光).toContain('height: 200%;')

    const 忙碌规则 = 取规则(全局样式, ":root[data-theme] .anniu-zhuyao[aria-busy='true'],\n:root[data-theme] .anniu-zhuyao[aria-busy='true']:hover:not(:disabled),\n:root[data-theme] .anniu-zhuyao[aria-busy='true']:active:not(:disabled)")
    expect(忙碌规则).toContain('filter: brightness(var(--qu-xiao-jia-shen));')
    expect(忙碌规则).toContain('animation: none;')
    const 忙碌兜底 = 取规则(全局样式, ":root[data-theme] .anniu-zhuyao[aria-busy='true']")
    expect(忙碌兜底).toContain('filter: brightness(var(--qu-xiao-jia-shen));')
    const 主按钮悬停 = 取规则(全局样式, ":root[data-theme] .anniu-zhuyao:hover:not(:disabled):not([aria-busy='true'])")
    expect(主按钮悬停).toContain('filter: brightness(var(--m3a-bright)) drop-shadow(0 6px 14px var(--m3a-d-shadow)) drop-shadow(0 0 10px var(--m3a-d-glow));')
    const 主按钮按下 = 取规则(全局样式, ":root[data-theme] .anniu-zhuyao:active:not(:disabled):not([aria-busy='true'])")
    expect(主按钮按下).toContain('filter: brightness(0.95) drop-shadow(0 2px 5px var(--m3a-d-shadow));')
    expect(主按钮按下).toContain('animation: none;')
  })

  it('按钮样式零裸色值零裸时长，角色色值全部收进设计令牌', () => {
    expect(按钮样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(按钮样式).not.toMatch(/rgba?\(/)
    expect(按钮样式).not.toMatch(/\b\d+(\.\d+)?m?s\b/)
    for (const 令牌 of ['--m3a-d-bg', '--m3a-d-fg', '--m3a-d-rim', '--m3a-d-bevel', '--m3a-d-bright', '--m3a-d-shadow', '--m3a-d-glow', '--m3a-d-sheen', '--m3a-d-ci-bg', '--m3a-d-wx-bg', '--m3a-d-jy-bg', '--m3a-d-dl-bg', '--m3a-d-ruo-bg', '--m3a-l-bg', '--m3a-l-fg', '--m3a-l-rim', '--m3a-l-bevel', '--m3a-l-bright', '--m3a-l-shadow', '--m3a-l-glow', '--m3a-l-ci-bg', '--m3a-l-wx-bg', '--m3a-l-jy-bg', '--m3a-l-ruo-bg']) {
      expect(设计令牌, `缺令牌 ${令牌}`).toContain(`${令牌}:`)
      expect(按钮样式, `未消费 ${令牌}`).toContain(`var(${令牌})`)
    }
  })

  it('按钮组件用 VBtn 承载并保留降级、asChild、预览与 260ms 悬停缓冲', async () => {
    expect(按钮源).toContain("resolveComponent('VBtn')")
    expect(按钮源).toContain("inject(Symbol.for('vuetify:theme'), null)")
    expect(按钮源).toContain('const 悬停缓冲毫秒 = 260')
    expect(按钮源).toContain('0.5 - 0.5 * Math.cos(Math.PI * t)')
    expect(按钮源).toContain("closest('.anniu-zhuyao, .anniu-que-ren, .anniu-fu-zhu, .suofang-anniu')")
    expect(按钮源).toMatch(/跳过悬停[\s\S]*?\.m3a-role--jiazai/)
    expect(按钮样式).toContain('animation-play-state: paused')
    expect(按钮样式).toContain('is-hover-preview')
    expect(按钮样式).toContain('is-active-preview')
    expect(按钮样式).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    expect(按钮样式).toContain(":root[data-theme='light'] .m3a-wrap")
    expect(按钮样式).toContain('.m3a-wrap.m3a-role--jiazai')
    expect(按钮样式).toContain('.m3a-wrap.m3a-role--jinyong')
    expect(按钮样式).toContain('.m3a-wrap.m3a-role--weixian')
    expect(按钮样式).toContain('.m3a-wrap.m3a-role--ruo')

    const 规则表 = 拆规则(按钮样式)
    const 悬停动画规则 = 规则表.filter(({ 规则体 }) => /animation:\s*m3a-(hover-bright|rim-flow|hover-drift)/.test(规则体))
    expect(悬停动画规则.length).toBeGreaterThan(0)
    for (const { 选择器 } of 悬停动画规则) {
      expect(选择器, 选择器).toContain(':not(.m3a-role--jiazai)')
      expect(选择器, 选择器).toContain(':not(.m3a-role--ruo)')
    }
    const 悬停提亮规则 = 规则表.filter(({ 选择器, 规则体 }) => 选择器.includes('.m3a-btn') && !选择器.includes('.m3a-role--ruo') && 规则体.includes('filter: brightness(var(--m3a-bright))'))
    expect(悬停提亮规则.length).toBeGreaterThan(0)
    for (const { 选择器 } of 悬停提亮规则) {
      expect(选择器, 选择器).toContain(':not(.m3a-role--jiazai)')
    }
    const 加载按钮规则 = 规则表.find(({ 选择器, 规则体 }) => 选择器.includes('.m3a-wrap.m3a-role--jiazai .m3a-btn') && 规则体.includes('filter: none;'))
    expect(加载按钮规则, '加载中按钮应保持 filter: none').toBeTruthy()
    const 弱按钮规则 = 规则表.find(({ 选择器, 规则体 }) => 选择器.includes('.m3a-wrap.m3a-role--ruo .m3a-btn') && 规则体.includes('animation: none;'))
    expect(弱按钮规则, '弱角色按钮应保持 animation: none').toBeTruthy()
    const 弱聚光规则 = 规则表.find(({ 选择器, 规则体 }) => 选择器.includes('.m3a-wrap.m3a-role--ruo .m3a-btn::before') && 规则体.includes('animation: none;'))
    expect(弱聚光规则, '弱角色聚光应保持 animation: none').toBeTruthy()

    const 默认 = mount(按钮, { props: { 层级: '主' }, slots: { default: '保存' } })
    expect(默认.get('.m3a-wrap').classes()).toContain('m3a-role--zhu')
    expect(默认.get('.m3a-frame').exists()).toBe(true)
    expect(默认.get('button').classes()).toEqual(expect.arrayContaining(['m3a-btn', 'anniu-yuan', 'anniu-yuan--zhu', 'anniu-yuan--biao-zhun']))
    const 悬停 = mount(按钮, { props: { 层级: '次', 预览: 'hover' }, slots: { default: '悬停' } })
    expect(悬停.get('.m3a-wrap').classes()).toContain('is-hover-preview')
    const 按下 = mount(按钮, { props: { 层级: '主', 预览: 'active' }, slots: { default: '按下' } })
    expect(按下.get('.m3a-wrap').classes()).toContain('is-active-preview')
    const 禁用 = mount(按钮, { props: { 禁用: true }, slots: { default: '禁用' } })
    expect(禁用.get('.m3a-wrap').classes()).toContain('m3a-role--jinyong')
    const 加载 = mount(按钮, { props: { 加载中: true }, slots: { default: '加载' } })
    expect(加载.get('.m3a-wrap').classes()).toContain('m3a-role--jiazai')
    expect(加载.get('button').attributes('aria-busy')).toBe('true')
    const 链接 = mount(按钮, { props: { asChild: true, 层级: '弱' }, slots: { default: '<a href="#/x">链接</a>' } })
    expect(链接.get('a').classes()).toEqual(expect.arrayContaining(['m3a-btn', 'anniu-yuan--ruo']))
    expect(链接.get('a').attributes('type')).toBeUndefined()
  })

  it('旧按钮悬停缓冲初始化可重复调用且不抛错', () => {
    expect(() => chuShiHuaJiuAnNiuXuanFuHuanChong(document)).not.toThrow()
    expect(() => chuShiHuaJiuAnNiuXuanFuHuanChong(document)).not.toThrow()
    const 旧按钮 = document.createElement('button')
    旧按钮.className = 'anniu-zhuyao'
    document.body.appendChild(旧按钮)
    expect(() => 旧按钮.dispatchEvent(new Event('pointerover', { bubbles: true }))).not.toThrow()
    旧按钮.remove()
  })

  it('悬停缓冲行为：playbackRate 0→1→0 且暂停停在当前帧', () => {
    chuShiHuaJiuAnNiuXuanFuHuanChong(document)
    const 原RAF = globalThis.requestAnimationFrame
    const 原CAF = globalThis.cancelAnimationFrame
    const 时间 = vi.spyOn(performance, 'now').mockReturnValue(0)
    const 队列: Array<(t: number) => void> = []
    let 帧号 = 0
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      队列.push(cb as (t: number) => void)
      帧号 += 1
      return 帧号
    }) as typeof requestAnimationFrame
    globalThis.cancelAnimationFrame = (() => {}) as typeof cancelAnimationFrame
    const 跑帧 = (时刻: number) => {
      时间.mockReturnValue(时刻)
      const 回调 = 队列.shift()
      if (回调) 回调(时刻)
    }
    const 造动画 = () => {
      const 动画 = {
        playState: 'paused',
        playbackRate: 0,
        currentTime: 1234,
        animationName: 'm3a-hover-drift',
        effect: null,
        pause() {
          动画.playState = 'paused'
        },
        play() {
          动画.playState = 'running'
        },
      }
      return 动画
    }
    const 动画甲 = 造动画()
    const 动画乙 = 造动画()
    const 按钮元素 = document.createElement('button')
    按钮元素.className = 'anniu-zhuyao'
    按钮元素.getAnimations = (() => [动画甲, 动画乙]) as unknown as Element['getAnimations']
    document.body.appendChild(按钮元素)
    try {
      按钮元素.dispatchEvent(new Event('pointerover', { bubbles: true }))
      expect(动画甲.playState).toBe('running')
      expect(动画甲.playbackRate).toBe(0)
      const 上升: number[] = []
      for (const 时刻 of [50, 100, 150, 200, 250, 300]) {
        跑帧(时刻)
        上升.push(动画甲.playbackRate)
      }
      expect(上升[0]).toBeGreaterThan(0)
      expect(上升[0]).toBeLessThan(1)
      expect(上升[上升.length - 1]).toBe(1)
      expect(动画乙.playbackRate).toBe(1)
      expect(动画甲.currentTime).toBe(1234)

      按钮元素.dispatchEvent(new Event('pointerout', { bubbles: true }))
      expect(动画甲.playbackRate).toBe(1)
      const 下降: number[] = []
      for (const 时刻 of [350, 400, 450, 500, 550, 600]) {
        跑帧(时刻)
        下降.push(动画甲.playbackRate)
      }
      expect(下降[0]).toBeLessThan(1)
      expect(下降[0]).toBeGreaterThan(0)
      expect(下降[下降.length - 1]).toBe(0)
      expect(动画甲.playState).toBe('paused')
      expect(动画乙.playState).toBe('paused')
      expect(动画甲.currentTime).toBe(1234)
    } finally {
      globalThis.requestAnimationFrame = 原RAF
      globalThis.cancelAnimationFrame = 原CAF
      时间.mockRestore()
      按钮元素.remove()
    }
  })

  it('R3 输入框边框与底部高光保持旧版，不被按钮改造波及', () => {
    expect(设计令牌).toContain('--jujiao-huan-yanse: #5a7a94;')
    expect(设计令牌).toContain('--jujiao-huan-yanse: #8eafc5;')
    expect(设计令牌.match(/--shuru-xian-changtai-se: var\(--renzheng-shuru-xian-se\);/g) ?? []).toHaveLength(2)
    expect(设计令牌.match(/--shuru-xian-jujiao-se: var\(--jujiao-huan-yanse\);/g) ?? []).toHaveLength(2)
    for (const 档 of ['10%', '26%', '44%', '62%', '80%', '98%']) {
      expect(设计令牌).toContain(`color-mix(in srgb, var(--shuru-xian-jujiao-se) ${档}, transparent)`)
    }
    const 输入聚焦 = 取规则(全局样式, '.shuru-kuang:focus')
    expect(输入聚焦).toContain('border-color: var(--biankuang-yanse);')
    expect(输入聚焦).toContain('outline: none;')
  })
})
