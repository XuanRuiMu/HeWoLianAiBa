import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import {
  GuoDuRuChangHaoMiao,
  GuoDuRuChangZuiDuanHaoMiao,
  GuoDuTuiChangHaoMiao,
  GuoDuTuiChangShouWeiHaoMiao,
  JingSuHaoMiao,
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
  { 名: 'junShiJiLuXiangQing', 预取耗时: 480, 就绪滞后: 120 },
  { 名: 'tiaoZhanZhuYe', 预取耗时: 200, 就绪滞后: 300 },
]

interface 时序记录 {
  次序: number
  路由: string
  预取完成: number
  就绪上报: number
  退场开始: number
  退场时长: number
}

const 记录: 时序记录[] = []

function 假路由(名字: string): RouteLocationNormalized {
  return { name: 名字 } as unknown as RouteLocationNormalized
}

async function 推进到退场(): Promise<void> {
  for (let 步 = 0; 步 < 240; 步++) {
    if (guoDuZhuangTai.value.jieDuan === 'tuiChang') return
    await vi.advanceTimersByTimeAsync(10)
  }
  throw new Error('退场没有在预期窗口内开始')
}

async function 跑一轮(次序: number, 项: { 名: string; 预取耗时: number; 就绪滞后: number }) {
  tuiJinLuYouPiCi()
  const qiDian = Date.now()
  let duiXian!: (zhi: unknown) => void
  const renWu = new Promise((jieJue) => {
    duiXian = jieJue
  })
  const peiZhi: YuJiaZaiPeiZhi = { wenAn: 项.名, renWu: [() => renWu] }
  const yunXing = kaiShiLuYouYuQu(peiZhi, 假路由(项.名))

  await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
  expect(guoDuZhuangTai.value.jieDuan, '竞速失败后必须进入入场').toBe('ruChang')
  const banBen = guoDuZhuangTai.value.banBen
  const ruChangQiDian = guoDuZhuangTai.value.ruChangQiDian

  await vi.advanceTimersByTimeAsync(项.预取耗时 - JingSuHaoMiao)
  duiXian('wan')
  await yunXing
  const 预取完成 = Date.now()

  await vi.advanceTimersByTimeAsync(项.就绪滞后)
  shangBaoJiuXu(banBen)
  const 就绪上报 = Date.now()

  await 推进到退场()
  const 退场开始 = guoDuZhuangTai.value.tuiChangQiDian
  const 退场时长 = guoDuZhuangTai.value.tuiChangShiChang

  expect(退场开始, '退场必须晚于或等于就绪上报').toBeGreaterThanOrEqual(就绪上报)
  expect(退场开始, '退场必须晚于或等于预取完成').toBeGreaterThanOrEqual(预取完成)
  expect(退场开始 - ruChangQiDian, '退场必须晚于或等于入场最短停留').toBeGreaterThanOrEqual(
    GuoDuRuChangZuiDuanHaoMiao,
  )
  expect(退场时长, '退场时长必须是固定节奏').toBe(GuoDuTuiChangHaoMiao)
  expect(guoDuZhuangTai.value.jiuXu, '退场时目标页必须已上报就绪').toBe(true)
  expect(guoDuZhuangTai.value.chaoShi, '正常路径不得走超时兜底').toBe(false)

  记录.push({
    次序,
    路由: 项.名,
    预取完成: 预取完成 - qiDian,
    就绪上报: 就绪上报 - qiDian,
    退场开始: 退场开始 - qiDian,
    退场时长,
  })

  await vi.advanceTimersByTimeAsync(GuoDuTuiChangHaoMiao + GuoDuTuiChangShouWeiHaoMiao + 1)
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

describe('FP-02 就绪门时序验证：连续五次切换', () => {
  it('五次切换里退场都严格晚于预取完成与就绪上报，且退场时长恒为固定节奏', async () => {
    for (let 次序 = 0; 次序 < 轮次.length; 次序++) {
      await 跑一轮(次序 + 1, 轮次[次序])
    }

    console.log(
      '次序 | 路由 | 预取完成(ms) | 就绪上报(ms) | 退场开始(ms) | 退场时长(ms)\n' +
        记录
          .map(
            (行) =>
              `${行.次序} | ${行.路由} | ${行.预取完成} | ${行.就绪上报} | ${行.退场开始} | ${行.退场时长}`,
          )
          .join('\n'),
    )

    expect(记录).toHaveLength(5)
    for (const 行 of 记录) {
      expect(行.退场开始).toBeGreaterThanOrEqual(行.就绪上报)
      expect(行.退场开始).toBeGreaterThanOrEqual(行.预取完成)
      expect(行.退场时长).toBe(GuoDuTuiChangHaoMiao)
    }
  })

  it('不退场的短预取（预取 ≤ 60ms）仍然完全不显示过渡页', async () => {
    tuiJinLuYouPiCi()
    const yunXing = kaiShiLuYouYuQu(
      { wenAn: 'tongZhi', renWu: [() => Promise.resolve('kuai')] },
      假路由('tongZhi'),
    )
    await yunXing
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })
})
