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
import { 取呼吸形态, 取呼吸半径 } from '@/components/页面过渡/过渡渲染'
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

  it('点击即开始铺墨并立刻启动预取，不再等 520ms 盖严；预取 100ms 完成、就绪后按 100ms 进度冻结淡出', async () => {
    tuiJinLuYouPiCi()
    const 起点 = Date.now()
    let 预取开始 = -1
    let 已放行 = false
    const 运行 = kaiShiLuYouYuQu(
      {
        renWu: [
          async () => {
            预取开始 = Date.now()
            await new Promise((jieJue) => setTimeout(jieJue, 100))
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
    expect(已放行).toBe(false)
    await vi.advanceTimersByTimeAsync(100)
    await 运行
    expect(已放行, '预取完成即放行导航，不许等 520ms').toBe(true)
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
  it('呼吸周期 6 秒：0s 全黑、1s 深灰点、2s 深灰扩大、3s 最大且中心浅灰、4s 回到 2s、5s 回到 1s、6s 全黑、7s 循环', () => {
    expect(GuoDuHuXiZhouQiHaoMiao).toBe(6000)
    const 形态 = (秒: number) => 取呼吸形态(秒 / 6)
    const 零 = 形态(0)
    expect(零.半径比).toBeCloseTo(0, 5)
    expect(零.强度).toBeCloseTo(0, 5)
    const 一 = 形态(1)
    expect(一.半径比).toBeGreaterThan(0.05)
    expect(一.半径比).toBeLessThan(0.25)
    expect(一.强度).toBeGreaterThan(0.15)
    expect(一.强度).toBeLessThan(0.4)
    const 二 = 形态(2)
    expect(二.半径比).toBeGreaterThan(一.半径比)
    expect(二.强度).toBeGreaterThanOrEqual(一.强度)
    const 三 = 形态(3)
    expect(三.半径比).toBeCloseTo(1, 5)
    expect(三.强度).toBeGreaterThan(二.强度 + 0.15)
    const 四 = 形态(4)
    expect(四.半径比).toBeCloseTo(二.半径比, 5)
    expect(四.强度).toBeCloseTo(二.强度, 5)
    const 五 = 形态(5)
    expect(五.半径比).toBeCloseTo(一.半径比, 5)
    expect(五.强度).toBeCloseTo(一.强度, 5)
    const 六 = 形态(6)
    expect(六.半径比).toBeCloseTo(0, 5)
    expect(六.强度).toBeCloseTo(0, 5)
    expect(形态(7).半径比, '第 7 秒必须回到第 1 秒').toBeCloseTo(一.半径比, 5)
    expect(形态(7).强度).toBeCloseTo(一.强度, 5)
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

  it('渲染器双路径实现球形呼吸：WebGL 径向 smoothstep 着色器 + 2D createRadialGradient，冻结时暂停视频', () => {
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    expect(渲染).toContain('取呼吸形态')
    expect(渲染).toContain('取呼吸半径')
    expect(渲染).toContain('createRadialGradient')
    expect(渲染).toContain('uRadius')
    expect(渲染).toContain('uStrength')
    expect(渲染).toContain('uAspect')
    expect(渲染).toMatch(/smoothstep\(1\.0, 0\.0, d\)/)
    expect(渲染).toContain('冻结')
    expect(渲染).toMatch(/视频\.pause\(\)/)
    expect(渲染, '旧的压缩铺墨逻辑必须删掉').not.toContain('加速铺墨')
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
