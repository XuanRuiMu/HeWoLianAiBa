import crypto from 'node:crypto'
import { Router } from 'express'
import type { Request, Response } from 'express'
import { peiZhi } from '../config'
import { 数据库 } from '../数据库'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { CuoWuDaiMa } from '../config/错误码注册表'
import { debug日志 } from '../utils/debug日志'
import { huoQuIo } from '../socket/io'
import { shanChuMeiTiWenJian } from '../services/媒体存储'

const luYou = Router()

const 令牌请求头 = 'x-nei-bu-ling-pai'

function 令牌合法(qingQiu: Request): boolean {
  const 期待 = peiZhi.internalToken
  if (期待.length === 0) return false
  const 原始 = qingQiu.headers[令牌请求头]
  const 传入 = Array.isArray(原始) ? 原始[0] : 原始
  if (typeof 传入 !== 'string' || 传入.length === 0) return false
  const 甲 = Buffer.from(传入, 'utf8')
  const 乙 = Buffer.from(期待, 'utf8')
  if (甲.length !== 乙.length) return false
  return crypto.timingSafeEqual(甲, 乙)
}

async function 断开用户连接(用户ID: string): Promise<void> {
  const io = huoQuIo()
  if (!io) return
  const 连接们 = await io.in(用户ID).fetchSockets()
  for (const 连接 of 连接们) {
    连接.disconnect(true)
  }
}

async function 清理账号媒体(用户ID: string): Promise<number> {
  const 结果 = await 数据库.query(`SELECT "SHA256" FROM "媒体文件" WHERE "上传者ID" = $1`, [用户ID])
  let 删除数 = 0
  for (const 行 of 结果.rows) {
    const sha256 = String(行.SHA256)
    const 他处引用 = await 数据库.query(
      `SELECT 1 FROM "媒体文件" WHERE "SHA256" = $1 AND "上传者ID" <> $2 LIMIT 1`,
      [sha256, 用户ID],
    )
    if (他处引用.rows.length > 0) continue
    await 数据库.query(`DELETE FROM "媒体文件" WHERE "SHA256" = $1 AND "上传者ID" = $2`, [sha256, 用户ID])
    await shanChuMeiTiWenJian(sha256)
    删除数 += 1
  }
  return 删除数
}

luYou.post('/事件', async (qingQiu: Request, xiangYing: Response) => {
  if (!令牌合法(qingQiu)) {
    shiBaiXiangYing(xiangYing, 401, '', CuoWuDaiMa.AUTHENTICATION_REQUIRED)
    return
  }
  const 体 = (qingQiu.body ?? {}) as Record<string, unknown>
  const 事件 = typeof 体.事件 === 'string' ? 体.事件 : ''
  const 用户ID = typeof 体.用户ID === 'string' ? 体.用户ID : ''
  if (!用户ID) {
    shiBaiXiangYing(xiangYing, 400, '', CuoWuDaiMa.REQUEST_MISSING_PARAMETER)
    return
  }
  if (事件 !== '注销收尾') {
    shiBaiXiangYing(xiangYing, 400, '', CuoWuDaiMa.REQUEST_PARAMETER_INVALID)
    return
  }
  try {
    await 断开用户连接(用户ID)
  } catch (错误) {
    debug日志.warn('账号事件', '注销收尾断开连接失败', {
      xiang_qing: { yong_hu_id: 用户ID, cuo_wu: String(错误).slice(0, 200) },
    })
  }
  let 删除数 = 0
  try {
    删除数 = await 清理账号媒体(用户ID)
  } catch (错误) {
    debug日志.warn('账号事件', '注销收尾清理媒体失败', {
      xiang_qing: { yong_hu_id: 用户ID, cuo_wu: String(错误).slice(0, 200) },
    })
  }
  debug日志.info('账号事件', '注销收尾完成', { xiang_qing: { yong_hu_id: 用户ID, 删除媒体数: 删除数 } })
  chengGongXiangYing(xiangYing, { 删除媒体数: 删除数 })
})

export default luYou
