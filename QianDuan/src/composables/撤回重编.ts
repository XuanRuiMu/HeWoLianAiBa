import { ref, type Ref } from 'vue'
import { huoQuFanYi } from '../config/翻译表'
import { XiaoXiPeiZhi } from '../config/消息配置'

export function huoQuCheHuiChongBianShiXian(leiXing: string): number {
  if (leiXing === 'wenJian') return XiaoXiPeiZhi.wenJianCheHuiShiXian
  return XiaoXiPeiZhi.cheHuiShiXian
}

export function shiKeChongBianLeiXing(leiXing: string): boolean {
  return leiXing === 'wenben' || leiXing === 'tuPian'
}

export function shiKeChongBian(
  leiXing: string,
  faSongShiJianChuo: number | null | undefined,
  xiaoZhunShiKe: number | null | undefined,
  shiBenRen: boolean = true,
): boolean {
  if (!shiBenRen) return false
  if (!shiKeChongBianLeiXing(leiXing)) return false
  if (
    typeof faSongShiJianChuo !== 'number' ||
    !Number.isFinite(faSongShiJianChuo) ||
    faSongShiJianChuo <= 0
  ) {
    return false
  }
  if (
    typeof xiaoZhunShiKe !== 'number' ||
    !Number.isFinite(xiaoZhunShiKe) ||
    xiaoZhunShiKe < 0
  ) {
    return false
  }
  return xiaoZhunShiKe - faSongShiJianChuo <= huoQuCheHuiChongBianShiXian(leiXing)
}

export interface ShiJianXiaoZhunQi {
  duQu: () => number
  shouDao: (fuWuQiHaoMiao: number | null | undefined) => void
  tuiJin: (haoMiao: number) => void
}

export function chuangJianShiJianXiaoZhunQi(
  fuWuQiShiKeHaoMiao: number | null | undefined,
  benDiXingNengHaoMiao: number = typeof performance !== 'undefined' ? performance.now() : 0,
): ShiJianXiaoZhunQi {
  const youXiaoFuWuQi =
    typeof fuWuQiShiKeHaoMiao === 'number' && Number.isFinite(fuWuQiShiKeHaoMiao)
      ? fuWuQiShiKeHaoMiao
      : null
  let jiZhunXingNeng =
    typeof benDiXingNengHaoMiao === 'number' && Number.isFinite(benDiXingNengHaoMiao)
      ? Math.max(0, benDiXingNengHaoMiao)
      : 0
  let jiZhunFuWuQi = youXiaoFuWuQi ?? 0
  let yiJingTuiJin = 0
  let youXiao = youXiaoFuWuQi !== null
  let zuiDaYiDu = youXiaoFuWuQi ?? 0

  function duQu(): number {
    if (!youXiao) return Number.NaN
    const xingNeng = typeof performance !== 'undefined' ? performance.now() : 0
    const zengLiang = Math.max(0, xingNeng - jiZhunXingNeng)
    const zhi = jiZhunFuWuQi + yiJingTuiJin + zengLiang
    if (zhi > zuiDaYiDu) zuiDaYiDu = zhi
    return zuiDaYiDu
  }

  function shouDao(fuWuQiHaoMiao: number | null | undefined): void {
    if (typeof fuWuQiHaoMiao !== 'number' || !Number.isFinite(fuWuQiHaoMiao)) return
    jiZhunXingNeng = typeof performance !== 'undefined' ? performance.now() : 0
    jiZhunFuWuQi = fuWuQiHaoMiao
    yiJingTuiJin = 0
    youXiao = true
    if (fuWuQiHaoMiao > zuiDaYiDu) zuiDaYiDu = fuWuQiHaoMiao
  }

  function tuiJin(haoMiao: number): void {
    if (!youXiao) return
    if (typeof haoMiao !== 'number' || !Number.isFinite(haoMiao) || haoMiao < 0) return
    yiJingTuiJin += haoMiao
  }

  return { duQu, shouDao, tuiJin }
}

export const ChongBianYuanWenShangXian = 50

export interface CheHuiChongBianXiaoXi {
  id: string
  lei_xing: string
  shi_jian_chuo: number
  yi_che_hui?: boolean
}

export interface CheHuiChongBianYuanWen {
  yuanWen: string
  fuWuQiShiJianChuo: number | null
}

export interface CheHuiChongBianYiLai {
  huoQuYuanWen: (xiaoXiId: string) => Promise<CheHuiChongBianYuanWen>
  huoQuFuWuQiShiJianChuo?: () => Promise<number | null>
  sheZhiCuoWu?: (xinXi: string) => void
}

export interface CheHuiChongBian {
  keYongJiHe: Ref<Set<string>>
  xiaoZhunYouXiao: () => boolean
  xiaoZhunShiKe: () => number | null
  shuaXinShiJianXiaoZhun: (fuWuQiHaoMiao: number | null | undefined) => void
  jiLuKeChongBian: (xiaoXi: CheHuiChongBianXiaoXi, shiBenRen: boolean, shiBenDi?: boolean) => void
  jiLuChongBianYuanWen: (xiaoXiId: string, yuanWen: string) => void
  quChongBianYuanWen: (xiaoXiId: string) => Promise<string | null>
  qingKong: () => void
}

function dangQianXingNengHaoMiao(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

export function chuangJianCheHuiChongBian(yiLai: CheHuiChongBianYiLai): CheHuiChongBian {
  const keYongJiHe = ref(new Set<string>())
  const yuanWenJiLu = new Map<string, string>()
  const yuanWenZaiTu = new Map<string, Promise<string | null>>()
  let shiJianXiaoZhunQi = chuangJianShiJianXiaoZhunQi(null)
  let shangCiXiaoZhunXingNengHaoMiao: number | null = null
  let zaiTuXiaoZhun: Promise<number | null> | null = null
  let daiXiaoZhunLieBiao: Array<{ xiaoXi: CheHuiChongBianXiaoXi; shiBenRen: boolean }> = []

  function xiaoZhunYouXiao(): boolean {
    if (shangCiXiaoZhunXingNengHaoMiao === null) return false
    const jiGeHaoMiao = Math.max(XiaoXiPeiZhi.cheHuiShiXian, XiaoXiPeiZhi.wenJianCheHuiShiXian)
    return dangQianXingNengHaoMiao() - shangCiXiaoZhunXingNengHaoMiao <= jiGeHaoMiao + 60_000
  }

  function xiaoZhunShiKe(): number | null {
    return xiaoZhunYouXiao() ? shiJianXiaoZhunQi.duQu() : null
  }

  function panXiaoXi(xiaoXi: CheHuiChongBianXiaoXi, shiBenRen: boolean, shiBenDi = false): void {
    const jian = xiaoXi.id
    if (!jian) return
    const keYong =
      xiaoXi.yi_che_hui === true &&
      shiBenRen &&
      (shiBenDi
        ? shiKeChongBian(xiaoXi.lei_xing, xiaoXi.shi_jian_chuo, Date.now(), true)
        : xiaoZhunYouXiao() &&
          shiKeChongBian(xiaoXi.lei_xing, xiaoXi.shi_jian_chuo, shiJianXiaoZhunQi.duQu(), true))
    if (keYong) keYongJiHe.value.add(jian)
    else keYongJiHe.value.delete(jian)
  }

  function jiLuDaiXiaoZhun(xiaoXi: CheHuiChongBianXiaoXi, shiBenRen: boolean): void {
    const yiCun = daiXiaoZhunLieBiao.findIndex((xiang) => xiang.xiaoXi.id === xiaoXi.id)
    if (yiCun !== -1) daiXiaoZhunLieBiao.splice(yiCun, 1)
    daiXiaoZhunLieBiao.push({ xiaoXi, shiBenRen })
    while (daiXiaoZhunLieBiao.length > ChongBianYuanWenShangXian) daiXiaoZhunLieBiao.shift()
  }

  function buPanDaiXiaoZhun(): void {
    if (daiXiaoZhunLieBiao.length === 0) return
    const dai = daiXiaoZhunLieBiao
    daiXiaoZhunLieBiao = []
    for (const xiang of dai) panXiaoXi(xiang.xiaoXi, xiang.shiBenRen)
  }

  function shuaXinShiJianXiaoZhun(fuWuQiHaoMiao: number | null | undefined): void {
    if (typeof fuWuQiHaoMiao !== 'number' || !Number.isFinite(fuWuQiHaoMiao)) return
    shiJianXiaoZhunQi.shouDao(fuWuQiHaoMiao)
    shangCiXiaoZhunXingNengHaoMiao = dangQianXingNengHaoMiao()
    buPanDaiXiaoZhun()
  }

  function queBaoShiJianXiaoZhun(): void {
    if (xiaoZhunYouXiao()) return
    const laQu = yiLai.huoQuFuWuQiShiJianChuo
    if (!laQu || zaiTuXiaoZhun) return
    zaiTuXiaoZhun = (async (): Promise<number | null> => {
      try {
        const haoMiao = await laQu()
        if (typeof haoMiao === 'number' && Number.isFinite(haoMiao)) {
          shuaXinShiJianXiaoZhun(haoMiao)
          return haoMiao
        }
        return null
      } catch {
        return null
      } finally {
        zaiTuXiaoZhun = null
      }
    })()
  }

  function jiLuKeChongBian(xiaoXi: CheHuiChongBianXiaoXi, shiBenRen: boolean, shiBenDi = false): void {
    if (!xiaoXi || !xiaoXi.id) return
    if (shiBenDi) {
      panXiaoXi(xiaoXi, shiBenRen, true)
      return
    }
    if (!xiaoZhunYouXiao()) {
      jiLuDaiXiaoZhun(xiaoXi, shiBenRen)
      queBaoShiJianXiaoZhun()
      return
    }
    panXiaoXi(xiaoXi, shiBenRen)
  }

  function jiLuChongBianYuanWen(xiaoXiId: string, yuanWen: string): void {
    if (!xiaoXiId || typeof yuanWen !== 'string') return
    jianCunYuanWen(xiaoXiId, yuanWen)
  }

  function jianCunYuanWen(xiaoXiId: string, yuanWen: string): void {
    yuanWenJiLu.set(xiaoXiId, yuanWen)
    while (yuanWenJiLu.size > ChongBianYuanWenShangXian) {
      const zuiJiu = yuanWenJiLu.keys().next().value
      if (!zuiJiu || zuiJiu === xiaoXiId) break
      yuanWenJiLu.delete(zuiJiu)
    }
  }

  async function quChongBianYuanWen(xiaoXiId: string): Promise<string | null> {
    if (!xiaoXiId || !keYongJiHe.value.has(xiaoXiId)) return null
    const yiCun = yuanWenJiLu.get(xiaoXiId)
    if (typeof yiCun === 'string') return yiCun
    const zaiTu = yuanWenZaiTu.get(xiaoXiId)
    if (zaiTu) return zaiTu
    const renWu = (async (): Promise<string | null> => {
      try {
        const jieGuo = await yiLai.huoQuYuanWen(xiaoXiId)
        shuaXinShiJianXiaoZhun(jieGuo.fuWuQiShiJianChuo)
        if (!keYongJiHe.value.has(xiaoXiId)) return null
        const yuanWen = typeof jieGuo.yuanWen === 'string' ? jieGuo.yuanWen : ''
        jianCunYuanWen(xiaoXiId, yuanWen)
        return yuanWen
      } catch {
        yiLai.sheZhiCuoWu?.(huoQuFanYi('liaoTian', 'chongBianQuYuanWenShiBai'))
        return null
      } finally {
        yuanWenZaiTu.delete(xiaoXiId)
      }
    })()
    yuanWenZaiTu.set(xiaoXiId, renWu)
    return renWu
  }

  function qingKong(): void {
    keYongJiHe.value = new Set<string>()
    yuanWenJiLu.clear()
    yuanWenZaiTu.clear()
    daiXiaoZhunLieBiao = []
    shiJianXiaoZhunQi = chuangJianShiJianXiaoZhunQi(null)
    shangCiXiaoZhunXingNengHaoMiao = null
    zaiTuXiaoZhun = null
  }

  return {
    keYongJiHe,
    xiaoZhunYouXiao,
    xiaoZhunShiKe,
    shuaXinShiJianXiaoZhun,
    jiLuKeChongBian,
    jiLuChongBianYuanWen,
    quChongBianYuanWen,
    qingKong,
  }
}
