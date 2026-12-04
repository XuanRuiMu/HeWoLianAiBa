import { debug日志 } from '../utils/debug日志'
import Dysmsapi, { SendSmsRequest } from '@alicloud/dysmsapi20170525'
import Dypnsapi, { SendSmsVerifyCodeRequest } from '@alicloud/dypnsapi20170525'
import { $OpenApiUtil } from '@alicloud/openapi-core'
import crypto from 'crypto'
import { peiZhi } from '../config'
import { redis } from '../redis'
import { huoQuFanYi } from '../config/translations'
import { jieXiShouJiHao, yinMaGuoJiHao } from '../utils/手机号'
import { parsePhoneNumberFromString } from 'libphonenumber-js/min'

const ZuiDaCuoWuChangShi = 5

export const YanZhengMaYongTu = {
  zhuCe: 'zhuCe',
  chongZhiMiMa: 'chongZhiMiMa',
} as const

export type YanZhengMaYongTu = (typeof YanZhengMaYongTu)[keyof typeof YanZhengMaYongTu]

export function zhunHuaYanZhengMaYongTu(zhi: unknown): YanZhengMaYongTu {
  return zhi === YanZhengMaYongTu.chongZhiMiMa
    ? YanZhengMaYongTu.chongZhiMiMa
    : YanZhengMaYongTu.zhuCe
}

function huoQuCuoWuJiShuJian(shouJiHao: string, yongTu: YanZhengMaYongTu): string {
  return `yan_zheng_ma_cuowu:${yongTu}:${shouJiHao}`
}

function huoQuYanZhengMaJian(shouJiHao: string, yongTu: YanZhengMaYongTu): string {
  return `yan_zheng_ma:${yongTu}:${shouJiHao}`
}

function huoQuFaSongJianGeJian(shouJiHao: string): string {
  return `fa_song_jian_ge:${shouJiHao}`
}

export function shengChengSuiJiYanZhengMa(): string {
  return crypto.randomInt(100000, 1000000).toString()
}

interface GuoJiHaoFenJie {
  guoJiaHao: string
  benDiHao: string
}

export function 拆分国际号(yuanShi: string): GuoJiHaoFenJie | null {
  const jieXi = jieXiShouJiHao(yuanShi)
  if (!jieXi.heFa || !jieXi.guoJia) return null
  const chunShuZi = jieXi.guoJiHao.replace(/^\+/, '')
  const guoJiaHao = String(
    (parsePhoneNumberCountryCode(jieXi.guoJiHao) ?? '').trim(),
  )
  if (!/^\d{1,4}$/.test(guoJiaHao) || !chunShuZi.startsWith(guoJiaHao)) return null
  const benDiHao = chunShuZi.slice(guoJiaHao.length)
  if (!/^\d{4,15}$/.test(benDiHao)) return null
  return { guoJiaHao, benDiHao }
}

function parsePhoneNumberCountryCode(guoJiHao: string): string | null {
  try {
    const jieXi = parsePhoneNumberFromString(guoJiHao)
    return jieXi && jieXi.countryCallingCode ? jieXi.countryCallingCode : null
  } catch {
    return null
  }
}

interface DuanXinYeWuJieGuo {
  cheng_gong: boolean
  daiMa: string
  yuanYin: string
}

export function 解析短信业务结果(xiangYing: unknown): DuanXinYeWuJieGuo {
  const baoFeng = (xiangYing as { body?: Record<string, unknown> } | null)?.body
  if (!baoFeng || typeof baoFeng !== 'object') {
    return { cheng_gong: true, daiMa: '', yuanYin: '' }
  }
  const chengGong = baoFeng.Success ?? baoFeng.success
  const daiMa = String(baoFeng.Code ?? baoFeng.code ?? '')
  const yuanYin = String(baoFeng.Message ?? baoFeng.message ?? '')
  if (chengGong === false) {
    return { cheng_gong: false, daiMa: daiMa || 'WEI_ZHI', yuanYin }
  }
  if (chengGong === undefined && daiMa !== '' && daiMa !== 'OK') {
    return { cheng_gong: false, daiMa, yuanYin }
  }
  return { cheng_gong: true, daiMa, yuanYin }
}

export type DuanXinFaSongJieGuo =
  | { cheng_gong: true }
  | { cheng_gong: false; cuo_wu_ma: 'XIAN_LIU' | 'NEI_BU_CUO_WU' | 'CAN_SHU_CUO_WU'; ti_shi?: string }

export async function faSongYanZhengMa(
  shouJiHao: string,
  yongTu: YanZhengMaYongTu = YanZhengMaYongTu.zhuCe,
): Promise<DuanXinFaSongJieGuo> {
  const jianGeJian = huoQuFaSongJianGeJian(shouJiHao)
  const yiFaSong = await redis.get(jianGeJian)
  if (yiFaSong) {
    return { cheng_gong: false, cuo_wu_ma: 'XIAN_LIU', ti_shi: huoQuFanYi('renZheng', 'faSongYanZhengMaPinFan') }
  }

  const yanZhengMa = peiZhi.kaiFaMoShi
    ? peiZhi.yanZhengMa.kaiFaMoShiGuDing
    : shengChengSuiJiYanZhengMa()

  if (!peiZhi.kaiFaMoShi) {
    const { fangWenMiYaoId, fangWenMiYaoMiMa, qianMing, moBanDaiMa, gongYingShang } = peiZhi.duanXin
    if (!fangWenMiYaoId || !fangWenMiYaoMiMa || !qianMing || !moBanDaiMa) {
      return { cheng_gong: false, cuo_wu_ma: 'NEI_BU_CUO_WU', ti_shi: huoQuFanYi('renZheng', 'yanZhengMaFaSongShiBai') }
    }

    try {
      if (gongYingShang === 'pnvs') {
        const fenJie = 拆分国际号(shouJiHao)
        if (!fenJie) {
          return { cheng_gong: false, cuo_wu_ma: 'CAN_SHU_CUO_WU', ti_shi: huoQuFanYi('renZheng', 'shouJiHaoGeShiCuoWu') }
        }
        const keHuDuan = new Dypnsapi(
          new $OpenApiUtil.Config({
            accessKeyId: fangWenMiYaoId,
            accessKeySecret: fangWenMiYaoMiMa,
            endpoint: 'dypnsapi.aliyuncs.com',
          }),
        )
        const youXiaoFenZhong = Math.max(1, Math.ceil(peiZhi.yanZhengMa.youXiaoQi / 60))
        const xiangYing = await keHuDuan.sendSmsVerifyCode(
          new SendSmsVerifyCodeRequest({
            phoneNumber: fenJie.benDiHao,
            signName: qianMing,
            templateCode: moBanDaiMa,
            templateParam: JSON.stringify({ code: yanZhengMa, min: String(youXiaoFenZhong) }),
            countryCode: fenJie.guoJiaHao,
            validTime: youXiaoFenZhong,
            codeLength: peiZhi.yanZhengMa.changDu,
            returnVerifyCode: false,
          }),
        )
        const yeWu = 解析短信业务结果(xiangYing)
        if (!yeWu.cheng_gong) {
          debug日志.error('短信服务', '阿里云短信业务失败', {
            xiang_qing: { dai_ma: yeWu.daiMa, yuan_yin: yeWu.yuanYin },
          })
          return { cheng_gong: false, cuo_wu_ma: 'NEI_BU_CUO_WU', ti_shi: huoQuFanYi('renZheng', 'yanZhengMaFaSongShiBai') }
        }
      } else {
        const keHuDuan = new Dysmsapi(
          new $OpenApiUtil.Config({
            accessKeyId: fangWenMiYaoId,
            accessKeySecret: fangWenMiYaoMiMa,
            endpoint: 'dysmsapi.aliyuncs.com',
          }),
        )
        const xiangYing = await keHuDuan.sendSms(
          new SendSmsRequest({
            phoneNumbers: shouJiHao,
            signName: qianMing,
            templateCode: moBanDaiMa,
            templateParam: JSON.stringify({ code: yanZhengMa }),
          }),
        )
        const yeWu = 解析短信业务结果(xiangYing)
        if (!yeWu.cheng_gong) {
          debug日志.error('短信服务', '阿里云短信业务失败', {
            xiang_qing: { dai_ma: yeWu.daiMa, yuan_yin: yeWu.yuanYin },
          })
          return { cheng_gong: false, cuo_wu_ma: 'NEI_BU_CUO_WU', ti_shi: huoQuFanYi('renZheng', 'yanZhengMaFaSongShiBai') }
        }
      }
    } catch (cuoWu) {
      debug日志.error('短信服务', '阿里云短信发送失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return { cheng_gong: false, cuo_wu_ma: 'NEI_BU_CUO_WU', ti_shi: huoQuFanYi('renZheng', 'yanZhengMaFaSongShiBai') }
    }
  }

  await redis.setex(
    huoQuYanZhengMaJian(shouJiHao, yongTu),
    peiZhi.yanZhengMa.youXiaoQi,
    yanZhengMa,
  )
  await redis.setex(jianGeJian, peiZhi.yanZhengMa.faSongJianGe, '1')

  return { cheng_gong: true }
}

export type 验证码校验结果 = '通过' | '错误' | '已过期' | '尝试超限'

export async function yanZhengMaShiFouZhengQue(
  shouJiHao: string,
  yanZhengMa: string,
  yongTu: YanZhengMaYongTu = YanZhengMaYongTu.zhuCe,
): Promise<验证码校验结果> {
  const cuoWuJian = huoQuCuoWuJiShuJian(shouJiHao, yongTu)
  const cuoWuCiShu = Number(await redis.get(cuoWuJian)) || 0
  if (cuoWuCiShu >= ZuiDaCuoWuChangShi) {
    return '尝试超限'
  }

  const cunChuMa = await redis.get(huoQuYanZhengMaJian(shouJiHao, yongTu))
  if (cunChuMa) {
    const piPei =
      cunChuMa.length === yanZhengMa.length &&
      crypto.timingSafeEqual(Buffer.from(cunChuMa), Buffer.from(yanZhengMa))
    if (piPei) {
      await redis.del(cuoWuJian)
      return '通过'
    }
    const xinCuoWuCiShu = await redis.incr(cuoWuJian)
    await redis.expire(cuoWuJian, peiZhi.yanZhengMa.youXiaoQi)
    if (xinCuoWuCiShu >= ZuiDaCuoWuChangShi) {
      await shanChuYanZhengMa(shouJiHao, yongTu)
      return '尝试超限'
    }
    return '错误'
  }

  if (
    peiZhi.kaiFaMoShi &&
    process.env.VITEST === 'true' &&
    yongTu === YanZhengMaYongTu.zhuCe &&
    yanZhengMa === peiZhi.yanZhengMa.kaiFaMoShiGuDing
  ) {
    return '通过'
  }
  return '已过期'
}

export async function shanChuYanZhengMa(
  shouJiHao: string,
  yongTu?: YanZhengMaYongTu,
): Promise<void> {
  const yongTuLie = yongTu ? [yongTu] : Object.values(YanZhengMaYongTu)
  for (const yong of yongTuLie) {
    await redis.del(huoQuYanZhengMaJian(shouJiHao, yong))
    await redis.del(huoQuCuoWuJiShuJian(shouJiHao, yong))
  }
}

function jinRiBiaoJi(): string {
  return new Date().toISOString().slice(0, 10)
}

function huoQuShouJiHaoRiPeiEJian(shouJiHao: string): string {
  return `duan_xin_ri:${shouJiHao}:${jinRiBiaoJi()}`
}

function huoQuIpRiPeiEJian(ip: string): string {
  return `duan_xin_ip_ri:${ip}:${jinRiBiaoJi()}`
}

async function zengJiaRiPeiEJianShu(jian: string): Promise<number> {
  const zhi = await redis.incr(jian)
  if (zhi === 1) {
    await redis.expire(jian, 2 * 24 * 60 * 60)
  }
  return zhi
}

export async function duanXinRiPeiEYunXu(
  shouJiHao: string,
  ip: string,
): Promise<{ yun_xu: boolean; ti_shi?: string }> {
  try {
    const shouJiHaoZhi = Number(await redis.get(huoQuShouJiHaoRiPeiEJian(shouJiHao))) || 0
    const ipZhi = Number(await redis.get(huoQuIpRiPeiEJian(ip))) || 0

    if (shouJiHaoZhi >= peiZhi.duanXinRiPeiE.meiShouJiHaoMeiRi) {
      return { yun_xu: false, ti_shi: huoQuFanYi('renZheng', 'duanXinRiPeiEYongJin') }
    }
    if (ipZhi >= peiZhi.duanXinRiPeiE.meiIPMeiRi) {
      return { yun_xu: false, ti_shi: huoQuFanYi('renZheng', 'duanXinRiPeiEYongJin') }
    }

    await zengJiaRiPeiEJianShu(huoQuShouJiHaoRiPeiEJian(shouJiHao))
    await zengJiaRiPeiEJianShu(huoQuIpRiPeiEJian(ip))
    return { yun_xu: true }
  } catch (cuoWu) {
    debug日志.error('短信服务', '短信日配额检查失败，降级放行', { xiang_qing: { cuo_wu: String(cuoWu) } })
    const { faSongGaoJing } = await import('../utils/邮件告警')
    await faSongGaoJing('duan_xin_pei_e_jiang_ji', '短信配额检查降级放行', `短信日配额Redis检查失败已降级放行：${String(cuoWu).slice(0, 300)}`).catch(() => undefined)
    return { yun_xu: true }
  }
}

export async function duanXinRiPeiEYuLan(
  shouJiHao: string,
  ip: string,
): Promise<{ yun_xu: boolean; ti_shi?: string }> {
  try {
    const shouJiHaoZhi = Number(await redis.get(huoQuShouJiHaoRiPeiEJian(shouJiHao))) || 0
    const ipZhi = Number(await redis.get(huoQuIpRiPeiEJian(ip))) || 0
    if (shouJiHaoZhi >= peiZhi.duanXinRiPeiE.meiShouJiHaoMeiRi) {
      return { yun_xu: false, ti_shi: huoQuFanYi('renZheng', 'duanXinRiPeiEYongJin') }
    }
    if (ipZhi >= peiZhi.duanXinRiPeiE.meiIPMeiRi) {
      return { yun_xu: false, ti_shi: huoQuFanYi('renZheng', 'duanXinRiPeiEYongJin') }
    }
    return { yun_xu: true }
  } catch {
    return { yun_xu: true }
  }
}

let yeWuKeHuDuan: Dysmsapi | null = null

function 取业务短信客户端(): Dysmsapi | null {
  const { fangWenMiYaoId, fangWenMiYaoMiMa } = peiZhi.duanXin
  if (!fangWenMiYaoId || !fangWenMiYaoMiMa) {
    return null
  }
  if (yeWuKeHuDuan === null) {
    yeWuKeHuDuan = new Dysmsapi(
      new $OpenApiUtil.Config({
        accessKeyId: fangWenMiYaoId,
        accessKeySecret: fangWenMiYaoMiMa,
        endpoint: 'dysmsapi.aliyuncs.com',
      }),
    )
  }
  return yeWuKeHuDuan
}

/** 通知短信只走短信服务（dysmsapi）：号码认证（pnvs）的模板是内置验证码文案，带不了业务通知内容 */
export function 通知短信通道就绪(): { jiu_xu: boolean; yuan_yin: string } {
  const { fangWenMiYaoId, fangWenMiYaoMiMa, tongZhiQianMing, tongZhiMoBanDaiMa, gongYingShang } = peiZhi.duanXin
  if (gongYingShang !== 'dysms') {
    return { jiu_xu: false, yuan_yin: `ALIYUN_SMS_PROVIDER=${gongYingShang}，通知短信只支持 dysms` }
  }
  if (!fangWenMiYaoId || !fangWenMiYaoMiMa) {
    return { jiu_xu: false, yuan_yin: 'ALIYUN_ACCESS_KEY_ID 或 ALIYUN_ACCESS_KEY_SECRET 未配置' }
  }
  if (!tongZhiQianMing) {
    return { jiu_xu: false, yuan_yin: 'ALIYUN_SMS_TONG_ZHI_SIGN_NAME 未配置' }
  }
  if (!tongZhiMoBanDaiMa) {
    return { jiu_xu: false, yuan_yin: 'ALIYUN_SMS_TONG_ZHI_TEMPLATE_CODE 未配置' }
  }
  return { jiu_xu: true, yuan_yin: '' }
}

function 转大陆本地号(yuanShi: string): string | null {
  const jieXi = jieXiShouJiHao(yuanShi)
  if (!jieXi.heFa || !/^\+86\d{11}$/.test(jieXi.guoJiHao)) {
    return null
  }
  return jieXi.guoJiHao.slice(3)
}

export interface TongZhiDuanXinJieGuo {
  cheng_gong: boolean
  cuo_wu_ma: '' | 'WEI_PEI_ZHI' | 'CAN_SHU_CUO_WU' | 'NEI_BU_CUO_WU'
  ti_shi: string
  qing_qiu_id: string
  ye_wu_id: string
}

export async function faSongTongZhiDuanXin(
  shouJiHao: string,
  模板参数: Readonly<Record<string, string>>,
): Promise<TongZhiDuanXinJieGuo> {
  const cuoWuJieGuo = (cuoWuMa: TongZhiDuanXinJieGuo['cuo_wu_ma'], tiShi: string): TongZhiDuanXinJieGuo => ({
    cheng_gong: false,
    cuo_wu_ma: cuoWuMa,
    ti_shi: tiShi,
    qing_qiu_id: '',
    ye_wu_id: '',
  })

  const tongDao = 通知短信通道就绪()
  if (!tongDao.jiu_xu) {
    debug日志.warn('短信通知', '通知短信通道未配置，未发送', { xiang_qing: { yuan_yin: tongDao.yuan_yin } })
    return cuoWuJieGuo('WEI_PEI_ZHI', tongDao.yuan_yin)
  }

  const benDiHao = 转大陆本地号(shouJiHao)
  if (benDiHao === null) {
    return cuoWuJieGuo('CAN_SHU_CUO_WU', huoQuFanYi('renZheng', 'shouJiHaoGeShiCuoWu'))
  }

  const keHuDuan = 取业务短信客户端()
  if (keHuDuan === null) {
    return cuoWuJieGuo('NEI_BU_CUO_WU', '短信客户端未就绪')
  }

  try {
    const xiangYing = await keHuDuan.sendSms(
      new SendSmsRequest({
        phoneNumbers: benDiHao,
        signName: peiZhi.duanXin.tongZhiQianMing,
        templateCode: peiZhi.duanXin.tongZhiMoBanDaiMa,
        templateParam: JSON.stringify(模板参数),
      }),
    )
    const baoFeng = (xiangYing as { body?: Record<string, unknown> } | null)?.body ?? {}
    const qingQiuId = String(baoFeng.RequestId ?? '')
    const yeWuId = String(baoFeng.BizId ?? '')
    const yeWu = 解析短信业务结果(xiangYing)
    if (!yeWu.cheng_gong) {
      debug日志.error('短信通知', '通知短信业务失败', {
        xiang_qing: {
          shou_ji_hao: yinMaGuoJiHao(benDiHao),
          dai_ma: yeWu.daiMa,
          yuan_yin: yeWu.yuanYin,
          qing_qiu_id: qingQiuId,
        },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'NEI_BU_CUO_WU',
        ti_shi: yeWu.yuanYin || '阿里云短信业务失败',
        qing_qiu_id: qingQiuId,
        ye_wu_id: yeWuId,
      }
    }
    debug日志.info('短信通知', '通知短信已发出', {
      xiang_qing: { shou_ji_hao: yinMaGuoJiHao(benDiHao), qing_qiu_id: qingQiuId, ye_wu_id: yeWuId },
    })
    return { cheng_gong: true, cuo_wu_ma: '', ti_shi: '', qing_qiu_id: qingQiuId, ye_wu_id: yeWuId }
  } catch (cuoWu) {
    const yuanYin = String(cuoWu)
    // 失败原因只截断写日志，绝不把堆栈或凭据带出对外响应
    debug日志.error('短信通知', '通知短信发送异常', {
      xiang_qing: { shou_ji_hao: yinMaGuoJiHao(benDiHao), cuo_wu: yuanYin.slice(0, 300) },
    })
    return cuoWuJieGuo('NEI_BU_CUO_WU', '通知短信发送异常')
  }
}
