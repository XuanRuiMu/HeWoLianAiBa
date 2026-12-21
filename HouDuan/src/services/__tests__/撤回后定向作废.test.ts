import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'socket.io'
import type { DuiHuaLiShiXiang } from '../../types'

vi.mock('../../数据库', () => ({ 数据库: { query: vi.fn(async () => ({ rows: [] })) } }))
vi.mock('../../redis', () => ({
  redis: { get: vi.fn(async () => null), set: vi.fn(async () => 'OK'), del: vi.fn(async () => 1) },
  daiRongDuanZhiXing: vi.fn(async (_mingCheng: string, dongZuo: () => Promise<unknown>) => dongZuo()),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  tanCeRedisJiuXu: vi.fn(async () => true),
  biaoJiRedisYiTanCeShiBai: vi.fn(),
  gouJianRedisLianJiePeiZhi: vi.fn(() => ({ host: '127.0.0.1', port: 6379 })),
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuSocketShiJian: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuHaoGanDuBianHua: vi.fn(),
}))

const 历史桩 = vi.hoisted(() => ({ lieBiao: [] as DuiHuaLiShiXiang[] }))
vi.mock('../AI输入准备', async (importOriginal) => {
  const shiJi = await importOriginal<typeof import('../AI输入准备')>()
  return { ...shiJi, huoQuZuiJinDuiHuaLiShi: vi.fn(async () => 历史桩.lieBiao) }
})

import { AI回复调度器 } from '../AI回复调度器'

function 造历史(id: string, 发送者: 'yonghu' | 'jiaose', 已撤回 = false): DuiHuaLiShiXiang {
  return {
    id,
    fa_song_zhe_lei_xing: 发送者,
    fa_song_zhe_ming: 发送者 === 'jiaose' ? '糖糖' : '对方',
    nei_rong: id,
    shi_jian: '12:00',
    yi_che_hui: 已撤回,
  } as DuiHuaLiShiXiang
}

function 造调度器() {
  const emit = vi.fn()
  const io = { to: vi.fn(() => ({ emit })) } as unknown as Server
  const 调度器 = new AI回复调度器('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'E', io, 'JS3240C0103E80AE41')
  const 内部 = 调度器 as unknown as Record<string, unknown>
  return { 调度器, 内部 }
}

function 摆成处理中(内部: Record<string, unknown>, 驱动消息ID: string | null) {
  const 取消控制器 = new AbortController()
  内部.处理中 = true
  内部.当前处理ID = 5
  内部.当前驱动消息ID = 驱动消息ID
  内部.取消控制器 = 取消控制器
  return 取消控制器
}

beforeEach(() => {
  vi.clearAllMocks()
  历史桩.lieBiao = []
})

describe('撤回后只定向作废命中本轮的那一条', () => {
  it('被撤回的是本轮驱动消息：整轮作废，控制器 abort、处理中归位', async () => {
    const { 调度器, 内部 } = 造调度器()
    const 取消控制器 = 摆成处理中(内部, 'm-2')

    await expect(调度器.作废回合('m-2')).resolves.toBe(true)

    expect(取消控制器.signal.aborted).toBe(true)
    expect(内部.处理中).toBe(false)
    expect(内部.当前处理ID).toBeGreaterThan(5)
  })

  it('合并回合没有驱动消息、被撤回的是焦点内最后一条用户消息：同样作废', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [造历史('m-1', 'yonghu'), 造历史('m-2', 'yonghu'), 造历史('m-3', 'yonghu')]
    const 取消控制器 = 摆成处理中(内部, null)

    await expect(调度器.作废回合('m-3')).resolves.toBe(true)

    expect(取消控制器.signal.aborted).toBe(true)
    expect(内部.处理中).toBe(false)
  })

  it('被撤回的不是焦点末条用户消息：什么都不做，本轮照常生成', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [造历史('m-1', 'yonghu'), 造历史('m-2', 'yonghu'), 造历史('m-3', 'yonghu')]
    const 取消控制器 = 摆成处理中(内部, null)

    await expect(调度器.作废回合('m-1')).resolves.toBe(false)

    expect(取消控制器.signal.aborted).toBe(false)
    expect(内部.处理中).toBe(true)
    expect(内部.当前处理ID).toBe(5)
  })

  it('本轮已经收尾、处理中为 false 时撤回旧消息不产生任何副作用', async () => {
    const { 调度器, 内部 } = 造调度器()
    内部.处理中 = false
    内部.当前处理ID = 5

    await expect(调度器.作废回合('m-1')).resolves.toBe(false)

    expect(内部.当前处理ID).toBe(5)
  })
})

async function 等微任务(ciShu = 12) {
  for (let ci = 0; ci < ciShu; ci++) await Promise.resolve()
}

function 刮续答调用(调度器: AI回复调度器) {
  const 续答 = vi.fn(async () => undefined)
  ;(调度器 as unknown as Record<string, unknown>).处理用户消息 = 续答
  return 续答
}

describe('撤回驱动消息后同批后续消息继续作答', () => {
  it('撤回驱动消息、同批还有后续用户消息时续答一次，且只续答一次', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [造历史('m-1', 'yonghu', true), 造历史('m-2', 'yonghu')]
    摆成处理中(内部, 'm-1')
    const 续答 = 刮续答调用(调度器)

    await expect(调度器.作废回合('m-1')).resolves.toBe(true)
    await 等微任务()

    expect(续答).toHaveBeenCalledTimes(1)
    expect(续答).toHaveBeenCalledWith('m-2')

    await 调度器.作废回合('m-1')
    await 等微任务()
    expect(续答).toHaveBeenCalledTimes(1)
  })

  it('合并且撤回的是焦点末条时，续答段首那条未撤回的用户消息', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [
      造历史('m-1', 'yonghu'),
      造历史('m-2', 'yonghu', true),
    ]
    摆成处理中(内部, null)
    const 续答 = 刮续答调用(调度器)

    await expect(调度器.作废回合('m-2')).resolves.toBe(true)
    await 等微任务()

    expect(续答).toHaveBeenCalledTimes(1)
    expect(续答).toHaveBeenCalledWith('m-1')
  })

  it('撤回后最后一条是角色回复时不再续答，避免重复回答老问题', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [造历史('m-1', 'yonghu', true), 造历史('r-1', 'jiaose')]
    摆成处理中(内部, 'm-1')
    const 续答 = 刮续答调用(调度器)

    await expect(调度器.作废回合('m-1')).resolves.toBe(true)
    await 等微任务()

    expect(续答).not.toHaveBeenCalled()
  })

  it('没命中本轮的撤回不安排续答', async () => {
    const { 调度器, 内部 } = 造调度器()
    历史桩.lieBiao = [造历史('m-1', 'yonghu'), 造历史('m-2', 'yonghu')]
    摆成处理中(内部, null)
    const 续答 = 刮续答调用(调度器)

    await expect(调度器.作废回合('m-1')).resolves.toBe(false)
    await 等微任务()

    expect(续答).not.toHaveBeenCalled()
  })
})
