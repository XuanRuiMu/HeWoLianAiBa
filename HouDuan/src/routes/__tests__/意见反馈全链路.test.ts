import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { 查询, 日志记录 } = vi.hoisted(() => ({
  查询: vi.fn(),
  日志记录: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

vi.mock('../../数据库', () => ({
  数据库: {
    query: 查询,
    connect: vi.fn(async () => ({ release: () => undefined, query: vi.fn() })),
  },
}))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
  },
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: 日志记录,
  jiLuAIJiLu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('../../middleware/限流', () => ({
  fanKuiXianLiu: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
  fanKuiCheHuiXianLiu: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
  fanKuiYiDuXianLiu: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
}))

import luYou from '../意见反馈'

const YongHu = '11111111-1111-4111-8111-111111111111'
const XinJianId = '99999999-9999-4999-8999-999999999999'

const ZhengWen = '这是一条足够长的反馈正文，用来验证提交链路'

function chuangJianYingYong(yongHu: string | null = YongHu) {
  const yingYong = express()
  yingYong.use(express.json())
  yingYong.use((qingQiu, _xiangYing, xiaYiBu) => {
    if (yongHu) (qingQiu as unknown as { yong_hu?: { 用户ID: string } }).yong_hu = { 用户ID: yongHu }
    xiaYiBu()
  })
  yingYong.use((qingQiu, _xiangYing, xiaYiBu) => {
    qingQiu.url = decodeURI(qingQiu.url)
    xiaYiBu()
  })
  yingYong.use('/反馈', luYou)
  return yingYong
}

function chaRuHang() {
  return {
    ID: XinJianId,
    用户ID: YongHu,
    页面标识: 'liaoTian',
    分类: 'aiLiaoTian',
    满意度: 4,
    正文: ZhengWen,
    标签: ['biaoQianZhongFuFuYan'],
    消息引用: [],
    表情包引用: [],
    设备信息: { yeMian: '/home' },
    状态: 'xinJian',
    管理备注: null,
    创建时间: '2026-12-01T00:00:00.000Z',
    更新时间: '2026-12-01T00:00:00.000Z',
  }
}

beforeEach(() => {
  查询.mockReset()
  日志记录.info.mockReset()
  日志记录.warn.mockReset()
  日志记录.error.mockReset()
})

describe('反馈接口提交链路', () => {
  it('提交合法反馈写入意见反馈表并返回编号', async () => {
    查询.mockResolvedValueOnce({ rows: [chaRuHang()], rowCount: 1 })
    const xiangYing = await request(chuangJianYingYong())
      .post('/反馈')
      .send({
        ye_mian_biao_shi: 'liaoTian',
        fen_lei: 'aiLiaoTian',
        man_yi_du: 4,
        zheng_wen: ZhengWen,
        biao_qian: ['biaoQianZhongFuFuYan'],
        xiao_xi_yin_yong: [],
        biao_qing_bao_yin_yong: [],
        she_bei_xin_xi: { yeMian: '/home', shiKouKuanGao: 1280 },
      })
    expect(xiangYing.status).toBe(200)
    expect(xiangYing.body.cheng_gong).toBe(true)
    expect(xiangYing.body.shu_ju.id).toBe(XinJianId)
    expect(xiangYing.body.shu_ju.zhuang_tai).toBe('xinJian')
    expect(查询).toHaveBeenCalledTimes(1)
    const [yuJu, canShu] = 查询.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain('INSERT INTO "意见反馈"')
    expect(yuJu).toContain('"用户ID"')
    expect(yuJu).toContain('"页面标识"')
    expect(yuJu).toContain('"正文"')
    expect(yuJu).toContain('"消息引用"')
    expect(yuJu).toContain('"表情包引用"')
    expect(yuJu).toContain('"设备信息"')
    expect(yuJu).toContain('RETURNING *')
    expect(canShu[0]).toBe(YongHu)
    expect(canShu[4]).toBe(ZhengWen)
  })

  it('正文不足十字被校验拦下且不写库', async () => {
    const xiangYing = await request(chuangJianYingYong())
      .post('/反馈')
      .send({ ye_mian_biao_shi: 'zhuJieMian', fen_lei: 'qiTa', zheng_wen: '太短了' })
    expect(xiangYing.status).toBe(400)
    expect(xiangYing.body.cheng_gong).toBe(false)
    expect(查询).not.toHaveBeenCalled()
  })

  it('标签与前端使用同一套中文标签键，中文旧字面量被拒', async () => {
    查询.mockResolvedValueOnce({ rows: [chaRuHang()], rowCount: 1 })
    const heFa = await request(chuangJianYingYong())
      .post('/反馈')
      .send({
        ye_mian_biao_shi: 'liaoTian',
        fen_lei: 'aiLiaoTian',
        zheng_wen: ZhengWen,
        biao_qian: ['biaoQianHuiFuZhiLiangCha'],
      })
    expect(heFa.status).toBe(200)
    const [, canShu] = 查询.mock.calls[0] as [string, unknown[]]
    expect(JSON.parse(String(canShu[5]))).toEqual(['biaoQianHuiFuZhiLiangCha'])

    查询.mockClear()
    const cuoWu = await request(chuangJianYingYong())
      .post('/反馈')
      .send({
        ye_mian_biao_shi: 'liaoTian',
        fen_lei: 'aiLiaoTian',
        zheng_wen: ZhengWen,
        biao_qian: ['回复质量差'],
      })
    expect(cuoWu.status).toBe(400)
    expect(查询).not.toHaveBeenCalled()
  })

  it('正文超过一千字被拒绝', async () => {
    const xiangYing = await request(chuangJianYingYong())
      .post('/反馈')
      .send({ ye_mian_biao_shi: 'zhuJieMian', fen_lei: 'qiTa', zheng_wen: '长'.repeat(1001) })
    expect(xiangYing.status).toBe(400)
    expect(查询).not.toHaveBeenCalled()
  })

  it('未登录提交返回 401 且不写库', async () => {
    const xiangYing = await request(chuangJianYingYong(null))
      .post('/反馈')
      .send({ ye_mian_biao_shi: 'zhuJieMian', fen_lei: 'qiTa', zheng_wen: ZhengWen })
    expect(xiangYing.status).toBe(401)
    expect(查询).not.toHaveBeenCalled()
  })

  it('接口日志只记编号与分类，不含正文与设备信息', async () => {
    查询.mockResolvedValueOnce({ rows: [chaRuHang()], rowCount: 1 })
    await request(chuangJianYingYong())
      .post('/反馈')
      .send({
        ye_mian_biao_shi: 'zhuJieMian',
        fen_lei: 'qiTa',
        zheng_wen: ZhengWen,
        she_bei_xin_xi: { yeMian: '/home', ip: '203.0.113.9' },
      })
    expect(日志记录.info).toHaveBeenCalledTimes(1)
    const wenBen = JSON.stringify(日志记录.info.mock.calls[0])
    expect(wenBen).toContain(XinJianId)
    expect(wenBen).not.toContain(ZhengWen)
    expect(wenBen).not.toContain('203.0.113.9')
    expect(wenBen).not.toContain('11111111-1111-4111-8111-111111111111')
  })
})

describe('我的反馈列表', () => {
  it('按页返回并带还有更多标记', async () => {
    查询
      .mockResolvedValueOnce({ rows: [{ zong_shu: '45' }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [chaRuHang()],
        rowCount: 1,
      })
    const xiangYing = await request(chuangJianYingYong()).get('/反馈/我的?yeMa=2')
    expect(xiangYing.status).toBe(200)
    expect(xiangYing.body.shu_ju.lie_biao).toHaveLength(1)
    expect(xiangYing.body.shu_ju.lie_biao[0].id).toBe(XinJianId)
    expect(xiangYing.body.shu_ju.lie_biao[0].zheng_wen_zhai_yao).toBe(ZhengWen)
    expect(xiangYing.body.shu_ju.zong_shu).toBe(45)
    expect(xiangYing.body.shu_ju.ye_ma).toBe(2)
    expect(xiangYing.body.shu_ju.hai_you_geng_duo).toBe(true)
    const [lieBiaoYuJu, lieBiaoCanShu] = 查询.mock.calls[1] as [string, unknown[]]
    expect(lieBiaoYuJu).toContain('WHERE f."用户ID" = $1')
    expect(lieBiaoYuJu).toContain('ORDER BY f."创建时间" DESC')
    expect(lieBiaoCanShu[1]).toBe(20)
    expect(lieBiaoCanShu[2]).toBe(20)
  })

  it('第一页没有更多时不返回还有更多', async () => {
    查询
      .mockResolvedValueOnce({ rows: [{ zong_shu: '1' }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [chaRuHang()], rowCount: 1 })
    const xiangYing = await request(chuangJianYingYong()).get('/反馈/我的')
    expect(xiangYing.status).toBe(200)
    expect(xiangYing.body.shu_ju.hai_you_geng_duo).toBe(false)
    expect(xiangYing.body.shu_ju.ye_ma).toBe(1)
  })

  it('未登录读列表返回 401', async () => {
    const xiangYing = await request(chuangJianYingYong(null)).get('/反馈/我的')
    expect(xiangYing.status).toBe(401)
  })
})
