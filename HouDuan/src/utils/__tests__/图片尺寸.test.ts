import { describe, expect, it } from 'vitest'
import { 解析图片尺寸 } from '../图片尺寸'

function PNG(宽: number, 高: number): Buffer {
  const chuCun = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(chuCun, 0)
  chuCun.writeUInt32BE(13, 8)
  chuCun.write('IHDR', 12, 'ascii')
  chuCun.writeUInt32BE(宽, 16)
  chuCun.writeUInt32BE(高, 20)
  return chuCun
}

function GIF(宽: number, 高: number): Buffer {
  const chuCun = Buffer.alloc(13)
  chuCun.write('GIF89a', 0, 'ascii')
  chuCun.writeUInt16LE(宽, 6)
  chuCun.writeUInt16LE(高, 8)
  return chuCun
}

function JPEG(宽: number, 高: number, tianChongZiJie = 0): Buffer {
  const app0 = Buffer.alloc(16)
  app0.writeUInt16BE(0xffe0, 0)
  app0.writeUInt16BE(14, 2)
  app0.write('JFIF\0', 4, 'ascii')
  const tianChong = Buffer.alloc(tianChongZiJie)
  if (tianChongZiJie > 0) {
    tianChong.writeUInt16BE(0xffe1, 0)
    tianChong.writeUInt16BE(tianChongZiJie - 2, 2)
  }
  const sof = Buffer.alloc(17)
  sof.writeUInt16BE(0xffc0, 0)
  sof.writeUInt16BE(15, 2)
  sof[4] = 8
  sof.writeUInt16BE(高, 5)
  sof.writeUInt16BE(宽, 7)
  const tow = Buffer.from([0xff, 0xd9])
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, tianChong, sof, tow])
}

function WebPLossy(宽: number, 高: number): Buffer {
  const chuCun = Buffer.alloc(30)
  chuCun.write('RIFF', 0, 'ascii')
  chuCun.writeUInt32LE(22, 4)
  chuCun.write('WEBP', 8, 'ascii')
  chuCun.write('VP8 ', 12, 'ascii')
  chuCun.writeUInt32LE(10, 16)
  chuCun[23] = 0x9d
  chuCun[24] = 0x01
  chuCun[25] = 0x2a
  chuCun.writeUInt16LE(宽, 26)
  chuCun.writeUInt16LE(高, 28)
  return chuCun
}

function WebPMouSun(宽: number, 高: number): Buffer {
  const chuCun = Buffer.alloc(30)
  chuCun.write('RIFF', 0, 'ascii')
  chuCun.writeUInt32LE(17, 4)
  chuCun.write('WEBP', 8, 'ascii')
  chuCun.write('VP8L', 12, 'ascii')
  chuCun.writeUInt32LE(9, 16)
  chuCun[20] = 0x2f
  chuCun.writeUInt32LE(((宽 - 1) & 0x3fff) | (((高 - 1) & 0x3fff) << 14), 21)
  return chuCun
}

function WebPKuoZhan(宽: number, 高: number): Buffer {
  const chuCun = Buffer.alloc(30)
  chuCun.write('RIFF', 0, 'ascii')
  chuCun.writeUInt32LE(22, 4)
  chuCun.write('WEBP', 8, 'ascii')
  chuCun.write('VP8X', 12, 'ascii')
  chuCun.writeUInt32LE(10, 16)
  chuCun.writeUIntLE(宽 - 1, 24, 3)
  chuCun.writeUIntLE(高 - 1, 27, 3)
  return chuCun
}

describe('图片尺寸头解析', () => {
  it('PNG 读 IHDR 的 32 位宽高', () => {
    expect(解析图片尺寸(PNG(800, 1067))).toEqual({ 宽: 800, 高: 1067 })
    expect(解析图片尺寸(PNG(1280, 720))).toEqual({ 宽: 1280, 高: 720 })
  })

  it('GIF 读第 6 字节起的小端宽高', () => {
    expect(解析图片尺寸(GIF(300, 200))).toEqual({ 宽: 300, 高: 200 })
  })

  it('JPEG 跳过 APP 段后按 SOF 取宽高', () => {
    expect(解析图片尺寸(JPEG(600, 800))).toEqual({ 宽: 600, 高: 800 })
    expect(解析图片尺寸(JPEG(1920, 1080, 4096))).toEqual({ 宽: 1920, 高: 1080 })
  })

  it('WebP 覆盖有损、无损与扩展三种头', () => {
    expect(解析图片尺寸(WebPLossy(640, 480))).toEqual({ 宽: 640, 高: 480 })
    expect(解析图片尺寸(WebPMouSun(513, 769))).toEqual({ 宽: 513, 高: 769 })
    expect(解析图片尺寸(WebPKuoZhan(1000, 1500))).toEqual({ 宽: 1000, 高: 1500 })
  })

  it('非图片、截断头与异常尺寸一律返回空', () => {
    expect(解析图片尺寸(Buffer.from('不是图片'))).toBeNull()
    expect(解析图片尺寸(PNG(800, 1067).subarray(0, 18))).toBeNull()
    expect(解析图片尺寸(JPEG(600, 800).subarray(0, 12))).toBeNull()
    expect(解析图片尺寸(GIF(0, 0))).toBeNull()
    expect(解析图片尺寸(PNG(70000, 10))).toBeNull()
  })
})
