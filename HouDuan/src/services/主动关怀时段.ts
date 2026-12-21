import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'
import { huoQuShiQu, shiQuXianZaiShiJian } from '../config/语言与时区'
import { zhengZeRiQi } from './角色日程'

const ZuiZaoXiaoShi = 7
const MoRenQiShiFen = 8 * 60
const MoRenJieShuFen = 23 * 60 + 59

const MoRenHuoDongFenBu: HuoDongShiDuan[] = [
  { xiaoShi: 12, quanZhong: 3 },
  { xiaoShi: 18, quanZhong: 3 },
  { xiaoShi: 21, quanZhong: 2 },
]

interface HuoDongShiDuan {
  xiaoShi: number
  quanZhong: number
}

interface GuanHuaiXingZaiShiJian {
  qiShiFen: number
  jieShuFen: number
}

function shiJianDaoFen(shiJian: string): number | null {
  const piPei = /^(\d{1,2}):(\d{2})$/.exec(String(shiJian || '').trim())
  if (!piPei) return null
  const shi = Number(piPei[1])
  const fen = Number(piPei[2])
  if (!Number.isInteger(shi) || !Number.isInteger(fen) || shi < 0 || shi > 24 || fen < 0 || fen > 59) return null
  return shi * 60 + fen
}

export function congRiChengSuanXingZaiShiJian(
  duanLu: Array<{ shiJian?: string }>,
): GuanHuaiXingZaiShiJian | null {
  const fenLieBiao = duanLu
    .map((duan) => shiJianDaoFen(String(duan?.shiJian ?? '')))
    .filter((fen): fen is number => fen !== null)
  if (fenLieBiao.length === 0) return null
  const qiShiFen = Math.max(ZuiZaoXiaoShi * 60, Math.min(...fenLieBiao))
  const jieShuFen = Math.min(24 * 60 - 1, Math.max(...fenLieBiao) + 60)
  if (jieShuFen <= qiShiFen) return null
  return { qiShiFen, jieShuFen }
}

export async function duQuGuanHuaiXingZaiShiJian(
  jiaoSeId: string,
  shiQu: string,
  xianZai: Date = new Date(),
): Promise<GuanHuaiXingZaiShiJian | null> {
  try {
    const { riQi } = zhengZeRiQi(xianZai, shiQu)
    if (riQi === '') return null
    const jieGuo = await 数据库.query(
      `SELECT "内容" FROM "角色日程" WHERE "角色ID" = $1 AND "日期" = $2 LIMIT 1`,
      [jiaoSeId, riQi],
    )
    const neiRong = jieGuo.rows[0]?.内容
    if (!Array.isArray(neiRong)) return null
    return congRiChengSuanXingZaiShiJian(neiRong as Array<{ shiJian?: string }>)
  } catch (cuoWu) {
    debug日志.warn('主动关怀时段', '读取角色作息失败，按默认 8–23 点处理', {
      xiang_qing: { jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return null
  }
}

export async function huoQuYongHuHuoDongFenBu(
  yongHuId: string,
  jiaoSeId: string,
  shiQu?: string,
): Promise<HuoDongShiDuan[]> {
  try {
    const jieGuo = await 数据库.query(
      `SELECT EXTRACT(HOUR FROM "创建时间" AT TIME ZONE $3) AS xiao_shi, COUNT(*) AS shu
       FROM "消息"
       WHERE "用户ID" = $1 AND "角色ID" = $2 AND "发送者" = 'yonghu'
         AND "创建时间" > NOW() - INTERVAL '30 days'
       GROUP BY 1
       ORDER BY 1`,
      [yongHuId, jiaoSeId, huoQuShiQu(shiQu)],
    )
    const fenBu = jieGuo.rows.map((hang) => ({
      xiaoShi: Number(hang.xiao_shi),
      quanZhong: Number(hang.shu) || 0,
    }))
    if (fenBu.length === 0) return MoRenHuoDongFenBu.map((duan) => ({ ...duan }))
    return fenBu
  } catch (cuoWu) {
    debug日志.warn('主动关怀', '读取用户活跃分布失败，使用默认时段', { xiang_qing: { cuo_wu: String(cuoWu).slice(0, 200) } })
    return MoRenHuoDongFenBu.map((duan) => ({ ...duan }))
  }
}

function dangQianFen(now: Date, shiQu?: string): number {
  if (shiQu === undefined) return now.getHours() * 60 + now.getMinutes()
  const dangDi = shiQuXianZaiShiJian(shiQu, now)
  return dangDi.xiaoShi * 60 + dangDi.fenZhong
}

export function caiYangHuoDongShiKe(
  fenBu: HuoDongShiDuan[],
  now: Date,
  xingZai?: GuanHuaiXingZaiShiJian | null,
  shiQu?: string,
): Date | null {
  const qiShiFen = Math.max(ZuiZaoXiaoShi * 60, xingZai?.qiShiFen ?? MoRenQiShiFen)
  const jieShuFen = Math.min(MoRenJieShuFen, xingZai?.jieShuFen ?? MoRenJieShuFen)
  const kaiShi = jieShuFen > qiShiFen ? qiShiFen : MoRenQiShiFen
  const jieShu = jieShuFen > qiShiFen ? jieShuFen : MoRenJieShuFen

  const heFa = fenBu.filter((duan) => duan.xiaoShi * 60 >= kaiShi && duan.xiaoShi * 60 <= jieShu)
  const beiXuan = heFa.length > 0
    ? heFa
    : MoRenHuoDongFenBu.filter((duan) => duan.xiaoShi * 60 >= kaiShi && duan.xiaoShi * 60 <= jieShu)
  const chi = beiXuan.length > 0 ? beiXuan : [{ xiaoShi: Math.min(23, Math.floor(kaiShi / 60)), quanZhong: 1 }]
  const zong = chi.reduce((he, duan) => he + duan.quanZhong, 0)
  if (zong <= 0) return null
  let suiji = Math.random() * zong
  let xuanZhong = chi[chi.length - 1].xiaoShi
  for (const duan of chi) {
    suiji -= duan.quanZhong
    if (suiji <= 0) { xuanZhong = duan.xiaoShi; break }
  }

  const muBiaoFen = xuanZhong * 60 + Math.floor(Math.random() * 60)
  let chaFen = muBiaoFen - dangQianFen(now, shiQu)
  if (chaFen <= 0) chaFen += 24 * 60
  if (chaFen > 48 * 60) return null
  const muBiao = new Date(now.getTime() + chaFen * 60 * 1000)
  muBiao.setSeconds(0, 0)
  return muBiao
}
