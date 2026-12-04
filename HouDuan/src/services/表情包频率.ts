import { BiaoQingMiDu, 表情度配置, 表情爱用图配置, 表情关系阶段顺序 } from '../config/表情包配置'
import { GuiFanGuanXiJieDuanMing } from '../config/好感度配置'
import { tiQuBiaoQingBaoDuanMing } from './表情包标记'
import type { DuiHuaLiShiXiang } from '../types'

export type BiaoQingQuXiang = '偏少' | '正常' | '偏多'

export interface BiaoQingShouGanJieGuo {
  shangCiFaTuLunShu: number | null
  duiFangJinQiTuShu: number
  ziJiJinQiTuShu: number
  qiWangJianGeLunShu: number
  quXiang: BiaoQingQuXiang
}

interface JiaoSeXiangGuan {
  ie_lei_xing?: string
  re_shen_lei_xing?: string
  ren_she_qi_zhi?: readonly string[]
}

export function shiBiaoQingXiaoXi(xiang: Pick<DuiHuaLiShiXiang, 'meiTiLeiBie' | 'nei_rong'>): boolean {
  if (xiang.meiTiLeiBie === BiaoQingMiDu.ziLiaoBiaoQingLeiBie) return true
  const neiRong = typeof xiang.nei_rong === 'string' ? xiang.nei_rong : ''
  if (neiRong === '') return false
  return tiQuBiaoQingBaoDuanMing(neiRong).length > 0
}

export function 取最近表情短名(
  liShi: DuiHuaLiShiXiang[] | null | undefined,
  faSongZhe: 'jiaose' | 'yonghu',
  tiaoShu: number,
): string[] {
  const quanBu = Array.isArray(liShi) ? liShi : []
  const shangXian = Math.max(1, Math.floor(tiaoShu))
  const jieGuo: string[] = []
  for (let wei = quanBu.length - 1; wei >= 0 && jieGuo.length < shangXian; wei -= 1) {
    const xiang = quanBu[wei]
    if (xiang.fa_song_zhe_lei_xing !== faSongZhe) continue
    const neiRong = typeof xiang.nei_rong === 'string' ? xiang.nei_rong : ''
    for (const duanMing of tiQuBiaoQingBaoDuanMing(neiRong)) {
      if (jieGuo.includes(duanMing)) continue
      jieGuo.push(duanMing)
    }
  }
  return jieGuo
}

function quRenGeXiShu(jiaoSe?: JiaoSeXiangGuan | null, guanXiJieDuan?: string | null): number {
  const xiShu = BiaoQingMiDu.renGeXiShu
  const qiZhiBiao = BiaoQingMiDu.qiZhiXiShu as Record<string, number>
  const ming = GuiFanGuanXiJieDuanMing(guanXiJieDuan)
  const shiManRe = jiaoSe?.re_shen_lei_xing === BiaoQingMiDu.manReBiaoShi
  const shiGangRenShi = BiaoQingMiDu.manReGangRenShiJieDuan.includes(ming)

  const shiNeiXiang = jiaoSe?.ie_lei_xing === 'I'
  const shiWaiXiang = jiaoSe?.ie_lei_xing === 'E'
  let ieXiShu = 1
  if (shiNeiXiang) ieXiShu = xiShu.neiXiang
  else if (shiWaiXiang) ieXiShu = xiShu.waiXiang
  if (shiManRe && shiGangRenShi) ieXiShu *= xiShu.manReGangRenShi

  const qiZhi = Array.isArray(jiaoSe?.ren_she_qi_zhi) ? jiaoSe.ren_she_qi_zhi : []
  if (qiZhi.length > 0) {
    let ji = 0
    let shu = 0
    for (const zhi of qiZhi) {
      const z = qiZhiBiao[zhi]
      if (typeof z === 'number' && Number.isFinite(z)) {
        ji += z
        shu += 1
      }
    }
    if (shu > 0) return (ji / shu) * ieXiShu
  }

  return ieXiShu
}

function quGuanXiXiShu(guanXiJieDuan?: string | null): number {
  const biao = BiaoQingMiDu.guanXiXiShu as Record<string, number>
  if (typeof guanXiJieDuan !== 'string' || guanXiJieDuan === '') return 1
  const xiShu = biao[guanXiJieDuan]
  return typeof xiShu === 'number' && Number.isFinite(xiShu) ? xiShu : 1
}

function quQuXiang(miDu: number): BiaoQingQuXiang {
  const yu = BiaoQingMiDu.quXiangYu
  if (miDu < yu.偏少) return '偏少'
  if (miDu > yu.偏多) return '偏多'
  return '正常'
}

export function jiSuanBiaoQingShouGan(
  liShi: DuiHuaLiShiXiang[] | null | undefined,
  jiaoSe?: JiaoSeXiangGuan | null,
  guanXiJieDuan?: string | null,
): BiaoQingShouGanJieGuo {
  const quanBu = Array.isArray(liShi) ? liShi : []
  const chuangKouTiaoShu = BiaoQingMiDu.chuangKouTiaoShu
  const chuangKou = quanBu.slice(-chuangKouTiaoShu)
  let ziJiJinQiTuShu = 0
  let duiFangJinQiTuShu = 0
  for (const xiang of chuangKou) {
    if (!shiBiaoQingXiaoXi(xiang)) continue
    if (xiang.fa_song_zhe_lei_xing === 'jiaose') ziJiJinQiTuShu += 1
    else if (xiang.fa_song_zhe_lei_xing === 'yonghu') duiFangJinQiTuShu += 1
  }

  let shangCiFaTuLunShu: number | null = null
  let juLi = 0
  for (let xia = quanBu.length - 1; xia >= 0; xia -= 1) {
    const xiang = quanBu[xia]
    if (xiang.fa_song_zhe_lei_xing === 'jiaose' && shiBiaoQingXiaoXi(xiang)) {
      shangCiFaTuLunShu = juLi
      break
    }
    juLi += 1
    if (juLi > BiaoQingMiDu.shangCiZhuiSuZuiDuoTiao) break
  }

  const huHuiXiShu =
    duiFangJinQiTuShu > 0 ? BiaoQingMiDu.huHui.duiFangYou : BiaoQingMiDu.huHui.duiFangWu
  const miDu =
    BiaoQingMiDu.jiXian *
    quRenGeXiShu(jiaoSe, guanXiJieDuan) *
    quGuanXiXiShu(guanXiJieDuan) *
    huHuiXiShu
  const yuanJianGe = miDu > 0 ? Math.round(1 / miDu) : BiaoQingMiDu.jianGe.zuiDa
  const qiWangJianGeLunShu = Math.max(
    BiaoQingMiDu.jianGe.zuiXiao,
    Math.min(BiaoQingMiDu.jianGe.zuiDa, yuanJianGe),
  )

  return {
    shangCiFaTuLunShu,
    duiFangJinQiTuShu,
    ziJiJinQiTuShu,
    qiWangJianGeLunShu,
    quXiang: quQuXiang(miDu),
  }
}

export interface BiaoQingJinQiXingWeiXinHao {
  zuiJinPingJunChangDu: number
  qianQiPingJunChangDu: number
  changDuQuShi: number
  huiBi: boolean
  zhuDongCiShu: number
  qianQiZhuDongCiShu: number
  zhuDongQuShi: number
  shangYiLunLengChang: boolean
}

export interface BiaoQingDuShuJu {
  jieDuanXuHao: number
  xinRenDu?: number | null
  qinMiDu?: number | null
  quWeiDu?: number | null
  guanHuaiDu?: number | null
  xinHao: BiaoQingJinQiXingWeiXinHao
  lengChangZhi?: number
}

export interface BiaoQingDuJieGuo {
  du: number
  jieDuanFen: number
  siWeiFen: number
  xingWeiFen: number
  lengChangZhi: number
}

export interface BiaoQingDuZhuangTai {
  lengChangZhi: number
  gengXinShiKe: number
}

const 冷场词: readonly string[] = ['嗯', '哦', '噢', '好', '行', '好的', '嗯嗯', '在', '没事', '随便你', '……', '...']

function quWenBenZhi(xiang: DuiHuaLiShiXiang | null | undefined): string {
  const wenBen = typeof xiang?.nei_rong === 'string' ? xiang.nei_rong : ''
  return wenBen.trim()
}

function 是玩家文字(xiang: DuiHuaLiShiXiang | null | undefined): boolean {
  if (!xiang || typeof xiang !== 'object') return false
  if (xiang.fa_song_zhe_lei_xing !== 'yonghu') return false
  return xiang.lei_xing !== 'biaoQingBao'
}

function 平均长度(列表: readonly DuiHuaLiShiXiang[]): number {
  if (列表.length === 0) return 0
  let 和 = 0
  for (const 条 of 列表) 和 += quWenBenZhi(条).length
  return 和 / 列表.length
}

function 命中词(wenBen: string, ciLie: readonly string[]): boolean {
  if (wenBen === '') return false
  const 小写 = wenBen.toLowerCase()
  return ciLie.some((ci) => 小写.includes(ci.toLowerCase()))
}

function 是主动(wenBen: string): boolean {
  return 命中词(wenBen, 表情度配置.xingWei.zhuDongCi)
}

export function 推导近期行为信号(
  liShi: DuiHuaLiShiXiang[] | null | undefined,
): BiaoQingJinQiXingWeiXinHao {
  const 玩家 = (Array.isArray(liShi) ? liShi : []).filter(是玩家文字)
  const 条数 = 表情度配置.xingWei.jinQiTiaoShu
  const 前期条数 = 表情度配置.xingWei.qianQiTiaoShu
  const 最近 = 玩家.slice(-条数)
  const 前期 = 玩家.slice(-(条数 + 前期条数), -条数)
  const 最近长度 = 平均长度(最近)
  const 前期长度 = 平均长度(前期)
  const 基准 = Math.max(表情度配置.xingWei.changDuJiZhun, 前期长度)
  const 长度趋势 = 最近.length === 0 ? 0 : Math.max(-1, Math.min(1, (最近长度 - 前期长度) / 基准))
  const 最近主动 = 最近.filter((条) => 是主动(quWenBenZhi(条))).length
  const 前期主动 = 前期.filter((条) => 是主动(quWenBenZhi(条))).length
  const 主动趋势 = Math.max(
    -1,
    Math.min(1, (最近主动 - 前期主动) / Math.max(最近.length + 前期.length, 1)),
  )
  const 末两条 = 最近.slice(-2).map(quWenBenZhi)
  const 回避 = 末两条.some((wen) => 命中词(wen, 表情度配置.xingWei.huiBiCi))
  const 末条 = 最近.length > 0 ? quWenBenZhi(最近[最近.length - 1]) : ''
  const 末条问句 = /[?？]/.test(末条) || 是主动(末条)
  const 上一轮冷场 =
    末条 !== '' &&
    !末条问句 &&
    (末条.length <= 表情度配置.xingWei.duanHuiFuChangDu || 冷场词.includes(末条))
  return {
    zuiJinPingJunChangDu: Number(最近长度.toFixed(2)),
    qianQiPingJunChangDu: Number(前期长度.toFixed(2)),
    changDuQuShi: Number(长度趋势.toFixed(3)),
    huiBi: 回避,
    zhuDongCiShu: 最近主动,
    qianQiZhuDongCiShu: 前期主动,
    zhuDongQuShi: Number(主动趋势.toFixed(3)),
    shangYiLunLengChang: 上一轮冷场,
  }
}

function 归一(xianZhi: number, zuiXiao: number, zuiDa: number): number {
  if (!Number.isFinite(xianZhi)) return 0
  if (zuiDa <= zuiXiao) return 0
  return Math.max(0, Math.min(1, (xianZhi - zuiXiao) / (zuiDa - zuiXiao)))
}

export function 计算表情度(canShu: BiaoQingDuShuJu): BiaoQingDuJieGuo {
  const 权重 = 表情度配置.quanZhong
  const 阶段序号 = Number.isFinite(canShu?.jieDuanXuHao) ? Math.max(0, canShu.jieDuanXuHao) : 0
  const 阶段上限 = Math.max(1, 表情关系阶段顺序.length - 1)
  const jieDuanFen = Math.min(1, 阶段序号 / 阶段上限)
  const 四维 = [canShu?.xinRenDu, canShu?.qinMiDu, canShu?.quWeiDu, canShu?.guanHuaiDu].filter(
    (zhi): zhi is number => typeof zhi === 'number' && Number.isFinite(zhi),
  )
  const 四维均值 = 四维.length === 0 ? 0 : 四维.reduce((和, zhi) => 和 + zhi, 0) / 四维.length
  const siWeiFen = 归一(四维均值, 0, 表情度配置.siWeiShangXian)
  const 信号 = canShu?.xinHao
  const 冷场值 =
    typeof canShu?.lengChangZhi === 'number' && Number.isFinite(canShu.lengChangZhi)
      ? Math.max(0, Math.min(表情度配置.xingWei.lengChangShangXian, canShu.lengChangZhi))
      : 0
  const 行为原分 =
    0.5 +
    表情度配置.xingWei.changDuQuanZhong * (信号?.changDuQuShi ?? 0) +
    表情度配置.xingWei.zhuDongQuanZhong * (信号?.zhuDongQuShi ?? 0) -
    (信号?.huiBi ? 表情度配置.xingWei.huiBiFaFen : 0) -
    表情度配置.xingWei.lengChangQuanZhong * 冷场值
  const xingWeiFen = Math.max(0, Math.min(1, 行为原分))
  const du = Math.max(
    0,
    Math.min(1, 权重.jieDuan * jieDuanFen + 权重.siWei * siWeiFen + 权重.xingWei * xingWeiFen),
  )
  return {
    du: Number(du.toFixed(3)),
    jieDuanFen: Number(jieDuanFen.toFixed(3)),
    siWeiFen: Number(siWeiFen.toFixed(3)),
    xingWeiFen: Number(xingWeiFen.toFixed(3)),
    lengChangZhi: Number(冷场值.toFixed(3)),
  }
}

export function 推演冷场值(旧值: number, 本轮冷场: boolean, 距上次毫秒: number): number {
  const 起 = Number.isFinite(旧值)
    ? Math.max(0, Math.min(表情度配置.xingWei.lengChangShangXian, 旧值))
    : 0
  const 折半期 = Math.max(1, 表情度配置.xingWei.lengChangBanShuaiHaoMiao)
  const 经过 = Number.isFinite(距上次毫秒) && 距上次毫秒 > 0 ? 距上次毫秒 : 0
  const 衰减后 = 起 * Math.pow(0.5, 经过 / 折半期)
  const 下轮 = 本轮冷场
    ? 衰减后 + 表情度配置.xingWei.lengChangZengLiang
    : 衰减后 - 表情度配置.xingWei.lengChangHuiLuo
  return Number(Math.max(0, Math.min(表情度配置.xingWei.lengChangShangXian, 下轮)).toFixed(3))
}

export function 衰减爱用图权重(quanZhong: number, 距上次毫秒: number): number {
  const 基础 = 表情爱用图配置.jiChuQuanZhong
  const 当前 = Number.isFinite(quanZhong) ? quanZhong : 基础
  const 经过 = Number.isFinite(距上次毫秒) && 距上次毫秒 > 0 ? 距上次毫秒 : 0
  const 折半期 = Math.max(1, 表情爱用图配置.banShuaiHaoMiao)
  return 基础 + (当前 - 基础) * Math.pow(0.5, 经过 / 折半期)
}

export function 累加爱用图权重(quanZhong: number, 距上次毫秒: number): number {
  const 衰减后 = 衰减爱用图权重(quanZhong, 距上次毫秒)
  const 下一 = Math.min(
    表情爱用图配置.quanZhongShangXian,
    Math.max(表情爱用图配置.quanZhongXiaXian, 衰减后 + 表情爱用图配置.meiCiZengLiang),
  )
  return Number(下一.toFixed(3))
}

export function 计算爱用图偏好系数(
  biao: ReadonlyMap<string, number> | null | undefined,
): number {
  if (!biao || biao.size === 0) return 1
  let 和 = 0
  for (const 值 of biao.values()) {
    if (Number.isFinite(值)) 和 += 值
  }
  const 均值 = 和 / biao.size
  const 系数 =
    表情爱用图配置.pianHaoXiShu.jiChu - 表情爱用图配置.pianHaoXiShu.xiShu * 均值
  return Number(
    Math.max(
      表情爱用图配置.pianHaoXiShu.zuiDi,
      Math.min(表情爱用图配置.pianHaoXiShu.zuiGao, 系数),
    ).toFixed(3),
  )
}

export function 衰减连续次数(lianXu: number, 距上次毫秒: number): number {
  if (!Number.isFinite(lianXu) || lianXu <= 0) return 0
  const 经过 = Number.isFinite(距上次毫秒) && 距上次毫秒 > 0 ? 距上次毫秒 : 0
  const 折半期 = Math.max(1, 表情爱用图配置.banShuaiHaoMiao)
  return lianXu * Math.pow(0.5, 经过 / 折半期)
}

export function 计算近期抑制(lianXu: number): number {
  const 有效 = Number.isFinite(lianXu) && lianXu > 0 ? lianXu : 0
  return Number((1 / (1 + 表情爱用图配置.lianXuYiZhiXiShu * 有效)).toFixed(3))
}
