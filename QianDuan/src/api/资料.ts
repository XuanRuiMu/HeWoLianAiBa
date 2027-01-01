import http from './请求'
import { 归一前台错误 } from '@/utils/前台错误'
import { QianTaiDaiMa } from '@/config/前台错误码'
import type { JiaHaoYouFangShi } from './社交'

export const KeJianXingLieBiao = [
  'gong_kai',
  'jin_hao_you',
  'jin_bu_fen_ren',
  'bu_ke_jian',
  'jin_zi_ji',
] as const

export type KeJianXing = (typeof KeJianXingLieBiao)[number]

export function shiHeFaKeJianXing(zhi: unknown): zhi is KeJianXing {
  return typeof zhi === 'string' && (KeJianXingLieBiao as readonly string[]).includes(zhi)
}

export interface MingPian {
  id: string
  bian_hao: string
  yong_hu_ming: string | null
  ni_cheng: string | null
  tou_xiang: string | null
  qian_ming: string | null
  shi_hao_you: boolean
  shi_zi_ji: boolean
  shi_la_hei?: boolean
  jia_hao_you_fang_shi?: JiaHaoYouFangShi
  yan_zheng_wen_ti?: string
  qi_pao_zi_ji?: string | null
  qi_pao_ai?: string
}

export interface AiDuiXiangGengDuoZiLiao {
  wai_mao: string
  xing_ge: string
  xi_hao: string[]
  jia_ting_bei_jing: string
  qing_gan_jing_li: string
  yan_yu_feng_ge: string
}

export interface AiDuiXiangZiLiao {
  lei_xing: 'ai'
  bian_hao: string
  wei_xin_ming?: string
  ming_zi?: string
  tou_xiang?: string | null
  xing_bie?: string | null
  nian_ling?: number | null
  mbti?: string | null
  biao_qian?: string[]
  qian_ming: string | null
  qian_ming_gong_kai?: boolean
  shi_zi_ji: boolean
  geng_duo_zi_liao?: AiDuiXiangGengDuoZiLiao | null
}

export async function huoQuAiDuiXiangZiLiao(jiaoSeId: string): Promise<AiDuiXiangZiLiao | null> {
  try {
    const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: AiDuiXiangZiLiao }>(
      `/资料/对象/${encodeURIComponent(jiaoSeId)}`,
    )
    return xiangYing.data.shu_ju
  } catch (cuoWu: unknown) {
    if (归一前台错误(cuoWu).code === QianTaiDaiMa.RESOURCE_NOT_FOUND) return null
    throw cuoWu
  }
}

export async function baoCunQianMing(canShu: {
  qianMing: string
  keJianXing?: KeJianXing
  bai_ming_dan?: string[]
}): Promise<void> {
  await http.put('/资料/签名', canShu)
}

export async function shangChuanTouXiang(wenJian: Blob): Promise<string> {
  const biaoDan = new FormData()
  biaoDan.append('file', wenJian, wenJian instanceof File && wenJian.name ? wenJian.name : 'touxiang')
  const xiangYing = await http.post<{ cheng_gong: boolean; shu_ju: { tou_xiang: string } }>(
    '/资料/头像',
    biaoDan,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    },
  )
  return xiangYing.data.shu_ju.tou_xiang
}

export async function huoQuMingPian(yongHuId: string): Promise<MingPian> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: MingPian }>(
    `/资料/名片/${encodeURIComponent(yongHuId)}`,
  )
  return xiangYing.data.shu_ju
}

export interface FengJinZhuangTai {
  bei_feng_jin: boolean
  ji_bie: string
  wei_gui_ci_shu: number
  jie_feng_shi_jian: string | null
  shen_su_zhuang_tai: string
}

export async function huoQuFengJinZhuangTai(): Promise<FengJinZhuangTai> {
  const xiangYing = await http.get<{ cheng_gong: boolean; shu_ju: FengJinZhuangTai }>('/资料/封禁状态')
  return xiangYing.data.shu_ju
}

export async function tiJiaoShenSu(liYou: string): Promise<void> {
  await http.post('/资料/申诉', { liYou })
}
