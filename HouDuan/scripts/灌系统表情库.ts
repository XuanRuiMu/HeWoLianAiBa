import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import sharp from 'sharp'

import { 数据库 } from '../src/数据库'
import {
  表情包目录名,
  表情包目录上层层数,
  表情包目录环境变量,
  表情包标注Json后缀,
  表情待打标,
  表情描述最大长,
  表情适用场景最大长,
  表情短名最大长,
  表情最大文件字节,
  表情图片后缀,
  表情Mime映射,
  表情默认Mime,
  表情运行标签,
  表情风格标签,
  表情人设气质标签,
  表情圈层门槛标签,
  表情关系阶段顺序,
  表情默认风格,
} from '../src/config/表情包配置'
import { 合法短名 } from '../src/services/表情包库'

interface 基础行 {
  duanMing: string
  miaoShu: string
  qingXu: string
  changJing: string
  fengGe: string
  qiZhi: string
  quanCeng: string
  jieDuan: string
}

interface 待灌行 extends 基础行 {
  jianSuo: string
  sha256: string
  mime: string
  laiYuan: string
  qiYong: boolean
  wenJianMing: string
  ziJieShu: number
}

interface 跳过 {
  文件: string
  原因: string
}

function 取参数值(参数: readonly string[], 名: string): string {
  const 头 = `${名}=`
  const 命中 = 参数.find((项) => 项.startsWith(头))
  if (命中) return 命中.slice(头.length)
  const 位置 = 参数.indexOf(名)
  if (位置 >= 0 && 位置 + 1 < 参数.length) return 参数[位置 + 1]
  return ''
}

function 探测目录(指定: string): string {
  if (指定.trim() !== '') return path.resolve(指定.trim())
  const 环境 = (process.env[表情包目录环境变量] || '').trim()
  if (环境 !== '') return path.resolve(环境)
  let 当前 = path.resolve(process.cwd())
  for (let 层 = 0; 层 <= 表情包目录上层层数; 层 += 1) {
    const 候选 = path.join(当前, 表情包目录名)
    try {
      if (fs.statSync(候选).isDirectory()) return 候选
    } catch {
      void 0
    }
    const 上级 = path.dirname(当前)
    if (上级 === 当前) break
    当前 = 上级
  }
  throw new Error(`找不到表情包目录，请用 --目录= 指定，或设置 ${表情包目录环境变量}`)
}

function 取文本(对象: Record<string, unknown>, 键: string): string {
  const 值 = 对象[键]
  return typeof 值 === 'string' ? 值.trim() : ''
}

function 取气质(值: unknown): string {
  if (Array.isArray(值)) return 值.map((项) => String(项).trim()).filter((项) => 项 !== '').join(' ')
  return typeof 值 === 'string' ? 值.trim() : ''
}

function 截断(文本: string, 上限: number): string {
  const 字 = Array.from(String(文本 || '').trim())
  return 字.length <= 上限 ? 字.join('') : 字.slice(0, 上限).join('')
}

function 归一枚举(原值: string, 白名单: readonly string[], 默认: string): string {
  const 净 = 原值.trim()
  if (净 === '') return 默认
  return 白名单.includes(净) ? 净 : 默认
}

function 识别图片(头: Buffer): string {
  if (头.length >= 4 && 头[0] === 0x89 && 头[1] === 0x50 && 头[2] === 0x4e && 头[3] === 0x47) return 'image/png'
  if (头.length >= 3 && 头[0] === 0xff && 头[1] === 0xd8 && 头[2] === 0xff) return 'image/jpeg'
  if (头.length >= 4 && 头.subarray(0, 4).toString('ascii') === 'GIF8') return 'image/gif'
  if (头.length >= 12 && 头.subarray(0, 4).toString('ascii') === 'RIFF' && 头.subarray(8, 12).toString('ascii') === 'webp') return 'image/webp'
  return ''
}

function 找图片(目录: string, 短名: string): string {
  for (const 后缀 of 表情图片后缀) {
    const 候选 = path.join(目录, `${短名}${后缀}`)
    try {
      if (fs.statSync(候选).isFile()) return 候选
    } catch {
      void 0
    }
  }
  return ''
}

function 组检索文本(行: 基础行): string {
  return [行.duanMing, 行.miaoShu, 行.qingXu, 行.changJing, 行.qiZhi, 行.fengGe, 行.quanCeng, 行.jieDuan]
    .filter((项) => 项 !== '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function 读目录(目录: string, 隔离坏图: boolean, 隔离目录: string): Promise<{ 行: 待灌行[]; 跳过: 跳过[]; 重复哈希: { sha256: string; 文件: string[] }[] }> {
  const 文件列表 = fs
    .readdirSync(目录, { withFileTypes: true })
    .filter((项) => 项.isFile() && 项.name.toLowerCase().endsWith(表情包标注Json后缀))
    .map((项) => 项.name)
    .sort((甲, 乙) => (甲 < 乙 ? -1 : 甲 > 乙 ? 1 : 0))
  const 行表: 待灌行[] = []
  const 跳过表: 跳过[] = []
  const 短名集 = new Set<string>()
  const 哈希集 = new Map<string, string[]>()

  for (const 文件 of 文件列表) {
    const 完整路径 = path.join(目录, 文件)
    let 对象: Record<string, unknown>
    try {
      const 解析 = JSON.parse(fs.readFileSync(完整路径, 'utf8')) as unknown
      if (解析 === null || typeof 解析 !== 'object' || Array.isArray(解析)) {
        跳过表.push({ 文件, 原因: 'JSON 顶层不是对象' })
        continue
      }
      对象 = 解析 as Record<string, unknown>
    } catch (错误) {
      跳过表.push({ 文件, 原因: `JSON 解析失败: ${String(错误).slice(0, 100)}` })
      continue
    }
    const 短名 = 取文本(对象, '短名') || 文件.slice(0, -表情包标注Json后缀.length)
    if (!合法短名(短名)) {
      跳过表.push({ 文件, 原因: '短名非法或超长' })
      continue
    }
    if (短名集.has(短名)) {
      跳过表.push({ 文件, 原因: '短名重复' })
      continue
    }
    const 图路径 = 找图片(目录, 短名)
    if (图路径 === '') {
      跳过表.push({ 文件, 原因: '缺同名图片' })
      continue
    }
    let 缓冲: Buffer
    try {
      缓冲 = fs.readFileSync(图路径)
    } catch (错误) {
      跳过表.push({ 文件, 原因: `图片读取失败: ${String(错误).slice(0, 100)}` })
      continue
    }
    if (缓冲.length <= 0 || 缓冲.length > 表情最大文件字节) {
      跳过表.push({ 文件, 原因: `图片大小越界: ${缓冲.length}` })
      continue
    }
    const 实际Mime = 识别图片(缓冲.subarray(0, 16))
    if (实际Mime === '') {
      跳过表.push({ 文件, 原因: '图片魔数无法识别' })
      continue
    }
    try {
      await sharp(图路径).metadata()
      await sharp(图路径, { pages: 1 }).resize(9, 8, { fit: 'fill' }).grayscale().raw().toBuffer()
    } catch (错误) {
      跳过表.push({ 文件, 原因: `图片解不开: ${String(错误).slice(0, 100)}` })
      if (隔离坏图) {
        fs.mkdirSync(隔离目录, { recursive: true })
        for (const 项 of [图路径, 完整路径]) {
          try {
            fs.renameSync(项, path.join(隔离目录, path.basename(项)))
          } catch {
            void 0
          }
        }
      }
      continue
    }
    const 后缀 = path.extname(图路径).toLowerCase()
    const 期望Mime = 表情Mime映射[后缀] || 表情默认Mime
    const 哈希 = createHash('sha256').update(缓冲).digest('hex').toLowerCase()
    短名集.add(短名)
    const 已有 = 哈希集.get(哈希)
    if (已有) 已有.push(文件)
    else 哈希集.set(哈希, [文件])
    const 描述 = 截断(取文本(对象, '描述'), 表情描述最大长)
    const 情绪 = 归一枚举(取文本(对象, '情绪标签'), 表情运行标签, 表情待打标)
    const 场景 = 截断(取文本(对象, '适用场景'), 表情适用场景最大长)
    const 风格 = 归一枚举(取文本(对象, '风格'), 表情风格标签, 表情默认风格)
    const 圈层 = 归一枚举(取文本(对象, '圈层门槛'), 表情圈层门槛标签, 表情圈层门槛标签[0])
    const 阶段原值 = 取文本(对象, '关系阶段下限')
    const 阶段 = 表情关系阶段顺序.includes(阶段原值) ? 阶段原值 : ''
    const 气质 = 截断(取气质(对象['人设气质']), 60)
    const 基础 = {
      duanMing: 短名,
      miaoShu: 描述,
      qingXu: 情绪,
      changJing: 场景,
      fengGe: 风格,
      qiZhi: 气质,
      quanCeng: 圈层,
      jieDuan: 阶段,
    }
    行表.push({
      ...基础,
      jianSuo: 组检索文本(基础),
      sha256: 哈希,
      mime: 期望Mime,
      laiYuan: 截断(取文本(对象, '来源') || '本地表情包库', 120),
      qiYong: 对象['启用'] !== false,
      wenJianMing: path.basename(图路径),
      ziJieShu: 缓冲.length,
    })
  }
  const 重复哈希 = [...哈希集.entries()]
    .filter(([, 列表]) => 列表.length > 1)
    .map(([sha256, 文件]) => ({ sha256, 文件 }))
  return { 行: 行表, 跳过: 跳过表, 重复哈希 }
}

async function 表存在(): Promise<boolean> {
  const 结果 = await 数据库.query(
    `SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public' AND table_name = '系统表情'`,
  )
  return Number((结果.rows[0] as { n?: number })?.n ?? 0) > 0
}

async function 取现状(): Promise<{ 总数: number; 有向量: number }> {
  const 结果 = await 数据库.query(
    `SELECT count(*)::int AS zong, count(*) FILTER (WHERE "向量" IS NOT NULL)::int AS you FROM "系统表情"`,
  )
  const 行 = 结果.rows[0] as { zong?: number; you?: number }
  return { 总数: Number(行?.zong ?? 0), 有向量: Number(行?.you ?? 0) }
}

async function 写入批(批: readonly 待灌行[]): Promise<number> {
  const 客 = await 数据库.connect()
  let 成 = 0
  try {
    await 客.query('BEGIN')
    for (const 行 of 批) {
      await 客.query(
        `INSERT INTO "系统表情" ("短名", "描述", "情绪标签", "适用场景", "SHA256", "MIME", "来源", "启用", "检索文本")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT ("短名") DO UPDATE SET
           "描述" = EXCLUDED."描述",
           "情绪标签" = EXCLUDED."情绪标签",
           "适用场景" = EXCLUDED."适用场景",
           "SHA256" = EXCLUDED."SHA256",
           "MIME" = EXCLUDED."MIME",
           "来源" = EXCLUDED."来源",
           "启用" = EXCLUDED."启用",
           "检索文本" = EXCLUDED."检索文本"`,
        [行.duanMing, 行.miaoShu, 行.qingXu, 行.changJing, 行.sha256, 行.mime, 行.laiYuan, 行.qiYong, 行.jianSuo],
      )
      成 += 1
    }
    await 客.query('COMMIT')
  } catch (错误) {
    await 客.query('ROLLBACK')
    throw 错误
  } finally {
    客.release()
  }
  return 成
}

async function 跑回填(): Promise<number> {
  const 结果 = spawnSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['ts-node', '-r', 'tsconfig-paths/register', 'scripts/回填表情向量.ts'],
    { stdio: 'inherit', env: process.env, cwd: process.cwd() },
  )
  return 结果.status ?? 1
}

async function 主流程(): Promise<void> {
  const 参数 = process.argv.slice(2)
  const 目录 = 探测目录(取参数值(参数, '--目录'))
  const 输出目录 = path.resolve(
    取参数值(参数, '--输出') || path.join(os.homedir(), '.capy', 'work', '表情包治理'),
  )
  const 执行 = 参数.includes('--执行')
  const 跑向量 = !参数.includes('--不跑回填')
  const 批大小 = Math.max(1, Math.trunc(Number(取参数值(参数, '--批') || '50')))

  const 隔离坏图 = 参数.includes('--隔离坏图')
  const 隔离目录 = path.join(输出目录, '坏图隔离')
  const { 行, 跳过, 重复哈希 } = await 读目录(目录, 隔离坏图, 隔离目录)
  const 有向量前 = 执行 ? await 取现状() : { 总数: 0, 有向量: 0 }
  const 表在 = 执行 ? await 表存在() : false

  if (执行 && !表在) {
    throw new Error('本地库没有「系统表情」表，先跑迁移 064_重建系统表情表.sql')
  }

  process.stdout.write(`目录: ${目录}\n`)
  process.stdout.write(`可灌: ${行.length} 跳过: ${跳过.length} SHA重复组: ${重复哈希.length}\n`)
  if (有向量前.总数 > 0) process.stdout.write(`灌前: 总 ${有向量前.总数} 有向量 ${有向量前.有向量}\n`)

  if (!执行) {
    process.stdout.write('预演模式，未写库。加 --执行 才会写入，并默认接着跑回填表情向量\n')
  } else {
    let 已写 = 0
    for (let 起 = 0; 起 < 行.length; 起 += 批大小) {
      const 批 = 行.slice(起, 起 + 批大小)
      已写 += await 写入批(批)
      if ((起 + 批大小) % 500 === 0 || 起 + 批大小 >= 行.length) {
        process.stdout.write(`写入进度 ${Math.min(起 + 批大小, 行.length)}/${行.length}\n`)
      }
    }
    process.stdout.write(`元数据写入完成: ${已写}\n`)
    let 回填码 = 0
    if (跑向量) {
      回填码 = await 跑回填()
      process.stdout.write(`回填表情向量 退出码: ${回填码}\n`)
      if (回填码 !== 0) process.exitCode = 回填码
    }
    const 有向量后 = await 取现状()
    process.stdout.write(`灌后: 总 ${有向量后.总数} 有向量 ${有向量后.有向量}\n`)
    fs.mkdirSync(输出目录, { recursive: true })
    fs.writeFileSync(
      path.join(输出目录, '灌库结果.json'),
      `${JSON.stringify({
        时间: new Date().toISOString(), 目录, 可灌: 行.length, 跳过, 重复哈希,
        灌前: 有向量前, 灌后: 有向量后, 回填退出码: 跑向量 ? 回填码 : null,
      }, null, 2)}\n`,
      'utf8',
    )
  }

  for (const 项 of 跳过.slice(0, 10)) process.stdout.write(`跳过 ${项.文件}: ${项.原因}\n`)
  process.stdout.write('未执行的下一步命令:\n')
  process.stdout.write('npx ts-node -r tsconfig-paths/register scripts/灌系统表情库.ts --执行\n')
}

主流程()
  .catch((错误) => {
    process.stderr.write(`执行失败: ${String(错误).slice(0, 400)}\n`)
    process.exitCode = 1
  })
  .finally(async () => {
    await (数据库 as unknown as { end?: () => Promise<void> }).end?.()
  })
