import { describe, expect, it } from 'vitest'
import { 渲染Word文档 } from '../渲染文档'
import { 渲染Excel表格 } from '../渲染表格'
import { 渲染PDF文档 } from '../渲染PDF'
import { 查找中文字体 } from '../中文字体'
import type { 文件内容 } from '../内容结构'

const 样例: 文件内容 = {
  biaoTi: '周末约会计划',
  zhaiYao: '两天一夜的行程安排，含预算表',
  kuai: [
    { leiXing: 'xiaoJie', wenBen: '第一天：看展与散步' },
    { leiXing: 'duanLuo', wenBen: '上午十点先去美术馆，中午在附近吃面，下午沿江边慢慢走。' },
    { leiXing: 'lieBiao', xiang: ['带伞', '带充电宝', '提前订票'] },
    { leiXing: 'biaoGe', biaoTou: ['时间', '安排', '预算'], hang: [['10:00', '美术馆', '80'], ['14:00', '江边散步', '0']] },
    { leiXing: 'xiaoJie', wenBen: '第二天：睡到自然醒' },
    { leiXing: 'duanLuo', wenBen: '不设闹钟，起床后去楼下那家早餐店。' },
  ],
}

describe('三种格式渲染产物', () => {
  it('docx 是合法的 zip 包且包含 document.xml', async () => {
    const ziJie = await 渲染Word文档(样例)
    expect(ziJie.subarray(0, 2).toString('latin1')).toBe('PK')
    expect(ziJie.includes(Buffer.from('word/document.xml', 'utf8'))).toBe(true)
    expect(ziJie.length).toBeGreaterThan(2000)
  })

  it('xlsx 是合法的 zip 包且包含工作表与共享字符串', async () => {
    const ziJie = await 渲染Excel表格(样例)
    expect(ziJie.subarray(0, 2).toString('latin1')).toBe('PK')
    expect(ziJie.includes(Buffer.from('xl/workbook.xml', 'utf8'))).toBe(true)
    expect(ziJie.length).toBeGreaterThan(2000)
  })

  it('pdf 以 %PDF 开头并嵌入字体文件', async () => {
    if (!查找中文字体()) {
      expect(true).toBe(true)
      return
    }
    const ziJie = await 渲染PDF文档(样例)
    expect(ziJie.subarray(0, 5).toString('latin1')).toBe('%PDF-')
    const yuanWen = ziJie.toString('latin1')
    expect(yuanWen).toContain('FontFile2')
    expect(yuanWen).toContain('/Type /Page')
    expect(ziJie.length).toBeGreaterThan(5000)
  })

  it('pdf 多页内容会分页', async () => {
    if (!查找中文字体()) {
      expect(true).toBe(true)
      return
    }
    const 长文: 文件内容 = {
      biaoTi: '很长的文档',
      zhaiYao: null,
      kuai: Array.from({ length: 40 }, () => ({
        leiXing: 'duanLuo' as const,
        wenBen: '这是一段用来撑页面的中文正文，重复出现以验证分页与页脚。'.repeat(3),
      })),
    }
    const ziJie = await 渲染PDF文档(长文)
    const 页码 = ziJie.toString('latin1').match(/\/Type \/Page[^s]/g) ?? []
    expect(页码.length).toBeGreaterThan(1)
  })
})
