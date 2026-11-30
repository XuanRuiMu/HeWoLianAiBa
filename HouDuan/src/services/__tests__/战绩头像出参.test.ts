import { afterEach, describe, expect, it, vi } from 'vitest'

const chaXunMock = vi.hoisted(() => vi.fn())
const lrangeMock = vi.hoisted(() => vi.fn(async (): Promise<string[]> => []))

vi.mock('../../数据库', () => ({
  数据库: { query: chaXunMock },
}))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    lrange: lrangeMock,
    lpush: vi.fn(async () => 1),
    ltrim: vi.fn(async () => 'OK'),
    expire: vi.fn(async () => 1),
  },
}))
vi.mock('../../socket/io', () => ({ huoQuIo: vi.fn(() => null) }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  jiLuAIJiLu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))

import { huoQu档案详情, huoQuDangAnLieBiao } from '../战绩'

const 用户ID = '6ef2a94a-67be-4e9b-9c93-f0a2c9df6f21'
const 档案ID = '2b0f9d16-1c8a-4e0e-9a1f-6c1a4f0c9d21'
const 角色ID = '9c3a0f52-9e5e-4c47-8b6c-3c8d6c0b1a55'
const SHA = 'b'.repeat(64)
const 头像引用 = `/api/媒体/${SHA}`

function 档案行(覆盖: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ID: 档案ID,
    用户ID,
    角色ID,
    角色名字: '沈知夏',
    微信昵称: '夏夏',
    是否渣型: false,
    结果类型: '',
    是否封存: false,
    好感度总分: 120,
    关系阶段: '暧昧',
    聊天天数: 3,
    消息总数: 40,
    创建时间: '2026-11-20T10:00:00.000Z',
    最后消息时间: '2026-11-21T10:00:00.000Z',
    MBTI: 'INTJ',
    性别: 'female',
    结局文案: null,
    随机性格: false,
    模式: 'putong',
    分类ID: '3d2f7a9e-1b2c-4d5e-8f90-1234567890ab',
    排序: 0,
    头像: 头像引用,
    ...覆盖,
  }
}

function 装配查询(行: Record<string, unknown>): void {
  chaXunMock.mockImplementation(async (sql: unknown) => {
    const 语句 = String(sql)
    if (语句.includes('FROM "消息"')) return { rows: [], rowCount: 0 }
    if (语句.includes('FROM "游戏档案"')) return { rows: [行], rowCount: 1 }
    return { rows: [], rowCount: 0 }
  })
}

function 取列表语句(): string {
  const 命中 = chaXunMock.mock.calls
    .map((项) => String(项[0]))
    .filter((语句) => 语句.includes('FROM "游戏档案"'))
  expect(命中.length).toBeGreaterThan(0)
  return 命中[0]
}

afterEach(() => {
  chaXunMock.mockReset()
  lrangeMock.mockReset()
  lrangeMock.mockImplementation(async () => [])
})

describe('战绩列表与详情都读角色头像列（四层补齐的第一层）', () => {
  it('列表 SQL 选中 r."头像"，否则出参永远拿不到图', async () => {
    装配查询(档案行())
    await huoQuDangAnLieBiao(用户ID)
    const 语句 = 取列表语句()
    expect(语句, '列表 SQL 缺 r."头像"').toContain('r."头像"')
    expect(语句).toContain('LEFT JOIN "角色" r ON r."ID" = d."角色ID"')
  })

  it('详情 SQL 同样选中 r."头像"', async () => {
    装配查询(档案行())
    const 详情 = await huoQu档案详情(用户ID, 档案ID)
    expect(详情).not.toBeNull()
    const 语句 = chaXunMock.mock.calls
      .map((项) => String(项[0]))
      .find((项) => 项.includes('FROM "游戏档案"'))
    expect(语句, '详情 SQL 缺 r."头像"').toContain('r."头像"')
  })
})

describe('出参 tou_xiang 是可访问的中心签名地址', () => {
  it('列表出参把存储引用换成带用户与签名参数的 URL', async () => {
    装配查询(档案行())
    const [条目] = await huoQuDangAnLieBiao(用户ID)
    expect(条目.tou_xiang).not.toBeNull()
    const 地址 = new URL(String(条目.tou_xiang), 'http://localhost')
    expect(decodeURIComponent(地址.pathname)).toBe(`/api/媒体/${SHA}`)
    expect(地址.searchParams.get('u')).toBe(用户ID)
    expect(地址.searchParams.get('s')).not.toBeNull()
    expect(地址.searchParams.get('t')).not.toBeNull()
    expect(地址.searchParams.get('e')).not.toBeNull()
  })

  it('详情出参同样是签名地址，且与列表口径一致', async () => {
    装配查询(档案行())
    const 详情 = await huoQu档案详情(用户ID, 档案ID)
    expect(详情?.tou_xiang).toContain(`/api/媒体/${SHA}?`)
    const 地址 = new URL(String(详情?.tou_xiang), 'http://localhost')
    expect(地址.searchParams.get('u')).toBe(用户ID)
  })

  it('签名绑定的是档案归属用户，不是角色 ID', async () => {
    装配查询(档案行({ 用户ID }))
    const [条目] = await huoQuDangAnLieBiao(用户ID)
    const 地址 = new URL(String(条目.tou_xiang), 'http://localhost')
    expect(地址.searchParams.get('u')).toBe(用户ID)
    expect(地址.searchParams.get('u')).not.toBe(角色ID)
  })

  it('角色没头像时空值给 null，不给空串也不给假地址', async () => {
    for (const 空值 of [null, undefined, '']) {
      装配查询(档案行({ 头像: 空值 }))
      const [条目] = await huoQuDangAnLieBiao(用户ID)
      expect(条目.tou_xiang, `头像=${String(空值)} 时应为 null`).toBeNull()
      const 详情 = await huoQu档案详情(用户ID, 档案ID)
      expect(详情?.tou_xiang, `详情 头像=${String(空值)} 时应为 null`).toBeNull()
    }
  })

  it('头像不是媒体引用（外部直链）时原样透传，不做破坏性改写', async () => {
    const 外链 = 'https://cdn.test/touxiang/夏夏.png'
    装配查询(档案行({ 头像: 外链 }))
    const [条目] = await huoQuDangAnLieBiao(用户ID)
    expect(条目.tou_xiang).toBe(外链)
  })

  it('tou_xiang_biao_ji 仍是 zha/ai/pu 标记，未被头像 URL 顶掉', async () => {
    装配查询(档案行())
    const [条目] = await huoQuDangAnLieBiao(用户ID)
    expect(['zha', 'ai', 'pu']).toContain(条目.tou_xiang_biao_ji)
    expect(条目.tou_xiang_biao_ji).not.toBe(条目.tou_xiang)
  })
})
