import { beforeEach, describe, expect, it, vi } from 'vitest'

const 待生成ID = ['d1', 'd2', 'd3']
const 待补点评ID = ['d4', 'd5']
const 已生成: string[] = []
let 当前并发 = 0
let 最大并发 = 0

vi.mock('../../数据库', () => ({
  数据库: {
    query: vi.fn(async (yuJu: string, canShu?: unknown[]) => {
      if (yuJu.includes('SELECT "ID" FROM "游戏档案"')) {
        return yuJu.includes(`"复盘内容", '') = ''`)
          ? { rows: 待生成ID.map((ID) => ({ ID })) }
          : { rows: 待补点评ID.map((ID) => ({ ID })) }
      }
      if (yuJu.includes('SELECT d."ID"')) {
        return {
          rows: [
            {
              ID: String(canShu?.[0] ?? ''),
              用户ID: 'u1',
              角色ID: 'r1',
              结果类型: 'sheng_li',
              结局文案: '通关',
              复盘内容: null,
              复盘数据: {},
            },
          ],
        }
      }
      if (yuJu.includes('COUNT(*)')) return { rows: [{ 条数: 1, 最新: '2026-01-01' }] }
      if (yuJu.includes('RETURNING "ID"')) return { rows: [{ ID: String(canShu?.[0] ?? '') }] }
      if (yuJu.includes('SELECT "复盘数据" FROM "游戏档案"')) return { rows: [{ 复盘数据: {} }] }
      return { rows: [] }
    }),
  },
}))

vi.mock('../../redis', () => ({
  redis: {
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
  },
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('../复盘', () => ({
  复盘状态: { 未生成: 'wei_sheng_cheng', 生成中: 'sheng_cheng_zhong', 已完成: 'yi_wan_cheng', 生成失败: 'sheng_cheng_shi_bai', 无聊天记录: 'wu_liao_tian_ji_lu' },
  shengChengFuPan: vi.fn(async (yongHuId: string, jiaoSeId: string, dangAnId: string) => {
    当前并发 += 1
    最大并发 = Math.max(最大并发, 当前并发)
    await new Promise((jieJue) => setTimeout(jieJue, 30))
    当前并发 -= 1
    已生成.push(dangAnId)
    return { dang_an_id: dangAnId, yong_hu_id: yongHuId, jiao_se_id: jiaoSeId }
  }),
}))

vi.mock('../战绩', () => ({
  解析复盘数据对象: () => null,
  复盘数据是否完整: () => false,
}))

describe('复盘启动恢复', () => {
  beforeEach(() => {
    已生成.length = 0
    当前并发 = 0
    最大并发 = 0
    vi.clearAllMocks()
  })

  it('扫描完成后立即返回，全部待生成档案在后台以不超过 2 路并发排空', async () => {
    const { 恢复复盘任务, 清空复盘调度 } = await import('../复盘调度')
    const 起 = Date.now()
    await 恢复复盘任务()
    const 返回耗时 = Date.now() - 起
    expect(返回耗时).toBeLessThan(30)
    expect(已生成.length).toBeLessThan(待生成ID.length + 待补点评ID.length)

    const 截止 = Date.now() + 3000
    while (已生成.length < 待生成ID.length + 待补点评ID.length && Date.now() < 截止) {
      await new Promise((jieJue) => setTimeout(jieJue, 10))
    }

    expect(已生成.sort()).toEqual([...待生成ID, ...待补点评ID].sort())
    expect(最大并发).toBeLessThanOrEqual(2)
    清空复盘调度()
  })
})
