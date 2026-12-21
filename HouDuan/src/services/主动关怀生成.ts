import { 按配置调用 } from '../utils/通用模型调用'
import { redis } from '../redis'
import { 用户缓存键前缀 as 键前缀 } from '../config/用户缓存键'
import { debug日志 } from '../utils/debug日志'
import { shiQuXianZaiShiJian } from '../config/语言与时区'
import {
  AiWeiGuoLvPeiZhi,
  guoLvAiWeiXiaoXi,
  jianChaAiWei,
  jianChaPaiBi,
  panDuanShiFouCaiYang,
  检查出戏,
} from '../config/去AI味配置'
import { 构建主动关怀提示, type GuanHuaiTiShiShuRu } from './Prompt构建器'
import { 附加通用知识常驻卡 } from './通用知识检索'

const MoXingMing = 'XieShou' as const

export function 构建主动关怀系统提示(): string {
  return 附加通用知识常驻卡('你现在就是这个人，正拿着手机给 TA 发消息。只输出你要发出去的那条消息文字。')
}

export const GuanHuaiZuiDaZiShu = 80
export const FuDuXiangSiDuYuZhi = 0.5

const GuanHuaiWenAnBaoLiuTiaoShu = 5
const GuanHuaiWenAnYouXiaoMiao = 30 * 24 * 3600

export async function huoQuZuiJinGuanHuaiWenAn(yongHuId: string, jiaoSeId: string): Promise<string[]> {
  try {
    const jian = `${键前缀.关怀文案}${yongHuId}:${jiaoSeId}`
    const jiLu = await redis.lrange(jian, 0, GuanHuaiWenAnBaoLiuTiaoShu - 1)
    return jiLu.map((wen) => String(wen || '')).filter((wen) => wen !== '')
  } catch (cuoWu) {
    debug日志.warn('主动关怀生成', '读取最近关怀记录失败，本次按无历史处理', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return []
  }
}

export async function baoCunGuanHuaiWenAn(yongHuId: string, jiaoSeId: string, neiRong: string): Promise<void> {
  try {
    const jian = `${键前缀.关怀文案}${yongHuId}:${jiaoSeId}`
    await redis.lpush(jian, neiRong)
    await redis.ltrim(jian, 0, GuanHuaiWenAnBaoLiuTiaoShu - 1)
    await redis.expire(jian, GuanHuaiWenAnYouXiaoMiao)
  } catch (cuoWu) {
    debug日志.warn('主动关怀生成', '保存关怀记录失败，防复读历史可能缺失', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

export function dangQianShiDuanMiaoShu(now: Date, shiQu?: unknown): string {
  const xiaoShi = shiQu === undefined ? now.getHours() : shiQuXianZaiShiJian(shiQu, now).xiaoShi
  if (xiaoShi >= 5 && xiaoShi < 8) return '清早'
  if (xiaoShi >= 8 && xiaoShi < 12) return '上午'
  if (xiaoShi >= 12 && xiaoShi < 14) return '中午'
  if (xiaoShi >= 14 && xiaoShi < 18) return '下午'
  if (xiaoShi >= 18 && xiaoShi < 23) return '晚上'
  return '深夜'
}

function sanYuanZuHe(wenBen: string): Set<string> {
  const ganJing = (wenBen || '').replace(/\s+/g, '')
  const zu = new Set<string>()
  if (ganJing.length === 0) return zu
  if (ganJing.length < 3) {
    zu.add(ganJing)
    return zu
  }
  for (let i = 0; i + 3 <= ganJing.length; i++) zu.add(ganJing.slice(i, i + 3))
  return zu
}

export function guanHuaiXiangSiDu(xinWenBen: string, liShiWenBenLieBiao: string[]): number {
  const xin = sanYuanZuHe(xinWenBen)
  if (xin.size === 0) return 0
  let zuiDa = 0
  for (const liShi of liShiWenBenLieBiao) {
    const jiu = sanYuanZuHe(liShi)
    if (jiu.size === 0) continue
    let jiaoJi = 0
    for (const zu of xin) {
      if (jiu.has(zu)) jiaoJi++
    }
    const bingJi = xin.size + jiu.size - jiaoJi
    if (bingJi <= 0) continue
    const du = jiaoJi / bingJi
    if (du > zuiDa) zuiDa = du
  }
  return zuiDa
}

interface GuanHuaiShengChengJieGuo {
  neiRong: string
  juJueYuanYin: string
}

function jianChaGuanHuaiShuChu(neiRong: string): string {
  const guoLv = guoLvAiWeiXiaoXi([neiRong], AiWeiGuoLvPeiZhi.ciBiao)
  if (guoLv.beiFengSha.length > 0) return `ai_wei_guo_lv:${guoLv.beiFengSha[0].slice(0, 20)}`
  const aiWei = jianChaAiWei(neiRong)
  if (!aiWei.tongGuo) return `ai_wei_ci:${aiWei.mingZhong.slice(0, 3).join(',')}`
  const chuXi = 检查出戏(neiRong)
  if (chuXi.命中) return `chu_xi:${chuXi.命中词.slice(0, 3).join(',')}`
  return ''
}

async function caiYangGuanHuaiWenFeng(neiRong: string): Promise<void> {
  const paiBi = jianChaPaiBi(neiRong)
  if (paiBi.tongGuo) return
  if (!panDuanShiFouCaiYang()) return
  debug日志.debug('主动关怀生成', '关怀文案命中文风采样规则，排队送检', {
    xiang_qing: { ming_zhong: paiBi.mingZhong.slice(0, 3), chang_du: neiRong.length },
  })
  try {
    const { paiRuZhongShiDuiLie } = await import('./重试队列')
    await paiRuZhongShiDuiLie({
      leiXing: 'quAiWeiChouJian',
      yuanYin: `guan_huai:${paiBi.mingZhong.slice(0, 3).join(',')}`,
    })
  } catch (cuoWu) {
    debug日志.warn('主动关怀生成', '关怀文案送检入队失败，不阻断发送', {
      xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

async function shengChengGuanHuaiYiCi(shuRu: GuanHuaiTiShiShuRu): Promise<GuanHuaiShengChengJieGuo> {
  try {
    const xiangYing = await 按配置调用(MoXingMing, [
      { jiaoSe: 'system', neiRong: 构建主动关怀系统提示() },
      { jiaoSe: 'user', neiRong: 构建主动关怀提示(shuRu) },
    ], undefined, undefined, '后台')
    const neiRong = (xiangYing.neiRong || '').trim()
    if (neiRong === '') {
      debug日志.warn('主动关怀生成', '模型输出为空，按生成失败处理', {
        xiang_qing: { jiao_se_id: shuRu.jiao_se.id },
      })
      return { neiRong: '', juJueYuanYin: 'kong' }
    }
    if (neiRong.length > GuanHuaiZuiDaZiShu) {
      debug日志.warn('主动关怀生成', '生成内容超过字数上限，拒收', {
        xiang_qing: { jiao_se_id: shuRu.jiao_se.id, zi_shu: neiRong.length, shang_xian: GuanHuaiZuiDaZiShu },
      })
      return { neiRong: '', juJueYuanYin: 'chao_chang' }
    }
    const juJueYuanYin = jianChaGuanHuaiShuChu(neiRong)
    if (juJueYuanYin === '') await caiYangGuanHuaiWenFeng(neiRong)
    return { neiRong, juJueYuanYin }
  } catch (cuoWu) {
    debug日志.warn('主动关怀生成', '关怀内容生成失败', {
      xiang_qing: { jiao_se_id: shuRu.jiao_se.id, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return { neiRong: '', juJueYuanYin: 'diao_yong_shi_bai' }
  }
}

export async function shengChengGuanHuaiNeiRong(shuRu: GuanHuaiTiShiShuRu): Promise<string | null> {
  const diYiCi = await shengChengGuanHuaiYiCi(shuRu)
  if (diYiCi.neiRong === '') return null
  if (diYiCi.juJueYuanYin === '') return diYiCi.neiRong
  debug日志.warn('主动关怀生成', '关怀文案未过去AI味检查，带纠偏提示重试一次', {
    xiang_qing: { jiao_se_id: shuRu.jiao_se.id, ju_jue_yuan_yin: diYiCi.juJueYuanYin },
  })
  const diErCi = await shengChengGuanHuaiYiCi({
    ...shuRu,
    纠偏提示: `上一版写成了「${diYiCi.neiRong}」，被拦下的原因是「${diYiCi.juJueYuanYin}」。这一版别自报身份、别用客服腔、别列清单也别排比，就照这个人平时发微信的样子，重新说一句。`,
  })
  if (diErCi.neiRong === '') return null
  if (diErCi.juJueYuanYin !== '') {
    debug日志.warn('主动关怀生成', '重试后仍未过去AI味检查，本次拒收', {
      xiang_qing: { jiao_se_id: shuRu.jiao_se.id, ju_jue_yuan_yin: diErCi.juJueYuanYin },
    })
    return null
  }
  return diErCi.neiRong
}
