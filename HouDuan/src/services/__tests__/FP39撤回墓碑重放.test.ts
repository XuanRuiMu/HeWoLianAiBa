import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }))

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))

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

vi.mock('../../services/公开编号', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/公开编号')>()),
  huoQuJiaoSeBianHao: vi.fn(async () => 'JS0000000000000001'),
  huoQuYongHuBianHao: vi.fn(async () => 'YH0000000000000001'),
}))

import { 创建用户消息 } from '../消息'

const 角色ID = '22222222-2222-4222-8222-222222222222'
const 幂等键 = '11111111-1111-4111-8111-111111111111'

interface 执行记录 {
  插入消息: number
  墓碑探针: number
}

function 摆数据库(有墓碑: boolean): 执行记录 {
  const 记录: 执行记录 = { 插入消息: 0, 墓碑探针: 0 }
  数据库桩.query.mockImplementation(async (wenBen: string) => {
    if (wenBen.includes('FROM "角色" r') && wenBen.includes('r."用户ID"') && wenBen.includes('LEFT JOIN "游戏档案"')) {
      return { rows: [{ 用户ID: '11111111-1111-4111-8111-111111111111', 封存: false, 可继续聊天: true }] }
    }
    if (wenBen.includes('FROM "消息" m LEFT JOIN')) {
      return {
        rows: [
          {
            ID: 'm-1',
            用户ID: '11111111-1111-4111-8111-111111111111',
            角色ID,
            内容: '重新发一次',
            发送者: 'yonghu',
            类型: 'wenben',
            已读: false,
            已撤回: false,
            客户端序号: 7,
            幂等键,
            创建时间: new Date().toISOString(),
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
      if (wenBen.includes('FROM "撤回意图"')) {
        记录.墓碑探针 += 1
        return { rows: 有墓碑 ? [{ '?column?': 1 }] : [], rowCount: 有墓碑 ? 1 : 0 }
      }
      if (wenBen.includes('INSERT INTO "消息"')) {
        记录.插入消息 += 1
        return { rows: [{ ID: 'm-1' }], rowCount: 1 }
      }
      return { rows: [], rowCount: 0 }
    },
    release: vi.fn(),
  }))
  return 记录
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('撤回墓碑：硬删后同幂等键重放被存储层拒绝', () => {
  it('幂等键命中墓碑时直接拒绝，不插入消息行', async () => {
    const 记录 = 摆数据库(true)
    const jieGuo = await 创建用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      nei_rong: '重新发一次',
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(409)
    expect(jieGuo.ti_shi).toBe('这条消息已经撤回过了，不能再次发送')
    expect(记录.墓碑探针).toBe(1)
    expect(记录.插入消息).toBe(0)
  })

  it('墓碑没有命中时照常落库', async () => {
    const 记录 = 摆数据库(false)
    const jieGuo = await 创建用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      nei_rong: '重新发一次',
      mi_deng_jian: 幂等键,
    })
    expect(记录.墓碑探针).toBe(1)
    expect(记录.插入消息).toBe(1)
    expect(jieGuo.cheng_gong).toBe(true)
  })

  it('不存在幂等键时不探墓碑，也不写墓碑', async () => {
    const 记录 = 摆数据库(true)
    await 创建用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      nei_rong: '没有幂等键',
    })
    expect(记录.墓碑探针).toBe(0)
    expect(记录.插入消息).toBe(1)
  })
})
