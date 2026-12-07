import http from './请求'
import { 请求性别或拒绝 } from '@/utils/性别'
import { QianTaiCuoWu, 归一前台错误 } from '@/utils/前台错误'
import { shengChengJiaoSeChaoShiHaoMiao } from '@/config/站点配置'
import type {
  Xiaoxi,
  HuiHua,
  JunShiXinXi,
  JunShiZhiDaoJieGuo,
  JunShiZhiDaoFenDuan,
  JunShiZhiDaoZhuangTaiXinXi,
  JunShiJiLu,
  DangAnXiangQing,
  ShengChengJiaoSeJieGuo,
  Jiaose,
  FanKuiTiJiao,
  DuoMeiTiLeiXing,
  XiaoXiKuai,
  ZhanJiDangAnYiDongJieGuo,
  ZhanJiFenLei,
  ZhanJiFenLeiLieBiao,
  ZhanJiFenLeiPaiXuJieGuo,
  ZhanJiFenLeiShanChuJieGuo,
} from '@/types/类型定义'

export const DuoMeiTiLeiXingShangChuanLeiBie: Record<DuoMeiTiLeiXing, ShangChuanLeiBie> = {
  tuPian: 'tupian',
  biaoQingBao: 'biaoqingshu',
  yuYin: 'yuyin',
  wenJian: 'wenjian',
}

export async function chuangJianHuiHua(jiaoSeId: string): Promise<HuiHua> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: HuiHua }>('/聊天/会话', {
    jiaoSeId,
  })
  return 响应.data.shu_ju
}

export async function huoQuHuiHuaLieBiao(): Promise<HuiHua[]> {
  const 响应 = await http.get<{ cheng_gong: boolean; shu_ju: HuiHua[] }>('/聊天/会话')
  return 响应.data.shu_ju
}

export interface XiaoXiLieBiaoYouBiao {
  xu_hao: number | null
  shi_jian_chuo: number
  id: string
}

export interface XiaoXiLieBiaoJieGuo {
  lie_biao: Xiaoxi[]
  zong_shu: number
  hai_you_geng_duo?: boolean
  fuWuQiShiJianChuo?: number | null
}

export async function huoQuXiaoXi(
  huiHuaId: string,
  yeMa: number = 1,
  meiYeTiaoShu: number = 50,
  youBiao?: XiaoXiLieBiaoYouBiao,
): Promise<XiaoXiLieBiaoJieGuo> {
  const canShu: Record<string, number | string | null> = {
    ye_ma: yeMa,
    mei_ye_tiao_shu: meiYeTiaoShu,
  }
  if (youBiao) {
    canShu.ye_ma = 1
    if (youBiao.xu_hao != null) canShu.you_biao_xu_hao = youBiao.xu_hao
    canShu.you_biao_shi_jian_chuo = youBiao.shi_jian_chuo
    canShu.you_biao_id = youBiao.id
  }
  const 响应 = await http.get<{
    cheng_gong: boolean
    shu_ju: {
      lie_biao: Xiaoxi[]
      zong_shu: number
      hai_you_geng_duo?: boolean
      fuWuQiShiJianChuo?: number
    }
  }>(`/聊天/会话/${huiHuaId}/消息`, { params: canShu })
  const shuJu = 响应.data.shu_ju
  return {
    lie_biao: shuJu?.lie_biao || [],
    zong_shu: shuJu?.zong_shu || 0,
    hai_you_geng_duo: shuJu?.hai_you_geng_duo,
    fuWuQiShiJianChuo:
      typeof shuJu?.fuWuQiShiJianChuo === 'number' && Number.isFinite(shuJu.fuWuQiShiJianChuo)
        ? shuJu.fuWuQiShiJianChuo
        : null,
  }
}

export type ShangChuanLeiBie = 'tupian' | 'biaoqingshu' | 'yuyin' | 'wenjian'

export interface MeiTiShangChuanJieGuo {
  mediaId: string
  sha256: string
  mime: string
  daXiao: number
  leiBie: string
  yuanShiWenJianMing: string
  mei_ti_url: string | null
  kuan?: number | null
  gao?: number | null
}

const MoRenShangChuanWenJianMing: Record<ShangChuanLeiBie, string> = {
  tupian: 'tupian.jpg',
  biaoqingshu: 'biaoqingshu.png',
  yuyin: 'yuyin.webm',
  wenjian: 'wenjian',
}

export function anMimeTuiDaoWenJianMing(leiBie: ShangChuanLeiBie, mime: string): string {
  const moRen = MoRenShangChuanWenJianMing[leiBie]
  if (leiBie !== 'yuyin') return moRen
  if (mime.includes('mp4')) return `yuyin-${Date.now()}.m4a`
  if (mime.includes('ogg')) return `yuyin-${Date.now()}.ogg`
  if (mime.includes('mpeg') || mime.includes('mp3')) return `yuyin-${Date.now()}.mp3`
  if (mime.includes('wav')) return `yuyin-${Date.now()}.wav`
  if (mime.includes('aac')) return `yuyin-${Date.now()}.aac`
  return `yuyin-${Date.now()}.webm`
}

export async function shangChuanMeiTi(
  huiHuaId: string,
  wenJian: File | Blob,
  leiBie: ShangChuanLeiBie,
  zhuiJia?: { shiChangHaoMiao?: number | null },
): Promise<MeiTiShangChuanJieGuo> {
  const formData = new FormData()
  const wenJianMing =
    wenJian instanceof File && wenJian.name
      ? wenJian.name
      : anMimeTuiDaoWenJianMing(leiBie, wenJian.type || '')
  formData.append('file', wenJian, wenJianMing)
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: MeiTiShangChuanJieGuo }>(
    `/聊天/会话/${huiHuaId}/媒体`,
    formData,
    {
      params: {
        leiBie,
        ...(zhuiJia?.shiChangHaoMiao != null ? { shiChangHaoMiao: zhuiJia.shiChangHaoMiao } : {}),
      },
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    },
  )
  return 响应.data.shu_ju
}

export interface FaSongXiaoXiCanShu {
  huiHuaId: string
  neiRong: string
  miDengJian?: string | null
  leiXing?: string
  meiTiId?: string | null
  neiRongKuai?: XiaoXiKuai[]
  yinYong?: { beiYongXiaoXiId?: string | null }
}

function tiaoZhengChongTuWenAn(cuoWu: unknown): QianTaiCuoWu {
  const guiYi = 归一前台错误(cuoWu)
  if (guiYi.httpStatus !== 409) return guiYi
  const tiShi = guiYi.houTaiBaoFeng?.message?.trim() ?? ''
  if (!tiShi || !/^[\u4e00-\u9fa5]/.test(tiShi)) return guiYi
  return new QianTaiCuoWu({ ...guiYi, lianAiWenAn: tiShi, yingXiang: tiShi }, guiYi)
}

export async function faSongXiaoXi(
  canShu: FaSongXiaoXiCanShu,
): Promise<{
  xiaoXi: Xiaoxi
  shiMiJi: boolean
  weiJiGanYu?: boolean
  yuanZhuReXian?: string
  ganYuTiShi?: string
  chaoShiTiXingMiao?: number
}> {
  const { huiHuaId, neiRong, miDengJian, leiXing, meiTiId, neiRongKuai, yinYong } = canShu
  const 响应 = await http
    .post<{
      cheng_gong: boolean
      shu_ju: Xiaoxi & {
        shi_mi_ji?: boolean
        wei_ji_gan_yu?: boolean
        yuan_zhu_re_xian?: string
        gan_yu_ti_shi?: string
        chao_shi_ti_xing_miao?: number
      }
    }>(
      `/聊天/会话/${huiHuaId}/消息`,
      {
        neiRong,
        幂等键: miDengJian ?? null,
        leiXing: leiXing || 'wenben',
        meiTiId: meiTiId ?? null,
        ...(neiRongKuai ? { neiRongKuai } : {}),
        ...(yinYong?.beiYongXiaoXiId ? { beiYongXiaoXiId: yinYong.beiYongXiaoXiId } : {}),
      },
      miDengJian ? ({ miDengJian } as unknown as Record<string, unknown>) : undefined,
    )
    .catch((cuoWu: unknown) => {
      throw tiaoZhengChongTuWenAn(cuoWu)
    })
  const shuJu = 响应.data.shu_ju
  return {
    xiaoXi: shuJu,
    shiMiJi: shuJu.shi_mi_ji === true,
    weiJiGanYu: shuJu.wei_ji_gan_yu === true,
    yuanZhuReXian: shuJu.yuan_zhu_re_xian,
    ganYuTiShi: shuJu.gan_yu_ti_shi,
    chaoShiTiXingMiao: shuJu.chao_shi_ti_xing_miao,
  }
}

export async function cheHuiXiaoXi(huiHuaId: string, xiaoXiId: string): Promise<void> {
  await http.put(`/聊天/会话/${huiHuaId}/消息/${xiaoXiId}/撤回`)
}

export type ZuoFeiWeiMingZhongYuanYin = 'chao_chuang_kou' | 'wei_ming_zhong'

export async function cheHuiWeiSongDaXiaoXi(
  huiHuaId: string,
  miDengJian: string,
): Promise<{
  mingZhong: boolean
  yuanYin: ZuoFeiWeiMingZhongYuanYin | null
  xingShu: number
  shanChu: boolean
  cheHui: boolean
}> {
  const 响应 = await http.post<{
    cheng_gong: boolean
    shu_ju: {
      ming_zhong?: boolean
      yuan_yin?: string | null
      xing_shu?: number
      shan_chu?: boolean
      che_hui?: boolean
    }
  }>(`/聊天/会话/${huiHuaId}/消息/撤回未送达`, { miDengJian })
  const shuJu = 响应.data.shu_ju ?? {}
  const yuanYin =
    shuJu.yuan_yin === 'chao_chuang_kou' || shuJu.yuan_yin === 'wei_ming_zhong'
      ? shuJu.yuan_yin
      : null
  return {
    mingZhong: shuJu.ming_zhong === true,
    yuanYin,
    xingShu: typeof shuJu.xing_shu === 'number' ? shuJu.xing_shu : 0,
    shanChu: shuJu.shan_chu === true,
    cheHui: shuJu.che_hui === true,
  }
}

export async function huoQuCheHuiChongBianYuanWen(
  huiHuaId: string,
  xiaoXiId: string,
): Promise<{ yuanWen: string; fuWuQiShiJianChuo: number | null }> {
  const 响应 = await http.get<{
    cheng_gong: boolean
    shu_ju: { yuanWen: string; fuWuQiShiJianChuo?: number }
  }>(`/聊天/会话/${huiHuaId}/消息/${xiaoXiId}/重编原文`)
  const shuJu = 响应.data.shu_ju
  return {
    yuanWen: typeof shuJu?.yuanWen === 'string' ? shuJu.yuanWen : '',
    fuWuQiShiJianChuo:
      typeof shuJu?.fuWuQiShiJianChuo === 'number' && Number.isFinite(shuJu.fuWuQiShiJianChuo)
        ? shuJu.fuWuQiShiJianChuo
        : null,
  }
}

export async function huoQuFuWuQiShiJianChuo(): Promise<number | null> {
  const 响应 = await http.get<{
    cheng_gong: boolean
    shu_ju: { fuWuQiShiJianChuo?: number }
  }>('/聊天/服务器时间')
  const zhi = 响应.data.shu_ju?.fuWuQiShiJianChuo
  return typeof zhi === 'number' && Number.isFinite(zhi) ? zhi : null
}

export interface HaoGanDuLeiJiBianHua {
  lun_ci_shu: number
  xin_ren_du_bian_hua: number
  qin_mi_du_bian_hua: number
  qu_wei_du_bian_hua: number
  guan_huai_du_bian_hua: number
  zong_fen_bian_hua: number
}

export async function huoQuHaoGanDuLeiJiBianHua(huiHuaId: string): Promise<HaoGanDuLeiJiBianHua> {
  const 响应 = await http.get<{ cheng_gong: boolean; shu_ju: HaoGanDuLeiJiBianHua }>(
    `/好感度/${huiHuaId}/累计变化`,
  )
  const shuJu = 响应.data.shu_ju
  return {
    lun_ci_shu: shuJu?.lun_ci_shu ?? 0,
    xin_ren_du_bian_hua: shuJu?.xin_ren_du_bian_hua ?? 0,
    qin_mi_du_bian_hua: shuJu?.qin_mi_du_bian_hua ?? 0,
    qu_wei_du_bian_hua: shuJu?.qu_wei_du_bian_hua ?? 0,
    guan_huai_du_bian_hua: shuJu?.guan_huai_du_bian_hua ?? 0,
    zong_fen_bian_hua: shuJu?.zong_fen_bian_hua ?? 0,
  }
}

export async function fanYiWenBen(
  neiRong: string,
  yuanYu: string = 'auto',
  muBiaoYu: string = 'zh',
): Promise<string> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: { fanYiWenBen: string } }>(
    '/聊天/翻译',
    { neiRong, yuanYu, muBiaoYu },
  )
  return 响应.data.shu_ju.fanYiWenBen
}

export async function zhuanXieYuYin(meiTiId: string): Promise<string | null> {
  try {
    const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: { zhuanXieWenBen: string } }>(
      '/聊天/语音/转写',
      { meiTiId },
    )
    return 响应.data.shu_ju.zhuanXieWenBen || null
  } catch {
    return null
  }
}

export async function biaoJiYiDu(huiHuaId: string): Promise<void> {
  await http.put(`/聊天/会话/${huiHuaId}/已读`)
}

export async function huoQuJunShiLieBiao(): Promise<JunShiXinXi[]> {
  const 响应 = await http.get<{
    cheng_gong: boolean
    shu_ju: { junShiLieBiao: JunShiXinXi[] }
  }>('/聊天/军师/列表')
  return 响应.data.shu_ju.junShiLieBiao
}

export async function qingQiuJunShiZhiDao(
  jiaoSeId: string,
  junShiId: string,
): Promise<JunShiZhiDaoJieGuo> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: JunShiZhiDaoJieGuo }>(
    '/聊天/军师',
    {
      jiaoSeId,
      junShiId,
    },
    {
      timeout: 120000,
    },
  )
  return 响应.data.shu_ju
}

export async function huoQuJunShiJiLu(jiaoSeId: string): Promise<JunShiJiLu[]> {
  const 响应 = await http.get<{ cheng_gong: boolean; shu_ju: { jiLuLieBiao: JunShiJiLu[] } }>(
    `/聊天/军师/记录/${jiaoSeId}`,
  )
  return 响应.data.shu_ju.jiLuLieBiao
}

export async function huoQuJunShiZhiDaoZhuangTai(jiaoSeId: string): Promise<{
  zhuangTai: JunShiZhiDaoZhuangTaiXinXi | null
  keZaiCiZhiDao: boolean
  youLiaoTianJiLu: boolean
}> {
  const 响应 = await http.get<{
    cheng_gong: boolean
    shu_ju: {
      zhuangTai: JunShiZhiDaoZhuangTaiXinXi | null
      keZaiCiZhiDao: boolean
      youLiaoTianJiLu: boolean
    }
  }>(`/聊天/军师/状态/${jiaoSeId}`)
  return {
    zhuangTai: 响应.data.shu_ju.zhuangTai,
    keZaiCiZhiDao: 响应.data.shu_ju.keZaiCiZhiDao,
    youLiaoTianJiLu: 响应.data.shu_ju.youLiaoTianJiLu,
  }
}

export async function huoQuZhanJiFenLeiLieBiao(): Promise<ZhanJiFenLeiLieBiao> {
  const 响应 = await http.get<{
    cheng_gong: boolean
    shu_ju: ZhanJiFenLeiLieBiao
  }>('/战绩/分类')
  return 响应.data.shu_ju
}

export async function chuangJianZhanJiFenLei(mingCheng: string): Promise<ZhanJiFenLei> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: ZhanJiFenLei }>('/战绩/分类', {
    mingCheng,
  })
  return 响应.data.shu_ju
}

export async function gengMingZhanJiFenLei(
  fenLeiId: string,
  mingCheng: string,
  expectedVersion: number,
): Promise<ZhanJiFenLei> {
  const 响应 = await http.put<{ cheng_gong: boolean; shu_ju: ZhanJiFenLei }>(
    `/战绩/分类/${fenLeiId}`,
    { mingCheng, expectedVersion },
  )
  return 响应.data.shu_ju
}

export async function sheZhiMoRenZhanJiFenLei(
  fenLeiId: string,
  expectedVersion: number,
): Promise<ZhanJiFenLei> {
  const 响应 = await http.put<{ cheng_gong: boolean; shu_ju: ZhanJiFenLei }>(
    `/战绩/分类/${fenLeiId}/默认`,
    { expectedVersion },
  )
  return 响应.data.shu_ju
}

export async function baoCunZhanJiFenLeiPaiXu(categoryIds: string[]): Promise<ZhanJiFenLeiLieBiao> {
  const 响应 = await http.put<{ cheng_gong: boolean; shu_ju: ZhanJiFenLeiLieBiao }>(
    '/战绩/分类/排序',
    { categoryIds },
  )
  return 响应.data.shu_ju
}

export async function shanChuZhanJiFenLei(
  fenLeiId: string,
  expectedVersion: number,
): Promise<ZhanJiFenLeiShanChuJieGuo> {
  const 响应 = await http.delete<{
    cheng_gong: boolean
    shu_ju: ZhanJiFenLeiShanChuJieGuo
  }>(`/战绩/分类/${fenLeiId}`, { params: { expectedVersion } })
  return 响应.data.shu_ju
}

export async function huoQuDangAnLieBiao(categoryId?: string): Promise<DangAnXiangQing[]> {
  const 响应 = categoryId
    ? await http.get<{
        cheng_gong: boolean
        shu_ju: { dangAnLieBiao: DangAnXiangQing[] }
      }>('/战绩/列表', { params: { categoryId } })
    : await http.get<{
        cheng_gong: boolean
        shu_ju: { dangAnLieBiao: DangAnXiangQing[] }
      }>('/战绩/列表')
  const lieBiao = 响应.data.shu_ju?.dangAnLieBiao || []
  return lieBiao.map((dangAn) => ({
    ...dangAn,
    zui_hou_liang_tiao: Array.isArray(dangAn.zui_hou_liang_tiao)
      ? dangAn.zui_hou_liang_tiao.slice(-2)
      : [],
  }))
}

export async function yiDongDangAnDaoFenLei(
  sourceCategoryId: string,
  recordId: string,
  targetCategoryId: string,
  expectedVersion: number,
): Promise<ZhanJiDangAnYiDongJieGuo> {
  const 响应 = await http.put<{ cheng_gong: boolean; shu_ju: ZhanJiDangAnYiDongJieGuo }>(
    `/战绩/分类/${sourceCategoryId}/记录/${recordId}`,
    { targetCategoryId, expectedVersion },
  )
  return 响应.data.shu_ju
}

export async function paiXuFenLeiNeiZhanJi(
  categoryId: string,
  recordIds: string[],
  expectedVersion: number,
): Promise<ZhanJiFenLeiPaiXuJieGuo> {
  const 响应 = await http.put<{ cheng_gong: boolean; shu_ju: ZhanJiFenLeiPaiXuJieGuo }>(
    `/战绩/分类/${categoryId}/排序`,
    { recordIds, expectedVersion },
  )
  return 响应.data.shu_ju
}

export async function huoQuDangAnXiangQing(dangAnId: string): Promise<DangAnXiangQing> {
  const 响应 = await http.get<{ cheng_gong: boolean; shu_ju: DangAnXiangQing }>(
    `/战绩/详情/${dangAnId}`,
  )
  return 响应.data.shu_ju
}

export interface 心目中的TA请求参数 {
  weiXinMing?: string
  zhenShiMing?: string
  nianLing?: string
  tongYongTiShiCi?: string
}

function zuZhuangXinMuZhongDeTa(
  ziLiao?: 心目中的TA请求参数 | null,
): Record<string, string | number> | undefined {
  if (!ziLiao) return undefined
  const jieGuo: Record<string, string | number> = {}
  if (ziLiao.weiXinMing) jieGuo.wei_xin_ming = ziLiao.weiXinMing
  if (ziLiao.zhenShiMing) jieGuo.zhen_shi_ming = ziLiao.zhenShiMing
  if (
    ziLiao.nianLing !== undefined &&
    ziLiao.nianLing !== null &&
    String(ziLiao.nianLing).trim() !== ''
  ) {
    const shu = Number(String(ziLiao.nianLing).trim())
    if (Number.isFinite(shu)) jieGuo.nian_ling = Math.max(10, Math.min(99, Math.round(shu)))
  }
  if (ziLiao.tongYongTiShiCi) jieGuo.tong_yong_ti_shi_ci = ziLiao.tongYongTiShiCi
  return Object.keys(jieGuo).length > 0 ? jieGuo : undefined
}

export async function shengChengJiaoSe(
  目标性别: string,
  性格选择: string,
  允许渣型: boolean,
  是否随机性格?: boolean,
  用户性别?: string | null,
  心目中的TA?: 心目中的TA请求参数 | null,
): Promise<ShengChengJiaoSeJieGuo> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: ShengChengJiaoSeJieGuo }>(
    '/生成角色/MBTI生成',
    {
      性别: 请求性别或拒绝(目标性别),
      mbti类型: 性格选择,
      渣男渣女变体: 允许渣型,
      随机性格: 是否随机性格 || false,
      用户性别: 用户性别 ? 请求性别或拒绝(用户性别) : undefined,
      xinMuZhongDeTa: zuZhuangXinMuZhongDeTa(心目中的TA),
    },
    { timeout: 60000 },
  )
  return 响应.data.shu_ju
}

export async function queRenJiaoSe(
  xuanZhongJiaoSe: ShengChengJiaoSeJieGuo,
): Promise<ShengChengJiaoSeJieGuo> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: ShengChengJiaoSeJieGuo }>(
    '/生成角色/确认',
    { xuanZhongJiaoSe },
    { timeout: shengChengJiaoSeChaoShiHaoMiao },
  )
  return 响应.data.shu_ju
}

export interface 档案状态 {
  jie_guo_lei_xing: string
  shi_fou_feng_cun: boolean
  you_xi_yi_jie_shu: boolean
  ke_ji_xu_liao_tian: boolean
  jie_guo_lei_xing_yuan: string
  shi_fou_tong_guan: boolean
  jie_guo_wen_an: string
  shi_fou_zha_xing: boolean
  dang_an_id: string | null
}

export async function huoQuJiaoSeXiangQing(jiaoSeId: string): Promise<{
  jiao_se: Jiaose
  dang_an_zhuang_tai?: 档案状态 | null
}> {
  const 响应 = await http.get<{
    cheng_gong: boolean
    shu_ju: {
      jiao_se: Jiaose
      dang_an_zhuang_tai?: 档案状态 | null
    }
  }>(`/角色/详情/${jiaoSeId}`)
  return 响应.data.shu_ju
}

export interface 军师指导记录项 {
  shi_jian: string
  jiao_se_ming_zi: string
  jun_shi_ming_chen: string
  jian_yi: string
  jian_yi_fen_duan?: JunShiZhiDaoFenDuan | null
  dui_hua_zhai_yao: string
}

export interface 关键事件项 {
  shi_jian: string
  shi_jian_lei_xing: string
  miao_shu: string
}

export interface 复盘批注项 {
  xu_hao: number
  ping_lun: string
  qing_gan?: string
  xiao_xi_ids?: string[]
}

export interface 复盘段项 {
  xu_hao: number
  nei_rong: string
  xiao_xi_ids: string[]
  yuan_xu_hao?: number[]
  shi_jian_chuo?: number | null
  pi_zhu?: 复盘批注项
}

export interface 复盘分组项 {
  id: string
  fan_wei: { qi: number; zhi: number }
  duan_lie_biao: 复盘段项[]
  mo_ren_zhan_kai: boolean
}

export const 复盘状态 = {
  生成中: 'sheng_cheng_zhong',
  已完成: 'yi_wan_cheng',
  无聊天记录: 'wu_liao_tian_ji_lu',
  未生成: 'wei_sheng_cheng',
  生成失败: 'sheng_cheng_shi_bai',
} as const

export type 复盘状态值 = (typeof 复盘状态)[keyof typeof 复盘状态]

export interface 复盘响应 {
  fu_pan_nei_rong: string | null
  fu_pan_shi_jian_xian: 复盘时间线条目[]
  fu_pan_pi_zhu: 复盘批注项[] | null
  fu_pan_duan?: 复盘段项[]
  fu_pan_fen_zu?: 复盘分组项[]
  fu_pan_zong_duan_shu?: number
  fu_pan_hai_you_geng_duo?: boolean
  legacy_pi_zhu_ke_ding_wei?: boolean
  jun_shi_zhi_dao_ji_lu: 军师指导记录项[]
  guan_jian_shi_jian: 关键事件项[]
  jia_zai_zhong: boolean
  fu_pan_zhuang_tai: 复盘状态值
}

export interface 复盘时间线条目 {
  shi_jian: string
  shi_jian_miao_shu: string
  yong_hu_xiao_xi: string
  ai_hui_fu: string
  ai_xin_li_huo_dong: string
}

export interface DuoMoTaiPeiZhi {
  yuYinLiJieQiYong: boolean
  shiPinLiJieQiYong: boolean
  tuXiangShengChengQiYong: boolean
  shiPinShengChengQiYong: boolean
  meiRiShengChengShangXian: number
}

export async function huoQuDuoMoTaiPeiZhi(): Promise<DuoMoTaiPeiZhi> {
  const 响应 = await http.get<{ cheng_gong: boolean; shu_ju: DuoMoTaiPeiZhi }>('/聊天/多模态配置')
  return 响应.data.shu_ju
}

export async function qingQiuYuYinLiJie(
  huiHuaId: string,
  canShu: {
    zhuanXieWenBen?: string
    yinPinShiJianMiaoShu?: string
    shiChangHaoMiao?: number | null
  },
): Promise<string> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: { keDuWenBen: string } }>(
    `/聊天/会话/${huiHuaId}/语音理解`,
    canShu,
  )
  return 响应.data.shu_ju.keDuWenBen
}

export async function qingQiuShengTu(huiHuaId: string, tiShiCi: string): Promise<Xiaoxi> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: Xiaoxi }>(
    `/聊天/会话/${huiHuaId}/生图`,
    { tiShiCi },
    { timeout: 120000 },
  )
  return 响应.data.shu_ju
}

export async function qingQiuShengChengShiPin(huiHuaId: string, tiShiCi: string): Promise<Xiaoxi> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: Xiaoxi }>(
    `/聊天/会话/${huiHuaId}/生成视频`,
    { tiShiCi },
    { timeout: 300000 },
  )
  return 响应.data.shu_ju
}

export async function chongQianMeiTiURL(huiHuaId: string, meiTiId: string): Promise<string | null> {
  try {
    const 响应 = await http.get<{ cheng_gong: boolean; shu_ju: { mei_ti_url: string } }>(
      `/聊天/会话/${huiHuaId}/媒体签名/${meiTiId}`,
    )
    return 响应.data.shu_ju.mei_ti_url || null
  } catch {
    return null
  }
}

export async function huoQuFuPan(dangAnId: string): Promise<复盘响应> {
  const 响应 = await http.get<{ cheng_gong: boolean; shu_ju: 复盘响应 }>(`/战绩/复盘/${dangAnId}`)
  return 响应.data.shu_ju
}

export async function shengChengFuPan(dangAnId: string): Promise<复盘响应> {
  const 响应 = await http.post<{ cheng_gong: boolean; shu_ju: 复盘响应 }>(`/战绩/复盘/${dangAnId}/生成`)
  return 响应.data.shu_ju
}

export async function tiJiaoFanKui(canShu: FanKuiTiJiao): Promise<void> {
  await http.post('/反馈/提交', canShu)
}

export async function shanChuDangAn(dangAnId: string): Promise<{ cheng_gong: boolean }> {
  const 响应 = await http.delete<{ cheng_gong: boolean; shu_ju: { cheng_gong: boolean } }>(
    `/战绩/${dangAnId}`,
  )
  return 响应.data.shu_ju
}

export async function piLiangShanChuDangAn(dangAnIds: string[]): Promise<{
  cheng_gong: boolean
  shan_chu_ids: string[]
}> {
  const 响应 = await http.post<{
    cheng_gong: boolean
    shu_ju: { cheng_gong: boolean; shan_chu_ids: string[] }
  }>('/战绩/批量删除', { dangAnIds })
  return 响应.data.shu_ju
}
