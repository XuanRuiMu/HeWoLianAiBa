import { AI配置 } from '../config/AI配置'
import { huoQuFanYi } from '../config/translations'
import { biaoQingBaoZhanShiWenBen, gouJianDanTiaoTuXiangKuai, meiTiZhanShiWenBen, shiTuXiangLeiBie } from './AI视觉辅助'
import { gouJianYuYinKeDuWenBen, tiQuYinPinShiJian } from './语音理解'
import { gouJianShiPinKeDuWenBen } from './视频多模态'
import type { 对话块 } from '../utils/通用模型调用'
import type { DuiHuaLiShiXiang } from '../types'


export const ZaiTiBiaoJiShuoMing =
  '内容里的方括号只是系统标的发送载体标记：图片=对方发了张图片，表情包=对方发了个表情包（方括号里冒号后面写着的短名，就是那张表情包的名字，双方各自发过哪一张都能凭它对上），语音(N秒)=对方发了条语音，视频、文件 同理，已撤回=那条被对方撤回。它们只在对方真的发来对应载体时才会出现在那一行里；对方发的是普通文字就只会是文字。这些标记不是对方说的话、不是对方的口头禅也不是昵称，不许自己数它们出现了几次，不许把没发来过的载体说成对方发过，更不许拿它们当梗反复引用。已撤回那条的原文只帮你理解语境：你可以就「TA 撤回了什么」这件事自然做出反应，但不得在回复里逐字复述或分析那条已撤回的具体内容。'

export interface ZhuangZaiBuFen {
  视频画面描述?: string | null
  视频转写文本?: string | null
  音频事件描述?: string | null
}

function shiShiPinWenjian(xiaoXi: DuiHuaLiShiXiang): boolean {
  const ming = xiaoXi.yuanShiWenJianMing || ''
  const xiaoMIME = (xiaoXi.meiTiMIME || '').toLowerCase()
  return (
    xiaoMIME.startsWith('video/') ||
    ming.toLowerCase().match(/\.(mp4|mov|webm|m4v)$/) !== null
  )
}

export const YinYongZhanShiQianZhui = '引用'

export type YinYongChaXun = (xiaoXiId: string) => DuiHuaLiShiXiang | null

export function gouJianYinYongChaXun(liShi: DuiHuaLiShiXiang[]): YinYongChaXun {
  const suo = new Map<string, DuiHuaLiShiXiang>()
  for (const xiang of liShi) {
    if (xiang.id && !suo.has(xiang.id)) suo.set(xiang.id, xiang)
  }
  return (xiaoXiId: string) => suo.get(xiaoXiId) ?? null
}

function zhanShiYinYongHang(xiaoXi: DuiHuaLiShiXiang, chaXun: YinYongChaXun): string {
  const beiYongId = xiaoXi.beiYongXiaoXiId
  if (!beiYongId || beiYongId === xiaoXi.id) return ''
  const muBiao = chaXun(beiYongId)
  if (!muBiao) return ''
  const neiRong = muBiao.yi_che_hui
    ? `${muBiao.yuanShiNeiRong || ''}${huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui')}`.trim() || huoQuFanYi('liaoTian', 'duiFangCheHuiLeYiTiaoXiaoXi')
    : zhanShiZaiTiZhengWen(muBiao)
  return `${YinYongZhanShiQianZhui}[${muBiao.fa_song_zhe_ming}]: ${neiRong}`
}

export function zhanShiFenXiYongZhengWen(
  xiaoXi: DuiHuaLiShiXiang,
  buFen?: ZhuangZaiBuFen,
  chaXun?: YinYongChaXun,
): string {
  const zhengWen = zhanShiFenXiZaiTiZhengWen(xiaoXi, buFen)
  if (!chaXun) return zhengWen
  const yinYong = zhanShiYinYongHang(xiaoXi, chaXun)
  return yinYong ? `${yinYong}\n${zhengWen}` : zhengWen
}

export function zhanShiXiaoXiZhengWen(
  xiaoXi: DuiHuaLiShiXiang,
  buFen?: ZhuangZaiBuFen,
  chaXun?: YinYongChaXun,
): string {
  const zhengWen = zhanShiFenXiZaiTiZhengWen(xiaoXi, buFen)
  if (!chaXun) return zhengWen
  const yinYong = zhanShiYinYongHang(xiaoXi, chaXun)
  return yinYong ? `${yinYong}\n${zhengWen}` : zhengWen
}

export const WenJianKuaiKai = '<WEN_JIAN_ZHENG_WEN>'
export const WenJianKuaiBi = '</WEN_JIAN_ZHENG_WEN>'

function zhongHeFengLanNeiBiaoJi(wenBen: string): string {
  return wenBen
    .split(WenJianKuaiBi)
    .join('⟨/WEN_JIAN_ZHENG_WEN⟩')
    .split(WenJianKuaiKai)
    .join('⟨WEN_JIAN_ZHENG_WEN⟩')
    .replace(/<\|/g, '⟨|')
    .replace(/\|>/g, '|⟩')
}

function zhanShiWenJianNeiRongKuai(xiaoXi: DuiHuaLiShiXiang): string {
  const tiQu = xiaoXi.wenJianTiQu
  if (xiaoXi.yi_che_hui || !tiQu || tiQu.wenBen.trim() === '') return ''
  const shengMing = [huoQuFanYi('liaoTian', 'wenJianZhengWenShengMing')]
  if (tiQu.beiCaiDuan) shengMing.push(huoQuFanYi('liaoTian', 'wenJianZhengWenBeiCaiDuan'))
  return `${WenJianKuaiKai}\n${zhongHeFengLanNeiBiaoJi(tiQu.wenBen)}\n${WenJianKuaiBi}\n${shengMing.join('')}`
}

function yuYinWuFaShiBieZhanShi(shiChangHaoMiao?: number | null): string {
  const haoMiao = shiChangHaoMiao == null ? NaN : Number(shiChangHaoMiao)
  const shiChang = Number.isFinite(haoMiao) && haoMiao > 0 ? `(${Math.round(haoMiao / 1000)}秒)` : ''
  return `[语音${shiChang}：${huoQuFanYi('liaoTian', 'yuYinWuFaShiBie')}]`
}

function zhanShiZaiTiZhengWen(xiaoXi: DuiHuaLiShiXiang, buFen?: ZhuangZaiBuFen): string {
  if (xiaoXi.meiTiLeiBie === 'yuyin' && !xiaoXi.yi_che_hui) {
    const zhuanXie = (xiaoXi.nei_rong || '').trim()
    const yinPinShiJian = (buFen?.音频事件描述 || '').trim() || tiQuYinPinShiJian(zhuanXie)
    if (zhuanXie || yinPinShiJian) {
      return gouJianYuYinKeDuWenBen({
        zhuanXieWenBen: zhuanXie || null,
        yinPinShiJianMiaoShu: yinPinShiJian || null,
        shiChangHaoMiao: xiaoXi.meiTiShiChangHaoMiao ?? null,
      })
    }
    return yuYinWuFaShiBieZhanShi(xiaoXi.meiTiShiChangHaoMiao ?? null)
  }
  if (xiaoXi.meiTiLeiBie === 'wenjian' && !xiaoXi.yi_che_hui && shiShiPinWenjian(xiaoXi)) {
    const zhuanXie = (xiaoXi.nei_rong || '').trim()
    return gouJianShiPinKeDuWenBen({
      wenJianMing: xiaoXi.yuanShiWenJianMing || '视频',
      mime: xiaoXi.meiTiMIME,
      shiChangHaoMiao: xiaoXi.meiTiShiChangHaoMiao ?? null,
      zhuanXieWenBen: (buFen?.视频转写文本 || '').trim() || zhuanXie || null,
      huaMianMiaoShu: buFen?.视频画面描述 ?? null,
    })
  }
  if (!(xiaoXi.tuWenHunPai && !xiaoXi.yi_che_hui)) {
    const meiTiMiaoShu = meiTiZhanShiWenBen(xiaoXi.meiTiLeiBie, {
      yiCheHui: xiaoXi.yi_che_hui,
      shiChangHaoMiao: xiaoXi.meiTiShiChangHaoMiao,
      yuanShiWenJianMing: xiaoXi.yuanShiWenJianMing,
      mime: xiaoXi.meiTiMIME,
      neiRong: xiaoXi.nei_rong,
    })
    if (meiTiMiaoShu) {
      const wenJianKuai = zhanShiWenJianNeiRongKuai(xiaoXi)
      return wenJianKuai ? `${meiTiMiaoShu}\n${wenJianKuai}` : meiTiMiaoShu
    }
  }
  if (xiaoXi.yi_che_hui) {
    const yuanWen = (xiaoXi.yuanShiNeiRong ?? '').trim()
    const biaoJi = huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui')
    return yuanWen ? `${biaoJi}${yuanWen}` : huoQuFanYi('liaoTian', 'duiFangCheHuiLeYiTiaoXiaoXi')
  }
  return biaoQingBaoZhanShiWenBen(xiaoXi.nei_rong) ?? xiaoXi.nei_rong
}

function zhanShiFenXiZaiTiZhengWen(xiaoXi: DuiHuaLiShiXiang, buFen?: ZhuangZaiBuFen): string {
  if (!xiaoXi.yi_che_hui) return zhanShiZaiTiZhengWen(xiaoXi, buFen)
  const yuanWen = (xiaoXi.yuanShiNeiRong ?? '').trim()
  const biaoJi = huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui')
  if (xiaoXi.meiTiLeiBie) {
    const zaiTi = meiTiZhanShiWenBen(xiaoXi.meiTiLeiBie, {
      yiCheHui: true,
      shiChangHaoMiao: xiaoXi.meiTiShiChangHaoMiao,
      yuanShiWenJianMing: xiaoXi.yuanShiWenJianMing,
      mime: xiaoXi.meiTiMIME,
      neiRong: xiaoXi.nei_rong,
    })
    if (zaiTi) return yuanWen ? `${zaiTi} ${biaoJi}${yuanWen}` : zaiTi
  }
  return yuanWen ? `${biaoJi}${yuanWen}` : huoQuFanYi('liaoTian', 'duiFangCheHuiLeYiTiaoXiaoXi')
}

export interface LianFaJiaoDian {
  xiaoXiLieBiao: DuiHuaLiShiXiang[]
  qiShiSuoYin: number
  jieShuSuoYin: number
}

export function quBenLunLianFaJiaoDian(
  liShi: DuiHuaLiShiXiang[],
  quDongXiaoXiId?: string | null,
): LianFaJiaoDian | null {
  let zuiHouJiaoSe = -1
  let qiShiSuoYin = -1
  let jieShuSuoYin = -1
  for (let i = liShi.length - 1; i >= 0; i--) {
    const xiang = liShi[i]
    if (xiang.fa_song_zhe_lei_xing === 'yonghu' && !xiang.yi_che_hui) {
      if (jieShuSuoYin < 0) jieShuSuoYin = i
      qiShiSuoYin = i
    } else if (xiang.fa_song_zhe_lei_xing === 'jiaose' && jieShuSuoYin >= 0) {
      zuiHouJiaoSe = i
      break
    }
  }
  if (qiShiSuoYin < 0 || jieShuSuoYin < 0) return null
  const quDongSuoYin = quDongXiaoXiId
    ? liShi.findIndex(
        (xiang) => xiang.id === quDongXiaoXiId && xiang.fa_song_zhe_lei_xing === 'yonghu' && !xiang.yi_che_hui,
      )
    : -1
  if (quDongSuoYin > zuiHouJiaoSe && quDongSuoYin >= qiShiSuoYin && quDongSuoYin <= jieShuSuoYin) {
    qiShiSuoYin = quDongSuoYin
  }
  const xiaoXiLieBiao = liShi.slice(qiShiSuoYin, jieShuSuoYin + 1).filter(
    (xiang) => xiang.fa_song_zhe_lei_xing === 'yonghu' && !xiang.yi_che_hui,
  )
  return xiaoXiLieBiao.length === 0 ? null : { xiaoXiLieBiao, qiShiSuoYin, jieShuSuoYin }
}

export function gouJianBenLunJiaoDianZhanShi(
  liShi: DuiHuaLiShiXiang[],
  jiaoDian: LianFaJiaoDian,
): string {
  return jiaoDian.xiaoXiLieBiao
    .map((xiang) => zhanShiXiaoXiZhengWen(xiang))
    .filter((wenBen) => wenBen.trim() !== '')
    .join('\n')
}

export function guiFenZuiXinLianFaJiaoDian(liShi: DuiHuaLiShiXiang[]): LianFaJiaoDian | null {
  let zuiHou = -1
  for (let i = liShi.length - 1; i >= 0; i--) {
    const xiang = liShi[i]
    if (xiang.fa_song_zhe_lei_xing === 'yonghu' && !xiang.yi_che_hui) zuiHou = i
    if (xiang.fa_song_zhe_lei_xing === 'jiaose') break
  }
  if (zuiHou < 0) return null
  return { xiaoXiLieBiao: [liShi[zuiHou]], qiShiSuoYin: zuiHou, jieShuSuoYin: zuiHou }
}

export function gouJianLiShiYuBenLunFenQu(
  liShi: DuiHuaLiShiXiang[],
  quDongXiaoXiId?: string | null,
): { beiJing: DuiHuaLiShiXiang[]; jiaoDian: LianFaJiaoDian | null } {
  const jiaoDian = quBenLunLianFaJiaoDian(liShi, quDongXiaoXiId)
  if (!jiaoDian) return { beiJing: liShi, jiaoDian: null }
  return {
    beiJing: liShi.slice(0, jiaoDian.qiShiSuoYin),
    jiaoDian,
  }
}

export function quZuiXinYongHuXiaoXiXiang(
  liShi: DuiHuaLiShiXiang[],
): DuiHuaLiShiXiang | null {
  for (let i = liShi.length - 1; i >= 0; i--) {
    if (liShi[i].fa_song_zhe_lei_xing === 'yonghu') return liShi[i]
  }
  return null
}

export function quBenLunJiaoDianXiaoXiXiang(
  liShi: DuiHuaLiShiXiang[],
  quDongXiaoXiId?: string | null,
): DuiHuaLiShiXiang | null {
  if (quDongXiaoXiId) {
    for (let i = liShi.length - 1; i >= 0; i--) {
      if (liShi[i].id === quDongXiaoXiId && liShi[i].fa_song_zhe_lei_xing === 'yonghu') return liShi[i]
    }
  }
  return quZuiXinYongHuXiaoXiXiang(liShi)
}

export interface LiShiFenQu {
  背景: DuiHuaLiShiXiang[]
  焦点: DuiHuaLiShiXiang | null
}

export function fenGeZuiXinYongHuXiaoXi(liShi: DuiHuaLiShiXiang[]): LiShiFenQu {
  const jiaoDian = quBenLunLianFaJiaoDian(liShi, null)
  if (!jiaoDian) return { 背景: liShi, 焦点: null }
  return {
    背景: liShi.slice(0, jiaoDian.qiShiSuoYin),
    焦点: jiaoDian.xiaoXiLieBiao[jiaoDian.xiaoXiLieBiao.length - 1] ?? null,
  }
}

export interface LiShiXuanXiang {
  角色名: string
  用户名: string
  最多条数?: number
  时间在前?: boolean
}

export function zhanShiLiShiWenBen(
  liShi: DuiHuaLiShiXiang[],
  xuanXiang: LiShiXuanXiang,
): string {
  const zuiDa = xuanXiang.最多条数 ?? AI配置.prompt.liShiXiaoXiShuLiang
  const buZhang = Math.max(1, AI配置.prompt.liShiCaiDuanBuZhang)
  const zongShu = liShi[0]?.duiHuaZongTiaoShu
  const youZongShu = typeof zongShu === 'number' && zongShu >= liShi.length
    && liShi.every((x) => x.duiHuaZongTiaoShu === zongShu)
  const liQi = youZongShu
    ? Math.max(0, Math.min(liShi.length, Math.floor(Math.max(0, zongShu - zuiDa) / buZhang) * buZhang - (zongShu - liShi.length)))
    : Math.floor(Math.max(0, liShi.length - zuiDa) / buZhang) * buZhang
  const zuiJin = liShi.slice(liQi)
  if (zuiJin.length === 0) return ''
  const chaXun = gouJianYinYongChaXun(liShi)

  return zuiJin
    .map((xiaoXi) => {
      const faSongZhe =
        xiaoXi.fa_song_zhe_lei_xing === 'jiaose' ? xuanXiang.角色名 : xuanXiang.用户名
      return xuanXiang.时间在前
        ? `[${xiaoXi.shi_jian}] ${faSongZhe}: ${zhanShiFenXiYongZhengWen(xiaoXi, undefined, chaXun)}`
        : `${faSongZhe}(${xiaoXi.shi_jian}): ${zhanShiFenXiYongZhengWen(xiaoXi, undefined, chaXun)}`
    })
    .join('\n')
}

export function quBenLunDengDaiHuiFuXiang(liShi: DuiHuaLiShiXiang[]): DuiHuaLiShiXiang[] {
  let qi = liShi.length
  while (qi > 0 && liShi[qi - 1].fa_song_zhe_lei_xing === 'yonghu') qi--
  return liShi.slice(qi)
}

export async function zhuRuBenLunTuXiangKuai(
  liShi: DuiHuaLiShiXiang[],
): Promise<对话块[]> {
  const shangXian = AI配置.prompt.benLunTuXiangZuiDuoZhuRuShu
  const houXuan = quBenLunDengDaiHuiFuXiang(liShi).filter(
    (xiang) => !xiang.yi_che_hui && shiTuXiangLeiBie(xiang.meiTiLeiBie),
  )
  const jieGuo: 对话块[] = []
  for (const xiang of houXuan.slice(-shangXian)) {
    jieGuo.push(...(await gouJianDanTiaoTuXiangKuai(xiang)))
  }
  return jieGuo
}
