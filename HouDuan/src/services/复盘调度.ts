import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'
import { 复盘状态, shengChengFuPan } from './复盘'
import { 解析复盘数据对象, 复盘数据是否完整 } from './战绩'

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
  const zhi = 解析复盘数据对象(复盘数据)?.zhuang_tai
  return typeof zhi === 'string' ? zhi : ''
}

function 读尝试次数(复盘数据: unknown): number {
  const zhi = Number(解析复盘数据对象(复盘数据)?.sheng_cheng_ci_shu)
  return Number.isFinite(zhi) && zhi > 0 ? Math.floor(zhi) : 0
}

function 合并复盘对象(复盘数据: unknown, zengLiang: Record<string, unknown>): Record<string, unknown> {
  return { ...(解析复盘数据对象(复盘数据) ?? {}), ...zengLiang }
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

async function 占用生成位(用户ID: string, dangAnId: string, dangAn: 档案行): Promise<boolean> {
  const shuCi = 读尝试次数(dangAn.复盘数据)
  if (读状态(dangAn.复盘数据) === 复盘状态.生成中) return false
  const shuJu = 合并复盘对象(dangAn.复盘数据, {
    zhuang_tai: 复盘状态.生成中,
    sheng_cheng_ci_shu: shuCi + 1,
  })
  const jieGuo = await 数据库.query(
    `UPDATE "游戏档案"
        SET "复盘数据" = $3::jsonb
      WHERE "ID" = $1
        AND "用户ID" = $2
        AND COALESCE("结果类型", '') NOT IN ('', 'jinxing_zhong')
        AND COALESCE("复盘数据"->>'zhuang_tai', '') <> $4
      RETURNING "ID"`,
    [dangAnId, 用户ID, JSON.stringify(shuJu), 复盘状态.生成中],
  )
  return jieGuo.rows.length > 0
}

async function 写生成状态(dangAnId: string, zhuangTai: string): Promise<void> {
  const jieGuo = await 数据库.query(
    `SELECT "复盘数据" FROM "游戏档案" WHERE "ID" = $1 LIMIT 1`,
    [dangAnId],
  )
  const shuJu = 合并复盘对象(jieGuo.rows[0]?.复盘数据, { zhuang_tai: zhuangTai })
  await 数据库.query(
    `UPDATE "游戏档案" SET "复盘数据" = $2::jsonb WHERE "ID" = $1`,
    [dangAnId, JSON.stringify(shuJu)],
  )
}

async function paoYiCi(dangAnId: string, renWu: 调度任务): Promise<void> {
  renWu.yunXingZhong = true
  try {
    const dangAn = await 读档案(dangAnId)
    if (!dangAn) {
      任务表.delete(dangAnId)
      return
    }
    const jieGuo = await shengChengFuPan(dangAn.用户ID, dangAn.角色ID, dangAnId)
    if (jieGuo) {
      完成版本.set(dangAnId, renWu.banBen)
      任务表.delete(dangAnId)
      debug日志.info('复盘调度', '复盘生成完成', { xiang_qing: { dang_an_id: dangAnId } })
      return
    }
    await 写生成状态(dangAnId, 复盘状态.无聊天记录)
    任务表.delete(dangAnId)
    debug日志.info('复盘调度', '复盘没有可用素材，按终态处理', {
      xiang_qing: { dang_an_id: dangAnId },
    })
  } catch {
    renWu.shuCi += 1
    await 写生成状态(dangAnId, 复盘状态.生成失败).catch(() => undefined)
    if (renWu.shuCi >= 3) {
      任务表.delete(dangAnId)
      debug日志.error('复盘调度', '复盘重试达到上限，按失败终态处理', {
        xiang_qing: { dang_an_id: dangAnId, ci_shu: renWu.shuCi },
      })
      return
    }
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
  const yiWanCheng = 读状态(dangAn.复盘数据) === 复盘状态.已完成 && 复盘数据是否完整(dangAn.复盘内容, 解析复盘数据对象(dangAn.复盘数据))
  if (dangAn.复盘内容 && yiWanCheng && 完成版本.get(dangAnId) === banBen) return
  if (dangAn.复盘内容 && yiWanCheng && 完成版本.get(dangAnId) === undefined) {
    完成版本.set(dangAnId, banBen)
    return
  }
  if (!(await 占用生成位(dangAn.用户ID, dangAnId, dangAn))) return
  const renWu: 调度任务 = { banBen, shuCi: 0, dingShi: null, yunXingZhong: false }
  任务表.set(dangAnId, renWu)
  await paoYiCi(dangAnId, renWu)
}

export async function 恢复复盘任务(): Promise<void> {
  try {
    await 数据库.query(
      `UPDATE "游戏档案"
          SET "复盘数据" = CASE WHEN jsonb_typeof("复盘数据") = 'object'
              THEN "复盘数据" || $1::jsonb
              ELSE $1::jsonb END
        WHERE COALESCE("复盘数据"->>'zhuang_tai', '') = $2`,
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
