import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'
import { 复盘状态, shengChengFuPan } from './复盘'

const 初始退避毫秒 = 5000
const 最大退避毫秒 = 60 * 60 * 1000

interface 调度任务 {
  banBen: string
  shuCi: number
  dingShi: NodeJS.Timeout | null
  yunXingZhong: boolean
}

const 任务表 = new Map<string, 调度任务>()
const 完成版本 = new Map<string, string>()

interface 档案行 {
  ID: string
  用户ID: string
  角色ID: string
  结果类型: string | null
  结局文案: string | null
  复盘内容: string | null
  复盘数据: unknown
}

function 读状态(复盘数据: unknown): string {
  if (!复盘数据 || typeof 复盘数据 !== 'object') return ''
  const zhi = (复盘数据 as Record<string, unknown>).zhuang_tai
  return typeof zhi === 'string' ? zhi : ''
}

async function 读档案(dangAnId: string): Promise<档案行 | null> {
  const jieGuo = await 数据库.query(
    `SELECT d."ID", d."用户ID", d."角色ID", d."结果类型", d."复盘内容", d."复盘数据", j."结局文案"
       FROM "游戏档案" d
       LEFT JOIN "角色" j ON j."ID" = d."角色ID"
      WHERE d."ID" = $1 LIMIT 1`,
    [dangAnId],
  )
  const hang = jieGuo.rows[0] as 档案行 | undefined
  return hang ?? null
}

async function 读结算版本(dangAn: 档案行): Promise<string> {
  const jieGuo = await 数据库.query(
    `SELECT COUNT(*)::int AS "条数", COALESCE(MAX("创建时间")::text, '') AS "最新"
       FROM "消息"
      WHERE "用户ID" = $1 AND "角色ID" = $2`,
    [dangAn.用户ID, dangAn.角色ID],
  )
  const hang = jieGuo.rows[0] as { 条数?: number; 最新?: string } | undefined
  return [
    String(dangAn.结果类型 || ''),
    String(dangAn.结局文案 || ''),
    String(hang?.条数 ?? 0),
    String(hang?.最新 ?? ''),
  ].join('|')
}

async function 占用生成位(用户ID: string, dangAnId: string): Promise<boolean> {
  const jieGuo = await 数据库.query(
    `UPDATE "游戏档案"
        SET "复盘数据" = COALESCE("复盘数据", '{}'::jsonb) || $3::jsonb
      WHERE "ID" = $1
        AND "用户ID" = $2
        AND COALESCE("结果类型", '') NOT IN ('', 'jinxing_zhong')
        AND COALESCE("复盘数据"->>'zhuang_tai', '') <> $4
      RETURNING "ID"`,
    [dangAnId, 用户ID, JSON.stringify({ zhuang_tai: 复盘状态.生成中 }), 复盘状态.生成中],
  )
  return jieGuo.rows.length > 0
}

async function 释放生成位(dangAnId: string): Promise<void> {
  await 数据库.query(
    `UPDATE "游戏档案"
        SET "复盘数据" = COALESCE("复盘数据", '{}'::jsonb) || $2::jsonb
      WHERE "ID" = $1
        AND COALESCE("复盘数据"->>'zhuang_tai', '') = $3`,
    [dangAnId, JSON.stringify({ zhuang_tai: 复盘状态.未生成 }), 复盘状态.生成中],
  )
}

async function paoYiCi(dangAnId: string, renWu: 调度任务): Promise<void> {
  const dangAn = await 读档案(dangAnId)
  if (!dangAn) {
    任务表.delete(dangAnId)
    return
  }
  renWu.yunXingZhong = true
  try {
    const jieGuo = await shengChengFuPan(dangAn.用户ID, dangAn.角色ID, dangAnId)
    if (jieGuo) {
      完成版本.set(dangAnId, renWu.banBen)
      任务表.delete(dangAnId)
      debug日志.info('复盘调度', '复盘生成完成', { xiang_qing: { dang_an_id: dangAnId } })
      return
    }
    await 释放生成位(dangAnId)
    任务表.delete(dangAnId)
    debug日志.info('复盘调度', '复盘没有可用素材，按终态处理', {
      xiang_qing: { dang_an_id: dangAnId },
    })
  } catch {
    renWu.shuCi += 1
    const dengDai = Math.min(最大退避毫秒, 初始退避毫秒 * 2 ** Math.min(renWu.shuCi - 1, 12))
    debug日志.warn('复盘调度', '复盘生成失败，按退避重试', {
      xiang_qing: { dang_an_id: dangAnId, ci_shu: renWu.shuCi, deng_dai_hao_miao: dengDai },
    })
    renWu.dingShi = setTimeout(() => {
      renWu.dingShi = null
      void paoYiCi(dangAnId, renWu)
    }, dengDai)
    renWu.dingShi.unref?.()
  } finally {
    renWu.yunXingZhong = false
  }
}

export async function 确保复盘生成(dangAnId: string): Promise<void> {
  if (任务表.has(dangAnId)) return
  const dangAn = await 读档案(dangAnId)
  if (!dangAn) return
  if (String(dangAn.结果类型 || '') === '' || String(dangAn.结果类型) === 'jinxing_zhong') return
  const banBen = await 读结算版本(dangAn)
  if (dangAn.复盘内容 && 完成版本.get(dangAnId) === banBen) return
  if (dangAn.复盘内容 && 读状态(dangAn.复盘数据) === 复盘状态.已完成 && 完成版本.get(dangAnId) === undefined) {
    完成版本.set(dangAnId, banBen)
    return
  }
  if (!(await 占用生成位(dangAn.用户ID, dangAnId))) return
  const renWu: 调度任务 = { banBen, shuCi: 0, dingShi: null, yunXingZhong: false }
  任务表.set(dangAnId, renWu)
  await paoYiCi(dangAnId, renWu)
}

export async function 恢复复盘任务(): Promise<void> {
  try {
    await 数据库.query(
      `UPDATE "游戏档案"
          SET "复盘数据" = COALESCE("复盘数据", '{}'::jsonb) || $1::jsonb
        WHERE COALESCE("复盘数据"->>'zhuang_tai', '') = $2
          AND COALESCE("复盘内容", '') = ''`,
      [JSON.stringify({ zhuang_tai: 复盘状态.未生成 }), 复盘状态.生成中],
    )
    const jieGuo = await 数据库.query(
      `SELECT "ID" FROM "游戏档案"
        WHERE COALESCE("结果类型", '') NOT IN ('', 'jinxing_zhong')
          AND COALESCE("复盘内容", '') = ''
        ORDER BY COALESCE("最后消息时间", "创建时间") DESC
        LIMIT 200`,
    )
    for (const hang of jieGuo.rows as Array<{ ID: string }>) {
      await 确保复盘生成(hang.ID)
    }
    debug日志.info('复盘调度', '启动恢复已扫描待生成复盘', {
      xiang_qing: { tiao_shu: jieGuo.rows.length },
    })
  } catch (cuoWu) {
    debug日志.error('复盘调度', '启动恢复复盘任务失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
  }
}

export function 清空复盘调度(): void {
  for (const renWu of 任务表.values()) {
    if (renWu.dingShi) clearTimeout(renWu.dingShi)
  }
  任务表.clear()
  完成版本.clear()
}
