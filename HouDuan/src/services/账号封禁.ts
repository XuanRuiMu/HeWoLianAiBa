import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { 用户缓存键前缀 } from '../config/用户缓存键'
import { debug日志 } from '../utils/debug日志'
import { huoQuFanYi, huoQuFanYiMiaoShu } from '../config/translations'
import { chuangJianTongZhi } from './通知'
import { jiLuShenJiRiZhi } from './审计日志'

export type FengJinJiBie = 'zheng_chang' | 'feng_jin_1_fen' | 'feng_jin_1_tian' | 'yong_feng'

export type ShenSuZhuangTai = 'wu' | 'shen_su_zhong' | 'yi_jie_chu' | 'bo_hui'

export interface ZhangHaoFengJinZhuangTai {
  beiFengJin: boolean
  jiBie: FengJinJiBie
  weiGuiCiShu: number
  jieFengShiJian: Date | null
  yuanYin: string
  shenSuZhuangTai: ShenSuZhuangTai
}

const ZhangHaoWeiGuiQianZhui = 用户缓存键前缀.账号违规
const ZuiChangFengJinHaoMiao = 30 * 24 * 60 * 60 * 1000
const WeiGuiJiShuYouXiaoHaoMiao = 30 * 24 * 60 * 60 * 1000
const FenZhongHaoMiao = 60 * 1000
const TianHaoMiao = 24 * 60 * 60 * 1000

const KongZhuangTai: ZhangHaoFengJinZhuangTai = {
  beiFengJin: false,
  jiBie: 'zheng_chang',
  weiGuiCiShu: 0,
  jieFengShiJian: null,
  yuanYin: '',
  shenSuZhuangTai: 'wu',
}

function shiHeFaJiBie(zhi: unknown): zhi is FengJinJiBie {
  return zhi === 'zheng_chang' || zhi === 'feng_jin_1_fen' || zhi === 'feng_jin_1_tian' || zhi === 'yong_feng'
}

function shiHeFaShenSu(zhi: unknown): zhi is ShenSuZhuangTai {
  return zhi === 'wu' || zhi === 'shen_su_zhong' || zhi === 'yi_jie_chu' || zhi === 'bo_hui'
}

export function jiSuanZhangHaoFengJinShiChang(ciShu: number): number | undefined {
  if (ciShu === 1) return 60 * 1000
  if (ciShu === 2) return 24 * 60 * 60 * 1000
  if (ciShu === 3) return 7 * 24 * 60 * 60 * 1000
  if (ciShu >= 4) return ZuiChangFengJinHaoMiao
  return undefined
}

function fengJinShiChangChenShu(ciShu: number, jiBie: FengJinJiBie): string {
  const haoMiao = jiSuanZhangHaoFengJinShiChang(ciShu)
  if (jiBie === 'zheng_chang' || haoMiao === undefined) return huoQuFanYi('fengJinJiBie', jiBie)
  const tianShu = haoMiao / TianHaoMiao
  if (Number.isInteger(tianShu)) {
    return huoQuFanYiMiaoShu('fengJinJiBie', 'fengJinShiChangTian', { shiChang: tianShu })
  }
  return huoQuFanYiMiaoShu('fengJinJiBie', 'fengJinShiChangFenZhong', {
    shiChang: haoMiao / FenZhongHaoMiao,
  })
}

export function fengJinTongZhiZhengWen(
  ciShu: number,
  jiBie: FengJinJiBie,
  jieFengShiJian: Date | null,
): string {
  const jieFengZhui = jieFengShiJian
    ? huoQuFanYiMiaoShu('tongZhi', 'jieFengShiJianZhui', {
        shiJian: jieFengShiJian.toLocaleString('zh-CN'),
      })
    : ''
  return huoQuFanYiMiaoShu('tongZhi', 'zhangHaoShouXianZhengWen', {
    ciShu,
    jiBie: fengJinShiChangChenShu(ciShu, jiBie),
    jieFengZhui,
  })
}

export async function chaXunZhangHaoFengJin(用户ID: string): Promise<ZhangHaoFengJinZhuangTai> {
  if (!用户ID) return KongZhuangTai
  let hang: Record<string, unknown> | null = null
  try {
    const jieGuo = await 数据库.query(
      `SELECT "违规次数", "级别", "解封时间", "最后原因", "申诉状态" FROM "账号封禁" WHERE "用户ID" = $1 LIMIT 1`,
      [用户ID],
    )
    hang = (jieGuo.rows[0] as Record<string, unknown> | undefined) || null
  } catch (cuoWu) {
    debug日志.error('账号封禁', '查询封禁行失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return KongZhuangTai
  }
  const ciShu = Number(hang?.['违规次数'] || 0)
  const jiBieRaw = hang?.['级别']
  const jiBie: FengJinJiBie = shiHeFaJiBie(jiBieRaw) ? jiBieRaw : 'zheng_chang'
  const shenSuRaw = hang?.['申诉状态']
  const shenSu: ShenSuZhuangTai = shiHeFaShenSu(shenSuRaw) ? shenSuRaw : 'wu'
  const yuanYin = hang?.['最后原因'] ? String(hang['最后原因']) : ''

  const jieFengShiJian = hang?.['解封时间'] ? new Date(String(hang['解封时间'])) : null
  if (jieFengShiJian && jieFengShiJian.getTime() > Date.now()) {
    return { beiFengJin: true, jiBie, weiGuiCiShu: ciShu, jieFengShiJian, yuanYin, shenSuZhuangTai: shenSu }
  }
  return { beiFengJin: false, jiBie: 'zheng_chang', weiGuiCiShu: ciShu, jieFengShiJian: null, yuanYin, shenSuZhuangTai: shenSu }
}

export interface WeiGuiJiLuJieGuo {
  ciShu: number
  jiBie: FengJinJiBie
  jieFengShiJian: Date | null
}

export async function jiLuZhangHaoWeiGui(canShu: {
  用户ID: string
  ip: string
  yuanYin: string
  leiXing: string
}): Promise<WeiGuiJiLuJieGuo> {
  const { 用户ID, ip, yuanYin, leiXing } = canShu
  const keHuDuan = await 数据库.connect()
  let ciShu = 1
  let jiBie: FengJinJiBie = 'feng_jin_1_fen'
  let jieFengShiJian: Date | null = new Date(Date.now() + 60 * 1000)
  try {
    await keHuDuan.query('BEGIN')
    const suoHang = await keHuDuan.query(
      `SELECT "违规次数" FROM "账号封禁" WHERE "用户ID" = $1 FOR UPDATE`,
      [用户ID],
    )
    const shangCi = suoHang.rows.length > 0 ? Number(suoHang.rows[0].违规次数 || 0) : 0
    ciShu = shangCi + 1
    const shiChang = jiSuanZhangHaoFengJinShiChang(ciShu)
    jiBie = ciShu === 1 ? 'feng_jin_1_fen' : ciShu === 2 ? 'feng_jin_1_tian' : 'yong_feng'
    jieFengShiJian = shiChang === undefined ? null : new Date(Date.now() + shiChang)
    if (suoHang.rows.length > 0) {
      await keHuDuan.query(
        `UPDATE "账号封禁" SET "违规次数" = "违规次数" + 1, "级别" = $2, "解封时间" = $3, "最后原因" = $4, "申诉状态" = 'wu', "更新时间" = NOW()
         WHERE "用户ID" = $1`,
        [用户ID, jiBie, jieFengShiJian, `${leiXing}：${yuanYin}`.slice(0, 500)],
      )
    } else {
      await keHuDuan.query(
        `INSERT INTO "账号封禁" ("用户ID", "违规次数", "级别", "解封时间", "最后原因", "申诉状态", "更新时间")
         VALUES ($1, $2, $3, $4, $5, 'wu', NOW())
         ON CONFLICT DO NOTHING`,
        [用户ID, ciShu, jiBie, jieFengShiJian, `${leiXing}：${yuanYin}`.slice(0, 500)],
      )
    }
    await keHuDuan.query('COMMIT')
  } catch (cuoWu) {
    await keHuDuan.query('ROLLBACK').catch(() => undefined)
    debug日志.error('账号封禁', 'DB行锁定级失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    throw cuoWu
  } finally {
    keHuDuan.release()
  }
  try {
    await redis.set(`${ZhangHaoWeiGuiQianZhui}${用户ID}`, String(ciShu), 'PX', WeiGuiJiShuYouXiaoHaoMiao)
  } catch {
    /* 缓存回写失败不阻断封禁 */
  }
  try {
    const { cheXiaoYongHuMeiTiQianMing } = await import('./媒体存储')
    await cheXiaoYongHuMeiTiQianMing(用户ID)
  } catch {
    return { ciShu, jiBie, jieFengShiJian }
  }
  try {
    await chuangJianTongZhi({
      jie_shou_zhe_id: 用户ID,
      biao_ti: huoQuFanYi('tongZhi', 'zhangHaoShouXianBiaoTi'),
      nei_rong: fengJinTongZhiZhengWen(ciShu, jiBie, jieFengShiJian),
    })
  } catch {
    /* 通知失败不阻断封禁 */
  }
  try {
    await jiLuShenJiRiZhi({
      yong_hu_id: 用户ID,
      ip,
      shi_jian_lei_xing: huoQuFanYi('shenJi', 'zhangHaoWeiGui'),
      xiang_qing: { ci_shu: ciShu, ji_bie: jiBie, lei_xing: leiXing, yuan_yin: yuanYin.slice(0, 200) },
      lei_xing: '安全',
    })
  } catch {
    /* 审计失败不阻断封禁 */
  }
  return { ciShu, jiBie, jieFengShiJian }
}

export async function cheHuiWeiGuiXiaoXi(
  biaoLeiXing: 'liaoTian' | 'haoYou',
  xiaoXiId: string,
): Promise<boolean> {
  try {
    if (biaoLeiXing === 'liaoTian') {
      const gengXin = await 数据库.query(
        `UPDATE "消息" SET "已撤回" = true, "撤回时间" = NOW(), "原始内容" = "内容" WHERE "ID" = $1 AND "已撤回" = false`,
        [xiaoXiId],
      )
      return (gengXin.rowCount || 0) > 0
    }
    const gengXin = await 数据库.query(`UPDATE "好友消息" SET "撤回" = TRUE WHERE "ID" = $1 AND "撤回" = FALSE`, [xiaoXiId])
    return (gengXin.rowCount || 0) > 0
  } catch (cuoWu) {
    debug日志.error('账号封禁', '撤回违规消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return false
  }
}

export async function tiJiaoShenSu(用户ID: string, liYou: string): Promise<{ cheng_gong: boolean; ti_shi?: string }> {
  const zhuangTai = await chaXunZhangHaoFengJin(用户ID)
  if (!zhuangTai.beiFengJin) return { cheng_gong: false }
  const qingLi = liYou.trim().slice(0, 500)
  if (!qingLi) return { cheng_gong: false }
  await 数据库.query(
    `UPDATE "账号封禁" SET "申诉状态" = 'shen_su_zhong', "申诉理由" = $1, "更新时间" = NOW() WHERE "用户ID" = $2`,
    [qingLi, 用户ID],
  )
  return { cheng_gong: true }
}

export async function shenHeShenSu(
  guanLiYuanId: string,
  muBiaoId: string,
  tongGuo: boolean,
  ip: string,
): Promise<void> {
  if (tongGuo) {
    await 数据库.query(`DELETE FROM "账号封禁" WHERE "用户ID" = $1`, [muBiaoId])
    try {
      await redis.del(`${ZhangHaoWeiGuiQianZhui}${muBiaoId}`)
    } catch {
      /* 缓存清理失败不阻断 */
    }
    await chuangJianTongZhi({
      jie_shou_zhe_id: muBiaoId,
      biao_ti: huoQuFanYi('tongZhi', 'shenSuJieGuoBiaoTi'),
      nei_rong: huoQuFanYi('tongZhi', 'shenSuTongGuoZhengWen'),
    }).catch(() => {})
  } else {
    await 数据库.query(
      `UPDATE "账号封禁" SET "申诉状态" = 'bo_hui', "更新时间" = NOW() WHERE "用户ID" = $1`,
      [muBiaoId],
    )
    await chuangJianTongZhi({
      jie_shou_zhe_id: muBiaoId,
      biao_ti: huoQuFanYi('tongZhi', 'shenSuJieGuoBiaoTi'),
      nei_rong: huoQuFanYi('tongZhi', 'shenSuBoHuiZhengWen'),
    }).catch(() => {})
  }
  await jiLuShenJiRiZhi({
    yong_hu_id: guanLiYuanId,
    ip,
    shi_jian_lei_xing: huoQuFanYi('shenJi', 'shenHeShenSu'),
    xiang_qing: { mu_biao: muBiaoId, tong_guo: tongGuo },
    lei_xing: '管理',
  }).catch(() => {})
}

export async function jieChuZhangHaoFengJin(
  guanLiYuanId: string,
  muBiaoId: string,
  ip: string,
): Promise<void> {
  await 数据库.query(
    `UPDATE "账号封禁" SET "级别" = 'zheng_chang', "解封时间" = NULL, "申诉状态" = 'yi_jie_chu', "更新时间" = NOW() WHERE "用户ID" = $1`,
    [muBiaoId],
  )
  const { cheXiaoYongHuMeiTiQianMing } = await import('./媒体存储')
  await cheXiaoYongHuMeiTiQianMing(muBiaoId).catch(() => undefined)
  await chuangJianTongZhi({
    jie_shou_zhe_id: muBiaoId,
    biao_ti: huoQuFanYi('tongZhi', 'zhangHaoHuiFuBiaoTi'),
    nei_rong: huoQuFanYi('tongZhi', 'zhangHaoHuiFuZhengWen'),
  }).catch(() => {})
  await jiLuShenJiRiZhi({
    yong_hu_id: guanLiYuanId,
    ip,
    shi_jian_lei_xing: huoQuFanYi('shenJi', 'jieChuFengJin'),
    xiang_qing: { mu_biao: muBiaoId },
    lei_xing: '管理',
  }).catch(() => {})
}

export async function lieChuFengJinShenSu(): Promise<
  Array<{ yong_hu_id: string; wei_gui_ci_shu: number; ji_bie: string; jie_feng_shi_jian: string | null; shen_su_zhuang_tai: string; yuan_yin: string }>
> {
  const jieGuo = await 数据库.query(
    `SELECT "用户ID", "违规次数", "级别", "解封时间", "申诉状态", "最后原因" FROM "账号封禁" ORDER BY "更新时间" DESC LIMIT 200`,
  )
  return jieGuo.rows.map((r) => ({
    yong_hu_id: String(r['用户ID']),
    wei_gui_ci_shu: Number(r['违规次数'] || 0),
    ji_bie: String(r['级别'] || ''),
    jie_feng_shi_jian: r['解封时间'] ? String(r['解封时间']) : null,
    shen_su_zhuang_tai: String(r['申诉状态'] || 'wu'),
    yuan_yin: String(r['最后原因'] || ''),
  }))
}
