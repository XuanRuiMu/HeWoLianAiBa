import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const 执行桩 = vi.hoisted(() => vi.fn())

vi.mock('../../config', async () => {
  const 真 = await vi.importActual<typeof import('../../config')>('../../config')
  return { ...真, peiZhi: { ...真.peiZhi, internalToken: 'nei-bu-ce-shi-ling-pai-1234567890' } }
})
vi.mock('../../services/注销收尾', () => ({ 执行注销收尾: 执行桩 }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import 路由 from '../账号事件'

const 应用 = express()
应用.use((请求, _响应, 下一步) => {
  请求.url = decodeURI(请求.url)
  下一步()
})
应用.use(express.json())
应用.use('/nei-bu/zhang-hao', 路由)

const 令牌 = 'nei-bu-ce-shi-ling-pai-1234567890'
const 用户ID = '11111111-2222-4333-8444-555555555555'
const 合法哈希 = 'AB'.repeat(32)

function 发(体: Record<string, unknown>, 头: Record<string, string> = {}) {
  return request(应用).post('/nei-bu/zhang-hao/事件').set(头).send(体)
}

beforeEach(() => {
  执行桩.mockReset()
  执行桩.mockResolvedValue({ 断开连接数: 0, 删除媒体数: 0, 清理Redis键数: 0 })
})

describe('/nei-bu/zhang-hao/事件 鉴别', () => {
  it('缺内部令牌返回 401，且不触达注销收尾', async () => {
    const 响应 = await 发({ 事件: '注销收尾', 用户ID })
    expect(响应.status).toBe(401)
    expect(执行桩).not.toHaveBeenCalled()
  })

  it('令牌错误返回 401', async () => {
    const 响应 = await 发({ 事件: '注销收尾', 用户ID }, { 'x-nei-bu-ling-pai': 'wrong-token' })
    expect(响应.status).toBe(401)
    expect(执行桩).not.toHaveBeenCalled()
  })
})

describe('/nei-bu/zhang-hao/事件 入参', () => {
  it('用户ID 必须是 uuid', async () => {
    const 响应 = await 发({ 事件: '注销收尾', 用户ID: '../删库' }, { 'x-nei-bu-ling-pai': 令牌 })
    expect(响应.status).toBe(400)
    expect(执行桩).not.toHaveBeenCalled()
  })

  it('缺用户ID返回 400', async () => {
    const 响应 = await 发({ 事件: '注销收尾' }, { 'x-nei-bu-ling-pai': 令牌 })
    expect(响应.status).toBe(400)
    expect(执行桩).not.toHaveBeenCalled()
  })

  it('未知事件返回 400', async () => {
    const 响应 = await 发({ 事件: '改密', 用户ID }, { 'x-nei-bu-ling-pai': 令牌 })
    expect(响应.status).toBe(400)
    expect(执行桩).not.toHaveBeenCalled()
  })

  it('待删媒体只保留合法 sha，统一小写并去重', async () => {
    const 响应 = await 发(
      {
        事件: '注销收尾',
        用户ID,
        待删媒体: [合法哈希, ` ${合法哈希.toLowerCase()} `, 'zzz', 42, null, 'a'.repeat(63)],
      },
      { 'x-nei-bu-ling-pai': 令牌 },
    )
    expect(响应.status).toBe(200)
    expect(执行桩).toHaveBeenCalledTimes(1)
    expect(执行桩.mock.calls[0][0]).toBe(用户ID)
    expect(执行桩.mock.calls[0][1]).toEqual([合法哈希.toLowerCase()])
  })

  it('成功时回传收尾计数', async () => {
    执行桩.mockResolvedValue({ 断开连接数: 1, 删除媒体数: 2, 清理Redis键数: 3 })
    const 响应 = await 发({ 事件: '注销收尾', 用户ID, 待删媒体: [] }, { 'x-nei-bu-ling-pai': 令牌 })
    expect(响应.status).toBe(200)
    expect(响应.body?.shu_ju).toMatchObject({ 断开连接数: 1, 删除媒体数: 2, 清理Redis键数: 3 })
  })
})
