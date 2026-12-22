import fs from 'fs'
import path from 'path'
import { debug日志 } from '../../utils/debug日志'
import { huoQuZiTiHouXuanLuJing } from '../../config/文件生成配置'

let yiJieXiLuJing: string | null = null

function 生成根目录(): string {
  return path.join(__dirname, '..', '..')
}

export function 查找中文字体(): string | null {
  if (yiJieXiLuJing) return yiJieXiLuJing
  for (const houXuan of huoQuZiTiHouXuanLuJing(生成根目录())) {
    if (houXuan === '') continue
    try {
      const tongJi = fs.statSync(houXuan)
      if (tongJi.isFile() && tongJi.size > 0) {
        yiJieXiLuJing = houXuan
        return houXuan
      }
    } catch {
      continue
    }
  }
  debug日志.error('文件生成', '找不到可用的中文字体，PDF 渲染不可用', {
    xiang_qing: { hou_xuan_shu: huoQuZiTiHouXuanLuJing(生成根目录()).length },
  })
  return null
}

export function shiFouYouKeYongZiTi(): boolean {
  return 查找中文字体() !== null
}

export function 重置字体缓存(): void {
  yiJieXiLuJing = null
}
