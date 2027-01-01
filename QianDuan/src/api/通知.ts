import http from './请求'
import type { TongZhi } from '@/types/类型定义'

export type TongZhiLeiXing =
  | 'haoYouShenQing'
  | 'haoYouShenQingJieGuo'
  | 'xiTongGongGao'
  | 'zhangHaoAnQuan'
  | 'fanKuiJieGuo'
  | 'qunYaoQing'
  | 'qunRuQunTongZhi'
  | 'qunTiJi'
  | 'qunGongGao'
  | 'qunShenQing'
  | 'qunShenQingJieGuo'
  | 'qunBeiYiChu'
  | 'qunJieSan'
  | 'qunZhuanRang'
  | 'qunTuiQun'
  | 'haoYouXiaoXi'
  | 'aiXiaoXi'
  | 'qunXiaoXi'

export type TongZhiDuiXiangLeiXing = 'ai' | 'haoYou' | 'qun'
export type TongZhiPianHaoZhuangTai = 'genSui' | 'qiangZhiKai' | 'qiangZhiGuan'

export interface TongZhiXiang extends TongZhi {
  lei_xing?: TongZhiLeiXing
  mu_biao_id?: string | null
  dui_xiang_lei_xing?: TongZhiDuiXiangLeiXing | null
  dui_xiang_id?: string | null
}

export interface TongZhiPianHaoXiang {
  dui_xiang_lei_xing: TongZhiDuiXiangLeiXing
  dui_xiang_id: string
  zhuang_tai: TongZhiPianHaoZhuangTai
}

export interface TongZhiPianHaoDuiXiang {
  ai: Array<{ id: string; ming_cheng: string; tou_xiang: string | null }>
  hao_you: Array<{ id: string; ming_cheng: string; tou_xiang: string | null }>
  qun?: Array<{ id: string; ming_cheng: string; tou_xiang: string | null }>
}

export interface TongZhiPianHaoJieGuo {
  dui_xiang: TongZhiPianHaoDuiXiang
  pian_hao: TongZhiPianHaoXiang[]
}

export async function huoQuTongZhiLieBiao(
  xianShiShu = 50,
  leiXing?: string,
): Promise<{ lie_biao: TongZhiXiang[]; wei_du_shu: number; wei_du_fen_lei?: Record<string, number> }> {
  const 响应 = await http.get<{
    cheng_gong: boolean
    shu_ju: { lie_biao: TongZhiXiang[]; wei_du_shu: number; wei_du_fen_lei?: Record<string, number> }
  }>('/通知', {
    params: { xianShiShu, ...(leiXing ? { lei_xing: leiXing } : {}) },
  })
  return 响应.data.shu_ju
}

export async function biaoJiTongZhiYiDu(tongZhiId: string): Promise<void> {
  await http.put(`/通知/${tongZhiId}/已读`)
}

export async function biaoJiQuanBuTongZhiYiDu(): Promise<void> {
  await http.put('/通知/全部已读')
}

export async function qingLiSuoYouWeiDuTongZhi(): Promise<{ qing_li_shu: number }> {
  const 响应 = await http.put<{ cheng_gong: boolean; shu_ju: { qing_li_shu: number } }>('/通知/清理未读')
  return 响应.data.shu_ju
}

export async function huoQuTongZhiPianHao(): Promise<TongZhiPianHaoJieGuo> {
  const 响应 = await http.get<{ cheng_gong: boolean; shu_ju: TongZhiPianHaoJieGuo }>('/通知/偏好')
  return 响应.data.shu_ju
}

export async function sheZhiTongZhiPianHao(canShu: {
  dui_xiang_lei_xing: TongZhiDuiXiangLeiXing
  dui_xiang_id: string
  zhuang_tai: TongZhiPianHaoZhuangTai
}): Promise<void> {
  await http.put('/通知/偏好', canShu)
}
