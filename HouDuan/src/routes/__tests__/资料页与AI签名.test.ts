import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const 我 = '11111111-1111-4111-8111-111111111111'
const 对方 = '22222222-2222-4222-8222-222222222222'
const 角色甲 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const 角色乙 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const 角色丙 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const 角色丁 = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'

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

interface 角色行 {
  ID: string
  用户ID: string
  名字: string
  头像: string | null
  性别: string
  年龄: number
  外貌: string
  性格: string
  背景故事: string
  爱好: string[]
  言语风格: string
  标签: string[]
  喜欢的类型: string
  家庭背景: string
  情感经历: string
  是否渣型: boolean
  预设类型: string
  IE类型: string
  热身类型: string
  MBTI: string
  微信昵称: string
  真实姓名: string
  世界信息: Record<string, unknown>
  随机性格: boolean
  公开编号: string
  删除时间: string | null
}

interface AI资料卡行 {
  签名: string | null
  签名公开: boolean
}

interface 假库状态 {
  用户: 用户行[]
  角色: 角色行[]
  AI资料卡: Map<string, AI资料卡行>
  好友申请: Array<{ 申请者ID: string; 接收者ID: string; 状态: string }>
  黑名单: Array<{ 用户ID: string; 被拉黑者ID: string }>
  社交设置: Map<string, { 可被搜索: boolean; 加好友方式: string; 验证问题: string; 验证答案: string }>
  公开设置: Map<string, { 公开账号: boolean; 公开手机号: boolean; 公开邮箱: boolean }>
  签名更新记录: Array<{ 用户ID: string; 签名: string | null }>
  签名白名单更新记录: Array<{ 用户ID: string; 签名可见性: string; 签名白名单: string[] }>
}

function 初始状态(): 假库状态 {
  return {
    用户: [
      { ID: 我, 手机号: '13800000001', 用户名: 'wo', 昵称: '我我', 头像: null, 签名: '我的签名', 签名可见性: 'gong_kai', 签名白名单: [], 公开编号: 'YHAAAAAAAAAAAAAAAA' },
      { ID: 对方, 手机号: '13900000002', 用户名: 'duifang', 昵称: '对方', 头像: null, 签名: '对方签名', 签名可见性: 'gong_kai', 签名白名单: [], 公开编号: 'YHBBBBBBBBBBBBBBBB' },
    ],
    角色: [
      {
        ID: 角色甲,
        用户ID: 我,
        名字: '林知夏',
        头像: '/api/媒体/甲头像',
        性别: 'nv',
        年龄: 24,
        外貌: '长发，笑起来有梨涡',
        性格: '安静温柔，慢热',
        背景故事: '来自杭州，在杭州做插画师',
        爱好: ['画画', '看展', '散步'],
        言语风格: '轻声细语，句尾常带语气词',
        标签: ['INFP', '调停者', '女生'],
        喜欢的类型: '真诚、有耐心的人',
        家庭背景: '父母都是老师，家庭和睦',
        情感经历: '谈过一段校园恋爱',
        是否渣型: false,
        预设类型: 'INFP',
        IE类型: 'I',
        热身类型: '慢热',
        MBTI: 'INFP',
        微信昵称: '知夏',
        真实姓名: '林知夏',
        世界信息: { cheng_shi: '杭州' },
        随机性格: false,
        公开编号: 'JSAAAAAAAAAAAAAAAA',
        删除时间: null,
      },
      {
        ID: 角色乙,
        用户ID: 对方,
        名字: '沈星回',
        头像: null,
        性别: 'nan',
        年龄: 27,
        外貌: '短发，戴细框眼镜',
        性格: '理性克制，话少',
        背景故事: '在深圳做产品经理',
        爱好: ['摄影', '跑步'],
        言语风格: '简短直接',
        标签: ['INTJ', '建筑师', '男生'],
        喜欢的类型: '独立有主见的人',
        家庭背景: '独生子，父母经商',
        情感经历: '没有正式谈过恋爱',
        是否渣型: false,
        预设类型: 'INTJ',
        IE类型: 'I',
        热身类型: '慢热',
        MBTI: 'INTJ',
        微信昵称: '星回',
        真实姓名: '沈星回',
        世界信息: {},
        随机性格: false,
        公开编号: 'JSBBBBBBBBBBBBBBBB',
        删除时间: null,
      },
      {
        ID: 角色丙,
        用户ID: 对方,
        名字: '顾晚',
        头像: null,
        性别: 'nv',
        年龄: 25,
        外貌: '齐肩短发',
        性格: '敏感细腻',
        背景故事: '在成都做编辑',
        爱好: ['写字', '听歌'],
        言语风格: '温柔缓慢',
        标签: ['INFJ', '提倡者', '女生'],
        喜欢的类型: '能听懂她的人',
        家庭背景: '和奶奶一起长大',
        情感经历: '暗恋过一个人很久',
        是否渣型: false,
        预设类型: 'INFJ',
        IE类型: 'I',
        热身类型: '慢热',
        MBTI: 'INFJ',
        微信昵称: '晚晚',
        真实姓名: '顾晚',
        世界信息: {},
        随机性格: false,
        公开编号: 'JSCCCCCCCCCCCCCCCC',
        删除时间: null,
      },
      {
        ID: 角色丁,
        用户ID: 对方,
        名字: '旧角色',
        头像: null,
        性别: 'nan',
        年龄: 26,
        外貌: '普通',
        性格: '开朗',
        背景故事: '旧数据',
        爱好: ['篮球'],
        言语风格: '活泼',
        标签: ['ENFP', '竞选者', '男生'],
        喜欢的类型: '有趣的人',
        家庭背景: '普通家庭',
        情感经历: '无',
        是否渣型: false,
        预设类型: 'ENFP',
        IE类型: 'E',
        热身类型: '快热',
        MBTI: 'ENFP',
        微信昵称: '旧旧',
        真实姓名: '旧角色',
        世界信息: {},
        随机性格: false,
        公开编号: 'JSDDDDDDDDDDDDDDDD',
        删除时间: null,
      },
    ],
    AI资料卡: new Map([
      [角色甲, { 签名: '把心事写进风里。', 签名公开: true }],
      [角色乙, { 签名: '少说多做。', 签名公开: false }],
      [角色丙, { 签名: null, 签名公开: true }],
    ]),
    好友申请: [],
    黑名单: [],
    社交设置: new Map(),
    公开设置: new Map(),
    签名更新记录: [],
    签名白名单更新记录: [],
  }
}

let 库: 假库状态 = 初始状态()
let 当前用户 = 我

function 规整(sql: unknown): string {
  return String(sql).replace(/\s+/g, ' ').trim()
}

function 找用户(id: string): 用户行 | undefined {
  return 库.用户.find((u) => u.ID === id)
}

function 找角色(id: string): 角色行 | undefined {
  return 库.角色.find((r) => r.ID === id)
}

function 处理查询(yuanSql: unknown, canShu: unknown[] = []): { rows: Record<string, unknown>[]; rowCount: number } {
  const sql = 规整(yuanSql)
  const p = canShu

  if (sql.includes('SELECT "签名", "签名公开" FROM "AI资料卡" WHERE "角色ID" = $1')) {
    const 行 = 库.AI资料卡.get(String(p[0]))
    return { rows: 行 ? [{ 签名: 行.签名, 签名公开: 行.签名公开 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (sql.includes('INSERT INTO "AI资料卡"')) {
    const id = String(p[0])
    if (!库.AI资料卡.has(id)) {
      库.AI资料卡.set(id, { 签名: p[1] === null || p[1] === undefined ? null : String(p[1]), 签名公开: p[2] !== false })
    }
    return { rows: [], rowCount: 1 }
  }
  if (sql.includes('INSERT INTO "角色"')) {
    return { rows: [{ ID: 'j-test', 公开编号: 'JS0123456789ABCDEF' }], rowCount: 1 }
  }
  if (sql.includes('SELECT "ID", "用户ID", "名字", "头像", "性别", "年龄", "外貌", "性格", "爱好", "家庭背景", "情感经历", "言语风格", "MBTI", "预设类型", "标签", "公开编号", "微信昵称" FROM "角色" WHERE "ID" = $1 AND "删除时间" IS NULL')) {
    const 行 = 找角色(String(p[0]))
    if (!行 || 行.删除时间) return { rows: [], rowCount: 0 }
    return { rows: [{ ...行 }], rowCount: 1 }
  }
  if (sql.includes('SELECT "ID" FROM "角色" WHERE "公开编号" = $1')) {
    const 行 = 库.角色.find((r) => r.公开编号 === String(p[0]))
    return { rows: 行 ? [{ ID: 行.ID }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (sql.includes('SELECT "公开编号" FROM "角色" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 找角色(String(p[0]))
    return { rows: 行 ? [{ 公开编号: 行.公开编号 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (sql.includes('SELECT * FROM "角色" WHERE "ID" = $1 LIMIT 1')) {
    const 行 = 找角色(String(p[0]))
    return { rows: 行 ? [{ ...行 }] : [], rowCount: 行 ? 1 : 0 }
  }
  if (sql.includes('SELECT "ID", "用户名", "昵称", "头像", "公开编号" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ ID: u.ID, 用户名: u.用户名, 昵称: u.昵称, 头像: u.头像, 公开编号: u.公开编号 }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT "ID", "手机号", "用户名", "昵称", "头像", "签名", "签名可见性", "签名白名单", "公开编号" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ ...u }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT "签名", "签名可见性", "签名白名单" FROM "用户" WHERE "ID" = $1 LIMIT 1')) {
    const u = 找用户(String(p[0]))
    return { rows: u ? [{ 签名: u.签名, 签名可见性: u.签名可见性, 签名白名单: u.签名白名单 }] : [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT COUNT(*) AS shu FROM "用户" WHERE "ID" = ANY($1::uuid[])')) {
    const ids = Array.isArray(p[0]) ? (p[0] as string[]) : []
    const shu = 库.用户.filter((u) => ids.includes(u.ID)).length
    return { rows: [{ shu }], rowCount: 1 }
  }
  if (sql.includes('UPDATE "用户" SET "签名" = $1, "签名可见性" = $2, "签名白名单" = $3::uuid[]')) {
    const u = 找用户(String(p[3]))
    if (u) {
      u.签名 = p[0] === null || p[0] === undefined ? null : String(p[0])
      u.签名可见性 = String(p[1])
      u.签名白名单 = Array.isArray(p[2]) ? (p[2] as string[]) : []
      库.签名更新记录.push({ 用户ID: u.ID, 签名: u.签名 })
      库.签名白名单更新记录.push({ 用户ID: u.ID, 签名可见性: u.签名可见性, 签名白名单: u.签名白名单 })
    }
    return { rows: [], rowCount: u ? 1 : 0 }
  }
  if (sql.includes('SELECT 1 FROM "好友申请" WHERE "状态" = \'accepted\'')) {
    const 命中 = 库.好友申请.some(
      (a) => a.状态 === 'accepted' && ((a.申请者ID === p[0] && a.接收者ID === p[1]) || (a.申请者ID === p[1] && a.接收者ID === p[0])),
    )
    return { rows: 命中 ? [{ '?column?': 1 }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (sql.includes('SELECT 1 FROM "黑名单" WHERE "用户ID" = $1 AND "被拉黑者ID" = $2')) {
    const 命中 = 库.黑名单.some((h) => h.用户ID === p[0] && h.被拉黑者ID === p[1])
    return { rows: 命中 ? [{ '?column?': 1 }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (sql.includes('SELECT 1 FROM "黑名单" WHERE ("用户ID" = $1 AND "被拉黑者ID" = $2) OR ("用户ID" = $2 AND "被拉黑者ID" = $1)')) {
    const 命中 = 库.黑名单.some(
      (h) => (h.用户ID === p[0] && h.被拉黑者ID === p[1]) || (h.用户ID === p[1] && h.被拉黑者ID === p[0]),
    )
    return { rows: 命中 ? [{ '?column?': 1 }] : [], rowCount: 命中 ? 1 : 0 }
  }
  if (sql.includes('SELECT "可被搜索", "加好友方式", "验证问题", "验证答案" FROM "社交隐私设置" WHERE "用户ID" = $1')) {
    const 设置 = 库.社交设置.get(String(p[0]))
    return { rows: 设置 ? [{ ...设置 }] : [], rowCount: 设置 ? 1 : 0 }
  }
  if (sql.includes('SELECT * FROM "用户设置" WHERE "用户ID" = $1')) {
    return { rows: [], rowCount: 0 }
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
  if (sql.includes('SELECT "ID" FROM "用户" WHERE "公开编号" = $1 LIMIT 1')) {
    const u = 库.用户.find((x) => x.公开编号 === String(p[0]))
    return { rows: u ? [{ ID: u.ID }] : [], rowCount: u ? 1 : 0 }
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
vi.mock('../../services/通知', () => ({
  chuangJianTongZhi: vi.fn(async () => undefined),
  chuangJianHaoYouShenQingTongZhi: vi.fn(async () => undefined),
}))
vi.mock('../../services/审计日志', () => 审计桩)
vi.mock('../../services/安全审核', () => ({ shenHeNeiRongAnQuan: vi.fn(async () => ({ wei_gui: false })) }))
vi.mock('../../services/消息', () => ({
  HaoYou被引用面向: '好友消息',
  gou块上下文: vi.fn(async () => undefined),
  好友块头像: vi.fn(async () => ''),
  qingLi消息块XieRu: vi.fn(async () => ({ cheng_gong: true })),
  校验被引用: vi.fn(async () => ({ cheng_gong: true })),
  映射块出参: vi.fn(() => ({})),
  取角色所有者: vi.fn(async () => ({
    yong_hu_id: 我,
    shi_fou_feng_cun: false,
    ke_ji_xu_liao_tian: true,
    jie_ju_zhuang_tai: '进行中',
    shi_fou_zha_xing: false,
    jie_guo_lei_xing_yuan: 'jinxing_zhong',
    jie_guo_wen_an: '',
    dang_an_id: null,
  })),
}))
vi.mock('../../services/消息内容块', () => ({ kuaiShenHeWenBen: () => '' }))
vi.mock('../../services/好友媒体', () => ({
  yanZhengHaoYouMeiTiGuiShu: vi.fn(async () => ({ he_fa: true })),
  shenHeHaoYouMeiTi: vi.fn(async () => ({ wei_gui: false })),
}))
vi.mock('../../services/开场白生成', () => ({ shengChengKaiChangBai: vi.fn(async () => null) }))
vi.mock('../../services/AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(async () => undefined),
  quXingWeiTeDian: () => '行为特点',
}))
vi.mock('../../middleware/管理员', () => ({
  anYongHuIdJuBeiNengLi: vi.fn(async () => false),
}))

import haoYouLuYou from '../好友'
import ziLiaoLuYou from '../资料'
import jiaoSeXiangQingLuYou from '../角色详情'
import {
  shengChengAiQianMing,
  shengChengJiaoSe,
  baoCunJiaoSe,
  anIdChaJiaoSeXiangQing,
} from '../../services/角色生成'
import {
  huoQuJiaoSeBianHao,
  shengChengAiBianHao,
  shiHeFaJiaoSeBianHao,
  guiYiHuaJiaoSeBiaoShi,
} from '../../services/公开编号'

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
  应用.use('/api/角色', jiaoSeXiangQingLuYou)
  return 应用
}

function 路径(ziLuYou: string): string {
  return encodeURI(`/api/${ziLuYou}`)
}

beforeEach(() => {
  库 = 初始状态()
  当前用户 = 我
  数据库桩.query.mockReset()
  数据库桩.connect.mockReset()
  审计桩.jiLuShenJiRiZhi.mockClear()
  数据库桩.query.mockImplementation(async (sql: unknown, canShu?: unknown[]) => 处理查询(sql, canShu))
  数据库桩.connect.mockImplementation(async () => ({
    query: async (sql: unknown, canShu?: unknown[]) => {
      const wen = 规整(sql)
      if (wen === 'BEGIN' || wen === 'COMMIT' || wen === 'ROLLBACK') return { rows: [], rowCount: 0 }
      return 数据库桩.query(sql, canShu)
    },
    release: () => undefined,
  }))
})

describe('AI 签名：创建角色时随画像生成（按人设决定有无/内容/是否隐藏）', () => {
  it('无签名人设（ISTJ/ESTJ/ISTP/INTJ）不生成签名', () => {
    for (const mbti of ['ISTJ', 'ESTJ', 'ISTP', 'INTJ'] as const) {
      const 结果 = shengChengAiQianMing({ mbti_lei_xing: mbti, ming_zi: '测试', wei_xin_ming: '测试', xing_ge: '性格' })
      expect(结果.qianMing, mbti).toBeNull()
      expect(结果.qianMingGongKai, mbti).toBe(true)
    }
  })

  it('隐藏人设（INFJ/INTP/ISFP/ENTJ）有签名但默认隐藏；公开人设默认公开', () => {
    for (const mbti of ['INFJ', 'INTP', 'ISFP', 'ENTJ'] as const) {
      const 结果 = shengChengAiQianMing({ mbti_lei_xing: mbti, ming_zi: '测试', wei_xin_ming: '测试', xing_ge: '性格' })
      expect(结果.qianMing, mbti).toBeTruthy()
      expect(结果.qianMingGongKai, mbti).toBe(false)
    }
    for (const mbti of ['ENFP', 'INFP', 'ESFP', 'ESFJ', 'ESTP', 'ENFJ', 'ENTP', 'ISFJ'] as const) {
      const 结果 = shengChengAiQianMing({ mbti_lei_xing: mbti, ming_zi: '测试', wei_xin_ming: '测试', xing_ge: '性格' })
      expect(结果.qianMing, mbti).toBeTruthy()
      expect(结果.qianMingGongKai, mbti).toBe(true)
    }
  })

  it('同一人设签名确定且内容随人设变化（含颜文字/句号等风格）', () => {
    const 甲 = shengChengAiQianMing({ mbti_lei_xing: 'ENFP', ming_zi: '林知夏', wei_xin_ming: '知夏', xing_ge: '活泼' })
    const 乙 = shengChengAiQianMing({ mbti_lei_xing: 'ENFP', ming_zi: '林知夏', wei_xin_ming: '知夏', xing_ge: '活泼' })
    expect(甲).toEqual(乙)
    const 候选集 = new Set<string>()
    for (const 名字 of ['林知夏', '苏晚', '陈一', '周周', '江月', '许星', '沈念', '顾北', '白露', '唐糖']) {
      const 结果 = shengChengAiQianMing({ mbti_lei_xing: 'ENFP', ming_zi: 名字, wei_xin_ming: 名字, xing_ge: '活泼' })
      if (结果.qianMing) 候选集.add(结果.qianMing)
    }
    expect(候选集.size).toBeGreaterThan(1)
    const 全部候选 = [...候选集]
    expect(全部候选.some((x) => /[。！？～✧✨]/.test(x))).toBe(true)
  })

  it('shengChengJiaoSe 生成的角色自带签名与公开开关，且与 MBTI 人设一致', () => {
    const 角色 = shengChengJiaoSe({
      yong_hu_id: 我,
      xing_bie: 'nv',
      mbti_lei_xing: 'INFJ',
      xin_mu_zhong_de_ta: { zhen_shi_ming: '顾晚', wei_xin_ming: '晚晚' },
    })
    expect(角色.qian_ming).toBeTruthy()
    expect(角色.qian_ming_gong_kai).toBe(false)
    const 无签名角色 = shengChengJiaoSe({
      yong_hu_id: 我,
      xing_bie: 'nan',
      mbti_lei_xing: 'INTJ',
      xin_mu_zhong_de_ta: { zhen_shi_ming: '沈星回', wei_xin_ming: '星回' },
    })
    expect(无签名角色.qian_ming).toBeNull()
    expect(无签名角色.qian_ming_gong_kai).toBe(true)
  })
})

describe('AI 编号：JS+16hex 仅由角色 ID 派生、优先入库公开编号、三处一致', () => {
  it('格式合法、确定性、只随角色 ID 变化，不随名字/MBTI/性格漂移', () => {
    const 编号 = shengChengAiBianHao(角色甲)
    expect(编号).toMatch(/^JS[0-9A-F]{16}$/)
    expect(shiHeFaJiaoSeBianHao(编号)).toBe(true)
    expect(shengChengAiBianHao(角色甲)).toBe(编号)
    expect(shengChengAiBianHao(角色乙)).not.toBe(编号)
    expect(编号).not.toBe('JSAAAAAAAAAAAAAAAA')
  })

  it('派生编号不入库：解析器查不到，好友搜索也搜不到', async () => {
    const 编号 = shengChengAiBianHao(角色甲)
    expect(await guiYiHuaJiaoSeBiaoShi(编号)).toBeNull()
    const 搜 = await request(建应用()).get(路径('好友/搜索')).query({ q: 编号 })
    expect(搜.status).toBe(200)
    expect(搜.body.shu_ju.lie_biao).toEqual([])
  })

  it('资料页与聊天/socket 编号一致：优先使用入库公开编号', async () => {
    const 资料 = await request(建应用()).get(路径(`资料/对象/${角色甲}`))
    expect(资料.status).toBe(200)
    expect(资料.body.shu_ju.bian_hao).toBe('JSAAAAAAAAAAAAAAAA')
    expect(await huoQuJiaoSeBianHao(角色甲)).toBe('JSAAAAAAAAAAAAAAAA')
  })

  it('入库公开编号缺失时资料页与聊天/socket 都按角色 ID 确定性派生', async () => {
    找角色(角色丙)!.公开编号 = ''
    const 预期 = shengChengAiBianHao(角色丙)
    const 资料 = await request(建应用()).get(路径(`资料/对象/${角色丙}`))
    expect(资料.status).toBe(200)
    expect(资料.body.shu_ju.bian_hao).toBe(预期)
    expect(await huoQuJiaoSeBianHao(角色丙)).toBe(预期)
  })
})

describe('保存角色写入 AI资料卡', () => {
  it('baoCunJiaoSe 同事务写入签名与公开开关，角色 INSERT 参数顺序不变', async () => {
    const 角色 = shengChengJiaoSe({
      yong_hu_id: 我,
      xing_bie: 'nv',
      mbti_lei_xing: 'ENFP',
      xin_mu_zhong_de_ta: { zhen_shi_ming: '林知夏', wei_xin_ming: '知夏' },
    })
    await baoCunJiaoSe(我, 角色, 'putong', undefined, { 玩家性别: 'nan' })
    const 角色插入 = 数据库桩.query.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO "角色"'))
    expect(角色插入).toBeDefined()
    expect((角色插入?.[1] as unknown[]).at(-1)).toBe('nan')
    const 资料插入 = 数据库桩.query.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO "AI资料卡"'))
    expect(资料插入).toBeDefined()
    expect(资料插入?.[1]?.[0]).toBe('j-test')
    expect(资料插入?.[1]?.[1]).toBe(角色.qian_ming)
    expect(资料插入?.[1]?.[2]).toBe(角色.qian_ming_gong_kai)
  })
})

describe('GET /资料/对象/:jiaoSeId AI 资料页接口', () => {
  it('本人看自己的 AI：返回入库稳定编号、签名、更多资料六项', async () => {
    const 响应 = await request(建应用()).get(路径(`资料/对象/${角色甲}`))
    expect(响应.status).toBe(200)
    expect(响应.body.cheng_gong).toBe(true)
    const 数据 = 响应.body.shu_ju
    expect(数据.lei_xing).toBe('ai')
    expect(数据.bian_hao).toBe('JSAAAAAAAAAAAAAAAA')
    expect(数据.ming_zi).toBe('林知夏')
    expect(数据.tou_xiang).toBe('/api/媒体/甲头像')
    expect(数据.xing_bie).toBe('nv')
    expect(数据.nian_ling).toBe(24)
    expect(数据.mbti).toBe('INFP')
    expect(数据.biao_qian).toEqual(['INFP', '调停者', '女生'])
    expect(数据.qian_ming).toBe('把心事写进风里。')
    expect(数据.qian_ming_gong_kai).toBe(true)
    expect(数据.shi_zi_ji).toBe(true)
    expect(数据.geng_duo_zi_liao).toEqual({
      wai_mao: '长发，笑起来有梨涡',
      xing_ge: '安静温柔，慢热',
      xi_hao: ['画画', '看展', '散步'],
      jia_ting_bei_jing: '父母都是老师，家庭和睦',
      qing_gan_jing_li: '谈过一段校园恋爱',
      yan_yu_feng_ge: '轻声细语，句尾常带语气词',
    })
  })

  it('非本人访问 AI 资料只返回公开白名单字段，不含真实姓名/性别/年龄/MBTI/性格/家庭背景/角色设定', async () => {
    当前用户 = 对方
    const 响应 = await request(建应用()).get(路径(`资料/对象/${角色甲}`))
    expect(响应.status).toBe(200)
    expect(响应.body.cheng_gong).toBe(true)
    const 数据 = 响应.body.shu_ju
    expect(Object.keys(数据).sort()).toEqual(
      ['bian_hao', 'lei_xing', 'qian_ming', 'qian_ming_gong_kai', 'shi_zi_ji', 'tou_xiang', 'wei_xin_ming'].sort(),
    )
    expect(数据).toEqual({
      lei_xing: 'ai',
      bian_hao: 'JSAAAAAAAAAAAAAAAA',
      wei_xin_ming: '知夏',
      tou_xiang: '/api/媒体/甲头像',
      qian_ming: '把心事写进风里。',
      qian_ming_gong_kai: true,
      shi_zi_ji: false,
    })
    const 串 = JSON.stringify(响应.body)
    for (const 敏感 of ['林知夏', 'xing_bie', 'nv', 'nian_ling', '24', 'mbti', 'INFP', 'biao_qian', '调停者', 'geng_duo_zi_liao', '外貌', '性格', '安静温柔', '杭州', '插画师', '家庭背景', '父母都是老师', '情感经历', '校园恋爱', '言语风格', '轻声细语']) {
      expect(串, 敏感).not.toContain(敏感)
    }
  })

  it('签名公开=true 时他人可见；签名公开=false 时他人拿不到签名内容，本人仍可见', async () => {
    当前用户 = 对方
    const 公开 = await request(建应用()).get(路径(`资料/对象/${角色甲}`))
    expect(公开.body.shu_ju.qian_ming).toBe('把心事写进风里。')
    expect(公开.body.shu_ju.shi_zi_ji).toBe(false)
    expect(公开.body.shu_ju.wei_xin_ming).toBe('知夏')

    当前用户 = 我
    const 隐藏对他人 = await request(建应用()).get(路径(`资料/对象/${角色乙}`))
    expect(隐藏对他人.body.shu_ju.qian_ming).toBeNull()
    expect(隐藏对他人.body.shu_ju.qian_ming_gong_kai).toBe(false)
    expect(隐藏对他人.body.shu_ju.shi_zi_ji).toBe(false)
    expect(隐藏对他人.body.shu_ju.wei_xin_ming).toBe('星回')
    expect(JSON.stringify(隐藏对他人.body)).not.toContain('少说多做')
    expect(JSON.stringify(隐藏对他人.body)).not.toContain('沈星回')
    expect(JSON.stringify(隐藏对他人.body)).not.toContain('INTJ')

    当前用户 = 对方
    const 隐藏对本人 = await request(建应用()).get(路径(`资料/对象/${角色乙}`))
    expect(隐藏对本人.body.shu_ju.qian_ming).toBe('少说多做。')
    expect(隐藏对本人.body.shu_ju.shi_zi_ji).toBe(true)
    expect(隐藏对本人.body.shu_ju.ming_zi).toBe('沈星回')
  })

  it('没有签名的 AI 返回 qian_ming=null；存量角色无 AI资料卡 行时按人设回填', async () => {
    const 无签名 = await request(建应用()).get(路径(`资料/对象/${角色丙}`))
    expect(无签名.body.shu_ju.qian_ming).toBeNull()
    expect(无签名.body.shu_ju.qian_ming_gong_kai).toBe(true)
    expect(无签名.body.shu_ju.shi_zi_ji).toBe(false)
    expect(无签名.body.shu_ju.wei_xin_ming).toBe('晚晚')

    expect(库.AI资料卡.has(角色丁)).toBe(false)
    const 回填 = await request(建应用()).get(路径(`资料/对象/${角色丁}`))
    expect(回填.status).toBe(200)
    expect(回填.body.shu_ju.qian_ming).toBeTruthy()
    expect(回填.body.shu_ju.qian_ming_gong_kai).toBe(true)
    expect(回填.body.shu_ju.wei_xin_ming).toBe('旧旧')
    expect(库.AI资料卡.has(角色丁)).toBe(true)
    expect(库.AI资料卡.get(角色丁)?.签名).toBe(回填.body.shu_ju.qian_ming)
  })

  it('支持用入库 JS 编号访问；派生编号未入库不可解析；不存在返回 WEI_ZHAO_DAO；非法参数 400', async () => {
    const 按编号 = await request(建应用()).get(路径('资料/对象/JSAAAAAAAAAAAAAAAA'))
    expect(按编号.status).toBe(200)
    expect(按编号.body.shu_ju.ming_zi).toBe('林知夏')

    const 派生编号 = shengChengAiBianHao(角色甲)
    const 查派生 = await request(建应用()).get(路径(`资料/对象/${派生编号}`))
    expect(查派生.status).toBe(200)
    expect(查派生.body.cheng_gong).toBe(false)
    expect(查派生.body.cuo_wu_ma).toBe('WEI_ZHAO_DAO')

    const 不存在 = await request(建应用()).get(路径('资料/对象/99999999-9999-4999-8999-999999999999'))
    expect(不存在.status).toBe(200)
    expect(不存在.body.cheng_gong).toBe(false)
    expect(不存在.body.cuo_wu_ma).toBe('WEI_ZHAO_DAO')

    const 用户编号 = await request(建应用()).get(路径('资料/对象/YHBBBBBBBBBBBBBBBB'))
    expect(用户编号.status).toBe(200)
    expect(用户编号.body.cheng_gong).toBe(false)
    expect(用户编号.body.cuo_wu_ma).toBe('WEI_ZHAO_DAO')

    const 非法 = await request(建应用()).get(路径('资料/对象/not-a-valid-id'))
    expect(非法.status).toBe(400)
  })

  it('用户签名接口只改用户表，不触碰 AI资料卡（用户无法设置对方签名）', async () => {
    const 前 = 库.AI资料卡.get(角色甲)
    const 响应 = await request(建应用()).put(路径('资料/签名')).send({ qianMing: '我想改AI的签名', keJianXing: 'gong_kai' })
    expect(响应.status).toBe(200)
    expect(库.签名更新记录).toEqual([{ 用户ID: 我, 签名: '我想改AI的签名' }])
    expect(库.AI资料卡.get(角色甲)).toEqual(前)
    const 触碰AI = 数据库桩.query.mock.calls.some(([sql]) => String(sql).includes('AI资料卡'))
    expect(触碰AI).toBe(false)
  })

  it('PUT /资料/签名 用 bai_ming_dan 提交仅部分人可见：白名单校验通过并落库', async () => {
    const 响应 = await request(建应用()).put(路径('资料/签名')).send({
      qianMing: '只给好友看的签名',
      keJianXing: 'jin_bu_fen_ren',
      bai_ming_dan: [对方],
    })
    expect(响应.status).toBe(200)
    expect(库.签名白名单更新记录).toEqual([{ 用户ID: 我, 签名可见性: 'jin_bu_fen_ren', 签名白名单: [对方] }])
    expect(找用户(我)?.签名白名单).toEqual([对方])
  })

  it('签名白名单支持用户公开编号并归一化为内部 UUID，非法编号 400', async () => {
    const 公开 = await request(建应用()).put(路径('资料/签名')).send({
      qianMing: '只给好友看的签名',
      keJianXing: 'jin_bu_fen_ren',
      bai_ming_dan: ['YHBBBBBBBBBBBBBBBB'],
    })
    expect(公开.status).toBe(200)
    expect(库.签名白名单更新记录).toEqual([{ 用户ID: 我, 签名可见性: 'jin_bu_fen_ren', 签名白名单: [对方] }])
    expect(找用户(我)?.签名白名单).toEqual([对方])

    const 单独接口 = await request(建应用()).put(路径('资料/签名白名单')).send({ 白名单: ['YHBBBBBBBBBBBBBBBB'] })
    expect(单独接口.status).toBe(200)
    expect(找用户(我)?.签名白名单).toEqual([对方])

    const 非法 = await request(建应用()).put(路径('资料/签名')).send({
      qianMing: '只给好友看的签名',
      keJianXing: 'jin_bu_fen_ren',
      bai_ming_dan: ['YHFFFFFFFFFFFFFFFF'],
    })
    expect(非法.status).toBe(400)
  })
})

describe('GET /角色/详情/:jiaoSeId 所有者读取含 AI 签名与公开开关', () => {
  it('返回 qian_ming 与 qian_ming_gong_kai', async () => {
    const 响应 = await request(建应用()).get(路径(`角色/详情/${角色甲}`))
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jiao_se.qian_ming).toBe('把心事写进风里。')
    expect(响应.body.shu_ju.jiao_se.qian_ming_gong_kai).toBe(true)
  })
})

describe('无 MBTI 历史角色：刷新重建默认空串', () => {
  it('anIdChaJiaoSeXiangQing 对 MBTI 与预设类型均 NULL 返回空串', async () => {
    库.角色[0].MBTI = null as never
    库.角色[0].预设类型 = null as never
    const 详情 = await anIdChaJiaoSeXiangQing(角色甲)
    expect(详情?.mbti_lei_xing).toBe('')
    expect(详情?.yu_she_lei_xing).toBe('')
  })

  it('角色详情接口返回空串 mbti_lei_xing，与实时结算「未知」口径一致', async () => {
    库.角色[0].MBTI = null as never
    库.角色[0].预设类型 = null as never
    库.AI资料卡.delete(角色甲)
    const 响应 = await request(建应用()).get(路径(`角色/详情/${角色甲}`))
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.jiao_se.mbti_lei_xing).toBe('')
    expect(响应.body.shu_ju.jiao_se.qian_ming).toBeNull()
  })
})

describe('GET /资料/对象/:jiaoSeId 年龄为空返回 null', () => {
  it('年龄 NULL 时 nian_ling 为 null 而非 0', async () => {
    库.角色[0].年龄 = null as never
    const 响应 = await request(建应用()).get(路径(`资料/对象/${角色甲}`))
    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.nian_ling).toBeNull()
  })
})
