import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const genMuLu = resolve(__dirname, '../../../')
const zhangHaoKuJianBiao = readFileSync(resolve(genMuLu, 'BuShu/拆分账号库/01_账号库建表.sql'), 'utf8')
const chaiFenJiaoBen = readFileSync(resolve(genMuLu, 'BuShu/拆分账号库/执行.sh'), 'utf8')
const banFengQianYi = readFileSync(
  resolve(genMuLu, 'HouDuan/QianYi/migrations/015_账号封禁与申诉.sql'),
  'utf8',
)

function 取建表列(sql: string, biaoMing: string): string[] {
  const qiShi = sql.indexOf(`CREATE TABLE IF NOT EXISTS "${biaoMing}" (`)
  if (qiShi < 0) throw new Error(`找不到建表语句：${biaoMing}`)
  const jieShu = sql.indexOf('\n);', qiShi)
  if (jieShu < 0) throw new Error(`建表语句未闭合：${biaoMing}`)
  const duan = sql.slice(qiShi, jieShu)
  return [...duan.matchAll(/^\s{4}"([^"]+)"\s/gm)].map((pi) => pi[1])
}

describe('账号库建表与迁移链的列集合一致', () => {
  it('账号封禁：账号库建表覆盖迁移 015 的全部列', () => {
    const qianYiLie = 取建表列(banFengQianYi, '账号封禁')
    const zhangHaoLie = 取建表列(zhangHaoKuJianBiao, '账号封禁')
    expect(qianYiLie.length).toBeGreaterThan(0)
    const queShi = qianYiLie.filter((lie) => !zhangHaoLie.includes(lie))
    expect(queShi).toEqual([])
  })

  it('账号封禁：搬迁列清单覆盖迁移 015 的全部列', () => {
    const qianYiLie = 取建表列(banFengQianYi, '账号封禁')
    const hang = chaiFenJiaoBen
      .split('\n')
      .find((xian) => xian.includes('banQian "$zhangHaoKu" "账号封禁"'))
    if (!hang) throw new Error('执行.sh 里找不到账号封禁的搬迁行')
    const queShi = qianYiLie.filter((lie) => !hang.includes(`"${lie}"`))
    expect(queShi).toEqual([])
  })
})
