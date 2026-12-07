import { describe, expect, it, vi, beforeEach } from 'vitest'
import { CuoWuDaiMa, dengLiCuoWuXianRongLieBiao, huoQuCuoWuXianRong, shiCuoWuDaiMa } from '../../config/错误码注册表'
import { fanYi } from '../../config/translations'

const yanZhengMaJieGuo = { zhi: '通过' as '通过' | '错误' | '已过期' | '尝试超限' }

vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async (jian: string) => {
      if (String(jian).startsWith('yan_zheng_ma_cuowu:')) {
        return yanZhengMaJieGuo.zhi === '尝试超限' ? '5' : null
      }
      if (String(jian).startsWith('yan_zheng_ma:')) {
        if (yanZhengMaJieGuo.zhi === '错误') return '999999'
        if (yanZhengMaJieGuo.zhi === '通过') return '123456'
        return null
      }
      return null
    }),
    set: vi.fn(async () => 'OK'),
    setex: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    pexpire: vi.fn(async () => 1),
    exists: vi.fn(async () => 0),
    sadd: vi.fn(async () => 1),
    srem: vi.fn(async () => 1),
    smembers: vi.fn(async () => []),
    status: 'ready',
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
}))

const { zhuCe, 验证码失败结果, 注册失败错误码: jieXiZhuCeDaiMa } = await import('../认证')

function 基础参数() {
  return {
    shou_ji_hao: '+8613800000001',
    yan_zheng_ma: '654321',
    yong_hu_ming: 'cuoWuYuYi',
    mi_ma: 'XuanRui2026mu',
    tong_yi_xie_yi: true,
    chu_sheng_ri_qi: '2000-01-01',
    ip: '127.0.0.1',
  }
}

function 空库() {
  数据库桩.query.mockImplementation(async (yuJu: unknown) => {
    const wen = String(yuJu)
    if (wen.includes('COUNT(*)')) return { rows: [{ 总数: '0' }] }
    return { rows: [] }
  })
}

const 数据库桩 = vi.hoisted(() => ({
  query: vi.fn(),
}))

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))

describe('注册失败原因不再折叠成同一个错误码', () => {
  beforeEach(() => {
    数据库桩.query.mockReset()
  })

  it('验证码错误 / 过期 / 尝试超限各自映射到不同的注册错误码', () => {
    const 码 = (['错误', '已过期', '尝试超限'] as const).map(
      (结果) => jieXiZhuCeDaiMa('CAN_SHU_CUO_WU', 验证码失败结果(结果).juTiYuanYin),
    )
    expect(new Set(码).size).toBe(3)
    expect(码).toEqual([
      CuoWuDaiMa.AUTH_VERIFICATION_CODE_INVALID,
      CuoWuDaiMa.AUTH_VERIFICATION_CODE_EXPIRED,
      CuoWuDaiMa.AUTH_VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
    ])
  })

  it('三者都不是账号已存在，也不是通用参数错误', () => {
    for (const 结果 of ['错误', '已过期', '尝试超限'] as const) {
      const 码 = jieXiZhuCeDaiMa('CAN_SHU_CUO_WU', 验证码失败结果(结果).juTiYuanYin)
      expect(码).not.toBe(CuoWuDaiMa.AUTH_ACCOUNT_ALREADY_EXISTS)
      expect(码).not.toBe(CuoWuDaiMa.REQUEST_PARAMETER_INVALID)
    }
  })

  it('账号已存在与用户名被占用是两条不同的码', () => {
    const 手机号冲突 = jieXiZhuCeDaiMa('CHONG_TU')
    const 用户名冲突 = jieXiZhuCeDaiMa('YONG_HU_MING_CHONG_FU')
    expect(手机号冲突).toBe(CuoWuDaiMa.AUTH_ACCOUNT_ALREADY_EXISTS)
    expect(用户名冲突).toBe(CuoWuDaiMa.AUTH_USERNAME_TAKEN)
    expect(手机号冲突).not.toBe(用户名冲突)
  })

  it('手机号地区不符与密码字符合法性是两条不同的码', () => {
    const 地区 = jieXiZhuCeDaiMa('CAN_SHU_CUO_WU', 'SHOU_JI_HAO_DI_QU_BU_FU')
    const 密码 = jieXiZhuCeDaiMa('CAN_SHU_CUO_WU', 'MI_MA_ZI_FU_BU_HE_FA')
    expect(地区).toBe(CuoWuDaiMa.AUTH_PHONE_NOT_ACCEPTED)
    expect(密码).toBe(CuoWuDaiMa.AUTH_PASSWORD_INVALID)
    expect(地区).not.toBe(密码)
  })

  it('每个新码的 message 都是中文精确原因，且互不相同', () => {
    const 新码 = [
      CuoWuDaiMa.AUTH_VERIFICATION_CODE_INVALID,
      CuoWuDaiMa.AUTH_VERIFICATION_CODE_EXPIRED,
      CuoWuDaiMa.AUTH_VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
      CuoWuDaiMa.AUTH_PHONE_NOT_ACCEPTED,
      CuoWuDaiMa.AUTH_PASSWORD_INVALID,
      CuoWuDaiMa.AUTH_ACCOUNT_ALREADY_EXISTS,
      CuoWuDaiMa.AUTH_USERNAME_TAKEN,
    ] as const
    const 文案 = 新码.map((码) => huoQuCuoWuXianRong(码).message)
    for (const 条 of 文案) {
      expect(条).toMatch(/[\u4e00-\u9fa5]/)
    }
    expect(new Set(文案).size).toBe(新码.length)
  })

  it('验证码错误码的 message 明确含「验证码」，不含通用参数兜底文案', () => {
    const 错误 = huoQuCuoWuXianRong(CuoWuDaiMa.AUTH_VERIFICATION_CODE_INVALID).message
    expect(错误).toContain('验证码')
    expect(错误).not.toBe(fanYi.tongYong.canShuBuHeFa)
    expect(huoQuCuoWuXianRong(CuoWuDaiMa.AUTH_VERIFICATION_CODE_EXPIRED).message).toContain('验证码')
    expect(huoQuCuoWuXianRong(CuoWuDaiMa.AUTH_VERIFICATION_CODE_ATTEMPTS_EXCEEDED).message).toContain('验证码')
  })

  it('服务端依赖不可用的文案明确说明是服务器问题、与账号密码无关', () => {
    for (const 码 of [
      CuoWuDaiMa.DEPENDENCY_POSTGRES_UNAVAILABLE,
      CuoWuDaiMa.DEPENDENCIES_UNAVAILABLE,
      CuoWuDaiMa.SERVICE_UNAVAILABLE,
    ] as const) {
      const 文案 = huoQuCuoWuXianRong(码).message
      expect(文案, `${码} 未说明是服务端故障`).toMatch(/服务器|服务端/)
      expect(文案, `${码} 未说明与玩家自身无关`).toMatch(
        /与你的账号或密码无关|跟你的账号密码没关系|不是你的账号或密码/,
      )
    }
  })
})

describe('zhuCe 服务层返回可直接定位的原因', () => {
  it('验证码错误时返回验证码专用原因，不再是裸 CAN_SHU_CUO_WU', async () => {
    yanZhengMaJieGuo.zhi = '错误'
    空库()
    const 结果 = await zhuCe(基础参数())
    expect(结果.cheng_gong).toBe(false)
    if (结果.cheng_gong) throw new Error('不应注册成功')
    expect(结果.juTiYuanYin).toBe('YAN_ZHENG_MA_CUO_WU')
    expect(结果.ti_shi).toContain('验证码')
  })

  it('验证码过期与尝试超限给出不同原因与不同文案', async () => {
    yanZhengMaJieGuo.zhi = '已过期'
    空库()
    const 过期 = await zhuCe(基础参数())
    yanZhengMaJieGuo.zhi = '尝试超限'
    const 超限 = await zhuCe(基础参数())
    if (过期.cheng_gong || 超限.cheng_gong) throw new Error('不应注册成功')
    expect(过期.juTiYuanYin).toBe('YAN_ZHENG_MA_GUO_QI')
    expect(超限.juTiYuanYin).toBe('YAN_ZHENG_MA_CHANG_SHI_GUO_DUO')
    expect(过期.ti_shi).not.toBe(超限.ti_shi)
    expect(超限.ti_shi).toMatch(/重新获取|重新要一条|再要一条/)
  })

  it('密码含非法字符给出密码专用原因', async () => {
    空库()
    const 结果 = await zhuCe({ ...基础参数(), mi_ma: '密码abc' })
    if (结果.cheng_gong) throw new Error('不应注册成功')
    expect(结果.juTiYuanYin).toBe('MI_MA_ZI_FU_BU_HE_FA')
    expect(jieXiZhuCeDaiMa(结果.cuo_wu_ma, 结果.juTiYuanYin)).toBe(CuoWuDaiMa.AUTH_PASSWORD_INVALID)
  })

  it('三位纯数字与三位字母数字密码都不再被密码规则拦下', async () => {
    yanZhengMaJieGuo.zhi = '错误'
    空库()
    for (const 密码 of ['123', 'Ab1', 'abc']) {
      const 结果 = await zhuCe({ ...基础参数(), mi_ma: 密码 })
      if (结果.cheng_gong) throw new Error('验证码错误时不应注册成功')
      expect(结果.juTiYuanYin, 密码).toBe('YAN_ZHENG_MA_CUO_WU')
    }
  })
})

describe('注册相关错误码全部登记在注册表里', () => {
  it('前端可依赖的每个新码都在 dengLiCuoWuXianRongLieBiao 中，不存在野生码', () => {
    for (const 码 of [
      'AUTH_VERIFICATION_CODE_INVALID',
      'AUTH_VERIFICATION_CODE_EXPIRED',
      'AUTH_VERIFICATION_CODE_ATTEMPTS_EXCEEDED',
      'AUTH_PHONE_NOT_ACCEPTED',
      'AUTH_ACCOUNT_ALREADY_EXISTS',
      'AUTH_USERNAME_TAKEN',
      'AUTH_USERNAME_INVALID',
      'AUTH_PASSWORD_INVALID',
      'AUTH_BIRTH_DATE_INVALID',
      'AUTH_AGREEMENT_REQUIRED',
      'DEPENDENCY_POSTGRES_UNAVAILABLE',
      'DEPENDENCIES_UNAVAILABLE',
    ]) {
      expect(shiCuoWuDaiMa(码), `${码} 未登记`).toBe(true)
      expect(dengLiCuoWuXianRongLieBiao).toContain(码)
    }
  })
})
