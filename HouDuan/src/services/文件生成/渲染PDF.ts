import PDFDocument from 'pdfkit'
import { 查找中文字体 } from './中文字体'
import type { 文件内容 } from './内容结构'

const 边距 = { shang: 56, xia: 56, zuo: 56, you: 56 }
const 正文字号 = 10.5
const 单元格内边距 = 5
const 边框颜色 = '#BFBFBF'

function 页面可用宽度(wenDang: PDFKit.PDFDocument): number {
  return wenDang.page.width - wenDang.page.margins.left - wenDang.page.margins.right
}

function 底部边界(wenDang: PDFKit.PDFDocument): number {
  return wenDang.page.height - wenDang.page.margins.bottom
}

function 单元格折行(wenDang: PDFKit.PDFDocument, wenBen: string, kuan: number): string[] {
  if (wenBen === '') return ['']
  const ziHao = 正文字号 - 1
  const 每行字符 = Math.max(1, Math.floor(kuan / (ziHao * 1.02)))
  const 行: string[] = []
  const duanLuoLie = wenBen.split(/\r?\n/)
  for (const duan of duanLuoLie) {
    if (duan === '') {
      行.push('')
      continue
    }
    let shengYu = duan
    while (shengYu.length > 每行字符) {
      行.push(shengYu.slice(0, 每行字符))
      shengYu = shengYu.slice(每行字符)
    }
    行.push(shengYu)
  }
  return 行
}

function 计算行高(wenDang: PDFKit.PDFDocument, hang: string[], lieKuan: number[]): number {
  const ziHao = 正文字号 - 1
  let zuiDaHangShu = 1
  hang.forEach((wenBen, lieHao) => {
    const 行 = 单元格折行(wenDang, wenBen, lieKuan[lieHao] - 单元格内边距 * 2)
    zuiDaHangShu = Math.max(zuiDaHangShu, 行.length)
  })
  return zuiDaHangShu * ziHao * 1.35 + 单元格内边距 * 2
}

function 绘制表格行(
  wenDang: PDFKit.PDFDocument,
  hang: string[],
  lieKuan: number[],
  qiShiX: number,
  biaoTou: boolean,
): void {
  const hangGao = 计算行高(wenDang, hang, lieKuan)
  const y = wenDang.y
  let x = qiShiX
  wenDang.save()
  hang.forEach((wenBen, lieHao) => {
    const kuan = lieKuan[lieHao]
    if (biaoTou) {
      wenDang.rect(x, y, kuan, hangGao).fill('#F2F2F2')
    }
    wenDang
      .lineWidth(0.5)
      .strokeColor(边框颜色)
      .rect(x, y, kuan, hangGao)
      .stroke()
    const 行 = 单元格折行(wenDang, wenBen, kuan - 单元格内边距 * 2)
    wenDang
      .fillColor('#222222')
      .fontSize(正文字号 - 1)
      .font('zhongwen')
      .text(行.join('\n'), x + 单元格内边距, y + 单元格内边距, {
        width: kuan - 单元格内边距 * 2,
        lineGap: 0,
      })
    x += kuan
  })
  wenDang.restore()
  wenDang.x = qiShiX
  wenDang.y = y + hangGao
}

function 画表格(wenDang: PDFKit.PDFDocument, biaoTou: string[], hang: string[][]): void {
  const 可用宽 = 页面可用宽度(wenDang)
  const 列权 = biaoTou.map((lie, lieHao) => {
    const neiRongKuan = Math.max(
      lie.length,
      ...hang.slice(0, 50).map((hangXiang) => (hangXiang[lieHao] ?? '').length),
    )
    return Math.min(30, Math.max(6, neiRongKuan))
  })
  const 总权 = 列权.reduce((he, xiang) => he + xiang, 0)
  const lieKuan = 列权.map((xiang) => Math.max(48, Math.floor((可用宽 * xiang) / 总权)))
  const 修正差 = 可用宽 - lieKuan.reduce((he, xiang) => he + xiang, 0)
  lieKuan[lieKuan.length - 1] += 修正差
  const 起始X = wenDang.page.margins.left

  const 表头高 = 计算行高(wenDang, biaoTou, lieKuan)
  if (wenDang.y + 表头高 > 底部边界(wenDang)) wenDang.addPage()
  绘制表格行(wenDang, biaoTou, lieKuan, 起始X, true)
  for (const hangXiang of hang) {
    const 行高值 = 计算行高(wenDang, hangXiang, lieKuan)
    if (wenDang.y + 行高值 > 底部边界(wenDang)) {
      wenDang.addPage()
      绘制表格行(wenDang, biaoTou, lieKuan, 起始X, true)
    }
    绘制表格行(wenDang, hangXiang, lieKuan, 起始X, false)
  }
  wenDang.y += 10
  wenDang.x = wenDang.page.margins.left
}

export async function 渲染PDF文档(neiRong: 文件内容): Promise<Buffer> {
  const ziTiLuJing = 查找中文字体()
  if (!ziTiLuJing) {
    throw new Error('缺少中文字体，无法渲染 PDF')
  }
  return new Promise<Buffer>((jieJue, juJue) => {
    const wenDang = new PDFDocument({
      size: 'A4',
      margins: { top: 边距.shang, bottom: 边距.xia, left: 边距.zuo, right: 边距.you },
      bufferPages: true,
      info: { Producer: 'HeWoLianAiBa' },
    })
    const kuaiLie: Buffer[] = []
    wenDang.on('data', (kuai: Buffer) => kuaiLie.push(Buffer.from(kuai)))
    wenDang.on('end', () => jieJue(Buffer.concat(kuaiLie)))
    wenDang.on('error', (cuoWu: Error) => juJue(cuoWu))
    try {
      wenDang.registerFont('zhongwen', ziTiLuJing)
    } catch (cuoWu) {
      juJue(new Error(`中文字体加载失败（${ziTiLuJing}）：${String(cuoWu)}`))
      return
    }
    wenDang.font('zhongwen')

    wenDang
      .fillColor('#111111')
      .fontSize(19)
      .text(neiRong.biaoTi, { align: 'center', lineGap: 4 })
    wenDang.moveDown(0.3)
    const 标题下Y = wenDang.y
    wenDang
      .lineWidth(1)
      .strokeColor('#CCCCCC')
      .moveTo(边距.zuo, 标题下Y)
      .lineTo(wenDang.page.width - 边距.you, 标题下Y)
      .stroke()
    wenDang.y = 标题下Y + 14

    if (neiRong.zhaiYao) {
      wenDang
        .fillColor('#555555')
        .fontSize(正文字号)
        .text(neiRong.zhaiYao, { lineGap: 3 })
      wenDang.moveDown(0.6)
    }

    for (const kuai of neiRong.kuai) {
      if (kuai.leiXing === 'xiaoJie') {
        if (wenDang.y + 40 > 底部边界(wenDang)) wenDang.addPage()
        wenDang.moveDown(0.4)
        wenDang.x = 边距.zuo
        wenDang
          .fillColor('#111111')
          .fontSize(13.5)
          .text(kuai.wenBen, { lineGap: 3 })
        wenDang.moveDown(0.25)
      } else if (kuai.leiXing === 'duanLuo') {
        wenDang.x = 边距.zuo
        wenDang.fillColor('#222222').fontSize(正文字号)
        wenDang.text(kuai.wenBen, { lineGap: 3.2, align: 'justify' })
        wenDang.moveDown(0.5)
      } else if (kuai.leiXing === 'lieBiao') {
        wenDang.x = 边距.zuo
        wenDang.fillColor('#222222').fontSize(正文字号)
        for (const xiang of kuai.xiang) {
          wenDang.text(`· ${xiang}`, { lineGap: 2.4, indent: 4 })
        }
        wenDang.moveDown(0.5)
      } else {
        画表格(wenDang, kuai.biaoTou, kuai.hang)
      }
    }

    const yeMaFanWei = wenDang.bufferedPageRange()
    const 原下边距 = wenDang.page.margins.bottom
    for (let yeHao = 0; yeHao < yeMaFanWei.count; yeHao++) {
      wenDang.switchToPage(yeMaFanWei.start + yeHao)
      const wenBen = `第 ${yeHao + 1} / ${yeMaFanWei.count} 页`
      const yeJiaoY = 底部边界(wenDang) + 12
      wenDang.page.margins.bottom = 0
      wenDang
        .fillColor('#999999')
        .fontSize(8.5)
        .text(
          wenBen,
          边距.zuo,
          yeJiaoY,
          { width: 页面可用宽度(wenDang), align: 'center', lineBreak: false },
        )
      wenDang.page.margins.bottom = 原下边距
    }
    wenDang.end()
  })
}
