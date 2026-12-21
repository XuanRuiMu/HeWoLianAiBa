import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { store, 待确认, 保存, 查详情, 裁决, 硬审 } = vi.hoisted(() => ({
  store: new Map<string, string>(),
  待确认: vi.fn(),
  保存: vi.fn(),
  查详情: vi.fn(),
  裁决: vi.fn(),
  硬审: vi.fn(),
}))

vi.mock('../../数据库', () => ({
  数据库: {
    query: vi.fn(async () => ({ rows: [], rowCount: 0 })),
    connect: vi.fn(async () => ({ release: () => undefined, query: vi.fn() })),
  },
}))

vi.mock('../../redis', () => ({
  store,
  redis: {
    get: vi.fn(async (key: string) => store.get(key) ?? null),
    set: vi.fn(async (key: string, value: string, _a: string, _b: string, _ttl?: number) => {
      store.set(key, value)
      return 'OK'
    }),
    del: vi.fn(async (...keys: string[]) => {
      let n = 0
      for (const k of keys) if (store.delete(k)) n += 1
      return n
    }),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    keys: vi.fn(async () => []),
    hget: vi.fn(async () => null),
    hset: vi.fn(async () => 1),
    sadd: vi.fn(async () => 1),
    smembers: vi.fn(async () => []),
    lrange: vi.fn(async () => []),
  },
}))

vi.mock('../../socket/io', () => ({ huoQuIo: vi.fn(() => null) }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  jiLuAIJiLu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('../../services/角色生成', () => ({
  shengChengJiaoSe: vi.fn(),
  baoCunJiaoSe: 保存,
  qingXiRenSheDuiXiang: (值: Record<string, unknown>) => 值,
  qingXiRenSheWenBen: (值: string) => 值,
  chongZhuZhaXingZiDuan: (值: Record<string, unknown>) => 值,
  touYingWanJiaKeJianJiaoSe: (值: Record<string, unknown>) => 值,
  huanCunDaiQueRenJiaoSe: vi.fn(async () => undefined),
  duQuDaiQueRenWanJiaXingBie: vi.fn(async () => null),
  duQuDaiQueRenJiaoSe: 待确认,
  congTongYongTiShiCiTiQuRenShe: vi.fn(() => ({})),
  anIdChaJiaoSeXiangQing: 查详情,
}))
vi.mock('../../services/人设审核', () => ({
  caiJueRenShe: 裁决,
  renSheJuJueTiShi: (代码: string) => `拒绝：${代码}`,
  shiFouHeFaNianLingShuRu: () => true,
  yingJianRenShe: 硬审,
  NianLingXiaXian: 10,
  NianLingShangXian: 99,
  guiYiRenSheZiDuan: (值: Record<string, unknown> | null | undefined) => 值,
  shenHeZiDuanYiZhi: (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b),
}))
vi.mock('../../services/头像生成', () => ({ 生成角色头像: vi.fn(async () => undefined) }))
vi.mock('../../services/认证', () => ({ 设置默认性别: vi.fn(async () => undefined) }))
vi.mock('../../middleware/输入验证', () => ({
  性别验证中间件: (_请求: unknown, _响应: unknown, 下一步: () => void) => 下一步(),
}))

import 角色路由 from '../../routes/角色'

const 用户ID = '11111111-1111-4111-8111-111111111111'

function 造应用() {
  const 应用 = express()
  应用.use(express.json())
  应用.use((请求, _响应, 下一步) => {
    ;(请求 as unknown as { yong_hu: { 用户ID: string } }).yong_hu = { 用户ID }
    下一步()
  })
  应用.use((请求, _响应, 下一步) => {
    请求.url = decodeURI(请求.url)
    下一步()
  })
  应用.use('/api/生成角色', 角色路由)
  return 应用
}

const 首次草稿 = {
  id: 'd-1',
  wei_xin_ming: '小玄',
  zhen_shi_ming: '陈玄',
  nian_ling: 24,
  mbti_lei_xing: 'ISTJ',
  xing_bie: '女' as const,
  shi_fou_zha_xing: false,
}

const 客户端伪造 = {
  id: 'fake-1',
  wei_xin_ming: '客户端伪造未审人设',
  zhen_shi_ming: '陈玄',
  nian_ling: 24,
  mbti_lei_xing: 'ENTP',
  xing_bie: '女' as const,
  shi_fou_zha_xing: true,
}

function 写入首次通过记录(): void {
  store.set(
    `shen_he_首次通过:${用户ID}`,
    JSON.stringify({
      jieLun: 'tongGuo',
      审核字段: { wei_xin_ming: '小玄', zhen_shi_ming: '陈玄', nian_ling: 24 },
      创建时间: Date.now(),
    }),
  )
}

beforeEach(() => {
  store.clear()
  待确认.mockReset()
  保存.mockReset()
  查详情.mockReset()
  裁决.mockReset()
  硬审.mockReset()
  保存.mockResolvedValue({ id: 'saved-1' })
  查详情.mockResolvedValue({ id: 'saved-1' })
  硬审.mockReturnValue({ juJue: false })
  裁决.mockResolvedValue({ jieLun: 'tongGuo', baoLiuPianDuan: [], guiYiHou: {} })
})

describe('角色创建审核复用', () => {
  it('首次通过且字段一致时 /确认 跳过模型调用，不调用裁决', async () => {
    待确认.mockResolvedValue(首次草稿)
    写入首次通过记录()
    const 响应 = await request(造应用())
      .post('/api/生成角色/确认')
      .send({ xuanZhongJiaoSe: 首次草稿 })

    expect(响应.status).toBe(200)
    expect(裁决).not.toHaveBeenCalled()
    expect(保存).toHaveBeenCalled()
  })

  it('客户端改动草稿被审字段时必须重审（调用裁决）', async () => {
    待确认.mockResolvedValue(首次草稿)
    写入首次通过记录()
    const 改动草稿 = { ...首次草稿, wei_xin_ming: '被篡改的昵称' }
    const 响应 = await request(造应用())
      .post('/api/生成角色/确认')
      .send({ xuanZhongJiaoSe: 改动草稿 })

    expect(响应.status).toBe(200)
    expect(裁决).toHaveBeenCalled()
  })

  it('无首次审核记录时必须重审', async () => {
    待确认.mockResolvedValue(首次草稿)
    const 响应 = await request(造应用())
      .post('/api/生成角色/确认')
      .send({ xuanZhongJiaoSe: 首次草稿 })

    expect(响应.status).toBe(200)
    expect(裁决).toHaveBeenCalled()
  })

  it('首次审核非通过时必须重审', async () => {
    待确认.mockResolvedValue(首次草稿)
    store.set(
      `shen_he_首次通过:${用户ID}`,
      JSON.stringify({
        jieLun: 'juJue',
        审核字段: { wei_xin_ming: '小玄', zhen_shi_ming: '陈玄', nian_ling: 24 },
        创建时间: Date.now(),
      }),
    )
    const 响应 = await request(造应用())
      .post('/api/生成角色/确认')
      .send({ xuanZhongJiaoSe: 首次草稿 })

    expect(响应.status).toBe(200)
    expect(裁决).toHaveBeenCalled()
  })

  it('客户端伪造未审人设必须重审（FP16 篡改必须重审）', async () => {
    待确认.mockResolvedValue(首次草稿)
    写入首次通过记录()
    const 响应 = await request(造应用())
      .post('/api/生成角色/确认')
      .send({ xuanZhongJiaoSe: 客户端伪造 })

    expect(响应.status).toBe(200)
    expect(裁决).toHaveBeenCalledWith(
      expect.objectContaining({ wei_xin_ming: '小玄', zhen_shi_ming: '陈玄' }),
    )
  })
})
