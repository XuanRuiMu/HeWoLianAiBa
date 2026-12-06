import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  军师头像路径,
  夜空星河背景路径,
  笔刷过渡路径,
  应用图标目录,
  头像路径别名,
  归一图片路径,
  取图片URL,
  取微信小表情URL,
} from '@/config/图片资源'
import { shengChengTouXiangURL } from '@/utils/头像'

const 本目录 = dirname(fileURLToPath(import.meta.url))
const 前端根 = resolve(本目录, '..', '..')
const 仓库根 = resolve(前端根, '..')
const 真源根 = 仓库根
const 源目录 = join(前端根, 'src')
const 产物根 = join(前端根, 'dist')

const 禁止字面量 = ['/图片/', '/背景/', '/过渡/', '/wechat-emojis/', '图片/军师头像']

const 白名单 = ['src/config/图片资源.ts', 'src/styles/设计令牌.css', 'src/utils/头像.ts']

const 必需真源条目 = [
  军师头像路径,
  `图片/${夜空星河背景路径}`,
  `图片/${笔刷过渡路径}`,
  '图片/表情小图/face/微笑.png',
  `${应用图标目录}/favicon.svg`,
  `${应用图标目录}/icons.svg`,
  `${应用图标目录}/pwa-192x192.png`,
  `${应用图标目录}/pwa-512x512.png`,
]

function 收集源文件(目录: string): string[] {
  const 结果: string[] = []
  for (const 条目 of readdirSync(目录, { withFileTypes: true })) {
    const 全路径 = join(目录, 条目.name)
    if (条目.isDirectory()) {
      if (条目.name === '__tests__') continue
      结果.push(...收集源文件(全路径))
      continue
    }
    if (/\.(ts|vue|css)$/.test(条目.name) && !条目.name.endsWith('.test.ts')) 结果.push(全路径)
  }
  return 结果
}

function sha256(路径: string): string {
  return createHash('sha256').update(readFileSync(路径)).digest('hex')
}

describe('图片资源单一真源', () => {
  it('真源目录齐备且 public 下不再留存副本', () => {
    for (const 条目 of 必需真源条目) {
      const 全路径 = join(真源根, ...条目.split('/'))
      expect(existsSync(全路径), `缺少真源 ${条目}`).toBe(true)
      expect(statSync(全路径).isFile()).toBe(true)
    }
    for (const 旧目录 of ['图片', '背景', '过渡']) {
      expect(existsSync(join(前端根, 'public', 旧目录)), `public/${旧目录} 应已迁入真源`).toBe(false)
    }
  })

  it('public 下没有入库的图片副本', () => {
    const 入库 = execFileSync('git', ['ls-files', '--', 'QianDuan/public'], { cwd: 仓库根, encoding: 'utf8' })
    const 副本 = 入库
      .split(/\r?\n/)
      .filter((文件) => /\.(png|jpe?g|webp|gif|mp4)$/i.test(文件))
      .filter((文件) => !文件.startsWith('QianDuan/public/grass-bg/'))
    expect(副本).toEqual([])
  })

  it.each(禁止字面量)('源码字面量 %s 只允许出现在白名单文件', (字面量) => {
    const 越界 = 收集源文件(源目录)
      .filter((文件) => readFileSync(文件, 'utf8').includes(字面量))
      .map((文件) => 文件.slice(前端根.length + 1).split(sep).join('/'))
      .filter((文件) => !白名单.includes(文件))
    expect(越界).toEqual([])
  })

  it('小表情 URL 与后端码表共用一个前缀', () => {
    expect(取微信小表情URL('face/微笑.png')).toBe('/wechat-emojis/face/微笑.png')
  })

  it('军师头像走图片真源并带内容指纹', () => {
    const 地址 = shengChengTouXiangURL(军师头像路径)
    expect(地址).toBe(encodeURI(`/${军师头像路径}?v=${地址.split('?v=')[1]}`))
    expect(地址).toMatch(/\.png\?v=[0-9a-f]{8}$/)
    expect(shengChengTouXiangURL(`/${军师头像路径}`)).toBe(地址)
  })

  it('历史记录里的 webp 头像归一到 png', () => {
    expect(头像路径别名['图片/军师头像/军师玄锐暮头像.webp']).toBe(军师头像路径)
    expect(归一图片路径('/图片/军师头像/军师玄锐暮头像.webp')).toBe(军师头像路径)
    expect(shengChengTouXiangURL('图片/军师头像/军师玄锐暮头像.webp')).toBe(
      shengChengTouXiangURL(军师头像路径),
    )
  })

  it('外链与上传头像原样透传', () => {
    expect(shengChengTouXiangURL('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png')
    expect(shengChengTouXiangURL('/uploads/media/abc.webp')).toBe('/uploads/media/abc.webp')
    expect(取图片URL(夜空星河背景路径)).toBe(`/${夜空星河背景路径}`)
  })
})

describe.runIf(existsSync(join(产物根, ...军师头像路径.split('/'))))('构建产物与真源一致', () => {
  it('dist 中的军师头像与真源同哈希', () => {
    expect(sha256(join(产物根, ...军师头像路径.split('/')))).toBe(sha256(join(真源根, ...军师头像路径.split('/'))))
  })

  it('dist 中四类图片都落到既有 URL 前缀', () => {
    for (const 相对 of [
      夜空星河背景路径,
      笔刷过渡路径,
      'wechat-emojis/face/微笑.png',
      'favicon.svg',
      'pwa-192x192.png',
      'pwa-512x512.png',
    ]) {
      expect(existsSync(join(产物根, ...相对.split('/'))), `dist 缺少 ${相对}`).toBe(true)
    }
  })

  it('dist 不夹带表情包大库', () => {
    expect(existsSync(join(产物根, '表情包'))).toBe(false)
    expect(existsSync(join(产物根, '图片', '表情包'))).toBe(false)
  })
})
