import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const 注册接口 = vi.hoisted(() => vi.fn())
const 取用户信息 = vi.hoisted(() => vi.fn())

vi.mock('@/api/认证', () => ({
  dengLu: vi.fn(),
  zhuCe: 注册接口,
  zhuXiaoZhangHao: vi.fn(),
  huoQuYongHuXinXi: 取用户信息,
}))

import { 使用用户仓库 } from '@/stores/用户'
import { 令牌键, 刷新令牌键, 刷新令牌ID键 } from '@/constants/认证键'
import { baoCunLingPai, baoCunShuaXinLingPai, duQuLingPai, duQuShuaXinLingPai } from '@/utils/令牌存储'
import type { DengLuXiangYing, Yonghu } from '@/types/类型定义'

function 造用户(id: string, ming: string): Yonghu {
  return {
    id,
    shou_ji_hao: '+8613900001234',
    yong_hu_ming: ming,
    ni_cheng: ming,
    mu_biao_xing_bie: null,
    mo_ren_xing_bie: null,
    xing_ge_xuan_ze: null,
    ren_she_biao_qian: null,
    yun_xu_zha_nan_zha_nv: false,
    tou_xiang: null,
    sheng_ri: null,
    qian_ming: null,
    jiao_se: null,
    neng_li: [],
    huo_yue_ren_she_id: null,
    hai_wang_fen_shu: 0,
    chuang_jian_shi_jian: '2026-12-24T00:00:00.000Z',
    geng_xin_shi_jian: '2026-12-24T00:00:00.000Z',
  }
}

function 造响应(xinYongHu: boolean, yongHu: Yonghu, lingPai = 'xin-ling-pai'): DengLuXiangYing {
  return {
    令牌: lingPai,
    刷新令牌: 'xin-shua-xin',
    刷新令牌ID: 'xin-shua-xin-id',
    用户: yongHu,
    新用户: xinYongHu,
  }
}

beforeEach(() => {
  注册接口.mockReset()
  取用户信息.mockReset()
  localStorage.clear()
  sessionStorage.clear()
  setActivePinia(createPinia())
})

describe('注册成功消费返回的登录态', () => {
  it('新手机号注册：写入令牌与刷新令牌、当前用户，并拉取用户信息完成认证', async () => {
    const 用户 = 造用户('u-new', '新玩家')
    注册接口.mockResolvedValue(造响应(true, 用户))
    取用户信息.mockResolvedValue(用户)
    const 仓 = 使用用户仓库()

    const jieGuo = await 仓.zhiXingZhuCe(
      '+8613900001234',
      '123456',
      '新玩家',
      'MiMa123456',
      true,
      '2000-01-01',
    )

    expect(jieGuo).toBe(true)
    expect(注册接口).toHaveBeenCalledTimes(1)
    expect(取用户信息).toHaveBeenCalledTimes(1)
    expect(仓.令牌).toBe('xin-ling-pai')
    expect(仓.dangQianYongHu).toEqual(用户)
    expect(仓.认证状态).toBe('已认证')
    expect(仓.shenFenYiJiuXu).toBe(true)
    expect(sessionStorage.getItem(令牌键)).toBe('xin-ling-pai')
    expect(sessionStorage.getItem(刷新令牌键)).toBe('xin-shua-xin')
    expect(sessionStorage.getItem(刷新令牌ID键)).toBe('xin-shua-xin-id')
    expect(localStorage.getItem(令牌键)).toBeNull()
    expect(localStorage.getItem(刷新令牌键)).toBeNull()
    expect(duQuLingPai()).toBe('xin-ling-pai')
    expect(duQuShuaXinLingPai()).toEqual({
      shuaXinLingPai: 'xin-shua-xin',
      shuaXinLingPaiID: 'xin-shua-xin-id',
    })
  })

  it('已存在手机号重复注册：服务端返回既有账号登录态，同样直接登录并返回 false', async () => {
    const 用户 = 造用户('u-old', '玄锐暮')
    注册接口.mockResolvedValue(造响应(false, 用户, 'jiu-zhang-hao-ling-pai'))
    取用户信息.mockResolvedValue(用户)
    const 仓 = 使用用户仓库()

    const jieGuo = await 仓.zhiXingZhuCe(
      '+8616622370059',
      '123456',
      '玄锐暮',
      'XinMiMa123456',
      true,
      '2000-01-01',
    )

    expect(jieGuo).toBe(false)
    expect(仓.令牌).toBe('jiu-zhang-hao-ling-pai')
    expect(仓.dangQianYongHu).toEqual(用户)
    expect(仓.认证状态).toBe('已认证')
    expect(duQuLingPai()).toBe('jiu-zhang-hao-ling-pai')
    expect(取用户信息).toHaveBeenCalledTimes(1)
  })

  it('已有旧登录态时先清空旧账号，再写入新登录态，不误清新令牌', async () => {
    baoCunLingPai('jiu-ling-pai', true)
    baoCunShuaXinLingPai('jiu-shua-xin', 'jiu-shua-xin-id', true)
    const 新用户 = 造用户('u-new', '新玩家')
    注册接口.mockResolvedValue(造响应(true, 新用户, 'xin-ling-pai'))
    取用户信息.mockResolvedValue(新用户)
    const 仓 = 使用用户仓库()

    await 仓.zhiXingZhuCe(
      '+8613900001234',
      '123456',
      '新玩家',
      'MiMa123456',
      true,
      '2000-01-01',
    )

    expect(仓.令牌).toBe('xin-ling-pai')
    expect(仓.dangQianYongHu).toEqual(新用户)
    expect(duQuLingPai()).toBe('xin-ling-pai')
    expect(localStorage.getItem(令牌键)).toBeNull()
    expect(localStorage.getItem(刷新令牌键)).toBeNull()
    expect(sessionStorage.getItem(令牌键)).toBe('xin-ling-pai')
    expect(sessionStorage.getItem(刷新令牌键)).toBe('xin-shua-xin')
  })

  it('注册接口失败：写入前台错误并抛出，不落任何令牌', async () => {
    注册接口.mockRejectedValue(new Error('注册失败'))
    const 仓 = 使用用户仓库()

    await expect(
      仓.zhiXingZhuCe('+8613900001234', '123456', '新玩家', 'MiMa123456', true, '2000-01-01'),
    ).rejects.toBeTruthy()

    expect(仓.认证错误).not.toBeNull()
    expect(仓.zhuangTai.cuo_wu_xin_xi).not.toBeNull()
    expect(仓.令牌).toBeNull()
    expect(duQuLingPai()).toBeNull()
    expect(取用户信息).not.toHaveBeenCalled()
  })
})
