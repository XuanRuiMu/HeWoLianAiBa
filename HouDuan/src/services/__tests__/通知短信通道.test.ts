import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { 发送短信 } = vi.hoisted(() => ({ 发送短信: vi.fn() }))

vi.mock('@alicloud/dysmsapi20170525', () => {
  class 假客户端 {
    sendSms = 发送短信
  }
  class 假请求 {
    constructor(公开: Record<string, unknown>) {
      Object.assign(this, 公开)
    }
  }
  return { default: 假客户端, SendSmsRequest: 假请求 }
})

vi.mock('@alicloud/dypnsapi20170525', () => {
  class 假客户端 {}
  class 假请求 {
    constructor(公开: Record<string, unknown>) {
      Object.assign(this, 公开)
    }
  }
  return { default: 假客户端, SendSmsVerifyCodeRequest: 假请求 }
})

process.env.ALIYUN_ACCESS_KEY_ID = 'test-key-id'
process.env.ALIYUN_ACCESS_KEY_SECRET = 'test-key-secret'
process.env.ALIYUN_SMS_SIGN_NAME = '恒锐创岳'
process.env.ALIYUN_SMS_TONG_ZHI_TEMPLATE_CODE = 'SMS_000001'
process.env.ALIYUN_SMS_TONG_ZHI_SIGN_NAME = '燃烧之陨'
process.env.ALIYUN_SMS_PROVIDER = 'dysms'

const { faSongTongZhiDuanXin, 通知短信通道就绪 } = await import('../短信')
const { peiZhi } = await import('../../config')
const { debug日志 } = await import('../../utils/debug日志')

// 配置对象在模块加载时就定好，测试里直接改写内存配置，避免依赖 .env 真实值
peiZhi.duanXin.fangWenMiYaoId = 'test-key-id'
peiZhi.duanXin.fangWenMiYaoMiMa = 'test-key-secret'
peiZhi.duanXin.tongZhiQianMing = '燃烧之陨'
peiZhi.duanXin.tongZhiMoBanDaiMa = 'SMS_000001'
peiZhi.duanXin.gongYingShang = 'dysms'

const 原模板 = peiZhi.duanXin.tongZhiMoBanDaiMa
const 原供应商 = peiZhi.duanXin.gongYingShang

function 成功回执(): unknown {
  return {
    body: {
      Code: 'OK',
      Message: 'OK',
      RequestId: 'REQ-1',
      BizId: 'BIZ-1',
    },
  }
}

beforeEach(() => {
  发送短信.mockReset()
  peiZhi.duanXin.tongZhiMoBanDaiMa = 原模板
  peiZhi.duanXin.gongYingShang = 原供应商
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('通知短信通道就绪判定', () => {
  it('模板缺失时判未就绪并给出原因', () => {
    peiZhi.duanXin.tongZhiMoBanDaiMa = ''
    const 结果 = 通知短信通道就绪()
    expect(结果.jiu_xu).toBe(false)
    expect(结果.yuan_yin).toContain('ALIYUN_SMS_TONG_ZHI_TEMPLATE_CODE')
  })

  it('号码认证通道不能发通知短信', () => {
    peiZhi.duanXin.gongYingShang = 'pnvs'
    const 结果 = 通知短信通道就绪()
    expect(结果.jiu_xu).toBe(false)
    expect(结果.yuan_yin).toContain('pnvs')
  })

  it('配置齐全时判就绪', () => {
    expect(通知短信通道就绪()).toEqual({ jiu_xu: true, yuan_yin: '' })
  })
})

describe('发送通知短信', () => {
  it('未就绪时只记警告绝不调阿里云', async () => {
    peiZhi.duanXin.tongZhiMoBanDaiMa = ''
    const 错误 = vi.spyOn(debug日志, 'error').mockImplementation(() => undefined)
    const 警告 = vi.spyOn(debug日志, 'warn').mockImplementation(() => undefined)
    const 结果 = await faSongTongZhiDuanXin('16622370059', { chan_pin: '和我恋爱吧' })
    expect(结果.cheng_gong).toBe(false)
    expect(结果.cuo_wu_ma).toBe('WEI_PEI_ZHI')
    expect(结果.ti_shi).toContain('ALIYUN_SMS_TONG_ZHI_TEMPLATE_CODE')
    expect(发送短信).not.toHaveBeenCalled()
    expect(错误).not.toHaveBeenCalled()
    expect(警告.mock.calls.some((行) => String(行[1]).includes('通知短信通道未配置，未发送'))).toBe(true)
  })

  it('大陆号归一成本地 11 位并按模板参数发送', async () => {
    发送短信.mockResolvedValueOnce(成功回执())
    const 结果 = await faSongTongZhiDuanXin('+8616622370059', { chan_pin: '和我恋爱吧', bian_hao: 'F-1' })
    expect(结果).toMatchObject({ cheng_gong: true, qing_qiu_id: 'REQ-1', ye_wu_id: 'BIZ-1' })
    const 请求 = 发送短信.mock.calls[0][0] as Record<string, unknown>
    expect(请求.phoneNumbers).toBe('16622370059')
    expect(请求.signName).toBe('燃烧之陨')
    expect(请求.templateCode).toBe('SMS_000001')
    expect(JSON.parse(String(请求.templateParam))).toEqual({ chan_pin: '和我恋爱吧', bian_hao: 'F-1' })
  })

  it('阿里云业务失败原样回报错误码，日志只出现掩码手机号', async () => {
    发送短信.mockResolvedValueOnce({
      body: { Code: 'isv.BUSINESS_LIMIT_CONTROL', Message: '触发分钟级流控', RequestId: 'REQ-2' },
    })
    const 错误 = vi.spyOn(debug日志, 'error').mockImplementation(() => undefined)
    const 结果 = await faSongTongZhiDuanXin('16622370059', { chan_pin: '和我恋爱吧' })
    expect(结果.cheng_gong).toBe(false)
    expect(结果.cuo_wu_ma).toBe('NEI_BU_CUO_WU')
    expect(结果.ti_shi).toContain('触发分钟级流控')
    const 全部日志 = 错误.mock.calls.map((行) => JSON.stringify(行)).join('\n')
    expect(全部日志).toContain('+8616****0059')
    expect(全部日志).not.toContain('16622370059')
  })

  it('非大陆号码拒绝发送', async () => {
    const 结果 = await faSongTongZhiDuanXin('+14155550123', { chan_pin: '和我恋爱吧' })
    expect(结果.cheng_gong).toBe(false)
    expect(结果.cuo_wu_ma).toBe('CAN_SHU_CUO_WU')
    expect(发送短信).not.toHaveBeenCalled()
  })

  it('SDK 抛错时收敛成内部错误，不外泄堆栈细节', async () => {
    发送短信.mockRejectedValueOnce(new Error('socket hang up at inner.js:1'))
    const 结果 = await faSongTongZhiDuanXin('16622370059', { chan_pin: '和我恋爱吧' })
    expect(结果.cheng_gong).toBe(false)
    expect(结果.cuo_wu_ma).toBe('NEI_BU_CUO_WU')
  })
})
