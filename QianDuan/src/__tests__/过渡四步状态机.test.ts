import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { RouteLocationNormalized } from 'vue-router'
import {
  GuoDuDanChuHaoMiao,
  GuoDuDanChuShouWeiHaoMiao,
  GuoDuHuXiZhouQiHaoMiao,
  GuoDuJiuXuYingDouDiHaoMiao,
  GuoDuPuMoHaoMiao,
  GuoDuTuPianShangXianHaoMiao,
  GuoDuYuQuShangXianHaoMiao,
  GuoDuZiTiShangXianHaoMiao,
  guoDuZhuangTai,
  kaiShiLuYouYuQu,
  shangBaoJiuXu,
  zhongZhiYuQu,
  覆盖,
  就绪,
  取呼吸相位,
  取铺墨进度,
  取淡出进度,
  type YuJiaZaiPeiZhi,
} from '@/router/预取'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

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

describe('过渡状态机：关闭 → 铺墨 → 呼吸渐变 → 淡出 → 关闭', () => {
  it('常量集中在预取模块：铺墨 520、淡出 320、呼吸周期 6000、就绪硬兜底 10000；旧常量已删', () => {
    expect(GuoDuPuMoHaoMiao).toBe(520)
    expect(GuoDuDanChuHaoMiao).toBe(320)
    expect(GuoDuHuXiZhouQiHaoMiao).toBe(6000)
    expect(GuoDuJiuXuYingDouDiHaoMiao).toBe(10000)
    expect(GuoDuZiTiShangXianHaoMiao).toBe(400)
    expect(GuoDuTuPianShangXianHaoMiao).toBe(600)
    expect(GuoDuYuQuShangXianHaoMiao).toBe(2500)
    expect(GuoDuDanChuHaoMiao).toBeLessThan(GuoDuPuMoHaoMiao)
    expect(GuoDuPuMoHaoMiao).toBeLessThan(GuoDuHuXiZhouQiHaoMiao)
    const 预取 = 读源('router/预取.ts')
    expect(预取).not.toContain('GuoDuPuMoYaSuHaoMiao')
    expect(预取).not.toContain('GuoDuGaiYanShangXianHaoMiao')
    expect(预取).not.toContain('GuoDuMoDian')
  })

  it('铺墨阶段：进度 0→1 单调，未就绪不淡出、旧页仍在；520ms 播完进入呼吸', async () => {
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    const 批次 = 覆盖()
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    expect(取铺墨进度()).toBe(0)
    expect(取淡出进度()).toBeNull()
    expect(取呼吸相位()).toBe(-1)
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
    expect(取呼吸相位()).toBeGreaterThanOrEqual(0)
    await 批次
  })

  it('墨未播完就绪（100ms）：立刻冻结当前进度并淡出，不压缩铺墨也不盖满', async () => {
    const 批次 = 覆盖()
    await vi.advanceTimersByTimeAsync(100)
    const banBen = guoDuZhuangTai.value.banBen
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    const 就绪时刻 = Date.now()
    const 冻结进度 = 取铺墨进度()
    expect(冻结进度).toBeCloseTo(100 / GuoDuPuMoHaoMiao, 3)
    就绪(banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.jiuXu).toBe(true)
    expect(guoDuZhuangTai.value.danChuQiDian - 就绪时刻).toBeLessThanOrEqual(1)
    expect(guoDuZhuangTai.value.danChuJinDu).toBeCloseTo(冻结进度, 4)
    expect(取铺墨进度()).toBeCloseTo(冻结进度, 4)
    expect(取呼吸相位()).toBe(-1)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    await 批次
  })

  it('墨播完仍未就绪：进入呼吸并按 6 秒循环相位；就绪当帧冻结相位并淡出到关闭', async () => {
    const 批次 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    expect(取呼吸相位()).toBeCloseTo(0, 3)
    await vi.advanceTimersByTimeAsync(GuoDuHuXiZhouQiHaoMiao / 4)
    expect(取呼吸相位()).toBeCloseTo(0.25, 3)
    await vi.advanceTimersByTimeAsync(GuoDuHuXiZhouQiHaoMiao * 0.75)
    expect(取呼吸相位(), '满一周期回到起点').toBeCloseTo(0, 3)
    await vi.advanceTimersByTimeAsync(1000)
    const 冻结相位 = 取呼吸相位()
    expect(冻结相位).toBeCloseTo(1000 / GuoDuHuXiZhouQiHaoMiao, 3)
    就绪(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuJinDu).toBe(1)
    expect(取呼吸相位(), '就绪当帧冻结呼吸相位').toBeCloseTo(冻结相位, 5)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(取呼吸相位()).toBe(-1)
    await 批次
  })

  it('自进入呼吸起 10 秒硬兜底：按了结上报并放行淡出', async () => {
    const 批次 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    await vi.advanceTimersByTimeAsync(GuoDuJiuXuYingDouDiHaoMiao - 1)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jiuXu).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(chuFaCuoWuShangBao).toHaveBeenCalled()
    expect(chuFaCuoWuShangBao.mock.calls[0][0]).toMatchObject({ fuJia: { laiYuan: 'guoDuJiuXu' } })
    await 批次
  })

  it('路由时序：点击当帧铺墨并放行导航，预取只做预热不阻塞；预取完成不推动淡出，就绪后淡出', async () => {
    const 记 = { 起点: Date.now(), 预取开始: -1, 预取结束: 0, 已放行: false }
    const peiZhi: YuJiaZaiPeiZhi = {
      renWu: [
        async () => {
          记.预取开始 = Date.now()
          await new Promise((jieJue) => setTimeout(jieJue, 200))
          记.预取结束 = Date.now()
        },
      ],
    }
    const 运行 = kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi')).then(() => {
      记.已放行 = true
    })
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(0)
    expect(记.预取开始, '预取必须在点击当帧启动，不等盖严').toBe(记.起点)
    expect(记.已放行, '点击当帧即放行导航，预取只做预热').toBe(true)
    expect(记.预取结束, '放行后预取仍在后台预热').toBe(0)
    await vi.advanceTimersByTimeAsync(200)
    await 运行
    expect(记.预取结束).toBeGreaterThan(记.预取开始)
    expect(记.预取结束 - 记.起点, '预取不受放行影响，仍在 200ms 完成').toBe(200)
    expect(guoDuZhuangTai.value.jieDuan, '没就绪不许淡出').toBe('puMo')
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao - 200)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
  })

  it('预取挂死不阻塞放行与就绪淡出：100ms 就绪即冻结半截墨迹淡出，淡出收尾清掉预取超时', async () => {
    let 挂死!: (zhi: unknown) => void
    const 任务 = new Promise((jieJue) => {
      挂死 = jieJue
    })
    let 已放行 = false
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => 任务] }, 假路由('guoWangZhanJi')).then(() => {
      已放行 = true
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(已放行, '预取挂死不许卡住导航放行').toBe(true)
    const banBen = guoDuZhuangTai.value.banBen
    await vi.advanceTimersByTimeAsync(100)
    shangBaoJiuXu(banBen)
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuJinDu).toBeCloseTo(100 / GuoDuPuMoHaoMiao, 2)
    expect(取呼吸相位()).toBe(-1)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    await vi.advanceTimersByTimeAsync(GuoDuYuQuShangXianHaoMiao)
    expect(chuFaCuoWuShangBao, '淡出收尾已清掉预取超时定时器').not.toHaveBeenCalled()
    挂死('wan')
    await 运行
  })

  it('预取超时 2.5s 上报错误但不触发淡出；新批次开启后旧批预取超时被清掉', async () => {
    let 挂死!: (zhi: unknown) => void
    const 任务 = new Promise((jieJue) => {
      挂死 = jieJue
    })
    await kaiShiLuYouYuQu({ renWu: [() => 任务] }, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(GuoDuYuQuShangXianHaoMiao - 1)
    expect(chuFaCuoWuShangBao).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(chuFaCuoWuShangBao).toHaveBeenCalledTimes(1)
    expect(chuFaCuoWuShangBao.mock.calls[0][0]).toMatchObject({
      leiBie: 'ziYuan',
      fuJia: { laiYuan: 'luYouYuQu' },
    })
    expect(guoDuZhuangTai.value.jieDuan, '预取超时只上报，不推动淡出').toBe('yiGaiYan')
    挂死('wan')

    let 旧挂!: (zhi: unknown) => void
    const 旧任务 = new Promise((jieJue) => {
      旧挂 = jieJue
    })
    chuFaCuoWuShangBao.mockClear()
    await kaiShiLuYouYuQu({ renWu: [() => 旧任务] }, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(100)
    await kaiShiLuYouYuQu({ renWu: [() => Promise.resolve('kuai')] }, 假路由('tongZhi'))
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    const 新批 = guoDuZhuangTai.value.banBen
    await vi.advanceTimersByTimeAsync(GuoDuYuQuShangXianHaoMiao + 100)
    expect(chuFaCuoWuShangBao, '旧批超时定时器已随新批清掉').not.toHaveBeenCalled()
    expect(guoDuZhuangTai.value.banBen).toBe(新批)
    旧挂('wan')
  })

  it('单任务失败按了结：上报错误但不卡住导航', async () => {
    const 运行 = kaiShiLuYouYuQu(
      { renWu: [() => Promise.reject(new Error('wangLuo'))] },
      假路由('tongZhi'),
    )
    await vi.advanceTimersByTimeAsync(0)
    await 运行
    expect(chuFaCuoWuShangBao).toHaveBeenCalledTimes(1)
    expect(chuFaCuoWuShangBao.mock.calls[0][0]).toMatchObject({
      leiBie: 'chengNuo',
      fuJia: { laiYuan: 'luYouYuQu' },
    })
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
  })

  it('zhongZhiYuQu 收敛到关闭，旧批次的上报不再写回', async () => {
    const 批次 = 覆盖()
    await vi.advanceTimersByTimeAsync(100)
    const 旧批 = guoDuZhuangTai.value.banBen
    zhongZhiYuQu()
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    await 批次
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao + GuoDuJiuXuYingDouDiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    shangBaoJiuXu(旧批)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
  })

  it('淡出固定 320ms，收尾后自动回到关闭', async () => {
    const 批次 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 批次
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
