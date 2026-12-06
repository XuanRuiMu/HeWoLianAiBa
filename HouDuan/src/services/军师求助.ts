import { debug日志 } from '../utils/debug日志'
import { huoQuFanYi } from '../config/translations'
import { JunShiZhiDaoDuanDingYi } from '../config/军师配置'
import { 按配置调用 } from '../utils/通用模型调用'
import { gouJianJunShiQiuZhuPrompt } from './Prompt构建器'
import { 构建军师知识层, 检索通用知识 } from './通用知识检索'
import { xiaoChuShuZhiXieLu } from '../utils/数值泄露过滤'
import { 抹去证据段编号 } from '../utils/证据段编号过滤'
import { guoLvFenXiBiaoDa, type 身份词策略 } from '../utils/分析层表达过滤'
import { 整理军师输入, 渲染军师证据文本 } from './军师输入'
import {
  构建默认军师可见性,
  模式可明说对象设定,
  type 分析可见性,
} from './分析可见性'
import type { JunShiQiuZhuCanShu, JunShiQiuZhuJieGuo, JunShiZhiDaoFenDuan } from '../types'
import type { 参数上下文 } from '../config/AI参数策略'

const 劝进句 =
  /(?:可以|放心|大胆|尽管|干脆|不如|直接)(?:去)?(?:表白|追|投入|相信)|TA(?:是真的|确实)(?:喜欢|真心)|(?:值得|可以)(?:放心)?(?:托付|投入)/

function 对象是渣型(keJianXing: 分析可见性): boolean {
  return keJianXing.事实.some((xiang) => xiang.标签 === '渣型' && xiang.内容 === '是')
}

function 取身份词策略(keJianXing: 分析可见性): 身份词策略 {
  return 模式可明说对象设定(keJianXing.模式) ? 'quanBuYunXu' : 'quanBuJinZhi'
}

function 抹去劝进(wenBen: string): string {
  if (!wenBen) return ''
  return wenBen
    .split('\n')
    .map((hang) => {
      if (!劝进句.test(hang)) return hang
      return hang
        .split(/(?<=[。！？；])/)
        .filter((ju) => !劝进句.test(ju))
        .join('')
        .trim()
    })
    .filter(Boolean)
    .join('\n')
}

function 清理军师文本(wenBen: string, changJing: string, keJianXing: 分析可见性): string {
  const 策略 = 取身份词策略(keJianXing)
  const 过滤后 = guoLvFenXiBiaoDa(抹去证据段编号(wenBen), changJing, { 身份词策略: 策略 })
  if (模式可明说对象设定(keJianXing.模式) || !对象是渣型(keJianXing)) return 过滤后
  return 抹去劝进(过滤后)
}

export async function shengChengJunShiZhiDao(
  canShu: JunShiQiuZhuCanShu,
  _shangXiaWen?: 参数上下文,
): Promise<JunShiQiuZhuJieGuo> {
  try {
    void _shangXiaWen
    const 可见性基 = canShu.ke_jian_xing ?? 构建默认军师可见性(canShu.hao_gan_du)
    const 输入 = 整理军师输入(canShu.dui_hua_li_shi)
    if (!输入.可分析) {
      return { zhi_dao_fen_duan: null, zhi_dao_zheng_duan: huoQuJiangJiWenBen() }
    }
    const 可见性: 分析可见性 = { ...可见性基, 隐藏消息: [] }
    const duiHuaWenBen = 渲染军师证据文本(输入)
    const zhiShiJianSuo = 检索通用知识(duiHuaWenBen)
    const zhiShiCeng = zhiShiJianSuo.被注入攻击拦截 ? '' : 构建军师知识层(zhiShiJianSuo)
    const xiangYing = await 按配置调用('JunShiQiuZhu', [
      { jiaoSe: 'system', neiRong: canShu.jun_shi_pei_zhi.xiTongTiShi },
      {
        jiaoSe: 'user',
        neiRong: gouJianJunShiQiuZhuPrompt(duiHuaWenBen, '', canShu.hao_gan_du, 可见性, zhiShiCeng),
      },
    ])
    const yuanWen = xiangYing.neiRong.trim()
    if (!yuanWen) return { zhi_dao_fen_duan: null, zhi_dao_zheng_duan: huoQuJiangJiWenBen() }
    const fenDuan = jieXiJunShiFenDuan(yuanWen)
    if (!fenDuan) {
      debug日志.warn('军师指导', '军师输出不符合结构化 JSON', { xiang_qing: { zi_shu: yuanWen.length } })
      return { zhi_dao_fen_duan: null, zhi_dao_zheng_duan: huoQuJiangJiWenBen() }
    }
    const guoLvHou = guoLvJunShiBiaoDa(fenDuan, 可见性)
    const danTiao: JunShiZhiDaoFenDuan = {
      ...guoLvHou,
      xiaYiBuZenMeHui: quShouTiaoCunHuoHang(guoLvHou.xiaYiBuZenMeHui),
    }
    if (!danTiao.dangQianJuMian && !danTiao.xiaYiBuZenMeHui && !danTiao.weiShenMeZheMeLiao && !danTiao.kanDaoDeJiXiang && !danTiao.guLi) {
      return { zhi_dao_fen_duan: null, zhi_dao_zheng_duan: huoQuJiangJiWenBen() }
    }
    return { zhi_dao_fen_duan: danTiao, zhi_dao_zheng_duan: pinJieJunShiFenDuan(danTiao) }
  } catch (cuoWu) {
    debug日志.error('军师指导', '军师指导生成失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return { zhi_dao_fen_duan: null, zhi_dao_zheng_duan: huoQuJiangJiWenBen() }
  }
}

function qingLiJSONKuai(neiRong: string): Record<string, unknown> | null {
  const qingLi = neiRong.trim()
  const changShi: string[] = [qingLi]
  const piPei = qingLi.match(/\{[\s\S]*\}/)
  if (piPei) changShi.push(piPei[0])
  for (const changShiText of changShi) {
    try {
      const jieXi = JSON.parse(changShiText) as unknown
      if (jieXi && typeof jieXi === 'object' && !Array.isArray(jieXi)) return jieXi as Record<string, unknown>
    } catch {
      continue
    }
  }
  return null
}

function quShouTiaoCunHuoHang(wenBen: string): string {
  return (
    wenBen
      .split('\n')
      .map((行) => 行.trim())
      .find((行) => 行.length > 0) ?? ''
  )
}

function qieDuanWenBen(wenBen: string, zuiDaZiShu: number): string {
  const qu = wenBen.trim()
  const zi = Array.from(qu)
  if (zi.length <= zuiDaZiShu) return qu
  return `${zi.slice(0, Math.max(0, zuiDaZiShu - 1)).join('')}…`
}

export function jieXiJunShiFenDuan(neiRong: string): JunShiZhiDaoFenDuan | null {
  const duiXiang = qingLiJSONKuai(neiRong)
  if (!duiXiang) return null
  const fenDuan: JunShiZhiDaoFenDuan = {
    dangQianJuMian: '',
    xiaYiBuZenMeHui: '',
    weiShenMeZheMeLiao: '',
    kanDaoDeJiXiang: '',
    guLi: '',
  }
  for (const duan of JunShiZhiDaoDuanDingYi) {
    const yuanShi = duiXiang[duan.模型键]
    let wenBen = typeof yuanShi === 'string' ? yuanShi : ''
    if (duan.ziDuan === 'xiaYiBuZenMeHui') {
      fenDuan[duan.ziDuan] = wenBen
        .split('\n')
        .map((行) => qieDuanWenBen(xiaoChuShuZhiXieLu(抹去证据段编号(行)), duan.zuiDaZiShu))
        .filter((行) => 行)
        .join('\n')
      continue
    }
    fenDuan[duan.ziDuan] = qieDuanWenBen(xiaoChuShuZhiXieLu(抹去证据段编号(wenBen)), duan.zuiDaZiShu)
  }
  if (!fenDuan.dangQianJuMian && !fenDuan.xiaYiBuZenMeHui && !fenDuan.weiShenMeZheMeLiao && !fenDuan.kanDaoDeJiXiang && !fenDuan.guLi) return null
  return fenDuan
}

function guoLvJunShiBiaoDa(
  fenDuan: JunShiZhiDaoFenDuan,
  keJianXing: 分析可见性,
): JunShiZhiDaoFenDuan {
  return {
    dangQianJuMian: 清理军师文本(fenDuan.dangQianJuMian, '军师·当前局面', keJianXing),
    xiaYiBuZenMeHui: 清理军师文本(fenDuan.xiaYiBuZenMeHui, '军师·下一步怎么回', keJianXing),
    weiShenMeZheMeLiao: 清理军师文本(fenDuan.weiShenMeZheMeLiao, '军师·为什么这么聊', keJianXing),
    kanDaoDeJiXiang: 清理军师文本(fenDuan.kanDaoDeJiXiang, '军师·关键提醒', keJianXing),
    guLi: 清理军师文本(fenDuan.guLi, '军师·鼓励', keJianXing),
  }
}

export const JunShiZongZiShuShangXian = 200

export function pinJieJunShiFenDuan(fenDuan: JunShiZhiDaoFenDuan): string {
  const wenBen = JunShiZhiDaoDuanDingYi.map((duan) => fenDuan[duan.ziDuan]).filter((zhi) => zhi.length > 0).join('\n')
  const zi = Array.from(wenBen)
  if (zi.length <= JunShiZongZiShuShangXian) return wenBen
  return `${zi.slice(0, JunShiZongZiShuShangXian - 1).join('')}…`
}

function huoQuJiangJiWenBen(): string {
  return huoQuFanYi('junShi', 'zanShiMeiXiangHao')
}
