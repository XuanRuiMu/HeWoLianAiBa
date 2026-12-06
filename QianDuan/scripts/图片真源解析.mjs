import path from 'node:path'
import { 根级图标, 图片根目录名, 图片服务前缀 } from '../src/config/图片资源映射.ts'

export function 解析真源相对路径(yuanShiUrl) {
  let 路径部分
  try {
    路径部分 = decodeURIComponent(String(yuanShiUrl || '').split('?')[0])
  } catch {
    return ''
  }
  const 根级 = 根级图标[路径部分]
  if (根级) return 根级
  for (const [前缀, 目录] of 图片服务前缀) {
    if (!路径部分.startsWith(前缀)) continue
    const 相对 = 路径部分.slice(前缀.length)
    if (相对 === '') return ''
    return `${目录}/${相对}`
  }
  return ''
}

export function 解析真源文件(真源根, yuanShiUrl) {
  const 根 = path.resolve(真源根)
  const 相对 = 解析真源相对路径(yuanShiUrl)
  if (相对 === '') return ''
  const 段 = 相对.split('/')
  if (段[0] !== 图片根目录名) return ''
  if (段.some((项) => 项 === '' || 项 === '.' || 项 === '..')) return ''
  const 目标 = path.resolve(根, ...段)
  if (!目标.startsWith(path.join(根, 图片根目录名) + path.sep)) return ''
  return 目标
}

export function 服务路径(产物路径) {
  return `/${产物路径}`
}
