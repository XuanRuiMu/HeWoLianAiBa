import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GuoDuJiuXuPeiZhi } from '@/config/站点配置'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 过渡源 = 读('components/页面过渡载入.vue')
const 请求源 = 读('api/请求.ts')

describe('过渡退场必须等目标页真正就绪', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('就绪探测在画帧、字体、图片之后还要等首屏请求静下来，才上报就绪', () => {
    const 探测段 = 过渡源.split('async function ceJiuXu')[1]?.split('watch(')[0] ?? ''
    expect(探测段.length).toBeGreaterThan(0)
    const 请求空闲位置 = 探测段.indexOf('等待请求空闲(')
    const 上报位置 = 探测段.indexOf('shangBaoJiuXu(')
    expect(请求空闲位置).toBeGreaterThan(-1)
    expect(上报位置).toBeGreaterThan(请求空闲位置)
    expect(探测段.indexOf('jieMaGuanJianTuPian(')).toBeLessThan(请求空闲位置)
    expect(探测段.indexOf('dengDaiZiTi(')).toBeLessThan(请求空闲位置)
  })

  it('请求空闲等待读取在途计数并在请求结束后收敛', async () => {
    expect(请求源).toContain('export function 取在途请求数')
    expect(请求源).toContain('export function 等待请求空闲')
    expect(请求源).toContain('JinXingZhongQingQiu')
    const 模块 = await import('@/api/请求')
    expect(模块.取在途请求数()).toBe(0)
    const 起点 = Date.now()
    await 模块.等待请求空闲(1, 500)
    expect(Date.now() - 起点).toBeLessThan(500)
  })

  it('等待参数走配置且上限小于过渡总超时', () => {
    expect(GuoDuJiuXuPeiZhi.qingQiuJingMoCiShu).toBeGreaterThanOrEqual(1)
    expect(GuoDuJiuXuPeiZhi.qingQiuShangXianHaoMiao).toBeLessThan(8000)
    expect(过渡源).toContain('GuoDuJiuXuPeiZhi.qingQiuJingMoCiShu')
    expect(过渡源).toContain('GuoDuJiuXuPeiZhi.qingQiuShangXianHaoMiao')
  })
})
