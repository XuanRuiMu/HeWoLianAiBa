import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../env', () => ({}))

const 键 = ['AI_DAN_CI_CHAO_SHI_HAO_MIAO', 'AI_CHONG_SHI_YU_LIANG_HAO_MIAO']

afterEach(() => {
  for (const k of 键) delete process.env[k]
  delete process.env['AI_DAN_CI_CHAO_SHI_HAO_MIAO_DaoYan']
  vi.resetModules()
})

async function 装载() {
  return await import('../AI配置')
}

describe('单次调用时限', () => {
  it('未配置时按任务类型给不同时限，重推理任务宽于聊天', async () => {
    const { 读取单次超时毫秒 } = await 装载()
    expect(读取单次超时毫秒('XieShou')).toBe(30_000)
    expect(读取单次超时毫秒('DaoYan')).toBe(90_000)
    expect(读取单次超时毫秒('JunShiQiuZhu')).toBe(120_000)
    expect(读取单次超时毫秒('WeiZhiLeiXing')).toBe(45_000)
  })

  it('类型专用环境变量优先于全局变量', async () => {
    process.env['AI_DAN_CI_CHAO_SHI_HAO_MIAO'] = '20000'
    process.env['AI_DAN_CI_CHAO_SHI_HAO_MIAO_DaoYan'] = '75000'
    const { 读取单次超时毫秒 } = await 装载()
    expect(读取单次超时毫秒('DaoYan')).toBe(75_000)
    expect(读取单次超时毫秒('XieShou')).toBe(20_000)
  })

  it('非法或过小的环境变量被忽略，回退到类型默认', async () => {
    process.env['AI_DAN_CI_CHAO_SHI_HAO_MIAO'] = '100'
    const { 读取单次超时毫秒 } = await 装载()
    expect(读取单次超时毫秒('XieShou')).toBe(30_000)
  })

  it('总预算等于单次时限加重试余量，避免重试把等待叠成数分钟', async () => {
    const { 读取单次超时毫秒, 读取调用总预算毫秒 } = await 装载()
    expect(读取调用总预算毫秒('JunShiQiuZhu')).toBe(读取单次超时毫秒('JunShiQiuZhu') + 30_000)
    process.env['AI_CHONG_SHI_YU_LIANG_HAO_MIAO'] = '10000'
    vi.resetModules()
    const 重新装载 = await import('../AI配置')
    expect(重新装载.读取调用总预算毫秒('JunShiQiuZhu')).toBe(130_000)
  })

  it('最长调用预算覆盖全部任务类型的上限', async () => {
    const { 读取最长调用预算毫秒, 读取调用总预算毫秒 } = await 装载()
    expect(读取最长调用预算毫秒()).toBeGreaterThanOrEqual(读取调用总预算毫秒('JiYiZhaiYao'))
  })
})
