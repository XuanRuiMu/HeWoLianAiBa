import { describe, expect, it, vi, beforeEach } from 'vitest'

const { debug日志桩 } = vi.hoisted(() => ({
  debug日志桩: {
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
  },
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: debug日志桩,
}))

import {
  qingLiLuoKuKuai,
  qingLiTiJiaoKuai,
} from '../消息内容块'

const 调试日志 = debug日志桩 as unknown as {
  warn: ReturnType<typeof vi.fn>
  debug: ReturnType<typeof vi.fn>
}

const 图片Id = '11111111-1111-4111-8111-111111111111'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('消息内容块解析修复', () => {
  it('标准文字块 round-trip：写入清洗后的数组送进读侧可解析且不告警', () => {
    const 写入 = qingLiTiJiaoKuai([{ lei_xing: 'wenzi', nei_rong: '你好' }], '写入')
    expect(写入.kuai).toEqual([{ lei_xing: 'wenzi', nei_rong: '你好' }])
    const 读取 = qingLiLuoKuKuai(写入.kuai, 'm-std-text')
    expect(读取).toEqual([{ lei_xing: 'wenzi', nei_rong: '你好' }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('标准图片块 round-trip：合法 UUID 返回图片块且不告警', () => {
    const 写入 = qingLiTiJiaoKuai([{ lei_xing: 'tupian', mei_ti_id: 图片Id }], '写入')
    expect(写入.kuai).toEqual([{ lei_xing: 'tupian', mei_ti_id: 图片Id }])
    const 读取 = qingLiLuoKuKuai(写入.kuai, 'm-std-img')
    expect(读取).toEqual([{ lei_xing: 'tupian', mei_ti_id: 图片Id }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('历史形状 {type:"text", text} 能解析为文字块', () => {
    const 块 = qingLiLuoKuKuai([{ type: 'text', text: '你好' }], 'm-hist-1')
    expect(块).toEqual([{ lei_xing: 'wenzi', nei_rong: '你好' }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('历史形状 {type:"text", nei_rong} 能解析为文字块', () => {
    const 块 = qingLiLuoKuKuai([{ type: 'text', nei_rong: '你好' }], 'm-hist-2')
    expect(块).toEqual([{ lei_xing: 'wenzi', nei_rong: '你好' }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('历史形状 {leiXing:"wenzi", nei_rong} 能解析为文字块', () => {
    const 块 = qingLiLuoKuKuai([{ leiXing: 'wenzi', nei_rong: '你好' }], 'm-hist-3')
    expect(块).toEqual([{ lei_xing: 'wenzi', nei_rong: '你好' }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('历史形状 {类型:"wenzi", 内容} 能解析为文字块', () => {
    const 块 = qingLiLuoKuKuai([{ 类型: 'wenzi', 内容: '你好' }], 'm-hist-4')
    expect(块).toEqual([{ lei_xing: 'wenzi', nei_rong: '你好' }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('历史形状 {type:"tupian", mei_ti_id} 能解析为图片块', () => {
    const 块 = qingLiLuoKuKuai([{ type: 'tupian', mei_ti_id: 图片Id }], 'm-hist-5')
    expect(块).toEqual([{ lei_xing: 'tupian', mei_ti_id: 图片Id }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('历史表情包单元素块（无 mei_ti_id、有 duan_ming）能解析且不回退', () => {
    const 块 = qingLiLuoKuKuai(
      [{ lei_xing: 'tupian', mei_ti_lei_bie: 'biaoqingshu', duan_ming: '开心' }],
      'm-hist-6',
    )
    expect(块).not.toBeNull()
    expect(块).toHaveLength(1)
    expect(块?.[0]?.lei_xing).toBe('tupian')
    expect(块?.[0]?.mei_ti_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    )
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('双重编码：JSON 字符串形式的内容块同样可解析', () => {
    const 字符串 = JSON.stringify([{ type: 'text', text: '字符串块' }])
    const 块 = qingLiLuoKuKuai(字符串, 'm-hist-7')
    expect(块).toEqual([{ lei_xing: 'wenzi', nei_rong: '字符串块' }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('混合脏元素：安全跳过无法解析项，仍解析可用文字块', () => {
    const 块 = qingLiLuoKuKuai(
      [
        { type: 'text', nei_rong: '第一行' },
        { foo: 1 },
        { leiXing: 'wenzi', nei_rong: '第二行' },
      ],
      'm-mix-1',
    )
    expect(块).toEqual([
      { lei_xing: 'wenzi', nei_rong: '第一行' },
      { lei_xing: 'wenzi', nei_rong: '第二行' },
    ])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('写入归一化：非标准键名提交经 qingLiTiJiaoKuai 变为标准形状，且 round-trip 成功', () => {
    const 写入 = qingLiTiJiaoKuai([{ type: 'text', text: '写入归一化' }], '写入归一化')
    expect(写入.kuai).toEqual([{ lei_xing: 'wenzi', nei_rong: '写入归一化' }])
    expect(写入.diuQi).toEqual([])
    const 读取 = qingLiLuoKuKuai(写入.kuai, 'm-write-1')
    expect(读取).toEqual([{ lei_xing: 'wenzi', nei_rong: '写入归一化' }])
    expect(调试日志.warn).not.toHaveBeenCalled()
  })

  it('全部元素无法解析时安全回退 null，首次 warn 可诊断且不泄露正文', () => {
    const 块 = qingLiLuoKuKuai([{ foo: '绝密正文' }], 'm-dirty-1')
    expect(块).toBeNull()
    expect(调试日志.warn).toHaveBeenCalledTimes(1)
    const 参数 = 调试日志.warn.mock.calls[0]?.[2]
    expect(JSON.stringify(参数)).not.toContain('绝密正文')
  })

  it('同一脏消息重复读取：首次 warn，后续不再重复 warn（降为 debug）', () => {
    const id = 'm-dirty-repeat'
    qingLiLuoKuKuai([{ foo: 1 }], id)
    expect(调试日志.warn).toHaveBeenCalledTimes(1)
    expect(调试日志.debug).not.toHaveBeenCalled()

    qingLiLuoKuKuai([{ foo: 1 }], id)
    qingLiLuoKuKuai([{ foo: 1 }], id)
    expect(调试日志.warn).toHaveBeenCalledTimes(1)
    expect(调试日志.debug).toHaveBeenCalledTimes(2)
  })

  it('不同消息ID的脏数据各自首次告警，互不影响', () => {
    qingLiLuoKuKuai([{ foo: 1 }], 'm-diff-a')
    qingLiLuoKuKuai([{ foo: 1 }], 'm-diff-b')
    expect(调试日志.warn).toHaveBeenCalledTimes(2)
  })

  it('非数组形状返回 null 并首次告警，重复读取不重复 warn', () => {
    const id = 'm-not-array'
    qingLiLuoKuKuai('不是数组' as unknown, id)
    expect(调试日志.warn).toHaveBeenCalledTimes(1)
    qingLiLuoKuKuai('不是数组' as unknown, id)
    expect(调试日志.warn).toHaveBeenCalledTimes(1)
    expect(调试日志.debug).toHaveBeenCalledTimes(1)
  })
})
