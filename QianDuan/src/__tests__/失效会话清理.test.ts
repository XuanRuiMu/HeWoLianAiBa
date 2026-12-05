import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const 取用户信息 = vi.hoisted(() => vi.fn())

vi.mock('@/api/认证', () => ({
  dengLu: vi.fn(),
  zhuCe: vi.fn(),
  zhuXiaoZhangHao: vi.fn(),
  huoQuYongHuXinXi: 取用户信息,
}))

import { 使用用户仓库 } from '@/stores/用户'
import { QianTaiDaiMa } from '@/config/前台错误码'
import { chuangJianQianTaiCuoWu, shiHuiHuaYiShiXiao } from '@/utils/前台错误'
import { baoCunLingPai, baoCunShuaXinLingPai, duQuLingPai } from '@/utils/令牌存储'

function 会话失效错误(状态码: number, daiMa: QianTaiDaiMa) {
  return chuangJianQianTaiCuoWu({ code: daiMa, httpStatus: 状态码, retryable: false })
}

beforeEach(() => {
  取用户信息.mockReset()
  localStorage.clear()
  sessionStorage.clear()
  setActivePinia(createPinia())
})

describe('失效会话判定', () => {
  it('401 与服务端认定账号不存在的 404 都算会话失效', () => {
    expect(shiHuiHuaYiShiXiao({ code: QianTaiDaiMa.AUTHENTICATION_REQUIRED, httpStatus: 401 })).toBe(true)
    expect(shiHuiHuaYiShiXiao({ code: QianTaiDaiMa.RESOURCE_NOT_FOUND, httpStatus: 404 })).toBe(true)
  })

  it('其他 404 与业务错误不算会话失效', () => {
    expect(shiHuiHuaYiShiXiao({ code: QianTaiDaiMa.AUTH_INVALID_CREDENTIALS, httpStatus: 404 })).toBe(false)
    expect(shiHuiHuaYiShiXiao({ code: QianTaiDaiMa.RESOURCE_NOT_FOUND, httpStatus: 500 })).toBe(false)
  })
})

describe('恢复身份时账号已被删除', () => {
  it('拉取 /认证/信息 收到 404 资源不存在就清空会话键，不落 LianAi_013 错误页', async () => {
    baoCunLingPai('旧令牌', false)
    baoCunShuaXinLingPai('旧刷新令牌', '旧刷新令牌ID', false)
    const 仓 = 使用用户仓库()
    取用户信息.mockRejectedValue(会话失效错误(404, QianTaiDaiMa.RESOURCE_NOT_FOUND))

    await 仓.queBaoShenFenJiuXu()

    expect(仓.认证状态).toBe('匿名')
    expect(仓.恢复错误).toBeNull()
    expect(duQuLingPai()).toBeNull()
    expect(sessionStorage.getItem('刷新令牌')).toBeNull()
  })

  it('服务端临时故障仍保留可重试恢复，不误清会话', async () => {
    baoCunLingPai('旧令牌', false)
    const 仓 = 使用用户仓库()
    取用户信息.mockRejectedValue(会话失效错误(500, QianTaiDaiMa.INTERNAL_ERROR))

    await 仓.queBaoShenFenJiuXu()

    expect(仓.认证状态).toBe('恢复失败可重试')
    expect(duQuLingPai()).toBe('旧令牌')
  })
})
