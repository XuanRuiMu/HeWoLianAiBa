import fs from 'fs'

export interface 图片尺寸 {
  宽: number
  高: number
}

const 最大读取字节 = 4 * 1024 * 1024
const 最大边长 = 65535

function 取大端十六(chuCun: Buffer, weiZhi: number): number {
  return (chuCun[weiZhi] << 8) | chuCun[weiZhi + 1]
}

function 取小端十六(chuCun: Buffer, weiZhi: number): number {
  return chuCun[weiZhi] | (chuCun[weiZhi + 1] << 8)
}

function 取大端三十二(chuCun: Buffer, weiZhi: number): number {
  return chuCun.readUInt32BE(weiZhi)
}

function 取小端二十四(chuCun: Buffer, weiZhi: number): number {
  return chuCun[weiZhi] | (chuCun[weiZhi + 1] << 8) | (chuCun[weiZhi + 2] << 16)
}

function 归一尺寸(宽: number, 高: number): 图片尺寸 | null {
  if (!Number.isInteger(宽) || !Number.isInteger(高)) return null
  if (宽 <= 0 || 高 <= 0 || 宽 > 最大边长 || 高 > 最大边长) return null
  return { 宽, 高 }
}

function 是PNG(chuCun: Buffer): boolean {
  return (
    chuCun.length >= 24 &&
    chuCun[0] === 0x89 &&
    chuCun[1] === 0x50 &&
    chuCun[2] === 0x4e &&
    chuCun[3] === 0x47
  )
}

function 是JPEG(chuCun: Buffer): boolean {
  return chuCun.length >= 4 && chuCun[0] === 0xff && chuCun[1] === 0xd8
}

function 是GIF(chuCun: Buffer): boolean {
  return chuCun.length >= 10 && chuCun.subarray(0, 6).toString('ascii').startsWith('GIF8')
}

function 是WebP(chuCun: Buffer): boolean {
  return (
    chuCun.length >= 30 &&
    chuCun.subarray(0, 4).toString('ascii') === 'RIFF' &&
    chuCun.subarray(8, 12).toString('ascii') === 'WEBP'
  )
}

function 解析PNG(chuCun: Buffer): 图片尺寸 | null {
  return 归一尺寸(取大端三十二(chuCun, 16), 取大端三十二(chuCun, 20))
}

function 解析GIF(chuCun: Buffer): 图片尺寸 | null {
  return 归一尺寸(取小端十六(chuCun, 6), 取小端十六(chuCun, 8))
}

function 解析JPEG(chuCun: Buffer): 图片尺寸 | null {
  let weiZhi = 2
  while (weiZhi + 9 <= chuCun.length) {
    if (chuCun[weiZhi] !== 0xff) {
      weiZhi += 1
      continue
    }
    let biaoZhi = chuCun[weiZhi + 1]
    while (biaoZhi === 0xff && weiZhi + 2 < chuCun.length) {
      weiZhi += 1
      biaoZhi = chuCun[weiZhi + 1]
    }
    if (biaoZhi === 0xda || biaoZhi === 0xd9) return null
    const duanChang = 取大端十六(chuCun, weiZhi + 2)
    if (duanChang < 2) return null
    const shiZhenTou =
      biaoZhi >= 0xc0 && biaoZhi <= 0xcf && biaoZhi !== 0xc4 && biaoZhi !== 0xc8 && biaoZhi !== 0xcc
    if (shiZhenTou) {
      return 归一尺寸(取大端十六(chuCun, weiZhi + 7), 取大端十六(chuCun, weiZhi + 5))
    }
    weiZhi += 2 + duanChang
  }
  return null
}

function 解析WebP(chuCun: Buffer): 图片尺寸 | null {
  const ziLeiXing = chuCun.subarray(12, 16).toString('ascii')
  if (ziLeiXing === 'VP8X') {
    return 归一尺寸(取小端二十四(chuCun, 24) + 1, 取小端二十四(chuCun, 27) + 1)
  }
  if (ziLeiXing === 'VP8 ') {
    if (chuCun[23] !== 0x9d || chuCun[24] !== 0x01 || chuCun[25] !== 0x2a) return null
    return 归一尺寸(取小端十六(chuCun, 26) & 0x3fff, 取小端十六(chuCun, 28) & 0x3fff)
  }
  if (ziLeiXing === 'VP8L') {
    if (chuCun[20] !== 0x2f) return null
    const weiQun = chuCun.readUInt32LE(21)
    return 归一尺寸((weiQun & 0x3fff) + 1, ((weiQun >> 14) & 0x3fff) + 1)
  }
  return null
}

export function 解析图片尺寸(chuCun: Buffer): 图片尺寸 | null {
  if (是PNG(chuCun)) return 解析PNG(chuCun)
  if (是JPEG(chuCun)) return 解析JPEG(chuCun)
  if (是GIF(chuCun)) return 解析GIF(chuCun)
  if (是WebP(chuCun)) return 解析WebP(chuCun)
  return null
}

export async function 读取图片尺寸(luJing: string): Promise<图片尺寸 | null> {
  let juBing: fs.promises.FileHandle | null = null
  try {
    const xinXi = await fs.promises.stat(luJing)
    const duChang = Math.min(xinXi.size, 最大读取字节)
    if (duChang <= 0) return null
    juBing = await fs.promises.open(luJing, 'r')
    const huanChong = Buffer.alloc(duChang)
    const { bytesRead } = await juBing.read(huanChong, 0, duChang, 0)
    return 解析图片尺寸(huanChong.subarray(0, bytesRead))
  } catch {
    return null
  } finally {
    await juBing?.close().catch(() => undefined)
  }
}
