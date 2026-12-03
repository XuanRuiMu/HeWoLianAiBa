import { afterEach, describe, expect, it, vi } from 'vitest'
import { 计算压缩阈值, 压缩阈值占上下文比例, 摘要默认最大字符 } from '../../config/AI配置'

async function duQuPeiZhi() {
  vi.resetModules()
  const { AI配置 } = await import('../../config/AI配置')
  return AI配置
}

describe('记忆压缩触发阈值', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('环境变量未配置时阈值等于上下文预算的比例值且小于上下文预算', async () => {
    vi.stubEnv('YA_SUO_TOKEN_YU_ZHI', '')
    const peiZhi = await duQuPeiZhi()
    const yuSuan = peiZhi.prompt.shangXiaWenTokenYuSuan
    expect(yuSuan).toBe(60000)
    expect(peiZhi.zhaiYao.yaSuoTokenYuZhi).toBe(Math.floor(yuSuan * 压缩阈值占上下文比例))
    expect(peiZhi.zhaiYao.yaSuoTokenYuZhi).toBe(36000)
    expect(peiZhi.zhaiYao.yaSuoTokenYuZhi).toBeLessThan(yuSuan)
  })

  it('计算压缩阈值随上下文预算等比派生，异常预算回落到1', () => {
    expect(计算压缩阈值(100000)).toBe(60000)
    expect(计算压缩阈值(60000)).toBe(36000)
    expect(计算压缩阈值(0)).toBe(1)
    expect(计算压缩阈值(Number.NaN)).toBe(1)
  })

  it('环境变量配置后覆盖阈值', async () => {
    vi.stubEnv('YA_SUO_TOKEN_YU_ZHI', '2048')
    expect((await duQuPeiZhi()).zhaiYao.yaSuoTokenYuZhi).toBe(2048)
  })

  it('环境变量不是正整数时回落到派生阈值', async () => {
    vi.stubEnv('YA_SUO_TOKEN_YU_ZHI', '不是数字')
    expect((await duQuPeiZhi()).zhaiYao.yaSuoTokenYuZhi).toBe(36000)
    vi.stubEnv('YA_SUO_TOKEN_YU_ZHI', '-5')
    expect((await duQuPeiZhi()).zhaiYao.yaSuoTokenYuZhi).toBe(36000)
  })
})

describe('摘要长度上限', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('默认上限能承载长关系且大于300', async () => {
    vi.stubEnv('ZHAI_YAO_ZUI_DA_ZI_FU', '')
    const peiZhi = await duQuPeiZhi()
    expect(peiZhi.zhaiYao.zuiDaZiFu).toBe(摘要默认最大字符)
    expect(peiZhi.zhaiYao.zuiDaZiFu).toBe(3000)
    expect(peiZhi.zhaiYao.zuiDaZiFu).toBeGreaterThan(300)
  })

  it('环境变量配置后覆盖摘要上限', async () => {
    vi.stubEnv('ZHAI_YAO_ZUI_DA_ZI_FU', '1200')
    expect((await duQuPeiZhi()).zhaiYao.zuiDaZiFu).toBe(1200)
  })

  it('环境变量不是正整数时回落到默认上限', async () => {
    vi.stubEnv('ZHAI_YAO_ZUI_DA_ZI_FU', '不是数字')
    expect((await duQuPeiZhi()).zhaiYao.zuiDaZiFu).toBe(3000)
    vi.stubEnv('ZHAI_YAO_ZUI_DA_ZI_FU', '0')
    expect((await duQuPeiZhi()).zhaiYao.zuiDaZiFu).toBe(3000)
  })
})
