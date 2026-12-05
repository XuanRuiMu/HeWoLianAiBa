import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'

vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    decr: vi.fn(async () => 0),
  },
}))

vi.mock('../../config/多模态配置', () => ({
  huoQuDuoMoTaiPeiZhi: vi.fn(() => ({
    yuYinLiJieQiYong: false,
    guiJiLiuDongJiChuUrl: '',
    guiJiLiuDongYuYinMoXing: '',
    音频理解启用: false,
    音频理解基础地址: '',
    音频理解模型: '',
    音频理解最大字节: 0,
    shiPinLiJieQiYong: false,
    tuXiangShengChengQiYong: false,
    tuXiangShengChengJiChuUrl: '',
    tuXiangShengChengMoXing: '',
    shiPinShengChengQiYong: true,
    shiPinShengChengJiChuUrl: 'https://shipin.example/v1',
    shiPinShengChengMoXing: 'MiniMaxAI/MiniMax-H3',
    meiRiShengChengShangXian: 3,
    qingQiuChaoShiHaoMiao: 60000,
    shengTuTiShiCiZuiDaZiFu: 500,
    shiPinTiShiCiZuiDaZiFu: 500,
    zhuDongShengTuZuiDiZongFen: 300,
    zhuDongShengTuGaiLv: 0.08,
    zhuDongShengTuRiShangXian: 3,
  })),
  huoQuShiPinShengChengMiYao: vi.fn(() => 'test-key'),
}))

vi.mock('../../utils/远端拉取', () => ({
  yanZhengYuanChengURL: vi.fn(async () => ({ he_fa: true })),
  liuShiXiaZaiYuanChengWenJian: vi.fn(async (_url: string, luJing: string) => {
    await require('fs').promises.writeFile(luJing, Buffer.from('mp4-bytes'))
    return { cheng_gong: true, mime: 'video/mp4' }
  }),
}))

import { debug日志 } from '../../utils/debug日志'
import { shengChengShiPin } from '../视频多模态'

const yuanShiFetch = globalThis.fetch
let 日志: { info: MockInstance; warn: MockInstance }

beforeEach(() => {
  日志 = { info: vi.spyOn(debug日志, 'info'), warn: vi.spyOn(debug日志, 'warn') }
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  globalThis.fetch = yuanShiFetch
})

describe('视频生成链路', () => {
  it('提交成功 → 轮询 Succeed → 返回视频字节并记 info', async () => {
    vi.useFakeTimers()
    const diaoYong = vi.fn(async (url: unknown) => {
      if (String(url).endsWith('/video/submit')) return { ok: true, json: async () => ({ requestId: 'req-1' }) }
      return { ok: true, json: async () => ({ status: 'Succeed', results: { videos: [{ url: 'https://cdn.example/v.mp4' }] } }) }
    })
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const renWu = shengChengShiPin({ tiShiCi: '一只猫在窗台上看雨', 用户ID: 'u1' })
    await vi.advanceTimersByTimeAsync(15000)
    const jieGuo = await renWu
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.mime).toBe('video/mp4')
    expect(jieGuo.shiPinZiJie?.toString()).toBe('mp4-bytes')
    const tiJiao = diaoYong.mock.calls[0] as unknown as [unknown, { body?: string }]
    expect(String(tiJiao[0])).toBe('https://shipin.example/v1/video/submit')
    const qingQiuTi = JSON.parse(String((tiJiao[1] as { body?: string }).body)) as Record<string, unknown>
    expect(qingQiuTi.model).toBe('MiniMaxAI/MiniMax-H3')
    expect(qingQiuTi.image_size).toBe('960x960')
    expect(日志.info.mock.calls.some((xiang) => xiang[0] === '视频生成' && String(xiang[1]).includes('成功'))).toBe(true)
  })

  it('提交失败时返回明确提示，不再轮询', async () => {
    const diaoYong = vi.fn(async () => ({ ok: false, status: 403, json: async () => ({}) }))
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const jieGuo = await shengChengShiPin({ tiShiCi: '一只猫', 用户ID: 'u1' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect((jieGuo.ti_shi || '').length).toBeGreaterThan(0)
    expect(diaoYong).toHaveBeenCalledTimes(1)
  })

  it('轮询返回 Failed 时给出失败提示', async () => {
    vi.useFakeTimers()
    const diaoYong = vi.fn(async (url: unknown) => {
      if (String(url).endsWith('/video/submit')) return { ok: true, json: async () => ({ requestId: 'req-1' }) }
      return { ok: true, json: async () => ({ status: 'Failed' }) }
    })
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const renWu = shengChengShiPin({ tiShiCi: '一只猫', 用户ID: 'u1' })
    await vi.advanceTimersByTimeAsync(15000)
    const jieGuo = await renWu
    expect(jieGuo.cheng_gong).toBe(false)
    expect((jieGuo.ti_shi || '').length).toBeGreaterThan(0)
  })

  it('状态成功但没有视频 URL 时按失败处理', async () => {
    vi.useFakeTimers()
    const diaoYong = vi.fn(async (url: unknown) => {
      if (String(url).endsWith('/video/submit')) return { ok: true, json: async () => ({ requestId: 'req-1' }) }
      return { ok: true, json: async () => ({ status: 'Succeed', results: { videos: [] } }) }
    })
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const renWu = shengChengShiPin({ tiShiCi: '一只猫', 用户ID: 'u1' })
    await vi.advanceTimersByTimeAsync(15000)
    const jieGuo = await renWu
    expect(jieGuo.cheng_gong).toBe(false)
    expect((jieGuo.ti_shi || '').length).toBeGreaterThan(0)
  })
})
