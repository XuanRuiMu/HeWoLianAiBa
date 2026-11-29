import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

const 项目根 = resolve(__dirname, '..', '..')
const 读 = (相对路径: string) => readFileSync(resolve(项目根, 相对路径), 'utf8')

type 假窗口 = Record<string, unknown> & EventTarget

function 建握手窗口(准备好: boolean) {
  const 收到: Array<Record<string, unknown>> = []
  const 窗口 = new EventTarget() as 假窗口
  窗口.CustomEvent = CustomEvent
  窗口.parent = {
    postMessage: vi.fn((消息: Record<string, unknown>) => 收到.push(消息)),
  }
  窗口.location = { origin: 'http://localhost:5173', search: '?zhunBeiChaoShi=5000' }
  窗口.WebGLRenderingContext = function 占位() {}
  窗口.__caoDiZhunBeiZhuangTai = {
    zhunBei: 准备好,
    jieDuan: 准备好 ? 'jiuXu' : 'dengWu',
    riZhi: [],
  }
  窗口.__caoDiXunHuan = {
    kaiZanTingMen: vi.fn(),
    yiYunXuZanTing: () => false,
    yiZuSai: () => false,
  }
  窗口.__experience = {
    engine: {
      renderer: { instance: { render: vi.fn() } },
      camera: {},
      canvas: { addEventListener: vi.fn() },
    },
  }
  new Function('window', 读('public/grass-bg/scripts/block-09.js'))(窗口)
  return { 窗口, 收到 }
}

function 建揭示窗口() {
  const 窗口 = new EventTarget() as 假窗口
  const 父窗口 = { postMessage: vi.fn() }
  窗口.CustomEvent = CustomEvent
  窗口.parent = 父窗口
  窗口.location = {
    search: '?jieShiChaoShi=8000&yuReHaoMiao=0&diaoShi=0',
    origin: 'http://localhost:5173',
  }
  窗口.matchMedia = vi.fn(() => ({ matches: false }))
  窗口.__caoDiZhunBeiZhuangTai = { zhunBei: false, riZhi: [] }
  窗口.__wuSetReveal = vi.fn()

  const 进度 = { value: 0 }
  const 效果 = {
    getUniform: (名称: string) => (名称 === 'uProgress' ? 进度 : { value: 0 }),
    tweaksValue: { progress: 0 },
    tween: { kill: vi.fn() },
    start: vi.fn(),
    configure: vi.fn(),
  }
  const 波浪进度 = { value: 0 }
  const 波浪材质 = { visible: false }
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
  }

  const 帧队列: Array<(时间: number) => void> = []
  let 帧序号 = 0
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((回调: (时间: number) => void) => {
      帧序号++
      帧队列.push(回调)
      return 帧序号
    }),
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())

  const 可播放记录: Array<Record<string, unknown>> = []
  const 完成记录: string[] = []
  窗口.addEventListener('cao-di-ke-bo-fang', (事件) => {
    可播放记录.push((事件 as CustomEvent).detail || {})
  })
  窗口.addEventListener('cao-di-jie-shi-wan-cheng', (事件) => {
    完成记录.push(String((事件 as CustomEvent).detail?.yuanYin || ''))
  })
  new Function('window', 读('public/grass-bg/scripts/block-06.js'))(窗口)

  return {
    窗口,
    父窗口,
    角色控制: 窗口.__wuSetReveal as ReturnType<typeof vi.fn>,
    波浪进度,
    可播放记录,
    完成记录,
    触发就绪: () => 窗口.dispatchEvent(new CustomEvent('cao-di-jiu-xu')),
    触发波浪开始: (已就绪 = true) =>
      窗口.dispatchEvent(
        new MessageEvent('message', {
          source: 父窗口 as unknown as MessageEventSource,
          data: { type: 'grass-wave-start', yiJiuXu: 已就绪 },
          origin: 'http://localhost:5173',
        }),
      ),
    执行帧: (时间: number) => {
      const 回调 = 帧队列.shift()
      回调?.(时间)
    },
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('FPB 草地严格等待', () => {
  it('吴昊阳未就绪时等待再久也不会进入揭示就绪', () => {
    const 环境 = 建场景就绪检查(false)
    for (let 次数 = 0; 次数 < 20; 次数++) 环境.推进(1000, 60)
    expect(环境.状态.zhunBei).toBe(false)
    expect(环境.状态.jieDuan).toBe('dengWu')
  })

  it('吴昊阳及全部场景条件完成后仍经过稳定期才就绪', () => {
    const 环境 = 建场景就绪检查(true)
    环境.推进(0, 0)
    expect(环境.状态.zhunBei).toBe(false)
    环境.推进(399, 60)
    expect(环境.状态.zhunBei).toBe(false)
    环境.推进(401, 60)
    expect({
      就绪: 环境.状态.zhunBei,
      阶段: 环境.状态.jieDuan,
      日志: 环境.状态.riZhi,
    }).toEqual({
      就绪: true,
      阶段: 'jiuXu',
      日志: expect.any(Array),
    })
  })

  it('吴昊阳未就绪时超过握手超时仍不发送就绪，也不伪造准备完成', () => {
    vi.useFakeTimers()
    const { 窗口, 收到 } = 建握手窗口(false)
    vi.advanceTimersByTime(5100)
    const 准备状态 = 窗口.__caoDiZhunBeiZhuangTai as Record<string, unknown>
    expect(准备状态.zhunBei).toBe(false)
    expect(收到.filter((消息) => messageKey(消息) === 'jiu-xu')).toEqual([])
    expect(收到.some((消息) => messageKey(消息) === 'shi-bai' && 消息.yuanYin === 'chao-shi')).toBe(
      true,
    )
  })

  it('吴昊阳迟到后仍能正常发送就绪', () => {
    vi.useFakeTimers()
    const { 窗口, 收到 } = 建握手窗口(false)
    vi.advanceTimersByTime(5100)
    ;(窗口.__caoDiZhunBeiZhuangTai as Record<string, unknown>).zhunBei = true
    vi.advanceTimersByTime(1200)
    expect(收到.filter((消息) => messageKey(消息) === 'jiu-xu')).toHaveLength(1)
  })

  it('真实就绪前收到携带就绪标记的父页消息也不启动展开', () => {
    vi.useFakeTimers()
    const 环境 = 建揭示窗口()
    环境.触发波浪开始()
    vi.advanceTimersByTime(10)
    expect(环境.可播放记录).toEqual([])
    expect(环境.完成记录).toEqual([])
    expect(环境.角色控制).not.toHaveBeenCalled()
  })

  it('完整场景就绪后父页才启动展开，角色不与波浪分开控制', () => {
    vi.useFakeTimers()
    const 环境 = 建揭示窗口()
    expect(环境.角色控制).not.toHaveBeenCalled()
    环境.触发就绪()
    vi.advanceTimersByTime(0)
    环境.触发波浪开始()
    环境.执行帧(0)
    环境.执行帧(10)
    环境.执行帧(20)
    expect(环境.波浪进度.value).toBeGreaterThan(0)
    expect(环境.波浪进度.value).toBeLessThan(1)
    环境.执行帧(5500)
    环境.执行帧(20500)
    expect(环境.波浪进度.value).toBe(1)
    expect(环境.完成记录).toEqual(['zhengChang'])
    expect(环境.角色控制).not.toHaveBeenCalled()
  })
})

function messageKey(消息: Record<string, unknown>) {
  return 消息.zhuangTai
}

function 建场景就绪检查(吴昊阳就绪: boolean) {
  const 源码 = 读('public/grass-bg/scripts/block-08.js')
  const 开头 = 源码.indexOf('function jianChaZhunBei()')
  const 结尾 = 源码.indexOf('\n    // ---------- 树木开关', 开头)
  if (开头 < 0 || 结尾 < 0) throw new Error('未找到真实场景就绪函数')
  const 状态 = {
    kaiShi: 0,
    zhunBei: false,
    jieDuan: 'dengDai',
    haoShi: 0,
    xuanRanZhen: 0,
    wenDingKaiShi: 0,
    wenDingZhen: 0,
    zuiHouChongJian: 0,
    riZhi: [] as Array<Record<string, unknown>>,
  }
  const 前提 = {
    ziYuan: true,
    wuPuShe: 吴昊阳就绪,
    bareZhuRu: true,
    zhuTi: true,
    caoDiPuShe: true,
    caoDiWenDing: true,
  }
  let 当前时间 = 0
  let 检查函数 = () => {}
  const 依赖 = {
    zhunBeiZhuangTai: 状态,
    anZhuangChongJianJiLu: vi.fn(),
    wenDingQianTi: 前提,
    caoDiKuaiZongShu: () => 1,
    caoDiKuaiWenDing: () => true,
    bareYiZhuRu: () => 前提.bareZhuRu,
    E: { resourcesReady: true },
    isFinite,
    yiPuHao: 吴昊阳就绪,
    yiBuHao: 吴昊阳就绪,
    wuMesh: 吴昊阳就绪 ? { parent: {} } : null,
    window: { __caoDiTongBuZhuTi: () => 前提.zhuTi },
    zuiHouZhuTiJianCha: -1000,
    CAO_DI_WEN_DING_CI_SHU: 6,
    CAO_DI_WEN_DING_ZUO_ZHEN: 6,
    CAO_DI_WEN_DING_HAO_MIAO: 400,
    caoDiRiZhi: (名称: string, 附加?: Record<string, unknown>) =>
      状态.riZhi.push({ m: 名称, ...附加 }),
    performance: { now: () => 当前时间 },
  }
  const 建检查 = new Function(
    ...Object.keys(依赖),
    `${源码.slice(开头, 结尾)}\nreturn jianChaZhunBei;`,
  )
  检查函数 = 建检查(...Object.values(依赖)) as () => void
  return {
    状态,
    推进: (毫秒: number, 帧数: number) => {
      当前时间 += 毫秒
      状态.xuanRanZhen += 帧数
      检查函数()
    },
  }
}
