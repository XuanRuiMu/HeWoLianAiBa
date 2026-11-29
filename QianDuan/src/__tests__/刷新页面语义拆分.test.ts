import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

async function 载入刷新模块() {
  vi.resetModules()
  return import('@/utils/页面刷新')
}

describe('刷新页面语义拆分', () => {
  let yuanWeiZhi: Location
  let 重载: ReturnType<typeof vi.fn>

  beforeEach(() => {
    yuanWeiZhi = window.location
    重载 = vi.fn()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...yuanWeiZhi, href: 'http://localhost/chat/1', reload: 重载 },
    })
  })

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: yuanWeiZhi })
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('普通刷新只重载，不触碰缓存与注册表', async () => {
    const { 刷新当前页面 } = await 载入刷新模块()
    刷新当前页面()
    expect(重载).toHaveBeenCalledTimes(1)
  })

  it('强刷新清空全部 Cache Storage 后重载', async () => {
    const 删除 = vi.fn().mockResolvedValue(true)
    const 键 = vi.fn().mockResolvedValue(['a', 'b'])
    vi.stubGlobal('caches', { keys: 键, delete: 删除 })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }))
    const { 强制刷新当前页面 } = await 载入刷新模块()
    await 强制刷新当前页面()
    expect(删除).toHaveBeenCalledTimes(2)
    expect(重载).toHaveBeenCalledTimes(1)
  })

  it('强刷新注销全部 Service Worker 注册', async () => {
    const 注销 = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('navigator', {
      ...navigator,
      serviceWorker: { getRegistrations: vi.fn().mockResolvedValue([{ unregister: 注销 }]) },
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }))
    const { 强制刷新当前页面 } = await 载入刷新模块()
    await 强制刷新当前页面()
    expect(注销).toHaveBeenCalledTimes(1)
  })

  it('强刷新用 cache:reload 重取入口，绕开 HTTP 缓存', async () => {
    const 取 = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', 取)
    const { 强制刷新当前页面 } = await 载入刷新模块()
    await 强制刷新当前页面()
    expect(取).toHaveBeenCalledTimes(1)
    const 参 = 取.mock.calls[0][1] as { cache?: string; credentials?: string; signal?: unknown }
    expect(取.mock.calls[0][0]).toBe('http://localhost/chat/1')
    expect(参.cache).toBe('reload')
    expect(参.credentials).toBe('same-origin')
    expect(参.signal).toBeDefined()
  })

  it('重取入口超时会中止并继续刷新，按钮不会永久卡住', async () => {
    vi.useFakeTimers()
    let 中止 = false
    const 取 = vi.fn(
      (_地: string, 参: { signal?: AbortSignal }) =>
        new Promise((_, 拒) => {
          参.signal?.addEventListener('abort', () => {
            中止 = true
            拒(new Error('aborted'))
          })
        }),
    )
    vi.stubGlobal('fetch', 取)
    const { 强制刷新当前页面 } = await 载入刷新模块()
    const 任务 = 强制刷新当前页面()
    await vi.advanceTimersByTimeAsync(1300)
    await 任务
    expect(中止).toBe(true)
    expect(重载).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('缓存与注册表不可用时仍完成重载，不抛错', async () => {
    vi.stubGlobal('caches', undefined)
    vi.stubGlobal('navigator', { ...navigator, serviceWorker: undefined })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const { 强制刷新当前页面 } = await 载入刷新模块()
    await expect(强制刷新当前页面()).resolves.toBeUndefined()
    expect(重载).toHaveBeenCalledTimes(1)
  })

  it('主页按钮用普通刷新，错误页用强刷新，两者不同源', () => {
    const 菜单源 = 读('components/全局菜单.vue')
    const 边界源 = 读('components/错误边界.vue')
    expect(菜单源).toContain('刷新当前页面')
    expect(菜单源).not.toContain('强制刷新当前页面')
    expect(边界源).toContain('强制刷新当前页面')
  })

  it('错误页只剩一枚刷新按钮，按钮带进行中禁用态', () => {
    const 边界源 = 读('components/错误边界.vue')
    expect(边界源).not.toContain('cuoWuBianJieChongZhi')
    expect(边界源).toContain(':disabled="shuaXinZhong"')
    expect(边界源).toContain("cuoWuBianJieShuaXinZhong")
  })
})
