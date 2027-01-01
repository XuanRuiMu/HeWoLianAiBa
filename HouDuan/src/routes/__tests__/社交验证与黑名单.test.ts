import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const 我 = '11111111-1111-4111-8111-111111111111'
const 对方 = '22222222-2222-4222-8222-222222222222'
const 第三人 = '33333333-3333-4333-8333-333333333333'

interface 用户行 {
  ID: string
  手机号: string
  用户名: string
  昵称: string
  头像: string | null
  签名: string | null
  签名可见性: string
  签名白名单: string[]
  公开编号: string
}

interface 申请行 {
  ID: string
  申请者ID: string
  接收者ID: string
  状态: string
  创建时间: string
  更新时间: string
}

interface 验证行 {
  验证消息: string
  验证方式: string
  验证状态: string
  答错次数: number
}

interface 黑名单行 {
  用户ID: string
  被拉黑者ID: string
  创建时间: string
}

interface 举报行 {
  ID: string
  举报者ID: string
  被举报者ID: string
  原因分类: string
  补充说明: string
  关联类型: string
  关联ID: string
  状态: string
  创建时间: string
}

interface 好友消息行 {
  ID: string
  发送者ID: string
  接收者ID: string
  内容: string
  类型: string
  媒体ID: string | null
  已读: boolean
  撤回: boolean
  创建时间: string
  内容块: unknown
  被引用消息ID: string | null
}

interface 假库状态 {
  用户: 用户行[]
  公开设置: Map<string, { 公开账号: boolean; 公开手机号: boolean; 公开邮箱: boolean }>
  社交设置: Map<string, { 可被搜索: boolean; 加好友方式: string; 验证问题: string; 验证答案: string }>
  黑名单: 黑名单行[]
  好友申请: 申请行[]
  好友申请验证: Map<string, 验证行>
  好友消息: 好友消息行[]
  举报记录: 举报行[]
  序号: number
}

function 初始状态(): 假库状态 {
  return {
    用户: [
      { ID: 我, 手机号: '13800000001', 用户名: 'wo', 昵称: '我我', 头像: null, 签名: null, 签名可见性: 'gong_kai', 签名白名单: [], 公开编号: 'YHAAAAAAAAAAAAAAAA' },
      { ID: 对方, 手机号: '13900000002', 用户名: 'duifang', 昵称: '对方', 头像: null, 签名: '对方签名', 签名可见性: 'gong_kai', 签名白名单: [], 公开编号: 'YHBBBBBBBBBBBBBBBB' },
      { ID: 第三人, 手机号: '13700000003', 用户名: 'disanren', 昵称: '第三人', 头像: null, 签名: null, 签名可见性: 'gong_kai', 签名白名单: [], 公开编号: 'YHCCCCCCCCCCCCCCCC' },
    ],
    公开设置: new Map(),
    社交设置: new Map(),
    黑名单: [],
    好友申请: [],
    好友申请验证: new Map(),
    好友消息: [],
    举报记录: [],
    序号: 0,
  }
}

let 库: 假库状态 = 初始状态()
let 当前用户 = 我
let 模拟并发插入 = false

function 规整(sql: unknown): string {
  return String(sql).replace(/\s+/g, ' ').trim()
}

function 找用户(id: string): 用户行 | undefined {
  return 库.用户.find((u) => u.ID === id)
}

function 取验证(申请ID: string): 验证行 {
  return 库.好友申请验证.get(申请ID) || { 验证消息: '', 验证方式: 'yan_zheng_xiao_xi', 验证状态: 'wu', 答错次数: 0 }
}

function 新ID(): string {
  库.序号 += 1
  const wei = String(库.序号).padStart(12, '0')
  return `44444444-4444-4444-8444-${wei}`
}

function 处理查询(yuanSql: unknown, canShu: unknown[] = []): { rows: Record<string, unknown>[]; rowCount: number } {
  const sql = 规整(yuanSql)
  const p = canShu

  if (sql.includes('INSERT INTO "用户设置"')) return { rows: [], rowCount: 0 }
  if (sql.includes('SELECT * FROM "用户设置完整"')) {
    const 公开 = 库.公开设置.get(String(p[0]))
    return {
      rows: [{
        用户ID: String(p[0]),
        聊天背景: 'moRen',
        聊天背景浅色: '',
        聊天背景深色: '',
        气泡自己: '',
        气泡AI: '',
        外观自定义: {},
        气泡已显式设置: false,
        公开账号: 公开 ? 公开.公开账号 : null,
        公开手机号: 公开 ? 公开.公开手机号 : null,
        公开邮箱: 公开 ? 公开.公开邮箱 : null,
        绑定邮箱: '',
      }],
      rowCount: 1,
    }
  }
  if (sql.includes('SELECT "ID", "手机号", "用户名", "昵称", "头像", "签名", "签名可见性", "签名白名单", "公开编号" FROM "用户" WHERE "ID" = $1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ ...u }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT "ID", "头像" FROM "角色"')) return { rows: [], rowCount: 0 }
  if (sql.includes('SELECT "公开账号" FROM "账号公开设置" WHERE "用户ID" = $1')) {
    const 公开 = 库.公开设置.get(String(p[0]))
    return 公开 ? { rows: [{ 公开账号: 公开.公开账号 }], rowCount: 1 } : { rows: [], rowCount: 0 }
  }
  if (sql.includes('SELECT "可被搜索", "加好友方式", "验证问题", "验证答案" FROM "社交隐私设置" WHERE "用户ID" = $1')) {
    const 设置 = 库.社交设置.get(String(p[0]))
    return 设置 ? { rows: [{ ...设置 }], rowCount: 1 } : { rows: [], rowCount: 0 }
  }
  if (sql.includes('INSERT INTO "社交隐私设置"')) {
    库.社交设置.set(String(p[0]), {
      可被搜索: p[1] === true,
      加好友方式: String(p[2]),
      验证问题: String(p[3] ?? ''),
      验证答案: String(p[4] ?? ''),
    })
    return { rows: [], rowCount: 1 }
  }
  if (sql.includes('UPDATE "账号公开设置" SET')) {
    const 用户ID = String(p[p.length - 1])
    const 现有 = 库.公开设置.get(用户ID)
    if (!现有) return { rows: [], rowCount: 0 }
    const 新 = { ...现有 }
    for (const 匹配 of sql.matchAll(/"(公开账号|公开手机号|公开邮箱)" = \$(\d+)/g)) {
      新[匹配[1] as keyof typeof 新] = p[Number(匹配[2]) - 1] === true
    }
    库.公开设置.set(用户ID, 新)
    return { rows: [], rowCount: 1 }
  }
  if (sql.includes('INSERT INTO "账号公开设置"')) {
    const 列 = /\(([^)]+)\) VALUES/.exec(sql)?.[1]?.split(',').map((x) => x.trim().replace(/"/g, '')) || []
    const 新 = { 公开账号: true, 公开手机号: false, 公开邮箱: false }
    列.forEach((ming, xu) => {
      if (ming === '公开账号' || ming === '公开手机号' || ming === '公开邮箱') 新[ming] = p[xu] === true
    })
    库.公开设置.set(String(p[0]), 新)
    return { rows: [], rowCount: 1 }
  }
  if (sql.includes('SELECT u."ID", u."手机号"') && sql.includes('LEFT JOIN "账号公开设置" a')) {
    const 关键词 = String(p[0])
    const 查看者 = String(p[1])
    const 命中 = 库.用户.filter(
      (u) => u.ID !== 查看者 && (u.手机号 === 关键词 || u.用户名 === 关键词 || u.公开编号 === 关键词 || u.ID === 关键词),
    )
    return {
      rows: 命中.map((u) => {
        const 公开 = 库.公开设置.get(u.ID)
        const 社交 = 库.社交设置.get(u.ID)
        return {
          ...u,
          公开账号: 公开 ? 公开.公开账号 : null,
          公开手机号: 公开 ? 公开.公开手机号 : null,
          可被搜索: 社交 ? 社交.可被搜索 : null,
        }
      }),
      rowCount: 命中.length,
    }
  }
  if (sql.includes('SELECT 1 FROM "黑名单" WHERE ("用户ID" = $1 AND "被拉黑者ID" = $2) OR ("用户ID" = $2 AND "被拉黑者ID" = $1)')) {
    const 命中 = 库.黑名单.some(
      (h) => (h.用户ID === p[0] && h.被拉黑者ID === p[1]) || (h.用户ID === p[1] && h.被拉黑者ID === p[0]),
    )
    return { rows: 命中 ? [{ '?column?': 1 }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (sql.includes('SELECT 1 FROM "黑名单" WHERE "用户ID" = $1 AND "被拉黑者ID" = $2')) {
    const 命中 = 库.黑名单.some((h) => h.用户ID === p[0] && h.被拉黑者ID === p[1])
    return { rows: 命中 ? [{ '?column?': 1 }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (sql.includes('SELECT 1 FROM "好友申请" WHERE "状态" = \'accepted\'')) {
    const 命中 = 库.好友申请.some(
      (a) => a.状态 === 'accepted' && ((a.申请者ID === p[0] && a.接收者ID === p[1]) || (a.申请者ID === p[1] && a.接收者ID === p[0])),
    )
    return { rows: 命中 ? [{ '?column?': 1 }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (sql.includes('SELECT "ID" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ ID: u.ID }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT "ID" FROM "用户" WHERE "公开编号" = $1 LIMIT 1')) {
    const u = 库.用户.find((x) => x.公开编号 === String(p[0]))
    return { rows: u ? [{ ID: u.ID }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT "用户名", "昵称" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ 用户名: u.用户名, 昵称: u.昵称 }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT a."ID", a."状态", a."申请者ID", v."验证状态"')) {
    const 命中 = 库.好友申请.find(
      (a) => a.状态 === 'pending' && ((a.申请者ID === p[0] && a.接收者ID === p[1]) || (a.申请者ID === p[1] && a.接收者ID === p[0])),
    )
    if (!命中) return { rows: [], rowCount: 0 }
    const v = 取验证(命中.ID)
    return { rows: [{ ID: 命中.ID, 状态: 命中.状态, 申请者ID: 命中.申请者ID, 验证状态: v.验证状态, 验证方式: v.验证方式, 答错次数: v.答错次数 }], rowCount: 1 }
  }
  if (sql.includes('SELECT "ID" FROM "好友申请" WHERE "申请者ID" = $1 AND "接收者ID" = $2 LIMIT 1')) {
    const 命中 = 库.好友申请.find((a) => a.申请者ID === p[0] && a.接收者ID === p[1])
    return { rows: 命中 ? [{ ID: 命中.ID }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (sql.includes('INSERT INTO "好友申请" ("申请者ID", "接收者ID", "状态") VALUES ($1, $2, $3) RETURNING "ID"')) {
    if (模拟并发插入) {
      模拟并发插入 = false
      const 并发 = { ID: 新ID(), 申请者ID: String(p[0]), 接收者ID: String(p[1]), 状态: 'rejected', 创建时间: new Date().toISOString(), 更新时间: new Date().toISOString() }
      库.好友申请.push(并发)
      const 错 = new Error('duplicate key value violates unique constraint') as Error & { code: string }
      错.code = '23505'
      throw 错
    }
    if (库.好友申请.some((a) => a.申请者ID === p[0] && a.接收者ID === p[1])) {
      const 错 = new Error('duplicate key value violates unique constraint') as Error & { code: string }
      错.code = '23505'
      throw 错
    }
    const 新 = { ID: 新ID(), 申请者ID: String(p[0]), 接收者ID: String(p[1]), 状态: String(p[2]), 创建时间: new Date().toISOString(), 更新时间: new Date().toISOString() }
    库.好友申请.push(新)
    return { rows: [{ ID: 新.ID }], rowCount: 1 }
  }
  if (sql.includes('UPDATE "好友申请" SET "状态" = $2, "更新时间" = NOW() WHERE "ID" = $1')) {
    const 命中 = 库.好友申请.find((a) => a.ID === p[0])
    if (!命中) return { rows: [], rowCount: 0 }
    命中.状态 = String(p[1])
    命中.更新时间 = new Date().toISOString()
    return { rows: [], rowCount: 1 }
  }
  if (sql.includes('INSERT INTO "好友申请验证"')) {
    库.好友申请验证.set(String(p[0]), {
      验证消息: String(p[1] ?? ''),
      验证方式: String(p[2] ?? 'yan_zheng_xiao_xi'),
      验证状态: String(p[3] ?? 'wu'),
      答错次数: Number(p[4] ?? 0),
    })
    return { rows: [], rowCount: 1 }
  }
  if (sql.includes('UPDATE "好友申请验证" SET "验证状态" = $2, "答错次数" = $3')) {
    const 现有 = 库.好友申请验证.get(String(p[0]))
    if (!现有) return { rows: [], rowCount: 0 }
    库.好友申请验证.set(String(p[0]), { ...现有, 验证状态: String(p[1]), 答错次数: Number(p[2]) })
    return { rows: [], rowCount: 1 }
  }
  if (sql.includes('SELECT a."ID", a."申请者ID", a."创建时间"')) {
    const 行 = 库.好友申请
      .filter((a) => a.接收者ID === p[0] && a.状态 === 'pending' && 取验证(a.ID).验证状态 !== 'dai_yan_zheng')
      .map((a) => {
        const u = 找用户(a.申请者ID)
        const v = 取验证(a.ID)
        return {
          ID: a.ID,
          申请者ID: a.申请者ID,
          创建时间: a.创建时间,
          用户名: u?.用户名 ?? null,
          昵称: u?.昵称 ?? null,
          头像: u?.头像 ?? null,
          验证消息: v.验证消息,
          验证方式: v.验证方式,
          验证状态: v.验证状态,
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (sql.includes('SELECT a."ID", a."接收者ID", a."状态", a."创建时间"')) {
    const 行 = 库.好友申请
      .filter((a) => a.申请者ID === p[0] && a.状态 === 'pending')
      .map((a) => {
        const u = 找用户(a.接收者ID)
        const v = 取验证(a.ID)
        return {
          ID: a.ID,
          接收者ID: a.接收者ID,
          状态: a.状态,
          创建时间: a.创建时间,
          用户名: u?.用户名 ?? null,
          昵称: u?.昵称 ?? null,
          头像: u?.头像 ?? null,
          验证消息: v.验证消息,
          验证方式: v.验证方式,
          验证状态: v.验证状态,
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (sql.includes('UPDATE "好友申请" SET "状态" = \'accepted\', "更新时间" = NOW() WHERE "ID" = $1 AND "接收者ID" = $2 AND "状态" = \'pending\' RETURNING "申请者ID"')) {
    const 命中 = 库.好友申请.find((a) => a.ID === p[0] && a.接收者ID === p[1] && a.状态 === 'pending')
    if (!命中) return { rows: [], rowCount: 0 }
    命中.状态 = 'accepted'
    return { rows: [{ 申请者ID: 命中.申请者ID }], rowCount: 1 }
  }
  if (sql.includes('UPDATE "好友申请" SET "状态" = \'rejected\', "更新时间" = NOW() WHERE "ID" = $1 AND "接收者ID" = $2 AND "状态" = \'pending\' RETURNING "ID"')) {
    const 命中 = 库.好友申请.find((a) => a.ID === p[0] && a.接收者ID === p[1] && a.状态 === 'pending')
    if (!命中) return { rows: [], rowCount: 0 }
    命中.状态 = 'rejected'
    return { rows: [{ ID: 命中.ID }], rowCount: 1 }
  }
  if (sql.includes('SELECT DISTINCT CASE WHEN a."申请者ID" = $1 THEN a."接收者ID" ELSE a."申请者ID" END AS "好友ID"')) {
    const 行 = 库.好友申请
      .filter((a) => a.状态 === 'accepted' && (a.申请者ID === p[0] || a.接收者ID === p[0]))
      .map((a) => {
        const 好友ID = a.申请者ID === p[0] ? a.接收者ID : a.申请者ID
        const u = 找用户(好友ID)
        return { 好友ID, 用户名: u?.用户名 ?? null, 昵称: u?.昵称 ?? null, 头像: u?.头像 ?? null, 签名: u?.签名 ?? null, 签名可见性: u?.签名可见性 ?? 'gong_kai', 签名白名单: u?.签名白名单 ?? [], 公开编号: u?.公开编号 ?? null }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (sql.includes('UPDATE "好友申请" SET "状态" = \'rejected\', "更新时间" = NOW() WHERE "状态" = \'accepted\' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1))')) {
    let 数 = 0
    for (const a of 库.好友申请) {
      if (a.状态 === 'accepted' && ((a.申请者ID === p[0] && a.接收者ID === p[1]) || (a.申请者ID === p[1] && a.接收者ID === p[0]))) {
        a.状态 = 'rejected'
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (sql.includes('INSERT INTO "黑名单" ("用户ID", "被拉黑者ID") VALUES ($1, $2) ON CONFLICT DO NOTHING')) {
    if (!库.黑名单.some((h) => h.用户ID === p[0] && h.被拉黑者ID === p[1])) {
      库.黑名单.push({ 用户ID: String(p[0]), 被拉黑者ID: String(p[1]), 创建时间: new Date().toISOString() })
    }
    return { rows: [], rowCount: 1 }
  }
  if (sql.includes('UPDATE "好友申请" SET "状态" = \'rejected\', "更新时间" = NOW() WHERE "状态" IN (\'accepted\', \'pending\') AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1))')) {
    let 数 = 0
    for (const a of 库.好友申请) {
      if ((a.状态 === 'accepted' || a.状态 === 'pending') && ((a.申请者ID === p[0] && a.接收者ID === p[1]) || (a.申请者ID === p[1] && a.接收者ID === p[0]))) {
        a.状态 = 'rejected'
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (sql.includes('DELETE FROM "黑名单" WHERE "用户ID" = $1 AND "被拉黑者ID" = $2')) {
    const 前 = 库.黑名单.length
    库.黑名单 = 库.黑名单.filter((h) => !(h.用户ID === p[0] && h.被拉黑者ID === p[1]))
    return { rows: [], rowCount: 前 - 库.黑名单.length }
  }
  if (sql.includes('SELECT h."被拉黑者ID", h."创建时间", u."用户名", u."昵称", u."头像" FROM "黑名单" h JOIN "用户" u')) {
    const 行 = 库.黑名单
      .filter((h) => h.用户ID === p[0])
      .map((h) => {
        const u = 找用户(h.被拉黑者ID)
        return { 被拉黑者ID: h.被拉黑者ID, 创建时间: h.创建时间, 用户名: u?.用户名 ?? null, 昵称: u?.昵称 ?? null, 头像: u?.头像 ?? null }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (sql.includes('SELECT "ID", "用户名", "昵称", "头像", "公开编号" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ ID: u.ID, 用户名: u.用户名, 昵称: u.昵称, 头像: u.头像, 公开编号: u.公开编号 }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT "签名", "签名可见性", "签名白名单" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ 签名: u.签名, 签名可见性: u.签名可见性, 签名白名单: u.签名白名单 }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT * FROM "用户设置" WHERE "用户ID" = $1 LIMIT 1')) return { rows: [], rowCount: 0 }
  if (sql.includes('SELECT "ID" FROM "举报记录" WHERE "举报者ID" = $1 AND "被举报者ID" = $2 AND "状态" = \'dai_chu_li\' LIMIT 1')) {
    const 命中 = 库.举报记录.find((j) => j.举报者ID === p[0] && j.被举报者ID === p[1] && j.状态 === 'dai_chu_li')
    return { rows: 命中 ? [{ ID: 命中.ID }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (sql.includes('INSERT INTO "举报记录"')) {
    const 新: 举报行 = {
      ID: 新ID(),
      举报者ID: String(p[0]),
      被举报者ID: String(p[1]),
      原因分类: String(p[2]),
      补充说明: String(p[3] ?? ''),
      关联类型: String(p[4] ?? ''),
      关联ID: String(p[5] ?? ''),
      状态: 'dai_chu_li',
      创建时间: new Date().toISOString(),
    }
    库.举报记录.push(新)
    return { rows: [{ ID: 新.ID, 创建时间: 新.创建时间 }], rowCount: 1 }
  }
  if (sql.includes('INSERT INTO "好友消息"')) {
    const 创建时间 = new Date().toISOString()
    const 新: 好友消息行 = {
      ID: 新ID(),
      发送者ID: String(p[0]),
      接收者ID: String(p[1]),
      内容: String(p[2] ?? ''),
      类型: String(p[3] ?? 'wenben'),
      媒体ID: p[4] ? String(p[4]) : null,
      已读: false,
      撤回: false,
      创建时间,
      内容块: p[5] ?? null,
      被引用消息ID: p[6] ? String(p[6]) : null,
    }
    库.好友消息.push(新)
    return { rows: [{ ID: 新.ID, 创建时间 }], rowCount: 1 }
  }
  if (sql.includes('FROM "好友消息" m')) {
    const 补媒体字段 = (m: 好友消息行) => ({
      ...m,
      SHA256: null,
      类别: null,
      原始文件名: null,
      大小字节: null,
      时长毫秒: null,
      宽: null,
      高: null,
    })
    if (sql.includes('WHERE m."ID" = $1 LIMIT 1')) {
      const 命中 = 库.好友消息.find((m) => m.ID === String(p[0]))
      return { rows: 命中 ? [补媒体字段(命中)] : [], rowCount: 命中 ? 1 : 0 }
    }
    const 命中 = 库.好友消息
      .filter(
        (m) =>
          (m.发送者ID === p[0] && m.接收者ID === p[1]) ||
          (m.发送者ID === p[1] && m.接收者ID === p[0]),
      )
      .sort((a, b) => b.创建时间.localeCompare(a.创建时间))
      .slice(0, Number(p[2] ?? 20))
    return { rows: 命中.map(补媒体字段), rowCount: 命中.length }
  }
  if (sql.includes('UPDATE "好友消息" SET "已读" = TRUE WHERE "发送者ID" = $1 AND "接收者ID" = $2 AND "已读" = FALSE')) {
    let 数 = 0
    for (const m of 库.好友消息) {
      if (m.发送者ID === p[0] && m.接收者ID === p[1] && !m.已读) {
        m.已读 = true
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (sql.includes('SELECT "ID" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ ID: u.ID }] : [], rowCount: u ? 1 : 0 }
  }
  return { rows: [], rowCount: 0 }
}

const 数据库桩 = vi.hoisted(() => ({
  query: vi.fn(),
  connect: vi.fn(),
}))

const 通知桩 = vi.hoisted(() => ({
  chuangJianTongZhi: vi.fn(async () => undefined),
  chuangJianHaoYouShenQingTongZhi: vi.fn(async () => undefined),
}))

const 审计桩 = vi.hoisted(() => ({ jiLuShenJiRiZhi: vi.fn(async () => undefined) }))

function 放行(_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void): void {
  xiaYiBu()
}

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    keys: vi.fn(async () => []),
    status: 'ready',
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  jiLuYouXiJieJu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('../../middleware/限流', () => ({
  liaoTianXianLiu: 放行,
  dengLuXianLiu: 放行,
  dengLuIPLianLiu: 放行,
  faSongMaXianLiu: 放行,
  zhuCeXianLiu: 放行,
  duanXinRiPeiEZhuJi: 放行,
  jianChaShouJiXianLiu: 放行,
  chongZhiMiMaXianLiu: 放行,
  renJiTiaoZhanXianLiu: 放行,
}))
vi.mock('../../services/媒体存储', () => ({
  liuShiBaoCunMeiTi: vi.fn(async () => ({})),
  MeiTiCunChuCuoWu: class MeiTiCunChuCuoWu extends Error {},
  shengChengMeiTiYinYong: (sha: string) => `/api/媒体/${sha}`,
  shengChengQianMingURL: (sha: string) => `/api/媒体/${sha}`,
  zhongXinQianMingMeiTiURL: () => null,
  qianMingTouXiangChuCan: (cun: unknown) => (cun ? String(cun) : null),
  tiQuMeiTiSha: () => null,
}))
vi.mock('../../services/外观自定义', () => ({
  WaiGuanCuoWu: class WaiGuanCuoWu extends Error {},
  guiYiCunChuShuJu: () => ({}),
  guiYiShangChuanShuJu: () => ({}),
  shengChengChuCan: () => ({}),
  tiQuShuJuNeiSha: () => [],
}))
vi.mock('../../services/媒体审核出参', () => ({
  panDingMeiTiShenHeChuCan: () => ({ xuYaoJiWeiGui: false, zhuangTaiMa: 400, tiShi: '' }),
}))
vi.mock('../../services/账号封禁', () => ({
  chaXunZhangHaoFengJin: vi.fn(async () => ({ beiFengJin: false, jiBie: 'zheng_chang', weiGuiCiShu: 0 })),
  jiLuZhangHaoWeiGui: vi.fn(async () => undefined),
  tiJiaoShenSu: vi.fn(async () => ({ cheng_gong: true })),
}))
vi.mock('../../services/IP封禁', () => ({ 获取IP: () => '127.0.0.1' }))
vi.mock('../../services/通知', () => 通知桩)
vi.mock('../../services/审计日志', () => 审计桩)
vi.mock('../../services/安全审核', () => ({ shenHeNeiRongAnQuan: vi.fn(async () => ({ wei_gui: false })) }))
vi.mock('../../services/消息', () => ({
  HaoYou被引用面向: '好友消息',
  gou块上下文: vi.fn(async () => undefined),
  好友块头像: vi.fn(async () => ''),
  qingLi消息块XieRu: vi.fn(async () => ({ cheng_gong: true })),
  校验被引用: vi.fn(async () => ({ cheng_gong: true })),
  映射块出参: vi.fn(() => ({})),
}))
vi.mock('../../services/消息内容块', () => ({ kuaiShenHeWenBen: () => '' }))
vi.mock('../../services/好友媒体', () => ({
  yanZhengHaoYouMeiTiGuiShu: vi.fn(async () => ({ he_fa: true })),
  shenHeHaoYouMeiTi: vi.fn(async () => ({ wei_gui: false })),
}))

import haoYouLuYou from '../好友'
import ziLiaoLuYou from '../资料'
import yongHuSheZhiLuYou from '../用户设置'
import { 清理注销项目数据 } from '../../services/注销项目数据'

function 建应用() {
  const 应用 = express()
  应用.use(express.json())
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    qingQiu.url = decodeURI(qingQiu.url)
    xiaYiBu()
  })
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    ;(qingQiu as unknown as { yong_hu: { 用户ID: string } }).yong_hu = { 用户ID: 当前用户 }
    xiaYiBu()
  })
  应用.use('/api/好友', haoYouLuYou)
  应用.use('/api/资料', ziLiaoLuYou)
  应用.use('/api/用户设置', yongHuSheZhiLuYou)
  return 应用
}

function 路径(ziLuYou: string): string {
  return encodeURI(`/api/${ziLuYou}`)
}

function 设好友(a: string, b: string, 状态 = 'accepted'): string {
  const id = 新ID()
  库.好友申请.push({ ID: id, 申请者ID: a, 接收者ID: b, 状态, 创建时间: new Date().toISOString(), 更新时间: new Date().toISOString() })
  return id
}

beforeEach(() => {
  库 = 初始状态()
  当前用户 = 我
  模拟并发插入 = false
  数据库桩.query.mockReset()
  数据库桩.connect.mockReset()
  通知桩.chuangJianTongZhi.mockClear()
  通知桩.chuangJianHaoYouShenQingTongZhi.mockClear()
  审计桩.jiLuShenJiRiZhi.mockClear()
  数据库桩.query.mockImplementation(async (sql: unknown, canShu?: unknown[]) => 处理查询(sql, canShu))
  数据库桩.connect.mockImplementation(async () => {
    let 快照 = JSON.stringify({
      公开设置: [...库.公开设置.entries()],
      社交设置: [...库.社交设置.entries()],
      黑名单: 库.黑名单,
      好友申请: 库.好友申请,
      好友申请验证: [...库.好友申请验证.entries()],
      举报记录: 库.举报记录,
      序号: 库.序号,
    })
    return {
      query: async (sql: unknown, canShu?: unknown[]) => {
        const wen = 规整(sql)
        if (wen === 'BEGIN') {
          快照 = JSON.stringify({
            公开设置: [...库.公开设置.entries()],
            社交设置: [...库.社交设置.entries()],
            黑名单: 库.黑名单,
            好友申请: 库.好友申请,
            好友申请验证: [...库.好友申请验证.entries()],
            举报记录: 库.举报记录,
            序号: 库.序号,
          })
          return { rows: [], rowCount: 0 }
        }
        if (wen === 'COMMIT') return { rows: [], rowCount: 0 }
        if (wen === 'ROLLBACK') {
          const 旧 = JSON.parse(快照)
          库.公开设置 = new Map(旧.公开设置)
          库.社交设置 = new Map(旧.社交设置)
          库.黑名单 = 旧.黑名单
          库.好友申请 = 旧.好友申请
          库.好友申请验证 = new Map(旧.好友申请验证)
          库.举报记录 = 旧.举报记录
          库.序号 = 旧.序号
          return { rows: [], rowCount: 0 }
        }
        return 处理查询(sql, canShu)
      },
      release: () => undefined,
    }
  })
})

describe('搜索：手机号/用户名/公开编号精确匹配 + 可被搜索 + 黑名单过滤', () => {
  it('手机号、用户名、公开编号都能精确命中，结果带加好友方式与问题', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '我最喜欢的颜色？', 验证答案: '蓝色' })
    const 应用 = 建应用()
    for (const q of ['13900000002', 'duifang', 'YHBBBBBBBBBBBBBBBB']) {
      const 响应 = await request(应用).get(路径('好友/搜索')).query({ q })
      expect(响应.status).toBe(200)
      expect(响应.body.shu_ju.lie_biao).toHaveLength(1)
      const 项 = 响应.body.shu_ju.lie_biao[0]
      expect(项.id).toBe(对方)
      expect(项.yong_hu_ming).toBe('对方')
      expect(项.yong_hu_ming).not.toBe('duifang')
      expect(项.jia_hao_you_fang_shi).toBe('wen_ti_yan_zheng')
      expect(项.yan_zheng_wen_ti).toBe('我最喜欢的颜色？')
      expect(JSON.stringify(项)).not.toContain('蓝色')
      expect(JSON.stringify(项)).not.toContain('duifang')
    }
  })

  it('可被搜索=false 与 公开账号=false 都不出现在搜索里', async () => {
    库.社交设置.set(对方, { 可被搜索: false, 加好友方式: 'yan_zheng_xiao_xi', 验证问题: '', 验证答案: '' })
    库.公开设置.set(第三人, { 公开账号: false, 公开手机号: false, 公开邮箱: false })
    const 响应 = await request(建应用()).get(路径('好友/搜索')).query({ q: 'duifang' })
    expect(响应.body.shu_ju.lie_biao).toEqual([])
    const 响应2 = await request(建应用()).get(路径('好友/搜索')).query({ q: 'disanren' })
    expect(响应2.body.shu_ju.lie_biao).toEqual([])
  })

  it('我拉黑对方或对方拉黑我，双方都搜不到', async () => {
    库.黑名单.push({ 用户ID: 我, 被拉黑者ID: 对方, 创建时间: new Date().toISOString() })
    const 响应 = await request(建应用()).get(路径('好友/搜索')).query({ q: 'duifang' })
    expect(响应.body.shu_ju.lie_biao).toEqual([])
    库.黑名单 = [{ 用户ID: 对方, 被拉黑者ID: 我, 创建时间: new Date().toISOString() }]
    const 响应2 = await request(建应用()).get(路径('好友/搜索')).query({ q: 'duifang' })
    expect(响应2.body.shu_ju.lie_biao).toEqual([])
  })
})

describe('加好友验证三种模式', () => {
  it('默认验证消息模式：不填验证消息时默认「我是+昵称」，收到的申请带验证消息', async () => {
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方 })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('yi_fa_song')
    expect(库.好友申请).toHaveLength(1)
    expect(库.好友申请[0].状态).toBe('pending')
    expect(取验证(库.好友申请[0].ID).验证消息).toBe('我是我我')
    expect(通知桩.chuangJianHaoYouShenQingTongZhi).toHaveBeenCalledWith(
      expect.objectContaining({ shen_qing_zhe_id: 我, jie_shou_zhe_id: 对方, yan_zheng_xiao_xi: '我是我我' }),
    )
    当前用户 = 对方
    const 收到 = await request(建应用()).get(路径('好友/申请/收到的'))
    expect(收到.body.shu_ju.lie_biao[0].yan_zheng_xiao_xi).toBe('我是我我')
    expect(收到.body.shu_ju.lie_biao[0].yan_zheng_fang_shi).toBe('yan_zheng_xiao_xi')
  })

  it('50 字昵称默认验证消息按码点截断到 50，申请返回 200', async () => {
    找用户(我)!.昵称 = '字'.repeat(50)
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方 })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('yi_fa_song')
    const 消息 = 取验证(库.好友申请[0].ID).验证消息
    expect(Array.from(消息)).toHaveLength(50)
    expect(消息).toBe(Array.from('我是' + '字'.repeat(50)).slice(0, 50).join(''))
  })

  it('验证消息清洗控制字符后落库，含 NUL 不报 500', async () => {
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengXiaoXi: '你好\u0000世界\u0007' })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('yi_fa_song')
    const 消息 = 取验证(库.好友申请[0].ID).验证消息
    expect(消息).toBe('你好世界')
    expect(/[\u0000-\u0008\u000B-\u001F\u007F]/.test(消息)).toBe(false)
  })

  it('并发重复申请撞唯一约束（23505）后重查并更新，不返回 500', async () => {
    模拟并发插入 = true
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengXiaoXi: '并发申请' })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('yi_fa_song')
    expect(库.好友申请).toHaveLength(1)
    expect(库.好友申请[0].状态).toBe('pending')
    expect(取验证(库.好友申请[0].ID).验证消息).toBe('并发申请')
  })

  it('问题验证首次答错后发出的列表保留待重试项，收到的列表仍隐藏', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '我最喜欢的颜色？', 验证答案: '蓝色' })
    await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengDaAn: '红色' })
    const 发出 = await request(建应用()).get(路径('好友/申请/发出的'))
    expect(发出.status).toBe(200)
    expect(发出.body.shu_ju.lie_biao).toHaveLength(1)
    expect(发出.body.shu_ju.lie_biao[0]).toMatchObject({
      jie_shou_zhe_id: 对方,
      yan_zheng_fang_shi: 'wen_ti_yan_zheng',
      yan_zheng_zhuang_tai: 'dai_yan_zheng',
    })
    当前用户 = 对方
    const 收到 = await request(建应用()).get(路径('好友/申请/收到的'))
    expect(收到.body.shu_ju.lie_biao).toEqual([])
  })

  it('验证消息选填并保存，超过 50 字返回 400 与专属错误码', async () => {
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengXiaoXi: '你好，我是隔壁的小王' })
    expect(响应.status).toBe(200)
    expect(取验证(库.好友申请[0].ID).验证消息).toBe('你好，我是隔壁的小王')
    库.好友申请 = []
    const 超长 = '字'.repeat(51)
    const 失败 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengXiaoXi: 超长 })
    expect(失败.status).toBe(400)
    expect(失败.body.cuo_wu_ma).toBe('YAN_ZHENG_XIAO_XI_GUO_CHANG')
    expect(库.好友申请).toHaveLength(0)
  })

  it('无需验证直接通过：申请即成为好友', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wu_xu_yan_zheng', 验证问题: '', 验证答案: '' })
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方 })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('zi_dong_tong_guo')
    expect(库.好友申请[0].状态).toBe('accepted')
    const 列表 = await request(建应用()).get(路径('好友/列表'))
    expect(列表.body.shu_ju.lie_biao.map((x: { id: string }) => x.id)).toEqual([对方])
    expect(列表.body.shu_ju.lie_biao[0].yong_hu_ming).toBe('对方')
    expect(列表.body.shu_ju.lie_biao[0].gong_kai_bian_hao).toBe('YHBBBBBBBBBBBBBBBB')
    expect(JSON.stringify(列表.body.shu_ju.lie_biao[0])).not.toContain('duifang')
  })

  it('问题验证答对自动通过', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '我最喜欢的颜色？', 验证答案: '蓝色' })
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengDaAn: ' 蓝色 ' })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('zi_dong_tong_guo')
    expect(库.好友申请[0].状态).toBe('accepted')
    expect(取验证(库.好友申请[0].ID).验证状态).toBe('zi_dong_tong_guo')
  })

  it('问题验证答错可重试 1 次：首次答错不暴露给接收者，重试答对自动通过', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '我最喜欢的颜色？', 验证答案: '蓝色' })
    const 首次 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengDaAn: '红色' })
    expect(首次.status).toBe(200)
    expect(首次.body.shu_ju.jie_guo).toBe('da_an_cuo_wu')
    expect(首次.body.shu_ju.sheng_yu_chong_shi_ci_shu).toBe(1)
    expect(库.好友申请[0].状态).toBe('pending')
    expect(取验证(库.好友申请[0].ID).验证状态).toBe('dai_yan_zheng')
    expect(通知桩.chuangJianHaoYouShenQingTongZhi).not.toHaveBeenCalled()
    当前用户 = 对方
    const 收到 = await request(建应用()).get(路径('好友/申请/收到的'))
    expect(收到.body.shu_ju.lie_biao).toEqual([])
    当前用户 = 我
    const 重试 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengDaAn: '蓝色' })
    expect(重试.status).toBe(200)
    expect(重试.body.shu_ju.jie_guo).toBe('zi_dong_tong_guo')
    expect(库.好友申请[0].状态).toBe('accepted')
  })

  it('问题验证重试再错转人工：申请进入收到的列表并带待人工标记，可手动接受', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '我最喜欢的颜色？', 验证答案: '蓝色' })
    await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengDaAn: '红色' })
    const 再错 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方, yanZhengDaAn: '绿色' })
    expect(再错.status).toBe(200)
    expect(再错.body.shu_ju.jie_guo).toBe('dai_ren_gong')
    expect(库.好友申请[0].状态).toBe('pending')
    expect(取验证(库.好友申请[0].ID).验证状态).toBe('dai_ren_gong')
    expect(通知桩.chuangJianHaoYouShenQingTongZhi).toHaveBeenCalledTimes(1)
    当前用户 = 对方
    const 收到 = await request(建应用()).get(路径('好友/申请/收到的'))
    expect(收到.body.shu_ju.lie_biao).toHaveLength(1)
    expect(收到.body.shu_ju.lie_biao[0].yan_zheng_zhuang_tai).toBe('dai_ren_gong')
    const 接受 = await request(建应用()).post(路径(`好友/申请/${库.好友申请[0].ID}/接受`))
    expect(接受.status).toBe(200)
    expect(库.好友申请[0].状态).toBe('accepted')
  })

  it('问题验证未配置问题或答案时回退验证消息模式', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '', 验证答案: '' })
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方 })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('yi_fa_song')
    expect(取验证(库.好友申请[0].ID).验证方式).toBe('yan_zheng_xiao_xi')
  })

  it('黑名单双向拦截申请：不暴露拉黑事实', async () => {
    库.黑名单.push({ 用户ID: 对方, 被拉黑者ID: 我, 创建时间: new Date().toISOString() })
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方 })
    expect(响应.status).toBe(403)
    expect(库.好友申请).toHaveLength(0)
  })
})

describe('黑名单：拉黑=解除好友+拒收+搜不到，可移除恢复', () => {
  it('拉黑事务：解除好友关系、拒绝 pending 申请、列表移除、返回解除好友标记', async () => {
    设好友(我, 对方, 'accepted')
    设好友(第三人, 我, 'pending')
    const 响应 = await request(建应用()).post(路径('好友/黑名单')).send({ yongHuId: 对方 })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_chu_hao_you).toBe(true)
    expect(库.黑名单).toHaveLength(1)
    expect(库.好友申请.find((a) => a.申请者ID === 我)?.状态).toBe('rejected')
    const 列表 = await request(建应用()).get(路径('好友/列表'))
    expect(列表.body.shu_ju.lie_biao).toEqual([])
    const 黑名单列表 = await request(建应用()).get(路径('好友/黑名单'))
    expect(黑名单列表.body.shu_ju.lie_biao).toHaveLength(1)
    expect(黑名单列表.body.shu_ju.lie_biao[0].id).toBe(对方)
  })

  it('拉黑后对方搜不到我、申请被拒；移除黑名单后恢复可搜可申请', async () => {
    await request(建应用()).post(路径('好友/黑名单')).send({ yongHuId: 对方 })
    当前用户 = 对方
    const 搜 = await request(建应用()).get(路径('好友/搜索')).query({ q: 'YHAAAAAAAAAAAAAAAA' })
    expect(搜.body.shu_ju.lie_biao).toEqual([])
    const 申请 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 我 })
    expect(申请.status).toBe(403)
    当前用户 = 我
    const 移除 = await request(建应用()).delete(路径(`好友/黑名单/${对方}`))
    expect(移除.status).toBe(200)
    expect(库.黑名单).toHaveLength(0)
    当前用户 = 对方
    const 搜2 = await request(建应用()).get(路径('好友/搜索')).query({ q: 'YHAAAAAAAAAAAAAAAA' })
    expect(搜2.body.shu_ju.lie_biao.map((x: { id: string }) => x.id)).toEqual([我])
    const 申请2 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 我 })
    expect(申请2.status).toBe(200)
  })

  it('拉黑自己 400、目标不存在 404', async () => {
    const 自己 = await request(建应用()).post(路径('好友/黑名单')).send({ yongHuId: 我 })
    expect(自己.status).toBe(400)
    const 不存在 = await request(建应用()).post(路径('好友/黑名单')).send({ yongHuId: '99999999-9999-4999-8999-999999999999' })
    expect(不存在.status).toBe(404)
  })

  it('拉黑后即使残留 accepted 行，发消息/拉消息/上传媒体也被拦截', async () => {
    设好友(我, 对方, 'accepted')
    库.黑名单.push({ 用户ID: 对方, 被拉黑者ID: 我, 创建时间: new Date().toISOString() })
    const 发 = await request(建应用()).post(路径('好友/消息')).send({ jieShouZheId: 对方, neiRong: '在吗' })
    expect(发.status).toBe(403)
    const 拉 = await request(建应用()).get(路径(`好友/消息/${对方}`))
    expect(拉.status).toBe(403)
    const 媒体 = await request(建应用()).post(路径('好友/媒体')).query({ leiBie: 'tupian', jieShouZheId: 对方 })
    expect(媒体.status).toBe(403)
  })
})

describe('隐私设置：可被搜索 + 加好友方式 + 验证问题与答案', () => {
  it('GET 返回默认值与公开编号', async () => {
    const 响应 = await request(建应用()).get(路径('用户设置'))
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.ke_bei_sou_suo).toBe(true)
    expect(响应.body.shu_ju.jia_hao_you_fang_shi).toBe('yan_zheng_xiao_xi')
    expect(响应.body.shu_ju.yan_zheng_wen_ti).toBe('')
    expect(响应.body.shu_ju.yan_zheng_da_an).toBe('')
    expect(响应.body.shu_ju.gong_kai_bian_hao).toBe('YHAAAAAAAAAAAAAAAA')
  })

  it('公开账号=false 且无隐私行时 GET 返回 ke_bei_sou_suo=false', async () => {
    库.公开设置.set(我, { 公开账号: false, 公开手机号: false, 公开邮箱: false })
    const 响应 = await request(建应用()).get(路径('用户设置'))
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.gong_kai_zhang_hao).toBe(false)
    expect(响应.body.shu_ju.ke_bei_sou_suo).toBe(false)
  })

  it('PUT /隐私 保存新字段并校验：问题验证必填问题与答案、≤50 字、枚举合法', async () => {
    const 应用 = 建应用()
    const 缺题 = await request(应用).put(路径('用户设置/隐私')).send({ jiaHaoYouFangShi: 'wen_ti_yan_zheng' })
    expect(缺题.status).toBe(400)
    expect(缺题.body.cuo_wu_ma).toBe('YAN_ZHENG_WEN_TI_QUE_SHAO')
    const 非法 = await request(应用).put(路径('用户设置/隐私')).send({ jiaHaoYouFangShi: 'sui_bian' })
    expect(非法.status).toBe(400)
    const 太长 = await request(应用).put(路径('用户设置/隐私')).send({ yanZhengWenTi: '题'.repeat(51) })
    expect(太长.status).toBe(400)
    const 成功 = await request(应用).put(路径('用户设置/隐私')).send({
      keBeiSouSuo: false,
      jiaHaoYouFangShi: 'wen_ti_yan_zheng',
      yanZhengWenTi: '我最喜欢的颜色？',
      yanZhengDaAn: '蓝色',
    })
    expect(成功.status).toBe(200)
    expect(库.社交设置.get(我)).toMatchObject({ 可被搜索: false, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '我最喜欢的颜色？', 验证答案: '蓝色' })
  })

  it('可被搜索=true 同步公开账号=true；公开账号=false 同步可被搜索=false', async () => {
    const 应用 = 建应用()
    await request(应用).put(路径('用户设置/隐私')).send({ keBeiSouSuo: true })
    expect(库.公开设置.get(我)?.公开账号).toBe(true)
    await request(应用).put(路径('用户设置/隐私')).send({ gongKaiZhangHao: false })
    expect(库.社交设置.get(我)?.可被搜索).toBe(false)
  })
})

describe('注销清账：好友申请验证', () => {
  it('清理注销项目数据删除该用户相关好友申请验证行', async () => {
    const 执行: Array<{ sql: string; canShu: unknown[] }> = []
    const 客户端 = {
      query: async (sql: unknown, canShu?: unknown[]) => {
        const 文 = 规整(sql)
        执行.push({ sql: 文, canShu: canShu ?? [] })
        if (文.includes('to_regclass')) return { rows: [{ 存在: true }], rowCount: 1 }
        return { rows: [], rowCount: 0 }
      },
    }
    await 清理注销项目数据(客户端 as never, 我)
    const 删验证 = 执行.find((项) => 项.sql.includes('DELETE FROM "好友申请验证"'))
    expect(删验证).toBeDefined()
    expect(删验证?.sql).toContain('SELECT "ID" FROM "好友申请" WHERE "申请者ID" = $1 OR "接收者ID" = $1')
    expect(删验证?.canShu).toEqual([我])
  })
})

describe('公开编号调用真人接口：加好友、发消息、拉黑/取消拉黑、已读、举报', () => {
  const 对方公开 = 'YHBBBBBBBBBBBBBBBB'
  const 我公开 = 'YHAAAAAAAAAAAAAAAA'

  it('YH 公开编号可加好友并归一化为内部 UUID 落库', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wu_xu_yan_zheng', 验证问题: '', 验证答案: '' })
    const 响应 = await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 对方公开 })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('zi_dong_tong_guo')
    expect(库.好友申请).toHaveLength(1)
    expect(库.好友申请[0]).toMatchObject({ 申请者ID: 我, 接收者ID: 对方, 状态: 'accepted' })
  })

  it('YH 公开编号可发消息、拉消息与标记已读', async () => {
    设好友(我, 对方, 'accepted')
    const 发 = await request(建应用()).post(路径('好友/消息')).send({ jieShouZheId: 对方公开, neiRong: '在吗' })
    expect(发.status).toBe(200)
    expect(库.好友消息).toHaveLength(1)
    expect(库.好友消息[0]).toMatchObject({ 发送者ID: 我, 接收者ID: 对方, 内容: '在吗' })
    const 拉 = await request(建应用()).get(路径(`好友/消息/${对方公开}`))
    expect(拉.status).toBe(200)
    expect(拉.body.shu_ju.lie_biao).toHaveLength(1)
    expect(拉.body.shu_ju.lie_biao[0].nei_rong).toBe('在吗')
    当前用户 = 对方
    const 已读 = await request(建应用()).put(路径(`好友/消息/已读/${我公开}`))
    expect(已读.status).toBe(200)
    expect(库.好友消息[0].已读).toBe(true)
  })

  it('YH 公开编号可拉黑、取消拉黑与删除好友', async () => {
    const 原申请 = 设好友(我, 对方, 'accepted')
    const 拉黑 = await request(建应用()).post(路径('好友/黑名单')).send({ yongHuId: 对方公开 })
    expect(拉黑.status).toBe(200)
    expect(拉黑.body.shu_ju.jie_chu_hao_you).toBe(true)
    expect(库.黑名单).toHaveLength(1)
    expect(库.黑名单[0]).toMatchObject({ 用户ID: 我, 被拉黑者ID: 对方 })
    expect(库.好友申请.find((a) => a.ID === 原申请)?.状态).toBe('rejected')
    const 移除 = await request(建应用()).delete(路径(`好友/黑名单/${对方公开}`))
    expect(移除.status).toBe(200)
    expect(库.黑名单).toHaveLength(0)
    const 新申请 = 设好友(我, 对方, 'accepted')
    const 删好友 = await request(建应用()).delete(路径(`好友/${对方公开}`))
    expect(删好友.status).toBe(200)
    expect(库.好友申请.find((a) => a.ID === 新申请)?.状态).toBe('rejected')
  })

  it('YH 公开编号可举报并归一化为内部 UUID 落库', async () => {
    const 响应 = await request(建应用()).post(路径('资料/举报')).send({ beiJuBaoZheId: 对方公开, yuanYin: 'zha_pian' })
    expect(响应.status).toBe(200)
    expect(库.举报记录).toHaveLength(1)
    expect(库.举报记录[0]).toMatchObject({ 举报者ID: 我, 被举报者ID: 对方 })
  })

  it('非法、不存在或非用户公开编号统一 400 且不落库', async () => {
    const 非法们 = ['not-a-valid-id', 'YHFFFFFFFFFFFFFFFF', 'JS0123456789ABCDEF']
    for (const 值 of 非法们) {
      expect((await request(建应用()).post(路径('好友/申请')).send({ jieShouZheId: 值 })).status, `申请 ${值}`).toBe(400)
      expect((await request(建应用()).post(路径('好友/黑名单')).send({ yongHuId: 值 })).status, `拉黑 ${值}`).toBe(400)
      expect((await request(建应用()).delete(路径(`好友/黑名单/${值}`))).status, `移除黑名单 ${值}`).toBe(400)
      expect((await request(建应用()).delete(路径(`好友/${值}`))).status, `删除好友 ${值}`).toBe(400)
      expect((await request(建应用()).get(路径(`好友/消息/${值}`))).status, `拉消息 ${值}`).toBe(400)
      expect((await request(建应用()).post(路径('好友/消息')).send({ jieShouZheId: 值, neiRong: '在吗' })).status, `发消息 ${值}`).toBe(400)
      expect((await request(建应用()).put(路径(`好友/消息/已读/${值}`))).status, `已读 ${值}`).toBe(400)
      expect((await request(建应用()).post(路径('资料/举报')).send({ beiJuBaoZheId: 值, yuanYin: 'zha_pian' })).status, `举报 ${值}`).toBe(400)
    }
    expect(库.好友申请).toHaveLength(0)
    expect(库.黑名单).toHaveLength(0)
    expect(库.好友消息).toHaveLength(0)
    expect(库.举报记录).toHaveLength(0)
  })
})

describe('资料：名片扩展字段与举报 API', () => {
  it('名片返回拉黑状态、加好友方式与验证问题，非本人只返回公开编号', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '暗号？', 验证答案: '芝麻' })
    库.黑名单.push({ 用户ID: 我, 被拉黑者ID: 对方, 创建时间: new Date().toISOString() })
    const 响应 = await request(建应用()).get(路径(`资料/名片/${对方}`))
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.id).toBe('YHBBBBBBBBBBBBBBBB')
    expect(响应.body.shu_ju.bian_hao).toBe('YHBBBBBBBBBBBBBBBB')
    expect(响应.body.shu_ju.shi_la_hei).toBe(true)
    expect(响应.body.shu_ju.jia_hao_you_fang_shi).toBe('wen_ti_yan_zheng')
    expect(响应.body.shu_ju.yan_zheng_wen_ti).toBe('暗号？')
    expect(JSON.stringify(响应.body)).not.toContain('芝麻')
    expect(JSON.stringify(响应.body)).not.toContain(对方)
  })

  it('名片：生成 AI 编号返回 200 WEI_ZHAO_DAO，其余非法非 UUID 仍 400', async () => {
    const 生成编号 = await request(建应用()).get(路径('资料/名片/JS0123456789ABCDEF'))
    expect(生成编号.status).toBe(200)
    expect(生成编号.body.cheng_gong).toBe(false)
    expect(生成编号.body.cuo_wu_ma).toBe('WEI_ZHAO_DAO')
    const 非法 = await request(建应用()).get(路径('资料/名片/not-a-valid-id'))
    expect(非法.status).toBe(400)
  })

  it('名片 gate：非本人须同时公开账号且可被搜索，任一关闭统一返回 WEI_ZHAO_DAO 不泄露存在性', async () => {
    库.社交设置.set(对方, { 可被搜索: false, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '暗号？', 验证答案: '芝麻' })
    const 不可搜 = await request(建应用()).get(路径(`资料/名片/${对方}`))
    expect(不可搜.status).toBe(200)
    expect(不可搜.body.cheng_gong).toBe(false)
    expect(不可搜.body.cuo_wu_ma).toBe('WEI_ZHAO_DAO')
    expect(JSON.stringify(不可搜.body)).not.toContain('对方')

    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '暗号？', 验证答案: '芝麻' })
    库.公开设置.set(对方, { 公开账号: false, 公开手机号: false, 公开邮箱: false })
    const 非公开 = await request(建应用()).get(路径(`资料/名片/${对方}`))
    expect(非公开.status).toBe(200)
    expect(非公开.body.cheng_gong).toBe(false)
    expect(非公开.body.cuo_wu_ma).toBe('WEI_ZHAO_DAO')
    expect(JSON.stringify(非公开.body)).not.toContain('对方')

    库.公开设置.set(对方, { 公开账号: true, 公开手机号: false, 公开邮箱: false })
    const 可见 = await request(建应用()).get(路径(`资料/名片/${对方}`))
    expect(可见.status).toBe(200)
    expect(可见.body.cheng_gong).toBe(true)
    expect(可见.body.shu_ju.id).toBe('YHBBBBBBBBBBBBBBBB')
    expect(可见.body.shu_ju.bian_hao).toBe('YHBBBBBBBBBBBBBBBB')
    expect(JSON.stringify(可见.body)).not.toContain(对方)
  })

  it('名片只给展示口径：yong_hu_ming 为昵称而非账号用户名；问题验证只给问题不给答案', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'wen_ti_yan_zheng', 验证问题: '暗号？', 验证答案: '芝麻' })
    const 响应 = await request(建应用()).get(路径(`资料/名片/${对方}`))
    expect(响应.status).toBe(200)
    expect(响应.body.cheng_gong).toBe(true)
    expect(响应.body.shu_ju.yong_hu_ming).toBe('对方')
    expect(响应.body.shu_ju.ni_cheng).toBe('对方')
    expect(响应.body.shu_ju.yan_zheng_wen_ti).toBe('暗号？')
    expect(JSON.stringify(响应.body)).not.toContain('duifang')
    expect(JSON.stringify(响应.body)).not.toContain('芝麻')

    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'yan_zheng_xiao_xi', 验证问题: '暗号？', 验证答案: '芝麻' })
    const 非问题 = await request(建应用()).get(路径(`资料/名片/${对方}`))
    expect(非问题.body.cheng_gong).toBe(true)
    expect(非问题.body.shu_ju.yan_zheng_wen_ti).toBe('')
    expect(JSON.stringify(非问题.body)).not.toContain('暗号？')
  })

  it('名片 gate：好友访问不受公开账号/可被搜索限制，签名仍按好友可见性过滤', async () => {
    库.好友申请.push({ ID: 新ID(), 申请者ID: 我, 接收者ID: 对方, 状态: 'accepted', 创建时间: new Date().toISOString(), 更新时间: new Date().toISOString() })
    库.社交设置.set(对方, { 可被搜索: false, 加好友方式: 'yan_zheng_xiao_xi', 验证问题: '', 验证答案: '' })
    库.公开设置.set(对方, { 公开账号: false, 公开手机号: false, 公开邮箱: false })
    找用户(对方)!.签名可见性 = 'jin_hao_you'
    const 好友 = await request(建应用()).get(路径(`资料/名片/${对方}`))
    expect(好友.status).toBe(200)
    expect(好友.body.cheng_gong).toBe(true)
    expect(好友.body.shu_ju.id).toBe('YHBBBBBBBBBBBBBBBB')
    expect(好友.body.shu_ju.bian_hao).toBe('YHBBBBBBBBBBBBBBBB')
    expect(好友.body.shu_ju.shi_hao_you).toBe(true)
    expect(好友.body.shu_ju.qian_ming).toBe('对方签名')
    expect(好友.body.shu_ju.yong_hu_ming).toBe('对方')
    expect(JSON.stringify(好友.body)).not.toContain('duifang')
    expect(JSON.stringify(好友.body)).not.toContain(对方)
  })

  it('名片支持用户公开编号解析；合法但不存在编号返回 200 WEI_ZHAO_DAO', async () => {
    库.社交设置.set(对方, { 可被搜索: true, 加好友方式: 'yan_zheng_xiao_xi', 验证问题: '', 验证答案: '' })
    const 按编号 = await request(建应用()).get(路径('资料/名片/YHBBBBBBBBBBBBBBBB'))
    expect(按编号.status).toBe(200)
    expect(按编号.body.cheng_gong).toBe(true)
    expect(按编号.body.shu_ju.id).toBe('YHBBBBBBBBBBBBBBBB')
    expect(按编号.body.shu_ju.bian_hao).toBe('YHBBBBBBBBBBBBBBBB')
    expect(按编号.body.shu_ju.ni_cheng).toBe('对方')
    expect(JSON.stringify(按编号.body)).not.toContain(对方)

    const 不存在 = await request(建应用()).get(路径('资料/名片/YHFFFFFFFFFFFFFFFF'))
    expect(不存在.status).toBe(200)
    expect(不存在.body.cheng_gong).toBe(false)
    expect(不存在.body.cuo_wu_ma).toBe('WEI_ZHAO_DAO')
  })

  it('名片：本人访问不受公开账号/可被搜索 gate 限制，可见自己的账号用户名', async () => {
    库.社交设置.set(对方, { 可被搜索: false, 加好友方式: 'yan_zheng_xiao_xi', 验证问题: '', 验证答案: '' })
    库.公开设置.set(对方, { 公开账号: false, 公开手机号: false, 公开邮箱: false })
    当前用户 = 对方
    const 本人 = await request(建应用()).get(路径(`资料/名片/${对方}`))
    expect(本人.status).toBe(200)
    expect(本人.body.cheng_gong).toBe(true)
    expect(本人.body.shu_ju.shi_zi_ji).toBe(true)
    expect(本人.body.shu_ju.id).toBe(对方)
    expect(本人.body.shu_ju.bian_hao).toBe('YHBBBBBBBBBBBBBBBB')
    expect(本人.body.shu_ju.yong_hu_ming).toBe('duifang')
    expect(本人.body.shu_ju.ni_cheng).toBe('对方')
  })

  it('举报关联类型与关联 ID 清洗控制字符并校验码点长度，超长 400', async () => {
    const 应用 = 建应用()
    const 类型超长 = await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: 对方, yuanYin: 'zha_pian', guanLianLeiXing: 'a'.repeat(21) })
    expect(类型超长.status).toBe(400)
    expect(类型超长.body.cuo_wu_ma).toBe('REQUEST_PARAMETER_INVALID')
    const ID超长 = await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: 对方, yuanYin: 'zha_pian', guanLianId: 'b'.repeat(65) })
    expect(ID超长.status).toBe(400)
    expect(库.举报记录).toHaveLength(0)
    const 清洗 = await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: 对方, yuanYin: 'zha_pian', guanLianLeiXing: 'yong\u0000_hu', guanLianId: 'id\u0007-1' })
    expect(清洗.status).toBe(200)
    expect(库.举报记录[0]).toMatchObject({ 关联类型: 'yong_hu', 关联ID: 'id-1' })
  })

  it('举报成功写举报记录与审计日志，重复 pending 去重', async () => {
    const 应用 = 建应用()
    const 响应 = await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: 对方, yuanYin: 'zha_pian', buChongShuoMing: '借钱不还' })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.ju_bao_id).toBeTruthy()
    expect(库.举报记录).toHaveLength(1)
    expect(库.举报记录[0]).toMatchObject({ 举报者ID: 我, 被举报者ID: 对方, 原因分类: 'zha_pian', 补充说明: '借钱不还' })
    expect(审计桩.jiLuShenJiRiZhi).toHaveBeenCalledTimes(1)
    const 再次 = await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: 对方, yuanYin: 'yan_han' })
    expect(再次.status).toBe(200)
    expect(再次.body.shu_ju.ju_bao_id).toBe(响应.body.shu_ju.ju_bao_id)
    expect(库.举报记录).toHaveLength(1)
  })

  it('举报校验：原因非法 400、举报自己 400、目标不存在 404、补充说明超长 400', async () => {
    const 应用 = 建应用()
    expect((await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: 对方, yuanYin: 'bu_zhi_dao' })).status).toBe(400)
    expect((await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: 我, yuanYin: 'zha_pian' })).status).toBe(400)
    expect((await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: '99999999-9999-4999-8999-999999999999', yuanYin: 'zha_pian' })).status).toBe(404)
    expect((await request(应用).post(路径('资料/举报')).send({ beiJuBaoZheId: 对方, yuanYin: 'zha_pian', buChongShuoMing: '字'.repeat(501) })).status).toBe(400)
    expect(库.举报记录).toHaveLength(0)
  })
})
