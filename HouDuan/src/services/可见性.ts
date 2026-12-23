import { 数据库 } from '../数据库'

export const KeJianXingLieBiao = [
  'gong_kai',
  'jin_hao_you',
  'jin_bu_fen_ren',
  'bu_ke_jian',
  'jin_zi_ji',
] as const

export type KeJianXing = (typeof KeJianXingLieBiao)[number]

export function shiHeFaKeJianXing(zhi: unknown): zhi is KeJianXing {
  return typeof zhi === 'string' && (KeJianXingLieBiao as readonly string[]).includes(zhi)
}

interface KeJianShangXiaWen {
  chaKanZheId: string | null
  yongYouZheId: string
  shiHaoYou: boolean
  白名单: string[]
}

export function 是否公开账号(biaoZhi: unknown): boolean {
  return biaoZhi !== false
}

export const JiaHaoYouFangShiLieBiao = [
  'wu_xu_yan_zheng',
  'yan_zheng_xiao_xi',
  'wen_ti_yan_zheng',
] as const

export type JiaHaoYouFangShi = (typeof JiaHaoYouFangShiLieBiao)[number]

export const MoRenJiaHaoYouFangShi: JiaHaoYouFangShi = 'yan_zheng_xiao_xi'

export function shiHeFaJiaHaoYouFangShi(zhi: unknown): zhi is JiaHaoYouFangShi {
  return typeof zhi === 'string' && (JiaHaoYouFangShiLieBiao as readonly string[]).includes(zhi)
}

export function 是否可被搜索(biaoZhi: unknown): boolean {
  return biaoZhi !== false
}

export interface SheJiaoYinSi {
  keBeiSouSuo: boolean
  jiaHaoYouFangShi: JiaHaoYouFangShi
  yanZhengWenTi: string
  yanZhengDaAn: string
}

export async function duQuSheJiaoYinSi(用户ID: string): Promise<SheJiaoYinSi> {
  const jieGuo = await 数据库.query(
    `SELECT "可被搜索", "加好友方式", "验证问题", "验证答案" FROM "社交隐私设置" WHERE "用户ID" = $1 LIMIT 1`,
    [用户ID],
  )
  const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
  if (!hang) {
    return {
      keBeiSouSuo: true,
      jiaHaoYouFangShi: MoRenJiaHaoYouFangShi,
      yanZhengWenTi: '',
      yanZhengDaAn: '',
    }
  }
  return {
    keBeiSouSuo: 是否可被搜索(hang['可被搜索']),
    jiaHaoYouFangShi: shiHeFaJiaHaoYouFangShi(hang['加好友方式'])
      ? hang['加好友方式']
      : MoRenJiaHaoYouFangShi,
    yanZhengWenTi: typeof hang['验证问题'] === 'string' ? hang['验证问题'] : '',
    yanZhengDaAn: typeof hang['验证答案'] === 'string' ? hang['验证答案'] : '',
  }
}

export async function shiYiFangLaHei(laHeiZheId: string, beiLaHeiZheId: string): Promise<boolean> {
  if (!laHeiZheId || !beiLaHeiZheId) return false
  const jieGuo = await 数据库.query(
    `SELECT 1 FROM "黑名单" WHERE "用户ID" = $1 AND "被拉黑者ID" = $2 LIMIT 1`,
    [laHeiZheId, beiLaHeiZheId],
  )
  return jieGuo.rows.length > 0
}

export async function cunZaiLaHeiGuanXi(a: string, b: string): Promise<boolean> {
  if (!a || !b || a === b) return false
  const jieGuo = await 数据库.query(
    `SELECT 1 FROM "黑名单" WHERE ("用户ID" = $1 AND "被拉黑者ID" = $2) OR ("用户ID" = $2 AND "被拉黑者ID" = $1) LIMIT 1`,
    [a, b],
  )
  return jieGuo.rows.length > 0
}

export function panDuanKeJian(keJianXing: KeJianXing, wen: KeJianShangXiaWen): boolean {
  const shiBenRen = wen.chaKanZheId !== null && wen.chaKanZheId === wen.yongYouZheId
  if (shiBenRen) {
    return keJianXing !== 'bu_ke_jian'
  }
  switch (keJianXing) {
    case 'gong_kai':
      return true
    case 'jin_hao_you':
      return wen.shiHaoYou
    case 'jin_bu_fen_ren':
      return wen.chaKanZheId !== null && wen.白名单.includes(wen.chaKanZheId)
    case 'bu_ke_jian':
    case 'jin_zi_ji':
    default:
      return false
  }
}

export async function chaXunShiHaoYou(a: string, b: string): Promise<boolean> {
  if (!a || !b || a === b) return false
  const jieGuo = await 数据库.query(
    `SELECT 1 FROM "好友申请" WHERE "状态" = 'accepted' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1)) LIMIT 1`,
    [a, b],
  )
  return jieGuo.rows.length > 0
}

interface QianMingKeJianXinXi {
  qianMing: string | null
  keJianXing: KeJianXing
  白名单: string[]
}

export async function duQuQianMingKeJianXinXi(用户ID: string): Promise<QianMingKeJianXinXi | null> {
  const jieGuo = await 数据库.query(
    `SELECT "签名", "签名可见性", "签名白名单" FROM "用户" WHERE "ID" = $1 LIMIT 1`,
    [用户ID],
  )
  if (!jieGuo.rows.length) return null
  const hang = jieGuo.rows[0] as Record<string, unknown>
  const keJianXingRaw = hang['签名可见性']
  const 白名单Raw = hang['签名白名单']
  return {
    qianMing: hang['签名'] ? String(hang['签名']) : null,
    keJianXing: shiHeFaKeJianXing(keJianXingRaw) ? keJianXingRaw : 'gong_kai',
    白名单: Array.isArray(白名单Raw) ? 白名单Raw.map((x) => String(x)) : [],
  }
}
