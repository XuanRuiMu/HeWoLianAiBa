import { describe, expect, it, vi } from 'vitest'

vi.mock('../../数据库', () => ({ 数据库: { query: vi.fn() } }))
vi.mock('../../redis', () => ({
  redis: { get: vi.fn(async () => null), set: vi.fn(async () => 'OK'), del: vi.fn(async () => 1) },
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  jiLuYouXiJieJu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('../../services/媒体存储', () => ({
  liuShiBaoCunMeiTi: vi.fn(),
  MeiTiCunChuCuoWu: class extends Error {},
  shengChengQianMingURL: vi.fn(() => '/mei-ti'),
}))
vi.mock('../../middleware/限流', () => ({
  liaoTianXianLiu: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
}))

import { yingSheHaoYouXiaoXi } from '../好友'

const 发送者 = '11111111-1111-4111-8111-111111111111'
const 接收者 = '22222222-2222-4222-8222-222222222222'
const 媒体ID = '44444444-4444-4444-8444-444444444444'
const 会话哈希 = 'a'.repeat(64)

function 造行(fuJian: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ID: '33333333-3333-4333-8333-333333333333',
    发送者ID: 发送者,
    接收者ID: 接收者,
    内容: '',
    类型: 'tuPian',
    媒体ID,
    内容块: JSON.stringify([{ lei_xing: 'tupian', mei_ti_id: 媒体ID }]),
    被引用消息ID: null,
    SHA256: 会话哈希,
    类别: 'tupian',
    原始文件名: '照片.png',
    大小字节: 2048,
    时长毫秒: null,
    宽: 600,
    高: 800,
    已读: false,
    撤回: false,
    创建时间: new Date('2026-12-06T10:00:00Z'),
    ...fuJian,
  }
}

const 上下文 = {
  kuaiOf: () => null,
  meiTiOf: (meiTiId: string) =>
    meiTiId === 媒体ID
      ? { sha256: 会话哈希, lei_bie: 'tupian', kuan: 600, gao: 800 }
      : null,
}

describe('好友消息下发媒体尺寸', () => {
  it('消息级与内容块级都带上传时写库的宽高', () => {
    const 出参 = yingSheHaoYouXiaoXi(造行(), 发送者, 上下文)
    expect(出参.mei_ti_kuan).toBe(600)
    expect(出参.mei_ti_gao).toBe(800)
    expect(出参.nei_rong_kuai[0]).toMatchObject({ lei_xing: 'tupian', kuan: 600, gao: 800 })
  })

  it('已撤回的消息不再外泄尺寸', () => {
    const 出参 = yingSheHaoYouXiaoXi(造行({ 撤回: true }), 发送者, 上下文)
    expect(出参.mei_ti_kuan).toBeNull()
    expect(出参.mei_ti_gao).toBeNull()
  })

  it('存量无尺寸行按空下发，前端走台账兜底', () => {
    const 出参 = yingSheHaoYouXiaoXi(造行({ 宽: null, 高: null }), 发送者, {
      ...上下文,
      meiTiOf: () => ({ sha256: 会话哈希, lei_bie: 'tupian', kuan: null, gao: null }),
    })
    expect(出参.mei_ti_kuan).toBeNull()
    expect(出参.nei_rong_kuai[0].kuan).toBeNull()
  })
})
