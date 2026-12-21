import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import {
  GuoDuDanChuHaoMiao,
  GuoDuGaiYanShangXianHaoMiao,
  GuoDuPuMoHaoMiao,
  guoDuZhuangTai,
  kaiShiLuYouYuQu,
  shangBaoJiuXu,
  tuiJinLuYouPiCi,
  zhongZhiYuQu,
  type YuJiaZaiPeiZhi,
} from '@/router/预取'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 轮次: Array<{ 名: string; 预取耗时: number; 就绪滞后: number }> = [
  { 名: 'guoWangZhanJi', 预取耗时: 120, 就绪滞后: 180 },
  { 名: 'tongZhi', 预取耗时: 260, 就绪滞后: 60 },
  { 名: 'zhangHaoAnQuan', 预取耗时: 90, 就绪滞后: 420 },
  { 名: 'haoYouLieBiao', 预取耗时: 480, 就绪滞后: 120 },
  { 名: 'tiaoZhanZhuYe', 预取耗时: 200, 就绪滞后: 300 },
]

interface 时序记录 {
  次序: number
  路由: string
  盖严: number
  预取完成: number
  就绪上报: number
  淡出起点: number
  淡出时长: number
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
  const 运行 = kaiShiLuYouYuQu(peiZhi, 假路由(项.名))

  expect(guoDuZhuangTai.value.jieDuan, '导航一开始就必须铺墨，不许竞速跳过').toBe('puMo')
  const banBen = guoDuZhuangTai.value.banBen

  await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
  const 盖严 = guoDuZhuangTai.value.gaiYanQiDian
  expect(guoDuZhuangTai.value.jieDuan, '铺墨走完必须进入已盖严').toBe('yiGaiYan')
  expect(盖严 - 导航起点, '铺墨时长不许超过盖严上限').toBeLessThanOrEqual(GuoDuGaiYanShangXianHaoMiao)

  await vi.advanceTimersByTimeAsync(项.预取耗时)
  放行('wan')
  await 运行
  const 预取完成 = Date.now()

  await vi.advanceTimersByTimeAsync(项.就绪滞后)
  shangBaoJiuXu(banBen)
  const 就绪上报 = Date.now()
  await vi.advanceTimersByTimeAsync(1)

  expect(guoDuZhuangTai.value.jieDuan, '就绪到达后必须立即淡出').toBe('danChu')
  const 淡出起点 = guoDuZhuangTai.value.danChuQiDian
  const 淡出时长 = guoDuZhuangTai.value.danChuShiChang
  expect(淡出起点, '淡出必须晚于或等于就绪上报').toBeGreaterThanOrEqual(就绪上报)
  expect(淡出起点, '淡出必须晚于或等于预取完成').toBeGreaterThanOrEqual(预取完成)
  expect(淡出起点, '淡出必须晚于或等于盖严').toBeGreaterThanOrEqual(盖严)
  expect(淡出时长).toBe(GuoDuDanChuHaoMiao)

  记录.push({
    次序,
    路由: 项.名,
    盖严: 盖严 - 导航起点,
    预取完成: 预取完成 - 导航起点,
    就绪上报: 就绪上报 - 导航起点,
    淡出起点: 淡出起点 - 导航起点,
    淡出时长,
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

describe('FP-02 就绪门时序：连续五次切换都按「盖严 → 预取 → 放行 → 就绪 → 淡出」', () => {
  it('五轮里淡出都晚于盖严、预取完成与就绪上报，淡出时长恒 320ms', async () => {
    for (let 次序 = 0; 次序 < 轮次.length; 次序++) {
      await 跑一轮(次序 + 1, 轮次[次序])
    }

    expect(记录).toHaveLength(5)
    for (const 行 of 记录) {
      expect(行.淡出起点).toBeGreaterThanOrEqual(行.盖严)
      expect(行.淡出起点).toBeGreaterThanOrEqual(行.预取完成)
      expect(行.淡出起点).toBeGreaterThanOrEqual(行.就绪上报)
      expect(行.淡出时长).toBe(GuoDuDanChuHaoMiao)
    }
  })

  it('预取瞬间完成同样先铺墨盖严，且没就绪就一直停在已盖严', async () => {
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve('kuai')] }, 假路由('tongZhi'))
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao - 1)
    expect(guoDuZhuangTai.value.jieDuan, '未盖严就要提交导航').toBe('puMo')
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    await 运行

    await vi.advanceTimersByTimeAsync(2000)
    expect(guoDuZhuangTai.value.jieDuan, '目标页没上报就绪不许淡出').toBe('yiGaiYan')
    expect(guoDuZhuangTai.value.danChuQiDian).toBe(0)

    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuShiChang).toBe(GuoDuDanChuHaoMiao)
  })

  it('同路径二次导航（to.path === from.path 之外的差异）不叠加两套状态机', async () => {
    const 甲 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve(1)] }, 假路由('tongZhi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 甲
    const 首批 = guoDuZhuangTai.value.banBen
    const 乙 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve(2)] }, 假路由('haoYouLieBiao'))
    expect(guoDuZhuangTai.value.banBen).toBe(首批 + 1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 乙
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
  })
})
