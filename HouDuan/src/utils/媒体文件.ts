import fs from 'fs'
import path from 'path'

const Sha256GeShi = /^[0-9a-f]{64}$/i

export function 媒体根目录(): string {
  const 配置值 = process.env.MEI_TI_CUN_CHU_GEN_MU_LU
  if (配置值 && 配置值.trim() !== '') return 配置值.trim()
  return path.join(__dirname, '../../uploads/media')
}

export function 媒体文件路径(sha256: string): string | null {
  if (!Sha256GeShi.test(sha256)) return null
  const di = sha256.toLowerCase()
  return path.join(媒体根目录(), di.slice(0, 2), di)
}

export async function 删除媒体文件(sha256: string): Promise<boolean> {
  const luJing = 媒体文件路径(sha256)
  if (!luJing) return false
  try {
    await fs.promises.unlink(luJing)
    return true
  } catch {
    return false
  }
}
