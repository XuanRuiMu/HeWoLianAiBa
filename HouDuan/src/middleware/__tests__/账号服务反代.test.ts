import express from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { 创建账号服务反代, 读取账号服务地址 } from '../账号服务反代'

function 建应用(基址: string) {
  const 应用 = express()
  应用.use(express.json())
  应用.use((请求, _响应, 下一步) => {
    请求.url = decodeURI(请求.url)
    下一步()
  })
  应用.use('/api/认证', 创建账号服务反代(基址))
  return 应用
}

describe('账号服务反代', () => {
  const 原始fetch = globalThis.fetch

  beforeEach(() => {
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ cheng_gong: true, 来源: '账号服务' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })) as unknown as typeof fetch
  })

  afterEach(() => {
    globalThis.fetch = 原始fetch
    vi.restoreAllMocks()
  })

  it('把 /api/认证/* 原样转到账号服务，并带上服务端算出的真实 IP', async () => {
    const 响应 = await request(建应用('http://127.0.0.1:3200'))
      .post('/api/认证/登录')
      .set('authorization', 'Bearer test-token')
      .send({ shouJiHao: '+8613800138000', miMa: 'Abcd1234' })
    expect(响应.status).toBe(200)
    expect(响应.body.来源).toBe('账号服务')
    const 调用 = (globalThis.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]
    expect(String(调用[0])).toBe('http://127.0.0.1:3200' + encodeURI('/认证/登录'))
    const 选项 = 调用[1] as { method: string; headers: Record<string, string>; body: string }
    expect(选项.method).toBe('POST')
    expect(选项.headers['x-real-ip']).toBe('127.0.0.1')
    expect(选项.headers.authorization).toBe('Bearer test-token')
    expect(JSON.parse(选项.body)).toEqual({ shouJiHao: '+8613800138000', miMa: 'Abcd1234' })
  })

  it('基址带尾斜杠也不会拼出双斜杠', async () => {
    await request(建应用('http://127.0.0.1:3200/'))
      .get('/api/认证/检查手机')
      .query({ shouJiHao: '+8613800138000' })
    const 调用 = (globalThis.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]
    expect(String(调用[0])).toBe('http://127.0.0.1:3200' + encodeURI('/认证/检查手机') + '?shouJiHao=%2B8613800138000')
  })

  it('上游不可达时回 503 且不裸奔 200', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new Error('connect ECONNREFUSED')
    }) as unknown as typeof fetch
    const 响应 = await request(建应用('http://127.0.0.1:3200')).post('/api/认证/发送码').send({ shouJiHao: '+8613800138000' })
    expect(响应.status).toBe(503)
    expect(响应.body.cheng_gong).toBe(false)
    expect(响应.body.code).toBe('SERVICE_UNAVAILABLE')
  })
})

describe('读取账号服务地址', () => {
  const 原值 = process.env.ZHANG_HAO_FU_WU_DI_ZHI

  afterEach(() => {
    if (原值 === undefined) delete process.env.ZHANG_HAO_FU_WU_DI_ZHI
    else process.env.ZHANG_HAO_FU_WU_DI_ZHI = 原值
  })

  it('缺地址时启动即失败，不再静默回到进程内实现', () => {
    delete process.env.ZHANG_HAO_FU_WU_DI_ZHI
    expect(() => 读取账号服务地址()).toThrow(/ZHANG_HAO_FU_WU_DI_ZHI/)
    process.env.ZHANG_HAO_FU_WU_DI_ZHI = '   '
    expect(() => 读取账号服务地址()).toThrow(/ZHANG_HAO_FU_WU_DI_ZHI/)
  })

  it('有地址时去掉首尾空白与尾斜杠', () => {
    process.env.ZHANG_HAO_FU_WU_DI_ZHI = '  http://127.0.0.1:3200/  '
    expect(读取账号服务地址()).toBe('http://127.0.0.1:3200')
  })
})
