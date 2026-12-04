import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')
const 目标版本 = '5' + '.10'

const 消费点 = [
  { 路径: 'utils/埋点.ts', 消费: ['ban_ben: yingYongBanBen'] },
  { 路径: 'utils/错误上报.ts', 消费: ['ban_ben: yingYongBanBen'] },
  { 路径: 'utils/CaoDiBeiJing.ts', 消费: ['canShu?.banBen ?? yingYongBanBen', 'v=${suoFang}'] },
  { 路径: 'components/全局菜单.vue', 消费: ['yingYongBanBen', 'const banBenHao = yingYongBanBen'] },
]

function 列出源码(目录 = 源码根): string[] {
  const 出: string[] = []
  for (const 项 of readdirSync(目录, { withFileTypes: true })) {
    if (项.name === 'node_modules' || 项.name === '__tests__') continue
    const 全 = resolve(目录, 项.name)
    if (项.isDirectory()) {
      出.push(...列出源码(全))
    } else if (项.isFile() && /\.(?:ts|vue)$/.test(项.name)) {
      出.push(全)
    }
  }
  return 出
}

describe('FP-02 业务版本号单源', () => {
  it('站点配置导出的业务版本为目标值', async () => {
    const 配置 = await import('@/config/站点配置')
    expect(配置.yingYongBanBen).toBe(目标版本)
  })

  it('所有菜单、埋点、错误上报与草地 URL 消费点继续从同一常量取值', () => {
    for (const { 路径, 消费 } of 消费点) {
      const 源 = 读(路径)
      expect(源, 路径).toContain("from '@/config/站点配置'")
      expect(源, 路径).toContain('yingYongBanBen')
      for (const 片段 of 消费) {
        expect(源, `${路径} 应包含 ${片段}`).toContain(片段)
      }
    }
  })

  it('全仓业务源码只有站点配置出现目标业务版本字面量', () => {
    const 命中: string[] = []
    for (const 文件 of 列出源码()) {
      if (readFileSync(文件, 'utf8').includes(目标版本)) {
        命中.push(文件.replace(/\\/g, '/'))
      }
    }
    expect(命中).toEqual([resolve(源码根, 'config/站点配置.ts').replace(/\\/g, '/')])
  })

  it('协议版本与 version.txt 刷新戳机制保持原样', () => {
    const 隐私 = 读('assets/yinSiZhengCe.txt')
    const 协议 = 读('assets/yongHuXieYi.txt')
    expect(隐私).toContain('版本号：V1.0')
    expect(隐私).toContain('最新更新日期：2026年5月10日')
    expect(协议).toContain('版本号：V1.0')
    expect(协议).toContain('最新更新日期：2026年5月10日')
    const 配置源 = 读('config/站点配置.ts')
    expect(配置源).not.toContain('version.txt')
  })
})
