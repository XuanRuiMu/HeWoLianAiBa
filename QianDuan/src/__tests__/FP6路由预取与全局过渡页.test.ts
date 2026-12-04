import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import { fanYi, huoQuFanYi } from '@/config/翻译表'
import {
  GuoDuChaoShiHaoMiao,
  GuoDuChaoShiTuiChangHaoMiao,
  GuoDuRuChangZuiDuanHaoMiao,
  GuoDuTuiChangHaoMiao,
  GuoDuTuiChangShouWeiHaoMiao,
  JingSuHaoMiao,
  anJingHua,
  boFangYanShiGuoDu,
  cunYuQuJiaoJie,
  guoDuZhuangTai,
  jieShuGuoDu,
  jieXiGuoDuWenAn,
  kaiShiLuYouYuQu,
  quYuQuJiaoJie,
  记入场进度,
  取入场锚点,
  shangBaoJiuXu,
  tuiJinLuYouPiCi,
  zhongZhiYuQu,
  type YuJiaZaiPeiZhi,
} from '@/router/预取'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

function 假路由(名字: unknown): RouteLocationNormalized {
  return { name: 名字 } as unknown as RouteLocationNormalized
}

function 挂起<T>(): { chengNuo: Promise<T>; duiXian: (zhi: T) => void } {
  let duiXian!: (zhi: T) => void
  const chengNuo = new Promise<T>((jieJue) => {
    duiXian = jieJue
  })
  return { chengNuo, duiXian }
}

async function 推进到退场(上限步 = 400): Promise<void> {
  for (let 步 = 0; 步 < 上限步; 步++) {
    if (guoDuZhuangTai.value.jieDuan === 'tuiChang') return
    await vi.advanceTimersByTimeAsync(10)
  }
  throw new Error('退场没有在预期窗口内开始')
}

function 启动慢预取(wenAn = 'guoWangZhanJi'): {
  renWu: ReturnType<typeof 挂起<string>>
  yunXing: Promise<void>
} {
  const renWu = 挂起<string>()
  const peiZhi: YuJiaZaiPeiZhi = { wenAn, renWu: [() => renWu.chengNuo] }
  const yunXing = kaiShiLuYouYuQu(peiZhi, 假路由(wenAn))
  return { renWu, yunXing }
}

beforeEach(() => {
  vi.useFakeTimers()
  chuFaCuoWuShangBao.mockClear()
  zhongZhiYuQu()
})

afterEach(() => {
  zhongZhiYuQu()
  vi.useRealTimers()
})

describe('FP-6 路由预取竞速与「就绪上报驱动」过渡状态机', () => {
  it('导出常量：竞速 60ms、超时上报 8000ms、固定退场 420ms、入场兜底与收尾都是 120ms，入场不再有总时长', () => {
    expect(JingSuHaoMiao).toBe(60)
    expect(GuoDuChaoShiHaoMiao).toBe(8000)
    expect(GuoDuRuChangZuiDuanHaoMiao).toBe(620)
    expect(GuoDuTuiChangHaoMiao).toBe(420)
    expect(GuoDuChaoShiTuiChangHaoMiao).toBe(900)
    expect(GuoDuTuiChangShouWeiHaoMiao).toBe(120)
    expect(JingSuHaoMiao).toBeLessThan(GuoDuTuiChangShouWeiHaoMiao)
    expect(GuoDuTuiChangShouWeiHaoMiao).toBeLessThan(GuoDuTuiChangHaoMiao)
    expect(GuoDuChaoShiHaoMiao, '八秒超时必须晚于固定退场').toBeGreaterThan(GuoDuChaoShiTuiChangHaoMiao)
  })

  it('幂等命中：任务在竞速窗口内全部完成，状态保持 guanBi 且文案为空', async () => {
    const peiZhi: YuJiaZaiPeiZhi = {
      wenAn: 'guoWangZhanJi',
      renWu: [() => Promise.resolve('a'), () => Promise.resolve('b')],
    }
    await kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi'))
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.wenAn).toBe('')
    expect(guoDuZhuangTai.value.ruChangQiDian).toBe(0)
    expect(chuFaCuoWuShangBao).not.toHaveBeenCalled()
  })

  it('竞速临界：任务恰好在窗口内完成也不显示过渡', async () => {
    const peiZhi: YuJiaZaiPeiZhi = {
      wenAn: 'guoWangZhanJi',
      renWu: [() => new Promise((jieJue) => setTimeout(() => jieJue('man'), JingSuHaoMiao - 10))],
    }
    const yunXing = kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    await yunXing
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('竞速超时 → ruChang：banBen 递增、文案走翻译表、起点为当前时间、退场与就绪字段归零', async () => {
    const qianBanBen = guoDuZhuangTai.value.banBen
    const { renWu, yunXing } = 启动慢预取()
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')
    expect(guoDuZhuangTai.value.banBen).toBe(qianBanBen + 1)
    expect(guoDuZhuangTai.value.wenAn).toBe(huoQuFanYi('guoDuZaiRu', 'guoWangZhanJi'))
    expect(guoDuZhuangTai.value.ruChangQiDian, '落锚前 ruChangQiDian 必须为 0').toBe(0)
    expect(取入场锚点(), '未落锚时入场钟按阶段起点走').toBe(Date.now())
    expect(guoDuZhuangTai.value.tuiChangQiDian).toBe(0)
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(0)
    expect(guoDuZhuangTai.value.dongJieJinDu).toBe(0)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
    expect(guoDuZhuangTai.value.chaoShi).toBe(false)

    renWu.duiXian('wan')
    await yunXing
    zhongZhiYuQu()
  })

  it('任务全部完成但目标页未上报就绪 → 一直停在 ruChang，绝不进入退场', async () => {
    const { renWu, yunXing } = 启动慢预取()
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    await vi.advanceTimersByTimeAsync(600)
    renWu.duiXian('wan')
    await yunXing

    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')
    expect(guoDuZhuangTai.value.tuiChangQiDian).toBe(0)

    await vi.advanceTimersByTimeAsync(3000)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
    expect(guoDuZhuangTai.value.chaoShi).toBe(false)

    zhongZhiYuQu()
  })

  it('就绪早于入场兜底 → 退场等到入场兜底 120ms 才起，退场时长恒为固定节奏', async () => {
    const { renWu, yunXing } = 启动慢预取()
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    renWu.duiXian('wan')
    await yunXing

    const banBen = guoDuZhuangTai.value.banBen
    const 入场起点 = 取入场锚点()
    记入场进度(0.42)
    shangBaoJiuXu(banBen)
    expect(guoDuZhuangTai.value.jiuXu).toBe(true)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')

    const 距兜底 = 入场起点 + GuoDuTuiChangShouWeiHaoMiao - Date.now()
    await vi.advanceTimersByTimeAsync(Math.max(0, 距兜底 - 2))
    expect(guoDuZhuangTai.value.jieDuan, '就绪再早也不许早于入场兜底退场').toBe('ruChang')

    await 推进到退场()
    const 实退场 = guoDuZhuangTai.value.tuiChangQiDian - 入场起点
    expect(实退场).toBeGreaterThanOrEqual(GuoDuTuiChangShouWeiHaoMiao)
    expect(实退场, '延迟不得超过兜底 20ms').toBeLessThan(GuoDuTuiChangShouWeiHaoMiao + 20)
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(GuoDuTuiChangHaoMiao)
    expect(guoDuZhuangTai.value.dongJieJinDu, '冻结进度必须取落位那一刻的真实进度，不许再按墙钟折算').toBe(0.42)
  })

  it('就绪晚于入场兜底 → 立即退场，冻结进度封顶 1，退场时长仍为固定值', async () => {
    const { renWu, yunXing } = 启动慢预取()
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    await vi.advanceTimersByTimeAsync(600)
    renWu.duiXian('wan')
    await yunXing

    await vi.advanceTimersByTimeAsync(2000)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')

    记入场进度(0.999)
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('tuiChang')
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(GuoDuTuiChangHaoMiao)
    expect(guoDuZhuangTai.value.dongJieJinDu, '就绪前的真实进度封顶在 0.999，进 不许提前到 1').toBe(0.999)
    expect(guoDuZhuangTai.value.chaoShi).toBe(false)
  })

  it('过期的就绪上报与错版本的就绪上报都不被采纳', async () => {
    const { renWu, yunXing } = 启动慢预取()
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    const banBen = guoDuZhuangTai.value.banBen

    shangBaoJiuXu(banBen + 1)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)

    renWu.duiXian('wan')
    await yunXing
    zhongZhiYuQu()
    shangBaoJiuXu(banBen)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('八秒超时只上报不退场 → chaoShi 置位、阶段停在入场，就绪到达后走固定 420ms 退场', async () => {
    const peiZhi: YuJiaZaiPeiZhi = {
      wenAn: 'guoWangZhanJi',
      renWu: [() => new Promise(() => undefined)],
    }
    const yunXing = kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    await yunXing
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')
    expect(chuFaCuoWuShangBao).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(GuoDuChaoShiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan, '超时不许强退').toBe('ruChang')
    expect(guoDuZhuangTai.value.chaoShi).toBe(true)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
    expect(guoDuZhuangTai.value.tuiChangQiDian).toBe(0)
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(0)
    expect(chuFaCuoWuShangBao).toHaveBeenCalledTimes(1)
    expect(chuFaCuoWuShangBao.mock.calls[0][0]).toMatchObject({
      leiBie: 'ziYuan',
      fuJia: { laiYuan: 'guoDuJiuXu' },
    })

    await vi.advanceTimersByTimeAsync(GuoDuChaoShiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan, '超时之后仍然不许强退').toBe('ruChang')
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(0)
    expect(chuFaCuoWuShangBao).toHaveBeenCalledTimes(1)

    记入场进度(0.999)
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(3)
    expect(guoDuZhuangTai.value.jieDuan).toBe('tuiChang')
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(GuoDuTuiChangHaoMiao)
    expect(guoDuZhuangTai.value.dongJieJinDu, '超时后进同样封顶在 0.999').toBe(0.999)
    expect(guoDuZhuangTai.value.chaoShi).toBe(true)
  })

  it('zuJian 与任务一起并发等待：窗口结束仍未完成则停在 ruChang 等就绪', async () => {
    const zuJian = 挂起<unknown>()
    const peiZhi: YuJiaZaiPeiZhi = {
      wenAn: 'guoWangZhanJi',
      renWu: [() => Promise.resolve('shuJu')],
      zuJian: () => zuJian.chengNuo,
    }
    const yunXing = kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')

    zuJian.duiXian(undefined)
    await yunXing
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')

    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')
    const 距兜底 = 取入场锚点() + GuoDuTuiChangShouWeiHaoMiao - Date.now()
    await vi.advanceTimersByTimeAsync(Math.max(0, 距兜底 - 3))
    expect(guoDuZhuangTai.value.jieDuan, '就绪再早也不许早于入场兜底退场').toBe('ruChang')
    await vi.advanceTimersByTimeAsync(5)
    expect(guoDuZhuangTai.value.jieDuan).toBe('tuiChang')
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(GuoDuTuiChangHaoMiao)
  })

  it('任一任务失败不拦截导航，只上报错误并保持 guanBi', async () => {
    const peiZhi: YuJiaZaiPeiZhi = {
      wenAn: 'guoWangZhanJi',
      renWu: [() => Promise.reject(new Error('wangLuoDuanKai')), () => Promise.resolve('hao')],
    }
    await expect(kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi'))).resolves.toBeUndefined()
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(chuFaCuoWuShangBao).toHaveBeenCalledTimes(1)
    expect(chuFaCuoWuShangBao.mock.calls[0][0]).toMatchObject({
      leiBie: 'chengNuo',
      fuJia: { laiYuan: 'luYouYuQu' },
    })
  })

  it('等待期间批次推进后，旧过渡不再写回退场态、不残留', async () => {
    const { renWu, yunXing } = 启动慢预取()
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')

    tuiJinLuYouPiCi()
    const xin = kaiShiLuYouYuQu(
      { wenAn: 'tongZhi', renWu: [() => Promise.resolve('kuai')] },
      假路由('tongZhi'),
    )
    await xin
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')

    renWu.duiXian('wan')
    await vi.advanceTimersByTimeAsync(GuoDuChaoShiHaoMiao)
    await yunXing
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(0)
  })

  it('zhongZhiYuQu 立即把过渡收敛到 guanBi 并推进批次，旧任务后续完成也不再写回', async () => {
    const { renWu, yunXing } = 启动慢预取()
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')
    zhongZhiYuQu()
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.wenAn).toBe('')
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(0)
    renWu.duiXian('wan')
    await yunXing
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('jieShuGuoDu 仅按 banBen 精确关闭，错误版本号不会误关', async () => {
    const { renWu, yunXing } = 启动慢预取()
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    const banBen = guoDuZhuangTai.value.banBen
    jieShuGuoDu(banBen + 1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')
    jieShuGuoDu(banBen)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.wenAn).toBe('')
    tuiJinLuYouPiCi()
    renWu.duiXian('wan')
    await yunXing
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('退场后兜底定时器按 tuiChangShiChang + 120 毫秒关闭过渡，快进后回到 guanBi', async () => {
    const { renWu, yunXing } = 启动慢预取('tongZhi')
    await vi.advanceTimersByTimeAsync(JingSuHaoMiao)
    renWu.duiXian('wan')
    await yunXing
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')

    await 推进到退场()
    const shiChang = guoDuZhuangTai.value.tuiChangShiChang
    expect(shiChang).toBe(GuoDuTuiChangHaoMiao)

    const 剩到关闭 = guoDuZhuangTai.value.tuiChangQiDian + shiChang + GuoDuTuiChangShouWeiHaoMiao - Date.now()
    await vi.advanceTimersByTimeAsync(Math.max(0, 剩到关闭 - 2))
    expect(guoDuZhuangTai.value.jieDuan).toBe('tuiChang')
    await vi.advanceTimersByTimeAsync(3)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.wenAn).toBe('')
  })

  it('演示入口 boFangYanShiGuoDu：模拟就绪后按固定节奏退场并自动关闭', async () => {
    记入场进度(0.3)
    const banBen = boFangYanShiGuoDu(300)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')
    expect(guoDuZhuangTai.value.banBen).toBe(banBen)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)

    await vi.advanceTimersByTimeAsync(299)
    expect(guoDuZhuangTai.value.jiuXu).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jiuXu).toBe(true)
    expect(guoDuZhuangTai.value.jieDuan).toBe('ruChang')

    await vi.advanceTimersByTimeAsync(3)
    expect(guoDuZhuangTai.value.jieDuan).toBe('tuiChang')
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(GuoDuTuiChangHaoMiao)
    expect(guoDuZhuangTai.value.dongJieJinDu).toBe(0.3)

    await vi.advanceTimersByTimeAsync(GuoDuTuiChangHaoMiao + GuoDuTuiChangShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })
})

describe('FP-6 过渡文案与交接存取', () => {
  it('wenAn 解析：登记键出整句，未登记与非字符串回退默认语', () => {
    expect(jieXiGuoDuWenAn('guoWangZhanJi')).toBe(fanYi.guoDuZaiRu.guoWangZhanJi)
    expect(jieXiGuoDuWenAn('buCunZaiDeJian')).toBe(fanYi.guoDuZaiRu.moRen)
    expect(jieXiGuoDuWenAn(undefined)).toBe(fanYi.guoDuZaiRu.moRen)
    expect(jieXiGuoDuWenAn(42)).toBe(fanYi.guoDuZaiRu.moRen)
    expect(fanYi.guoDuZaiRu.moRen.endsWith('……')).toBe(true)
  })

  it('交接一次写入一次读取，二次读取为空', () => {
    tuiJinLuYouPiCi()
    cunYuQuJiaoJie('guoWangZhanJi', Promise.resolve([1, 2]))
    const yi = quYuQuJiaoJie<Promise<number[]>>('guoWangZhanJi')
    expect(yi).not.toBeNull()
    expect(quYuQuJiaoJie('guoWangZhanJi')).toBeNull()
  })

  it('批次推进后旧交接作废，页面自行兜底取数', async () => {
    tuiJinLuYouPiCi()
    cunYuQuJiaoJie('guoWangZhanJi', Promise.resolve('jiu'))
    tuiJinLuYouPiCi()
    expect(quYuQuJiaoJie('guoWangZhanJi')).toBeNull()
  })

  it('非法键名不写入也不读出', () => {
    tuiJinLuYouPiCi()
    cunYuQuJiaoJie(undefined, Promise.resolve('x'))
    cunYuQuJiaoJie('', Promise.resolve('x'))
    expect(quYuQuJiaoJie(undefined)).toBeNull()
    expect(quYuQuJiaoJie('')).toBeNull()
  })

  it('anJingHua 原样返回承诺且为拒绝挂上静默分支', async () => {
    const yuan = Promise.reject(new Error('yuQuShiBai'))
    const bao = anJingHua(yuan)
    expect(bao).toBe(yuan)
    await expect(bao).rejects.toThrow('yuQuShiBai')
  })

  it('zhongZhiYuQu 清空交接缓存并把过渡状态收敛到关闭态', () => {
    tuiJinLuYouPiCi()
    cunYuQuJiaoJie('guoWangZhanJi', Promise.resolve('x'))
    guoDuZhuangTai.value = { ...guoDuZhuangTai.value, jieDuan: 'ruChang' as const, wenAn: 'x' }
    zhongZhiYuQu()
    expect(quYuQuJiaoJie('guoWangZhanJi')).toBeNull()
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.wenAn).toBe('')
    expect(guoDuZhuangTai.value.tuiChangShiChang).toBe(0)
  })
})

describe('FP-6 过渡组件接入（源码级·不锁死结构）', () => {
  it('组件存在并消费预取状态机的新字段，过渡由运行时状态驱动', () => {
    const 源 = 读源('components/页面过渡载入.vue')
    expect(源.length).toBeGreaterThan(0)
    expect(源).toContain("from '@/router/预取'")
    for (const ziDuan of ['jieDuan', 'ruChangQiDian', 'tuiChangShiChang', 'dongJieJinDu']) {
      expect(源, `组件未消费状态机字段 ${ziDuan}`).toContain(ziDuan)
    }
  })

  it('组件不再引用离线手绘资产、也不把过渡时长写死为裸毫秒值', () => {
    const 源 = 读源('components/页面过渡载入.vue')
    expect(源).not.toMatch(/from '@\/assets\//)
    expect(源).not.toMatch(/\b[1-9]\d{2,3}ms\b/)
  })
})

describe('FP-6 过渡视频遮罩的时间线映射（Y8）', () => {
  it('节奏对象只留两种固定时长，入场不再有总时长（就绪驱动）', async () => {
    const { 节奏 } = await import('@/components/页面过渡/过渡渲染')
    expect(节奏.入场最短停留).toBe(GuoDuTuiChangShouWeiHaoMiao)
    expect(节奏.退场总时长).toBe(GuoDuTuiChangHaoMiao)
    expect(节奏).not.toHaveProperty('入场总时长')
    expect(节奏.入场最短停留).toBeLessThan(节奏.退场总时长)
    const 预取 = 读源('router/预取.ts')
    expect(预取, '入场总时长 必须删干净').not.toContain('GuoDuRuChangHaoMiao')
    expect(预取).toContain('export function 记入场进度')
    expect(预取).toContain('取入场进度快照()')
  })

  it('覆盖段取视频前 55%，3.85 秒素材的覆盖段正好落在 2.12 秒', async () => {
    const { 取覆盖秒 } = await import('@/components/页面过渡/过渡渲染')
    expect(取覆盖秒(3.85)).toBeCloseTo(2.1175, 4)
    expect(取覆盖秒(10)).toBeCloseTo(5.5, 6)
    expect(取覆盖秒(0)).toBe(0)
  })

  it('遮罩按亮度取反：纯黑涂实墨、纯白全透明、软过渡单调', async () => {
    const { 取遮罩 } = await import('@/components/页面过渡/过渡渲染')
    expect(取遮罩(0, 0), '纯黑帧必须涂实墨').toBe(1)
    expect(取遮罩(1, 0), '纯白帧必须完全透明').toBe(0)
    expect(取遮罩(0.04, 0), '亮度低于下限一律实墨').toBe(1)
    expect(取遮罩(0.9, 0), '亮度高于上限一律透明').toBe(0)
    expect(取遮罩(0.1, 0), '软过渡中点正好半墨').toBeCloseTo(0.5, 5)
    let 上一 = 1
    for (let 亮 = 0; 亮 <= 1.0001; 亮 += 0.02) {
      const 罩 = 取遮罩(亮, 0)
      expect(罩, `亮度 ${亮.toFixed(2)} 处遮罩回升`).toBeLessThanOrEqual(上一 + 1e-9)
      上一 = 罩
    }
    expect(取遮罩(0.02, 1), '入场收尾补齐必须把画面压到全屏实墨').toBe(1)
    expect(取遮罩(0.5, 1)).toBe(1)
  })

  it('采样区按 cover 裁剪，任意屏幕比例都不越界、不变形', async () => {
    const { 取采样区 } = await import('@/components/页面过渡/过渡渲染')
    const 尺寸 = [
      [1440, 900],
      [390, 844],
      [2560, 900],
    ]
    for (const [宽, 高] of 尺寸) {
      const [左, 顶, 右, 底] = 取采样区(宽, 高, 1728, 1116)
      expect(左).toBeGreaterThanOrEqual(0)
      expect(顶).toBeGreaterThanOrEqual(0)
      expect(右).toBeLessThanOrEqual(1)
      expect(底).toBeLessThanOrEqual(1)
      const 取样宽高比 = ((右 - 左) * 1728) / ((底 - 顶) * 1116)
      expect(取样宽高比, `${宽}×${高} 取样区比例必须与屏幕一致，否则笔刷被拉扁`).toBeCloseTo(
        宽 / 高,
        3,
      )
    }
    expect(取采样区(390, 844, 1728, 1116)[0], '竖屏必须左右裁掉画面').toBeGreaterThan(0)
    expect(取采样区(1440, 900, 1728, 1116)[1], '横屏必须上下裁掉画面').toBeGreaterThan(0)
  })

  it('视频没就绪时的回退遮罩按进度单调铺满，点了不会没反应', async () => {
    const { 取回退罩 } = await import('@/components/页面过渡/过渡渲染')
    expect(取回退罩(0)).toBe(0)
    expect(取回退罩(1)).toBe(1)
    expect(取回退罩(0.45)).toBeCloseTo(0.5, 1)
    let 上一 = -1
    for (let 步 = 0; 步 <= 20; 步 += 1) {
      const 罩 = 取回退罩(步 / 20)
      expect(罩).toBeGreaterThanOrEqual(上一)
      上一 = 罩
    }
  })
})

describe('FP-6 覆盖曲线按屏幕比例插值', () => {
  it('每一档覆盖曲线的时刻严格递增，端点固定', async () => {
    const { 覆盖曲线, 取覆盖时刻, 取播放速率 } = await import('@/components/页面过渡/过渡渲染')
    expect(覆盖曲线.length).toBeGreaterThanOrEqual(3)
    for (const 档 of 覆盖曲线) {
      expect(档.时刻[0]).toBe(0)
      expect(档.时刻[档.时刻.length - 1]).toBeGreaterThan(1.2)
      for (let 序 = 1; 序 < 档.时刻.length; 序 += 1) {
        expect(档.时刻[序], `${档.比例} 档第 ${序} 个时刻没有递增`).toBeGreaterThan(
          档.时刻[序 - 1],
        )
      }
      expect(取覆盖时刻(0, 档.时刻)).toBe(0)
      expect(取覆盖时刻(1, 档.时刻)).toBe(档.时刻[档.时刻.length - 1])
      expect(取播放速率(0.5, 档.时刻)).toBeGreaterThan(0.2)
    }
  })

  it('竖屏裁掉两侧只留中间窄条，75% 覆盖比横屏更早到，但不早太多', async () => {
    const { 取覆盖表, 取覆盖时刻 } = await import('@/components/页面过渡/过渡渲染')
    const 竖 = 取覆盖表(0.46)
    const 横 = 取覆盖表(1.6)
    const 差 = 取覆盖时刻(0.75, 横) - 取覆盖时刻(0.75, 竖)
    expect(差, '竖屏与横屏的覆盖时刻必须有区别，否则说明比例没参与插值').toBeGreaterThan(0.1)
    expect(差).toBeLessThan(0.4)
    expect(取覆盖表(0.1).length).toBe(竖.length)
    expect(取覆盖表(9).length).toBe(横.length)
  })
})

describe('FP-05 过渡渲染源码契约（源码级·锁定不回归）', () => {
  it('遮罩来自笔刷视频，三条墨带的矢量几何已全部下线', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源).toContain('过渡/笔刷.mp4')
    expect(源).toContain('smoothstep(0.05, 0.15, l)')
    expect(() => 读源('components/页面过渡/墨带几何.ts')).toThrow()
    expect(源).not.toContain('建全部')
    expect(源).not.toMatch(/https?:\/\//)
  })

  it('退场是整屏整体淡出：只乘一个整屏透明度，不再播视频的退开段', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源).toContain('1 - 夹(退场进度)')
    expect(源).toContain('gl_FragColor')
    expect(源).toContain('uFade')
    expect(源).not.toContain('烧穿')
    expect(() => 读源('components/页面过渡/烧穿着色器.ts')).toThrow()
  })

  it('不逐帧 seek：改 currentTime 只收敛在一处，且只在漂移超容差时触发', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    const 设时处 = 源.match(/视频\.currentTime =/g) ?? []
    expect(设时处.length, '改 currentTime 的地方必须只有一个').toBe(1)
    expect(源).toContain('差α > 容差上限α')
    expect(源).toContain('视频.playbackRate')
  })

  it('WebGL 不可用退回 2D 逐像素采样，视频没就绪时按进度回退，绝不白屏', () => {
    const 源 = 读源('components/页面过渡/过渡渲染.ts')
    expect(源).toContain("getContext('2d')")
    expect(源).toContain('getImageData')
    expect(源).toContain('取回退罩')
  })

  it('过渡容器保持透明铺底、指针与层级沿用主题变量，不被铺底遮挡', () => {
    const 源 = 读源('components/页面过渡载入.vue')
    expect(源).toContain('background: transparent')
    expect(源).toContain('pointer-events: auto')
    expect(源).toContain('z-index: var(--ceng-guodu)')
    expect(源).toContain('pointer-events: none')
  })
})

describe('FP-6 路由接入契约', () => {
  it('七个目标路由声明 yuJiaZai，wenAn 均为登记键，zuJian 与组件共用同一惰性导入', () => {
    const yuan = 读源('router/路由表.ts')
    const duiZhao: Array<[string, string]> = [
      ['guoWangZhanJi', 'jiaZaiGuoWangZhanJi'],
      ['tiaoZhanPaiHangBang', 'jiaZaiTiaoZhanPaiHangBang'],
      ['haoYouLieBiao', 'jiaZaiHaoYouLieBiao'],
      ['tongZhi', 'jiaZaiTongZhiYe'],
      ['zhangHaoAnQuan', 'jiaZaiZhangHaoAnQuan'],
      ['junShiJiLuXiangQing', 'jiaZaiJunShiJiLu'],
      ['tiaoZhanZhuYe', 'jiaZaiTiaoZhanZhuYe'],
    ]
    for (const [ming, zuJianMing] of duiZhao) {
      expect(yuan).toContain(`name: '${ming}'`)
      expect(yuan).toContain(`wenAn: '${ming}'`)
      expect(yuan).toContain(`component: ${zuJianMing}`)
      expect(yuan).toContain(`zuJian: ${zuJianMing}`)
      expect(ming in fanYi.guoDuZaiRu).toBe(true)
    }
  })

  it('交接消费页的 LuYouMing 与路由名一一对应', () => {
    const duiZhao: Array<[string, string]> = [
      ['views/账号与安全.vue', 'zhangHaoAnQuan'],
      ['views/军师记录详情.vue', 'junShiJiLuXiangQing'],
      ['views/挑战主页.vue', 'tiaoZhanZhuYe'],
    ]
    for (const [wen, ming] of duiZhao) {
      expect(读源(wen)).toContain(`const LuYouMing = '${ming}'`)
    }
  })

  it('挑战两页榜单都走共享预加载缓存，路由预取一次登记全部组别', () => {
    const yuan = 读源('router/路由表.ts')
    const zhu = yuan.split("name: 'tiaoZhanZhuYe'")[1]?.split("path: '")[0] ?? ''
    const bang = yuan.split("name: 'tiaoZhanPaiHangBang'")[1]?.split("path: '")[0] ?? ''
    expect(zhu).toContain('use挑战榜单().yuQuQuanBu()')
    expect(bang).toContain('use挑战榜单().yuQuQuanBu()')
    expect(bang).not.toContain("huoQuPaiHangBang('nan_nv')")
    expect(bang).toContain("wenAn: 'tiaoZhanPaiHangBang'")
    expect(bang).toContain('zuJian: jiaZaiTiaoZhanPaiHangBang')
    const 榜单源 = 读源('views/挑战积分榜.vue')
    expect(榜单源).toContain("from '@/composables/use挑战榜单'")
    expect(榜单源).toContain('bangDanHuanCun.value.get(')
    expect(榜单源).not.toContain('huoQuPaiHangBang')
    expect(榜单源).not.toContain('quYuQuJiaoJie')
    const 主页源 = 读源('views/挑战主页.vue')
    expect(主页源).toContain('bangDanHuanCun.value.get(')
    expect(主页源).not.toContain('huoQuPaiHangBang')
  })

  it('守卫在令牌校验通过后才执行预取，无令牌只重定向不预取，冷启动首跳不预取', () => {
    const yuan = 读源('router/路由表.ts')
    expect(yuan).toMatch(/tuiJinLuYouPiCi\(\)/)
    expect(yuan).toMatch(
      /if \(to\.meta\.xuYaoDengLu && !youLingPai\)[\s\S]*?return \{ name: 'dengLu', replace: true \}/,
    )
    expect(yuan).toMatch(
      /if \(yuJiaZai && youLingPai && _from\.matched\.length > 0\)[\s\S]*?await kaiShiLuYouYuQu\(yuJiaZai, to\)/,
    )
  })

  it('路由表不静态导入任何 api 或 store，避免 api/请求 与 路由表 成环', () => {
    const yuan = 读源('router/路由表.ts')
    expect(yuan).not.toMatch(/from '@\/api\//)
    expect(yuan).not.toMatch(/from '@\/stores\//)
    expect(yuan).not.toMatch(/from '@\/composables\//)
  })

  it('趣味载入页、载入聊天、添加微信与好友聊天路由不在预取名单', () => {
    const yuan = 读源('router/路由表.ts')
    for (const ming of [
      'zaiRuLiaoTian',
      'liaoTian',
      'tianJiaWeiXin',
      'haoYouLiaoTian',
      'dengLu',
      'wangJiMiMa',
      'ziLiaoSheZhi',
      'qiPaoSheZhi',
      'shengYin',
      'zhuJieMian',
    ]) {
      const duan = yuan.split(`name: '${ming}'`)[1]?.split("name: '")[0] ?? ''
      expect(duan).not.toContain('yuJiaZai')
    }
  })
})
