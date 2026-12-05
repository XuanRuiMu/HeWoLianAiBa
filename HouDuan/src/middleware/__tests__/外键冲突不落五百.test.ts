import { describe, expect, it, vi } from 'vitest'
import express from 'express'
import request from 'supertest'

vi.mock('../../utils/debug日志', () => ({
  debug日志: { warn: () => {}, error: () => {}, info: () => {} },
}))

import { 全YuZhanCuoWuChuLi } from '../错误处理'

function 建应用(错误: unknown) {
  const 应用 = express()
  应用.get('/x', async () => {
    throw 错误
  })
  应用.use(全YuZhanCuoWuChuLi)
  return 应用
}

describe('全局错误处理：外键冲突不得变成 500', () => {
  it('目标账号已被删除导致的外键冲突回落 404 资源不存在', async () => {
    const 错误 = Object.assign(
      new Error('insert or update on table "用户设置" violates foreign key constraint'),
      { code: '23503' },
    )
    const 响应 = await request(建应用(错误)).get('/x')
    expect(响应.status).toBe(404)
    expect(响应.body.code).toBe('RESOURCE_NOT_FOUND')
  })

  it('其他未知错误仍为 500，不被外键兜底吞掉', async () => {
    const 响应 = await request(建应用(new Error('boom'))).get('/x')
    expect(响应.status).toBe(500)
    expect(响应.body.code).toBe('INTERNAL_ERROR')
  })
})
