import type { Request, RequestHandler, Response } from 'express'
import { huoQuZhenShiIP } from '../utils/真实IP'
import { shiBaiXiangYing } from '../utils/xiangying'
import { CuoWuDaiMa } from '../config/错误码注册表'
import { debug日志 } from '../utils/debug日志'

const 转发超时毫秒 = 10000

const 不转发的头 = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'accept-encoding',
  'x-real-ip',
  'x-forwarded-for',
])

export function 读取账号服务地址(): string {
  const 地址 = (process.env.ZHANG_HAO_FU_WU_DI_ZHI ?? '').trim().replace(/\/+$/, '')
  if (!地址) {
    throw new Error('缺少 ZHANG_HAO_FU_WU_DI_ZHI：认证已迁到独立账号服务，必须配置其地址（例如 http://127.0.0.1:3200）')
  }
  return 地址
}

export function 创建账号服务反代(基址: string): RequestHandler {
  const 目标 = 基址.replace(/\/+$/, '')
  return async (请求: Request, 响应: Response) => {
    const 路径 = 请求.originalUrl.replace(/^\/api/, '')
    const 头: Record<string, string> = {
      'x-real-ip': huoQuZhenShiIP(请求),
    }
    for (const [键, 值] of Object.entries(请求.headers)) {
      if (不转发的头.has(键) || 值 === undefined) continue
      if (Array.isArray(值)) {
        头[键] = 值.join(', ')
        continue
      }
      头[键] = 值
    }
    const 有请求体 = 请求.method !== 'GET' && 请求.method !== 'HEAD'
    try {
      const 上游 = await fetch(目标 + 路径, {
        method: 请求.method,
        headers: 头,
        ...(有请求体 ? { body: JSON.stringify(请求.body ?? {}) } : {}),
        signal: AbortSignal.timeout(转发超时毫秒),
      })
      const 内容类型 = 上游.headers.get('content-type') || 'application/json'
      响应.status(上游.status)
      响应.setHeader('Cache-Control', 'no-store')
      响应.setHeader('x-zhanghao-proxy', '1')
      响应.setHeader('Content-Type', 内容类型)
      响应.send(Buffer.from(await 上游.arrayBuffer()))
    } catch (错误) {
      debug日志.error('账号服务反代', '上游不可达或超时', {
        xiang_qing: { 路径, 错误: String(错误).slice(0, 200) },
      })
      shiBaiXiangYing(响应, 503, '', CuoWuDaiMa.SERVICE_UNAVAILABLE)
    }
  }
}
