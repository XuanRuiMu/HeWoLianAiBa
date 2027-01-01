import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const 我 = '11111111-1111-4111-8111-111111111111'
const 对方 = '22222222-2222-4222-8222-222222222222'
const 角色A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const 角色B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const 反馈ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const 通知ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'

interface 通知行 {
  ID: string
  发送者ID: string | null
  接收者ID: string
  标题: string
  内容: string
  已读: boolean
  创建时间: string
  已读时间: string | null
  类型: string
  目标ID: string | null
  对象类型: string | null
  对象ID: string | null
  关联反馈ID: string | null
}

interface 偏好行 {
  用户ID: string
  对象类型: string
  对象ID: string
  状态: string
}

interface 假库状态 {
  通知: 通知行[]
  通知偏好: 偏好行[]
  角色: Array<{ ID: string; 用户ID: string; 名字: string; 微信昵称: string | null; 头像: string | null }>
  用户: Array<{
    ID: string
    手机号: string
    用户名: string
    昵称: string
    头像: string | null
    签名: string | null
    签名可见性: string
    签名白名单: string[]
    公开编号: string
  }>
  群: Array<{ ID: string; 名称: string; 头像: string | null; 解散时间: string | null; 创建时间: string }>
  群成员: Array<{ 群ID: string; 用户ID: string; 成员类型: string; 状态: string }>
  好友申请: Array<{ ID: string; 申请者ID: string; 接收者ID: string; 状态: string; 创建时间: string }>
  好友申请验证: Array<{ 申请ID: string; 验证消息: string; 验证方式: string; 验证状态: string; 答错次数: number }>
  好友消息: Array<{
    ID: string
    发送者ID: string
    接收者ID: string
    内容: string
    类型: string
    媒体ID?: string | null
    内容块?: unknown
    被引用消息ID?: string | null
    已读: boolean
    撤回: boolean
    创建时间: string
  }>
  媒体文件: Array<{
    ID: string
    SHA256: string
    类别: string
    原始文件名: string
    大小字节: number
    时长毫秒: number | null
    宽: number | null
    高: number | null
  }>
  意见反馈: Array<Record<string, unknown>>
  序号: number
}

function 初始库(): 假库状态 {
  return {
    通知: [],
    通知偏好: [],
    角色: [
      { ID: 角色A, 用户ID: 我, 名字: '小暖', 微信昵称: '暖暖', 头像: null },
      { ID: 角色B, 用户ID: 我, 名字: '阿澈', 微信昵称: null, 头像: null },
    ],
    用户: [
      { ID: 我, 手机号: '13800000001', 用户名: 'wo', 昵称: '我我', 头像: null, 签名: null, 签名可见性: 'gong_kai', 签名白名单: [], 公开编号: 'YHAAAAAAAAAAAAAAAA' },
      { ID: 对方, 手机号: '13900000002', 用户名: 'duifang', 昵称: '对方', 头像: null, 签名: '对方签名', 签名可见性: 'gong_kai', 签名白名单: [], 公开编号: 'YHBBBBBBBBBBBBBBBB' },
    ],
    群: [],
    群成员: [],
    好友申请: [],
    好友申请验证: [],
    好友消息: [],
    媒体文件: [],
    意见反馈: [],
    序号: 0,
  }
}

let 库: 假库状态 = 初始库()

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }))
const redis桩 = vi.hoisted(() => ({
  get: vi.fn(async () => null as string | null),
  set: vi.fn(async () => 'OK'),
  del: vi.fn(async () => 1),
  incr: vi.fn(async () => 1),
  expire: vi.fn(async () => 1),
  pexpire: vi.fn(async () => 1),
  publish: vi.fn(async () => 1),
  keys: vi.fn(async () => [] as string[]),
  status: 'ready',
}))
const io桩 = vi.hoisted(() => {
  const emit = vi.fn()
  const to = vi.fn(() => ({ emit }))
  return { to, emit }
})
const 审计桩 = vi.hoisted(() => ({ jiLuShenJiRiZhi: vi.fn(async () => undefined) }))
const 日志桩 = vi.hoisted(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }))

function 放行(_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void): void {
  xiaYiBu()
}

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))
vi.mock('../../redis', () => ({
  redis: redis桩,
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
}))
vi.mock('../../socket/io', () => ({ huoQuIo: () => io桩 }))
vi.mock('../../services/审计日志', () => 审计桩)
vi.mock('../../utils/debug日志', () => ({
  debug日志: 日志桩,
  jiLuSocketShiJian: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuAIJiLu: vi.fn(),
}))
vi.mock('../../middleware/管理员', () => ({
  guanLiGaoWeiMenKong: 放行,
  guanLiZhiDuMenKong: 放行,
  guanLiFengJinMenKong: 放行,
  guanLiFengJinShenHeMenKong: 放行,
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
  fanKuiXianLiu: 放行,
  fanKuiCheHuiXianLiu: 放行,
  fanKuiYiDuXianLiu: 放行,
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
}))
const 可见性桩 = vi.hoisted(() => ({
  panDuanKeJian: vi.fn(() => true),
  shiHeFaKeJianXing: vi.fn(() => true),
  是否公开账号: vi.fn(() => true),
  是否可被搜索: vi.fn(() => true),
  duQuSheJiaoYinSi: vi.fn(async () => ({
    keBeiSouSuo: true,
    jiaHaoYouFangShi: 'yan_zheng_xiao_xi',
    yanZhengWenTi: '',
    yanZhengDaAn: '',
  })),
  shiHeFaJiaHaoYouFangShi: vi.fn(() => true),
  cunZaiLaHeiGuanXi: vi.fn(async () => false),
}))
vi.mock('../../services/可见性', () => 可见性桩)
vi.mock('../../services/安全审核', () => ({
  shenHeNeiRongAnQuan: vi.fn(async () => ({ wei_gui: false })),
}))
vi.mock('../../services/IP封禁', () => ({ 获取IP: () => '127.0.0.1' }))
vi.mock('../../services/消息', () => ({
  HaoYou被引用面向: {},
  gou块上下文: async () => ({}),
  好友块头像: () => ({}),
  qingLi消息块XieRu: async () => ({ cheng_gong: true, kuai: null, jianYing: null }),
  校验被引用: async () => ({ cheng_gong: true, id: null }),
  映射块出参: () => [],
}))
vi.mock('../../services/消息内容块', () => ({ kuaiShenHeWenBen: () => '' }))
vi.mock('../../services/好友媒体', () => ({
  yanZhengHaoYouMeiTiGuiShu: async () => ({ he_fa: true }),
  shenHeHaoYouMeiTi: async () => ({ wei_gui: false }),
}))
vi.mock('../../services/AI回复调度器', () => ({
  AI回复调度器: class {
    重置 = vi.fn()
    处理用户消息 = vi.fn()
    作废回合 = vi.fn()
  },
}))
vi.mock('../../services/AI输入准备', () => ({ huoQuJiaoSeIELeiXing: vi.fn(async () => 'I') }))
vi.mock('../../services/夺舍', () => ({
  jiaoSeShiFouBeiDuoShe: vi.fn(async () => false),
  huoQuJiaoSeYongHuId: vi.fn(async () => 我),
}))
vi.mock('../../socket/夺舍', () => ({ zhuanFaYongHuXiaoXiGeiGuanLiYuan: vi.fn(async () => undefined) }))
vi.mock('../../services/公开编号', () => ({
  guiYiHuaJiaoSeBiaoShi: vi.fn(async (zhi: unknown) => {
    const wen = String(zhi ?? '')
    return wen === 'JS0000000000000001' ? 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' : wen
  }),
  guiYiHuaYongHuBiaoShi: vi.fn(async (zhi: unknown) => String(zhi ?? '')),
  huoQuJiaoSeBianHao: vi.fn(async () => 'JS0000000000000001'),
  shiHeFaJiaoSeBianHao: (zhi: string) => /^JS[0-9A-F]{16}$/.test(zhi),
}))
vi.mock('../../socket/管理通道', () => ({ 按身份同步管理房间: vi.fn(async () => undefined) }))

function 规整(sql: unknown): string {
  return String(sql).replace(/\s+/g, ' ').trim()
}

function 新ID(): string {
  库.序号 += 1
  return `eeeeeeee-eeee-4eee-8eee-${String(库.序号).padStart(12, '0')}`
}

function 处理查询(sql: unknown, p: unknown[] = []): { rows: Record<string, unknown>[]; rowCount: number } {
  const 文 = 规整(sql)
  if (文.startsWith('INSERT INTO "通知"')) {
    const 行: 通知行 = {
      ID: 新ID(),
      发送者ID: (p[0] as string | null) ?? null,
      接收者ID: String(p[1]),
      标题: String(p[2]),
      内容: String(p[3]),
      已读: false,
      创建时间: new Date().toISOString(),
      已读时间: null,
      类型: String(p[4] ?? 'xiTongGongGao'),
      目标ID: (p[5] as string | null) ?? null,
      对象类型: (p[6] as string | null) ?? null,
      对象ID: (p[7] as string | null) ?? null,
      关联反馈ID: (p[8] as string | null) ?? null,
    }
    库.通知.push(行)
    return { rows: [行 as unknown as Record<string, unknown>], rowCount: 1 }
  }
  if (文.startsWith('SELECT * FROM "通知" WHERE "接收者ID" = $1')) {
    const 类型筛选 = 文.includes('AND "类型" = $3')
    const 行 = 库.通知
      .filter((n) => n.接收者ID === p[0] && (!类型筛选 || n.类型 === p[2]))
      .sort((a, b) => b.创建时间.localeCompare(a.创建时间))
      .slice(0, Number(p[1] ?? 100))
    return { rows: 行 as unknown as Record<string, unknown>[], rowCount: 行.length }
  }
  if (文.startsWith('SELECT COUNT(*) FROM "通知" WHERE "接收者ID" = $1 AND "已读" = false')) {
    const 数 = 库.通知.filter((n) => n.接收者ID === p[0] && !n.已读).length
    return { rows: [{ count: String(数) }], rowCount: 1 }
  }
  if (文.startsWith('SELECT "类型", COUNT(*) AS "数" FROM "通知" WHERE "接收者ID" = $1 AND "已读" = false GROUP BY "类型"')) {
    const 统计 = new Map<string, number>()
    for (const n of 库.通知) {
      if (n.接收者ID === p[0] && !n.已读) 统计.set(n.类型, (统计.get(n.类型) ?? 0) + 1)
    }
    const 行 = [...统计.entries()].map(([类型, 数]) => ({ 类型, 数: String(数) }))
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "接收者ID" = $1 AND "类型" = \'haoYouXiaoXi\' AND "目标ID" = $2 AND "已读" = false')) {
    let 数 = 0
    for (const n of 库.通知) {
      if (n.接收者ID === p[0] && n.类型 === 'haoYouXiaoXi' && n.目标ID === p[1] && !n.已读) {
        n.已读 = true
        n.已读时间 = new Date().toISOString()
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (文.startsWith('UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "接收者ID" = $1 AND "类型" = \'haoYouXiaoXi\' AND "已读" = false')) {
    let 数 = 0
    for (const n of 库.通知) {
      if (n.接收者ID === p[0] && n.类型 === 'haoYouXiaoXi' && !n.已读) {
        n.已读 = true
        n.已读时间 = new Date().toISOString()
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (文.startsWith('UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "ID" = $1 AND "接收者ID" = $2 AND "已读" = false RETURNING *')) {
    const 行 = 库.通知.find((n) => n.ID === p[0] && n.接收者ID === p[1] && !n.已读)
    if (!行) return { rows: [], rowCount: 0 }
    行.已读 = true
    行.已读时间 = new Date().toISOString()
    return { rows: [行 as unknown as Record<string, unknown>], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "接收者ID" = $1 AND "关联反馈ID" = $2 AND "已读" = false')) {
    let 数 = 0
    for (const n of 库.通知) {
      if (n.接收者ID === p[0] && n.关联反馈ID === p[1] && !n.已读) {
        n.已读 = true
        n.已读时间 = new Date().toISOString()
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (文.startsWith('UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "接收者ID" = $1 AND "已读" = false')) {
    let 数 = 0
    for (const n of 库.通知) {
      if (n.接收者ID === p[0] && !n.已读) {
        n.已读 = true
        n.已读时间 = new Date().toISOString()
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (文.startsWith('SELECT "状态" FROM "通知偏好" WHERE "用户ID" = $1 AND "对象类型" = $2 AND "对象ID" = $3')) {
    const 行 = 库.通知偏好.find((x) => x.用户ID === p[0] && x.对象类型 === p[1] && x.对象ID === p[2])
    return { rows: 行 ? [{ 状态: 行.状态 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT * FROM "通知偏好" WHERE "用户ID" = $1')) {
    const 行 = 库.通知偏好.filter((x) => x.用户ID === p[0])
    return { rows: 行 as unknown as Record<string, unknown>[], rowCount: 行.length }
  }
  if (文.startsWith('INSERT INTO "通知偏好"')) {
    const 行: 偏好行 = { 用户ID: String(p[0]), 对象类型: String(p[1]), 对象ID: String(p[2]), 状态: String(p[3]) }
    const 旧 = 库.通知偏好.findIndex((x) => x.用户ID === 行.用户ID && x.对象类型 === 行.对象类型 && x.对象ID === 行.对象ID)
    if (旧 >= 0) 库.通知偏好[旧] = 行
    else 库.通知偏好.push(行)
    return { rows: [行 as unknown as Record<string, unknown>], rowCount: 1 }
  }
  if (文.startsWith('SELECT "ID", "名字", "微信昵称", "头像" FROM "角色" WHERE "用户ID" = $1')) {
    const 行 = 库.角色.filter((r) => r.用户ID === p[0])
    return { rows: 行 as unknown as Record<string, unknown>[], rowCount: 行.length }
  }
  if (文.startsWith('SELECT "名字", "微信昵称" FROM "角色" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 库.角色.find((r) => r.ID === p[0])
    return { rows: 行 ? [{ 名字: 行.名字, 微信昵称: 行.微信昵称 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT 1 FROM "角色" WHERE "ID" = $1 AND "用户ID" = $2')) {
    const 行 = 库.角色.find((r) => r.ID === p[0] && r.用户ID === p[1])
    return { rows: 行 ? [{ '?column?': 1 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT 1 FROM "好友申请" WHERE "状态" = \'accepted\' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1))')) {
    const 行 = 库.好友申请.find(
      (a) =>
        a.状态 === 'accepted' &&
        ((a.申请者ID === p[0] && a.接收者ID === p[1]) || (a.申请者ID === p[1] && a.接收者ID === p[0])),
    )
    return { rows: 行 ? [{ '?column?': 1 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.includes('AS "未读数"') && 文.includes('FROM "好友消息" m')) {
    const 行 = 库.好友申请
      .filter((a) => a.状态 === 'accepted' && (a.申请者ID === p[0] || a.接收者ID === p[0]))
      .map((a) => {
        const 好友ID = a.申请者ID === p[0] ? a.接收者ID : a.申请者ID
        const u = 库.用户.find((x) => x.ID === 好友ID)
        const 未读 = 库.好友消息.filter((m) => m.发送者ID === 好友ID && m.接收者ID === p[0] && !m.已读 && !m.撤回).length
        return {
          好友ID,
          用户名: u?.用户名 ?? null,
          昵称: u?.昵称 ?? null,
          头像: u?.头像 ?? null,
          签名: u?.签名 ?? null,
          签名可见性: u?.签名可见性 ?? 'gong_kai',
          签名白名单: u?.签名白名单 ?? [],
          未读数: String(未读),
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.includes('SELECT DISTINCT CASE WHEN a."申请者ID" = $1 THEN a."接收者ID" ELSE a."申请者ID" END AS "好友ID"')) {
    const 行 = 库.好友申请
      .filter((a) => a.状态 === 'accepted' && (a.申请者ID === p[0] || a.接收者ID === p[0]))
      .map((a) => {
        const 好友ID = a.申请者ID === p[0] ? a.接收者ID : a.申请者ID
        const u = 库.用户.find((x) => x.ID === 好友ID)
        return {
          好友ID,
          用户名: u?.用户名 ?? null,
          昵称: u?.昵称 ?? null,
          头像: u?.头像 ?? null,
          签名: u?.签名 ?? null,
          签名可见性: u?.签名可见性 ?? 'gong_kai',
          签名白名单: u?.签名白名单 ?? [],
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT "发送者ID", COUNT(*) AS "未读数" FROM "好友消息" WHERE "接收者ID" = $1')) {
    const 统计 = new Map<string, number>()
    for (const m of 库.好友消息) {
      if (m.接收者ID === p[0] && !m.已读 && !m.撤回) {
        统计.set(m.发送者ID, (统计.get(m.发送者ID) ?? 0) + 1)
      }
    }
    const 行 = [...统计.entries()].map(([发送者ID, 数]) => ({ 发送者ID, 未读数: String(数) }))
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('UPDATE "好友消息" SET "已读" = TRUE WHERE "发送者ID" = $1 AND "接收者ID" = $2 AND "已读" = FALSE')) {
    let 数 = 0
    for (const m of 库.好友消息) {
      if (m.发送者ID === p[0] && m.接收者ID === p[1] && !m.已读) {
        m.已读 = true
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (文.startsWith('UPDATE "好友消息" SET "已读" = TRUE WHERE "接收者ID" = $1 AND "已读" = FALSE')) {
    let 数 = 0
    for (const m of 库.好友消息) {
      if (m.接收者ID === p[0] && !m.已读) {
        m.已读 = true
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (文.startsWith('INSERT INTO "好友消息"')) {
    const 行 = {
      ID: 新ID(),
      发送者ID: String(p[0]),
      接收者ID: String(p[1]),
      内容: String(p[2]),
      类型: String(p[3]),
      媒体ID: (p[4] as string | null) ?? null,
      内容块: p[5] ? JSON.parse(String(p[5])) : null,
      被引用消息ID: (p[6] as string | null) ?? null,
      已读: false,
      撤回: false,
      创建时间: new Date().toISOString(),
    }
    库.好友消息.push(行)
    return { rows: [{ ID: 行.ID, 创建时间: 行.创建时间 }], rowCount: 1 }
  }
  if (文.startsWith('SELECT m."ID", m."发送者ID", m."接收者ID", m."内容", m."类型", m."媒体ID", m."已读", m."撤回", m."创建时间", m."内容块", m."被引用消息ID", f."SHA256"') && 文.includes('WHERE m."ID" = $1 LIMIT 1')) {
    const 行 = 库.好友消息.find((m) => m.ID === p[0])
    if (!行) return { rows: [], rowCount: 0 }
    const 媒体 = 行.媒体ID ? 库.媒体文件.find((f) => f.ID === 行.媒体ID) : undefined
    return {
      rows: [{
        ...行,
        SHA256: 媒体?.SHA256 ?? null,
        类别: 媒体?.类别 ?? null,
        原始文件名: 媒体?.原始文件名 ?? null,
        大小字节: 媒体?.大小字节 ?? null,
        时长毫秒: 媒体?.时长毫秒 ?? null,
        宽: 媒体?.宽 ?? null,
        高: 媒体?.高 ?? null,
      }],
      rowCount: 1,
    }
  }
  if (文.includes('UPDATE "好友申请" SET "状态" = \'accepted\'') && 文.includes('RETURNING "申请者ID"')) {
    const 行 = 库.好友申请.find((a) => a.ID === p[0] && a.接收者ID === p[1] && a.状态 === 'pending')
    if (!行) return { rows: [], rowCount: 0 }
    行.状态 = 'accepted'
    return { rows: [{ 申请者ID: 行.申请者ID }], rowCount: 1 }
  }
  if (文.includes('UPDATE "好友申请" SET "状态" = \'rejected\'') && 文.includes('RETURNING "ID"')) {
    const 行 = 库.好友申请.find((a) => a.ID === p[0] && a.接收者ID === p[1] && a.状态 === 'pending')
    if (!行) return { rows: [], rowCount: 0 }
    行.状态 = 'rejected'
    return { rows: [{ ID: 行.ID, 申请者ID: 行.申请者ID }], rowCount: 1 }
  }
  if (文.startsWith('SELECT * FROM "意见反馈" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 库.意见反馈.find((f) => f.ID === p[0])
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "意见反馈" SET "状态" = $1, "管理备注" = $2')) {
    const 行 = 库.意见反馈.find((f) => f.ID === p[2])
    if (!行) return { rows: [], rowCount: 0 }
    行.状态 = p[0]
    行.管理备注 = p[1]
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "意见反馈" SET "状态" = $1, "更新时间" = NOW() WHERE "ID" = $2 RETURNING *')) {
    const 行 = 库.意见反馈.find((f) => f.ID === p[1])
    if (!行) return { rows: [], rowCount: 0 }
    行.状态 = p[0]
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('SELECT "ID" FROM "意见反馈" WHERE "ID" = $1 AND "用户ID" = $2')) {
    const 行 = 库.意见反馈.find((f) => f.ID === p[0] && f.用户ID === p[1])
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "ID" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 库.用户.find((u) => u.ID === p[0])
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT g."ID", g."名称", g."头像" FROM "群成员" m JOIN "群" g ON g."ID" = m."群ID"')) {
    const 行 = 库.群成员
      .filter((m) => m.用户ID === p[0] && m.成员类型 === '用户' && m.状态 === '在群')
      .map((m) => 库.群.find((g) => g.ID === m.群ID))
      .filter((g): g is 假库状态['群'][number] => Boolean(g && !g.解散时间))
      .map((g) => ({ ID: g.ID, 名称: g.名称, 头像: g.头像 }))
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT 1 FROM "群成员" WHERE "群ID" = $1 AND "用户ID" = $2 AND "成员类型" = \'用户\' AND "状态" = \'在群\' LIMIT 1')) {
    const 命中 = 库.群成员.some((m) => m.群ID === p[0] && m.用户ID === p[1] && m.成员类型 === '用户' && m.状态 === '在群')
    return { rows: 命中 ? [{ '?column?': 1 }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (文.includes('SELECT u."ID", u."手机号", u."用户名", u."昵称", u."头像", u."签名", u."签名可见性", u."签名白名单", u."公开编号"') && 文.includes('LEFT JOIN "社交隐私设置" s')) {
    const 关键词 = String(p[0])
    const 查看者 = String(p[1])
    const 命中 = 库.用户.filter((u) => u.ID !== 查看者 && (u.手机号 === 关键词 || u.用户名 === 关键词 || u.公开编号 === 关键词 || u.ID === 关键词))
    return {
      rows: 命中.map((u) => ({
        ...u,
        公开账号: true,
        公开手机号: false,
        可被搜索: true,
        加好友方式: 'yan_zheng_xiao_xi',
        验证问题: '',
      })),
      rowCount: 命中.length,
    }
  }
  if (文.startsWith('SELECT "公开账号" FROM "账号公开设置" WHERE "用户ID" = $1 LIMIT 1')) {
    return { rows: [], rowCount: 0 }
  }
  if (文.startsWith('SELECT "ID" FROM "好友申请" WHERE "申请者ID" = $1 AND "接收者ID" = $2 LIMIT 1')) {
    const 行 = 库.好友申请.find((a) => a.申请者ID === p[0] && a.接收者ID === p[1])
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('INSERT INTO "好友申请" ("申请者ID", "接收者ID", "状态") VALUES ($1, $2, $3) RETURNING "ID"')) {
    const 行 = { ID: 新ID(), 申请者ID: String(p[0]), 接收者ID: String(p[1]), 状态: String(p[2]), 创建时间: new Date().toISOString() }
    库.好友申请.push(行)
    return { rows: [{ ID: 行.ID }], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "好友申请" SET "状态" = $2, "更新时间" = NOW() WHERE "ID" = $1')) {
    const 行 = 库.好友申请.find((a) => a.ID === p[0])
    if (行) 行.状态 = String(p[1])
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('INSERT INTO "好友申请验证"')) {
    const 行 = {
      申请ID: String(p[0]),
      验证消息: String(p[1] ?? ''),
      验证方式: String(p[2] ?? 'yan_zheng_xiao_xi'),
      验证状态: String(p[3] ?? 'wu'),
      答错次数: Number(p[4] ?? 0),
    }
    const 旧 = 库.好友申请验证.findIndex((x) => x.申请ID === 行.申请ID)
    if (旧 >= 0) 库.好友申请验证[旧] = 行
    else 库.好友申请验证.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.includes('SELECT a."ID", a."状态", a."申请者ID", v."验证状态", v."验证方式", v."答错次数"')) {
    const 行 = 库.好友申请.find(
      (a) => a.状态 === 'pending' && ((a.申请者ID === p[0] && a.接收者ID === p[1]) || (a.申请者ID === p[1] && a.接收者ID === p[0])),
    )
    if (!行) return { rows: [], rowCount: 0 }
    const 验证 = 库.好友申请验证.find((v) => v.申请ID === 行.ID)
    return {
      rows: [{ ID: 行.ID, 状态: 行.状态, 申请者ID: 行.申请者ID, 验证状态: 验证?.验证状态 ?? 'wu', 验证方式: 验证?.验证方式 ?? 'yan_zheng_xiao_xi', 答错次数: 验证?.答错次数 ?? 0 }],
      rowCount: 1,
    }
  }
  if (文.startsWith('UPDATE "好友申请验证" SET "验证状态" = $2, "答错次数" = $3, "更新时间" = NOW() WHERE "申请ID" = $1')) {
    const 行 = 库.好友申请验证.find((v) => v.申请ID === p[0])
    if (行) {
      行.验证状态 = String(p[1])
      行.答错次数 = Number(p[2])
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  return { rows: [], rowCount: 0 }
}

import {
  chuangJianTongZhi,
  chuangJianHaoYouShenQingTongZhi,
  chuangJianHaoYouShenQingJieGuoTongZhi,
  chuangJianFanKuiJieGuoTongZhi,
  chuangJianAiXiaoXiTongZhi,
  chuangJianQunYaoQingTongZhi,
  chuangJianQunRuQunTongZhi,
  qingLiSuoYouWeiDuTongZhi,
  huoQuTongZhiLieBiao,
  huoQuTongZhiPianHaoXiang,
  sheZhiTongZhiPianHao,
  TongZhiLeiXingMoRen,
  TongZhiLeiXingShuoMing,
  DangQianAiHuiHuaJian,
} from '../../services/通知'
import 通知路由 from '../通知'
import 好友路由 from '../好友'
import { gengXinFanKuiZhuangTai } from '../../services/意见反馈'
import { 发出角色事件即发 } from '../../socket/事件出口'
import { 初始化聊天Socket } from '../../socket/聊天'
import { guiYiHuaJiaoSeBiaoShi } from '../../services/公开编号'

function 建应用(luYou: express.Router, qianZhui: string, dangQian用户 = 我) {
  const 应用 = express()
  应用.use(express.json())
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    qingQiu.url = decodeURI(qingQiu.url)
    xiaYiBu()
  })
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    ;(qingQiu as unknown as { yong_hu: { 用户ID: string } }).yong_hu = { 用户ID: dangQian用户 }
    xiaYiBu()
  })
  应用.use(qianZhui, luYou)
  return 应用
}

beforeEach(() => {
  库 = 初始库()
  数据库桩.query.mockReset()
  数据库桩.query.mockImplementation(async (sql: unknown, p?: unknown[]) => 处理查询(sql, p))
  数据库桩.connect.mockReset()
  redis桩.get.mockReset()
  redis桩.get.mockResolvedValue(null)
  redis桩.set.mockReset()
  redis桩.set.mockResolvedValue('OK')
  redis桩.del.mockReset()
  redis桩.del.mockResolvedValue(1)
  io桩.to.mockClear()
  io桩.emit.mockClear()
  审计桩.jiLuShenJiRiZhi.mockClear()
  日志桩.error.mockClear()
  可见性桩.panDuanKeJian.mockReset()
  可见性桩.panDuanKeJian.mockReturnValue(true)
  可见性桩.是否公开账号.mockReset()
  可见性桩.是否公开账号.mockReturnValue(true)
  可见性桩.是否可被搜索.mockReset()
  可见性桩.是否可被搜索.mockReturnValue(true)
  可见性桩.duQuSheJiaoYinSi.mockReset()
  可见性桩.duQuSheJiaoYinSi.mockImplementation(async () => ({
    keBeiSouSuo: true,
    jiaHaoYouFangShi: 'yan_zheng_xiao_xi',
    yanZhengWenTi: '',
    yanZhengDaAn: '',
  }))
  可见性桩.cunZaiLaHeiGuanXi.mockReset()
  可见性桩.cunZaiLaHeiGuanXi.mockResolvedValue(false)
})

describe('通知类型默认开关（Q20=A）', () => {
  it('重要/需行动类默认开，消息类默认关', () => {
    expect(TongZhiLeiXingMoRen.haoYouShenQing).toBe(true)
    expect(TongZhiLeiXingMoRen.haoYouShenQingJieGuo).toBe(true)
    expect(TongZhiLeiXingMoRen.xiTongGongGao).toBe(true)
    expect(TongZhiLeiXingMoRen.zhangHaoAnQuan).toBe(true)
    expect(TongZhiLeiXingMoRen.fanKuiJieGuo).toBe(true)
    expect(TongZhiLeiXingMoRen.qunYaoQing).toBe(true)
    expect(TongZhiLeiXingMoRen.qunTiJi).toBe(true)
    expect(TongZhiLeiXingMoRen.haoYouXiaoXi).toBe(false)
    expect(TongZhiLeiXingMoRen.aiXiaoXi).toBe(false)
    expect(TongZhiLeiXingMoRen.qunXiaoXi).toBe(false)
  })
})

describe('通知创建统一入口：类型默认 + 对象三态（Q21=C）', () => {
  it('消息类默认不落库不推送，重要类默认落库并推送', async () => {
    const 被过滤 = await chuangJianTongZhi({
      jie_shou_zhe_id: 我,
      biao_ti: '新的好友消息',
      nei_rong: '在吗',
      lei_xing: 'haoYouXiaoXi',
      mu_biao_id: 对方,
      dui_xiang_lei_xing: 'haoYou',
      dui_xiang_id: 对方,
    })
    expect(被过滤).toBeNull()
    expect(库.通知).toHaveLength(0)
    expect(io桩.emit).not.toHaveBeenCalled()

    const 重要 = await chuangJianTongZhi({
      jie_shou_zhe_id: 我,
      biao_ti: '新的好友申请',
      nei_rong: '有人请求添加你为好友',
      lei_xing: 'haoYouShenQing',
      mu_biao_id: 对方,
      dui_xiang_lei_xing: 'haoYou',
      dui_xiang_id: 对方,
    })
    expect(重要).not.toBeNull()
    expect(重要?.lei_xing).toBe('haoYouShenQing')
    expect(重要?.mu_biao_id).toBe(对方)
    expect(库.通知).toHaveLength(1)
    expect(io桩.to).toHaveBeenCalledWith(我)
    expect(io桩.emit).toHaveBeenCalledWith('通知新', expect.objectContaining({ lei_xing: 'haoYouShenQing' }))
  })

  it('对象强制开让默认关的消息类落库，强制关压掉默认开的重要类，跟随默认走类型默认', async () => {
    库.通知偏好.push({ 用户ID: 我, 对象类型: 'haoYou', 对象ID: 对方, 状态: 'qiangZhiKai' })
    const 开 = await chuangJianTongZhi({
      jie_shou_zhe_id: 我,
      biao_ti: '新的好友消息',
      nei_rong: '在吗',
      lei_xing: 'haoYouXiaoXi',
      mu_biao_id: 对方,
      dui_xiang_lei_xing: 'haoYou',
      dui_xiang_id: 对方,
    })
    expect(开).not.toBeNull()
    expect(库.通知).toHaveLength(1)

    库.通知偏好 = [{ 用户ID: 我, 对象类型: 'haoYou', 对象ID: 对方, 状态: 'qiangZhiGuan' }]
    const 关 = await chuangJianTongZhi({
      jie_shou_zhe_id: 我,
      biao_ti: '新的好友申请',
      nei_rong: '有人请求添加你为好友',
      lei_xing: 'haoYouShenQing',
      mu_biao_id: 对方,
      dui_xiang_lei_xing: 'haoYou',
      dui_xiang_id: 对方,
    })
    expect(关).toBeNull()
    expect(库.通知).toHaveLength(1)

    库.通知偏好 = [{ 用户ID: 我, 对象类型: 'ai', 对象ID: 角色A, 状态: 'genSui' }]
    const 跟随 = await chuangJianTongZhi({
      jie_shou_zhe_id: 我,
      biao_ti: '来自AI的消息',
      nei_rong: '想你了',
      lei_xing: 'aiXiaoXi',
      mu_biao_id: 'JS0000000000000001',
      dui_xiang_lei_xing: 'ai',
      dui_xiang_id: 角色A,
    })
    expect(跟随).toBeNull()
  })

  it('好友申请通知带类型/目标/对象；申请结果通知带类型/目标/对象', async () => {
    await chuangJianHaoYouShenQingTongZhi({ shen_qing_zhe_id: 对方, jie_shou_zhe_id: 我, yan_zheng_xiao_xi: '我是对方' })
    expect(库.通知[0]).toMatchObject({
      类型: 'haoYouShenQing',
      目标ID: 对方,
      对象类型: 'haoYou',
      对象ID: 对方,
      发送者ID: 对方,
      接收者ID: 我,
    })
    await chuangJianHaoYouShenQingJieGuoTongZhi({ shen_qing_zhe_id: 对方, jie_shou_zhe_id: 我, jie_guo: 'accepted' })
    expect(库.通知[1]).toMatchObject({
      类型: 'haoYouShenQingJieGuo',
      目标ID: 我,
      对象类型: 'haoYou',
      对象ID: 我,
      接收者ID: 对方,
    })
    expect(库.通知[1].标题).toContain('通过')
  })
})

describe('反馈结果通知（Q24=A）', () => {
  it('创建带关联反馈ID与目标ID的反馈结果通知', async () => {
    const 结果 = await chuangJianFanKuiJieGuoTongZhi({
      yong_hu_id: 我,
      fan_kui_id: 反馈ID,
      zhuang_tai: 'yiJieJue',
      guan_li_bei_zhu: '已修复该问题',
    })
    expect(结果).not.toBeNull()
    expect(库.通知[0]).toMatchObject({
      类型: 'fanKuiJieGuo',
      目标ID: 反馈ID,
      关联反馈ID: 反馈ID,
      接收者ID: 我,
      内容: '已修复该问题',
    })
  })

  it('管理员更新反馈状态时自动创建反馈结果通知', async () => {
    库.意见反馈.push({
      ID: 反馈ID,
      用户ID: 我,
      状态: 'xinJian',
      管理备注: null,
      页面标识: 'liaoTian',
      分类: 'aiLiaoTian',
      满意度: 4,
      正文: '这是一条足够长的反馈正文',
      标签: [],
      消息引用: [],
      表情包引用: [],
      设备信息: {},
      创建时间: '2026-12-01T00:00:00.000Z',
      更新时间: '2026-12-01T00:00:00.000Z',
    })
    const 结果 = await gengXinFanKuiZhuangTai({
      fan_kui_id: 反馈ID,
      xin_zhuang_tai: 'chuLiZhong',
      guan_li_bei_zhu: '正在排查',
    })
    expect(结果.cheng_gong).toBe(true)
    expect(库.通知).toHaveLength(1)
    expect(库.通知[0]).toMatchObject({
      类型: 'fanKuiJieGuo',
      目标ID: 反馈ID,
      关联反馈ID: 反馈ID,
      接收者ID: 我,
      内容: '正在排查',
    })
  })
})

describe('AI 消息通知与当前会话豁免（Q25）', () => {
  it('默认不通知；对象强制开后通知；正在与当前 AI 对话时无论设置如何都不通知', async () => {
    const 默认 = await chuangJianAiXiaoXiTongZhi({
      yong_hu_id: 我,
      jiao_se_id: 角色A,
      jiao_se_bian_hao: 'JS0000000000000001',
      nei_rong: '今天过得怎么样',
    })
    expect(默认).toBeNull()

    库.通知偏好.push({ 用户ID: 我, 对象类型: 'ai', 对象ID: 角色A, 状态: 'qiangZhiKai' })
    const 开 = await chuangJianAiXiaoXiTongZhi({
      yong_hu_id: 我,
      jiao_se_id: 角色A,
      jiao_se_bian_hao: 'JS0000000000000001',
      nei_rong: '今天过得怎么样',
    })
    expect(开).not.toBeNull()
    expect(开).toMatchObject({
      lei_xing: 'aiXiaoXi',
      mu_biao_id: 'JS0000000000000001',
      dui_xiang_lei_xing: 'ai',
      dui_xiang_id: 角色A,
      jie_shou_zhe_id: 我,
    })
    expect(库.通知[0]).toMatchObject({
      类型: 'aiXiaoXi',
      目标ID: 'JS0000000000000001',
      对象类型: 'ai',
      对象ID: 角色A,
      接收者ID: 我,
    })
    expect(开?.biao_ti).toContain('暖暖')

    redis桩.get.mockImplementation(async (jian: string) =>
      jian === DangQianAiHuiHuaJian(我) ? 角色A : null,
    )
    const 当前会话 = await chuangJianAiXiaoXiTongZhi({
      yong_hu_id: 我,
      jiao_se_id: 角色A,
      jiao_se_bian_hao: 'JS0000000000000001',
      nei_rong: '还在吗',
    })
    expect(当前会话).toBeNull()
    expect(库.通知).toHaveLength(1)
  })

  it('主动关怀调度器不再单独插入「来自 AI 的关心」通知', () => {
    const 源 = readFileSync(resolve(__dirname, '../../services/主动关怀调度器.ts'), 'utf8')
    expect(源).not.toContain('INSERT INTO "通知"')
    expect(源).not.toContain('来自 AI 的关心')
    expect(源).not.toContain('jiLuGuanHuaiFaSong')
  })

  it('事件出口对角色回复统一走 AI 消息通知入口', () => {
    const 源 = readFileSync(resolve(__dirname, '../../socket/事件出口.ts'), 'utf8')
    expect(源).toContain('chuangJianAiXiaoXiTongZhi')
    expect(源).toContain("'角色回复'")
  })

  it('系统提示（安全拦截/AI错误）不创建 AI 消息通知，正常 AI 回复才创建', async () => {
    库.通知偏好.push({ 用户ID: 我, 对象类型: 'ai', 对象ID: 角色A, 状态: 'qiangZhiKai' })
    const 发出 = (消息列表: unknown[]) => {
      发出角色事件即发({
        io: io桩 as never,
        房间: 我,
        事件名: '角色回复',
        角色ID: 角色A,
        已知公开编号: 'JS0000000000000001',
        构造载荷: () => ({ 角色ID: 'JS0000000000000001', 消息列表 }),
      })
    }
    发出([
      {
        id: 'sys-1',
        fa_song_zhe_id: 'system',
        fa_song_zhe_lei_xing: 'xitong',
        nei_rong: '内容包含敏感信息',
        lei_xing: 'xitong_ti_shi',
      },
    ])
    await new Promise((jie) => setTimeout(jie, 20))
    expect(库.通知).toHaveLength(0)

    发出([
      {
        id: 'ai-1',
        fa_song_zhe_id: 角色A,
        fa_song_zhe_lei_xing: 'jiaose',
        nei_rong: '今天过得怎么样',
        lei_xing: 'wenBen',
      },
    ])
    await new Promise((jie) => setTimeout(jie, 20))
    expect(库.通知).toHaveLength(1)
    expect(库.通知[0]).toMatchObject({ 类型: 'aiXiaoXi', 对象ID: 角色A, 接收者ID: 我 })
  })
})

describe('通知列表/清理未读/偏好接口', () => {
  it('列表返回新字段并支持按类型筛选；清理未读把全部未读标已读并返回条数', async () => {
    库.通知.push(
      { ID: 通知ID, 发送者ID: null, 接收者ID: 我, 标题: '公告', 内容: '内容', 已读: false, 创建时间: '2026-12-20T00:00:00.000Z', 已读时间: null, 类型: 'xiTongGongGao', 目标ID: null, 对象类型: null, 对象ID: null, 关联反馈ID: null },
      { ID: 新ID(), 发送者ID: 对方, 接收者ID: 我, 标题: '好友消息', 内容: '在吗', 已读: false, 创建时间: '2026-12-21T00:00:00.000Z', 已读时间: null, 类型: 'haoYouXiaoXi', 目标ID: 对方, 对象类型: 'haoYou', 对象ID: 对方, 关联反馈ID: null },
    )
    const 应用 = 建应用(通知路由, '/api/通知')
    const 列表 = await request(应用).get('/api/通知')
    expect(列表.status).toBe(200)
    expect(列表.body.shu_ju.wei_du_shu).toBe(2)
    expect(列表.body.shu_ju.wei_du_fen_lei).toEqual({ xiTongGongGao: 1, haoYouXiaoXi: 1 })
    expect(列表.body.shu_ju.lie_biao[0]).toMatchObject({ lei_xing: 'haoYouXiaoXi', mu_biao_id: 对方, dui_xiang_lei_xing: 'haoYou', dui_xiang_id: 对方 })
    const 筛选 = await request(应用).get('/api/通知').query({ lei_xing: 'xiTongGongGao' })
    expect(筛选.body.shu_ju.lie_biao).toHaveLength(1)
    expect(筛选.body.shu_ju.lie_biao[0].lei_xing).toBe('xiTongGongGao')

    const 清理 = await request(应用).put('/api/通知/清理未读')
    expect(清理.status).toBe(200)
    expect(清理.body.shu_ju.qing_li_shu).toBe(2)
    expect(库.通知.every((n) => n.已读)).toBe(true)
    expect(await qingLiSuoYouWeiDuTongZhi(我)).toBe(0)
  })

  it('偏好接口返回 AI 角色/好友对象与当前三态，PUT 校验枚举与归属后 upsert', async () => {
    库.好友申请.push({ ID: 新ID(), 申请者ID: 我, 接收者ID: 对方, 状态: 'accepted', 创建时间: '2026-12-01T00:00:00.000Z' })
    库.通知偏好.push({ 用户ID: 我, 对象类型: 'ai', 对象ID: 角色A, 状态: 'qiangZhiKai' })
    const 应用 = 建应用(通知路由, '/api/通知')
    const 读 = await request(应用).get('/api/通知/偏好')
    expect(读.status).toBe(200)
    expect(读.body.shu_ju.dui_xiang.ai.map((x: { id: string }) => x.id)).toEqual([角色A, 角色B])
    expect(读.body.shu_ju.dui_xiang.hao_you.map((x: { id: string }) => x.id)).toEqual([对方])
    expect(读.body.shu_ju.pian_hao).toEqual([{ dui_xiang_lei_xing: 'ai', dui_xiang_id: 角色A, zhuang_tai: 'qiangZhiKai' }])

    const 写 = await request(应用).put('/api/通知/偏好').send({ dui_xiang_lei_xing: 'haoYou', dui_xiang_id: 对方, zhuang_tai: 'qiangZhiKai' })
    expect(写.status).toBe(200)
    expect(库.通知偏好.find((x) => x.对象类型 === 'haoYou' && x.对象ID === 对方)?.状态).toBe('qiangZhiKai')

    const 非法状态 = await request(应用).put('/api/通知/偏好').send({ dui_xiang_lei_xing: 'haoYou', dui_xiang_id: 对方, zhuang_tai: 'suiBian' })
    expect(非法状态.status).toBe(400)
    const 非好友 = await request(应用).put('/api/通知/偏好').send({ dui_xiang_lei_xing: 'haoYou', dui_xiang_id: '33333333-3333-4333-8333-333333333333', zhuang_tai: 'qiangZhiKai' })
    expect(非好友.status).toBe(404)
    const 非我角色 = await request(应用).put('/api/通知/偏好').send({ dui_xiang_lei_xing: 'ai', dui_xiang_id: '44444444-4444-4444-8444-444444444444', zhuang_tai: 'qiangZhiKai' })
    expect(非我角色.status).toBe(404)

    const 偏好汇总 = await huoQuTongZhiPianHaoXiang(我)
    expect(偏好汇总.dui_xiang.ai).toHaveLength(2)
    const 设置结果 = await sheZhiTongZhiPianHao(我, 'ai', 角色B, 'qiangZhiGuan')
    expect(设置结果.cheng_gong).toBe(true)
    expect(库.通知偏好.find((x) => x.对象类型 === 'ai' && x.对象ID === 角色B)?.状态).toBe('qiangZhiGuan')
  })

  it('单条已读与全部已读保持原语义', async () => {
    库.通知.push(
      { ID: 通知ID, 发送者ID: null, 接收者ID: 我, 标题: '公告', 内容: '内容', 已读: false, 创建时间: '2026-12-20T00:00:00.000Z', 已读时间: null, 类型: 'xiTongGongGao', 目标ID: null, 对象类型: null, 对象ID: null, 关联反馈ID: null },
    )
    const 应用 = 建应用(通知路由, '/api/通知')
    const 单 = await request(应用).put(`/api/通知/${通知ID}/已读`)
    expect(单.status).toBe(200)
    expect(单.body.shu_ju.yi_du).toBe(true)
    const 列表 = await huoQuTongZhiLieBiao(我)
    expect(列表.wei_du_shu).toBe(0)
  })
})

describe('好友未读与好友消息 socket 推送', () => {
  it('好友列表带未读数，未读汇总与全部已读接口可用', async () => {
    库.好友申请.push({ ID: 新ID(), 申请者ID: 我, 接收者ID: 对方, 状态: 'accepted', 创建时间: '2026-12-01T00:00:00.000Z' })
    库.好友消息.push(
      { ID: 新ID(), 发送者ID: 对方, 接收者ID: 我, 内容: '在吗', 类型: 'wenben', 已读: false, 撤回: false, 创建时间: '2026-12-21T00:00:00.000Z' },
      { ID: 新ID(), 发送者ID: 对方, 接收者ID: 我, 内容: '睡了吗', 类型: 'wenben', 已读: false, 撤回: false, 创建时间: '2026-12-21T00:01:00.000Z' },
    )
    const 应用 = 建应用(好友路由, '/api/好友')
    const 列表 = await request(应用).get('/api/好友/列表')
    expect(列表.status).toBe(200)
    expect(列表.body.shu_ju.lie_biao[0].wei_du_shu).toBe(2)

    const 未读 = await request(应用).get('/api/好友/未读')
    expect(未读.status).toBe(200)
    expect(未读.body.shu_ju.zong_shu).toBe(2)
    expect(未读.body.shu_ju.lie_biao).toEqual([{ hao_you_id: 对方, wei_du_shu: 2 }])

    const 全部 = await request(应用).put('/api/好友/消息/全部已读')
    expect(全部.status).toBe(200)
    expect(全部.body.shu_ju.yi_du_shu).toBe(2)
    expect(库.好友消息.every((m) => m.已读)).toBe(true)
  })

  it('发送好友消息实时推送好友消息新，且默认不落通知；对象强制开后落通知', async () => {
    库.好友申请.push({ ID: 新ID(), 申请者ID: 我, 接收者ID: 对方, 状态: 'accepted', 创建时间: '2026-12-01T00:00:00.000Z' })
    const 应用 = 建应用(好友路由, '/api/好友', 我)
    const 发 = await request(应用).post('/api/好友/消息').send({ jieShouZheId: 对方, neiRong: '在吗' })
    expect(发.status).toBe(200)
    expect(io桩.to).toHaveBeenCalledWith(对方)
    expect(io桩.emit).toHaveBeenCalledWith(
      '好友消息新',
      expect.objectContaining({
        fa_song_zhe_id: 我,
        jie_shou_zhe_id: 对方,
        nei_rong: '在吗',
        fa_song_zhe_lei_xing: 'duifang',
        lei_xing: 'wenben',
        mei_ti_id: null,
        nei_rong_kuai: [],
        bei_yong_xiao_xi_id: null,
      }),
    )
    expect(库.通知).toHaveLength(0)

    库.通知偏好.push({ 用户ID: 对方, 对象类型: 'haoYou', 对象ID: 我, 状态: 'qiangZhiKai' })
    const 再发 = await request(应用).post('/api/好友/消息').send({ jieShouZheId: 对方, neiRong: '再问一次' })
    expect(再发.status).toBe(200)
    expect(库.通知).toHaveLength(1)
    expect(库.通知[0]).toMatchObject({ 类型: 'haoYouXiaoXi', 目标ID: 我, 对象类型: 'haoYou', 对象ID: 我, 接收者ID: 对方 })
  })

  it('好友消息新 推送完整消息：长文本不截断，媒体/内容块/引用字段齐全', async () => {
    库.好友申请.push({ ID: 新ID(), 申请者ID: 我, 接收者ID: 对方, 状态: 'accepted', 创建时间: '2026-12-01T00:00:00.000Z' })
    const 媒体ID = 新ID()
    const 哈希 = 'a'.repeat(64)
    库.媒体文件.push({
      ID: 媒体ID,
      SHA256: 哈希,
      类别: 'tupian',
      原始文件名: '照片.png',
      大小字节: 2048,
      时长毫秒: null,
      宽: 800,
      高: 600,
    })
    const 应用 = 建应用(好友路由, '/api/好友', 我)
    const 长文 = '这是一条超过五十个字的好友消息'.repeat(4)
    const 发文本 = await request(应用).post('/api/好友/消息').send({ jieShouZheId: 对方, neiRong: 长文 })
    expect(发文本.status).toBe(200)
    const 文本载荷 = io桩.emit.mock.calls.find(([ming]) => ming === '好友消息新')?.[1] as Record<string, unknown>
    expect(文本载荷.nei_rong).toBe(长文)
    expect(文本载荷.fa_song_zhe_lei_xing).toBe('duifang')
    expect(文本载荷.mei_ti_id).toBeNull()

    io桩.emit.mockClear()
    const 发媒体 = await request(应用).post('/api/好友/消息').send({ jieShouZheId: 对方, leiXing: 'tuPian', meiTiId: 媒体ID })
    expect(发媒体.status).toBe(200)
    const 媒体载荷 = io桩.emit.mock.calls.find(([ming]) => ming === '好友消息新')?.[1] as Record<string, unknown>
    expect(媒体载荷).toMatchObject({
      lei_xing: 'tuPian',
      mei_ti_id: 媒体ID,
      mei_ti_url: `/api/媒体/${哈希}`,
      mei_ti_lei_bie: 'tupian',
      mei_ti_yuan_shi_wen_jian_ming: '照片.png',
      mei_ti_da_xiao_zi_jie: 2048,
      mei_ti_kuan: 800,
      mei_ti_gao: 600,
      nei_rong_kuai: [],
    })
  })

  it('标记好友消息已读时同步把对应好友消息通知标已读', async () => {
    库.好友申请.push({ ID: 新ID(), 申请者ID: 我, 接收者ID: 对方, 状态: 'accepted', 创建时间: '2026-12-01T00:00:00.000Z' })
    库.好友消息.push({ ID: 新ID(), 发送者ID: 对方, 接收者ID: 我, 内容: '在吗', 类型: 'wenben', 已读: false, 撤回: false, 创建时间: '2026-12-21T00:00:00.000Z' })
    库.通知.push({
      ID: 新ID(),
      发送者ID: 对方,
      接收者ID: 我,
      标题: '新的好友消息',
      内容: '在吗',
      已读: false,
      创建时间: '2026-12-21T00:00:00.000Z',
      已读时间: null,
      类型: 'haoYouXiaoXi',
      目标ID: 对方,
      对象类型: 'haoYou',
      对象ID: 对方,
      关联反馈ID: null,
    })
    const 应用 = 建应用(好友路由, '/api/好友', 我)
    const 已读 = await request(应用).put(`/api/好友/消息/已读/${对方}`)
    expect(已读.status).toBe(200)
    expect(库.好友消息.every((m) => m.已读)).toBe(true)
    expect(库.通知.every((n) => n.已读)).toBe(true)
  })

  it('接受/拒绝好友申请通知申请者（申请结果通知）', async () => {
    const 申请1 = 新ID()
    const 申请2 = 新ID()
    库.好友申请.push(
      { ID: 申请1, 申请者ID: 对方, 接收者ID: 我, 状态: 'pending', 创建时间: '2026-12-01T00:00:00.000Z' },
      { ID: 申请2, 申请者ID: 对方, 接收者ID: 我, 状态: 'pending', 创建时间: '2026-12-01T00:00:00.000Z' },
    )
    const 应用 = 建应用(好友路由, '/api/好友', 我)
    const 接受 = await request(应用).post(`/api/好友/申请/${申请1}/接受`)
    expect(接受.status).toBe(200)
    expect(库.通知[0]).toMatchObject({ 类型: 'haoYouShenQingJieGuo', 接收者ID: 对方, 目标ID: 我, 对象类型: 'haoYou', 对象ID: 我 })
    const 拒绝 = await request(应用).post(`/api/好友/申请/${申请2}/拒绝`)
    expect(拒绝.status).toBe(200)
    expect(库.通知[1]).toMatchObject({ 类型: 'haoYouShenQingJieGuo', 接收者ID: 对方, 目标ID: 我 })
  })
})

describe('通知类型说明表与群消息三态（R14）', () => {
  it('TongZhiLeiXingShuoMing 覆盖全部18类通知并带中文说明与默认开关', () => {
    expect(TongZhiLeiXingShuoMing).toHaveLength(18)
    const jian集 = TongZhiLeiXingShuoMing.map((x) => x.lei_xing)
    expect(new Set(jian集).size).toBe(18)
    expect(jian集.slice().sort()).toEqual(Object.keys(TongZhiLeiXingMoRen).sort())
    for (const xiang of TongZhiLeiXingShuoMing) {
      expect(xiang.ming_cheng.length).toBeGreaterThan(0)
      expect(/[\u4e00-\u9fff]/.test(xiang.ming_cheng), xiang.lei_xing).toBe(true)
      expect(xiang.mo_ren_kai_qi).toBe(TongZhiLeiXingMoRen[xiang.lei_xing])
    }
    expect(TongZhiLeiXingShuoMing.find((x) => x.lei_xing === 'aiXiaoXi')?.mo_ren_kai_qi).toBe(false)
    expect(TongZhiLeiXingShuoMing.find((x) => x.lei_xing === 'haoYouXiaoXi')?.mo_ren_kai_qi).toBe(false)
    expect(TongZhiLeiXingShuoMing.find((x) => x.lei_xing === 'qunXiaoXi')?.mo_ren_kai_qi).toBe(false)
    expect(TongZhiLeiXingShuoMing.find((x) => x.lei_xing === 'qunYaoQing')?.mo_ren_kai_qi).toBe(true)
    expect(TongZhiLeiXingShuoMing.find((x) => x.lei_xing === 'qunRuQunTongZhi')).toMatchObject({
      ming_cheng: '入群通知',
      mo_ren_kai_qi: true,
    })
  })

  it('群邀请确认型与入群信息型通知区分：建群直拉发信息型，待确认发确认型且不被强制关偏好吞掉', async () => {
    const 群ID = '33333333-3333-4333-8333-333333333333'
    库.通知偏好 = [{ 用户ID: 我, 对象类型: 'qun', 对象ID: 群ID, 状态: 'qiangZhiGuan' }]
    const 确认 = await chuangJianQunYaoQingTongZhi({
      fa_song_zhe_id: 对方,
      jie_shou_zhe_id: 我,
      qun_id: 群ID,
      qun_ming: '周末开黑群',
      yao_qing_ren_ming: '对方',
    })
    expect(确认).not.toBeNull()
    expect(确认?.lei_xing).toBe('qunYaoQing')
    expect(确认?.biao_ti).toBe('群聊邀请')
    expect(确认?.nei_rong).toBe('对方邀请你加入群聊「周末开黑群」，请确认是否接受')
    expect(确认?.mu_biao_id).toBe(群ID)
    expect(确认?.dui_xiang_id).toBe(群ID)
    const 信息 = await chuangJianQunRuQunTongZhi({
      fa_song_zhe_id: 对方,
      jie_shou_zhe_id: 我,
      qun_id: 群ID,
      qun_ming: '周末开黑群',
      yao_qing_ren_ming: '对方',
    })
    expect(信息).not.toBeNull()
    expect(信息?.lei_xing).toBe('qunRuQunTongZhi')
    expect(信息?.biao_ti).toBe('已加入群聊')
    expect(信息?.nei_rong).toBe('对方邀请你加入群聊「周末开黑群」')
    expect(信息?.nei_rong).not.toContain('请确认')
    expect(信息?.mu_biao_id).toBe(群ID)
  })

  it('偏好接口返回群对象，qun 三态可设置并校验在群归属', async () => {
    const 群ID = '33333333-3333-4333-8333-333333333333'
    库.群.push({ ID: 群ID, 名称: '周末开黑群', 头像: null, 解散时间: null, 创建时间: '2026-12-01T00:00:00.000Z' })
    库.群成员.push({ 群ID, 用户ID: 我, 成员类型: '用户', 状态: '在群' })
    const 应用 = 建应用(通知路由, '/api/通知')
    const 读 = await request(应用).get('/api/通知/偏好')
    expect(读.status).toBe(200)
    expect(读.body.shu_ju.dui_xiang.qun).toEqual([{ id: 群ID, ming_cheng: '周末开黑群', tou_xiang: null }])
    const 写 = await request(应用).put('/api/通知/偏好').send({ dui_xiang_lei_xing: 'qun', dui_xiang_id: 群ID, zhuang_tai: 'qiangZhiKai' })
    expect(写.status).toBe(200)
    expect(库.通知偏好.find((x) => x.对象类型 === 'qun' && x.对象ID === 群ID)?.状态).toBe('qiangZhiKai')
    const 非成员 = await request(建应用(通知路由, '/api/通知', 对方))
      .put('/api/通知/偏好')
      .send({ dui_xiang_lei_xing: 'qun', dui_xiang_id: 群ID, zhuang_tai: 'qiangZhiKai' })
    expect(非成员.status).toBe(404)
  })

  it('群消息默认不进通知，群对象强制开后进通知，强制关压掉群提及通知', async () => {
    const 群ID = '33333333-3333-4333-8333-333333333333'
    const 默认 = await chuangJianTongZhi({
      jie_shou_zhe_id: 我,
      biao_ti: '群消息',
      nei_rong: '在吗',
      lei_xing: 'qunXiaoXi',
      mu_biao_id: 群ID,
      dui_xiang_lei_xing: 'qun',
      dui_xiang_id: 群ID,
    })
    expect(默认).toBeNull()
    库.通知偏好.push({ 用户ID: 我, 对象类型: 'qun', 对象ID: 群ID, 状态: 'qiangZhiKai' })
    const 开 = await chuangJianTongZhi({
      jie_shou_zhe_id: 我,
      biao_ti: '群消息',
      nei_rong: '在吗',
      lei_xing: 'qunXiaoXi',
      mu_biao_id: 群ID,
      dui_xiang_lei_xing: 'qun',
      dui_xiang_id: 群ID,
    })
    expect(开).not.toBeNull()
    expect(库.通知[0]).toMatchObject({ 类型: 'qunXiaoXi', 对象类型: 'qun', 对象ID: 群ID })
    库.通知偏好 = [{ 用户ID: 我, 对象类型: 'qun', 对象ID: 群ID, 状态: 'qiangZhiGuan' }]
    const 关 = await chuangJianTongZhi({
      jie_shou_zhe_id: 我,
      biao_ti: '有人提到了你',
      nei_rong: '在群里提到了你',
      lei_xing: 'qunTiJi',
      mu_biao_id: 群ID,
      dui_xiang_lei_xing: 'qun',
      dui_xiang_id: 群ID,
    })
    expect(关).toBeNull()
  })
})

describe('R16 社交隐私与验证：黑名单、可被搜索、问题验证与通知不泄露答案', () => {
  it('可被搜索关闭时搜索不到，黑名单双向屏蔽搜索与好友申请', async () => {
    const 应用 = 建应用(好友路由, '/api/好友', 我)
    const 正常 = await request(应用).get('/api/好友/搜索').query({ q: 'duifang' })
    expect(正常.status).toBe(200)
    expect(正常.body.shu_ju.lie_biao.map((x: { id: string }) => x.id)).toEqual([对方])

    可见性桩.是否可被搜索.mockReturnValueOnce(false)
    const 关闭 = await request(应用).get('/api/好友/搜索').query({ q: 'duifang' })
    expect(关闭.status).toBe(200)
    expect(关闭.body.shu_ju.lie_biao).toEqual([])

    可见性桩.cunZaiLaHeiGuanXi.mockResolvedValue(true)
    const 拉黑搜索 = await request(应用).get('/api/好友/搜索').query({ q: 'duifang' })
    expect(拉黑搜索.body.shu_ju.lie_biao).toEqual([])
    const 拉黑申请 = await request(应用).post('/api/好友/申请').send({ jieShouZheId: 对方 })
    expect(拉黑申请.status).toBe(403)
    expect(库.通知.filter((n) => n.类型 === 'haoYouShenQing')).toHaveLength(0)
  })

  it('搜索只返回验证问题不返回答案；问题验证答错转人工时通知不泄露问题答案', async () => {
    可见性桩.duQuSheJiaoYinSi.mockResolvedValue({
      keBeiSouSuo: true,
      jiaHaoYouFangShi: 'wen_ti_yan_zheng',
      yanZhengWenTi: '我最喜欢的颜色？',
      yanZhengDaAn: '蓝色',
    })
    const 应用 = 建应用(好友路由, '/api/好友', 我)
    const 搜索 = await request(应用).get('/api/好友/搜索').query({ q: 'duifang' })
    expect(搜索.status).toBe(200)
    const 项 = 搜索.body.shu_ju.lie_biao[0]
    expect(项.yan_zheng_wen_ti).toBe('我最喜欢的颜色？')
    expect(JSON.stringify(项)).not.toContain('蓝色')
    expect(项).not.toHaveProperty('yan_zheng_da_an')

    const 错1 = await request(应用).post('/api/好友/申请').send({ jieShouZheId: 对方, yanZhengDaAn: '红色' })
    expect(错1.status).toBe(200)
    expect(错1.body.shu_ju.jie_guo).toBe('da_an_cuo_wu')
    expect(库.通知.filter((n) => n.类型 === 'haoYouShenQing')).toHaveLength(0)

    const 错2 = await request(应用).post('/api/好友/申请').send({ jieShouZheId: 对方, yanZhengDaAn: '绿色' })
    expect(错2.status).toBe(200)
    expect(错2.body.shu_ju.jie_guo).toBe('dai_ren_gong')
    const 申请通知 = 库.通知.filter((n) => n.类型 === 'haoYouShenQing')
    expect(申请通知).toHaveLength(1)
    const 通知文本 = JSON.stringify(申请通知[0])
    expect(通知文本).not.toContain('蓝色')
    expect(通知文本).not.toContain('红色')
    expect(通知文本).not.toContain('绿色')
    expect(通知文本).not.toContain('我最喜欢的颜色')
  })

  it('验证消息模式默认验证消息入通知且不夹带答案；问题验证答对自动通过不产生申请通知', async () => {
    const 应用 = 建应用(好友路由, '/api/好友', 我)
    const 发送 = await request(应用).post('/api/好友/申请').send({ jieShouZheId: 对方, yanZhengXiaoXi: '我是小吴' })
    expect(发送.status).toBe(200)
    expect(发送.body.shu_ju.jie_guo).toBe('yi_fa_song')
    const 通知 = 库.通知.find((n) => n.类型 === 'haoYouShenQing')
    expect(通知).toBeTruthy()
    expect(通知?.内容).toContain('我是小吴')
    expect(通知?.对象类型).toBe('haoYou')
    expect(通知?.对象ID).toBe(我)

    库.通知 = []
    库.好友申请 = []
    库.好友申请验证 = []
    可见性桩.duQuSheJiaoYinSi.mockResolvedValue({
      keBeiSouSuo: true,
      jiaHaoYouFangShi: 'wen_ti_yan_zheng',
      yanZhengWenTi: '我最喜欢的颜色？',
      yanZhengDaAn: '蓝色',
    })
    const 答对 = await request(应用).post('/api/好友/申请').send({ jieShouZheId: 对方, yanZhengDaAn: '蓝色' })
    expect(答对.status).toBe(200)
    expect(答对.body.shu_ju.jie_guo).toBe('zi_dong_tong_guo')
    expect(库.通知.filter((n) => n.类型 === 'haoYouShenQing')).toHaveLength(0)
  })
})

describe('socket 当前会话记录与账号安全类型', () => {
  function 造假socket(用户ID: string) {
    const 处理表 = new Map<string, (...can: unknown[]) => unknown>()
    const socket = {
      id: `s-${Math.random().toString(36).slice(2, 8)}`,
      yong_hu: { 用户ID },
      join: vi.fn(),
      emit: vi.fn(),
      disconnect: vi.fn(),
      on: vi.fn((shiJian: string, chuli: (...can: unknown[]) => unknown) => {
        处理表.set(shiJian, chuli)
      }),
    }
    return { socket, 处理表 }
  }

  function 造假io() {
    let 连接处理: ((socket: unknown) => void) | null = null
    return {
      io: {
        on: vi.fn((shiJian: string, chuli: (socket: unknown) => void) => {
          if (shiJian === 'connection') 连接处理 = chuli
        }),
      },
      连接: (socket: unknown) => 连接处理?.(socket),
    }
  }

  it('聊天 socket 在加入聊天时记录当前 AI 会话并在断开时清理', () => {
    const 源 = readFileSync(resolve(__dirname, '../../socket/聊天.ts'), 'utf8')
    expect(源).toContain('jiLuDangQianAiHuiHua')
    expect(源).toContain('qingChuDangQianAiHuiHua')
    expect(源).toContain('离开聊天')
  })

  it('多标签页同角色：离开聊天/断线仅在无同角色 socket 时清理当前会话标记', async () => {
    const 标记 = new Map<string, string>()
    redis桩.get.mockImplementation(async (jian: string) => 标记.get(jian) ?? null)
    redis桩.set.mockImplementation(async (jian: string, zhi: string) => {
      标记.set(jian, zhi)
      return 'OK'
    })
    redis桩.del.mockImplementation(async (jian: string) => (标记.delete(jian) ? 1 : 0))
    const { io, 连接 } = 造假io()
    初始化聊天Socket(io as never)
    const 甲 = 造假socket(我)
    const 乙 = 造假socket(我)
    连接(甲.socket)
    连接(乙.socket)
    await 甲.处理表.get('加入聊天')?.(角色A)
    await 乙.处理表.get('加入聊天')?.(角色A)
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBe(角色A)

    await 甲.处理表.get('离开聊天')?.(角色A)
    await new Promise((jie) => setTimeout(jie, 0))
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBe(角色A)
    await 乙.处理表.get('离开聊天')?.('JS0000000000000001')
    await new Promise((jie) => setTimeout(jie, 0))
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBeUndefined()

    await 甲.处理表.get('加入聊天')?.(角色A)
    await 乙.处理表.get('加入聊天')?.(角色A)
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBe(角色A)
    甲.处理表.get('disconnect')?.()
    await new Promise((jie) => setTimeout(jie, 0))
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBe(角色A)
    乙.处理表.get('disconnect')?.()
    await new Promise((jie) => setTimeout(jie, 0))
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBeUndefined()
  })

  it('离开聊天等待编号解析期间同角色重进，迟到的离开不摘除归属', async () => {
    const 标记 = new Map<string, string>()
    redis桩.get.mockImplementation(async (jian: string) => 标记.get(jian) ?? null)
    redis桩.set.mockImplementation(async (jian: string, zhi: string) => {
      标记.set(jian, zhi)
      return 'OK'
    })
    redis桩.del.mockImplementation(async (jian: string) => (标记.delete(jian) ? 1 : 0))
    const { io, 连接 } = 造假io()
    初始化聊天Socket(io as never)
    const 甲 = 造假socket(我)
    连接(甲.socket)
    await 甲.处理表.get('加入聊天')?.(角色A)
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBe(角色A)

    let 放行离开!: (zhi: string) => void
    const 离开等待 = new Promise<string>((jie) => {
      放行离开 = jie
    })
    vi.mocked(guiYiHuaJiaoSeBiaoShi).mockImplementationOnce(() => 离开等待)
    const 离开任务 = 甲.处理表.get('离开聊天')?.('JS0000000000000001')
    await new Promise((jie) => setTimeout(jie, 0))
    await 甲.处理表.get('加入聊天')?.(角色A)
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBe(角色A)
    放行离开(角色A)
    await 离开任务
    await new Promise((jie) => setTimeout(jie, 0))
    expect(标记.get(`dang_qian_ai_hui_hua:${我}`)).toBe(角色A)
  })

  it('账号封禁通知标记为账号安全类型', () => {
    const 源 = readFileSync(resolve(__dirname, '../../services/账号封禁.ts'), 'utf8')
    expect(源.match(/lei_xing: 'zhangHaoAnQuan'/g)?.length ?? 0).toBeGreaterThanOrEqual(4)
  })
})
