import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { JunShiPeiZhi } from '../../config/军师配置'
import { huoQuJunShiLieBiao } from '../军师'

const 后端根 = resolve(__dirname, '..', '..', '..')
const 读源 = (...路径段: string[]) => readFileSync(resolve(后端根, 'src', ...路径段), 'utf8')

describe('FP-04 军师列表玄锐暮链路', () => {
  it('配置中玄锐暮字段齐全', () => {
    const 玄锐暮 = JunShiPeiZhi.xuanRuiMu
    expect(玄锐暮.id).toBe('xuanRuiMu')
    expect(玄锐暮.mingCheng).toBe('玄锐暮')
    expect(玄锐暮.biaoQian).toBeTruthy()
    expect(玄锐暮.miaoShu).toBeTruthy()
    expect(玄锐暮.touXiang).toBeTruthy()
    expect(玄锐暮.xiTongTiShi).toBeTruthy()
  })

  it('列表服务从配置遍历出玄锐暮且无重复', async () => {
    const 结果 = await huoQuJunShiLieBiao()
    const 玄锐暮们 = 结果.junShiLieBiao.filter((xiang) => xiang.id === 'xuanRuiMu')
    expect(玄锐暮们).toHaveLength(1)
    expect(玄锐暮们[0].mingCheng).toBe('玄锐暮')
    expect(结果.junShiLieBiao).toHaveLength(Object.keys(JunShiPeiZhi).length)
  })

  it('列表接口直接透传服务结果', () => {
    const 路由源 = 读源('routes', '消息.ts')
    expect(路由源).toContain("luYou.get(")
    expect(路由源).toContain("'/军师/列表'")
    expect(路由源).toContain('const jieGuo = await huoQuJunShiLieBiao()')
    expect(路由源).toContain('{ junShiLieBiao: jieGuo.junShiLieBiao }')
    expect(路由源).toMatch(/import\s*\{[^}]*huoQuJunShiLieBiao[^}]*\}\s*from\s*'\.\.\/services\/军师'/)
  })

  const 编译文件 = resolve(后端根, 'dist', 'config', '军师配置.js')

  it.skipIf(!existsSync(编译文件))('编译产物仍含玄锐暮配置', () => {
    const 编译源 = readFileSync(编译文件, 'utf8')
    expect(编译源).toContain('玄锐暮')
    expect(编译源).toContain('xuanRuiMu')
  })
})
