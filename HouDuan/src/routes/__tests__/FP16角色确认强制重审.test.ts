import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { 待确认, 保存, 查详情, 裁决, 硬审 } = vi.hoisted(() => ({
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
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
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
}))
vi.mock('../../services/头像生成', () => ({ 生成角色头像: vi.fn(async () => undefined) }))
vi.mock('../../services/认证', () => ({ 设置默认性别: vi.fn(async () => undefined) }))
vi.mock('../../middleware/输入验证', () => ({
  性别验证中间件: (_请求: unknown, _响应: unknown, 下一步: () => void) => 下一步(),
}))

import 角色路由 from '../角色'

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

const 草稿 = {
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

beforeEach(() => {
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

describe('POST /角色/确认 必须回到本人草稿并重跑人设审核', () => {
  it('没有本人草稿时拒绝，客户端传来的对象不落地', async () => {
    待确认.mockResolvedValue(null)
    const 响应 = await request(造应用())
      .post('/api/生成角色/确认')
      .send({ xuanZhongJiaoSe: 客户端伪造 })

    expect(响应.status).toBe(400)
    expect(裁决).not.toHaveBeenCalled()
    expect(保存).not.toHaveBeenCalled()
  })

  it('有草稿时只审草稿的人设字段，不采信客户端传来的对象', async () => {
    待确认.mockResolvedValue(草稿)
    const 响应 = await request(造应用())
      .post('/api/生成角色/确认')
      .send({ xuanZhongJiaoSe: 客户端伪造 })

    expect(响应.status).toBe(200)
    expect(硬审).toHaveBeenCalledWith(
      expect.objectContaining({ wei_xin_ming: '小玄', zhen_shi_ming: '陈玄', nian_ling: 24 }),
    )
    expect(裁决).toHaveBeenCalledWith(
      expect.objectContaining({ wei_xin_ming: '小玄', zhen_shi_ming: '陈玄' }),
    )
    const 保存的 = 保存.mock.calls[0][1] as Record<string, unknown>
    expect(保存的.wei_xin_ming).toBe('小玄')
    expect(保存的.mbti_lei_xing).toBe('ISTJ')
    expect(JSON.stringify(保存的)).not.toContain('客户端伪造未审人设')
  })

  it('重跑审核被拒时整局不落地', async () => {
    待确认.mockResolvedValue(草稿)
    裁决.mockResolvedValue({ jieLun: 'juJue', yuanYinMa: 'feiRenWuMiaoShu', baoLiuPianDuan: [], guiYiHou: {} })
    const 响应 = await request(造应用())
      .post('/api/生成角色/确认')
      .send({ xuanZhongJiaoSe: 草稿 })

    expect(响应.status).toBe(400)
    expect(响应.body.cuo_wu_ma).toBe('ROLE_GENERATION_PERSONA_REJECTED')
    expect(保存).not.toHaveBeenCalled()
  })
})
