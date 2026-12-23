import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { nextTick } from 'vue'
import 根组件 from '@/根组件.vue'

const 项目根 = resolve(__dirname, '..', '..')
const 读 = (相对: string) => readFileSync(resolve(项目根, 相对), 'utf8')
const 根 = 读('src/根组件.vue')
const 氛围罩绝对路径 = resolve(项目根, 'src/components/背景氛围罩.vue')
const 氛围罩 = existsSync(氛围罩绝对路径) ? readFileSync(氛围罩绝对路径, 'utf8') : ''
const 草地主题 = 读('public/grass-bg/scripts/block-05.js')
const 动画令牌 = 读('src/styles/动画令牌.css')

function 取样式块(源: string): string {
  return [...源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((匹) => 匹[1]).join('\n')
}

function 取模板块(源: string): string {
  return /<template>([\s\S]*)<\/template>/.exec(源)?.[1] ?? ''
}

function 收集裸时长(样式: string): string[] {
  const 出: string[] = []
  const 去注释 = 样式.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const 匹配 of 去注释.matchAll(/(?:^|[;{}\s])((?:transition|animation)(?:-[a-z-]+)?)\s*:\s*([^;}]+)/g)) {
    const 值 = 匹配[2].replace(/\s+/g, ' ').trim().replace(/,$/, '')
    if (/\b\d+(?:\.\d+)?m?s\b/.test(值.replace(/var\([^)]*\)/g, ''))) 出.push(`${匹配[1]}: ${值}`)
  }
  return 出.sort()
}

const 根样式 = 取样式块(根)
const 根模板 = 取模板块(根)
const 罩样式 = 取样式块(氛围罩)
const 罩模板 = 取模板块(氛围罩)

describe('U19 占位层：暗色蓝调时刻 · 星恋夜空', () => {
  it('天空为深空蓝到玫瑰粉地平线的五站渐变', () => {
    expect(根样式).toContain(
      'background: linear-gradient(180deg, #070b1f 0%, #101a3d 34%, #2b2459 62%, #5a3a73 84%, #8a4a76 100%)',
    )
  })

  it('保留旧占位层锚点并新增双层星点、流星、第三团极光、漂浮光斑、暗角', () => {
    for (const 锚 of [
      'class="cao-di-jiang-ji"',
      'jiang-ji-xing-kong',
      'jiang-ji-liu-xing',
      'jiang-ji-yue-liang',
      'jiang-ji-ji-guang--yi',
      'jiang-ji-ji-guang--er',
      'jiang-ji-ji-guang--san',
      'jiang-ji-di-ping',
      'jiang-ji-an-jiao',
      'jiang-ji-zao-dian',
    ]) {
      expect(根模板, 锚).toContain(锚)
    }
    expect(根模板.match(/class="jiang-ji-fu-guang /g) ?? []).toHaveLength(6)
    expect(根模板.match(/jiang-ji-fu-guang--fen/g) ?? []).toHaveLength(3)
    expect(根模板.match(/jiang-ji-fu-guang--lan/g) ?? []).toHaveLength(3)
  })

  it('星点两层配色、慢闪亮星、流星轨迹、珍珠粉月与三层光晕', () => {
    expect(根样式).toContain('rgba(255, 240, 248, 0.85)')
    expect(根样式).toContain('rgba(196, 231, 255, 0.6)')
    expect(根样式).toContain('@keyframes jiang-ji-xing-shuo')
    expect(根样式).toContain('@keyframes jiang-ji-liu-xing-luo')
    expect(根样式).toContain('radial-gradient(circle at 38% 34%, #fff6fb 0%, #ffd9ec 52%, #f5a3c7 100%)')
    expect(根样式).toContain('rgba(255, 214, 236, 0.55)')
    expect(根样式).toContain('rgba(242, 108, 167, 0.35)')
    expect(根样式).toContain('rgba(79, 124, 255, 0.28)')
    expect(根样式).toContain('0 0 0 1px rgba(255, 255, 255, 0.18)')
  })

  it('蓝粉紫三团极光、72px 模糊与 screen 混合', () => {
    expect(根样式).toContain('rgba(79, 124, 255, 0.55)')
    expect(根样式).toContain('rgba(242, 108, 167, 0.42)')
    expect(根样式).toContain('rgba(167, 139, 250, 0.3)')
    expect(根样式).toContain('filter: blur(72px)')
    expect(根样式).toContain('mix-blend-mode: screen')
  })

  it('暗色山脊渐变、粉蓝描边光、暗角与噪点', () => {
    expect(根模板).toContain('stop-color="#2a2058"')
    expect(根模板).toContain('stop-color="#151034"')
    expect(根模板).toContain('stop-color="#1c1640"')
    expect(根模板).toContain('stop-color="#0b0820"')
    expect(根模板).toContain('cao-di-jiang-ji-ye-shan-ji')
    expect(根模板).toContain('stop-color="#f26ca7"')
    expect(根模板).toContain('stop-color="#4f7cff"')
    expect(根模板).toContain('vector-effect="non-scaling-stroke"')
    expect(根样式).toContain(
      'radial-gradient(120% 90% at 50% 42%, transparent 55%, rgba(4, 6, 18, 0.45) 100%)',
    )
    expect(根样式).toContain("background-image: url('/grass-bg/noise2.png')")
    expect(根样式).toContain('opacity: 0.08')
  })

  it('移动端隐藏流星并减少漂浮光斑', () => {
    const 移动段 = /@media \(max-width: 767px\) \{[\s\S]*?\n\}/.exec(根样式)?.[0] ?? ''
    expect(移动段).toContain('.jiang-ji-liu-xing')
    expect(移动段).toContain('.jiang-ji-fu-guang--si')
    expect(移动段).toContain('.jiang-ji-fu-guang--wu')
    expect(移动段).toContain('.jiang-ji-fu-guang--liu')
  })
})

describe('U19 占位层：亮色蜜桃晨雾 · 粉蓝晴空', () => {
  it('粉蓝天空、珍珠暖阳与粉蓝山脊（不再隐藏山脊）', () => {
    expect(根样式).toContain(
      'background: linear-gradient(180deg, #bbd7ff 0%, #d7e8ff 28%, #f6e3f3 58%, #ffd1e0 82%, #ffe2d2 100%)',
    )
    expect(根样式).toContain('radial-gradient(circle at 40% 36%, #fffdf7 0%, #ffe9c9 52%, #ffc9a8 100%)')
    expect(根模板).toContain('stop-color="#b7c6f5"')
    expect(根模板).toContain('stop-color="#9fb4f2"')
    expect(根模板).toContain('stop-color="#f3c6d8"')
    expect(根模板).toContain('stop-color="#e7a9c4"')
    expect(根模板).toContain('class="jiang-ji-ri-shan"')
    expect(根样式).toContain('.cao-di-jiang-ji.is-light .jiang-ji-ri-shan')
    expect(根样式).not.toMatch(
      /\.cao-di-jiang-ji\.is-light[^{]*\.jiang-ji-di-ping[^{]*\{[^}]*display:\s*none/,
    )
    expect(根样式).toContain('.cao-di-jiang-ji.is-light .jiang-ji-yue-liang')
  })

  it('云层三朵、花瓣、地平线薄雾与更轻噪点', () => {
    expect(根模板.match(/class="jiang-ji-yun-ceng /g) ?? []).toHaveLength(3)
    expect(根样式).toContain('filter: blur(16px)')
    expect(根样式).toContain('@keyframes jiang-ji-yun-piao')
    expect(根样式).toContain('.cao-di-jiang-ji.is-light .jiang-ji-fu-guang')
    expect(根样式).toContain('border-radius: 100% 0 100% 0')
    expect(根样式).toContain('@keyframes jiang-ji-hua-ban-piao')
    expect(根模板).toContain('jiang-ji-wu-qi')
    expect(根样式).toContain('.cao-di-jiang-ji.is-light .jiang-ji-zao-dian')
    expect(根样式).toMatch(/\.cao-di-jiang-ji\.is-light \.jiang-ji-zao-dian \{\s*opacity: 0\.05;/)
  })
})

describe('U19 占位层：动效降级与裸时长守卫兼容', () => {
  it('隐藏、暂停与弱动画偏好下停掉装饰动画', () => {
    expect(根样式).toContain('animation-play-state: paused')
    expect(根样式).toContain('.jiang-ji-dong')
    expect(根样式).toContain('@media (prefers-reduced-motion: reduce)')
    expect(根样式).toContain('animation: none !important')
  })

  it('新装饰循环时长以静态 CSS 变量声明在动画令牌.css（calc 包装），组件内 var() 消费，样式内裸时长集合与既有账本一致', () => {
    expect(动画令牌).toMatch(/^\s*--jiang-ji-shuo-xing-zhouqi:\s*calc\(11s\);/m)
    expect(动画令牌).toMatch(/^\s*--jiang-ji-shuo-xing-yanchi:\s*calc\(-4s\);/m)
    expect(动画令牌).toMatch(/^\s*--jiang-ji-liu-xing-zhouqi:\s*calc\(14s\);/m)
    expect(动画令牌).toMatch(/^\s*--jiang-ji-liu-xing-yanchi:\s*calc\(6s\);/m)
    expect(动画令牌).toMatch(/^\s*--jiang-ji-ji-guang-san-zhouqi:\s*calc\(30s\);/m)
    expect(动画令牌).toMatch(/^\s*--jiang-ji-fu-guang-zhouqi:\s*calc\(22s\);/m)
    expect(动画令牌).toMatch(/^\s*--jiang-ji-yun-yi-zhouqi:\s*calc\(52s\);/m)
    expect(动画令牌).toMatch(/^\s*--jiang-ji-hua-ban-zhouqi:\s*calc\(24s\);/m)
    expect(动画令牌.match(/^\s*--jiang-ji-[a-z0-9-]+\s*:/gm) ?? []).toHaveLength(22)
    expect(根样式).not.toMatch(/^\s*--jiang-ji-[a-z0-9-]+\s*:/m)
    expect(根样式).toContain('var(--jiang-ji-shuo-xing-zhouqi)')
    expect(根样式).toContain('var(--jiang-ji-wu-qi-yanchi)')
    expect(根).not.toContain('zhanWeiShiChang')
    expect(收集裸时长(根样式)).toEqual([
      'animation-delay: -7s',
      'animation-duration: 24s',
      'animation: jiang-ji-di-ping-hu-xi 12s ease-in-out infinite alternate',
      'animation: jiang-ji-ji-guang-piao 18s ease-in-out infinite alternate',
      'animation: jiang-ji-xing-guang 7s ease-in-out infinite alternate',
      'animation: jiang-ji-yue-liang-hu-xi 9s ease-in-out infinite alternate',
      'transition: opacity 0.8s ease',
      'transition: opacity 0.9s ease',
      'transition: opacity 0.9s ease 0.8s',
    ])
  })

  it('关键帧只驱动 transform 与 opacity（合成层动画）', () => {
    const 关键帧们 = [...根样式.matchAll(/@keyframes\s+[a-z-]+\s*\{([\s\S]*?)\n\}/g)].map((匹) => 匹[1])
    expect(关键帧们.length).toBeGreaterThanOrEqual(9)
    for (const 体 of 关键帧们) {
      for (const 声明 of 体.matchAll(/(?:^|[;{\s])([a-z-]+)\s*:/g)) {
        expect(['transform', 'opacity', 'box-shadow']).toContain(声明[1])
      }
    }
  })
})

describe('U19 氛围罩层：蓝粉洗色 + 暗角 + 光斑', () => {
  it('组件存在且根节点固定铺满、不接收事件、aria-hidden', () => {
    expect(氛围罩).not.toBe('')
    expect(罩模板).toMatch(/<div\s+class="zhu-ye-fenwei-zhao"[\s\S]*?aria-hidden="true"/)
    const 根规则 = /\.zhu-ye-fenwei-zhao \{([^}]*)\}/.exec(罩样式)?.[1] ?? ''
    expect(根规则).toContain('position: fixed')
    expect(根规则).toContain('inset: 0')
    expect(根规则).toContain('z-index: 0')
    expect(根规则).toContain('pointer-events: none')
    expect(根规则).toContain('overflow: hidden')
    expect(罩样式).not.toContain('backdrop-filter')
  })

  it('暗色蓝粉洗色、暗角与 6 个光斑（3 粉 3 蓝）', () => {
    expect(罩样式).toContain(
      'linear-gradient(180deg, rgba(7, 11, 31, 0.18), transparent 40%, rgba(242, 108, 167, 0.1) 100%)',
    )
    expect(罩样式).toContain(
      'radial-gradient(120% 92% at 50% 42%, transparent 56%, rgba(4, 6, 18, 0.38) 100%)',
    )
    expect(罩模板.match(/class="fenwei-fu-guang /g) ?? []).toHaveLength(6)
    expect(罩模板.match(/fenwei-fu-guang--fen/g) ?? []).toHaveLength(3)
    expect(罩模板.match(/fenwei-fu-guang--lan/g) ?? []).toHaveLength(3)
    expect(罩样式).toContain('mix-blend-mode: screen')
  })

  it('亮色洗色、暗角与光斑改用柔光色', () => {
    expect(罩样式).toContain(
      'linear-gradient(180deg, rgba(187, 215, 255, 0.18), transparent 45%, rgba(255, 209, 224, 0.16) 100%)',
    )
    expect(罩样式).toContain('rgba(226, 168, 190, 0.22)')
    expect(罩样式).toContain('.zhu-ye-fenwei-zhao.is-light .fenwei-fu-guang')
    expect(罩样式).toContain('mix-blend-mode: normal')
  })

  it('暂停、弱动画静态、移动端减少光斑，时长以静态 CSS 变量声明且样式无裸时长', () => {
    expect(罩样式).toContain('.zhu-ye-fenwei-zhao.is-zan-ting .fenwei-dong')
    expect(罩样式).toContain('animation-play-state: paused')
    expect(罩样式).toContain('@media (prefers-reduced-motion: reduce)')
    expect(罩样式).toMatch(/@media \(max-width: 767px\) \{[\s\S]*?\.fenwei-fu-guang--liu/)
    expect(动画令牌).toMatch(/^\s*--fenwei-piao-zhouqi:\s*calc\(22s\);/m)
    expect(动画令牌).toMatch(/^\s*--fenwei-piao-yanchi:\s*calc\(-6s\);/m)
    expect(动画令牌).toMatch(/^\s*--fenwei-piao-yanchi-er:\s*calc\(-15s\);/m)
    expect(动画令牌).toMatch(/^\s*--fenwei-piao-yanchi-san:\s*calc\(-11s\);/m)
    expect(动画令牌.match(/^\s*--fenwei-[a-z0-9-]+\s*:/gm) ?? []).toHaveLength(4)
    expect(罩样式).not.toMatch(/^\s*--fenwei-[a-z0-9-]+\s*:/m)
    expect(罩样式).toContain('var(--fenwei-piao-zhouqi)')
    expect(氛围罩).not.toContain('fenWeiShiChang')
    expect(收集裸时长(罩样式)).toEqual([])
  })
})

describe('U19 根组件三层装配', () => {
  it('DOM 顺序为占位层 → iframe → 氛围罩 → 失败提示，内容层 z-index 1 在最上', () => {
    const 占位位 = 根模板.indexOf('class="cao-di-jiang-ji"')
    const 框架位 = 根模板.indexOf('class="grass-bg-iframe"')
    const 氛围位 = 根模板.indexOf('<BeiJingFenWeiZhao')
    const 失败位 = 根模板.indexOf('cao-di-jia-zai-shi-bai')
    expect(占位位).toBeGreaterThan(-1)
    expect(框架位).toBeGreaterThan(占位位)
    expect(氛围位).toBeGreaterThan(框架位)
    expect(失败位).toBeGreaterThan(氛围位)
    expect(根).toContain("import BeiJingFenWeiZhao from '@/components/背景氛围罩.vue'")
    expect(根).toContain(':qian-se="shiQianSe"')
    expect(根).toContain(':zan-ting="!shiYongCaoDiBeiJing"')
    expect(根样式).toContain('z-index: 1')
  })

  it('挂载根组件：默认暗色与聊天页暂停、浅色主题亮色氛围', async () => {
    async function 建页(路径: string, 主题: string | null) {
      if (主题 === null) localStorage.removeItem('主题')
      else localStorage.setItem('主题', 主题)
      setActivePinia(createPinia())
      const 路由 = createRouter({
        history: createMemoryHistory(),
        routes: [
          { path: '/', name: 'zhuJieMian', component: { template: '<div />' } },
          { path: '/chat', name: 'liaoTian', component: { template: '<div />' } },
        ],
      })
      await 路由.push(路径)
      await 路由.isReady()
      const 包装 = mount(根组件, {
        global: {
          stubs: {
            CuoWuBianJie: { template: '<div><slot /></div>' },
            DuanWangHengFu: true,
            QuanJuCaiDan: true,
            ShiShiRiZhi: true,
            YeMianGuoDuZaiRu: true,
            FanKuiTanChuang: true,
            JieSuanCeng: true,
            RouterView: true,
          },
          plugins: [路由],
        },
      })
      await nextTick()
      return 包装
    }

    const 暗色主页 = await 建页('/', null)
    const 暗罩 = 暗色主页.find('.zhu-ye-fenwei-zhao')
    expect(暗罩.exists()).toBe(true)
    expect(暗罩.attributes('aria-hidden')).toBe('true')
    expect(暗罩.classes()).not.toContain('is-light')
    expect(暗罩.classes()).not.toContain('is-zan-ting')
    暗色主页.unmount()

    const 亮色主页 = await 建页('/', '浅色')
    const 亮罩 = 亮色主页.find('.zhu-ye-fenwei-zhao')
    expect(亮罩.classes()).toContain('is-light')
    expect(亮色主页.find('.cao-di-jiang-ji').classes()).toContain('is-light')
    亮色主页.unmount()

    const 聊天 = await 建页('/chat', null)
    expect(聊天.find('.zhu-ye-fenwei-zhao').classes()).toContain('is-zan-ting')
    expect(聊天.find('.cao-di-jiang-ji').classes()).toContain('is-zan-ting')
    聊天.unmount()
  })
})

afterEach(() => {
  localStorage.removeItem('主题')
  document.documentElement.removeAttribute('data-theme')
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('U19 3D 草地换肤（block-05.js）', () => {
  it('DAY 旧版金草 / NIGHT 当前蓝紫草色值与暗色水雪，浅色无樱花粉残留', () => {
    expect(草地主题).toContain("var DAY = ['#d9a441', '#9c6b1e', '#b08746', '#8a6a38']")
    expect(草地主题).toContain("var NIGHT = ['#8B7CFF', '#5B4BD6', '#6A5ACD', '#2A1F66']")
    expect(草地主题).toContain("uWaterColor: '#3A2A7A', uSnowColor: '#FFB6E3'")
    for (const 残留 of ['#FFB6D3', '#E88FB8', '#FFD9E8', '#C97AA0', '#8FB8F0', '#FFF1F7', 'yingHuaMap']) {
      expect(草地主题, 残留).not.toContain(残留)
    }
    expect(草地主题).toContain('else if (terrainCaptured[key2])')
    expect(草地主题).toContain('u[key2].value.copy(terrainCaptured[key2])')
  })

  it('握手、波浪揭示、暂停调度与渲染闸脚本锚点保持不变', () => {
    for (const 锚 of [
      '__caoDiTongBuZhuTi',
      '__caoDiZhuTiJiuXu',
      '材质表.push',
      'd.initialized = true',
      "guiDangChongFang('zhu-ti', 同步主题)",
      'requestAnimationFrame(parallaxLoop)',
      'queueMicrotask',
      'Promise.resolve().then',
      '应用草地材质',
    ]) {
      expect(草地主题, 锚).toContain(锚)
    }
    const 握手 = 读('public/grass-bg/scripts/block-09.js')
    for (const 锚 of ["tongZhi('jiu-xu'", "tongZhi('shi-bai'", "type !== 'grass-pause'", '__caoDiZanTing']) {
      expect(握手, 锚).toContain(锚)
    }
    const 揭示 = 读('public/grass-bg/scripts/block-06.js')
    for (const 锚 of ['grass-wave-start', 'cao-di-ke-bo-fang', 'setProgress']) {
      expect(揭示, 锚).toContain(锚)
    }
    const 闸 = 读('public/grass-bg/scripts/block-11.js')
    for (const 锚 of ['needsHistoryReset', 'caoDiJiangPin', '__caoDiYuBianYi']) {
      expect(闸, 锚).toContain(锚)
    }
    expect(读('public/grass-bg/scripts/block-08.js')).toContain('jianChaZhunBei')
  })

  function 建颜色(初始: string) {
    return {
      hex: 初始,
      set(值: string) {
        this.hex = 值
        return this
      },
      clone() {
        return 建颜色(this.hex)
      },
      copy(源: { hex: string }) {
        this.hex = 源.hex
        return this
      },
    }
  }

  function 建换肤窗口(初始主题: 'dark' | 'light') {
    document.documentElement.setAttribute('data-theme', 初始主题)
    const 窗口 = new EventTarget() as Record<string, unknown> & EventTarget
    窗口.CustomEvent = CustomEvent
    窗口.parent = 窗口
    窗口.location = { search: '', origin: 'http://localhost:5173' }
    窗口.__grassMats = []
    窗口.__caoDiZhunBeiZhuangTai = { zhunBei: true, riZhi: [] }
    let 相位 = 初始主题 === 'dark' ? 'night' : 'day'
    窗口.__dcm = {
      getPhase: () => 相位,
      setPhase: vi.fn((值: string) => {
        相位 = 值
      }),
      initialized: true,
      on: vi.fn(),
    }
    const 草地 = {
      uniforms: {
        uLightGreen: { value: 建颜色('#000000') },
        uDarkGreen: { value: 建颜色('#000000') },
        uLightDirt: { value: 建颜色('#000000') },
        uDarkDirt: { value: 建颜色('#000000') },
      },
    }
    const 地形 = {
      uniforms: {
        uGrassColor: { value: 建颜色('#3d5a2d') },
        uGrassColorAlt: { value: 建颜色('#4a6b35') },
        uDirtColor: { value: 建颜色('#6b5a45') },
        uRockColor: { value: 建颜色('#5a5a5a') },
        uWaterColor: { value: 建颜色('#1a3a5c') },
        uSnowColor: { value: 建颜色('#e8e8f0') },
      },
    }
    窗口.__experience = {
      scene: { traverse: (回调: (节点: { material: unknown }) => void) => 回调({ material: 地形 }) },
      engine: { camera: { group: { rotation: { x: 0, y: 0 } } } },
    }
    vi.stubGlobal('requestAnimationFrame', vi.fn())
    new Function('window', 草地主题)(窗口)
    return { 窗口, 草地, 地形 }
  }

  it('暗色：当前蓝紫草与紫水粉雪写入草地材质与地形材质', () => {
    vi.useFakeTimers()
    const { 窗口, 草地, 地形 } = 建换肤窗口('dark')
    ;(窗口.__grassMats as Array<typeof 草地>).push(草地)
    expect(草地.uniforms.uLightGreen.value.hex).toBe('#8B7CFF')
    expect(草地.uniforms.uDarkGreen.value.hex).toBe('#5B4BD6')
    expect(草地.uniforms.uLightDirt.value.hex).toBe('#6A5ACD')
    expect(草地.uniforms.uDarkDirt.value.hex).toBe('#2A1F66')
    expect(地形.uniforms.uGrassColor.value.hex).toBe('#8B7CFF')
    expect(地形.uniforms.uGrassColorAlt.value.hex).toBe('#5B4BD6')
    expect(地形.uniforms.uDirtColor.value.hex).toBe('#6A5ACD')
    expect(地形.uniforms.uRockColor.value.hex).toBe('#2A1F66')
    expect(地形.uniforms.uWaterColor.value.hex).toBe('#3A2A7A')
    expect(地形.uniforms.uSnowColor.value.hex).toBe('#FFB6E3')
    expect(窗口.__grassOverride).toEqual(['#8B7CFF', '#5B4BD6', '#6A5ACD', '#2A1F66'])
  })

  it('亮色：旧版金草写入草地材质、地形恢复原始色，不含樱花粉残留', () => {
    vi.useFakeTimers()
    const { 窗口, 草地, 地形 } = 建换肤窗口('light')
    ;(窗口.__grassMats as Array<typeof 草地>).push(草地)
    expect(草地.uniforms.uLightGreen.value.hex).toBe('#d9a441')
    expect(草地.uniforms.uDarkGreen.value.hex).toBe('#9c6b1e')
    expect(草地.uniforms.uLightDirt.value.hex).toBe('#b08746')
    expect(草地.uniforms.uDarkDirt.value.hex).toBe('#8a6a38')
    expect(地形.uniforms.uGrassColor.value.hex).toBe('#3d5a2d')
    expect(地形.uniforms.uGrassColorAlt.value.hex).toBe('#4a6b35')
    expect(地形.uniforms.uDirtColor.value.hex).toBe('#6b5a45')
    expect(地形.uniforms.uRockColor.value.hex).toBe('#5a5a5a')
    expect(地形.uniforms.uWaterColor.value.hex).toBe('#1a3a5c')
    expect(地形.uniforms.uSnowColor.value.hex).toBe('#e8e8f0')
    expect(窗口.__grassOverride).toEqual(['#d9a441', '#9c6b1e', '#b08746', '#8a6a38'])
    expect(窗口.__grassOverride).not.toContain('#FFB6D3')
    expect((窗口.__caoDiTongBuZhuTi as () => boolean)()).toBe(true)
    expect(窗口.__caoDiZhuTiJiuXu).toBe(true)
  })

  it('主题从暗色切到亮色时，材质与地形同步换肤', () => {
    vi.useFakeTimers()
    const { 窗口, 草地, 地形 } = 建换肤窗口('dark')
    ;(窗口.__grassMats as Array<typeof 草地>).push(草地)
    expect(草地.uniforms.uLightGreen.value.hex).toBe('#8B7CFF')
    document.documentElement.setAttribute('data-theme', 'light')
    ;(窗口.__caoDiTongBuZhuTi as () => boolean)()
    expect(草地.uniforms.uLightGreen.value.hex).toBe('#d9a441')
    expect(地形.uniforms.uSnowColor.value.hex).toBe('#e8e8f0')
    document.documentElement.setAttribute('data-theme', 'dark')
    ;(窗口.__caoDiTongBuZhuTi as () => boolean)()
    expect(草地.uniforms.uDarkGreen.value.hex).toBe('#5B4BD6')
    expect(地形.uniforms.uSnowColor.value.hex).toBe('#FFB6E3')
  })
})
