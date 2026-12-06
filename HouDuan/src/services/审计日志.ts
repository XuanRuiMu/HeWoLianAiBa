import { 数据库 } from '../数据库'
import { yinBiMinGanZiDuan } from '../utils/掩码'
import type { 数据库客户端 } from '@ranshaozhiyun/zhanghao'
import type { ShenJiRiZhi } from '../types'

type 可查询 = { query(语句: string, 参数?: unknown[]): Promise<unknown> }

export async function jiLuShenJiRiZhi(
  riZhi: ShenJiRiZhi,
  客户端?: 数据库客户端,
): Promise<void> {
  const anQuanXiangQing = riZhi.xiang_qing
    ? yinBiMinGanZiDuan(riZhi.xiang_qing as Record<string, unknown>)
    : null
  const 执行者 = (客户端 ?? 数据库) as unknown as 可查询
  await 执行者.query(
    `INSERT INTO "审计日志" ("用户ID", "IP", "事件类型", "详情", "类型")
     VALUES ($1, $2, $3, $4, $5)`,
    [
      riZhi.yong_hu_id || null,
      riZhi.ip,
      riZhi.shi_jian_lei_xing,
      anQuanXiangQing ? JSON.stringify(anQuanXiangQing) : null,
      riZhi.lei_xing || '普通',
    ],
  )
}
