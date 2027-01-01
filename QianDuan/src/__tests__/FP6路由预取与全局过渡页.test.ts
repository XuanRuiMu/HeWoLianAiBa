import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { RouteLocationNormalized } from 'vue-router'
import {
  GuoDuDanChuHaoMiao,
  GuoDuHuXiZhouQiHaoMiao,
  GuoDuJiuXuYingDouDiHaoMiao,
  GuoDuPuMoHaoMiao,
  GuoDuYuQuShangXianHaoMiao,
  anJingHua,
  cunYuQuJiaoJie,
  guoDuZhuangTai,
  jieShuGuoDu,
  kaiShiLuYouYuQu,
  quYuQuJiaoJie,
  shangBaoJiuXu,
  tuiJinLuYouPiCi,
  zhongZhiYuQu,
  结束淡出,
  取当前路由批次,
  取路由过渡批,
  覆盖,
  就绪,
  type YuJiaZaiPeiZhi,
} from '@/router/预取'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

const 假路由 = (名字: string): RouteLocationNormalized =>
  ({ name: 名字 }) as unknown as RouteLocationNormalized

function 挂起<T>(): { chengNuo: Promise<T>; duiXian: (zhi: T) => void } {
  let duiXian!: (zhi: T) => void
  const chengNuo = new Promise<T>((jieJue) => {
    duiXian = jieJue
  })
  return { chengNuo, duiXian }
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

describe('FP-6 时长常量：全部集中在预取模块，旧时长一个不留', () => {
  it('铺墨 520、淡出 320、呼吸周期 6000、预取上限 2500、就绪硬兜底 10000', () => {
    expect(GuoDuPuMoHaoMiao).toBe(520)
    expect(GuoDuDanChuHaoMiao).toBe(320)
    expect(GuoDuHuXiZhouQiHaoMiao).toBe(6000)
    expect(GuoDuYuQuShangXianHaoMiao).toBe(2500)
    expect(GuoDuJiuXuYingDouDiHaoMiao).toBe(10000)
    expect(GuoDuYuQuShangXianHaoMiao).toBeLessThan(GuoDuJiuXuYingDouDiHaoMiao)
    expect(GuoDuPuMoHaoMiao).toBeLessThan(GuoDuHuXiZhouQiHaoMiao)
    expect(GuoDuHuXiZhouQiHaoMiao).toBeLessThan(GuoDuJiuXuYingDouDiHaoMiao)
  })

  it('预取模块里没有裸的超时常量，也没有旧的入场最短停留/退场尾/压缩铺墨', () => {
    const 预取 = 读源('router/预取.ts')
    expect(预取).not.toContain('GuoDuRuChangZuiDuanHaoMiao')
    expect(预取).not.toContain('GuoDuTuiChangHaoMiao')
    expect(预取).not.toContain('GuoDuTuiChangShouWeiHaoMiao')
    expect(预取).not.toContain('GuoDuChaoShiHaoMiao')
    expect(预取).not.toContain('GuoDuChaoShiTuiChangHaoMiao')
    expect(预取).not.toContain('GuoDuPuMoYaSuHaoMiao')
    expect(预取).not.toContain('GuoDuGaiYanShangXianHaoMiao')
    expect(预取).not.toContain('压缩铺墨')
    expect(预取).not.toContain('等待盖严')
    expect(预取, '文案解析随超时文案层一起删掉').not.toContain('jieXiGuoDuWenAn')
    expect(预取, '入场进度快照属于旧进度驱动').not.toContain('记入场进度')
  })

  it('组件里没有裸毫秒时长，时长全部来自预取导出', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入).not.toMatch(/\b[1-9]\d{2,4}ms\b/)
    for (const 名 of ['GuoDuZiTiShangXianHaoMiao', 'GuoDuTuPianShangXianHaoMiao', 'GuoDuXinJieDianShangXianHaoMiao', 'GuoDuJiuXuYingDouDiHaoMiao']) {
      expect(载入, `组件没有引用 ${名}`).toContain(名)
    }
  })
})

describe('FP-6 路由导航时序：开启批次 → 预取 → 放行 → 就绪 → 淡出', () => {
  it('预取任务点击当帧就启动，预取完成即放行，没就绪不淡出，就绪当帧淡出', async () => {
    const 记 = { 起点: Date.now(), 预取开始: -1, 预取结束: 0 }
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
    await vi.advanceTimersByTimeAsync(0)
    expect(记.预取开始, '预取必须在点击当帧启动').toBe(记.起点)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(200)
    await 运行
    expect(记.预取结束).toBeGreaterThan(记.预取开始)
    expect(guoDuZhuangTai.value.jieDuan, '预取完成不代表就绪').toBe('puMo')
    expect(guoDuZhuangTai.value.danChuQiDian).toBe(0)
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao - 200)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
  })

  it('单任务失败按了结：上报错误但不拦截导航', async () => {
    const peiZhi: YuJiaZaiPeiZhi = {
      renWu: [() => Promise.reject(new Error('wangLuoDuanKai')), () => Promise.resolve('hao')],
    }
    const 运行 = kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await expect(运行).resolves.toBeUndefined()
    expect(chuFaCuoWuShangBao).toHaveBeenCalledTimes(1)
    expect(chuFaCuoWuShangBao.mock.calls[0][0]).toMatchObject({
      leiBie: 'chengNuo',
      fuJia: { laiYuan: 'luYouYuQu' },
    })
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
  })

  it('zuJian 与任务一起并发：都完成才放行，之后仍等就绪', async () => {
    const zuJian = 挂起<unknown>()
    const peiZhi: YuJiaZaiPeiZhi = {
      renWu: [() => Promise.resolve('shuJu')],
      zuJian: () => zuJian.chengNuo,
    }
    const 运行 = kaiShiLuYouYuQu(peiZhi, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await vi.advanceTimersByTimeAsync(50)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    zuJian.duiXian(undefined)
    await 运行
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    shangBaoJiuXu(guoDuZhuangTai.value.banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
  })

  it('等待期批次推进后，旧批次的完成不再写回新批次', async () => {
    const 慢 = 挂起<string>()
    const 旧运行 = kaiShiLuYouYuQu({ renWu: [() => 慢.chengNuo] }, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    const 旧批 = guoDuZhuangTai.value.banBen

    tuiJinLuYouPiCi()
    const 新运行 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve('kuai')] }, 假路由('tongZhi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 新运行
    expect(guoDuZhuangTai.value.banBen).toBeGreaterThan(旧批)

    慢.duiXian('wan')
    await 旧运行
    expect(guoDuZhuangTai.value.banBen).toBeGreaterThan(旧批)
    expect(guoDuZhuangTai.value.danChuQiDian, '旧批的完成不许推动新批淡出').toBe(0)
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao)
    expect(guoDuZhuangTai.value.jieDuan, '新批仍停在已盖严').toBe('yiGaiYan')
  })

  it('zhongZhiYuQu 立即收敛到关闭并推进批次，旧任务后续完成也不再写回', async () => {
    const 慢 = 挂起<string>()
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => 慢.chengNuo] }, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    zhongZhiYuQu()
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.puMoShiChang).toBe(0)
    慢.duiXian('wan')
    await 运行
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('jieShuGuoDu 只按 banBen 精确关闭', async () => {
    const 覆盖完成 = 覆盖()
    const banBen = guoDuZhuangTai.value.banBen
    jieShuGuoDu(banBen + 1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    jieShuGuoDu(banBen)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    await 覆盖完成
    expect(guoDuZhuangTai.value.banBen).toBe(banBen)
  })

  it('放行只对当批生效：覆盖() 自带放行，路由批与当前过渡批一致', async () => {
    const 展示批 = await (async () => {
      const 覆盖完成 = 覆盖()
      const 批 = guoDuZhuangTai.value.banBen
      await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
      await 覆盖完成
      return 批
    })()
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    就绪(展示批)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')

    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao + 200)
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')

    tuiJinLuYouPiCi()
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve('x')] }, 假路由('tongZhi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    expect(取路由过渡批(), '路由批必须等于当前过渡批').toBe(guoDuZhuangTai.value.banBen)
    await 运行
  })
})

describe('FP-6 交接存取与批次', () => {
  it('交接一次写入一次读取，二次读取为空', () => {
    tuiJinLuYouPiCi()
    cunYuQuJiaoJie('guoWangZhanJi', Promise.resolve([1, 2]))
    const 一 = quYuQuJiaoJie<Promise<number[]>>('guoWangZhanJi')
    expect(一).not.toBeNull()
    expect(quYuQuJiaoJie('guoWangZhanJi')).toBeNull()
  })

  it('批次推进后旧交接作废，非法键不写入也不读出', () => {
    tuiJinLuYouPiCi()
    cunYuQuJiaoJie('guoWangZhanJi', Promise.resolve('jiu'))
    tuiJinLuYouPiCi()
    expect(quYuQuJiaoJie('guoWangZhanJi')).toBeNull()
    cunYuQuJiaoJie(undefined, Promise.resolve('x'))
    cunYuQuJiaoJie('', Promise.resolve('x'))
    expect(quYuQuJiaoJie(undefined)).toBeNull()
    expect(quYuQuJiaoJie('')).toBeNull()
  })

  it('anJingHua 原样返回承诺且为拒绝挂上静默分支', async () => {
    const 原 = Promise.reject(new Error('yuQuShiBai'))
    const 包 = anJingHua(原)
    expect(包).toBe(原)
    await expect(包).rejects.toThrow('yuQuShiBai')
  })

  it('取当前路由批次 只随 tuiJinLuYouPiCi 变化', () => {
    const 前 = 取当前路由批次()
    expect(tuiJinLuYouPiCi()).toBe(前 + 1)
    expect(取当前路由批次()).toBe(前 + 1)
  })

  it('zhongZhiYuQu 清空交接缓存并把状态收敛到关闭', () => {
    tuiJinLuYouPiCi()
    cunYuQuJiaoJie('guoWangZhanJi', Promise.resolve('x'))
    zhongZhiYuQu()
    expect(quYuQuJiaoJie('guoWangZhanJi')).toBeNull()
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.danChuShiChang).toBe(0)
  })
})

describe('FP-6 路由表与全局接入契约', () => {
  it('需要预取的六条路由都用 yuJiaZai 声明任务与组件，且与组件的惰性导入同源', () => {
    const 源 = 读源('router/路由表.ts')
    const 对照: Array<[string, string]> = [
      ['guoWangZhanJi', 'jiaZaiGuoWangZhanJi'],
      ['tiaoZhanPaiHangBang', 'jiaZaiTiaoZhanPaiHangBang'],
      ['haoYouLieBiao', 'jiaZaiHaoYouLieBiao'],
      ['tongZhi', 'jiaZaiTongZhiYe'],
      ['zhangHaoAnQuan', 'jiaZaiZhangHaoAnQuan'],
      ['tiaoZhanZhuYe', 'jiaZaiTiaoZhanZhuYe'],
    ]
    for (const [名, 组件名] of 对照) {
      expect(源).toContain(`name: '${名}'`)
      expect(源).toContain(`component: ${组件名}`)
      const 段 = 源.split(`name: '${名}'`)[1]?.split("name: '")[0] ?? ''
      expect(段, `${名} 缺 yuJiaZai.renWu`).toContain('renWu:')
      expect(段, `${名} 的 zuJian 必须与组件同一惰性导入`).toContain(`zuJian: ${组件名}`)
    }
  })

  it('守卫：令牌校验通过后才预取，墨层豁免只由 需要全局过渡 统一裁决', () => {
    const 源 = 读源('router/路由表.ts')
    expect(源).toMatch(/tuiJinLuYouPiCi\(\)/)
    expect(源).toMatch(
      /if \(to\.meta\.xuYaoDengLu && !youLingPai\)[\s\S]*?return \{ name: 'dengLu', replace: true \}/,
    )
    expect(源).toMatch(/if \(from\.matched\.length === 0\) return[\s\S]*?await kaiShiLuYouYuQu\(/)
    expect(源, '资料设置向导等登录后页面不许跳过墨层').not.toContain('免墨过渡路由')
    expect(源, '墨层豁免（令牌/同路径/路由 meta 判据）只许走统一判据').toMatch(
      /if \(!需要全局过渡\(\{ 元: to\.meta, 同路径: to\.path === from\.path, 有令牌: youLingPai \}\)\) return/,
    )
  })

  it('路由表不静态导入 api / store / composable，避免成环', () => {
    const 源 = 读源('router/路由表.ts')
    expect(源).not.toMatch(/^import .*from '@\/api\//m)
    expect(源).not.toMatch(/^import .*from '@\/stores\//m)
    expect(源).not.toMatch(/^import .*from '@\/composables\//m)
  })

  it('根组件与认证布局都不再有页面级进出动画，登录成功也走墨过渡', () => {
    const 根 = 读源('根组件.vue')
    expect(根).not.toContain('yemian-guodu')
    expect(根).not.toContain('<Transition')
    expect(根).toContain('YeMianGuoDuZaiRu')
    const 布局 = 读源('layouts/认证布局.vue')
    expect(布局).not.toContain('yemian-nei-guodu')
    expect(布局).not.toContain('huadong-qiehuan')
    expect(布局).not.toContain('<Transition')
    expect(布局, '登录收场标记仍然要注入给登录页').toContain("provide('dengLuTuiChangZhong'")
  })

  it('过渡层是单画布、透明铺底、层级沿用主题变量', () => {
    const 源 = 读源('components/页面过渡载入.vue')
    expect(源).toContain('background: transparent')
    expect(源).toContain('pointer-events: auto')
    expect(源).toContain('z-index: var(--ceng-guodu)')
    expect(源).not.toContain('guodu-di')
    expect(源).not.toContain('底透明')
    expect(源, '画布常驻：挂载即建渲染器，视频元数据在首次导航前就绪').toContain('准备渲染()')
    expect(源, '关闭态用 v-show 保活画布').toContain("v-show=\"状.jieDuan !== 'guanBi'\"")
  })

  it('笔刷素材仍从图片资源表取，渲染器不写死文件名', () => {
    const 图片源 = 读源('config/图片资源.ts')
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    expect(图片源).toContain("笔刷过渡路径 = `${取产物目录('过渡')}/笔刷.mp4`")
    expect(渲染).toContain('取图片URL(笔刷过渡路径)')
    expect(渲染).not.toContain('笔刷.mp4')
    expect(渲染).not.toMatch(/https?:\/\//)
  })

  it('超宽/超长屏必须盖满：采样区按 cover 裁剪且不越界', async () => {
    const { 取采样区 } = await import('@/components/页面过渡/过渡渲染')
    for (const [宽, 高] of [
      [1440, 900],
      [390, 844],
      [2560, 900],
      [800, 2000],
    ]) {
      const [左, 顶, 右, 底] = 取采样区(宽, 高, 1728, 1116)
      expect(左).toBeGreaterThanOrEqual(0)
      expect(顶).toBeGreaterThanOrEqual(0)
      expect(右).toBeLessThanOrEqual(1)
      expect(底).toBeLessThanOrEqual(1)
      const 取样比 = ((右 - 左) * 1728) / ((底 - 顶) * 1116)
      expect(取样比, `${宽}×${高} 取样区比例必须与屏幕一致`).toBeCloseTo(宽 / 高, 3)
    }
  })

  it('遮罩按亮度取反：纯黑涂实墨、纯白全透明、单调', async () => {
    const { 取遮罩, 遮罩软起, 遮罩软止 } = await import('@/components/页面过渡/过渡渲染')
    const 渲染 = 读源('components/页面过渡/过渡渲染.ts')
    expect(渲染, '着色器阈值必须直接取常量，不做字符串取整').toContain(
      'smoothstep(${遮罩软起}, ${遮罩软止}',
    )
    expect(渲染, '着色器不许再格式化阈值').not.toMatch(/\.toFixed\(/)
    expect(取遮罩(遮罩软起)).toBeCloseTo(1, 5)
    expect(取遮罩(遮罩软止)).toBeCloseTo(0, 5)
    expect(取遮罩(0)).toBe(1)
    expect(取遮罩(1)).toBe(0)
    expect(取遮罩(0.1)).toBeCloseTo(0.5, 5)
    let 上一 = 1
    for (let 亮 = 0; 亮 <= 1.0001; 亮 += 0.02) {
      const 罩 = 取遮罩(亮)
      expect(罩, `亮度 ${亮.toFixed(2)} 处遮罩回升`).toBeLessThanOrEqual(上一 + 1e-9)
      上一 = 罩
    }
  })
})

describe('FP-6 运行时限额：预取 2.5s 放行，就绪仍 10s 兜底', () => {
  it('过渡就绪不把草地背景算进去：判据只扫目标页容器 .app-zhuti，且不引用背景就绪', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 容器段 = 载入.split('function 取容器()')[1]?.split('}')[0] ?? ''
    expect(容器段, '取容器 只认 .app-zhuti').toContain("document.querySelector('.app-zhuti')")
    expect(容器段, '不许回落到 document.body：那会把草地 iframe 等全局节点扫进就绪判据').not.toContain('document.body')
    expect(载入).toContain("querySelectorAll('img')")
    expect(载入).not.toMatch(/grass-bg-iframe/)
    expect(载入).not.toContain('beiJingJiuXu')
    expect(载入).not.toMatch(/grass-wave-start/)
    const 探针段 = 载入.split('async function 探测就绪(')[1]?.split('const 清afterEach')[0] ?? ''
    expect(探针段, '探测就绪 段没找到').not.toBe('')
    expect(探针段).not.toMatch(/grass|背景|iframe/)
  })

  it('预取上限 2.5s：预取挂死也不阻塞点击当帧放行，到点上报超时，就绪仍走自呼吸起 10 秒兜底', async () => {
    const 挂死 = 挂起<string>()
    let 已放行 = false
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => 挂死.chengNuo] }, 假路由('guoWangZhanJi'))
    void 运行.then(() => {
      已放行 = true
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(已放行, '点击当帧即放行切页，预取只做预热').toBe(true)
    const 超时已报 = (): boolean =>
      chuFaCuoWuShangBao.mock.calls.some((参) =>
        String((参[0] as { cuoWu?: Error })?.cuoWu?.message ?? '').includes('luYouYuQuChaoShi'),
      )
    await vi.advanceTimersByTimeAsync(GuoDuYuQuShangXianHaoMiao - 100)
    expect(超时已报(), '预取未到上限不许报超时').toBe(false)
    expect(guoDuZhuangTai.value.jieDuan, '铺墨 520ms 后进入呼吸').toBe('yiGaiYan')
    await vi.advanceTimersByTimeAsync(200)
    expect(超时已报(), '预取到 2.5s 必须上报超时').toBe(true)
    expect(guoDuZhuangTai.value.jieDuan, '放行不等于就绪，墨层仍要盖着').toBe('yiGaiYan')
    const 当前 = GuoDuYuQuShangXianHaoMiao + 100
    const 兜底剩余 = GuoDuPuMoHaoMiao + GuoDuJiuXuYingDouDiHaoMiao - 当前
    await vi.advanceTimersByTimeAsync(兜底剩余 - 300)
    expect(guoDuZhuangTai.value.jieDuan, '自呼吸起未满 10s 不许淡出').toBe('yiGaiYan')
    await vi.advanceTimersByTimeAsync(300)
    expect(guoDuZhuangTai.value.jieDuan, '就绪仍走自呼吸起 10 秒兜底').toBe('danChu')
    挂死.duiXian('wan')
  })
})

describe('FP-6 运行时回归：预取超时按批隔离、淡出按过渡结束收尾、淡出期交还点击', () => {
  it('A 批预取在途时发起 B 批，B 批预取挂死仍在 10 秒兜底内淡出', async () => {
    const 甲挂 = 挂起<string>()
    const 甲 = kaiShiLuYouYuQu({ renWu: [() => 甲挂.chengNuo] }, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao + 50)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')

    tuiJinLuYouPiCi()
    const 乙挂 = 挂起<string>()
    const 乙 = kaiShiLuYouYuQu({ renWu: [() => 乙挂.chengNuo] }, 假路由('tongZhi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao + 50)
    const 乙批 = guoDuZhuangTai.value.banBen
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')

    甲挂.duiXian('wan')
    await 甲
    await vi.advanceTimersByTimeAsync(GuoDuJiuXuYingDouDiHaoMiao + 100)
    expect(guoDuZhuangTai.value.banBen, '旧批结算不许推动新批').toBe(乙批)
    expect(guoDuZhuangTai.value.jieDuan, 'B 批预取超时后必须放行并在兜底内淡出').toBe('danChu')
    乙挂.duiXian('wan')
    await 乙
  })

  it('预取赢了就收掉 10 秒计时器，不再误报「预取超过硬兜底」', async () => {
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve('kuai')] }, 假路由('guoWangZhanJi'))
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao + 50)
    await 运行
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    const 前 = chuFaCuoWuShangBao.mock.calls.length
    await vi.advanceTimersByTimeAsync(GuoDuYuQuShangXianHaoMiao + 1000)
    const 后 = chuFaCuoWuShangBao.mock.calls.slice(前)
    expect(
      后.map((参) => String((参[0] as { cuoWu?: Error })?.cuoWu?.message ?? '')).filter((文) => 文.includes('luYouYuQuChaoShi')),
      '预取已成功，10 秒硬超时不许再上报',
    ).toEqual([])
  })

  it('结束淡出 只收当批且只在淡出阶段收尾，其余一律不动', async () => {
    const 覆盖完成 = 覆盖()
    const banBen = guoDuZhuangTai.value.banBen
    await vi.advanceTimersByTimeAsync(GuoDuPuMoHaoMiao)
    await 覆盖完成
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    结束淡出(banBen)
    expect(guoDuZhuangTai.value.jieDuan, '未进入淡出不许收尾').toBe('yiGaiYan')
    就绪(banBen)
    await vi.advanceTimersByTimeAsync(1)
    expect(guoDuZhuangTai.value.jieDuan).toBe('danChu')
    结束淡出(banBen + 1)
    expect(guoDuZhuangTai.value.jieDuan, '批次不符不许收尾').toBe('danChu')
    await vi.advanceTimersByTimeAsync(GuoDuDanChuHaoMiao / 2)
    结束淡出(banBen)
    expect(guoDuZhuangTai.value.jieDuan, '过渡结束当帧收尾，不必等 320+80ms 定时器').toBe('guanBi')
  })

  it('过渡层把收尾挂在 transitionend 上，淡出期交还点击，呼吸周期取自常量且无白色单点', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    const 预取 = 读源('router/预取.ts')
    expect(载入).toContain('@transitionend="接收过渡结束"')
    expect(载入).toMatch(/propertyName !== 'opacity'/)
    expect(载入).toContain('结束淡出(状.value.banBen)')
    expect(预取).toContain('export function 结束淡出(')
    expect(载入).toMatch(/\.guodu-danchu \{[^}]*pointer-events: none/)
    expect(预取).toContain('GuoDuHuXiZhouQiHaoMiao = 6000')
    expect(载入).not.toContain('guodu-modian')
    expect(载入).not.toContain('--guodu-modian-zhouqi')
    expect(载入).toContain('取呼吸相位')
    expect(载入).toContain('冻结()')
  })
})
