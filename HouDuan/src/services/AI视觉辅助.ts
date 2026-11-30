import fs from 'fs'
import { huoQuBenDiLuJing, tiQuMeiTiSha } from './媒体存储'
import { shiDanChunBiaoQingBao, tiQuBiaoQingBaoDuanMing } from './表情包标记'
import { huoQuFanYi } from '../config/translations'
import type { 对话块 } from '../utils/通用模型调用'
import type { DuiHuaLiShiXiang } from '../types'

export interface MeiTiZhanShiXuanXiang {
  yiCheHui?: boolean
  shiChangHaoMiao?: number | null
  yuanShiWenJianMing?: string | null
  mime?: string | null
  neiRong?: string | null
  yuanWen?: string | null
}

function miaoShuShiChang(shiChangHaoMiao?: number | null): string {
  const haoMiao = shiChangHaoMiao == null ? NaN : Number(shiChangHaoMiao)
  if (!Number.isFinite(haoMiao) || haoMiao <= 0) return ''
  return `(${Math.round(haoMiao / 1000)}秒)`
}

const BiaoQingBaoQianZhui = '[表情包'

export function biaoQingBaoZhanShiWenBen(neiRong?: string | null): string | null {
  if (typeof neiRong !== 'string' || !shiDanChunBiaoQingBao(neiRong)) return null
  const duanMing = tiQuBiaoQingBaoDuanMing(neiRong)[0]
  if (typeof duanMing !== 'string' || duanMing === '') return null
  return `${BiaoQingBaoQianZhui}:${duanMing}]`
}

const TuXiangLeiBie = new Set(['tupian', 'biaoqingshu'])

const ShiPinMimeJiHe = new Set(['video/mp4', 'video/quicktime', 'video/webm'])

export function shiShiPinNeiRong(mime?: string | null, wenJianMing?: string | null): boolean {
  if (typeof mime === 'string' && ShiPinMimeJiHe.has(mime.toLowerCase())) return true
  if (typeof wenJianMing === 'string') {
    const xiao = wenJianMing.toLowerCase()
    return xiao.endsWith('.mp4') || xiao.endsWith('.mov') || xiao.endsWith('.webm') || xiao.endsWith('.m4v')
  }
  return false
}

export function shiTuXiangLeiBie(leiBie: string | null | undefined): boolean {
  return typeof leiBie === 'string' && TuXiangLeiBie.has(leiBie)
}

export function meiTiZhanShiWenBen(
  leiBie: string | null | undefined,
  xuanXiang?: MeiTiZhanShiXuanXiang,
): string | null {
  if (!leiBie) return null
  const yiCheHui = Boolean(xuanXiang?.yiCheHui)
  const cheHuiBiaoJi = huoQuFanYi('liaoTian', 'yiCheHuiYuanWenQianZhui')
  switch (leiBie) {
    case 'tupian':
      return yiCheHui ? `[图片${cheHuiBiaoJi}]` : '[图片]'
    case 'biaoqingshu': {
      if (yiCheHui) return `[表情包${cheHuiBiaoJi}]`
      return biaoQingBaoZhanShiWenBen(xuanXiang?.neiRong) ?? '[表情包]'
    }
    case 'yuyin': {
      if (yiCheHui) {
        const shiChang = miaoShuShiChang(xuanXiang?.shiChangHaoMiao)
        const yuanWen = (xuanXiang?.yuanWen || '').trim()
        const neiRong = yuanWen || huoQuFanYi('liaoTian', 'yuYinWuFaShiBie')
        return `[语音${shiChang}：${neiRong}${cheHuiBiaoJi}]`
      }
      const haoMiao = xuanXiang?.shiChangHaoMiao
      if (haoMiao == null || !Number.isFinite(Number(haoMiao))) return '[语音]'
      return `[语音(${Math.round(Number(haoMiao) / 1000)}秒)]`
    }
    case 'wenjian': {
      if (yiCheHui) {
        const shiChang = miaoShuShiChang(xuanXiang?.shiChangHaoMiao)
        return shiShiPinNeiRong(xuanXiang?.mime, xuanXiang?.yuanShiWenJianMing)
          ? `[视频${shiChang}${cheHuiBiaoJi}]`
          : `[文件:${xuanXiang?.yuanShiWenJianMing || ''}${cheHuiBiaoJi}]`
      }
      if (shiShiPinNeiRong(xuanXiang?.mime, xuanXiang?.yuanShiWenJianMing)) {
        const haoMiao = xuanXiang?.shiChangHaoMiao
        if (haoMiao != null && Number.isFinite(Number(haoMiao)) && Number(haoMiao) > 0) {
          return `[视频(${Math.round(Number(haoMiao) / 1000)}秒)]`
        }
        return '[视频]'
      }
      return `[文件:${xuanXiang?.yuanShiWenJianMing || ''}]`
    }
    default:
      return null
  }
}

const TouXiangChuFaCi: readonly string[] = ['头像', '你的照片', '你的自拍', '你的图片', '换个头像', '换头像']

export function yongHuTiDaoTouXiang(yongHuXiaoXi: string): boolean {
  if (!yongHuXiaoXi) return false
  return TouXiangChuFaCi.some((ci) => yongHuXiaoXi.includes(ci))
}

export async function gouJianTouXiangKuai(
  yongHuXiaoXi: string,
  touXiangYinYong: string | undefined,
): Promise<对话块[]> {
  if (!yongHuTiDaoTouXiang(yongHuXiaoXi)) return []
  const sha = tiQuMeiTiSha(touXiangYinYong)
  if (!sha) return []
  const luJing = huoQuBenDiLuJing(sha)
  if (!luJing) return []
  try {
    const huanChong = await fs.promises.readFile(luJing)
    return [
      { type: 'input_text', text: '上面这张是你自己的微信头像（同一条消息，不是对方发的）' },
      {
        type: 'input_image',
        image_url: `data:image/png;base64,${huanChong.toString('base64')}`,
        detail: 'low',
      },
    ]
  } catch {
    return []
  }
}

export async function gouJianDanTiaoTuXiangKuai(xiang: DuiHuaLiShiXiang): Promise<对话块[]> {
  const leiBie = xiang.meiTiLeiBie
  if (!shiTuXiangLeiBie(leiBie)) return []
  if (xiang.yi_che_hui) return []
  const biaoQian =
    leiBie === 'biaoqingshu'
      ? '上面那条表情包标记的本体（同一条消息，不是对方另外又发的）'
      : '上面那条图片标记的本体（同一条消息，不是对方另外又发的）'
  const sha = xiang.meiTiSha256
  const mime = (xiang.meiTiMIME || '').toLowerCase()
  if (!sha || !mime) return []
  const luJing = huoQuBenDiLuJing(sha)
  if (!luJing) return []
  try {
    const huanChong = await fs.promises.readFile(luJing)
    return [
      { type: 'input_text', text: biaoQian },
      {
        type: 'input_image',
        image_url: `data:${mime};base64,${huanChong.toString('base64')}`,
        detail: 'low',
      },
    ]
  } catch {
    return []
  }
}
