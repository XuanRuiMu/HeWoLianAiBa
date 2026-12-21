export const 免全局过渡元键 = 'buBoQuanJuGuoDu'

export function 免全局过渡(元: unknown): boolean {
  if (!元 || typeof 元 !== 'object') return false
  return (元 as Record<string, unknown>)[免全局过渡元键] === true
}

export interface 路由过渡判据 {
  元: unknown
  同路径: boolean
  有令牌: boolean
}

export function 需要全局过渡(判据: 路由过渡判据): boolean {
  if (!判据.有令牌 || 判据.同路径) return false
  return !免全局过渡(判据.元)
}
