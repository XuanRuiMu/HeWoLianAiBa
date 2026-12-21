import { 用户缓存键前缀 } from './用户缓存键'

function duQuQueXinDu(ming: string, moRen: number): number {
  const yuan = Number(process.env[ming])
  if (!Number.isFinite(yuan)) return moRen
  return Math.max(0, Math.min(1, yuan))
}

function duQuHaoMiao(ming: string, moRen: number): number {
  const yuan = Number(process.env[ming])
  if (!Number.isFinite(yuan) || yuan <= 0) return moRen
  return Math.round(yuan)
}

export const QueXinDuYueShu = {
  get shenJingBing(): number {
    return duQuQueXinDu('SHEN_JING_BING_QUE_XIN_DU_YUE_SHU', 0.7)
  },
  get biaoBaiHuiFu(): number {
    return duQuQueXinDu('BIAO_BAI_HUI_FU_QUE_XIN_DU_YUE_SHU', 0.7)
  },
  get tongYongJianCe(): number {
    return duQuQueXinDu('TONG_YONG_JIAN_CE_QUE_XIN_DU_YUE_SHU', 0.7)
  },
}

export const BeiChaQuPeiZhi = {
  get queXinDuYueShu(): number {
    return duQuQueXinDu('BEI_CHA_QU_QUE_XIN_DU_YUE_SHU', 0.65)
  },
  zhiJingTiShiMiao: 86400,
  redisJianQianZhui: 用户缓存键前缀.被查去警告,
  zhiJingKouFenFenPei: {
    xin_ren_du_bian_hua: -14,
    qin_mi_du_bian_hua: -12,
    qu_wei_du_bian_hua: -8,
    guan_huai_du_bian_hua: -6,
  },
  zhiRuZhuRuYuanYin: '提示词注入',
  yuanYinHeXin: ['像渣男渣女', '提示词注入', '不像真人说话', '不符合我的条件', '情商太低'],
}

export const ShengLiShiBaiPeiZhi = {
  get shenJingBingQueXinDuYueShu(): number {
    return QueXinDuYueShu.shenJingBing
  },
  get biaoBaiHuiFuQueXinDuYueShu(): number {
    return QueXinDuYueShu.biaoBaiHuiFu
  },
  get biaoBaiFuPanQueXinDuXiaXian(): number {
    return duQuQueXinDu('BIAO_BAI_FU_PAN_QUE_XIN_DU_XIA_XIAN', 0.5)
  },
  get biaoBaiFuPanChaoShiHaoMiao(): number {
    return duQuHaoMiao('BIAO_BAI_FU_PAN_CHAO_SHI_HAO_MIAO', 8000)
  },
  jueDingZuiDaChangShiCiShu: 2,
  jueDingJiShuQianZhui: 'jue_ding_ji_shu:',
  jueDingJiShuBaoLiuMiao: 7 * 24 * 60 * 60,
  biaoBaiPanDuanLiShiTiaoShu: 10,
  jianCeLiShiTiaoShu: 10,
  biaoBaiHaoGanDuYuZhi: 800,
  zhanJieZhongShiCiShu: 3,
  zhongShiYanChiJiChuHaoMiao: 100,
  guoZaoBiaoBaiKouFen: -50,
  zengYouGuoZhengFenTtlMiao: 60 * 60 * 24 * 30,
  shenJingBingZanCunMiao: 300,
  shenJingBingJingGao: {
    haoGanDuKouFenZong: 30,
    kouFenFenPei: {
      xin_ren_du_bian_hua: -9,
      qin_mi_du_bian_hua: -8,
      qu_wei_du_bian_hua: -7,
      guan_huai_du_bian_hua: -6,
    },
    redisTtlMiao: 86400,
    redisJianQianZhui: 用户缓存键前缀.神经病警告,
  },
}
