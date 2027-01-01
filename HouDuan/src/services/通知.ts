import type { Server } from 'socket.io'
import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { huoQuIo } from '../socket/io'
import { huoQuFanYi } from '../config/translations'
import { jiLuShenJiRiZhi } from './审计日志'
import type { TongZhi } from '../types'

export type TongZhiLeiXing =
  | 'haoYouShenQing'
  | 'haoYouShenQingJieGuo'
  | 'xiTongGongGao'
  | 'zhangHaoAnQuan'
  | 'fanKuiJieGuo'
  | 'qunYaoQing'
  | 'qunRuQunTongZhi'
  | 'qunTiJi'
  | 'qunGongGao'
  | 'qunShenQing'
  | 'qunShenQingJieGuo'
  | 'qunBeiYiChu'
  | 'qunJieSan'
  | 'qunZhuanRang'
  | 'qunTuiQun'
  | 'haoYouXiaoXi'
  | 'aiXiaoXi'
  | 'qunXiaoXi'

export type TongZhiDuiXiangLeiXing = 'ai' | 'haoYou' | 'qun'
export type TongZhiPianHaoZhuangTai = 'genSui' | 'qiangZhiKai' | 'qiangZhiGuan'

export const TongZhiLeiXingMoRen: Readonly<Record<TongZhiLeiXing, boolean>> = {
  haoYouShenQing: true,
  haoYouShenQingJieGuo: true,
  xiTongGongGao: true,
  zhangHaoAnQuan: true,
  fanKuiJieGuo: true,
  qunYaoQing: true,
  qunRuQunTongZhi: true,
  qunTiJi: true,
  qunGongGao: true,
  qunShenQing: true,
  qunShenQingJieGuo: true,
  qunBeiYiChu: true,
  qunJieSan: true,
  qunZhuanRang: true,
  qunTuiQun: true,
  haoYouXiaoXi: false,
  aiXiaoXi: false,
  qunXiaoXi: false,
}

export interface TongZhiLeiXingShuoMingXiang {
  lei_xing: TongZhiLeiXing
  ming_cheng: string
  mo_ren_kai_qi: boolean
}

export const TongZhiLeiXingShuoMing: ReadonlyArray<TongZhiLeiXingShuoMingXiang> = [
  { lei_xing: 'haoYouShenQing', ming_cheng: '新的好友申请', mo_ren_kai_qi: true },
  { lei_xing: 'haoYouShenQingJieGuo', ming_cheng: '好友申请结果', mo_ren_kai_qi: true },
  { lei_xing: 'xiTongGongGao', ming_cheng: '系统公告', mo_ren_kai_qi: true },
  { lei_xing: 'zhangHaoAnQuan', ming_cheng: '账号安全提醒', mo_ren_kai_qi: true },
  { lei_xing: 'fanKuiJieGuo', ming_cheng: '反馈处理结果', mo_ren_kai_qi: true },
  { lei_xing: 'qunYaoQing', ming_cheng: '群聊邀请', mo_ren_kai_qi: true },
  { lei_xing: 'qunRuQunTongZhi', ming_cheng: '入群通知', mo_ren_kai_qi: true },
  { lei_xing: 'qunTiJi', ming_cheng: '群内提及', mo_ren_kai_qi: true },
  { lei_xing: 'qunGongGao', ming_cheng: '群公告', mo_ren_kai_qi: true },
  { lei_xing: 'qunShenQing', ming_cheng: '新的加群申请', mo_ren_kai_qi: true },
  { lei_xing: 'qunShenQingJieGuo', ming_cheng: '加群申请结果', mo_ren_kai_qi: true },
  { lei_xing: 'qunBeiYiChu', ming_cheng: '被移出群聊', mo_ren_kai_qi: true },
  { lei_xing: 'qunJieSan', ming_cheng: '群聊解散', mo_ren_kai_qi: true },
  { lei_xing: 'qunZhuanRang', ming_cheng: '成为群主', mo_ren_kai_qi: true },
  { lei_xing: 'qunTuiQun', ming_cheng: '成员退出群聊', mo_ren_kai_qi: true },
  { lei_xing: 'haoYouXiaoXi', ming_cheng: '好友消息', mo_ren_kai_qi: false },
  { lei_xing: 'aiXiaoXi', ming_cheng: 'AI角色消息', mo_ren_kai_qi: false },
  { lei_xing: 'qunXiaoXi', ming_cheng: '群消息', mo_ren_kai_qi: false },
]

export interface TongZhiKuoZhan extends TongZhi {
  lei_xing: TongZhiLeiXing
  mu_biao_id: string | null
  dui_xiang_lei_xing: TongZhiDuiXiangLeiXing | null
  dui_xiang_id: string | null
}

export interface TongZhiPianHaoXiang {
  dui_xiang_lei_xing: TongZhiDuiXiangLeiXing
  dui_xiang_id: string
  zhuang_tai: TongZhiPianHaoZhuangTai
}

export interface TongZhiPianHaoDuiXiang {
  ai: Array<{ id: string; ming_cheng: string; tou_xiang: string | null }>
  hao_you: Array<{ id: string; ming_cheng: string; tou_xiang: string | null }>
  qun: Array<{ id: string; ming_cheng: string; tou_xiang: string | null }>
}

export interface TongZhiPianHaoXiangJieGuo {
  dui_xiang: TongZhiPianHaoDuiXiang
  pian_hao: TongZhiPianHaoXiang[]
}

export interface SheZhiTongZhiPianHaoJieGuo {
  cheng_gong: boolean
  zhuang_tai_ma?: number
  ti_shi?: string
}

interface TongZhiLieBiaoJieGuo {
  lie_biao: TongZhiKuoZhan[]
  wei_du_shu: number
  wei_du_fen_lei: Record<string, number>
}

interface ChuangJianTongZhiCanShu {
  fa_song_zhe_id?: string | null
  jie_shou_zhe_id: string
  biao_ti: string
  nei_rong: string
  lei_xing?: TongZhiLeiXing
  mu_biao_id?: string | null
  dui_xiang_lei_xing?: TongZhiDuiXiangLeiXing | null
  dui_xiang_id?: string | null
  guan_lian_fan_kui_id?: string | null
}

const TongZhiLeiXingJiHe = new Set<string>(Object.keys(TongZhiLeiXingMoRen))
const QunGuanLiTongZhiLeiXing = new Set<string>(['qunYaoQing', 'qunRuQunTongZhi', 'qunBeiYiChu', 'qunJieSan', 'qunZhuanRang', 'qunTuiQun'])
const TongZhiDuiXiangLeiXingJiHe = new Set<string>(['ai', 'haoYou', 'qun'])
const TongZhiPianHaoZhuangTaiJiHe = new Set<string>(['genSui', 'qiangZhiKai', 'qiangZhiGuan'])

export function DangQianAiHuiHuaJian(yong_hu_id: string): string {
  return `dang_qian_ai_hui_hua:${yong_hu_id}`
}

export async function huoQuDangQianAiHuiHua(yong_hu_id: string): Promise<string | null> {
  try {
    const zhi = await redis.get(DangQianAiHuiHuaJian(yong_hu_id))
    return typeof zhi === 'string' && zhi ? zhi : null
  } catch {
    return null
  }
}

interface GuanLiYuanFaSongTongZhiCanShu {
  guan_li_yuan_id: string
  mu_biao: string
  jie_shou_zhe_ids?: string[]
  biao_ti: string
  nei_rong: string
  ip: string
  io?: Server | null
}

interface GuanLiYuanFaSongTongZhiJieGuo {
  cheng_gong: boolean
  fa_song_shu?: number
  zhuang_tai_ma?: number
  ti_shi?: string
}

function yingSheTongZhi(hang: Record<string, unknown>): TongZhiKuoZhan {
  const leiXingRaw = hang.类型 ? String(hang.类型) : 'xiTongGongGao'
  const duiXiangLeiXingRaw = hang.对象类型 ? String(hang.对象类型) : ''
  return {
    id: String(hang.ID),
    fa_song_zhe_id: hang.发送者ID ? String(hang.发送者ID) : null,
    jie_shou_zhe_id: String(hang.接收者ID),
    biao_ti: String(hang.标题),
    nei_rong: String(hang.内容),
    yi_du: Boolean(hang.已读),
    chuang_jian_shi_jian: hang.创建时间 ? String(hang.创建时间) : new Date().toISOString(),
    yi_du_shi_jian: hang.已读时间 ? String(hang.已读时间) : null,
    lei_xing: (TongZhiLeiXingJiHe.has(leiXingRaw) ? leiXingRaw : 'xiTongGongGao') as TongZhiLeiXing,
    mu_biao_id: hang.目标ID ? String(hang.目标ID) : null,
    dui_xiang_lei_xing: TongZhiDuiXiangLeiXingJiHe.has(duiXiangLeiXingRaw)
      ? (duiXiangLeiXingRaw as TongZhiDuiXiangLeiXing)
      : null,
    dui_xiang_id: hang.对象ID ? String(hang.对象ID) : null,
  }
}

export async function huoQuTongZhiLieBiao(
  yong_hu_id: string,
  xian_shi_shu: number = 100,
  lei_xing?: string,
): Promise<TongZhiLieBiaoJieGuo> {
  const shangXian = Math.min(Math.max(1, xian_shi_shu), 100)
  const leiXingHeFa = typeof lei_xing === 'string' && TongZhiLeiXingJiHe.has(lei_xing)
  const lieBiaoJieGuo = leiXingHeFa
    ? await 数据库.query(
        `SELECT * FROM "通知" WHERE "接收者ID" = $1 AND "类型" = $3 ORDER BY "创建时间" DESC LIMIT $2`,
        [yong_hu_id, shangXian, lei_xing],
      )
    : await 数据库.query(
        `SELECT * FROM "通知" WHERE "接收者ID" = $1 ORDER BY "创建时间" DESC LIMIT $2`,
        [yong_hu_id, shangXian],
      )
  const weiDuJieGuo = await 数据库.query(
    `SELECT COUNT(*) FROM "通知" WHERE "接收者ID" = $1 AND "已读" = false`,
    [yong_hu_id],
  )
  const fenLeiJieGuo = await 数据库.query(
    `SELECT "类型", COUNT(*) AS "数" FROM "通知"
     WHERE "接收者ID" = $1 AND "已读" = false GROUP BY "类型"`,
    [yong_hu_id],
  )
  const weiDuFenLei: Record<string, number> = {}
  for (const hang of fenLeiJieGuo.rows as Array<Record<string, unknown>>) {
    const leiXing = String(hang['类型'] ?? '')
    if (leiXing) weiDuFenLei[leiXing] = parseInt(String(hang['数'] ?? '0'), 10)
  }
  return {
    lie_biao: lieBiaoJieGuo.rows.map(yingSheTongZhi),
    wei_du_shu: parseInt(weiDuJieGuo.rows[0].count as string, 10),
    wei_du_fen_lei: weiDuFenLei,
  }
}

export async function biaoJiTongZhiYiDu(
  yong_hu_id: string,
  tong_zhi_id: string,
): Promise<TongZhiKuoZhan | null> {
  const jieGuo = await 数据库.query(
    `UPDATE "通知" SET "已读" = true, "已读时间" = NOW()
     WHERE "ID" = $1 AND "接收者ID" = $2 AND "已读" = false
     RETURNING *`,
    [tong_zhi_id, yong_hu_id],
  )
  if (jieGuo.rows.length === 0) return null
  return yingSheTongZhi(jieGuo.rows[0])
}

export async function biaoJiSuoYouTongZhiYiDu(yong_hu_id: string): Promise<void> {
  await 数据库.query(
    `UPDATE "通知" SET "已读" = true, "已读时间" = NOW()
     WHERE "接收者ID" = $1 AND "已读" = false`,
    [yong_hu_id],
  )
}

export async function biaoJiGuanLianTongZhiYiDu(
  yong_hu_id: string,
  fan_kui_id: string,
): Promise<number> {
  const jieGuo = await 数据库.query(
    `UPDATE "通知" SET "已读" = true, "已读时间" = NOW()
     WHERE "接收者ID" = $1 AND "关联反馈ID" = $2 AND "已读" = false`,
    [yong_hu_id, fan_kui_id],
  )
  return jieGuo.rowCount || 0
}

async function panDuanTongZhiKaiQi(
  canShu: ChuangJianTongZhiCanShu,
  leiXing: TongZhiLeiXing,
): Promise<boolean> {
  const moRen = TongZhiLeiXingMoRen[leiXing]
  const duiXiangLeiXing = canShu.dui_xiang_lei_xing
  const duiXiangId = canShu.dui_xiang_id
  if (!duiXiangLeiXing || !duiXiangId || !TongZhiDuiXiangLeiXingJiHe.has(duiXiangLeiXing)) return moRen
  try {
    const jieGuo = await 数据库.query(
      `SELECT "状态" FROM "通知偏好" WHERE "用户ID" = $1 AND "对象类型" = $2 AND "对象ID" = $3 LIMIT 1`,
      [canShu.jie_shou_zhe_id, duiXiangLeiXing, duiXiangId],
    )
    const zhuangTai = jieGuo.rows[0]?.状态 ? String(jieGuo.rows[0].状态) : ''
    if (zhuangTai === 'qiangZhiKai') return true
    if (zhuangTai === 'qiangZhiGuan') return false
    return moRen
  } catch {
    return moRen
  }
}

export async function chuangJianTongZhi(
  canShu: ChuangJianTongZhiCanShu,
  io?: Server | null,
): Promise<TongZhiKuoZhan | null> {
  const leiXing: TongZhiLeiXing =
    canShu.lei_xing && TongZhiLeiXingJiHe.has(canShu.lei_xing) ? canShu.lei_xing : 'xiTongGongGao'
  const kaiQi = QunGuanLiTongZhiLeiXing.has(leiXing) ? true : await panDuanTongZhiKaiQi(canShu, leiXing)
  if (!kaiQi) return null
  const jieGuo = await 数据库.query(
    `INSERT INTO "通知" ("发送者ID", "接收者ID", "标题", "内容", "类型", "目标ID", "对象类型", "对象ID", "关联反馈ID")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [
      canShu.fa_song_zhe_id || null,
      canShu.jie_shou_zhe_id,
      canShu.biao_ti,
      canShu.nei_rong,
      leiXing,
      canShu.mu_biao_id || null,
      canShu.dui_xiang_lei_xing || null,
      canShu.dui_xiang_id || null,
      canShu.guan_lian_fan_kui_id || null,
    ],
  )
  const tongZhi = yingSheTongZhi(jieGuo.rows[0])
  const socketIo = io || huoQuIo()
  if (socketIo) {
    socketIo.to(canShu.jie_shou_zhe_id).emit('通知新', tongZhi)
  }
  return tongZhi
}

export async function chuangJianHaoYouShenQingTongZhi(canShu: {
  shen_qing_zhe_id: string
  jie_shou_zhe_id: string
  yan_zheng_xiao_xi?: string
}): Promise<void> {
  const jiChu = huoQuFanYi('tongZhi', 'xinHaoYouShenQingZhengWen')
  const yanZheng = (canShu.yan_zheng_xiao_xi || '').trim()
  const zhengWen = yanZheng ? `${jiChu}（${yanZheng}）` : jiChu
  await chuangJianTongZhi({
    fa_song_zhe_id: canShu.shen_qing_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'xinHaoYouShenQingBiaoTi'),
    nei_rong: zhengWen,
    lei_xing: 'haoYouShenQing',
    mu_biao_id: canShu.shen_qing_zhe_id,
    dui_xiang_lei_xing: 'haoYou',
    dui_xiang_id: canShu.shen_qing_zhe_id,
  })
}

export async function chuangJianHaoYouShenQingJieGuoTongZhi(canShu: {
  shen_qing_zhe_id: string
  jie_shou_zhe_id: string
  jie_guo: 'accepted' | 'rejected'
}): Promise<TongZhiKuoZhan | null> {
  if (canShu.jie_guo === 'accepted') {
    return chuangJianTongZhi({
      fa_song_zhe_id: canShu.jie_shou_zhe_id,
      jie_shou_zhe_id: canShu.shen_qing_zhe_id,
      biao_ti: huoQuFanYi('tongZhi', 'haoYouShenQingTongGuoBiaoTi'),
      nei_rong: huoQuFanYi('tongZhi', 'haoYouShenQingTongGuoZhengWen'),
      lei_xing: 'haoYouShenQingJieGuo',
      mu_biao_id: canShu.jie_shou_zhe_id,
      dui_xiang_lei_xing: 'haoYou',
      dui_xiang_id: canShu.jie_shou_zhe_id,
    })
  }
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.jie_shou_zhe_id,
    jie_shou_zhe_id: canShu.shen_qing_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'haoYouShenQingJuJueBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'haoYouShenQingJuJueZhengWen'),
    lei_xing: 'haoYouShenQingJieGuo',
    mu_biao_id: canShu.jie_shou_zhe_id,
    dui_xiang_lei_xing: 'haoYou',
    dui_xiang_id: canShu.jie_shou_zhe_id,
  })
}

export async function chuangJianFanKuiJieGuoTongZhi(canShu: {
  yong_hu_id: string
  fan_kui_id: string
  zhuang_tai: string
  guan_li_bei_zhu?: string | null
}): Promise<TongZhiKuoZhan | null> {
  const moRenZhengWen =
    canShu.zhuang_tai === 'yiJieJue'
      ? huoQuFanYi('tongZhi', 'fanKuiYiJieJueZhengWen')
      : canShu.zhuang_tai === 'yiJuJue'
        ? huoQuFanYi('tongZhi', 'fanKuiYiJuJueZhengWen')
        : canShu.zhuang_tai === 'chuLiZhong'
          ? huoQuFanYi('tongZhi', 'fanKuiChuLiZhongZhengWen')
          : huoQuFanYi('tongZhi', 'fanKuiHuiFuZhengWen')
  const biaoTi =
    canShu.zhuang_tai === 'yiJieJue'
      ? huoQuFanYi('tongZhi', 'fanKuiYiJieJueBiaoTi')
      : canShu.zhuang_tai === 'yiJuJue'
        ? huoQuFanYi('tongZhi', 'fanKuiYiJuJueBiaoTi')
        : canShu.zhuang_tai === 'chuLiZhong'
          ? huoQuFanYi('tongZhi', 'fanKuiChuLiZhongBiaoTi')
          : huoQuFanYi('tongZhi', 'fanKuiHuiFuBiaoTi')
  const neiRong = (canShu.guan_li_bei_zhu || '').trim() || moRenZhengWen
  return chuangJianTongZhi({
    fa_song_zhe_id: null,
    jie_shou_zhe_id: canShu.yong_hu_id,
    biao_ti: biaoTi,
    nei_rong: neiRong.slice(0, 50) || huoQuFanYi('tongZhi', 'fanKuiHuiFuZhengWen'),
    lei_xing: 'fanKuiJieGuo',
    mu_biao_id: canShu.fan_kui_id,
    dui_xiang_lei_xing: null,
    dui_xiang_id: null,
    guan_lian_fan_kui_id: canShu.fan_kui_id,
  })
}

export async function chuangJianAiXiaoXiTongZhi(canShu: {
  yong_hu_id: string
  jiao_se_id: string
  jiao_se_bian_hao: string
  nei_rong: string
}): Promise<TongZhiKuoZhan | null> {
  const dangQian = await huoQuDangQianAiHuiHua(canShu.yong_hu_id)
  if (dangQian && dangQian === canShu.jiao_se_id) return null
  let ming = huoQuFanYi('tongZhi', 'aiXiaoXiMoRenMing')
  try {
    const jieGuo = await 数据库.query(
      `SELECT "名字", "微信昵称" FROM "角色" WHERE "ID" = $1 LIMIT 1`,
      [canShu.jiao_se_id],
    )
    const hang = jieGuo.rows[0]
    if (hang) {
      const weiXin = hang.微信昵称 ? String(hang.微信昵称).trim() : ''
      const mingZi = hang.名字 ? String(hang.名字).trim() : ''
      ming = weiXin || mingZi || ming
    }
  } catch {
  }
  const neiRong = (canShu.nei_rong || '').trim()
  return chuangJianTongZhi({
    fa_song_zhe_id: null,
    jie_shou_zhe_id: canShu.yong_hu_id,
    biao_ti: huoQuFanYi('tongZhi', 'aiXiaoXiBiaoTi').replace('{ming}', ming),
    nei_rong: neiRong.slice(0, 50) || huoQuFanYi('tongZhi', 'aiXiaoXiFallback'),
    lei_xing: 'aiXiaoXi',
    mu_biao_id: canShu.jiao_se_bian_hao,
    dui_xiang_lei_xing: 'ai',
    dui_xiang_id: canShu.jiao_se_id,
  })
}

export async function qingLiSuoYouWeiDuTongZhi(yong_hu_id: string): Promise<number> {
  const jieGuo = await 数据库.query(
    `UPDATE "通知" SET "已读" = true, "已读时间" = NOW()
     WHERE "接收者ID" = $1 AND "已读" = false`,
    [yong_hu_id],
  )
  return jieGuo.rowCount || 0
}

export async function huoQuTongZhiPianHaoXiang(
  yong_hu_id: string,
): Promise<TongZhiPianHaoXiangJieGuo> {
  const jiaoSeJieGuo = await 数据库.query(
    `SELECT "ID", "名字", "微信昵称", "头像" FROM "角色" WHERE "用户ID" = $1 ORDER BY "创建时间" DESC LIMIT 100`,
    [yong_hu_id],
  )
  const haoYouJieGuo = await 数据库.query(
    `SELECT DISTINCT CASE WHEN a."申请者ID" = $1 THEN a."接收者ID" ELSE a."申请者ID" END AS "好友ID",
       u."用户名", u."昵称", u."头像"
     FROM "好友申请" a JOIN "用户" u ON u."ID" = CASE WHEN a."申请者ID" = $1 THEN a."接收者ID" ELSE a."申请者ID" END
     WHERE a."状态" = 'accepted' AND (a."申请者ID" = $1 OR a."接收者ID" = $1) ORDER BY "好友ID" LIMIT 200`,
    [yong_hu_id],
  )
  const qunJieGuo = await 数据库.query(
    `SELECT g."ID", g."名称", g."头像"
     FROM "群成员" m JOIN "群" g ON g."ID" = m."群ID"
     WHERE m."用户ID" = $1 AND m."成员类型" = '用户' AND m."状态" = '在群' AND g."解散时间" IS NULL
     ORDER BY g."创建时间" DESC LIMIT 100`,
    [yong_hu_id],
  )
  const pianHaoJieGuo = await 数据库.query(
    `SELECT * FROM "通知偏好" WHERE "用户ID" = $1`,
    [yong_hu_id],
  )
  const ai = jiaoSeJieGuo.rows.map((r) => ({
    id: String(r.ID),
    ming_cheng: String(r.微信昵称 || r.名字 || ''),
    tou_xiang: r.头像 ? String(r.头像) : null,
  }))
  const hao_you = haoYouJieGuo.rows.map((r) => ({
    id: String(r['好友ID']),
    ming_cheng: String(r['昵称'] || r['用户名'] || ''),
    tou_xiang: r['头像'] ? String(r['头像']) : null,
  }))
  const qun = qunJieGuo.rows.map((r) => ({
    id: String(r.ID),
    ming_cheng: String(r['名称'] || ''),
    tou_xiang: r['头像'] ? String(r['头像']) : null,
  }))
  const pian_hao = pianHaoJieGuo.rows
    .filter((r) => TongZhiDuiXiangLeiXingJiHe.has(String(r.对象类型)) && TongZhiPianHaoZhuangTaiJiHe.has(String(r.状态)))
    .map((r) => ({
      dui_xiang_lei_xing: String(r.对象类型) as TongZhiDuiXiangLeiXing,
      dui_xiang_id: String(r.对象ID),
      zhuang_tai: String(r.状态) as TongZhiPianHaoZhuangTai,
    }))
  return { dui_xiang: { ai, hao_you, qun }, pian_hao }
}

export async function sheZhiTongZhiPianHao(
  yong_hu_id: string,
  dui_xiang_lei_xing: string,
  dui_xiang_id: string,
  zhuang_tai: string,
): Promise<SheZhiTongZhiPianHaoJieGuo> {
  if (
    !TongZhiDuiXiangLeiXingJiHe.has(dui_xiang_lei_xing) ||
    !TongZhiPianHaoZhuangTaiJiHe.has(zhuang_tai) ||
    !dui_xiang_id
  ) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('tongYong', 'canShuBuHeFa') }
  }
  if (dui_xiang_lei_xing === 'ai') {
    const jieGuo = await 数据库.query(
      `SELECT 1 FROM "角色" WHERE "ID" = $1 AND "用户ID" = $2 LIMIT 1`,
      [dui_xiang_id, yong_hu_id],
    )
    if (jieGuo.rows.length === 0) {
      return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
    }
  } else if (dui_xiang_lei_xing === 'qun') {
    const jieGuo = await 数据库.query(
      `SELECT 1 FROM "群成员" WHERE "群ID" = $1 AND "用户ID" = $2 AND "成员类型" = '用户' AND "状态" = '在群' LIMIT 1`,
      [dui_xiang_id, yong_hu_id],
    )
    if (jieGuo.rows.length === 0) {
      return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
    }
  } else {
    const jieGuo = await 数据库.query(
      `SELECT 1 FROM "好友申请" WHERE "状态" = 'accepted' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1)) LIMIT 1`,
      [yong_hu_id, dui_xiang_id],
    )
    if (jieGuo.rows.length === 0) {
      return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
    }
  }
  await 数据库.query(
    `INSERT INTO "通知偏好" ("用户ID", "对象类型", "对象ID", "状态", "更新时间")
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT ("用户ID", "对象类型", "对象ID") DO UPDATE SET "状态" = EXCLUDED."状态", "更新时间" = NOW()`,
    [yong_hu_id, dui_xiang_lei_xing, dui_xiang_id, zhuang_tai],
  )
  return { cheng_gong: true }
}

export async function chuangJianQunYaoQingTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
  yao_qing_ren_ming: string
}): Promise<TongZhiKuoZhan | null> {
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunYaoQingTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'qunYaoQingTongZhiZhengWen')
      .replace('{yaoQingRen}', canShu.yao_qing_ren_ming)
      .replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunYaoQing',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunRuQunTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
  yao_qing_ren_ming: string
}): Promise<TongZhiKuoZhan | null> {
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunRuQunTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'qunRuQunTongZhiZhengWen')
      .replace('{yaoQingRen}', canShu.yao_qing_ren_ming)
      .replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunRuQunTongZhi',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunBeiYiChuTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
}): Promise<TongZhiKuoZhan | null> {
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'beiYiChuTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'beiYiChuTongZhiZhengWen').replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunBeiYiChu',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunJieSanTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
}): Promise<TongZhiKuoZhan | null> {
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunYiJieSanTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'qunYiJieSanTongZhiZhengWen').replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunJieSan',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunZhuanRangTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
}): Promise<TongZhiKuoZhan | null> {
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'chengWeiQunZhuTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'chengWeiQunZhuTongZhiZhengWen').replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunZhuanRang',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunTuiQunTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
  tui_qun_zhe_ming: string
}): Promise<TongZhiKuoZhan | null> {
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunTuiQunTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'qunTuiQunTongZhiZhengWen')
      .replace('{ming}', canShu.tui_qun_zhe_ming)
      .replace('{qunMing}', canShu.qun_ming),
    lei_xing: 'qunTuiQun',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunShenQingTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
  shen_qing_zhe_ming: string
  jiao_se_ming?: string
}): Promise<TongZhiKuoZhan | null> {
  if (canShu.jiao_se_ming) {
    return chuangJianTongZhi({
      fa_song_zhe_id: canShu.fa_song_zhe_id,
      jie_shou_zhe_id: canShu.jie_shou_zhe_id,
      biao_ti: huoQuFanYi('tongZhi', 'qunShenQingTongZhiBiaoTi'),
      nei_rong: huoQuFanYi('tongZhi', 'qunShenQingAiTongZhiZhengWen')
        .replace('{yaoQingRen}', canShu.shen_qing_zhe_ming)
        .replace('{jiaoSeMing}', canShu.jiao_se_ming)
        .replace('{ming}', canShu.qun_ming),
      lei_xing: 'qunShenQing',
      mu_biao_id: canShu.qun_id,
      dui_xiang_lei_xing: 'qun',
      dui_xiang_id: canShu.qun_id,
    })
  }
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunShenQingTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'qunShenQingTongZhiZhengWen')
      .replace('{shenQingRen}', canShu.shen_qing_zhe_ming)
      .replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunShenQing',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunShenQingJieGuoTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
  jie_guo: 'accepted' | 'rejected'
}): Promise<TongZhiKuoZhan | null> {
  if (canShu.jie_guo === 'accepted') {
    return chuangJianTongZhi({
      fa_song_zhe_id: canShu.fa_song_zhe_id,
      jie_shou_zhe_id: canShu.jie_shou_zhe_id,
      biao_ti: huoQuFanYi('tongZhi', 'qunShenQingJieGuoTongGuoBiaoTi'),
      nei_rong: huoQuFanYi('tongZhi', 'qunShenQingJieGuoTongGuoZhengWen').replace('{ming}', canShu.qun_ming),
      lei_xing: 'qunShenQingJieGuo',
      mu_biao_id: canShu.qun_id,
      dui_xiang_lei_xing: 'qun',
      dui_xiang_id: canShu.qun_id,
    })
  }
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunShenQingJieGuoJuJueBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'qunShenQingJieGuoJuJueZhengWen').replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunShenQingJieGuo',
    mu_biao_id: null,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunGongGaoTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
  zhai_yao: string
}): Promise<TongZhiKuoZhan | null> {
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunGongGaoTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'qunGongGaoTongZhiZhengWen')
      .replace('{ming}', canShu.qun_ming)
      .replace('{zhaiYao}', canShu.zhai_yao),
    lei_xing: 'qunGongGao',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunTiJiTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
  fa_song_zhe_ming: string
  quan_ti: boolean
}): Promise<TongZhiKuoZhan | null> {
  if (canShu.quan_ti) {
    return chuangJianTongZhi({
      fa_song_zhe_id: canShu.fa_song_zhe_id,
      jie_shou_zhe_id: canShu.jie_shou_zhe_id,
      biao_ti: huoQuFanYi('tongZhi', 'qunTiJiTongZhiBiaoTi'),
      nei_rong: huoQuFanYi('tongZhi', 'qunTiJiQuanTiZhengWen')
        .replace('{faSongZhe}', canShu.fa_song_zhe_ming)
        .replace('{ming}', canShu.qun_ming),
      lei_xing: 'qunTiJi',
      mu_biao_id: canShu.qun_id,
      dui_xiang_lei_xing: 'qun',
      dui_xiang_id: canShu.qun_id,
    })
  }
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunTiJiTongZhiBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'qunTiJiTongZhiZhengWen')
      .replace('{faSongZhe}', canShu.fa_song_zhe_ming)
      .replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunTiJi',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function chuangJianQunXiaoXiTongZhi(canShu: {
  fa_song_zhe_id: string
  jie_shou_zhe_id: string
  qun_id: string
  qun_ming: string
  fa_song_zhe_ming: string
  nei_rong: string
}): Promise<TongZhiKuoZhan | null> {
  const neiRong = (canShu.nei_rong || '').trim()
  return chuangJianTongZhi({
    fa_song_zhe_id: canShu.fa_song_zhe_id,
    jie_shou_zhe_id: canShu.jie_shou_zhe_id,
    biao_ti: huoQuFanYi('tongZhi', 'qunXiaoXiTongZhiBiaoTi'),
    nei_rong: neiRong.slice(0, 50) || huoQuFanYi('tongZhi', 'qunXiaoXiTongZhiZhengWen').replace('{faSongZhe}', canShu.fa_song_zhe_ming).replace('{ming}', canShu.qun_ming),
    lei_xing: 'qunXiaoXi',
    mu_biao_id: canShu.qun_id,
    dui_xiang_lei_xing: 'qun',
    dui_xiang_id: canShu.qun_id,
  })
}

export async function guanLiYuanFaSongTongZhi(
  canShu: GuanLiYuanFaSongTongZhiCanShu,
): Promise<GuanLiYuanFaSongTongZhiJieGuo> {
  if (canShu.biao_ti.length > 100) {
    return {
      cheng_gong: false,
      zhuang_tai_ma: 400,
      ti_shi: huoQuFanYi('tongZhi', 'biaoTiGuoChang'),
    }
  }
  if (canShu.nei_rong.length > 2000) {
    return {
      cheng_gong: false,
      zhuang_tai_ma: 400,
      ti_shi: huoQuFanYi('tongZhi', 'zhengWenGuoChang'),
    }
  }

  let jieShouZheIds: string[] = []
  if (canShu.mu_biao === '全员') {
    const suoYouYongHu = await 数据库.query(`SELECT "ID" FROM "用户" LIMIT 5000`)
    jieShouZheIds = suoYouYongHu.rows.map((hang) => String(hang.ID))
  } else if (canShu.mu_biao === '指定') {
    jieShouZheIds = (canShu.jie_shou_zhe_ids || []).filter(
      (id) => typeof id === 'string' && id.length > 0,
    )
  } else {
    return {
      cheng_gong: false,
      zhuang_tai_ma: 400,
      ti_shi: huoQuFanYi('tongZhi', 'muBiaoBuHeFa'),
    }
  }

  if (jieShouZheIds.length === 0) {
    return {
      cheng_gong: false,
      zhuang_tai_ma: 400,
      ti_shi: huoQuFanYi('tongZhi', 'meiYouJieShouZhe'),
    }
  }

  const io = canShu.io || huoQuIo()
  let faSongShu = 0
  for (const jieShouZheId of jieShouZheIds) {
    try {
      await chuangJianTongZhi(
        {
          fa_song_zhe_id: canShu.guan_li_yuan_id,
          jie_shou_zhe_id: jieShouZheId,
          biao_ti: canShu.biao_ti,
          nei_rong: canShu.nei_rong,
        },
        io,
      )
      faSongShu++
    } catch (cuoWu) {
      const pgCuoWu = cuoWu as { code?: string }
      if (pgCuoWu.code !== '23503') {
        throw cuoWu
      }
    }
  }

  await jiLuShenJiRiZhi({
    yong_hu_id: canShu.guan_li_yuan_id,
    ip: canShu.ip,
    shi_jian_lei_xing: huoQuFanYi('shenJi', 'faSongTongZhi'),
    xiang_qing: {
      mu_biao: canShu.mu_biao,
      jie_shou_ren_shu: faSongShu,
      biao_ti: canShu.biao_ti,
    },
    lei_xing: '管理',
  })

  return {
    cheng_gong: true,
    fa_song_shu: faSongShu,
  }
}
