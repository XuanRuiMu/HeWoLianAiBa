import { beforeEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import type { Response } from 'express'
import request from 'supertest'

const 存在性 = vi.hoisted(() => vi.fn())
const 已删账号ID = '0068231c-fdfe-40f1-a465-7b5d994bf3be'

vi.mock('../../utils/账号存在性', () => ({ zhangHaoCunZai: 存在性 }))

vi.mock('../../utils/jwt', () => ({
  yanZhengLingPai: () => ({ 用户ID: 已删账号ID, iat: 1, qianFaHaoMiao: 1 }),
  lingPaiShiFouYiCheXiao: async () => false,
}))

vi.mock('../../redis', () => ({
  redis: { get: async () => null },
  redisRongDuanShiFouKaiLu: () => true,
  daiRongDuanZhiXing: async (_jian: string, zhiXing: () => Promise<unknown>) => zhiXing(),
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: { warn: () => {}, error: () => {}, info: () => {} },
}))

vi.mock('../../config/translations', () => ({
  huoQuFanYi: () => '登录状态已失效，请重新登录',
}))

vi.mock('../../utils/xiangying', () => ({
  shiBaiXiangYing: (响应: Response, 状态码: number, 提示: string, 错误码: string) => {
    响应.status(状态码).json({ cheng_gong: false, code: 错误码, ti_shi: 提示 })
  },
}))

import { renZhengZhongJianJian } from '../认证'

function 建应用() {
  const 应用 = express()
  应用.use(renZhengZhongJianJian)
  应用.get('/api/zhang-hao', (_qingQiu, 响应: Response) => 响应.status(204).end())
  return 应用
}

beforeEach(() => {
  存在性.mockReset()
})

describe('认证中间件：账号已删除的旧令牌不得放进业务路由', () => {
  it('账号不存在时返回 401 会话失效，而不是 404 或 500', async () => {
    存在性.mockResolvedValue(false)
    const 响应 = await request(建应用())
      .get('/api/zhang-hao')
      .set('Authorization', 'Bearer jiu-ling-pai')
    expect(响应.status).toBe(401)
    expect(响应.body.code).toBe('AUTHENTICATION_REQUIRED')
    expect(响应.body.ti_shi).toBe('登录状态已失效，请重新登录')
  })

  it('账号存在性按令牌里的用户ID校验', async () => {
    存在性.mockResolvedValue(true)
    await request(建应用()).get('/api/zhang-hao').set('Authorization', 'Bearer jiu-ling-pai')
    expect(存在性).toHaveBeenCalledWith(已删账号ID)
  })

  it('账号仍存在时正常放行', async () => {
    存在性.mockResolvedValue(true)
    const 响应 = await request(建应用())
      .get('/api/zhang-hao')
      .set('Authorization', 'Bearer xin-ling-pai')
    expect(响应.status).toBe(204)
  })
})
