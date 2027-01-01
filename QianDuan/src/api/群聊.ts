import http from './请求'
import {
  anMimeTuiDaoWenJianMing,
  type MeiTiShangChuanJieGuo,
  type ShangChuanLeiBie,
} from './聊天'
import type { XiaoXiKuai, XiaoXiKuaiChuCan } from '@/types/类型定义'

export type QunJiaQunFangShi = 'yunXuRenHe' | 'yanZhengXiaoXi' | 'wenTiYanZheng' | 'buYunXu'
export type QunChengYuanJiaoSe = '群主' | '管理员' | '成员'
export type QunTongZhiSanTai = 'genSui' | 'qiangZhiKai' | 'qiangZhiGuan'

export interface QunChengYuan {
  id: string
  qun_id: string
  cheng_yuan_lei_xing: '用户' | '角色'
  jiao_se: QunChengYuanJiaoSe
  qun_ni_cheng: string
  ni_cheng: string
  tou_xiang: string | null
  jin_yan_zhi: number | null
  jin_yan_zhong: boolean
  shi_wo_de_ai: boolean
  bian_hao: string | null
  yong_hu_id?: string | null
  jiao_se_id?: string | null
  jiao_se_gui_shu_yong_hu_id?: string | null
  jia_ru_fang_shi?: string
  jia_ru_shi_jian?: number | null
  zhi_dong_fa_yan?: boolean
  mbti?: string
  xing_bie?: string
  shi_fou_zha_xing?: boolean
  dui_ju_mo_shi?: string
}

export interface QunXiaoXi {
  id: string
  xu_hao: number
  qun_id: string
  fa_song_zhe_lei_xing: 'yonghu' | 'jiaose' | 'xitong'
  fa_song_zhe_id: string
  fa_song_zhe_bian_hao?: string | null
  fa_song_zhe_ming: string
  fa_song_zhe_tou_xiang: string | null
  fa_song_zhe_jiao_se: string
  qun_ni_cheng: string
  nei_rong: string
  lei_xing: string
  nei_rong_kuai: XiaoXiKuaiChuCan[]
  bei_yong_xiao_xi_id: string | null
  mei_ti_id: string | null
  mei_ti_url: string | null
  mei_ti_lei_bie: string | null
  mei_ti_yuan_shi_wen_jian_ming: string | null
  mei_ti_da_xiao_zi_jie: number | null
  mei_ti_shi_chang_hao_miao: number | null
  mei_ti_kuan: number | null
  mei_ti_gao: number | null
  yi_che_hui: boolean
  che_hui_zhe_id: string | null
  che_hui_zhe_lei_xing: 'benren' | 'guanliyuan' | 'qita' | ''
  ti_ji_yong_hu_ids: string[]
  ti_ji_jiao_se_ids: string[]
  ti_ji_quan_ti: boolean
  shi_jian_chuo: number
  shi_xi_tong: boolean
}

export interface QunGongGao {
  id: string
  qun_id: string
  fa_bu_zhe_id: string
  fa_bu_zhe_ming: string
  nei_rong: string
  zhi_ding: boolean
  xu_yao_que_ren: boolean
  fa_song_gei_xin_cheng_yuan: boolean
  que_ren_shu: number
  wo_yi_que_ren: boolean
  chuang_jian_shi_jian: number
  geng_xin_shi_jian: number
}

export interface AiRenSheZhaiYao {
  lei_xing: 'ai'
  bian_hao: string
  wei_xin_ming: string
  tou_xiang: string | null
  qian_ming: string | null
  qian_ming_gong_kai: boolean
  shi_zi_ji: boolean
}

export interface QunShenQing {
  id: string
  qun_id: string
  shen_qing_zhe_id: string
  shen_qing_zhe_ming: string
  tou_xiang: string | null
  shen_qing_lei_xing: '用户' | '角色'
  jiao_se_id: string | null
  jiao_se_ming: string
  yao_qing_ren_id: string | null
  yan_zheng_xiao_xi: string
  chuang_jian_shi_jian: number
  ai_ren_she: AiRenSheZhaiYao | null
}

export interface QunLieBiaoXiang {
  id: string
  qun_hao: string
  ming_cheng: string
  tou_xiang: string | null
  tou_xiang_qian_si: string[]
  cheng_yuan_shu: number
  ai_shu: number
  wo_jiao_se: QunChengYuanJiaoSe
  wo_qun_ni_cheng: string
  zhi_ding: boolean
  mian_da_rao: boolean
  tong_zhi_san_tai: QunTongZhiSanTai
  wei_du_shu: number
  ti_ji_shu: number
  zui_hou_xiao_xi: {
    zhai_yao: string
    fa_song_zhe_ming: string
    lei_xing: string
    shi_jian_chuo: number
    shi_xi_tong: boolean
    yi_che_hui: boolean
  } | null
  zui_hou_shi_jian: number
}

export interface QunXiangQing {
  id: string
  qun_hao: string
  ming_cheng: string
  tou_xiang: string | null
  jian_jie: string
  qun_zhu_id: string
  qun_zhu_ming: string
  cheng_yuan_shu: number
  ai_shu: number
  cheng_yuan_shang_xian: number
  jia_qun_fang_shi: QunJiaQunFangShi
  yan_zheng_wen_ti: string
  yan_zheng_da_an: string
  yun_xu_cheng_yuan_yao_qing: boolean
  ke_bei_sou_suo: boolean
  quan_yuan_jin_yan: boolean
  jin_zhi_gai_qun_ni_cheng: boolean
  chuang_jian_shi_jian: number
  wo: {
    cheng_yuan_id: string
    jiao_se: QunChengYuanJiaoSe
    qun_ni_cheng: string
    zhi_ding: boolean
    mian_da_rao: boolean
    tong_zhi_san_tai: QunTongZhiSanTai
    shi_qun_zhu: boolean
    shi_guan_li_yuan: boolean
    zui_hou_yi_du_xu_hao: number
  }
  gong_gao_zhi_ding: QunGongGao | null
  gong_gao_zui_xin: QunGongGao | null
  gong_gao_lie_biao: QunGongGao[]
  wo_de_ai: QunChengYuan[]
}

export interface QunKaPian {
  id: string
  qun_hao: string
  ming_cheng: string
  tou_xiang: string | null
  jian_jie: string
  cheng_yuan_shu: number
  cheng_yuan_shang_xian: number
  jia_qun_fang_shi: QunJiaQunFangShi
  yan_zheng_wen_ti: string
  yi_zai_qun: boolean
  zai_hei_ming_dan: boolean
}

export interface WoDeAiXiang {
  id: string
  ming_cheng: string
  tou_xiang: string | null
  mbti: string
  xing_bie: string
  shi_fou_zha_xing: boolean
  bian_hao?: string
}

export interface QunAiSheZhiXiang {
  jiao_se_id: string
  jiao_se_ming: string
  tou_xiang: string | null
  gui_shu_yong_hu_id?: string
  zhu_dong_fa_yan: boolean
}

export interface QunHeiMingDanXiang {
  id: string
  yong_hu_ming: string | null
  ni_cheng: string | null
  tou_xiang: string | null
  chuang_jian_shi_jian: string
}

export async function huoQuQunLieBiao(): Promise<QunLieBiaoXiang[]> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { lie_biao: QunLieBiaoXiang[] } }>('/群聊/列表')
  return xiangYing.data.shu_ju.lie_biao || []
}

export async function huoQuWoDeAiLieBiao(): Promise<WoDeAiXiang[]> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { lie_biao: WoDeAiXiang[] } }>('/群聊/我的AI')
  return xiangYing.data.shu_ju.lie_biao || []
}

export async function chuangJianQun(canShu: {
  mingCheng: string
  yongHuIds: string[]
  jiaoSeIds: string[]
}): Promise<{ id: string; qun_hao: string; ming_cheng: string }> {
  const xiangYing = await http.post<{ cheng_gong: boolean; shu_ju: { qun: { id: string; qun_hao: string; ming_cheng: string } } }>(
    '/群聊',
    canShu,
  )
  return xiangYing.data.shu_ju.qun
}

export async function mianDuiMianJianQun(kouLing: string): Promise<{
  qun_id: string
  qun_hao: string
  ming_cheng: string
  shi_chuang_jian: boolean
}> {
  const xiangYing = await http.post<{
    cheng_gong: boolean
    shu_ju: { qun_id: string; qun_hao: string; ming_cheng: string; shi_chuang_jian: boolean }
  }>('/群聊/面对面', { kouLing })
  return xiangYing.data.shu_ju
}

export async function souSuoQun(qunHao: string): Promise<QunKaPian> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { qun: QunKaPian } }>('/群聊/搜索', {
    params: { q: qunHao },
  })
  return xiangYing.data.shu_ju.qun
}

export async function huoQuQunYaoQingKaPian(biaoShi: string): Promise<QunKaPian> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { qun: QunKaPian } }>(
    `/群聊/邀请/${encodeURIComponent(biaoShi)}`,
  )
  return xiangYing.data.shu_ju.qun
}

export async function huoQuQunXiangQing(qunId: string): Promise<QunXiangQing> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { qun: QunXiangQing } }>(
    `/群聊/${encodeURIComponent(qunId)}`,
  )
  return xiangYing.data.shu_ju.qun
}

export async function gengXinQunZiLiao(
  qunId: string,
  canShu: {
    mingCheng?: string
    jianJie?: string
    jiaQunFangShi?: QunJiaQunFangShi
    yanZhengWenTi?: string
    yanZhengDaAn?: string
    yunXuChengYuanYaoQing?: boolean
    keBeiSouSuo?: boolean
    jinZhiGaiQunNiCheng?: boolean
  },
): Promise<void> {
  await http.put(`/群聊/${encodeURIComponent(qunId)}`, canShu)
}

export async function jieSanQun(qunId: string): Promise<void> {
  await http.delete(`/群聊/${encodeURIComponent(qunId)}`)
}

export async function tuiQun(qunId: string): Promise<void> {
  await http.post(`/群聊/${encodeURIComponent(qunId)}/退出`)
}

export async function zhuanRangQunZhu(qunId: string, muBiaoYongHuId: string): Promise<void> {
  await http.post(`/群聊/${encodeURIComponent(qunId)}/转让`, { muBiaoYongHuId })
}

export async function huoQuQunChengYuan(qunId: string): Promise<QunChengYuan[]> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { lie_biao: QunChengYuan[] } }>(
    `/群聊/${encodeURIComponent(qunId)}/成员`,
  )
  return xiangYing.data.shu_ju.lie_biao || []
}

export async function yaoQingQunChengYuan(
  qunId: string,
  canShu: { yongHuIds?: string[]; jiaoSeIds?: string[] },
): Promise<{
  zhi_jie_jia_ru: string[]
  dai_shen_he: string[]
  dai_que_ren: string[]
  shi_bai: Array<{ id: string; yuan_yin: string }>
}> {
  const xiangYing = await http.post<{
    cheng_gong: boolean
    shu_ju: {
      zhi_jie_jia_ru?: string[]
      dai_shen_he?: string[]
      dai_que_ren?: string[]
      shi_bai?: Array<{ id: string; yuan_yin: string }>
    }
  }>(`/群聊/${encodeURIComponent(qunId)}/成员`, canShu)
  const shuJu = xiangYing.data.shu_ju || {}
  return {
    zhi_jie_jia_ru: shuJu.zhi_jie_jia_ru || [],
    dai_shen_he: shuJu.dai_shen_he || [],
    dai_que_ren: shuJu.dai_que_ren || [],
    shi_bai: shuJu.shi_bai || [],
  }
}

export async function jieShouQunYaoQing(
  qunId: string,
): Promise<{ qun_id: string; qun_ming: string }> {
  const xiangYing = await http.post<{
    cheng_gong: boolean
    shu_ju: { qun_id?: string; qun_ming?: string } | null
  }>(`/群聊/${encodeURIComponent(qunId)}/邀请/接受`, {})
  const shuJu = xiangYing.data?.shu_ju || {}
  return {
    qun_id: shuJu.qun_id || qunId,
    qun_ming: shuJu.qun_ming || '',
  }
}

export async function juJueQunYaoQing(qunId: string): Promise<void> {
  await http.post(`/群聊/${encodeURIComponent(qunId)}/邀请/拒绝`, {})
}

export async function yiChuQunChengYuan(
  qunId: string,
  chengYuanId: string,
  jiaRuHeiMingDan = false,
): Promise<void> {
  await http.delete(`/群聊/${encodeURIComponent(qunId)}/成员/${encodeURIComponent(chengYuanId)}`, {
    data: { jiaRuHeiMingDan },
  })
}

export async function sheZhiQunChengYuanJiaoSe(
  qunId: string,
  chengYuanId: string,
  jiaoSe: '管理员' | '成员',
): Promise<void> {
  await http.put(
    `/群聊/${encodeURIComponent(qunId)}/成员/${encodeURIComponent(chengYuanId)}/角色`,
    { jiaoSe },
  )
}

export async function sheZhiQunChengYuanJinYan(
  qunId: string,
  chengYuanId: string,
  miao: number,
): Promise<void> {
  await http.put(
    `/群聊/${encodeURIComponent(qunId)}/成员/${encodeURIComponent(chengYuanId)}/禁言`,
    { miao },
  )
}

export async function sheZhiQuanYuanJinYan(qunId: string, kai: boolean): Promise<void> {
  await http.put(`/群聊/${encodeURIComponent(qunId)}/禁言/全员`, { kai })
}

export async function sheZhiQunNiCheng(qunId: string, niCheng: string): Promise<void> {
  await http.put(`/群聊/${encodeURIComponent(qunId)}/群昵称`, { niCheng })
}

export async function sheZhiWoDeQunSheZhi(
  qunId: string,
  canShu: { zhiDing?: boolean; mianDaRao?: boolean; tongZhiSanTai?: QunTongZhiSanTai },
): Promise<void> {
  await http.put(`/群聊/${encodeURIComponent(qunId)}/成员/我`, canShu)
}

export async function shangChuanQunTouXiang(qunId: string, wenJian: File | Blob): Promise<string> {
  const biaoDan = new FormData()
  biaoDan.append('file', wenJian, wenJian instanceof File && wenJian.name ? wenJian.name : 'quntouxiang')
  const xiangYing = await http.post<{ cheng_gong: boolean; shu_ju: { tou_xiang: string } }>(
    `/群聊/${encodeURIComponent(qunId)}/头像`,
    biaoDan,
    { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 },
  )
  return xiangYing.data.shu_ju.tou_xiang
}

export async function shenQingJiaQun(
  qunId: string,
  canShu: { yanZhengXiaoXi?: string; yanZhengDaAn?: string },
): Promise<{ jie_guo: string; sheng_yu_chong_shi_ci_shu?: number }> {
  const xiangYing = await http.post<{
    cheng_gong: boolean
    shu_ju: { jie_guo?: string; sheng_yu_chong_shi_ci_shu?: number }
  }>(`/群聊/${encodeURIComponent(qunId)}/申请`, canShu)
  const shuJu = xiangYing.data.shu_ju || {}
  return {
    jie_guo: shuJu.jie_guo || 'dai_shen_he',
    ...(typeof shuJu.sheng_yu_chong_shi_ci_shu === 'number'
      ? { sheng_yu_chong_shi_ci_shu: shuJu.sheng_yu_chong_shi_ci_shu }
      : {}),
  }
}

export async function huoQuQunShenQingLieBiao(qunId: string): Promise<QunShenQing[]> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { lie_biao: QunShenQing[] } }>(
    `/群聊/${encodeURIComponent(qunId)}/申请列表`,
  )
  return xiangYing.data.shu_ju.lie_biao || []
}

export async function shenPiQunShenQing(
  qunId: string,
  shenQingId: string,
  jieGuo: 'accepted' | 'rejected',
  jiaRuHeiMingDan = false,
): Promise<void> {
  await http.post(
    `/群聊/${encodeURIComponent(qunId)}/申请/${encodeURIComponent(shenQingId)}/${jieGuo === 'accepted' ? '接受' : '拒绝'}`,
    jieGuo === 'rejected' ? { jiaRuHeiMingDan } : {},
  )
}

export async function huoQuQunGongGaoLieBiao(qunId: string): Promise<QunGongGao[]> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { lie_biao: QunGongGao[] } }>(
    `/群聊/${encodeURIComponent(qunId)}/公告`,
  )
  return xiangYing.data.shu_ju.lie_biao || []
}

export async function faBuQunGongGao(
  qunId: string,
  canShu: { neiRong: string; zhiDing?: boolean; xuYaoQueRen?: boolean; faSongGeiXinChengYuan?: boolean },
): Promise<QunGongGao | null> {
  const xiangYing = await http.post<{ cheng_gong: boolean; shu_ju: { gong_gao?: QunGongGao } }>(
    `/群聊/${encodeURIComponent(qunId)}/公告`,
    canShu,
  )
  return xiangYing.data.shu_ju?.gong_gao ?? null
}

export async function bianJiQunGongGao(
  qunId: string,
  gongGaoId: string,
  canShu: { neiRong?: string; zhiDing?: boolean; xuYaoQueRen?: boolean; faSongGeiXinChengYuan?: boolean },
): Promise<void> {
  await http.put(`/群聊/${encodeURIComponent(qunId)}/公告/${encodeURIComponent(gongGaoId)}`, canShu)
}

export async function shanChuQunGongGao(qunId: string, gongGaoId: string): Promise<void> {
  await http.delete(`/群聊/${encodeURIComponent(qunId)}/公告/${encodeURIComponent(gongGaoId)}`)
}

export async function queRenQunGongGao(qunId: string, gongGaoId: string): Promise<number> {
  const xiangYing = await http.post<{ cheng_gong: boolean; shu_ju: { que_ren_shu?: number } }>(
    `/群聊/${encodeURIComponent(qunId)}/公告/${encodeURIComponent(gongGaoId)}/确认`,
  )
  return Number(xiangYing.data.shu_ju?.que_ren_shu ?? 0)
}

export async function huoQuQunXiaoXi(
  qunId: string,
  canShu: { before?: number; after?: number; limit?: number } = {},
): Promise<{ lieBiao: QunXiaoXi[]; haiYouGengDuo: boolean }> {
  const xiangYing = await http.get<{
    cheng_gong: boolean
    shu_ju: { lie_biao: QunXiaoXi[]; hai_you_geng_duo?: boolean }
  }>(`/群聊/${encodeURIComponent(qunId)}/消息`, { params: canShu })
  return {
    lieBiao: xiangYing.data.shu_ju.lie_biao || [],
    haiYouGengDuo: xiangYing.data.shu_ju.hai_you_geng_duo === true,
  }
}

export async function faSongQunXiaoXi(
  qunId: string,
  canShu: {
    neiRong: string
    leiXing?: string
    meiTiId?: string | null
    neiRongKuai?: XiaoXiKuai[]
    beiYongXiaoXiId?: string | null
    tiJiYongHuIds?: string[]
    tiJiJiaoSeIds?: string[]
    tiJiQuanTi?: boolean
  },
): Promise<QunXiaoXi> {
  const xiangYing = await http.post<{ cheng_gong: boolean; shu_ju: { xiao_xi: QunXiaoXi } }>(
    `/群聊/${encodeURIComponent(qunId)}/消息`,
    canShu,
  )
  return xiangYing.data.shu_ju.xiao_xi
}

export type QunShangChuanLeiBie = Extract<ShangChuanLeiBie, 'tupian' | 'biaoqingshu' | 'yuyin' | 'wenjian'>

export async function shangChuanQunMeiTi(
  qunId: string,
  wenJian: File | Blob,
  leiBie: QunShangChuanLeiBie,
  zhuiJia?: { shiChangHaoMiao?: number | null },
): Promise<MeiTiShangChuanJieGuo> {
  const biaoDan = new FormData()
  const wenJianMing =
    wenJian instanceof File && wenJian.name
      ? wenJian.name
      : anMimeTuiDaoWenJianMing(leiBie, wenJian.type || '')
  biaoDan.append('file', wenJian, wenJianMing)
  const xiangYing = await http.post<{ cheng_gong: boolean; shu_ju: MeiTiShangChuanJieGuo }>(
    `/群聊/${encodeURIComponent(qunId)}/媒体`,
    biaoDan,
    {
      params: {
        leiBie,
        ...(zhuiJia?.shiChangHaoMiao != null ? { shiChangHaoMiao: zhuiJia.shiChangHaoMiao } : {}),
      },
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    },
  )
  return xiangYing.data.shu_ju
}

export async function cheHuiQunXiaoXi(qunId: string, xiaoXiId: string): Promise<void> {
  await http.put(`/群聊/${encodeURIComponent(qunId)}/消息/${encodeURIComponent(xiaoXiId)}/撤回`)
}

export async function huoQuQunChongBianYuanWen(qunId: string, xiaoXiId: string): Promise<string> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { yuan_wen?: string } }>(
    `/群聊/${encodeURIComponent(qunId)}/消息/${encodeURIComponent(xiaoXiId)}/重编原文`,
  )
  return typeof xiangYing.data.shu_ju?.yuan_wen === 'string' ? xiangYing.data.shu_ju.yuan_wen : ''
}

export async function biaoJiQunYiDu(qunId: string, xuHao: number): Promise<void> {
  await http.put(`/群聊/${encodeURIComponent(qunId)}/已读`, { xuHao })
}

export async function biaoJiQuanBuQunYiDu(): Promise<number | undefined> {
  const xiangYing = await http.put<{ cheng_gong: boolean; shu_ju?: { yi_du_shu?: number } }>('/群聊/全部已读')
  const yiDuShu = xiangYing.data.shu_ju?.yi_du_shu
  return typeof yiDuShu === 'number' ? yiDuShu : undefined
}

export async function huoQuQunHeiMingDan(qunId: string): Promise<QunHeiMingDanXiang[]> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { lie_biao: QunHeiMingDanXiang[] } }>(
    `/群聊/${encodeURIComponent(qunId)}/黑名单`,
  )
  return xiangYing.data.shu_ju.lie_biao || []
}

export async function yiChuQunHeiMingDan(qunId: string, yongHuId: string): Promise<void> {
  await http.delete(`/群聊/${encodeURIComponent(qunId)}/黑名单/${encodeURIComponent(yongHuId)}`)
}

export async function huoQuQunAiSheZhi(qunId: string): Promise<QunAiSheZhiXiang[]> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: { lie_biao: QunAiSheZhiXiang[] } }>(
    `/群聊/${encodeURIComponent(qunId)}/AI设置`,
  )
  return xiangYing.data.shu_ju.lie_biao || []
}

export async function sheZhiQunAiZhuDong(
  qunId: string,
  jiaoSeId: string,
  zhuDongFaYan: boolean,
): Promise<void> {
  await http.put(`/群聊/${encodeURIComponent(qunId)}/AI设置/${encodeURIComponent(jiaoSeId)}`, {
    zhuDongFaYan,
  })
}
