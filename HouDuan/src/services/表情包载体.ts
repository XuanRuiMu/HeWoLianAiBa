import { debug日志 } from '../utils/debug日志'
import { GuiFanGuanXiJieDuanMing } from '../config/好感度配置'
import {
  BiaoQingBaoYunXing,
  表情关系阶段顺序,
  BiaoQingMiDu,
  表情载体配置,
  BiaoQingFaTuPanDing,
  BiaoQingLianXuFaTu,
  表情阶段宽松风格,
  表情用图倾向配置,
} from '../config/表情包配置'
import { jiSuanBiaoQingShouGan, shiBiaoQingXiaoXi } from './表情包频率'
import { 推导表情口味, type BiaoQingKouWei } from './表情口味'
import type { AIYinQingShuRu, DirectorCeLue, DuiHuaLiShiXiang, FaTuJueCe } from '../types'

const RiZhiLeiXing = '表情载体'

export type BiaoQingZaiTiYuanYin =
  | '放行'
  | '回敬'
  | '总开关关闭'
  | '危机'
  | '关系未到'
  | '门控异常'

export type FaTuQiangDu = '高' | '中' | '低'

export const FaTuYuanYin = {
  fangXing: '放行',
  huiJing: '回敬',
  panDingFa: '判定发图',
  panDingBuFa: '判定不发',
  lianXuYiZhi: '连续发图抑制',
  guanXiTaiQian: '关系太浅',
  wuHouXuan: '无候选',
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
  }
}

function quWenBen(zhi: unknown): string {
  return typeof zhi === 'string' ? zhi.slice(0, 表情载体配置.wenBenZuiDaChang) : ''
}

function quGeRenXiShu(jiaoSeId: unknown): number {
  const wenBen = quWenBen(jiaoSeId)
  if (wenBen === '') return 1
  let haXi = 5381
  for (let wei = 0; wei < wenBen.length; wei += 1) {
    haXi = ((haXi << 5) + haXi + wenBen.charCodeAt(wei)) >>> 0
  }
  haXi ^= haXi >>> 16
  haXi = Math.imul(haXi, 0x7feb352d) >>> 0
  haXi ^= haXi >>> 15
  haXi = Math.imul(haXi, 0x846ca68b) >>> 0
  haXi ^= haXi >>> 16
  const biLi = (haXi >>> 0) / 4294967296
  const peiZhi = 表情载体配置.geRenPianHao
  return peiZhi.jianGeZuiXiaoBeiLv + biLi * (peiZhi.jianGeZuiDaBeiLv - peiZhi.jianGeZuiXiaoBeiLv)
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

export function panDuanBiaoQingZaiTi(
  shuRu: AIYinQingShuRu,
  ceLue?: DirectorCeLue,
): BiaoQingZaiTiJueCe {
  try {
    const nianLingDang = quNianLingDang(shuRu?.jiao_se?.nian_ling)
    const geRenXiShu = quGeRenXiShu(shuRu?.jiao_se_id)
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
    const pianWenZi = kouWei.yongTuQingXiang === '偏文字'
    const qiWangJianGe = Math.min(
      BiaoQingMiDu.jianGe.zuiDa,
      BiaoQingMiDu.shangCiZhuiSuZuiDuoTiao - 1,
      Math.max(
        BiaoQingMiDu.jianGe.zuiXiao,
        Math.round(
          shouGan.qiWangJianGeLunShu *
            nianLingDang.jianGeBeiLv *
            geRenXiShu *
            (pianWenZi ? 表情用图倾向配置.pianWenZiJianGeBeiLv : 1),
        ),
      ),
    )

    let yuanYin: BiaoQingZaiTiYuanYin = '放行'
    if (!BiaoQingBaoYunXing.daKai) yuanYin = '总开关关闭'
    else if (shiWeiJi(shuRu, ceLue)) yuanYin = '危机'
    else if (!shiGouShu(shuRu)) yuanYin = '关系未到'
    else if (shiHuiJing(liShi)) yuanYin = '回敬'

    const gangFaGuoTu = shouGan.shangCiFaTuLunShu !== null && shouGan.shangCiFaTuLunShu <= BiaoQingLianXuFaTu.gangFaGuoLunShu
    const qiWang = Math.max(1, shouGan.qiWangJianGeLunShu)
    const jianGeQuanZhong = BiaoQingMiDu.quanZhongJiShu / Math.max(1, qiWang / BiaoQingMiDu.quanZhongBanShuaiLun)
    let faTuQuanZhong = jianGeQuanZhong * nianLingDang.jianGeBeiLv * geRenXiShu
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
        ge_ren_xi_shu: geRenXiShu,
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
  const huiJing = jueCe.yuanYin === '回敬'
  if (!huiJing && jueCe.shangCiFaTuLunShu !== null && jueCe.shangCiFaTuLunShu <= BiaoQingLianXuFaTu.jinZhiLunShu) {
    return { fa: false, yuanYin: FaTuYuanYin.lianXuYiZhi, qiangDu: '低' }
  }
  const yiTu = typeof ceLue?.biao_qing_yi_tu === 'string' ? ceLue.biao_qing_yi_tu.trim() : ''
  const quanZhong = 归一权重(jueCe.faTuQuanZhong)
  const biLi = 哈希比例(取种子(shuRu))
  if (huiJing) return { fa: true, yuanYin: FaTuYuanYin.panDingFa, qiangDu: '高' }
  const kuanSong = 表情阶段宽松风格.length > 0
  if (!kuanSong && jueCe.guanXiJieDuanXuHao < 表情关系阶段顺序.indexOf('认识')) {
    return { fa: false, yuanYin: FaTuYuanYin.guanXiTaiQian, qiangDu: '低' }
  }
  if (BiaoQingFaTuPanDing.gaoYiTu.includes(yiTu)) {
    return { fa: true, yuanYin: FaTuYuanYin.panDingFa, qiangDu: '高' }
  }
  if (BiaoQingFaTuPanDing.zhongYiTu.includes(yiTu)) {
    const gaiLv = quanZhong * BiaoQingFaTuPanDing.zhongQiangDuXiShu
    return biLi < gaiLv
      ? { fa: true, yuanYin: FaTuYuanYin.panDingFa, qiangDu: '中' }
      : { fa: false, yuanYin: FaTuYuanYin.panDingBuFa, qiangDu: '中' }
  }
  const diGaiLv = quanZhong * BiaoQingFaTuPanDing.diQiangDuXiShu
  return biLi < diGaiLv
    ? { fa: true, yuanYin: FaTuYuanYin.panDingFa, qiangDu: '低' }
    : { fa: false, yuanYin: FaTuYuanYin.panDingBuFa, qiangDu: '低' }
}
