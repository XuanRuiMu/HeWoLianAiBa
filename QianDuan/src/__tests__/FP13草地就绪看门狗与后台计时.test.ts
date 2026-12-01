import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

const 项目根 = resolve(__dirname, '..', '..')
const 读 = (相对路径: string) => readFileSync(resolve(项目根, 相对路径), 'utf8')

type 假窗口 = Record<string, unknown> & EventTarget
type 阻塞闸门 = { 值: boolean }

function 建看护窗口(
  查询: string,
  状态: Record<string, unknown>,
  闸门: 阻塞闸门 = { 值: false },
) {
  const 收到: Array<Record<string, unknown>> = []
  const 窗口 = new EventTarget() as 假窗口
  窗口.CustomEvent = CustomEvent
  窗口.parent = {
    postMessage: vi.fn((消息: Record<string, unknown>) => 收到.push(消息)),
  }
  窗口.location = { origin: 'http://localhost:5173', search: 查询 }
  窗口.WebGLRenderingContext = function 占位() {}
  窗口.__caoDiZhunBeiZhuangTai = 状态
  窗口.__caoDiXunHuan = {
    kaiZanTingMen: vi.fn(),
    yiYunXuZanTing: () => false,
    yiZuSai: () => 闸门.值,
  }
  new Function('window', 读('public/grass-bg/scripts/block-09.js'))(窗口)
  return { 窗口, 收到, 闸门 }
}

const 失败条目 = (收到: Array<Record<string, unknown>>) =>
  收到.filter((消息) => 消息.zhuangTai === 'shi-bai')

afterEach(() => {
  vi.useRealTimers()
  const 原描述 = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden')
  if (原描述) Object.defineProperty(document, 'hidden', 原描述)
})

describe('FP-13 草地背景就绪看门狗：按渲染进展判活，按总时长兜底', () => {
  it('渲染持续推进时越过无进展窗口也不判失败', () => {
    vi.useFakeTimers()
    const 状态: Record<string, unknown> = { zhunBei: false, jieDuan: 'dengCaoDiWenDing', xuanRanZhen: 0 }
    const { 收到 } = 建看护窗口('?zhunBeiChaoShi=5000&zongChaoShi=15000', 状态)
    for (let 次 = 0; 次 < 14; 次++) {
      状态.xuanRanZhen = Number(状态.xuanRanZhen) + 3
      vi.advanceTimersByTime(1000)
    }
    expect(失败条目(收到)).toEqual([])
    vi.advanceTimersByTime(1000)
    expect(失败条目(收到)).toHaveLength(1)
    expect(失败条目(收到)[0]?.yuanYin).toBe('chao-shi')
  })

  it('渲染停住超过无进展窗口即判失败，不拖到总上限', () => {
    vi.useFakeTimers()
    const 状态: Record<string, unknown> = { zhunBei: false, jieDuan: 'dengWu', xuanRanZhen: 7 }
    const { 收到 } = 建看护窗口('?zhunBeiChaoShi=5000&zongChaoShi=60000', 状态)
    vi.advanceTimersByTime(4900)
    expect(失败条目(收到)).toEqual([])
    vi.advanceTimersByTime(200)
    expect(失败条目(收到)).toHaveLength(1)
    expect(状态.yuanYin).toBe('chao-shi:dengWu')
  })

  it('页面隐藏期间不累计计时，回到前台后才继续计', () => {
    vi.useFakeTimers()
    const 状态: Record<string, unknown> = { zhunBei: false, jieDuan: 'dengBare', xuanRanZhen: 3 }
    const { 收到 } = 建看护窗口('?zhunBeiChaoShi=5000&zongChaoShi=60000', 状态)
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    vi.advanceTimersByTime(20000)
    expect(失败条目(收到)).toEqual([])
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    vi.advanceTimersByTime(5100)
    expect(失败条目(收到)).toHaveLength(1)
  })

  it('循环被暂停期间不累计计时，恢复后继续计', () => {
    vi.useFakeTimers()
    const 状态: Record<string, unknown> = { zhunBei: false, jieDuan: 'dengZiYuan', xuanRanZhen: 0 }
    const { 收到, 闸门 } = 建看护窗口('?zhunBeiChaoShi=5000&zongChaoShi=60000', 状态)
    闸门.值 = true
    vi.advanceTimersByTime(20000)
    expect(失败条目(收到)).toEqual([])
    闸门.值 = false
    vi.advanceTimersByTime(5100)
    expect(失败条目(收到)).toHaveLength(1)
  })

  it('背景页地址带总上限参数，缺省取站点配置里的值', async () => {
    const { gouJianCaoDiDiZhi } = await import('@/utils/CaoDiBeiJing')
    const { caoDiPeiZhi } = await import('@/config/站点配置')
    expect(gouJianCaoDiDiZhi()).toContain(
      `zongChaoShi=${encodeURIComponent(String(caoDiPeiZhi.caoDiZhunBeiZongChaoShiHaoMiao))}`,
    )
    expect(gouJianCaoDiDiZhi({ zongChaoShiHaoMiao: 12345 })).toContain('zongChaoShi=12345')
  })
})
