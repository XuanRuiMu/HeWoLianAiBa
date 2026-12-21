import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import {
  GuoDuDanChuHaoMiao,
  GuoDuDanChuShouWeiHaoMiao,
  GuoDuGaiYanShangXianHaoMiao,
  GuoDuJiuXuYingDouDiHaoMiao,
  GuoDuMoDianYanChiHaoMiao,
  GuoDuPuMoHaoMiao,
  GuoDuPuMoYaSuHaoMiao,
  guoDuZhuangTai,
  kaiShiLuYouYuQu,
  shangBaoJiuXu,
  zhongZhiYuQu,
  覆盖,
  就绪,
  取铺墨进度,
  取淡出进度,
  type YuJiaZaiPeiZhi,
} from '@/router/预取'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 假路由 = (名字: string): RouteLocationNormalized =>
  ({ name: 名字 }) as unknown as RouteLocationNormalized

beforeEach(() => {
  vi.useFakeTimers()
  chuFaCuoWuShangBao.mockClear()
  zhongZhiYuQu()
})

afterEach(() => {
  zhongZhiYuQu()
  vi.useRealTimers()
})

describe('过渡四步状态机：关闭 → 铺墨 → 已盖严 → 淡出 → 关闭', () => {
  it('常量集中在预取模块：铺墨 520、加速上限 150、盖严上限 600、淡出 320', () => {
    expect(GuoDuPuMoHaoMiao).toBe(520)
    expect(GuoDuPuMoYaSuHaoMiao).toBe(150)
    expect(GuoDuGaiYanShangXianHaoMiao).toBe(600)
    expect(GuoDuDanChuHaoMiao).toBe(320)
    expect(GuoDuGaiYanShangXianHaoMiao).toBeLessThanOrEqual(GuoDuJiuXuYingDouDiHaoMiao)
    expect(GuoDuPuMoYaSuHaoMiao).toBeLessThan(GuoDuPuMoHaoMiao)
  })

  it('铺墨阶段：进度 0→1 单调，盖严前不淡出、旧页仍在', async () => {
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    const 盖严 = 覆盖()
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    expect(取铺墨进度()).toBe(0)
    expect(取淡出进度()).toBeNull()
    let 上一 = 0
    for (let 步 = 1; 步 <= 20; 步 += 1) {
      await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao / 20)
      const 进 = 取铺墨进度()
      expect(进, `第 ${步} 步回退`).toBeGreaterThanOrEqual(上一)
      上一 = 进
      if (步 < 20) expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    }
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    expect(取铺墨进度()).toBe(1)
    await 盖严
  })

  it('墨未盖严就绪：剩余铺墨压到 ≤150ms，盖严后立即淡出', async () => {
    const 盖严 = 覆盖()
    await vi.advanceTimersByTimeAsync(100)
    const banBen = guoDuZhuangTai.value.banBen
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    const 就绪时刻 = Date.now()
    就绪(banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.puMoShiChang).toBeLessThanOrEqual(GuoDuPuMoYaSuHaoMiao)
    expect(guoDuZhuangTai.value.jiuXu).toBe(true)
    await vi.advanceTimersByTimeAsync(GuoDuPuMoYaSuHaoMiao)
    expect(guoDuZhuangTai.value.gaiYanQiDian - 就绪时刻).toBeLessThanOrEqual(GuoDuPuMoYaSuHaoMiao)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    await 盖严
  })

  it('盖严超 400ms 仍未就绪显示呼吸墨点，就绪当帧不熄灭，随墨层一起淡出到关闭', async () => {
    const 盖严 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    expect(guoDuZhuangTai.value.moDian).toBe(false)
    await vi.advanceTimersByTimeAsync(GuoDuMoDianYanChiHaoMiao - 1)
    expect(guoDuZhuangTai.value.moDian).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.moDian).toBe(true)
    await 盖严
    就绪(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.moDian, '就绪当帧墨点不许瞬消').toBe(true)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.moDian).toBe(false)
  })

  it('就绪早于墨点出现时不会补出墨点', async () => {
    const 盖严 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 盖严
    就绪(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(GuoDuMoDianYanChiHaoMiao + 50)
    expect(guoDuZhuangTai.value.moDian).toBe(false)
  })

  it('自盖严起 10 秒硬兜底：按了结上报并放行淡出', async () => {
    const 盖严 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 盖严
    await vi.advanceTimersByTimeAsync(GuoDuJiuXuYingDouDiHaoMiao - 1)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jiuXu).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(chuFaCuoWuShangBao).toHaveBeenCalled()
    expect(chuFaCuoWuShangBao.mock.calls[0][0]).toMatchObject({ fuJia: { laiYuan: 'guoDuJiuXu' } })
  })

  it('路由时序：盖严之后才跑预取，预取完成后才放行导航', async () => {
    const 记 = { 起点: Date.now(), 预取开始: 0, 预取结束: 0 }
    const peiZhi: YuJiaZaiPeiZhi = {
      renWu: [
        async () => {
          记.预取开始 = Date.now()
          await new Promise((jieJue) => setTimeout(jieJue, 200))
          记.预取结束 = Date.now()
        },
      ],
    }
    const 运行 = kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao - 1)
    expect(记.预取开始, '未盖严就提交了预取').toBe(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    await vi.advanceTimersByTimeAsync(0)
    expect(记.预取开始 - 记.起点).toBeGreaterThanOrEqual(GuoDuPuMoHaoMiao)
    await vi.advanceTimersByTimeAsync(200)
    await 运行
    expect(记.预取结束).toBeGreaterThan(记.预取开始)
    expect(guoDuZhuangTai.value.jieDuan, '没就绪不许淡出').toBe('yiGaiYan')
  })

  it('单任务失败按了结：上报错误但不卡住导航', async () => {
    const 运行 = kaiShiLuYouYuQu(
      { renWu: [() => Promise.reject(new Error('wangLuo'))] },
      假路由('tongZhi'),
    )
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 运行
    expect(chuFaCuoWuShangBao).toHaveBeenCalledTimes(1)
    expect(chuFaCuoWuShangBao.mock.calls[0][0]).toMatchObject({
      leiBie: 'chengNuo',
      fuJia: { laiYuan: 'luYouYuQu' },
    })
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
  })

  it('zhongZhiYuQu 收敛到关闭，旧批次的上报不再写回', async () => {
    const 盖严 = 覆盖()
    await vi.advanceTimersByTimeAsync(100)
    const 旧批 = guoDuZhuangTai.value.banBen
    zhongZhiYuQu()
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    await 盖严
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao + GuoDuJiuXuYingDouDiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    shangBaoJiuXu(旧批)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
  })

  it('淡出固定 320ms，收尾后自动回到关闭', async () => {
    const 盖严 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 盖严
    就绪(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuShiChang).toBe(GuoDuDanChuHaoMiao)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao - 1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })
})
