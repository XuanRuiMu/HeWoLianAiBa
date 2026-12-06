import path from 'node:path'

import { 表情包目录名, 表情包目录上层层数 } from './表情包配置'

export const 图片目录名 = '图片'

function zuXianMuLuLieBiao(): string[] {
  const jieGuo: string[] = []
  for (const qiDian of [process.cwd(), __dirname]) {
    let dangQian = path.resolve(qiDian)
    for (let ceng = 0; ceng <= 表情包目录上层层数; ceng += 1) {
      jieGuo.push(dangQian)
      const shangJi = path.dirname(dangQian)
      if (shangJi === dangQian) break
      dangQian = shangJi
    }
  }
  return jieGuo
}

export function 图片目录候选列表(): string[] {
  return zuXianMuLuLieBiao().map((gen) => path.join(gen, 图片目录名))
}

export function 表情包目录候选列表(): string[] {
  const zuXian = zuXianMuLuLieBiao()
  return [
    ...zuXian.map((gen) => path.join(gen, 图片目录名, 表情包目录名)),
    ...zuXian.map((gen) => path.join(gen, 表情包目录名)),
  ]
}
