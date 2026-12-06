import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { 查询 } = vi.hoisted(() => ({ 查询: vi.fn() }))

vi.mock('../数据库', () => ({
  数据库: { query: 查询 },
}))

import {
  BuShuYanGeHuanJingBianLiang,
  查找缺失结构,
  查找部署安全违规,
  修复账号镜像,
  quBuShuAnQuanBiaoJi,
  sheZhiBuShuAnQuanWeiGui,
} from '../启动结构自检'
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

const 迁移目录 = resolve(__dirname, '../../QianYi/migrations')
const 迁移文件清单 = readdirSync(迁移目录)
const 迁移069路径 = resolve(迁移目录, 迁移文件清单.find((ming) => ming.startsWith('069_')) ?? '')

function 读迁移(版本: string): string {
  const wenJian = 迁移文件清单.find((ming) => ming.startsWith(`${版本}_`))
  if (!wenJian) throw new Error(`找不到迁移 ${版本}`)
  return readFileSync(resolve(迁移目录, wenJian), 'utf8')
}

function 读视图定义(路径: string, 视图名: string): string {
  const sql = readFileSync(路径, 'utf8')
  const 匹配 = sql.match(new RegExp(`CREATE OR REPLACE VIEW "${视图名}" AS([\\s\\S]*?)\\n\\s+FROM\\s`))
  if (!匹配) throw new Error(`找不到视图 ${视图名} 的定义：${路径}`)
  return 匹配[1]
}

function 读建表定义(sql: string, 表名: string): string {
  const 匹配 = sql.match(new RegExp(`CREATE TABLE IF NOT EXISTS "${表名}"\\s*\\(([\\s\\S]*?)\\n\\);`))
  if (!匹配) throw new Error(`找不到表 ${表名} 的建表定义`)
  return 匹配[1]
}

describe('必需结构清单与迁移保持一致', () => {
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

describe('用户完整资料的清单列名与两处视图定义一致', () => {
  const 视图来源 = [
    { 说明: '069_账号数据分流', 路径: 迁移069路径 },
    {
      说明: '02_拆分项目库',
      路径: resolve(__dirname, '../../../BuShu/拆分账号库/02_拆分项目库.sql'),
    },
  ]
  const 相关清单 = BiXuJieGou.filter((xiang) => xiang.biao === '用户完整资料')

  it('清单里存在 用户完整资料 的条目，保证下面的断言不是空转', () => {
    expect(相关清单.length).toBeGreaterThan(0)
  })

  it('清单里的每一列都出现在视图 SELECT 列表里，而不是别的表的同名列', () => {
    for (const 来源 of 视图来源) {
      const 定义 = 读视图定义(来源.路径, '用户完整资料')
      for (const xiang of 相关清单) {
        expect(定义, `${来源.说明} 的视图定义缺少列 "${xiang.lie}"`).toContain(`"${xiang.lie}"`)
      }
    }
  })
})

describe('069 清单里的列名与该迁移的建表/建视图一致', () => {
  const 相关清单 = BiXuJieGou.filter((xiang) => xiang.laiYuanQianYi === '069')

  it('清单里有 069 的条目，保证下面的断言不是空转', () => {
    expect(相关清单.length).toBeGreaterThan(0)
  })

  it('每一条的列名都由 069 自己声明，而不是别处的同名列', () => {
    const sql = 读迁移('069')
    for (const xiang of 相关清单) {
      const 定义 = sql.includes(`CREATE TABLE IF NOT EXISTS "${xiang.biao}"`)
        ? 读建表定义(sql, xiang.biao)
        : 读视图定义(迁移069路径, xiang.biao)
      expect(定义, `069 里 ${xiang.biao} 缺少列 "${xiang.lie}"`).toContain(`"${xiang.lie}"`)
    }
  })
})

describe('部署安全不变式（078 删列 / 079 建表）', () => {
  const 原严格开关 = process.env[BuShuYanGeHuanJingBianLiang]

  afterEach(() => {
    if (原严格开关 === undefined) delete process.env[BuShuYanGeHuanJingBianLiang]
    else process.env[BuShuYanGeHuanJingBianLiang] = 原严格开关
  })

  it('缺列且撤回意图表在位 → 不违规', async () => {
    查询.mockResolvedValueOnce({ rows: [] })
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })

    expect(await 查找部署安全违规()).toEqual([])
  })

  it('多列：角色 仍带 回复延迟毫秒 → 报残留列并指向 078/079', async () => {
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })

    const weiGui = await 查找部署安全违规()
    expect(weiGui.map((xiang) => xiang.leiBie)).toEqual(['can_liu_lie'])
    expect(weiGui[0]?.shuoMing).toContain('角色')
    expect(weiGui[0]?.shuoMing).toContain('回复延迟毫秒')
    expect(weiGui[0]?.shuoMing).toContain('42703')
    expect(weiGui[0]?.shuoMing).toContain('请先执行 QianYi 迁移 078/079')
  })

  it('缺表：撤回意图 不存在 → 报缺表并指向 078/079', async () => {
    查询.mockResolvedValueOnce({ rows: [] })
    查询.mockResolvedValueOnce({ rows: [] })

    const weiGui = await 查找部署安全违规()
    expect(weiGui.map((xiang) => xiang.leiBie)).toEqual(['que_biao'])
    expect(weiGui[0]?.shuoMing).toContain('撤回意图')
    expect(weiGui[0]?.shuoMing).toContain('请先执行 QianYi 迁移 078/079')
  })

  it('列与表都不满足时两条违规同时报出，不互相掩盖', async () => {
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })
    查询.mockResolvedValueOnce({ rows: [] })

    const weiGui = await 查找部署安全违规()
    expect(weiGui.map((xiang) => xiang.leiBie)).toEqual(['can_liu_lie', 'que_biao'])
  })

  it('残留列在非严格口径下只告警，不阻断启动；缺表始终阻断', async () => {
    delete process.env[BuShuYanGeHuanJingBianLiang]
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })
    查询.mockResolvedValueOnce({ rows: [] })

    const weiGui = await 查找部署安全违规()
    const 残留列 = weiGui.find((xiang) => xiang.leiBie === 'can_liu_lie')
    const 缺表 = weiGui.find((xiang) => xiang.leiBie === 'que_biao')
    expect(残留列?.zuDuan).toBe(false)
    expect(缺表?.zuDuan).toBe(true)
  })

  it('生产严格口径（BU_SHU_YAN_GE=1）下残留列升级为阻断', async () => {
    process.env[BuShuYanGeHuanJingBianLiang] = '1'
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })

    const weiGui = await 查找部署安全违规()
    expect(weiGui.map((xiang) => xiang.leiBie)).toEqual(['can_liu_lie'])
    expect(weiGui[0]?.zuDuan).toBe(true)
  })

  it('严格口径只认 1，其它取值按非严格处理', async () => {
    process.env[BuShuYanGeHuanJingBianLiang] = 'true'
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })
    查询.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })

    const weiGui = await 查找部署安全违规()
    expect(weiGui[0]?.zuDuan).toBe(false)
  })

  it('分别查列与表，且只认 public 下的真实表', async () => {
    查询.mockResolvedValue({ rows: [] })
    await 查找部署安全违规()
    const [lieYuJu, biaoYuJu] = 查询.mock.calls.map((jiao) => String(jiao[0]))
    expect(lieYuJu).toContain('information_schema.columns')
    expect(lieYuJu).toContain(`'回复延迟毫秒'`)
    expect(biaoYuJu).toContain('information_schema.tables')
    expect(biaoYuJu).toContain(`'撤回意图'`)
  })
})

describe('启动补镜像', () => {
  it('补活跃账号的项目库与 GTA6 两处镜像，过滤注销墓碑', async () => {
    查询.mockResolvedValueOnce({ rows: [], rowCount: 2 })
    查询.mockResolvedValueOnce({ rows: [], rowCount: 3 })

    expect(await 修复账号镜像()).toBe(5)

    const 项目语句 = String(查询.mock.calls[0]?.[0] ?? '')
    const 游戏语句 = String(查询.mock.calls[1]?.[0] ?? '')
    expect(项目语句).toContain('INSERT INTO "用户编号"')
    expect(游戏语句).toContain('INSERT INTO "游戏用户编号"')
    expect(游戏语句).toContain('FROM "用户编号"')
    for (const 语句 of [项目语句, 游戏语句]) {
      expect(语句).toContain(`NOT LIKE '注销\\_%'`)
    }
  })

  it('游戏镜像表缺失时不影响项目库补行计数', async () => {
    查询.mockResolvedValueOnce({ rows: [], rowCount: 4 })
    const 缺表错误 = Object.assign(new Error('relation 不存在'), { code: '42P01' })
    查询.mockRejectedValueOnce(缺表错误)

    expect(await 修复账号镜像()).toBe(4)
  })
})

describe('076 重建的 用户设置完整 与拆分脚本列清单一致', () => {
  const 拆分脚本路径 = resolve(__dirname, '../../../BuShu/拆分账号库/02_拆分项目库.sql')

  function 读用户设置完整列(sql: string): string[] {
    const 匹配 = sql.match(/CREATE (?:OR REPLACE )?VIEW "用户设置完整" AS([\s\S]*?)FROM\s/)
    if (!匹配) throw new Error('找不到 用户设置完整 的视图定义')
    return [...匹配[1].matchAll(/"([^"]+)"/g)].map((lie) => lie[1])
  }

  it('两条建库路径的列清单逐列相同，防止单边漂移', () => {
    const 迁移列 = 读用户设置完整列(读迁移('076'))
    const 拆分列 = 读用户设置完整列(readFileSync(拆分脚本路径, 'utf8'))
    expect(迁移列.length).toBeGreaterThan(0)
    expect(迁移列).toEqual(拆分列)
  })

  it('视图列清单与用户设置建表都不再含 清空排位时间，且迁移删除了该列', () => {
    for (const 列清单 of [
      读用户设置完整列(读迁移('076')),
      读用户设置完整列(readFileSync(拆分脚本路径, 'utf8')),
    ]) {
      expect(列清单).not.toContain('清空排位时间')
    }
    const 建表 = readFileSync(resolve(__dirname, '../../../ShuJuKu/001_haoyou_yu_shezhi.sql'), 'utf8')
    expect(读建表定义(建表, '用户设置')).not.toContain('清空排位时间')
    expect(读迁移('076')).toContain('ALTER TABLE "用户设置" DROP COLUMN IF EXISTS "清空排位时间"')
  })
})

describe('部署安全标记供 /readyz 透出', () => {
  afterEach(() => {
    sheZhiBuShuAnQuanWeiGui([])
  })

  it('登记过的违规按类别透出，便于线上直接看到库未收口', () => {
    sheZhiBuShuAnQuanWeiGui([{ leiBie: 'can_liu_lie', shuoMing: '残留列', zuDuan: false }])
    expect(quBuShuAnQuanBiaoJi()).toEqual(['can_liu_lie'])
  })

  it('无违规时标记为空数组，非 null', () => {
    sheZhiBuShuAnQuanWeiGui([])
    expect(quBuShuAnQuanBiaoJi()).toEqual([])
  })
})
