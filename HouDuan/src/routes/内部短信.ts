import crypto from 'node:crypto'
import { Router } from 'express'
import type { Request, Response } from 'express'
import { peiZhi } from '../config'
import { huoQuFanYi } from '../config/translations'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { CuoWuDaiMa } from '../config/错误码注册表'
import { debug日志 } from '../utils/debug日志'
import { faSongTongZhiDuanXin, 通知短信通道就绪 } from '../services/短信'

const luYou = Router()

const 令牌请求头 = 'x-nei-bu-ling-pai'
const 参数键格式 = /^[A-Za-z_][A-Za-z0-9_]{0,31}$/
const 参数个数上限 = 10
const 参数值长度上限 = 60

/** 内部令牌比对走定长与时序安全；未配置令牌时整条链路直接拒绝，绝不裸奔 */
function 令牌合法(qingQiu: Request): boolean {
  const qiDai = peiZhi.internalToken
  if (qiDai.length === 0) {
    return false
  }
  const yuanShi = qingQiu.headers[令牌请求头]
  const chuanRu = Array.isArray(yuanShi) ? yuanShi[0] : yuanShi
  if (typeof chuanRu !== 'string' || chuanRu.length === 0) {
    return false
  }
  const jia = Buffer.from(chuanRu, 'utf8')
  const yi = Buffer.from(qiDai, 'utf8')
  if (jia.length !== yi.length) {
    return false
  }
  return crypto.timingSafeEqual(jia, yi)
}

function 读取模板参数(zhi: unknown): Record<string, string> | null {
  if (zhi === null || typeof zhi !== 'object' || Array.isArray(zhi)) {
    return null
  }
  const tiaoMu = Object.entries(zhi as Record<string, unknown>)
  if (tiaoMu.length === 0 || tiaoMu.length > 参数个数上限) {
    return null
  }
  const jieGuo: Record<string, string> = {}
  for (const [键, 值] of tiaoMu) {
    if (!参数键格式.test(键)) {
      return null
    }
    if (typeof 值 !== 'string') {
      return null
    }
    const wenBen = 值.trim()
    if (wenBen.length === 0 || wenBen.length > 参数值长度上限) {
      return null
    }
    jieGuo[键] = wenBen
  }
  return jieGuo
}

luYou.post('/tong-zhi', (async (qingQiu: Request, xiangYing: Response) => {
  if (!令牌合法(qingQiu)) {
    return shiBaiXiangYing(
      xiangYing,
      401,
      huoQuFanYi('tongYong', 'weiShouQuan'),
      CuoWuDaiMa.AUTHENTICATION_REQUIRED,
    )
  }

  const ti = (qingQiu.body ?? {}) as { shou_ji_hao?: unknown; mo_ban_can_shu?: unknown }
  const shouJiHao = typeof ti.shou_ji_hao === 'string' ? ti.shou_ji_hao.trim() : ''
  const moBanCanShu = 读取模板参数(ti.mo_ban_can_shu)
  if (shouJiHao.length === 0 || moBanCanShu === null) {
    return shiBaiXiangYing(
      xiangYing,
      400,
      huoQuFanYi('tongYong', 'canShuBuHeFa'),
      CuoWuDaiMa.REQUEST_PARAMETER_INVALID,
    )
  }

  const tongDao = 通知短信通道就绪()
  if (!tongDao.jiu_xu) {
    debug日志.warn('内部短信', '通知短信通道未就绪，拒绝发送', { xiang_qing: { yuan_yin: tongDao.yuan_yin } })
    return shiBaiXiangYing(
      xiangYing,
      503,
      huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'),
      CuoWuDaiMa.SERVICE_UNAVAILABLE,
      { retryAfterMs: 60 * 1000 },
    )
  }

  const jieGuo = await faSongTongZhiDuanXin(shouJiHao, moBanCanShu)
  if (!jieGuo.cheng_gong) {
    return shiBaiXiangYing(
      xiangYing,
      502,
      huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'),
      CuoWuDaiMa.UPSTREAM_NETWORK_ERROR,
      { retryAfterMs: 2000 },
    )
  }

  return chengGongXiangYing(xiangYing, {
    qing_qiu_id: jieGuo.qing_qiu_id,
    ye_wu_id: jieGuo.ye_wu_id,
  })
}) as import('express').RequestHandler)

export default luYou
