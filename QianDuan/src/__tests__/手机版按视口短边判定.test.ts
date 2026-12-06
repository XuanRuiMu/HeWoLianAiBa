import { describe, expect, it } from 'vitest'
import { 判定手机版 } from '@/composables/use手机版'

// 需求2/5：手机版按「当前视口短边 + 粗指针」判定，不看 screen。
// Playwright、分屏与折叠屏下 window.screen 常是整块面板尺寸，用它会把 390 宽的手机页
// 判成桌面，工具栏退回五槽布局、输入框被挤窄。
describe('手机版判定按视口短边', () => {
  it('竖屏与横屏手机算手机版', () => {
    expect(判定手机版(390, 844, true)).toBe(true)
    expect(判定手机版(844, 390, true)).toBe(true)
  })

  it('iPad 与桌面不算手机版', () => {
    expect(判定手机版(768, 1024, true)).toBe(false)
    expect(判定手机版(1920, 1080, false)).toBe(false)
    expect(判定手机版(390, 844, false)).toBe(false)
  })

  it('边界：短边恰为 500 算手机版，501 不算', () => {
    expect(判定手机版(500, 900, true)).toBe(true)
    expect(判定手机版(501, 900, true)).toBe(false)
  })

  it('零尺寸不判为手机版', () => {
    expect(判定手机版(0, 0, true)).toBe(false)
  })
})
