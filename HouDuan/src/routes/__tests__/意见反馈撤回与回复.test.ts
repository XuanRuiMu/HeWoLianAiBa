import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { 查询, 日志记录, 内存存储库 } = vi.hoisted(() => ({
  查询: vi.fn(),
  日志记录: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  内存存储库: new Map<string, Map<string, { totalHits: number; resetTime: Date }>>(),
}))

vi.mock('../../数据库', () => ({
  数据库: {
    query: 查询,
    connect: vi.fn(async () => ({ release: () => undefined, query: vi.fn() })),
  },
}))
vi.mock('../../redis', () => ({
  redis: {
    status: 'ready',
    call: vi.fn(),
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: 日志记录,
  jiLuAIJiLu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('rate-limit-redis', () => {
  let ciShu = 0

  class CunChu {
    private ku: Map<string, { totalHits: number; resetTime: Date }>

    constructor() {
      ciShu += 1
      const mingCheng = `ku-${ciShu}`
      if (!内存存储库.has(mingCheng)) 内存存储库.set(mingCheng, new Map())
      this.ku = 内存存储库.get(mingCheng) as Map<string, { totalHits: number; resetTime: Date }>
    }

    init(_canShu: unknown): void {}

    async increment(jian: string) {
      const xianZai = Date.now()
      const jiLu = this.ku.get(jian)
      if (!jiLu || jiLu.resetTime.getTime() <= xianZai) {
        this.ku.set(jian, { totalHits: 1, resetTime: new Date(xianZai + 600000) })
        return { totalHits: 1, resetTime: new Date(xianZai + 600000) }
      }
      jiLu.totalHits += 1
      return { totalHits: jiLu.totalHits, resetTime: jiLu.resetTime }
    }

    async decrement(jian: string) {
      const jiLu = this.ku.get(jian)
      if (jiLu && jiLu.totalHits > 0) jiLu.totalHits -= 1
    }

    async resetKey(jian: string) {
      this.ku.delete(jian)
    }
  }

  return { RedisStore: CunChu }
})

import luYou from '../意见反馈'
import { huoQuFanKuiLieBiao } from '../../services/意见反馈'

const ZhengWen = '这是一条足够长的反馈正文，用来验证撤回与回复链路'

function chuangJianYingYong(yongHu: string | null) {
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

function jiaHang(zhi: Record<string, unknown> = {}) {
  return {
    ID: '99999999-9999-4999-8999-999999999999',
    用户ID: '11111111-1111-4111-8111-111111111111',
    页面标识: 'liaoTian',
    分类: 'aiLiaoTian',
    满意度: 4,
    正文: ZhengWen,
    标签: [],
    消息引用: [],
    表情包引用: [],
    设备信息: {},
    状态: 'xinJian',
    管理备注: null,
    回复已读时间: null,
    创建时间: '2026-12-01T00:00:00.000Z',
    更新时间: '2026-12-01T00:00:00.000Z',
    ...zhi,
  }
}

let yongHuXuHao = 0

function xinYongHu(): string {
  yongHuXuHao += 1
  const wei = String(yongHuXuHao).padStart(12, '0')
  return `22222222-2222-4222-8222-${wei}`
}

beforeEach(() => {
  查询.mockReset()
  日志记录.info.mockReset()
  日志记录.error.mockReset()
})

describe('撤回我的反馈', () => {
  it('撤回自己的待处理反馈写入已撤回状态', async () => {
    const yongHu = xinYongHu()
    const fanKuiId = '77777777-7777-4777-8777-777777777777'
    查询.mockResolvedValueOnce({ rows: [jiaHang({ ID: fanKuiId, 状态: 'yiCheHui' })], rowCount: 1 })
    const xiangYing = await request(chuangJianYingYong(yongHu))
      .post(`/反馈/我的/${fanKuiId}/撤回`)
      .send({})

    expect(xiangYing.status).toBe(200)
    expect(xiangYing.body.cheng_gong).toBe(true)
    expect(xiangYing.body.shu_ju.zhuang_tai).toBe('yiCheHui')
    expect(查询).toHaveBeenCalledTimes(1)
    const [yuJu, canShu] = 查询.mock.calls[0] as [string, unknown[]]
    expect(yuJu).toContain('UPDATE "意见反馈"')
    expect(yuJu).toContain('"管理备注" IS NULL')
    expect(canShu[1]).toBe(fanKuiId)
    expect(canShu[2]).toBe(yongHu)
    expect(canShu[3]).toBe('xinJian')
    expect(日志记录.info).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(日志记录.info.mock.calls[0])).not.toContain(ZhengWen)
  })

  it('撤回别人的反馈返回 404 且不改任何行', async () => {
    const yongHu = xinYongHu()
    const fanKuiId = '88888888-8888-4888-8888-888888888888'
    查询
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
    const xiangYing = await request(chuangJianYingYong(yongHu))
      .post(`/反馈/我的/${fanKuiId}/撤回`)
      .send({})

    expect(xiangYing.status).toBe(404)
    expect(xiangYing.body.cheng_gong).toBe(false)
    expect(xiangYing.body.cuo_wu_ma).toBe('RESOURCE_NOT_FOUND')
    const [xuanZeYuJu, xuanZeCanShu] = 查询.mock.calls[1] as [string, unknown[]]
    expect(xuanZeYuJu).toContain('WHERE f."ID" = $1 AND f."用户ID" = $2')
    expect(xuanZeCanShu[1]).toBe(yongHu)
  })

  it('已被管理员回复的反馈不能撤回并返回冲突码', async () => {
    const yongHu = xinYongHu()
    const fanKuiId = '66666666-6666-4666-8666-666666666666'
    查询
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({
        rows: [jiaHang({ ID: fanKuiId, 状态: 'yiJieJue', 管理备注: '已经处理好了' })],
        rowCount: 1,
      })
    const xiangYing = await request(chuangJianYingYong(yongHu))
      .post(`/反馈/我的/${fanKuiId}/撤回`)
      .send({})

    expect(xiangYing.status).toBe(409)
    expect(xiangYing.body.cuo_wu_ma).toBe('RESOURCE_CONFLICT')
    expect(xiangYing.body.ti_shi).toContain('撤回')
    expect(查询).toHaveBeenCalledTimes(2)
  })

  it('重复撤回同一条直接成功且不再写库', async () => {
    const yongHu = xinYongHu()
    const fanKuiId = '55555555-5555-4555-8555-555555555555'
    查询
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({
        rows: [jiaHang({ ID: fanKuiId, 状态: 'yiCheHui', 更新时间: '2026-12-01T00:30:00.000Z' })],
        rowCount: 1,
      })
    const xiangYing = await request(chuangJianYingYong(yongHu))
      .post(`/反馈/我的/${fanKuiId}/撤回`)
      .send({})

    expect(xiangYing.status).toBe(200)
    expect(xiangYing.body.shu_ju.zhuang_tai).toBe('yiCheHui')
    expect(查询).toHaveBeenCalledTimes(2)
    expect((查询.mock.calls[1] as [string])[0]).toContain('SELECT')
    expect((查询.mock.calls[1] as [string])[0]).not.toContain('UPDATE')
  })

  it('未登录撤回返回 401 且不写库', async () => {
    const xiangYing = await request(chuangJianYingYong(null))
      .post('/反馈/我的/44444444-4444-4444-8444-444444444444/撤回')
      .send({})
    expect(xiangYing.status).toBe(401)
    expect(查询).not.toHaveBeenCalled()
  })

  it('编号不是 UUID 时返回 400 且不写库', async () => {
    const xiangYing = await request(chuangJianYingYong(xinYongHu()))
      .post('/反馈/我的/随便一个编号/撤回')
      .send({})
    expect(xiangYing.status).toBe(400)
    expect(xiangYing.body.cuo_wu_ma).toBe('REQUEST_PARAMETER_INVALID')
    expect(查询).not.toHaveBeenCalled()
  })

  it('同一用户连续撤回超过上限被限流拦下', async () => {
    const yongHu = xinYongHu()
    const fanKuiId = '33333333-3333-4333-8333-333333333333'
    const yingYong = chuangJianYingYong(yongHu)
    const juTi = { rows: [jiaHang({ ID: fanKuiId, 状态: 'yiCheHui' })], rowCount: 1 }
    let zuiHouZhuangTai = 0
    for (let ci = 0; ci < 11; ci += 1) {
      查询.mockResolvedValueOnce(juTi)
      const xiangYing = await request(yingYong).post(`/反馈/我的/${fanKuiId}/撤回`).send({})
      zuiHouZhuangTai = xiangYing.status
      if (ci === 10) {
        expect(xiangYing.body.cuo_wu_ma).toBe('RATE_LIMITED')
      } else {
        expect(xiangYing.status).toBe(200)
      }
    }
    expect(zuiHouZhuangTai).toBe(429)
  })
})

describe('我的反馈列表展示管理员回复', () => {
  it('带出回复内容、回复时间与未读标记', async () => {
    查询
      .mockResolvedValueOnce({ rows: [{ zong_shu: '1' }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          jiaHang({
            状态: 'yiJieJue',
            管理备注: '已经修好了',
            hui_fu_tong_zhi_id: 'abcdefab-1111-4111-8111-abcdefabcdef',
            hui_fu_shi_jian: '2026-12-02T08:00:00.000Z',
            hui_fu_yi_du: false,
          }),
        ],
        rowCount: 1,
      })
    const xiangYing = await request(chuangJianYingYong(xinYongHu())).get('/反馈/我的')
    expect(xiangYing.status).toBe(200)
    const xiang = xiangYing.body.shu_ju.lie_biao[0]
    expect(xiang.guan_li_bei_zhu).toBe('已经修好了')
    expect(xiang.hui_fu_shi_jian).toBe('2026-12-02T08:00:00.000Z')
    expect(xiang.hui_fu_tong_zhi_id).toBe('abcdefab-1111-4111-8111-abcdefabcdef')
    expect(xiang.hui_fu_wei_du).toBe(true)
    const [lieBiaoYuJu] = 查询.mock.calls[1] as [string]
    expect(lieBiaoYuJu).toContain('LEFT JOIN LATERAL')
    expect(lieBiaoYuJu).toContain('n."关联反馈ID" = f."ID"')
  })

  it('关联通知已读时不再显示未读', async () => {
    查询
      .mockResolvedValueOnce({ rows: [{ zong_shu: '1' }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          jiaHang({
            状态: 'yiJieJue',
            管理备注: '已经修好了',
            hui_fu_tong_zhi_id: 'abcdefab-1111-4111-8111-abcdefabcdef',
            hui_fu_shi_jian: '2026-12-02T08:00:00.000Z',
            hui_fu_yi_du: true,
          }),
        ],
        rowCount: 1,
      })
    const xiangYing = await request(chuangJianYingYong(xinYongHu())).get('/反馈/我的')
    const xiang = xiangYing.body.shu_ju.lie_biao[0]
    expect(xiang.hui_fu_wei_du).toBe(false)
    expect(xiang.hui_fu_shi_jian).toBe('2026-12-02T08:00:00.000Z')
  })

  it('没有关联通知时按回复已读时间兜底', async () => {
    查询
      .mockResolvedValueOnce({ rows: [{ zong_shu: '1' }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          jiaHang({
            状态: 'yiJieJue',
            管理备注: '已经修好了',
            回复已读时间: null,
            hui_fu_shi_jian: null,
          }),
        ],
        rowCount: 1,
      })
    const weiDu = await request(chuangJianYingYong(xinYongHu())).get('/反馈/我的')
    expect(weiDu.body.shu_ju.lie_biao[0].hui_fu_wei_du).toBe(true)
    expect(weiDu.body.shu_ju.lie_biao[0].hui_fu_shi_jian).toBe('2026-12-01T00:00:00.000Z')

    查询.mockReset()
    查询
      .mockResolvedValueOnce({ rows: [{ zong_shu: '1' }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          jiaHang({ 状态: 'yiJieJue', 管理备注: '已经修好了', 回复已读时间: '2026-12-03T00:00:00.000Z' }),
        ],
        rowCount: 1,
      })
    const yiDu = await request(chuangJianYingYong(xinYongHu())).get('/反馈/我的')
    expect(yiDu.body.shu_ju.lie_biao[0].hui_fu_wei_du).toBe(false)
  })
})

describe('标记反馈回复已读', () => {
  it('校验归属后把关联通知一起标为已读', async () => {
    const yongHu = xinYongHu()
    const fanKuiId = '12121212-1212-4212-8212-121212121212'
    查询
      .mockResolvedValueOnce({ rows: [{ ID: fanKuiId }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [{ ID: 'abcdefab-1111-4111-8111-abcdefabcdef' }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [], rowCount: 1 })
    const xiangYing = await request(chuangJianYingYong(yongHu))
      .put(`/反馈/我的/${fanKuiId}/已读`)
      .send({})

    expect(xiangYing.status).toBe(200)
    expect(xiangYing.body.shu_ju.yi_du_shu).toBe(1)
    const [tongZhiYuJu, tongZhiCanShu] = 查询.mock.calls[1] as [string, unknown[]]
    expect(tongZhiYuJu).toContain('UPDATE "通知"')
    expect(tongZhiYuJu).toContain('"关联反馈ID" = $2')
    expect(tongZhiYuJu).toContain('"已读" = false')
    expect(tongZhiCanShu[0]).toBe(yongHu)
    expect(tongZhiCanShu[1]).toBe(fanKuiId)
    const [fanKuiYuJu, fanKuiCanShu] = 查询.mock.calls[2] as [string, unknown[]]
    expect(fanKuiYuJu).toContain('"回复已读时间" = COALESCE')
    expect(fanKuiYuJu).not.toContain('"更新时间"')
    expect(fanKuiCanShu[1]).toBe(yongHu)
  })

  it('别人的反馈标已读返回 404 且不动通知', async () => {
    查询.mockResolvedValueOnce({ rows: [], rowCount: 0 })
    const xiangYing = await request(chuangJianYingYong(xinYongHu()))
      .put('/反馈/我的/13131313-1313-4313-8313-131313131313/已读')
      .send({})
    expect(xiangYing.status).toBe(404)
    expect(查询).toHaveBeenCalledTimes(1)
  })
})

describe('管理端列表默认不展示已撤回', () => {
  it('不传状态时排除已撤回', async () => {
    查询
      .mockResolvedValueOnce({ rows: [{ zong_shu: '0' }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [], rowCount: 1 })
    await huoQuFanKuiLieBiao({})
    const [jiShuYuJu] = 查询.mock.calls[0] as [string]
    expect(jiShuYuJu).toContain(`"状态" <> 'yiCheHui'`)
  })

  it('显式筛选已撤回时按条件查询', async () => {
    查询
      .mockResolvedValueOnce({ rows: [{ zong_shu: '1' }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [], rowCount: 1 })
    await huoQuFanKuiLieBiao({ zhuang_tai: 'yiCheHui' })
    const [jiShuYuJu, canShu] = 查询.mock.calls[0] as [string, unknown[]]
    expect(jiShuYuJu).toContain('f."状态" = $1')
    expect(canShu[0]).toBe('yiCheHui')
  })
})
