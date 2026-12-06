import crypto from 'node:crypto'
import { Router } from 'express'
import type { Request, Response } from 'express'
import { peiZhi } from '../config'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { CuoWuDaiMa } from '../config/错误码注册表'
import { debug日志 } from '../utils/debug日志'
import { 执行注销收尾 } from '../services/注销收尾'

const luYou = Router()

const 令牌请求头 = 'x-nei-bu-ling-pai'
const Sha256GeShi = /^[0-9a-f]{64}$/i
const UuidGeShi = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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

function 取待删媒体(体: Record<string, unknown>): string[] {
  const 原始 = 体.待删媒体
  if (!Array.isArray(原始)) return []
  const 结果: string[] = []
  for (const 项 of 原始) {
    if (typeof 项 !== 'string') continue
    const 清洗 = 项.trim().toLowerCase()
    if (Sha256GeShi.test(清洗) && !结果.includes(清洗)) 结果.push(清洗)
  }
  return 结果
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
  if (!UuidGeShi.test(用户ID)) {
    shiBaiXiangYing(xiangYing, 400, '', CuoWuDaiMa.REQUEST_PARAMETER_INVALID)
    return
  }
  if (事件 !== '注销收尾') {
    shiBaiXiangYing(xiangYing, 400, '', CuoWuDaiMa.REQUEST_PARAMETER_INVALID)
    return
  }
  const 待删媒体 = 取待删媒体(体)
  const 结果 = await 执行注销收尾(用户ID, 待删媒体)
  debug日志.info('账号事件', '注销收尾完成', { xiang_qing: { yong_hu_id: 用户ID, ...结果 } })
  chengGongXiangYing(xiangYing, 结果)
})

export default luYou
