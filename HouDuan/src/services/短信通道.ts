import Dysmsapi, { SendSmsRequest } from '@alicloud/dysmsapi20170525'
import Dypnsapi, { SendSmsVerifyCodeRequest } from '@alicloud/dypnsapi20170525'
import { $OpenApiUtil } from '@alicloud/openapi-core'
import { parsePhoneNumberFromString } from 'libphonenumber-js/min'
import { peiZhi } from '../config'
import { huoQuFanYi } from '../config/translations'
import { jieXiShouJiHao } from '../utils/手机号'
import { debug日志 } from '../utils/debug日志'
import type { 验证码短信结果 } from '@ranshaozhiyun/zhanghao'

function 解析短信业务结果(xiangYing: unknown): { cheng_gong: boolean; daiMa: string; yuanYin: string } {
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

function 解析国家号码(guoJiHao: string): string | null {
  try {
    const jieXi = parsePhoneNumberFromString(guoJiHao)
    return jieXi && jieXi.countryCallingCode ? jieXi.countryCallingCode : null
  } catch {
    return null
  }
}

function 拆分国际号(yuanShi: string): { guoJiaHao: string; benDiHao: string } | null {
  const jieXi = jieXiShouJiHao(yuanShi)
  if (!jieXi.heFa || !jieXi.guoJia) return null
  const chunShuZi = jieXi.guoJiHao.replace(/^\+/, '')
  const guoJiaHao = String((解析国家号码(jieXi.guoJiHao) ?? '').trim())
  if (!/^\d{1,4}$/.test(guoJiaHao) || !chunShuZi.startsWith(guoJiaHao)) return null
  const benDiHao = chunShuZi.slice(guoJiaHao.length)
  if (!/^\d{4,15}$/.test(benDiHao)) return null
  return { guoJiaHao, benDiHao }
}

export async function 发送验证码短信(
  shouJiHao: string,
  yanZhengMa: string,
  _yongTu?: 'zhuCe' | 'chongZhiMiMa',
): Promise<验证码短信结果> {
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
      return { cheng_gong: true }
    }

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
    return { cheng_gong: true }
  } catch (cuoWu) {
    debug日志.error('短信服务', '阿里云短信发送失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return { cheng_gong: false, cuo_wu_ma: 'NEI_BU_CUO_WU', ti_shi: huoQuFanYi('renZheng', 'yanZhengMaFaSongShiBai') }
  }
}
