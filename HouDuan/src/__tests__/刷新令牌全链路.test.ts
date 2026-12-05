import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import jwt from 'jsonwebtoken'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { 设置认证依赖 } from '@ranshaozhiyun/zhanghao'
import type { 认证依赖 } from '@ranshaozhiyun/zhanghao'
import { redis } from '../redis'
import { 刷新令牌, 按ID查用户 } from '@ranshaozhiyun/zhanghao'
import {
  cunChuRefreshToken,
  cheXiaoYongHuSuoYouRefreshToken,
  jianCeRefreshTokenChongFu,
  shanChuRefreshToken,
  xiaoHaoRefreshToken,
} from '@ranshaozhiyun/zhanghao'

const 用户ID = '7f1c2a44-8a1f-4c55-9b0e-6a3f2d1e0001'
const 密钥 = 'shua-xin-ce-shi-mi-yao-32zi-jie-chang-du'

const 依赖桩 = {
  redis,
  配置: { 刷新令牌YouXiaoMiao: 600 },
  数据库: {
    query: async (yuJu: string) => {
      if (!yuJu.includes('"用户完整资料"')) return { rows: [] }
      return {
        rows: [
          {
            ID: 用户ID,
            手机号: '+8619900001234',
            用户名: '刷新用例号',
            昵称: '刷新用例号',
          },
        ],
      }
    },
  },
  令牌: {
    过期: '15m',
    签发: (zaiHe: Record<string, unknown>) =>
      jwt.sign({ ...zaiHe, qianFaHaoMiao: Date.now() }, 密钥, {
        algorithm: 'HS256',
        expiresIn: '1h',
      }),
    校验: (lingPai: string) =>
      jwt.verify(lingPai, 密钥, { algorithms: ['HS256'] }) as Record<string, unknown>,
  },
  角色: { 取管理角色: () => null, 取角色能力: () => [] },
  掩码: { 隐藏手机号: (hao: string) => hao },
  媒体: { 重新签名: (luJing: string) => luJing },
  翻译: (_yu: string, jian: string) => jian,
  依赖调用: { 包装: async (_ming: string, zhiXing: () => Promise<unknown>) => zhiXing() },
  日志: { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} },
}

async function qingLi键(): Promise<void> {
  const jian = await redis.keys(`*${用户ID}*`)
  if (jian.length > 0) await redis.del(...jian)
}

beforeAll(() => {
  设置认证依赖(依赖桩 as unknown as 认证依赖)
})

afterEach(async () => {
  await qingLi键()
})

afterAll(async () => {
  await qingLi键()
})

describe('刷新令牌：Lua 脚本可编译且语义不变', () => {
  it('Lua 脚本里不得出现任何非 ASCII 字符（Redis Lua 解析器会拒绝编译）', () => {
    const yuanMa = readFileSync(
      resolve(__dirname, '../../../../燃烧之陨公共文件/账号/src/services/令牌存储.ts'),
      'utf8',
    )
    const piPei = /const XiaoHaoLua = `([\s\S]*?)`/.exec(yuanMa)
    expect(piPei, '未找到刷新令牌的 Lua 脚本').not.toBeNull()
    const 非Ascii = [...(piPei?.[1] ?? '')].filter((zi) => zi.codePointAt(0)! > 0x7f)
    expect(非Ascii, `Lua 脚本含非 ASCII 字符：${非Ascii.join('')}`).toEqual([])
  })

  it('脚本通过 KEYS/ARGV 传参，不把键名写死在脚本里', () => {
    const yuanMa = readFileSync(
      resolve(__dirname, '../../../../燃烧之陨公共文件/账号/src/services/令牌存储.ts'),
      'utf8',
    )
    const piPei = /const XiaoHaoLua = `([\s\S]*?)`/.exec(yuanMa)
    const jiaoBen = piPei?.[1] ?? ''
    expect(jiaoBen).toContain('KEYS[1]')
    expect(jiaoBen).toContain('KEYS[2]')
    expect(jiaoBen).toContain('KEYS[3]')
    expect(jiaoBen).toContain('ARGV[4]')
  })
})

describe('刷新令牌：正常刷新', () => {
  it('有效 refresh token 换到新 access token 与新的 refresh token', async () => {
    await cunChuRefreshToken(用户ID, '正常令牌')
    const jieGuo = await 刷新令牌(`${用户ID}:正常令牌`)
    expect(jieGuo.cheng_gong).toBe(true)
    const shuJu = jieGuo.shu_ju
    expect(shuJu, '刷新成功却没有返回令牌').toBeDefined()
    const zaiHe = jwt.verify(shuJu!.令牌, 密钥) as Record<string, unknown>
    expect(zaiHe.用户ID).toBe(用户ID)
    expect(zaiHe.tokenType).toBe('access')
    expect(shuJu!.刷新令牌.startsWith(`${用户ID}:`)).toBe(true)
    expect(shuJu!.刷新令牌).not.toBe(`${用户ID}:正常令牌`)
  })

  it('刷新成功后旧 refresh token 被消费：主键删除、用户集合摘除、墓碑写入', async () => {
    await cunChuRefreshToken(用户ID, '消费令牌')
    const jieGuo = await xiaoHaoRefreshToken('消费令牌', 用户ID)
    expect(jieGuo.chengGong).toBe(true)
    expect(await redis.exists(`refresh_token:${用户ID}:消费令牌`)).toBe(0)
    expect(await redis.sismember(`refresh_token_user:${用户ID}`, '消费令牌')).toBe(0)
    const tomb = await redis.exists(`xiao_hao_refresh_token:${用户ID}:消费令牌`)
    expect(tomb).toBe(1)
    const haoMiao = await redis.ttl(`xiao_hao_refresh_token:${用户ID}:消费令牌`)
    expect(haoMiao).toBeGreaterThan(0)
    const shengYu = await redis.keys(`refresh_token:${用户ID}:` + '*')
    expect(shengYu.every((jian) => !jian.endsWith('消费令牌'))).toBe(true)
  })
})

describe('刷新令牌：过期令牌', () => {
  it('未存活的 refresh token 返回失败且不下发新令牌', async () => {
    const jieGuo = await 刷新令牌(`${用户ID}:已过期令牌`)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.shu_ju).toBeUndefined()
    expect(jieGuo.ti_shi).toContain('不存在或已过期')
  })

  it('Redis 里已过期的 refresh token 视为无效（过期即键消失）', async () => {
    await redis.set(`refresh_token:${用户ID}:瞬时令牌`, 用户ID, 'PX', 40)
    await new Promise((jue) => setTimeout(jue, 120))
    const jieGuo = await 刷新令牌(`${用户ID}:瞬时令牌`)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi).toContain('不存在或已过期')
  })

  it('格式不合法的 refresh token 直接拒绝，不触碰存储', async () => {
    const jieGuo = await 刷新令牌('没有冒号的令牌')
    expect(jieGuo.cheng_gong).toBe(false)
  })
})

describe('刷新令牌：已吊销令牌', () => {
  it('单条吊销后的 refresh token 不能再刷新', async () => {
    await cunChuRefreshToken(用户ID, '单条吊销')
    await shanChuRefreshToken('单条吊销', 用户ID)
    const jieGuo = await 刷新令牌(`${用户ID}:单条吊销`)
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ti_shi).toContain('不存在或已过期')
    expect(await redis.exists(`refresh_token:${用户ID}:单条吊销`)).toBe(0)
  })

  it('用户级吊销后该用户所有 refresh token 都不能再刷新', async () => {
    await cunChuRefreshToken(用户ID, '批量A')
    await cunChuRefreshToken(用户ID, '批量B')
    await cheXiaoYongHuSuoYouRefreshToken(用户ID)
    const jia = await 刷新令牌(`${用户ID}:批量A`)
    const yi = await 刷新令牌(`${用户ID}:批量B`)
    expect(jia.cheng_gong).toBe(false)
    expect(yi.cheng_gong).toBe(false)
    expect(await redis.exists(`refresh_token_user:${用户ID}`)).toBe(0)
  })
})

describe('刷新令牌：重复使用同一 refresh token', () => {
  it('第一次刷新成功，第二次被识别为重复使用并整体吊销该用户令牌', async () => {
    await cunChuRefreshToken(用户ID, '重复令牌')
    await cunChuRefreshToken(用户ID, '同用户其他令牌')
    const shouCi = await 刷新令牌(`${用户ID}:重复令牌`)
    expect(shouCi.cheng_gong).toBe(true)
    expect(await jianCeRefreshTokenChongFu('重复令牌', 用户ID)).toBe(true)
    const ciCi = await 刷新令牌(`${用户ID}:重复令牌`)
    expect(ciCi.cheng_gong).toBe(false)
    expect(ciCi.ti_shi).toBe('lingPaiChongFuBeiDao')
    expect(await redis.exists(`refresh_token:${用户ID}:同用户其他令牌`)).toBe(0)
    expect(await redis.exists(`refresh_token_user:${用户ID}`)).toBe(0)
  })

  it('未被使用过的 refresh token 不会被误判为重复', async () => {
    await cunChuRefreshToken(用户ID, '干净令牌')
    expect(await jianCeRefreshTokenChongFu('干净令牌', 用户ID)).toBe(false)
  })
})

describe('刷新令牌：用户归属校验', () => {
  it('存储值指向他人时拒绝，且不消费令牌', async () => {
    await redis.set(
      `refresh_token:${用户ID}:归属令牌`,
      '9a7f0c11-2222-4333-8444-555566667777',
      'EX',
      600,
    )
    const jieGuo = await xiaoHaoRefreshToken('归属令牌', 用户ID)
    expect(jieGuo.chengGong).toBe(false)
    expect(jieGuo.cuoWu).toContain('不匹配')
    expect(await redis.exists(`refresh_token:${用户ID}:归属令牌`)).toBe(1)
  })

  it('历史 JSON 格式的存储值仍能解析出归属用户', async () => {
    await redis.set(
      `refresh_token:${用户ID}:旧格式`,
      JSON.stringify({ 用户ID }),
      'EX',
      600,
    )
    const jieGuo = await xiaoHaoRefreshToken('旧格式', 用户ID)
    expect(jieGuo.chengGong).toBe(true)
  })

  it('账号已被删除时刷新失败，不签发新令牌', async () => {
    const yuanQuery = 依赖桩.数据库.query
    依赖桩.数据库.query = async () => ({ rows: [] })
    try {
      await cunChuRefreshToken(用户ID, '无主令牌')
      const jieGuo = await 刷新令牌(`${用户ID}:无主令牌`)
      expect(jieGuo.cheng_gong).toBe(false)
      expect(jieGuo.shu_ju).toBeUndefined()
      expect(await 按ID查用户(用户ID)).toBeNull()
    } finally {
      依赖桩.数据库.query = yuanQuery
    }
  })
})

describe('刷新令牌：并发抢锁', () => {
  it('同一 refresh token 并发刷新只有一个成功', async () => {
    await cunChuRefreshToken(用户ID, '并发令牌')
    const [jia, yi] = await Promise.all([
      刷新令牌(`${用户ID}:并发令牌`),
      刷新令牌(`${用户ID}:并发令牌`),
    ])
    const chengGongShu = [jia, yi].filter((x) => x.cheng_gong).length
    expect(chengGongShu).toBe(1)
    const 键 = await redis.keys(`shuaxin_feixing:${用户ID}:*`)
    expect(键).toEqual([])
  })
})
