import { debug日志 } from '../utils/debug日志'
import { Router } from 'express'
import type { Response } from 'express'
import { huoQuFanYi } from '../config/translations'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import {
  shengChengJiaoSe,
  baoCunJiaoSe,
  qingXiRenSheDuiXiang,
  qingXiRenSheWenBen,
  chongZhuZhaXingZiDuan,
  touYingWanJiaKeJianJiaoSe,
  huanCunDaiQueRenJiaoSe,
  duQuDaiQueRenJiaoSe,
  duQuDaiQueRenWanJiaXingBie,
  congTongYongTiShiCiTiQuRenShe,
  anIdChaJiaoSeXiangQing,
  type ShengChengJiaoSeJieGuo,
  type XinMuZhongDeTaZiDing,
} from '../services/角色生成'
import {
  caiJueRenShe,
  renSheJuJueTiShi,
  shiFouHeFaNianLingShuRu,
  yingJianRenShe,
  NianLingXiaXian,
  NianLingShangXian,
  shenHeZiDuanYiZhi,
  ShenHeFuWuCuoWu,
  type RenSheCaiJueJieGuo,
} from '../services/人设审核'
import { redis } from '../redis'
import { 生成角色头像 } from '../services/头像生成'
import type { MBTI类型 } from '../config/角色配置'
import { mbtiLieBiao } from '../config/角色配置'
import type { RenZhengQingQiu } from '../middleware/认证'
import { 性别验证中间件 } from '../middleware/输入验证'
import { 解析性别 } from '../utils/性别'
import {
  CuoWuDaiMa,
  JiaoSeShengChengCuoWu,
} from '../config/错误码注册表'

const luYou = Router()

function chuLiJiaoSeCuoWu(
  xiangYing: Response,
  cuoWu: unknown,
  houTuiDaiMa: typeof CuoWuDaiMa.ROLE_GENERATION_INITIALIZATION_FAILED | typeof CuoWuDaiMa.ROLE_GENERATION_PERSISTENCE_FAILED,
): void {
  const daiMa = cuoWu instanceof JiaoSeShengChengCuoWu ? cuoWu.code : houTuiDaiMa
  debug日志.error('角色接口', '角色生成失败', { xiang_qing: { cuo_wu_ma: daiMa } })
  shiBaiXiangYing(xiangYing, 500, '', daiMa)
}

function jieXiZiFuChuan(
  qingQiuTi: Record<string, unknown>,
  jian: string,
  tianChongJian?: string,
): string | undefined {
  const zhi = qingQiuTi[jian]
  if (typeof zhi === 'string') return zhi
  if (tianChongJian && typeof qingQiuTi[tianChongJian] === 'string') return String(qingQiuTi[tianChongJian])
  return undefined
}

function jieXiBuErZhi(qingQiuTi: Record<string, unknown>, jian: string, tianChongJian?: string): boolean {
  const zhi = qingQiuTi[jian]
  if (typeof zhi === 'boolean') return zhi
  if (tianChongJian && typeof qingQiuTi[tianChongJian] === 'boolean') return Boolean(qingQiuTi[tianChongJian])
  if (typeof zhi === 'string') return zhi === 'true'
  return false
}

function yanZhengMbti(zhi: string): zhi is MBTI类型 {
  return mbtiLieBiao.includes(zhi as MBTI类型)
}

const XinMuZhongDeTaWenBenXianZhi: Record<string, number> = {
  wei_xin_ming: 30,
  zhen_shi_ming: 20,
}

const TongYongTiShiCiZuiDaChangDu = 500

const ShouCiTongGuoJiLuTtlMiao = 1800

function shouCiTongGuoJiLuJian(yong_hu_id: string): string {
  return `shen_he_首次通过:${yong_hu_id}`
}

function gouJianBeiShenHeZiDuan(jiaoSe: unknown): XinMuZhongDeTaZiDing {
  const yuan = (jiaoSe ?? {}) as Record<string, unknown>
  const jieGuo: XinMuZhongDeTaZiDing = {}
  if (typeof yuan.wei_xin_ming === 'string') jieGuo.wei_xin_ming = yuan.wei_xin_ming
  if (typeof yuan.zhen_shi_ming === 'string') jieGuo.zhen_shi_ming = yuan.zhen_shi_ming
  if (typeof yuan.nian_ling === 'number') jieGuo.nian_ling = yuan.nian_ling
  if (typeof yuan.tong_yong_ti_shi_ci === 'string' && yuan.tong_yong_ti_shi_ci) {
    jieGuo.tong_yong_ti_shi_ci = yuan.tong_yong_ti_shi_ci
  }
  return jieGuo
}

function 错误摘要(cuoWu: unknown): string {
  const wenBen = cuoWu instanceof Error ? `${cuoWu.name}: ${cuoWu.message}` : String(cuoWu)
  return wenBen.replace(/:\/\/[^@\s/]*@/g, '://***@').slice(0, 160)
}

function keHuChuanHuiZiDuanBeiGai(keHuDuiXiang: unknown, jiLuZiDuan: XinMuZhongDeTaZiDing): boolean {
  if (!keHuDuiXiang || typeof keHuDuiXiang !== 'object') return true
  const yuan = keHuDuiXiang as Record<string, unknown>
  const jianChaZiDuan: (keyof XinMuZhongDeTaZiDing)[] = ['wei_xin_ming', 'zhen_shi_ming', 'nian_ling', 'tong_yong_ti_shi_ci']
  for (const jian of jianChaZiDuan) {
    if (!(jian in yuan)) continue
    const chuanHuiZhi = yuan[jian]
    if (chuanHuiZhi === undefined) continue
    const jiLuZhi = jiLuZiDuan[jian]
    if (typeof chuanHuiZhi === 'number' && typeof jiLuZhi === 'number') {
      if (chuanHuiZhi !== jiLuZhi) return true
    } else if (String(chuanHuiZhi ?? '') !== String(jiLuZhi ?? '')) {
      return true
    }
  }
  return false
}

function jieXiXinMuZhongDeTa(
  zhi: unknown,
): { cheng_gong: true; shu_ju: XinMuZhongDeTaZiDing | null } | { cheng_gong: false; cuo_wu: string } {
  if (zhi === undefined || zhi === null) return { cheng_gong: true, shu_ju: null }
  if (typeof zhi !== 'object' || Array.isArray(zhi)) {
    return { cheng_gong: false, cuo_wu: huoQuFanYi('tongYong', 'queShaoCanShu') }
  }

  const yuan = zhi as Record<string, unknown>
  const jieGuo: XinMuZhongDeTaZiDing = {}

  for (const [jian, xianZhi] of Object.entries(XinMuZhongDeTaWenBenXianZhi)) {
    const zhi = yuan[jian]
    if (zhi === undefined || zhi === null || zhi === '') continue
    if (typeof zhi !== 'string') {
      return { cheng_gong: false, cuo_wu: huoQuFanYi('tongYong', 'queShaoCanShu') }
    }
    const qingXiHou = qingXiRenSheWenBen(zhi.trim())
    if (!qingXiHou) continue
    if (qingXiHou.length > xianZhi) {
      return { cheng_gong: false, cuo_wu: huoQuFanYi('tongYong', 'queShaoCanShu') }
    }
    ;(jieGuo as Record<string, string>)[jian] = qingXiHou
  }

  if (yuan.nian_ling !== undefined && yuan.nian_ling !== null && yuan.nian_ling !== '') {
    if (!shiFouHeFaNianLingShuRu(yuan.nian_ling)) {
      return { cheng_gong: false, cuo_wu: huoQuFanYi('renSheShenHe', 'nianLingBuHeFa') }
    }
    jieGuo.nian_ling = Number(String(yuan.nian_ling).trim())
  }

  if (yuan.tong_yong_ti_shi_ci !== undefined && yuan.tong_yong_ti_shi_ci !== null && yuan.tong_yong_ti_shi_ci !== '') {
    if (typeof yuan.tong_yong_ti_shi_ci !== 'string') {
      return { cheng_gong: false, cuo_wu: huoQuFanYi('tongYong', 'queShaoCanShu') }
    }
    const yuanWenBen = yuan.tong_yong_ti_shi_ci.trim()
    if (yuanWenBen.length > TongYongTiShiCiZuiDaChangDu) {
      return { cheng_gong: false, cuo_wu: huoQuFanYi('tongYong', 'queShaoCanShu') }
    }
    const qingXiHou = qingXiRenSheWenBen(yuanWenBen)
    if (qingXiHou) {
      jieGuo.tong_yong_ti_shi_ci = qingXiHou
    }
  }

  return { cheng_gong: true, shu_ju: jieGuo }
}

luYou.post('/MBTI生成', 性别验证中间件, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) {
    return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'), CuoWuDaiMa.AUTHENTICATION_REQUIRED)
  }

  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const xingBie = jieXiZiFuChuan(qingQiuTi, '性别', 'xing_bie')
  const muBiaoXingBie = jieXiZiFuChuan(qingQiuTi, '目标性别', 'mu_biao_xing_bie')
  const mbtiLeiXing = jieXiZiFuChuan(qingQiuTi, 'mbti类型', 'mbti_lei_xing')
  const shiFouZhaXing = jieXiBuErZhi(qingQiuTi, '渣男渣女变体', 'shi_fou_zha_xing')
  const suiJiXingGe = jieXiBuErZhi(qingQiuTi, '随机性格', 'sui_ji_xing_ge')

  const zhengLiXingBie = 解析性别(xingBie)
  if (!zhengLiXingBie) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'), CuoWuDaiMa.ROLE_GENERATION_INPUT_INVALID)
  }

  const zhengLiMuBiaoXingBie = 解析性别(muBiaoXingBie) ?? undefined
  const zhengLiYongHuXingBie = 解析性别(jieXiZiFuChuan(qingQiuTi, '用户性别', 'yong_hu_xing_bie')) ?? undefined

  const xinMuZhongDeTaJieXi = jieXiXinMuZhongDeTa(qingQiuTi.xinMuZhongDeTa)
  if (!xinMuZhongDeTaJieXi.cheng_gong) {
    return shiBaiXiangYing(xiangYing, 400, xinMuZhongDeTaJieXi.cuo_wu, CuoWuDaiMa.ROLE_GENERATION_INPUT_INVALID)
  }

  let shengXiaoZiDuan: XinMuZhongDeTaZiDing | null = xinMuZhongDeTaJieXi.shu_ju
  let 首次审核结论: RenSheCaiJueJieGuo | null = null
  if (shengXiaoZiDuan) {
    let renSheCaiJue: RenSheCaiJueJieGuo
    try {
      renSheCaiJue = await caiJueRenShe(shengXiaoZiDuan)
    } catch (cuoWu) {
      if (cuoWu instanceof ShenHeFuWuCuoWu) {
        debug日志.error('角色接口', '人设审核服务不可用，拒绝创角', {
          yong_hu_id: yongHu.用户ID,
          xiang_qing: { 原因: cuoWu.原因 },
        })
        return shiBaiXiangYing(
          xiangYing,
          502,
          '角色创建失败，请稍后重试',
          CuoWuDaiMa.ROLE_GENERATION_MODEL_UNAVAILABLE,
        )
      }
      throw cuoWu
    }
    if (renSheCaiJue.jieLun === 'juJue') {
      return shiBaiXiangYing(
        xiangYing,
        400,
        renSheJuJueTiShi(renSheCaiJue.yuanYinMa ?? 'shenHeBuKeYong'),
        CuoWuDaiMa.ROLE_GENERATION_PERSONA_REJECTED,
      )
    }
    shengXiaoZiDuan = renSheCaiJue.guiYiHou
    if (renSheCaiJue.jieLun === 'buFenCaiNa') {
      shengXiaoZiDuan.tong_yong_ti_shi_ci = renSheCaiJue.baoLiuPianDuan.join('')
    } else if (
      typeof shengXiaoZiDuan.nian_ling !== 'number' &&
      shengXiaoZiDuan.tong_yong_ti_shi_ci
    ) {
      const tiQu = congTongYongTiShiCiTiQuRenShe(shengXiaoZiDuan.tong_yong_ti_shi_ci)
      if (
        typeof tiQu.nian_ling === 'number' &&
        (tiQu.nian_ling < NianLingXiaXian || tiQu.nian_ling > NianLingShangXian)
      ) {
        return shiBaiXiangYing(
          xiangYing,
          400,
          huoQuFanYi('renSheShenHe', 'nianLingBuHeFa'),
          CuoWuDaiMa.ROLE_GENERATION_PERSONA_REJECTED,
        )
      }
    }

    if (renSheCaiJue.jieLun === 'buFenCaiNa') {
      shengXiaoZiDuan.tong_yong_ti_shi_ci = renSheCaiJue.baoLiuPianDuan.join('')
    } else if (
      typeof shengXiaoZiDuan.nian_ling !== 'number' &&
      shengXiaoZiDuan.tong_yong_ti_shi_ci
    ) {
      const tiQu = congTongYongTiShiCiTiQuRenShe(shengXiaoZiDuan.tong_yong_ti_shi_ci)
      if (
        typeof tiQu.nian_ling === 'number' &&
        (tiQu.nian_ling < NianLingXiaXian || tiQu.nian_ling > NianLingShangXian)
      ) {
        return shiBaiXiangYing(
          xiangYing,
          400,
          huoQuFanYi('renSheShenHe', 'nianLingBuHeFa'),
          CuoWuDaiMa.ROLE_GENERATION_PERSONA_REJECTED,
        )
      }
    }
    首次审核结论 = renSheCaiJue
  }

  try {
    const jiaoSe = shengChengJiaoSe({
      yong_hu_id: yongHu.用户ID,
      xing_bie: zhengLiXingBie,
      mu_biao_xing_bie: zhengLiMuBiaoXingBie || null,
      mbti_lei_xing: mbtiLeiXing && yanZhengMbti(mbtiLeiXing) ? mbtiLeiXing : null,
      shi_fou_zha_xing: shiFouZhaXing,
      sui_ji_xing_ge: suiJiXingGe,
      xin_mu_zhong_de_ta: shengXiaoZiDuan,
    })
    if (首次审核结论 && 首次审核结论.jieLun === 'tongGuo') {
      try {
        await redis.set(
          shouCiTongGuoJiLuJian(yongHu.用户ID),
          JSON.stringify({
            jieLun: 首次审核结论.jieLun,
            审核字段: gouJianBeiShenHeZiDuan(jiaoSe),
            创建时间: Date.now(),
          }),
          'EX',
          ShouCiTongGuoJiLuTtlMiao,
        )
      } catch (cuoWu) {
        debug日志.warn('角色接口', '首次审核记录写入失败，/确认 将重审', {
          yong_hu_id: yongHu.用户ID,
          xiang_qing: { cuo_wu: 错误摘要(cuoWu) },
        })
      }
    } else {
      try {
        await redis.del(shouCiTongGuoJiLuJian(yongHu.用户ID))
      } catch (cuoWu) {
        debug日志.warn('角色接口', '清除首次审核记录失败', {
          yong_hu_id: yongHu.用户ID,
          xiang_qing: { cuo_wu: 错误摘要(cuoWu) },
        })
      }
    }
    void huanCunDaiQueRenJiaoSe(yongHu.用户ID, jiaoSe, zhengLiYongHuXingBie ?? null)
    return chengGongXiangYing(xiangYing, touYingWanJiaKeJianJiaoSe(jiaoSe))
  } catch (cuoWu) {
    chuLiJiaoSeCuoWu(xiangYing, cuoWu, CuoWuDaiMa.ROLE_GENERATION_INITIALIZATION_FAILED)
    return
  }
})

luYou.post('/确认', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) {
    return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'), CuoWuDaiMa.AUTHENTICATION_REQUIRED)
  }

  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const xuanZhongJiaoSe = qingQiuTi.xuanZhongJiaoSe as ShengChengJiaoSeJieGuo | undefined

  if (!xuanZhongJiaoSe || typeof xuanZhongJiaoSe !== 'object') {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'), CuoWuDaiMa.ROLE_GENERATION_INPUT_INVALID)
  }

  try {
    const daiQueRenJiaoSe = await duQuDaiQueRenJiaoSe(yongHu.用户ID)
    if (!daiQueRenJiaoSe) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'), CuoWuDaiMa.ROLE_GENERATION_INPUT_INVALID)
    }

    const daiShenHeZiDuan: XinMuZhongDeTaZiDing = {
      wei_xin_ming: daiQueRenJiaoSe.wei_xin_ming,
      zhen_shi_ming: daiQueRenJiaoSe.zhen_shi_ming,
      nian_ling: daiQueRenJiaoSe.nian_ling,
      ...((daiQueRenJiaoSe as unknown as XinMuZhongDeTaZiDing).tong_yong_ti_shi_ci
        ? { tong_yong_ti_shi_ci: (daiQueRenJiaoSe as unknown as XinMuZhongDeTaZiDing).tong_yong_ti_shi_ci }
        : {}),
    }
    const yingJian = yingJianRenShe(daiShenHeZiDuan)
    if (yingJian.juJue) {
      return shiBaiXiangYing(
        xiangYing,
        400,
        renSheJuJueTiShi(yingJian.yuanYinMa ?? 'shenHeBuKeYong'),
        CuoWuDaiMa.ROLE_GENERATION_PERSONA_REJECTED,
      )
    }

    const 客户端字段被篡改 = keHuChuanHuiZiDuanBeiGai(xuanZhongJiaoSe, daiShenHeZiDuan)

    let 可复用首次结论 = false
    try {
      const 首次记录Raw = await redis.get(shouCiTongGuoJiLuJian(yongHu.用户ID))
      if (首次记录Raw) {
        const 首次记录 = JSON.parse(首次记录Raw) as {
          jieLun: string
          审核字段: XinMuZhongDeTaZiDing
          创建时间: number
        }
        if (
          首次记录.jieLun === 'tongGuo' &&
          !客户端字段被篡改 &&
          shenHeZiDuanYiZhi(首次记录.审核字段, daiShenHeZiDuan)
        ) {
          可复用首次结论 = true
        }
      }
    } catch (cuoWu) {
      debug日志.warn('角色接口', '首次审核记录不可用，回落到重审', {
        yong_hu_id: yongHu.用户ID,
        xiang_qing: { cuo_wu: 错误摘要(cuoWu) },
      })
    }

    let renSheCaiJue: RenSheCaiJueJieGuo
    if (可复用首次结论) {
      renSheCaiJue = { jieLun: 'tongGuo', baoLiuPianDuan: [], guiYiHou: daiShenHeZiDuan }
      debug日志.info('角色接口', '复用首次审核结论，跳过模型调用', { yong_hu_id: yongHu.用户ID })
    } else {
      try {
        renSheCaiJue = await caiJueRenShe(daiShenHeZiDuan)
      } catch (cuoWu) {
        if (cuoWu instanceof ShenHeFuWuCuoWu) {
          debug日志.error('角色接口', '人设审核服务不可用，拒绝确认', {
            yong_hu_id: yongHu.用户ID,
            xiang_qing: { 原因: cuoWu.原因 },
          })
          return shiBaiXiangYing(
            xiangYing,
            502,
            '角色创建失败，请稍后重试',
            CuoWuDaiMa.ROLE_GENERATION_MODEL_UNAVAILABLE,
          )
        }
        throw cuoWu
      }
    }
    if (renSheCaiJue.jieLun === 'juJue') {
      return shiBaiXiangYing(
        xiangYing,
        400,
        renSheJuJueTiShi(renSheCaiJue.yuanYinMa ?? 'shenHeBuKeYong'),
        CuoWuDaiMa.ROLE_GENERATION_PERSONA_REJECTED,
      )
    }

    const benJuWanJiaXingBie = await duQuDaiQueRenWanJiaXingBie(yongHu.用户ID)
    const jiaoSeYuanShi = daiQueRenJiaoSe
    const xiZhengHouJiaoSe = chongZhuZhaXingZiDuan(
      qingXiRenSheDuiXiang(
        jiaoSeYuanShi as unknown as Record<string, unknown>,
      ) as unknown as ShengChengJiaoSeJieGuo,
    )
    const baoCunHou = await baoCunJiaoSe(
      yongHu.用户ID,
      xiZhengHouJiaoSe,
      'putong',
      async (jiaoSeId, jiaoSe) => {
        try {
          await 生成角色头像({
            用户ID: yongHu.用户ID,
            jiaoSeId,
            jiaoSe,
          })
        } catch (touXiangCuoWu) {
          debug日志.warn('角色接口', '头像生成异常，保留兜底头像并等待重试队列', {
            xiang_qing: { cuo_wu: String(touXiangCuoWu).slice(0, 200) },
          })
        }
      },
      { 玩家性别: benJuWanJiaXingBie },
    )
    const zuiZhongJiaoSe = await anIdChaJiaoSeXiangQing(String(baoCunHou.id))
    const huiXian = zuiZhongJiaoSe ?? baoCunHou
    return chengGongXiangYing(xiangYing, touYingWanJiaKeJianJiaoSe(huiXian))
  } catch (cuoWu) {
    chuLiJiaoSeCuoWu(xiangYing, cuoWu, CuoWuDaiMa.ROLE_GENERATION_PERSISTENCE_FAILED)
    return
  }
})

export default luYou
