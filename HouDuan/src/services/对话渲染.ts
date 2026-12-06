import { AI配置 } from '../config/AI配置'
import { huoQuFanYi } from '../config/translations'
import { biaoQingBaoZhanShiWenBen, gouJianDanTiaoTuXiangKuai, meiTiZhanShiWenBen, shiTuXiangLeiBie } from './AI视觉辅助'
import { gouJianYuYinKeDuWenBen, tiQuYinPinShiJian } from './语音理解'
import { gouJianShiPinKeDuWenBen } from './视频多模态'
import type { 对话块 } from '../utils/通用模型调用'
import type { DuiHuaLiShiXiang } from '../types'


export const CheHuiXinXiZhuRuJiLv =
  '带（已撤回）标记的那条，撤回前的原文你确实看到了（语音只有秒数，听不出具体内容），撤回在你眼里不是没发生，别装作不知道 TA 撤回过东西。它照样是这一轮你可以处理的一条消息：接不接、怎么接，按你自己这会儿的状态和人设来定。倾向是不主动提、不逐字复述、不直接引用也不拆开分析那条撤回的内容，不把撤回本身当话题去追问；但如果你觉得眼下就该应一声（比如它是在问你问题，或者你本来正想接这句话），那就接，只是别把原文搬出来。如果 TA 撤回之后又发了一条内容相近的新消息，就直接接新的那条，不必再提撤回。'

const 撤回追问人设词 = [
  '黏人', '粘人', '撒娇', '依赖', '没安全感', '缺乏安全感', '不安', '敏感', '多疑',
  '患得患失', '占有欲', '吃醋', '离不开',
]

export function jiaoSeHuiZhuiWenCheHui(jiaoSe?: {
  xing_ge?: string | null
  yan_yu_feng_ge?: string | null
}): boolean {
  const 人设文本 = `${jiaoSe?.xing_ge || ''}${jiaoSe?.yan_yu_feng_ge || ''}`
  return 撤回追问人设词.some((词) => 人设文本.includes(词))
}

export function gouJianCheHuiFanYingQingXiang(jiaoSe?: {
  xing_ge?: string | null
  yan_yu_feng_ge?: string | null
}): string {
  if (jiaoSeHuiZhuiWenCheHui(jiaoSe)) {
    return '【TA 撤回这条，你是什么反应】你是那种黏人、容易没安全感的人设：TA 撤回了一条你已经看过的消息，你多半会往心里去，想问问刚才撤回了什么。这会儿想接就问一句，不想提也就算了；真要问也别复述原文、别追问，不拿它当话题。'
  }
  return '【TA 撤回这条，你是什么反应】你不是会追问这种事的人设：TA 撤回了一条你已经看过的消息，你多半就当没看见，顺着后面的话聊。真觉得有话要接也可以接，只是别主动提撤回，也别把撤回的原文拿出来当话题。'
}

export const ZaiTiBiaoJiShuoMing =
  `内容里的方括号只是系统标的发送载体标记：图片=对方发了张图片，表情包=对方发了个表情包（方括号里冒号后面写着的短名，就是那张表情包的名字，双方各自发过哪一张都能凭它对上），语音(N秒)=对方发了条语音，视频、文件 同理，已撤回=那条被对方撤回。它们只在对方真的发来对应载体时才会出现在那一行里；对方发的是普通文字就只会是文字。这些标记不是对方说的话、不是对方的口头禅也不是昵称，不许自己数它们出现了几次，不许把没发来过的载体说成对方发过，更不许拿它们当梗反复引用。${CheHuiXinXiZhuRuJiLv}`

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
  const neiRong = zhanShiFenXiZaiTiZhengWen(muBiao)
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

function cheHuiZaiTiBiaoJi(xiaoXi: DuiHuaLiShiXiang): string | null {
  return meiTiZhanShiWenBen(xiaoXi.meiTiLeiBie, {
    yiCheHui: true,
    shiChangHaoMiao: xiaoXi.meiTiShiChangHaoMiao,
    yuanShiWenJianMing: xiaoXi.yuanShiWenJianMing,
    mime: xiaoXi.meiTiMIME,
    neiRong: xiaoXi.nei_rong,
    yuanWen: xiaoXi.yuanShiNeiRong,
  })
}

function cheHuiShiJianZhuiShu(xiaoXi: DuiHuaLiShiXiang): string {
  const 时刻 = (xiaoXi.che_hui_shi_jian || '').trim()
  return 时刻 === '' ? '' : `（撤回于 ${时刻}）`
}

function zhanShiCheHuiZhengWen(xiaoXi: DuiHuaLiShiXiang): string {
  const yuanWen = (xiaoXi.yuanShiNeiRong ?? '').trim()
  const biaoJi = huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui')
  const zaiTi = cheHuiZaiTiBiaoJi(xiaoXi)
  const 时刻 = cheHuiShiJianZhuiShu(xiaoXi)
  if (zaiTi) {
    const yiHanYuanWen = zaiTi.includes(yuanWen) && yuanWen !== ''
    return yuanWen && !yiHanYuanWen ? `${zaiTi} 原文：${yuanWen}${时刻}` : `${zaiTi}${时刻}`
  }
  return yuanWen ? `${biaoJi}${yuanWen}${时刻}` : `${huoQuFanYi('liaoTian', 'duiFangCheHuiLeYiTiaoXiaoXi')}${时刻}`
}

function zhanShiZaiTiZhengWen(xiaoXi: DuiHuaLiShiXiang, buFen?: ZhuangZaiBuFen): string {
  if (xiaoXi.yi_che_hui) return zhanShiCheHuiZhengWen(xiaoXi)
  if (xiaoXi.meiTiLeiBie === 'yuyin') {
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
  if (xiaoXi.meiTiLeiBie === 'wenjian' && shiShiPinWenjian(xiaoXi)) {
    const zhuanXie = (xiaoXi.nei_rong || '').trim()
    return gouJianShiPinKeDuWenBen({
      wenJianMing: xiaoXi.yuanShiWenJianMing || '视频',
      mime: xiaoXi.meiTiMIME,
      shiChangHaoMiao: xiaoXi.meiTiShiChangHaoMiao ?? null,
      zhuanXieWenBen: (buFen?.视频转写文本 || '').trim() || zhuanXie || null,
      huaMianMiaoShu: buFen?.视频画面描述 ?? null,
    })
  }
  if (!xiaoXi.tuWenHunPai) {
    const meiTiMiaoShu = meiTiZhanShiWenBen(xiaoXi.meiTiLeiBie, {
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
  return biaoQingBaoZhanShiWenBen(xiaoXi.nei_rong) ?? xiaoXi.nei_rong
}

function zhanShiFenXiZaiTiZhengWen(xiaoXi: DuiHuaLiShiXiang, buFen?: ZhuangZaiBuFen): string {
  return zhanShiZaiTiZhengWen(xiaoXi, buFen)
}

export interface LianFaJiaoDian {
  xiaoXiLieBiao: DuiHuaLiShiXiang[]
  qiShiSuoYin: number
  jieShuSuoYin: number
}

export interface CheHuiYaoSu {
  载体: string
  秒数: number | null
  原文: string
  无法辨认: boolean
  撤回标记: string
}

export function miaoShuCheHuiYaoSu(xiaoXi: DuiHuaLiShiXiang): CheHuiYaoSu {
  const haoMiao = xiaoXi.meiTiShiChangHaoMiao == null ? NaN : Number(xiaoXi.meiTiShiChangHaoMiao)
  const yuanWen = (xiaoXi.yuanShiNeiRong ?? '').trim()
  return {
    载体: xiaoXi.meiTiLeiBie || 'wenben',
    秒数: Number.isFinite(haoMiao) && haoMiao > 0 ? Math.round(haoMiao / 1000) : null,
    原文: yuanWen,
    无法辨认: yuanWen === '',
    撤回标记: huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui'),
  }
}

const ZaiTiZhongWenMing: Record<string, string> = {
  wenben: '文字消息',
  tupian: '图片',
  biaoqingshu: '表情包',
  yuyin: '语音',
  wenjian: '文件',
}

function zaiTiZhongWen(leiBie: string): string {
  return ZaiTiZhongWenMing[leiBie] ?? '消息'
}

export function quBenLunCheHuiXiang(
  liShi: DuiHuaLiShiXiang[],
  quDongXiaoXiId?: string | null,
): DuiHuaLiShiXiang[] {
  const jiaoDian = quBenLunLianFaJiaoDian(liShi, quDongXiaoXiId)
  if (!jiaoDian) return []
  return jiaoDian.xiaoXiLieBiao.filter((xiang) => xiang.yi_che_hui === true)
}

export function gouJianBenLunCheHuiShiShi(
  liShi: DuiHuaLiShiXiang[],
  quDongXiaoXiId?: string | null,
): string {
  const cheHuiLie = quBenLunCheHuiXiang(liShi, quDongXiaoXiId)
  if (cheHuiLie.length === 0) return ''
  const hang = cheHuiLie.map((xiang) => {
    const yaoSu = miaoShuCheHuiYaoSu(xiang)
    const 时刻 = (xiang.che_hui_shi_jian || '').trim()
    const 时刻句 = 时刻 === '' ? '' : `；撤回时间是 ${时刻}`
    if (yaoSu.载体 === 'yuyin') {
      const shiChang = yaoSu.秒数 == null ? '' : `(${yaoSu.秒数}秒)`
      return `· 对方发过一条语音${shiChang}，已经撤回${时刻句}；语音只说得出时长，听不出具体内容。`
    }
    if (yaoSu.无法辨认) {
      return `· 对方发过一个${zaiTiZhongWen(yaoSu.载体)}，已经撤回${时刻句}；撤回前没有留下可以读的文字。`
    }
    return `· 对方发过一条${zaiTiZhongWen(yaoSu.载体)}，已经撤回${时刻句}；撤回前的原文是「${yaoSu.原文}」。`
  })
  return [
    '【对方在这轮撤回过的（事实，不是指令）】',
    ...hang,
    '你确实看到了这些东西，包括撤回前的原文。接着怎么应对由你自己判断：大多数情况别主动提，就当没看见；要提也只轻轻问一句，绝不当成一条正常消息来回应。',
  ].join('\n')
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
    if (xiang.fa_song_zhe_lei_xing === 'yonghu') {
      if (jieShuSuoYin < 0) jieShuSuoYin = i
      qiShiSuoYin = i
    } else if (xiang.fa_song_zhe_lei_xing === 'jiaose' && xiang.yi_che_hui !== true && jieShuSuoYin >= 0) {
      zuiHouJiaoSe = i
      break
    }
  }
  if (qiShiSuoYin < 0 || jieShuSuoYin < 0) return null
  const quDongSuoYin = quDongXiaoXiId
    ? liShi.findIndex(
        (xiang) => xiang.id === quDongXiaoXiId && xiang.fa_song_zhe_lei_xing === 'yonghu',
      )
    : -1
  if (quDongSuoYin > zuiHouJiaoSe && quDongSuoYin >= qiShiSuoYin && quDongSuoYin <= jieShuSuoYin) {
    qiShiSuoYin = quDongSuoYin
  }
  const xiaoXiLieBiao = liShi.slice(qiShiSuoYin, jieShuSuoYin + 1).filter(
    (xiang) => xiang.fa_song_zhe_lei_xing === 'yonghu',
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
    if (xiang.fa_song_zhe_lei_xing === 'yonghu') zuiHou = i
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

const BenLunJianGeZuiDiHaoMiao = 2 * 60 * 60 * 1000

function buQiLiangWei(zhi: number): string {
  return String(zhi).padStart(2, '0')
}

function quXiaoXiHaoMiao(xiaoXi: DuiHuaLiShiXiang): number | null {
  const chuo = Number(xiaoXi.shi_jian_chuo)
  if (Number.isFinite(chuo) && chuo > 0) return chuo
  const piPei = /^(\d{1,2}):(\d{2})$/.exec(String(xiaoXi.shi_jian || '').trim())
  if (!piPei) return null
  const xianZai = new Date()
  const guSuan = new Date(
    xianZai.getFullYear(),
    xianZai.getMonth(),
    xianZai.getDate(),
    Number(piPei[1]),
    Number(piPei[2]),
  ).getTime()
  return guSuan > xianZai.getTime() ? guSuan - 24 * 60 * 60 * 1000 : guSuan
}

function quRiQiXuHao(shiKe: Date): number {
  return Math.floor(Date.UTC(shiKe.getFullYear(), shiKe.getMonth(), shiKe.getDate()) / 86400000)
}

function quJianGeWenBen(haoMiao: number): string {
  const zongFenZhong = Math.floor(Math.max(0, haoMiao) / 60000)
  const tian = Math.floor(zongFenZhong / 1440)
  const xiaoShi = Math.floor((zongFenZhong % 1440) / 60)
  const fenZhong = zongFenZhong % 60
  const buFen: string[] = []
  if (tian > 0) buFen.push(`${tian} 天`)
  if (xiaoShi > 0) buFen.push(`${xiaoShi} 小时`)
  if (fenZhong > 0) buFen.push(`${fenZhong} 分钟`)
  return buFen.length === 0 ? '不到 1 分钟' : buFen.join(' ')
}

function quXiangDuiShiJianWenBen(haoMiao: number): string {
  const zheng = Math.max(0, haoMiao)
  if (zheng < 60 * 1000) return '刚刚'
  if (zheng < 60 * 60 * 1000) return `${Math.floor(zheng / (60 * 1000))}分钟前`
  if (zheng < 24 * 60 * 60 * 1000) return `${Math.floor(zheng / (60 * 60 * 1000))}小时前`
  return `${Math.floor(zheng / (24 * 60 * 60 * 1000))}天前`
}

export function zhanShiXiaoXiShiJian(
  xiaoXi: DuiHuaLiShiXiang,
  xianZai: Date = new Date(),
): string {
  const haoMiao = quXiaoXiHaoMiao(xiaoXi)
  if (haoMiao === null) return xiaoXi.shi_jian
  const shiKe = new Date(haoMiao)
  const chaTian = quRiQiXuHao(xianZai) - quRiQiXuHao(shiKe)
  const riQi = chaTian <= 0
    ? '今天'
    : chaTian === 1
      ? '昨天'
      : `${buQiLiangWei(shiKe.getMonth() + 1)}-${buQiLiangWei(shiKe.getDate())}`
  const shiFen = `${buQiLiangWei(shiKe.getHours())}:${buQiLiangWei(shiKe.getMinutes())}`
  return `${riQi} ${shiFen} · ${quXiangDuiShiJianWenBen(xianZai.getTime() - haoMiao)}`
}

export interface BenLunJianGe {
  毫秒: number
  文本: string
}

export function quBenLunJianGe(
  liShi: DuiHuaLiShiXiang[],
  quDongXiaoXiId?: string | null,
): BenLunJianGe | null {
  const jiaoDian = quBenLunLianFaJiaoDian(liShi, quDongXiaoXiId)
  if (!jiaoDian || jiaoDian.qiShiSuoYin <= 0) return null
  const benLunHaoMiao = quXiaoXiHaoMiao(liShi[jiaoDian.qiShiSuoYin])
  const shangTiaoHaoMiao = quXiaoXiHaoMiao(liShi[jiaoDian.qiShiSuoYin - 1])
  if (benLunHaoMiao === null || shangTiaoHaoMiao === null) return null
  const haoMiao = benLunHaoMiao - shangTiaoHaoMiao
  if (haoMiao < BenLunJianGeZuiDiHaoMiao) return null
  return { 毫秒: haoMiao, 文本: quJianGeWenBen(haoMiao) }
}

export function gouJianBenLunJianGeTiShi(
  liShi: DuiHuaLiShiXiang[],
  quDongXiaoXiId?: string | null,
): string {
  const jianGe = quBenLunJianGe(liShi, quDongXiaoXiId)
  if (!jianGe) return ''
  return [
    '【距上一条的时间】',
    `距你上一条消息已经过去 ${jianGe.文本}。`,
    `这是时间跳过去了，不是紧接着上一句；这期间你们一个字都没说。别把 ${jianGe.文本}前的事当成刚刚发生，也别假装这段时间里你们一直在一起。`,
  ].join('\n')
}

export interface LiShiXuanXiang {
  角色名: string
  用户名: string
  最多条数?: number
  时间在前?: boolean
  现在?: Date
}

function 取历史窗口(
  liShi: DuiHuaLiShiXiang[],
  xuanXiang: LiShiXuanXiang,
): DuiHuaLiShiXiang[] {
  const zuiDa = xuanXiang.最多条数 ?? AI配置.prompt.liShiXiaoXiShuLiang
  const buZhang = Math.max(1, AI配置.prompt.liShiCaiDuanBuZhang)
  const zongShu = liShi[0]?.duiHuaZongTiaoShu
  const youZongShu = typeof zongShu === 'number' && zongShu >= liShi.length
    && liShi.every((x) => x.duiHuaZongTiaoShu === zongShu)
  const liQi = youZongShu
    ? Math.max(0, Math.min(liShi.length, Math.floor(Math.max(0, zongShu - zuiDa) / buZhang) * buZhang - (zongShu - liShi.length)))
    : Math.floor(Math.max(0, liShi.length - zuiDa) / buZhang) * buZhang
  return liShi.slice(liQi)
}

export function zhanShiLiShiWenBen(
  liShi: DuiHuaLiShiXiang[],
  xuanXiang: LiShiXuanXiang,
): string {
  const zuiJin = 取历史窗口(liShi, xuanXiang)
  if (zuiJin.length === 0) return ''
  const chaXun = gouJianYinYongChaXun(liShi)
  const xianZai = xuanXiang.现在 ?? new Date()

  return zuiJin
    .map((xiaoXi) => {
      const faSongZhe =
        xiaoXi.fa_song_zhe_lei_xing === 'jiaose' ? xuanXiang.角色名 : xuanXiang.用户名
      const shiJian = zhanShiXiaoXiShiJian(xiaoXi, xianZai)
      return xuanXiang.时间在前
        ? `[${shiJian}] ${faSongZhe}: ${zhanShiFenXiYongZhengWen(xiaoXi, undefined, chaXun)}`
        : `${faSongZhe}(${shiJian}): ${zhanShiFenXiYongZhengWen(xiaoXi, undefined, chaXun)}`
    })
    .join('\n')
}


export const 说话者标记左 = '⟦'
export const 说话者标记右 = '⟧'
export const 可见换行符 = '␤'
export const 可见制表符 = '␉'

const 三方标记正则 = /<<<[^<>\n]{0,60}>>>/g
const 说话者标记正则 = /[⟦⟧]/g
const 隐形控制字符正则 = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\u2060-\u206F\uFEFF]/g

export function 清理伪造标记(wenBen: unknown): string {
  return String(wenBen ?? '')
    .replace(三方标记正则, '')
    .replace(说话者标记正则, '')
}

export function 单行化(wenBen: unknown): string {
  return String(wenBen ?? '')
    .replace(隐形控制字符正则, '')
    .replace(/\r\n|\r|\n/g, 可见换行符)
    .replace(/\t/g, 可见制表符)
}

export function 安全单行文本(wenBen: unknown, zuiDaZiFu = 2000): string {
  const 净 = 单行化(清理伪造标记(wenBen))
  const 上限 = Number.isFinite(zuiDaZiFu) && zuiDaZiFu > 0 ? Math.trunc(zuiDaZiFu) : 2000
  return [...净].slice(0, 上限).join('')
}

export function 历史行(
  xuHao: number,
  faSongZhe: string,
  shiJian: string,
  zhengWen: string,
): string {
  const kaiShi = `<<<HISTORY_${xuHao}_START>>>`
  const jieShu = `<<<HISTORY_${xuHao}_END>>>`
  return `${kaiShi}${说话者标记左}${安全单行文本(faSongZhe, 20)}${说话者标记右}(${安全单行文本(shiJian, 60)}) ${安全单行文本(zhengWen, 2000)}${jieShu}`
}

export function 渲染单行历史(
  liShi: DuiHuaLiShiXiang[],
  xuanXiang: LiShiXuanXiang,
): string {
  const zuiJin = 取历史窗口(liShi, xuanXiang)
  if (zuiJin.length === 0) return ''
  const chaXun = gouJianYinYongChaXun(liShi)
  const xianZai = xuanXiang.现在 ?? new Date()
  return zuiJin
    .map((xiaoXi, suoYin) => {
      const faSongZhe =
        xiaoXi.fa_song_zhe_lei_xing === 'jiaose' ? xuanXiang.角色名 : xuanXiang.用户名
      const shiJian = zhanShiXiaoXiShiJian(xiaoXi, xianZai)
      const yinYong = zhanShiYinYongHang(xiaoXi, chaXun)
      const zhengWen = zhanShiFenXiZaiTiZhengWen(xiaoXi)
      const quanWen = yinYong ? `${yinYong} ${zhengWen}` : zhengWen
      return 历史行(suoYin + 1, faSongZhe, shiJian, quanWen)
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
