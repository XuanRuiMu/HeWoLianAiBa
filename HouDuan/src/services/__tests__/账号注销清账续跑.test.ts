import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }))
const 客户端查询 = vi.hoisted(() => vi.fn())
const 客户端释放 = vi.hoisted(() => vi.fn())

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
  },
}))
vi.mock('../../utils/jwt', () => ({
  yanZhengLingPai: vi.fn(() => ({ jti: 'jti-1', exp: Math.floor(Date.now() / 1000) + 600 })),
  xieRuCheXiaoShiJianCuo: vi.fn(async () => undefined),
  cheXiaoYongHuSuoYouRefreshToken: vi.fn(async () => undefined),
}))
vi.mock('../短信', () => ({ shanChuYanZhengMa: vi.fn(async () => undefined) }))
vi.mock('../审计日志', () => ({ jiLuShenJiRiZhi: vi.fn(async () => undefined) }))
vi.mock('../媒体存储', () => ({
  huoQuBenDiLuJing: vi.fn(() => null),
  cheXiaoYongHuMeiTiQianMing: vi.fn(async () => undefined),
}))
vi.mock('../../socket/io', () => ({ huoQuIo: vi.fn(() => null) }))

import '../../账号绑定'
import { zhuXiaoYongHu } from '@ranshaozhiyun/zhanghao'

const 用户完整行 = {
  ID: 'u-1',
  手机号: '+8613800000000',
  用户名: 'ceshi',
  昵称: '测试用户',
  目标性别: '男',
  默认性别: 'male',
  性格选择: 'lengdan',
  人设标签: 'x',
  渣男渣女变体: true,
  活跃角色ID: 'c-1',
}

function 建桩(已有表: Set<string>) {
  数据库桩.query.mockImplementation(async (yuJu: unknown) => {
    const wenBen = String(yuJu)
    if (wenBen.includes('SELECT * FROM "用户完整资料"')) return { rows: [用户完整行], rowCount: 1 }
    if (wenBen.includes('SELECT "SHA256" FROM "媒体文件"')) return { rows: [], rowCount: 0 }
    return { rows: [], rowCount: 0 }
  })
  客户端查询.mockImplementation(async (yuJu: unknown, canShu?: unknown[]) => {
    const wenBen = String(yuJu)
    if (wenBen.includes('to_regclass')) {
      const ming = String(canShu?.[0] ?? '').replace(/^public\."|"$/g, '')
      return { rows: [{ 存在: 已有表.has(ming) }], rowCount: 1 }
    }
    return { rows: [], rowCount: 1 }
  })
  数据库桩.connect.mockImplementation(async () => ({ query: 客户端查询, release: 客户端释放 }))
}

function 客户端语句(): string[] {
  return 客户端查询.mock.calls.map(([yuJu]) => String(yuJu))
}

beforeEach(() => {
  数据库桩.query.mockReset()
  数据库桩.connect.mockReset()
  客户端查询.mockReset()
  客户端释放.mockReset()
})

describe('注销按固定顺序清账且可续跑', () => {
  it('项目库按依赖顺序清全量业务表，再匿名化审计日志，最后清账号库四表', async () => {
    建桩(new Set([
      '好感度增量统计', '角色', '消息', '好友消息', '通知', '用户表情', '用户人设', '用户恋爱资料',
      '用户设置', '战绩分类', '挑战积分', '挑战对局', '意见反馈', '用户编号', '游戏用户编号',
      '审计日志', '好友申请', '账号封禁', '协议留痕', '账号公开设置', '用户',
    ]))

    const 结果 = await zhuXiaoYongHu('u-1', 'ling-pai', '127.0.0.1')

    expect(结果.cheng_gong).toBe(true)
    const 语句 = 客户端语句()
    const 序号 = (pianDuan: string) => 语句.findIndex((wen) => wen.includes(pianDuan))
    const 增量 = 序号('DELETE FROM "好感度增量统计"')
    const 角色 = 序号('DELETE FROM "角色"')
    const 消息 = 序号('DELETE FROM "消息"')
    const 好友消息 = 序号('DELETE FROM "好友消息"')
    const 用户设置 = 序号('DELETE FROM "用户设置"')
    const 项目镜像 = 序号('DELETE FROM "用户编号"')
    const 游戏镜像 = 序号('DELETE FROM "游戏用户编号"')
    const 审计 = 序号('UPDATE "审计日志" SET "用户ID" = NULL')
    const 好友申请 = 序号('DELETE FROM "好友申请"')
    const 封禁 = 序号('DELETE FROM "账号封禁"')
    const 留痕 = 序号('DELETE FROM "协议留痕"')
    const 公开设置 = 序号('DELETE FROM "账号公开设置"')
    const 匿名 = 序号('UPDATE "用户" SET')

    expect(增量).toBeGreaterThanOrEqual(0)
    expect(角色).toBeGreaterThan(增量)
    expect(消息).toBeGreaterThan(角色)
    expect(好友消息).toBeGreaterThan(消息)
    expect(用户设置).toBeGreaterThan(好友消息)
    expect(项目镜像).toBeGreaterThan(用户设置)
    expect(游戏镜像).toBeGreaterThan(项目镜像)
    expect(审计).toBeGreaterThan(游戏镜像)
    expect(好友申请).toBeGreaterThan(审计)
    expect(封禁).toBeGreaterThan(好友申请)
    expect(留痕).toBeGreaterThan(封禁)
    expect(公开设置).toBeGreaterThan(留痕)
    expect(匿名).toBeGreaterThan(公开设置)

    const 匿名语句 = 语句[匿名]
    for (const lie of ['目标性别', '默认性别', '性格选择', '人设标签', '渣男渣女变体', '活跃角色ID']) {
      expect(匿名语句).not.toContain(lie)
    }
    expect(匿名语句).toContain('"手机号" = $2')
    expect(语句[审计]).toContain(`"IP" = ''`)
    expect(语句.some((wen) => wen === 'COMMIT')).toBe(true)
  })

  it('中途失败回滚，重跑能走完，不留半截', async () => {
    建桩(new Set(['角色', '消息', '用户编号', '游戏用户编号', '好友申请', '账号封禁', '协议留痕', '账号公开设置', '用户']))
    let 掉落一次 = true
    客户端查询.mockImplementation(async (yuJu: unknown, canShu?: unknown[]) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('to_regclass')) {
        const ming = String(canShu?.[0] ?? '').replace(/^public\."|"$/g, '')
        return { rows: [{ 存在: 已有表判定().has(ming) }], rowCount: 1 }
      }
      if (wenBen.includes('DELETE FROM "游戏用户编号"') && 掉落一次) {
        掉落一次 = false
        throw new Error('游戏库不可达')
      }
      return { rows: [], rowCount: 1 }
    })

    await expect(zhuXiaoYongHu('u-1', 'ling-pai', '127.0.0.1')).rejects.toThrow('游戏库不可达')
    expect(客户端语句()).toContain('ROLLBACK')

    客户端查询.mockClear()
    const 结果 = await zhuXiaoYongHu('u-1', 'ling-pai', '127.0.0.1')
    expect(结果.cheng_gong).toBe(true)
    expect(客户端语句()).toContain('COMMIT')
    expect(客户端语句().some((wen) => wen.includes('DELETE FROM "用户编号"'))).toBe(true)
  })

  it('外部表探测用 to_regclass，不用 pg_tables', async () => {
    建桩(new Set(['用户编号', '用户']))

    await zhuXiaoYongHu('u-1', 'ling-pai', '127.0.0.1')

    const 语句 = 客户端语句()
    expect(语句.some((wen) => wen.includes('to_regclass'))).toBe(true)
    expect(语句.some((wen) => wen.includes('pg_tables'))).toBe(false)
  })
})

function 已有表判定(): Set<string> {
  return new Set(['承诺兑现', '角色日程', '用户编号', '游戏用户编号', '好友申请', '账号封禁', '协议留痕', '账号公开设置', '用户'])
}

describe('注销已清账后遗留清理失败不回退成功', () => {
  it('撤销时间戳抛错时仍返回成功，账号数据已清空', async () => {
    建桩(new Set(['角色', '消息', '用户编号', '游戏用户编号', '好友申请', '账号封禁', '协议留痕', '账号公开设置', '用户']))
    const jwtMokuai = await import('../../utils/jwt')
    vi.mocked(jwtMokuai.xieRuCheXiaoShiJianCuo).mockRejectedValueOnce(new Error('redis down'))

    const 结果 = await zhuXiaoYongHu('u-1', 'ling-pai', '127.0.0.1')

    expect(结果.cheng_gong).toBe(true)
    expect(客户端语句().some((wen) => wen === 'COMMIT')).toBe(true)
  })

  it('吊销媒体签名抛错时仍返回成功', async () => {
    建桩(new Set(['角色', '消息', '用户编号', '游戏用户编号', '好友申请', '账号封禁', '协议留痕', '账号公开设置', '用户']))
    const meiTiMokuai = await import('../媒体存储')
    vi.mocked(meiTiMokuai.cheXiaoYongHuMeiTiQianMing).mockRejectedValueOnce(new Error('oss down'))

    const 结果 = await zhuXiaoYongHu('u-1', 'ling-pai', '127.0.0.1')

    expect(结果.cheng_gong).toBe(true)
  })
})
