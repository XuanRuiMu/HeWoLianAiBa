import { beforeEach, describe, expect, it, vi } from 'vitest'

const queryMock = vi.fn()

vi.mock('../../数据库', () => ({
  数据库: {
    query: (...canShu: unknown[]) => queryMock(...canShu),
  },
}))
vi.mock('../../redis', () => ({
  redis: {
    hincrby: vi.fn(async () => 1),
    expire: vi.fn(async () => undefined),
    hgetall: vi.fn(async () => ({})),
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
  },
}))
vi.mock('../开场白生成', () => ({ shengChengKaiChangBai: vi.fn(async () => null) }))
vi.mock('../AI输入准备', () => ({ 保存角色XiaoXi: vi.fn(async () => undefined) }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  jiLuAIJiLu: vi.fn(),
}))

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { baoCunJiaoSe } from '../角色生成'

function 造角色(): Record<string, unknown> {
  return {
    ming_zi: '林知夏',
    xing_bie: 'nv',
    nian_ling: 24,
    mbti_lei_xing: 'INFP',
    ie_lei_xing: 'I',
    re_shen_lei_xing: '慢热',
    shi_fou_zha_xing: false,
    wai_mao: '长发',
    xing_ge: '安静',
    yan_yu_feng_ge: '温柔',
    bei_jing_gu_shi: '',
    xi_hao: [],
    biao_qian: [],
    yu_she_lei_xing: 'INFP',
    hao_gan_du_zong_fen: 300,
    hui_fu_yan_chi_hao_miao: 10000,
    shi_jie_xin_xi: {},
    wei_xin_ming: '知夏',
    zhen_shi_ming: '',
  }
}

function 全部语句(): string[] {
  return queryMock.mock.calls.map((一号) => String(一号[0]))
}

function 插入参数(): unknown[] {
  const 命中 = queryMock.mock.calls.find((一号) => String(一号[0]).includes('INSERT INTO "角色"'))
  return (命中?.[1] as unknown[]) ?? []
}

beforeEach(() => {
  queryMock.mockReset()
  queryMock.mockImplementation(async (sql: string) => {
    if (String(sql).includes('RETURNING')) {
      return { rows: [{ ID: 'j-test', 公开编号: '1' }], rowCount: 1 }
    }
    return { rows: [], rowCount: 1 }
  })
})

describe('FP2 局内选择的性别只写本局，不改账户默认值', () => {
  it('本局玩家性别写进角色行', async () => {
    await baoCunJiaoSe('u-test', 造角色() as never, 'putong', undefined, { 玩家性别: 'nan' })
    const 语句 = 全部语句().find((文) => 文.includes('INSERT INTO "角色"'))
    expect(语句).toContain('"玩家性别"')
    expect(插入参数().at(-1)).toBe('nan')
  })

  it('没有本局性别时写空值，不猜', async () => {
    await baoCunJiaoSe('u-test', 造角色() as never)
    expect(插入参数().at(-1)).toBeNull()
  })

  it('落库不再覆盖账户默认对象性别', async () => {
    await baoCunJiaoSe('u-test', 造角色() as never, 'putong', undefined, { 玩家性别: 'nan' })
    for (const 文 of 全部语句()) {
      expect(文).not.toMatch(/"用户恋爱资料"[\s\S]*"目标性别"/)
    }
  })

  it('角色接口不再顺手改账户默认性别', () => {
    const 源码 = readFileSync(resolve(__dirname, '..', '..', 'routes/角色.ts'), 'utf8')
    expect(源码).not.toContain('设置默认性别')
  })

  it('AI 身份层先读本局性别，账户默认只作兜底', () => {
    const 源码 = readFileSync(resolve(__dirname, '..', 'AI回复调度器.ts'), 'utf8')
    const 本局位 = 源码.indexOf('this.当前角色?.wan_jia_xing_bie')
    const 账户位 = 源码.indexOf('用户信息缓存?.yong_hu_xing_bie')
    expect(本局位).toBeGreaterThan(-1)
    expect(账户位).toBeGreaterThan(本局位)
  })
})
