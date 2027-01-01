import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import 请求错误 from '@/components/请求错误.vue'
import { fanYi, huoQuFanYi } from '@/config/翻译表'
import {
  LianAiDaiMa,
  QianTaiDaiMa,
  WenBenZu,
  guiYiQianTaiDaiMa,
  huoQuLianAiMa,
  type LianAiMa,
} from '@/config/前台错误码'
import { chuangJianQianTaiCuoWu, tiQuCuoWuWenBen, 归一前台错误 } from '@/utils/前台错误'

const 新码 = [
  QianTaiDaiMa.AUTH_VERIFICATION_CODE_INVALID,
  QianTaiDaiMa.AUTH_VERIFICATION_CODE_EXPIRED,
  QianTaiDaiMa.AUTH_VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
  QianTaiDaiMa.AUTH_PHONE_NOT_ACCEPTED,
  QianTaiDaiMa.AUTH_PASSWORD_INVALID,
  QianTaiDaiMa.AUTH_ACCOUNT_ALREADY_EXISTS,
  QianTaiDaiMa.AUTH_USERNAME_TAKEN,
  QianTaiDaiMa.AUTH_USERNAME_INVALID,
  QianTaiDaiMa.AUTH_BIRTH_DATE_INVALID,
  QianTaiDaiMa.AUTH_AGREEMENT_REQUIRED,
] as const

describe('新错误码在前端四处真源里全部登记', () => {
  it('每个新码都有恋爱码映射，不会被降级成未知错误', () => {
    for (const daiMa of 新码) {
      expect(LianAiDaiMa[daiMa], `${daiMa} 缺 LIAN_AI_DAI_MA`).toBeTruthy()
      expect(WenBenZu[daiMa], `${daiMa} 缺 WEN_BEN_ZU`).toBeTruthy()
      expect(guiYiQianTaiDaiMa(daiMa), `${daiMa} 被降级`).toBe(daiMa)
    }
  })

  it('每个恋爱码在 lianAi 翻译表里都有具体文案', () => {
    for (const daiMa of 新码) {
      const lianAiMa = huoQuLianAiMa(daiMa)
      const wenAn = huoQuFanYi('lianAi', lianAiMa as LianAiMa)
      expect(wenAn, `${lianAiMa} 缺文案`).toBeTruthy()
      expect(wenAn).toMatch(/[\u4e00-\u9fa5]/)
    }
  })

  it('无重复占用恋爱码：新码之间文案互不相同', () => {
    const 文案 = 新码.map((daiMa) => huoQuFanYi('lianAi', huoQuLianAiMa(daiMa) as LianAiMa))
    expect(new Set(文案).size).toBe(新码.length)
  })
})

describe('玩家看到的是事实，不是文学化兜底', () => {
  it('验证码错误 / 过期 / 超限三条文案都点名「验证码」，且互不相同', () => {
    const 三条 = [
      QianTaiDaiMa.AUTH_VERIFICATION_CODE_INVALID,
      QianTaiDaiMa.AUTH_VERIFICATION_CODE_EXPIRED,
      QianTaiDaiMa.AUTH_VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
    ].map((daiMa) => huoQuFanYi('lianAi', huoQuLianAiMa(daiMa) as LianAiMa))
    for (const 条 of 三条) expect(条).toContain('验证码')
    expect(new Set(三条).size).toBe(3)
  })

  it('验证码错误不再显示「换个说法再说一次」', () => {
    const 包 = mount(请求错误, {
      props: { cuoWu: chuangJianQianTaiCuoWu({ code: QianTaiDaiMa.AUTH_VERIFICATION_CODE_INVALID }) },
    })
    const 文本 = 包.get('.qian-tai-cuo-wu-wen-an').text()
    expect(文本).toContain('验证码')
    expect(文本).not.toContain('换个说法再说一次')
    expect(文本).not.toBe(fanYi.lianAi.LianAi_006)
  })

  it('登录密码错误明确说是账号或密码错误，不甩锅给服务器', () => {
    const 包 = mount(请求错误, {
      props: { cuoWu: chuangJianQianTaiCuoWu({ code: QianTaiDaiMa.AUTH_INVALID_CREDENTIALS }) },
    })
    const 文本 = 包.text()
    expect(文本).toContain('密码')
    expect(文本).not.toContain('服务器的问题')
  })

  it('依赖不可用必须是服务器问题口径，与账号密码无关', () => {
    for (const daiMa of [
      QianTaiDaiMa.DEPENDENCY_POSTGRES_UNAVAILABLE,
      QianTaiDaiMa.DEPENDENCIES_UNAVAILABLE,
      QianTaiDaiMa.SERVICE_UNAVAILABLE,
    ] as const) {
      const 文本 = mount(请求错误, { props: { cuoWu: chuangJianQianTaiCuoWu({ code: daiMa }) } })
        .get('.qian-tai-cuo-wu-wen-an')
        .text()
      // 守卫语义要点而非固定措辞：文案措辞可随时改写（归类一律以 code 为锚点），
      // 但「这是服务端故障」与「与你本人无关」两条信息不得丢失。
      expect(文本, `${daiMa} 未说明是服务端问题`).toMatch(/服务器|后台/)
      expect(文本, `${daiMa} 未说明与玩家自身无关`).toMatch(
        /不是你的账号或密码|跟你的账号密码没关系|与你的账号或密码无关|和你.{0,3}账号.{0,3}密码无关/,
      )
    }
  })
})

describe('前端不把后端 message 当作玩家可见文案，已知码以注册表译文为准', () => {
  it('已知后端码时，即使后端 message 不同也以注册表译文为准', () => {
    const cuoWu = 归一前台错误({
      response: {
        status: 400,
        data: {
          cheng_gong: false,
          code: 'AUTH_VERIFICATION_CODE_INVALID',
          message: '提交的内容不符合要求',
          ti_shi: '提交的内容不符合要求',
        },
      },
    })
    expect(cuoWu.code).toBe(QianTaiDaiMa.AUTH_VERIFICATION_CODE_INVALID)
    expect(tiQuCuoWuWenBen(cuoWu, '兜底')).toBe(
      huoQuFanYi('lianAi', 'LianAi_070'),
    )
    expect(tiQuCuoWuWenBen(cuoWu, '兜底')).not.toContain('提交的内容不符合要求')
  })
})

const 重置密码码级兜底 = '验证码不正确，或该手机号还没有注册过，请检查后重新提交'
const 修改密码码级兜底 = '密码没有修改成功，请检查输入后重新提交'

function 重置密码失败响应(tiShi?: string) {
  const shuJu: Record<string, unknown> = {
    cheng_gong: false,
    code: 'AUTH_PASSWORD_RESET_FAILED',
    cuo_wu_ma: 'AUTH_PASSWORD_RESET_FAILED',
    message: 重置密码码级兜底,
    retryable: false,
    traceId: 'reset-trace-001',
  }
  if (tiShi !== undefined) shuJu.ti_shi = tiShi
  return { response: { status: 400, data: shuJu } }
}

function 修改密码失败响应(tiShi?: string) {
  const shuJu: Record<string, unknown> = {
    cheng_gong: false,
    code: 'AUTH_PASSWORD_CHANGE_FAILED',
    cuo_wu_ma: 'AUTH_PASSWORD_CHANGE_FAILED',
    message: 修改密码码级兜底,
    retryable: false,
    traceId: 'change-trace-001',
  }
  if (tiShi !== undefined) shuJu.ti_shi = tiShi
  return { response: { status: 400, data: shuJu } }
}

describe('重置/修改密码失败只透出后端具体 ti_shi，不解析 message 码级兜底', () => {
  const 具体原因 = [
    '验证码错误，请重新输入。这个数我不认。',
    '这条验证码过期了，重新要一条',
    '验证码试太多回了，这条先作废，请重新获取再试',
    '两次输入的新密码不一致',
    '密码只能用数字、大小写英文字母和符号，最多72个字符',
    '请输入密码',
  ]

  it('AUTH_PASSWORD_RESET_FAILED 只展示后端具体 ti_shi，message 码级兜底不外泄，code 与 traceId 保持不变', () => {
    for (const 原因 of 具体原因) {
      const cuoWu = 归一前台错误(重置密码失败响应(原因))
      expect(cuoWu.code).toBe(QianTaiDaiMa.AUTH_PASSWORD_RESET_FAILED)
      expect(cuoWu.lianAiMa).toBe('LianAi_067')
      expect(cuoWu.houTaiBaoFeng?.message).toBe(重置密码码级兜底)
      expect(cuoWu.houTaiBaoFeng?.ti_shi).toBe(原因)
      expect(cuoWu.lianAiWenAn).toBe(原因)
      expect(cuoWu.traceId).toBe('reset-trace-001')
      expect(tiQuCuoWuWenBen(cuoWu, '兜底')).toBe(原因)
    }
  })

  it('AUTH_PASSWORD_CHANGE_FAILED 同样只展示 ti_shi（如「密码错误」），不展示 message 码级兜底', () => {
    for (const 原因 of ['密码错误', '两次输入的新密码不一致', '验证码错误，请重新输入。这个数我不认。']) {
      const cuoWu = 归一前台错误(修改密码失败响应(原因))
      expect(cuoWu.code).toBe(QianTaiDaiMa.AUTH_PASSWORD_CHANGE_FAILED)
      expect(cuoWu.lianAiWenAn).toBe(原因)
      expect(cuoWu.lianAiWenAn).not.toBe(修改密码码级兜底)
    }
  })

  it('ti_shi 缺失、为空、非中文或含危险词时回退注册表译文，绝不把 message 当具体原因', () => {
    const 回退 = huoQuFanYi('lianAi', 'LianAi_067')
    expect(回退).not.toContain('新密码没送到')
    expect(回退).toContain('验证码')
    expect(回退).toContain('密码')

    for (const 缺失 of [undefined, '', '   ']) {
      const cuoWu = 归一前台错误(重置密码失败响应(缺失))
      expect(cuoWu.lianAiWenAn, `ti_shi=${JSON.stringify(缺失)} 应回退`).toBe(回退)
      expect(tiQuCuoWuWenBen(cuoWu, '兜底')).toBe(回退)
    }

    const 只有码级兜底 = 归一前台错误({
      response: {
        status: 400,
        data: { cheng_gong: false, code: 'AUTH_PASSWORD_RESET_FAILED', message: 重置密码码级兜底 },
      },
    })
    expect(只有码级兜底.lianAiWenAn).toBe(回退)
    expect(只有码级兜底.lianAiWenAn).not.toBe(重置密码码级兜底)

    const 只有具体样式message = 归一前台错误({
      response: {
        status: 400,
        data: { cheng_gong: false, code: 'AUTH_PASSWORD_RESET_FAILED', message: '两次输入的新密码不一致' },
      },
    })
    expect(只有具体样式message.lianAiWenAn).toBe(回退)

    for (const 脏 of [
      'Request failed with status code 400',
      'SQL 失败 at /srv/app/server.js password=x',
      'AUTH_PASSWORD_RESET_FAILED',
    ]) {
      const 脏包 = 归一前台错误(重置密码失败响应(脏))
      expect(脏包.lianAiWenAn, `脏 ti_shi 应回退：${脏}`).toBe(回退)
      expect(tiQuCuoWuWenBen(脏包, '兜底')).toBe(回退)
    }
  })

  it('直接创建错误对象时同样只采用 ti_shi，不读 message', () => {
    const cuoWu = chuangJianQianTaiCuoWu({
      code: QianTaiDaiMa.AUTH_PASSWORD_RESET_FAILED,
      houTaiBaoFeng: { message: 重置密码码级兜底, ti_shi: '两次输入的新密码不一致' },
      traceId: 'direct-001',
    })
    expect(cuoWu.lianAiWenAn).toBe('两次输入的新密码不一致')
    expect(cuoWu.code).toBe(QianTaiDaiMa.AUTH_PASSWORD_RESET_FAILED)
    expect(cuoWu.traceId).toBe('direct-001')

    const 仅兜底 = chuangJianQianTaiCuoWu({
      code: QianTaiDaiMa.AUTH_PASSWORD_RESET_FAILED,
      houTaiBaoFeng: { message: '两次输入的新密码不一致' },
    })
    expect(仅兜底.lianAiWenAn).toBe(huoQuFanYi('lianAi', 'LianAi_067'))
  })
})

describe('RESOURCE_CONFLICT 的 ti_shi 透出与其它错误码隔离', () => {
  const 冲突提示 = '这条消息已经撤回过了，不能再次发送'

  it('409 冲突只透出服务端具体 ti_shi，lianAiWenAn 与 yingXiang 同为该文案', () => {
    const cuoWu = 归一前台错误({
      response: {
        status: 409,
        data: { cheng_gong: false, code: 'RESOURCE_CONFLICT', ti_shi: 冲突提示 },
      },
    })
    expect(cuoWu.code).toBe(QianTaiDaiMa.RESOURCE_CONFLICT)
    expect(cuoWu.httpStatus).toBe(409)
    expect(cuoWu.lianAiWenAn).toBe(冲突提示)
    expect(cuoWu.yingXiang).toBe(冲突提示)
  })

  it('RESOURCE_CONFLICT 缺失 ti_shi 或 ti_shi 不可信时回退注册表译文与通用影响，不读 message', () => {
    const 无提示 = 归一前台错误({
      response: { status: 409, data: { cheng_gong: false, code: 'RESOURCE_CONFLICT' } },
    })
    expect(无提示.lianAiWenAn).toBe(huoQuFanYi('lianAi', 'LianAi_015'))
    expect(无提示.yingXiang).toBe(huoQuFanYi('tongYong', 'chongTuWenTiYingXiang'))

    const 仅具体样式message = 归一前台错误({
      response: {
        status: 409,
        data: { cheng_gong: false, code: 'RESOURCE_CONFLICT', message: 冲突提示 },
      },
    })
    expect(仅具体样式message.lianAiWenAn).toBe(huoQuFanYi('lianAi', 'LianAi_015'))
    expect(仅具体样式message.yingXiang).toBe(huoQuFanYi('tongYong', 'chongTuWenTiYingXiang'))

    const 脏提示 = 归一前台错误({
      response: {
        status: 409,
        data: {
          cheng_gong: false,
          code: 'RESOURCE_CONFLICT',
          message: 冲突提示,
          ti_shi: 'SQL 失败 at /srv/app/server.js password=x',
        },
      },
    })
    expect(脏提示.lianAiWenAn).toBe(huoQuFanYi('lianAi', 'LianAi_015'))
    expect(脏提示.yingXiang).toBe(huoQuFanYi('tongYong', 'chongTuWenTiYingXiang'))
  })

  it('其它错误码（INTERNAL_ERROR 等）的 ti_shi 仍不透出', () => {
    const cuoWu = 归一前台错误({
      response: {
        status: 500,
        data: {
          cheng_gong: false,
          code: 'INTERNAL_ERROR',
          message: '服'.repeat(300),
          ti_shi: '服'.repeat(300),
        },
      },
    })
    expect(cuoWu.code).toBe(QianTaiDaiMa.INTERNAL_ERROR)
    expect(cuoWu.lianAiWenAn).toBe(huoQuFanYi('lianAi', 'LianAi_017'))

    const 短提示 = 归一前台错误({
      response: {
        status: 500,
        data: { cheng_gong: false, code: 'INTERNAL_ERROR', ti_shi: '服务器开小差了，请稍后再试' },
      },
    })
    expect(短提示.lianAiWenAn).toBe(huoQuFanYi('lianAi', 'LianAi_017'))
  })
})
