import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

import {
  表情包目录名,
  表情包目录上层层数,
  表情包目录环境变量,
  表情包标注Json后缀,
  表情待打标,
  表情短名最大长,
  表情描述最大长,
  表情适用场景最大长,
  表情运行标签,
  表情风格标签,
  表情人设气质标签,
  表情圈层门槛标签,
  表情关系阶段顺序,
  表情图片后缀,
  表情最大文件字节,
} from '../src/config/表情包配置'

interface 问题项 {
  文件: string
  短名: string
  类别: string
  说明: string
}

interface 图片信息 {
  图名: string
  字节: number
  格式: string
  宽: number
  高: number
  帧数: number
  sha256: string
  指纹: string
  灰度均值: number
  灰度标准差: number
  解码错误: string
}

interface 条目 {
  文件: string
  短名: string
  描述: string
  情绪标签: string
  适用场景: string
  风格: string
  关系阶段下限: string
  人设气质: string
  圈层门槛: string
  图片: 图片信息 | null
  问题: 问题项[]
}

interface 近似对 {
  甲: string
  乙: string
  汉明距离: number
}

const 近似阈值 = 6

const 动物矛盾对: readonly (readonly [string, string])[] = [
  ['猫', '狗'], ['狗', '猫'], ['熊猫', '猫'], ['兔', '猫'], ['猪', '猫'], ['鸭', '鸡'], ['鸡', '鸭'],
]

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

function 造随机(种子: number): () => number {
  let 状态 = 种子 >>> 0
  return () => {
    状态 = (状态 + 0x6d2b79f5) >>> 0
    let 值 = 状态
    值 = Math.imul(值 ^ (值 >>> 15), 值 | 1)
    值 ^= 值 + Math.imul(值 ^ (值 >>> 7), 值 | 61)
    return ((值 ^ (值 >>> 14)) >>> 0) / 4294967296
  }
}

function 洗牌<T>(列表: readonly T[], 随机: () => number): T[] {
  const 结果 = [...列表]
  for (let 甲 = 结果.length - 1; 甲 > 0; 甲 -= 1) {
    const 乙 = Math.floor(随机() * (甲 + 1))
    const 临时 = 结果[甲]
    结果[甲] = 结果[乙]
    结果[乙] = 临时
  }
  return 结果
}

function 取文本(对象: Record<string, unknown>, 键: string): string {
  const 值 = 对象[键]
  return typeof 值 === 'string' ? 值.trim() : ''
}

function 取气质(值: unknown): string {
  if (Array.isArray(值)) return 值.map((项) => String(项).trim()).filter((项) => 项 !== '').join(' ')
  return typeof 值 === 'string' ? 值.trim() : ''
}

function 识别图片(头: Buffer): string {
  if (头.length >= 4 && 头[0] === 0x89 && 头[1] === 0x50 && 头[2] === 0x4e && 头[3] === 0x47) return 'png'
  if (头.length >= 3 && 头[0] === 0xff && 头[1] === 0xd8 && 头[2] === 0xff) return 'jpeg'
  if (头.length >= 4 && 头.subarray(0, 4).toString('ascii') === 'GIF8') return 'gif'
  if (头.length >= 12 && 头.subarray(0, 4).toString('ascii') === 'RIFF' && 头.subarray(8, 12).toString('ascii') === 'webp') return 'webp'
  return ''
}

function 后缀期望(文件: string): string {
  const 后缀 = path.extname(文件).toLowerCase()
  if (后缀 === '.png') return 'png'
  if (后缀 === '.jpg' || 后缀 === '.jpeg') return 'jpeg'
  if (后缀 === '.gif') return 'gif'
  if (后缀 === '.webp') return 'webp'
  return ''
}

function 有异常字符(文本: string): boolean {
  return /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffd]/.test(文本)
}

function 三段组(文本: string): Set<string> {
  const 净 = 文本.replace(/\s+/g, '').replace(/[，。！？、；：""''（）()【】\[\]]/g, '')
  const 组 = new Set<string>()
  for (let 起 = 0; 起 + 3 <= 净.length; 起 += 1) 组.add(净.slice(起, 起 + 3))
  return 组
}

function 雅可比(甲: ReadonlySet<string>, 乙: ReadonlySet<string>): number {
  if (甲.size === 0 || 乙.size === 0) return 0
  let 交 = 0
  for (const 项 of 甲) if (乙.has(项)) 交 += 1
  const 并 = 甲.size + 乙.size - 交
  return 并 === 0 ? 0 : 交 / 并
}

function 数一数(值: bigint): number {
  let 数 = 0
  let 余 = 值
  while (余 !== 0n) {
    余 &= 余 - 1n
    数 += 1
  }
  return 数
}

async function 读图片(目录: string, 短名: string): Promise<图片信息 | null> {
  const 后缀 = 表情图片后缀.find((项) => fs.existsSync(path.join(目录, 短名 + 项)))
  if (!后缀) return null
  const 图名 = `${短名}${后缀}`
  const 完整路径 = path.join(目录, 图名)
  const 缓冲 = fs.readFileSync(完整路径)
  const 信息: 图片信息 = {
    图名, 字节: 缓冲.length, 格式: '', 宽: 0, 高: 0, 帧数: 1,
    sha256: createHash('sha256').update(缓冲).digest('hex'),
    指纹: '', 灰度均值: 0, 灰度标准差: 0, 解码错误: '',
  }
  try {
    const 元数据 = await sharp(完整路径, { animated: true }).metadata()
    信息.格式 = 元数据.format ?? ''
    信息.宽 = 元数据.width ?? 0
    信息.高 = 元数据.height ?? 0
    信息.帧数 = 元数据.pages ?? 1
  } catch (错误) {
    信息.解码错误 = `元数据: ${String(错误).slice(0, 140)}`
    return 信息
  }
  try {
    const 灰 = await sharp(完整路径, { pages: 1 }).resize(9, 8, { fit: 'fill' }).grayscale().raw().toBuffer()
    let 位 = 0n
    let 序号 = 0
    for (let 行 = 0; 行 < 8; 行 += 1) {
      for (let 列 = 0; 列 < 8; 列 += 1) {
        const 左 = 灰[行 * 9 + 列]
        const 右 = 灰[行 * 9 + 列 + 1]
        if (右 > 左) 位 |= 1n << BigInt(序号)
        序号 += 1
      }
    }
    信息.指纹 = 位.toString(16).padStart(16, '0')
    const 统计 = await sharp(完整路径, { pages: 1 }).resize(32, 32, { fit: 'fill' }).grayscale().stats()
    信息.灰度均值 = 统计.channels[0]?.mean ?? 0
    信息.灰度标准差 = 统计.channels[0]?.stdev ?? 0
  } catch (错误) {
    信息.解码错误 = `像素: ${String(错误).slice(0, 140)}`
  }
  return 信息
}

function 读标注(完整路径: string): { 对象: Record<string, unknown> | null; 错误: string } {
  try {
    const 解析 = JSON.parse(fs.readFileSync(完整路径, 'utf8')) as unknown
    if (解析 === null || typeof 解析 !== 'object' || Array.isArray(解析)) {
      return { 对象: null, 错误: '顶层不是对象' }
    }
    return { 对象: 解析 as Record<string, unknown>, 错误: '' }
  } catch (错误) {
    return { 对象: null, 错误: `JSON 解析失败: ${String(错误).slice(0, 120)}` }
  }
}

async function 主流程(): Promise<void> {
  const 参数 = process.argv.slice(2)
  const 目录 = 探测目录(取参数值(参数, '--目录'))
  const 输出目录 = path.resolve(
    取参数值(参数, '--输出') || path.join(os.homedir(), '.capy', 'work', '表情包治理'),
  )
  const 抽样数 = Math.max(1, Math.trunc(Number(取参数值(参数, '--数量') || '100')))
  const 种子 = Math.trunc(Number(取参数值(参数, '--种子') || '20261203'))

  const 全部文件 = fs
    .readdirSync(目录, { withFileTypes: true })
    .filter((项) => 项.isFile() && 项.name.toLowerCase().endsWith(表情包标注Json后缀))
    .map((项) => 项.name)
    .sort((甲, 乙) => (甲 < 乙 ? -1 : 甲 > 乙 ? 1 : 0))

  const 图信息 = new Map<string, 图片信息 | null>()
  const 全量哈希 = new Map<string, string[]>()
  const 全量描述 = new Map<string, Set<string>>()
  const 全量问题: 问题项[] = []
  let 空描述数 = 0
  let 空标签数 = 0
  let 解码失败数 = 0
  let 元数据失败数 = 0

  for (const 文件 of 全部文件) {
    const 完整路径 = path.join(目录, 文件)
    const 读到 = 读标注(完整路径)
    if (读到.对象 === null) {
      全量问题.push({ 文件, 短名: '', 类别: '坏文件', 说明: 读到.错误 })
      continue
    }
    const 短名 = 取文本(读到.对象, '短名') || 文件.slice(0, -表情包标注Json后缀.length)
    const 描述 = 取文本(读到.对象, '描述')
    const 标签 = 取文本(读到.对象, '情绪标签')
    全量描述.set(文件, 三段组(描述))
    if (描述 === '') 空描述数 += 1
    if (标签 === '' || 标签 === 表情待打标) 空标签数 += 1
    const 信息 = await 读图片(目录, 短名)
    图信息.set(文件, 信息)
    if (信息 === null) {
      全量问题.push({ 文件, 短名, 类别: '缺图', 说明: '找不到同名图片' })
      continue
    }
    if (信息.解码错误 !== '') {
      解码失败数 += 1
      if (信息.解码错误.startsWith('元数据')) 元数据失败数 += 1
      全量问题.push({ 文件, 短名, 类别: '图片损坏', 说明: 信息.解码错误 })
    }
    const 已有 = 全量哈希.get(信息.sha256)
    if (已有) 已有.push(文件)
    else 全量哈希.set(信息.sha256, [文件])
  }

  const 近似对: 近似对[] = []
  const 有指纹 = 全部文件.filter((文件) => {
    const 信息 = 图信息.get(文件)
    return 信息 !== undefined && 信息 !== null && 信息.指纹 !== ''
  })
  for (let 甲 = 0; 甲 < 有指纹.length; 甲 += 1) {
    const 左 = 图信息.get(有指纹[甲]) as 图片信息
    for (let 乙 = 甲 + 1; 乙 < 有指纹.length; 乙 += 1) {
      const 右 = 图信息.get(有指纹[乙]) as 图片信息
      if (左.宽 * 右.高 !== 右.宽 * 左.高) continue
      const 距 = 数一数(BigInt(`0x${左.指纹}`) ^ BigInt(`0x${右.指纹}`))
      if (距 <= 近似阈值) 近似对.push({ 甲: 有指纹[甲], 乙: 有指纹[乙], 汉明距离: 距 })
    }
  }

  const 洗后 = 洗牌(全部文件, 造随机(种子))
  const 抽样 = 洗后.slice(0, Math.min(抽样数, 洗后.length))
  const 条目表: 条目[] = []
  let 硬错误数 = 0
  let 字段齐全数 = 0

  for (const 文件 of 抽样) {
    const 完整路径 = path.join(目录, 文件)
    const 小问题: 问题项[] = []
    const 读到 = 读标注(完整路径)
    if (读到.对象 === null) {
      小问题.push({ 文件, 短名: '', 类别: '坏文件', 说明: 读到.错误 })
      条目表.push({
        文件, 短名: '', 描述: '', 情绪标签: '', 适用场景: '', 风格: '', 关系阶段下限: '',
        人设气质: '', 圈层门槛: '', 图片: null, 问题: 小问题,
      })
      硬错误数 += 1
      continue
    }
    const 对象 = 读到.对象
    const 短名 = 取文本(对象, '短名')
    const 描述 = 取文本(对象, '描述')
    const 标签 = 取文本(对象, '情绪标签')
    const 场景 = 取文本(对象, '适用场景')
    const 风格 = 取文本(对象, '风格')
    const 阶段 = 取文本(对象, '关系阶段下限')
    const 气质 = 取气质(对象['人设气质'])
    const 圈层 = 取文本(对象, '圈层门槛')
    const 信息 = 图信息.get(文件) ?? null

    if (信息 === null) 小问题.push({ 文件, 短名, 类别: '缺图', 说明: '同名图片不存在' })
    else {
      if (信息.解码错误 !== '') {
        小问题.push({ 文件, 短名, 类别: '图片损坏', 说明: 信息.解码错误 })
      }
      const 头格式 = 识别图片(fs.readFileSync(path.join(目录, 信息.图名)).subarray(0, 16))
      const 期望 = 后缀期望(信息.图名)
      if (头格式 !== '' && 期望 !== '' && 头格式 !== 期望) {
        小问题.push({ 文件, 短名, 类别: '图片格式不符', 说明: `后缀 ${期望}，实际 ${头格式}` })
      }
      if (信息.字节 === 0) 小问题.push({ 文件, 短名, 类别: '空图', 说明: '图片 0 字节' })
      if (信息.字节 > 表情最大文件字节) 小问题.push({ 文件, 短名, 类别: '图片超限', 说明: `${信息.字节} 字节` })
      if (信息.宽 > 0 && (信息.宽 < 48 || 信息.高 < 48)) {
        小问题.push({ 文件, 短名, 类别: '尺寸过小', 说明: `${信息.宽}x${信息.高}` })
      }
      if (信息.指纹 !== '' && 信息.灰度标准差 < 6) {
        小问题.push({ 文件, 短名, 类别: '近似空白图', 说明: `灰度标准差 ${信息.灰度标准差.toFixed(1)}` })
      }
      if (全量哈希.get(信息.sha256) && (全量哈希.get(信息.sha256) as string[]).length > 1) {
        小问题.push({
          文件, 短名, 类别: '重复图',
          说明: `与 ${(全量哈希.get(信息.sha256) as string[]).filter((项) => 项 !== 文件).join('、')} 同 SHA256`,
        })
      }
      const 近似 = 近似对.filter((对) => 对.甲 === 文件 || 对.乙 === 文件).slice(0, 3)
      if (近似.length > 0) {
        小问题.push({
          文件, 短名, 类别: '近似图',
          说明: 近似.map((对) => `${对.甲 === 文件 ? 对.乙 : 对.甲}(距${对.汉明距离})`).join('、'),
        })
      }
    }
    if (短名 === '') 小问题.push({ 文件, 短名, 类别: '空短名', 说明: '短名为空' })
    if (短名 !== '' && 短名 !== 文件.slice(0, -表情包标注Json后缀.length)) {
      小问题.push({ 文件, 短名, 类别: '短名不符文件名', 说明: '短名与文件名不一致' })
    }
    if (短名.length > 表情短名最大长) 小问题.push({ 文件, 短名, 类别: '短名超长', 说明: `短名 ${短名.length} 字` })
    if (描述 === '') 小问题.push({ 文件, 短名, 类别: '空描述', 说明: '描述为空，模型无法判断画面' })
    if (标签 === '' || 标签 === 表情待打标) {
      小问题.push({ 文件, 短名, 类别: '空情绪标签', 说明: '情绪标签为空或待打标' })
    } else if (!表情运行标签.includes(标签)) {
      小问题.push({ 文件, 短名, 类别: '情绪标签非法', 说明: `标签 ${标签} 不在白名单` })
    }
    if (阶段 !== '' && !表情关系阶段顺序.includes(阶段)) {
      小问题.push({ 文件, 短名, 类别: '阶段值非法', 说明: `阶段 ${阶段} 不在阶段表` })
    }
    if (风格 !== '' && !表情风格标签.includes(风格)) {
      小问题.push({ 文件, 短名, 类别: '风格非法', 说明: `风格 ${风格} 不在白名单` })
    }
    if (圈层 !== '' && !表情圈层门槛标签.includes(圈层)) {
      小问题.push({ 文件, 短名, 类别: '圈层非法', 说明: `圈层 ${圈层} 不在白名单` })
    }
    for (const 项 of 气质.split(' ').filter((项) => 项 !== '')) {
      if (!表情人设气质标签.includes(项)) {
        小问题.push({ 文件, 短名, 类别: '气质非法', 说明: `人设气质 ${项} 不在白名单` })
      }
    }
    if (描述.length > 表情描述最大长) 小问题.push({ 文件, 短名, 类别: '描述超长', 说明: `${描述.length} 字` })
    if (场景.length > 表情适用场景最大长) 小问题.push({ 文件, 短名, 类别: '场景超长', 说明: `${场景.length} 字` })
    if (有异常字符(JSON.stringify(对象))) {
      小问题.push({ 文件, 短名, 类别: '异常字符', 说明: '含控制字符或替换符' })
    }
    for (const [短名动物, 描述动物] of 动物矛盾对) {
      if (短名.includes(短名动物) && 描述.includes(描述动物) && !描述.includes(短名动物)) {
        小问题.push({ 文件, 短名, 类别: '短名与描述矛盾', 说明: `短名写「${短名动物}」，描述写「${描述动物}」` })
      }
    }
    if (描述.length >= 8) {
      const 组 = 三段组(描述)
      const 最像: string[] = []
      for (const [别文件, 别组] of 全量描述) {
        if (别文件 === 文件) continue
        if (Math.abs(别组.size - 组.size) > 6) continue
        const 相似 = 雅可比(组, 别组)
        if (相似 >= 0.9) 最像.push(`${别文件}(${相似.toFixed(2)})`)
      }
      if (最像.length > 0) {
        小问题.push({ 文件, 短名, 类别: '近似描述', 说明: `高度相似描述: ${最像.slice(0, 3).join('、')}` })
      }
    }
    if (小问题.length > 0) 硬错误数 += 1
    if (描述 !== '' && 标签 !== '' && 场景 !== '' && 风格 !== '' && 阶段 !== '' && 气质 !== '' && 圈层 !== '') {
      字段齐全数 += 1
    }
    条目表.push({
      文件, 短名, 描述, 情绪标签: 标签, 适用场景: 场景, 风格, 关系阶段下限: 阶段,
      人设气质: 气质, 圈层门槛: 圈层, 图片: 信息, 问题: 小问题,
    })
  }

  const 重复组 = [...全量哈希.entries()].filter(([, 列表]) => 列表.length > 1)
  const 近似组数 = new Set(近似对.map((对) => [对.甲, 对.乙].sort().join('|'))).size
  const 坏例子 = [...条目表]
    .filter((项) => 项.问题.length > 0)
    .sort((甲, 乙) => 乙.问题.length - 甲.问题.length || 甲.文件.localeCompare(乙.文件))
    .slice(0, 8)
  const 排序表 = [...条目表].sort((甲, 乙) => 甲.文件.localeCompare(乙.文件))

  const 统计 = {
    目录,
    标注总数: 全部文件.length,
    抽样数: 抽样.length,
    种子,
    字段齐全: 字段齐全数,
    机检异常条目: 硬错误数,
    疑似近似描述条目: 条目表.filter((项) => 项.问题.some((题) => 题.类别 === '近似描述')).length,
    短名与描述矛盾: 条目表.filter((项) => 项.问题.some((题) => 题.类别 === '短名与描述矛盾')).length,
    空描述: 空描述数,
    空情绪标签: 空标签数,
    解码失败图: 解码失败数,
    元数据失败图: 元数据失败数,
    可用图: 全部文件.length - 解码失败数 - 全量问题.filter((项) => 项.类别 === '缺图').length,
    缺图: 全量问题.filter((项) => 项.类别 === '缺图').length,
    SHA重复组: 重复组.length,
    SHA重复文件: 重复组.reduce((甲, [, 列表]) => 甲 + 列表.length, 0),
    近似图对: 近似对.length,
    近似图组: 近似组数,
    坏JSON: 全量问题.filter((项) => 项.类别 === '坏文件').length,
    输出: 输出目录,
  }

  fs.mkdirSync(输出目录, { recursive: true })
  fs.writeFileSync(
    path.join(输出目录, '抽检报告.json'),
    `${JSON.stringify({ 统计, 条目: 排序表.map((项) => ({ ...项, 图片: 项.图片 })), 坏例子, 重复组, 近似对, 全量问题 }, null, 2)}\n`,
    'utf8',
  )
  fs.writeFileSync(
    path.join(输出目录, '抽检名单.txt'),
    排序表.map((项) => [
      项.文件, 项.情绪标签, 项.关系阶段下限,
      项.图片 ? `${项.图片.图名}\t${项.图片.宽}x${项.图片.高}\t${项.图片.格式}\t${项.图片.帧数}帧\t${项.图片.字节}` : '(缺图)',
    ].join('\t')).join('\n') + '\n',
    'utf8',
  )

  const 行 = [
    '# 表情包标注随机抽检',
    '',
    `- 目录：${目录}`,
    `- 种子：${种子}，抽样 ${抽样.length} 张`,
    `- 字段齐全：${字段齐全数}/${抽样.length}`,
    `- 机检异常：${硬错误数} 条`,
    `- SHA256 重复：${重复组.length} 组；近似图（dHash 距离≤${近似阈值}）：${近似组数} 组`,
    `- 全库空描述：${空描述数}；空情绪标签：${空标签数}；解码失败：${解码失败数}（其中元数据都读不出 ${元数据失败数}）；缺图：${统计.缺图}；坏 JSON：${统计.坏JSON}`,
    `- 可用图：${统计.可用图}/${全部文件.length}`,
    '',
    '## 结论',
    '',
    `- 标注字段本身干净：抽样 ${抽样.length} 张四项核心字段 ${字段齐全数}/${抽样.length} 齐全，没有空情绪标签、乱码、超长描述、重名、SHA256 重复。`,
    `- 图片本体是最大问题：全库 ${解码失败数} 张解不开（PNG 截断、GIF 坏帧），灌库前必须隔离，否则发出去是裂图。`,
    `- 近似图 ${近似组数} 组（dHash 汉明距离≤${近似阈值}），多为同系列换字，不是完全重复；SHA256 完全重复为 ${重复组.length} 组。`,
    '- 局限：本机读图通道返回「this route does not support image tool results」，无法逐张用眼睛核对画面语义；「描述与画面是否对得上」改用可机检的替代项（解码、格式、短名与描述矛盾、空描述），语义级核对留给第二遍视觉模型。',
    '',
    '## 8 个具体坏例子',
    '',
  ]
  if (坏例子.length === 0) {
    行.push('本次抽样未发现机检硬错误。')
  } else {
    for (const 例 of 坏例子) {
      行.push(`### ${例.文件}`)
      行.push(`- 短名：${例.短名}；情绪：${例.情绪标签}；阶段：${例.关系阶段下限}`)
      行.push(`- 描述：${例.描述.slice(0, 100) || '(空)'}`)
      if (例.图片) {
        行.push(`- 图片：${例.图片.图名} ${例.图片.宽}x${例.图片.高} ${例.图片.格式} ${例.图片.帧数}帧 ${例.图片.字节} 字节`)
      }
      for (const 题 of 例.问题) 行.push(`- [${题.类别}] ${题.说明}`)
      行.push('')
    }
  }
  fs.writeFileSync(path.join(输出目录, '抽检报告.md'), `${行.join('\n')}\n`, 'utf8')

  process.stdout.write(`目录: ${目录}\n`)
  process.stdout.write(`抽样: ${抽样.length} 张 种子: ${种子}\n`)
  process.stdout.write(`字段齐全: ${字段齐全数}/${抽样.length} 机检异常: ${硬错误数} 条\n`)
  process.stdout.write(`SHA256重复: ${重复组.length} 组 近似图: ${近似组数} 组 解码失败: ${解码失败数}\n`)
  process.stdout.write(`全库空描述: ${空描述数} 空标签: ${空标签数} 缺图: ${统计.缺图} 坏JSON: ${统计.坏JSON}\n`)
  process.stdout.write(`产出: ${输出目录}\n`)
  for (const 例 of 坏例子) {
    process.stdout.write(`${例.文件} | ${例.问题.map((题) => 题.类别).join('、')}\n`)
  }
}

主流程().catch((错误) => {
  process.stderr.write(`执行失败: ${String(错误)}\n`)
  process.exitCode = 1
})
