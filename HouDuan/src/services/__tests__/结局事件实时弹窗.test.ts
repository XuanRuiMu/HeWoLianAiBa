import { describe, it, expect, vi, beforeEach } from 'vitest'

const 外呼返回 = { neiRong: '{}' }

vi.mock('../../数据库', () => ({
  数据库: { query: vi.fn(async () => ({ rows: [] })) },
}))

vi.mock('../../redis', () => ({
  redis: { set: vi.fn(async () => 'OK'), quit: vi.fn(async () => undefined) },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  redisRongDuanShiFouKaiLu: vi.fn(() => true),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: vi.fn(),
  sheZhiIo: vi.fn(),
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
  jiLuYouXiJieJu: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))

vi.mock('../../utils/通用模型调用', () => ({
  按配置调用: vi.fn(async () => ({ neiRong: 外呼返回.neiRong, yuanShuJu: {}, xinXi: { role: 'user', neiRong: '' } } as never)),
}))

vi.mock('../好感度', () => ({
  gengXinHaoGanDu: vi.fn(async () => undefined),
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 500 })),
}))

vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: vi.fn(async () => ({ id: 'm-1' })),
}))

vi.mock('../复盘', () => ({ shengChengFuPan: vi.fn(async () => undefined) }))
vi.mock('../挑战积分', () => ({ jieSuanTiaoZhanDuiJu: vi.fn(async () => undefined) }))

vi.mock('../公开编号', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../公开编号')>()),
  huoQuJiaoSeBianHao: vi.fn(async () => 'JS3240C0103E80AE41'),
}))

import { tuiSongYouXiShiJian, chuLiYouXiJieShu } from '../胜利失败条件'
import { 数据库 } from '../../数据库'
import { huoQuIo } from '../../socket/io'
import { 按配置调用 } from '../../utils/通用模型调用'
import { huoQuJiaoSeBianHao } from '../公开编号'

const 内部UUID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const 公开编号 = 'JS3240C0103E80AE41'

const 胜利结算 = {
  jie_guo_lei_xing: 'sheng_li_ai_qing',
  zhuang_tai_wen_ben: '你把这段关系谈成了',
  jie_guo_wen_an: '',
  shi_fou_tong_guan: true,
  ke_ji_xu_liao_tian: true,
  shi_fou_zha_xing: false,
  dang_an_id: 'd-1',
} as never

const 失败结算 = {
  jie_guo_lei_xing: 'shi_bai_bei_cha_qu',
  zhuang_tai_wen_ben: '缘分到此为止',
  jie_guo_wen_an: '',
  shi_fou_tong_guan: false,
  ke_ji_xu_liao_tian: false,
  shi_fou_zha_xing: false,
  dang_an_id: null,
} as never

let emitMock: ReturnType<typeof vi.fn>

function 搭建IoMock(): void {
  emitMock = vi.fn()
  const toMock = vi.fn(() => ({ emit: emitMock }))
  vi.mocked(huoQuIo).mockReturnValue({ to: toMock } as never)
}

function 断言游戏事件被推送(角色ID期望: string, 预期结算: { jie_guo_lei_xing: string }) {
  expect(emitMock).toHaveBeenCalledWith('游戏事件', expect.objectContaining({ 角色ID: 角色ID期望 }))
  const 负载 = emitMock.mock.calls.find((调用) => 调用[0] === '游戏事件')![1]
  expect(负载.角色ID).toBe(角色ID期望)
  expect(负载.角色ID).not.toBe(内部UUID)
  expect(负载.lei_xing).toBe(预期结算.jie_guo_lei_xing)
}

describe('结局事件实时弹窗：角色ID 口径', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    外呼返回.neiRong = '{}'
    vi.mocked(按配置调用).mockResolvedValue({ neiRong: 外呼返回.neiRong, yuanShuJu: {}, xinXi: { role: 'user', neiRong: '' } } as never)
    vi.mocked(huoQuJiaoSeBianHao).mockResolvedValue(公开编号)
    搭建IoMock()
  })

  it('胜利结局：实际 emit 的角色ID 是公开编号而非内部 UUID', async () => {
    await tuiSongYouXiShiJian('11111111-1111-4111-8111-111111111111', 内部UUID, 胜利结算)
    断言游戏事件被推送(公开编号, 胜利结算)
  })

  it('失败结局：实际 emit 的角色ID 同样是公开编号', async () => {
    await tuiSongYouXiShiJian('11111111-1111-4111-8111-111111111111', 内部UUID, 失败结算)
    断言游戏事件被推送(公开编号, 失败结算)
  })

  it('公开编号查询失败时不发事件并记 error，绝不回退内部 UUID', async () => {
    vi.mocked(huoQuJiaoSeBianHao).mockRejectedValue(new Error('库不可用'))
    await tuiSongYouXiShiJian('11111111-1111-4111-8111-111111111111', 内部UUID, 胜利结算)
    expect(emitMock.mock.calls.some((调用) => 调用[0] === '游戏事件')).toBe(false)
  })

  it('公开编号查询结果仍是内部 UUID 时同样不发事件', async () => {
    vi.mocked(huoQuJiaoSeBianHao).mockResolvedValue(内部UUID)
    await tuiSongYouXiShiJian('11111111-1111-4111-8111-111111111111', 内部UUID, 胜利结算)
    expect(emitMock.mock.calls.some((调用) => 调用[0] === '游戏事件')).toBe(false)
  })
})

describe('结局事件实时弹窗：通过 chuLiYouXiJieShu 共用路径', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    外呼返回.neiRong = '{}'
    vi.mocked(按配置调用).mockResolvedValue({ neiRong: 外呼返回.neiRong, yuanShuJu: {}, xinXi: { role: 'user', neiRong: '' } } as never)
    vi.mocked(huoQuJiaoSeBianHao).mockResolvedValue(公开编号)
    搭建IoMock()
    vi.mocked(数据库.query).mockImplementation(async (sql: string) => {
      if (sql.includes('"性别" FROM "角色"')) return { rows: [{ 性别: '未知' }] }
      if (sql.includes('"结局状态", "封存" FROM "角色"')) return { rows: [{ 结局状态: null, 封存: null }] }
      if (sql.includes('UPDATE "角色" SET "封存"')) return { rowCount: 1 }
      if (sql.includes('INSERT INTO "游戏结局"')) return { rowCount: 1 }
      if (sql.includes('INSERT INTO "游戏档案"')) return { rowCount: 1 }
      if (sql.includes('UPDATE "角色" SET "结局文案"')) return { rowCount: 1 }
      if (sql.includes('FROM "角色" r LEFT JOIN "游戏档案" d')) {
        return { rows: [{ 是否渣型: false, 档案ID: 'd-1' }] }
      }
      return { rows: [] }
    })
  })

  it('胜利结算走 tuiSongYouXiShiJian 并 emit 公开编号', async () => {
    const 结果 = await chuLiYouXiJieShu('11111111-1111-4111-8111-111111111111', 内部UUID, 'sheng_li_ai_qing', undefined, [])
    expect(结果).not.toBeNull()
    const 负载 = emitMock.mock.calls.find((调用) => 调用[0] === '游戏事件')![1]
    expect(负载.角色ID).toBe(公开编号)
    expect(负载.角色ID).not.toBe(内部UUID)
  })

  it('失败结算走 tuiSongYouXiShiJian 并 emit 公开编号', async () => {
    const 结果 = await chuLiYouXiJieShu('11111111-1111-4111-8111-111111111111', 内部UUID, 'shi_bai_bei_cha_qu', undefined, [])
    expect(结果).not.toBeNull()
    const 负载 = emitMock.mock.calls.find((调用) => 调用[0] === '游戏事件')![1]
    expect(负载.角色ID).toBe(公开编号)
  })
})
