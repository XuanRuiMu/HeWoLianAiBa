import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }))
const 客户端查询 = vi.hoisted(() => vi.fn())
const 客户端释放 = vi.hoisted(() => vi.fn())
const 步骤顺序 = vi.hoisted(() => [] as string[])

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
vi.mock('../审计日志', () => ({
  jiLuShenJiRiZhi: vi.fn(async () => {
    步骤顺序.push('审计')
  }),
}))
vi.mock('../媒体存储', () => ({
  huoQuBenDiLuJing: vi.fn(() => null),
  cheXiaoYongHuMeiTiQianMing: vi.fn(async () => undefined),
}))
vi.mock('../../socket/io', () => ({ huoQuIo: vi.fn(() => null) }))

import '../../账号绑定'
import { zhuXiaoYongHu } from '@ranshaozhiyun/zhanghao'
import { jiLuShenJiRiZhi } from '../审计日志'

const 用户完整行 = {
  ID: '11111111-1111-4111-8111-111111111111',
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
    if (wenBen.includes('SELECT DISTINCT "SHA256" FROM "媒体文件"')) return { rows: [], rowCount: 0 }
    return { rows: [], rowCount: 0 }
  })
  客户端查询.mockImplementation(async (yuJu: unknown, canShu?: unknown[]) => {
    const wenBen = String(yuJu)
    步骤顺序.push(wenBen)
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
  步骤顺序.length = 0
  vi.mocked(jiLuShenJiRiZhi).mockClear()
})

describe('注销按固定顺序清账且可续跑', () => {
  it('同一事务里先写审计，再按依赖顺序清项目库，最后硬删账号库用户行', async () => {
    建桩(new Set([
      '好感度增量统计', '角色日程', '承诺兑现', '主动关怀排期', '角色', '消息', '好友消息', '通知',
      '用户表情', '用户人设', '用户恋爱资料', '用户设置', '战绩分类', '挑战积分', '挑战对局',
      '意见反馈', '用户编号', '游戏用户编号', '审计日志', '好友申请', '账号封禁', '协议留痕',
      '账号公开设置', '账号权限', '用户',
    ]))

    const 结果 = await zhuXiaoYongHu('11111111-1111-4111-8111-111111111111', 'ling-pai', '127.0.0.1')

    expect(结果.cheng_gong).toBe(true)
    const 语句 = 客户端语句()
    const 序号 = (pianDuan: string) => 语句.findIndex((wen) => wen.includes(pianDuan))
    const 增量 = 序号('DELETE FROM "好感度增量统计"')
    const 日程 = 序号('DELETE FROM "角色日程"')
    const 承诺 = 序号('DELETE FROM "承诺兑现"')
    const 关怀 = 序号('DELETE FROM "主动关怀排期"')
    const 角色 = 序号('DELETE FROM "角色"')
    const 消息 = 序号('DELETE FROM "消息"')
    const 好友消息 = 序号('DELETE FROM "好友消息"')
    const 用户设置 = 序号('DELETE FROM "用户设置"')
    const 项目镜像 = 序号('DELETE FROM "用户编号"')
    const 游戏镜像 = 序号('DELETE FROM "游戏用户编号"')
    const 账号删除 = 序号('DELETE FROM "用户"')
    const 账号权限 = 序号('DELETE FROM "账号权限"')
    const 媒体快照 = 序号('SELECT DISTINCT "SHA256" FROM "媒体文件"')

    expect(增量).toBeGreaterThanOrEqual(0)
    expect(日程).toBeGreaterThan(增量)
    expect(承诺).toBeGreaterThan(日程)
    expect(关怀).toBeGreaterThan(承诺)
    expect(角色).toBeGreaterThan(关怀)
    expect(消息).toBeGreaterThan(角色)
    expect(好友消息).toBeGreaterThan(消息)
    expect(用户设置).toBeGreaterThan(好友消息)
    expect(项目镜像).toBeGreaterThan(用户设置)
    expect(游戏镜像).toBeGreaterThan(项目镜像)
    expect(账号删除).toBeGreaterThan(游戏镜像)
    expect(账号权限).toBeGreaterThan(游戏镜像)
    expect(账号权限).toBeLessThan(账号删除)
    expect(媒体快照).toBeGreaterThan(步骤顺序.indexOf('BEGIN'))
    expect(媒体快照).toBeLessThan(项目镜像)

    expect(语句.some((wen) => wen.includes('UPDATE "用户" SET'))).toBe(false)
    expect(语句[0]).toBe('BEGIN')
    expect(语句.some((wen) => wen === 'COMMIT')).toBe(true)

    expect(jiLuShenJiRiZhi).toHaveBeenCalledTimes(1)
    const 审计次序 = 步骤顺序.indexOf('审计')
    expect(审计次序).toBeGreaterThan(步骤顺序.indexOf('BEGIN'))
    expect(审计次序).toBeLessThan(步骤顺序.indexOf('DELETE FROM "用户编号" WHERE "ID" = $1'))
    const [, 审计客户端] = vi.mocked(jiLuShenJiRiZhi).mock.calls[0]
    expect(审计客户端).toBeTruthy()
  })

  it('审计写入失败时整体回滚，不留下删了一半的数据', async () => {
    建桩(new Set(['角色', '消息', '用户编号', '用户']))
    vi.mocked(jiLuShenJiRiZhi).mockRejectedValueOnce(new Error('审计写失败'))

    await expect(zhuXiaoYongHu('11111111-1111-4111-8111-111111111111', 'ling-pai', '127.0.0.1')).rejects.toThrow('审计写失败')
    expect(客户端语句()).toContain('ROLLBACK')
    expect(客户端语句().some((wen) => wen.includes('DELETE FROM "用户"'))).toBe(false)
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

    await expect(zhuXiaoYongHu('11111111-1111-4111-8111-111111111111', 'ling-pai', '127.0.0.1')).rejects.toThrow('游戏库不可达')
    expect(客户端语句()).toContain('ROLLBACK')

    客户端查询.mockClear()
    const 结果 = await zhuXiaoYongHu('11111111-1111-4111-8111-111111111111', 'ling-pai', '127.0.0.1')
    expect(结果.cheng_gong).toBe(true)
    expect(客户端语句()).toContain('COMMIT')
    expect(客户端语句().some((wen) => wen.includes('DELETE FROM "用户编号"'))).toBe(true)
  })

  it('外部表探测用 to_regclass，不用 pg_tables', async () => {
    建桩(new Set(['用户编号', '用户']))

    await zhuXiaoYongHu('11111111-1111-4111-8111-111111111111', 'ling-pai', '127.0.0.1')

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

    const 结果 = await zhuXiaoYongHu('11111111-1111-4111-8111-111111111111', 'ling-pai', '127.0.0.1')

    expect(结果.cheng_gong).toBe(true)
    expect(客户端语句().some((wen) => wen === 'COMMIT')).toBe(true)
  })

  it('吊销媒体签名抛错时仍返回成功', async () => {
    建桩(new Set(['角色', '消息', '用户编号', '游戏用户编号', '好友申请', '账号封禁', '协议留痕', '账号公开设置', '用户']))
    const meiTiMokuai = await import('../媒体存储')
    vi.mocked(meiTiMokuai.cheXiaoYongHuMeiTiQianMing).mockRejectedValueOnce(new Error('oss down'))

    const 结果 = await zhuXiaoYongHu('11111111-1111-4111-8111-111111111111', 'ling-pai', '127.0.0.1')

    expect(结果.cheng_gong).toBe(true)
  })
})
