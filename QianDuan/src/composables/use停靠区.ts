import { computed, type Ref } from 'vue'

export type 面板档 = 'wu' | 'yi' | 'er'

export function 计算面板高(自然高: number, 档: 面板档, 键盘高: number): number {
  if (档 === 'wu') return 0
  return Math.max(0, Math.max(0, 自然高) - Math.max(0, 键盘高))
}

export function 面板档提升(emoji: boolean, gengDuo: boolean): 面板档 {
  if (emoji) return 'yi'
  if (gengDuo) return 'er'
  return 'wu'
}
