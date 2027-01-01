import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { RouteLocationNormalized } from 'vue-router'
import {
  GuoDuDanChuHaoMiao,
  GuoDuDanChuShouWeiHaoMiao,
  GuoDuHuXiZhouQiHaoMiao,
  GuoDuPuMoHaoMiao,
  guoDuZhuangTai,
  kaiShiLuYouYuQu,
  shangBaoJiuXu,
  tuiJinLuYouPiCi,
  zhongZhiYuQu,
  取呼吸相位,
  取铺墨进度,
  取淡出进度,
  覆盖,
  就绪,
} from '@/router/预取'
import { 取呼吸亮度, 取呼吸形态, 取呼吸半径 } from '@/components/页面过渡/过渡渲染'
import { 需要全局过渡 } from '@/router/过渡策略'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

const 假路由 = (元: Record<string, unknown>): RouteLocationNormalized =>
  ({ name: 'ceShi', meta: 元 }) as unknown as RouteLocationNormalized

beforeEach(() => {
  vi.useFakeTimers()
  chuFaCuoWuShangBao.mockClear()
  zhongZhiYuQu()
})

afterEach(() => {
  zhongZhiYuQu()
  vi.useRealTimers()
})

describe('R2 过渡页：就绪即冻结当前墨迹并立刻淡出', () => {
  it('0.1s 就绪：墨迹停在当前进度（约 0.19），立刻进入淡出，淡出期间进度不再变化', async () => {
    const 盖严 = 覆盖()
    const banBen = guoDuZhuangTai.value.banBen
    await vi.advanceTimersByTimeAsync(100)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    const 冻结进度 = 取铺墨进度()
    expect(冻结进度).toBeGreaterThan(0.15)
    expect(冻结进度).toBeLessThan(0.25)
    expect(取淡出进度()).toBeNull()

    shangBaoJiuXu(banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan, '就绪当帧必须切淡出').toBe('danChu')
    expect(guoDuZhuangTai.value.danChuJinDu).toBeCloseTo(冻结进度, 5)
    expect(取铺墨进度(), '淡出期间墨迹必须冻结在半截').toBeCloseTo(冻结进度, 5)
    expect(取呼吸相位(), '半截墨迹淡出不允许切到呼吸渐变').toBe(-1)
    expect(guoDuZhuangTai.value.danChuShiChang).toBe(GuoDuDanChuHaoMiao)

    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao / 2)
    expect(取铺墨进度(), '淡出半程墨迹进度仍冻结').toBeCloseTo(冻结进度, 5)
    expect(取淡出进度()).toBeGreaterThan(0.45)
    expect(取淡出进度()).toBeLessThan(0.55)

    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao / 2 + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    await 盖严
  })

  it('0ms 就绪：不播墨直接淡出，不进入呼吸', async () => {
    覆盖()
    const banBen = guoDuZhuangTai.value.banBen
    就绪(banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuJinDu).toBeLessThan(0.05)
    expect(取呼吸相位()).toBe(-1)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('点击即开始铺墨并立刻放行导航，预取只做预热；预取 100ms 完成、就绪后按 100ms 进度冻结淡出', async () => {
    tuiJinLuYouPiCi()
    const 起点 = Date.now()
    let 预取开始 = -1
    let 预取完成 = 0
    let 已放行 = false
    const 运行 = kaiShiLuYouYuQu(
      {
        renWu: [
          async () => {
            预取开始 = Date.now()
            await new Promise((jieJue) => setTimeout(jieJue, 100))
            预取完成 = Date.now()
          },
        ],
      },
      假路由({}),
    )
    expect(guoDuZhuangTai.value.jieDuan, '点击当帧必须开始铺墨').toBe('puMo')
    void 运行.then(() => {
      已放行 = true
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(预取开始, '预取必须在点击当帧启动，不许等盖严').toBe(起点)
    expect(已放行, '点击当帧即放行导航，预取只做预热').toBe(true)
    expect(预取完成, '放行后预取仍在后台预热').toBe(0)
    await vi.advanceTimersByTimeAsync(100)
    await 运行
    expect(预取完成 - 起点, '预取不受放行影响，仍在 100ms 完成').toBe(100)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')

    const banBen = guoDuZhuangTai.value.banBen
    shangBaoJiuXu(banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuJinDu).toBeCloseTo(100 / GuoDuPuMoHaoMiao, 2)
    expect(取呼吸相位()).toBe(-1)
  })

  it('淡出阶段容器立刻交还点击：pointer-events: none 挂在 guodu-danchu 上，且过渡只在该类上声明', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入).toContain(":class=\"{ 'guodu-danchu': 淡出中 }\"")
    expect(载入).toContain("const 淡出中 = computed(() => 状.value.jieDuan === 'danChu')")
    const 淡出块 = /\.guodu-danchu \{([^}]*)\}/.exec(载入)?.[1] ?? ''
    expect(淡出块, '淡出类缺 opacity: 0').toContain('opacity: 0')
    expect(淡出块, '淡出类必须立刻不挡操作').toContain('pointer-events: none')
    expect(淡出块, '淡出过渡必须走令牌').toContain('transition: opacity var(--guodu-danchu) linear')
    const 基础块 = /\.guodu-fugai \{([^}]*)\}/.exec(载入)?.[1] ?? ''
    expect(基础块, '基础态不许带 opacity 过渡，否则新批次会从半透明淡入').not.toContain('transition')
    expect(载入).toContain('@transitionend="接收过渡结束"')
  })
})

describe('R2 过渡页：第一段墨迹播完未就绪进入中心球形呼吸渐变', () => {
  it('呼吸周期 6 秒：单一正弦时间轴，0/6s 半径归零（全黑）、1s 半程、3s 峰值、4s/5s 对称、7s 循环', () => {
    expect(GuoDuHuXiZhouQiHaoMiao).toBe(6000)
    const 形态 = (秒: number) => 取呼吸形态(秒 / 6)
    const 零 = 形态(0)
    expect(零.半径比).toBeCloseTo(0, 5)
    expect(零.强度).toBeCloseTo(0.18, 5)
    const 一 = 形态(1)
    expect(一.半径比).toBeCloseTo(0.5, 5)
    expect(一.强度).toBeCloseTo(0.29, 5)
    const 二 = 形态(2)
    expect(二.半径比).toBeCloseTo(Math.sin(Math.PI / 3), 5)
    expect(二.强度).toBeCloseTo(0.18 + 0.44 * 0.75, 5)
    expect(二.半径比).toBeGreaterThan(一.半径比)
    expect(二.强度).toBeGreaterThan(一.强度)
    const 三 = 形态(3)
    expect(三.半径比).toBeCloseTo(1, 5)
    expect(三.强度).toBeCloseTo(0.62, 5)
    expect(三.强度).toBeGreaterThan(二.强度)
    const 四 = 形态(4)
    expect(四.半径比).toBeCloseTo(二.半径比, 5)
    expect(四.强度).toBeCloseTo(二.强度, 5)
    const 五 = 形态(5)
    expect(五.半径比).toBeCloseTo(一.半径比, 5)
    expect(五.强度).toBeCloseTo(一.强度, 5)
    const 六 = 形态(6)
    expect(六.半径比).toBeCloseTo(0, 5)
    expect(六.强度).toBeCloseTo(0.18, 5)
    expect(形态(7).半径比, '第 7 秒必须回到第 1 秒').toBeCloseTo(一.半径比, 5)
    expect(形态(7).强度).toBeCloseTo(一.强度, 5)
    expect(取呼吸半径(1280, 720) * 零.半径比, '0s 半径归零走填实墨，整屏全黑').toBeLessThanOrEqual(0.5)
  })

  it('连续函数性质：上升段单调、关于 3s 对称、端点半径 0 峰值 1，旧分段边界处导数连续且不为零', () => {
    const 半径 = (t: number) => 取呼吸形态(t).半径比
    const 强度 = (t: number) => 取呼吸形态(t).强度
    let 上半径 = 0
    let 上强度 = 0
    for (let 步 = 1; 步 <= 60; 步 += 1) {
      const t = (步 / 60) * 0.5
      expect(半径(t), `相位 ${t} 半径回退`).toBeGreaterThanOrEqual(上半径 - 1e-12)
      expect(强度(t), `相位 ${t} 强度回退`).toBeGreaterThanOrEqual(上强度 - 1e-12)
      上半径 = 半径(t)
      上强度 = 强度(t)
    }
    expect(半径(0)).toBeCloseTo(0, 6)
    expect(半径(1)).toBeCloseTo(0, 6)
    expect(半径(0.5)).toBeCloseTo(1, 6)
    expect(强度(0.5)).toBeCloseTo(0.62, 6)
    expect(强度(0.5)).toBeGreaterThan(强度(0))
    for (let 步 = 1; 步 < 60; 步 += 1) {
      const t = 步 / 60
      expect(半径(t), `相位 ${t} 半径不对称`).toBeCloseTo(半径(1 - t), 6)
      expect(强度(t), `相位 ${t} 强度不对称`).toBeCloseTo(强度(1 - t), 6)
    }
    const 左导 = (f: (t: number) => number, t: number) => (f(t) - f(t - 1e-4)) / 1e-4
    const 右导 = (f: (t: number) => number, t: number) => (f(t + 1e-4) - f(t)) / 1e-4
    for (const 边界 of [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6]) {
      expect(
        Math.abs(左导(半径, 边界) - 右导(半径, 边界)),
        `半径在相位 ${边界} 处导数跳变`,
      ).toBeLessThan(0.02)
      expect(
        Math.abs(左导(强度, 边界) - 右导(强度, 边界)),
        `强度在相位 ${边界} 处导数跳变`,
      ).toBeLessThan(0.02)
    }
    for (const 边界 of [1 / 6, 2 / 6, 4 / 6, 5 / 6]) {
      expect(Math.abs(左导(半径, 边界)), `半径在旧分段边界 ${边界} 处速度归零`).toBeGreaterThan(0.5)
      expect(Math.abs(左导(强度, 边界)), `强度在旧分段边界 ${边界} 处速度归零`).toBeGreaterThan(0.5)
    }
    expect(Math.abs(左导(半径, 0.5)), '峰值处速度自然归零').toBeLessThan(0.01)
    expect(取呼吸形态(Number.NaN).半径比).toBe(0)
    expect(取呼吸形态(-0.25).半径比).toBeCloseTo(取呼吸形态(0.75).半径比, 6)
  })

  it('球形扩散不触边：半径 = min(宽,高) * 0.25，桌面 180px、手机 97.5px', () => {
    expect(取呼吸半径(1280, 720)).toBeCloseTo(180, 5)
    expect(取呼吸半径(390, 844)).toBeCloseTo(97.5, 5)
    for (const [宽, 高] of [
      [1280, 720],
      [390, 844],
      [1440, 900],
      [800, 2000],
    ]) {
      const 半径 = 取呼吸半径(宽, 高)
      expect(半径).toBeGreaterThan(0)
      expect(半径, `${宽}×${高} 扩散触到左右边`).toBeLessThan(宽 / 2)
      expect(半径, `${宽}×${高} 扩散触到上下边`).toBeLessThan(高 / 2)
      expect(半径).toBeLessThanOrEqual(Math.min(宽, 高) * 0.25 + 1e-6)
    }
  })

  it('铺墨 520ms 播完仍未就绪：进入呼吸并循环相位；就绪时冻结当前相位并立刻淡出', async () => {
    覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    expect(取铺墨进度()).toBe(1)
    expect(取呼吸相位()).toBeCloseTo(0, 3)

    await vi.advanceTimersByTimeAsync(1500)
    expect(取呼吸相位()).toBeCloseTo(1500 / GuoDuHuXiZhouQiHaoMiao, 3)
    await vi.advanceTimersByTimeAsync(4500)
    expect(取呼吸相位(), '满 6 秒回到周期起点').toBeCloseTo(0, 3)
    await vi.advanceTimersByTimeAsync(1000)
    const 冻结相位 = 取呼吸相位()
    expect(冻结相位).toBeCloseTo(1 / 6, 3)

    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuJinDu).toBe(1)
    expect(取呼吸相位(), '淡出期间呼吸相位必须冻结').toBeCloseTo(冻结相位, 5)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('中心球双层径向亮度：内核亮核 + 外圈羽化，2D 与 WebGL 共用同一亮度曲线', () => {
    expect(取呼吸亮度(0)).toBeCloseTo(1, 5)
    expect(取呼吸亮度(1)).toBeCloseTo(0, 5)
    expect(取呼吸亮度(0.45)).toBeGreaterThan(0)
    expect(取呼吸亮度(0.45)).toBeLessThan(取呼吸亮度(0.15))
    let 上一 = 1
    for (let 距 = 0; 距 <= 1.0001; 距 += 0.05) {
      const 亮 = 取呼吸亮度(距)
      expect(亮).toBeLessThanOrEqual(上一 + 1e-9)
      expect(亮).toBeGreaterThanOrEqual(0)
      expect(亮).toBeLessThanOrEqual(1)
      上一 = 亮
    }
  })

  it('渲染器双路径实现球形呼吸：WebGL 双层径向着色器 + 2D createRadialGradient 对齐，冻结时暂停视频', () => {
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    expect(渲染).toContain('取呼吸形态')
    expect(渲染).toContain('取呼吸半径')
    expect(渲染).toContain('取呼吸亮度')
    expect(渲染).toContain('createRadialGradient')
    expect(渲染).toContain('uRadius')
    expect(渲染).toContain('uStrength')
    expect(渲染).toContain('uAspect')
    expect(渲染).toMatch(/smoothstep\(0\.45, 0\.0, d\)/)
    expect(渲染).toMatch(/smoothstep\(1\.0, 0\.15, d\)/)
    expect(渲染).not.toContain('呼吸关键帧')
    expect(渲染).toContain('冻结')
    expect(渲染).toMatch(/视频\.pause\(\)/)
    expect(渲染, '旧的压缩铺墨逻辑必须删掉').not.toContain('加速铺墨')
  })

  it('就绪探测并行化：字体仅在未 loaded 时等 400ms，首屏关键图只等非 lazy 且总上限 600ms，与挂载并行', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 字体段 = 载入.split('async function 等字体(')[1]?.split('async function 等首屏图片(')[0] ?? ''
    expect(字体段).toContain("字体.status === 'loaded'")
    expect(字体段).toContain('GuoDuZiTiShangXianHaoMiao')
    const 图片段 = 载入.split('async function 等首屏图片(')[1]?.split('async function 等页面上报(')[0] ?? ''
    expect(图片段).toContain("loading === 'lazy'")
    expect(图片段).toContain('GuoDuTuPianShangXianHaoMiao')
    expect(图片段).toContain('Promise.race')
    const 探测段 = 载入.split('async function 探测就绪(')[1]?.split('const 清afterEach')[0] ?? ''
    expect(探测段).toContain('Promise.all')
    expect(探测段).not.toMatch(/await 等字体\(\)[\s\S]*await 等首屏图片\(\)/)
  })
})

describe('R2 过渡页：删除白色单点与主页→普通模式豁免', () => {
  it('白色单点从模板、样式、状态、令牌、调试页彻底删除', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 预取 = 读源('router/预取.ts')
    const 令牌 = 读源('styles/设计令牌.css')
    const 展示 = 读源('views/过渡展示.vue')
    expect(载入).not.toContain('guodu-modian')
    expect(载入).not.toContain('moDian')
    expect(预取).not.toContain('moDian')
    expect(预取).not.toContain('GuoDuMoDian')
    expect(令牌).not.toContain('--guodu-modian-zhouqi')
    expect(展示).not.toContain('moDian')
    expect(展示).not.toContain('呼吸墨点')
  })

  it('旧的压缩铺墨/等待盖严/盖严上限全部移除，状态机只保留铺墨→呼吸→淡出', () => {
    const 预取 = 读源('router/预取.ts')
    expect(预取).not.toContain('压缩铺墨')
    expect(预取).not.toContain('等待盖严')
    expect(预取).not.toContain('GuoDuPuMoYaSuHaoMiao')
    expect(预取).not.toContain('GuoDuGaiYanShangXianHaoMiao')
    expect(预取).toContain('GuoDuHuXiZhouQiHaoMiao = 6000')
    expect(预取).toContain('取呼吸相位')
  })

  it('主页→普通模式（/profile-setup）声明免全局过渡，判据直接放行', () => {
    const 路由源 = 读源('router/路由表.ts')
    const 段 = 路由源.split("name: 'ziLiaoSheZhi'")[1]?.split("name: '")[0] ?? ''
    expect(段.length).toBeGreaterThan(0)
    expect(段, '普通模式入口缺 buBoQuanJuGuoDu').toContain('buBoQuanJuGuoDu: true')
    expect(需要全局过渡({ 元: { buBoQuanJuGuoDu: true }, 同路径: false, 有令牌: true })).toBe(false)
    const 主页源 = 读源('views/主页内容.vue')
    expect(主页源).toContain("router.push('/profile-setup')")
  })
})
