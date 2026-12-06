import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import crypto from 'crypto'
import fs from 'fs'
import os from 'os'
import path from 'path'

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

vi.mock('../公开编号', () => ({
  huoQuJiaoSeBianHao: vi.fn(async () => 'dui-wai-zhen-ku'),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: vi.fn(() => null),
  sheZhiIo: vi.fn(),
}))

import { 数据库 } from '../../数据库'
import { huiShouWuYinYongMeiTi } from '../媒体存储'
import { 作废未送达用户消息, 删除会话消息 } from '../消息'
import { 清空调度器在途登记 } from '../调度器在途登记'

const 临时根 = fs.mkdtempSync(path.join(os.tmpdir(), 'meiti-zhenku-'))
process.env.MEI_TI_CUN_CHU_GEN_MU_LU = 临时根

const 用户A = crypto.randomUUID()
const 用户B = crypto.randomUUID()
const 角色A = crypto.randomUUID()
const 角色B = crypto.randomUUID()

function 新SHA(): string {
  return crypto.randomBytes(32).toString('hex')
}

function 落盘(sha: string): string {
  const luJing = path.join(临时根, sha.slice(0, 2), sha)
  fs.mkdirSync(path.dirname(luJing), { recursive: true })
  fs.writeFileSync(luJing, 'zhen-ku')
  return luJing
}

async function 建媒体(上传者: string, sha: string): Promise<string> {
  const jieGuo = await 数据库.query(
    `INSERT INTO "媒体文件" ("SHA256", "原始文件名", "MIME", "大小字节", "类别", "上传者ID")
     VALUES ($1, $2, 'image/png', 1, 'tupian', $3) RETURNING "ID"`,
    [sha, `${sha.slice(0, 8)}.png`, 上传者],
  )
  return String(jieGuo.rows[0].ID)
}

async function 事务内媒体行数(
  执行者: { query(语句: string, 参数?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> },
  ids: readonly string[],
): Promise<number> {
  const jieGuo = await 执行者.query(
    `SELECT COUNT(*)::int AS shu FROM "媒体文件" WHERE "ID" = ANY($1::uuid[])`,
    [ids],
  )
  return Number(jieGuo.rows[0]?.shu ?? 0)
}

async function 媒体行数(ids: readonly string[]): Promise<number> {
  const jieGuo = await 数据库.query(
    `SELECT COUNT(*)::int AS shu FROM "媒体文件" WHERE "ID" = ANY($1::uuid[])`,
    [ids],
  )
  return Number(jieGuo.rows[0].shu)
}

async function 清理夹具(): Promise<void> {
  await 数据库.query(`DELETE FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [[用户A, 用户B]])
}

let 可连库 = false
try {
  await 数据库.query('SELECT 1')
  可连库 = true
} catch {
  可连库 = false
}

beforeAll(async () => {
  if (!可连库) return
  await 清理夹具()
  await 数据库.query(`INSERT INTO "用户编号" ("ID") VALUES ($1), ($2)`, [用户A, 用户B])
  await 数据库.query(
    `INSERT INTO "角色" ("ID", "用户ID", "名字", "性别") VALUES ($1, $2, '真库测试甲', 'nv'), ($3, $4, '真库测试乙', 'nan')`,
    [角色A, 用户A, 角色B, 用户B],
  )
})

afterAll(async () => {
  if (可连库) await 清理夹具().catch(() => undefined)
  await 数据库.end().catch(() => undefined)
  delete process.env.MEI_TI_CUN_CHU_GEN_MU_LU
  fs.rmSync(临时根, { recursive: true, force: true })
})

describe.skipIf(!可连库)('媒体回收在真实 PostgreSQL 上可执行', () => {
  it('四路引用扫描不报类型错误，好友消息内容块算引用', async () => {
    const sha删 = 新SHA()
    const sha消息块 = 新SHA()
    const sha好友块 = 新SHA()
    const sha表情 = 新SHA()
    const sha无引用 = 新SHA()
    const 媒体删 = await 建媒体(用户A, sha删)
    const 媒体消息块 = await 建媒体(用户A, sha消息块)
    const 媒体好友块 = await 建媒体(用户B, sha好友块)
    const 媒体表情 = await 建媒体(用户A, sha表情)
    const 媒体无引用 = await 建媒体(用户A, sha无引用)

    const 客户端 = await 数据库.connect()
    try {
      await 客户端.query('BEGIN')
      await 客户端.query(
        `INSERT INTO "消息" ("ID", "用户ID", "角色ID", "内容", "发送者", "类型", "内容块")
         VALUES ($1, $2, $3, '', 'yonghu', 'tuPian', $4::jsonb)`,
        [crypto.randomUUID(), 用户A, 角色A, JSON.stringify([{ lei_xing: 'tupian', mei_ti_id: 媒体消息块 }])],
      )
      await 客户端.query(
        `INSERT INTO "好友消息" ("发送者ID", "接收者ID", "内容", "类型", "内容块")
         VALUES ($1, $2, '', 'tuPian', $3::jsonb)`,
        [用户A, 用户B, JSON.stringify([{ lei_xing: 'tupian', mei_ti_id: 媒体好友块 }])],
      )
      await 客户端.query(
        `INSERT INTO "用户表情" ("用户ID", "媒体ID", "短名", "排序") VALUES ($1, $2, 'zhenku', 0)`,
        [用户A, 媒体表情],
      )

      const 结果 = await huiShouWuYinYongMeiTi(客户端, [媒体删, 媒体消息块, 媒体好友块, 媒体表情, 媒体无引用])

      expect(结果.shan_chu_hang_shu).toBe(2)
      expect([...结果.dai_qing_wen_jian].sort()).toEqual([sha删, sha无引用].sort())
      expect(await 事务内媒体行数(客户端, [媒体删, 媒体无引用])).toBe(0)
      expect(await 事务内媒体行数(客户端, [媒体消息块, 媒体好友块, 媒体表情])).toBe(3)
    } finally {
      await 客户端.query('ROLLBACK').catch(() => undefined)
      客户端.release()
      await 数据库.query(
        `DELETE FROM "好友消息" WHERE "发送者ID" = $1 AND "接收者ID" = $2`,
        [用户A, 用户B],
      )
      await 数据库.query(`DELETE FROM "用户表情" WHERE "用户ID" = $1`, [用户A])
      await 数据库.query(`DELETE FROM "消息" WHERE "用户ID" = $1`, [用户A])
      await 数据库.query(`DELETE FROM "媒体文件" WHERE "ID" = ANY($1::uuid[])`, [
        [媒体删, 媒体消息块, 媒体好友块, 媒体表情, 媒体无引用],
      ])
    }
  })
})

describe.skipIf(!可连库)('带媒体的作废与删除会话在真实库上跑通', () => {
  it('作废未送达一条三图消息：消息行、三条媒体行与文件全部回收', async () => {
    const shaA = 新SHA()
    const shaB = 新SHA()
    const shaC = 新SHA()
    const 文件A = 落盘(shaA)
    const 文件B = 落盘(shaB)
    const 文件C = 落盘(shaC)
    const 媒体A = await 建媒体(用户A, shaA)
    const 媒体B = await 建媒体(用户A, shaB)
    const 媒体C = await 建媒体(用户A, shaC)
    const 幂等键 = crypto.randomUUID()
    await 数据库.query(
      `INSERT INTO "消息" ("用户ID", "角色ID", "内容", "发送者", "类型", "媒体ID", "内容块", "幂等键", "客户端序号")
       VALUES ($1, $2, '', 'yonghu', 'tuPian', $3, $4::jsonb, $5, 1)`,
      [
        用户A,
        角色A,
        媒体A,
        JSON.stringify([
          { lei_xing: 'tupian', mei_ti_id: 媒体A },
          { lei_xing: 'tupian', mei_ti_id: 媒体B },
          { lei_xing: 'tupian', mei_ti_id: 媒体C },
        ]),
        幂等键,
      ],
    )

    const 结果 = await 作废未送达用户消息({ yong_hu_id: 用户A, jiao_se_id: 角色A, mi_deng_jian: 幂等键 })

    expect(结果.cheng_gong).toBe(true)
    expect(结果.shan_chu).toBe(true)
    expect(await 媒体行数([媒体A, 媒体B, 媒体C])).toBe(0)
    expect(fs.existsSync(文件A)).toBe(false)
    expect(fs.existsSync(文件B)).toBe(false)
    expect(fs.existsSync(文件C)).toBe(false)
    const 残留 = await 数据库.query(`SELECT COUNT(*)::int AS shu FROM "消息" WHERE "幂等键" = $1`, [幂等键])
    expect(Number(残留.rows[0].shu)).toBe(0)
  })

  it('好友消息内容块引用同一媒体时，作废只删消息行，媒体行与文件保留', async () => {
    const sha = 新SHA()
    const 文件 = 落盘(sha)
    const 媒体 = await 建媒体(用户A, sha)
    const 幂等键 = crypto.randomUUID()
    await 数据库.query(
      `INSERT INTO "好友消息" ("发送者ID", "接收者ID", "内容", "类型", "内容块")
       VALUES ($1, $2, '', 'tuPian', $3::jsonb)`,
      [用户A, 用户B, JSON.stringify([{ lei_xing: 'tupian', mei_ti_id: 媒体 }])],
    )
    await 数据库.query(
      `INSERT INTO "消息" ("用户ID", "角色ID", "内容", "发送者", "类型", "媒体ID", "幂等键", "客户端序号")
       VALUES ($1, $2, '', 'yonghu', 'tuPian', $3, $4, 1)`,
      [用户A, 角色A, 媒体, 幂等键],
    )

    const 结果 = await 作废未送达用户消息({ yong_hu_id: 用户A, jiao_se_id: 角色A, mi_deng_jian: 幂等键 })

    expect(结果.shan_chu).toBe(true)
    expect(await 媒体行数([媒体])).toBe(1)
    expect(fs.existsSync(文件)).toBe(true)
    await 数据库.query(`DELETE FROM "好友消息" WHERE "发送者ID" = $1 AND "接收者ID" = $2`, [用户A, 用户B])
    await 数据库.query(`DELETE FROM "媒体文件" WHERE "ID" = $1`, [媒体])
  })

  it('删除带媒体的会话：消息、媒体行与文件一并回收并回退总数缓存', async () => {
    const sha = 新SHA()
    const 文件 = 落盘(sha)
    const 媒体 = await 建媒体(用户A, sha)
    await 数据库.query(
      `INSERT INTO "消息" ("用户ID", "角色ID", "内容", "发送者", "类型", "媒体ID", "客户端序号")
       VALUES ($1, $2, '删我', 'yonghu', 'tuPian', $3, 1)`,
      [用户A, 角色A, 媒体],
    )
    await 数据库.query(
      `INSERT INTO "消息" ("用户ID", "角色ID", "内容", "发送者", "类型", "客户端序号")
       VALUES ($1, $2, '也删我', 'jiaose', 'wenBen', 2)`,
      [用户A, 角色A],
    )
    清空调度器在途登记()

    const 结果 = await 删除会话消息({ yong_hu_id: 用户A, jiao_se_id: 角色A })

    expect(结果.cheng_gong).toBe(true)
    expect(结果.shan_chu_xiao_xi_shu).toBe(2)
    expect(结果.shan_chu_mei_ti_shu).toBe(1)
    expect(await 媒体行数([媒体])).toBe(0)
    expect(fs.existsSync(文件)).toBe(false)
    const 残留 = await 数据库.query(
      `SELECT COUNT(*)::int AS shu FROM "消息" WHERE "用户ID" = $1 AND "角色ID" = $2`,
      [用户A, 角色A],
    )
    expect(Number(残留.rows[0].shu)).toBe(0)
  })

  it('删除会话只清本会话，别处引用同一媒体时保留媒体行', async () => {
    const sha = 新SHA()
    const 媒体 = await 建媒体(用户A, sha)
    await 数据库.query(
      `INSERT INTO "消息" ("用户ID", "角色ID", "内容", "发送者", "类型", "媒体ID", "客户端序号")
       VALUES ($1, $2, '', 'yonghu', 'tuPian', $3, 1)`,
      [用户A, 角色A, 媒体],
    )
    await 数据库.query(
      `INSERT INTO "消息" ("用户ID", "角色ID", "内容", "发送者", "类型", "媒体ID", "客户端序号")
       VALUES ($1, $2, '', 'yonghu', 'tuPian', $3, 1)`,
      [用户A, 角色B, 媒体],
    )

    await 删除会话消息({ yong_hu_id: 用户A, jiao_se_id: 角色A })

    expect(await 媒体行数([媒体])).toBe(1)
    await 数据库.query(`DELETE FROM "消息" WHERE "角色ID" = $1`, [角色B])
    await 数据库.query(`DELETE FROM "媒体文件" WHERE "ID" = $1`, [媒体])
  })
})
