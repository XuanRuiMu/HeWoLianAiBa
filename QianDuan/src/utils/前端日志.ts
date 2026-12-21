export type 前端日志级别 = 'debug' | 'info' | 'warn' | 'error'

const 开发环境 = import.meta.env.DEV

function 输出(级别: 前端日志级别, 模块: string, 说明: string, 详情?: unknown): void {
  if (!开发环境) return
  if (typeof console === 'undefined') return
  const 方法 = console[级别]
  if (typeof 方法 !== 'function') return
  方法.call(console, `[${模块}] ${说明}`, ...(详情 === undefined ? [] : [详情]))
}

export const 前端日志 = {
  debug: (模块: string, 说明: string, 详情?: unknown): void => 输出('debug', 模块, 说明, 详情),
  info: (模块: string, 说明: string, 详情?: unknown): void => 输出('info', 模块, 说明, 详情),
  warn: (模块: string, 说明: string, 详情?: unknown): void => 输出('warn', 模块, 说明, 详情),
  error: (模块: string, 说明: string, 详情?: unknown): void => 输出('error', 模块, 说明, 详情),
}
