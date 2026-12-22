import path from 'path'

export type 文件生成格式名 = 'docx' | 'xlsx' | 'pdf'

export interface 文件生成格式项 {
  kuoZhan: string
  mime: string
  mingCheng: string
}

export const 文件生成格式表: Record<文件生成格式名, 文件生成格式项> = {
  docx: {
    kuoZhan: 'docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    mingCheng: 'Word 文档',
  },
  xlsx: {
    kuoZhan: 'xlsx',
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    mingCheng: 'Excel 表格',
  },
  pdf: {
    kuoZhan: 'pdf',
    mime: 'application/pdf',
    mingCheng: 'PDF 文档',
  },
}

export function shiWenJianShengChengGeShi(zhi: unknown): zhi is 文件生成格式名 {
  return typeof zhi === 'string' && Object.prototype.hasOwnProperty.call(文件生成格式表, zhi)
}

function 读取正整数(ming: string, moRen: number): number {
  const shuZhi = Number((process.env[ming] || '').trim())
  return Number.isFinite(shuZhi) && shuZhi > 0 ? Math.floor(shuZhi) : moRen
}

const ZiJie = 1024

export const WenJianShengChengPeiZhi = {
  zuiDaZiJie: 读取正整数('WEN_JIAN_SHENG_CHENG_ZUI_DA_ZI_JIE', 10 * ZiJie * ZiJie),
  zongChaoShiHaoMiao: 读取正整数('WEN_JIAN_SHENG_CHENG_CHAO_SHI_HAO_MIAO', 60_000),
  moXingChaoShiHaoMiao: 读取正整数('WEN_JIAN_SHENG_CHENG_MO_XING_CHAO_SHI_HAO_MIAO', 45_000),
  danYongHuBingFa: 1,
  quanJuBingFa: 读取正整数('WEN_JIAN_SHENG_CHENG_QUAN_JU_BING_FA', 2),
  xuQiuZuiDaZiShu: 400,
  biaoTiZuiDaZiShu: 60,
  zhaiYaoZuiDaZiShu: 200,
  kuaiZuiDaShu: 80,
  duanLuoZuiDaZiShu: 2000,
  lieBiaoZuiDaXiangShu: 30,
  lieBiaoXiangZuiDaZiShu: 120,
  biaoGeZuiDaLieShu: 12,
  biaoGeZuiDaHangShu: 500,
  biaoGeDanYuanZuiDaZiShu: 200,
  zhengWenZuiDaZiShu: 20_000,
  biaoGeZuiShaoShu: 1,
  wenJianMingZuiDaZiShu: 60,
} as const

const WenJianMingJinZhiZiFu = /[\\/:*?"<>|\u0000-\u001f\u007f]/g

const WindowsBaoLiuMing = new Set([
  'con', 'prn', 'aux', 'nul',
  'com1', 'com2', 'com3', 'com4', 'com5', 'com6', 'com7', 'com8', 'com9',
  'lpt1', 'lpt2', 'lpt3', 'lpt4', 'lpt5', 'lpt6', 'lpt7', 'lpt8', 'lpt9',
])

export function 净化文件基名(yuanMing: unknown, kuoZhan: string): string {
  const yuanWen = typeof yuanMing === 'string' ? yuanMing : ''
  const 去扩展 = 路径基名(yuanWen).replace(new RegExp(`\\.${kuoZhan}$`, 'i'), '')
  const 清洗 = 去扩展
    .replace(WenJianMingJinZhiZiFu, ' ')
    .replace(/\.{2,}/g, '.')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
  const 截断 = 清洗.slice(0, WenJianShengChengPeiZhi.wenJianMingZuiDaZiShu)
  const 基名 = 截断 === '' || WindowsBaoLiuMing.has(截断.toLowerCase()) ? '未命名文档' : 截断
  return `${基名}.${kuoZhan}`
}

function 路径基名(yuanWen: string): string {
  const 统一 = yuanWen.replace(/\\/g, '/')
  const 段 = 统一.split('/').filter((xiang) => xiang !== '' && xiang !== '.' && xiang !== '..')
  const 末段 = 段.length > 0 ? 段[段.length - 1] : ''
  return 末段.trim()
}

const 字体文件名候选项 = [
  'NotoSansSC-Regular-子集.ttf',
]

const 系统字体候选路径 = [
  'C:/Windows/Fonts/simhei.ttf',
  'C:/Windows/Fonts/simsun.ttc',
  'C:/Windows/Fonts/msyh.ttc',
  '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
  '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
  '/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc',
  '/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc',
]

export function huoQuZiTiHouXuanLuJing(genMuLu: string): string[] {
  const 自定 = (process.env['WEN_JIAN_PDF_ZI_TI_LU_JING'] || '').trim()
  const 内置 = 字体文件名候选项.map((ming) => path.join(genMuLu, 'assets', '字体', ming))
  return [...(自定 === '' ? [] : [自定]), ...内置, ...系统字体候选路径]
}

export const 文档字体名 = {
  西文: 'Microsoft YaHei',
  中文: '微软雅黑',
} as const
