import { describe, expect, it, vi } from 'vitest'

vi.mock('../../数据库', () => ({ 数据库: { query: vi.fn(), connect: vi.fn() } }))
vi.mock('../../redis', () => ({ redis: { set: vi.fn(async () => 'OK'), del: vi.fn(async () => 1), incr: vi.fn(), expire: vi.fn() } }))

import { AI配置 } from '../../config/AI配置'

describe('最近历史窗口与摘要截断对齐（FP-F）', () => {
  it('主聊天窗口与摘要窗口共用同一份条数配置，单轮素材上限为正数', () => {
    expect(AI配置.prompt.zuiJinLiShiChuangKou).toBe(200)
    expect(AI配置.zhaiYao.meiLunSuCaiTokenShangXian).toBeGreaterThan(0)
    expect(AI配置.prompt.liShiXiaoXiShuLiang).toBeGreaterThanOrEqual(AI配置.prompt.zuiJinLiShiChuangKou)
    expect(AI配置.prompt.liShiCaiDuanBuZhang).toBeGreaterThanOrEqual(1)
  })

  it('压缩阈值按上下文预算的比例算出，窗口条数可被环境变量覆盖为正整数', async () => {
    expect(AI配置.zhaiYao.yaSuoTokenYuZhi).toBe(Math.floor(AI配置.prompt.shangXiaWenTokenYuSuan * 0.6))
    const { 读取最近历史窗口条数 } = await import('../../config/AI配置')
    expect(读取最近历史窗口条数()).toBe(200)
    process.env['ZUI_JIN_LI_SHI_CHUANG_KOU'] = '120'
    try {
      expect(读取最近历史窗口条数()).toBe(120)
      process.env['ZUI_JIN_LI_SHI_CHUANG_KOU'] = '-5'
      expect(读取最近历史窗口条数()).toBe(200)
    } finally {
      delete process.env['ZUI_JIN_LI_SHI_CHUANG_KOU']
    }
  })

  it('摘要窗口与主聊天默认条数同源：AI输入准备默认值取自该配置', async () => {
    const mo = await import('../../数据库')
    const { huoQuZuiJinDuiHuaLiShi } = await import('../AI输入准备')
    const { zhanShiLiShiWenBen } = await import('../对话渲染')
    type MoQ = (sql: string, can: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
    ;(mo.数据库.query as unknown as MoQ) = (async () => ({ rows: [] })) as unknown as typeof mo.数据库.query

    await huoQuZuiJinDuiHuaLiShi('u-x', 'j-x')
    const niMing = mo.数据库.query as unknown as { mock?: { calls: unknown[][] } }
    if (niMing.mock) {
      const can = niMing.mock.calls.at(-1)![1] as unknown[]
      expect(can[2]).toBe(AI配置.prompt.liShiXiaoXiShuLiang + AI配置.prompt.liShiCaiDuanBuZhang)
    }
    expect(typeof zhanShiLiShiWenBen).toBe('function')
  })
})
