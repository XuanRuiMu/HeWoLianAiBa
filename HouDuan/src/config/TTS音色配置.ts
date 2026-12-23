import { 解析性别, type 性别内部形态 } from '../utils/性别'

export interface QwenTTSYinSeXinXi {
  ming: string
  zhongWenMing: string
  xingBie: 性别内部形态
  miaoShu: string
}

export const QwenTTSYinSeLieBiao: readonly QwenTTSYinSeXinXi[] = [
  { ming: 'Cherry', zhongWenMing: '芊悦', xingBie: 'nv', miaoShu: '阳光积极、亲切自然小姐姐' },
  { ming: 'Serena', zhongWenMing: '苏瑶', xingBie: 'nv', miaoShu: '温柔小姐姐' },
  { ming: 'Ethan', zhongWenMing: '晨煦', xingBie: 'nan', miaoShu: '阳光、温暖、活力、朝气' },
  { ming: 'Chelsie', zhongWenMing: '千雪', xingBie: 'nv', miaoShu: '二次元虚拟女友' },
  { ming: 'Momo', zhongWenMing: '茉兔', xingBie: 'nv', miaoShu: '撒娇搞怪，逗你开心' },
  { ming: 'Vivian', zhongWenMing: '十三', xingBie: 'nv', miaoShu: '拽拽的、可爱的小暴躁' },
  { ming: 'Moon', zhongWenMing: '月白', xingBie: 'nan', miaoShu: '率性帅气' },
  { ming: 'Maia', zhongWenMing: '四月', xingBie: 'nv', miaoShu: '知性与温柔的碰撞' },
  { ming: 'Kai', zhongWenMing: '凯', xingBie: 'nan', miaoShu: '耳朵的一场SPA' },
  { ming: 'Nofish', zhongWenMing: '不吃鱼', xingBie: 'nan', miaoShu: '不会翘舌音的设计师' },
  { ming: 'Bella', zhongWenMing: '萌宝', xingBie: 'nv', miaoShu: '喝酒不打醉拳的小萝莉' },
  { ming: 'Jennifer', zhongWenMing: '詹妮弗', xingBie: 'nv', miaoShu: '品牌级、电影质感般美语女声' },
  { ming: 'Ryan', zhongWenMing: '甜茶', xingBie: 'nan', miaoShu: '节奏拉满，戏感炸裂' },
  { ming: 'Katerina', zhongWenMing: '卡捷琳娜', xingBie: 'nv', miaoShu: '御姐音色，韵律回味十足' },
  { ming: 'Aiden', zhongWenMing: '艾登', xingBie: 'nan', miaoShu: '精通厨艺的美语大男孩' },
  { ming: 'Eldric Sage', zhongWenMing: '沧明子', xingBie: 'nan', miaoShu: '沉稳睿智的老者' },
  { ming: 'Mia', zhongWenMing: '乖小妹', xingBie: 'nv', miaoShu: '温顺如春水，乖巧如初雪' },
]

export const QwenTTSNvXingYinSe: readonly string[] = QwenTTSYinSeLieBiao
  .filter((xiang) => xiang.xingBie === 'nv')
  .map((xiang) => xiang.ming)

export const QwenTTSNanXingYinSe: readonly string[] = QwenTTSYinSeLieBiao
  .filter((xiang) => xiang.xingBie === 'nan')
  .map((xiang) => xiang.ming)

export const QwenTTSHeFaYinSe: readonly string[] = QwenTTSYinSeLieBiao.map((xiang) => xiang.ming)

const HeFaYinSeJiHe = new Set(QwenTTSHeFaYinSe)

export function shiHeFaQwenYinSe(zhi: unknown): zhi is string {
  return typeof zhi === 'string' && HeFaYinSeJiHe.has(zhi)
}

function wenBenHaXi(zhi: string): number {
  let haXi = 0x811c9dc5
  for (let i = 0; i < zhi.length; i += 1) {
    haXi ^= zhi.charCodeAt(i)
    haXi = Math.imul(haXi, 0x01000193)
  }
  return haXi >>> 0
}

export interface 角色音色输入 {
  id?: string | null
  xing_bie?: string | null
  voice_id?: string | null
  mbti_lei_xing?: string | null
  xing_ge?: string | null
}

function tuiDuanJiaoSeXingBie(角色: 角色音色输入): 性别内部形态 {
  const jieXi = 解析性别(角色.xing_bie)
  if (jieXi) return jieXi
  const jiuYinSe = String(角色.voice_id ?? '').trim().toLowerCase()
  if (jiuYinSe.startsWith('male') || jiuYinSe === 'tide' || jiuYinSe === 'benjamin') return 'nan'
  if (jiuYinSe.startsWith('female') || jiuYinSe === 'anna') return 'nv'
  return 'nv'
}

export function 分配角色专属音色(角色: 角色音色输入): string {
  if (shiHeFaQwenYinSe(角色.voice_id)) return 角色.voice_id
  const xingBie = tuiDuanJiaoSeXingBie(角色)
  const chi = xingBie === 'nan' ? QwenTTSNanXingYinSe : QwenTTSNvXingYinSe
  const zhongZi =
    String(角色.id ?? '').trim() ||
    `${角色.mbti_lei_xing ?? ''}|${角色.xing_ge ?? ''}|${角色.voice_id ?? ''}`
  return chi[wenBenHaXi(zhongZi) % chi.length]
}

export function 归一QwenYinSe(yinSeId: string | null | undefined): string {
  if (shiHeFaQwenYinSe(yinSeId)) return yinSeId
  const jiuYinSe = String(yinSeId ?? '').trim().toLowerCase()
  if (jiuYinSe.startsWith('male') || jiuYinSe === 'tide' || jiuYinSe === 'benjamin') return 'Ethan'
  return 'Cherry'
}

export function qwenYinSeZhuanGuiJiYinSe(yinSeId: string | null | undefined): 'anna' | 'benjamin' {
  const ming = 归一QwenYinSe(yinSeId)
  const xinXi = QwenTTSYinSeLieBiao.find((xiang) => xiang.ming === ming)
  return xinXi?.xingBie === 'nan' ? 'benjamin' : 'anna'
}
