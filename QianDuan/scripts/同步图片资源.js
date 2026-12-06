import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const 本脚本目录 = path.dirname(fileURLToPath(import.meta.url))

const 复制映射 = [
  { 真源目录: '军师头像', 目标目录: '图片/军师头像' },
  { 真源目录: '背景', 目标目录: '背景' },
  { 真源目录: '过渡', 目标目录: '过渡' },
  { 真源目录: '表情小图', 目标目录: 'wechat-emojis' },
  { 真源目录: '应用图标', 目标目录: '' },
]

export const 必需条目 = [
  '图片/军师头像/军师玄锐暮头像.png',
  '图片/背景/夜空星河.jpg',
  '图片/过渡/笔刷.mp4',
  '图片/表情小图/face/微笑.png',
  '图片/应用图标/favicon.svg',
  '图片/应用图标/icons.svg',
  '图片/应用图标/pwa-192x192.png',
  '图片/应用图标/pwa-512x512.png',
]

export function 定位真源根() {
  const 候选根 = [
    path.resolve(本脚本目录, '..', '..'),
    process.cwd(),
    path.resolve(process.cwd(), '..'),
  ]
  for (const 根 of 候选根) {
    const 目录 = path.join(根, '图片')
    if (fs.existsSync(path.join(目录, '军师头像'))) return 根
  }
  throw new Error(`找不到图片真源目录，候选根：${候选根.join('、')}`)
}

function 递归复制(源目录, 目标目录) {
  fs.mkdirSync(目标目录, { recursive: true })
  for (const 条目 of fs.readdirSync(源目录, { withFileTypes: true })) {
    const 源 = path.join(源目录, 条目.name)
    const 目标 = path.join(目标目录, 条目.name)
    if (条目.isDirectory()) 递归复制(源, 目标)
    else fs.copyFileSync(源, 目标)
  }
}

export function 同步图片资源(目标根) {
  const 真源根 = 定位真源根()
  const 缺失 = 必需条目.filter((项) => !fs.existsSync(path.join(真源根, 项)))
  if (缺失.length > 0) throw new Error(`图片真源缺少必需文件：${缺失.join('、')}`)
  const 目标根绝对 = path.resolve(目标根)
  for (const { 真源目录, 目标目录 } of 复制映射) {
    const 源目录 = path.join(真源根, '图片', 真源目录)
    if (!fs.existsSync(源目录)) throw new Error(`图片真源缺少目录：${真源目录}`)
    递归复制(源目录, 目标目录 === '' ? 目标根绝对 : path.join(目标根绝对, 目标目录))
  }
  return 真源根
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const 目标根 = process.argv[2] ?? path.resolve(process.cwd(), 'dist')
  const 真源根 = 同步图片资源(目标根)
  console.log(`[图片同步] ${真源根} → ${path.resolve(目标根)}`)
}
