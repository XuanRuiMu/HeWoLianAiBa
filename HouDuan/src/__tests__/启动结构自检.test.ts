import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { 查询 } = vi.hoisted(() => ({ 查询: vi.fn() }))

vi.mock('../数据库', () => ({
  数据库: { query: 查询 },
}))

import { 查找缺失结构 } from '../启动结构自检'
import { BiXuJieGou } from '../config/必需结构'

beforeEach(() => {
  查询.mockReset()
})

describe('启动结构自检', () => {
  it('结构齐全时没有缺失项', async () => {
    查询.mockResolvedValueOnce({
      rows: BiXuJieGou.map((xiang) => ({ biao: xiang.biao, lie: xiang.lie })),
    })
    expect(await 查找缺失结构()).toEqual([])
  })

  it('列缺失时返回表列与来源迁移，便于按迁移号补齐', async () => {
    查询.mockResolvedValueOnce({ rows: [] })
    const jieGuo = await 查找缺失结构()
    expect(jieGuo.length).toBe(BiXuJieGou.length)
    for (const xiang of jieGuo) {
      expect(xiang.biao).toBeTruthy()
      expect(xiang.lie).toBeTruthy()
      expect(xiang.laiYuanQianYi).toMatch(/^\d{3}$/)
    }
  })

  it('用表列配对查询，不会把别的表的同名列当成已存在', async () => {
    查询.mockResolvedValueOnce({ rows: [{ biao: '思考记录', lie: '来源' }] })
    const yuQi = BiXuJieGou.filter(
      (xiang) => `${xiang.biao}.${xiang.lie}` !== '思考记录.来源',
    ).map((xiang) => `${xiang.biao}.${xiang.lie}`)
    const jieGuo = await 查找缺失结构()
    expect(jieGuo.map((xiang) => `${xiang.biao}.${xiang.lie}`)).toEqual(yuQi)
    const [语句] = 查询.mock.calls[0] as [string]
    expect(语句).toContain('information_schema.columns')
    expect(语句).toContain('unnest')
  })
})

describe('必需结构清单与迁移保持一致', () => {
  const muLu = resolve(__dirname, '../../QianYi/migrations')
  const wenJianLieBiao = readdirSync(muLu)

  function 读迁移(版本: string): string {
    const wenJian = wenJianLieBiao.find((ming) => ming.startsWith(`${版本}_`))
    if (!wenJian) throw new Error(`找不到迁移 ${版本}`)
    return readFileSync(resolve(muLu, wenJian), 'utf8')
  }

  it('清单非空，保证自检不是空转', () => {
    expect(BiXuJieGou.length).toBeGreaterThan(0)
  })

  it('每一项都能在它声明的迁移里找到对应表与列', () => {
    for (const xiang of BiXuJieGou) {
      const sql = 读迁移(xiang.laiYuanQianYi)
      expect(sql).toContain(`"${xiang.biao}"`)
      expect(sql).toContain(`"${xiang.lie}"`)
    }
  })
})
