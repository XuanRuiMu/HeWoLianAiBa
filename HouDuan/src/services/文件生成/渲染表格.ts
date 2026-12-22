import ExcelJS from 'exceljs'
import { 文档字体名 } from '../../config/文件生成配置'
import type { 文件内容 } from './内容结构'

const 细边框: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  left: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  bottom: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  right: { style: 'thin', color: { argb: 'FFBFBFBF' } },
}

function 清洗工作表名(yuan: string, xuHao: number): string {
  const 清洗 = yuan.replace(/[[\]:*?/\\]/g, ' ').replace(/\s+/g, ' ').trim()
  const 基名 = 清洗 === '' ? `表格${xuHao}` : 清洗.slice(0, 28)
  return `${基名}`.slice(0, 31)
}

function 文本显示宽度(wenBen: string): number {
  let kuan = 0
  for (const ziFu of wenBen) {
    kuan += /[\u2e80-\u9fff\uff00-\uffef]/.test(ziFu) ? 2 : 1
  }
  return kuan
}

function 转单元格值(wenBen: string): string | number {
  const quKong = wenBen.trim()
  if (quKong === '') return ''
  if (/^-?(0|[1-9]\d{0,14})(\.\d{1,6})?$/.test(quKong)) {
    const shuZhi = Number(quKong)
    if (Number.isFinite(shuZhi)) return shuZhi
  }
  return quKong
}

function 写入标题行(gongZuoBiao: ExcelJS.Worksheet, wenBen: string, ziHao: number, jiaCu: boolean): void {
  const hang = gongZuoBiao.addRow([wenBen])
  hang.getCell(1).font = { name: 文档字体名.中文, size: ziHao, bold: jiaCu }
  gongZuoBiao.mergeCells(hang.number, 1, hang.number, Math.max(1, gongZuoBiao.columnCount || 1))
}

function 应用列宽(gongZuoBiao: ExcelJS.Worksheet, biaoTou: string[], hang: string[][]): void {
  biaoTou.forEach((lie, lieHao) => {
    const zuiKuan = Math.max(
      文本显示宽度(lie),
      ...hang.map((hangXiang) => 文本显示宽度(hangXiang[lieHao] ?? '')),
    )
    gongZuoBiao.getColumn(lieHao + 1).width = Math.min(48, Math.max(10, zuiKuan + 4))
  })
}

export async function 渲染Excel表格(neiRong: 文件内容): Promise<Buffer> {
  const gongZuoBu = new ExcelJS.Workbook()
  gongZuoBu.creator = '和我恋爱吧'
  gongZuoBu.created = new Date()

  const shuoMingKuai = neiRong.kuai.filter((kuai) => kuai.leiXing !== 'biaoGe')
  const biaoGeKuai = neiRong.kuai.filter((kuai) => kuai.leiXing === 'biaoGe')

  if (shuoMingKuai.length > 0 || biaoGeKuai.length === 0) {
    const shuoMing = gongZuoBu.addWorksheet(清洗工作表名('说明', 0))
    shuoMing.columns = [{ width: 60 }]
    写入标题行(shuoMing, neiRong.biaoTi, 16, true)
    if (neiRong.zhaiYao) 写入标题行(shuoMing, neiRong.zhaiYao, 11, false)
    for (const kuai of shuoMingKuai) {
      if (kuai.leiXing === 'xiaoJie' || kuai.leiXing === 'duanLuo') {
        const hang = shuoMing.addRow([kuai.wenBen])
        hang.getCell(1).font = { name: 文档字体名.中文, size: 11, bold: kuai.leiXing === 'xiaoJie' }
        hang.getCell(1).alignment = { wrapText: true, vertical: 'top' }
      } else if (kuai.leiXing === 'lieBiao') {
        for (const xiang of kuai.xiang) {
          const hang = shuoMing.addRow([`· ${xiang}`])
          hang.getCell(1).font = { name: 文档字体名.中文, size: 11 }
        }
      }
    }
  }

  biaoGeKuai.forEach((kuai, xuHao) => {
    if (kuai.leiXing !== 'biaoGe') return
    const mingCheng =
      biaoGeKuai.length === 1 ? 清洗工作表名(neiRong.biaoTi, xuHao + 1) : 清洗工作表名(`表格${xuHao + 1}`, xuHao + 1)
    const gongZuoBiao = gongZuoBu.addWorksheet(mingCheng)
    const biaoTiHang = gongZuoBiao.addRow(kuai.biaoTou)
    biaoTiHang.eachCell((danYuan) => {
      danYuan.font = { name: 文档字体名.中文, size: 11, bold: true }
      danYuan.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } }
      danYuan.border = 细边框
      danYuan.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    })
    for (const hangXiang of kuai.hang) {
      const hang = gongZuoBiao.addRow(hangXiang.map((xiang) => 转单元格值(xiang)))
      hang.eachCell((danYuan) => {
        danYuan.font = { name: 文档字体名.中文, size: 11 }
        danYuan.border = 细边框
        danYuan.alignment = { vertical: 'top', wrapText: true }
      })
    }
    应用列宽(gongZuoBiao, kuai.biaoTou, kuai.hang)
    gongZuoBiao.views = [{ state: 'frozen', ySplit: 1 }]
  })

  const shuChu = await gongZuoBu.xlsx.writeBuffer()
  return Buffer.from(shuChu)
}
