import express from 'express'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'

const 部署安全标记 = vi.hoisted(() => ({ 当前: [] as string[] }))

vi.mock('../../数据库', () => ({
  数据库: { query: vi.fn(async () => ({ rows: [] })) },
  tanCeShuJuKuJiuXu: vi.fn(async () => true),
}))

vi.mock('../../redis', () => ({
  redis: { get: vi.fn(async () => null), set: vi.fn(async () => 'OK'), del: vi.fn(async () => 1) },
  tanCeRedisJiuXu: vi.fn(async () => true),
  biaoJiRedisYiTanCeShiBai: vi.fn(),
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
}))

vi.mock('../../启动结构自检', () => ({
  quBuShuAnQuanBiaoJi: () => 部署安全标记.当前,
}))

import { luYou } from '../健康检查'

function 造应用() {
  const 应用 = express()
  应用.use('/api', luYou)
  return 应用
}

describe('/readyz 透出部署安全标记', () => {
  it('库未收口时带上类别标记，便于运维直接看到', async () => {
    部署安全标记.当前 = ['can_liu_lie']
    const 响应 = await request(造应用()).get('/api/readyz')
    expect(响应.body.bu_shu_an_quan).toEqual(['can_liu_lie'])
  })

  it('库已收口时标记为空数组，不是 null', async () => {
    部署安全标记.当前 = []
    const 响应 = await request(造应用()).get('/api/readyz')
    expect(响应.body.bu_shu_an_quan).toEqual([])
  })
})
