import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const huanJing = vi.hoisted(() => ({
  tiJiao: vi.fn(),
  quJiaoSeSuoYou: vi.fn(),
  shuJuKu: vi.fn(async () => ({ rows: [] })),
}))

vi.mock('../../数据库', () => ({
  数据库: { query: (...canShu: unknown[]) => huanJing.shuJuKu(...(canShu as [])) },
}))

vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    decr: vi.fn(async () => 0),
    call: vi.fn(async () => [1, 60000]),
    status: 'ready',
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  daiRongDuanZhiXing: vi.fn(async (_jian: string, zhiXing: () => Promise<unknown>) => zhiXing()),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: vi.fn(() => null),
  sheZhiIo: vi.fn(),
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuYouXiJieJu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))

vi.mock('../../middleware/限流', () => ({
  liaoTianXianLiu: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
  aiQingQiuXianLiu: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
}))

vi.mock('../../services/视频生成', () => ({
  tiJiaoShiPinShengCheng: (...canShu: unknown[]) => huanJing.tiJiao(...(canShu as [])),
}))

vi.mock('../../services/消息', async (importOriginal) => {
  const yuan = await importOriginal<typeof import('../../services/消息')>()
  return {
    ...yuan,
    取角色所有者: (...canShu: unknown[]) => huanJing.quJiaoSeSuoYou(...(canShu as [])),
  }
})

import luYou from '../消息'

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = '22222222-2222-4222-8222-222222222222'

function 造应用(yongHu: { 用户ID: string } | null = { 用户ID }) {
  const yingYong = express()
  yingYong.use(express.json())
  yingYong.use((qingQiu, _xiangYing, xiaYiBu) => {
    qingQiu.url = decodeURIComponent(qingQiu.url)
    if (yongHu) (qingQiu as unknown as { yong_hu: { 用户ID: string } }).yong_hu = yongHu
    xiaYiBu()
  })
  yingYong.use('/api/聊天', luYou)
  return yingYong
}

beforeEach(() => {
  vi.clearAllMocks()
  huanJing.quJiaoSeSuoYou.mockResolvedValue({ yong_hu_id: 用户ID })
  huanJing.tiJiao.mockResolvedValue({ cheng_gong: true, task_id: 'task-1', zhuang_tai: 'PENDING' })
})

describe('POST /会话/:huiHuaId/生成视频', () => {
  it('受理成功返回 202 与 task_id，透传 prompt/时长/比例', async () => {
    const xiangYing = await request(造应用())
      .post(`/api/聊天/会话/${角色ID}/生成视频`)
      .send({ prompt: '傍晚的海边', duration: 5, ratio: '9:16' })
    expect(xiangYing.status).toBe(202)
    expect(xiangYing.body.cheng_gong).toBe(true)
    expect(xiangYing.body.shu_ju).toEqual({ task_id: 'task-1', zhuang_tai: 'PENDING' })
    expect(huanJing.tiJiao).toHaveBeenCalledWith({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '傍晚的海边',
      shi_chang_miao: 5,
      bi_li: '9:16',
      lai_yuan: 'wanjia',
    })
  })

  it('兼容旧字段 tiShiCi 与字符串时长', async () => {
    const xiangYing = await request(造应用())
      .post(`/api/聊天/会话/${角色ID}/生成视频`)
      .send({ tiShiCi: '一只猫', duration: '6' })
    expect(xiangYing.status).toBe(202)
    expect(huanJing.tiJiao).toHaveBeenCalledWith(
      expect.objectContaining({ ti_shi_ci: '一只猫', shi_chang_miao: '6', bi_li: '' }),
    )
  })

  it('未登录返回 401', async () => {
    const xiangYing = await request(造应用(null))
      .post(`/api/聊天/会话/${角色ID}/生成视频`)
      .send({ prompt: '一只猫' })
    expect(xiangYing.status).toBe(401)
    expect(huanJing.tiJiao).not.toHaveBeenCalled()
  })

  it('非本人角色返回 403', async () => {
    huanJing.quJiaoSeSuoYou.mockResolvedValue({ yong_hu_id: '99999999-9999-4999-8999-999999999999' })
    const xiangYing = await request(造应用())
      .post(`/api/聊天/会话/${角色ID}/生成视频`)
      .send({ prompt: '一只猫' })
    expect(xiangYing.status).toBe(403)
    expect(huanJing.tiJiao).not.toHaveBeenCalled()
  })

  it('参数校验失败、额度用完、并发中分别透传 400/429/409 与提示', async () => {
    huanJing.tiJiao.mockResolvedValueOnce({
      cheng_gong: false,
      cuo_wu_ma: 'SHI_PIN_TI_SHI_CI_WEI_KONG',
      ti_shi: '先说说想生成什么画面吧',
      zhuang_tai_ma: 400,
    })
    const kong = await request(造应用())
      .post(`/api/聊天/会话/${角色ID}/生成视频`)
      .send({ prompt: '' })
    expect(kong.status).toBe(400)
    expect(kong.body.ti_shi).toBe('先说说想生成什么画面吧')

    huanJing.tiJiao.mockResolvedValueOnce({
      cheng_gong: false,
      cuo_wu_ma: 'SHI_PIN_PEI_E_YONG_JIN',
      ti_shi: '今日生成额度已用完，明天再试',
      zhuang_tai_ma: 429,
    })
    const peiE = await request(造应用())
      .post(`/api/聊天/会话/${角色ID}/生成视频`)
      .send({ prompt: '一只猫' })
    expect(peiE.status).toBe(429)

    huanJing.tiJiao.mockResolvedValueOnce({
      cheng_gong: false,
      cuo_wu_ma: 'SHI_PIN_REN_WU_JIN_XING_ZHONG',
      ti_shi: '上一条视频还在生成，请稍等一会儿',
      zhuang_tai_ma: 409,
    })
    const bingFa = await request(造应用())
      .post(`/api/聊天/会话/${角色ID}/生成视频`)
      .send({ prompt: '一只猫' })
    expect(bingFa.status).toBe(409)
  })
})
