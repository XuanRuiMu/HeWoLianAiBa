import { huoQuFanYi } from '../config/翻译表'
import { 是可识别性别, 解析性别, type 性别内部形态 } from './性别'

export interface YanZhengJieGuo {
  heFa: boolean
  xiaoXi?: string
}

const ShouJiHaoZhengZe = /^1[3-9]\d{9}$/
const YongHuMingTeShuZiFu = /[!@#$%^&*()+=[\]{}|\\:;"'<>?/~`]/
const YONG_HU_MING_ZUI_XIAO = 1
const YONG_HU_MING_ZUI_DA = 30
const LIAO_TIAN_NEI_RONG_ZUI_DA = 500

export function yanZhengShouJiHao(zhi: unknown): YanZhengJieGuo {
  if (typeof zhi === 'string' && ShouJiHaoZhengZe.test(zhi)) {
    return { heFa: true }
  }
  return { heFa: false, xiaoXi: huoQuFanYi('renZheng', 'shouJiHaoGeShiCuoWu') }
}

export function yanZhengYongHuMing(zhi: unknown): YanZhengJieGuo {
  if (typeof zhi !== 'string') {
    return { heFa: false, xiaoXi: huoQuFanYi('renZheng', 'yongHuMingTeShuZiFu') }
  }
  const qingLi = zhi.trim()
  if (qingLi.length < YONG_HU_MING_ZUI_XIAO || qingLi.length > YONG_HU_MING_ZUI_DA) {
    return { heFa: false, xiaoXi: huoQuFanYi('renZheng', 'yongHuMingChangDuCuoWu') }
  }
  if (YongHuMingTeShuZiFu.test(qingLi)) {
    return { heFa: false, xiaoXi: huoQuFanYi('renZheng', 'yongHuMingTeShuZiFu') }
  }
  return { heFa: true }
}

export function guiYiXingBie(zhi: unknown): 性别内部形态 | null {
  return 解析性别(zhi)
}

export function yanZhengXingBie(zhi: unknown): YanZhengJieGuo {
  if (是可识别性别(zhi)) {
    return { heFa: true }
  }
  return { heFa: false, xiaoXi: huoQuFanYi('anQuan', 'shenFenBuHeFa') }
}

export function yanZhengLiaoTianNeiRong(zhi: unknown): YanZhengJieGuo {
  if (typeof zhi === 'string' && zhi.length > 0 && zhi.length <= LIAO_TIAN_NEI_RONG_ZUI_DA) {
    return { heFa: true }
  }
  if (typeof zhi === 'string' && zhi.length > LIAO_TIAN_NEI_RONG_ZUI_DA) {
    return { heFa: false, xiaoXi: huoQuFanYi('liaoTian', 'xiaoXiNeiRongGuoChang') }
  }
  return { heFa: false, xiaoXi: huoQuFanYi('liaoTian', 'xiaoXiNeiRongWeiKong') }
}

const MiMaZuiDaChangDu = 72
const MiMaZiFuZhengZe = /^[!-~]+$/

export function yanZhengMiMa(zhi: unknown): YanZhengJieGuo {
  if (typeof zhi !== 'string' || zhi.length === 0) {
    return { heFa: false, xiaoXi: huoQuFanYi('renZheng', 'miMaKong') }
  }
  if (!MiMaZiFuZhengZe.test(zhi) || zhi.length > MiMaZuiDaChangDu) {
    return { heFa: false, xiaoXi: huoQuFanYi('renZheng', 'miMaZiFuBuHeFa') }
  }
  return { heFa: true }
}

const NIAN_LING_ZUI_XIAO = 0
const NIAN_LING_ZUI_DA = 100

export function guiYiNianLing(zhi: unknown): string {
  if (zhi === null || zhi === undefined) return ''
  const wenBen = String(zhi).trim()
  if (!wenBen) return ''
  const shu = Number(wenBen)
  if (!Number.isFinite(shu)) return ''
  return String(Math.max(NIAN_LING_ZUI_XIAO, Math.min(NIAN_LING_ZUI_DA, Math.round(shu))))
}
