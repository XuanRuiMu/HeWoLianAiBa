import { beforeEach, describe, expect, it, vi } from 'vitest'
import { huoQuFanYi } from '@/config/翻译表'
import { QianTaiCuoWu, 归一前台错误 } from '@/utils/前台错误'
import { faSongXiaoXi } from '@/api/聊天'

const { 发起 } = vi.hoisted(() => ({ 发起: vi.fn() }))

vi.mock('@/api/请求', () => ({
  default: {
    post: 发起,
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

const 撤回墓碑文案 = '这条消息已经撤回过了，不能再次发送'

function 冲突(zhuangTai: number, tiShi?: string, daiMa = 'RESOURCE_CONFLICT') {
  const shuJu: Record<string, unknown> = { cheng_gong: false, code: daiMa }
  if (tiShi !== undefined) shuJu.ti_shi = tiShi
  return { response: { status: zhuangTai, data: shuJu }, config: { method: 'post' } }
}

async function 发送并取错() {
  return await faSongXiaoXi({ huiHuaId: 'hui-1', neiRong: '再说一次', miDengJian: 'jian-1' }).then(
    () => null,
    (cuoWu: unknown) => cuoWu,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('409 撤回墓碑落成玩家能读懂的文案', () => {
  it('服务端给了提示时按提示展示，且仍归一成资源冲突', async () => {
    发起.mockRejectedValueOnce(冲突(409, 撤回墓碑文案))

    const cuoWu = await 发送并取错()

    expect(cuoWu).toBeInstanceOf(QianTaiCuoWu)
    if (!(cuoWu instanceof QianTaiCuoWu)) throw new Error('未归一成前台错误')
    expect(cuoWu.httpStatus).toBe(409)
    expect(cuoWu.code).toBe('RESOURCE_CONFLICT')
    expect(cuoWu.lianAiWenAn).toBe(撤回墓碑文案)
    expect(cuoWu.yingXiang).toBe(撤回墓碑文案)
  })

  it('服务端没给提示时回落通用文案', async () => {
    发起.mockRejectedValueOnce(冲突(409))

    const cuoWu = await 发送并取错()

    if (!(cuoWu instanceof QianTaiCuoWu)) throw new Error('未归一成前台错误')
    expect(cuoWu.code).toBe('RESOURCE_CONFLICT')
    expect(cuoWu.lianAiWenAn).toBe(huoQuFanYi('lianAi', 'LianAi_015'))
    expect(cuoWu.yingXiang).toBe(huoQuFanYi('tongYong', 'chongTuWenTiYingXiang'))
  })

  it('非冲突类的服务端提示不抢占通用文案', async () => {
    发起.mockRejectedValueOnce(冲突(500, '服'.repeat(300), 'INTERNAL_ERROR'))

    const cuoWu = await 发送并取错()

    if (!(cuoWu instanceof QianTaiCuoWu)) throw new Error('未归一成前台错误')
    expect(cuoWu.httpStatus).toBe(500)
    expect(cuoWu.lianAiWenAn).toBe(huoQuFanYi('lianAi', 'LianAi_017'))
  })

  it('手机端拿到的归一结果与直接归一一致', async () => {
    发起.mockRejectedValueOnce(冲突(409, 撤回墓碑文案))

    const cuoWu = await 发送并取错()

    expect(归一前台错误(cuoWu)).toBe(cuoWu)
  })
})
