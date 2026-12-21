import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn() }))
const 性别状态 = vi.hoisted(() => ({ 默认性别: null as string | null, 目标性别: null as string | null }))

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
vi.mock('../../middleware/限流', () => ({
  dengLuXianLiu: 放行,
  dengLuIPLianLiu: 放行,
  faSongMaXianLiu: 放行,
  zhuCeXianLiu: 放行,
  duanXinRiPeiEZhuJi: 放行,
  jianChaShouJiXianLiu: 放行,
  chongZhiMiMaXianLiu: 放行,
  renJiTiaoZhanXianLiu: 放行,
}))
vi.mock('../../middleware/输入验证', () => ({
  手机号验证中间件: 放行,
  用户名验证中间件: 放行,
}))
vi.mock('../../middleware/人机验证', () => ({ renJiYanZhengZhongJianJian: 放行 }))
vi.mock('../../services/人机验证', () => ({ qianFaRenJiTiaoZhan: vi.fn(async () => null) }))
vi.mock('../../services/短信', () => ({
  faSongYanZhengMa: vi.fn(async () => ({ cheng_gong: true })),
  zhunHuaYanZhengMaYongTu: (zhi: unknown) => zhi,
  yanZhengMaShiFouZhengQue: vi.fn(async () => '错误'),
  shanChuYanZhengMa: vi.fn(async () => undefined),
  YanZhengMaYongTu: { zhuCe: 'zhuCe', chongZhiMiMa: 'chongZhiMiMa' },
}))

import { 创建认证路由 } from '@ranshaozhiyun/zhanghao'
import { 创建账号依赖 } from '../../账号依赖'

const luYou = 创建认证路由(创建账号依赖())

function 请求路径(ziLuYou: string): string {
  return encodeURI(`/api/认证/${ziLuYou}`)
}

function 建应用() {
  const 应用 = express()
  应用.use(express.json())
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    qingQiu.url = decodeURI(qingQiu.url)
    xiaYiBu()
  })
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    ;(qingQiu as unknown as { yong_hu: unknown }).yong_hu = { 用户ID: '11111111-1111-4111-8111-111111111111' }
    xiaYiBu()
  })
  应用.use('/api/认证', luYou as unknown as express.RequestHandler)
  return 应用
}

function 用户行(性别值: string | null) {
  return {
    ID: '11111111-1111-4111-8111-111111111111',
    手机号: '13800000000',
    用户名: 'ceshi',
    昵称: '测试用户',
    默认性别: 性别值,
    目标性别: 性别值,
  }
}

function 桩落库() {
  数据库桩.query.mockImplementation(async (yuJu: unknown, canShu?: unknown[]) => {
    const wenBen = String(yuJu)
    if (wenBen.includes('SELECT * FROM "用户完整资料"')) {
      return {
        rows: [{
          ...用户行(null),
          默认性别: 性别状态.默认性别,
          目标性别: 性别状态.目标性别,
        }],
        rowCount: 1,
      }
    }
    if (wenBen.includes('UPDATE "用户恋爱资料"')) {
      const 落库值 = (canShu?.[0] ?? null) as string | null
      if (wenBen.includes('"默认性别"')) 性别状态.默认性别 = 落库值
      if (wenBen.includes('"目标性别"')) 性别状态.目标性别 = 落库值
      return { rows: [用户行(落库值)], rowCount: 1 }
    }
    return { rows: [], rowCount: 0 }
  })
}

function 更新语句参数() {
  return 数据库桩.query.mock.calls.filter(([yuJu]) => String(yuJu).includes('UPDATE "用户恋爱资料"'))
}

describe('默认性别可清空为未设置', () => {
  beforeEach(() => {
    数据库桩.query.mockReset()
    桩落库()
  })

  it('显式传 null 即清空：接口成功并把 NULL 写进 SQL 参数', async () => {
    const 响应 = await request(建应用())
      .post(请求路径('设置默认性别'))
      .send({ moRenXingBie: null })

    expect(响应.status).toBe(200)
    expect(响应.body.cheng_gong).toBe(true)
    expect(响应.body.shu_ju.yong_hu.mo_ren_xing_bie).toBeNull()
    const 更新 = 更新语句参数()
    expect(更新).toHaveLength(1)
    expect(String(更新[0][0])).toContain('"默认性别" = $1')
    expect((更新[0][1] as unknown[])[0]).toBeNull()
  })

  it('下划线字段名同样能清空默认对象性别', async () => {
    const 响应 = await request(建应用())
      .post(请求路径('设置默认对象性别'))
      .send({ mo_ren_dui_xiang_xing_bie: null })

    expect(响应.status).toBe(200)
    expect(响应.body.cheng_gong).toBe(true)
    const 更新 = 更新语句参数()
    expect(更新).toHaveLength(1)
    expect(String(更新[0][0])).toContain('"目标性别" = $1')
    expect((更新[0][1] as unknown[])[0]).toBeNull()
  })

  it('字段完全没出现仍按缺参 400，不落库', async () => {
    const 应用 = 建应用()
    const 自身 = await request(应用).post(请求路径('设置默认性别')).send({})
    const 对象 = await request(应用).post(请求路径('设置默认对象性别')).send({ qingQiu: 1 })

    expect(自身.status).toBe(400)
    expect(对象.status).toBe(400)
    expect(自身.body.cheng_gong).toBe(false)
    expect(对象.body.cheng_gong).toBe(false)
    expect(更新语句参数()).toHaveLength(0)
  })

  it('不可识别的字符串仍按 400 拒绝，不落库', async () => {
    const 应用 = 建应用()
    const 自身 = await request(应用).post(请求路径('设置默认性别')).send({ moRenXingBie: 'zhongxing' })
    const 对象 = await request(应用)
      .post(请求路径('设置默认对象性别'))
      .send({ moRenDuiXiangXingBie: '未知' })

    expect(自身.status).toBe(400)
    expect(对象.status).toBe(400)
    expect(自身.body.cheng_gong).toBe(false)
    expect(对象.body.cheng_gong).toBe(false)
    expect(更新语句参数()).toHaveLength(0)
  })

  it('非字符串脏值不会被当成清空，直接 400', async () => {
    const 响应 = await request(建应用()).post(请求路径('设置默认性别')).send({ moRenXingBie: 123 })

    expect(响应.status).toBe(400)
    expect(更新语句参数()).toHaveLength(0)
  })

  it('合法字符串照旧归一落库', async () => {
    const 应用 = 建应用()
    const 自身 = await request(应用).post(请求路径('设置默认性别')).send({ moRenXingBie: 'male' })
    const 对象 = await request(应用)
      .post(请求路径('设置默认对象性别'))
      .send({ moRenDuiXiangXingBie: 'nv' })

    expect(自身.status).toBe(200)
    expect(对象.status).toBe(200)
    const 更新 = 更新语句参数()
    expect(更新).toHaveLength(2)
    expect((更新[0][1] as unknown[])[0]).toBe('male')
    expect((更新[1][1] as unknown[])[0]).toBe('女')
  })
})
