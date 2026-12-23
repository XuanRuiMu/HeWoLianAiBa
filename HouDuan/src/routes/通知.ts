import { debug日志 } from '../utils/debug日志'
import { Router } from 'express'
import type { Request, Response } from 'express'
import { huoQuFanYi } from '../config/translations'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { huoQuIo } from '../socket/io'
import { huoQuZhenShiIP } from '../utils/真实IP'
import { guanLiGaoWeiMenKong } from '../middleware/管理员'
import type { RenZhengQingQiu } from '../middleware/认证'
import {
  huoQuTongZhiLieBiao,
  biaoJiTongZhiYiDu,
  biaoJiSuoYouTongZhiYiDu,
  guanLiYuanFaSongTongZhi,
  qingLiSuoYouWeiDuTongZhi,
  huoQuTongZhiPianHaoXiang,
  sheZhiTongZhiPianHao,
} from '../services/通知'
import { yanZhengUUID } from '../utils/验证'

const luYou = Router()

function huoQuIp(qingQiu: Request): string {
  return huoQuZhenShiIP(qingQiu)
}

function jieXiZiFuChuan(
  qingQiuTi: Record<string, unknown>,
  jian: string,
  tianChongJian?: string,
): string {
  const zhi = qingQiuTi[jian]
  if (typeof zhi === 'string') return zhi
  if (tianChongJian && typeof qingQiuTi[tianChongJian] === 'string') return String(qingQiuTi[tianChongJian])
  return ''
}

function jieXiZiFuChuanShuZu(qingQiuTi: Record<string, unknown>, jian: string): string[] {
  const zhi = qingQiuTi[jian]
  if (Array.isArray(zhi)) {
    return zhi.filter((xiang) => typeof xiang === 'string') as string[]
  }
  return []
}

function huoQuShuZi(zhi: unknown, moRen: number): number {
  if (typeof zhi === 'number') return zhi
  if (typeof zhi === 'string') {
    const jieXi = parseInt(zhi, 10)
    return Number.isNaN(jieXi) ? moRen : jieXi
  }
  return moRen
}

luYou.get(
  '/',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const xianShiShu = huoQuShuZi(qingQiu.query.xian_shi_shu ?? qingQiu.query.xianShiShu, 100)
    const leiXingRaw = qingQiu.query.lei_xing ?? qingQiu.query.leiXing
    const leiXing = typeof leiXingRaw === 'string' && leiXingRaw.trim() ? leiXingRaw.trim() : undefined

    try {
      const jieGuo = await huoQuTongZhiLieBiao(yongHu.用户ID, xianShiShu, leiXing)
      return chengGongXiangYing(xiangYing, {
        lie_biao: jieGuo.lie_biao,
        wei_du_shu: jieGuo.wei_du_shu,
        wei_du_fen_lei: jieGuo.wei_du_fen_lei,
      })
    } catch (cuoWu) {
      debug日志.error('通知接口', '获取通知列表失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.put(
  '/:tongZhiId/已读',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const tongZhiId = String(qingQiu.params.tongZhiId || '')
    if (!yanZhengUUID(tongZhiId)) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    try {
      const jieGuo = await biaoJiTongZhiYiDu(yongHu.用户ID, tongZhiId)
      if (!jieGuo) {
        return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('tongYong', 'ziYuanBuCunZai'))
      }
      return chengGongXiangYing(xiangYing, jieGuo)
    } catch (cuoWu) {
      debug日志.error('通知接口', '标记通知已读失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.put(
  '/全部已读',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    try {
      await biaoJiSuoYouTongZhiYiDu(yongHu.用户ID)
      return chengGongXiangYing(xiangYing, null)
    } catch (cuoWu) {
      debug日志.error('通知接口', '标记全部已读失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.put(
  '/清理未读',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    try {
      const qingLiShu = await qingLiSuoYouWeiDuTongZhi(yongHu.用户ID)
      return chengGongXiangYing(xiangYing, { qing_li_shu: qingLiShu })
    } catch (cuoWu) {
      debug日志.error('通知接口', '清理未读通知失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.get(
  '/偏好',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    try {
      const jieGuo = await huoQuTongZhiPianHaoXiang(yongHu.用户ID)
      return chengGongXiangYing(xiangYing, jieGuo)
    } catch (cuoWu) {
      debug日志.error('通知接口', '获取通知偏好失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.put(
  '/偏好',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const qingQiuTi = qingQiu.body as Record<string, unknown>
    const duiXiangLeiXing =
      jieXiZiFuChuan(qingQiuTi, 'dui_xiang_lei_xing') || jieXiZiFuChuan(qingQiuTi, 'duiXiangLeiXing')
    const duiXiangId =
      jieXiZiFuChuan(qingQiuTi, 'dui_xiang_id') || jieXiZiFuChuan(qingQiuTi, 'duiXiangId')
    const zhuangTai = jieXiZiFuChuan(qingQiuTi, 'zhuang_tai') || jieXiZiFuChuan(qingQiuTi, 'zhuangTai')

    if (!duiXiangLeiXing || !duiXiangId || !zhuangTai || !yanZhengUUID(duiXiangId)) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    try {
      const jieGuo = await sheZhiTongZhiPianHao(yongHu.用户ID, duiXiangLeiXing, duiXiangId, zhuangTai)
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(
          xiangYing,
          jieGuo.zhuang_tai_ma || 400,
          jieGuo.ti_shi || huoQuFanYi('tongYong', 'canShuBuHeFa'),
        )
      }
      return chengGongXiangYing(xiangYing, { cheng_gong: true })
    } catch (cuoWu) {
      debug日志.error('通知接口', '设置通知偏好失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.post(
  '/发送',
  guanLiGaoWeiMenKong,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const qingQiuTi = qingQiu.body as Record<string, unknown>
    const muBiao = jieXiZiFuChuan(qingQiuTi, '目标', 'mu_biao')
    const biaoTi = jieXiZiFuChuan(qingQiuTi, '标题', 'biao_ti')
    const neiRong = jieXiZiFuChuan(qingQiuTi, '内容', 'nei_rong')
    const jieShouZheIds = jieXiZiFuChuanShuZu(qingQiuTi, '接收者ID列表')

    if (!muBiao || !biaoTi || !neiRong) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }

    try {
      const jieGuo = await guanLiYuanFaSongTongZhi({
        guan_li_yuan_id: yongHu.用户ID,
        mu_biao: muBiao,
        jie_shou_zhe_ids: jieShouZheIds,
        biao_ti: biaoTi,
        nei_rong: neiRong,
        ip: huoQuIp(qingQiu),
        io: huoQuIo(),
      })
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(
          xiangYing,
          jieGuo.zhuang_tai_ma || 400,
          jieGuo.ti_shi || huoQuFanYi('tongZhi', 'faSongShiBai'),
        )
      }
      return chengGongXiangYing(xiangYing, { fa_song_shu: jieGuo.fa_song_shu })
    } catch (cuoWu) {
      debug日志.error('通知接口', '管理员发送通知失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

export default luYou
