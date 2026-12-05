import fs from 'node:fs'
import path from 'node:path'

export const 母本默认相对路径 = path.join('..', '..', '燃烧之陨公共文件', '模型')
export const 母本路由组文件名 = '路由组.json'
export const 母本生产池键名 = '生产竞速池'
export const 母本成员键名 = '成员'
export const 母本路径变量名 = 'GONG_GONG_MO_XING_MU_LU'

const HouDuan根目录 = path.resolve(__dirname, '..', '..')

const 停用取值 = ['off', 'false', '0', '停用', '关闭']

export interface 母本读取结果 {
  是否可用: boolean
  路径: string
  成员: string[]
  原因: string
}

function 读取路径配置(): string {
  return (process.env[母本路径变量名] || '').trim()
}

export function 母本是否停用(): boolean {
  return 停用取值.includes(读取路径配置().toLowerCase())
}

export function 解析母本目录(): string {
  const 配置值 = 读取路径配置()
  const 路径 = 配置值 === '' || 母本是否停用() ? 母本默认相对路径 : 配置值
  return path.isAbsolute(路径) ? path.normalize(路径) : path.resolve(HouDuan根目录, 路径)
}

export function 解析母本路由组路径(): string {
  return path.join(解析母本目录(), 母本路由组文件名)
}

export function 成员是否可解析(成员: string): boolean {
  return /^[^\s,|]+\/[^\s,|]+$/.test(成员)
}

export function 读取生产竞速池成员(): 母本读取结果 {
  const 路由组路径 = 解析母本路由组路径()
  if (母本是否停用()) {
    return { 是否可用: false, 路径: 路由组路径, 成员: [], 原因: `${母本路径变量名}=${读取路径配置()} 已停用公共母本` }
  }
  try {
    const 数据 = JSON.parse(fs.readFileSync(路由组路径, 'utf8')) as Record<string, unknown>
    const 池 = 数据[母本生产池键名]
    const 原始成员 = 池 && typeof 池 === 'object' ? (池 as Record<string, unknown>)[母本成员键名] : undefined
    if (!Array.isArray(原始成员)) {
      return { 是否可用: false, 路径: 路由组路径, 成员: [], 原因: `缺少 ${母本生产池键名}.${母本成员键名} 数组` }
    }
    const 成员 = 原始成员
      .filter((项): 项 is string => typeof 项 === 'string')
      .map((项) => 项.trim())
      .filter((项) => 项 !== '')
    if (成员.length === 0) {
      return { 是否可用: false, 路径: 路由组路径, 成员: [], 原因: `${母本生产池键名}.${母本成员键名} 为空` }
    }
    const 非法 = 成员.filter((项) => !成员是否可解析(项))
    if (非法.length > 0) {
      return { 是否可用: false, 路径: 路由组路径, 成员: [], 原因: `成员格式不可解析：${非法.join('、')}` }
    }
    return { 是否可用: true, 路径: 路由组路径, 成员, 原因: '' }
  } catch (错) {
    return {
      是否可用: false,
      路径: 路由组路径,
      成员: [],
      原因: 错 instanceof Error ? 错.message : String(错),
    }
  }
}
