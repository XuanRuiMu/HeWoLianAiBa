import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 源码根 = resolve(__dirname, '..')
const 路由目录 = resolve(源码根, 'routes')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

const 认证命名 = ['认证', '登录', '注册', '发送码', '验证码', '重置密码', '刷新令牌']
const 路由字面量 = /\.(?:get|post|put|patch|delete|all|use|route)\(\s*['"`]([^'"`]+)['"`]/g

function 路由文件们(): string[] {
  return readdirSync(路由目录).filter((名) => 名.endsWith('.ts'))
}

describe('认证唯一入口', () => {
  it('server.ts 把 /api/认证 只挂在账号服务反代上', () => {
    const 源码 = 读('server.ts')
    const 挂载 = 源码.match(/yingYong\.use\(\s*'\/api\/认证'\s*,\s*创建账号服务反代\(账号服务地址\)\s*\)/g) ?? []
    expect(挂载).toHaveLength(1)
    expect(源码).toContain("import { 创建账号服务反代, 读取账号服务地址 } from './middleware/账号服务反代'")
  })

  it('旧版进程内认证路由文件不存在', () => {
    expect(existsSync(resolve(路由目录, '认证.ts'))).toBe(false)
  })

  it('routes/ 下没有任何以 /认证 开头的路由', () => {
    const 命中: string[] = []
    for (const 文件 of 路由文件们()) {
      const 源码 = 读(`routes/${文件}`)
      for (const 匹配 of 源码.matchAll(路由字面量)) {
        const 路径 = 匹配[1]
        if (路径 === '/认证' || 路径.startsWith('/认证/')) 命中.push(`${文件}: ${路径}`)
      }
    }
    expect(命中).toEqual([])
  })

  it('routes/ 下没有认证命名的路由文件，也不直接签发令牌', () => {
    expect(路由文件们().filter((名) => 认证命名.some((词) => 名.includes(词)))).toEqual([])
    const 签发: string[] = []
    for (const 文件 of 路由文件们()) {
      if (/jwt\.sign\(|jsonwebtoken/.test(读(`routes/${文件}`))) 签发.push(文件)
    }
    expect(签发).toEqual([])
  })

  it('Bearer 校验仍经 账号绑定 注入共享包依赖', () => {
    expect(读('middleware/认证.ts')).toContain("from '../utils/jwt'")
    expect(读('utils/jwt.ts')).toContain("import '../账号绑定'")
    expect(读('账号绑定.ts')).toContain('设置认证依赖(创建账号依赖())')
    expect(读('账号依赖.ts')).toContain('export function 创建账号依赖(): 认证依赖')
  })
})
