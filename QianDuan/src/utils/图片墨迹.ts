import { baoCunShuJu, duQuShuJu } from '@/utils/本地存储'

export interface 墨迹边界 {
  上: number
  下: number
  左: number
  右: number
}

export interface 墨迹裁边度量 {
  原图宽: number
  原图高: number
  边界: 墨迹边界
  最大边长: number
  最小留白: number
  最大留白比: number
}

export interface 墨迹裁边结果 {
  显示宽: number
  显示高: number
  裁左: number
  裁上: number
  块宽: number
  块高: number
}

export interface 媒体比例 {
  宽: number
  高: number
  墨迹宽比: number
  墨迹高比: number
}

export const 图片裁边规格 = {
  最大边长: 120,
  最小留白: 6,
  最大留白比: 0.3,
} as const

export const 缺省占位比 = {
  表情包: 1,
  图片: 4 / 3,
} as const

const 透明阈值 = 16
const 墨迹缓存上限 = 128
const 比例台账上限 = 240
const 比例存储键 = 'tuPianBiLi'
const 动图前缀 = 'GIF8'
const 动图探测字节 = 8
const 媒体哈希格式 = /\/媒体\/([0-9a-f]{64})/i
const 地址后缀格式 = /[?#]/

const 墨迹边界缓存 = new Map<string, 墨迹边界>()
const 动图判定缓存 = new Map<string, boolean>()
const 比例台账 = 装载比例台账()

function 装载比例台账(): Map<string, 媒体比例> {
  const 台账 = new Map<string, 媒体比例>()
  const 原始 = duQuShuJu<Record<string, 比例快照项>>(比例存储键, null)
  if (!原始) return 台账
  for (const [键, 项] of Object.entries(原始)) {
    if (!项 || typeof 项 !== 'object') continue
    const 比例 = 归一比例(项.宽, 项.高, 项.墨迹宽比, 项.墨迹高比)
    if (比例) 台账.set(键, 比例)
  }
  return 台账
}

interface 比例快照项 {
  宽?: number
  高?: number
  墨迹宽比?: number
  墨迹高比?: number
}

function 归一比例(宽: unknown, 高: unknown, 墨迹宽比: unknown, 墨迹高比: unknown): 媒体比例 | null {
  if (!有效正数(宽) || !有效正数(高)) return null
  const 宽比 = 有效正数(墨迹宽比) && 墨迹宽比 <= 1 ? 墨迹宽比 : 1
  const 高比 = 有效正数(墨迹高比) && 墨迹高比 <= 1 ? 墨迹高比 : 1
  return { 宽, 高, 墨迹宽比: 宽比, 墨迹高比: 高比 }
}

function 有效数值(值: number): boolean {
  return Number.isFinite(值) && 值 >= 0
}

function 有效正数(值: unknown): 值 is number {
  return typeof 值 === 'number' && Number.isFinite(值) && 值 > 0
}

function 写比例台账(): void {
  const 快照: Record<string, 比例快照项> = {}
  for (const [键, 比例] of 比例台账) {
    快照[键] = {
      宽: 比例.宽,
      高: 比例.高,
      墨迹宽比: 比例.墨迹宽比,
      墨迹高比: 比例.墨迹高比,
    }
  }
  baoCunShuJu(比例存储键, 快照)
}

export function 取媒体键(地址: string): string {
  if (typeof 地址 !== 'string' || 地址 === '') return ''
  const 哈希 = 媒体哈希格式.exec(地址)
  if (哈希) return 哈希[1].toLowerCase()
  if (地址.startsWith('blob:') || 地址.startsWith('data:')) return ''
  return 地址.split(地址后缀格式)[0]
}

export function 读取媒体比例(地址: string): 媒体比例 | null {
  const 键 = 取媒体键(地址)
  if (键 === '') return null
  return 比例台账.get(键) ?? null
}

export function 记录媒体比例(
  地址: string,
  宽: number,
  高: number,
  墨迹宽比 = 1,
  墨迹高比 = 1,
): void {
  const 键 = 取媒体键(地址)
  const 比例 = 归一比例(宽, 高, 墨迹宽比, 墨迹高比)
  if (键 === '' || !比例) return
  const 旧 = 比例台账.get(键)
  if (
    旧 &&
    旧.宽 === 比例.宽 &&
    旧.高 === 比例.高 &&
    旧.墨迹宽比 === 比例.墨迹宽比 &&
    旧.墨迹高比 === 比例.墨迹高比
  ) {
    return
  }
  比例台账.delete(键)
  比例台账.set(键, 比例)
  while (比例台账.size > 比例台账上限) {
    const 最旧 = 比例台账.keys().next().value
    if (最旧 === undefined) break
    比例台账.delete(最旧)
  }
  写比例台账()
}

export async function 判定动图(地址: string): Promise<boolean> {
  const 缓存键 = 取媒体键(地址) || 地址
  if (缓存键 === '') return false
  const 已判 = 动图判定缓存.get(缓存键)
  if (已判 !== undefined) return 已判
  const 结果 = 地址.split(地址后缀格式)[0].toLowerCase().endsWith('.gif')
    ? true
    : await 探测动图(地址)
  动图判定缓存.set(缓存键, 结果)
  return 结果
}

async function 探测动图(地址: string): Promise<boolean> {
  if (typeof fetch !== 'function') return false
  let 读: ReadableStreamDefaultReader<Uint8Array> | null = null
  try {
    const 响应 = await fetch(地址)
    if (!响应.ok || !响应.body) return false
    读 = 响应.body.getReader()
    const 首块 = await 读.read()
    if (!首块.value) return false
    const 头部 = new TextDecoder().decode(首块.value.subarray(0, 动图探测字节))
    return 头部.startsWith(动图前缀)
  } catch {
    return false
  } finally {
    if (读) {
      try {
        await 读.cancel()
      } catch {
        void 0
      }
    }
  }
}

export function 读取墨迹边界(
  图: HTMLImageElement,
  上下文: CanvasRenderingContext2D,
): 墨迹边界 | null {
  const 键 = 取媒体键(图.currentSrc || 图.src)
  const 缓存 = 键 === '' ? undefined : 墨迹边界缓存.get(键)
  if (缓存) return 缓存
  if (!图.complete || 图.naturalWidth <= 0 || 图.naturalHeight <= 0) return null
  const 画布 = 上下文.canvas
  画布.width = 图.naturalWidth
  画布.height = 图.naturalHeight
  let 像素: Uint8ClampedArray
  try {
    上下文.drawImage(图, 0, 0)
    像素 = 上下文.getImageData(0, 0, 画布.width, 画布.height).data
  } catch {
    return null
  }
  let 上 = 画布.height
  let 下 = 0
  let 左 = 画布.width
  let 右 = 0
  for (let y = 0; y < 画布.height; y++) {
    for (let x = 0; x < 画布.width; x++) {
      if (像素[(y * 画布.width + x) * 4 + 3] < 透明阈值) continue
      上 = Math.min(上, y)
      下 = Math.max(下, y + 1)
      左 = Math.min(左, x)
      右 = Math.max(右, x + 1)
    }
  }
  if (下 <= 上 || 右 <= 左) return null
  const 边界 = { 上, 下, 左, 右 }
  if (键 !== '') {
    if (墨迹边界缓存.size >= 墨迹缓存上限) {
      const 最旧 = 墨迹边界缓存.keys().next().value
      if (最旧 !== undefined) 墨迹边界缓存.delete(最旧)
    }
    墨迹边界缓存.set(键, 边界)
  }
  return 边界
}

function 取裁切(留白: number, 边长: number, 度量: 墨迹裁边度量): number {
  if (!有效数值(留白) || !有效数值(边长) || 边长 <= 0) return 0
  if (留白 < 度量.最小留白) return 0
  if (留白 > 边长 * 度量.最大留白比) return 0
  return 留白
}

export function 计算墨迹裁边(度量: 墨迹裁边度量): 墨迹裁边结果 | null {
  const { 原图宽, 原图高, 边界, 最大边长, 最小留白, 最大留白比 } = 度量
  if (
    ![原图宽, 原图高, 最大边长, 最小留白, 最大留白比].every(有效数值) ||
    原图宽 <= 0 ||
    原图高 <= 0 ||
    最大边长 <= 0
  ) {
    return null
  }
  if (![边界.上, 边界.下, 边界.左, 边界.右].every(有效数值)) return null
  const 左 = Math.max(0, Math.min(边界.左, 原图宽))
  const 右 = Math.max(左, Math.min(边界.右, 原图宽))
  const 上 = Math.max(0, Math.min(边界.上, 原图高))
  const 下 = Math.max(上, Math.min(边界.下, 原图高))
  if (右 <= 左 || 下 <= 上) return null
  const 缩放 = Math.min(1, 最大边长 / 原图宽, 最大边长 / 原图高)
  const 显示宽 = 原图宽 * 缩放
  const 显示高 = 原图高 * 缩放
  const 裁左 = 取裁切(左 * 缩放, 显示宽, 度量)
  const 裁右 = 取裁切((原图宽 - 右) * 缩放, 显示宽, 度量)
  const 裁上 = 取裁切(上 * 缩放, 显示高, 度量)
  const 裁下 = 取裁切((原图高 - 下) * 缩放, 显示高, 度量)
  if (裁左 + 裁右 + 裁上 + 裁下 <= 0) return null
  return {
    显示宽,
    显示高,
    裁左,
    裁上,
    块宽: 显示宽 - 裁左 - 裁右,
    块高: 显示高 - 裁上 - 裁下,
  }
}
