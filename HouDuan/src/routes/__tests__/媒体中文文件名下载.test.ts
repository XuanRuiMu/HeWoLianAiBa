import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import express from 'express'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const chaXunMock = vi.hoisted(() => vi.fn())

vi.mock('../../数据库', () => ({
  数据库: { query: (...canShu: unknown[]) => chaXunMock(...canShu) },
}))

vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
  },
}))

const SHA = 'c'.repeat(64)
const YongHu = '6ef2a94a-67be-4e9b-9c93-f0a2c9df6f21'
const 文件内容 = Buffer.from('%PDF-1.4 测试内容')
const 中文文件名 = '周末美术馆与江边约会安排.pdf'

const 媒体目录 = fs.mkdtempSync(path.join(os.tmpdir(), 'meiti-wenjian-'))
process.env.MEI_TI_CUN_CHU_GEN_MU_LU = 媒体目录

let luYou: express.Router
let shengChengQianMingURL: (sha256: string, 用户ID: string, youXiaoMiao?: number) => string

beforeAll(async () => {
  const muLu = path.join(媒体目录, SHA.slice(0, 2))
  fs.mkdirSync(muLu, { recursive: true })
  fs.writeFileSync(path.join(muLu, SHA), 文件内容)
  luYou = (await import('../媒体')).default
  shengChengQianMingURL = (await import('../../services/媒体存储')).shengChengQianMingURL
})

afterAll(() => {
  fs.rmSync(媒体目录, { recursive: true, force: true })
})

function chuangJianYingYong() {
  const yingYong = express()
  yingYong.use((qingQiu, _xiangYing, xiaYiBu) => {
    qingQiu.url = decodeURI(qingQiu.url)
    xiaYiBu()
  })
  yingYong.use('/api/媒体', luYou)
  return yingYong
}

describe('文件类媒体的下载响应头', () => {
  it('中文文件名不会让响应头报错，并同时给出 RFC5987 编码名', async () => {
    chaXunMock.mockImplementation(async () => ({
      rows: [{ MIME: 'application/pdf', 原始文件名: 中文文件名, 类别: 'wenjian', 宽: null, 高: null }],
      rowCount: 1,
    }))
    const url = shengChengQianMingURL(SHA, YongHu)
    const xiangYing = await request(chuangJianYingYong()).get(encodeURI(url))

    expect(xiangYing.status).toBe(200)
    expect(String(xiangYing.headers['content-type'])).toContain('application/pdf')
    const tou = String(xiangYing.headers['content-disposition'] ?? '')
    expect(tou).toContain('attachment;')
    expect(tou).toContain(`filename*=UTF-8''${encodeURIComponent(中文文件名)}`)
    const asciiDuan = tou.match(/filename="([^"]*)"/)
    expect(asciiDuan).not.toBeNull()
    expect(asciiDuan ? asciiDuan[1] : '').toMatch(/^[\x20-\x7e]*$/)
    expect(xiangYing.headers['x-content-type-options']).toBe('nosniff')
    expect(Buffer.compare(xiangYing.body as Buffer, 文件内容)).toBe(0)
  })

  it('文件名里的引号与换行被替换，不破坏响应头', async () => {
    chaXunMock.mockImplementation(async () => ({
      rows: [{ MIME: 'application/pdf', 原始文件名: 'a"b\nc.pdf', 类别: 'wenjian', 宽: null, 高: null }],
      rowCount: 1,
    }))
    const url = shengChengQianMingURL(SHA, YongHu)
    const xiangYing = await request(chuangJianYingYong()).get(encodeURI(url))
    expect(xiangYing.status).toBe(200)
    const tou = String(xiangYing.headers['content-disposition'] ?? '')
    expect(tou).toContain('filename="a_b_c.pdf"')
  })
})
