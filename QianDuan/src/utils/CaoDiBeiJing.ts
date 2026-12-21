import { caoDiPeiZhi, yingYongBanBen } from '@/config/站点配置'

interface CaoDiDiZhiCanShu {
  banBen?: string
  fenXiQiYong?: boolean
  xiangSuBiFengDing?: number
  caiYangJianGeMiao?: number
  zhenJianGeHaoMiao?: number
  chongShiShangXian?: number
  fuZhenSanWeiLunXunJianGeHaoMiao?: number
  fuZhenSanWeiChaoShiHaoMiao?: number
  zhunBeiChaoShiHaoMiao?: number
  zongChaoShiHaoMiao?: number
  yuReHaoMiao?: number
  zhuRuChaoShiHaoMiao?: number
  diaoShi?: boolean
}

const caoDiDiaoShiCanShu = 'caoDiDebug'

export function shiFouCaoDiDiaoShi(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return new URLSearchParams(window.location.search).get(caoDiDiaoShiCanShu) === '1'
  } catch {
    return false
  }
}

export function gouJianCaoDiDiZhi(canShu?: CaoDiDiZhiCanShu): string {
  const banBen = canShu?.banBen ?? yingYongBanBen
  const fenXi = (canShu?.fenXiQiYong ?? caoDiPeiZhi.fenXiQiYong) ? '1' : '0'
  const xiangSuBi = String(canShu?.xiangSuBiFengDing ?? caoDiPeiZhi.xiangSuBiFengDing)
  const caiYang = String(canShu?.caiYangJianGeMiao ?? caoDiPeiZhi.fenXiCaiYangZuiXiaoJianGeMiao)
  const zhenJianGe = String(canShu?.zhenJianGeHaoMiao ?? caoDiPeiZhi.zuiXiaoZhenJianGeHaoMiao)
  const chongShi = String(canShu?.chongShiShangXian ?? caoDiPeiZhi.tieTuZuiDaChongShiCiShu)
  const lunXun = String(
    canShu?.fuZhenSanWeiLunXunJianGeHaoMiao ?? caoDiPeiZhi.fuZhenSanWeiLunXunJianGeHaoMiao,
  )
  const fuZhenChaoShi = String(
    canShu?.fuZhenSanWeiChaoShiHaoMiao ?? caoDiPeiZhi.fuZhenSanWeiChaoShiHaoMiao,
  )
  const zhunBeiChaoShi = String(
    canShu?.zhunBeiChaoShiHaoMiao ?? caoDiPeiZhi.caoDiZhunBeiChaoShiHaoMiao,
  )
  const zongChaoShi = String(
    canShu?.zongChaoShiHaoMiao ?? caoDiPeiZhi.caoDiZhunBeiZongChaoShiHaoMiao,
  )
  const yuReHaoMiao = String(canShu?.yuReHaoMiao ?? caoDiPeiZhi.caoDiYuReHaoMiao)
  const suoFang = encodeURIComponent(banBen)
  const biLi = encodeURIComponent(xiangSuBi)
  const zhuRuChaoShi = String(canShu?.zhuRuChaoShiHaoMiao ?? caoDiPeiZhi.caoDiZhuRuChaoShiHaoMiao)
  const diaoShi = (canShu?.diaoShi ?? shiFouCaoDiDiaoShi()) ? '1' : '0'
  return `/grass-bg/grass-bg.html?v=${suoFang}&fenXi=${fenXi}&xiangSuBi=${biLi}&caiYangMiao=${encodeURIComponent(caiYang)}&zhenJianGe=${encodeURIComponent(zhenJianGe)}&chongShi=${encodeURIComponent(chongShi)}&fuZhenLunXun=${encodeURIComponent(lunXun)}&fuZhenChaoShi=${encodeURIComponent(fuZhenChaoShi)}&zhunBeiChaoShi=${encodeURIComponent(zhunBeiChaoShi)}&zongChaoShi=${encodeURIComponent(zongChaoShi)}&yuReHaoMiao=${encodeURIComponent(yuReHaoMiao)}&zhuRuChaoShi=${encodeURIComponent(zhuRuChaoShi)}&diaoShi=${diaoShi}`
}
