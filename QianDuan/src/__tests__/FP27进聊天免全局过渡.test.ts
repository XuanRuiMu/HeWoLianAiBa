import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { RouteLocationNormalized } from 'vue-router'
import {
  guoDuZhuangTai,
  kaiShiLuYouYuQu,
  覆盖,
  zhongZhiYuQu,
} from '@/router/预取'
import { 免全局过渡, 免全局过渡元键, 需要全局过渡 } from '@/router/过渡策略'
import { 开始等待页面就绪, 是否声明就绪, 撤销页面就绪 } from '@/router/页面就绪'
import { use页面就绪 } from '@/composables/use页面就绪'

const { chuFaCuoWuShangBao } = vi.hoisted(() => ({ chuFaCuoWuShangBao: vi.fn() }))
vi.mock('@/utils/错误上报', () => ({ chuFaCuoWuShangBao }))

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

const 免过渡元 = { [免全局过渡元键]: true }
const 假路由 = (元: Record<string, unknown>): RouteLocationNormalized =>
  ({ name: 'liaoTian', meta: 元 }) as unknown as RouteLocationNormalized

beforeEach(() => {
  vi.useFakeTimers()
  chuFaCuoWuShangBao.mockClear()
  zhongZhiYuQu()
})

afterEach(() => {
  zhongZhiYuQu()
  vi.useRealTimers()
})

describe('免全局过渡 · 判据只认路由 meta 声明', () => {
  it('只有布尔 true 才算免过渡，其它形态一律照常铺墨', () => {
    expect(免全局过渡(免过渡元)).toBe(true)
    expect(免全局过渡({ ...免过渡元, 其它: 1 })).toBe(true)
    expect(免全局过渡({ [免全局过渡元键]: false })).toBe(false)
    expect(免全局过渡({ [免全局过渡元键]: 'true' })).toBe(false)
    expect(免全局过渡({ [免全局过渡元键]: 1 })).toBe(false)
    expect(免全局过渡({})).toBe(false)
    expect(免全局过渡(undefined)).toBe(false)
    expect(免全局过渡(null)).toBe(false)
    expect(免全局过渡('liaoTian')).toBe(false)
  })

  it('导航判据：令牌、同路径、meta 三条豁免各自生效，非免过渡路由仍然要铺墨', () => {
    expect(需要全局过渡({ 元: {}, 同路径: false, 有令牌: true })).toBe(true)
    expect(需要全局过渡({ 元: undefined, 同路径: false, 有令牌: true })).toBe(true)
    expect(需要全局过渡({ 元: 免过渡元, 同路径: false, 有令牌: true })).toBe(false)
    expect(需要全局过渡({ 元: {}, 同路径: true, 有令牌: true })).toBe(false)
    expect(需要全局过渡({ 元: {}, 同路径: false, 有令牌: false })).toBe(false)
    expect(需要全局过渡({ 元: 免过渡元, 同路径: true, 有令牌: false })).toBe(false)
  })
})

describe('免全局过渡 · 内核在开启过渡之前早退', () => {
  it('免过渡路由不开启任何批次：不铺墨、无定时器、预取任务不跑、不报错', async () => {
    const 旧批 = guoDuZhuangTai.value.banBen
    let 预取跑过 = false
    const 运行 = kaiShiLuYouYuQu(
      { renWu: [() => { 预取跑过 = true }] },
      假路由(免过渡元),
    )
    await expect(运行).resolves.toBeUndefined()
    expect(guoDuZhuangTai.value.jieDuan, '免过渡路由不许起墨').toBe('guanBi')
    expect(guoDuZhuangTai.value.banBen).toBe(旧批)
    expect(guoDuZhuangTai.value.puMoShiChang).toBe(0)
    expect(预取跑过, '免过渡时预取任务也不该被过渡内核牵起来').toBe(false)
    await vi.advanceTimersByTimeAsync(20000)
    expect(guoDuZhuangTai.value.jieDuan, '没有任何兜底定时器把状态推走').toBe('guanBi')
    expect(chuFaCuoWuShangBao).not.toHaveBeenCalled()
  })

  it('覆盖层还在时跳免过渡路由：残留过渡立即收掉，不留墨在聊天页上', async () => {
    const 覆盖完成 = 覆盖()
    await vi.advanceTimersByTimeAsync(100)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await kaiShiLuYouYuQu({ renWu: [] }, 假路由(免过渡元))
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    await 覆盖完成
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
  })

  it('非免过渡路由照旧铺墨：内核照常开启批次并进入呼吸', async () => {
    const 运行 = kaiShiLuYouYuQu({ renWu: [() => Promise.resolve('hao')] }, 假路由({}))
    await vi.advanceTimersByTimeAsync(0)
    expect(guoDuZhuangTai.value.jieDuan).toBe('puMo')
    await vi.advanceTimersByTimeAsync(520)
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
    await 运行
    expect(guoDuZhuangTai.value.jieDuan).toBe('yiGaiYan')
  })
})

describe('免全局过渡 · 路由声明与守卫契约', () => {
  it('四条进聊天路由、普通模式与挑战模式入口声明 meta.buBoQuanJuGuoDu，其余页面一个都不沾', () => {
    const 源 = 读源('router/路由表.ts')
    for (const 名 of [
      'liaoTian',
      'haoYouLiaoTian',
      'zaiRuLiaoTian',
      'tianJiaWeiXin',
      'ziLiaoSheZhi',
      'tiaoZhanZhuYe',
    ]) {
      const 段 = 源.split(`name: '${名}'`)[1]?.split("name: '")[0] ?? ''
      expect(段, `${名} 缺 buBoQuanJuGuoDu`).toContain(`${免全局过渡元键}: true`)
    }
    for (const 名 of [
      'zhuJieMian',
      'dengLu',
      'wangJiMiMa',
      'tongZhi',
      'guoWangZhanJi',
      'zhangHaoAnQuan',
      'tiaoZhanPaiHangBang',
      'haoYouLieBiao',
      'qiPaoSheZhi',
      'shengYin',
      'guoDuZhanShi',
    ]) {
      const 段 = 源.split(`name: '${名}'`)[1]?.split("name: '")[0] ?? ''
      expect(段.length, `${名} 段没找到`).toBeGreaterThan(0)
      expect(段, `${名} 不许跟着免过渡`).not.toContain(免全局过渡元键)
    }
  })

  it('主页→普通模式：/profile-setup 命中免过渡判据，内核不开启任何批次', async () => {
    const 源 = 读源('router/路由表.ts')
    const 段 = 源.split("name: 'ziLiaoSheZhi'")[1]?.split("name: '")[0] ?? ''
    expect(源).toContain("path: 'profile-setup'")
    expect(段).toContain(`${免全局过渡元键}: true`)
    expect(需要全局过渡({ 元: { [免全局过渡元键]: true }, 同路径: false, 有令牌: true })).toBe(false)
    const 旧批 = guoDuZhuangTai.value.banBen
    await kaiShiLuYouYuQu(
      {
        renWu: [
          () => {
            throw new Error('免过渡路由不应执行预取任务')
          },
        ],
      },
      假路由(免过渡元),
    )
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.banBen).toBe(旧批)
  })

  it('主页→挑战模式：/tiao-zhan 命中免过渡判据，内核不开启任何批次', async () => {
    const 源 = 读源('router/路由表.ts')
    const 段 = 源.split("name: 'tiaoZhanZhuYe'")[1]?.split("name: '")[0] ?? ''
    expect(源).toContain("path: 'tiao-zhan'")
    expect(段).toContain(`${免全局过渡元键}: true`)
    expect(需要全局过渡({ 元: { [免全局过渡元键]: true }, 同路径: false, 有令牌: true })).toBe(false)
    const 旧批 = guoDuZhuangTai.value.banBen
    await kaiShiLuYouYuQu(
      {
        renWu: [
          () => {
            throw new Error('免过渡路由不应执行预取任务')
          },
        ],
      },
      假路由(免过渡元),
    )
    expect(guoDuZhuangTai.value.jieDuan).toBe('guanBi')
    expect(guoDuZhuangTai.value.banBen).toBe(旧批)
  })

  it('挑战主页在免全局过渡后仍由页面自身完成首屏加载与就绪', () => {
    const 挑战 = 读源('views/挑战主页.vue')
    expect(挑战).toContain('await jiaZaiShuJu()')
    expect(挑战).toContain('await jiaZaiBangDan()')
    expect(挑战).toContain('await 首屏就绪()')
  })

  it('守卫把豁免交给统一判据，不写路径字符串 if 链', () => {
    const 源 = 读源('router/路由表.ts')
    expect(源).toMatch(
      /if \(!需要全局过渡\(\{ 元: to\.meta, 同路径: to\.path === from\.path, 有令牌: youLingPai \}\)\) return/,
    )
    expect(源, '免过渡判据必须排在同路径/令牌检查的位置上，不能散落到调用点').toMatch(
      /if \(to\.meta\.xuYaoDengLu && !youLingPai\)[\s\S]*?if \(!需要全局过渡[\s\S]*?await kaiShiLuYouYuQu\(/,
    )
    expect(源, '不许按聊天路径字符串绕过判据').not.toMatch(/to\.path\.(startsWith|includes|match)\(/)
    expect(源, '不许把聊天路由名写进守卫').not.toMatch(/to\.name === '(liaoTian|haoYouLiaoTian|zaiRuLiaoTian|tianJiaWeiXin)'/)
  })

  it('内核只在 开启过渡 之前判早退，判据不进业务分支', () => {
    const 源 = 读源('router/预取.ts')
    const 内核段 = 源.split('export async function kaiShiLuYouYuQu(')[1] ?? ''
    expect(内核段.length).toBeGreaterThan(0)
    const 判据位 = 内核段.indexOf('免全局过渡(to.meta)')
    const 开启位 = 内核段.indexOf('开启过渡(')
    expect(判据位, '内核缺免过渡判据').toBeGreaterThan(-1)
    expect(开启位).toBeGreaterThan(-1)
    expect(判据位, '判据必须在开启过渡之前').toBeLessThan(开启位)
  })
})

describe('免全局过渡 · 页面侧就绪上报不再空跑', () => {
  const 句柄: { 首屏就绪: () => Promise<void>; 上报就绪: () => void } = {
    首屏就绪: async () => undefined,
    上报就绪: () => undefined,
  }
  const 探针 = defineComponent({
    setup() {
      const { 首屏就绪, 上报就绪 } = use页面就绪()
      句柄.首屏就绪 = 首屏就绪
      句柄.上报就绪 = 上报就绪
      return () => h('div')
    },
  })

  async function 造路由(路径: string, 元: Record<string, unknown>) {
    const 路由 = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: 路径, component: { template: '<div />' }, meta: 元 },
        { path: '/', component: { template: '<div />' } },
      ],
    })
    await 路由.push(路径)
    await 路由.isReady()
    return 路由
  }

  it('免过渡路由：不声明、不标记，就绪等待也不会被唤醒', async () => {
    const 路径 = '/chat/hui-hua-1'
    const 路由 = await 造路由(路径, 免过渡元)
    const 页 = mount(探针, { global: { plugins: [路由] } })
    expect(是否声明就绪(路径), '免过渡路由不该挂声明').toBe(false)
    let 已唤醒 = false
    void 开始等待页面就绪(路径, Date.now() - 1).then(() => {
      已唤醒 = true
    })
    await 句柄.首屏就绪()
    await flushPromises()
    expect(已唤醒, '免过渡路由不上报，等待者只能由兜底收场').toBe(false)
    expect(是否声明就绪(路径)).toBe(false)
    页.unmount()
    撤销页面就绪(路径)
  })

  it('普通路由：照旧声明并在首屏就绪时标记', async () => {
    const 路径 = '/guo-wang-zhan-ji'
    const 路由 = await 造路由(路径, { xuYaoDengLu: true })
    const 页 = mount(探针, { global: { plugins: [路由] } })
    expect(是否声明就绪(路径)).toBe(true)
    let 已唤醒 = false
    void 开始等待页面就绪(路径, Date.now() - 1).then(() => {
      已唤醒 = true
    })
    await 句柄.首屏就绪()
    await flushPromises()
    expect(已唤醒, '普通路由必须照旧上报就绪').toBe(true)
    页.unmount()
  })
})
