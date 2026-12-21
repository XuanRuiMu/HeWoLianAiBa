import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { 生成复盘, 查询, 加锁, 解锁 } = vi.hoisted(() => ({
  生成复盘: vi.fn(),
  查询: vi.fn(),
  加锁: vi.fn(),
  解锁: vi.fn(),
}))

vi.mock('../../数据库', () => ({ 数据库: { query: 查询 } }))
vi.mock('../../redis', () => ({
  redis: {
    set: 加锁,
    del: 解锁,
    get: vi.fn(async () => null),
    ping: vi.fn(async () => 'PONG'),
  },
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))
vi.mock('../复盘', async (yuanShi) => {
  const yuan = await yuanShi<typeof import('../复盘')>()
  return { ...yuan, shengChengFuPan: 生成复盘 }
})

import { 推导复盘状态, 收口复盘载荷, 复盘状态 } from '../复盘'
import { 是否复盘已完成 } from '../战绩'
import { 确保复盘生成, 清空复盘调度 } from '../复盘调度'

const 夹具目录 = resolve(__dirname, '../../../../XHGC-动画复盘结局/artifacts/服务器')
const 余光 = JSON.parse(readFileSync(resolve(夹具目录, '余光复盘数据.json'), 'utf8'))
const 吴昊阳 = JSON.parse(readFileSync(resolve(夹具目录, '吴昊阳复盘数据.json'), 'utf8'))

describe('复盘完成判据只认数据齐全', () => {
  it('生产新格式（余光 8 句评 7 段评）判为完整', () => {
    expect(
      是否复盘已完成({
        fu_pan_nei_rong: '本局结局：太早表白',
        fu_pan_zhuang_tai: 余光.zhuang_tai,
        fu_pan_duan: 余光.duan,
        fu_pan_ju_pi_zhu: 余光.ju_pi_zhu,
      }),
    ).toBe(true)
  })

  it('旧格式（吴昊阳只有顶层 pi_zhu、无 ju_pi_zhu）判为不完整', () => {
    expect(吴昊阳.ju_pi_zhu).toBeUndefined()
    expect(
      是否复盘已完成({
        fu_pan_nei_rong: '旧正文',
        fu_pan_zhuang_tai: 吴昊阳.zhuang_tai,
        fu_pan_duan: 吴昊阳.duan,
        fu_pan_ju_pi_zhu: [],
      }),
    ).toBe(false)
  })

  it('库里状态写着已完成但数据缺件，同样不算完成', () => {
    expect(
      是否复盘已完成({
        fu_pan_nei_rong: '正文',
        fu_pan_zhuang_tai: 'yi_wan_cheng',
        fu_pan_duan: 余光.duan,
        fu_pan_ju_pi_zhu: [],
      }),
    ).toBe(false)
  })
})

describe('状态推导只由数据完整性决定', () => {
  it('不完整一律生成中，即使库里存的是已完成', () => {
    const tuiDao = 推导复盘状态({ ku_cun_zhuang_tai: 'yi_wan_cheng', shu_ju_wan_zheng: false })
    expect(tuiDao.zhuang_tai).toBe(复盘状态.生成中)
    expect(tuiDao.shi_bai_yuan_yin).toBeNull()
  })

  it('完整才给已完成', () => {
    expect(推导复盘状态({ ku_cun_zhuang_tai: 'sheng_cheng_zhong', shu_ju_wan_zheng: true }).zhuang_tai).toBe(
      复盘状态.已完成,
    )
  })

  it('生成失败是终态并带可读原因，不会永远生成中', () => {
    const tuiDao = 推导复盘状态({ ku_cun_zhuang_tai: 复盘状态.生成失败, shu_ju_wan_zheng: false })
    expect(tuiDao.zhuang_tai).toBe(复盘状态.生成失败)
    expect(tuiDao.shi_bai_yuan_yin).toBeTruthy()
  })

  it('无聊天记录保持终态', () => {
    expect(推导复盘状态({ ku_cun_zhuang_tai: 复盘状态.无聊天记录, shu_ju_wan_zheng: false }).zhuang_tai).toBe(
      复盘状态.无聊天记录,
    )
  })
})

describe('出参收口：不完整绝不出半成品', () => {
  it('生成中时全量数据字段清空', () => {
    const bao = 收口复盘载荷(复盘状态.生成中, null, { fu_pan_nei_rong: '半成品', fu_pan_duan: 余光.duan })
    expect(bao.fu_pan_zhuang_tai).toBe(复盘状态.生成中)
    expect(bao.fu_pan_nei_rong).toBeNull()
    expect(bao.fu_pan_pi_zhu).toBeNull()
    expect(bao.fu_pan_ju_pi_zhu).toEqual([])
    expect(bao.fu_pan_duan).toEqual([])
    expect(bao.fu_pan_fen_zu).toEqual([])
    expect(bao.fu_pan_zong_duan_shu).toBe(0)
    expect(bao.fu_pan_hai_you_geng_duo).toBe(false)
  })

  it('已完成时原样下发全量', () => {
    const bao = 收口复盘载荷(复盘状态.已完成, null, {
      fu_pan_nei_rong: '正文',
      fu_pan_duan: 余光.duan,
      fu_pan_ju_pi_zhu: 余光.ju_pi_zhu,
    })
    expect(bao.fu_pan_zhuang_tai).toBe(复盘状态.已完成)
    expect(bao.fu_pan_nei_rong).toBe('正文')
    expect((bao.fu_pan_ju_pi_zhu as unknown[]).length).toBe(8)
    expect((bao.fu_pan_duan as unknown[]).length).toBe(7)
  })

  it('生成失败时下发失败原因且数据全空', () => {
    const bao = 收口复盘载荷(复盘状态.生成失败, '复盘生成失败，请重试', {})
    expect(bao.fu_pan_zhuang_tai).toBe(复盘状态.生成失败)
    expect(bao.fu_pan_shi_bai_yuan_yin).toBe('复盘生成失败，请重试')
    expect(bao.fu_pan_nei_rong).toBeNull()
  })
})

describe('战绩路由不再转发库里旧状态', () => {
  it('路由走统一推导与收口，不完整必为生成中', () => {
    const yuan = readFileSync(resolve(__dirname, '../../routes/战绩.ts'), 'utf8')
    expect(yuan).toContain('推导复盘状态')
    expect(yuan).toContain('收口复盘载荷')
    expect(yuan).not.toContain('dangAn.fu_pan_zhuang_tai ??')
    expect(yuan).not.toContain('fu_pan_zhuang_tai: dangAn.fu_pan_zhuang_tai')
  })
})

function 装库(zhuangTai = 'wei_sheng_cheng', qiTa: Record<string, unknown> = {}) {
  查询.mockImplementation(async (yuJu: string) => {
    const wenBen = String(yuJu)
    if (wenBen.includes('FROM "游戏档案" d')) {
      return {
        rows: [
          {
            ID: 'd-1',
            用户ID: 'u-1',
            角色ID: 'j-1',
            结果类型: 'shi_bai_bei_qi_pian',
            复盘内容: null,
            复盘数据: { zhuang_tai: zhuangTai, ...qiTa },
            结局文案: null,
          },
        ],
      }
    }
    if (wenBen.includes('COUNT(*)')) return { rows: [{ 条数: 1, 最新: '2026-12-19' }] }
    if (wenBen.includes('RETURNING "ID"')) return { rows: [{ ID: 'd-1' }] }
    return { rows: [] }
  })
}

beforeEach(() => {
  查询.mockReset()
  生成复盘.mockReset()
  加锁.mockReset()
  解锁.mockReset()
  加锁.mockResolvedValue('OK')
  解锁.mockResolvedValue(1)
  清空复盘调度()
})

afterEach(() => {
  清空复盘调度()
})

describe('确保复盘生成幂等', () => {
  it('并发请求只跑一个生成任务', async () => {
    装库()
    生成复盘.mockImplementation(async () => {
      await Promise.resolve()
      return { fu_pan_nei_rong: '正文' }
    })
    await Promise.all([确保复盘生成('d-1'), 确保复盘生成('d-1'), 确保复盘生成('d-1')])
    expect(生成复盘).toHaveBeenCalledTimes(1)
    expect(加锁).toHaveBeenCalledTimes(1)
  })

  it('库里是新鲜生成中时，另一个实例不重复抢占用', async () => {
    装库('sheng_cheng_zhong', { sheng_cheng_kai_shi_chuo: Date.now() - 60 * 1000 })
    await 确保复盘生成('d-1')
    expect(生成复盘).not.toHaveBeenCalled()
  })

  it('上一实例在写入生成中后退出，占用超时后能自愈重跑', async () => {
    装库('sheng_cheng_zhong', { sheng_cheng_kai_shi_chuo: Date.now() - 31 * 60 * 1000 })
    生成复盘.mockResolvedValue({ fu_pan_nei_rong: '正文' })
    await 确保复盘生成('d-1')
    expect(生成复盘).toHaveBeenCalledTimes(1)
    const 写过清理 = 查询.mock.calls.some(([, canShu]) => {
      const lie = (canShu as unknown[] | undefined) ?? []
      return String(lie[1] ?? '').includes(复盘状态.未生成) && String(lie[2] ?? '') === 复盘状态.生成中
    })
    expect(写过清理).toBe(true)
  })

  it('老数据缺占用时刻时按超时处理，不被永久卡在生成中', async () => {
    装库('sheng_cheng_zhong')
    生成复盘.mockResolvedValue({ fu_pan_nei_rong: '正文' })
    await 确保复盘生成('d-1')
    expect(生成复盘).toHaveBeenCalledTimes(1)
  })

  it('生成抛错时写入失败终态，不把状态留在生成中', async () => {
    装库()
    生成复盘.mockRejectedValueOnce(new Error('模型超时'))
    await 确保复盘生成('d-1')
    const xieRu = 查询.mock.calls.map(([, canShu]) => String((canShu as unknown[] | undefined)?.[1] ?? '')).join('|')
    expect(xieRu).toContain(复盘状态.生成失败)
  })
})
