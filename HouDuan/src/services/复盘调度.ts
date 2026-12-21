import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { debug日志 } from '../utils/debug日志'
import { 复盘状态, shengChengFuPan } from './复盘'
import { 解析复盘数据对象, 复盘数据是否完整 } from './战绩'

const 初始退避毫秒 = 5000
const 最大退避毫秒 = 60 * 60 * 1000
const 生成锁键前缀 = '复盘生成锁:'
const 生成锁毫秒 = 10 * 60 * 1000
const 占用超时毫秒 = 30 * 60 * 1000

interface 调度任务 {
  banBen: string
  shuCi: number
  dingShi: NodeJS.Timeout | null
  yunXingZhong: boolean
}

const 任务表 = new Map<string, 调度任务>()
const 完成版本 = new Map<string, string>()
const 进行中 = new Map<string, Promise<void>>()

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

function 读占用时刻(复盘数据: unknown): number {
  const zhi = Number(解析复盘数据对象(复盘数据)?.sheng_cheng_kai_shi_chuo)
  return Number.isFinite(zhi) && zhi > 0 ? zhi : 0
}

function 占用是否超时(复盘数据: unknown): boolean {
  return Date.now() - 读占用时刻(复盘数据) > 占用超时毫秒
}

async function 释放卡死占用(dangAnId: string): Promise<void> {
  await 数据库.query(
    `UPDATE "游戏档案"
        SET "复盘数据" = CASE WHEN jsonb_typeof("复盘数据") = 'object'
            THEN "复盘数据" || $2::jsonb
            ELSE $2::jsonb END
      WHERE "ID" = $1
        AND COALESCE("复盘数据"->>'zhuang_tai', '') = $3`,
    [dangAnId, JSON.stringify({ zhuang_tai: 复盘状态.未生成 }), 复盘状态.生成中],
  )
  debug日志.warn('复盘调度', '复盘生成占用超时，已释放并重新排入队列', {
    xiang_qing: { dang_an_id: dangAnId },
  })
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
  if (读状态(dangAn.复盘数据) === 复盘状态.生成中) {
    if (!占用是否超时(dangAn.复盘数据)) return false
    await 释放卡死占用(dangAnId)
  }
  const shuJu = 合并复盘对象(dangAn.复盘数据, {
    zhuang_tai: 复盘状态.生成中,
    sheng_cheng_ci_shu: shuCi + 1,
    sheng_cheng_kai_shi_chuo: Date.now(),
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

async function 占用跨进程锁(dangAnId: string): Promise<boolean> {
  try {
    const jieGuo = await redis.set(`${生成锁键前缀}${dangAnId}`, '1', 'PX', 生成锁毫秒, 'NX')
    return jieGuo === 'OK'
  } catch (cuoWu) {
    debug日志.warn('复盘调度', '复盘生成锁不可用，按进程内幂等继续', {
      xiang_qing: { dang_an_id: dangAnId, cuo_wu: String(cuoWu) },
    })
    return true
  }
}

async function 释放跨进程锁(dangAnId: string): Promise<void> {
  await redis.del(`${生成锁键前缀}${dangAnId}`).catch(() => undefined)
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
      await 释放跨进程锁(dangAnId)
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
  } catch (cuoWu) {
    renWu.shuCi += 1
    await 写生成状态(dangAnId, 复盘状态.生成失败).catch(() => undefined)
    if (renWu.shuCi >= 3) {
      任务表.delete(dangAnId)
      debug日志.error('复盘调度', '复盘重试达到上限，按失败终态处理', {
        xiang_qing: { dang_an_id: dangAnId, ci_shu: renWu.shuCi, cuo_wu: String(cuoWu) },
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

async function 执行确保(dangAnId: string): Promise<void> {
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
  if (!(await 占用跨进程锁(dangAnId))) {
    debug日志.debug('复盘调度', '已有其他实例在生成复盘，本次跳过', {
      xiang_qing: { dang_an_id: dangAnId },
    })
    return
  }
  if (任务表.has(dangAnId)) {
    await 释放跨进程锁(dangAnId)
    return
  }
  if (!(await 占用生成位(dangAn.用户ID, dangAnId, dangAn))) {
    await 释放跨进程锁(dangAnId)
    return
  }
  const renWu: 调度任务 = { banBen, shuCi: 0, dingShi: null, yunXingZhong: false }
  任务表.set(dangAnId, renWu)
  debug日志.info('复盘调度', '复盘生成开始', { xiang_qing: { dang_an_id: dangAnId } })
  await paoYiCi(dangAnId, renWu)
  if (!任务表.has(dangAnId)) await 释放跨进程锁(dangAnId)
}

export function 确保复盘生成(dangAnId: string): Promise<void> {
  const yiYou = 进行中.get(dangAnId)
  if (yiYou) return yiYou
  const renWu = 执行确保(dangAnId).finally(() => {
    进行中.delete(dangAnId)
  })
  进行中.set(dangAnId, renWu)
  return renWu
}

export async function 重试复盘生成(dangAnId: string): Promise<void> {
  const renWu = 任务表.get(dangAnId)
  if (renWu?.dingShi) clearTimeout(renWu.dingShi)
  任务表.delete(dangAnId)
  完成版本.delete(dangAnId)
  await 释放跨进程锁(dangAnId)
  await 数据库
    .query(
      `UPDATE "游戏档案"
          SET "复盘数据" = CASE WHEN jsonb_typeof("复盘数据") = 'object'
              THEN "复盘数据" || $2::jsonb
              ELSE $2::jsonb END
        WHERE "ID" = $1
          AND COALESCE("复盘数据"->>'zhuang_tai', '') = $3`,
      [dangAnId, JSON.stringify({ zhuang_tai: 复盘状态.未生成, sheng_cheng_ci_shu: 0 }), 复盘状态.生成失败],
    )
    .catch(() => undefined)
  debug日志.info('复盘调度', '收到复盘重试请求', { xiang_qing: { dang_an_id: dangAnId } })
  await 确保复盘生成(dangAnId)
}

const 启动恢复并发 = 2

function 排空恢复队列(dangAnIdLieBiao: string[]): void {
  let xiaYiGe = 0
  const gongRen = async (): Promise<void> => {
    while (xiaYiGe < dangAnIdLieBiao.length) {
      const dangAnId = dangAnIdLieBiao[xiaYiGe]
      xiaYiGe += 1
      await 确保复盘生成(dangAnId).catch((cuoWu) => {
        debug日志.error('复盘调度', '启动恢复复盘生成失败', {
          xiang_qing: { dang_an_id: dangAnId, cuo_wu: String(cuoWu) },
        })
      })
    }
  }
  for (let i = 0; i < Math.min(启动恢复并发, dangAnIdLieBiao.length); i += 1) void gongRen()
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
    const jiuGeShi = await 数据库.query(
      `SELECT "ID" FROM "游戏档案"
        WHERE COALESCE("结果类型", '') NOT IN ('', 'jinxing_zhong')
          AND COALESCE("复盘内容", '') <> ''
          AND COALESCE("复盘数据"->>'zhuang_tai', '') = $1
          AND COALESCE(
                jsonb_array_length(
                  CASE WHEN jsonb_typeof("复盘数据"->'ju_pi_zhu') = 'array'
                       THEN "复盘数据"->'ju_pi_zhu' ELSE '[]'::jsonb END
                ), 0
              ) = 0
        ORDER BY COALESCE("最后消息时间", "创建时间") DESC
        LIMIT 200`,
      [复盘状态.已完成],
    )
    const daiShengCheng = jieGuo.rows as Array<{ ID: string }>
    const daiBuDianPing = jiuGeShi.rows as Array<{ ID: string }>
    debug日志.info('复盘调度', '启动恢复已扫描待生成复盘，转入后台限并发排空', {
      xiang_qing: {
        tiao_shu: daiShengCheng.length,
        jiu_ge_shi: daiBuDianPing.length,
        bing_fa: 启动恢复并发,
      },
    })
    排空恢复队列([...daiShengCheng, ...daiBuDianPing].map((hang) => hang.ID))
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
  进行中.clear()
}
