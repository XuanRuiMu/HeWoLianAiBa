import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { 应用图标渐变, 应用图标目录, 生成图标规格 } from '../src/config/图片资源映射.ts'
import { 定位真源根 } from './同步图片资源.js'

const 目标目录 = path.join(定位真源根(), ...应用图标目录.split('/'))

fs.mkdirSync(目标目录, { recursive: true })

async function 生成图标(边长, 文件名) {
  const svgBuffer =
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${边长}" height="${边长}" viewBox="0 0 ${边长} ${边长}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${应用图标渐变[0]}"/>
      <stop offset="100%" style="stop-color:${应用图标渐变[1]}"/>
    </linearGradient>
  </defs>
  <rect width="${边长}" height="${边长}" rx="${边长 * 0.2}" fill="url(#bg)"/>
  <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="${边长 * 0.45}" font-weight="bold" font-family="sans-serif">恋</text>
</svg>`)

  await sharp(svgBuffer).png().toFile(path.join(目标目录, 文件名))
  console.warn(`已生成: ${应用图标目录}/${文件名} (${边长}x${边长})`)
}

for (const { 文件名, 边长 } of 生成图标规格) await 生成图标(边长, 文件名)

console.warn('PWA 图标生成完成')
