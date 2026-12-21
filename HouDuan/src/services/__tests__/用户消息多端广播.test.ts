import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }))
const 发送记录 = vi.hoisted(() => [] as { 房间: string; 事件: string; 载荷: unknown }[])

const 假Io = vi.hoisted(() => ({
  to: (房间: string) => ({
    emit: (事件: string, 载荷: unknown) => {
      发送记录.push({ 房间, 事件, 载荷 })
    },
  }),
}))

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))

vi.mock('../../socket/io', () => ({ huoQuIo: () => 假Io }))

vi.mock('../../redis', () => ({
  redis: {
    set: vi.fn(async () => 'OK'),
    setex: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    get: vi.fn(async () => null),
  },
  biaoJiRedisYiTanCeShiBai: vi.fn(),
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  tanCeRedisJiuXu: vi.fn(async () => false),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  daiRongDuanZhiXing: vi.fn(async (_ming: string, dong: () => Promise<unknown>) => dong()),
  gouJianRedisLianJiePeiZhi: vi.fn(() => ({ host: '127.0.0.1', port: 6379 })),
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
  jiLuSocketShiJianRenWu: vi.fn(),
  jiLuHaoGanDuBianHua: vi.fn(),
}))

vi.mock('../公开编号', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../公开编号')>()),
  huoQuJiaoSeBianHao: vi.fn(async () => 'JS0000000000000001'),
  huoQuYongHuBianHao: vi.fn(async () => 'YH0000000000000001'),
}))

import { 创建用户消息 } from '../消息'

const 角色ID = '22222222-2222-4222-8222-222222222222'
const 幂等键 = '11111111-1111-4111-8111-111111111111'

function 摆数据库(有冲突: boolean): void {
  数据库桩.query.mockImplementation(async (wenBen: string) => {
    if (wenBen.includes('FROM "角色" r') && wenBen.includes('r."用户ID"') && wenBen.includes('LEFT JOIN "游戏档案"')) {
      return { rows: [{ 用户ID: '11111111-1111-4111-8111-111111111111', 封存: false, 可继续聊天: true }] }
    }
    if (wenBen.includes('FROM "消息" m LEFT JOIN') || wenBen.includes('FROM "消息" m LEFT JOIN mf')) {
      return {
        rows: [
          {
            ID: 'm-1',
            用户ID: '11111111-1111-4111-8111-111111111111',
            角色ID,
            内容: '在吗',
            发送者: 'yonghu',
            类型: 'wenben',
            已读: false,
            已撤回: false,
            原始内容: '不该出现在广播里的运营原文',
            客户端序号: 7,
            幂等键,
            创建时间: new Date('2026-12-07T08:00:00.000Z').toISOString(),
          },
        ],
      }
    }
    return { rows: [] }
  })
  数据库桩.connect.mockImplementation(async () => ({
    query: async (wenBen: string) => {
      if (wenBen === 'BEGIN' || wenBen === 'COMMIT' || wenBen === 'ROLLBACK') {
        return { rows: [], rowCount: 0 }
      }
      if (wenBen.includes('pg_advisory_xact_lock')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('MAX("客户端序号")')) return { rows: [{ xu: 6 }], rowCount: 1 }
      if (wenBen.includes('FROM "撤回意图"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('INSERT INTO "消息"')) {
        return { rows: 有冲突 ? [] : [{ ID: 'm-1' }], rowCount: 有冲突 ? 0 : 1 }
      }
      if (wenBen.includes('WHERE "用户ID" = $1 AND "角色ID" = $2 AND "幂等键" = $3')) {
        return { rows: [{ ID: 'm-1', 内容: '在吗', 类型: 'wenben' }], rowCount: 1 }
      }
      return { rows: [], rowCount: 0 }
    },
    release: vi.fn(),
  }))
}

async function 等待广播(): Promise<void> {
  await new Promise((jieJue) => setTimeout(jieJue, 20))
}

beforeEach(() => {
  发送记录.length = 0
  vi.clearAllMocks()
})

describe('同账号多端：用户消息广播到账号房间', () => {
  it('落库成功后向 用户ID 房间推一条 用户消息，带对外编号与幂等键', async () => {
    摆数据库(false)
    const jieGuo = await 创建用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      nei_rong: '在吗',
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.cheng_gong).toBe(true)
    await 等待广播()
    expect(发送记录).toHaveLength(1)
    const 条 = 发送记录[0]
    expect(条.房间).toBe('11111111-1111-4111-8111-111111111111')
    expect(条.事件).toBe('用户消息')
    const 载荷 = 条.载荷 as { 角色ID: string; 消息列表: { id: string; hui_hua_id: string; mi_deng_jian?: string | null; neiRongYuanWen?: string | null }[] }
    expect(载荷.角色ID).toBe('JS0000000000000001')
    expect(载荷.消息列表).toHaveLength(1)
    expect(载荷.消息列表[0].id).toBe('m-1')
    expect(载荷.消息列表[0].hui_hua_id).toBe('JS0000000000000001')
    expect(载荷.消息列表[0].mi_deng_jian).toBe(幂等键)
    expect(载荷.消息列表[0].neiRongYuanWen).toBeUndefined()
  })

  it('幂等重放不重复广播', async () => {
    摆数据库(true)
    const jieGuo = await 创建用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      nei_rong: '在吗',
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.cheng_gong).toBe(true)
    await 等待广播()
    expect(发送记录).toHaveLength(0)
  })

  it('落库失败不广播', async () => {
    摆数据库(true)
    数据库桩.query.mockImplementation(async (wenBen: string) => {
      if (wenBen.includes('FROM "角色" r') && wenBen.includes('r."用户ID"') && wenBen.includes('LEFT JOIN "游戏档案"')) {
        return { rows: [{ 用户ID: '11111111-1111-4111-8111-111111111111', 封存: true, 可继续聊天: false }] }
      }
      return { rows: [] }
    })
    const jieGuo = await 创建用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      nei_rong: '在吗',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    await 等待广播()
    expect(发送记录).toHaveLength(0)
  })
})
