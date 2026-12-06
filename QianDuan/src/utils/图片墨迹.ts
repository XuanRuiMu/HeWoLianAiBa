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

const 透明阈值 = 16
const 缓存上限 = 128

const 墨迹边界缓存 = new Map<string, 墨迹边界>()

function 有效数值(值: number): boolean {
  return Number.isFinite(值) && 值 >= 0
}

export function 清空墨迹边界缓存(): void {
  墨迹边界缓存.clear()
}

export function 读取墨迹边界(
  图: HTMLImageElement,
  上下文: CanvasRenderingContext2D,
): 墨迹边界 | null {
  const 地址 = 图.currentSrc || 图.src
  const 缓存 = 墨迹边界缓存.get(地址)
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
  if (墨迹边界缓存.size >= 缓存上限) {
    const 最旧 = 墨迹边界缓存.keys().next().value
    if (最旧 !== undefined) 墨迹边界缓存.delete(最旧)
  }
  墨迹边界缓存.set(地址, 边界)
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
