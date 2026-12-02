import { BiaoQingQingXuGuanJianCi, 表情包标记 } from '../config/表情包配置'
import { 微信表情按情绪 } from './表情码表'
import { 解析表情 } from './表情标记'
import { 取全部启用, 按短名查, type 表情包条目 } from './表情包库'

export type JieXiLaiYuan = '图库' | '微信表情' | '未命中'

export type JieXiFangShi = '精确' | '归一' | '微信名' | '唯一子串' | '未命中'

export interface JieXiJieGuo {
  laiYuan: JieXiLaiYuan
  duanMing: string
  mingCheng: string
  jieXiFangShi: JieXiFangShi
  shuoMing: string
  tiaoMu: 表情包条目 | null
}

const 包裹左侧 = /^[\s[【（(「『"'《]+/u

const 包裹右侧 = /[\s\]】）)」』"'》]+$/u

const 尾部标点 = /[。．.,，!！?？~～…、;；:：]+$/u

const 连续空白 = /\s+/gu

export function 归一短名(yuan: string): string {
  if (typeof yuan !== 'string') return ''
  const quBao = yuan.trim().replace(包裹左侧, '').replace(包裹右侧, '')
  const quMaoHao = quBao.replace(/：/gu, ':').replace(尾部标点, '')
  return quMaoHao.replace(连续空白, ' ').trim()
}

function tuKu(tiaoMu: 表情包条目, fangShi: JieXiFangShi, shuoMing = ''): JieXiJieGuo {
  return {
    laiYuan: '图库',
    duanMing: tiaoMu.duanMing,
    mingCheng: '',
    jieXiFangShi: fangShi,
    shuoMing,
    tiaoMu,
  }
}

function weiXin(mingCheng: string, fangShi: JieXiFangShi = '微信名'): JieXiJieGuo {
  return {
    laiYuan: '微信表情',
    duanMing: '',
    mingCheng,
    jieXiFangShi: fangShi,
    shuoMing: '',
    tiaoMu: null,
  }
}

function weiMingZhong(shuoMing: string): JieXiJieGuo {
  return {
    laiYuan: '未命中',
    duanMing: '',
    mingCheng: '',
    jieXiFangShi: '未命中',
    shuoMing,
    tiaoMu: null,
  }
}

function zhaoWeiYiZiChuan(quanBu: 表情包条目[], chaXun: string): 表情包条目[] {
  if (chaXun === '') return []
  const zhengXiang = quanBu.filter((tiaoMu) => tiaoMu.duanMing.includes(chaXun))
  const fanXiang = chaXun.length >= 表情包标记.fanXiangZiChuanZuiXiaoChang ? quanBu.filter((tiaoMu) => chaXun.includes(tiaoMu.duanMing)) : []
  const jieGuo: 表情包条目[] = []
  const yiJian = new Set<string>()
  for (const tiaoMu of [...zhengXiang, ...fanXiang]) {
    if (yiJian.has(tiaoMu.duanMing)) continue
    yiJian.add(tiaoMu.duanMing)
    jieGuo.push(tiaoMu)
  }
  return jieGuo
}

export function 推断情绪(wenBen: string): string {
  const jianHua = typeof wenBen === 'string' ? wenBen.trim() : ''
  if (jianHua === '') return ''
  for (const [qingXu, guanJianCi] of Object.entries(BiaoQingQingXuGuanJianCi)) {
    if (guanJianCi.some((ci) => jianHua.includes(ci))) return qingXu
  }
  return ''
}

export function 未命中兜底表情(wenBen: string): string {
  const qingXu = 推断情绪(wenBen)
  return 微信表情按情绪(qingXu) ?? ''
}

export async function 解析短名(yuan: string): Promise<JieXiJieGuo> {
  const yuanShi = typeof yuan === 'string' ? yuan.trim() : ''
  if (yuanShi === '') return weiMingZhong('空短名')

  const jingQue = await 按短名查(yuanShi)
  if (jingQue) return tuKu(jingQue, '精确')

  const guiYi = 归一短名(yuanShi)
  if (guiYi !== '' && guiYi !== yuanShi) {
    const guiYiTiaoMu = await 按短名查(guiYi)
    if (guiYiTiaoMu) return tuKu(guiYiTiaoMu, '归一', `归一自:${yuanShi}`)
  }

  const biaoQing = 解析表情(guiYi !== '' ? guiYi : yuanShi)
  if (biaoQing && biaoQing.laiYuan === '微信') return weiXin(biaoQing.mingCheng)

  if (/^emoji/iu.test(guiYi !== '' ? guiYi : yuanShi)) return weiMingZhong('emoji 走表情标记，不走表情包')

  const quanBu = await 取全部启用()
  const ziChuanMingZhong = zhaoWeiYiZiChuan(quanBu, guiYi !== '' ? guiYi : yuanShi)
  if (ziChuanMingZhong.length === 1) return tuKu(ziChuanMingZhong[0], '唯一子串')
  if (ziChuanMingZhong.length > 1) return weiMingZhong(`多义:${ziChuanMingZhong.length}`)

  return weiMingZhong('图库与微信表情都没有')
}
