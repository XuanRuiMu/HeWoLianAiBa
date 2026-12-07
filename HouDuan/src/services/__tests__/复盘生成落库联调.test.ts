import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'

const { 调用模型 } = vi.hoisted(() => ({ 调用模型: vi.fn() }))

vi.mock('../../utils/通用模型调用', () => ({
  按配置调用: 调用模型,
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import { 数据库 } from '../../数据库'
import { shengChengFuPan } from '../复盘'
import { 解析复盘数据对象 } from '../战绩'
import { 确保复盘生成 } from '../复盘调度'

const 用户ID = '6c5fd0e1-72b6-4eb2-b7e9-ed003c445b8a'
const 角色ID = randomUUID()
const 档案ID = randomUUID()
const 消息IDs = Array.from({ length: 8 }, () => randomUUID())
let 分类ID = ''
let chuangJianFenLei = false

const 对话 = [
  ['yonghu', '今天下班好晚'],
  ['yonghu', '你吃了吗'],
  ['jiaose', '刚吃完，你还没吃吧'],
  ['jiaose', '别又拿零食糊弄'],
  ['yonghu', '被你发现了'],
  ['yonghu', '那我等会儿去煮点面'],
  ['jiaose', '去吧，记得加个蛋'],
  ['yonghu', '好，听你的'],
] as const

beforeAll(async () => {
  await 数据库.query(
    `INSERT INTO "角色" ("ID","用户ID","名字","性别")
     VALUES ($1,$2,$3,$4)`,
    [角色ID, 用户ID, '余光', '女'],
  )
  const fenLei = await 数据库.query(`SELECT "ID" FROM "战绩分类" WHERE "用户ID" = $1 LIMIT 1`, [用户ID])
  if (fenLei.rows[0]?.ID) {
    分类ID = String(fenLei.rows[0].ID)
  } else {
    分类ID = randomUUID()
    chuangJianFenLei = true
    await 数据库.query(
      `INSERT INTO "战绩分类" ("ID","用户ID","名称","是否默认") VALUES ($1,$2,'',true)`,
      [分类ID, 用户ID],
    )
  }
  await 数据库.query(
    `INSERT INTO "游戏档案" ("ID","用户ID","角色ID","角色名字","结果类型","分类ID","排序","复盘数据")
     VALUES ($1,$2,$3,$4,$5,$6,$7,'{}'::jsonb)`,
    [档案ID, 用户ID, 角色ID, '余光', 'shi_bai_hao_gan_du_gui_ling', 分类ID, 0],
  )
  for (let suoYin = 0; suoYin < 对话.length; suoYin += 1) {
    const [faSongZhe, neiRong] = 对话[suoYin]
    await 数据库.query(
      `INSERT INTO "消息" ("ID","用户ID","角色ID","发送者","类型","内容","创建时间")
       VALUES ($1,$2,$3,$4,'wenBen',$5,$6)`,
      [消息IDs[suoYin], 用户ID, 角色ID, faSongZhe, neiRong, new Date(Date.UTC(2026, 11, 7, 12, suoYin))],
    )
  }
})

afterAll(async () => {
  if (process.env.KEEP_REPLAY_FIXTURE === '1') {
    console.log('REPLAY_FIXTURE', JSON.stringify({ 用户ID, 角色ID, 档案ID, 消息IDs }))
    return
  }
  await 数据库.query(`DELETE FROM "消息" WHERE "角色ID" = $1`, [角色ID]).catch(() => undefined)
  await 数据库.query(`DELETE FROM "游戏档案" WHERE "ID" = $1`, [档案ID]).catch(() => undefined)
  await 数据库.query(`DELETE FROM "角色" WHERE "ID" = $1`, [角色ID]).catch(() => undefined)
  if (chuangJianFenLei) await 数据库.query(`DELETE FROM "战绩分类" WHERE "ID" = $1`, [分类ID]).catch(() => undefined)
  await 数据库.end?.()
})

describe('复盘生成落库：逐句与逐段两套点评', () => {
  it('生成的 JSON 包含两套点评，落库为对象，句评与段评都能对回消息 id', async () => {
    调用模型.mockResolvedValueOnce({
      neiRong: JSON.stringify({
        ju_pi_zhu: [
          { xu_hao: 1, pi_zhu_nei_rong: '开场这句有点没话找话', qing_gan: '中性' },
          { xu_hao: 3, pi_zhu_nei_rong: '对方接得很自然', qing_gan: '积极' },
        ],
        duan_pi_zhu: [
          { xu_hao: 1, pi_zhu_nei_rong: '你连着发两句，对方才接', qing_gan: '中性' },
          { xu_hao: 2, pi_zhu_nei_rong: '这一段有来有回，节奏不错', qing_gan: '积极' },
        ],
        zong_jie: {
          jie_ju_lei_xing: '好感度归零',
          jie_ju_yuan_yin: '你回得太慢，对方觉得没被在意',
          dui_xiang_lei_xing: '正常',
          gai_jin_jian_yi: '下次及时接话',
        },
      }),
    })

    const jieGuo = await shengChengFuPan(用户ID, 角色ID, 档案ID)

    expect(jieGuo?.fu_pan_ju_pi_zhu?.length).toBeGreaterThanOrEqual(1)
    expect(jieGuo?.fu_pan_duan_pi_zhu?.length).toBeGreaterThanOrEqual(1)

    const chai = await 数据库.query(`SELECT "复盘数据" FROM "游戏档案" WHERE "ID" = $1`, [档案ID])
    const shuJu = 解析复盘数据对象(chai.rows[0]?.复盘数据)
    expect(shuJu?.zhuang_tai).toBe('yi_wan_cheng')
    expect(Array.isArray(shuJu?.duan)).toBe(true)
    expect(Array.isArray(shuJu?.ju_pi_zhu)).toBe(true)
    expect((shuJu?.ju_pi_zhu as unknown[]).length).toBeGreaterThanOrEqual(1)
    expect((shuJu?.duan as unknown[]).length).toBeGreaterThanOrEqual(1)

    const youXiaoIds = new Set<string>(消息IDs)
    for (const xiang of shuJu?.ju_pi_zhu as Array<{ xiao_xi_id: string; ping_lun: string }>) {
      expect(youXiaoIds.has(xiang.xiao_xi_id)).toBe(true)
      expect(xiang.ping_lun.length).toBeGreaterThan(0)
    }
    let youDuanPiZhu = 0
    for (const duan of shuJu?.duan as Array<{ xiao_xi_ids: string[]; pi_zhu?: { xiao_xi_ids?: string[] } }>) {
      expect(duan.xiao_xi_ids.length).toBeGreaterThan(0)
      if (!duan.pi_zhu) continue
      youDuanPiZhu += 1
      expect(duan.pi_zhu.xiao_xi_ids).toEqual(duan.xiao_xi_ids)
    }
    expect(youDuanPiZhu).toBeGreaterThanOrEqual(1)
  })
})

describe('旧复盘缺逐句时后台重生成', () => {
  it('已有总结但缺句评的旧复盘被判未完成，调度会补生成两套点评', async () => {
    await 数据库.query(
      `UPDATE "游戏档案"
          SET "复盘数据" = "复盘数据" || '{"ju_pi_zhu":[]}'::jsonb,
              "复盘内容" = COALESCE("复盘内容", '旧总结')
        WHERE "ID" = $1`,
      [档案ID],
    )
    调用模型.mockResolvedValueOnce({
      neiRong: JSON.stringify({
        ju_pi_zhu: [{ xu_hao: 2, pi_zhu_nei_rong: '这句问得有点急', qing_gan: '消极' }],
        duan_pi_zhu: [{ xu_hao: 1, pi_zhu_nei_rong: '这一段还算自然', qing_gan: '中性' }],
        zong_jie: {
          jie_ju_lei_xing: '好感度归零',
          jie_ju_yuan_yin: '你回得太慢',
          dui_xiang_lei_xing: '正常',
          gai_jin_jian_yi: '及时接话',
        },
      }),
    })

    await 确保复盘生成(档案ID)

    const chai = await 数据库.query(`SELECT "复盘数据" FROM "游戏档案" WHERE "ID" = $1`, [档案ID])
    const shuJu = 解析复盘数据对象(chai.rows[0]?.复盘数据)
    expect((shuJu?.ju_pi_zhu as unknown[]).length).toBeGreaterThanOrEqual(1)
    expect((shuJu?.duan as unknown[]).length).toBeGreaterThanOrEqual(1)
  })
})
