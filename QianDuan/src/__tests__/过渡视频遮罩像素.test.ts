import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const 基准目录 = resolve(__dirname, '过渡基准帧')
const 两色差 = 245

interface 帧统计 {
  宽: number
  高: number
  平均遮罩: number
  透明像素: number
  中位遮罩: number
  主值占比: number
}

const 读帧 = async (名: string): Promise<帧统计> => {
  const 缓冲 = readFileSync(resolve(基准目录, `${名}.png`))
  const { data, info } = await sharp(缓冲).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const 总 = info.width * info.height
  const 罩表 = new Float32Array(总)
  let 和 = 0
  let 透明像素 = 0
  for (let 序 = 0; 序 < 总; 序 += 1) {
    const 位 = 序 * 4
    const 灰 = 0.299 * data[位] + 0.587 * data[位 + 1] + 0.114 * data[位 + 2]
    const 罩 = Math.min(1, Math.max(0, (255 - 灰) / 两色差))
    罩表[序] = 罩
    和 += 罩
    if (罩 < 0.03) 透明像素 += 1
  }
  const 排 = Array.from(罩表).sort((甲, 乙) => 甲 - 乙)
  const 中位 = 排[Math.floor(总 / 2)]
  let 近中 = 0
  for (const 值 of 排) if (Math.abs(值 - 中位) <= 0.01) 近中 += 1
  return {
    宽: info.width,
    高: info.height,
    平均遮罩: 和 / 总,
    透明像素,
    中位遮罩: 中位,
    主值占比: 近中 / 总,
  }
}

const 设备表 = [
  { 名: '桌面', 宽: 1440, 高: 900 },
  { 名: '手机', 宽: 390, 高: 844 },
]

describe('过渡视频遮罩·基准帧像素契约', () => {
  it.each(设备表)('$名 基准帧尺寸与截图口径一致', async ({ 名, 宽, 高 }) => {
    const 帧 = await 读帧(`${名}-入场1`)
    expect(帧.宽).toBe(宽)
    expect(帧.高).toBe(高)
  })

  it.each(设备表)('$名 入场覆盖占比随进度单调不减，且每挡都有可见变化', async ({ 名 }) => {
    const 表 = []
    for (const 挡 of ['入场0.25', '入场0.5', '入场0.75', '入场1']) {
      表.push(await 读帧(`${名}-${挡}`))
    }
    for (let 序 = 1; 序 < 表.length; 序 += 1) {
      expect(
        表[序].平均遮罩,
        `${名} 第 ${序} 挡（${表[序].平均遮罩.toFixed(3)}）没有比上一挡（${表[序 - 1].平均遮罩.toFixed(3)}）更黑`,
      ).toBeGreaterThan(表[序 - 1].平均遮罩 + 0.1)
    }
  })

  it.each(设备表)('$名 0.75 帧覆盖落在 70%~85%，不许提前铺满', async ({ 名 }) => {
    const 帧 = await 读帧(`${名}-入场0.75`)
    expect(帧.平均遮罩).toBeGreaterThan(0.7)
    expect(帧.平均遮罩).toBeLessThan(0.85)
  })

  it.each(设备表)('$名 入场 1.0 帧整屏不透明，透明像素为 0', async ({ 名 }) => {
    const 帧 = await 读帧(`${名}-入场1`)
    expect(帧.透明像素).toBe(0)
    expect(帧.平均遮罩).toBeGreaterThan(0.99)
  })

  it.each(设备表)('$名 退场 0.5 帧全帧单一 alpha', async ({ 名 }) => {
    const 帧 = await 读帧(`${名}-退场0.5`)
    expect(帧.中位遮罩).toBeGreaterThan(0.47)
    expect(帧.中位遮罩).toBeLessThan(0.53)
    expect(帧.主值占比, `${名} 退场半程出现多套 alpha，不是整屏整体淡出`).toBeGreaterThan(0.9)
  })
})
