import { WenJianShengChengPeiZhi, type 文件生成格式名 } from '../../config/文件生成配置'

export type 内容块 =
  | { leiXing: 'xiaoJie'; wenBen: string }
  | { leiXing: 'duanLuo'; wenBen: string }
  | { leiXing: 'lieBiao'; xiang: string[] }
  | { leiXing: 'biaoGe'; biaoTou: string[]; hang: string[][] }

export interface 文件内容 {
  biaoTi: string
  zhaiYao: string | null
  kuai: 内容块[]
}

export type 校验结果 =
  | { chengGong: true; neiRong: 文件内容 }
  | { chengGong: false; yuanYin: string }

function 取文本(zhi: unknown): string {
  return typeof zhi === 'string' ? zhi.trim() : ''
}

function 计算正文字数(kuai: 内容块[]): number {
  let zong = 0
  for (const kuaiXiang of kuai) {
    if (kuaiXiang.leiXing === 'xiaoJie' || kuaiXiang.leiXing === 'duanLuo') {
      zong += kuaiXiang.wenBen.length
    } else if (kuaiXiang.leiXing === 'lieBiao') {
      zong += kuaiXiang.xiang.reduce((he, xiang) => he + xiang.length, 0)
    } else {
      zong += kuaiXiang.biaoTou.reduce((he, xiang) => he + xiang.length, 0)
      zong += kuaiXiang.hang.reduce(
        (he, hang) => he + hang.reduce((hangHe, xiang) => hangHe + xiang.length, 0),
        0,
      )
    }
  }
  return zong
}

function 校验收敛块(yuan: unknown, weiZhi: number): 内容块 | string {
  if (typeof yuan !== 'object' || yuan === null || Array.isArray(yuan)) {
    return `第 ${weiZhi} 块不是对象`
  }
  const xiang = yuan as Record<string, unknown>
  const leiXing = 取文本(xiang['leiXing'] ?? xiang['lei_xing'])
  if (leiXing === 'xiaoJie' || leiXing === 'duanLuo') {
    const wenBen = 取文本(xiang['wenBen'] ?? xiang['wen_ben'])
    const 上限 = WenJianShengChengPeiZhi.duanLuoZuiDaZiShu
    if (wenBen === '') return `第 ${weiZhi} 块文本为空`
    if (wenBen.length > 上限) return `第 ${weiZhi} 块文本超长（${wenBen.length} > ${上限}）`
    return { leiXing, wenBen }
  }
  if (leiXing === 'lieBiao') {
    const yuanXiang = xiang['xiang']
    if (!Array.isArray(yuanXiang)) return `第 ${weiZhi} 块列表缺少条目`
    const 条目 = yuanXiang.map((xiangMu) => 取文本(xiangMu)).filter((xiangMu) => xiangMu !== '')
    if (条目.length === 0) return `第 ${weiZhi} 块列表为空`
    if (条目.length > WenJianShengChengPeiZhi.lieBiaoZuiDaXiangShu) {
      return `第 ${weiZhi} 块列表条目过多（${条目.length}）`
    }
    if (条目.some((xiangMu) => xiangMu.length > WenJianShengChengPeiZhi.lieBiaoXiangZuiDaZiShu)) {
      return `第 ${weiZhi} 块列表条目超长`
    }
    return { leiXing: 'lieBiao', xiang: 条目 }
  }
  if (leiXing === 'biaoGe') {
    const yuanBiaoTou = xiang['biaoTou'] ?? xiang['biao_tou']
    const yuanHang = xiang['hang']
    if (!Array.isArray(yuanBiaoTou) || yuanBiaoTou.length === 0) {
      return `第 ${weiZhi} 块表格缺少表头`
    }
    if (!Array.isArray(yuanHang)) return `第 ${weiZhi} 块表格缺少数据行`
    const biaoTou = yuanBiaoTou.map((lie) => 取文本(lie))
    if (biaoTou.some((lie) => lie === '')) return `第 ${weiZhi} 块表格表头有空列名`
    if (biaoTou.length > WenJianShengChengPeiZhi.biaoGeZuiDaLieShu) {
      return `第 ${weiZhi} 块表格列数过多（${biaoTou.length}）`
    }
    if (yuanHang.length > WenJianShengChengPeiZhi.biaoGeZuiDaHangShu) {
      return `第 ${weiZhi} 块表格行数过多（${yuanHang.length}）`
    }
    const hang: string[][] = []
    for (const [hangHao, yuanHangXiang] of yuanHang.entries()) {
      const 列 = Array.isArray(yuanHangXiang) ? yuanHangXiang : []
      if (列.length === 0) return `第 ${weiZhi} 块表格第 ${hangHao + 1} 行为空`
      const 归一行 = biaoTou.map((_, lieHao) => 取文本(列[lieHao]))
      if (归一行.some((xiangMu) => xiangMu.length > WenJianShengChengPeiZhi.biaoGeDanYuanZuiDaZiShu)) {
        return `第 ${weiZhi} 块表格第 ${hangHao + 1} 行单元格超长`
      }
      hang.push(归一行)
    }
    return { leiXing: 'biaoGe', biaoTou, hang }
  }
  return `第 ${weiZhi} 块类型不支持（${leiXing || '空'}）`
}

export function 校验文件内容(yuan: unknown, 格式: 文件生成格式名): 校验结果 {
  if (typeof yuan !== 'object' || yuan === null || Array.isArray(yuan)) {
    return { chengGong: false, yuanYin: '顶层不是 JSON 对象' }
  }
  const ding = yuan as Record<string, unknown>
  const biaoTi = 取文本(ding['biaoTi'] ?? ding['biao_ti'])
  if (biaoTi === '') return { chengGong: false, yuanYin: '缺少 biaoTi' }
  if (biaoTi.length > WenJianShengChengPeiZhi.biaoTiZuiDaZiShu) {
    return { chengGong: false, yuanYin: `biaoTi 超长（${biaoTi.length}）` }
  }
  const zhaiYaoYuan = 取文本(ding['zhaiYao'] ?? ding['zhai_yao'])
  const zhaiYao = zhaiYaoYuan === '' ? null : zhaiYaoYuan.slice(0, WenJianShengChengPeiZhi.zhaiYaoZuiDaZiShu)
  const yuanKuai = ding['kuai']
  if (!Array.isArray(yuanKuai) || yuanKuai.length === 0) {
    return { chengGong: false, yuanYin: '缺少 kuai 数组' }
  }
  if (yuanKuai.length > WenJianShengChengPeiZhi.kuaiZuiDaShu) {
    return { chengGong: false, yuanYin: `kuai 数量过多（${yuanKuai.length}）` }
  }
  const kuai: 内容块[] = []
  for (const [weiZhi, yuanKuaiXiang] of yuanKuai.entries()) {
    const jieGuo = 校验收敛块(yuanKuaiXiang, weiZhi + 1)
    if (typeof jieGuo === 'string') return { chengGong: false, yuanYin: jieGuo }
    kuai.push(jieGuo)
  }
  const 字数 = 计算正文字数(kuai)
  if (字数 > WenJianShengChengPeiZhi.zhengWenZuiDaZiShu) {
    return { chengGong: false, yuanYin: `正文超长（${字数} > ${WenJianShengChengPeiZhi.zhengWenZuiDaZiShu}）` }
  }
  if (格式 === 'xlsx') {
    const biaoGeShu = kuai.filter((kuaiXiang) => kuaiXiang.leiXing === 'biaoGe').length
    if (biaoGeShu < WenJianShengChengPeiZhi.biaoGeZuiShaoShu) {
      return { chengGong: false, yuanYin: '表格格式至少要有一个 biaoGe 块' }
    }
  }
  return { chengGong: true, neiRong: { biaoTi, zhaiYao, kuai } }
}

export function 渲染纯文本(neiRong: 文件内容): string {
  const hang: string[] = [neiRong.biaoTi]
  if (neiRong.zhaiYao) hang.push(neiRong.zhaiYao)
  for (const kuai of neiRong.kuai) {
    if (kuai.leiXing === 'xiaoJie' || kuai.leiXing === 'duanLuo') {
      hang.push(kuai.wenBen)
    } else if (kuai.leiXing === 'lieBiao') {
      hang.push(...kuai.xiang.map((xiang) => `- ${xiang}`))
    } else {
      hang.push(kuai.biaoTou.join('\t'))
      hang.push(...kuai.hang.map((hangXiang) => hangXiang.join('\t')))
    }
  }
  return hang.join('\n')
}
