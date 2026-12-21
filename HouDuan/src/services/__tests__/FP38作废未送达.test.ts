import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }))
const 发射器 = vi.hoisted(() => ({ emit: vi.fn() }))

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
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: vi.fn(() => ({ to: () => 发射器 }),),
  sheZhiIo: vi.fn(),
}))

vi.mock('../公开编号', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../公开编号')>()),
  huoQuJiaoSeBianHao: vi.fn(async () => 'JS0000000000000001'),
}))

import { jiLuXiaoXiCaoZuo } from '../../utils/debug日志'
import { 作废未送达用户消息 } from '../消息'

const 角色ID = '22222222-2222-4222-8222-222222222222'
const 幂等键 = '11111111-1111-4111-8111-111111111111'

interface 场景 {
  所有者?: string
  行?: Record<string, unknown> | null
  后续角色条数?: number
}

interface 执行记录 {
  硬删: number
  软撤回: number
  墓碑: number
}

function 造行(buFen: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ID: 'm-1',
    类型: 'wenben',
    已读: false,
    创建时间: new Date().toISOString(),
    客户端序号: 3,
    ...buFen,
  }
}

function 摆数据库(场景: 场景): 执行记录 {
  const 记录: 执行记录 = { 硬删: 0, 软撤回: 0, 墓碑: 0 }
  const 行 = 场景.行 === undefined ? 造行() : 场景.行
  数据库桩.query.mockImplementation(async (wenBen: string) => {
    if (wenBen.includes('FROM "角色" r') && wenBen.includes('r."用户ID"') && wenBen.includes('LEFT JOIN "游戏档案"')) {
      return { rows: [{ 用户ID: 场景.所有者 ?? '11111111-1111-4111-8111-111111111111' }] }
    }
    return { rows: [] }
  })
  数据库桩.connect.mockImplementation(async () => ({
    query: async (wenBen: string) => {
      if (wenBen === 'BEGIN' || wenBen === 'COMMIT' || wenBen === 'ROLLBACK') {
        return { rows: [], rowCount: 0 }
      }
      if (wenBen.includes('pg_advisory_xact_lock')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('FOR UPDATE')) {
        return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
      }
      if (wenBen.includes(`"发送者" = 'jiaose'`)) {
        return { rows: [{ shu: 场景.后续角色条数 ?? 0 }], rowCount: 1 }
      }
      if (wenBen.startsWith('DELETE FROM "消息"')) {
        记录.硬删 += 1
        return { rows: [], rowCount: 1 }
      }
      if (wenBen.includes('INSERT INTO "撤回意图"')) {
        记录.墓碑 += 1
        return { rows: [], rowCount: 1 }
      }
      if (wenBen.includes('SET "已撤回" = true')) {
        记录.软撤回 += 1
        return { rows: [], rowCount: 1 }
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

describe('作废未送达：服务端零痕迹', () => {
  it('他人角色返回 403，且不进入事务', async () => {
    摆数据库({ 所有者: '22222222-2222-4222-8222-222222222222' })
    const jieGuo = await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(403)
    expect(数据库桩.connect).not.toHaveBeenCalled()
  })

  it('非法幂等键返回 400，不进入事务', async () => {
    摆数据库({})
    const jieGuo = await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: '不是UUID',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(400)
    expect(数据库桩.connect).not.toHaveBeenCalled()
  })

  it('超出撤回窗口返回 0 行，既不删也不撤回', async () => {
    const 记录 = 摆数据库({
      行: 造行({ 创建时间: new Date(Date.now() - 3 * 60 * 1000).toISOString() }),
    })
    const jieGuo = await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.xing_shu).toBe(0)
    expect(jieGuo.ming_zhong).toBe(false)
    expect(jieGuo.yuan_yin).toBe('chao_chuang_kou')
    expect(jieGuo.shan_chu).toBe(false)
    expect(jieGuo.che_hui).toBe(false)
    expect(记录.硬删).toBe(0)
    expect(记录.软撤回).toBe(0)
    expect(记录.墓碑).toBe(0)
  })

  it('幂等键查不到行时返回 0 行，不泄露其它会话', async () => {
    摆数据库({ 行: null })
    const jieGuo = await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.xing_shu).toBe(0)
    expect(jieGuo.ming_zhong).toBe(false)
    expect(jieGuo.yuan_yin).toBe('wei_ming_zhong')
  })

  it('已读为 true 时回落软撤回，并推送带幂等键的撤回事件', async () => {
    const 记录 = 摆数据库({ 行: 造行({ 已读: true }) })
    const jieGuo = await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.shan_chu).toBe(false)
    expect(jieGuo.che_hui).toBe(true)
    expect(jieGuo.xing_shu).toBe(1)
    expect(记录.硬删).toBe(0)
    expect(记录.软撤回).toBe(1)
    expect(发射器.emit).toHaveBeenCalledWith('消息撤回', {
      hui_hua_id: 'JS0000000000000001',
      xiao_xi_id: 'm-1',
      fa_song_zhe_lei_xing: 'yonghu',
      mi_deng_jian: 幂等键,
    })
    expect(jiLuXiaoXiCaoZuo).toHaveBeenCalled()
  })

  it('之后已有角色回复时回落软撤回，不硬删', async () => {
    const 记录 = 摆数据库({ 行: 造行(), 后续角色条数: 1 })
    const jieGuo = await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.shan_chu).toBe(false)
    expect(jieGuo.che_hui).toBe(true)
    expect(记录.硬删).toBe(0)
    expect(记录.软撤回).toBe(1)
  })

  it('未读且无后续角色回复时硬删，不写审计，只广播一条不带内容的删除事件', async () => {
    const 记录 = 摆数据库({ 行: 造行() })
    const jieGuo = await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.shan_chu).toBe(true)
    expect(jieGuo.che_hui).toBe(false)
    expect(jieGuo.xing_shu).toBe(1)
    expect(jieGuo.xiao_xi_id).toBe('m-1')
    expect(记录.硬删).toBe(1)
    expect(记录.软撤回).toBe(0)
    expect(jiLuXiaoXiCaoZuo).not.toHaveBeenCalled()
    expect(发射器.emit).toHaveBeenCalledTimes(1)
    const [shiJianMing, fuZai] = 发射器.emit.mock.calls[0] as [string, Record<string, unknown>]
    expect(shiJianMing).toBe('消息撤回')
    expect(fuZai).toEqual({
      hui_hua_id: 'JS0000000000000001',
      xiao_xi_id: 'm-1',
      fa_song_zhe_lei_xing: 'yonghu',
      mi_deng_jian: 幂等键,
      shan_chu: true,
    })
  })

  it('硬删成功后在同一事务里写幂等键墓碑', async () => {
    const 记录 = 摆数据库({ 行: 造行() })
    await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: 幂等键,
    })
    expect(记录.墓碑).toBe(1)
  })

  it('软撤回与超窗不写墓碑，行还在时幂等冲突照常由唯一约束守住', async () => {
    const 已读记录 = 摆数据库({ 行: 造行({ 已读: true }) })
    await 作废未送达用户消息({ yong_hu_id: '11111111-1111-4111-8111-111111111111', jiao_se_id: 角色ID, mi_deng_jian: 幂等键 })
    expect(已读记录.墓碑).toBe(0)

    const 超窗记录 = 摆数据库({
      行: 造行({ 创建时间: new Date(Date.now() - 3 * 60 * 1000).toISOString() }),
    })
    await 作废未送达用户消息({ yong_hu_id: '11111111-1111-4111-8111-111111111111', jiao_se_id: 角色ID, mi_deng_jian: 幂等键 })
    expect(超窗记录.墓碑).toBe(0)
  })

  it('带媒体的消息与文本同口径硬删，不再回落软撤回', async () => {
    const 记录 = 摆数据库({ 行: 造行({ 媒体ID: '11111111-1111-4111-8111-111111111111' }) })
    const jieGuo = await 作废未送达用户消息({
      yong_hu_id: '11111111-1111-4111-8111-111111111111',
      jiao_se_id: 角色ID,
      mi_deng_jian: 幂等键,
    })
    expect(jieGuo.ming_zhong).toBe(true)
    expect(jieGuo.shan_chu).toBe(true)
    expect(jieGuo.che_hui).toBe(false)
    expect(记录.硬删).toBe(1)
    expect(记录.软撤回).toBe(0)
    expect(记录.墓碑).toBe(1)
  })
})
