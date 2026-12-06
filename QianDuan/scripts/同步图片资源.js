import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  目录映射,
  必需真源条目,
  图片根目录名,
  军师头像真源目录,
} from '../src/config/图片资源映射.ts'

const 本脚本目录 = path.dirname(fileURLToPath(import.meta.url))

export { 必需真源条目 as 必需条目 }

export function 定位真源根() {
  const 候选根 = [
    path.resolve(本脚本目录, '..', '..'),
    process.cwd(),
    path.resolve(process.cwd(), '..'),
  ]
  for (const 根 of 候选根) {
    const 目录 = path.join(根, 图片根目录名)
    if (fs.existsSync(path.join(目录, 军师头像真源目录))) return 根
  }
  throw new Error(`找不到图片真源目录，候选根：${候选根.join('、')}`)
}

function 递归复制(源目录, 目标目录, 产物前缀, 跳过集合, 已写) {
  fs.mkdirSync(目标目录, { recursive: true })
  for (const 条目 of fs.readdirSync(源目录, { withFileTypes: true })) {
    const 源 = path.join(源目录, 条目.name)
    const 目标 = path.join(目标目录, 条目.name)
    const 产物路径 = 产物前缀 === '' ? 条目.name : `${产物前缀}/${条目.name}`
    if (条目.isDirectory()) {
      递归复制(源, 目标, 产物路径, 跳过集合, 已写)
      continue
    }
    if (跳过集合.has(产物路径)) continue
    fs.copyFileSync(源, 目标)
    已写.add(产物路径)
  }
}

export function 同步图片资源(目标根, 选项 = {}) {
  const 真源根 = 定位真源根()
  const 缺失 = 必需真源条目.filter((项) => !fs.existsSync(path.join(真源根, 项)))
  if (缺失.length > 0) throw new Error(`图片真源缺少必需文件：${缺失.join('、')}`)
  const 目标根绝对 = path.resolve(目标根)
  const 替换 = 选项.替换 ?? []
  const 跳过集合 = new Set(替换.map((项) => 项.覆盖产物路径))
  const 已写 = new Set()
  for (const { 真源目录, 产物目录 } of 目录映射) {
    const 源目录 = path.join(真源根, 图片根目录名, 真源目录)
    if (!fs.existsSync(源目录)) throw new Error(`图片真源缺少目录：${真源目录}`)
    递归复制(
      源目录,
      产物目录 === '' ? 目标根绝对 : path.join(目标根绝对, 产物目录),
      产物目录,
      跳过集合,
      已写,
    )
  }
  for (const 项 of 替换) {
    const 目标 = path.join(目标根绝对, ...项.产物路径.split('/'))
    fs.mkdirSync(path.dirname(目标), { recursive: true })
    fs.copyFileSync(项.源文件, 目标)
    已写.add(项.产物路径)
  }
  return { 真源根, 产物: [...已写].sort() }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const 目标根 = process.argv[2] ?? path.resolve(process.cwd(), 'dist')
  const { 真源根, 产物 } = 同步图片资源(目标根)
  console.log(`[图片同步] ${真源根} → ${path.resolve(目标根)}，${产物.length} 个条目`)
}
