import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn(), connect: vi.fn() }))

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    pexpire: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    sadd: vi.fn(async () => 1),
    srem: vi.fn(async () => 1),
    keys: vi.fn(async () => []),
    status: 'ready',
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
}))
vi.mock('../../utils/jwt', () => ({
  shengChengLingPai: () => 'ling-pai',
  xieRuCheXiaoShiJianCuo: vi.fn(async () => undefined),
  cunChuRefreshToken: vi.fn(async () => undefined),
  randomUUID: () => 'r-1',
  xiaoHaoRefreshToken: vi.fn(async () => ({ chengGong: true })),
  jianCeRefreshTokenChongFu: vi.fn(async () => false),
  cheXiaoYongHuSuoYouRefreshToken: vi.fn(async () => undefined),
  shanChuRefreshToken: vi.fn(async () => undefined),
  yanZhengLingPai: vi.fn(() => ({})),
}))
vi.mock('../短信', () => ({
  yanZhengMaShiFouZhengQue: vi.fn(async () => '通过'),
  shanChuYanZhengMa: vi.fn(async () => undefined),
  YanZhengMaYongTu: { zhuCe: 'zhuCe', chongZhiMiMa: 'chongZhiMiMa' },
}))
vi.mock('../媒体存储', () => ({
  zhongXinQianMingMeiTiURL: () => null,
  cheXiaoYongHuMeiTiQianMing: vi.fn(async () => undefined),
}))
vi.mock('../审计日志', () => ({ jiLuShenJiRiZhi: vi.fn(async () => undefined) }))

import { 设置默认性别, zhuCe } from '../认证'

function 用户完整行(值: Record<string, unknown> = {}) {
  return {
    ID: 'u-new',
    手机号: '+8613800000000',
    用户名: 'ceshi',
    密码哈希: 'hash',
    昵称: '测试用户',
    性别: null,
    图片授权: false,
    头像: null,
    生日: '2000-01-01',
    签名: null,
    管理员: false,
    测试: false,
    创建时间: new Date().toISOString(),
    更新时间: new Date().toISOString(),
    签名可见性: 'gong_kai',
    签名白名单: [],
    运营: false,
    审核员: false,
    公开编号: 'YH123',
    时区: 'Asia/Shanghai',
    目标性别: null,
    默认性别: null,
    性格选择: null,
    人设标签: null,
    渣男渣女变体: false,
    活跃角色ID: null,
    ...值,
  }
}

beforeEach(() => {
  数据库桩.query.mockReset()
})

describe('注册写入用户编号镜像', () => {
  it('新账号插入后写镜像并回填用户恋爱资料，返回完整资料', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown, canShu?: unknown[]) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('SELECT COUNT(*) AS "总数" FROM "用户"')) return { rows: [{ 总数: 0 }], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "手机号" IN')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('SELECT 1 FROM "用户" WHERE "用户名"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('INSERT INTO "用户" (')) {
        return { rows: [用户完整行()], rowCount: 1 }
      }
      if (wenBen.includes('INSERT INTO "用户编号"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('UPDATE "用户恋爱资料"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('INSERT INTO "用户恋爱资料"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "ID" = $1')) {
        return {
          rows: [用户完整行({ 默认性别: (canShu?.[0] as string) ?? null, 目标性别: '男' })],
          rowCount: 1,
        }
      }
      return { rows: [], rowCount: 0 }
    })

    const 结果 = await zhuCe({
      shou_ji_hao: '+8613800000000',
      yan_zheng_ma: '123456',
      yong_hu_ming: 'ceshi',
      mi_ma: 'XuanRui2026',
      tong_yi_xie_yi: true,
      chu_sheng_ri_qi: '2000-01-01',
      ip: '127.0.0.1',
      mo_ren_xing_bie: 'male',
      mo_ren_dui_xiang_xing_bie: 'nv',
    })

    expect(结果.cheng_gong).toBe(true)
    const 语句 = 数据库桩.query.mock.calls.map(([yuJu, canShu]) => ({ wen: String(yuJu), canShu }))
    const 镜像写入 = 语句.filter((xiang) => xiang.wen.includes('INSERT INTO "用户编号"'))
    expect(镜像写入.length).toBeGreaterThanOrEqual(1)
    expect(镜像写入[0].canShu?.[0]).toBe('u-new')
    const 资料写入 = 语句.filter((xiang) => xiang.wen.includes('INSERT INTO "用户恋爱资料"'))
    expect(资料写入).toHaveLength(1)
    expect(资料写入[0].canShu?.[0]).toBe('u-new')
    expect(资料写入[0].canShu?.[1]).toBe('male')
    expect(资料写入[0].canShu?.[2]).toBe('女')
    expect(语句.some((xiang) => xiang.wen.includes('SELECT * FROM "用户完整资料" WHERE "ID" = $1'))).toBe(true)
  })

  it('手机号已存在且镜像缺失时补写镜像并按已注册返回成功', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "手机号" IN')) {
        return { rows: [用户完整行({ ID: 'u-old' })], rowCount: 1 }
      }
      if (wenBen.includes('INSERT INTO "用户编号"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('UPDATE "用户恋爱资料"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "ID" = $1')) {
        return { rows: [用户完整行({ ID: 'u-old' })], rowCount: 1 }
      }
      return { rows: [], rowCount: 0 }
    })

    const 结果 = await zhuCe({
      shou_ji_hao: '+8613800000000',
      yan_zheng_ma: '123456',
      yong_hu_ming: 'ceshi',
      mi_ma: 'XuanRui2026',
      tong_yi_xie_yi: true,
      chu_sheng_ri_qi: '2000-01-01',
      ip: '127.0.0.1',
    })

    expect(结果.cheng_gong).toBe(true)
    if (结果.cheng_gong) expect(结果.shu_ju.新用户).toBe(false)
    const 语句 = 数据库桩.query.mock.calls.map(([yuJu]) => String(yuJu))
    expect(语句.filter((wen) => wen.includes('INSERT INTO "用户" (')).length).toBe(0)
    expect(语句.some((wen) => wen.includes('INSERT INTO "用户编号"'))).toBe(true)
  })

  it('镜像两次写失败时返回注册服务不可用，便于重试自愈', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('SELECT COUNT(*) AS "总数" FROM "用户"')) return { rows: [{ 总数: 0 }], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "手机号" IN')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('SELECT 1 FROM "用户" WHERE "用户名"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('INSERT INTO "用户" (')) return { rows: [用户完整行()], rowCount: 1 }
      if (wenBen.includes('INSERT INTO "用户编号"')) throw new Error('fdw down')
      return { rows: [], rowCount: 0 }
    })

    const 结果 = await zhuCe({
      shou_ji_hao: '+8613800000000',
      yan_zheng_ma: '123456',
      yong_hu_ming: 'ceshi',
      mi_ma: 'XuanRui2026',
      tong_yi_xie_yi: true,
      chu_sheng_ri_qi: '2000-01-01',
      ip: '127.0.0.1',
    })

    expect(结果.cheng_gong).toBe(false)
    if (!结果.cheng_gong) expect(结果.cuo_wu_ma).toBe('NEI_BU_CUO_WU')
    const 语句 = 数据库桩.query.mock.calls.map(([yuJu]) => String(yuJu))
    expect(语句.filter((wen) => wen.includes('INSERT INTO "用户编号"')).length).toBe(2)
  })
})

describe('设置默认性别写入用户恋爱资料', () => {
  it('行不存在时 UPDATE 0 行后 INSERT，再读视图返回', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('INSERT INTO "用户编号"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('UPDATE "用户恋爱资料"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('INSERT INTO "用户恋爱资料"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "ID" = $1')) {
        return { rows: [用户完整行({ 默认性别: 'female' })], rowCount: 1 }
      }
      return { rows: [], rowCount: 0 }
    })

    const 结果 = await 设置默认性别({ yong_hu_id: 'u-new', mo_ren_xing_bie: 'female' })

    expect(结果.cheng_gong).toBe(true)
    expect(结果.yong_hu?.mo_ren_xing_bie).toBe('female')
    const 语句 = 数据库桩.query.mock.calls.map(([yuJu]) => String(yuJu))
    expect(语句.some((wen) => wen.includes('UPDATE "用户恋爱资料" SET "默认性别" = $1'))).toBe(true)
    expect(语句.some((wen) => wen.includes('INSERT INTO "用户恋爱资料" ("用户ID", "默认性别")'))).toBe(true)
    expect(语句.some((wen) => wen.includes('UPDATE "用户" '))).toBe(false)
  })
})

describe('注册同时补游戏库镜像', () => {
  it('新账号插入后用户编号与游戏用户编号各写一次', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('SELECT COUNT(*) AS "总数" FROM "用户"')) return { rows: [{ 总数: 0 }], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "手机号" IN')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('SELECT 1 FROM "用户" WHERE "用户名"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('INSERT INTO "用户" (')) return { rows: [用户完整行()], rowCount: 1 }
      if (wenBen.includes('INSERT INTO "用户编号"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('INSERT INTO "游戏用户编号"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('UPDATE "用户恋爱资料"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "ID" = $1')) {
        return { rows: [用户完整行()], rowCount: 1 }
      }
      return { rows: [], rowCount: 0 }
    })

    const 结果 = await zhuCe({
      shou_ji_hao: '+8613800000000',
      yan_zheng_ma: '123456',
      yong_hu_ming: 'ceshi',
      mi_ma: 'XuanRui2026',
      tong_yi_xie_yi: true,
      chu_sheng_ri_qi: '2000-01-01',
      ip: '127.0.0.1',
    })

    expect(结果.cheng_gong).toBe(true)
    const 语句 = 数据库桩.query.mock.calls.map(([yuJu, canShu]) => ({ wen: String(yuJu), canShu }))
    const 用户编号 = 语句.filter((xiang) => xiang.wen.includes('INSERT INTO "用户编号" ('))
    const 游戏用户编号 = 语句.filter((xiang) => xiang.wen.includes('INSERT INTO "游戏用户编号" ('))
    expect(用户编号.length).toBeGreaterThanOrEqual(1)
    expect(游戏用户编号.length).toBeGreaterThanOrEqual(1)
    expect(用户编号.every((xiang) => xiang.canShu?.[0] === 'u-new')).toBe(true)
    expect(游戏用户编号.every((xiang) => xiang.canShu?.[0] === 'u-new')).toBe(true)
  })

  it('游戏用户编号表不存在时不阻断注册', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('SELECT COUNT(*) AS "总数" FROM "用户"')) return { rows: [{ 总数: 0 }], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "手机号" IN')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('SELECT 1 FROM "用户" WHERE "用户名"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('INSERT INTO "用户" (')) return { rows: [用户完整行()], rowCount: 1 }
      if (wenBen.includes('INSERT INTO "用户编号"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('INSERT INTO "游戏用户编号"')) {
        const cuoWu = new Error('relation "游戏用户编号" does not exist') as Error & { code?: string }
        cuoWu.code = '42P01'
        throw cuoWu
      }
      if (wenBen.includes('UPDATE "用户恋爱资料"')) return { rows: [], rowCount: 1 }
      if (wenBen.includes('SELECT * FROM "用户完整资料" WHERE "ID" = $1')) {
        return { rows: [用户完整行()], rowCount: 1 }
      }
      return { rows: [], rowCount: 0 }
    })

    const 结果 = await zhuCe({
      shou_ji_hao: '+8613800000000',
      yan_zheng_ma: '123456',
      yong_hu_ming: 'ceshi',
      mi_ma: 'XuanRui2026',
      tong_yi_xie_yi: true,
      chu_sheng_ri_qi: '2000-01-01',
      ip: '127.0.0.1',
    })

    expect(结果.cheng_gong).toBe(true)
  })
})
