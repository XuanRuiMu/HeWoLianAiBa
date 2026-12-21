import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  GuoDuDanChuHaoMiao,
  GuoDuDanChuShouWeiHaoMiao,
  GuoDuMoDianYanChiHaoMiao,
  GuoDuMoDianZhouQiHaoMiao,
  GuoDuPuMoHaoMiao,
  GuoDuPuMoYaSuHaoMiao,
  guoDuZhuangTai,
  shangBaoJiuXu,
  zhongZhiYuQu,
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

describe('FP-23 就绪驱动淡出：淡出起点就是盖严之后的就绪到达', () => {
  it.each([600, 1200, 3000, 8000])(
    '就绪 %ims 才到（墨已盖严）：就绪当帧进入淡出，无任何额外停留',
    async (就绪毫秒) => {
      const 盖严 = 覆盖()
      const banBen = guoDuZhuangTai.value.banBen
      await vi.advanceTimersByTimeAsync(就绪毫秒)
      expect(guoDuZhuangTai.value.jieDuan, '墨必须已经盖严').toBe('yiGaiYan')
      expect(guoDuZhuangTai.value.danChuQiDian, '没就绪不许提前淡出').toBe(0)
      shangBaoJiuXu(banBen)
      const 就绪时刻 = Date.now()
      await vi.advanceTimersByTimeAsync(1)
      await 盖严
      expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
      expect(
        guoDuZhuangTai.value.danChuQiDian - 就绪时刻,
        '淡出起点与就绪到达之间不许有停留',
      ).toBeLessThanOrEqual(1)
      expect(guoDuZhuangTai.value.danChuShiChang).toBe(GuoDuDanChuHaoMiao)
      await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + GuoDuDanChuShouWeiHaoMiao)
      expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    },
  )

  it.each([0, 120, 300, 500])('就绪 %ims 极早就到（墨未盖严）：剩余铺墨压到 150ms 内再淡出', async (就绪毫秒) => {
    const 盖严 = 覆盖()
    const banBen = guoDuZhuangTai.value.banBen
    await vi.advanceTimersByTimeAsync(就绪毫秒)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    shangBaoJiuXu(banBen)
    const 就绪时刻 = Date.now()
    expect(guoDuZhuangTai.value.puMoShiChang).toBeLessThanOrEqual(GuoDuPuMoYaSuHaoMiao)
    await vi.advanceTimersByTimeAsync(GuoDuPuMoYaSuHaoMiao + 1)
    const 盖严时刻 = guoDuZhuangTai.value.gaiYanQiDian
    expect(盖严时刻, '没盖严就切页').toBeGreaterThan(0)
    expect(盖严时刻 - 就绪时刻, '加速后的剩余铺墨超过 150ms').toBeLessThanOrEqual(
      GuoDuPuMoYaSuHaoMiao + 1,
    )
    await 盖严
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    expect(guoDuZhuangTai.value.danChuQiDian - 盖严时刻).toBeLessThanOrEqual(1)
  })

  it('铺墨期间进度单调不减、淡出恒为空；盖严那一刻铺墨跳到 1', async () => {
    const 盖严 = 覆盖()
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
    expect(取淡出进度(), '盖严未就绪期间淡出尚未开始').toBeNull()
    await 盖严
  })

  it('淡出进度线性走满 320ms：半程约 0.5，收尾归 1 后关闭', async () => {
    const 盖严 = 覆盖()
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 盖严
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao / 2)
    expect(取淡出进度()).toBeGreaterThan(0.45)
    expect(取淡出进度()).toBeLessThan(0.55)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao / 2 + GuoDuDanChuShouWeiHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('结构：等待顺序必须是 盖严 → 放行 → 就绪 → 淡出，写在一处', () => {
    const 预取 = 读源('router/预取.ts')
    const 段 = 预取.split('async function 等待就绪并淡出(')[1]?.split('\n}')[0] ?? ''
    expect(段, '等待就绪并淡出 没找到').not.toBe('')
    expect(段.indexOf('等待盖严(')).toBeGreaterThan(-1)
    expect(段.indexOf('等待放行(')).toBeGreaterThan(段.indexOf('等待盖严('))
    expect(段.indexOf('等待就绪(')).toBeGreaterThan(段.indexOf('等待放行('))
    expect(段.indexOf("jieDuan: 'danChu'")).toBeGreaterThan(段.indexOf('等待就绪('))
    expect(预取, '旧的最短停留常量必须删干净').not.toContain('GuoDuRuChangZuiDuanHaoMiao')
    expect(预取, '旧的退场尾常量必须删干净').not.toContain('GuoDuTuiChangShouWeiHaoMiao')
    expect(预取, '旧的入场总时长必须删干净').not.toContain('GuoDuRuChangHaoMiao')
  })

  it('呼吸墨点：盖严后 400ms 才出现，随墨层淡出一起消失', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(GuoDuMoDianYanChiHaoMiao).toBe(400)
    expect(GuoDuMoDianZhouQiHaoMiao).toBe(1200)
    expect(载入).toContain('guodu-modian')
    expect(载入).toContain('width: 8px')
    expect(载入).toContain('scale(0.8)')
    expect(载入).toContain('scale(1.2)')
    expect(GuoDuMoDianZhouQiHaoMiao).toBe(1200)
    expect(载入, '呼吸周期必须由常量注入，不许写死秒数').toContain('--guodu-modian-zhouqi')
    expect(载入, '呼吸周期必须由常量注入，不许写死秒数').toContain(
      '`${GuoDuMoDianZhouQiHaoMiao}ms`',
    )
    expect(载入, '呼吸动画必须吃这个周期并无限循环').toContain(
      'animation: guodu-modian-hu-xi var(--guodu-modian-zhouqi)',
    )
    expect(载入, '墨点随墨层整体淡出，不再单独算透明度').toContain('guodu-danchu')
  })

  it('淡出交给容器透明度过渡：主线程卡顿时也按 320ms 走完，不靠逐帧改墨的 alpha', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    expect(载入, '容器必须声明 opacity 过渡').toMatch(/transition:\s*opacity/)
    expect(载入, '过渡时长必须取自预取常量').toContain('GuoDuDanChuHaoMiao')
    expect(载入).toContain('--guodu-danchu')
    expect(载入, '淡出阶段由状态机阶段推导').toContain("'danChu'")
    expect(载入, '不再逐帧把淡出进度喂给渲染器').not.toContain('取淡出进度(')
    expect(载入, '淡出期间墨必须保持整屏不透明').toContain('当.jieDuan === \'danChu\'')
    expect(渲染, '渲染器不再承担淡出透明度').not.toContain('淡值')
  })

  it('渲染器跨批次保活：关闭态只停帧循环，不销毁视频，第二次过渡不再等元数据', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 监听段 = 载入.split('watch(')[1]?.split('onMounted(')[0] ?? ''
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

  it('加速铺墨要落到画面上：压缩时按剩余时长重设速率并跳到当前覆盖位置', async () => {
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    expect(渲染).toContain('加速铺墨')
    expect(渲染).toMatch(/视频\.currentTime = 盖满秒 \* 进/)
    expect(渲染).toMatch(/\(盖满秒 \* \(1 - 进\)\) \/ 剩余秒/)
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入, '铺墨段一改动就要重设播放速率').toContain('渲染.加速铺墨(')
    expect(载入).toContain('已铺墨段')
    const 预取 = 读源('router/预取.ts')
    expect(预取, '压缩铺墨必须改写铺墨段起点与时长').toMatch(/puMoJinRu: 进, puMoQiDian: 现在, puMoShiChang: 新长/)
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
    expect(渲染).toContain("深: { 带: '#0a0a0c' }")
    expect(渲染).toContain("浅: { 带: '#B8741A' }")
    expect(渲染, '盖严阶段用墨色补齐整屏').toContain('填实')
    expect((渲染.match(/视频\.playbackRate = /g) ?? []).length, '速率只在起播与加速铺墨各写一次').toBe(2)
  })
})
