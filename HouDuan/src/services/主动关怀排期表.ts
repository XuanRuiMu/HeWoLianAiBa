import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'

const RiZhiLeiXing = '主动关怀排期'

export const GuanHuaiLaiYuan = '主动关怀'

type GuanHuaiPaiQiZhuangTai = '待发' | '已发' | '已放弃'

interface GuanHuaiPaiQiHang {
  id: string
  用户ID: string
  角色ID: string
  计划发送时间: Date
  状态: GuanHuaiPaiQiZhuangTai
  断点类型: string
  静默毫秒: number
  时区: string
  降级试探: boolean
  尝试次数: number
}

interface XieRuGuanHuaiPaiQiCanShu {
  用户ID: string
  角色ID: string
  计划发送时间: Date
  断点类型?: string
  静默毫秒: number
  时区: string
  降级试探?: boolean
}

const HeFaZhuangTai: readonly GuanHuaiPaiQiZhuangTai[] = ['待发', '已发', '已放弃']

function quZhuangTai(zhi: unknown): GuanHuaiPaiQiZhuangTai {
  return (HeFaZhuangTai as readonly string[]).includes(String(zhi))
    ? (String(zhi) as GuanHuaiPaiQiZhuangTai)
    : '已放弃'
}

function quDuanDian(zhi: unknown): string {
  const wen = String(zhi ?? '').trim()
  return wen === '' ? 'wu' : wen.slice(0, 32)
}

function yingShePaiQi(hang: Record<string, unknown>): GuanHuaiPaiQiHang | null {
  const id = String(hang.ID ?? '')
  if (id === '') return null
  const 计划发送时间 = new Date(String(hang.计划发送时间 ?? ''))
  if (!Number.isFinite(计划发送时间.getTime())) return null
  return {
    id,
    用户ID: String(hang.用户ID ?? ''),
    角色ID: String(hang.角色ID ?? ''),
    计划发送时间,
    状态: quZhuangTai(hang.状态),
    断点类型: quDuanDian(hang.断点类型),
    静默毫秒: Number(hang.静默毫秒) || 0,
    时区: String(hang.时区 ?? ''),
    降级试探: Boolean(hang.降级试探),
    尝试次数: Number(hang.尝试次数) || 0,
  }
}

export async function 写入主动关怀排期(canShu: XieRuGuanHuaiPaiQiCanShu): Promise<string | null> {
  try {
    const jieGuo = await 数据库.query(
      `INSERT INTO "主动关怀排期" ("用户ID", "角色ID", "计划发送时间", "断点类型", "静默毫秒", "时区", "降级试探", "来源")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT ("用户ID", "角色ID") WHERE "状态" = '待发' DO NOTHING
       RETURNING "ID"`,
      [
        canShu.用户ID,
        canShu.角色ID,
        canShu.计划发送时间.toISOString(),
        canShu.断点类型 ?? 'wu',
        Math.max(0, Math.floor(canShu.静默毫秒)),
        canShu.时区,
        canShu.降级试探 === true,
        GuanHuaiLaiYuan,
      ],
    )
    const id = String(jieGuo.rows[0]?.ID ?? '')
    return id === '' ? null : id
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '关怀排期落库失败，本次不排', {
      xiang_qing: { yong_hu_id: canShu.用户ID, jiao_se_id: canShu.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return null
  }
}

export async function 取到期主动关怀排期(
  now: Date,
  zuiDaShu: number = 20,
): Promise<GuanHuaiPaiQiHang[]> {
  try {
    const jieGuo = await 数据库.query(
      `SELECT "ID", "用户ID", "角色ID", "计划发送时间", "状态", "断点类型", "静默毫秒", "时区", "降级试探", "尝试次数"
       FROM "主动关怀排期"
       WHERE "状态" = '待发' AND "计划发送时间" <= $1
       ORDER BY "计划发送时间"
       LIMIT $2`,
      [now.toISOString(), Math.max(1, Math.floor(zuiDaShu))],
    )
    const 结果: GuanHuaiPaiQiHang[] = []
    for (const hang of jieGuo.rows as Record<string, unknown>[]) {
      const 排期 = yingShePaiQi(hang)
      if (排期) 结果.push(排期)
    }
    return 结果
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '读取到期关怀排期失败，本轮跳过', {
      xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return []
  }
}

export async function 标记主动关怀排期(
  状态: Exclude<GuanHuaiPaiQiZhuangTai, '待发'>,
  id: string,
  shiBaiYuanYin?: string,
): Promise<void> {
  try {
    await 数据库.query(
      `UPDATE "主动关怀排期"
          SET "状态" = $2,
              "尝试次数" = "尝试次数" + 1,
              "更新时间" = NOW(),
              "完成时间" = NOW(),
              "失败原因" = $3
        WHERE "ID" = $1 AND "状态" = '待发'`,
      [id, 状态, shiBaiYuanYin?.slice(0, 500) ?? null],
    )
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '关怀排期状态回写失败，巡检会按超期作废兜底', {
      xiang_qing: { pai_qi_id: id, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

export async function 延后主动关怀排期(
  id: string,
  下次发送时间: Date,
  yuanYin: string,
  zuiDaYanHouCiShu: number = 2,
): Promise<boolean> {
  try {
    const jieGuo = await 数据库.query(
      `UPDATE "主动关怀排期"
          SET "计划发送时间" = $2,
              "尝试次数" = "尝试次数" + 1,
              "更新时间" = NOW(),
              "失败原因" = $3
        WHERE "ID" = $1 AND "状态" = '待发' AND "尝试次数" < $4`,
      [id, 下次发送时间.toISOString(), yuanYin.slice(0, 500), Math.max(1, Math.floor(zuiDaYanHouCiShu))],
    )
    return (Number(jieGuo.rowCount) || 0) > 0
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '关怀排期延后失败，本轮按放弃处理', {
      xiang_qing: { pai_qi_id: id, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return false
  }
}

export async function 作废超期主动关怀排期(
  now: Date,
  chaoQiHaoMiao: number = 48 * 3600 * 1000,
): Promise<number> {
  try {
    const jieGuo = await 数据库.query(
      `UPDATE "主动关怀排期"
          SET "状态" = '已放弃',
              "尝试次数" = "尝试次数" + 1,
              "更新时间" = NOW(),
              "完成时间" = NOW(),
              "失败原因" = '排期超过窗口未发出'
        WHERE "状态" = '待发' AND "计划发送时间" < $1`,
      [new Date(now.getTime() - chaoQiHaoMiao).toISOString()],
    )
    const 作废数 = Number(jieGuo.rowCount) || 0
    if (作废数 > 0) {
      debug日志.info(RiZhiLeiXing, '作废超期主动关怀排期', { xiang_qing: { zuo_fei_shu: 作废数 } })
    }
    return 作废数
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '作废超期关怀排期失败，本轮跳过', {
      xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return 0
  }
}
