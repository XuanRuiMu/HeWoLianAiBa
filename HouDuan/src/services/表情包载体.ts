import { debug日志 } from '../utils/debug日志'
import { GuiFanGuanXiJieDuanMing } from '../config/好感度配置'
import {
  BiaoQingBaoYunXing,
  表情关系阶段顺序,
  BiaoQingMiDu,
  表情三层闸配置,
  表情抽签配置,
  表情载体配置,
  BiaoQingFaTuPanDing,
  BiaoQingLianXuFaTu,
  表情阶段宽松风格,
  表情用图倾向配置,
} from '../config/表情包配置'
import {
  计算表情度,
  计算爱用图偏好系数,
  推导近期行为信号,
  jiSuanBiaoQingShouGan,
  shiBiaoQingXiaoXi,
} from './表情包频率'
import { 推导表情口味, 推导人设种子键, type BiaoQingKouWei } from './表情口味'
import { 取表情时段常识 } from './表情包时段'
import { 读取爱用图权重, 推进冷场记忆 } from './表情包限流'
import type { AIYinQingShuRu, DirectorCeLue, DuiHuaLiShiXiang, FaTuJueCe } from '../types'

const RiZhiLeiXing = '表情载体'

export type BiaoQingZaiTiYuanYin =
  | '放行'
  | '回敬'
  | '总开关关闭'
  | '危机'
  | '关系未到'
  | '正经事'
  | '深夜倾诉'
  | '强负面'
  | '门控异常'

export type FaTuQiangDu = '高' | '中' | '低'

export const FaTuYuanYin = {
  fangXing: '放行',
  huiJing: '回敬',
  panDingFa: '判定发图',
  panDingBuFa: '判定不发',
  guanXiTaiQian: '关系太浅',
  wuHouXuan: '无候选',
  zhengJingShi: '正经事',
  shenYeQingSu: '深夜倾诉',
  qiangFuMian: '强负面',
  chouQianWeiZhong: 'no_match',
} as const

export type { FaTuJueCe } from '../types'

export interface BiaoQingZaiTiJueCe {
  geiHouXuan: boolean
  yuanYin: BiaoQingZaiTiYuanYin
  yunXuFengGe: readonly string[]
  guanXiJieDuanXuHao: number
  nianLingDang: string
  qiWangJianGeLunShu: number
  shangCiFaTuLunShu: number | null
  quXiang: string
  renSheQiZhi: string[]
  yong_hu_xin_xiao_xi: string
  faTuQuanZhong: number
  gangFaGuoTu: boolean
  kouWei?: BiaoQingKouWei
  du?: number
  duFenXi?: { jieDuanFen: number; siWeiFen: number; xingWeiFen: number }
  lengChangZhi?: number
  yunXuQingXu?: readonly string[] | null
  renSheZhongZiJian?: string
  yong_hu_id?: string
  jiao_se_id?: string
}

interface NianLingDang {
  ming: string
  yunXuFengGe: readonly string[]
  jianGeBeiLv: number
}

function quMoRenDang(): NianLingDang {
  const moRen = 表情载体配置.nianLingFenDang.find(
    (dang) => dang.ming === 表情载体配置.moRenDangMing,
  )
  return {
    ming: 表情载体配置.moRenDangMing,
    yunXuFengGe: moRen?.yunXuFengGe ?? [],
    jianGeBeiLv: moRen?.jianGeBeiLv ?? 1,
  }
}

function quBaoShouJueCe(yuanYin: BiaoQingZaiTiYuanYin): BiaoQingZaiTiJueCe {
  const moRen = quMoRenDang()
  return {
    geiHouXuan: false,
    yuanYin,
    yunXuFengGe: moRen.yunXuFengGe,
    guanXiJieDuanXuHao: 0,
    nianLingDang: moRen.ming,
    qiWangJianGeLunShu: BiaoQingMiDu.jianGe.zuiDa,
    shangCiFaTuLunShu: null,
    quXiang: '偏少',
    renSheQiZhi: ['通用'],
    yong_hu_xin_xiao_xi: '',
    faTuQuanZhong: 0,
    gangFaGuoTu: false,
    du: 0,
    duFenXi: { jieDuanFen: 0, siWeiFen: 0, xingWeiFen: 0 },
    lengChangZhi: 0,
    yunXuQingXu: null,
    renSheZhongZiJian: '',
  }
}

function quWenBen(zhi: unknown): string {
  return typeof zhi === 'string' ? zhi.slice(0, 表情载体配置.wenBenZuiDaChang) : ''
}


function quNianLingDang(nianLing: unknown): NianLingDang {
  if (typeof nianLing !== 'number' || !Number.isFinite(nianLing)) return quMoRenDang()
  const zhengShu = Math.trunc(nianLing)
  if (zhengShu < 10 || zhengShu > 99) return quMoRenDang()
  const mingZhong = 表情载体配置.nianLingFenDang.find((dang) => zhengShu <= dang.nianLingShangXian)
  if (!mingZhong) return quMoRenDang()
  return {
    ming: mingZhong.ming,
    yunXuFengGe: mingZhong.yunXuFengGe,
    jianGeBeiLv: mingZhong.jianGeBeiLv,
  }
}

function quJieDuanXuHao(jieDuan: unknown): number {
  const wenBen = GuiFanGuanXiJieDuanMing(jieDuan)
  const xuHao = 表情关系阶段顺序.indexOf(wenBen)
  return xuHao >= 0 ? xuHao : 0
}


function quWenChang(zhi: unknown): string {
  return typeof zhi === 'string' ? zhi.trim() : ''
}

function hanJuBuPaiChu(wenBen: string, qi: number, ciChang: number): boolean {
  const fuJinBanJing = 6
  const zuo = Math.max(0, qi - fuJinBanJing)
  const you = Math.min(wenBen.length, qi + ciChang + fuJinBanJing)
  const fuJin = wenBen.slice(zuo, you)
  return 表情载体配置.weiJiPaiChuCi.some((paiChu) => fuJin.includes(paiChu))
}

function shiWeiJi(shuRu: AIYinQingShuRu, ceLue?: DirectorCeLue): boolean {
  const yongHu = quWenChang(shuRu?.yong_hu_xin_xiao_xi)
  const fenXi = [quWenChang(ceLue?.qing_gan_fen_xi), quWenChang(ceLue?.yong_hu_yi_tu)].join('\n')
  const geMian: Array<{ wenBen: string; yunXuPaiChu: boolean }> = [
    { wenBen: yongHu, yunXuPaiChu: true },
    { wenBen: fenXi, yunXuPaiChu: false },
  ]
  for (const { wenBen, yunXuPaiChu } of geMian) {
    if (wenBen.trim() === '') continue
    for (const guanJian of 表情载体配置.weiJiGuanJianCi) {
      let qi = -1
      while ((qi = wenBen.indexOf(guanJian, qi + 1)) >= 0) {
        if (yunXuPaiChu && hanJuBuPaiChu(wenBen, qi, guanJian.length)) continue
        return true
      }
    }
  }
  return false
}

function shiHuiJing(liShi: DuiHuaLiShiXiang[]): boolean {
  for (let xia = liShi.length - 1; xia >= 0; xia -= 1) {
    const xiang = liShi[xia]
    if (!xiang || typeof xiang !== 'object') continue
    if (xiang.fa_song_zhe_lei_xing !== 'yonghu') continue
    return shiBiaoQingXiaoXi(xiang)
  }
  return false
}

function qingXiLiShi(zhi: unknown): DuiHuaLiShiXiang[] {
  if (!Array.isArray(zhi)) return []
  return zhi.filter((xiang): xiang is DuiHuaLiShiXiang => Boolean(xiang) && typeof xiang === 'object')
}

function shiGouShu(shuRu: AIYinQingShuRu): boolean {
  const 互动次数 = Number(shuRu?.hao_gan_du?.互动次数)
  if (Number.isFinite(互动次数) && 互动次数 >= 表情载体配置.zuiDiYunXuHuDongCiShu) return true
  const jieDuanXuHao = quJieDuanXuHao(shuRu?.hao_gan_du?.guan_xi_jie_duan)
  return jieDuanXuHao >= quJieDuanXuHao(表情载体配置.zuiDiYunXuJieDuan)
}

function 命中词列(wenBen: string, ciLie: readonly string[]): boolean {
  if (wenBen === '') return false
  const 小写 = wenBen.toLowerCase()
  return ciLie.some((ci) => 小写.includes(ci.toLowerCase()))
}

function 取情绪强度(shuRu: AIYinQingShuRu, ceLue?: DirectorCeLue): number {
  const 候选 = [ceLue?.qing_gan_nong_du, ceLue?.xin_qing_qiang_du, shuRu?.xin_qing_qiang_du]
    .filter((zhi): zhi is number => typeof zhi === 'number' && Number.isFinite(zhi))
  if (候选.length === 0) return 0
  return Math.max(...候选)
}

function 取情绪画面(shuRu: AIYinQingShuRu, ceLue?: DirectorCeLue): string {
  return [
    quWenBen(shuRu?.yong_hu_xin_xiao_xi),
    quWenBen(ceLue?.qing_gan_fen_xi),
    quWenBen(ceLue?.shi_jian_qing_xu),
    quWenBen(shuRu?.dang_qian_xin_qing),
  ]
    .filter((xiang) => xiang !== '')
    .join(String.fromCharCode(10))
}

function 是强负面(shuRu: AIYinQingShuRu, ceLue?: DirectorCeLue): boolean {
  const 画面 = 取情绪画面(shuRu, ceLue)
  if (命中词列(画面, 表情三层闸配置.qiangFuMianPaiChuCi)) return false
  const 命中 = 命中词列(画面, 表情三层闸配置.qiangFuMianGuanJianCi) || 命中词列(画面, 表情三层闸配置.fuMianFangXiangCi)
  if (!命中) return false
  const 强度 = 取情绪强度(shuRu, ceLue)
  return 强度 === 0 || 强度 >= 表情三层闸配置.qiangFuMianQiangDuYuZhi
}

function 是轻难过(shuRu: AIYinQingShuRu, ceLue?: DirectorCeLue): boolean {
  const 画面 = 取情绪画面(shuRu, ceLue)
  if (命中词列(画面, 表情三层闸配置.qiangFuMianPaiChuCi)) return false
  return 命中词列(画面, 表情三层闸配置.qingQingNanGuoCi)
}

function 是正经事(shuRu: AIYinQingShuRu): boolean {
  const 用户 = quWenBen(shuRu?.yong_hu_xin_xiao_xi)
  if (!命中词列(用户, 表情三层闸配置.zhengJingShiGuanJianCi)) return false
  return !命中词列(用户, 表情三层闸配置.zhengJingShiPaiChuCi)
}

export interface BiaoQingChangHePanDing {
  yunXu: boolean
  yuanYin: BiaoQingZaiTiYuanYin | null
  yunXuQingXu: readonly string[] | null
  zhengJingShi: boolean
  shenYeQingSu: boolean
  qiangFuMian: boolean
  qingXuQiangDu: number
}

export function panDuanBiaoQingChangHe(
  shuRu: AIYinQingShuRu,
  ceLue?: DirectorCeLue,
  xianZai: Date = new Date(),
): BiaoQingChangHePanDing {
  const 用户 = quWenBen(shuRu?.yong_hu_xin_xiao_xi)
  const 时段 = 取表情时段常识(xianZai)
  const 强负面 = 是强负面(shuRu, ceLue)
  const 正经事 = 是正经事(shuRu)
  const 深夜倾诉 =
    !强负面 &&
    时段.shiDuan === '深夜' &&
    用户.length >= 表情三层闸配置.shenYeQingSuZuiDuanWenBenChangDu &&
    命中词列(用户, 表情三层闸配置.qingSuGuanJianCi)
  let yuanYin: BiaoQingZaiTiYuanYin | null = null
  if (shiWeiJi(shuRu, ceLue)) yuanYin = '危机'
  else if (强负面) yuanYin = '强负面'
  else if (正经事) yuanYin = '正经事'
  else if (深夜倾诉) yuanYin = '深夜倾诉'
  const 轻难过 = !强负面 && 是轻难过(shuRu, ceLue)
  return {
    yunXu: yuanYin === null,
    yuanYin,
    yunXuQingXu: 轻难过 ? ['安慰'] : null,
    zhengJingShi: 正经事,
    shenYeQingSu: 深夜倾诉,
    qiangFuMian: 强负面,
    qingXuQiangDu: 取情绪强度(shuRu, ceLue),
  }
}

export function panDuanBiaoQingZaiTi(
  shuRu: AIYinQingShuRu,
  ceLue?: DirectorCeLue,
): BiaoQingZaiTiJueCe {
  try {
    const nianLingDang = quNianLingDang(shuRu?.jiao_se?.nian_ling)
    const jieDuanXuHao = quJieDuanXuHao(shuRu?.hao_gan_du?.guan_xi_jie_duan)
    const liShi = qingXiLiShi(shuRu?.dui_hua_li_shi)
    const kouWei = 推导表情口味(shuRu.jiao_se)
    const renSheQiZhi = kouWei.qiZhi
    const shouGan = jiSuanBiaoQingShouGan(
      liShi,
      {
        ie_lei_xing: shuRu?.jiao_se?.ie_lei_xing,
        re_shen_lei_xing: shuRu?.jiao_se?.re_shen_lei_xing,
        ren_she_qi_zhi: renSheQiZhi,
      },
      表情关系阶段顺序[jieDuanXuHao],
    )
    const 信号 = 推导近期行为信号(liShi)
    const 冷场值 = 推进冷场记忆(
      shuRu.jiao_se_id ? shuRu.yong_hu_id : '',
      shuRu.jiao_se_id ?? '',
      信号.shangYiLunLengChang,
      取轮次键(shuRu),
    )
    const 度结果 = 计算表情度({
      jieDuanXuHao,
      xinRenDu: shuRu?.hao_gan_du?.xin_ren_du,
      qinMiDu: shuRu?.hao_gan_du?.qin_mi_du,
      quWeiDu: shuRu?.hao_gan_du?.qu_wei_du,
      guanHuaiDu: shuRu?.hao_gan_du?.guan_huai_du,
      xinHao: 信号,
      lengChangZhi: 冷场值,
    })
    const 偏好系数 = 计算爱用图偏好系数(读取爱用图权重(shuRu?.jiao_se_id ? shuRu.yong_hu_id : '', shuRu?.jiao_se_id ?? ''))
    const pianWenZi = kouWei.yongTuQingXiang === '偏文字'
    const qiWangJianGe = Math.min(
      BiaoQingMiDu.jianGe.zuiDa,
      BiaoQingMiDu.shangCiZhuiSuZuiDuoTiao - 1,
      Math.max(
        BiaoQingMiDu.jianGe.zuiXiao,
        Math.round(
          shouGan.qiWangJianGeLunShu *
            nianLingDang.jianGeBeiLv *
            偏好系数 *
            (pianWenZi ? 表情用图倾向配置.pianWenZiJianGeBeiLv : 1) *
            (1.2 - 0.5 * 度结果.du),
        ),
      ),
    )

    const 场合 = panDuanBiaoQingChangHe(shuRu, ceLue)
    let yuanYin: BiaoQingZaiTiYuanYin = '放行'
    if (!BiaoQingBaoYunXing.daKai) yuanYin = '总开关关闭'
    else if (场合.yuanYin) yuanYin = 场合.yuanYin
    else if (!shiGouShu(shuRu)) yuanYin = '关系未到'
    else if (shiHuiJing(liShi)) yuanYin = '回敬'

    const gangFaGuoTu = shouGan.shangCiFaTuLunShu !== null && shouGan.shangCiFaTuLunShu <= BiaoQingLianXuFaTu.gangFaGuoLunShu
    const qiWang = Math.max(1, shouGan.qiWangJianGeLunShu)
    const jianGeQuanZhong = BiaoQingMiDu.quanZhongJiShu / Math.max(1, qiWang / BiaoQingMiDu.quanZhongBanShuaiLun)
    let faTuQuanZhong =
      jianGeQuanZhong * nianLingDang.jianGeBeiLv * 偏好系数 * (0.85 + 0.3 * 度结果.du)
    if (gangFaGuoTu) faTuQuanZhong *= BiaoQingMiDu.gangFaGuoTuCheng
    if (pianWenZi) faTuQuanZhong *= 表情用图倾向配置.pianWenZiQuanZhongXiShu
    if (typeof ceLue?.qing_gan_nong_du === 'number') {
      faTuQuanZhong *= Math.max(0.3, Math.min(1.4, ceLue.qing_gan_nong_du / 50))
    }
    faTuQuanZhong = Math.max(0, Math.min(2, Number(faTuQuanZhong.toFixed(3))))

    const jueCe: BiaoQingZaiTiJueCe = {
      geiHouXuan: yuanYin === '放行' || yuanYin === '回敬',
      yuanYin,
      yunXuFengGe: nianLingDang.yunXuFengGe,
      guanXiJieDuanXuHao: jieDuanXuHao,
      nianLingDang: nianLingDang.ming,
      qiWangJianGeLunShu: qiWangJianGe,
      shangCiFaTuLunShu: shouGan.shangCiFaTuLunShu,
      quXiang: shouGan.quXiang,
      renSheQiZhi: renSheQiZhi,
      yong_hu_xin_xiao_xi: quWenBen(shuRu?.yong_hu_xin_xiao_xi),
      faTuQuanZhong,
      gangFaGuoTu,
      kouWei,
      du: 度结果.du,
      duFenXi: {
        jieDuanFen: 度结果.jieDuanFen,
        siWeiFen: 度结果.siWeiFen,
        xingWeiFen: 度结果.xingWeiFen,
      },
      lengChangZhi: 冷场值,
      yunXuQingXu: 场合.yunXuQingXu,
      renSheZhongZiJian: 推导人设种子键(shuRu?.jiao_se),
      yong_hu_id: quWenBen(shuRu?.yong_hu_id),
      jiao_se_id: quWenBen(shuRu?.jiao_se_id),
    }
    debug日志.debug(RiZhiLeiXing, '本轮表情载体决策', {
      xiang_qing: {
        jiao_se_id: shuRu?.jiao_se_id ?? '',
        yuan_yin: jueCe.yuanYin,
        gei_hou_xuan: jueCe.geiHouXuan,
        nian_ling_dang: jueCe.nianLingDang,
        feng_ge_shu: jueCe.yunXuFengGe.length,
        jie_duan_xu_hao: jueCe.guanXiJieDuanXuHao,
        qi_wang_jian_ge: jueCe.qiWangJianGeLunShu,
        jian_ge_bei_lv: nianLingDang.jianGeBeiLv,
        ge_ren_xi_shu: 偏好系数,
        du: 度结果.du,
        du_jie_duan: 度结果.jieDuanFen,
        du_si_wei: 度结果.siWeiFen,
        du_xing_wei: 度结果.xingWeiFen,
        leng_chang_zhi: 冷场值,
        yun_xu_qing_xu: 场合.yunXuQingXu?.join(',') ?? '',
        zheng_jing_shi: 场合.zhengJingShi,
        shen_ye_qing_su: 场合.shenYeQingSu,
        qiang_fu_mian: 场合.qiangFuMian,
        qing_xu_qiang_du: 场合.qingXuQiangDu,
        shang_ci_fa_tu: jueCe.shangCiFaTuLunShu,
        qu_xiang: jueCe.quXiang,
        fa_tu_quan_zhong: jueCe.faTuQuanZhong,
        gang_fa_guo_tu: jueCe.gangFaGuoTu,
        zhu_qi_zhi: kouWei.zhuQiZhi,
        ci_qi_zhi: kouWei.ciQiZhi,
        yong_tu_qing_xiang: kouWei.yongTuQingXiang,
      },
    })
    return jueCe
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '表情载体门控异常，本轮不给候选', {
      xiang_qing: { yuan_yin: '门控异常', cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return quBaoShouJueCe('门控异常')
  }
}


function 哈希比例(zhongZi: string): number {
  if (zhongZi === '') return 0.5
  let haXi = 2166136261
  for (let wei = 0; wei < zhongZi.length; wei += 1) {
    haXi ^= zhongZi.charCodeAt(wei)
    haXi = Math.imul(haXi, 16777619) >>> 0
  }
  haXi ^= haXi >>> 16
  haXi = Math.imul(haXi, 0x7feb352d) >>> 0
  haXi ^= haXi >>> 15
  haXi = Math.imul(haXi, 0x846ca68b) >>> 0
  haXi ^= haXi >>> 16
  return (haXi >>> 0) / 4294967296
}

function 取种子(shuRu: AIYinQingShuRu): string {
  const liShi = qingXiLiShi(shuRu?.dui_hua_li_shi)
  for (let xia = liShi.length - 1; xia >= 0; xia -= 1) {
    const xiang = liShi[xia]
    if (!xiang || xiang.fa_song_zhe_lei_xing !== 'yonghu') continue
    const id = typeof xiang.id === 'string' ? xiang.id.trim() : ''
    if (id !== '') return id
  }
  return ''
}

function 取轮次键(shuRu: AIYinQingShuRu): string {
  const 种子 = 取种子(shuRu)
  if (种子 !== '') return 种子
  const liShi = qingXiLiShi(shuRu?.dui_hua_li_shi)
  const 末条 = liShi[liShi.length - 1]
  return `${liShi.length}|${String(末条?.nei_rong ?? '').slice(0, 40)}`
}

function 归一权重(quanZhong: number): number {
  if (!Number.isFinite(quanZhong)) return 0
  return Math.max(0, Math.min(1, quanZhong / BiaoQingFaTuPanDing.faTuQuanZhongShangXian))
}

export function panDuanFaTu(
  shuRu: AIYinQingShuRu,
  ceLue: DirectorCeLue | undefined,
  jueCe: BiaoQingZaiTiJueCe,
): FaTuJueCe {
  if (!jueCe.geiHouXuan) return { fa: false, yuanYin: jueCe.yuanYin, qiangDu: '低' }
  const 归一 = 归一权重(jueCe.faTuQuanZhong)
  if (归一 <= 0) return { fa: false, yuanYin: FaTuYuanYin.panDingBuFa, qiangDu: '低' }
  const 宽Song = 表情阶段宽松风格.length > 0
  if (!宽Song && jueCe.guanXiJieDuanXuHao < 表情关系阶段顺序.indexOf('认识')) {
    return { fa: false, yuanYin: FaTuYuanYin.guanXiTaiQian, qiangDu: '低' }
  }
  const 意图 = typeof ceLue?.biao_qing_yi_tu === 'string' ? ceLue.biao_qing_yi_tu.trim() : ''
  const 度 = typeof jueCe.du === 'number' && Number.isFinite(jueCe.du) ? Math.max(0, Math.min(1, jueCe.du)) : 0
  const 基础 = 表情抽签配置.gaoYiTuJiChu
  const 中基础 = 表情抽签配置.zhongYiTuJiChu
  const 低基础 = 表情抽签配置.diYiTuJiChu
  const 权重系数 = 1 - 表情抽签配置.quanZhongXiShu.gao + 表情抽签配置.quanZhongXiShu.gao * 归一
  const 中权重系数 = 1 - 表情抽签配置.quanZhongXiShu.di + 表情抽签配置.quanZhongXiShu.di * 归一
  const 基 = BiaoQingFaTuPanDing.gaoYiTu.includes(意图)
    ? 基础
    : BiaoQingFaTuPanDing.zhongYiTu.includes(意图)
      ? 中基础
      : 低基础
  const 系数 = BiaoQingFaTuPanDing.gaoYiTu.includes(意图) ? 权重系数 : 中权重系数
  const 概率 = Math.max(0, Math.min(1, 基 * 系数 + 度 * 表情抽签配置.duJiaCheng))
  if (jueCe.yuanYin === '回敬') {
    return { fa: true, yuanYin: FaTuYuanYin.panDingFa, qiangDu: '高' }
  }
  const biLi = 哈希比例(取种子(shuRu))
  const 强度: FaTuQiangDu = BiaoQingFaTuPanDing.gaoYiTu.includes(意图)
    ? '高'
    : BiaoQingFaTuPanDing.zhongYiTu.includes(意图)
      ? '中'
      : '低'
  if (biLi < 概率) return { fa: true, yuanYin: FaTuYuanYin.panDingFa, qiangDu: 强度 }
  debug日志.debug(RiZhiLeiXing, '抽签未中，本轮不发图（no_match）', {
    xiang_qing: {
      jiao_se_id: shuRu?.jiao_se_id ?? '',
      yong_hu_id: shuRu?.yong_hu_id ?? '',
      yi_tu: 意图,
      bi_li: Number(biLi.toFixed(3)),
      gai_lv: Number(概率.toFixed(3)),
      du: Number(度.toFixed(3)),
      qiang_du: 强度,
    },
  })
  return { fa: false, yuanYin: FaTuYuanYin.chouQianWeiZhong, qiangDu: 强度 }
}
