import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { 军师头像路径, 军师头像优化规格 } from '../src/config/图片资源映射.ts'

export function 按内容取指纹(文件) {
  return createHash('sha256').update(fs.readFileSync(文件)).digest('hex').slice(0, 8)
}

export function 按修改时间取指纹(文件) {
  const 状态 = fs.statSync(文件)
  return createHash('sha256').update(`${状态.mtimeMs}:${状态.size}`).digest('hex').slice(0, 8)
}

async function 压成(sharp, 源文件, 质量) {
  return sharp(源文件)
    .resize({
      width: 军师头像优化规格.边长,
      height: 军师头像优化规格.边长,
      fit: 'cover',
      withoutEnlargement: true,
    })
    .webp({ quality: 质量, effort: 6 })
    .toBuffer()
}

export async function 生成军师头像优化产物(真源根, 缓存根) {
  const 真源文件 = path.join(真源根, ...军师头像路径.split('/'))
  if (!fs.existsSync(真源文件)) return null
  const { default: sharp } = await import('sharp')
  let 质量 = 军师头像优化规格.初始质量
  let 数据 = await 压成(sharp, 真源文件, 质量)
  while (数据.length > 军师头像优化规格.目标字节 && 质量 > 军师头像优化规格.最低质量) {
    质量 -= 军师头像优化规格.质量步长
    数据 = await 压成(sharp, 真源文件, 质量)
  }
  const 摘要 = createHash('sha256').update(数据).digest('hex').slice(0, 8)
  const 产物路径 = `${军师头像路径.replace(/\.[^.]+$/, '')}-${摘要}.webp`
  const 缓存文件 = path.join(缓存根, ...产物路径.split('/'))
  fs.mkdirSync(path.dirname(缓存文件), { recursive: true })
  fs.writeFileSync(缓存文件, 数据)
  return { 真源文件, 产物路径, 缓存文件, 摘要, 字节数: 数据.length, 质量 }
}
