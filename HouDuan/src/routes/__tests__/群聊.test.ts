import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { NextFunction, Request, Response } from 'express'

const 甲 = '11111111-1111-4111-8111-111111111111'
const 乙 = '22222222-2222-4222-8222-222222222222'
const 丙 = '33333333-3333-4333-8333-333333333333'
const 角色甲 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const 角色乙 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const 角色丙 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

type Hang = Record<string, unknown>
type 测试请求 = Request & { yong_hu?: { 用户ID: string } }

interface 库状态 {
  用户: Hang[]
  角色: Hang[]
  好友申请: Hang[]
  黑名单: Hang[]
  群: Hang[]
  群成员: Hang[]
  群消息: Hang[]
  群公告: Hang[]
  群公告确认: Hang[]
  群加入申请: Hang[]
  群黑名单: Hang[]
  群AI设置: Hang[]
  群AI调用计数: Hang[]
  群面对面口令: Hang[]
  社交隐私设置: Hang[]
  通知: Hang[]
  通知偏好: Hang[]
  媒体文件: Hang[]
  序号: number
}

function 初始库(): 库状态 {
  return {
    用户: [
      { ID: 甲, 用户名: 'jia', 昵称: '甲甲', 头像: '/api/媒体/jia', 公开编号: 'YHAAAAAAAAAAAAAAAA' },
      { ID: 乙, 用户名: 'yi', 昵称: '乙乙', 头像: '/api/媒体/yi', 公开编号: 'YHBBBBBBBBBBBBBBBB' },
      { ID: 丙, 用户名: 'bing', 昵称: '丙丙', 头像: '/api/媒体/bing', 公开编号: 'YHCCCCCCCCCCCCCCCC' },
    ],
    角色: [
      {
        ID: 角色甲,
        用户ID: 甲,
        名字: '小暖',
        微信昵称: '暖暖',
        头像: '/api/媒体/nuan',
        性别: '女',
        MBTI: 'ENFP',
        预设类型: 'ENFP',
        是否渣型: false,
        背景故事: '普通背景',
        性格: '温柔',
        言语风格: '轻快',
        爱好: ['看书'],
        外貌: '长发',
        家庭背景: '普通家庭',
        情感经历: '无',
        对局模式: 'putong',
        公开编号: 'JSAAAAAAAAAAAAAAAA',
        删除时间: null,
      },
      {
        ID: 角色乙,
        用户ID: 甲,
        名字: '阿澈',
        微信昵称: '澈澈',
        头像: null,
        性别: '男',
        MBTI: 'INTJ',
        预设类型: 'INTJ',
        是否渣型: true,
        背景故事: '用户补充描述：一个爱打球的程序员',
        性格: '冷静',
        言语风格: '简短',
        爱好: ['篮球'],
        外貌: '短发',
        家庭背景: '普通家庭',
        情感经历: '无',
        对局模式: 'putong',
        公开编号: 'JSBBBBBBBBBBBBBBBB',
        删除时间: null,
      },
      {
        ID: 角色丙,
        用户ID: 甲,
        名字: '挑战者',
        微信昵称: '挑战者',
        头像: null,
        性别: '男',
        MBTI: 'ESTP',
        预设类型: 'ESTP',
        是否渣型: false,
        背景故事: '普通背景',
        性格: '张扬',
        言语风格: '直接',
        爱好: [],
        外貌: '',
        家庭背景: '',
        情感经历: '',
        对局模式: 'tiaozhan',
        公开编号: 'JSCCCCCCCCCCCCCCCC',
        删除时间: null,
      },
    ],
    好友申请: [{ 申请者ID: 甲, 接收者ID: 乙, 状态: 'accepted' }],
    黑名单: [],
    群: [],
    群成员: [],
    群消息: [],
    群公告: [],
    群公告确认: [],
    群加入申请: [],
    群黑名单: [],
    群AI设置: [],
    群AI调用计数: [],
    群面对面口令: [],
    社交隐私设置: [],
    通知: [],
    通知偏好: [],
    媒体文件: [],
    序号: 0,
  }
}

let 库: 库状态 = 初始库()

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }))
const redis桩 = vi.hoisted(() => ({
  get: vi.fn(async () => null as string | null),
  set: vi.fn(async () => 'OK' as string | null),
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
const 日志桩 = vi.hoisted(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }))
const 模型桩 = vi.hoisted(() => ({ 按配置调用: vi.fn(async () => ({ neiRong: '收到啦' })) }))
const 审核桩 = vi.hoisted(() => ({ shenHeNeiRongAnQuan: vi.fn(async () => ({ wei_gui: false })) }))
const 封禁桩 = vi.hoisted(() => ({
  chaXunZhangHaoFengJin: vi.fn(async () => ({ beiFengJin: false, jiBie: 'zheng_chang', weiGuiCiShu: 0 })),
  jiLuZhangHaoWeiGui: vi.fn(async () => undefined),
}))
const 可见性桩 = vi.hoisted(() => ({
  cunZaiLaHeiGuanXi: vi.fn(async () => false),
  duQuSheJiaoYinSi: vi.fn(async () => ({
    keBeiSouSuo: true,
    jiaHaoYouFangShi: 'yan_zheng_xiao_xi',
    yanZhengWenTi: '',
    yanZhengDaAn: '',
  })),
}))

function 放行(_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void): void {
  xiaYiBu()
}

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))
vi.mock('../../redis', () => ({
  redis: redis桩,
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
}))
vi.mock('../../socket/io', () => ({ huoQuIo: () => io桩 }))
vi.mock('../../services/审计日志', () => ({ jiLuShenJiRiZhi: vi.fn(async () => undefined) }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: 日志桩,
  jiLuSocketShiJian: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuAIJiLu: vi.fn(),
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
vi.mock('../../services/媒体审核出参', () => ({
  panDingMeiTiShenHeChuCan: () => ({ xuYaoJiWeiGui: false, zhuangTaiMa: 400, tiShi: '' }),
}))
vi.mock('../../services/账号封禁', () => 封禁桩)
vi.mock('../../services/可见性', () => 可见性桩)
vi.mock('../../services/安全审核', () => 审核桩)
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
vi.mock('../../utils/通用模型调用', () => 模型桩)

function 规整(sql: unknown): string {
  return String(sql).replace(/\s+/g, ' ').trim()
}

function 新ID(): string {
  库.序号 += 1
  return `eeeeeeee-eeee-4eee-8eee-${String(库.序号).padStart(12, '0')}`
}

function 北京日期(): string {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

function 用户行(userId: string): Hang | undefined {
  return 库.用户.find((u) => u.ID === userId)
}

function 角色行(jiaoSeId: string): Hang | undefined {
  return 库.角色.find((r) => r.ID === jiaoSeId)
}

function 在群成员(qunId: string, userId: string): Hang | undefined {
  return 库.群成员.find((m) => m.群ID === qunId && m.成员类型 === '用户' && m.用户ID === userId && m.状态 === '在群')
}

function 在群角色(qunId: string, jiaoSeId: string): Hang | undefined {
  return 库.群成员.find((m) => m.群ID === qunId && m.成员类型 === '角色' && m.角色ID === jiaoSeId && m.状态 === '在群')
}

function 群消息出参行(消息: Hang): Hang {
  const 媒体 = 消息.媒体ID ? 库.媒体文件.find((f) => f.ID === 消息.媒体ID) : undefined
  const 用户 = 消息.发送者用户ID ? 用户行(消息.发送者用户ID) : undefined
  const 角色 = 消息.发送者角色ID ? 角色行(消息.发送者角色ID) : undefined
  const 发送者成员 =
    消息.发送者类型 === '用户'
      ? 库.群成员.find((m) => m.群ID === 消息.群ID && m.成员类型 === '用户' && m.用户ID === 消息.发送者用户ID && m.状态 === '在群')
      : 消息.发送者类型 === '角色'
        ? 库.群成员.find((m) => m.群ID === 消息.群ID && m.成员类型 === '角色' && m.角色ID === 消息.发送者角色ID && m.状态 === '在群')
        : undefined
  const 撤回者成员 = 消息.撤回者ID
    ? 库.群成员.find((m) => m.群ID === 消息.群ID && m.成员类型 === '用户' && m.用户ID === 消息.撤回者ID && m.状态 === '在群')
    : undefined
  return {
    ...消息,
    用户名: 用户?.用户名 ?? null,
    昵称: 用户?.昵称 ?? null,
    用户头像: 用户?.头像 ?? null,
    用户公开编号: 用户?.公开编号 ?? null,
    名字: 角色?.名字 ?? null,
    微信昵称: 角色?.微信昵称 ?? null,
    角色头像: 角色?.头像 ?? null,
    角色公开编号: 角色?.公开编号 ?? null,
    提及用户公开编号: (Array.isArray(消息.提及用户IDs) ? 消息.提及用户IDs : []).map((id: string) => 用户行(id)?.公开编号 ?? null),
    提及角色公开编号: (Array.isArray(消息.提及角色IDs) ? 消息.提及角色IDs : []).map((id: string) => 角色行(id)?.公开编号 ?? null),
    群昵称: 发送者成员?.群昵称 ?? '',
    发送者角色: 发送者成员?.角色 ?? '',
    撤回者角色: 撤回者成员?.角色 ?? null,
    撤回者ShiGuanLiYuan: 撤回者成员 ? ['群主', '管理员'].includes(String(撤回者成员.角色)) : false,
    SHA256: 媒体?.SHA256 ?? null,
    类别: 媒体?.类别 ?? null,
    原始文件名: 媒体?.原始文件名 ?? null,
    大小字节: 媒体?.大小字节 ?? null,
    时长毫秒: 媒体?.时长毫秒 ?? null,
    宽: 媒体?.宽 ?? null,
    高: 媒体?.高 ?? null,
  }
}

function 处理查询(sql: unknown, p: unknown[] = []): { rows: Hang[]; rowCount: number } {
  const 文 = 规整(sql)
  const 空 = { rows: [], rowCount: 0 }

  if (文.startsWith('SELECT 1 FROM "群" WHERE "群号" = $1 LIMIT 1')) {
    const 行 = 库.群.find((g) => g.群号 === p[0])
    return { rows: 行 ? [{ '?column?': 1 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT * FROM "群" WHERE "ID" = $1 AND "解散时间" IS NULL LIMIT 1')) {
    const 行 = 库.群.find((g) => g.ID === p[0] && !g.解散时间)
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT * FROM "群" WHERE "群号" = $1 AND "解散时间" IS NULL LIMIT 1')) {
    const 行 = 库.群.find((g) => g.群号 === p[0] && !g.解散时间)
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('INSERT INTO "群" ("群号", "名称", "群主ID")')) {
    const 行: Hang = {
      ID: 新ID(),
      群号: String(p[0]),
      名称: String(p[1]),
      头像: null,
      简介: '',
      群主ID: String(p[2]),
      加群方式: 'yanZhengXiaoXi',
      验证问题: '',
      验证答案: '',
      允许成员邀请: true,
      可被搜索: true,
      全员禁言: false,
      禁止成员改群昵称: false,
      成员上限: 200,
      解散时间: null,
      创建时间: new Date().toISOString(),
      更新时间: new Date().toISOString(),
    }
    库.群.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "群" SET "名称" = $2')) {
    const 行 = 库.群.find((g) => g.ID === p[0])
    if (!行) return 空
    行.名称 = p[1]
    行.简介 = p[2]
    行.加群方式 = p[3]
    行.验证问题 = p[4]
    行.验证答案 = p[5]
    行.允许成员邀请 = p[6]
    行.可被搜索 = p[7]
    行.禁止成员改群昵称 = p[8]
    return { rows: [], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "群" SET "头像" = $2')) {
    const 行 = 库.群.find((g) => g.ID === p[0])
    if (行) 行.头像 = p[1]
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群" SET "群主ID" = $2')) {
    const 行 = 库.群.find((g) => g.ID === p[0])
    if (行) 行.群主ID = p[1]
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群" SET "解散时间" = NOW()')) {
    const 行 = 库.群.find((g) => g.ID === p[0])
    if (行) 行.解散时间 = new Date().toISOString()
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群" SET "全员禁言" = $2')) {
    const 行 = 库.群.find((g) => g.ID === p[0])
    if (行) 行.全员禁言 = p[1]
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }

  if (文.startsWith('SELECT * FROM "群成员" WHERE "群ID" = $1 AND "成员类型" = \'用户\' AND "用户ID" = $2 AND "状态" = \'在群\' LIMIT 1')) {
    const 行 = 在群成员(String(p[0]), String(p[1]))
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT * FROM "群成员" WHERE "群ID" = $1 AND "成员类型" = \'角色\' AND "角色ID" = $2 AND "状态" = \'在群\' LIMIT 1')) {
    const 行 = 在群角色(String(p[0]), String(p[1]))
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT * FROM "群成员" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = \'在群\' LIMIT 1')) {
    const 行 = 库.群成员.find((m) => m.ID === p[0] && m.群ID === p[1] && m.状态 === '在群')
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT COUNT(*) AS "zong_shu"')) {
    const 成员 = 库.群成员.filter((m) => m.群ID === p[0] && m.状态 === '在群')
    return {
      rows: [{ zong_shu: String(成员.length), ai_shu: String(成员.filter((m) => m.成员类型 === '角色').length) }],
      rowCount: 1,
    }
  }
  if (文.startsWith('SELECT "用户ID" FROM "群成员" WHERE "群ID" = $1 AND "成员类型" = \'用户\' AND "状态" = \'在群\' AND "角色" IN')) {
    const 行 = 库.群成员
      .filter((m) => m.群ID === p[0] && m.成员类型 === '用户' && m.状态 === '在群' && ['群主', '管理员'].includes(m.角色))
      .map((m) => ({ 用户ID: m.用户ID }))
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT "用户ID" FROM "群成员" WHERE "群ID" = $1 AND "成员类型" = \'用户\' AND "状态" = \'在群\'')) {
    const 行 = 库.群成员
      .filter((m) => m.群ID === p[0] && m.成员类型 === '用户' && m.状态 === '在群')
      .map((m) => ({ 用户ID: m.用户ID }))
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT m.*, u."昵称", u."头像" AS "用户头像", u."公开编号" AS "用户公开编号", r."名字", r."微信昵称", r."头像" AS "角色头像", r."公开编号" AS "角色公开编号", r."用户ID" AS "角色用户ID", r."性别", r."MBTI", r."是否渣型", r."对局模式"')) {
    const 行 = 库.群成员
      .filter((m) => m.群ID === p[0] && m.状态 === '在群')
      .sort((a, b) => {
        const 序 = (j: string) => (j === '群主' ? 0 : j === '管理员' ? 1 : 2)
        return 序(a.角色) - 序(b.角色) || String(a.加入时间).localeCompare(String(b.加入时间))
      })
      .map((m) => {
        const u = m.用户ID ? 用户行(m.用户ID) : undefined
        const r = m.角色ID ? 角色行(m.角色ID) : undefined
        return {
          ...m,
          昵称: u?.昵称 ?? null,
          用户头像: u?.头像 ?? null,
          用户公开编号: u?.公开编号 ?? null,
          名字: r?.名字 ?? null,
          微信昵称: r?.微信昵称 ?? null,
          角色头像: r?.头像 ?? null,
          角色公开编号: r?.公开编号 ?? null,
          角色用户ID: r?.用户ID ?? null,
          性别: r?.性别 ?? null,
          MBTI: r?.MBTI ?? null,
          是否渣型: r?.是否渣型 ?? null,
          对局模式: r?.对局模式 ?? null,
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT m."群ID", m."成员类型", u."头像" AS "用户头像"')) {
    const 群ID集 = Array.isArray(p[0]) ? (p[0] as string[]) : []
    const 行 = 库.群成员
      .filter((m) => 群ID集.includes(m.群ID) && m.状态 === '在群')
      .sort((a, b) => String(a.加入时间 ?? '').localeCompare(String(b.加入时间 ?? '')))
      .map((m) => {
        const u = m.用户ID ? 用户行(m.用户ID) : undefined
        const r = m.角色ID ? 角色行(m.角色ID) : undefined
        return { 群ID: m.群ID, 成员类型: m.成员类型, 用户头像: u?.头像 ?? null, 角色头像: r?.头像 ?? null }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT m."角色ID", m."角色归属用户ID", r."名字", r."微信昵称", r."头像", r."公开编号" AS "角色公开编号", COALESCE(s."主动发言", FALSE) AS "主动发言"')) {
    const 行 = 库.群成员
      .filter((m) => m.群ID === p[0] && m.成员类型 === '角色' && m.状态 === '在群')
      .map((m) => {
        const r = 角色行(m.角色ID)
        const s = 库.群AI设置.find((x) => x.群ID === p[0] && x.角色ID === m.角色ID)
        return {
          角色ID: m.角色ID,
          角色归属用户ID: m.角色归属用户ID,
          名字: r?.名字 ?? null,
          微信昵称: r?.微信昵称 ?? null,
          头像: r?.头像 ?? null,
          角色公开编号: r?.公开编号 ?? null,
          主动发言: s?.主动发言 === true,
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT m.*, r."名字", r."微信昵称", r."性格", r."言语风格", r."背景故事", r."MBTI", r."是否渣型"')) {
    const 行 = 库.群成员
      .filter((m) => m.群ID === p[0] && m.成员类型 === '角色' && m.状态 === '在群')
      .sort((a, b) => String(a.加入时间).localeCompare(String(b.加入时间)))
      .map((m) => {
        const r = 角色行(m.角色ID)
        return {
          ...m,
          名字: r?.名字 ?? null,
          微信昵称: r?.微信昵称 ?? null,
          性格: r?.性格 ?? null,
          言语风格: r?.言语风格 ?? null,
          背景故事: r?.背景故事 ?? null,
          MBTI: r?.MBTI ?? null,
          是否渣型: r?.是否渣型 ?? null,
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('INSERT INTO "群成员" ("群ID", "成员类型", "用户ID", "角色", "加入方式") VALUES ($1, \'用户\', $2, \'群主\', $3)')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      成员类型: '用户',
      用户ID: String(p[1]),
      角色ID: null,
      角色归属用户ID: null,
      角色: '群主',
      群昵称: '',
      加入方式: String(p[2]),
      邀请人ID: null,
      禁言至: null,
      最后已读序号: 0,
      置顶: false,
      免打扰: false,
      状态: '在群',
      加入时间: new Date().toISOString(),
      离开时间: null,
    }
    库.群成员.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群成员" ("群ID", "成员类型", "用户ID", "角色", "加入方式", "邀请人ID") VALUES ($1, \'用户\', $2, \'成员\', \'邀请\', $3)')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      成员类型: '用户',
      用户ID: String(p[1]),
      角色ID: null,
      角色归属用户ID: null,
      角色: '成员',
      群昵称: '',
      加入方式: '邀请',
      邀请人ID: String(p[2]),
      禁言至: null,
      最后已读序号: 0,
      置顶: false,
      免打扰: false,
      状态: '在群',
      加入时间: new Date().toISOString(),
      离开时间: null,
    }
    库.群成员.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群成员" ("群ID", "成员类型", "用户ID", "角色", "加入方式", "邀请人ID") VALUES ($1, \'用户\', $2, \'成员\', $3, $4)')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      成员类型: '用户',
      用户ID: String(p[1]),
      角色ID: null,
      角色归属用户ID: null,
      角色: '成员',
      群昵称: '',
      加入方式: String(p[2]),
      邀请人ID: (p[3] as string | null) ?? null,
      禁言至: null,
      最后已读序号: 0,
      置顶: false,
      免打扰: false,
      状态: '在群',
      加入时间: new Date().toISOString(),
      离开时间: null,
    }
    库.群成员.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群成员" ("群ID", "成员类型", "用户ID", "角色", "加入方式") VALUES ($1, \'用户\', $2, \'成员\', \'面对面\')')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      成员类型: '用户',
      用户ID: String(p[1]),
      角色ID: null,
      角色归属用户ID: null,
      角色: '成员',
      群昵称: '',
      加入方式: '面对面',
      邀请人ID: null,
      禁言至: null,
      最后已读序号: 0,
      置顶: false,
      免打扰: false,
      状态: '在群',
      加入时间: new Date().toISOString(),
      离开时间: null,
    }
    库.群成员.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群成员" ("群ID", "成员类型", "角色ID", "角色归属用户ID", "角色", "加入方式", "邀请人ID") VALUES ($1, \'角色\', $2, $3, \'成员\', \'邀请\', $3)')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      成员类型: '角色',
      用户ID: null,
      角色ID: String(p[1]),
      角色归属用户ID: String(p[2]),
      角色: '成员',
      群昵称: '',
      加入方式: '邀请',
      邀请人ID: String(p[2]),
      禁言至: null,
      最后已读序号: 0,
      置顶: false,
      免打扰: false,
      状态: '在群',
      加入时间: new Date().toISOString(),
      离开时间: null,
    }
    库.群成员.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群成员" ("群ID", "成员类型", "角色ID", "角色归属用户ID", "角色", "加入方式", "邀请人ID") VALUES ($1, \'角色\', $2, $3, \'成员\', $4, $5)')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      成员类型: '角色',
      用户ID: null,
      角色ID: String(p[1]),
      角色归属用户ID: String(p[2]),
      角色: '成员',
      群昵称: '',
      加入方式: String(p[3]),
      邀请人ID: (p[4] as string | null) ?? null,
      禁言至: null,
      最后已读序号: 0,
      置顶: false,
      免打扰: false,
      状态: '在群',
      加入时间: new Date().toISOString(),
      离开时间: null,
    }
    库.群成员.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "群成员" SET "最后已读序号"')) {
    const 行 = 在群成员(String(p[0]), String(p[1]))
    if (行) 行.最后已读序号 = Math.max(Number(行.最后已读序号 ?? 0), Number(p[2]))
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT COALESCE(SUM(CASE WHEN m."免打扰" THEN 0 ELSE (')) {
    const 用户ID = String(p[0])
    let 合计 = 0
    for (const m of 库.群成员) {
      if (m.用户ID !== 用户ID || m.成员类型 !== '用户' || m.状态 !== '在群') continue
      const 群 = 库.群.find((g) => g.ID === m.群ID)
      if (!群 || 群.解散时间) continue
      if (m.免打扰) continue
      const 未读 = 库.群消息.filter(
        (x) =>
          x.群ID === m.群ID &&
          x.序号 > Number(m.最后已读序号 ?? 0) &&
          x.发送者用户ID !== 用户ID &&
          x.类型 !== 'xiTong' &&
          x.撤回 === false,
      ).length
      合计 += 未读
    }
    return { rows: [{ wei_du_shu: 合计 }], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "群成员" m SET "最后已读序号" = GREATEST(')) {
    const 用户ID = String(p[0])
    let 数 = 0
    for (const m of 库.群成员) {
      if (m.用户ID !== 用户ID || m.成员类型 !== '用户' || m.状态 !== '在群') continue
      const 群 = 库.群.find((g) => g.ID === m.群ID)
      if (!群 || 群.解散时间) continue
      const 最大序号 = 库.群消息
        .filter((x) => x.群ID === m.群ID)
        .reduce((zuiDa, x) => Math.max(zuiDa, Number(x.序号 ?? 0)), 0)
      m.最后已读序号 = Math.max(Number(m.最后已读序号 ?? 0), 最大序号)
      数 += 1
    }
    return { rows: [], rowCount: 数 }
  }
  if (文.startsWith('UPDATE "群成员" SET "角色" = $2 WHERE "ID" = $1')) {
    const 行 = 库.群成员.find((m) => m.ID === p[0])
    if (行) 行.角色 = p[1]
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群成员" SET "角色" = \'群主\'')) {
    const 行 = 在群成员(String(p[0]), String(p[1]))
    if (行) 行.角色 = '群主'
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群成员" SET "角色" = \'成员\'')) {
    const 行 = 在群成员(String(p[0]), String(p[1]))
    if (行) 行.角色 = '成员'
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群成员" SET "禁言至" = NULL')) {
    const 行 = 库.群成员.find((m) => m.ID === p[0])
    if (行) 行.禁言至 = null
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群成员" SET "禁言至" = $2')) {
    const 行 = 库.群成员.find((m) => m.ID === p[0])
    if (行) 行.禁言至 = p[1]
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群成员" SET "状态" = \'被移出\'')) {
    const 行 = 库.群成员.find((m) => m.ID === p[0])
    if (行) {
      行.状态 = '被移出'
      行.离开时间 = new Date().toISOString()
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群成员" SET "状态" = \'已退群\'')) {
    const 行 = 在群成员(String(p[0]), String(p[1]))
    if (行) {
      行.状态 = '已退群'
      行.离开时间 = new Date().toISOString()
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群成员" SET "群昵称" = $3')) {
    const 行 = 在群成员(String(p[0]), String(p[1]))
    if (行) 行.群昵称 = p[2]
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群成员" SET "置顶" = $3, "免打扰" = $4')) {
    const 行 = 在群成员(String(p[0]), String(p[1]))
    if (行) {
      行.置顶 = p[2]
      行.免打扰 = p[3]
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }

  if (文.startsWith('INSERT INTO "群消息" ("群ID", "发送者类型", "内容", "类型") VALUES ($1, \'系统\', $2, \'xiTong\')')) {
    const 行: Hang = {
      ID: 新ID(),
      序号: 库.群消息.length + 1,
      群ID: String(p[0]),
      发送者类型: '系统',
      发送者用户ID: null,
      发送者角色ID: null,
      内容: String(p[1]),
      类型: 'xiTong',
      媒体ID: null,
      撤回: false,
      撤回者ID: null,
      撤回时间: null,
      内容块: null,
      被引用消息ID: null,
      提及用户IDs: [],
      提及角色IDs: [],
      提及全体: false,
      创建时间: new Date().toISOString(),
    }
    库.群消息.push(行)
    return { rows: [{ ID: 行.ID }], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群消息" ("群ID", "发送者类型", "发送者用户ID"')) {
    const 行: Hang = {
      ID: 新ID(),
      序号: 库.群消息.length + 1,
      群ID: String(p[0]),
      发送者类型: '用户',
      发送者用户ID: String(p[1]),
      发送者角色ID: null,
      内容: String(p[2]),
      类型: String(p[3]),
      媒体ID: (p[4] as string | null) ?? null,
      内容块: p[5] ? JSON.parse(String(p[5])) : null,
      被引用消息ID: (p[6] as string | null) ?? null,
      提及用户IDs: Array.isArray(p[7]) ? p[7] : [],
      提及角色IDs: Array.isArray(p[8]) ? p[8] : [],
      提及全体: p[9] === true,
      撤回: false,
      撤回者ID: null,
      撤回时间: null,
      创建时间: new Date().toISOString(),
    }
    库.群消息.push(行)
    return { rows: [{ ID: 行.ID, 序号: 行.序号, 创建时间: 行.创建时间 }], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群消息" ("群ID", "发送者类型", "发送者角色ID"')) {
    const 行: Hang = {
      ID: 新ID(),
      序号: 库.群消息.length + 1,
      群ID: String(p[0]),
      发送者类型: '角色',
      发送者用户ID: null,
      发送者角色ID: String(p[1]),
      内容: String(p[2]),
      类型: 'wenben',
      媒体ID: null,
      撤回: false,
      撤回者ID: null,
      撤回时间: null,
      内容块: null,
      被引用消息ID: null,
      提及用户IDs: [],
      提及角色IDs: [],
      提及全体: false,
      创建时间: new Date().toISOString(),
    }
    库.群消息.push(行)
    return { rows: [{ ID: 行.ID }], rowCount: 1 }
  }
  if (文.startsWith('SELECT m.*, f."SHA256"')) {
    if (文.includes('WHERE m."ID" = $1 LIMIT 1')) {
      const 行 = 库.群消息.find((m) => m.ID === p[0])
      return { rows: 行 ? [群消息出参行(行)] : [], rowCount: 行 ? 1 : 0 }
    }
    if (文.includes('WHERE m."群ID" = $1 AND m."序号" < $2')) {
      const 行 = 库.群消息
        .filter((m) => m.群ID === p[0] && m.序号 < Number(p[1]))
        .sort((a, b) => b.序号 - a.序号)
        .slice(0, Number(p[2]))
        .map(群消息出参行)
      return { rows: 行, rowCount: 行.length }
    }
    if (文.includes('WHERE m."群ID" = $1 AND m."序号" > $2')) {
      const 行 = 库.群消息
        .filter((m) => m.群ID === p[0] && m.序号 > Number(p[1]))
        .sort((a, b) => a.序号 - b.序号)
        .slice(0, Number(p[2]))
        .map(群消息出参行)
      return { rows: 行, rowCount: 行.length }
    }
    if (文.includes('WHERE m."群ID" = $1 ORDER BY m."序号" DESC LIMIT $2')) {
      const 行 = 库.群消息
        .filter((m) => m.群ID === p[0])
        .sort((a, b) => b.序号 - a.序号)
        .slice(0, Number(p[1]))
        .map(群消息出参行)
      return { rows: 行, rowCount: 行.length }
    }
  }
  if (文.startsWith('SELECT "群ID", "撤回" FROM "群消息" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 库.群消息.find((m) => m.ID === p[0])
    return { rows: 行 ? [{ 群ID: 行.群ID, 撤回: 行.撤回 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "ID", "群ID", "发送者类型", "发送者用户ID", "发送者角色ID", "类型", "撤回", "创建时间" FROM "群消息" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 库.群消息.find((m) => m.ID === p[0])
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "群ID", "发送者类型", "发送者用户ID", "类型", "内容", "内容块", "撤回", "创建时间" FROM "群消息" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 库.群消息.find((m) => m.ID === p[0])
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群消息" SET "撤回" = TRUE')) {
    const 行 = 库.群消息.find((m) => m.ID === p[0] && m.撤回 === false)
    if (行) {
      行.撤回 = true
      行.撤回者ID = p[1]
      行.撤回时间 = new Date().toISOString()
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT DISTINCT ON (m."群ID") m."群ID"')) {
    const 群ID集 = Array.isArray(p[0]) ? (p[0] as string[]) : []
    const 行 = 群ID集
      .map((qunId) => {
        const m = 库.群消息.filter((x) => x.群ID === qunId).sort((a, b) => b.序号 - a.序号)[0]
        if (!m) return null
        const u = m.发送者用户ID ? 用户行(m.发送者用户ID) : undefined
        const r = m.发送者角色ID ? 角色行(m.发送者角色ID) : undefined
        const 成员 =
          m.发送者类型 === '用户'
            ? 库.群成员.find((x) => x.群ID === m.群ID && x.成员类型 === '用户' && x.用户ID === m.发送者用户ID && x.状态 === '在群')
            : 库.群成员.find((x) => x.群ID === m.群ID && x.成员类型 === '角色' && x.角色ID === m.发送者角色ID && x.状态 === '在群')
        return {
          ...m,
          群ID: m.群ID,
          昵称: u?.昵称 ?? null,
          用户名: u?.用户名 ?? null,
          微信昵称: r?.微信昵称 ?? null,
          名字: r?.名字 ?? null,
          群昵称: 成员?.群昵称 ?? '',
        }
      })
      .filter((x): x is Hang => x !== null)
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT m."发送者类型", m."发送者用户ID", m."发送者角色ID", m."内容", m."类型", m."撤回", u."昵称"')) {
    const 行 = 库.群消息
      .filter((m) => m.群ID === p[0] && m.撤回 === false && m.类型 !== 'xiTong' && m.序号 <= Number(p[1]))
      .sort((a, b) => b.序号 - a.序号)
      .slice(0, 50)
      .reverse()
      .map((m) => {
        const u = m.发送者用户ID ? 用户行(m.发送者用户ID) : undefined
        const r = m.发送者角色ID ? 角色行(m.发送者角色ID) : undefined
        return {
          ...m,
          昵称: u?.昵称 ?? null,
          用户名: u?.用户名 ?? null,
          微信昵称: r?.微信昵称 ?? null,
          名字: r?.名字 ?? null,
        }
      })
    return { rows: 行, rowCount: 行.length }
  }

  if (文.startsWith('SELECT g.*, u."昵称", u."用户名", (SELECT COUNT(*) FROM "群公告确认" c')) {
    const 行 = 库.群公告
      .filter((g) => g.群ID === p[0] && !g.删除时间)
      .sort((a, b) => Number(b.置顶) - Number(a.置顶) || String(b.创建时间).localeCompare(String(a.创建时间)))
      .map((g) => {
        const u = 用户行(g.发布者ID)
        return {
          ...g,
          昵称: u?.昵称 ?? null,
          用户名: u?.用户名 ?? null,
          que_ren_shu: String(库.群公告确认.filter((c) => c.公告ID === g.ID).length),
          wo_yi_que_ren: 库.群公告确认.some((c) => c.公告ID === g.ID && c.用户ID === p[1]),
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT "ID", "内容", "发布者ID" FROM "群公告" WHERE "群ID" = $1 AND "发送给新成员" = TRUE AND "删除时间" IS NULL LIMIT 1')) {
    const 行 = 库.群公告.find((g) => g.群ID === p[0] && g.发送给新成员 === true && !g.删除时间)
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "内容" FROM "群公告" WHERE "群ID" = $1 AND "删除时间" IS NULL ORDER BY "置顶" DESC, "创建时间" DESC LIMIT 1')) {
    const 行 = 库.群公告
      .filter((g) => g.群ID === p[0] && !g.删除时间)
      .sort((a, b) => Number(b.置顶) - Number(a.置顶) || String(b.创建时间).localeCompare(String(a.创建时间)))[0]
    return { rows: 行 ? [{ 内容: 行.内容 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT * FROM "群公告" WHERE "ID" = $1 AND "群ID" = $2 AND "删除时间" IS NULL LIMIT 1')) {
    const 行 = 库.群公告.find((g) => g.ID === p[0] && g.群ID === p[1] && !g.删除时间)
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "ID" FROM "群公告" WHERE "ID" = $1 AND "群ID" = $2 AND "删除时间" IS NULL LIMIT 1')) {
    const 行 = 库.群公告.find((g) => g.ID === p[0] && g.群ID === p[1] && !g.删除时间)
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('INSERT INTO "群公告" ("群ID", "发布者ID", "内容", "置顶", "需确认", "发送给新成员")')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      发布者ID: String(p[1]),
      内容: String(p[2]),
      置顶: p[3] === true,
      需确认: p[4] === true,
      发送给新成员: p[5] === true,
      删除时间: null,
      创建时间: new Date().toISOString(),
      更新时间: new Date().toISOString(),
    }
    库.群公告.push(行)
    return { rows: [{ ID: 行.ID }], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "群公告" SET "置顶" = FALSE, "更新时间" = NOW() WHERE "群ID" = $1 AND "置顶" = TRUE AND "删除时间" IS NULL AND "ID" <> $2')) {
    for (const g of 库.群公告) {
      if (g.群ID === p[0] && g.置顶 === true && !g.删除时间 && g.ID !== p[1]) g.置顶 = false
    }
    return { rows: [], rowCount: 0 }
  }
  if (文.startsWith('UPDATE "群公告" SET "置顶" = FALSE, "更新时间" = NOW() WHERE "群ID" = $1 AND "置顶" = TRUE AND "删除时间" IS NULL')) {
    for (const g of 库.群公告) {
      if (g.群ID === p[0] && g.置顶 === true && !g.删除时间) g.置顶 = false
    }
    return { rows: [], rowCount: 0 }
  }
  if (文.startsWith('UPDATE "群公告" SET "发送给新成员" = FALSE, "更新时间" = NOW() WHERE "群ID" = $1 AND "发送给新成员" = TRUE AND "删除时间" IS NULL AND "ID" <> $2')) {
    for (const g of 库.群公告) {
      if (g.群ID === p[0] && g.发送给新成员 === true && !g.删除时间 && g.ID !== p[1]) g.发送给新成员 = false
    }
    return { rows: [], rowCount: 0 }
  }
  if (文.startsWith('UPDATE "群公告" SET "发送给新成员" = FALSE, "更新时间" = NOW() WHERE "群ID" = $1 AND "发送给新成员" = TRUE AND "删除时间" IS NULL')) {
    for (const g of 库.群公告) {
      if (g.群ID === p[0] && g.发送给新成员 === true && !g.删除时间) g.发送给新成员 = false
    }
    return { rows: [], rowCount: 0 }
  }
  if (文.startsWith('UPDATE "群公告" SET "内容" = $2, "置顶" = $3, "需确认" = $4, "发送给新成员" = $5')) {
    const 行 = 库.群公告.find((g) => g.ID === p[0])
    if (行) {
      行.内容 = p[1]
      行.置顶 = p[2]
      行.需确认 = p[3]
      行.发送给新成员 = p[4]
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群公告" SET "删除时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1 AND "群ID" = $2 AND "删除时间" IS NULL RETURNING "ID"')) {
    const 行 = 库.群公告.find((g) => g.ID === p[0] && g.群ID === p[1] && !g.删除时间)
    if (行) 行.删除时间 = new Date().toISOString()
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('INSERT INTO "群公告确认" ("公告ID", "用户ID")')) {
    if (!库.群公告确认.some((c) => c.公告ID === p[0] && c.用户ID === p[1])) {
      库.群公告确认.push({ 公告ID: String(p[0]), 用户ID: String(p[1]) })
    }
    return { rows: [], rowCount: 1 }
  }
  if (文.startsWith('SELECT COUNT(*) AS "que_ren_shu" FROM "群公告确认" WHERE "公告ID" = $1')) {
    return { rows: [{ que_ren_shu: String(库.群公告确认.filter((c) => c.公告ID === p[0]).length) }], rowCount: 1 }
  }

  if (文.startsWith('SELECT "状态" FROM "通知偏好" WHERE "用户ID" = $1 AND "对象类型" = \'qun\' AND "对象ID" = $2 LIMIT 1')) {
    const 行 = 库.通知偏好.find((x) => x.用户ID === p[0] && x.对象类型 === 'qun' && x.对象ID === p[1])
    return { rows: 行 ? [{ 状态: 行.状态 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "状态" FROM "通知偏好" WHERE "用户ID" = $1 AND "对象类型" = $2 AND "对象ID" = $3 LIMIT 1')) {
    const 行 = 库.通知偏好.find((x) => x.用户ID === p[0] && x.对象类型 === p[1] && x.对象ID === p[2])
    return { rows: 行 ? [{ 状态: 行.状态 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "对象ID", "状态" FROM "通知偏好" WHERE "用户ID" = $1 AND "对象类型" = \'qun\'')) {
    const 行 = 库.通知偏好.filter((x) => x.用户ID === p[0] && x.对象类型 === 'qun').map((x) => ({ 对象ID: x.对象ID, 状态: x.状态 }))
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT "用户ID" FROM "通知偏好" WHERE "对象类型" = \'qun\' AND "对象ID" = $1 AND "状态" = \'qiangZhiKai\'')) {
    const 行 = 库.通知偏好
      .filter((x) => x.对象类型 === 'qun' && x.对象ID === p[0] && x.状态 === 'qiangZhiKai')
      .map((x) => ({ 用户ID: x.用户ID }))
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('INSERT INTO "通知偏好"')) {
    const 行: Hang = { 用户ID: String(p[0]), 对象类型: 'qun', 对象ID: String(p[1]), 状态: String(p[2]) }
    const 旧 = 库.通知偏好.findIndex((x) => x.用户ID === 行.用户ID && x.对象类型 === 行.对象类型 && x.对象ID === 行.对象ID)
    if (旧 >= 0) 库.通知偏好[旧] = 行
    else 库.通知偏好.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "通知"')) {
    const 行: Hang = {
      ID: 新ID(),
      发送者ID: (p[0] as string | null) ?? null,
      接收者ID: String(p[1]),
      标题: String(p[2]),
      内容: String(p[3]),
      类型: String(p[4]),
      目标ID: (p[5] as string | null) ?? null,
      对象类型: (p[6] as string | null) ?? null,
      对象ID: (p[7] as string | null) ?? null,
      已读: false,
      创建时间: new Date().toISOString(),
      已读时间: null,
    }
    库.通知.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "接收者ID" = $1 AND "类型" = \'qunTiJi\' AND "目标ID" = $2 AND "已读" = false')) {
    let 数 = 0
    for (const n of 库.通知) {
      if (n.接收者ID === p[0] && n.类型 === 'qunTiJi' && n.目标ID === p[1] && !n.已读) {
        n.已读 = true
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }
  if (文.startsWith('UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "接收者ID" = $1 AND "类型" = \'qunTiJi\' AND "已读" = false')) {
    let 数 = 0
    for (const n of 库.通知) {
      if (n.接收者ID === p[0] && n.类型 === 'qunTiJi' && !n.已读) {
        n.已读 = true
        数 += 1
      }
    }
    return { rows: [], rowCount: 数 }
  }

  if (文.startsWith('SELECT "用户名", "昵称" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 用户行(String(p[0]))
    return { rows: 行 ? [{ 用户名: 行.用户名, 昵称: 行.昵称 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "ID", "用户ID", "名字", "微信昵称", "对局模式", "删除时间" FROM "角色" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 角色行(String(p[0]))
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT r."ID", r."名字", r."微信昵称", r."头像", r."公开编号", r."用户ID" AS "角色用户ID", c."签名", c."签名公开"')) {
    const 行 = 角色行(String(p[0]))
    return {
      rows: 行 ? [{ ...行, 角色用户ID: 行.用户ID, 签名: null, 签名公开: null }] : [],
      rowCount: 行 ? 1 : 0,
    }
  }
  if (文.startsWith('SELECT "ID" FROM "角色" WHERE "公开编号" = $1 LIMIT 1')) {
    const 行 = 库.角色.find((r) => r.公开编号 === String(p[0]))
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "公开编号" FROM "角色" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 角色行(String(p[0]))
    return { rows: 行 ? [{ 公开编号: 行.公开编号 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "ID" FROM "用户" WHERE "公开编号" = $1 LIMIT 1')) {
    const 行 = 库.用户.find((u) => u.公开编号 === String(p[0]))
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "公开编号" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 用户行(String(p[0]))
    return { rows: 行 ? [{ 公开编号: 行.公开编号 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "名字", "微信昵称" FROM "角色" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 角色行(String(p[0]))
    return { rows: 行 ? [{ 名字: 行.名字, 微信昵称: 行.微信昵称 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT 1 FROM "黑名单" WHERE ("用户ID" = $1 AND "被拉黑者ID" = ANY($2::uuid[])) OR ("被拉黑者ID" = $1 AND "用户ID" = ANY($2::uuid[])) LIMIT 1')) {
    const 名单 = Array.isArray(p[1]) ? (p[1] as string[]) : []
    const 行 = 库.黑名单.find(
      (h) => (h.用户ID === p[0] && 名单.includes(h.被拉黑者ID)) || (h.被拉黑者ID === p[0] && 名单.includes(h.用户ID)),
    )
    return { rows: 行 ? [{ '?column?': 1 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT 1 FROM "群黑名单" WHERE "群ID" = $1 AND "用户ID" = $2 LIMIT 1')) {
    const 行 = 库.群黑名单.find((h) => h.群ID === p[0] && h.用户ID === p[1])
    return { rows: 行 ? [{ '?column?': 1 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT 1 FROM "好友申请" WHERE "状态" = \'accepted\' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1)) LIMIT 1')) {
    const 行 = 库.好友申请.find(
      (a) => a.状态 === 'accepted' && ((a.申请者ID === p[0] && a.接收者ID === p[1]) || (a.申请者ID === p[1] && a.接收者ID === p[0])),
    )
    return { rows: 行 ? [{ '?column?': 1 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "角色ID", "主动发言" FROM "群AI设置" WHERE "群ID" = $1')) {
    const 行 = 库.群AI设置.filter((x) => x.群ID === p[0]).map((x) => ({ 角色ID: x.角色ID, 主动发言: x.主动发言 }))
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('INSERT INTO "群AI设置"')) {
    const 行: Hang = { 群ID: String(p[0]), 角色ID: String(p[1]), 主动发言: p[2] === true }
    const 旧 = 库.群AI设置.findIndex((x) => x.群ID === 行.群ID && x.角色ID === 行.角色ID)
    if (旧 >= 0) 库.群AI设置[旧] = 行
    else 库.群AI设置.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群AI调用计数"')) {
    const 行 = 库.群AI调用计数.find((x) => x.群ID === p[0] && x.日期 === p[1])
    if (行) 行.调用次数 += 1
    else 库.群AI调用计数.push({ 群ID: String(p[0]), 日期: String(p[1]), 调用次数: 1 })
    const 新行 = 库.群AI调用计数.find((x) => x.群ID === p[0] && x.日期 === p[1])
    return { rows: [{ 调用次数: 新行?.调用次数 ?? 1 }], rowCount: 1 }
  }
  if (文.startsWith('SELECT "群ID", "过期时间" FROM "群面对面口令" WHERE "口令" = $1 LIMIT 1')) {
    const 行 = 库.群面对面口令.find((x) => x.口令 === p[0])
    return { rows: 行 ? [{ 群ID: 行.群ID, 过期时间: 行.过期时间 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('INSERT INTO "群面对面口令"')) {
    const 行: Hang = { 口令: String(p[0]), 群ID: String(p[1]), 创建者ID: String(p[2]), 过期时间: String(p[3]) }
    const 旧 = 库.群面对面口令.findIndex((x) => x.口令 === 行.口令)
    if (旧 >= 0) 库.群面对面口令[旧] = 行
    else 库.群面对面口令.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群黑名单"')) {
    if (!库.群黑名单.some((x) => x.群ID === p[0] && x.用户ID === p[1])) {
      库.群黑名单.push({ 群ID: String(p[0]), 用户ID: String(p[1]), 操作者ID: String(p[2]) })
    }
    return { rows: [], rowCount: 1 }
  }
  if (文.startsWith('SELECT h."用户ID", h."创建时间", u."用户名", u."昵称", u."头像" FROM "群黑名单" h')) {
    const 行 = 库.群黑名单
      .filter((h) => h.群ID === p[0])
      .map((h) => {
        const u = 用户行(h.用户ID)
        return { 用户ID: h.用户ID, 创建时间: h.创建时间 ?? new Date().toISOString(), 用户名: u?.用户名 ?? null, 昵称: u?.昵称 ?? null, 头像: u?.头像 ?? null }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('DELETE FROM "群黑名单" WHERE "群ID" = $1 AND "用户ID" = $2')) {
    const 前 = 库.群黑名单.length
    库.群黑名单 = 库.群黑名单.filter((h) => !(h.群ID === p[0] && h.用户ID === p[1]))
    return { rows: [], rowCount: 前 - 库.群黑名单.length }
  }
  if (文.startsWith('SELECT "ID", "邀请人ID" FROM "群加入申请" WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = \'用户\' AND "邀请人ID" IS NOT NULL AND "状态" = \'pending\' LIMIT 1')) {
    const 行 = 库.群加入申请.find((a) => a.群ID === p[0] && a.申请者ID === p[1] && a.申请类型 === '用户' && a.邀请人ID && a.状态 === 'pending')
    return { rows: 行 ? [{ ID: 行.ID, 邀请人ID: 行.邀请人ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "ID", "邀请人ID" FROM "群加入申请" WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = \'用户\' AND "状态" = \'pending\' LIMIT 1')) {
    const 行 = 库.群加入申请.find((a) => a.群ID === p[0] && a.申请者ID === p[1] && a.申请类型 === '用户' && a.状态 === 'pending')
    return { rows: 行 ? [{ ID: 行.ID, 邀请人ID: 行.邀请人ID ?? null }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "邀请人ID", "申请类型" FROM "群加入申请" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = \'pending\' LIMIT 1')) {
    const 行 = 库.群加入申请.find((a) => a.ID === p[0] && a.群ID === p[1] && a.状态 === 'pending')
    return { rows: 行 ? [{ 邀请人ID: 行.邀请人ID ?? null, 申请类型: 行.申请类型 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('INSERT INTO "群加入申请" ("群ID", "申请者ID", "申请类型", "邀请人ID", "验证消息") VALUES ($1, $2, \'用户\', $3, \'\')')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      申请者ID: String(p[1]),
      申请类型: '用户',
      角色ID: null,
      邀请人ID: String(p[2]),
      验证消息: '',
      答错次数: 0,
      状态: 'pending',
      处理人ID: null,
      创建时间: new Date().toISOString(),
    }
    库.群加入申请.push(行)
    return { rows: [{ ID: 行.ID }], rowCount: 1 }
  }
  if (文.startsWith('SELECT "ID", "答错次数" FROM "群加入申请" WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = \'用户\' AND "状态" = \'pending\' LIMIT 1')) {
    const 行 = 库.群加入申请.find((a) => a.群ID === p[0] && a.申请者ID === p[1] && a.申请类型 === '用户' && a.状态 === 'pending')
    return { rows: 行 ? [{ ID: 行.ID, 答错次数: 行.答错次数 ?? 0 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "ID" FROM "群加入申请" WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = \'用户\' AND "状态" = \'pending\' LIMIT 1')) {
    const 行 = 库.群加入申请.find((a) => a.群ID === p[0] && a.申请者ID === p[1] && a.申请类型 === '用户' && a.状态 === 'pending')
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT "ID" FROM "群加入申请" WHERE "群ID" = $1 AND "角色ID" = $2 AND "申请类型" = \'角色\' AND "状态" = \'pending\' LIMIT 1')) {
    const 行 = 库.群加入申请.find((a) => a.群ID === p[0] && a.角色ID === p[1] && a.申请类型 === '角色' && a.状态 === 'pending')
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT * FROM "群加入申请" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = \'pending\' LIMIT 1')) {
    const 行 = 库.群加入申请.find((a) => a.ID === p[0] && a.群ID === p[1] && a.状态 === 'pending')
    return { rows: 行 ? [行] : [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('INSERT INTO "群加入申请" ("群ID", "申请者ID", "申请类型", "答错次数")')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      申请者ID: String(p[1]),
      申请类型: '用户',
      角色ID: null,
      邀请人ID: null,
      验证消息: '',
      答错次数: 1,
      状态: 'pending',
      处理人ID: null,
      创建时间: new Date().toISOString(),
    }
    库.群加入申请.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群加入申请" ("群ID", "申请者ID", "申请类型", "验证消息")')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      申请者ID: String(p[1]),
      申请类型: '用户',
      角色ID: null,
      邀请人ID: null,
      验证消息: String(p[2]),
      答错次数: 0,
      状态: 'pending',
      处理人ID: null,
      创建时间: new Date().toISOString(),
    }
    库.群加入申请.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('INSERT INTO "群加入申请" ("群ID", "申请者ID", "申请类型", "角色ID", "邀请人ID", "验证消息")')) {
    const 行: Hang = {
      ID: 新ID(),
      群ID: String(p[0]),
      申请者ID: String(p[1]),
      申请类型: '角色',
      角色ID: String(p[2]),
      邀请人ID: String(p[1]),
      验证消息: String(p[3]),
      答错次数: 0,
      状态: 'pending',
      处理人ID: null,
      创建时间: new Date().toISOString(),
    }
    库.群加入申请.push(行)
    return { rows: [行], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "群加入申请" SET "状态" = \'accepted\', "处理时间" = NOW(), "更新时间" = NOW() WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = \'用户\' AND "状态" = \'pending\'')) {
    for (const a of 库.群加入申请) {
      if (a.群ID === p[0] && a.申请者ID === p[1] && a.申请类型 === '用户' && a.状态 === 'pending') a.状态 = 'accepted'
    }
    return { rows: [], rowCount: 1 }
  }
  if (文.startsWith('UPDATE "群加入申请" SET "状态" = \'rejected\', "答错次数" = 2')) {
    const 行 = 库.群加入申请.find((a) => a.ID === p[0])
    if (行) {
      行.状态 = 'rejected'
      行.答错次数 = 2
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群加入申请" SET "答错次数" = 1')) {
    const 行 = 库.群加入申请.find((a) => a.ID === p[0])
    if (行) 行.答错次数 = 1
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群加入申请" SET "状态" = \'rejected\', "处理人ID" = $2')) {
    const 行 = 库.群加入申请.find((a) => a.ID === p[0])
    if (行) {
      行.状态 = 'rejected'
      行.处理人ID = p[1]
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('UPDATE "群加入申请" SET "状态" = \'accepted\', "处理人ID" = $2')) {
    const 行 = 库.群加入申请.find((a) => a.ID === p[0])
    if (行) {
      行.状态 = 'accepted'
      行.处理人ID = p[1]
    }
    return { rows: [], rowCount: 行 ? 1 : 0 }
  }
  if (文.startsWith('SELECT a.*, u."用户名", u."昵称", u."头像" AS "用户头像", r."名字", r."微信昵称", r."头像" AS "角色头像" FROM "群加入申请" a')) {
    const 行 = 库.群加入申请
      .filter((a) => a.群ID === p[0] && a.状态 === 'pending')
      .map((a) => {
        const u = 用户行(a.申请者ID)
        const r = a.角色ID ? 角色行(a.角色ID) : undefined
        return {
          ...a,
          用户名: u?.用户名 ?? null,
          昵称: u?.昵称 ?? null,
          用户头像: u?.头像 ?? null,
          名字: r?.名字 ?? null,
          微信昵称: r?.微信昵称 ?? null,
          角色头像: r?.头像 ?? null,
        }
      })
    return { rows: 行, rowCount: 行.length }
  }
  if (文.startsWith('SELECT g.*, m."角色" AS "wo_jiao_se"')) {
    const 行 = 库.群成员
      .filter((m) => m.用户ID === p[0] && m.成员类型 === '用户' && m.状态 === '在群')
      .map((m) => {
        const g = 库.群.find((x) => x.ID === m.群ID)
        if (!g || g.解散时间) return null
        const 成员 = 库.群成员.filter((x) => x.群ID === g.ID && x.状态 === '在群')
        const 消息 = 库.群消息.filter((x) => x.群ID === g.ID)
        const 未读 = 消息.filter(
          (x) => x.序号 > Number(m.最后已读序号 ?? 0) && x.发送者用户ID !== p[0] && x.类型 !== 'xiTong' && x.撤回 === false,
        ).length
        const 提醒 = 消息.filter(
          (x) =>
            x.序号 > Number(m.最后已读序号 ?? 0) &&
            x.撤回 === false &&
            x.类型 !== 'xiTong' &&
            (x.提及全体 === true || (Array.isArray(x.提及用户IDs) && x.提及用户IDs.includes(p[0]))) &&
            x.发送者用户ID !== p[0],
        ).length
        return {
          ...g,
          wo_jiao_se: m.角色,
          wo_qun_ni_cheng: m.群昵称,
          置顶: m.置顶,
          免打扰: m.免打扰,
          最后已读序号: m.最后已读序号,
          cheng_yuan_shu: String(成员.length),
          ai_shu: String(成员.filter((x) => x.成员类型 === '角色').length),
          wei_du_shu: String(未读),
          ti_ji_shu: String(提醒),
        }
      })
      .filter((x): x is Hang => x !== null)
    return { rows: 行, rowCount: 行.length }
  }

  throw new Error(`未覆盖的SQL: ${文}`)
}

数据库桩.query.mockImplementation(async (sql: unknown, p?: unknown[]) => 处理查询(sql, p))

const { default: luYou } = await import('../群聊')
const express = (await import('express')).default
const request = (await import('supertest')).default

function 建应用(yongHuId: string) {
  const app = express()
  app.use(express.json())
  app.use((qingQiu: 测试请求, _xiangYing: Response, xiaYiBu: NextFunction) => {
    qingQiu.url = decodeURI(qingQiu.url)
    xiaYiBu()
  })
  app.use((qingQiu: 测试请求, _xiangYing: Response, xiaYiBu: NextFunction) => {
    qingQiu.yong_hu = { 用户ID: yongHuId }
    xiaYiBu()
  })
  app.use('/api/群聊', luYou)
  return app
}

async function 建群(群主 = 甲, 成员 = [乙], 角色 = [角色甲]): Promise<string> {
  const 响应 = await request(建应用(群主))
    .post('/api/群聊')
    .send({ mingCheng: '测试群', yongHuIds: 成员, jiaoSeIds: 角色 })
  expect(响应.body.cheng_gong).toBe(true)
  return 响应.body.shu_ju.qun.id as string
}

async function 发消息(qunId: string, userId: string, 内容: string, 额外: Hang = {}) {
  return request(建应用(userId))
    .post(`/api/群聊/${qunId}/消息`)
    .send({ neiRong: 内容, ...额外 })
}

beforeEach(() => {
  库 = 初始库()
  vi.clearAllMocks()
  redis桩.get.mockImplementation(async () => null)
  redis桩.set.mockImplementation(async () => 'OK')
  redis桩.incr.mockImplementation(async () => 1)
  模型桩.按配置调用.mockImplementation(async () => ({ neiRong: '收到啦' }))
  审核桩.shenHeNeiRongAnQuan.mockImplementation(async () => ({ wei_gui: false }))
  可见性桩.cunZaiLaHeiGuanXi.mockImplementation(async (a: string, b: string) =>
    库.黑名单.some((h) => (h.用户ID === a && h.被拉黑者ID === b) || (h.用户ID === b && h.被拉黑者ID === a)),
  )
  可见性桩.duQuSheJiaoYinSi.mockImplementation(async (yongHuId: string) => {
    const 设置 = 库.社交隐私设置.find((x) => x.用户ID === yongHuId)
    return {
      keBeiSouSuo: 设置?.可被搜索 !== false,
      jiaHaoYouFangShi: String(设置?.加好友方式 || 'yan_zheng_xiao_xi'),
      yanZhengWenTi: '',
      yanZhengDaAn: '',
    }
  })
  封禁桩.chaXunZhangHaoFengJin.mockImplementation(async () => ({ beiFengJin: false, jiBie: 'zheng_chang', weiGuiCiShu: 0 }))
})

describe('建群与群号', () => {
  it('选好友和自己的AI建群成功，生成9位群号并写系统消息与邀请通知', async () => {
    const 响应 = await request(建应用(甲))
      .post('/api/群聊')
      .send({ mingCheng: '周末小分队', yongHuIds: [乙], jiaoSeIds: [角色甲] })
    expect(响应.status).toBe(200)
    expect(响应.body.cheng_gong).toBe(true)
    const 群 = 响应.body.shu_ju.qun
    expect(群.qun_hao).toMatch(/^[1-9]\d{8}$/)
    expect(群.ming_cheng).toBe('周末小分队')
    expect(在群成员(群.id, 甲)?.角色).toBe('群主')
    expect(在群成员(群.id, 乙)?.角色).toBe('成员')
    expect(在群角色(群.id, 角色甲)?.角色归属用户ID).toBe(甲)
    expect(库.群消息.some((m) => m.群ID === 群.id && m.发送者类型 === '系统')).toBe(true)
    const 建群通知 = 库.通知.find((n) => n.接收者ID === 乙 && n.类型 === 'qunRuQunTongZhi')
    expect(建群通知?.对象类型).toBe('qun')
    expect(建群通知?.目标ID).toBe(群.id)
    expect(建群通知?.标题).toBe('已加入群聊')
    expect(建群通知?.内容).toBe('甲甲邀请你加入群聊「周末小分队」')
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunYaoQing')).toBe(false)
  })

  it('至少选择1位好友，非好友不能拉入群', async () => {
    const 无好友 = await request(建应用(甲)).post('/api/群聊').send({ mingCheng: '空群', yongHuIds: [], jiaoSeIds: [] })
    expect(无好友.status).toBe(400)
    const 非好友 = await request(建应用(甲)).post('/api/群聊').send({ mingCheng: '陌生人', yongHuIds: [丙], jiaoSeIds: [] })
    expect(非好友.status).toBe(400)
  })

  it('只能拉自己的AI，挑战模式AI不能进群，AI数量上限5', async () => {
    const 别人的AI = await request(建应用(乙)).post('/api/群聊').send({ mingCheng: '群', yongHuIds: [甲], jiaoSeIds: [角色甲] })
    expect(别人的AI.status).toBe(400)
    const 挑战AI = await request(建应用(甲)).post('/api/群聊').send({ mingCheng: '群', yongHuIds: [乙], jiaoSeIds: [角色丙] })
    expect(挑战AI.status).toBe(400)
    const 额外角色 = [1, 2, 3, 4].map((i) => ({
      ...角色行(角色甲)!,
      ID: `dddddddd-dddd-4ddd-8ddd-${String(i).padStart(12, '0')}`,
    }))
    库.角色.push(...额外角色)
    const 超限 = await request(建应用(甲))
      .post('/api/群聊')
      .send({
        mingCheng: '群',
        yongHuIds: [乙],
        jiaoSeIds: [角色甲, 角色乙, ...额外角色.map((r) => r.ID)],
      })
    expect(超限.status).toBe(400)
  })

  it('被拉黑者不能被拉进群', async () => {
    库.黑名单.push({ 用户ID: 乙, 被拉黑者ID: 甲 })
    const 响应 = await request(建应用(甲)).post('/api/群聊').send({ mingCheng: '群', yongHuIds: [乙], jiaoSeIds: [] })
    expect(响应.status).toBe(403)
  })
})

describe('群号搜索与面对面建群', () => {
  it('群号格式错误返回400，搜索到群返回卡片', async () => {
    const qunId = await 建群()
    const 群号 = 库.群.find((g) => g.ID === qunId)?.群号
    const 错 = await request(建应用(丙)).get('/api/群聊/搜索').query({ q: '123' })
    expect(错.status).toBe(400)
    const 对 = await request(建应用(丙)).get('/api/群聊/搜索').query({ q: 群号 })
    expect(对.status).toBe(200)
    expect(对.body.shu_ju.qun.id).toBe(qunId)
    expect(对.body.shu_ju.qun.yi_zai_qun).toBe(false)
  })

  it('不可被搜索的群仅群成员可见', async () => {
    const qunId = await 建群()
    const 群 = 库.群.find((g) => g.ID === qunId)!
    群.可被搜索 = false
    const 外 = await request(建应用(丙)).get('/api/群聊/搜索').query({ q: 群.群号 })
    expect(外.status).toBe(404)
    const 内 = await request(建应用(乙)).get('/api/群聊/搜索').query({ q: 群.群号 })
    expect(内.status).toBe(200)
  })

  it('面对面口令：首次创建群，第二人同口令加入，过期口令拒绝', async () => {
    const 错 = await request(建应用(甲)).post('/api/群聊/面对面').send({ kouLing: '12' })
    expect(错.status).toBe(400)
    const 首 = await request(建应用(甲)).post('/api/群聊/面对面').send({ kouLing: '1234' })
    expect(首.status).toBe(200)
    expect(首.body.shu_ju.shi_chuang_jian).toBe(true)
    const qunId = 首.body.shu_ju.qun_id
    redis桩.get.mockImplementation(async () => qunId)
    const 次 = await request(建应用(乙)).post('/api/群聊/面对面').send({ kouLing: '1234' })
    expect(次.status).toBe(200)
    expect(次.body.shu_ju.shi_chuang_jian).toBe(false)
    expect(在群成员(qunId, 乙)).toBeTruthy()
    redis桩.get.mockImplementation(async () => null)
    库.群面对面口令[0].过期时间 = new Date(Date.now() - 1000).toISOString()
    const 过 = await request(建应用(丙)).post('/api/群聊/面对面').send({ kouLing: '1234' })
    expect(过.status).toBe(400)
  })
})

describe('加群四档验证与审批', () => {
  it('允许任何人直接进群', async () => {
    const qunId = await 建群()
    库.群.find((g) => g.ID === qunId)!.加群方式 = 'yunXuRenHe'
    const 响应 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({})
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('yi_jia_ru')
    expect(在群成员(qunId, 丙)).toBeTruthy()
  })

  it('需要验证消息：提交申请并通知管理员，重复申请409', async () => {
    const qunId = await 建群()
    const 响应 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({ yanZhengXiaoXi: '我是丙丙' })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jie_guo).toBe('dai_shen_he')
    expect(库.群加入申请.some((a) => a.群ID === qunId && a.申请者ID === 丙 && a.验证消息 === '我是丙丙')).toBe(true)
    expect(库.通知.some((n) => n.接收者ID === 甲 && n.类型 === 'qunShenQing')).toBe(true)
    const 重复 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({ yanZhengXiaoXi: '再来' })
    expect(重复.status).toBe(409)
  })

  it('问题验证：答对自动通过，答错第一次可重试，第二次拒绝', async () => {
    const qunId = await 建群()
    const 群 = 库.群.find((g) => g.ID === qunId)!
    群.加群方式 = 'wenTiYanZheng'
    群.验证问题 = '群主最爱吃什么'
    群.验证答案 = '火锅'
    const 对 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({ yanZhengDaAn: '火锅' })
    expect(对.status).toBe(200)
    expect(对.body.shu_ju.jie_guo).toBe('zi_dong_tong_guo')
    expect(在群成员(qunId, 丙)).toBeTruthy()

    库.群成员 = 库.群成员.filter((m) => !(m.群ID === qunId && m.用户ID === 丙))
    const 错一 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({ yanZhengDaAn: '面条' })
    expect(错一.body.shu_ju.jie_guo).toBe('da_an_cuo_wu')
    expect(错一.body.shu_ju.sheng_yu_chong_shi_ci_shu).toBe(1)
    const 错二 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({ yanZhengDaAn: '面条' })
    expect(错二.body.shu_ju.jie_guo).toBe('bei_ju_jue')
    expect(库.群加入申请.some((a) => a.群ID === qunId && a.申请者ID === 丙 && a.状态 === 'rejected')).toBe(true)
  })

  it('不允许任何人加入与群黑名单、全局黑名单拦截', async () => {
    const qunId = await 建群()
    const 群 = 库.群.find((g) => g.ID === qunId)!
    群.加群方式 = 'buYunXu'
    const 关 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({})
    expect(关.status).toBe(403)
    群.加群方式 = 'yunXuRenHe'
    库.群黑名单.push({ 群ID: qunId, 用户ID: 丙, 操作者ID: 甲 })
    const 黑 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({})
    expect(黑.status).toBe(403)
    库.群黑名单 = []
    库.黑名单.push({ 用户ID: 甲, 被拉黑者ID: 丙 })
    const 全 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({})
    expect(全.status).toBe(403)
  })

  it('管理员审批：接受入群并通知，拒绝可勾选拉黑', async () => {
    const qunId = await 建群()
    const 申1 = await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({ yanZhengXiaoXi: '你好' })
    expect(申1.status).toBe(200)
    const 申请1 = 库.群加入申请.find((a) => a.群ID === qunId && a.申请者ID === 丙)!
    const 非管 = await request(建应用(乙)).get(`/api/群聊/${qunId}/申请列表`)
    expect(非管.status).toBe(403)
    const 列表 = await request(建应用(甲)).get(`/api/群聊/${qunId}/申请列表`)
    expect(列表.status).toBe(200)
    expect(列表.body.shu_ju.lie_biao.length).toBe(1)
    const 接受 = await request(建应用(甲)).post(`/api/群聊/${qunId}/申请/${申请1.ID}/接受`).send({})
    expect(接受.status).toBe(200)
    expect(在群成员(qunId, 丙)).toBeTruthy()
    const 通过通知 = 库.通知.find((n) => n.接收者ID === 丙 && n.类型 === 'qunShenQingJieGuo')
    expect(通过通知).toBeTruthy()
    expect(通过通知?.目标ID).toBe(qunId)

    库.群成员 = 库.群成员.filter((m) => !(m.群ID === qunId && m.用户ID === 丙))
    await request(建应用(丙)).post(`/api/群聊/${qunId}/申请`).send({ yanZhengXiaoXi: '再试' })
    const 申请2 = 库.群加入申请.find((a) => a.群ID === qunId && a.申请者ID === 丙 && a.状态 === 'pending')!
    const 拒绝 = await request(建应用(甲)).post(`/api/群聊/${qunId}/申请/${申请2.ID}/拒绝`).send({ jiaRuHeiMingDan: true })
    expect(拒绝.status).toBe(200)
    expect(库.群黑名单.some((h) => h.群ID === qunId && h.用户ID === 丙)).toBe(true)
    const 拒绝通知 = [...库.通知].reverse().find((n) => n.接收者ID === 丙 && n.类型 === 'qunShenQingJieGuo')
    expect(拒绝通知).toBeTruthy()
    expect(拒绝通知?.目标ID).toBeNull()
  })
})

describe('邀请成员与AI进群', () => {
  it('邀请好友默认进入待确认并通知被邀请人，被邀请人接受后才入群', async () => {
    const qunId = await 建群()
    库.好友申请.push({ 申请者ID: 乙, 接收者ID: 丙, 状态: 'accepted' })
    const 邀请 = await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    expect(邀请.status).toBe(200)
    expect(邀请.body.shu_ju.dai_que_ren).toEqual([丙])
    expect(邀请.body.shu_ju.zhi_jie_jia_ru).not.toContain(丙)
    expect(在群成员(qunId, 丙)).toBeFalsy()
    const 待确认申请 = 库.群加入申请.find((a) => a.群ID === qunId && a.申请者ID === 丙 && a.状态 === 'pending')
    expect(待确认申请?.邀请人ID).toBe(乙)
    const 邀请通知 = 库.通知.find((n) => n.接收者ID === 丙 && n.类型 === 'qunYaoQing')
    expect(邀请通知?.目标ID).toBe(qunId)
    expect(邀请通知?.对象ID).toBe(qunId)
    expect(邀请通知?.标题).toBe('群聊邀请')
    expect(邀请通知?.内容).toBe('乙乙邀请你加入群聊「测试群」，请确认是否接受')

    const 重复邀请 = await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    expect(重复邀请.status).toBe(200)
    expect(重复邀请.body.shu_ju.dai_que_ren).toEqual([丙])
    expect(库.群加入申请.filter((a) => a.群ID === qunId && a.申请者ID === 丙).length).toBe(1)

    const 列表 = await request(建应用(甲)).get(`/api/群聊/${qunId}/申请列表`)
    expect(列表.body.shu_ju.lie_biao.some((x: Hang) => x.shen_qing_zhe_id === 丙)).toBe(false)
    const 管理员代批 = await request(建应用(甲)).post(`/api/群聊/${qunId}/申请/${待确认申请!.ID}/接受`).send({})
    expect(管理员代批.status).toBe(404)
    const 管理员代拒 = await request(建应用(甲)).post(`/api/群聊/${qunId}/申请/${待确认申请!.ID}/拒绝`).send({})
    expect(管理员代拒.status).toBe(404)
    expect(库.群加入申请.find((a) => a.ID === 待确认申请!.ID)?.状态).toBe('pending')
    expect(在群成员(qunId, 丙)).toBeFalsy()

    const 接受 = await request(建应用(丙)).post(`/api/群聊/${qunId}/邀请/接受`).send({})
    expect(接受.status).toBe(200)
    expect(在群成员(qunId, 丙)).toBeTruthy()
    expect(库.群加入申请.find((a) => a.群ID === qunId && a.申请者ID === 丙)?.状态).toBe('accepted')
    expect(库.群消息.some((m) => m.群ID === qunId && m.发送者类型 === '系统' && String(m.内容).includes('丙丙'))).toBe(true)
    const 再接受 = await request(建应用(丙)).post(`/api/群聊/${qunId}/邀请/接受`).send({})
    expect(再接受.status).toBe(404)
  })

  it('被邀请人拒绝邀请不入群；未被邀请者不能接受；关闭成员邀请后普通成员无权限，管理员仍可', async () => {
    const qunId = await 建群()
    库.好友申请.push({ 申请者ID: 乙, 接收者ID: 丙, 状态: 'accepted' })
    库.好友申请.push({ 申请者ID: 甲, 接收者ID: 丙, 状态: 'accepted' })
    const 无邀请 = await request(建应用(丙)).post(`/api/群聊/${qunId}/邀请/接受`).send({})
    expect(无邀请.status).toBe(404)
    await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    const 拒绝 = await request(建应用(丙)).post(`/api/群聊/${qunId}/邀请/拒绝`).send({})
    expect(拒绝.status).toBe(200)
    expect(在群成员(qunId, 丙)).toBeFalsy()
    expect(库.群加入申请.find((a) => a.群ID === qunId && a.申请者ID === 丙)?.状态).toBe('rejected')
    const 拒绝后再接受 = await request(建应用(丙)).post(`/api/群聊/${qunId}/邀请/接受`).send({})
    expect(拒绝后再接受.status).toBe(404)

    库.群.find((g) => g.ID === qunId)!.允许成员邀请 = false
    const 关 = await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    expect(关.status).toBe(403)
    const 管 = await request(建应用(甲)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    expect(管.status).toBe(200)
    expect(管.body.shu_ju.dai_que_ren).toEqual([丙])
  })

  it('加好友无需验证的隐私设置不豁免群邀请确认，仍需被邀请人接受后入群', async () => {
    const qunId = await 建群()
    库.好友申请.push({ 申请者ID: 乙, 接收者ID: 丙, 状态: 'accepted' })
    库.社交隐私设置.push({ 用户ID: 丙, 可被搜索: true, 加好友方式: 'wu_xu_yan_zheng' })
    const 邀请 = await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    expect(邀请.status).toBe(200)
    expect(邀请.body.shu_ju.dai_que_ren).toEqual([丙])
    expect(邀请.body.shu_ju.zhi_jie_jia_ru).not.toContain(丙)
    expect(在群成员(qunId, 丙)).toBeFalsy()
    expect(库.群加入申请.find((a) => a.群ID === qunId && a.申请者ID === 丙 && a.状态 === 'pending')?.邀请人ID).toBe(乙)
    const 确认通知 = 库.通知.find((n) => n.接收者ID === 丙 && n.类型 === 'qunYaoQing')
    expect(确认通知?.目标ID).toBe(qunId)
    expect(确认通知?.内容).toContain('请确认是否接受')
    const 接受 = await request(建应用(丙)).post(`/api/群聊/${qunId}/邀请/接受`).send({})
    expect(接受.status).toBe(200)
    expect(在群成员(qunId, 丙)).toBeTruthy()
  })

  it('接受群邀请失败时申请保持待确认，不提前标记已接受', async () => {
    const qunId = await 建群()
    库.好友申请.push({ 申请者ID: 乙, 接收者ID: 丙, 状态: 'accepted' })
    await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    库.群.find((g) => g.ID === qunId)!.成员上限 = 3
    const 失败 = await request(建应用(丙)).post(`/api/群聊/${qunId}/邀请/接受`).send({})
    expect(失败.status).toBe(400)
    expect(在群成员(qunId, 丙)).toBeFalsy()
    expect(库.群加入申请.find((a) => a.群ID === qunId && a.申请者ID === 丙)?.状态).toBe('pending')
    库.群.find((g) => g.ID === qunId)!.成员上限 = 200
    const 成功 = await request(建应用(丙)).post(`/api/群聊/${qunId}/邀请/接受`).send({})
    expect(成功.status).toBe(200)
    expect(在群成员(qunId, 丙)).toBeTruthy()
  })

  it('邀请待确认遵循好友、黑名单与已有待审申请校验', async () => {
    const qunId = await 建群()
    const 非好友 = await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    expect(非好友.body.shu_ju.dai_que_ren).toEqual([])
    expect(非好友.body.shu_ju.shi_bai[0].yuan_yin).toBeTruthy()
    expect(库.通知.some((n) => n.接收者ID === 丙 && n.类型 === 'qunYaoQing')).toBe(false)

    库.好友申请.push({ 申请者ID: 乙, 接收者ID: 丙, 状态: 'accepted' })
    库.黑名单.push({ 用户ID: 乙, 被拉黑者ID: 丙 })
    const 拉黑 = await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    expect(拉黑.body.shu_ju.dai_que_ren).toEqual([])
    expect(拉黑.body.shu_ju.shi_bai[0].yuan_yin).toBeTruthy()
    库.黑名单 = []

    库.群加入申请.push({
      ID: 新ID(),
      群ID: qunId,
      申请者ID: 丙,
      申请类型: '用户',
      角色ID: null,
      邀请人ID: null,
      验证消息: '我是丙',
      答错次数: 0,
      状态: 'pending',
      处理人ID: null,
      创建时间: new Date().toISOString(),
    })
    const 已有申请 = await request(建应用(乙)).post(`/api/群聊/${qunId}/成员`).send({ yongHuIds: [丙] })
    expect(已有申请.body.shu_ju.dai_que_ren).toEqual([])
    expect(已有申请.body.shu_ju.shi_bai[0].yuan_yin).toBeTruthy()
  })

  it('需要验证消息的群，邀请AI进入待审核，申请摘要按 AI 公开白名单收口', async () => {
    const qunId = await 建群(甲, [乙], [])
    const 响应 = await request(建应用(甲)).post(`/api/群聊/${qunId}/成员`).send({ jiaoSeIds: [角色甲, 角色乙] })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.dai_shen_he).toEqual([角色甲, 角色乙])
    expect(在群角色(qunId, 角色甲)).toBeFalsy()
    const 列表 = await request(建应用(甲)).get(`/api/群聊/${qunId}/申请列表`)
    const 项甲 = 列表.body.shu_ju.lie_biao.find((x: Hang) => x.jiao_se_id === 角色甲)
    const 项乙 = 列表.body.shu_ju.lie_biao.find((x: Hang) => x.jiao_se_id === 角色乙)
    const 白名单键 = ['bian_hao', 'lei_xing', 'qian_ming', 'qian_ming_gong_kai', 'shi_zi_ji', 'tou_xiang', 'wei_xin_ming']
    expect(项甲.ai_ren_she).toEqual({
      lei_xing: 'ai',
      bian_hao: 'JSAAAAAAAAAAAAAAAA',
      wei_xin_ming: '暖暖',
      tou_xiang: '/api/媒体/nuan',
      qian_ming: null,
      qian_ming_gong_kai: true,
      shi_zi_ji: true,
    })
    expect(Object.keys(项甲.ai_ren_she).sort()).toEqual(白名单键.slice().sort())
    expect(项乙.ai_ren_she).toEqual({
      lei_xing: 'ai',
      bian_hao: 'JSBBBBBBBBBBBBBBBB',
      wei_xin_ming: '澈澈',
      tou_xiang: null,
      qian_ming: null,
      qian_ming_gong_kai: true,
      shi_zi_ji: true,
    })
    expect(项甲.ai_ren_she).not.toHaveProperty('ren_she')
    const 串甲 = JSON.stringify(项甲)
    for (const 敏感 of ['mbti', 'ENFP', 'xing_bie', 'shi_fou_zha_xing', '"ren_she"', '性格', '温柔', '普通背景', '言语风格', '轻快', '爱好', '看书', '外貌', '长发', '家庭背景', '普通家庭', '情感经历']) {
      expect(串甲, 敏感).not.toContain(敏感)
    }
    expect(项乙.ai_ren_she).not.toHaveProperty('ren_she')
    const 串乙 = JSON.stringify(项乙)
    for (const 敏感 of ['mbti', 'INTJ', 'xing_bie', 'shi_fou_zha_xing', '"ren_she"', '用户补充描述', '冷静', '篮球', '短发']) {
      expect(串乙, 敏感).not.toContain(敏感)
    }
  })

  it('允许任何人加入的群邀请AI直接进群，AI上限5个', async () => {
    const qunId = await 建群(甲, [乙], [])
    库.群.find((g) => g.ID === qunId)!.加群方式 = 'yunXuRenHe'
    const 响应 = await request(建应用(甲)).post(`/api/群聊/${qunId}/成员`).send({ jiaoSeIds: [角色甲] })
    expect(响应.body.shu_ju.zhi_jie_jia_ru).toContain(角色甲)
    expect(在群角色(qunId, 角色甲)).toBeTruthy()
    for (let i = 0; i < 5; i += 1) {
      库.群成员.push({
        ID: 新ID(),
        群ID: qunId,
        成员类型: '角色',
        角色ID: `dddddddd-dddd-4ddd-8ddd-${String(i).padStart(12, '0')}`,
        角色归属用户ID: 甲,
        角色: '成员',
        群昵称: '',
        加入方式: '邀请',
        邀请人ID: 甲,
        禁言至: null,
        最后已读序号: 0,
        置顶: false,
        免打扰: false,
        状态: '在群',
        加入时间: new Date().toISOString(),
        离开时间: null,
      })
    }
    const 超 = await request(建应用(甲)).post(`/api/群聊/${qunId}/成员`).send({ jiaoSeIds: [角色乙] })
    expect(超.body.shu_ju.shi_bai[0].yuan_yin).toBeTruthy()
  })
})

describe('群消息发送、撤回与分页', () => {
  it('发送文本消息落库并推送群消息新，@我写入通知', async () => {
    const qunId = await 建群()
    const 响应 = await 发消息(qunId, 甲, '大家好', { tiJiYongHuIds: [乙] })
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.xiao_xi.nei_rong).toBe('大家好')
    expect(响应.body.shu_ju.xiao_xi.fa_song_zhe_ming).toBe('甲甲')
    expect(io桩.to).toHaveBeenCalledWith(乙)
    expect(io桩.emit).toHaveBeenCalledWith('群消息新', expect.objectContaining({ nei_rong: '大家好' }))
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunTiJi')).toBe(true)
  })

  it('消息出参用公开编号展示发送者与提及，提交公开编号可解析为内部ID落库', async () => {
    const qunId = await 建群(甲, [乙], [角色甲])
    const 响应 = await 发消息(qunId, 甲, '公开编号提及', {
      tiJiYongHuIds: ['YHBBBBBBBBBBBBBBBB'],
      tiJiJiaoSeIds: ['JSAAAAAAAAAAAAAAAA'],
    })
    expect(响应.status).toBe(200)
    const 出参 = 响应.body.shu_ju.xiao_xi
    expect(出参.fa_song_zhe_bian_hao).toBe('YHAAAAAAAAAAAAAAAA')
    expect(出参.ti_ji_yong_hu_ids).toEqual(['YHBBBBBBBBBBBBBBBB'])
    expect(出参.ti_ji_jiao_se_ids).toEqual(['JSAAAAAAAAAAAAAAAA'])
    expect(JSON.stringify(出参.ti_ji_yong_hu_ids)).not.toContain(乙)
    expect(JSON.stringify(出参.ti_ji_jiao_se_ids)).not.toContain(角色甲)
    const 落库 = 库.群消息.find((m) => m.内容 === '公开编号提及')
    expect(落库?.提及用户IDs).toEqual([乙])
    expect(落库?.提及角色IDs).toEqual([角色甲])
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunTiJi')).toBe(true)

    const 列表 = await request(建应用(乙)).get('/api/群聊/' + qunId + '/消息')
    expect(列表.status).toBe(200)
    const 列表项 = 列表.body.shu_ju.lie_biao.find((x: Hang) => x.id === 出参.id)
    expect(列表项.fa_song_zhe_bian_hao).toBe('YHAAAAAAAAAAAAAAAA')
    expect(列表项.ti_ji_yong_hu_ids).toEqual(['YHBBBBBBBBBBBBBBBB'])
    expect(列表项.ti_ji_jiao_se_ids).toEqual(['JSAAAAAAAAAAAAAAAA'])
  })
  it('禁言成员与全员禁言不能发言，管理员不受全员禁言限制', async () => {
    const qunId = await 建群()
    const 乙成员 = 在群成员(qunId, 乙)!
    乙成员.禁言至 = new Date(Date.now() + 60000).toISOString()
    const 禁 = await 发消息(qunId, 乙, '在吗')
    expect(禁.status).toBe(403)
    乙成员.禁言至 = null
    库.群.find((g) => g.ID === qunId)!.全员禁言 = true
    const 全禁 = await 发消息(qunId, 乙, '在吗')
    expect(全禁.status).toBe(403)
    const 群主 = await 发消息(qunId, 甲, '我说可以')
    expect(群主.status).toBe(200)
  })

  it('@全体仅群主和管理员，且每日限频10次', async () => {
    const qunId = await 建群()
    const 普通 = await 发消息(qunId, 乙, '全体注意', { tiJiQuanTi: true })
    expect(普通.status).toBe(403)
    redis桩.incr.mockClear()
    const 群主 = await 发消息(qunId, 甲, '全体注意', { tiJiQuanTi: true })
    expect(群主.status).toBe(200)
    expect(redis桩.incr).toHaveBeenCalledWith(expect.stringContaining('qun:at_all:'))
    redis桩.get.mockImplementation(async (jian: string) => (String(jian).startsWith('qun:at_all:') ? '10' : null))
    const 超限 = await 发消息(qunId, 甲, '全体注意', { tiJiQuanTi: true })
    expect(超限.status).toBe(403)
  })

  it('@全体审核失败不消耗每日次数', async () => {
    const qunId = await 建群()
    redis桩.incr.mockClear()
    审核桩.shenHeNeiRongAnQuan.mockImplementation(async () => ({ wei_gui: true, lei_xing: 'se_qing', li_you: '色情' }))
    const 响应 = await 发消息(qunId, 甲, '违规全体', { tiJiQuanTi: true })
    expect(响应.status).toBe(403)
    expect(redis桩.incr).not.toHaveBeenCalled()
  })

  it('本人2分钟内可撤回，超时不可撤回；管理员可撤回他人消息并写系统消息', async () => {
    const qunId = await 建群()
    const 发 = await 发消息(qunId, 乙, '说错话了')
    const xiaoXiId = 发.body.shu_ju.xiao_xi.id
    const 本人 = await request(建应用(乙)).put(`/api/群聊/${qunId}/消息/${xiaoXiId}/撤回`).send({})
    expect(本人.status).toBe(200)
    expect(库.群消息.find((m) => m.ID === xiaoXiId)?.撤回).toBe(true)
    const 重编 = await request(建应用(乙)).get(`/api/群聊/${qunId}/消息/${xiaoXiId}/重编原文`)
    expect(重编.body.shu_ju.yuan_wen).toBe('说错话了')

    const 发2 = await 发消息(qunId, 乙, '又错了')
    const id2 = 发2.body.shu_ju.xiao_xi.id
    库.群消息.find((m) => m.ID === id2)!.创建时间 = new Date(Date.now() - 3 * 60 * 1000).toISOString()
    const 超时 = await request(建应用(乙)).put(`/api/群聊/${qunId}/消息/${id2}/撤回`).send({})
    expect(超时.status).toBe(400)
    const 管撤 = await request(建应用(甲)).put(`/api/群聊/${qunId}/消息/${id2}/撤回`).send({})
    expect(管撤.status).toBe(200)
    expect(库.群消息.some((m) => m.群ID === qunId && m.发送者类型 === '系统' && m.内容.includes('管理员撤回了'))).toBe(true)
    const 普通撤 = await request(建应用(乙)).put(`/api/群聊/${qunId}/消息/${id2}/撤回`).send({})
    expect(普通撤.status).toBe(200)
  })

  it('管理员撤回他人消息在历史查询中标记为管理员撤回，本人撤回标记为本人', async () => {
    const qunId = await 建群()
    const 发 = await 发消息(qunId, 乙, '管理员要撤回这条')
    const xiaoXiId = 发.body.shu_ju.xiao_xi.id
    const 管撤 = await request(建应用(甲)).put(`/api/群聊/${qunId}/消息/${xiaoXiId}/撤回`).send({})
    expect(管撤.status).toBe(200)
    const 乙历史 = await request(建应用(乙)).get(`/api/群聊/${qunId}/消息`)
    const 乙项 = 乙历史.body.shu_ju.lie_biao.find((x: Hang) => x.id === xiaoXiId)
    expect(乙项.yi_che_hui).toBe(true)
    expect(乙项.che_hui_zhe_lei_xing).toBe('guanliyuan')
    const 甲历史 = await request(建应用(甲)).get(`/api/群聊/${qunId}/消息`)
    expect(甲历史.body.shu_ju.lie_biao.find((x: Hang) => x.id === xiaoXiId).che_hui_zhe_lei_xing).toBe('guanliyuan')

    const 发2 = await 发消息(qunId, 乙, '本人撤回这条')
    const id2 = 发2.body.shu_ju.xiao_xi.id
    await request(建应用(乙)).put(`/api/群聊/${qunId}/消息/${id2}/撤回`).send({})
    const 乙历史2 = await request(建应用(乙)).get(`/api/群聊/${qunId}/消息`)
    expect(乙历史2.body.shu_ju.lie_biao.find((x: Hang) => x.id === id2).che_hui_zhe_lei_xing).toBe('benren')
  })

  it('群消息历史与实时出参带群昵称与发送者群角色', async () => {
    const qunId = await 建群()
    const 乙成员 = 在群成员(qunId, 乙)!
    乙成员.群昵称 = '小乙同学'
    const 乙发 = await 发消息(qunId, 乙, '带群昵称的消息')
    expect(乙发.body.shu_ju.xiao_xi.qun_ni_cheng).toBe('小乙同学')
    expect(乙发.body.shu_ju.xiao_xi.fa_song_zhe_ming).toBe('小乙同学')
    expect(乙发.body.shu_ju.xiao_xi.fa_song_zhe_jiao_se).toBe('成员')
    const 甲发 = await 发消息(qunId, 甲, '群主发言')
    expect(甲发.body.shu_ju.xiao_xi.fa_song_zhe_jiao_se).toBe('群主')
    const 历史 = await request(建应用(甲)).get(`/api/群聊/${qunId}/消息`)
    const 乙项 = 历史.body.shu_ju.lie_biao.find((x: Hang) => x.id === 乙发.body.shu_ju.xiao_xi.id)
    expect(乙项.qun_ni_cheng).toBe('小乙同学')
    expect(乙项.fa_song_zhe_ming).toBe('小乙同学')
    expect(乙项.fa_song_zhe_jiao_se).toBe('成员')
    const 甲项 = 历史.body.shu_ju.lie_biao.find((x: Hang) => x.id === 甲发.body.shu_ju.xiao_xi.id)
    expect(甲项.fa_song_zhe_jiao_se).toBe('群主')
  })

  it('消息分页：默认返回最近消息，before 取更早，after 取更新', async () => {
    const qunId = await 建群()
    for (let i = 1; i <= 5; i += 1) await 发消息(qunId, 甲, `第${i}条`)
    const 默认 = await request(建应用(乙)).get(`/api/群聊/${qunId}/消息`).query({ limit: 2 })
    expect(默认.body.shu_ju.lie_biao.map((x: Hang) => x.nei_rong)).toEqual(['第4条', '第5条'])
    expect(默认.body.shu_ju.hai_you_geng_duo).toBe(true)
    const 更早 = await request(建应用(乙)).get(`/api/群聊/${qunId}/消息`).query({ before: 5, limit: 2 })
    expect(更早.body.shu_ju.lie_biao.map((x: Hang) => x.nei_rong)).toEqual(['第2条', '第3条'])
    const 更新 = await request(建应用(乙)).get(`/api/群聊/${qunId}/消息`).query({ after: 4, limit: 10 })
    expect(更新.body.shu_ju.lie_biao.map((x: Hang) => x.nei_rong)).toEqual(['第4条', '第5条'])
  })

  it('内容审核不通过拒绝发送', async () => {
    const qunId = await 建群()
    审核桩.shenHeNeiRongAnQuan.mockImplementation(async () => ({ wei_gui: true, lei_xing: 'se_qing', li_you: '色情' }))
    const 响应 = await 发消息(qunId, 甲, '违规内容')
    expect(响应.status).toBe(403)
    expect(库.群消息.some((m) => m.群ID === qunId && m.发送者类型 === '用户')).toBe(false)
  })
})

describe('群公告', () => {
  it('发布公告：置顶唯一、发送给新成员唯一、通知全员、系统消息', async () => {
    const qunId = await 建群()
    const 一 = await request(建应用(甲))
      .post(`/api/群聊/${qunId}/公告`)
      .send({ neiRong: '第一条公告', zhiDing: true, xuYaoQueRen: true, faSongGeiXinChengYuan: true })
    expect(一.status).toBe(200)
    const 二 = await request(建应用(甲))
      .post(`/api/群聊/${qunId}/公告`)
      .send({ neiRong: '第二条公告', zhiDing: true, faSongGeiXinChengYuan: true })
    expect(二.status).toBe(200)
    const 公告 = 库.群公告.filter((g) => g.群ID === qunId)
    expect(公告.filter((g) => g.置顶 === true).length).toBe(1)
    expect(公告.filter((g) => g.发送给新成员 === true).length).toBe(1)
    expect(公告.find((g) => g.置顶 === true)?.内容).toBe('第二条公告')
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunGongGao')).toBe(true)
    expect(库.群消息.some((m) => m.群ID === qunId && m.发送者类型 === '系统' && m.内容.includes('群公告'))).toBe(true)
  })

  it('普通成员不能发公告，成员可确认收到并统计人数', async () => {
    const qunId = await 建群()
    const 无权限 = await request(建应用(乙)).post(`/api/群聊/${qunId}/公告`).send({ neiRong: '我也发' })
    expect(无权限.status).toBe(403)
    const 发 = await request(建应用(甲)).post(`/api/群聊/${qunId}/公告`).send({ neiRong: '请确认', xuYaoQueRen: true })
    const gongGaoId = 发.body.shu_ju.gong_gao.id
    const 确认 = await request(建应用(乙)).post(`/api/群聊/${qunId}/公告/${gongGaoId}/确认`).send({})
    expect(确认.body.shu_ju.que_ren_shu).toBe(1)
    const 列表 = await request(建应用(乙)).get(`/api/群聊/${qunId}/公告`)
    expect(列表.body.shu_ju.lie_biao[0].wo_yi_que_ren).toBe(true)
  })

  it('编辑与删除公告', async () => {
    const qunId = await 建群()
    const 发 = await request(建应用(甲)).post(`/api/群聊/${qunId}/公告`).send({ neiRong: '旧内容' })
    const gongGaoId = 发.body.shu_ju.gong_gao.id
    const 编 = await request(建应用(甲)).put(`/api/群聊/${qunId}/公告/${gongGaoId}`).send({ neiRong: '新内容', zhiDing: true })
    expect(编.status).toBe(200)
    expect(库.群公告.find((g) => g.ID === gongGaoId)?.内容).toBe('新内容')
    const 删 = await request(建应用(甲)).delete(`/api/群聊/${qunId}/公告/${gongGaoId}`)
    expect(删.status).toBe(200)
    expect(库.群公告.find((g) => g.ID === gongGaoId)?.删除时间).toBeTruthy()
  })
})

describe('群管理与资料', () => {
  it('群主任免管理员，普通成员无权限', async () => {
    const qunId = await 建群()
    const 乙成员 = 在群成员(qunId, 乙)!
    const 非群主 = await request(建应用(乙)).put(`/api/群聊/${qunId}/成员/${乙成员.ID}/角色`).send({ jiaoSe: '管理员' })
    expect(非群主.status).toBe(403)
    const 设 = await request(建应用(甲)).put(`/api/群聊/${qunId}/成员/${乙成员.ID}/角色`).send({ jiaoSe: '管理员' })
    expect(设.status).toBe(200)
    expect(在群成员(qunId, 乙)?.角色).toBe('管理员')
    expect(库.群消息.some((m) => m.内容.includes('管理员'))).toBe(true)
  })

  it('禁言成员与解除禁言，不能禁言管理员', async () => {
    const qunId = await 建群()
    const 乙成员 = 在群成员(qunId, 乙)!
    const 禁 = await request(建应用(甲)).put(`/api/群聊/${qunId}/成员/${乙成员.ID}/禁言`).send({ miao: 600 })
    expect(禁.status).toBe(200)
    expect(乙成员.禁言至).toBeTruthy()
    const 解 = await request(建应用(甲)).put(`/api/群聊/${qunId}/成员/${乙成员.ID}/禁言`).send({ miao: 0 })
    expect(解.status).toBe(200)
    expect(乙成员.禁言至).toBeNull()
    乙成员.角色 = '管理员'
    const 管 = await request(建应用(甲)).put(`/api/群聊/${qunId}/成员/${乙成员.ID}/禁言`).send({ miao: 600 })
    expect(管.status).toBe(400)
  })

  it('移出成员可勾选加入群黑名单，被移出者收到通知', async () => {
    const qunId = await 建群()
    const 乙成员 = 在群成员(qunId, 乙)!
    const 移 = await request(建应用(甲)).delete(`/api/群聊/${qunId}/成员/${乙成员.ID}`).send({ jiaRuHeiMingDan: true })
    expect(移.status).toBe(200)
    expect(在群成员(qunId, 乙)).toBeFalsy()
    expect(库.群黑名单.some((h) => h.群ID === qunId && h.用户ID === 乙)).toBe(true)
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunBeiYiChu')).toBe(true)
    const 黑名单 = await request(建应用(甲)).get(`/api/群聊/${qunId}/黑名单`)
    expect(黑名单.body.shu_ju.lie_biao.length).toBe(1)
    const 移黑 = await request(建应用(甲)).delete(`/api/群聊/${qunId}/黑名单/${乙}`)
    expect(移黑.status).toBe(200)
    expect(库.群黑名单.length).toBe(0)
  })

  it('群昵称：自己可改，禁止开关开启后普通成员不可改', async () => {
    const qunId = await 建群()
    const 改 = await request(建应用(乙)).put(`/api/群聊/${qunId}/群昵称`).send({ niCheng: '小乙' })
    expect(改.status).toBe(200)
    expect(在群成员(qunId, 乙)?.群昵称).toBe('小乙')
    await request(建应用(甲)).put(`/api/群聊/${qunId}`).send({ jinZhiGaiQunNiCheng: true })
    const 禁 = await request(建应用(乙)).put(`/api/群聊/${qunId}/群昵称`).send({ niCheng: '再改' })
    expect(禁.status).toBe(403)
    const 群主 = await request(建应用(甲)).put(`/api/群聊/${qunId}/群昵称`).send({ niCheng: '群主昵称' })
    expect(群主.status).toBe(200)
  })

  it('我的群设置：置顶、免打扰、通知三态', async () => {
    const qunId = await 建群()
    const 设 = await request(建应用(乙))
      .put(`/api/群聊/${qunId}/成员/我`)
      .send({ zhiDing: true, mianDaRao: true, tongZhiSanTai: 'qiangZhiGuan' })
    expect(设.status).toBe(200)
    const 成员 = 在群成员(qunId, 乙)!
    expect(成员.置顶).toBe(true)
    expect(成员.免打扰).toBe(true)
    expect(库.通知偏好.some((x) => x.用户ID === 乙 && x.对象类型 === 'qun' && x.对象ID === qunId && x.状态 === 'qiangZhiGuan')).toBe(true)
    const 详情 = await request(建应用(乙)).get(`/api/群聊/${qunId}`)
    expect(详情.body.shu_ju.qun.wo.tong_zhi_san_tai).toBe('qiangZhiGuan')
  })

  it('群主不能直接退群，成员退群只通知群主和管理员', async () => {
    const qunId = await 建群()
    const 群主退 = await request(建应用(甲)).post(`/api/群聊/${qunId}/退出`).send({})
    expect(群主退.status).toBe(403)
    const 退 = await request(建应用(乙)).post(`/api/群聊/${qunId}/退出`).send({})
    expect(退.status).toBe(200)
    expect(在群成员(qunId, 乙)).toBeFalsy()
    expect(库.通知.some((n) => n.接收者ID === 甲 && n.类型 === 'qunTuiQun')).toBe(true)
  })

  it('转让群主只能给群内真人成员，解散群聊通知全员', async () => {
    const qunId = await 建群()
    const 非群主 = await request(建应用(乙)).post(`/api/群聊/${qunId}/转让`).send({ muBiaoYongHuId: 乙 })
    expect(非群主.status).toBe(403)
    const 给AI = await request(建应用(甲)).post(`/api/群聊/${qunId}/转让`).send({ muBiaoYongHuId: 角色甲 })
    expect(给AI.status).toBe(400)
    const 转 = await request(建应用(甲)).post(`/api/群聊/${qunId}/转让`).send({ muBiaoYongHuId: 乙 })
    expect(转.status).toBe(200)
    expect(库.群.find((g) => g.ID === qunId)?.群主ID).toBe(乙)
    expect(在群成员(qunId, 乙)?.角色).toBe('群主')
    expect(在群成员(qunId, 甲)?.角色).toBe('成员')
    const 解 = await request(建应用(乙)).delete(`/api/群聊/${qunId}`)
    expect(解.status).toBe(200)
    expect(库.群.find((g) => g.ID === qunId)?.解散时间).toBeTruthy()
    expect(库.通知.some((n) => n.接收者ID === 甲 && n.标题.includes('解散'))).toBe(true)
  })

  it('转让群主支持用户公开编号；非法或本人编号仍拒绝', async () => {
    const qunId = await 建群(甲, [乙], [])
    const 非法 = await request(建应用(甲)).post('/api/群聊/' + qunId + '/转让').send({ muBiaoYongHuId: 'YHFFFFFFFFFFFFFFFF' })
    expect(非法.status).toBe(400)
    const 本人 = await request(建应用(甲)).post('/api/群聊/' + qunId + '/转让').send({ muBiaoYongHuId: 'YHAAAAAAAAAAAAAAAA' })
    expect(本人.status).toBe(400)
    const 按编号 = await request(建应用(甲)).post('/api/群聊/' + qunId + '/转让').send({ muBiaoYongHuId: 'YHBBBBBBBBBBBBBBBB' })
    expect(按编号.status).toBe(200)
    expect(库.群.find((g) => g.ID === qunId)?.群主ID).toBe(乙)
    expect(在群成员(qunId, 乙)?.角色).toBe('群主')
    expect(在群成员(qunId, 甲)?.角色).toBe('成员')
  })

  it('全员禁言开关与群资料更新', async () => {
    const qunId = await 建群()
    const 开 = await request(建应用(甲)).put(`/api/群聊/${qunId}/禁言/全员`).send({ kai: true })
    expect(开.status).toBe(200)
    expect(库.群.find((g) => g.ID === qunId)?.全员禁言).toBe(true)
    const 改 = await request(建应用(甲)).put(`/api/群聊/${qunId}`).send({
      mingCheng: '新群名',
      jianJie: '新简介',
      jiaQunFangShi: 'wenTiYanZheng',
      yanZhengWenTi: '问题',
      yanZhengDaAn: '答案',
      yunXuChengYuanYaoQing: false,
      keBeiSouSuo: false,
    })
    expect(改.status).toBe(200)
    const 群 = 库.群.find((g) => g.ID === qunId)!
    expect(群.名称).toBe('新群名')
    expect(群.加群方式).toBe('wenTiYanZheng')
    expect(群.允许成员邀请).toBe(false)
    expect(群.可被搜索).toBe(false)
    const 缺答案 = await request(建应用(甲)).put(`/api/群聊/${qunId}`).send({ jiaQunFangShi: 'wenTiYanZheng', yanZhengWenTi: '', yanZhengDaAn: '' })
    expect(缺答案.status).toBe(400)
  })

  it('群列表返回未读与提醒数，标记已读后清零', async () => {
    const qunId = await 建群()
    await 发消息(qunId, 甲, '普通消息')
    await 发消息(qunId, 甲, '叫你', { tiJiYongHuIds: [乙] })
    const 列表 = await request(建应用(乙)).get('/api/群聊/列表')
    expect(列表.status).toBe(200)
    const 项 = 列表.body.shu_ju.lie_biao[0]
    expect(项.id).toBe(qunId)
    expect(项.wei_du_shu).toBe(2)
    expect(项.ti_ji_shu).toBe(1)
    expect(项.tou_xiang_qian_si.length).toBeGreaterThan(0)
    const 最大序号 = Math.max(...库.群消息.filter((m) => m.群ID === qunId).map((m) => m.序号))
    const 已读 = await request(建应用(乙)).put(`/api/群聊/${qunId}/已读`).send({ xuHao: 最大序号 })
    expect(已读.status).toBe(200)
    const 列表2 = await request(建应用(乙)).get('/api/群聊/列表')
    expect(列表2.body.shu_ju.lie_biao[0].wei_du_shu).toBe(0)
    expect(列表2.body.shu_ju.lie_biao[0].ti_ji_shu).toBe(0)
  })

  it('全部已读一次清空所有群未读并返回非免打扰未读合计', async () => {
    const 群一 = await 建群(甲, [乙], [])
    const 群二 = await 建群(甲, [乙], [])
    await 发消息(群一, 甲, '群一消息一')
    await 发消息(群一, 甲, '群一消息二')
    await 发消息(群二, 甲, '群二消息')
    const 成员二 = 在群成员(群二, 乙)
    expect(成员二).toBeDefined()
    成员二!.免打扰 = true
    const 全部已读 = await request(建应用(乙)).put('/api/群聊/全部已读')
    expect(全部已读.status).toBe(200)
    expect(全部已读.body.shu_ju.yi_du_shu).toBe(2)
    const 列表 = await request(建应用(乙)).get('/api/群聊/列表')
    expect(列表.status).toBe(200)
    for (const 项 of 列表.body.shu_ju.lie_biao) {
      expect(项.wei_du_shu).toBe(0)
      expect(项.ti_ji_shu).toBe(0)
    }
    expect(Number(在群成员(群一, 乙)!.最后已读序号)).toBeGreaterThan(0)
    expect(Number(在群成员(群二, 乙)!.最后已读序号)).toBeGreaterThan(0)
  })

  it('全部已读不计入已解散群的未读，也不推进解散群成员的最后已读序号', async () => {
    const 群一 = await 建群(甲, [乙], [])
    const 解散群 = await 建群(甲, [乙], [])
    await 发消息(群一, 甲, '群一消息')
    await 发消息(解散群, 甲, '解散群消息')
    const 解散响应 = await request(建应用(甲)).delete(`/api/群聊/${解散群}`).send({})
    expect(解散响应.status).toBe(200)
    const 解散前已读 = Number(在群成员(解散群, 乙)!.最后已读序号 ?? 0)
    const 全部已读 = await request(建应用(乙)).put('/api/群聊/全部已读')
    expect(全部已读.status).toBe(200)
    expect(全部已读.body.shu_ju.yi_du_shu).toBe(1)
    expect(Number(在群成员(群一, 乙)!.最后已读序号)).toBeGreaterThan(0)
    expect(Number(在群成员(解散群, 乙)!.最后已读序号 ?? 0)).toBe(解散前已读)
  })
})

describe('群AI成员', () => {
  it('仅@回复：未@且未开主动发言不触发，@后调用模型并落库回复', async () => {
    const qunId = await 建群(甲, [乙], [角色甲])
    await 发消息(qunId, 乙, '今天天气不错')
    await new Promise((r) => setTimeout(r, 30))
    expect(模型桩.按配置调用).not.toHaveBeenCalled()
    const 响应 = await 发消息(qunId, 乙, '@暖暖 你怎么看', { tiJiJiaoSeIds: [角色甲] })
    expect(响应.status).toBe(200)
    await vi.waitFor(() => {
      expect(库.群消息.some((m) => m.群ID === qunId && m.发送者类型 === '角色' && m.发送者角色ID === 角色甲)).toBe(true)
    })
    expect(模型桩.按配置调用).toHaveBeenCalledTimes(1)
    const 调用参数 = 模型桩.按配置调用.mock.calls[0] as unknown[]
    expect(调用参数[0]).toBe('XieShou')
    const 消息数组 = 调用参数[1] as Array<{ jiaoSe: string; neiRong: string }>
    expect(消息数组[0].neiRong).toContain('测试群')
    expect(消息数组[0].neiRong).not.toContain('好感度')
    expect(io桩.emit).toHaveBeenCalledWith('群AI状态', expect.objectContaining({ qun_id: qunId, jiao_se_id: 'JSAAAAAAAAAAAAAAAA', zhuang_tai: 'zheng_zai_shu_ru' }))
    expect(io桩.emit).toHaveBeenCalledWith('群AI状态', expect.objectContaining({ qun_id: qunId, jiao_se_id: 'JSAAAAAAAAAAAAAAAA', zhuang_tai: 'kong_xian' }))
  })

  it('AI回复审核不通过时静默不落库', async () => {
    const qunId = await 建群(甲, [乙], [角色甲])
    审核桩.shenHeNeiRongAnQuan.mockImplementation(async (wen: string) => ({
      wei_gui: String(wen).includes('收到啦'),
      lei_xing: 'se_qing',
    }))
    await 发消息(qunId, 乙, '@暖暖 在吗', { tiJiJiaoSeIds: [角色甲] })
    await vi.waitFor(() => {
      expect(模型桩.按配置调用).toHaveBeenCalled()
    })
    await new Promise((r) => setTimeout(r, 30))
    expect(库.群消息.some((m) => m.群ID === qunId && m.发送者类型 === '角色')).toBe(false)
  })

  it('主动发言：群主开启后未@也会回复，受5分钟间隔与每日20条限频', async () => {
    const qunId = await 建群(甲, [乙], [角色甲])
    const 非群主 = await request(建应用(乙)).put(`/api/群聊/${qunId}/AI设置/${角色甲}`).send({ zhuDongFaYan: true })
    expect(非群主.status).toBe(403)
    const 设 = await request(建应用(甲)).put(`/api/群聊/${qunId}/AI设置/${角色甲}`).send({ zhuDongFaYan: true })
    expect(设.status).toBe(200)
    expect(库.群AI设置.find((x) => x.群ID === qunId && x.角色ID === 角色甲)?.主动发言).toBe(true)
    await 发消息(qunId, 乙, '随便聊聊')
    await vi.waitFor(() => {
      expect(模型桩.按配置调用).toHaveBeenCalledTimes(1)
    })
    redis桩.set.mockImplementation(async () => null)
    await 发消息(qunId, 乙, '再聊聊')
    await new Promise((r) => setTimeout(r, 30))
    expect(模型桩.按配置调用).toHaveBeenCalledTimes(1)
    redis桩.set.mockImplementation(async () => 'OK')
    redis桩.incr.mockImplementation(async () => 21)
    await 发消息(qunId, 乙, '还聊')
    await new Promise((r) => setTimeout(r, 30))
    expect(模型桩.按配置调用).toHaveBeenCalledTimes(1)
  })

  it('多个AI开启主动发言时轮询发言', async () => {
    const qunId = await 建群(甲, [乙], [角色甲, 角色乙])
    await request(建应用(甲)).put(`/api/群聊/${qunId}/AI设置/${角色甲}`).send({ zhuDongFaYan: true })
    await request(建应用(甲)).put(`/api/群聊/${qunId}/AI设置/${角色乙}`).send({ zhuDongFaYan: true })
    const 计数 = new Map<string, number>()
    redis桩.incr.mockImplementation(async (jian: string) => {
      const xin = (计数.get(String(jian)) ?? 0) + 1
      计数.set(String(jian), xin)
      return xin
    })
    await 发消息(qunId, 乙, '第一条')
    await vi.waitFor(() => {
      expect(库.群消息.some((m) => m.群ID === qunId && m.发送者类型 === '角色')).toBe(true)
    })
    await 发消息(qunId, 乙, '第二条')
    await vi.waitFor(() => {
      expect(库.群消息.filter((m) => m.群ID === qunId && m.发送者类型 === '角色').length).toBe(2)
    })
    const 角色们 = 库.群消息
      .filter((m) => m.群ID === qunId && m.发送者类型 === '角色')
      .map((m) => m.发送者角色ID)
    expect(角色们[0]).not.toBe(角色们[1])
  })

  it('每群每日AI调用上限100次', async () => {
    const qunId = await 建群(甲, [乙], [角色甲])
    库.群AI调用计数.push({ 群ID: qunId, 日期: 北京日期(), 调用次数: 100 })
    await 发消息(qunId, 乙, '@暖暖 在吗', { tiJiJiaoSeIds: [角色甲] })
    await new Promise((r) => setTimeout(r, 30))
    expect(模型桩.按配置调用).not.toHaveBeenCalled()
  })

  it('AI设置列表返回群内AI与主动发言状态，编号用公开稳定编号而非内部UUID', async () => {
    const qunId = await 建群(甲, [乙], [角色甲, 角色乙])
    const 列表 = await request(建应用(甲)).get(`/api/群聊/${qunId}/AI设置`)
    expect(列表.status).toBe(200)
    expect(列表.body.shu_ju.lie_biao.length).toBe(2)
    expect(列表.body.shu_ju.lie_biao[0].zhu_dong_fa_yan).toBe(false)
    expect(列表.body.shu_ju.lie_biao[0].jiao_se_id).toBe('JSAAAAAAAAAAAAAAAA')
    expect(列表.body.shu_ju.lie_biao[0].gui_shu_yong_hu_id).toBe(甲)
    const 按编号设 = await request(建应用(甲)).put(`/api/群聊/${qunId}/AI设置/JSAAAAAAAAAAAAAAAA`).send({ zhuDongFaYan: true })
    expect(按编号设.status).toBe(200)
    expect(库.群AI设置.find((x) => x.群ID === qunId && x.角色ID === 角色甲)?.主动发言).toBe(true)
    const 乙看 = await request(建应用(乙)).get(`/api/群聊/${qunId}/AI设置`)
    expect(乙看.status).toBe(200)
    expect(乙看.body.shu_ju.lie_biao[0].jiao_se_id).toBe('JSAAAAAAAAAAAAAAAA')
    expect(乙看.body.shu_ju.lie_biao[0]).not.toHaveProperty('gui_shu_yong_hu_id')
    expect(JSON.stringify(乙看.body.shu_ju.lie_biao[0])).not.toContain(角色甲)
    expect(JSON.stringify(乙看.body.shu_ju.lie_biao[0])).not.toContain(甲)
  })
})

describe('群通知三态', () => {
  it('强制关时@通知不落库，强制开时普通消息也进通知', async () => {
    const qunId = await 建群()
    库.通知偏好.push({ 用户ID: 乙, 对象类型: 'qun', 对象ID: qunId, 状态: 'qiangZhiGuan' })
    await 发消息(qunId, 甲, '@乙 看这里', { tiJiYongHuIds: [乙] })
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunTiJi')).toBe(false)

    库.通知偏好 = [{ 用户ID: 乙, 对象类型: 'qun', 对象ID: qunId, 状态: 'qiangZhiKai' }]
    await 发消息(qunId, 甲, '普通消息一条')
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunXiaoXi')).toBe(true)
  })

  it('默认跟随：普通消息不进通知，@我进通知', async () => {
    const qunId = await 建群()
    await 发消息(qunId, 甲, '普通消息')
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunXiaoXi')).toBe(false)
    await 发消息(qunId, 甲, '@乙 你好', { tiJiYongHuIds: [乙] })
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunTiJi')).toBe(true)
  })
})

describe('群详情与成员列表', () => {
  it('群详情返回成员数、公告、我的设置与我的AI', async () => {
    const qunId = await 建群(甲, [乙], [角色甲])
    const 响应 = await request(建应用(甲)).get(`/api/群聊/${qunId}`)
    expect(响应.status).toBe(200)
    const qun = 响应.body.shu_ju.qun
    expect(qun.cheng_yuan_shu).toBe(3)
    expect(qun.ai_shu).toBe(1)
    expect(qun.wo.shi_qun_zhu).toBe(true)
    expect(qun.wo_de_ai.length).toBe(1)
    expect(qun.wo_de_ai[0].jiao_se_id).toBe(角色甲)
    const 非成员 = await request(建应用(丙)).get(`/api/群聊/${qunId}`)
    expect(非成员.status).toBe(403)
  })

  it('群名与改群名走内容审核，违规拒绝', async () => {
    const 建 = await request(建应用(甲)).post('/api/群聊').send({ mingCheng: '违规群名', yongHuIds: [乙], jiaoSeIds: [] })
    expect(建.status).toBe(200)
    const qunId = 建.body.shu_ju.qun.id
    审核桩.shenHeNeiRongAnQuan.mockImplementation(async (wen: string) => ({
      wei_gui: String(wen).includes('违规'),
      lei_xing: 'se_qing',
      li_you: '违规',
    }))
    const 建违规 = await request(建应用(甲)).post('/api/群聊').send({ mingCheng: '违规群名', yongHuIds: [乙], jiaoSeIds: [] })
    expect(建违规.status).toBe(403)
    const 改违规 = await request(建应用(甲)).put(`/api/群聊/${qunId}`).send({ mingCheng: '违规新名' })
    expect(改违规.status).toBe(403)
    expect(库.群.find((g) => g.ID === qunId)?.名称).toBe('违规群名')
  })

  it('成员列表按群主、管理员、成员排序并带群昵称与禁言状态；他人只给公开字段，自己/自己的AI完整', async () => {
    const qunId = await 建群(甲, [乙], [角色甲])
    const 乙成员 = 在群成员(qunId, 乙)!
    乙成员.群昵称 = '小乙'
    乙成员.禁言至 = new Date(Date.now() + 60000).toISOString()
    const 响应 = await request(建应用(甲)).get(`/api/群聊/${qunId}/成员`)
    expect(响应.status).toBe(200)
    const 列表 = 响应.body.shu_ju.lie_biao
    expect(列表[0].jiao_se).toBe('群主')
    expect(列表[0].yong_hu_id).toBe(甲)
    const 乙项 = 列表.find((x: Hang) => x.ni_cheng === '乙乙')
    expect(乙项.qun_ni_cheng).toBe('小乙')
    expect(乙项.jin_yan_zhong).toBe(true)
    expect(乙项.bian_hao).toBe('YHBBBBBBBBBBBBBBBB')
    expect(乙项.cheng_yuan_lei_xing).toBe('用户')
    expect(乙项.tou_xiang).toBe('/api/媒体/yi')
    expect(乙项).not.toHaveProperty('yong_hu_id')
    expect(乙项).not.toHaveProperty('jiao_se_id')
    expect(乙项).not.toHaveProperty('mbti')
    expect(乙项).not.toHaveProperty('xing_bie')
    expect(乙项).not.toHaveProperty('shi_fou_zha_xing')
    expect(乙项).not.toHaveProperty('dui_ju_mo_shi')
    expect(JSON.stringify(乙项)).not.toContain(乙)
    const 甲项 = 列表.find((x: Hang) => x.cheng_yuan_lei_xing === '角色')
    expect(甲项.shi_wo_de_ai).toBe(true)
    expect(甲项.jiao_se_id).toBe(角色甲)
    expect(甲项.bian_hao).toBe('JSAAAAAAAAAAAAAAAA')
    expect(甲项.mbti).toBe('ENFP')
    expect(甲项.xing_bie).toBe('女')
    expect(甲项.shi_fou_zha_xing).toBe(false)
    expect(甲项.dui_ju_mo_shi).toBe('putong')
    expect(甲项.zhi_dong_fa_yan).toBe(false)

    const 乙视角 = await request(建应用(乙)).get(`/api/群聊/${qunId}/成员`)
    expect(乙视角.status).toBe(200)
    const 乙视角列表 = 乙视角.body.shu_ju.lie_biao
    const 他人AI = 乙视角列表.find((x: Hang) => x.cheng_yuan_lei_xing === '角色')
    expect(他人AI.shi_wo_de_ai).toBe(false)
    expect(他人AI.bian_hao).toBe('JSAAAAAAAAAAAAAAAA')
    expect(他人AI.ni_cheng).toBe('暖暖')
    expect(他人AI.tou_xiang).toBe('/api/媒体/nuan')
    expect(他人AI).not.toHaveProperty('jiao_se_id')
    expect(他人AI).not.toHaveProperty('jiao_se_gui_shu_yong_hu_id')
    expect(他人AI).not.toHaveProperty('mbti')
    expect(他人AI).not.toHaveProperty('xing_bie')
    expect(他人AI).not.toHaveProperty('shi_fou_zha_xing')
    expect(他人AI).not.toHaveProperty('dui_ju_mo_shi')
    const 他人AI串 = JSON.stringify(他人AI)
    expect(他人AI串).not.toContain(角色甲)
    expect(他人AI串).not.toContain(甲)
    const 甲项他人视角 = 乙视角列表.find((x: Hang) => x.ni_cheng === '甲甲')
    expect(甲项他人视角).not.toHaveProperty('yong_hu_id')
    expect(JSON.stringify(甲项他人视角)).not.toContain(甲)
    const 乙自己 = 乙视角列表.find((x: Hang) => x.ni_cheng === '乙乙')
    expect(乙自己.yong_hu_id).toBe(乙)
    expect(乙自己.bian_hao).toBe('YHBBBBBBBBBBBBBBBB')
  })

  it('角色公开编号缺失时群成员编号按角色 ID 确定性派生，与资料页规则一致', async () => {
    const { shengChengAiBianHao } = await import('../../services/公开编号')
    const qunId = await 建群(甲, [乙], [角色甲])
    库.角色.find((r) => r.ID === 角色甲)!.公开编号 = ''
    const 响应 = await request(建应用(乙)).get(`/api/群聊/${qunId}/成员`)
    expect(响应.status).toBe(200)
    const AI项 = 响应.body.shu_ju.lie_biao.find((x: Hang) => x.cheng_yuan_lei_xing === '角色')
    expect(AI项.bian_hao).toBe(shengChengAiBianHao(角色甲))
    expect(AI项.bian_hao).toMatch(/^JS[0-9A-F]{16}$/)
  })
})

describe('群管理通知类型与三态', () => {
  it('退群、转让、被移出、解散使用独立通知类型，且不受群强制关抑制', async () => {
    库.好友申请.push({ 申请者ID: 甲, 接收者ID: 丙, 状态: 'accepted' })
    const qunId = await 建群(甲, [乙, 丙], [])
    库.通知偏好.push({ 用户ID: 乙, 对象类型: 'qun', 对象ID: qunId, 状态: 'qiangZhiGuan' })
    const 退群 = await request(建应用(丙)).post(`/api/群聊/${qunId}/退出`).send({})
    expect(退群.status).toBe(200)
    expect(库.通知.some((n) => n.接收者ID === 甲 && n.类型 === 'qunTuiQun')).toBe(true)

    const 转让 = await request(建应用(甲)).post(`/api/群聊/${qunId}/转让`).send({ muBiaoYongHuId: 乙 })
    expect(转让.status).toBe(200)
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunZhuanRang')).toBe(true)

    const 甲成员 = 在群成员(qunId, 甲)!
    const 移出 = await request(建应用(乙)).delete(`/api/群聊/${qunId}/成员/${甲成员.ID}`).send({})
    expect(移出.status).toBe(200)
    expect(库.通知.some((n) => n.接收者ID === 甲 && n.类型 === 'qunBeiYiChu')).toBe(true)

    const 解散 = await request(建应用(乙)).delete(`/api/群聊/${qunId}`).send({})
    expect(解散.status).toBe(200)
    expect(库.通知.some((n) => n.接收者ID === 乙 && n.类型 === 'qunJieSan')).toBe(true)
    expect(库.通知.some((n) => n.类型 === 'qunYaoQing' && n.接收者ID === 甲)).toBe(false)
  })
})
