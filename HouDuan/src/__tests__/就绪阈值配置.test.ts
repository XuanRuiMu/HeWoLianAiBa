import { afterEach, describe, expect, it, vi } from 'vitest'

function 清环境(): void {
  delete process.env.SHU_JU_KU_JIU_XU_SHI_BAI_CI_SHU
  delete process.env.SHU_JU_KU_JIU_XU_SHI_BAI_CHUANG_KOU_HAO_MIAO
  vi.resetModules()
}

afterEach(清环境)

describe('就绪阈值来自环境变量', () => {
  it('未配置时取默认：3 次 / 180000 毫秒', async () => {
    清环境()
    const { peiZhi } = await import('../config')
    expect(peiZhi.shuJuKuJiuXu.shiBaiCiShu).toBe(3)
    expect(peiZhi.shuJuKuJiuXu.shiBaiChuangKouHaoMiao).toBe(180000)
  })

  it('配置后按配置取值', async () => {
    清环境()
    process.env.SHU_JU_KU_JIU_XU_SHI_BAI_CI_SHU = '5'
    process.env.SHU_JU_KU_JIU_XU_SHI_BAI_CHUANG_KOU_HAO_MIAO = '300000'
    vi.resetModules()
    const { peiZhi } = await import('../config')
    expect(peiZhi.shuJuKuJiuXu.shiBaiCiShu).toBe(5)
    expect(peiZhi.shuJuKuJiuXu.shiBaiChuangKouHaoMiao).toBe(300000)
  })
})
