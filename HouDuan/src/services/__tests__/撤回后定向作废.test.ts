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
  const 调度器 = new AI回复调度器('j-1', 'u-1', 'E', io)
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
