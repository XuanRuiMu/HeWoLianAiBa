import {
  应用图标目录,
  军师头像路径,
  图片根目录名,
  图片服务前缀,
  根级图标,
  取产物目录,
} from './图片资源映射'

export { 应用图标目录, 军师头像路径, 图片根目录名, 图片服务前缀, 根级图标 }

export const 夜空星河背景路径 = `${取产物目录('背景')}/夜空星河.jpg`

export const 笔刷过渡路径 = `${取产物目录('过渡')}/笔刷.mp4`

export const 微信小表情目录 = 取产物目录('表情小图')

export const 军师头像网页格式路径 = 军师头像路径.replace(/\.png$/i, '.webp')

export const 头像路径别名: Readonly<Record<string, string>> = {
  [军师头像网页格式路径]: 军师头像路径,
}

export const 需内容指纹路径: readonly string[] = [军师头像路径]

export interface 图片优化产物 {
  路径: string
  指纹: string
}

declare const __图片内容指纹__: Readonly<Record<string, string>>

declare const __图片优化产物__: Readonly<Record<string, 图片优化产物>>

function 取指纹表(): Readonly<Record<string, string>> {
  return typeof __图片内容指纹__ === 'undefined' ? {} : __图片内容指纹__
}

function 取优化产物表(): Readonly<Record<string, 图片优化产物>> {
  return typeof __图片优化产物__ === 'undefined' ? {} : __图片优化产物__
}

export function 归一图片路径(路径: string): string {
  const 净化 = 路径.trim()
  const 去斜杠 = 净化.startsWith('/') ? 净化.slice(1) : 净化
  return 头像路径别名[去斜杠] ?? 去斜杠
}

export function 取图片URL(路径: string): string {
  const 归一路径 = 归一图片路径(路径)
  const 优化产物 = 取优化产物表()[归一路径]
  if (优化产物) return `${import.meta.env.BASE_URL}${优化产物.路径}?v=${优化产物.指纹}`
  const 地址 = `${import.meta.env.BASE_URL}${归一路径}`
  if (!需内容指纹路径.includes(归一路径)) return 地址
  const 指纹 = 取指纹表()[归一路径]
  return 指纹 ? `${地址}?v=${指纹}` : 地址
}

export function 取微信小表情URL(luJing: string): string {
  return `${import.meta.env.BASE_URL}${微信小表情目录}/${luJing}`
}
