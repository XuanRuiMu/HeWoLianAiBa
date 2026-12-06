import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { qianMingTouXiangChuCan } from '../媒体存储'

const 用户ID = '11111111-1111-4111-8111-111111111111'
const SHA = 'a'.repeat(64)
const 根 = resolve(__dirname, '../..')

describe('头像出参统一走中心签名', () => {
  it('存储引用被换成带用户与签名参数的地址', () => {
    const diZhi = qianMingTouXiangChuCan(`/api/媒体/${SHA}`, 用户ID)
    expect(diZhi).not.toBeNull()
    const url = new URL(String(diZhi), 'http://localhost')
    expect(decodeURIComponent(url.pathname)).toBe(`/api/媒体/${SHA}`)
    expect(url.searchParams.get('u')).toBe(用户ID)
    expect(url.searchParams.get('s')).not.toBeNull()
    expect(url.searchParams.get('t')).not.toBeNull()
    expect(url.searchParams.get('e')).not.toBeNull()
  })

  it('空值返回 null，非媒体地址原样返回', () => {
    expect(qianMingTouXiangChuCan(null, 用户ID)).toBeNull()
    expect(qianMingTouXiangChuCan('', 用户ID)).toBeNull()
    expect(qianMingTouXiangChuCan('/图片/默认头像.png', 用户ID)).toBe('/图片/默认头像.png')
  })

  it('四处出参都用同一签名入口，不再裸传头像引用', () => {
    for (const wenJian of ['routes/用户设置.ts', 'routes/资料.ts', 'routes/好友.ts']) {
      const yuan = readFileSync(resolve(根, wenJian), 'utf8')
      expect(yuan, `${wenJian} 未接签名入口`).toContain('qianMingTouXiangChuCan(')
      expect(yuan, `${wenJian} 仍有裸头像出参`).not.toMatch(/tou_xiang:\s*(hang|row|r)\[['"]头像['"]\]\s*[,}]/)
    }
  })
})
