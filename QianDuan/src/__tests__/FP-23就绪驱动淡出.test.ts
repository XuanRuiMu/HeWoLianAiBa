import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  GuoDuDanChuHaoMiao,
  GuoDuDanChuShouWeiHaoMiao,
  GuoDuPuMoHaoMiao,
  guoDuZhuangTai,
  shangBaoJiuXu,
  zhongZhiYuQu,
  取呼吸相位,
  取淡出进度,
  取铺墨进度,
  覆盖,
} from '@/router/预取'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

beforeEach(() => {
  vi.useFakeTimers()
  chuFaCuoWuShangBao.mockClear()
  zhongZhiYuQu()
})

afterEach(() => {
  zhongZhiYuQu()
  vi.useRealTimers()
})

describe('FP-23 就绪驱动淡出：淡出起点就是就绪到达', () => {
  it.each([600, 1200, 3000, 8000])(
    '就绪 %ims 才到（墨已播完进入呼吸）：就绪当帧冻结呼吸并进入淡出，无任何额外停留',
    async (就绪毫秒) => {
      const 批次 = 覆盖()
      const banBen = guoDuZhuangTai.value.banBen
      await vi.advanceTimersByTimeAsync(就绪毫秒)
      expect(guoDuZhuangTai.value.jieDuan, '墨已播完必须停在呼吸阶段').toBe('yiGaiYan')
      expect(guoDuZhuangTai.value.danChuQiDian, '没就绪不许提前淡出').toBe(0)
      const 冻结相位 = 取呼吸相位()
      shangBaoJiuXu(banBen)
      const 就绪时刻 = Date.now()
      await vi.advanceTimersByTimeAsync(1)
      await 批次
      expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
      expect(
        guoDuZhuangTai.value.danChuQiDian - 就绪时刻,
        '淡出起点与就绪到达之间不许有停留',
      ).toBeLessThanOrEqual(1)
      expect(guoDuZhuangTai.value.danChuShiChang).toBe(GuoDuDanChuHaoMiao)
      expect(取呼吸相位(), '淡出期间呼吸相位必须冻结').toBeCloseTo(冻结相位, 5)
      await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
      expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    },
  )

  it.each([0, 120, 300, 500])(
    '就绪 %ims 极早就到（墨未播完）：立刻冻结当前进度并淡出，不压缩铺墨也不盖满',
    async (就绪毫秒) => {
      const 批次 = 覆盖()
      const banBen = guoDuZhuangTai.value.banBen
      await vi.advanceTimersByTimeAsync(就绪毫秒)
      expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
      const 就绪时刻 = Date.now()
      const 冻结进度 = 取铺墨进度()
      shangBaoJiuXu(banBen)
      await vi.advanceTimersByTimeAsync(1)
      await 批次
      expect(guoDuZhuangTai.value.jieDuan, '就绪当帧必须切淡出').toBe('danChu')
      expect(guoDuZhuangTai.value.danChuQiDian - 就绪时刻).toBeLessThanOrEqual(1)
      expect(guoDuZhuangTai.value.danChuJinDu).toBeCloseTo(冻结进度, 4)
      expect(guoDuZhuangTai.value.danChuJinDu, '未播完的墨迹必须停在 1 之前').toBeLessThan(1)
      expect(取铺墨进度(), '淡出期间墨迹进度必须冻结').toBeCloseTo(冻结进度, 4)
      expect(取呼吸相位(), '半截墨迹淡出不进入呼吸').toBe(-1)
      expect(guoDuZhuangTai.value.danChuShiChang).toBe(GuoDuDanChuHaoMiao)
      await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
      expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    },
  )

  it('铺墨期间进度单调不减、淡出恒为空；铺墨 520ms 播完那一刻进入呼吸且铺墨进度为 1', async () => {
    const 批次 = 覆盖()
    let 上一 = 0
    for (let 步 = 1; 步 <= 16; 步 += 1) {
      await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao / 16)
      const 进 = 取铺墨进度()
      expect(进, `第 ${步} 步进度回退`).toBeGreaterThanOrEqual(上一)
      expect(取淡出进度()).toBeNull()
      上一 = 进
    }
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    expect(取铺墨进度()).toBe(1)
    expect(取呼吸相位(), '进入呼吸后相位从 0 开始').toBeGreaterThanOrEqual(0)
    expect(取淡出进度(), '未就绪期间淡出尚未开始').toBeNull()
    await 批次
  })

  it('淡出进度线性走满 320ms：半程约 0.5，收尾归 1 后关闭', async () => {
    const 批次 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 批次
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao / 2)
    expect(取淡出进度()).toBeGreaterThan(0.45)
    expect(取淡出进度()).toBeLessThan(0.55)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao / 2 + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('结构：等待顺序必须是 放行 → 就绪 → 淡出，写在一处；预取不再等盖严', () => {
    const 预取 = 读源('router/预取.ts')
    const 段 = 预取.split('async function 等待就绪并淡出(')[1]?.split('\n}')[0] ?? ''
    expect(段, '等待就绪并淡出 没找到').not.toBe('')
    expect(段.indexOf('等待放行(')).toBeGreaterThan(-1)
    expect(段.indexOf('等待就绪(')).toBeGreaterThan(段.indexOf('等待放行('))
    expect(段.indexOf('进入淡出(')).toBeGreaterThan(段.indexOf('等待就绪('))
    expect(预取, '旧的等待盖严必须删干净').not.toContain('等待盖严')
    expect(预取, '旧的压缩铺墨必须删干净').not.toContain('压缩铺墨')
    const 内核 = 预取.split('export async function kaiShiLuYouYuQu(')[1]?.split('export async function 覆盖(')[0] ?? ''
    expect(内核.length).toBeGreaterThan(0)
    expect(内核.indexOf('发起任务')).toBeGreaterThan(-1)
    expect(内核).not.toContain('等待盖严')
    expect(预取, '旧的最短停留常量必须删干净').not.toContain('GuoDuRuChangZuiDuanHaoMiao')
    expect(预取, '旧的退场尾常量必须删干净').not.toContain('GuoDuTuiChangShouWeiHaoMiao')
    expect(预取, '旧的入场总时长必须删干净').not.toContain('GuoDuRuChangHaoMiao')
  })

  it('白色单点已删除：模板、样式、预取状态里都没有 guodu-modian / moDian', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 预取 = 读源('router/预取.ts')
    expect(载入).not.toContain('guodu-modian')
    expect(载入).not.toContain('moDian')
    expect(预取).not.toContain('moDian')
    expect(预取).not.toContain('GuoDuMoDian')
    expect(载入).toContain('guodu-danchu')
  })

  it('淡出交给容器透明度过渡：过渡声明在 guodu-danchu 上，主线程卡顿时也按 320ms 走完，不靠逐帧改墨的 alpha', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    const 淡出块 = /\.guodu-danchu \{([^}]*)\}/.exec(载入)?.[1] ?? ''
    expect(淡出块, '淡出类必须声明 opacity 过渡').toMatch(
      /transition:\s*opacity var\(--guodu-danchu\) linear/,
    )
    expect(载入, '过渡时长必须取自预取常量').toContain('GuoDuDanChuHaoMiao')
    expect(载入).toContain('--guodu-danchu')
    expect(载入, '淡出阶段由状态机阶段推导').toContain("'danChu'")
    expect(载入, '不再逐帧把淡出进度喂给渲染器').not.toContain('取淡出进度(')
    expect(载入, '淡出期间墨层由容器冻结').toContain("当.jieDuan === 'danChu'")
    expect(渲染, '渲染器不再承担淡出透明度').not.toContain('淡值')
  })

  it('渲染器跨批次保活：关闭态只停帧循环，不销毁视频，第二次过渡不再等元数据', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 监听段 = 载入.split('watch(\n  状,')[1]?.split('onMounted(')[0] ?? ''
    expect(监听段, 'watch 段没找到').not.toBe('')
    expect(监听段, '关闭态不许释放渲染器').not.toContain('释放渲染()')
    expect(监听段).toContain('停环()')
    expect(载入.split('onBeforeUnmount(')[1] ?? '', '卸载时才释放').toContain('释放渲染()')
  })

  it('铺墨只播到素材盖满点：速率按盖满点算，播到盖满点必须停住，绝不进入退墨段', async () => {
    const { 取盖满秒, 取铺墨速率, 素材盖满占比 } = await import('@/components/页面过渡/过渡渲染')
    expect(素材盖满占比).toBeGreaterThanOrEqual(0.52)
    expect(素材盖满占比).toBeLessThanOrEqual(0.57)
    expect(取盖满秒(3.85)).toBeCloseTo(3.85 * 素材盖满占比, 3)
    expect(取盖满秒(3.85), '盖满点必须落在素材 2.0–2.2s 的满覆盖平台上').toBeGreaterThan(2)
    expect(取盖满秒(3.85)).toBeLessThan(2.2)
    expect(取铺墨速率(3.85, 520)).toBeCloseTo(取盖满秒(3.85) / 0.52, 3)
    expect(取铺墨速率(3.85, 520), '整段播放（7.4 倍）已被否决').toBeLessThan(5)
    expect(取盖满秒(Number.NaN)).toBeNull()
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    expect(渲染, '播到盖满点必须暂停').toContain('停在盖满点')
    expect(渲染).toMatch(/视频\.pause\(\)[\s\S]{0,60}视频\.currentTime = 盖满秒/)
    const 画段 = 渲染.split('function 画(')[1]?.split('function 释放(')[0] ?? ''
    expect(画段, '画 段没找到').not.toBe('')
    expect(画段.indexOf('停在盖满点()')).toBeGreaterThan(-1)
    expect(画段.indexOf('停在盖满点()')).toBeLessThan(画段.indexOf('出图(墨)'))
  })

  it('素材覆盖度真断言：盖满点前单调不减、盖满点即满覆盖、之后才是退墨段', () => {
    const 夹具 = JSON.parse(
      读源('__tests__/过渡基准帧/笔刷覆盖度.json'),
    ) as { 时长: number; 采样步: number; 采样: Array<{ 秒: number; 遮罩: number }> }
    expect(夹具.采样.length).toBeGreaterThan(50)
    const 盖满秒 = 夹具.时长 * 0.53
    const 段内 = 夹具.采样.filter((行) => 行.秒 <= 盖满秒 + 0.001)
    for (let 序 = 1; 序 < 段内.length; 序 += 1) {
      expect(段内[序].遮罩, `t=${段内[序].秒}s 墨覆盖回退`).toBeGreaterThanOrEqual(段内[序 - 1].遮罩 - 0.005)
    }
    const 盖满行 = 段内[段内.length - 1]
    expect(盖满行.遮罩, `t=${盖满行.秒}s 未满覆盖`).toBeGreaterThanOrEqual(0.995)
    const 退墨 = 夹具.采样.filter((行) => 行.秒 > 盖满秒 + 0.02 && 行.遮罩 < 段内[段内.length - 1].遮罩 - 0.05)
    expect(退墨.length, '盖满点之后必须存在退墨段（正因如此才不许整段播放）').toBeGreaterThan(0)
    expect(退墨[0].秒).toBeGreaterThan(盖满秒 + 0.02)
  })

  it('半截墨迹冻结：渲染器提供 冻结() 暂停视频，画() 冻结时保留当前帧出图，不再有加速铺墨', () => {
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(渲染).toContain('冻结')
    expect(渲染).toMatch(/视频\.pause\(\)/)
    expect(渲染).toContain('出图(墨)')
    expect(渲染, '压缩铺墨已删除').not.toContain('加速铺墨')
    expect(载入, '进入淡出当帧同步冻结视频').toContain('冻结()')
    expect(载入).toContain("当.jieDuan === 'danChu'")
  })

  it('渲染：单画布层、墨内部 100% 不透明、色取「带」、无进度刮擦与追帧', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入, '只剩一个画布').not.toContain('guodu-di')
    expect(载入).not.toContain('底透明')
    expect(载入).not.toContain('guodu-chaoshi')
    expect((载入.match(/<canvas/g) ?? []).length).toBe(1)
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    for (const 旧 of ['覆盖曲线', '取覆盖进', '取覆盖时刻', '取回退罩', '取播放速率', '取追帧速率', '复位批次', '混合权重']) {
      expect(渲染, `旧的进度取帧逻辑 ${旧} 必须删掉`).not.toContain(旧)
    }
    expect(渲染, '片元必须是实心墨').toContain('gl_FragColor = vec4(uInk * a, a)')
    expect(渲染).not.toContain('uFill')
    expect(渲染).toContain("带: '#0a0a0c'")
    expect(渲染).toContain("带: '#B8741A'")
    expect(渲染, '盖严阶段用墨色补齐整屏').toContain('填实')
    expect((渲染.match(/视频\.playbackRate = /g) ?? []).length, '速率只在起播写一次').toBe(1)
  })
})
