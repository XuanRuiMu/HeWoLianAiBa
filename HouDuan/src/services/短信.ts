import Dysmsapi, { SendSmsRequest } from '@alicloud/dysmsapi20170525'
import { $OpenApiUtil } from '@alicloud/openapi-core'
import { peiZhi } from '../config'
import { huoQuFanYi } from '../config/translations'
import { jieXiShouJiHao, yinMaGuoJiHao } from '../utils/手机号'
import { debug日志 } from '../utils/debug日志'
import '../账号绑定'
import {
  faSongYanZhengMa,
  yanZhengMaShiFouZhengQue,
  shanChuYanZhengMa,
  duanXinRiPeiEYunXu,
  duanXinRiPeiEYuLan,
  YanZhengMaYongTu,
  zhunHuaYanZhengMaYongTu,
} from '@ranshaozhiyun/zhanghao'

export {
  faSongYanZhengMa,
  yanZhengMaShiFouZhengQue,
  shanChuYanZhengMa,
  duanXinRiPeiEYunXu,
  duanXinRiPeiEYuLan,
  YanZhengMaYongTu,
  zhunHuaYanZhengMaYongTu,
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
  const { fangWenMiYaoId, fangWenMiYaoMiMa, qianMing, tongZhiMoBanDaiMa, gongYingShang } = peiZhi.duanXin
  if (gongYingShang !== 'dysms') {
    return { jiu_xu: false, yuan_yin: `ALIYUN_SMS_PROVIDER=${gongYingShang}，通知短信只支持 dysms` }
  }
  if (!fangWenMiYaoId || !fangWenMiYaoMiMa) {
    return { jiu_xu: false, yuan_yin: 'ALIYUN_ACCESS_KEY_ID 或 ALIYUN_ACCESS_KEY_SECRET 未配置' }
  }
  if (!qianMing) {
    return { jiu_xu: false, yuan_yin: 'ALIYUN_SMS_SIGN_NAME 未配置' }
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
        signName: peiZhi.duanXin.qianMing,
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
