import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import { 文档字体名 } from '../../config/文件生成配置'
import type { 文件内容 } from './内容结构'

const 字体 = {
  ascii: 文档字体名.西文,
  eastAsia: 文档字体名.中文,
  hAnsi: 文档字体名.西文,
}

const 表格边框 = {
  top: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' },
  left: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' },
  right: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' },
}

function 正文段落(wenBen: string, xuanXiang?: { jiaCu?: boolean; ziHao?: number; jianJu?: number; duiQi?: (typeof AlignmentType)[keyof typeof AlignmentType] }): Paragraph {
  return new Paragraph({
    alignment: xuanXiang?.duiQi ?? AlignmentType.LEFT,
    spacing: { line: 320, after: xuanXiang?.jianJu ?? 120 },
    children: [
      new TextRun({
        text: wenBen,
        bold: xuanXiang?.jiaCu ?? false,
        size: xuanXiang?.ziHao ?? 22,
        font: 字体,
      }),
    ],
  })
}

function 表格单元格(wenBen: string, shiBiaoTou: boolean): TableCell {
  return new TableCell({
    borders: 表格边框,
    shading: shiBiaoTou ? { fill: 'F2F2F2' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [
      new Paragraph({
        spacing: { line: 280, after: 0 },
        children: [
          new TextRun({
            text: wenBen,
            bold: shiBiaoTou,
            size: 20,
            font: 字体,
          }),
        ],
      }),
    ],
  })
}

export async function 渲染Word文档(neiRong: 文件内容): Promise<Buffer> {
  const ziNv: Array<Paragraph | Table> = []
  ziNv.push(
    正文段落(neiRong.biaoTi, { jiaCu: true, ziHao: 36, jianJu: 160, duiQi: AlignmentType.CENTER }),
  )
  if (neiRong.zhaiYao) {
    ziNv.push(正文段落(neiRong.zhaiYao, { ziHao: 20, jianJu: 200 }))
  }
  for (const kuai of neiRong.kuai) {
    if (kuai.leiXing === 'xiaoJie') {
      ziNv.push(正文段落(kuai.wenBen, { jiaCu: true, ziHao: 28, jianJu: 120 }))
    } else if (kuai.leiXing === 'duanLuo') {
      ziNv.push(正文段落(kuai.wenBen))
    } else if (kuai.leiXing === 'lieBiao') {
      for (const xiang of kuai.xiang) {
        ziNv.push(new Paragraph({
          bullet: { level: 0 },
          spacing: { line: 320, after: 60 },
          children: [new TextRun({ text: xiang, size: 22, font: 字体 })],
        }))
      }
    } else {
      const hang: TableRow[] = [
        new TableRow({
          tableHeader: true,
          children: kuai.biaoTou.map((lie) => 表格单元格(lie, true)),
        }),
        ...kuai.hang.map(
          (hangXiang) =>
            new TableRow({
              children: hangXiang.map((lie) => 表格单元格(lie, false)),
            }),
        ),
      ]
      ziNv.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: hang,
        }),
      )
      ziNv.push(正文段落('', { jianJu: 80 }))
    }
  }

  const wenDang = new Document({
    styles: {
      default: {
        document: {
          run: { font: 字体, size: 22 },
        },
      },
    },
    sections: [
      {
        properties: {
          page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } },
        },
        children: ziNv,
      },
    ],
  })
  return Packer.toBuffer(wenDang)
}
