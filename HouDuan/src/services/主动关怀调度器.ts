import { redis } from '../redis'
import { 用户缓存键前缀 as 键前缀 } from '../config/用户缓存键'
import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'
import { yanZhengUUID } from '../utils/验证'
import { huoQuYongHuHuoDongFenBu, caiYangHuoDongShiKe, duQuGuanHuaiXingZaiShiJian } from './主动关怀时段'
import { huoQuChongTuXinXi } from './冲突弧'
import { huoQuAIJiaoSeXinXi, huoQuZuiJinDuiHuaLiShi, 保存角色XiaoXi } from './AI输入准备'
import { huoQuWanZhengHaoGanDu } from './好感度'
import {
  baoCunGuanHuaiWenAn,
  dangQianShiDuanMiaoShu,
  FuDuXiangSiDuYuZhi,
  guanHuaiXiangSiDu,
  huoQuZuiJinGuanHuaiWenAn,
  shengChengGuanHuaiNeiRong,
} from './主动关怀生成'
import { DanFaZhaMenYouXiaoMiao, shengChengDanFaZhaMenJian } from '../config/单发闸门'
import { 发出角色事件 } from '../socket/事件出口'
import { 转对外消息列表 } from './消息出参收口'
import { jiaoSeShiFouBeiDuoShe } from './夺舍'
import { huoQuIo } from '../socket/io'
import { huoQuShiQu } from '../config/语言与时区'
import { chaXunZhangHaoFengJin } from './账号封禁'
import {
  GuanHuaiLaiYuan,
  写入主动关怀排期,
  取到期主动关怀排期,
  标记主动关怀排期,
  延后主动关怀排期,
  作废超期主动关怀排期,
} from './主动关怀排期表'
import type { ChongTuZhuangTaiMing, DuiHuaLiShiXiang } from '../types'

const RiZhiLeiXing = '主动关怀'

const YiFaYouXiaoMiao = 172800
const JingMoChuFaXiaoShi = 20
const JingMoChuFaHaoMiao = JingMoChuFaXiaoShi * 3600 * 1000
const XunJianJianGeHaoMiao = 30 * 60 * 1000
const DaoDianJianGeHaoMiao = 60 * 1000
const XunJianMeiYongHuZuiDaHuiHuaShu = 10
const ZhaMenYanHouHaoMiao = 15 * 60 * 1000
export const JiangJiLengQueHaoMiao = 7 * 24 * 3600 * 1000

type GuanHuaiFaSongJieGuo = '已发' | '已放弃' | '待重试'

type GuanHuaiZuZhiYuanYin =
  | ''
  | 'zongKaiGuan'
  | 'duoShe'
  | 'youXiJieShu'
  | 'zhangHaoFengJin'
  | 'jiaoSeFengCun'
  | 'yiDuBuHui'
  | 'wuJingMo'

interface GuanHuaiHouGuoPanDuan {
  keFa: boolean
  原因: GuanHuaiZuZhiYuanYin
  降级试探: boolean
  冲突状态: ChongTuZhuangTaiMing
  冲突事由: string
}

function guanHuaiZongKaiGuan(): boolean {
  const yuan = String(process.env['ZHU_DONG_GUAN_HUAI_QI_YONG'] ?? '').trim().toLowerCase()
  if (yuan === '') return true
  return !['0', 'false', 'off', 'no'].includes(yuan)
}

function tuiSuanJingMoHaoMiao(liShi: DuiHuaLiShiXiang[], beiFenHaoMiao: number): number {
  for (let i = liShi.length - 1; i >= 0; i--) {
    const xiaoXi = liShi[i]
    if (!xiaoXi || xiaoXi.fa_song_zhe_lei_xing !== 'yonghu' || xiaoXi.yi_che_hui) continue
    const chuo = xiaoXi.shi_jian_chuo
    if (typeof chuo === 'number' && Number.isFinite(chuo) && chuo > 0) {
      const cha = Date.now() - chuo
      return Number.isFinite(cha) && cha > 0 ? cha : beiFenHaoMiao
    }
  }
  return beiFenHaoMiao
}

async function chaXunJingMoHaoMiao(yongHuId: string, jiaoSeId: string): Promise<number | null> {
  try {
    const jieGuo = await 数据库.query(
      `SELECT EXTRACT(EPOCH FROM (NOW() - MAX("创建时间"))) * 1000 AS "haoMiao"
       FROM "消息" WHERE "用户ID" = $1 AND "角色ID" = $2 AND "发送者" = 'yonghu'`,
      [yongHuId, jiaoSeId],
    )
    const yuan = jieGuo.rows[0]?.haoMiao
    if (yuan === null || yuan === undefined) return null
    const zhi = Number(yuan)
    return Number.isFinite(zhi) ? zhi : null
  } catch (chaXunCuoWu) {
    debug日志.warn(RiZhiLeiXing, '静默时长查询失败，本次按未回归放行', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(chaXunCuoWu).slice(0, 200) },
    })
    return null
  }
}

async function chaXunZuiHouYiTiaoHaoMiao(yongHuId: string, jiaoSeId: string): Promise<number | null> {
  try {
    const jieGuo = await 数据库.query(
      `SELECT EXTRACT(EPOCH FROM (NOW() - MAX("创建时间"))) * 1000 AS "haoMiao"
       FROM "消息" WHERE "用户ID" = $1 AND "角色ID" = $2`,
      [yongHuId, jiaoSeId],
    )
    const yuan = jieGuo.rows[0]?.haoMiao
    if (yuan === null || yuan === undefined) return null
    const zhi = Number(yuan)
    return Number.isFinite(zhi) ? zhi : null
  } catch (chaXunCuoWu) {
    debug日志.warn(RiZhiLeiXing, '最后消息时长查询失败，按冷却未满处理', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(chaXunCuoWu).slice(0, 200) },
    })
    return null
  }
}

async function duQuYongHuShiQu(yongHuId: string): Promise<string> {
  try {
    const jieGuo = await 数据库.query(`SELECT "时区" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [yongHuId])
    return huoQuShiQu(jieGuo.rows[0]?.时区)
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '读取用户时区失败，按兜底时区处理', {
      xiang_qing: { yong_hu_id: yongHuId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return huoQuShiQu(null)
  }
}

async function duQuChongTu(yongHuId: string, jiaoSeId: string): Promise<{ zhuangTai: ChongTuZhuangTaiMing; shiYou: string }> {
  try {
    const xinXi = await huoQuChongTuXinXi(yongHuId, jiaoSeId)
    return { zhuangTai: xinXi?.zhuangTai ?? 'wu', shiYou: xinXi?.shiYou ?? '' }
  } catch (chaXunCuoWu) {
    debug日志.warn(RiZhiLeiXing, '冲突档读取失败，按无冲突放行', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(chaXunCuoWu).slice(0, 200) },
    })
    return { zhuangTai: 'wu', shiYou: '' }
  }
}

export async function jianChaGuanHuaiHouGuo(
  yongHuId: string,
  jiaoSeId: string,
): Promise<GuanHuaiHouGuoPanDuan> {
  const chongTu = await duQuChongTu(yongHuId, jiaoSeId)

  try {
    const jieJu = await 数据库.query(
      `SELECT "结果状态" FROM "游戏结局" WHERE "用户ID" = $1 AND "角色ID" = $2 LIMIT 1`,
      [yongHuId, jiaoSeId],
    )
    if (jieJu.rows.length > 0) {
      return { keFa: false, 原因: 'youXiJieShu', 降级试探: false, 冲突状态: chongTu.zhuangTai, 冲突事由: chongTu.shiYou }
    }
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '游戏结局读取失败，本项闸门按未结束放行', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }

  try {
    const fengJin = await chaXunZhangHaoFengJin(yongHuId)
    if (fengJin.beiFengJin) {
      return { keFa: false, 原因: 'zhangHaoFengJin', 降级试探: false, 冲突状态: chongTu.zhuangTai, 冲突事由: chongTu.shiYou }
    }
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '封禁状态读取失败，本项闸门按未封禁放行', {
      xiang_qing: { yong_hu_id: yongHuId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }

  try {
    const jiaoSe = await 数据库.query(`SELECT "封存" FROM "角色" WHERE "ID" = $1 LIMIT 1`, [jiaoSeId])
    if (jiaoSe.rows[0]?.封存 === true) {
      return { keFa: false, 原因: 'jiaoSeFengCun', 降级试探: false, 冲突状态: chongTu.zhuangTai, 冲突事由: chongTu.shiYou }
    }
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '角色封存状态读取失败，本项闸门按未封存放行', {
      xiang_qing: { jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }

  if (chongTu.zhuangTai === 'yiDuBuHui') {
    const zuiHouHaoMiao = await chaXunZuiHouYiTiaoHaoMiao(yongHuId, jiaoSeId)
    if (zuiHouHaoMiao === null || zuiHouHaoMiao < JiangJiLengQueHaoMiao) {
      return { keFa: false, 原因: 'yiDuBuHui', 降级试探: false, 冲突状态: chongTu.zhuangTai, 冲突事由: chongTu.shiYou }
    }
    return { keFa: true, 原因: '', 降级试探: true, 冲突状态: chongTu.zhuangTai, 冲突事由: chongTu.shiYou }
  }

  return { keFa: true, 原因: '', 降级试探: false, 冲突状态: chongTu.zhuangTai, 冲突事由: chongTu.shiYou }
}

function yuanYinMiaoShu(yuanYin: GuanHuaiZuZhiYuanYin): string {
  if (yuanYin === 'youXiJieShu') return '这一局已经结束'
  if (yuanYin === 'zhangHaoFengJin') return '账号处于封禁期'
  if (yuanYin === 'jiaoSeFengCun') return '角色已封存'
  if (yuanYin === 'yiDuBuHui') return '已读不回冷却未满 7 天'
  if (yuanYin === 'duoShe') return '角色已被夺舍接管'
  if (yuanYin === 'zongKaiGuan') return '主动关怀总开关已关'
  if (yuanYin === 'wuJingMo') return '没有玩家消息，算不出静默'
  return ''
}

async function jiLuGuanHuaiFaSong(
  yongHuId: string,
  jiaoSeId: string,
  neiRong: string,
): Promise<void> {
  try {
    await 数据库.query(
      `INSERT INTO "通知" ("接收者ID", "标题", "内容", "已读") VALUES ($1, $2, $3, FALSE)`,
      [yongHuId, '来自 AI 的关心', neiRong],
    )
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '关怀记录落库失败', { xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) } })
  }
}

async function biaoJiXiaoXiLaiYuan(xiaoXiId: string): Promise<void> {
  try {
    await 数据库.query(`UPDATE "消息" SET "来源" = $2 WHERE "ID" = $1`, [xiaoXiId, GuanHuaiLaiYuan])
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '关怀消息来源标记写入失败，消息已发出', {
      xiang_qing: { xiao_xi_id: xiaoXiId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

async function faSongGuanHuaiXiaoXi(yongHuId: string, jiaoSeId: string, neiRong: string): Promise<void> {
  const 保存结果 = await 保存角色XiaoXi({ yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, nei_rong: neiRong })
  await biaoJiXiaoXiLaiYuan(保存结果.id)
  const io = huoQuIo()
  if (!io) {
    debug日志.warn(RiZhiLeiXing, 'socket 未就绪，关怀消息已落库，玩家下次打开会话可见', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, xiao_xi_id: 保存结果.id },
    })
    return
  }
  let yiFaChu = false
  try {
    yiFaChu = await 发出角色事件({
      io,
      房间: yongHuId,
      事件名: '角色回复',
      角色ID: jiaoSeId,
      构造载荷: (gongKaiBianHao) => ({
        角色ID: gongKaiBianHao,
        消息列表: 转对外消息列表([保存结果], jiaoSeId, gongKaiBianHao),
      }),
    })
  } catch (tuiSongCuoWu) {
    debug日志.warn(RiZhiLeiXing, '关怀消息已落库但推送异常，玩家下次打开会话可见', {
      xiang_qing: {
        yong_hu_id: yongHuId,
        jiao_se_id: jiaoSeId,
        xiao_xi_id: 保存结果.id,
        cuo_wu: String(tuiSongCuoWu).slice(0, 200),
      },
    })
    return
  }
  if (!yiFaChu) {
    debug日志.warn(RiZhiLeiXing, '关怀消息已落库但未能实时推送，玩家下次打开会话可见', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, xiao_xi_id: 保存结果.id },
    })
  }
}

export async function zhiXingGuanHuaiFaSong(
  yongHuId: string,
  jiaoSeId: string,
  anPaiShiJingMoHaoMiao: number,
  paiQiId?: string,
  jiangJiShiTan?: boolean,
): Promise<GuanHuaiFaSongJieGuo> {
  const fangQi = async (yuanYin: string): Promise<GuanHuaiFaSongJieGuo> => {
    if (paiQiId) await 标记主动关怀排期('已放弃', paiQiId, yuanYin)
    return '已放弃'
  }
  const chuLiZhaMenZhanYong = async (yuanYin: string): Promise<GuanHuaiFaSongJieGuo> => {
    if (!paiQiId) {
      debug日志.error(RiZhiLeiXing, '单发闸门被占用且无排期行可延后，本次关怀放弃', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, yuan_yin: yuanYin },
      })
      return '已放弃'
    }
    const xiaCi = new Date(Date.now() + ZhaMenYanHouHaoMiao)
    const yanHouChengGong = await 延后主动关怀排期(paiQiId, xiaCi, yuanYin)
    if (!yanHouChengGong) {
      debug日志.error(RiZhiLeiXing, '单发闸门连续占用，延后次数用尽，本轮关怀放弃', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, yuan_yin: yuanYin },
      })
      await 标记主动关怀排期('已放弃', paiQiId, yuanYin)
      return '已放弃'
    }
    debug日志.warn(RiZhiLeiXing, '单发闸门已被占用，关怀延后重试，不丢弃', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, yuan_yin: yuanYin, xia_ci: xiaCi.toISOString() },
    })
    return '待重试'
  }
  if (!guanHuaiZongKaiGuan()) {
    return fangQi('主动关怀总开关已关')
  }
  const houGuo = await jianChaGuanHuaiHouGuo(yongHuId, jiaoSeId)
  if (!houGuo.keFa) {
    debug日志.debug(RiZhiLeiXing, `发送时刻后果闸门拦住：${yuanYinMiaoShu(houGuo.原因)}`, {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, yuan_yin: houGuo.原因 },
    })
    return fangQi(houGuo.原因)
  }
  const 降级试探 = jiangJiShiTan === true || houGuo.降级试探
  const chongTu = { zhuangTai: houGuo.冲突状态, shiYou: houGuo.冲突事由 }

  const yuJianZhaMenJian = shengChengDanFaZhaMenJian(yongHuId, jiaoSeId)
  const zhaMenYiZhan = await redis.get(yuJianZhaMenJian).catch(() => null)
  if (zhaMenYiZhan) {
    debug日志.warn(RiZhiLeiXing, '单发闸门已被占用（生成前廉价预检），交延后或放弃处理', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
    })
    return await chuLiZhaMenZhanYong('单发闸门已被占用')
  }
  let yiFaJian: string | null = null
  let zhaMenJian: string | null = null
  const shiFangYiZhanSuo = async (): Promise<void> => {
    if (yiFaJian) await redis.del(yiFaJian).catch(() => null)
    if (zhaMenJian) await redis.del(zhaMenJian).catch(() => null)
  }
  try {
    const [jiaoSe, duiHuaLiShi, haoGanDu, zuiJinGuanHuai, yongHuShiQu] = await Promise.all([
      huoQuAIJiaoSeXinXi(jiaoSeId),
      huoQuZuiJinDuiHuaLiShi(yongHuId, jiaoSeId),
      huoQuWanZhengHaoGanDu(yongHuId, jiaoSeId).catch(() => null),
      huoQuZuiJinGuanHuaiWenAn(yongHuId, jiaoSeId),
      duQuYongHuShiQu(yongHuId),
    ])
    if (!jiaoSe) {
      debug日志.warn(RiZhiLeiXing, '角色信息读取失败，本次关怀放弃（不占用48小时已发锁）', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
      })
      return fangQi('角色信息读取失败')
    }
    const jiChuShuRu = {
      jiao_se: jiaoSe,
      hao_gan_du: haoGanDu,
      dui_hua_li_shi: duiHuaLiShi.slice(-6),
      jingMoMiao: tuiSuanJingMoHaoMiao(duiHuaLiShi, anPaiShiJingMoHaoMiao),
      dangQianShiDuan: dangQianShiDuanMiaoShu(new Date(), yongHuShiQu),
      shi_qu: yongHuShiQu,
      chongTuZhuangTai: chongTu.zhuangTai,
      chongTuShiYou: chongTu.shiYou,
      zuiJinGuanHuai,
      降级试探,
    }
    let neiRong = await shengChengGuanHuaiNeiRong(jiChuShuRu)
    if (neiRong === null) {
      debug日志.warn(RiZhiLeiXing, '关怀内容生成失败，本次关怀放弃（不占用48小时已发锁，下个窗口可补偿）', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
      })
      return fangQi('关怀内容生成失败')
    }
    if (guanHuaiXiangSiDu(neiRong, zuiJinGuanHuai) >= FuDuXiangSiDuYuZhi) {
      debug日志.warn(RiZhiLeiXing, '生成内容与最近关怀相似度过高，追加更强禁令重试一次', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
      })
      neiRong = await shengChengGuanHuaiNeiRong({ ...jiChuShuRu, jiaQiangJinLing: true })
      if (neiRong === null) {
        debug日志.warn(RiZhiLeiXing, '重试生成仍失败，本次关怀放弃（不占用48小时已发锁，下个窗口可补偿）', {
          xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
        })
        return fangQi('重试生成失败')
      }
      if (guanHuaiXiangSiDu(neiRong, zuiJinGuanHuai) >= FuDuXiangSiDuYuZhi) {
        debug日志.warn(RiZhiLeiXing, '重试后仍与最近关怀重复，本次关怀放弃（不占用48小时已发锁，下个窗口可补偿）', {
          xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
        })
        return fangQi('重试后仍重复')
      }
    }
    const fuHeHaoMiao = await chaXunJingMoHaoMiao(yongHuId, jiaoSeId)
    if (fuHeHaoMiao !== null && fuHeHaoMiao < JingMoChuFaHaoMiao) {
      debug日志.warn(RiZhiLeiXing, '用户已回归，放弃本次关怀（不占锁不发送）', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, jing_mo_xiao_shi: Math.round(fuHeHaoMiao / 3600000) },
      })
      return fangQi('用户已回归')
    }
    yiFaJian = `${键前缀.主动关怀已发}${yongHuId}:${jiaoSeId}`
    const zhanSuo = await redis.set(yiFaJian, '1', 'EX', YiFaYouXiaoMiao, 'NX').catch(() => null)
    if (!zhanSuo) {
      debug日志.debug(RiZhiLeiXing, '48小时已发锁已被占用，本次关怀放弃', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
      })
      return fangQi('48小时已发锁被占用')
    }
    const qiangZhanJian = shengChengDanFaZhaMenJian(yongHuId, jiaoSeId)
    const zhaMenQiangZhan = await redis.set(qiangZhanJian, '1', 'EX', DanFaZhaMenYouXiaoMiao, 'NX').catch(() => null)
    if (!zhaMenQiangZhan) {
      await redis.del(yiFaJian).catch(() => null)
      yiFaJian = null
      return await chuLiZhaMenZhanYong('单发闸门已被占用')
    }
    zhaMenJian = qiangZhanJian
    const faSongQianFuHe = await chaXunJingMoHaoMiao(yongHuId, jiaoSeId)
    if (faSongQianFuHe !== null && faSongQianFuHe < JingMoChuFaHaoMiao) {
      await shiFangYiZhanSuo()
      yiFaJian = null
      zhaMenJian = null
      debug日志.warn(RiZhiLeiXing, '用户已回归，放弃本次关怀（不占锁不发送）', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, jing_mo_xiao_shi: Math.round(faSongQianFuHe / 3600000) },
      })
      return fangQi('用户已回归')
    }
    try {
      await faSongGuanHuaiXiaoXi(yongHuId, jiaoSeId, neiRong)
    } catch (faSendCuoWu) {
      await shiFangYiZhanSuo()
      yiFaJian = null
      zhaMenJian = null
      debug日志.warn(RiZhiLeiXing, '关怀消息落库失败，已释放48小时锁与单发闸门以便下个窗口补偿', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(faSendCuoWu).slice(0, 200) },
      })
      return fangQi('关怀消息落库失败')
    }
    await baoCunGuanHuaiWenAn(yongHuId, jiaoSeId, neiRong)
    await jiLuGuanHuaiFaSong(yongHuId, jiaoSeId, neiRong)
    if (zhaMenJian) {
      const shiFangJian = zhaMenJian
      zhaMenJian = null
      await redis.del(shiFangJian).catch(() => null)
    }
    if (paiQiId) await 标记主动关怀排期('已发', paiQiId)
    debug日志.info(RiZhiLeiXing, '主动关怀消息已发送', {
      xiang_qing: {
        yong_hu_id: yongHuId,
        jiao_se_id: jiaoSeId,
        zi_shu: neiRong.length,
        chong_tu: chongTu.zhuangTai,
        lai_yuan: GuanHuaiLaiYuan,
        jiang_ji_shi_tan: 降级试探,
        pai_qi_id: paiQiId ?? '',
      },
    })
    return '已发'
  } catch (cuoWu) {
    await shiFangYiZhanSuo()
    debug日志.warn(RiZhiLeiXing, '主动关怀发送失败', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return fangQi('发送异常')
  }
}

export async function anPaiGuanHuai(
  yongHuId: string,
  jiaoSeId: string,
): Promise<boolean> {
  try {
    if (!guanHuaiZongKaiGuan()) return false
    if (await jiaoSeShiFouBeiDuoShe(jiaoSeId)) {
      debug日志.info(RiZhiLeiXing, '角色已被夺舍接管，跳过本次关怀安排', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
      })
      return false
    }
    const yiFa = await redis.get(`${键前缀.主动关怀已发}${yongHuId}:${jiaoSeId}`).catch(() => null)
    if (yiFa) return false

    const jingMoHaoMiao = await chaXunJingMoHaoMiao(yongHuId, jiaoSeId)
    if (jingMoHaoMiao === null || jingMoHaoMiao < JingMoChuFaHaoMiao) return false

    const houGuo = await jianChaGuanHuaiHouGuo(yongHuId, jiaoSeId)
    if (!houGuo.keFa) {
      debug日志.debug(RiZhiLeiXing, `后果闸门拦住，不排期：${yuanYinMiaoShu(houGuo.原因)}`, {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, yuan_yin: houGuo.原因 },
      })
      return false
    }

    const yongHuShiQu = await duQuYongHuShiQu(yongHuId)
    const [fenBu, xingZai] = await Promise.all([
      huoQuYongHuHuoDongFenBu(yongHuId, jiaoSeId, yongHuShiQu),
      duQuGuanHuaiXingZaiShiJian(jiaoSeId, yongHuShiQu),
    ])
    const shiKe = caiYangHuoDongShiKe(fenBu, new Date(), xingZai, yongHuShiQu)
    if (!shiKe) return false

    const paiQiId = await 写入主动关怀排期({
      用户ID: yongHuId,
      角色ID: jiaoSeId,
      计划发送时间: shiKe,
      静默毫秒: jingMoHaoMiao,
      时区: yongHuShiQu,
      降级试探: houGuo.降级试探,
    })
    if (!paiQiId) {
      debug日志.info(RiZhiLeiXing, '该会话已有关怀排期，不重复堆叠', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId },
      })
      return false
    }
    debug日志.info(RiZhiLeiXing, '已排期一条主动关怀（排期落库，巡检读库发送）', {
      xiang_qing: {
        yong_hu_id: yongHuId,
        jiao_se_id: jiaoSeId,
        pai_qi_id: paiQiId,
        lai_yuan: GuanHuaiLaiYuan,
        jing_mo_xiao_shi: Math.round(jingMoHaoMiao / 3600000),
        fa_song_shi_ke: shiKe.toISOString(),
        shi_qu: yongHuShiQu,
        jiang_ji_shi_tan: houGuo.降级试探,
      },
    })
    return true
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '主动关怀安排失败', { xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) } })
    return false
  }
}

export async function jianChaBingAnPaiGuanHuaiDuiHua(yongHuId: string, jiaoSeId: string): Promise<void> {
  try {
    if (!guanHuaiZongKaiGuan()) return
    if (!yanZhengUUID(yongHuId) || !yanZhengUUID(jiaoSeId)) return
    const jingMoHaoMiao = await chaXunJingMoHaoMiao(yongHuId, jiaoSeId)
    if (jingMoHaoMiao === null || jingMoHaoMiao < JingMoChuFaHaoMiao) return
    await anPaiGuanHuai(yongHuId, jiaoSeId)
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '触发源检查失败，跳过本次关怀安排', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

function shouJiZaiXianYongHuIdLieBiao(): string[] {
  const io = huoQuIo()
  if (!io) return []
  const fangJian = io.sockets?.adapter?.rooms
  if (!fangJian || typeof fangJian.keys !== 'function') return []
  const jieGuo: string[] = []
  for (const jian of fangJian.keys()) {
    if (yanZhengUUID(jian)) jieGuo.push(jian)
  }
  return jieGuo
}

export async function zhiXingDaoDianGuanHuaiFaSong(now: Date = new Date()): Promise<number> {
  if (!guanHuaiZongKaiGuan()) return 0
  await 作废超期主动关怀排期(now)
  let 到期: Awaited<ReturnType<typeof 取到期主动关怀排期>>
  try {
    到期 = await 取到期主动关怀排期(now)
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '读取到期关怀排期失败，本轮跳过', {
      xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return 0
  }
  let chengGongShu = 0
  for (const paiQi of 到期) {
    const jieGuo = await zhiXingGuanHuaiFaSong(
      paiQi.用户ID,
      paiQi.角色ID,
      paiQi.静默毫秒,
      paiQi.id,
      paiQi.降级试探,
    )
    if (jieGuo === '已发') chengGongShu += 1
  }
  return chengGongShu
}

export async function zhiXingYiCiGuanHuaiXunJian(): Promise<void> {
  try {
    if (!guanHuaiZongKaiGuan()) return
    await zhiXingDaoDianGuanHuaiFaSong()
    const zaiXian = shouJiZaiXianYongHuIdLieBiao()
    if (zaiXian.length === 0) return
    for (const yongHuId of zaiXian) {
      let huiHuaLieBiao: unknown[]
      try {
        const jieGuo = await 数据库.query(
          `SELECT "角色ID" FROM "消息"
           WHERE "用户ID" = $1
           GROUP BY "角色ID"
           HAVING MAX("创建时间") < NOW() - ($2 || ' hours')::interval
              AND MAX("创建时间") FILTER (WHERE "发送者" = 'yonghu') < NOW() - ($2 || ' hours')::interval
           LIMIT $3`,
          [yongHuId, String(JingMoChuFaXiaoShi), XunJianMeiYongHuZuiDaHuiHuaShu],
        )
        huiHuaLieBiao = jieGuo.rows
      } catch (chaXunCuoWu) {
        debug日志.warn(RiZhiLeiXing, '巡检会话查询失败，跳过该用户', {
          xiang_qing: { yong_hu_id: yongHuId, cuo_wu: String(chaXunCuoWu).slice(0, 200) },
        })
        continue
      }
      for (const hang of huiHuaLieBiao) {
        const jiaoSeId = typeof (hang as Record<string, unknown>)['角色ID'] === 'string'
          ? String((hang as Record<string, unknown>)['角色ID'])
          : ''
        if (!jiaoSeId) continue
        await anPaiGuanHuai(yongHuId, jiaoSeId)
      }
    }
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '在线用户关怀巡检失败', { xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) } })
  }
}

let xunJianDingShiQi: NodeJS.Timeout | null = null
let daoDianDingShiQi: NodeJS.Timeout | null = null

export function qiDongGuanHuaiXunJianDingShiQi(): void {
  if (xunJianDingShiQi) return
  xunJianDingShiQi = setInterval(() => {
    void zhiXingYiCiGuanHuaiXunJian()
  }, XunJianJianGeHaoMiao)
  xunJianDingShiQi.unref?.()
  daoDianDingShiQi = setInterval(() => {
    void zhiXingDaoDianGuanHuaiFaSong()
  }, DaoDianJianGeHaoMiao)
  daoDianDingShiQi.unref?.()
  debug日志.info(RiZhiLeiXing, '主动关怀巡检已启动（30 分钟巡检 + 1 分钟到点发送）', {
    xiang_qing: { zong_kai_guan: true, xun_jian_jian_ge_hao_miao: XunJianJianGeHaoMiao },
  })
  void zhiXingYiCiGuanHuaiXunJian()
}

export function tingZhiGuanHuaiXunJianDingShiQi(): void {
  if (xunJianDingShiQi) {
    clearInterval(xunJianDingShiQi)
    xunJianDingShiQi = null
  }
  if (daoDianDingShiQi) {
    clearInterval(daoDianDingShiQi)
    daoDianDingShiQi = null
  }
}
