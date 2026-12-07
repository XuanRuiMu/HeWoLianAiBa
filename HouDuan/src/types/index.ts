import type { 性别内部形态 } from '../utils/性别'
import type { 管理角色, 管理能力 } from '../utils/角色能力'
import type { 消息块ChuCan } from '../services/消息'
import type { CuoWuDaiMa } from '../config/错误码注册表'

export interface ApiXiangYing<T> {
  cheng_gong: boolean
  shu_ju: T | null
  ti_shi?: string
  cuo_wu_ma?: string
  code?: CuoWuDaiMa
  message?: string
  traceId?: string
  retryable?: boolean
  retryAfterMs?: number
  fieldErrors?: Record<string, string>
}

export interface YongHuXinXi {
  id: string
  shou_ji_hao: string
  yong_hu_ming: string | null
  ni_cheng: string | null
  mu_biao_xing_bie: string | null
  xing_ge_xuan_ze: string | null
  ren_she_biao_qian: string | null
  yun_xu_zha_nan_zha_nv: boolean
  tou_xiang: string | null
  sheng_ri: string | null
  qian_ming: string | null
  jiao_se: 管理角色 | null
  neng_li: 管理能力[]
  ce_shi?: boolean
  huo_yue_ren_she_id: string | null
  hai_wang_fen_shu: number
  chuang_jian_shi_jian: string
  geng_xin_shi_jian: string
  mo_ren_xing_bie: string | null
  mi_ma?: string
  tu_pian_shou_quan?: boolean
}

export interface DengLuXiangYing {
  令牌: string
  刷新令牌?: string
  刷新令牌ID?: string
  用户: YongHuXinXi
  新用户: boolean
}

export interface RenZhengQingQiu {
  shou_ji_hao: string
  yan_zheng_ma?: string
  yong_hu_ming?: string
  mi_ma?: string
  tong_yi_xie_yi?: boolean
}

export interface GengGaiMiMaQingQiu {
  jiu_mi_ma: string
  xin_mi_ma: string
  que_ren_xin_mi_ma: string
  yan_zheng_ma: string
}

export interface GengGaiYongHuMingQingQiu {
  yong_hu_ming: string
}

export interface ShenJiRiZhi {
  id?: string
  yong_hu_id?: string | null
  ip: string
  shi_jian_lei_xing: string
  xiang_qing?: Record<string, unknown>
  lei_xing?: string
}

export interface AIJiaoSeXinXi {
  id: string
  ming_zi: string
  wei_xin_ming: string
  xing_bie: 性别内部形态
  mbti_lei_xing: string
  ie_lei_xing: 'I' | 'E'
  re_shen_lei_xing: '慢热' | '快热'
  nian_ling: number
  shen_fen: string
  wai_mao: string
  xing_ge: string
  bei_jing_gu_shi: string
  xi_hao: string[]
  yan_yu_feng_ge: string
  xing_wei_te_dian: string
  tou_xiang: string
  tou_xiang_miao_shu?: string
  xi_huan_de_lei_xing: string
  jia_ting_bei_jing: string
  qing_gan_jing_li: string
  shi_fou_zha_xing: boolean
  zha_fa_miao_shu?: string
  hua_shu?: string[]
  bao_lu_fang_shi?: string
  shi_po_xian_suo?: string[]
  dang_qian_xin_qing?: string
  xin_qing_qiang_du?: number
  xin_qing_geng_xin_shi_jian?: number
  shi_jie_xin_xi: Record<string, unknown>
  chi_you_yu_yan?: string[]
  voice_id?: string
  wan_jia_xing_bie?: 性别内部形态 | null
  ba_da_mo_kuai: {
    ji_ben_xin_xi: string
    wai_mao: string
    xing_ge: string
    bei_jing: string
    yan_yu: string
    xing_wei: string
    guan_xi: string
    xi_tong_ti_shi: string
  }
}

export interface HaoGanDuXinXi {
  xin_ren_du: number
  qin_mi_du: number
  qu_wei_du: number
  guan_huai_du: number
  zong_fen: number
  guan_xi_jie_duan: string
  互动次数?: number
}

export interface GongKaiHaoGanDuXinXi {
  jie_duan: string
  xin_qing: string
}

export interface WanZhengHaoGanDuXinXi extends HaoGanDuXinXi {
  yong_hu_id: string
  jiao_se_id: string
}

export interface DuiHuaWenJianTiQu {
  wenBen: string
  beiCaiDuan: boolean
}

export interface DuiHuaLiShiXiang {
  id?: string
  fa_song_zhe_lei_xing: 'yonghu' | 'jiaose' | 'xitong'
  fa_song_zhe_ming: string
  nei_rong: string
  shi_jian: string
  shi_jian_chuo?: number | null
  lei_xing?: string
  yi_du?: boolean
  yi_che_hui?: boolean
  yuanShiNeiRong?: string | null
  che_hui_shi_jian?: string | null
  meiTiLeiBie?: string
  meiTiSha256?: string
  meiTiMIME?: string
  meiTiShiChangHaoMiao?: number | null
  yuanShiWenJianMing?: string
  meiTiId?: string
  wenJianTiQu?: DuiHuaWenJianTiQu | null
  tuWenHunPai?: boolean
  beiYongXiaoXiId?: string | null
  duiHuaZongTiaoShu?: number
}

export interface HaoYouXiaoXiChuCan {
  id: string
  fa_song_zhe_id: string
  fa_song_zhe_lei_xing: 'yonghu' | 'duifang'
  jie_shou_zhe_id: string
  nei_rong: string
  lei_xing: string
  nei_rong_kuai: 消息块ChuCan[]
  bei_yong_xiao_xi_id: string | null
  mei_ti_id: string | null
  mei_ti_url: string | null
  mei_ti_lei_bie: string | null
  mei_ti_yuan_shi_wen_jian_ming: string | null
  mei_ti_da_xiao_zi_jie: number | null
  mei_ti_shi_chang_hao_miao: number | null
  mei_ti_kuan: number | null
  mei_ti_gao: number | null
  yi_du: boolean
  yi_che_hui: boolean
  shi_jian_chuo: number
}

export interface DirectorCeLue {
  yong_hu_yi_tu: string
  qing_gan_fen_xi: string
  hui_fu_ce_lue: string
  shi_fou_hui_fu: boolean
  hui_fu_tiao_shu: number
  shi_jian_qing_xu: string
  shi_fou_che_hui: boolean
  shi_fou_zhu_dong_biao_bai?: boolean
  yao_jie_zhu_de_dian?: string
  zha_dong_zuo?: string
  biao_qing_yi_tu?: string | null
  qing_gan_nong_du?: number | null
  guan_xi_bian_hua?: GuanXiBianHua
  xin_qing?: XinQingMingZhi | null
  xin_qing_qiang_du?: number | null
  xin_qing_li_you?: string | null
  yao_qiu_huan_yu_yan?: string | null
  bu_hui_li_you?: string
  dangQianHuaTiShiTi?: string[]
  chongTuShiJian?: ChongTuShiJianPanDing | null
  need_recall?: boolean
}

export type GuanXiBianHua = '更近' | '更远' | '没变'

export type ChongTuZhuangTaiMing = 'wu' | 'lengZhan' | 'huiBi' | 'yiDuBuHui'

export interface ChongTuShiJianPanDing {
  dongZuo: 'shengQi' | 'yanZhong'
  shiYou: string
}

export type XinQingMingZhi =
  | '开心'
  | '平静'
  | '好奇'
  | '期待'
  | '心动'
  | '甜蜜'
  | '愉悦'
  | '烦躁'
  | '难过'
  | '委屈'
  | '生气'
  | '冷淡'
  | '疲惫'
  | '焦虑'

export interface FaTuJueCe {
  fa: boolean
  yuanYin: string
  qiangDu: '高' | '中' | '低'
}

export interface WriterJieGuo {
  xiao_xi_lie_biao: string[]
  yuan_wen?: string
  si_kao?: string
  kai_chang_hou_xuan?: string[]
  fa_tu_jue_ce?: FaTuJueCe
}

export interface AIYinQingShuRu {
  yong_hu_id: string
  jiao_se_id: string
  jiao_se: AIJiaoSeXinXi
  hao_gan_du: HaoGanDuXinXi
  dui_hua_li_shi: DuiHuaLiShiXiang[]
  benLunJiaoDianId?: string | null
  yong_hu_xin_xiao_xi: string
  shi_fou_di_yi_lun: boolean
  shi_jian_chang_jing?: string
  tu_pian_shou_quan: boolean
  ji_yi_zhai_yao?: string
  guan_jian_shi_jian?: string
  yong_hu_xing_bie?: 性别内部形态
  bi_da_shi_shi?: BiDaShiShi
  dang_qian_xin_qing?: string
  xin_qing_qiang_du?: number
  xin_qing_geng_xin_shi_jian?: number
  yong_hu_yu_yan?: string
  qiang_zhi_yu_yan?: string
  huiYingDengJi?: number
  weiDuiXianChengNuo?: string[]
  lianWangSouSuo?: string
  huiXiangTiShi?: string
  zuiJinDuanMing?: string[]
  shengChengJiuCuo?: string
  chongTuZhuangTai?: ChongTuZhuangTaiMing
  chongTuShiYou?: string
}

export interface BiDaShiShi {
  biao_shi: string
  wen_an: string
  bi_xu_yao_su: string[][]
  zhong_shi?: boolean
}

export interface AIYinQingShuChu {
  xiao_xi_lie_biao: string[]
  shi_fou_hui_fu: boolean
  shi_fou_che_hui: boolean
  ce_lue?: DirectorCeLue
  fa_tu_jue_ce?: FaTuJueCe
  jiang_ji_mo_shi: boolean
  cuo_wu_xin_xi?: string
  cuo_wu_ma?: 'XIAN_LIU_429' | 'YU_E_BU_ZU_402'
  yong_hu_id?: string
  si_kao?: { director?: string; writer?: string }
  kai_chang_hou_xuan?: string[]
  yuan_wen?: string
}

export interface QingGanFenXiJieGuo {
  fen_shu: number
  fen_xi?: string
}

export type 行为键 = '有效交流' | '客套' | '过界玩笑' | '低情商' | '严重冒犯'

export interface HaoGanDuPingPanJieGuo {
  xin_ren_du_bian_hua: number
  qin_mi_du_bian_hua: number
  qu_wei_du_bian_hua: number
  guan_huai_du_bian_hua: number
  行为?: 行为键
  li_you?: string
}

export interface AnQuanShenHeJieGuo {
  wei_gui: boolean
  yan_zhong_cheng_du?: 'qing_wei' | 'zhong_deng' | 'yan_zhong'
  lei_xing?: string
  li_you?: string
}

export interface JiYiZhaiYaoJieGuo {
  zhai_yao: string
  guan_jian_ci?: string[]
}

export interface GongJianShiJianJieGuo {
  shi_jian_lei_xing: string
  miao_shu: string
  que_xin_du?: number
}

export type YouXiJieGuoLeiXing =
  | 'sheng_li_ai_qing'
  | 'sheng_li_hu_shan_sheng_li'
  | 'sheng_li_shi_po'
  | 'sheng_li_shen_jing_bing'
  | 'sheng_li_hao_gan_du_gui_ling'
  | 'sheng_li_bei_cha_qu'
  | 'shi_bai_guo_zao_biao_bai'
  | 'shi_bai_hu_shan_shi_bai'
  | 'shi_bai_cuo_wu_shi_po'
  | 'shi_bai_hao_gan_du_gui_ling'
  | 'shi_bai_ju_jue_biao_bai'
  | 'shi_bai_bei_qi_pian'
  | 'shi_bai_bei_zha_xing_qi_pian'
  | 'shi_bai_shen_jing_bing'
  | 'shi_bai_fang_qi_tiao_zhan'
  | 'shi_bai_mian_da_rao'
  | 'shi_bai_bei_cha_qu'

export interface YouXiJieShuJieGuo {
  jie_guo_lei_xing: YouXiJieGuoLeiXing
  zhuang_tai_wen_ben: string
  jie_guo_wen_an: string
  shi_fou_tong_guan: boolean
  ke_ji_xu_liao_tian: boolean
  shi_fou_zha_xing: boolean
  dang_an_id: string | null
}

export interface BiaoBaiJianCeJieGuo {
  shi_fou_biao_bai: boolean
  biao_bai_lei_xing: 'zhi_jie_biao_bai' | 'an_shi_biao_bai' | 'yao_qiu_que_li_guan_xi' | 'fei_biao_bai'
  que_xin_du: number
  li_you?: string
}

export interface HuShanJianCeJieGuo {
  shi_fou_hu_shan: boolean
  que_xin_du: number
  li_you?: string
}

export interface ShiPoJianCeJieGuo {
  shi_fou_shi_po: boolean
  que_xin_du: number
  li_you?: string
}

export interface ShenJingBingJianCeJieGuo {
  shi_fou_shen_jing_bing: boolean
  fa_san_si_wei_ren_she: boolean
  que_xin_du: number
  li_you?: string
}

export interface BeiChaQuJianCeJieGuo {
  shi_fou_cha_qu: boolean
  yuan_yin: string
  que_xin_du: number
  li_you?: string
}

export interface YongHuXiaoXiJianCeJieGuo {
  biao_bai: BiaoBaiJianCeJieGuo
  hu_shan: HuShanJianCeJieGuo
  shi_po: ShiPoJianCeJieGuo
  shen_jing_bing: ShenJingBingJianCeJieGuo
  bei_sha_qu: BeiChaQuJianCeJieGuo
}

export interface TongZhi {
  id: string
  fa_song_zhe_id: string | null
  jie_shou_zhe_id: string
  biao_ti: string
  nei_rong: string
  yi_du: boolean
  chuang_jian_shi_jian: string
  yi_du_shi_jian: string | null
}

export interface JunShiQiuZhuCanShu {
  yong_hu_id: string
  jiao_se_id: string
  jiao_se_ming: string
  dui_hua_li_shi: DuiHuaLiShiXiang[]
  hao_gan_du: HaoGanDuXinXi
  fu_pan_tiao_mu?: string[]
  ke_jian_xing?: import('../services/分析可见性').分析可见性
  jun_shi_pei_zhi: {
    id: string
    mingCheng: string
    xiTongTiShi: string
  }
}

export interface JunShiZhiDaoFenDuan {
  dangQianJuMian: string
  xiaYiBuZenMeHui: string
  weiShenMeZheMeLiao: string
  kanDaoDeJiXiang: string
  guLi: string
}

export interface JunShiQiuZhuJieGuo {
  zhi_dao_fen_duan: JunShiZhiDaoFenDuan | null
  zhi_dao_zheng_duan: string
}
