import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { 表情包目录候选列表, 图片目录名 } from '../图片配置'
import { 表情包目录环境变量, 表情包目录名 } from '../表情包配置'
import { 表情包探测缓存环境变量, 重置探测缓存, 当前目录路径 } from '../../services/表情包库'

const 图片下 = join(图片目录名, 表情包目录名)

let 根 = ''
let 原目录变量: string | undefined
let 原缓存变量: string | undefined

beforeEach(() => {
  根 = mkdtempSync(join(tmpdir(), '表情包目录-'))
  原目录变量 = process.env[表情包目录环境变量]
  原缓存变量 = process.env[表情包探测缓存环境变量]
  delete process.env[表情包目录环境变量]
  delete process.env['BIAO_QING_BAO_GEN_MU_LU']
  process.env[表情包探测缓存环境变量] = '0'
  重置探测缓存()
})

afterEach(() => {
  rmSync(根, { recursive: true, force: true })
  for (const [名, 值] of [
    [表情包目录环境变量, 原目录变量],
    ['BIAO_QING_BAO_GEN_MU_LU', undefined],
    [表情包探测缓存环境变量, 原缓存变量],
  ] as const) {
    if (值 === undefined) delete process.env[名]
    else process.env[名] = 值
  }
  重置探测缓存()
})

describe('表情包目录候选列表', () => {
  it('每个祖先根都先试 图片/表情包，再回落 表情包', () => {
    const 候选 = 表情包目录候选列表()
    expect(候选.length % 2).toBe(0)
    const 半 = 候选.length / 2
    expect(候选.slice(0, 半).every((项) => 项.endsWith(图片下))).toBe(true)
    expect(候选.slice(半).every((项) => 项.endsWith(表情包目录名))).toBe(true)
    expect(候选.slice(半).some((项) => 项.endsWith(图片下))).toBe(false)
  })

  it('图片/表情包 与 表情包 同根并存时优先 图片/表情包，搬家后按既定顺序回落', () => {
    const 迁入后 = join(根, 图片下)
    const 旧位置 = join(根, 表情包目录名)
    mkdirSync(迁入后, { recursive: true })
    mkdirSync(旧位置, { recursive: true })

    process.env['BIAO_QING_BAO_GEN_MU_LU'] = 根
    expect(当前目录路径()).toBe(迁入后)

    rmSync(迁入后, { recursive: true })
    expect(当前目录路径()).toBe(旧位置)
  })

  it('BIAO_QING_BAO_MU_LU 直接钉住目录，不受候选顺序影响', () => {
    mkdirSync(join(根, 图片下), { recursive: true })
    mkdirSync(join(根, 表情包目录名), { recursive: true })
    const 钉住 = join(根, '指定表情包')
    mkdirSync(钉住)

    process.env[表情包目录环境变量] = 钉住
    expect(当前目录路径()).toBe(resolve(钉住))
  })
})
