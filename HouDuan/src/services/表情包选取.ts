import { debug日志 } from '../utils/debug日志'
import { 保存角色媒体消息, type 消息信息 } from './消息'
import { 保存角色XiaoXi } from './AI输入准备'
import { 短名转UUID, type 表情包条目 } from './表情包库'
import { 解析短名, type JieXiJieGuo } from './表情包解析'
import { 语义候选 } from './语义表情检索'
import { 确保爱用图权重, 登记爱用图发送 } from './表情包限流'
import { 取表情时段常识, type ShiDuanChangShi } from './表情包时段'
import type { BiaoQingKouWei } from './表情口味'
import { 表情书类别, 类别到消息类型 } from '../config/媒体配置'
import {
  BiaoQingBaoYunXing,
  BiaoQingFaSongShiJiWenAn,
  BiaoQingFaSongYuanYin,
  BiaoQingHouXuanWenAn,
  表情包示例,
  表情包占位,
  表情口味提示,
  表情通用气质,
} from '../config/表情包配置'
import type { BiaoQingZaiTiJueCe } from './表情包载体'

export interface XiTongBiaoQingXiang {
  id: string
  duanMing: string
  miaoShu: string
  qingXuBiaoQian: string
  shiYongChangJing: string
  sha256: string
  mime: string
}

const RiZhiLeiXing = '系统表情'

const 表情消息类型 = 类别到消息类型[表情书类别]

function tianChongMoBan(moBan: string, zhi: Readonly<Record<string, string>>): string {
  let jieGuo = moBan
  for (const [jian, zhiXiang] of Object.entries(zhi)) {
    jieGuo = jieGuo.split(`{${jian}}`).join(zhiXiang)
  }
  return jieGuo
}

function 表情包文本(duanMing: string): string {
  return 表情包示例.split(表情包占位).join(duanMing)
}

function zhuangXiang(tiaoMu: 表情包条目): XiTongBiaoQingXiang {
  return {
    id: 短名转UUID(tiaoMu.duanMing),
    duanMing: tiaoMu.duanMing,
    miaoShu: tiaoMu.miaoShu,
    qingXuBiaoQian: tiaoMu.qingXuBiaoQian,
    shiYongChangJing: tiaoMu.shiYongChangJing,
    sha256: tiaoMu.sha256,
    mime: tiaoMu.mime,
  }
}

export async function 候选包装(
  yiTu: string | null | undefined,
  shuLiang: number,
  jueCe?: BiaoQingZaiTiJueCe,
  excludeDuanMing?: string[],
  shiDuanChangShi?: ShiDuanChangShi,
): Promise<XiTongBiaoQingXiang[]> {
  const 意化 = typeof yiTu === 'string' && yiTu.trim() !== '' ? yiTu.trim() : null
  const shuLiangQingQiu = Number.isFinite(shuLiang) ? Math.floor(shuLiang) : 0
  if (shuLiangQingQiu <= 0) {
    debug日志.warn(RiZhiLeiXing, '候选数量参数非法，本轮不给表情包', { xiang_qing: { shu_liang: String(shuLiang) } })
    return []
  }
  try {
    let lieBiao: 表情包条目[] = []
    if (jueCe && jueCe.geiHouXuan && typeof jueCe.yong_hu_xin_xiao_xi === 'string' && jueCe.yong_hu_xin_xiao_xi.trim() !== '') {
      const 权重表 =
        jueCe.yong_hu_id && jueCe.jiao_se_id
          ? await 确保爱用图权重(jueCe.yong_hu_id, jueCe.jiao_se_id, jueCe.renSheZhongZiJian ?? '')
          : null
      lieBiao = await 语义候选({
        query: `${意化 ?? ''} ${jueCe.yong_hu_xin_xiao_xi}`.trim(),
        yunXuFengGe: jueCe.yunXuFengGe,
        guanXiJieDuanXuHao: jueCe.guanXiJieDuanXuHao,
        renSheQiZhi: jueCe.renSheQiZhi ?? ['通用'],
        excludeDuanMing: excludeDuanMing ?? [],
        shuLiang: shuLiangQingQiu,
        yiTu: 意化 ?? '',
        shiDuanChangShi,
        kouWei: jueCe.kouWei,
        yunXuQingXu: jueCe.yunXuQingXu ?? null,
        aiYongTuQuanZhong: 权重表,
        zhongZi: `${jueCe.yong_hu_id ?? ''}|${jueCe.jiao_se_id ?? ''}|${jueCe.yong_hu_xin_xiao_xi}`,
      })
    }
    if (lieBiao.length === 0) {
      debug日志.warn(RiZhiLeiXing, '向量检索无候选，本轮不给表情包', {
        xiang_qing: { yuan_yin: BiaoQingFaSongYuanYin.kuWeiKong, qing_xu: 意化 ?? '' },
      })
      return []
    }
    debug日志.debug(RiZhiLeiXing, '表情包候选已就绪', {
      xiang_qing: { qing_xu: 意化 ?? '', hou_xuan_shu: lieBiao.length },
    })
    return lieBiao.slice(0, shuLiangQingQiu).map(zhuangXiang)
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '表情包库读取失败，本轮不给表情包', {
      xiang_qing: {
        yuan_yin: BiaoQingFaSongYuanYin.kuWeiKong,
        cuo_wu: String(cuoWu).slice(0, 200),
      },
    })
    return []
  }
}

export type BiaoQingFaSongLeiXing = '图库' | '微信表情'

export interface BiaoQingFaSongJieGuo {
  leiXing: BiaoQingFaSongLeiXing
  xiaoXi: 消息信息
  jieXi: JieXiJieGuo
}

export async function 发送表情包消息(
  用户ID: string,
  jiaoSeId: string,
  duanMing: string,
): Promise<BiaoQingFaSongJieGuo | null> {
  const jianHua = typeof duanMing === 'string' ? duanMing.trim() : ''
  if (jianHua === '') {
    debug日志.warn(RiZhiLeiXing, '表情包指令没有短名，本条丢弃', {
      yong_hu_id: 用户ID,
      jiao_se_id: jiaoSeId,
      xiang_qing: { yuan_yin: BiaoQingFaSongYuanYin.weiMingZhong },
    })
    return null
  }
  let jieXi: JieXiJieGuo
  try {
    jieXi = await 解析短名(jianHua)
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '表情包短名解析失败，本条丢弃', {
      yong_hu_id: 用户ID,
      jiao_se_id: jiaoSeId,
      xiang_qing: {
        duan_ming: jianHua,
        yuan_yin: BiaoQingFaSongYuanYin.weiMingZhong,
        cuo_wu: String(cuoWu).slice(0, 200),
      },
    })
    return null
  }
  if (jieXi.laiYuan === '未命中') {
    debug日志.warn(RiZhiLeiXing, '表情包短名既不在图库也不在微信表情名单，本条丢弃', {
      yong_hu_id: 用户ID,
      jiao_se_id: jiaoSeId,
      xiang_qing: {
        duan_ming: jianHua,
        jie_xi_fang_shi: jieXi.jieXiFangShi,
        shuo_ming: jieXi.shuoMing,
        yuan_yin: BiaoQingFaSongYuanYin.weiMingZhong,
      },
    })
    return null
  }
  try {
    if (jieXi.laiYuan === '微信表情') {
      const xiaoXi = await 保存表情文字消息(用户ID, jiaoSeId, jieXi.mingCheng)
      return { leiXing: '微信表情', xiaoXi, jieXi }
    }
    const tiaoMu = jieXi.tiaoMu
    if (!tiaoMu || !tiaoMu.qiYong) {
      debug日志.warn(RiZhiLeiXing, '表情包条目不可用，本条丢弃', {
        yong_hu_id: 用户ID,
        jiao_se_id: jiaoSeId,
        xiang_qing: { duan_ming: jieXi.duanMing, yuan_yin: BiaoQingFaSongYuanYin.yiJinYong },
      })
      return null
    }
    const xiaoXi = await 保存角色媒体消息({
      yong_hu_id: 用户ID,
      jiao_se_id: jiaoSeId,
      nei_rong: 表情包文本(tiaoMu.duanMing),
      lei_xing: 表情消息类型,
      mei_ti_id: null,
      duan_ming: tiaoMu.duanMing,
    })
    void 登记爱用图发送(用户ID, jiaoSeId, tiaoMu.duanMing)
    return { leiXing: '图库', xiaoXi, jieXi }
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '表情包消息落库失败，本条丢弃', {
      yong_hu_id: 用户ID,
      jiao_se_id: jiaoSeId,
      xiang_qing: {
        duan_ming: jieXi.duanMing || jieXi.mingCheng,
        yuan_yin: BiaoQingFaSongYuanYin.luoKuShiBai,
        cuo_wu: String(cuoWu).slice(0, 200),
      },
    })
    return null
  }
}

async function 保存表情文字消息(用户ID: string, jiaoSeId: string, mingCheng: string): Promise<消息信息> {
  return await 保存角色XiaoXi({
    yong_hu_id: 用户ID,
    jiao_se_id: jiaoSeId,
    nei_rong: `[${mingCheng}]`,
  })
}

function 取口味提示行(kouWei?: BiaoQingKouWei): string {
  if (!kouWei || kouWei.zhuQiZhi === 表情通用气质) return ''
  const hangLie = [tianChongMoBan(表情口味提示.zhu, { qi_zhi: kouWei.zhuQiZhi })]
  if (kouWei.ciQiZhi !== '') {
    hangLie.push(tianChongMoBan(表情口味提示.ci, { qi_zhi: kouWei.ciQiZhi }))
  }
  if (kouWei.yongTuQingXiang === '爱用图') hangLie.push(表情口味提示.aiYongTu)
  if (kouWei.yongTuQingXiang === '偏文字') hangLie.push(表情口味提示.pianWenZi)
  return hangLie.join('')
}

function 取缺省口味(renSheQiZhi: readonly string[]): BiaoQingKouWei | undefined {
  const qiZhi = renSheQiZhi.filter((zhi) => zhi !== 表情通用气质)
  if (qiZhi.length === 0) return undefined
  return {
    qiZhi,
    zhuQiZhi: qiZhi[0],
    ciQiZhi: qiZhi[1] ?? '',
    yongTuQingXiang: '平常',
  }
}

export function 组装表情候选块(
  tiaoMuLieBiao: XiTongBiaoQingXiang[],
  shiDuanChangShi?: ShiDuanChangShi,
  kouWei?: BiaoQingKouWei,
): string {
  if (tiaoMuLieBiao.length === 0) return ''
  const shiLi = 表情包文本(tiaoMuLieBiao[0].duanMing)
  const shuoMing = BiaoQingHouXuanWenAn.daiTiShuoMing.map((hang) =>
    tianChongMoBan(hang, {
      biao_qing_bao_shi_li: shiLi,
    }),
  )
  const hangLieBiao = tiaoMuLieBiao.map((xiang) =>
    tianChongMoBan(BiaoQingHouXuanWenAn.hangMoBan, {
      biao_qing_bao_shi_li: 表情包文本(xiang.duanMing),
      qing_xu: xiang.qingXuBiaoQian || BiaoQingHouXuanWenAn.qingXuKong,
      chang_jing: xiang.shiYongChangJing || BiaoQingHouXuanWenAn.changJingKong,
      miao_shu: (xiang.miaoShu || BiaoQingHouXuanWenAn.miaoShuKong).slice(0, BiaoQingHouXuanWenAn.miaoShuZuiDaChang),
    }),
  )
  return [
    BiaoQingHouXuanWenAn.biaoTi,
    shiDuanChangShi?.tiShiWenAn ?? '',
    取口味提示行(kouWei),
    ...shuoMing,
    BiaoQingFaSongShiJiWenAn,
    ...hangLieBiao.slice(0, BiaoQingBaoYunXing.houXuanShuLiang),
  ]
    .filter((hang) => hang !== '')
    .join('\n')
}

export async function 生成表情候选文本(
  yiTu: string | null | undefined,
  jueCe?: BiaoQingZaiTiJueCe,
  excludeDuanMing?: string[],
): Promise<string> {
  if (!BiaoQingBaoYunXing.daKai || !jueCe?.geiHouXuan) return ''
  if (!jueCe || !jueCe.geiHouXuan) return ''
  const shiDuanChangShi = 取表情时段常识()
  const kouWei = jueCe.kouWei ?? 取缺省口味(jueCe.renSheQiZhi ?? [])
  const lieBiao = await 候选包装(yiTu, BiaoQingBaoYunXing.houXuanShuLiang, jueCe, excludeDuanMing, shiDuanChangShi)
  const kuai = 组装表情候选块(lieBiao, shiDuanChangShi, kouWei)
  if (kuai !== '') {
    debug日志.debug(RiZhiLeiXing, '表情候选已按时间与人设口味筛选', {
      xiang_qing: {
        ren_she_qi_zhi: jueCe.renSheQiZhi.join(','),
        shi_duan: shiDuanChangShi.shiDuan,
        xiao_shi: shiDuanChangShi.xiaoShi,
        zhu_qi_zhi: kouWei?.zhuQiZhi ?? '',
        ci_qi_zhi: kouWei?.ciQiZhi ?? '',
        yong_tu_qing_xiang: kouWei?.yongTuQingXiang ?? '',
        hou_xuan_shu: lieBiao.length,
      },
    })
  }
  return kuai
}