import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { 发送通知短信, 通道就绪 } = vi.hoisted(() => ({
  发送通知短信: vi.fn(),
  通道就绪: vi.fn(() => ({ jiu_xu: true, yuan_yin: '' })),
}))

vi.mock('../../services/短信', () => ({
  faSongTongZhiDuanXin: 发送通知短信,
  通知短信通道就绪: 通道就绪,
}))

process.env.INTERNAL_TOKEN = 'nei-bu-ling-pai-32-bytes-chang-du-yi-ding-yao-gou'

const { default: 内部短信路由 } = await import('../内部短信')
const { peiZhi } = await import('../../config')

const 有效令牌 = process.env.INTERNAL_TOKEN as string
peiZhi.internalToken = 有效令牌

function 造应用(): express.Express {
  const 应用 = express()
  应用.use(express.json({ limit: '1mb' }))
  应用.use('/nei-bu/duan-xin', 内部短信路由)
  return 应用
}

beforeEach(() => {
  发送通知短信.mockReset()
  通道就绪.mockReset()
  通道就绪.mockReturnValue({ jiu_xu: true, yuan_yin: '' })
})

describe('内部通知短信接口', () => {
  it('没有内部令牌直接 401，不进入发送', async () => {
    const 响应 = await request(造应用())
      .post('/nei-bu/duan-xin/tong-zhi')
      .send({ shou_ji_hao: '16622370059', mo_ban_can_shu: { chan_pin: '和我恋爱吧' } })
    expect(响应.status).toBe(401)
    expect(发送通知短信).not.toHaveBeenCalled()
  })

  it('令牌不对也 401', async () => {
    const 响应 = await request(造应用())
      .post('/nei-bu/duan-xin/tong-zhi')
      .set('x-nei-bu-ling-pai', 'x'.repeat(有效令牌.length))
      .send({ shou_ji_hao: '16622370059', mo_ban_can_shu: { chan_pin: '和我恋爱吧' } })
    expect(响应.status).toBe(401)
    expect(发送通知短信).not.toHaveBeenCalled()
  })

  it('参数缺失或模板参数非法时 400', async () => {
    const 应用 = 造应用()
    const 缺手机号 = await request(应用)
      .post('/nei-bu/duan-xin/tong-zhi')
      .set('x-nei-bu-ling-pai', 有效令牌)
      .send({ mo_ban_can_shu: { chan_pin: '和我恋爱吧' } })
    expect(缺手机号.status).toBe(400)

    const 空模板参数 = await request(应用)
      .post('/nei-bu/duan-xin/tong-zhi')
      .set('x-nei-bu-ling-pai', 有效令牌)
      .send({ shou_ji_hao: '16622370059', mo_ban_can_shu: {} })
    expect(空模板参数.status).toBe(400)

    const 脏键 = await request(应用)
      .post('/nei-bu/duan-xin/tong-zhi')
      .set('x-nei-bu-ling-pai', 有效令牌)
      .send({ shou_ji_hao: '16622370059', mo_ban_can_shu: { 'a b': 'x' } })
    expect(脏键.status).toBe(400)
    expect(发送通知短信).not.toHaveBeenCalled()
  })

  it('通道未就绪时 503，不假装发出去', async () => {
    通道就绪.mockReturnValue({ jiu_xu: false, yuan_yin: 'ALIYUN_SMS_TONG_ZHI_TEMPLATE_CODE 未配置' })
    const 响应 = await request(造应用())
      .post('/nei-bu/duan-xin/tong-zhi')
      .set('x-nei-bu-ling-pai', 有效令牌)
      .send({ shou_ji_hao: '16622370059', mo_ban_can_shu: { chan_pin: '和我恋爱吧' } })
    expect(响应.status).toBe(503)
    expect(发送通知短信).not.toHaveBeenCalled()
  })

  it('发送成功回传请求编号与业务编号', async () => {
    发送通知短信.mockResolvedValueOnce({
      cheng_gong: true,
      cuo_wu_ma: '',
      ti_shi: '',
      qing_qiu_id: 'REQ-9',
      ye_wu_id: 'BIZ-9',
    })
    const 响应 = await request(造应用())
      .post('/nei-bu/duan-xin/tong-zhi')
      .set('x-nei-bu-ling-pai', 有效令牌)
      .send({ shou_ji_hao: '16622370059', mo_ban_can_shu: { chan_pin: '和我恋爱吧' } })
    expect(响应.status).toBe(200)
    expect(响应.body.cheng_gong).toBe(true)
    expect(响应.body.shu_ju).toMatchObject({ qing_qiu_id: 'REQ-9', ye_wu_id: 'BIZ-9' })
    expect(发送通知短信).toHaveBeenCalledWith('16622370059', { chan_pin: '和我恋爱吧' })
  })

  it('发送失败回 502 而不是 200', async () => {
    发送通知短信.mockResolvedValueOnce({
      cheng_gong: false,
      cuo_wu_ma: 'NEI_BU_CUO_WU',
      ti_shi: '触发流控',
      qing_qiu_id: 'REQ-10',
      ye_wu_id: '',
    })
    const 响应 = await request(造应用())
      .post('/nei-bu/duan-xin/tong-zhi')
      .set('x-nei-bu-ling-pai', 有效令牌)
      .send({ shou_ji_hao: '16622370059', mo_ban_can_shu: { chan_pin: '和我恋爱吧' } })
    expect(响应.status).toBe(502)
    expect(响应.body.cheng_gong).toBe(false)
  })
})
