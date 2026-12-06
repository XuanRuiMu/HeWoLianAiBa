export const 图片根目录名 = '图片'

export const 军师头像真源目录 = '军师头像'

export const 军师头像文件名 = '军师玄锐暮头像.png'

export interface 图片目录映射项 {
  真源目录: string
  产物目录: string
}

export const 目录映射: readonly 图片目录映射项[] = [
  { 真源目录: 军师头像真源目录, 产物目录: '图片/军师头像' },
  { 真源目录: '背景', 产物目录: '背景' },
  { 真源目录: '过渡', 产物目录: '过渡' },
  { 真源目录: '表情小图', 产物目录: 'wechat-emojis' },
  { 真源目录: '应用图标', 产物目录: '' },
]

export const 军师头像路径 = `${图片根目录名}/${军师头像真源目录}/${军师头像文件名}`

export const 应用图标目录 = `${图片根目录名}/应用图标`

export const 根级图标: Readonly<Record<string, string>> = {
  '/favicon.svg': `${应用图标目录}/favicon.svg`,
  '/icons.svg': `${应用图标目录}/icons.svg`,
  '/pwa-192x192.png': `${应用图标目录}/pwa-192x192.png`,
  '/pwa-512x512.png': `${应用图标目录}/pwa-512x512.png`,
}

export const 生成图标规格: readonly { 文件名: string; 边长: number }[] = [
  { 文件名: 'pwa-192x192.png', 边长: 192 },
  { 文件名: 'pwa-512x512.png', 边长: 512 },
]

export const 应用图标渐变: readonly [string, string] = ['#FF6B9D', '#FF8E53']

export const 图片服务前缀: readonly (readonly [string, string])[] = 目录映射
  .filter((项) => 项.产物目录 !== '')
  .map((项) => [`/${项.产物目录}/`, `${图片根目录名}/${项.真源目录}`] as const)

export const 必需真源条目: readonly string[] = [
  军师头像路径,
  `${图片根目录名}/背景/夜空星河.jpg`,
  `${图片根目录名}/过渡/笔刷.mp4`,
  `${图片根目录名}/表情小图/face/微笑.png`,
  ...Object.values(根级图标),
]

export const 军师头像优化规格 = {
  边长: 256,
  初始质量: 78,
  最低质量: 40,
  质量步长: 6,
  目标字节: 80 * 1024,
}

export function 取产物目录(真源目录: string): string {
  const 项 = 目录映射.find((条目) => 条目.真源目录 === 真源目录)
  if (!项) throw new Error(`未登记的图片真源目录：${真源目录}`)
  return 项.产物目录
}
