import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import {
  GuoDuDanChuHaoMiao,
  GuoDuDanChuShouWeiHaoMiao,
  GuoDuPuMoHaoMiao,
  guoDuZhuangTai,
  kaiShiLuYouYuQu,
  shangBaoJiuXu,
  tuiJinLuYouPiCi,
  zhongZhiYuQu,
  取呼吸相位,
  type YuJiaZaiPeiZhi,
} from '@/router/预取'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 轮次: Array<{ 名: string; 预取耗时: number; 就绪滞后: number }> = [
  { 名: 'guoWangZhanJi', 预取耗时: 40, 就绪滞后: 60 },
  { 名: 'tongZhi', 预取耗时: 120, 就绪滞后: 80 },
  { 名: 'zhangHaoAnQuan', 预取耗时: 90, 就绪滞后: 420 },
  { 名: 'haoYouLieBiao', 预取耗时: 260, 就绪滞后: 300 },
  { 名: 'tiaoZhanZhuYe', 预取耗时: 480, 就绪滞后: 120 },
]

interface 时序记录 {
  次序: number
  路由: string
  预取完成: number
  就绪上报: number
  淡出起点: number
  淡出时长: number
  冻结进度: number
  呼吸相位: number
}

const 记录: 时序记录[] = []

const 假路由 = (名字: string): RouteLocationNormalized =>
  ({ name: 名字 }) as unknown as RouteLocationNormalized

async function 跑一轮(次序: number, 项: { 名: string; 预取耗时: number; 就绪滞后: number }) {
  tuiJinLuYouPiCi()
  const 导航起点 = Date.now()
  let 放行!: (zhi: unknown) => void
  const 任务 = new Promise((jieJue) => {
    放行 = jieJue
  })
  const peiZhi: YuJiaZaiPeiZhi = { renWu: [() => 任务] }
  let 已放行 = false
  const 运行 = kaiShiLuYouYuQu(peiZhi, 假路由(项.名)).then(() => {
    已放行 = true
  })

  expect(guoDuZhuangTai.value.jieDuan, '导航一开始就必须铺墨，不许竞速跳过').toBe('puMo')
  await vi.advanceTimersByTimeAsync(0)
  expect(已放行, '点击当帧即放行导航，预取只做预热').toBe(true)
  const banBen = guoDuZhuangTai.value.banBen

  await vi.advanceTimersByTimeAsync(项.预取耗时)
  expect(guoDuZhuangTai.value.jieDuan, '目标页未就绪，墨层不许提前关闭').toBe('puMo')
  放行('wan')
  await 运行
  const 预取完成 = Date.now()
  expect(预取完成 - 导航起点, '预取必须在点击后立刻跑完，不许被 520ms 墨迹挡住').toBe(
    项.预取耗时,
  )

  await vi.advanceTimersByTimeAsync(项.就绪滞后)
  shangBaoJiuXu(banBen)
  const 就绪上报 = Date.now()
  await vi.advanceTimersByTimeAsync(1)

  expect(guoDuZhuangTai.value.jieDuan, '就绪到达后必须立即淡出').toBe('danChu')
  const 淡出起点 = guoDuZhuangTai.value.danChuQiDian
  const 淡出时长 = guoDuZhuangTai.value.danChuShiChang
  expect(淡出起点, '淡出必须晚于或等于就绪上报').toBeGreaterThanOrEqual(就绪上报)
  expect(淡出起点, '淡出必须晚于或等于预取完成').toBeGreaterThanOrEqual(预取完成)
  expect(淡出起点 - 就绪上报, '就绪到淡出不许停留').toBeLessThanOrEqual(1)
  expect(淡出时长).toBe(GuoDuDanChuHaoMiao)

  const 就绪总耗时 = 就绪上报 - 导航起点
  if (就绪总耗时 < GuoDuPuMoHaoMiao) {
    expect(guoDuZhuangTai.value.danChuJinDu, '未播完墨迹必须冻结在半截').toBeLessThan(1)
    expect(guoDuZhuangTai.value.danChuJinDu).toBeCloseTo(就绪总耗时 / GuoDuPuMoHaoMiao, 2)
    expect(取呼吸相位(), '半截墨迹淡出不进入呼吸').toBe(-1)
  } else {
    expect(guoDuZhuangTai.value.danChuJinDu, '墨迹播完后整屏淡出').toBe(1)
    expect(取呼吸相位(), '墨迹播完后进入呼吸并冻结相位').toBeGreaterThanOrEqual(0)
  }

  记录.push({
    次序,
    路由: 项.名,
    预取完成: 预取完成 - 导航起点,
    就绪上报: 就绪上报 - 导航起点,
    淡出起点: 淡出起点 - 导航起点,
    淡出时长,
    冻结进度: guoDuZhuangTai.value.danChuJinDu,
    呼吸相位: 取呼吸相位(),
  })

  await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + 200)
  expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
}

beforeEach(() => {
  vi.useFakeTimers()
  chuFaCuoWuShangBao.mockClear()
  zhongZhiYuQu()
  记录.length = 0
})

afterEach(() => {
  zhongZhiYuQu()
  vi.useRealTimers()
})

describe('FP-02 就绪门时序：连续五次切换都按「点击铺墨并放行 → 预取预热 → 就绪 → 淡出」', () => {
  it('五轮里点击当帧即放行，预取都不等盖严，淡出晚于预取完成与就绪上报且无停留，就绪早于 520ms 时冻结半截墨迹', async () => {
    for (let 次序 = 0; 次序 < 轮次.length; 次序++) {
      await 跑一轮(次序 + 1, 轮次[次序])
    }

    expect(记录).toHaveLength(5)
    for (const 行 of 记录) {
      expect(行.预取完成).toBeLessThan(GuoDuPuMoHaoMiao)
      expect(行.淡出起点).toBeGreaterThanOrEqual(行.预取完成)
      expect(行.淡出起点).toBeGreaterThanOrEqual(行.就绪上报)
      expect(行.淡出时长).toBe(GuoDuDanChuHaoMiao)
      if (行.就绪上报 < GuoDuPuMoHaoMiao) {
        expect(行.冻结进度).toBeGreaterThan(0)
        expect(行.冻结进度).toBeLessThan(1)
        expect(行.呼吸相位).toBe(-1)
      } else {
        expect(行.冻结进度).toBe(1)
        expect(行.呼吸相位).toBeGreaterThanOrEqual(0)
      }
    }
    expect(记录.filter((行) => 行.呼吸相位 >= 0).length, '既有半截淡出也有呼吸淡出').toBeGreaterThan(0)
    expect(记录.filter((行) => 行.呼吸相位 < 0).length).toBeGreaterThan(0)
  })

  it('预取瞬间完成同样立即铺墨，没就绪就一直停在呼吸，就绪后立刻淡出', async () => {
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve('kuai')] }, 假路由('tongZhi'))
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(0)
    await 运行
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    await vi.advanceTimersByTimeAsync(2000)
    expect(guoDuZhuangTai.value.jieDuan, '目标页没上报就绪不许淡出').toBe('yiGaiYan')
    expect(guoDuZhuangTai.value.danChuQiDian).toBe(0)

    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuShiChang).toBe(GuoDuDanChuHaoMiao)
  })

  it('预取挂起不阻塞放行与就绪：100ms 就绪即冻结半截墨迹淡出，不等 2.5s 预取上限', async () => {
    let 挂死!: (zhi: unknown) => void
    const 任务 = new Promise((jieJue) => {
      挂死 = jieJue
    })
    let 已放行 = false
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => 任务] }, 假路由('guoWangZhanJi')).then(() => {
      已放行 = true
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(已放行, '预取挂死不许卡住放行').toBe(true)
    const banBen = guoDuZhuangTai.value.banBen
    await vi.advanceTimersByTimeAsync(100)
    shangBaoJiuXu(banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuJinDu).toBeCloseTo(100 / GuoDuPuMoHaoMiao, 2)
    expect(取呼吸相位(), '半截墨迹淡出不进入呼吸').toBe(-1)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    挂死('wan')
    await 运行
  })

  it('同路径二次导航（to.path === from.path 之外的差异）不叠加两套状态机', async () => {
    const 甲 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve(1)] }, 假路由('tongZhi'))
    await vi.advanceTimersByTimeAsync(0)
    await 甲
    const 首批 = guoDuZhuangTai.value.banBen
    const 乙 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve(2)] }, 假路由('haoYouLieBiao'))
    expect(guoDuZhuangTai.value.banBen).toBe(首批 + 1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(0)
    await 乙
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
  })
})
