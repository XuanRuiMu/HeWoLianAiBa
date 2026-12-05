import type { RequestHandler } from 'express'
import { 创建认证路由 } from '@ranshaozhiyun/zhanghao'
import { 创建账号依赖 } from '../账号依赖'

const luYou = 创建认证路由(创建账号依赖())

export default luYou as unknown as RequestHandler
