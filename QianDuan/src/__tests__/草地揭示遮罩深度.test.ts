import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

const 项目根 = resolve(__dirname, '..', '..')
const 读 = (相对路径: string) => readFileSync(resolve(项目根, 相对路径), 'utf8')

type 假窗口 = Record<string, unknown> & EventTarget

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('草地揭示遮罩深度写入治理', () => {
  it('源头 bundle 的揭示遮罩材质关闭深度写入与深度测试', () => {
    const 包文 = 读('public/grass-bg/references/-assets-index-G3tB3Owe-purple.patched.js')
    expect(包文.split('transparent:!0,depthWrite:!1,depthTest:!1,side:Ri').length - 1).toBe(1)
    expect(包文).not.toContain('transparent:!0,depthWrite:!0,depthTest:!0,side:Ri')
    const 索引 = 包文.indexOf('transparent:!0,depthWrite:!1,depthTest:!1,side:Ri')
    const 遮罩名 = 包文.indexOf('__reveal_mesh__')
    expect(索引).toBeGreaterThan(-1)
    expect(遮罩名).toBeGreaterThan(索引)
    expect(遮罩名 - 索引).toBeLessThan(200)
  })

  it('block-06 运行时兜底：揭示开始即把遮罩材质 depthWrite/depthTest 置 false', () => {
    vi.useFakeTimers()
    const 窗口 = 新建揭示窗口()
    窗口.波浪材质.depthWrite = true
    窗口.波浪材质.depthTest = true
    窗口.触发就绪()
    vi.advanceTimersByTime(10)
    expect(窗口.波浪材质.depthWrite).toBe(false)
    expect(窗口.波浪材质.depthTest).toBe(false)
    窗口.波浪材质.depthWrite = true
    窗口.波浪材质.depthTest = true
    窗口.触发波浪开始()
    expect(窗口.波浪材质.depthWrite).toBe(false)
    expect(窗口.波浪材质.depthTest).toBe(false)
    expect(窗口.波浪材质.visible).toBe(true)
  })

  it('揭示结束隐藏遮罩后深度标记仍保持关闭，不恢复写深度', () => {
    vi.useFakeTimers()
    const 窗口 = 新建揭示窗口()
    窗口.波浪材质.depthWrite = true
    窗口.波浪材质.depthTest = true
    窗口.波浪.config.revealDuration = 0.05
    窗口.触发就绪()
    vi.advanceTimersByTime(10)
    窗口.波浪材质.depthWrite = true
    窗口.波浪材质.depthTest = true
    窗口.触发波浪开始()
    expect(窗口.波浪材质.depthWrite).toBe(false)
    expect(窗口.波浪材质.depthTest).toBe(false)
    窗口.执行帧(0)
    窗口.执行帧(16)
    窗口.执行帧(100)
    expect(窗口.完成记录).toEqual(['zhengChang'])
    expect(窗口.波浪网格.visible).toBe(false)
    expect(窗口.波浪材质.depthWrite).toBe(false)
    expect(窗口.波浪材质.depthTest).toBe(false)
  })

  it('揭示开始与结束各重置一次 TAA 历史，无引擎时静默不抛错', () => {
    vi.useFakeTimers()
    const 期 = { needsHistoryReset: false }
    const 窗口 = 新建揭示窗口({ 期 })
    窗口.波浪.config.revealDuration = 0.05
    窗口.触发就绪()
    vi.advanceTimersByTime(10)
    expect(期.needsHistoryReset).toBe(true)
    期.needsHistoryReset = false
    窗口.触发波浪开始()
    expect(期.needsHistoryReset).toBe(true)
    期.needsHistoryReset = false
    窗口.执行帧(0)
    窗口.执行帧(16)
    窗口.执行帧(100)
    expect(窗口.完成记录).toEqual(['zhengChang'])
    expect(期.needsHistoryReset).toBe(true)

    const 无引擎窗口 = 新建揭示窗口({ 期: null })
    expect(() => {
      无引擎窗口.触发就绪()
      vi.advanceTimersByTime(10)
    }).not.toThrow()
  })

  it('dist 产物存在时，渲染闸脚本与 public 同步且含 TAA 历史重置', () => {
    const 产物 = resolve(项目根, 'dist', 'grass-bg', 'scripts', 'block-11.js')
    if (!existsSync(产物)) return
    const 源 = 读('public/grass-bg/scripts/block-11.js')
    expect(readFileSync(产物, 'utf8')).toBe(源)
    expect(readFileSync(产物, 'utf8')).toContain('needsHistoryReset')
  })
})

function 新建揭示窗口(选项: { 期?: { needsHistoryReset: boolean } | null } = {}) {
  const 窗口 = new EventTarget() as 假窗口
  窗口.CustomEvent = CustomEvent
  窗口.parent = { postMessage: vi.fn() }
  窗口.location = {
    search: '?jieShiChaoShi=8000&yuReHaoMiao=10&diaoShi=0',
    origin: 'http://localhost:5173',
  }
  窗口.matchMedia = vi.fn(() => ({ matches: false }))
  窗口.__caoDiZhunBeiZhuangTai = { zhunBei: false, riZhi: [] }

  const 进度 = { value: -1 }
  const 效果 = {
    getUniform: (名称: string) => (名称 === 'uProgress' ? 进度 : { value: 0 }),
    tweaksValue: { progress: -1 },
    tween: { kill: vi.fn() },
    start: vi.fn(),
    configure: vi.fn(),
  }
  const 波浪进度 = { value: -1 }
  const 波浪材质: { visible: boolean; depthWrite: boolean; depthTest: boolean } = {
    visible: false,
    depthWrite: true,
    depthTest: true,
  }
  const 波浪网格 = { visible: false }
  const 波浪 = {
    mesh: 波浪网格,
    material: 波浪材质,
    config: { revealDuration: 0.05 },
    tween: { kill: vi.fn() },
    setProgress: vi.fn((值: number) => {
      波浪进度.value = 值
    }),
  }
  窗口.__experience = {
    revealMesh: 波浪,
    postProcessing: {
      waterColorRevealIntegration: { waterColorRevealEffect: 效果 },
    },
    ...(选项.期
      ? {
          engine: {
            getPostProcessing: () => ({ getTAAPass: () => 选项.期 }),
          },
        }
      : {}),
  }

  let raf回调: ((时间: number) => void) | null = null
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((回调: (时间: number) => void) => {
      raf回调 = 回调
      return 1
    }),
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())

  const 完成记录: string[] = []
  窗口.addEventListener('cao-di-jie-shi-wan-cheng', (事件) => {
    完成记录.push(String((事件 as CustomEvent).detail?.yuanYin || ''))
  })

  new Function('window', 读('public/grass-bg/scripts/block-06.js'))(窗口)

  return {
    窗口,
    波浪材质,
    波浪网格,
    波浪,
    完成记录,
    触发就绪: () => {
      窗口.dispatchEvent(new CustomEvent('cao-di-jiu-xu'))
    },
    触发波浪开始: () => {
      窗口.dispatchEvent(
        new MessageEvent('message', {
          source: 窗口.parent as MessageEventSource,
          data: { type: 'grass-wave-start', yiJiuXu: true },
          origin: 'http://localhost:5173',
        }),
      )
    },
    执行帧: (时间: number) => {
      const 回调 = raf回调
      raf回调 = null
      if (回调) 回调(时间)
    },
  }
}
