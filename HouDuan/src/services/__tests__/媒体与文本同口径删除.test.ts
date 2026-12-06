import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'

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
  huoQuIo: vi.fn(() => ({ to: () => 发射器 })),
  sheZhiIo: vi.fn(),
}))

vi.mock('../公开编号', () => ({
  huoQuJiaoSeBianHao: vi.fn(async () => 'dui-wai-1'),
}))

import { redis } from '../../redis'
import { 作废未送达用户消息, 删除会话消息 } from '../消息'
import { 清空调度器在途登记, 登记会话调度器 } from '../调度器在途登记'

const 临时根 = fs.mkdtempSync(path.join(os.tmpdir(), 'meiti-tongkeng-'))
process.env.MEI_TI_CUN_CHU_GEN_MU_LU = 临时根

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色A = '22222222-2222-4222-8222-222222222222'
const 角色B = '33333333-3333-4333-8333-333333333333'
const 媒体A = '44444444-4444-4444-8444-444444444444'
const 媒体B = '55555555-5555-4555-8555-555555555555'
const 幂等键 = '66666666-6666-4666-8666-666666666666'
const 媒体C = '77777777-7777-4777-8777-777777777777'
const ShaC = 'c'.repeat(64)
const 语句记录: string[] = []
const ShaA = 'a'.repeat(64)
const ShaB = 'b'.repeat(64)

interface 消息行 {
  ID: string
  用户ID: string
  角色ID: string
  发送者: string
  幂等键?: string | null
  已读: boolean
  已撤回?: boolean
  媒体ID?: string | null
  内容块?: unknown
  创建时间: string
  客户端序号: number
  类型: string
}

interface 媒体行 {
  ID: string
  SHA256: string
}

interface 库状态 {
  消息: 消息行[]
  媒体: 媒体行[]
  好友媒体: Set<string>
  好友内容块媒体?: Set<string>
  表情媒体: Set<string>
}

function 落盘(sha: string): string {
  const luJing = path.join(临时根, sha.slice(0, 2), sha)
  fs.mkdirSync(path.dirname(luJing), { recursive: true })
  fs.writeFileSync(luJing, 'x')
  return luJing
}

function 摆库(状态: 库状态, 所有者 = 用户ID): void {
  数据库桩.query.mockImplementation(async (wenBen: string, canShu?: unknown[]) => {
    if (wenBen.includes('FROM "角色" WHERE "ID" = $1')) {
      return { rows: [{ 用户ID: 所有者, 封存: false, 可继续聊天: true, 结局状态: null, 是否渣型: false, 性别: null, 结局文案: null }] }
    }
    if (wenBen.includes('SELECT 1 FROM "媒体文件" WHERE "SHA256" = $1')) {
      const sha = String(canShu?.[0])
      const shu = 状态.媒体.filter((hang) => hang.SHA256 === sha).length
      return { rows: shu > 0 ? [{ 1: 1 }] : [], rowCount: shu }
    }
    return { rows: [], rowCount: 0 }
  })

  数据库桩.connect.mockImplementation(async () => ({
    query: async (wenBen: string, canShu?: unknown[]) => {
      语句记录.push(wenBen)
      if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(wenBen)) return { rows: [], rowCount: 0 }
      if (wenBen.includes('pg_advisory_xact_lock')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('FOR UPDATE')) {
        const hang = 状态.消息.find((xing) => xing.幂等键 === canShu?.[2] && xing.发送者 === 'yonghu' && !xing.已撤回)
        return { rows: hang ? [hang] : [], rowCount: hang ? 1 : 0 }
      }
      if (wenBen.includes(`"发送者" = 'jiaose'`)) {
        const shu = 状态.消息.filter((xing) => xing.发送者 === 'jiaose').length
        return { rows: [{ shu }], rowCount: 1 }
      }
      if (wenBen.startsWith('DELETE FROM "消息" WHERE "ID" = $1')) {
        const wei = 状态.消息.findIndex((xing) => xing.ID === canShu?.[0])
        if (wei >= 0) 状态.消息.splice(wei, 1)
        return { rows: [], rowCount: wei >= 0 ? 1 : 0 }
      }
      if (wenBen.includes('INSERT INTO "撤回意图"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('SET "已撤回" = true')) {
        const hang = 状态.消息.find((xing) => xing.ID === canShu?.[0])
        if (hang) hang.已撤回 = true
        return { rows: [], rowCount: hang ? 1 : 0 }
      }
      if (wenBen.includes('SELECT "媒体ID", "内容块" FROM "消息"')) {
        const rows = 状态.消息
          .filter((xing) => xing.用户ID === canShu?.[0] && xing.角色ID === canShu?.[1])
          .filter((xing) => xing.媒体ID != null || xing.内容块 != null)
          .map((xing) => ({ 媒体ID: xing.媒体ID ?? null, 内容块: xing.内容块 ?? null }))
        return { rows, rowCount: rows.length }
      }
      if (wenBen.includes(`DELETE FROM "消息" WHERE "用户ID" = $1 AND "角色ID" = $2`)) {
        const qian = 状态.消息.length
        状态.消息 = 状态.消息.filter((xing) => !(xing.用户ID === canShu?.[0] && xing.角色ID === canShu?.[1]))
        return { rows: [], rowCount: qian - 状态.消息.length }
      }
      if (wenBen.includes('SELECT DISTINCT "媒体ID"')) {
        const daiXuan = new Set((canShu?.[0] as string[]) ?? [])
        const yinYong = new Set<string>()
        for (const hang of 状态.消息) {
          if (hang.媒体ID && daiXuan.has(String(hang.媒体ID))) yinYong.add(String(hang.媒体ID))
          if (!Array.isArray(hang.内容块)) continue
          for (const kuai of hang.内容块) {
            const meiTiId = (kuai as Record<string, unknown> | null)?.mei_ti_id
            if (typeof meiTiId === 'string' && daiXuan.has(meiTiId)) yinYong.add(meiTiId)
          }
        }
        for (const meiTiId of 状态.好友媒体) if (daiXuan.has(meiTiId)) yinYong.add(meiTiId)
        for (const meiTiId of 状态.好友内容块媒体 ?? []) if (daiXuan.has(meiTiId)) yinYong.add(meiTiId)
        for (const meiTiId of 状态.表情媒体) if (daiXuan.has(meiTiId)) yinYong.add(meiTiId)
        return { rows: [...yinYong].map((ID) => ({ ID })), rowCount: yinYong.size }
      }
      if (wenBen.includes('DELETE FROM "媒体文件"')) {
        const daiXuan = new Set((canShu?.[0] as string[]) ?? [])
        const jinZhi = new Set((canShu?.[1] as string[]) ?? [])
        const keShan = 状态.媒体.filter((hang) => daiXuan.has(hang.ID) && !jinZhi.has(hang.ID))
        const shanJiHe = new Set(keShan.map((hang) => hang.ID))
        状态.媒体 = 状态.媒体.filter((hang) => !shanJiHe.has(hang.ID))
        return { rows: keShan.map((hang) => ({ SHA256: hang.SHA256 })), rowCount: keShan.length }
      }
      return { rows: [], rowCount: 0 }
    },
    release: vi.fn(),
  }))
}

function 造行(buFen: Partial<消息行> = {}): 消息行 {
  return {
    ID: 'm-1',
    用户ID,
    角色ID: 角色A,
    发送者: 'yonghu',
    幂等键,
    已读: false,
    创建时间: new Date().toISOString(),
    客户端序号: 1,
    类型: 'tuPian',
    ...buFen,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  语句记录.length = 0
  清空调度器在途登记()
})

afterAll(() => {
  delete process.env.MEI_TI_CUN_CHU_GEN_MU_LU
  fs.rmSync(临时根, { recursive: true, force: true })
})

describe('作废未送达：媒体与文本同口径', () => {
  it('发图后发送中撤回，消息行、媒体行与磁盘文件一并消失', async () => {
    const 文件 = 落盘(ShaA)
    const 状态: 库状态 = {
      消息: [造行({ 媒体ID: 媒体A })],
      媒体: [{ ID: 媒体A, SHA256: ShaA }],
      好友媒体: new Set(),
      表情媒体: new Set(),
    }
    摆库(状态)
    expect(fs.existsSync(文件)).toBe(true)

    const 结果 = await 作废未送达用户消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A, mi_deng_jian: 幂等键 })

    expect(结果.shan_chu).toBe(true)
    expect(结果.xing_shu).toBe(1)
    expect(状态.消息).toHaveLength(0)
    expect(状态.媒体).toHaveLength(0)
    expect(fs.existsSync(文件)).toBe(false)
  })

  it('同一媒体仍被其它消息引用时，只删消息行并保留媒体与文件', async () => {
    const 文件 = 落盘(ShaA)
    const 状态: 库状态 = {
      消息: [造行({ 媒体ID: 媒体A }), 造行({ ID: 'm-2', 角色ID: 角色B, 发送者: 'yonghu', 媒体ID: 媒体A, 幂等键: null })],
      媒体: [{ ID: 媒体A, SHA256: ShaA }],
      好友媒体: new Set(),
      表情媒体: new Set(),
    }
    摆库(状态)

    const 结果 = await 作废未送达用户消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A, mi_deng_jian: 幂等键 })

    expect(结果.shan_chu).toBe(true)
    expect(状态.消息.map((hang) => hang.ID)).toEqual(['m-2'])
    expect(状态.媒体).toHaveLength(1)
    expect(fs.existsSync(文件)).toBe(true)
  })
})

describe('删除会话：连带清理非文本资源', () => {
  it('删除会话后该会话消息、媒体行与文件消失，其它会话不受影响', async () => {
    const 文件A = 落盘(ShaA)
    const 文件B = 落盘(ShaB)
    const 状态: 库状态 = {
      消息: [
        造行({ ID: 'a-1', 媒体ID: 媒体A }),
        造行({ ID: 'a-2', 发送者: 'jiaose', 类型: 'wenben', 媒体ID: null, 幂等键: null, 内容块: null }),
        造行({ ID: 'b-1', 角色ID: 角色B, 媒体ID: 媒体B, 幂等键: null }),
      ],
      媒体: [
        { ID: 媒体A, SHA256: ShaA },
        { ID: 媒体B, SHA256: ShaB },
      ],
      好友媒体: new Set(),
      表情媒体: new Set(),
    }
    摆库(状态)

    const 结果 = await 删除会话消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A })

    expect(结果.cheng_gong).toBe(true)
    expect(结果.shan_chu_xiao_xi_shu).toBe(2)
    expect(结果.shan_chu_mei_ti_shu).toBe(1)
    expect(结果.shan_chu_wen_jian_shu).toBe(1)
    expect(状态.消息.map((hang) => hang.ID)).toEqual(['b-1'])
    expect(状态.媒体.map((hang) => hang.ID)).toEqual([媒体B])
    expect(fs.existsSync(文件A)).toBe(false)
    expect(fs.existsSync(文件B)).toBe(true)
  })

  it('删除会话后回退消息总数统计缓存', async () => {
    const 状态: 库状态 = { 消息: [造行({ ID: 'a-1' })], 媒体: [], 好友媒体: new Set(), 表情媒体: new Set() }
    摆库(状态)

    await 删除会话消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A })

    expect(redis.del).toHaveBeenCalledWith(`xiao_xi_zong_shu:${用户ID}:${角色A}`)
  })
})

describe('媒体回收 SQL 与真实库类型对齐', () => {
  it('四路 ID 全部按 text 对齐，好友消息内容块也在扫描范围内', async () => {
    const 状态: 库状态 = {
      消息: [造行({ 媒体ID: 媒体A })],
      媒体: [{ ID: 媒体A, SHA256: ShaA }],
      好友媒体: new Set(),
      表情媒体: new Set(),
    }
    摆库(状态)

    await 作废未送达用户消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A, mi_deng_jian: 幂等键 })

    const 回收语句 = 语句记录.find((wenBen) => wenBen.includes('SELECT DISTINCT "媒体ID"'))
    expect(回收语句).toBeTruthy()
    const 语句 = String(回收语句)
    expect(语句.match(/"媒体ID"::text AS "ID"/g) ?? []).toHaveLength(3)
    expect(语句).not.toMatch(/(?<!::text) AS "ID" FROM "消息"/)
    expect(语句).toContain('FROM "好友消息" hm')
    expect(语句).toContain('jsonb_array_elements(')
    expect((语句.match(/kuai->>'mei_ti_id' = ANY\(\$1::text\[\]\)/g) ?? [])).toHaveLength(2)
  })
})

describe('好友消息内容块引用同一媒体', () => {
  it('好友消息内容块引用了同一媒体，作废后媒体行与文件都必须保留', async () => {
    const 文件 = 落盘(ShaA)
    const 状态: 库状态 = {
      消息: [造行({ 媒体ID: 媒体A })],
      媒体: [{ ID: 媒体A, SHA256: ShaA }],
      好友媒体: new Set(),
      好友内容块媒体: new Set([媒体A]),
      表情媒体: new Set(),
    }
    摆库(状态)

    const 结果 = await 作废未送达用户消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A, mi_deng_jian: 幂等键 })

    expect(结果.shan_chu).toBe(true)
    expect(状态.消息).toHaveLength(0)
    expect(状态.媒体.map((hang) => hang.ID)).toEqual([媒体A])
    expect(fs.existsSync(文件)).toBe(true)
  })
})

describe('多图消息只回收一张的缺口', () => {
  it('内容块里的三张图在作废后全部回收，不留下死 id', async () => {
    const 文件A = 落盘(ShaA)
    const 文件B = 落盘(ShaB)
    const 文件C = 落盘(ShaC)
    const 状态: 库状态 = {
      消息: [
        造行({
          媒体ID: 媒体A,
          内容块: [
            { lei_xing: 'tupian', mei_ti_id: 媒体A },
            { lei_xing: 'tupian', mei_ti_id: 媒体B },
            { lei_xing: 'tupian', mei_ti_id: 媒体C },
          ],
        }),
      ],
      媒体: [
        { ID: 媒体A, SHA256: ShaA },
        { ID: 媒体B, SHA256: ShaB },
        { ID: 媒体C, SHA256: ShaC },
      ],
      好友媒体: new Set(),
      表情媒体: new Set(),
    }
    摆库(状态)

    const 结果 = await 作废未送达用户消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A, mi_deng_jian: 幂等键 })

    expect(结果.shan_chu).toBe(true)
    expect(状态.媒体).toHaveLength(0)
    expect(fs.existsSync(文件A)).toBe(false)
    expect(fs.existsSync(文件B)).toBe(false)
    expect(fs.existsSync(文件C)).toBe(false)
  })
})

describe('删除会话先作废在途 AI 回合', () => {
  it('删除会话时先重置该会话的调度器，让在途落库走已作废撤回路径', async () => {
    const 状态: 库状态 = {
      消息: [造行({ ID: 'a-1' })],
      媒体: [],
      好友媒体: new Set(),
      表情媒体: new Set(),
    }
    摆库(状态)
    const 调度器桩 = { 重置: vi.fn() }
    登记会话调度器(调度器桩, 用户ID, 角色A)

    await 删除会话消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A })

    expect(调度器桩.重置).toHaveBeenCalledTimes(1)
  })

  it('只作废本会话的调度器，别的会话的在途回合不受影响', async () => {
    const 状态: 库状态 = {
      消息: [造行({ ID: 'a-1' })],
      媒体: [],
      好友媒体: new Set(),
      表情媒体: new Set(),
    }
    摆库(状态)
    const 本会话 = { 重置: vi.fn() }
    const 别的会话 = { 重置: vi.fn() }
    登记会话调度器(本会话, 用户ID, 角色A)
    登记会话调度器(别的会话, 用户ID, 角色B)

    await 删除会话消息({ yong_hu_id: 用户ID, jiao_se_id: 角色A })

    expect(本会话.重置).toHaveBeenCalledTimes(1)
    expect(别的会话.重置).not.toHaveBeenCalled()
  })
})
