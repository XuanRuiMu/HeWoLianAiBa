export interface 文字可见度量 {
  行高: number
  字体上: number
  字体下: number
  笔画上: number
  笔画下: number
}

export interface 图片可见度量 {
  行高: number
  目标可见高?: number
  原图宽: number
  原图高: number
  透明边界: { 上: number; 下: number; 左: number; 右: number }
}

function 有效数值(值: number): boolean {
  return Number.isFinite(值) && 值 >= 0
}

export interface 内联片段类型 {
  leiXing: string
}

export function 片段元素序号表(
  片段列表: readonly 内联片段类型[],
  目标类型: 内联片段类型['leiXing'],
): number[] {
  const 序号表: number[] = []
  片段列表.forEach((pian, 序号) => {
    if (pian.leiXing === 目标类型) 序号表.push(序号)
  })
  return 序号表
}

export function 计算文字可见几何(度量: 文字可见度量): { 垂直偏移: number; 可见高度: number } {
  const { 行高, 字体上, 字体下, 笔画上, 笔画下 } = 度量
  const 可见高度 = 笔画上 + 笔画下
  if (![行高, 字体上, 字体下, 笔画上, 笔画下].every(有效数值) || 行高 <= 0 || 字体上 + 字体下 <= 0) {
    return { 垂直偏移: 0, 可见高度 }
  }
  return { 垂直偏移: (字体下 - 字体上 + 笔画上 - 笔画下) / 2, 可见高度 }
}

export function 计算图片可见几何(度量: 图片可见度量): {
  外框宽: number
  外框高: number
  图片宽: number
  图片高: number
  图片左: number
  图片上: number
} {
  const 外框 = 有效数值(度量.行高) && 度量.行高 > 0 ? 度量.行高 : 0
  const 空几何 = { 外框宽: 外框, 外框高: 外框, 图片宽: 外框, 图片高: 外框, 图片左: 0, 图片上: 0 }
  if (外框 <= 0 || !有效数值(度量.原图宽) || !有效数值(度量.原图高) || 度量.原图宽 <= 0 || 度量.原图高 <= 0) {
    return 空几何
  }
  const 边界 = 度量.透明边界
  if (![边界.上, 边界.下, 边界.左, 边界.右].every(有效数值)) return 空几何
  const 上 = Math.max(0, Math.min(边界.上, 度量.原图高))
  const 下 = Math.max(上, Math.min(边界.下, 度量.原图高))
  const 左 = Math.max(0, Math.min(边界.左, 度量.原图宽))
  const 右 = Math.max(左, Math.min(边界.右, 度量.原图宽))
  const 可见宽 = 右 - 左
  const 可见高 = 下 - 上
  if (可见宽 <= 0 || 可见高 <= 0) return 空几何
  const 目标高 = 有效数值(度量.目标可见高 ?? 外框) && (度量.目标可见高 ?? 外框) > 0
    ? (度量.目标可见高 ?? 外框)
    : 外框
  const 缩放 = Math.min(目标高 / 可见高, 外框 / 可见宽, 外框 / 可见高)
  const 图片宽 = 度量.原图宽 * 缩放
  const 图片高 = 度量.原图高 * 缩放
  return {
    外框宽: 外框,
    外框高: 外框,
    图片宽,
    图片高,
    图片左: 外框 / 2 - (左 + 可见宽 / 2) * 缩放,
    图片上: 外框 / 2 - (上 + 可见高 / 2) * 缩放,
  }
}
