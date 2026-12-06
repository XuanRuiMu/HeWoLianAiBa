import { afterEach, describe, expect, it } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { 图片容器完整 } from '../媒体存储'

const PNG头 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PNG尾 = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])
const JPEG尾 = Buffer.from([0xff, 0xd9])

const 临时目录: string[] = []

function 写临时(neiRong: Buffer): { luJing: string; daXiao: number; touBu: Buffer } {
  const muLu = fs.mkdtempSync(path.join(os.tmpdir(), 'meiti-'))
  临时目录.push(muLu)
  const luJing = path.join(muLu, 'a')
  fs.writeFileSync(luJing, neiRong)
  return { luJing, daXiao: neiRong.length, touBu: neiRong.subarray(0, 64) }
}

function 造PNG(wanZheng: boolean): Buffer {
  const zhengWen = Buffer.alloc(400, 0x41)
  return wanZheng ? Buffer.concat([PNG头, zhengWen, PNG尾]) : Buffer.concat([PNG头, zhengWen])
}

function 造JPEG(wanZheng: boolean): Buffer {
  const zhengWen = Buffer.alloc(400, 0x22)
  return wanZheng
    ? Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), zhengWen, JPEG尾])
    : Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), zhengWen])
}

function 造GIF(wanZheng: boolean): Buffer {
  const zhengWen = Buffer.from('GIF89a', 'ascii')
  return wanZheng ? Buffer.concat([zhengWen, Buffer.alloc(40, 1), Buffer.from([0x3b])]) : Buffer.concat([zhengWen, Buffer.alloc(40, 1)])
}

function 造WebP(wanZheng: boolean, fuJia = 0): Buffer {
  const zhengWen = Buffer.alloc(64, 7)
  const ti = Buffer.from('RIFF', 'ascii')
  const tiao = Buffer.from('WEBP', 'ascii')
  const zongChang = 4 + zhengWen.length
  const changHuan = Buffer.alloc(4)
  changHuan.writeUInt32LE(zongChang, 0)
  const tou = Buffer.concat([ti, changHuan, tiao, zhengWen])
  if (!wanZheng) return tou.subarray(0, tou.length - 20)
  return fuJia > 0 ? Buffer.concat([tou, Buffer.alloc(fuJia, 3)]) : tou
}

afterEach(() => {
  for (const muLu of 临时目录.splice(0)) {
    fs.rmSync(muLu, { recursive: true, force: true })
  }
})

describe('媒体完整性不变量', () => {
  it('完整的 PNG 通过，截断的 PNG 被拒', async () => {
    const hao = 写临时(造PNG(true))
    expect(await 图片容器完整('image/png', hao.luJing, hao.daXiao, hao.touBu)).toBe(true)
    const huai = 写临时(造PNG(false))
    expect(await 图片容器完整('image/png', huai.luJing, huai.daXiao, huai.touBu)).toBe(false)
  })

  it('完整的 JPEG 通过，缺 EOI 的 JPEG 被拒', async () => {
    const hao = 写临时(造JPEG(true))
    expect(await 图片容器完整('image/jpeg', hao.luJing, hao.daXiao, hao.touBu)).toBe(true)
    const huai = 写临时(造JPEG(false))
    expect(await 图片容器完整('image/jpeg', huai.luJing, huai.daXiao, huai.touBu)).toBe(false)
  })

  it('带尾部附属数据的 JPEG 仍算完整', async () => {
    const daTu = Buffer.concat([造JPEG(true), Buffer.alloc(200, 0x5a)])
    const hao = 写临时(daTu)
    expect(await 图片容器完整('image/jpeg', hao.luJing, hao.daXiao, hao.touBu)).toBe(true)
  })

  it('完整的 GIF 通过，缺结束符的 GIF 被拒', async () => {
    const hao = 写临时(造GIF(true))
    expect(await 图片容器完整('image/gif', hao.luJing, hao.daXiao, hao.touBu)).toBe(true)
    const huai = 写临时(造GIF(false))
    expect(await 图片容器完整('image/gif', huai.luJing, huai.daXiao, huai.touBu)).toBe(false)
  })

  it('WebP 以 RIFF 声明长度为准：短于声明被拒，多出附属数据仍可用', async () => {
    const hao = 写临时(造WebP(true))
    expect(await 图片容器完整('image/webp', hao.luJing, hao.daXiao, hao.touBu)).toBe(true)
    const fuJia = 写临时(造WebP(true, 32))
    expect(await 图片容器完整('image/webp', fuJia.luJing, fuJia.daXiao, fuJia.touBu)).toBe(true)
    const huai = 写临时(造WebP(false))
    expect(await 图片容器完整('image/webp', huai.luJing, huai.daXiao, huai.touBu)).toBe(false)
  })

  it('空文件与未知图片类型不被误判为可用', async () => {
    const kong = 写临时(Buffer.alloc(0))
    expect(await 图片容器完整('image/png', kong.luJing, kong.daXiao, kong.touBu)).toBe(false)
    const qiTa = 写临时(Buffer.from('hello'))
    expect(await 图片容器完整('image/svg+xml', qiTa.luJing, qiTa.daXiao, qiTa.touBu)).toBe(true)
  })
})
