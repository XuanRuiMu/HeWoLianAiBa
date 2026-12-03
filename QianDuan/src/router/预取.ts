import { shallowRef } from 'vue'
import type { RouteLocationNormalized } from 'vue-router'
import { fanYi, huoQuFanYi } from '@/config/翻译表'
import { chuFaCuoWuShangBao } from '@/utils/错误上报'

export const JingSuHaoMiao = 60
export const GuoDuChaoShiHaoMiao = 8000
export const GuoDuRuChangHaoMiao = 1000
export const GuoDuRuChangZuiDuanHaoMiao = 620
export const GuoDuTuiChangHaoMiao = 420
export const GuoDuChaoShiTuiChangHaoMiao = 900
export const GuoDuTuiChangShouWeiHaoMiao = 120

export type YuQuRenWu = (to: RouteLocationNormalized) => unknown

export interface YuJiaZaiPeiZhi {
  wenAn?: string
  renWu: YuQuRenWu[]
  zuJian?: () => Promise<unknown>
}

export type GuoDuJieDuan = 'guanBi' | 'ruChang' | 'tuiChang'

export interface GuoDuZhuangTai {
  jieDuan: GuoDuJieDuan
  wenAn: string
  banBen: number
  ruChangQiDian: number
  tuiChangQiDian: number
  tuiChangShiChang: number
  dongJieJinDu: number
  jiuXu: boolean
  chaoShi: boolean
}

const GuoDuWenAnFenLei = 'guoDuZaiRu' as const

let guoDuBanBen = 0

function guanBiZhuangTai(): GuoDuZhuangTai {
  return {
    jieDuan: 'guanBi',
    wenAn: '',
    banBen: guoDuBanBen,
    ruChangQiDian: 0,
    tuiChangQiDian: 0,
    tuiChangShiChang: 0,
    dongJieJinDu: 0,
    jiuXu: false,
    chaoShi: false,
  }
}

export const guoDuZhuangTai = shallowRef<GuoDuZhuangTai>(guanBiZhuangTai())

let luYouPiCi = 0

interface YuQuJiaoJieJiLu {
  piCi: number
  zhi: unknown
}

const jiaoJieCun = new Map<string, YuQuJiaoJieJiLu>()

export function tuiJinLuYouPiCi(): number {
  luYouPiCi += 1
  return luYouPiCi
}

export function jieXiGuoDuWenAn(wenAn: unknown): string {
  const ziDian = fanYi[GuoDuWenAnFenLei] as Record<string, string>
  if (typeof wenAn === 'string' && wenAn in ziDian) return ziDian[wenAn]
  return huoQuFanYi(GuoDuWenAnFenLei, 'moRen')
}

export function anJingHua<T>(chengNuo: Promise<T>): Promise<T> {
  void chengNuo.catch(() => undefined)
  return chengNuo
}

export function cunYuQuJiaoJie(luYouMing: unknown, zhi: unknown): void {
  if (typeof luYouMing !== 'string' || !luYouMing) return
  jiaoJieCun.set(luYouMing, { piCi: luYouPiCi, zhi })
}

export function quYuQuJiaoJie<T>(luYouMing: unknown): T | null {
  if (typeof luYouMing !== 'string' || !luYouMing) return null
  const jiLu = jiaoJieCun.get(luYouMing)
  if (!jiLu) return null
  jiaoJieCun.delete(luYouMing)
  if (jiLu.piCi !== luYouPiCi) return null
  return jiLu.zhi as T
}

export function dengDaiHaoMiao(haoMiao: number): Promise<void> {
  return new Promise((jieJue) => {
    setTimeout(jieJue, haoMiao)
  })
}

function faQiRenWu(renWu: YuQuRenWu, to: RouteLocationNormalized): Promise<unknown> {
  return Promise.resolve()
    .then(() => renWu(to))
    .catch((cuoWu: unknown) => {
      chuFaCuoWuShangBao({
        leiBie: 'chengNuo',
        cuoWu,
        shiJianChuo: Date.now(),
        fuJia: { laiYuan: 'luYouYuQu' },
      })
      return null
    })
}

let jiuXuBanBen = 0
let jiuXuTiJiao: (() => void) | null = null
let chaoShiDingShiQi: ReturnType<typeof setTimeout> | null = null

function qingChaoShiDingShiQi(): void {
  if (chaoShiDingShiQi === null) return
  clearTimeout(chaoShiDingShiQi)
  chaoShiDingShiQi = null
}

function fangXiaJiuXuDengDai(): void {
  const tiJiao = jiuXuTiJiao
  jiuXuBanBen = 0
  jiuXuTiJiao = null
  tiJiao?.()
}

export function shangBaoJiuXu(banBen: number): void {
  const dangQian = guoDuZhuangTai.value
  if (dangQian.jieDuan === 'guanBi' || dangQian.banBen !== banBen) return
  if (dangQian.jiuXu) return
  guoDuZhuangTai.value = { ...dangQian, jiuXu: true }
  if (jiuXuBanBen === banBen) fangXiaJiuXuDengDai()
}

function dengDaiJiuXu(banBen: number): Promise<void> {
  if (guoDuZhuangTai.value.banBen === banBen && guoDuZhuangTai.value.jiuXu) {
    return Promise.resolve()
  }
  fangXiaJiuXuDengDai()
  return new Promise<void>((jieJue) => {
    jiuXuBanBen = banBen
    jiuXuTiJiao = jieJue
  })
}

function anPaiChaoShiShangBao(banBen: number): void {
  qingChaoShiDingShiQi()
  const 起点 = guoDuZhuangTai.value.ruChangQiDian
  chaoShiDingShiQi = setTimeout(
    () => {
      chaoShiDingShiQi = null
      const dangQian = guoDuZhuangTai.value
      if (dangQian.banBen !== banBen || dangQian.jieDuan !== 'ruChang' || dangQian.jiuXu) return
      guoDuZhuangTai.value = { ...dangQian, chaoShi: true }
      chuFaCuoWuShangBao({
        leiBie: 'ziYuan',
        cuoWu: new Error('guoDuJiuXuChaoShi'),
        shiJianChuo: Date.now(),
        fuJia: { laiYuan: 'guoDuJiuXu', wenAn: dangQian.wenAn },
      })
    },
    Math.max(0, 起点 + GuoDuChaoShiHaoMiao - Date.now()),
  )
}

async function tuiChuDengDai(banBen: number, piCi: number): Promise<void> {
  const 起点 = guoDuZhuangTai.value.ruChangQiDian
  anPaiChaoShiShangBao(banBen)
  await Promise.all([
    dengDaiHaoMiao(Math.max(0, 起点 + GuoDuTuiChangShouWeiHaoMiao - Date.now())),
    dengDaiJiuXu(banBen),
  ])
  qingChaoShiDingShiQi()
  if (piCi !== luYouPiCi) return
  const dangQian = guoDuZhuangTai.value
  if (dangQian.banBen !== banBen || dangQian.jieDuan !== 'ruChang') return
  const tuiChangQiDian = Date.now()
  const yiBoFang = Math.min(
    Math.max(0, tuiChangQiDian - dangQian.ruChangQiDian),
    GuoDuRuChangHaoMiao,
  )
  guoDuZhuangTai.value = {
    jieDuan: 'tuiChang',
    wenAn: dangQian.wenAn,
    banBen,
    ruChangQiDian: dangQian.ruChangQiDian,
    tuiChangQiDian,
    tuiChangShiChang: GuoDuTuiChangHaoMiao,
    dongJieJinDu: yiBoFang / GuoDuRuChangHaoMiao,
    jiuXu: dangQian.jiuXu,
    chaoShi: dangQian.chaoShi,
  }
  void dengDaiHaoMiao(GuoDuTuiChangHaoMiao + GuoDuTuiChangShouWeiHaoMiao).then(() =>
    jieShuGuoDu(banBen),
  )
}

export function jieShuGuoDu(banBen: number): void {
  if (guoDuZhuangTai.value.banBen !== banBen) return
  qingChaoShiDingShiQi()
  fangXiaJiuXuDengDai()
  guoDuZhuangTai.value = guanBiZhuangTai()
}

export async function kaiShiLuYouYuQu(
  peiZhi: YuJiaZaiPeiZhi,
  to: RouteLocationNormalized,
): Promise<void> {
  const renWuChengNuo = peiZhi.renWu.map((renWu) => faQiRenWu(renWu, to))
  if (peiZhi.zuJian) renWuChengNuo.push(faQiRenWu(peiZhi.zuJian, to))
  const quanBu = Promise.all(renWuChengNuo)
  const yiJiuXu = await Promise.race([
    quanBu.then(() => true),
    dengDaiHaoMiao(JingSuHaoMiao).then(() => false),
  ])
  const benCiPiCi = luYouPiCi
  if (yiJiuXu || benCiPiCi !== luYouPiCi) {
    if (guoDuZhuangTai.value.jieDuan !== 'guanBi') guoDuZhuangTai.value = guanBiZhuangTai()
    return
  }

  const banBen = ++guoDuBanBen
  const ruChangQiDian = Date.now()
  guoDuZhuangTai.value = {
    jieDuan: 'ruChang',
    wenAn: jieXiGuoDuWenAn(peiZhi.wenAn),
    banBen,
    ruChangQiDian,
    tuiChangQiDian: 0,
    tuiChangShiChang: 0,
    dongJieJinDu: 0,
    jiuXu: false,
    chaoShi: false,
  }

  void anJingHua(quanBu)
  void tuiChuDengDai(banBen, benCiPiCi)
}

export function boFangYanShiGuoDu(moNiJiuXuHaoMiao = GuoDuRuChangZuiDuanHaoMiao): number {
  const banBen = ++guoDuBanBen
  guoDuZhuangTai.value = {
    jieDuan: 'ruChang',
    wenAn: jieXiGuoDuWenAn(undefined),
    banBen,
    ruChangQiDian: Date.now(),
    tuiChangQiDian: 0,
    tuiChangShiChang: 0,
    dongJieJinDu: 0,
    jiuXu: false,
    chaoShi: false,
  }
  void dengDaiHaoMiao(moNiJiuXuHaoMiao).then(() => {
    if (guoDuZhuangTai.value.banBen !== banBen) return
    shangBaoJiuXu(banBen)
    void tuiChuDengDai(banBen, luYouPiCi)
  })
  return banBen
}

export function zhongZhiYuQu(): void {
  luYouPiCi += 1
  jiaoJieCun.clear()
  fangXiaJiuXuDengDai()
  guoDuZhuangTai.value = guanBiZhuangTai()
}
