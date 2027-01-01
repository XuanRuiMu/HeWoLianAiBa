import { createHash } from 'node:crypto'
import { 数据库 } from '../数据库'
import { yanZhengUUID } from '../utils/验证'

const JiaoSeBianHaoZhengZe = /^JS[0-9A-F]{16}$/
const YongHuBianHaoZhengZe = /^YH[0-9A-F]{16}$/

export function shengChengAiBianHao(jiaoSeId: string): string {
  const zhaiYao = createHash('md5').update(jiaoSeId).digest('hex').slice(0, 16).toUpperCase()
  return `JS${zhaiYao}`
}

export function shengChengYongHuBianHao(yongHuId: string): string {
  const zhaiYao = createHash('md5').update(yongHuId).digest('hex').slice(0, 16).toUpperCase()
  return `YH${zhaiYao}`
}

const HuanCunShangXian = 2000
const HuanCunHaoMiao = 5 * 60 * 1000

interface HuanCunXiang {
  zhi: string | null
  shiJian: number
}

const jiaoSeHuanCun = new Map<string, HuanCunXiang>()
const yongHuHuanCun = new Map<string, HuanCunXiang>()
const jiaoSeFanXiangHuanCun = new Map<string, HuanCunXiang>()
const yongHuFanXiangHuanCun = new Map<string, HuanCunXiang>()

function xieHuanCun(cun: Map<string, HuanCunXiang>, jian: string, zhi: string | null): void {
  if (cun.size >= HuanCunShangXian) cun.clear()
  cun.set(jian, { zhi, shiJian: Date.now() })
}

function duHuanCun(cun: Map<string, HuanCunXiang>, jian: string): string | null | undefined {
  const xiang = cun.get(jian)
  if (!xiang) return undefined
  if (Date.now() - xiang.shiJian > HuanCunHaoMiao) {
    cun.delete(jian)
    return undefined
  }
  return xiang.zhi
}

export function shiHeFaJiaoSeBianHao(zhi: unknown): zhi is string {
  return typeof zhi === 'string' && JiaoSeBianHaoZhengZe.test(zhi)
}

export function shiHeFaYongHuBianHao(zhi: unknown): zhi is string {
  return typeof zhi === 'string' && YongHuBianHaoZhengZe.test(zhi)
}

export async function huoQuJiaoSeBianHao(jiaoSeId: string): Promise<string> {
  if (!jiaoSeId) return jiaoSeId
  const yiHuanCun = duHuanCun(jiaoSeHuanCun, jiaoSeId)
  if (yiHuanCun !== undefined) return yiHuanCun || jiaoSeId
  const jieGuo = await 数据库.query(
    'SELECT "公开编号" FROM "角色" WHERE "ID" = $1 LIMIT 1',
    [jiaoSeId],
  )
  if (!jieGuo.rows.length) return jiaoSeId
  const zhi = String(jieGuo.rows[0]['公开编号'] || '').trim()
  if (!zhi) return shengChengAiBianHao(jiaoSeId)
  xieHuanCun(jiaoSeHuanCun, jiaoSeId, zhi)
  xieHuanCun(jiaoSeFanXiangHuanCun, zhi, jiaoSeId)
  return zhi
}

export async function huoQuYongHuBianHao(用户ID: string): Promise<string> {
  if (!用户ID) return 用户ID
  const yiHuanCun = duHuanCun(yongHuHuanCun, 用户ID)
  if (yiHuanCun !== undefined) return yiHuanCun || 用户ID
  const jieGuo = await 数据库.query(
    'SELECT "公开编号" FROM "用户" WHERE "ID" = $1 LIMIT 1',
    [用户ID],
  )
  if (!jieGuo.rows.length) return 用户ID
  const zhi = String(jieGuo.rows[0]['公开编号'] || '').trim()
  if (!zhi) return shengChengYongHuBianHao(用户ID)
  xieHuanCun(yongHuHuanCun, 用户ID, zhi)
  xieHuanCun(yongHuFanXiangHuanCun, zhi, 用户ID)
  return zhi
}

export async function guiYiHuaJiaoSeBiaoShi(zhi: unknown): Promise<string | null> {
  const wenBen = typeof zhi === 'string' ? zhi.trim() : ''
  if (!wenBen) return null
  if (yanZhengUUID(wenBen)) return wenBen
  return await jieXiJiaoSeBianHao(wenBen)
}

export async function guiYiHuaYongHuBiaoShi(zhi: unknown): Promise<string | null> {
  const wenBen = typeof zhi === 'string' ? zhi.trim() : ''
  if (!wenBen) return null
  if (yanZhengUUID(wenBen)) return wenBen
  return await jieXiYongHuBianHao(wenBen)
}

async function jieXiYongHuBianHao(bianHao: unknown): Promise<string | null> {
  if (!shiHeFaYongHuBianHao(bianHao)) return null
  const yiHuanCun = duHuanCun(yongHuFanXiangHuanCun, bianHao)
  if (yiHuanCun !== undefined) return yiHuanCun
  const jieGuo = await 数据库.query(
    'SELECT "ID" FROM "用户" WHERE "公开编号" = $1 LIMIT 1',
    [bianHao],
  )
  const zhi = jieGuo.rows.length > 0 ? String(jieGuo.rows[0].ID) : null
  xieHuanCun(yongHuFanXiangHuanCun, bianHao, zhi)
  if (zhi) xieHuanCun(yongHuHuanCun, zhi, bianHao)
  return zhi
}

async function jieXiJiaoSeBianHao(bianHao: unknown): Promise<string | null> {
  if (!shiHeFaJiaoSeBianHao(bianHao)) return null
  const yiHuanCun = duHuanCun(jiaoSeFanXiangHuanCun, bianHao)
  if (yiHuanCun !== undefined) return yiHuanCun
  const jieGuo = await 数据库.query(
    'SELECT "ID" FROM "角色" WHERE "公开编号" = $1 LIMIT 1',
    [bianHao],
  )
  const zhi = jieGuo.rows.length > 0 ? String(jieGuo.rows[0].ID) : null
  xieHuanCun(jiaoSeFanXiangHuanCun, bianHao, zhi)
  if (zhi) xieHuanCun(jiaoSeHuanCun, zhi, bianHao)
  return zhi
}

export async function jiaoSeBianHaoBiao(用户ID: string): Promise<Map<string, string>> {
  const duiZhao = new Map<string, string>()
  const jieGuo = await 数据库.query(
    'SELECT "ID", "公开编号" FROM "角色" WHERE "用户ID" = $1',
    [用户ID],
  )
  for (const hang of jieGuo.rows as Record<string, unknown>[]) {
    const jiaoSeId = String(hang.ID)
    const bianHao = String(hang['公开编号'])
    duiZhao.set(jiaoSeId, bianHao)
    xieHuanCun(jiaoSeHuanCun, jiaoSeId, bianHao)
    xieHuanCun(jiaoSeFanXiangHuanCun, bianHao, jiaoSeId)
  }
  return duiZhao
}
