import { shallowRef } from 'vue'
import type { RouteLocationNormalized } from 'vue-router'
import { fanYi, huoQuFanYi } from '@/config/翻译表'
import { chuFaCuoWuShangBao } from '@/utils/错误上报'

export const GuoDuChaoShiHaoMiao = 8000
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
let 入场阶段起点 = 0
let 入场进度快照 = 0

export interface 探针项 {
  时: number
  点: string
  banBen: number
  就绪: boolean
  进: number
  加: Record<string, unknown>
}

export const 探针: 探针项[] | null = import.meta.env.DEV ? [] : null
if (import.meta.env.DEV && 探针) (window as unknown as Record<string, unknown>).__过渡探针 = 探针

export function 记探针(点: string, banBen: number, 加: Record<string, unknown> = {}): void {
  if (!探针) return
  const 当 = guoDuZhuangTai.value
  探针.push({ 时: +performance.now().toFixed(1), 点, banBen, 就绪: !!当.jiuXu, 进: 入场进度快照, 加 })
  if (探针.length > 3000) 探针.shift()
}

export function 记入场进度(值: number): void {
  if (!Number.isFinite(值)) return
  入场进度快照 = Math.min(1, Math.max(0, 值))
  记探针('记入场进度', guoDuZhuangTai.value.banBen, { 值: +入场进度快照.toFixed(4) })
}

export function 取入场进度快照(): number {
  return 入场进度快照
}

export function 取入场阶段起点(): number {
  return 入场阶段起点
}

export function 取入场锚点(): number {
  const 当 = guoDuZhuangTai.value
  if (当.ruChangQiDian > 0) return 当.ruChangQiDian
  return 入场阶段起点
}

export function 首帧落锚(banBen: number, 时刻: number): boolean {
  const 当 = guoDuZhuangTai.value
  记探针('首帧落锚', banBen, { 段: 当.jieDuan, 当批: 当.banBen, 锚: 当.ruChangQiDian })
  if (当.banBen !== banBen || 当.jieDuan !== 'ruChang') return false
  if (当.ruChangQiDian > 0) return false
  if (!Number.isFinite(时刻) || 时刻 <= 0) return false
  guoDuZhuangTai.value = { ...当, ruChangQiDian: 时刻 }
  return true
}

interface YuQuJiaoJieJiLu {
  piCi: number
  zhi: unknown
}

const jiaoJieCun = new Map<string, YuQuJiaoJieJiLu>()

export function tuiJinLuYouPiCi(): number {
  luYouPiCi += 1
  return luYouPiCi
}

export function 取当前路由批次(): number {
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
let tuiChangDingShiQi: ReturnType<typeof setTimeout> | null = null

function qingChaoShiDingShiQi(): void {
  if (chaoShiDingShiQi === null) return
  clearTimeout(chaoShiDingShiQi)
  chaoShiDingShiQi = null
}

function qingTuiChangDingShiQi(): void {
  if (tuiChangDingShiQi === null) return
  clearTimeout(tuiChangDingShiQi)
  tuiChangDingShiQi = null
}

function anPaiTuiChangGuanBi(banBen: number, 起点: number): void {
  记探针('anPaiTuiChangGuanBi', banBen, { 起点 })
  qingTuiChangDingShiQi()
  tuiChangDingShiQi = setTimeout(
    () => {
      tuiChangDingShiQi = null
      const 当 = guoDuZhuangTai.value
      if (当.banBen !== banBen || 当.jieDuan !== 'tuiChang') return
      jieShuGuoDu(banBen)
    },
    Math.max(0, 起点 + GuoDuTuiChangHaoMiao + GuoDuTuiChangShouWeiHaoMiao - Date.now()),
  )
}

export function shouHuiTuiChangQiDian(banBen: number, 时刻: number): boolean {
  const 当 = guoDuZhuangTai.value
  if (当.banBen !== banBen || 当.jieDuan !== 'tuiChang') return false
  if (!Number.isFinite(时刻) || 时刻 <= 当.tuiChangQiDian) return false
  guoDuZhuangTai.value = { ...当, tuiChangQiDian: 时刻 }
  anPaiTuiChangGuanBi(banBen, 时刻)
  return true
}

function fangXiaJiuXuDengDai(): void {
  const tiJiao = jiuXuTiJiao
  jiuXuBanBen = 0
  jiuXuTiJiao = null
  tiJiao?.()
}

export function shangBaoJiuXu(banBen: number): void {
  const dangQian = guoDuZhuangTai.value
  记探针('shangBaoJiuXu', banBen, { 段: dangQian.jieDuan, 当批: dangQian.banBen, 已就绪: dangQian.jiuXu })
  if (dangQian.jieDuan === 'guanBi' || dangQian.banBen !== banBen) return
  if (dangQian.jiuXu) return
  guoDuZhuangTai.value = { ...dangQian, jiuXu: true }
  if (jiuXuBanBen === banBen) fangXiaJiuXuDengDai()
}

function dengDaiJiuXu(banBen: number): Promise<void> {
  记探针('dengDaiJiuXu', banBen, { 当批: guoDuZhuangTai.value.banBen, 就绪: guoDuZhuangTai.value.jiuXu })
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
  const 起点 = 取入场锚点()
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

async function tuiChuDengDai(banBen: number, piCi: number, buPaiChaoShi = false): Promise<void> {
  if (!buPaiChaoShi) anPaiChaoShiShangBao(banBen)
  await dengDaiJiuXu(banBen)
  qingChaoShiDingShiQi()
  const 剩余可见 = 入场阶段起点 + GuoDuRuChangZuiDuanHaoMiao - Date.now()
  if (剩余可见 > 0) await dengDaiHaoMiao(剩余可见)
  if (piCi !== luYouPiCi) return
  const dangQian = guoDuZhuangTai.value
  if (dangQian.banBen !== banBen || dangQian.jieDuan !== 'ruChang') return
  const tuiChangQiDian = Date.now()
  const yiBoFang = 取入场进度快照()
  guoDuZhuangTai.value = {
    jieDuan: 'tuiChang',
    wenAn: dangQian.wenAn,
    banBen,
    ruChangQiDian: dangQian.ruChangQiDian,
    tuiChangQiDian,
    tuiChangShiChang: GuoDuTuiChangHaoMiao,
    dongJieJinDu: yiBoFang,
    jiuXu: dangQian.jiuXu,
    chaoShi: dangQian.chaoShi,
  }
  anPaiTuiChangGuanBi(banBen, tuiChangQiDian)
}

export function jieShuGuoDu(banBen: number): void {
  if (guoDuZhuangTai.value.banBen !== banBen) return
  qingChaoShiDingShiQi()
  qingTuiChangDingShiQi()
  fangXiaJiuXuDengDai()
  入场阶段起点 = 0
  入场进度快照 = 0
  guoDuZhuangTai.value = guanBiZhuangTai()
}

export async function kaiShiLuYouYuQu(
  peiZhi: YuJiaZaiPeiZhi,
  to: RouteLocationNormalized,
): Promise<void> {
  const benCiPiCi = luYouPiCi
  const banBen = ++guoDuBanBen
  记探针('入场起批', banBen, { 段: guoDuZhuangTai.value.jieDuan })
  入场阶段起点 = Date.now()
  入场进度快照 = 0
  guoDuZhuangTai.value = {
    jieDuan: 'ruChang',
    wenAn: jieXiGuoDuWenAn(peiZhi.wenAn),
    banBen,
    ruChangQiDian: 0,
    tuiChangQiDian: 0,
    tuiChangShiChang: 0,
    dongJieJinDu: 0,
    jiuXu: false,
    chaoShi: false,
  }

  const renWuChengNuo = peiZhi.renWu.map((renWu) => faQiRenWu(renWu, to))
  if (peiZhi.zuJian) renWuChengNuo.push(faQiRenWu(peiZhi.zuJian, to))
  const quanBu = Promise.all(renWuChengNuo)
  记探针('预取挂起', banBen, { 任务数: renWuChengNuo.length })
  let 预取超时 = false
  await Promise.race([
    anJingHua(quanBu),
    dengDaiHaoMiao(GuoDuChaoShiHaoMiao).then(() => {
      预取超时 = true
    }),
  ])
  记探针('预取完成', banBen, { 超时: 预取超时 })
  if (预取超时) {
    chuFaCuoWuShangBao({
      leiBie: 'ziYuan',
      cuoWu: new Error('luYouYuQuChaoShi'),
      shiJianChuo: Date.now(),
      fuJia: { laiYuan: 'luYouYuQu', 任务数: renWuChengNuo.length },
    })
  }
  if (benCiPiCi !== luYouPiCi || guoDuZhuangTai.value.banBen !== banBen) return
  void tuiChuDengDai(banBen, benCiPiCi)
}

export function boFangYanShiGuoDu(
  moNiJiuXuHaoMiao = GuoDuRuChangZuiDuanHaoMiao,
  jiuXu?: Promise<unknown>,
): number {
  const banBen = ++guoDuBanBen
  入场阶段起点 = Date.now()
  guoDuZhuangTai.value = {
    jieDuan: 'ruChang',
    wenAn: jieXiGuoDuWenAn(undefined),
    banBen,
    ruChangQiDian: 入场阶段起点,
    tuiChangQiDian: 0,
    tuiChangShiChang: 0,
    dongJieJinDu: 0,
    jiuXu: false,
    chaoShi: false,
  }
  if (jiuXu) {
    void Promise.resolve(jiuXu)
      .catch(() => undefined)
      .then(() => {
        if (guoDuZhuangTai.value.banBen !== banBen) return
        shangBaoJiuXu(banBen)
      })
    void tuiChuDengDai(banBen, luYouPiCi, true)
    return banBen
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
  qingTuiChangDingShiQi()
  fangXiaJiuXuDengDai()
  入场阶段起点 = 0
  入场进度快照 = 0
  guoDuZhuangTai.value = guanBiZhuangTai()
}
