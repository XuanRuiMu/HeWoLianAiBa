export const yingYongBanBen = '5.10'

export const shengChengJiaoSeChaoShiHaoMiao = 120000

export const DaoHangPeiZhi = {
  biaoTiZuiXiaoKuanDu: 88,
  biaoTiShouNaKuanDu: 260,
  anNiuChiCun: 36,
  neiJianGe: 8,
  lieJianGe: 12,
  banBenKuanDu: 62,
  junShiKuanDu: 96,
  yongHuKuanDu: 116,
} as const

interface CaoDiPeiZhi {
  fenXiQiYong: boolean
  pingBiYuMing: readonly string[]
  xiangSuBiFengDing: number
  zuiXiaoZhenJianGeHaoMiao: number
  tieTuZuiDaChongShiCiShu: number
  fenXiCaiYangZuiXiaoJianGeMiao: number
  beiJingZuiDaChongShiCiShu: number
  beiJingChongShiDengDaiHaoMiao: number
  beiJingJiuXuChaoShiHaoMiao: number
  caoDiZhunBeiChaoShiHaoMiao: number
  caoDiZhunBeiZongChaoShiHaoMiao: number
  caoDiYuReHaoMiao: number
  beiJingKongXianChaoShiHaoMiao: number
  beiJingKongXianTuiJiHaoMiao: number
  fuZhenSanWeiLunXunJianGeHaoMiao: number
  fuZhenSanWeiChaoShiHaoMiao: number
  luoPanZhiZhenYouXianHaoMiao: number
  caoDiGuoDuDengDaiHaoMiao: number
  caoDiShouCiYanChiHaoMiao: number
  caoDiZhuRuChaoShiHaoMiao: number
  caoDiGuoDuYiZhiShangXianHaoMiao: number
}

export const caoDiPeiZhi: CaoDiPeiZhi = {
  fenXiQiYong: false,
  pingBiYuMing: ['ingest.analytics.invantis.tech'],
  xiangSuBiFengDing: 1.25,
  zuiXiaoZhenJianGeHaoMiao: 33,
  tieTuZuiDaChongShiCiShu: 5,
  fenXiCaiYangZuiXiaoJianGeMiao: 60,
  beiJingZuiDaChongShiCiShu: 1,
  beiJingChongShiDengDaiHaoMiao: 2000,
  beiJingJiuXuChaoShiHaoMiao: 100000,
  caoDiZhunBeiChaoShiHaoMiao: 30000,
  caoDiZhunBeiZongChaoShiHaoMiao: 90000,
  caoDiYuReHaoMiao: 250,
  beiJingKongXianChaoShiHaoMiao: 1800,
  beiJingKongXianTuiJiHaoMiao: 800,
  fuZhenSanWeiLunXunJianGeHaoMiao: 60,
  fuZhenSanWeiChaoShiHaoMiao: 12000,
  luoPanZhiZhenYouXianHaoMiao: 260,
  caoDiGuoDuDengDaiHaoMiao: 4000,
  caoDiShouCiYanChiHaoMiao: 6000,
  caoDiZhuRuChaoShiHaoMiao: 15000,
  caoDiGuoDuYiZhiShangXianHaoMiao: 5000,
}
