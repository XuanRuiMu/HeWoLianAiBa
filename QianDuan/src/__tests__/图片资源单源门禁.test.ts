import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import {
  军师头像路径,
  夜空星河背景路径,
  笔刷过渡路径,
  应用图标目录,
  头像路径别名,
  归一图片路径,
  取图片URL,
  取微信小表情URL,
  根级图标,
  图片服务前缀,
} from '@/config/图片资源'
import {
  必需真源条目,
  图片根目录名,
  生成图标规格,
  PWA清单图标,
  PWA预缓存图标,
} from '@/config/图片资源映射'
import { shengChengTouXiangURL } from '@/utils/头像'
import { 同步图片资源 } from '../../scripts/同步图片资源.js'
import { 解析真源文件 } from '../../scripts/图片真源解析.mjs'
import { 按修改时间取指纹 } from '../../scripts/图片产物.mjs'
import { JunShiPeiZhi } from '../../../HouDuan/src/config/军师配置'

const 本目录 = dirname(fileURLToPath(import.meta.url))
const 前端根 = resolve(本目录, '..', '..')
const 仓库根 = resolve(前端根, '..')
const 真源根 = 仓库根
const 源目录 = join(前端根, 'src')
const 产物根 = join(前端根, 'dist')
const 临时根 = mkdtempSync(join(tmpdir(), '图片资源契约-'))

const 禁止字面量 = ['/图片/', '/背景/', '/过渡/', '/wechat-emojis/', '图片/军师头像']

const 白名单 = ['src/config/图片资源映射.ts', 'src/styles/设计令牌.css']

const 图片扩展名 = /\.(png|jpe?g|webp|gif|svg|ico|mp4|avif)$/i

afterAll(() => {
  rmSync(临时根, { recursive: true, force: true })
})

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

function 收集图片文件(目录: string, 前缀 = ''): string[] {
  const 结果: string[] = []
  for (const 条目 of readdirSync(目录, { withFileTypes: true })) {
    const 相对 = 前缀 === '' ? 条目.name : `${前缀}/${条目.name}`
    if (条目.isDirectory()) 结果.push(...收集图片文件(join(目录, 条目.name), 相对))
    else 结果.push(相对)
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

  it('public 下没有任何图片文件（含未入库），grass-bg 第三方资源除外', () => {
    const 公开根 = join(前端根, 'public')
    const 越界 = existsSync(公开根)
      ? 收集图片文件(公开根).filter((文件) => !文件.startsWith('grass-bg/') && 图片扩展名.test(文件))
      : []
    expect(越界).toEqual([])
  })

  it('public 下没有入库的图片副本', () => {
    const 入库 = execFileSync('git', ['ls-files', '--', 'QianDuan/public'], {
      cwd: 仓库根,
      encoding: 'utf8',
    })
    const 副本 = 入库
      .split(/\r?\n/)
      .filter((文件) => 图片扩展名.test(文件))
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

describe('前缀映射与同步产物一一对应', () => {
  it('开发前缀与产物目录一一对齐，不再有 /图片/ 大前缀', () => {
    expect(图片服务前缀.map(([前缀]) => 前缀)).toEqual([
      '/图片/军师头像/',
      '/背景/',
      '/过渡/',
      '/wechat-emojis/',
    ])
    expect(图片服务前缀.map(([前缀]) => 前缀)).not.toContain('/图片/')
  })

  it('同步产物集合 == 服务前缀映射 + 根级图标', () => {
    const { 产物 } = 同步图片资源(临时根)
    const 期望 = new Set<string>()
    for (const [前缀, 真源目录] of 图片服务前缀) {
      for (const 相对 of 收集图片文件(join(真源根, ...真源目录.split('/')))) {
        期望.add(`${前缀.slice(1)}${相对}`)
      }
    }
    for (const 地址 of Object.keys(根级图标)) 期望.add(地址.slice(1))
    expect(产物).toEqual([...期望].sort())
  })

  it('每个服务 URL 都能被开发中间件解析回同一真源文件', () => {
    for (const [前缀, 真源目录] of 图片服务前缀) {
      for (const 相对 of 收集图片文件(join(真源根, ...真源目录.split('/')))) {
        const 地址 = `${前缀}${相对}`
        expect(解析真源文件(真源根, 地址), 地址).toBe(
          join(真源根, ...真源目录.split('/'), ...相对.split('/')),
        )
      }
    }
    for (const 地址 of Object.keys(根级图标)) {
      expect(解析真源文件(真源根, 地址)).toBe(join(真源根, ...根级图标[地址].split('/')))
    }
  })

  it('图片中间件拒绝越界路径', () => {
    for (const 越界 of [
      '/图片/军师头像/%2e%2e/%2e%2e/package.json',
      '/图片/军师头像/..%2f..%2fpackage.json',
      '/背景/%2e%2e/package.json',
      '/wechat-emojis/../../HouDuan/package.json',
      '/图片/%2e%2e/package.json',
    ]) {
      expect(解析真源文件(真源根, 越界), 越界).toBe('')
    }
    expect(解析真源文件(真源根, '/图片/军师头像/%E0%A4%A')).toBe('')
  })

  it('开发指纹随文件修改时间变化，构建期才冻结', () => {
    const 文件 = join(临时根, '指纹探针.bin')
    writeFileSync(文件, 'a')
    const 旧 = 按修改时间取指纹(文件)
    const 时间 = new Date(Date.now() + 5000)
    utimesSync(文件, 时间, 时间)
    expect(按修改时间取指纹(文件)).not.toBe(旧)
  })

  it('设计令牌里的背景图片 URL 能被解析回真源文件', () => {
    const 样式源 = readFileSync(join(源目录, 'styles', '设计令牌.css'), 'utf8')
    const 地址列表 = Array.from(样式源.matchAll(/url\(['"]?(\/[^'")]+)['"]?\)/g)).map(
      (命中) => 命中[1],
    )
    expect(地址列表.length).toBeGreaterThan(0)
    for (const 地址 of 地址列表) {
      expect(解析真源文件(真源根, 地址), 地址).toBe(join(真源根, 图片根目录名, ...地址.slice(1).split('/')))
    }
  })

  it('PWA 清单图标与预缓存条目派生自图标规格映射', () => {
    const 非遮罩 = PWA清单图标.filter((图标) => !图标.purpose)
    expect(非遮罩.map((图标) => 图标.src)).toEqual(生成图标规格.map(({ 文件名 }) => 文件名))
    expect(非遮罩.map((图标) => 图标.sizes)).toEqual(
      生成图标规格.map(({ 边长 }) => `${边长}x${边长}`),
    )
    const 遮罩 = PWA清单图标.filter((图标) => 图标.purpose === 'maskable')
    expect(遮罩).toHaveLength(1)
    const 最大规格 = 生成图标规格.reduce((最大, 项) => (项.边长 > 最大.边长 ? 项 : 最大))
    expect(遮罩[0].src).toBe(最大规格.文件名)
    expect(遮罩[0].sizes).toBe(`${最大规格.边长}x${最大规格.边长}`)
    expect(PWA预缓存图标).toEqual(['favicon.svg', 'icons.svg'])
    for (const 图标 of PWA清单图标) {
      expect(existsSync(join(真源根, ...根级图标[`/${图标.src}`].split('/'))), 图标.src).toBe(true)
    }
  })

  it('后端军师头像路径与前端真源常量同源，改名不会静默回落首字头像', () => {
    expect(JunShiPeiZhi.xuanRuiMu.touXiang).toBe(军师头像路径)
    expect(归一图片路径(JunShiPeiZhi.xuanRuiMu.touXiang)).toBe(军师头像路径)
    const 后端文件 = join(真源根, ...JunShiPeiZhi.xuanRuiMu.touXiang.split('/'))
    expect(existsSync(后端文件), `后端头像路径 ${JunShiPeiZhi.xuanRuiMu.touXiang} 无真源`).toBe(true)
    expect(sha256(后端文件)).toBe(sha256(join(真源根, ...军师头像路径.split('/'))))
  })
})

describe('构建产物就绪', () => {
  it('dist 必须存在 index.html，否则产物断言会真空通过', () => {
    expect(existsSync(join(产物根, 'index.html')), '未找到构建产物，产物断言未执行').toBe(true)
  })
})

describe.runIf(existsSync(join(产物根, 'index.html')))('构建产物与真源一致', () => {
  it('dist 里的军师头像是构建期优化产物且小于 80KB', () => {
    const 目录 = join(产物根, ...军师头像路径.split('/').slice(0, -1))
    const 文件 = readdirSync(目录)
    expect(文件).toEqual([expect.stringMatching(/^军师玄锐暮头像-[0-9a-f]{8}\.webp$/)])
    expect(文件).not.toContain(basename(军师头像路径))
    const 大小 = statSync(join(目录, 文件[0])).size
    expect(大小).toBeLessThan(80 * 1024)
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
    expect(existsSync(join(产物根, ...应用图标目录.split('/')))).toBe(false)
  })

  it('构建后的 JS 引用优化产物 webp，不再引用原 png', () => {
    const 头像目录 = join(产物根, ...军师头像路径.split('/').slice(0, -1))
    const 优化文件 = readdirSync(头像目录).find((文件) => /^军师玄锐暮头像-[0-9a-f]{8}\.webp$/.test(文件))
    expect(优化文件, 'dist 缺少优化后的军师头像').toBeTruthy()
    const 资源目录 = join(产物根, 'assets')
    const 脚本 = readdirSync(资源目录)
      .filter((文件) => 文件.endsWith('.js'))
      .map((文件) => readFileSync(join(资源目录, 文件), 'utf8'))
      .join('\n')
    expect(脚本, '构建期 URL 未重写到优化产物').toContain(String(优化文件))
    expect(脚本).not.toContain(`/${军师头像路径}`)
  })

  it('dist 不夹带表情包大库', () => {
    expect(existsSync(join(产物根, '表情包'))).toBe(false)
    expect(existsSync(join(产物根, '图片', '表情包'))).toBe(false)
  })

  it('PWA 预缓存只收优化后的头像', () => {
    const 缓存清单 = readFileSync(join(产物根, 'sw.js'), 'utf8')
    expect(缓存清单).toContain('图片/军师头像/军师玄锐暮头像-')
    expect(缓存清单).not.toContain('图片/军师头像/军师玄锐暮头像.png')
  })
})
