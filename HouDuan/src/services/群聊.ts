import { randomInt } from 'node:crypto'
import type { Readable } from 'node:stream'
import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { huoQuIo } from '../socket/io'
import { huoQuFanYi, huoQuFanYiMiaoShu } from '../config/translations'
import { debug日志 } from '../utils/debug日志'
import { yanZhengUUID } from '../utils/验证'
import { 按配置调用, type 对话消息 } from '../utils/通用模型调用'
import { shenHeNeiRongAnQuan } from './安全审核'
import { liuShiBaoCunMeiTi, qianMingTouXiangChuCan, shengChengQianMingURL } from './媒体存储'
import { shenHeHaoYouMeiTi, yanZhengHaoYouMeiTiGuiShu } from './好友媒体'
import { gou块上下文, 好友块头像, qingLi消息块XieRu, 映射块出参, type 块上下文 } from './消息'
import { kuaiShenHeWenBen } from './消息内容块'
import { huoQuCheHuiShiXianHaoMiao } from '../config/消息配置'
import {
  ShenHeFuWuBuKeYongJian,
  YunXuXiaoXiLeiXing,
  shiHaoYouShangChuanLeiBie,
} from '../config/媒体配置'
import { chaXunZhangHaoFengJin, jiLuZhangHaoWeiGui } from './账号封禁'
import { cunZaiLaHeiGuanXi } from './可见性'
import {
  guiYiHuaJiaoSeBiaoShi,
  guiYiHuaYongHuBiaoShi,
  huoQuJiaoSeBianHao,
  shengChengAiBianHao,
  shengChengYongHuBianHao,
} from './公开编号'
import {
  chuangJianQunBeiYiChuTongZhi,
  chuangJianQunGongGaoTongZhi,
  chuangJianQunJieSanTongZhi,
  chuangJianQunShenQingJieGuoTongZhi,
  chuangJianQunShenQingTongZhi,
  chuangJianQunTiJiTongZhi,
  chuangJianQunTuiQunTongZhi,
  chuangJianQunXiaoXiTongZhi,
  chuangJianQunRuQunTongZhi,
  chuangJianQunZhuanRangTongZhi,
} from './通知'

export const QunPeiZhi = {
  qunZongRenShuShangXian: 200,
  meiQunAiShangXian: 5,
  meiQunMeiRiAiDiaoYongShangXian: 100,
  meiAiZhuDongFaYanJianGeHaoMiao: 5 * 60 * 1000,
  meiQunMeiRiZhuDongFaYanShangXian: 20,
  meiQunMeiRiTiJiQuanTiShangXian: 10,
  gongGaoZuiDaZiFu: 500,
  qunMingZuiDaZiFu: 50,
  jianJieZuiDaZiFu: 200,
  qunNiChengZuiDaZiFu: 30,
  yanZhengXiaoXiZuiDaZiFu: 50,
  yanZhengWenTiZuiDaZiFu: 50,
  yanZhengDaAnZuiDaZiFu: 50,
  mianDuiMianKouLingZuiXiaoWeiShu: 4,
  mianDuiMianKouLingZuiDaWeiShu: 6,
  mianDuiMianYouXiaoHaoMiao: 3 * 60 * 1000,
  guanLiYuanCheHuiHaoMiao: 24 * 60 * 60 * 1000,
  jinYanZuiChangHaoMiao: 30 * 24 * 60 * 60 * 1000,
  qunTouXiangZuiDaZiJie: 2 * 1024 * 1024,
} as const

export type QunJiaQunFangShi = 'yunXuRenHe' | 'yanZhengXiaoXi' | 'wenTiYanZheng' | 'buYunXu'
export type QunChengYuanJiaoSe = '群主' | '管理员' | '成员'
export type QunXiaoXiLeiXing = 'wenben' | 'tuPian' | 'yuYin' | 'wenJian' | 'biaoQingBao' | 'xiTong'

export const QunJiaQunFangShiLieBiao: readonly QunJiaQunFangShi[] = [
  'yunXuRenHe',
  'yanZhengXiaoXi',
  'wenTiYanZheng',
  'buYunXu',
]

const QunXiaoXiLeiXingJiHe = new Set<string>(YunXuXiaoXiLeiXing)

function dangQianBeiJingRiQi(): string {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export interface QunQuanXian {
  qun: Record<string, unknown>
  chengYuan: Record<string, unknown>
  shiQunZhu: boolean
  shiGuanLiYuan: boolean
}

export interface QunChengYuanChuCan {
  id: string
  qun_id: string
  cheng_yuan_lei_xing: '用户' | '角色'
  jiao_se: QunChengYuanJiaoSe
  qun_ni_cheng: string
  ni_cheng: string
  tou_xiang: string | null
  jin_yan_zhi: number | null
  jin_yan_zhong: boolean
  shi_wo_de_ai: boolean
  bian_hao: string | null
  yong_hu_id?: string | null
  jiao_se_id?: string | null
  jiao_se_gui_shu_yong_hu_id?: string | null
  jia_ru_fang_shi?: string
  jia_ru_shi_jian?: number | null
  zhi_dong_fa_yan?: boolean
  mbti?: string
  xing_bie?: string
  shi_fou_zha_xing?: boolean
  dui_ju_mo_shi?: string
}

export interface QunXiaoXiChuCan {
  id: string
  xu_hao: number
  qun_id: string
  fa_song_zhe_lei_xing: 'yonghu' | 'jiaose' | 'xitong'
  fa_song_zhe_id: string
  fa_song_zhe_bian_hao: string | null
  fa_song_zhe_ming: string
  fa_song_zhe_tou_xiang: string | null
  fa_song_zhe_jiao_se: string
  qun_ni_cheng: string
  nei_rong: string
  lei_xing: string
  nei_rong_kuai: unknown[]
  bei_yong_xiao_xi_id: string | null
  mei_ti_id: string | null
  mei_ti_url: string | null
  mei_ti_lei_bie: string | null
  mei_ti_yuan_shi_wen_jian_ming: string | null
  mei_ti_da_xiao_zi_jie: number | null
  mei_ti_shi_chang_hao_miao: number | null
  mei_ti_kuan: number | null
  mei_ti_gao: number | null
  yi_che_hui: boolean
  che_hui_zhe_id: string | null
  che_hui_zhe_lei_xing: 'benren' | 'guanliyuan' | 'qita' | ''
  ti_ji_yong_hu_ids: string[]
  ti_ji_jiao_se_ids: string[]
  ti_ji_quan_ti: boolean
  shi_jian_chuo: number
  shi_xi_tong: boolean
}

export interface QunGongGaoChuCan {
  id: string
  qun_id: string
  fa_bu_zhe_id: string
  fa_bu_zhe_ming: string
  nei_rong: string
  zhi_ding: boolean
  xu_yao_que_ren: boolean
  fa_song_gei_xin_cheng_yuan: boolean
  que_ren_shu: number
  wo_yi_que_ren: boolean
  chuang_jian_shi_jian: number
  geng_xin_shi_jian: number
}

export interface AiRenSheZhaiYao {
  lei_xing: 'ai'
  bian_hao: string
  wei_xin_ming: string
  tou_xiang: string | null
  qian_ming: string | null
  qian_ming_gong_kai: boolean
  shi_zi_ji: boolean
}

export interface QunShenQingChuCan {
  id: string
  qun_id: string
  shen_qing_zhe_id: string
  shen_qing_zhe_ming: string
  tou_xiang: string | null
  shen_qing_lei_xing: '用户' | '角色'
  jiao_se_id: string | null
  jiao_se_ming: string
  yao_qing_ren_id: string | null
  yan_zheng_xiao_xi: string
  chuang_jian_shi_jian: number
  ai_ren_she: AiRenSheZhaiYao | null
}

export interface QunLieBiaoXiang {
  id: string
  qun_hao: string
  ming_cheng: string
  tou_xiang: string | null
  tou_xiang_qian_si: string[]
  cheng_yuan_shu: number
  ai_shu: number
  wo_jiao_se: QunChengYuanJiaoSe
  wo_qun_ni_cheng: string
  zhi_ding: boolean
  mian_da_rao: boolean
  tong_zhi_san_tai: 'genSui' | 'qiangZhiKai' | 'qiangZhiGuan'
  wei_du_shu: number
  ti_ji_shu: number
  zui_hou_xiao_xi: {
    zhai_yao: string
    fa_song_zhe_ming: string
    lei_xing: string
    shi_jian_chuo: number
    shi_xi_tong: boolean
    yi_che_hui: boolean
  } | null
  zui_hou_shi_jian: number
}

function shiQunJiaQunFangShi(zhi: unknown): zhi is QunJiaQunFangShi {
  return typeof zhi === 'string' && (QunJiaQunFangShiLieBiao as readonly string[]).includes(zhi)
}

function quZiFuChuan(qingQiuTi: Record<string, unknown>, ...jians: string[]): string {
  for (const jian of jians) {
    if (typeof qingQiuTi[jian] === 'string') return qingQiuTi[jian] as string
  }
  return ''
}

function quBuErZhi(qingQiuTi: Record<string, unknown>, ...jians: string[]): boolean {
  for (const jian of jians) {
    const zhi = qingQiuTi[jian]
    if (typeof zhi === 'boolean') return zhi
    if (zhi === 'true') return true
    if (zhi === 'false') return false
  }
  return false
}

function quZiFuChuanShuZu(qingQiuTi: Record<string, unknown>, ...jians: string[]): string[] {
  for (const jian of jians) {
    const zhi = qingQiuTi[jian]
    if (Array.isArray(zhi)) {
      return Array.from(
        new Set(
          zhi
            .filter((xiang): xiang is string => typeof xiang === 'string')
            .map((xiang) => xiang.trim())
            .filter(Boolean),
        ),
      )
    }
  }
  return []
}

function shiJianChuo(zhi: unknown): number {
  if (!zhi) return 0
  const shiJian = new Date(String(zhi)).getTime()
  return Number.isFinite(shiJian) ? shiJian : 0
}

function anQuanQunHao(zhi: unknown): string {
  const wenBen = String(zhi ?? '').trim()
  return /^[1-9]\d{8}$/.test(wenBen) ? wenBen : ''
}

export function yanZhengQunHao(zhi: unknown): boolean {
  return anQuanQunHao(zhi) !== ''
}

export function yanZhengMianDuiMianKouLing(zhi: unknown): boolean {
  const wenBen = String(zhi ?? '').trim()
  return new RegExp(`^\\d{${QunPeiZhi.mianDuiMianKouLingZuiXiaoWeiShu},${QunPeiZhi.mianDuiMianKouLingZuiDaWeiShu}}$`).test(wenBen)
}

export async function shengChengQunHao(): Promise<string> {
  for (let changShi = 0; changShi < 8; changShi += 1) {
    const houXuan = String(randomInt(100000000, 1000000000))
    const jieGuo = await 数据库.query(`SELECT 1 FROM "群" WHERE "群号" = $1 LIMIT 1`, [houXuan])
    if (jieGuo.rows.length === 0) return houXuan
  }
  return ''
}

export async function duQuQun(qunId: string): Promise<Record<string, unknown> | null> {
  const jieGuo = await 数据库.query(
    `SELECT * FROM "群" WHERE "ID" = $1 AND "解散时间" IS NULL LIMIT 1`,
    [qunId],
  )
  return (jieGuo.rows[0] as Record<string, unknown> | undefined) ?? null
}

export async function duQuZaiQunYongHuChengYuan(
  qunId: string,
  userId: string,
): Promise<Record<string, unknown> | null> {
  const jieGuo = await 数据库.query(
    `SELECT * FROM "群成员" WHERE "群ID" = $1 AND "成员类型" = '用户' AND "用户ID" = $2 AND "状态" = '在群' LIMIT 1`,
    [qunId, userId],
  )
  return (jieGuo.rows[0] as Record<string, unknown> | undefined) ?? null
}

export async function duQuZaiQunJiaoSeChengYuan(
  qunId: string,
  jiaoSeId: string,
): Promise<Record<string, unknown> | null> {
  const jieGuo = await 数据库.query(
    `SELECT * FROM "群成员" WHERE "群ID" = $1 AND "成员类型" = '角色' AND "角色ID" = $2 AND "状态" = '在群' LIMIT 1`,
    [qunId, jiaoSeId],
  )
  return (jieGuo.rows[0] as Record<string, unknown> | undefined) ?? null
}

export async function huoQuQunQuanXian(
  qunId: string,
  userId: string,
): Promise<QunQuanXian | null> {
  const qun = await duQuQun(qunId)
  if (!qun) return null
  const chengYuan = await duQuZaiQunYongHuChengYuan(qunId, userId)
  if (!chengYuan) return null
  const shiQunZhu = String(qun['群主ID']) === userId
  const jiaoSe = String(chengYuan['角色'] || '成员')
  return {
    qun,
    chengYuan,
    shiQunZhu,
    shiGuanLiYuan: shiQunZhu || jiaoSe === '管理员' || jiaoSe === '群主',
  }
}

export async function huoQuYongHuMingCheng(yongHuId: string): Promise<string> {
  const jieGuo = await 数据库.query(
    `SELECT "用户名", "昵称" FROM "用户" WHERE "ID" = $1 LIMIT 1`,
    [yongHuId],
  )
  const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
  if (!hang) return ''
  const niCheng = typeof hang['昵称'] === 'string' ? hang['昵称'].trim() : ''
  if (niCheng) return niCheng
  return typeof hang['用户名'] === 'string' ? hang['用户名'].trim() : ''
}

export async function huoQuQunChengYuanShu(qunId: string): Promise<{ zongShu: number; aiShu: number }> {
  const jieGuo = await 数据库.query(
    `SELECT COUNT(*) AS "zong_shu", COUNT(*) FILTER (WHERE "成员类型" = '角色') AS "ai_shu"
     FROM "群成员" WHERE "群ID" = $1 AND "状态" = '在群'`,
    [qunId],
  )
  const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
  return {
    zongShu: Number(hang?.['zong_shu'] ?? 0),
    aiShu: Number(hang?.['ai_shu'] ?? 0),
  }
}

export async function huoQuQunYongHuChengYuanIds(qunId: string): Promise<string[]> {
  const jieGuo = await 数据库.query(
    `SELECT "用户ID" FROM "群成员" WHERE "群ID" = $1 AND "成员类型" = '用户' AND "状态" = '在群'`,
    [qunId],
  )
  return jieGuo.rows.map((r) => String(r['用户ID'])).filter((id) => yanZhengUUID(id))
}

export async function huoQuQunGuanLiYuanIds(qunId: string): Promise<string[]> {
  const jieGuo = await 数据库.query(
    `SELECT "用户ID" FROM "群成员" WHERE "群ID" = $1 AND "成员类型" = '用户' AND "状态" = '在群' AND "角色" IN ('群主', '管理员')`,
    [qunId],
  )
  return jieGuo.rows.map((r) => String(r['用户ID'])).filter((id) => yanZhengUUID(id))
}

export async function cunZaiQuanJuHeiMingDanZuGe(qunId: string, userId: string): Promise<boolean> {
  const guanLiYuanIds = await huoQuQunGuanLiYuanIds(qunId)
  if (!guanLiYuanIds.length) return false
  const jieGuo = await 数据库.query(
    `SELECT 1 FROM "黑名单"
     WHERE ("用户ID" = $1 AND "被拉黑者ID" = ANY($2::uuid[]))
        OR ("被拉黑者ID" = $1 AND "用户ID" = ANY($2::uuid[]))
     LIMIT 1`,
    [userId, guanLiYuanIds],
  )
  return jieGuo.rows.length > 0
}

export async function zaiQunHeiMingDan(qunId: string, userId: string): Promise<boolean> {
  const jieGuo = await 数据库.query(
    `SELECT 1 FROM "群黑名单" WHERE "群ID" = $1 AND "用户ID" = $2 LIMIT 1`,
    [qunId, userId],
  )
  return jieGuo.rows.length > 0
}

export async function shiHaoYouGuanXi(a: string, b: string): Promise<boolean> {
  if (!a || !b || a === b) return false
  const jieGuo = await 数据库.query(
    `SELECT 1 FROM "好友申请" WHERE "状态" = 'accepted' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1)) LIMIT 1`,
    [a, b],
  )
  return jieGuo.rows.length > 0
}

export async function huoQuQunAiSheZhiBiao(qunId: string): Promise<Map<string, boolean>> {
  const jieGuo = await 数据库.query(
    `SELECT "角色ID", "主动发言" FROM "群AI设置" WHERE "群ID" = $1`,
    [qunId],
  )
  const biao = new Map<string, boolean>()
  for (const hang of jieGuo.rows as Record<string, unknown>[]) {
    biao.set(String(hang['角色ID']), hang['主动发言'] === true)
  }
  return biao
}

export function yingSheQunChengYuan(
  row: Record<string, unknown>,
  duZheId: string,
  aiSheZhi?: Map<string, boolean>,
): QunChengYuanChuCan {
  const leiXing = String(row['成员类型']) === '角色' ? '角色' : '用户'
  const jinYanZhi = row['禁言至'] ? shiJianChuo(row['禁言至']) : null
  const touXiangCun = leiXing === '用户' ? row['用户头像'] : row['角色头像']
  const niCheng =
    leiXing === '用户'
      ? String(row['昵称'] || '')
      : String(row['微信昵称'] || row['名字'] || '')
  const jiaoSeId = row['角色ID'] ? String(row['角色ID']) : null
  const yongHuId = row['用户ID'] ? String(row['用户ID']) : null
  const jiaoSeGuiShuId = row['角色归属用户ID'] ? String(row['角色归属用户ID']) : null
  const jiaoSeYongHuId = row['角色用户ID'] ? String(row['角色用户ID']) : jiaoSeGuiShuId
  const shiZiJi =
    leiXing === '角色' ? jiaoSeYongHuId === duZheId : yongHuId === duZheId
  const shiWoDeAi = leiXing === '角色' && jiaoSeYongHuId === duZheId
  const bianHao =
    leiXing === '角色'
      ? String(row['角色公开编号'] || '').trim() || (jiaoSeId ? shengChengAiBianHao(jiaoSeId) : null)
      : String(row['用户公开编号'] || '').trim() || (yongHuId ? shengChengYongHuBianHao(yongHuId) : null)
  const jiChu: QunChengYuanChuCan = {
    id: String(row['ID']),
    qun_id: String(row['群ID']),
    cheng_yuan_lei_xing: leiXing,
    jiao_se: (String(row['角色'] || '成员') as QunChengYuanJiaoSe),
    qun_ni_cheng: String(row['群昵称'] || ''),
    ni_cheng: niCheng,
    tou_xiang: qianMingTouXiangChuCan(touXiangCun, duZheId),
    jin_yan_zhi: jinYanZhi,
    jin_yan_zhong: jinYanZhi !== null && jinYanZhi > Date.now(),
    shi_wo_de_ai: shiWoDeAi,
    bian_hao: bianHao,
  }
  if (!shiZiJi) return jiChu
  const wanZheng: QunChengYuanChuCan = {
    ...jiChu,
    yong_hu_id: leiXing === '用户' ? yongHuId : null,
    jiao_se_id: leiXing === '角色' ? jiaoSeId : null,
    jiao_se_gui_shu_yong_hu_id: leiXing === '角色' ? jiaoSeGuiShuId : null,
    jia_ru_fang_shi: String(row['加入方式'] || '邀请'),
    jia_ru_shi_jian: row['加入时间'] ? shiJianChuo(row['加入时间']) : null,
    zhi_dong_fa_yan: jiaoSeId ? aiSheZhi?.get(jiaoSeId) === true : false,
  }
  if (leiXing === '角色') {
    wanZheng.mbti = String(row['MBTI'] || '')
    wanZheng.xing_bie = String(row['性别'] || '')
    wanZheng.shi_fou_zha_xing = row['是否渣型'] === true
    wanZheng.dui_ju_mo_shi = String(row['对局模式'] || '')
  }
  return wanZheng
}

export async function huoQuQunChengYuanLieBiao(
  qunId: string,
  duZheId: string,
): Promise<QunChengYuanChuCan[]> {
  const jieGuo = await 数据库.query(
    `SELECT m.*, u."昵称", u."头像" AS "用户头像", u."公开编号" AS "用户公开编号", r."名字", r."微信昵称", r."头像" AS "角色头像", r."公开编号" AS "角色公开编号", r."用户ID" AS "角色用户ID", r."性别", r."MBTI", r."是否渣型", r."对局模式"
     FROM "群成员" m
     LEFT JOIN "用户" u ON u."ID" = m."用户ID"
     LEFT JOIN "角色" r ON r."ID" = m."角色ID"
     WHERE m."群ID" = $1 AND m."状态" = '在群'
     ORDER BY CASE m."角色" WHEN '群主' THEN 0 WHEN '管理员' THEN 1 ELSE 2 END, m."加入时间" ASC`,
    [qunId],
  )
  const aiSheZhi = await huoQuQunAiSheZhiBiao(qunId)
  return jieGuo.rows.map((row) => yingSheQunChengYuan(row as Record<string, unknown>, duZheId, aiSheZhi))
}

const 群消息附加列 = `
         f."SHA256", f."类别", f."原始文件名", f."大小字节", f."时长毫秒", f."宽", f."高",
         u."用户名", u."昵称", u."头像" AS "用户头像", u."公开编号" AS "用户公开编号",
         r."名字", r."微信昵称", r."头像" AS "角色头像", r."公开编号" AS "角色公开编号",
         ARRAY(SELECT u2."公开编号" FROM "用户" u2 WHERE u2."ID" = ANY(m."提及用户IDs")) AS "提及用户公开编号",
         ARRAY(SELECT r2."公开编号" FROM "角色" r2 WHERE r2."ID" = ANY(m."提及角色IDs")) AS "提及角色公开编号",
         (SELECT sm."群昵称" FROM "群成员" sm
           WHERE sm."群ID" = m."群ID"
             AND ((m."发送者类型" = '用户' AND sm."成员类型" = '用户' AND sm."用户ID" = m."发送者用户ID")
               OR (m."发送者类型" = '角色' AND sm."成员类型" = '角色' AND sm."角色ID" = m."发送者角色ID"))
           ORDER BY (sm."状态" = '在群') DESC, sm."加入时间" DESC LIMIT 1) AS "群昵称",
         (SELECT sm."角色" FROM "群成员" sm
           WHERE sm."群ID" = m."群ID"
             AND ((m."发送者类型" = '用户' AND sm."成员类型" = '用户' AND sm."用户ID" = m."发送者用户ID")
               OR (m."发送者类型" = '角色' AND sm."成员类型" = '角色' AND sm."角色ID" = m."发送者角色ID"))
           ORDER BY (sm."状态" = '在群') DESC, sm."加入时间" DESC LIMIT 1) AS "发送者角色",
         (SELECT cm."角色" FROM "群成员" cm
           WHERE cm."群ID" = m."群ID" AND cm."成员类型" = '用户' AND cm."用户ID" = m."撤回者ID"
           ORDER BY (cm."状态" = '在群') DESC, cm."加入时间" DESC LIMIT 1) AS "撤回者角色",
         EXISTS (SELECT 1 FROM "群成员" cm
           WHERE cm."群ID" = m."群ID" AND cm."成员类型" = '用户' AND cm."用户ID" = m."撤回者ID"
             AND cm."状态" = '在群' AND cm."角色" IN ('群主', '管理员')) AS "撤回者ShiGuanLiYuan"`

const 群消息基础JOIN = `
    FROM "群消息" m
    LEFT JOIN "媒体文件" f ON f."ID" = m."媒体ID"
    LEFT JOIN "用户" u ON u."ID" = m."发送者用户ID"
    LEFT JOIN "角色" r ON r."ID" = m."发送者角色ID"`

export const QunYuJu = {
  查消息列表: `
  SELECT m.*, ${群消息附加列}
  ${群消息基础JOIN}
   WHERE m."群ID" = $1
   ORDER BY m."序号" DESC LIMIT $2`,
  查更早消息: `
  SELECT m.*, ${群消息附加列}
  ${群消息基础JOIN}
   WHERE m."群ID" = $1 AND m."序号" < $2
   ORDER BY m."序号" DESC LIMIT $3`,
  查更新消息: `
  SELECT m.*, ${群消息附加列}
  ${群消息基础JOIN}
   WHERE m."群ID" = $1 AND m."序号" > $2
   ORDER BY m."序号" ASC LIMIT $3`,
  查单条消息: `
  SELECT m.*, ${群消息附加列}
  ${群消息基础JOIN}
   WHERE m."ID" = $1 LIMIT 1`,
} as const

export async function 查单条群消息(xiaoXiId: string): Promise<Record<string, unknown> | null> {
  const jieGuo = await 数据库.query(QunYuJu.查单条消息, [xiaoXiId])
  return (jieGuo.rows[0] as Record<string, unknown> | undefined) ?? null
}

function quMingCheng(row: Record<string, unknown>): string {
  const leiXing = String(row['发送者类型'] || '')
  if (leiXing === '用户') {
    const qunNiCheng = String(row['群昵称'] || '').trim()
    if (qunNiCheng) return qunNiCheng
    return String(row['昵称'] || row['用户名'] || '').trim()
  }
  if (leiXing === '角色') {
    const qunNiCheng = String(row['群昵称'] || '').trim()
    if (qunNiCheng) return qunNiCheng
    return String(row['微信昵称'] || row['名字'] || '').trim()
  }
  return ''
}

export function yingSheQunXiaoXi(
  row: Record<string, unknown>,
  duZheId: string,
  kuaiShangXiaWen: 块上下文,
): QunXiaoXiChuCan {
  const leiXingRaw = String(row['发送者类型'] || '系统')
  const faSongZheLeiXing: QunXiaoXiChuCan['fa_song_zhe_lei_xing'] =
    leiXingRaw === '用户' ? 'yonghu' : leiXingRaw === '角色' ? 'jiaose' : 'xitong'
  const yiCheHui = row['撤回'] === true
  const sha256 = row['SHA256'] ? String(row['SHA256']).toLowerCase() : ''
  const faSongZheId =
    faSongZheLeiXing === 'yonghu'
      ? String(row['发送者用户ID'] || '')
      : faSongZheLeiXing === 'jiaose'
        ? String(row['发送者角色ID'] || '')
        : 'system'
  const faSongZheMing = quMingCheng(row)
  const touXiangCun = faSongZheLeiXing === 'yonghu' ? row['用户头像'] : faSongZheLeiXing === 'jiaose' ? row['角色头像'] : null
  const cheHuiZheId = row['撤回者ID'] ? String(row['撤回者ID']) : null
  let cheHuiZheLeiXing: QunXiaoXiChuCan['che_hui_zhe_lei_xing'] = ''
  if (yiCheHui && cheHuiZheId) {
    if (faSongZheLeiXing === 'yonghu' && cheHuiZheId === String(row['发送者用户ID'] || '')) {
      cheHuiZheLeiXing = 'benren'
    } else if (String(row['撤回者角色'] || '') === '群主' || String(row['撤回者角色'] || '') === '管理员' || row['撤回者ShiGuanLiYuan'] === true) {
      cheHuiZheLeiXing = 'guanliyuan'
    } else {
      cheHuiZheLeiXing = 'qita'
    }
  }
  const faSongZheBianHao =
    faSongZheLeiXing === 'yonghu'
      ? String(row['用户公开编号'] || '').trim() ||
        (faSongZheId ? shengChengYongHuBianHao(faSongZheId) : null)
      : faSongZheLeiXing === 'jiaose'
        ? String(row['角色公开编号'] || '').trim() ||
          (faSongZheId ? shengChengAiBianHao(faSongZheId) : null)
        : null
  const tiJiYongHuIdLie = Array.isArray(row['提及用户IDs']) ? (row['提及用户IDs'] as unknown[]).map(String) : []
  const tiJiJiaoSeIdLie = Array.isArray(row['提及角色IDs']) ? (row['提及角色IDs'] as unknown[]).map(String) : []
  const tiJiYongHuBianHaoLie = Array.isArray(row['提及用户公开编号'])
    ? (row['提及用户公开编号'] as unknown[]).map(String)
    : []
  const tiJiJiaoSeBianHaoLie = Array.isArray(row['提及角色公开编号'])
    ? (row['提及角色公开编号'] as unknown[]).map(String)
    : []
  const tiJiYongHuIds = tiJiYongHuIdLie.map(
    (id, xu) => tiJiYongHuBianHaoLie[xu]?.trim() || shengChengYongHuBianHao(id),
  )
  const tiJiJiaoSeIds = tiJiJiaoSeIdLie.map(
    (id, xu) => tiJiJiaoSeBianHaoLie[xu]?.trim() || shengChengAiBianHao(id),
  )
  return {
    id: String(row['ID']),
    xu_hao: Number(row['序号'] ?? 0),
    qun_id: String(row['群ID']),
    fa_song_zhe_lei_xing: faSongZheLeiXing,
    fa_song_zhe_id: faSongZheId,
    fa_song_zhe_bian_hao: faSongZheBianHao,
    fa_song_zhe_ming: faSongZheMing,
    fa_song_zhe_tou_xiang: qianMingTouXiangChuCan(touXiangCun, duZheId),
    fa_song_zhe_jiao_se: faSongZheLeiXing === 'yonghu' ? String(row['发送者角色'] || '') : '',
    qun_ni_cheng: String(row['群昵称'] || ''),
    nei_rong: yiCheHui ? '' : String(row['内容'] || ''),
    lei_xing: String(row['类型'] || 'wenben'),
    nei_rong_kuai: yiCheHui ? [] : 映射块出参(row, kuaiShangXiaWen, '', 好友块头像(duZheId)),
    bei_yong_xiao_xi_id: row['被引用消息ID'] ? String(row['被引用消息ID']) : null,
    mei_ti_id: yiCheHui || !row['媒体ID'] ? null : String(row['媒体ID']),
    mei_ti_url: yiCheHui || sha256 === '' ? null : shengChengQianMingURL(sha256, duZheId),
    mei_ti_lei_bie: yiCheHui || !row['类别'] ? null : String(row['类别']),
    mei_ti_yuan_shi_wen_jian_ming: yiCheHui || !row['原始文件名'] ? null : String(row['原始文件名']),
    mei_ti_da_xiao_zi_jie: yiCheHui || row['大小字节'] == null ? null : Number(row['大小字节']),
    mei_ti_shi_chang_hao_miao: yiCheHui || row['时长毫秒'] == null ? null : Number(row['时长毫秒']),
    mei_ti_kuan: yiCheHui || row['宽'] == null ? null : Number(row['宽']),
    mei_ti_gao: yiCheHui || row['高'] == null ? null : Number(row['高']),
    yi_che_hui: yiCheHui,
    che_hui_zhe_id: cheHuiZheId,
    che_hui_zhe_lei_xing: cheHuiZheLeiXing,
    ti_ji_yong_hu_ids: tiJiYongHuIds,
    ti_ji_jiao_se_ids: tiJiJiaoSeIds,
    ti_ji_quan_ti: row['提及全体'] === true,
    shi_jian_chuo: shiJianChuo(row['创建时间']),
    shi_xi_tong: faSongZheLeiXing === 'xitong',
  }
}

export async function tuiSongQunShiJian(
  qunId: string,
  shiJianMing: string,
  zaiHe: Record<string, unknown>,
  paiChuUserIds: string[] = [],
): Promise<void> {
  try {
    const io = huoQuIo()
    if (!io) return
    const chengYuanIds = await huoQuQunYongHuChengYuanIds(qunId)
    for (const chengYuanId of chengYuanIds) {
      if (paiChuUserIds.includes(chengYuanId)) continue
      io.to(chengYuanId).emit(shiJianMing, zaiHe)
    }
  } catch (cuoWu) {
    debug日志.warn('群聊Socket', '群事件推送失败', { xiang_qing: { qun_id: qunId, shi_jian: shiJianMing, cuo_wu: String(cuoWu) } })
  }
}

export async function tuiSongQunXiaoXi(qunId: string, row: Record<string, unknown>): Promise<void> {
  try {
    const io = huoQuIo()
    if (!io) return
    const chengYuanIds = await huoQuQunYongHuChengYuanIds(qunId)
    const youMeiTi = Boolean(row['媒体ID']) || (Array.isArray(row['内容块']) && row['内容块'].length > 0)
    if (!youMeiTi) {
      const kuaiShangXiaWen = await gou块上下文([], 好友块头像(''))
      const zaiHe = yingSheQunXiaoXi(row, '', kuaiShangXiaWen)
      for (const chengYuanId of chengYuanIds) {
        io.to(chengYuanId).emit('群消息新', zaiHe)
      }
      return
    }
    for (const chengYuanId of chengYuanIds) {
      const kuaiShangXiaWen = await gou块上下文([row], 好友块头像(chengYuanId))
      const zaiHe = yingSheQunXiaoXi(row, chengYuanId, kuaiShangXiaWen)
      io.to(chengYuanId).emit('群消息新', zaiHe)
    }
  } catch (cuoWu) {
    debug日志.warn('群聊Socket', '群消息推送失败', { xiang_qing: { qun_id: qunId, cuo_wu: String(cuoWu) } })
  }
}

export async function tuiSongQunAiZhuangTai(
  qunId: string,
  jiaoSeId: string,
  zhuangTai: 'zheng_zai_shu_ru' | 'kong_xian',
): Promise<void> {
  await tuiSongQunShiJian(qunId, '群AI状态', {
    qun_id: qunId,
    jiao_se_id: await huoQuJiaoSeBianHao(jiaoSeId),
    zhuang_tai: zhuangTai,
  })
}

export async function faSongQunXiTongXiaoXi(
  qunId: string,
  neiRong: string,
): Promise<Record<string, unknown> | null> {
  const chaRu = await 数据库.query(
    `INSERT INTO "群消息" ("群ID", "发送者类型", "内容", "类型") VALUES ($1, '系统', $2, 'xiTong') RETURNING "ID"`,
    [qunId, neiRong],
  )
  const xiaoXiId = chaRu.rows[0] ? String(chaRu.rows[0]['ID']) : ''
  if (!xiaoXiId) return null
  const wanZheng = await 查单条群消息(xiaoXiId)
  if (wanZheng) await tuiSongQunXiaoXi(qunId, wanZheng)
  return wanZheng
}

export async function huoQuQunGongGaoLieBiao(
  qunId: string,
  duZheId: string,
): Promise<QunGongGaoChuCan[]> {
  const jieGuo = await 数据库.query(
    `SELECT g.*, u."昵称", u."用户名",
            (SELECT COUNT(*) FROM "群公告确认" c WHERE c."公告ID" = g."ID") AS "que_ren_shu",
            EXISTS (SELECT 1 FROM "群公告确认" c WHERE c."公告ID" = g."ID" AND c."用户ID" = $2) AS "wo_yi_que_ren"
     FROM "群公告" g LEFT JOIN "用户" u ON u."ID" = g."发布者ID"
     WHERE g."群ID" = $1 AND g."删除时间" IS NULL
     ORDER BY g."置顶" DESC, g."创建时间" DESC`,
    [qunId, duZheId],
  )
  return jieGuo.rows.map((row) => {
    const hang = row as Record<string, unknown>
    return {
      id: String(hang['ID']),
      qun_id: String(hang['群ID']),
      fa_bu_zhe_id: String(hang['发布者ID']),
      fa_bu_zhe_ming: String(hang['昵称'] || hang['用户名'] || ''),
      nei_rong: String(hang['内容'] || ''),
      zhi_ding: hang['置顶'] === true,
      xu_yao_que_ren: hang['需确认'] === true,
      fa_song_gei_xin_cheng_yuan: hang['发送给新成员'] === true,
      que_ren_shu: Number(hang['que_ren_shu'] ?? 0),
      wo_yi_que_ren: hang['wo_yi_que_ren'] === true,
      chuang_jian_shi_jian: shiJianChuo(hang['创建时间']),
      geng_xin_shi_jian: shiJianChuo(hang['更新时间']),
    }
  })
}

export async function huoQuQunTongZhiSanTai(
  qunId: string,
  userId: string,
): Promise<'genSui' | 'qiangZhiKai' | 'qiangZhiGuan'> {
  const jieGuo = await 数据库.query(
    `SELECT "状态" FROM "通知偏好" WHERE "用户ID" = $1 AND "对象类型" = 'qun' AND "对象ID" = $2 LIMIT 1`,
    [userId, qunId],
  )
  const zhuangTai = String(jieGuo.rows[0]?.['状态'] ?? '')
  if (zhuangTai === 'qiangZhiKai' || zhuangTai === 'qiangZhiGuan') return zhuangTai
  return 'genSui'
}

export async function huoQuQunXiangQing(
  qunId: string,
  userId: string,
): Promise<Record<string, unknown> | null> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return null
  const { qun, chengYuan, shiQunZhu, shiGuanLiYuan } = quanXian
  const { zongShu, aiShu } = await huoQuQunChengYuanShu(qunId)
  const gongGaoLieBiao = await huoQuQunGongGaoLieBiao(qunId, userId)
  const tongZhiSanTai = await huoQuQunTongZhiSanTai(qunId, userId)
  const qunZhuMing = await huoQuYongHuMingCheng(String(qun['群主ID']))
  const chengYuanLieBiao = await huoQuQunChengYuanLieBiao(qunId, userId)
  const woDeAi = chengYuanLieBiao.filter((x) => x.cheng_yuan_lei_xing === '角色' && x.shi_wo_de_ai)
  const zhiDingGongGao = gongGaoLieBiao.find((x) => x.zhi_ding) ?? null
  const zuiXinGongGao = gongGaoLieBiao[0] ?? null
  return {
    id: String(qun['ID']),
    qun_hao: String(qun['群号']),
    ming_cheng: String(qun['名称']),
    tou_xiang: qianMingTouXiangChuCan(qun['头像'], userId),
    jian_jie: String(qun['简介'] || ''),
    qun_zhu_id: String(qun['群主ID']),
    qun_zhu_ming: qunZhuMing,
    cheng_yuan_shu: zongShu,
    ai_shu: aiShu,
    cheng_yuan_shang_xian: Number(qun['成员上限'] ?? QunPeiZhi.qunZongRenShuShangXian),
    jia_qun_fang_shi: String(qun['加群方式'] || 'yanZhengXiaoXi'),
    yan_zheng_wen_ti: String(qun['验证问题'] || ''),
    yan_zheng_da_an: shiGuanLiYuan ? String(qun['验证答案'] || '') : '',
    yun_xu_cheng_yuan_yao_qing: qun['允许成员邀请'] !== false,
    ke_bei_sou_suo: qun['可被搜索'] !== false,
    quan_yuan_jin_yan: qun['全员禁言'] === true,
    jin_zhi_gai_qun_ni_cheng: qun['禁止成员改群昵称'] === true,
    chuang_jian_shi_jian: shiJianChuo(qun['创建时间']),
    wo: {
      cheng_yuan_id: String(chengYuan['ID']),
      jiao_se: String(chengYuan['角色'] || '成员'),
      qun_ni_cheng: String(chengYuan['群昵称'] || ''),
      zhi_ding: chengYuan['置顶'] === true,
      mian_da_rao: chengYuan['免打扰'] === true,
      tong_zhi_san_tai: tongZhiSanTai,
      shi_qun_zhu: shiQunZhu,
      shi_guan_li_yuan: shiGuanLiYuan,
      zui_hou_yi_du_xu_hao: Number(chengYuan['最后已读序号'] ?? 0),
    },
    gong_gao_zhi_ding: zhiDingGongGao,
    gong_gao_zui_xin: zuiXinGongGao,
    gong_gao_lie_biao: gongGaoLieBiao,
    wo_de_ai: woDeAi,
  }
}

export async function huoQuQunLieBiao(userId: string): Promise<QunLieBiaoXiang[]> {
  const jieGuo = await 数据库.query(
    `SELECT g.*, m."角色" AS "wo_jiao_se", m."群昵称" AS "wo_qun_ni_cheng", m."置顶", m."免打扰", m."最后已读序号",
            (SELECT COUNT(*) FROM "群成员" cm WHERE cm."群ID" = g."ID" AND cm."状态" = '在群') AS "cheng_yuan_shu",
            (SELECT COUNT(*) FROM "群成员" cm WHERE cm."群ID" = g."ID" AND cm."状态" = '在群' AND cm."成员类型" = '角色') AS "ai_shu",
            (SELECT COUNT(*) FROM "群消息" gm WHERE gm."群ID" = g."ID" AND gm."序号" > m."最后已读序号" AND gm."发送者用户ID" IS DISTINCT FROM $1 AND gm."类型" <> 'xiTong' AND gm."撤回" = FALSE) AS "wei_du_shu",
            (SELECT COUNT(*) FROM "群消息" gm WHERE gm."群ID" = g."ID" AND gm."序号" > m."最后已读序号" AND gm."撤回" = FALSE AND gm."类型" <> 'xiTong' AND (gm."提及全体" = TRUE OR $1 = ANY(gm."提及用户IDs")) AND gm."发送者用户ID" IS DISTINCT FROM $1) AS "ti_ji_shu"
     FROM "群成员" m JOIN "群" g ON g."ID" = m."群ID"
     WHERE m."用户ID" = $1 AND m."成员类型" = '用户' AND m."状态" = '在群' AND g."解散时间" IS NULL
     ORDER BY m."置顶" DESC, COALESCE((SELECT MAX(gm."创建时间") FROM "群消息" gm WHERE gm."群ID" = g."ID"), g."创建时间") DESC`,
    [userId],
  )
  const pianHaoJieGuo = await 数据库.query(
    `SELECT "对象ID", "状态" FROM "通知偏好" WHERE "用户ID" = $1 AND "对象类型" = 'qun'`,
    [userId],
  )
  const sanTaiBiao = new Map<string, 'genSui' | 'qiangZhiKai' | 'qiangZhiGuan'>()
  for (const hang of pianHaoJieGuo.rows as Record<string, unknown>[]) {
    const zhuangTai = String(hang['状态'] || '')
    if (zhuangTai === 'qiangZhiKai' || zhuangTai === 'qiangZhiGuan') {
      sanTaiBiao.set(String(hang['对象ID']), zhuangTai)
    }
  }
  const hangLie = jieGuo.rows as Record<string, unknown>[]
  const qunIds = hangLie.map((row) => String(row['ID']))
  const zuiHouBiao = new Map<string, Record<string, unknown>>()
  const touXiangBiao = new Map<string, string[]>()
  if (qunIds.length > 0) {
    const zuiHouJieGuo = await 数据库.query(
      `SELECT DISTINCT ON (m."群ID") m."群ID", m."序号", m."发送者类型", m."发送者用户ID", m."发送者角色ID", m."内容", m."类型", m."撤回", m."创建时间",
              u."昵称", u."用户名", r."微信昵称", r."名字",
              (SELECT sm."群昵称" FROM "群成员" sm
                WHERE sm."群ID" = m."群ID"
                  AND ((m."发送者类型" = '用户' AND sm."成员类型" = '用户' AND sm."用户ID" = m."发送者用户ID")
                    OR (m."发送者类型" = '角色' AND sm."成员类型" = '角色' AND sm."角色ID" = m."发送者角色ID"))
                ORDER BY (sm."状态" = '在群') DESC, sm."加入时间" DESC LIMIT 1) AS "群昵称"
       FROM "群消息" m
       LEFT JOIN "用户" u ON u."ID" = m."发送者用户ID"
       LEFT JOIN "角色" r ON r."ID" = m."发送者角色ID"
       WHERE m."群ID" = ANY($1::uuid[])
       ORDER BY m."群ID", m."序号" DESC`,
      [qunIds],
    )
    for (const hang of zuiHouJieGuo.rows as Record<string, unknown>[]) {
      zuiHouBiao.set(String(hang['群ID']), hang)
    }
    const touXiangJieGuo = await 数据库.query(
      `SELECT m."群ID", m."成员类型", u."头像" AS "用户头像", r."头像" AS "角色头像"
       FROM "群成员" m
       LEFT JOIN "用户" u ON u."ID" = m."用户ID"
       LEFT JOIN "角色" r ON r."ID" = m."角色ID"
       WHERE m."群ID" = ANY($1::uuid[]) AND m."状态" = '在群'
       ORDER BY m."群ID", m."加入时间" ASC`,
      [qunIds],
    )
    for (const r of touXiangJieGuo.rows as Record<string, unknown>[]) {
      const qunId = String(r['群ID'])
      const lie = touXiangBiao.get(qunId) ?? []
      if (lie.length >= 4) continue
      const cun = String(r['成员类型']) === '角色' ? r['角色头像'] : r['用户头像']
      const tu = qianMingTouXiangChuCan(cun, userId)
      if (tu) lie.push(tu)
      touXiangBiao.set(qunId, lie)
    }
  }
  const lieBiao: QunLieBiaoXiang[] = []
  for (const row of hangLie) {
    const qunId = String(row['ID'])
    const zuiHouHang = zuiHouBiao.get(qunId)
    const touXiangQianSi = touXiangBiao.get(qunId) ?? []
    let zuiHouXiaoXi: QunLieBiaoXiang['zui_hou_xiao_xi'] = null
    if (zuiHouHang) {
      const leiXing = String(zuiHouHang['发送者类型'] || '')
      const faSongZheMing =
        leiXing === '用户'
          ? String(zuiHouHang['群昵称'] || zuiHouHang['昵称'] || zuiHouHang['用户名'] || '')
          : leiXing === '角色'
            ? String(zuiHouHang['群昵称'] || zuiHouHang['微信昵称'] || zuiHouHang['名字'] || '')
            : ''
      zuiHouXiaoXi = {
        zhai_yao: String(zuiHouHang['内容'] || '').slice(0, 50),
        fa_song_zhe_ming: faSongZheMing,
        lei_xing: String(zuiHouHang['类型'] || 'wenben'),
        shi_jian_chuo: shiJianChuo(zuiHouHang['创建时间']),
        shi_xi_tong: leiXing === '系统',
        yi_che_hui: zuiHouHang['撤回'] === true,
      }
    }
    lieBiao.push({
      id: qunId,
      qun_hao: String(row['群号']),
      ming_cheng: String(row['名称']),
      tou_xiang: qianMingTouXiangChuCan(row['头像'], userId),
      tou_xiang_qian_si: touXiangQianSi,
      cheng_yuan_shu: Number(row['cheng_yuan_shu'] ?? 0),
      ai_shu: Number(row['ai_shu'] ?? 0),
      wo_jiao_se: String(row['wo_jiao_se'] || '成员') as QunChengYuanJiaoSe,
      wo_qun_ni_cheng: String(row['wo_qun_ni_cheng'] || ''),
      zhi_ding: row['置顶'] === true,
      mian_da_rao: row['免打扰'] === true,
      tong_zhi_san_tai: sanTaiBiao.get(qunId) ?? 'genSui',
      wei_du_shu: Number(row['wei_du_shu'] ?? 0),
      ti_ji_shu: Number(row['ti_ji_shu'] ?? 0),
      zui_hou_xiao_xi: zuiHouXiaoXi,
      zui_hou_shi_jian: zuiHouHang ? shiJianChuo(zuiHouHang['创建时间']) : shiJianChuo(row['创建时间']),
    })
  }
  return lieBiao
}

export async function huoQuWoDeAiLieBiao(userId: string): Promise<Array<Record<string, unknown>>> {
  const jieGuo = await 数据库.query(
    `SELECT "ID", "名字", "微信昵称", "头像", "MBTI", "性别", "是否渣型" FROM "角色" WHERE "用户ID" = $1 AND "删除时间" IS NULL AND "对局模式" = 'putong' ORDER BY "创建时间" DESC`,
    [userId],
  )
  return jieGuo.rows.map((r) => {
    const hang = r as Record<string, unknown>
    return {
      id: String(hang['ID']),
      ming_cheng: String(hang['微信昵称'] || hang['名字'] || ''),
      tou_xiang: qianMingTouXiangChuCan(hang['头像'], userId),
      mbti: String(hang['MBTI'] || ''),
      xing_bie: String(hang['性别'] || ''),
      shi_fou_zha_xing: hang['是否渣型'] === true,
    }
  })
}

export async function chuangJianQun(canShu: {
  qunZhuId: string
  mingCheng: string
  yongHuIds: string[]
  jiaoSeIds: string[]
  jiaRuFangShi?: string
}): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; qun?: Record<string, unknown> }> {
  const mingCheng = canShu.mingCheng.trim()
  if (Array.from(mingCheng).length < 1 || Array.from(mingCheng).length > QunPeiZhi.qunMingZuiDaZiFu) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunMingBuHeFa') }
  }
  const mingShenHe = await shenHeNeiRongAnQuan(mingCheng)
  if (mingShenHe.wei_gui) {
    if (mingShenHe.lei_xing !== ShenHeFuWuBuKeYongJian) {
      return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui') }
    }
    return { cheng_gong: false, zhuang_tai_ma: 500, ti_shi: huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu') }
  }
  const yongHuIds = Array.from(new Set(canShu.yongHuIds.filter((id) => yanZhengUUID(id) && id !== canShu.qunZhuId)))
  const jiaoSeIds = Array.from(new Set(canShu.jiaoSeIds.filter((id) => yanZhengUUID(id))))
  if (canShu.jiaRuFangShi !== '面对面' && yongHuIds.length < 1) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'zhiShaoXuanYiWeiHaoYou') }
  }
  if (jiaoSeIds.length > QunPeiZhi.meiQunAiShangXian) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'aiRenShuChaoXian') }
  }
  if (1 + yongHuIds.length + jiaoSeIds.length > QunPeiZhi.qunZongRenShuShangXian) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunRenShuYiMan') }
  }
  for (const yongHuId of yongHuIds) {
    if (!(await shiHaoYouGuanXi(canShu.qunZhuId, yongHuId))) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'zhiNengYaoQingHaoYou') }
    }
    if (await cunZaiLaHeiGuanXi(canShu.qunZhuId, yongHuId)) {
      return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'beiLaHeiWuFaLaRu') }
    }
  }
  const jiaoSeXinXi: Array<{ id: string; ming: string }> = []
  for (const jiaoSeId of jiaoSeIds) {
    const jieGuo = await 数据库.query(
      `SELECT "ID", "用户ID", "名字", "微信昵称", "对局模式", "删除时间" FROM "角色" WHERE "ID" = $1 LIMIT 1`,
      [jiaoSeId],
    )
    const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
    if (!hang || String(hang['用户ID']) !== canShu.qunZhuId || hang['删除时间']) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'zhiNengLaZiJiDeAi') }
    }
    if (String(hang['对局模式'] || 'putong') !== 'putong') {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'jinPuTongAiKeYaoQing') }
    }
    jiaoSeXinXi.push({ id: jiaoSeId, ming: String(hang['微信昵称'] || hang['名字'] || '') })
  }
  const qunHao = await shengChengQunHao()
  if (!qunHao) {
    return { cheng_gong: false, zhuang_tai_ma: 500, ti_shi: huoQuFanYi('qunLiao', 'qunHaoShengChengShiBai') }
  }
  const chaRu = await 数据库.query(
    `INSERT INTO "群" ("群号", "名称", "群主ID") VALUES ($1, $2, $3) RETURNING *`,
    [qunHao, mingCheng, canShu.qunZhuId],
  )
  const qun = chaRu.rows[0] as Record<string, unknown>
  const qunId = String(qun['ID'])
  const jiaRuFangShi = canShu.jiaRuFangShi === '面对面' ? '面对面' : '创建'
  await 数据库.query(
    `INSERT INTO "群成员" ("群ID", "成员类型", "用户ID", "角色", "加入方式") VALUES ($1, '用户', $2, '群主', $3)`,
    [qunId, canShu.qunZhuId, jiaRuFangShi],
  )
  const qunZhuMing = await huoQuYongHuMingCheng(canShu.qunZhuId)
  const beiYaoQingMing: string[] = []
  for (const yongHuId of yongHuIds) {
    await 数据库.query(
      `INSERT INTO "群成员" ("群ID", "成员类型", "用户ID", "角色", "加入方式", "邀请人ID") VALUES ($1, '用户', $2, '成员', '邀请', $3)`,
      [qunId, yongHuId, canShu.qunZhuId],
    )
    beiYaoQingMing.push(await huoQuYongHuMingCheng(yongHuId))
  }
  for (const jiaoSe of jiaoSeXinXi) {
    await 数据库.query(
      `INSERT INTO "群成员" ("群ID", "成员类型", "角色ID", "角色归属用户ID", "角色", "加入方式", "邀请人ID") VALUES ($1, '角色', $2, $3, '成员', '邀请', $3)`,
      [qunId, jiaoSe.id, canShu.qunZhuId],
    )
    beiYaoQingMing.push(jiaoSe.ming)
  }
  if (beiYaoQingMing.length > 0) {
    const xiTongWen = huoQuFanYiMiaoShu('qunLiao', 'xiTongChuangJianQun', {
      qunZhu: qunZhuMing,
      chengYuan: beiYaoQingMing.join('、'),
    })
    await faSongQunXiTongXiaoXi(qunId, xiTongWen)
  }
  for (const yongHuId of yongHuIds) {
    try {
      await chuangJianQunRuQunTongZhi({
        fa_song_zhe_id: canShu.qunZhuId,
        jie_shou_zhe_id: yongHuId,
        qun_id: qunId,
        qun_ming: mingCheng,
        yao_qing_ren_ming: qunZhuMing,
      })
    } catch {
    }
  }
  return { cheng_gong: true, qun: { id: qunId, qun_hao: qunHao, ming_cheng: mingCheng } }
}

export async function mianDuiMianJianQun(
  userId: string,
  kouLing: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; qun_id?: string; qun_hao?: string; ming_cheng?: string; shi_chuang_jian?: boolean }> {
  const kouLingQing = String(kouLing || '').trim()
  if (!yanZhengMianDuiMianKouLing(kouLingQing)) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'mianDuiMianKouLingGeShiCuoWu') }
  }
  const jian = `qun:mianDuiMian:${kouLingQing}`
  let qunId = ''
  try {
    const yiCun = await redis.get(jian)
    if (typeof yiCun === 'string' && yanZhengUUID(yiCun)) qunId = yiCun
  } catch {
  }
  if (!qunId) {
    const kouLingJieGuo = await 数据库.query(
      `SELECT "群ID", "过期时间" FROM "群面对面口令" WHERE "口令" = $1 LIMIT 1`,
      [kouLingQing],
    )
    const hang = kouLingJieGuo.rows[0] as Record<string, unknown> | undefined
    if (hang) {
      if (shiJianChuo(hang['过期时间']) <= Date.now()) {
        return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'mianDuiMianKouLingGuoQi') }
      }
      qunId = String(hang['群ID'])
    }
  }
  if (qunId) {
    const qun = await duQuQun(qunId)
    if (!qun) {
      return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'mianDuiMianKouLingBuCunZai') }
    }
    const yiZai = await duQuZaiQunYongHuChengYuan(qunId, userId)
    if (!yiZai) {
      const { zongShu } = await huoQuQunChengYuanShu(qunId)
      if (zongShu >= Number(qun['成员上限'] ?? QunPeiZhi.qunZongRenShuShangXian)) {
        return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunRenShuYiMan') }
      }
      await 数据库.query(
        `INSERT INTO "群成员" ("群ID", "成员类型", "用户ID", "角色", "加入方式") VALUES ($1, '用户', $2, '成员', '面对面')`,
        [qunId, userId],
      )
      const ming = await huoQuYongHuMingCheng(userId)
      await faSongQunXiTongXiaoXi(qunId, huoQuFanYiMiaoShu('qunLiao', 'xiTongJiaRuQun', { ming }))
      await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jia_ru' })
    }
    return {
      cheng_gong: true,
      qun_id: qunId,
      qun_hao: String(qun['群号']),
      ming_cheng: String(qun['名称']),
      shi_chuang_jian: false,
    }
  }
  const ming = await huoQuYongHuMingCheng(userId)
  const qunMing = huoQuFanYiMiaoShu('qunLiao', 'moRenQunMing', { ming: ming || huoQuFanYi('qunLiao', 'aiQunZiJi') })
  const chuangJian = await chuangJianQun({
    qunZhuId: userId,
    mingCheng: qunMing,
    yongHuIds: [],
    jiaoSeIds: [],
    jiaRuFangShi: '面对面',
  })
  if (!chuangJian.cheng_gong || !chuangJian.qun) {
    return { cheng_gong: false, zhuang_tai_ma: chuangJian.zhuang_tai_ma ?? 500, ti_shi: chuangJian.ti_shi }
  }
  const xinQunId = String(chuangJian.qun.id)
  try {
    await redis.set(jian, xinQunId, 'PX', QunPeiZhi.mianDuiMianYouXiaoHaoMiao)
  } catch {
  }
  const guoQi = new Date(Date.now() + QunPeiZhi.mianDuiMianYouXiaoHaoMiao).toISOString()
  await 数据库.query(
    `INSERT INTO "群面对面口令" ("口令", "群ID", "创建者ID", "过期时间") VALUES ($1, $2, $3, $4)
     ON CONFLICT ("口令") DO UPDATE SET "群ID" = EXCLUDED."群ID", "创建者ID" = EXCLUDED."创建者ID", "过期时间" = EXCLUDED."过期时间", "创建时间" = NOW()`,
    [kouLingQing, xinQunId, userId, guoQi],
  )
  return {
    cheng_gong: true,
    qun_id: xinQunId,
    qun_hao: String(chuangJian.qun.qun_hao),
    ming_cheng: String(chuangJian.qun.ming_cheng),
    shi_chuang_jian: true,
  }
}

export async function huoQuQunKaPian(
  qun: Record<string, unknown>,
  userId: string,
): Promise<Record<string, unknown>> {
  const qunId = String(qun['ID'])
  const { zongShu } = await huoQuQunChengYuanShu(qunId)
  const yiZai = Boolean(await duQuZaiQunYongHuChengYuan(qunId, userId))
  const heiMingDan = await zaiQunHeiMingDan(qunId, userId)
  const jiaQunFangShi = String(qun['加群方式'] || 'yanZhengXiaoXi')
  const wenTi = jiaQunFangShi === 'wenTiYanZheng' ? String(qun['验证问题'] || '') : ''
  return {
    id: qunId,
    qun_hao: String(qun['群号']),
    ming_cheng: String(qun['名称']),
    tou_xiang: qianMingTouXiangChuCan(qun['头像'], userId),
    jian_jie: String(qun['简介'] || ''),
    cheng_yuan_shu: zongShu,
    cheng_yuan_shang_xian: Number(qun['成员上限'] ?? QunPeiZhi.qunZongRenShuShangXian),
    jia_qun_fang_shi: jiaQunFangShi,
    yan_zheng_wen_ti: wenTi,
    yi_zai_qun: yiZai,
    zai_hei_ming_dan: heiMingDan,
  }
}

export async function souSuoQun(qunHao: string, userId: string): Promise<Record<string, unknown> | null> {
  const hao = anQuanQunHao(qunHao)
  if (!hao) return null
  const jieGuo = await 数据库.query(
    `SELECT * FROM "群" WHERE "群号" = $1 AND "解散时间" IS NULL LIMIT 1`,
    [hao],
  )
  const qun = jieGuo.rows[0] as Record<string, unknown> | undefined
  if (!qun) return null
  if (qun['可被搜索'] === false) {
    const yiZai = await duQuZaiQunYongHuChengYuan(String(qun['ID']), userId)
    if (!yiZai) return null
  }
  return huoQuQunKaPian(qun, userId)
}

export async function huoQuQunYaoQingKaPian(
  biaoShi: string,
  userId: string,
): Promise<Record<string, unknown> | null> {
  const wenBen = String(biaoShi || '').trim()
  let jieGuo
  if (yanZhengUUID(wenBen)) {
    jieGuo = await 数据库.query(`SELECT * FROM "群" WHERE "ID" = $1 AND "解散时间" IS NULL LIMIT 1`, [wenBen])
  } else if (yanZhengQunHao(wenBen)) {
    jieGuo = await 数据库.query(`SELECT * FROM "群" WHERE "群号" = $1 AND "解散时间" IS NULL LIMIT 1`, [wenBen])
  } else {
    return null
  }
  const qun = jieGuo.rows[0] as Record<string, unknown> | undefined
  if (!qun) return null
  return huoQuQunKaPian(qun, userId)
}

export async function jiaRuQunChengYuan(
  qunId: string,
  canShu: {
    leiXing: '用户' | '角色'
    yongHuId?: string
    jiaoSeId?: string
    jiaoSeGuiShuYongHuId?: string
    jiaRuFangShi: string
    yaoQingRenId?: string | null
  },
): Promise<boolean> {
  if (canShu.leiXing === '用户') {
    if (!canShu.yongHuId) return false
    const yiCun = await duQuZaiQunYongHuChengYuan(qunId, canShu.yongHuId)
    if (yiCun) return false
    await 数据库.query(
      `INSERT INTO "群成员" ("群ID", "成员类型", "用户ID", "角色", "加入方式", "邀请人ID") VALUES ($1, '用户', $2, '成员', $3, $4)`,
      [qunId, canShu.yongHuId, canShu.jiaRuFangShi, canShu.yaoQingRenId ?? null],
    )
    return true
  }
  if (!canShu.jiaoSeId || !canShu.jiaoSeGuiShuYongHuId) return false
  const yiCun = await duQuZaiQunJiaoSeChengYuan(qunId, canShu.jiaoSeId)
  if (yiCun) return false
  await 数据库.query(
    `INSERT INTO "群成员" ("群ID", "成员类型", "角色ID", "角色归属用户ID", "角色", "加入方式", "邀请人ID") VALUES ($1, '角色', $2, $3, '成员', $4, $5)`,
    [qunId, canShu.jiaoSeId, canShu.jiaoSeGuiShuYongHuId, canShu.jiaRuFangShi, canShu.yaoQingRenId ?? null],
  )
  return true
}

export async function faSongXinChengYuanGongGaoTongZhi(qunId: string, qunMing: string, xinYongHuId: string): Promise<void> {
  try {
    const jieGuo = await 数据库.query(
      `SELECT "ID", "内容", "发布者ID" FROM "群公告" WHERE "群ID" = $1 AND "发送给新成员" = TRUE AND "删除时间" IS NULL LIMIT 1`,
      [qunId],
    )
    const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
    if (!hang) return
    await chuangJianQunGongGaoTongZhi({
      fa_song_zhe_id: String(hang['发布者ID']),
      jie_shou_zhe_id: xinYongHuId,
      qun_id: qunId,
      qun_ming: qunMing,
      zhai_yao: String(hang['内容'] || '').slice(0, 50),
    })
  } catch {
  }
}

export async function shenQingJiaQun(
  qunId: string,
  userId: string,
  canShu: { yanZhengXiaoXi?: string; yanZhengDaAn?: string },
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; jie_guo?: string; sheng_yu_chong_shi_ci_shu?: number }> {
  const qun = await duQuQun(qunId)
  if (!qun) return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'qunBuCunZai') }
  const yiZai = await duQuZaiQunYongHuChengYuan(qunId, userId)
  if (yiZai) return { cheng_gong: false, zhuang_tai_ma: 409, ti_shi: huoQuFanYi('qunLiao', 'yiZaiQunZhong') }
  if (await zaiQunHeiMingDan(qunId, userId)) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'beiQunLaHei') }
  }
  if (await cunZaiQuanJuHeiMingDanZuGe(qunId, userId)) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'beiLaHeiWuFaLaRu') }
  }
  const qunMing = String(qun['名称'])
  const qunZhuId = String(qun['群主ID'])
  const shenQingZheMing = await huoQuYongHuMingCheng(userId)
  let jiaQunFangShi = String(qun['加群方式'] || 'yanZhengXiaoXi')
  if (jiaQunFangShi === 'wenTiYanZheng' && (!String(qun['验证问题'] || '').trim() || !String(qun['验证答案'] || '').trim())) {
    jiaQunFangShi = 'yanZhengXiaoXi'
  }
  if (jiaQunFangShi === 'buYunXu') {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'qunBuYunXuJiaRu') }
  }
  if (jiaQunFangShi === 'yunXuRenHe') {
    const { zongShu } = await huoQuQunChengYuanShu(qunId)
    if (zongShu >= Number(qun['成员上限'] ?? QunPeiZhi.qunZongRenShuShangXian)) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunRenShuYiMan') }
    }
    await jiaRuQunChengYuan(qunId, { leiXing: '用户', yongHuId: userId, jiaRuFangShi: '搜索' })
    await faSongQunXiTongXiaoXi(qunId, huoQuFanYiMiaoShu('qunLiao', 'xiTongJiaRuQun', { ming: shenQingZheMing }))
    await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jia_ru' })
    await faSongXinChengYuanGongGaoTongZhi(qunId, qunMing, userId)
    return { cheng_gong: true, jie_guo: 'yi_jia_ru' }
  }
  if (jiaQunFangShi === 'wenTiYanZheng') {
    const daAn = String(canShu.yanZhengDaAn || '').trim()
    if (!daAn) return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'yanZhengDaAnBiXu') }
    const zhengQue = String(qun['验证答案'] || '').trim().toLowerCase()
    if (daAn.toLowerCase() === zhengQue) {
      const { zongShu } = await huoQuQunChengYuanShu(qunId)
      if (zongShu >= Number(qun['成员上限'] ?? QunPeiZhi.qunZongRenShuShangXian)) {
        return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunRenShuYiMan') }
      }
      await 数据库.query(
        `UPDATE "群加入申请" SET "状态" = 'accepted', "处理时间" = NOW(), "更新时间" = NOW()
         WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = '用户' AND "状态" = 'pending'`,
        [qunId, userId],
      )
      await jiaRuQunChengYuan(qunId, { leiXing: '用户', yongHuId: userId, jiaRuFangShi: '搜索' })
      await faSongQunXiTongXiaoXi(qunId, huoQuFanYiMiaoShu('qunLiao', 'xiTongJiaRuQun', { ming: shenQingZheMing }))
      await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jia_ru' })
      await faSongXinChengYuanGongGaoTongZhi(qunId, qunMing, userId)
      return { cheng_gong: true, jie_guo: 'zi_dong_tong_guo' }
    }
    const yiCun = await 数据库.query(
      `SELECT "ID", "答错次数" FROM "群加入申请" WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = '用户' AND "状态" = 'pending' LIMIT 1`,
      [qunId, userId],
    )
    const hang = yiCun.rows[0] as Record<string, unknown> | undefined
    if (hang && Number(hang['答错次数'] ?? 0) >= 1) {
      await 数据库.query(
        `UPDATE "群加入申请" SET "状态" = 'rejected', "答错次数" = 2, "处理时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1`,
        [String(hang['ID'])],
      )
      return { cheng_gong: true, jie_guo: 'bei_ju_jue' }
    }
    if (hang) {
      await 数据库.query(
        `UPDATE "群加入申请" SET "答错次数" = 1, "更新时间" = NOW() WHERE "ID" = $1`,
        [String(hang['ID'])],
      )
    } else {
      await 数据库.query(
        `INSERT INTO "群加入申请" ("群ID", "申请者ID", "申请类型", "答错次数") VALUES ($1, $2, '用户', 1)`,
        [qunId, userId],
      )
    }
    return { cheng_gong: true, jie_guo: 'da_an_cuo_wu', sheng_yu_chong_shi_ci_shu: 1 }
  }
  const yiCun = await 数据库.query(
    `SELECT "ID" FROM "群加入申请" WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = '用户' AND "状态" = 'pending' LIMIT 1`,
    [qunId, userId],
  )
  if (yiCun.rows.length > 0) {
    return { cheng_gong: false, zhuang_tai_ma: 409, ti_shi: huoQuFanYi('qunLiao', 'yiTiJiaoShenQing') }
  }
  const yuanXiaoXi = String(canShu.yanZhengXiaoXi || '').trim()
  const xiaoXi = yuanXiaoXi || `我是${shenQingZheMing}`
  if (Array.from(xiaoXi).length > QunPeiZhi.yanZhengXiaoXiZuiDaZiFu) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'yanZhengXiaoXiGuoChang') }
  }
  await 数据库.query(
    `INSERT INTO "群加入申请" ("群ID", "申请者ID", "申请类型", "验证消息") VALUES ($1, $2, '用户', $3)`,
    [qunId, userId, xiaoXi],
  )
  const guanLiYuanIds = await huoQuQunGuanLiYuanIds(qunId)
  for (const guanLiYuanId of guanLiYuanIds) {
    try {
      await chuangJianQunShenQingTongZhi({
        fa_song_zhe_id: userId,
        jie_shou_zhe_id: guanLiYuanId,
        qun_id: qunId,
        qun_ming: qunMing,
        shen_qing_zhe_ming: shenQingZheMing,
      })
    } catch {
    }
  }
  await tuiSongQunShiJian(qunId, '群申请新', { qun_id: qunId, shen_qing_zhe_ming: shenQingZheMing }, [userId])
  void qunZhuId
  return { cheng_gong: true, jie_guo: 'dai_shen_he' }
}

export async function yaoQingChengYuan(
  qunId: string,
  inviterId: string,
  canShu: { yongHuIds: string[]; jiaoSeIds: string[] },
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; zhi_jie_jia_ru?: string[]; dai_shen_he?: string[]; shi_bai?: Array<{ id: string; yuan_yin: string }> }> {
  const quanXian = await huoQuQunQuanXian(qunId, inviterId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const { qun, shiGuanLiYuan } = quanXian
  if (!shiGuanLiYuan && qun['允许成员邀请'] === false) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const qunMing = String(qun['名称'])
  const qunZhuId = String(qun['群主ID'])
  const yaoQingRenMing = await huoQuYongHuMingCheng(inviterId)
  const zhiJieJiaRu: string[] = []
  const daiShenHe: string[] = []
  const shiBai: Array<{ id: string; yuan_yin: string }> = []
  const jiaQunFangShi = String(qun['加群方式'] || 'yanZhengXiaoXi')
  for (const yongHuId of canShu.yongHuIds) {
    if (!yanZhengUUID(yongHuId) || yongHuId === inviterId) continue
    if (await duQuZaiQunYongHuChengYuan(qunId, yongHuId)) continue
    if (!(await shiHaoYouGuanXi(inviterId, yongHuId))) {
      shiBai.push({ id: yongHuId, yuan_yin: huoQuFanYi('qunLiao', 'zhiNengYaoQingHaoYou') })
      continue
    }
    if ((await cunZaiLaHeiGuanXi(inviterId, yongHuId)) || (await cunZaiQuanJuHeiMingDanZuGe(qunId, yongHuId))) {
      shiBai.push({ id: yongHuId, yuan_yin: huoQuFanYi('qunLiao', 'beiLaHeiWuFaLaRu') })
      continue
    }
    if ((await zaiQunHeiMingDan(qunId, yongHuId)) && !shiGuanLiYuan) {
      shiBai.push({ id: yongHuId, yuan_yin: huoQuFanYi('qunLiao', 'beiQunLaHei') })
      continue
    }
    const { zongShu } = await huoQuQunChengYuanShu(qunId)
    if (zongShu >= Number(qun['成员上限'] ?? QunPeiZhi.qunZongRenShuShangXian)) {
      shiBai.push({ id: yongHuId, yuan_yin: huoQuFanYi('qunLiao', 'qunRenShuYiMan') })
      continue
    }
    await jiaRuQunChengYuan(qunId, {
      leiXing: '用户',
      yongHuId,
      jiaRuFangShi: '邀请',
      yaoQingRenId: inviterId,
    })
    const beiYaoQingMing = await huoQuYongHuMingCheng(yongHuId)
    await faSongQunXiTongXiaoXi(
      qunId,
      huoQuFanYiMiaoShu('qunLiao', 'xiTongYaoQingRuQun', { yaoQingRen: yaoQingRenMing, beiYaoQingRen: beiYaoQingMing }),
    )
    try {
      await chuangJianQunRuQunTongZhi({
        fa_song_zhe_id: inviterId,
        jie_shou_zhe_id: yongHuId,
        qun_id: qunId,
        qun_ming: qunMing,
        yao_qing_ren_ming: yaoQingRenMing,
      })
    } catch {
    }
    await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jia_ru' })
    await faSongXinChengYuanGongGaoTongZhi(qunId, qunMing, yongHuId)
    zhiJieJiaRu.push(yongHuId)
  }
  for (const jiaoSeId of canShu.jiaoSeIds) {
    if (!yanZhengUUID(jiaoSeId)) continue
    if (await duQuZaiQunJiaoSeChengYuan(qunId, jiaoSeId)) continue
    const jieGuo = await 数据库.query(
      `SELECT "ID", "用户ID", "名字", "微信昵称", "对局模式", "删除时间" FROM "角色" WHERE "ID" = $1 LIMIT 1`,
      [jiaoSeId],
    )
    const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
    if (!hang || String(hang['用户ID']) !== inviterId || hang['删除时间']) {
      shiBai.push({ id: jiaoSeId, yuan_yin: huoQuFanYi('qunLiao', 'zhiNengLaZiJiDeAi') })
      continue
    }
    if (String(hang['对局模式'] || 'putong') !== 'putong') {
      shiBai.push({ id: jiaoSeId, yuan_yin: huoQuFanYi('qunLiao', 'jinPuTongAiKeYaoQing') })
      continue
    }
    if (await cunZaiQuanJuHeiMingDanZuGe(qunId, inviterId)) {
      shiBai.push({ id: jiaoSeId, yuan_yin: huoQuFanYi('qunLiao', 'beiLaHeiWuFaLaRu') })
      continue
    }
    const { zongShu, aiShu } = await huoQuQunChengYuanShu(qunId)
    if (aiShu >= QunPeiZhi.meiQunAiShangXian) {
      shiBai.push({ id: jiaoSeId, yuan_yin: huoQuFanYi('qunLiao', 'aiRenShuChaoXian') })
      continue
    }
    if (zongShu >= Number(qun['成员上限'] ?? QunPeiZhi.qunZongRenShuShangXian)) {
      shiBai.push({ id: jiaoSeId, yuan_yin: huoQuFanYi('qunLiao', 'qunRenShuYiMan') })
      continue
    }
    const jiaoSeMing = String(hang['微信昵称'] || hang['名字'] || '')
    if (jiaQunFangShi === 'yanZhengXiaoXi') {
      const yiCun = await 数据库.query(
        `SELECT "ID" FROM "群加入申请" WHERE "群ID" = $1 AND "角色ID" = $2 AND "申请类型" = '角色' AND "状态" = 'pending' LIMIT 1`,
        [qunId, jiaoSeId],
      )
      if (yiCun.rows.length > 0) {
        shiBai.push({ id: jiaoSeId, yuan_yin: huoQuFanYi('qunLiao', 'yiTiJiaoShenQing') })
        continue
      }
      await 数据库.query(
        `INSERT INTO "群加入申请" ("群ID", "申请者ID", "申请类型", "角色ID", "邀请人ID", "验证消息") VALUES ($1, $2, '角色', $3, $2, $4)`,
        [qunId, inviterId, jiaoSeId, huoQuFanYi('qunLiao', 'aiRuQunShenQingYanZhengXiaoXi')],
      )
      const guanLiYuanIds = await huoQuQunGuanLiYuanIds(qunId)
      for (const guanLiYuanId of guanLiYuanIds) {
        try {
          await chuangJianQunShenQingTongZhi({
            fa_song_zhe_id: inviterId,
            jie_shou_zhe_id: guanLiYuanId,
            qun_id: qunId,
            qun_ming: qunMing,
            shen_qing_zhe_ming: yaoQingRenMing,
            jiao_se_ming: jiaoSeMing,
          })
        } catch {
        }
      }
      await tuiSongQunShiJian(qunId, '群申请新', { qun_id: qunId, shen_qing_zhe_ming: yaoQingRenMing, jiao_se_ming: jiaoSeMing }, [inviterId])
      daiShenHe.push(jiaoSeId)
      continue
    }
    await jiaRuQunChengYuan(qunId, {
      leiXing: '角色',
      jiaoSeId,
      jiaoSeGuiShuYongHuId: inviterId,
      jiaRuFangShi: '邀请',
      yaoQingRenId: inviterId,
    })
    await faSongQunXiTongXiaoXi(
      qunId,
      huoQuFanYiMiaoShu('qunLiao', 'xiTongYaoQingRuQun', { yaoQingRen: yaoQingRenMing, beiYaoQingRen: jiaoSeMing }),
    )
    await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jia_ru' })
    zhiJieJiaRu.push(jiaoSeId)
  }
  void qunZhuId
  return { cheng_gong: true, zhi_jie_jia_ru: zhiJieJiaRu, dai_shen_he: daiShenHe, shi_bai: shiBai }
}

export async function gouJianAiRenSheZhaiYao(
  jiaoSeId: string,
  chaKanZheId: string,
): Promise<AiRenSheZhaiYao | null> {
  const jieGuo = await 数据库.query(
    `SELECT r."ID", r."名字", r."微信昵称", r."头像", r."公开编号", r."用户ID" AS "角色用户ID", c."签名", c."签名公开"
     FROM "角色" r
     LEFT JOIN "AI资料卡" c ON c."角色ID" = r."ID"
     WHERE r."ID" = $1 LIMIT 1`,
    [jiaoSeId],
  )
  const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
  if (!hang) return null
  const qianMingGongKai = hang['签名公开'] !== false
  const qianMing =
    qianMingGongKai && typeof hang['签名'] === 'string' && hang['签名'] ? String(hang['签名']) : null
  return {
    lei_xing: 'ai',
    bian_hao: String(hang['公开编号'] || '').trim() || shengChengAiBianHao(jiaoSeId),
    wei_xin_ming: String(hang['微信昵称'] || hang['名字'] || ''),
    tou_xiang: qianMingTouXiangChuCan(hang['头像'], chaKanZheId),
    qian_ming: qianMing,
    qian_ming_gong_kai: qianMingGongKai,
    shi_zi_ji: String(hang['角色用户ID'] || '') === chaKanZheId,
  }
}

export async function huoQuQunShenQingLieBiao(
  qunId: string,
  handlerId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; lie_biao?: QunShenQingChuCan[] }> {
  const quanXian = await huoQuQunQuanXian(qunId, handlerId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const jieGuo = await 数据库.query(
    `SELECT a.*, u."用户名", u."昵称", u."头像" AS "用户头像", r."名字", r."微信昵称", r."头像" AS "角色头像"
     FROM "群加入申请" a
     LEFT JOIN "用户" u ON u."ID" = a."申请者ID"
     LEFT JOIN "角色" r ON r."ID" = a."角色ID"
     WHERE a."群ID" = $1 AND a."状态" = 'pending'
     ORDER BY a."创建时间" DESC LIMIT 100`,
    [qunId],
  )
  const lieBiao: QunShenQingChuCan[] = []
  for (const row of jieGuo.rows as Record<string, unknown>[]) {
    const leiXing = String(row['申请类型']) === '角色' ? '角色' : '用户'
    const jiaoSeId = row['角色ID'] ? String(row['角色ID']) : null
    const aiRenShe = leiXing === '角色' && jiaoSeId ? await gouJianAiRenSheZhaiYao(jiaoSeId, handlerId) : null
    const touXiangCun = leiXing === '角色' ? row['角色头像'] : row['用户头像']
    lieBiao.push({
      id: String(row['ID']),
      qun_id: String(row['群ID']),
      shen_qing_zhe_id: row['申请者ID'] ? String(row['申请者ID']) : '',
      shen_qing_zhe_ming: String(row['昵称'] || ''),
      tou_xiang: qianMingTouXiangChuSan(touXiangCun, handlerId),
      shen_qing_lei_xing: leiXing,
      jiao_se_id: jiaoSeId,
      jiao_se_ming: leiXing === '角色' ? String(row['微信昵称'] || row['名字'] || '') : '',
      yao_qing_ren_id: row['邀请人ID'] ? String(row['邀请人ID']) : null,
      yan_zheng_xiao_xi: String(row['验证消息'] || ''),
      chuang_jian_shi_jian: shiJianChuo(row['创建时间']),
      ai_ren_she: aiRenShe,
    })
  }
  return { cheng_gong: true, lie_biao: lieBiao }
}

function qianMingTouXiangChuSan(cun: unknown, userId: string): string | null {
  return qianMingTouXiangChuCan(cun, userId)
}

export async function shenPiQunShenQing(
  qunId: string,
  shenQingId: string,
  handlerId: string,
  jieGuo: 'accepted' | 'rejected',
  jiaRuHeiMingDan: boolean = false,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, handlerId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const { qun } = quanXian
  const shenQingJieGuo = await 数据库.query(
    `SELECT * FROM "群加入申请" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = 'pending' LIMIT 1`,
    [shenQingId, qunId],
  )
  const shenQing = shenQingJieGuo.rows[0] as Record<string, unknown> | undefined
  if (!shenQing) return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'shenQingBuCunZai') }
  const qunMing = String(qun['名称'])
  const shenQingZheId = String(shenQing['申请者ID'])
  const leiXing = String(shenQing['申请类型']) === '角色' ? '角色' : '用户'
  if (jieGuo === 'rejected') {
    await 数据库.query(
      `UPDATE "群加入申请" SET "状态" = 'rejected', "处理人ID" = $2, "处理时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1`,
      [shenQingId, handlerId],
    )
    if (jiaRuHeiMingDan && leiXing === '用户') {
      await 数据库.query(
        `INSERT INTO "群黑名单" ("群ID", "用户ID", "操作者ID") VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [qunId, shenQingZheId, handlerId],
      )
    }
    try {
      await chuangJianQunShenQingJieGuoTongZhi({
        fa_song_zhe_id: handlerId,
        jie_shou_zhe_id: shenQingZheId,
        qun_id: qunId,
        qun_ming: qunMing,
        jie_guo: 'rejected',
      })
    } catch {
    }
    return { cheng_gong: true }
  }
  const { zongShu, aiShu } = await huoQuQunChengYuanShu(qunId)
  if (zongShu >= Number(qun['成员上限'] ?? QunPeiZhi.qunZongRenShuShangXian)) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunRenShuYiMan') }
  }
  if (leiXing === '用户') {
    if (await zaiQunHeiMingDan(qunId, shenQingZheId)) {
      return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'beiQunLaHei') }
    }
    if (await duQuZaiQunYongHuChengYuan(qunId, shenQingZheId)) {
      await 数据库.query(
        `UPDATE "群加入申请" SET "状态" = 'accepted', "处理人ID" = $2, "处理时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1`,
        [shenQingId, handlerId],
      )
      return { cheng_gong: true }
    }
    await jiaRuQunChengYuan(qunId, {
      leiXing: '用户',
      yongHuId: shenQingZheId,
      jiaRuFangShi: shenQing['邀请人ID'] ? '邀请' : '搜索',
      yaoQingRenId: shenQing['邀请人ID'] ? String(shenQing['邀请人ID']) : null,
    })
    const ming = await huoQuYongHuMingCheng(shenQingZheId)
    await faSongQunXiTongXiaoXi(qunId, huoQuFanYiMiaoShu('qunLiao', 'xiTongJiaRuQun', { ming }))
    await faSongXinChengYuanGongGaoTongZhi(qunId, qunMing, shenQingZheId)
  } else {
    if (aiShu >= QunPeiZhi.meiQunAiShangXian) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'aiRenShuChaoXian') }
    }
    const jiaoSeId = String(shenQing['角色ID'] || '')
    const jiaoSeJieGuo = await 数据库.query(
      `SELECT "ID", "用户ID", "名字", "微信昵称", "对局模式", "删除时间" FROM "角色" WHERE "ID" = $1 LIMIT 1`,
      [jiaoSeId],
    )
    const jiaoSe = jiaoSeJieGuo.rows[0] as Record<string, unknown> | undefined
    if (!jiaoSe || jiaoSe['删除时间'] || String(jiaoSe['对局模式'] || 'putong') !== 'putong') {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'jinPuTongAiKeYaoQing') }
    }
    await jiaRuQunChengYuan(qunId, {
      leiXing: '角色',
      jiaoSeId,
      jiaoSeGuiShuYongHuId: String(jiaoSe['用户ID']),
      jiaRuFangShi: '邀请',
      yaoQingRenId: shenQing['邀请人ID'] ? String(shenQing['邀请人ID']) : shenQingZheId,
    })
    const jiaoSeMing = String(jiaoSe['微信昵称'] || jiaoSe['名字'] || '')
    await faSongQunXiTongXiaoXi(qunId, huoQuFanYiMiaoShu('qunLiao', 'xiTongAiRuQun', { ming: jiaoSeMing }))
  }
  await 数据库.query(
    `UPDATE "群加入申请" SET "状态" = 'accepted', "处理人ID" = $2, "处理时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1`,
    [shenQingId, handlerId],
  )
  try {
    await chuangJianQunShenQingJieGuoTongZhi({
      fa_song_zhe_id: handlerId,
      jie_shou_zhe_id: shenQingZheId,
      qun_id: qunId,
      qun_ming: qunMing,
      jie_guo: 'accepted',
    })
  } catch {
  }
  await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jia_ru' })
  return { cheng_gong: true }
}

export async function huoQuQunXiaoXiLieBiao(
  qunId: string,
  userId: string,
  canShu: { beforeXuHao?: number | null; afterXuHao?: number | null; limit?: number } = {},
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; lie_biao?: QunXiaoXiChuCan[]; hai_you_geng_duo?: boolean }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const xianZhi = Math.max(1, Math.min(50, canShu.limit ?? 30))
  if (canShu.afterXuHao != null) {
    const jieGuo = await 数据库.query(QunYuJu.查更新消息, [qunId, canShu.afterXuHao, xianZhi + 1])
    const hangLie = jieGuo.rows as Record<string, unknown>[]
    const haiYouGengDuo = hangLie.length > xianZhi
    const youXiao = hangLie.slice(0, xianZhi)
    const kuaiShangXiaWen = await gou块上下文(youXiao, 好友块头像(userId))
    return {
      cheng_gong: true,
      lie_biao: youXiao.map((r) => yingSheQunXiaoXi(r, userId, kuaiShangXiaWen)),
      hai_you_geng_duo: haiYouGengDuo,
    }
  }
  const jieGuo =
    canShu.beforeXuHao != null
      ? await 数据库.query(QunYuJu.查更早消息, [qunId, canShu.beforeXuHao, xianZhi + 1])
      : await 数据库.query(QunYuJu.查消息列表, [qunId, xianZhi + 1])
  const hangLie = jieGuo.rows as Record<string, unknown>[]
  const haiYouGengDuo = hangLie.length > xianZhi
  const youXiao = hangLie.slice(0, xianZhi)
  const kuaiShangXiaWen = await gou块上下文(youXiao, 好友块头像(userId))
  return {
    cheng_gong: true,
    lie_biao: youXiao.map((r) => yingSheQunXiaoXi(r, userId, kuaiShangXiaWen)).reverse(),
    hai_you_geng_duo: haiYouGengDuo,
  }
}

function geShiShengYuShiJian(haoMiao: number): string {
  const zongMiao = Math.max(1, Math.ceil(haoMiao / 1000))
  if (zongMiao >= 3600) {
    return huoQuFanYiMiaoShu('qunLiao', 'jinYanShiChangXiaoShi', { shu: Math.ceil(zongMiao / 3600) })
  }
  if (zongMiao >= 60) {
    return huoQuFanYiMiaoShu('qunLiao', 'jinYanShiChangFenZhong', { shu: Math.ceil(zongMiao / 60) })
  }
  return huoQuFanYiMiaoShu('qunLiao', 'jinYanShiChangFenZhong', { shu: 1 })
}

export async function faSongQunXiaoXi(
  qunId: string,
  userId: string,
  qingQiuTi: Record<string, unknown>,
  ip: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; xiao_xi?: QunXiaoXiChuCan }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const { qun, chengYuan, shiGuanLiYuan } = quanXian
  const jinYanZhi = chengYuan['禁言至'] ? shiJianChuo(chengYuan['禁言至']) : 0
  if (jinYanZhi > Date.now() && !shiGuanLiYuan) {
    return {
      cheng_gong: false,
      zhuang_tai_ma: 403,
      ti_shi: huoQuFanYiMiaoShu('qunLiao', 'niYiBeiJinYan', { shiJian: geShiShengYuShiJian(jinYanZhi - Date.now()) }),
    }
  }
  if (qun['全员禁言'] === true && !shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'quanYuanJinYanZhong') }
  }
  const fengJin = await chaXunZhangHaoFengJin(userId)
  if (fengJin.beiFengJin) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin') }
  }
  const yuanNeiRong = (quZiFuChuan(qingQiuTi, 'neiRong', 'nei_rong')).trim().slice(0, 500)
  const yuanLeiXing = quZiFuChuan(qingQiuTi, 'leiXing', 'lei_xing') || 'wenben'
  const yuanMeiTiId = quZiFuChuan(qingQiuTi, 'meiTiId', 'mei_ti_id') || null
  if (!QunXiaoXiLeiXingJiHe.has(yuanLeiXing)) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('tongYong', 'canShuBuHeFa') }
  }
  const tiJiaoKuaiZhi = qingQiuTi['nei_rong_kuai'] ?? qingQiuTi['neiRongKuai'] ?? qingQiuTi['内容块']
  const yuanShiBeiYongZhi = qingQiuTi['beiYongXiaoXiId'] ?? qingQiuTi['bei_yong_xiao_xi_id'] ?? qingQiuTi['被引用消息ID']
  const kuaiXieRu = await qingLi消息块XieRu(tiJiaoKuaiZhi, userId, '群消息发送')
  if (!kuaiXieRu.cheng_gong) {
    return {
      cheng_gong: false,
      zhuang_tai_ma: kuaiXieRu.zhuang_tai_ma ?? 400,
      ti_shi: kuaiXieRu.ti_shi ?? huoQuFanYi('tongYong', 'canShuBuHeFa'),
    }
  }
  const luoKuKuai = kuaiXieRu.kuai
  const jianYing = kuaiXieRu.jianYing
  const leiXing = jianYing ? jianYing.lei_xing : yuanLeiXing
  const meiTiId = jianYing ? jianYing.mei_ti_id : yuanMeiTiId
  const neiRong = jianYing ? jianYing.nei_rong : yuanNeiRong
  if (!QunXiaoXiLeiXingJiHe.has(leiXing)) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('tongYong', 'canShuBuHeFa') }
  }
  if (!neiRong && !meiTiId) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'xiaoXiWeiKong') }
  }
  const shenHeWenBen = luoKuKuai ? kuaiShenHeWenBen(luoKuKuai) : neiRong
  if (luoKuKuai === null && (leiXing !== 'wenben' || meiTiId)) {
    if (!meiTiId || !yanZhengUUID(meiTiId)) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('liaoTian', 'meiTiBiXuXianChuanShu') }
    }
    const guiShu = await yanZhengHaoYouMeiTiGuiShu(meiTiId, userId, leiXing)
    if (!guiShu.he_fa) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: guiShu.ti_shi }
    }
  }
  if (shenHeWenBen) {
    let shenHe
    try {
      shenHe = await shenHeNeiRongAnQuan(shenHeWenBen)
    } catch (cuoWu) {
      debug日志.error('群聊接口', '群消息审核异常拦截', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return { cheng_gong: false, zhuang_tai_ma: 500, ti_shi: huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu') }
    }
    if (shenHe.wei_gui) {
      if (shenHe.lei_xing !== ShenHeFuWuBuKeYongJian) {
        await jiLuZhangHaoWeiGui({
          用户ID: userId,
          ip,
          yuanYin: shenHe.li_you || shenHe.lei_xing || '内容违规',
          leiXing: '群聊天',
        })
        return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui') }
      }
      return { cheng_gong: false, zhuang_tai_ma: 500, ti_shi: huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu') }
    }
  }
  if (!neiRong && meiTiId) {
    const meiTiShenHe = await shenHeHaoYouMeiTi(meiTiId)
    if (meiTiShenHe.wei_gui) {
      if (meiTiShenHe.lei_xing !== ShenHeFuWuBuKeYongJian) {
        await jiLuZhangHaoWeiGui({
          用户ID: userId,
          ip,
          yuanYin: meiTiShenHe.li_you || meiTiShenHe.lei_xing || '媒体违规',
          leiXing: '群媒体',
        })
        return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui') }
      }
      return { cheng_gong: false, zhuang_tai_ma: 500, ti_shi: huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu') }
    }
  }
  let beiYongId: string | null = null
  if (yuanShiBeiYongZhi != null && yuanShiBeiYongZhi !== '') {
    if (typeof yuanShiBeiYongZhi !== 'string' || !yanZhengUUID(yuanShiBeiYongZhi)) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('liaoTian', 'yinYongXiaoXiFeiFa') }
    }
    const beiYongJieGuo = await 数据库.query(
      `SELECT "群ID", "撤回" FROM "群消息" WHERE "ID" = $1 LIMIT 1`,
      [yuanShiBeiYongZhi],
    )
    const beiYongHang = beiYongJieGuo.rows[0] as Record<string, unknown> | undefined
    if (!beiYongHang) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('liaoTian', 'yinYongXiaoXiBuCunZai') }
    }
    if (String(beiYongHang['群ID']) !== qunId) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('liaoTian', 'yinYongXiaoXiHuiHuaBuFu') }
    }
    if (beiYongHang['撤回'] === true) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('liaoTian', 'yinYongXiaoXiYiCheHui') }
    }
    beiYongId = yuanShiBeiYongZhi
  }
  const tiJiYongHuBiaoShi = quZiFuChuanShuZu(qingQiuTi, 'tiJiYongHuIds', 'ti_ji_yong_hu_ids', '提及用户IDs')
  const tiJiJiaoSeBiaoShi = quZiFuChuanShuZu(qingQiuTi, 'tiJiJiaoSeIds', 'ti_ji_jiao_se_ids', '提及角色IDs')
  const tiJiQuanTi = quBuErZhi(qingQiuTi, 'tiJiQuanTi', 'ti_ji_quan_ti', '提及全体')
  const heFaTiJiYongHuIds: string[] = []
  for (const biaoShi of tiJiYongHuBiaoShi) {
    const tiJiId = await guiYiHuaYongHuBiaoShi(biaoShi)
    if (tiJiId && !heFaTiJiYongHuIds.includes(tiJiId) && (await duQuZaiQunYongHuChengYuan(qunId, tiJiId))) {
      heFaTiJiYongHuIds.push(tiJiId)
    }
  }
  const heFaTiJiJiaoSeIds: string[] = []
  for (const biaoShi of tiJiJiaoSeBiaoShi) {
    const tiJiId = await guiYiHuaJiaoSeBiaoShi(biaoShi)
    if (tiJiId && !heFaTiJiJiaoSeIds.includes(tiJiId) && (await duQuZaiQunJiaoSeChengYuan(qunId, tiJiId))) {
      heFaTiJiJiaoSeIds.push(tiJiId)
    }
  }
  if (tiJiQuanTi && !shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'tiJiQuanTiWuQuanXian') }
  }
  if (tiJiQuanTi) {
    const riQi = dangQianBeiJingRiQi()
    const jian = `qun:at_all:${qunId}:${riQi}`
    try {
      const yiYong = Number((await redis.get(jian)) ?? 0)
      if (yiYong >= QunPeiZhi.meiQunMeiRiTiJiQuanTiShangXian) {
        return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'tiJiQuanTiPinFan') }
      }
    } catch {
    }
  }
  const chaRu = await 数据库.query(
    `INSERT INTO "群消息" ("群ID", "发送者类型", "发送者用户ID", "内容", "类型", "媒体ID", "内容块", "被引用消息ID", "提及用户IDs", "提及角色IDs", "提及全体")
     VALUES ($1, '用户', $2, $3, $4, $5, $6::jsonb, $7, $8::uuid[], $9::uuid[], $10)
     RETURNING "ID", "序号", "创建时间"`,
    [
      qunId,
      userId,
      neiRong,
      leiXing,
      meiTiId || null,
      luoKuKuai ? JSON.stringify(luoKuKuai) : null,
      beiYongId,
      heFaTiJiYongHuIds,
      heFaTiJiJiaoSeIds,
      tiJiQuanTi,
    ],
  )
  const xiaoXiId = String(chaRu.rows[0]['ID'])
  if (tiJiQuanTi) {
    const riQi = dangQianBeiJingRiQi()
    const jian = `qun:at_all:${qunId}:${riQi}`
    try {
      const ci = await redis.incr(jian)
      if (ci === 1) await redis.expire(jian, 2 * 24 * 60 * 60)
    } catch {
    }
  }
  const wanZheng = await 查单条群消息(xiaoXiId)
  if (!wanZheng) {
    return { cheng_gong: false, zhuang_tai_ma: 500, ti_shi: huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu') }
  }
  const kuaiShangXiaWen = await gou块上下文([wanZheng], 好友块头像(userId))
  const xiaoXiChuCan = yingSheQunXiaoXi(wanZheng, userId, kuaiShangXiaWen)
  await tuiSongQunXiaoXi(qunId, wanZheng)
  const qunMing = String(qun['名称'])
  const faSongZheMing = await huoQuYongHuMingCheng(userId)
  const chengYuanIds = await huoQuQunYongHuChengYuanIds(qunId)
  if (tiJiQuanTi) {
    for (const chengYuanId of chengYuanIds) {
      if (chengYuanId === userId) continue
      try {
        await chuangJianQunTiJiTongZhi({
          fa_song_zhe_id: userId,
          jie_shou_zhe_id: chengYuanId,
          qun_id: qunId,
          qun_ming: qunMing,
          fa_song_zhe_ming: faSongZheMing,
          quan_ti: true,
        })
      } catch {
      }
    }
  } else {
    for (const tiJiId of heFaTiJiYongHuIds) {
      if (tiJiId === userId) continue
      try {
        await chuangJianQunTiJiTongZhi({
          fa_song_zhe_id: userId,
          jie_shou_zhe_id: tiJiId,
          qun_id: qunId,
          qun_ming: qunMing,
          fa_song_zhe_ming: faSongZheMing,
          quan_ti: false,
        })
      } catch {
      }
    }
  }
  try {
    const qiangZhiKaiJieGuo = await 数据库.query(
      `SELECT "用户ID" FROM "通知偏好" WHERE "对象类型" = 'qun' AND "对象ID" = $1 AND "状态" = 'qiangZhiKai'`,
      [qunId],
    )
    const qiangZhiKaiIds = new Set(qiangZhiKaiJieGuo.rows.map((r) => String(r['用户ID'])))
    for (const chengYuanId of chengYuanIds) {
      if (chengYuanId === userId || !qiangZhiKaiIds.has(chengYuanId)) continue
      await chuangJianQunXiaoXiTongZhi({
        fa_song_zhe_id: userId,
        jie_shou_zhe_id: chengYuanId,
        qun_id: qunId,
        qun_ming: qunMing,
        fa_song_zhe_ming: faSongZheMing,
        nei_rong: neiRong,
      })
    }
  } catch {
  }
  void chuLiQunAiChuFa(qunId, xiaoXiId, userId).catch(() => undefined)
  return { cheng_gong: true, xiao_xi: xiaoXiChuCan }
}

export async function cheHuiQunXiaoXi(
  qunId: string,
  xiaoXiId: string,
  userId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const jieGuo = await 数据库.query(
    `SELECT "ID", "群ID", "发送者类型", "发送者用户ID", "发送者角色ID", "类型", "撤回", "创建时间" FROM "群消息" WHERE "ID" = $1 LIMIT 1`,
    [xiaoXiId],
  )
  const xiaoXi = jieGuo.rows[0] as Record<string, unknown> | undefined
  if (!xiaoXi || String(xiaoXi['群ID']) !== qunId) {
    return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
  }
  if (xiaoXi['撤回'] === true) return { cheng_gong: true }
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const shiBenRen = String(xiaoXi['发送者类型']) === '用户' && String(xiaoXi['发送者用户ID'] || '') === userId
  const chuangJianShiJian = shiJianChuo(xiaoXi['创建时间'])
  let shiGuanLiYuanCheHui = false
  if (shiBenRen) {
    if (Date.now() - chuangJianShiJian > huoQuCheHuiShiXianHaoMiao(xiaoXi['类型'])) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'cheHuiChaoShi') }
    }
  } else if (quanXian.shiGuanLiYuan && String(xiaoXi['发送者类型']) !== '系统') {
    if (Date.now() - chuangJianShiJian > QunPeiZhi.guanLiYuanCheHuiHaoMiao) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'cheHuiChaoShi') }
    }
    shiGuanLiYuanCheHui = true
  } else {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQuanXianCheHui') }
  }
  await 数据库.query(
    `UPDATE "群消息" SET "撤回" = TRUE, "撤回者ID" = $2, "撤回时间" = NOW() WHERE "ID" = $1 AND "撤回" = FALSE`,
    [xiaoXiId, userId],
  )
  let beiCheHuiZheMing = ''
  if (shiGuanLiYuanCheHui) {
    const wanZheng = await 查单条群消息(xiaoXiId)
    beiCheHuiZheMing = wanZheng ? quMingCheng(wanZheng) : ''
    const xiTongWen = huoQuFanYiMiaoShu('qunLiao', 'xiTongGuanLiYuanCheHui', { ming: beiCheHuiZheMing })
    await faSongQunXiTongXiaoXi(qunId, xiTongWen)
  }
  await tuiSongQunShiJian(qunId, '群消息撤回', {
    qun_id: qunId,
    xiao_xi_id: xiaoXiId,
    che_hui_zhe_id: userId,
    shi_guan_li_yuan: shiGuanLiYuanCheHui,
    bei_che_hui_zhe_ming: beiCheHuiZheMing,
  })
  return { cheng_gong: true }
}

export async function chongBianQunYuanWen(
  qunId: string,
  xiaoXiId: string,
  userId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; yuan_wen?: string }> {
  const jieGuo = await 数据库.query(
    `SELECT "群ID", "发送者类型", "发送者用户ID", "类型", "内容", "内容块", "撤回", "创建时间" FROM "群消息" WHERE "ID" = $1 LIMIT 1`,
    [xiaoXiId],
  )
  const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
  if (!hang || String(hang['群ID']) !== qunId) {
    return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
  }
  if (String(hang['发送者类型']) !== '用户' || String(hang['发送者用户ID'] || '') !== userId) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  if (hang['撤回'] !== true) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'cheHuiChaoShi') }
  }
  const leiXing = String(hang['类型'] ?? '')
  if (leiXing !== 'wenben' && leiXing !== 'tuPian') {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'cheHuiChaoShi') }
  }
  if (Date.now() - shiJianChuo(hang['创建时间']) > huoQuCheHuiShiXianHaoMiao(leiXing)) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'cheHuiChaoShi') }
  }
  let yuanWen = ''
  if (leiXing === 'tuPian') {
    const kuaiLieBiao = Array.isArray(hang['内容块']) ? (hang['内容块'] as unknown[]) : []
    yuanWen = kuaiLieBiao
      .filter((xiang): xiang is Record<string, unknown> => typeof xiang === 'object' && xiang !== null && (xiang as Record<string, unknown>)['lei_xing'] === 'wenzi')
      .map((xiang) => (typeof xiang['nei_rong'] === 'string' ? xiang['nei_rong'] : ''))
      .filter((wenZi) => wenZi !== '')
      .join('\n')
  } else {
    yuanWen = String(hang['内容'] ?? '')
  }
  return { cheng_gong: true, yuan_wen: yuanWen }
}

export async function biaoJiQunYiDu(
  qunId: string,
  userId: string,
  xuHao: number,
): Promise<{ cheng_gong: boolean }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false }
  const anQuanXuHao = Math.max(0, Math.floor(xuHao))
  await 数据库.query(
    `UPDATE "群成员" SET "最后已读序号" = GREATEST("最后已读序号", $3) WHERE "群ID" = $1 AND "用户ID" = $2 AND "成员类型" = '用户' AND "状态" = '在群'`,
    [qunId, userId, anQuanXuHao],
  )
  try {
    await 数据库.query(
      `UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "接收者ID" = $1 AND "类型" = 'qunTiJi' AND "目标ID" = $2 AND "已读" = false`,
      [userId, qunId],
    )
  } catch {
  }
  return { cheng_gong: true }
}

export async function qingLiSuoYouQunWeiDu(userId: string): Promise<number> {
  const tongJi = await 数据库.query(
    `SELECT COALESCE(SUM(CASE WHEN m."免打扰" THEN 0 ELSE (
       SELECT COUNT(*) FROM "群消息" gm
       WHERE gm."群ID" = m."群ID" AND gm."序号" > m."最后已读序号"
         AND gm."发送者用户ID" IS DISTINCT FROM $1 AND gm."类型" <> 'xiTong' AND gm."撤回" = FALSE
     ) END), 0)::int AS "wei_du_shu"
     FROM "群成员" m
     JOIN "群" g ON g."ID" = m."群ID" AND g."解散时间" IS NULL
     WHERE m."用户ID" = $1 AND m."成员类型" = '用户' AND m."状态" = '在群'`,
    [userId],
  )
  const weiDuShu = Number(tongJi.rows[0]?.wei_du_shu ?? 0)
  await 数据库.query(
    `UPDATE "群成员" m
     SET "最后已读序号" = GREATEST(
       m."最后已读序号",
       COALESCE((SELECT MAX(gm."序号") FROM "群消息" gm WHERE gm."群ID" = m."群ID"), 0)
     )
     FROM "群" g
     WHERE g."ID" = m."群ID" AND g."解散时间" IS NULL
       AND m."用户ID" = $1 AND m."成员类型" = '用户' AND m."状态" = '在群'`,
    [userId],
  )
  try {
    await 数据库.query(
      `UPDATE "通知" SET "已读" = true, "已读时间" = NOW() WHERE "接收者ID" = $1 AND "类型" = 'qunTiJi' AND "已读" = false`,
      [userId],
    )
  } catch {
  }
  return weiDuShu
}

export async function shangChuanQunMeiTi(
  qunId: string,
  userId: string,
  liu: Readable,
  yuanShiWenJianMing: string,
  mime: string,
  leiBie: string,
  shiChangHaoMiao?: number | null,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; jie_guo?: Record<string, unknown> }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const fengJin = await chaXunZhangHaoFengJin(userId)
  if (fengJin.beiFengJin) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin') }
  }
  if (!shiHaoYouShangChuanLeiBie(leiBie)) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('liaoTian', 'meiTiLeiXingFeiFa') }
  }
  const jieGuo = await liuShiBaoCunMeiTi(liu, yuanShiWenJianMing, mime, leiBie, userId, shiChangHaoMiao)
  return { cheng_gong: true, jie_guo: jieGuo as unknown as Record<string, unknown> }
}

export async function faBuQunGongGao(
  qunId: string,
  operatorId: string,
  qingQiuTi: Record<string, unknown>,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; gong_gao?: QunGongGaoChuCan }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const neiRong = quZiFuChuan(qingQiuTi, 'neiRong', 'nei_rong', '内容').trim()
  if (!neiRong) return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'gongGaoWeiKong') }
  if (Array.from(neiRong).length > QunPeiZhi.gongGaoZuiDaZiFu) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'gongGaoGuoChang') }
  }
  const shenHe = await shenHeNeiRongAnQuan(neiRong)
  if (shenHe.wei_gui) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui') }
  }
  const zhiDing = quBuErZhi(qingQiuTi, 'zhiDing', 'zhi_ding', '置顶')
  const xuYaoQueRen = quBuErZhi(qingQiuTi, 'xuYaoQueRen', 'xu_yao_que_ren', '需确认')
  const faSongGeiXinChengYuan = quBuErZhi(qingQiuTi, 'faSongGeiXinChengYuan', 'fa_song_gei_xin_cheng_yuan', '发送给新成员')
  if (zhiDing) {
    await 数据库.query(
      `UPDATE "群公告" SET "置顶" = FALSE, "更新时间" = NOW() WHERE "群ID" = $1 AND "置顶" = TRUE AND "删除时间" IS NULL`,
      [qunId],
    )
  }
  if (faSongGeiXinChengYuan) {
    await 数据库.query(
      `UPDATE "群公告" SET "发送给新成员" = FALSE, "更新时间" = NOW() WHERE "群ID" = $1 AND "发送给新成员" = TRUE AND "删除时间" IS NULL`,
      [qunId],
    )
  }
  const chaRu = await 数据库.query(
    `INSERT INTO "群公告" ("群ID", "发布者ID", "内容", "置顶", "需确认", "发送给新成员") VALUES ($1, $2, $3, $4, $5, $6) RETURNING "ID"`,
    [qunId, operatorId, neiRong, zhiDing, xuYaoQueRen, faSongGeiXinChengYuan],
  )
  const gongGaoId = String(chaRu.rows[0]['ID'])
  const qunMing = String(quanXian.qun['名称'])
  const faBuZheMing = await huoQuYongHuMingCheng(operatorId)
  await faSongQunXiTongXiaoXi(
    qunId,
    huoQuFanYiMiaoShu('qunLiao', 'xiTongFaBuGongGao', { ming: faBuZheMing, zhaiYao: neiRong.slice(0, 50) }),
  )
  const chengYuanIds = await huoQuQunYongHuChengYuanIds(qunId)
  for (const chengYuanId of chengYuanIds) {
    try {
      await chuangJianQunGongGaoTongZhi({
        fa_song_zhe_id: operatorId,
        jie_shou_zhe_id: chengYuanId,
        qun_id: qunId,
        qun_ming: qunMing,
        zhai_yao: neiRong.slice(0, 50),
      })
    } catch {
    }
  }
  await tuiSongQunShiJian(qunId, '群公告新', { qun_id: qunId, dong_zuo: 'fa_bu', gong_gao_id: gongGaoId })
  const lieBiao = await huoQuQunGongGaoLieBiao(qunId, operatorId)
  const gongGao = lieBiao.find((x) => x.id === gongGaoId) ?? null
  return { cheng_gong: true, gong_gao: gongGao ?? undefined }
}

export async function bianJiQunGongGao(
  qunId: string,
  gongGaoId: string,
  operatorId: string,
  qingQiuTi: Record<string, unknown>,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const jieGuo = await 数据库.query(
    `SELECT * FROM "群公告" WHERE "ID" = $1 AND "群ID" = $2 AND "删除时间" IS NULL LIMIT 1`,
    [gongGaoId, qunId],
  )
  const hang = jieGuo.rows[0] as Record<string, unknown> | undefined
  if (!hang) return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'gongGaoBuCunZai') }
  let neiRong = String(hang['内容'] || '')
  if (qingQiuTi['neiRong'] !== undefined || qingQiuTi['nei_rong'] !== undefined || qingQiuTi['内容'] !== undefined) {
    neiRong = quZiFuChuan(qingQiuTi, 'neiRong', 'nei_rong', '内容').trim()
    if (!neiRong) return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'gongGaoWeiKong') }
    if (Array.from(neiRong).length > QunPeiZhi.gongGaoZuiDaZiFu) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'gongGaoGuoChang') }
    }
    const shenHe = await shenHeNeiRongAnQuan(neiRong)
    if (shenHe.wei_gui) {
      return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui') }
    }
  }
  const zhiDing =
    qingQiuTi['zhiDing'] !== undefined || qingQiuTi['zhi_ding'] !== undefined || qingQiuTi['置顶'] !== undefined
      ? quBuErZhi(qingQiuTi, 'zhiDing', 'zhi_ding', '置顶')
      : hang['置顶'] === true
  const xuYaoQueRen =
    qingQiuTi['xuYaoQueRen'] !== undefined || qingQiuTi['xu_yao_que_ren'] !== undefined || qingQiuTi['需确认'] !== undefined
      ? quBuErZhi(qingQiuTi, 'xuYaoQueRen', 'xu_yao_que_ren', '需确认')
      : hang['需确认'] === true
  const faSongGeiXinChengYuan =
    qingQiuTi['faSongGeiXinChengYuan'] !== undefined ||
    qingQiuTi['fa_song_gei_xin_cheng_yuan'] !== undefined ||
    qingQiuTi['发送给新成员'] !== undefined
      ? quBuErZhi(qingQiuTi, 'faSongGeiXinChengYuan', 'fa_song_gei_xin_cheng_yuan', '发送给新成员')
      : hang['发送给新成员'] === true
  if (zhiDing && hang['置顶'] !== true) {
    await 数据库.query(
      `UPDATE "群公告" SET "置顶" = FALSE, "更新时间" = NOW() WHERE "群ID" = $1 AND "置顶" = TRUE AND "删除时间" IS NULL AND "ID" <> $2`,
      [qunId, gongGaoId],
    )
  }
  if (faSongGeiXinChengYuan && hang['发送给新成员'] !== true) {
    await 数据库.query(
      `UPDATE "群公告" SET "发送给新成员" = FALSE, "更新时间" = NOW() WHERE "群ID" = $1 AND "发送给新成员" = TRUE AND "删除时间" IS NULL AND "ID" <> $2`,
      [qunId, gongGaoId],
    )
  }
  await 数据库.query(
    `UPDATE "群公告" SET "内容" = $2, "置顶" = $3, "需确认" = $4, "发送给新成员" = $5, "更新时间" = NOW() WHERE "ID" = $1`,
    [gongGaoId, neiRong, zhiDing, xuYaoQueRen, faSongGeiXinChengYuan],
  )
  await tuiSongQunShiJian(qunId, '群公告新', { qun_id: qunId, dong_zuo: 'bian_ji', gong_gao_id: gongGaoId })
  return { cheng_gong: true }
}

export async function shanChuQunGongGao(
  qunId: string,
  gongGaoId: string,
  operatorId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const jieGuo = await 数据库.query(
    `UPDATE "群公告" SET "删除时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1 AND "群ID" = $2 AND "删除时间" IS NULL RETURNING "ID"`,
    [gongGaoId, qunId],
  )
  if (!jieGuo.rows.length) {
    return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'gongGaoBuCunZai') }
  }
  await tuiSongQunShiJian(qunId, '群公告新', { qun_id: qunId, dong_zuo: 'shan_chu', gong_gao_id: gongGaoId })
  return { cheng_gong: true }
}

export async function queRenQunGongGao(
  qunId: string,
  gongGaoId: string,
  userId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; que_ren_shu?: number }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const jieGuo = await 数据库.query(
    `SELECT "ID" FROM "群公告" WHERE "ID" = $1 AND "群ID" = $2 AND "删除时间" IS NULL LIMIT 1`,
    [gongGaoId, qunId],
  )
  if (!jieGuo.rows.length) {
    return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'gongGaoBuCunZai') }
  }
  await 数据库.query(
    `INSERT INTO "群公告确认" ("公告ID", "用户ID") VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [gongGaoId, userId],
  )
  const shuJieGuo = await 数据库.query(
    `SELECT COUNT(*) AS "que_ren_shu" FROM "群公告确认" WHERE "公告ID" = $1`,
    [gongGaoId],
  )
  return { cheng_gong: true, que_ren_shu: Number(shuJieGuo.rows[0]?.['que_ren_shu'] ?? 0) }
}

export async function gengXinQunZiLiao(
  qunId: string,
  operatorId: string,
  qingQiuTi: Record<string, unknown>,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const qun = quanXian.qun
  const yuanMing = String(qun['名称'] || '')
  let mingCheng = yuanMing
  if (qingQiuTi['mingCheng'] !== undefined || qingQiuTi['ming_cheng'] !== undefined || qingQiuTi['名称'] !== undefined) {
    mingCheng = quZiFuChuan(qingQiuTi, 'mingCheng', 'ming_cheng', '名称').trim()
    if (Array.from(mingCheng).length < 1 || Array.from(mingCheng).length > QunPeiZhi.qunMingZuiDaZiFu) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunMingBuHeFa') }
    }
  }
  let jianJie = String(qun['简介'] || '')
  if (qingQiuTi['jianJie'] !== undefined || qingQiuTi['jian_jie'] !== undefined || qingQiuTi['简介'] !== undefined) {
    jianJie = quZiFuChuan(qingQiuTi, 'jianJie', 'jian_jie', '简介').trim()
    if (Array.from(jianJie).length > QunPeiZhi.jianJieZuiDaZiFu) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'jianJieGuoChang') }
    }
  }
  let jiaQunFangShi = String(qun['加群方式'] || 'yanZhengXiaoXi')
  if (qingQiuTi['jiaQunFangShi'] !== undefined || qingQiuTi['jia_qun_fang_shi'] !== undefined || qingQiuTi['加群方式'] !== undefined) {
    const xinFangShi = quZiFuChuan(qingQiuTi, 'jiaQunFangShi', 'jia_qun_fang_shi', '加群方式')
    if (!shiQunJiaQunFangShi(xinFangShi)) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunJiaQunFangShiFeiFa') }
    }
    jiaQunFangShi = xinFangShi
  }
  let yanZhengWenTi = String(qun['验证问题'] || '')
  let yanZhengDaAn = String(qun['验证答案'] || '')
  if (qingQiuTi['yanZhengWenTi'] !== undefined || qingQiuTi['yan_zheng_wen_ti'] !== undefined || qingQiuTi['验证问题'] !== undefined) {
    yanZhengWenTi = quZiFuChuan(qingQiuTi, 'yanZhengWenTi', 'yan_zheng_wen_ti', '验证问题').trim()
  }
  if (qingQiuTi['yanZhengDaAn'] !== undefined || qingQiuTi['yan_zheng_da_an'] !== undefined || qingQiuTi['验证答案'] !== undefined) {
    yanZhengDaAn = quZiFuChuan(qingQiuTi, 'yanZhengDaAn', 'yan_zheng_da_an', '验证答案').trim()
  }
  if (Array.from(yanZhengWenTi).length > QunPeiZhi.yanZhengWenTiZuiDaZiFu || Array.from(yanZhengDaAn).length > QunPeiZhi.yanZhengDaAnZuiDaZiFu) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('tongYong', 'canShuBuHeFa') }
  }
  if (jiaQunFangShi === 'wenTiYanZheng' && (!yanZhengWenTi || !yanZhengDaAn)) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunYanZhengWenTiBiXu') }
  }
  const yunXuChengYuanYaoQing =
    qingQiuTi['yunXuChengYuanYaoQing'] !== undefined ||
    qingQiuTi['yun_xu_cheng_yuan_yao_qing'] !== undefined ||
    qingQiuTi['允许成员邀请'] !== undefined
      ? quBuErZhi(qingQiuTi, 'yunXuChengYuanYaoQing', 'yun_xu_cheng_yuan_yao_qing', '允许成员邀请')
      : qun['允许成员邀请'] !== false
  const keBeiSouSuo =
    qingQiuTi['keBeiSouSuo'] !== undefined || qingQiuTi['ke_bei_sou_suo'] !== undefined || qingQiuTi['可被搜索'] !== undefined
      ? quBuErZhi(qingQiuTi, 'keBeiSouSuo', 'ke_bei_sou_suo', '可被搜索')
      : qun['可被搜索'] !== false
  const jinZhiGaiQunNiCheng =
    qingQiuTi['jinZhiGaiQunNiCheng'] !== undefined ||
    qingQiuTi['jin_zhi_gai_qun_ni_cheng'] !== undefined ||
    qingQiuTi['禁止成员改群昵称'] !== undefined
      ? quBuErZhi(qingQiuTi, 'jinZhiGaiQunNiCheng', 'jin_zhi_gai_qun_ni_cheng', '禁止成员改群昵称')
      : qun['禁止成员改群昵称'] === true
  if (mingCheng !== yuanMing) {
    const mingShenHe = await shenHeNeiRongAnQuan(mingCheng)
    if (mingShenHe.wei_gui) {
      if (mingShenHe.lei_xing !== ShenHeFuWuBuKeYongJian) {
        return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui') }
      }
      return { cheng_gong: false, zhuang_tai_ma: 500, ti_shi: huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu') }
    }
  }
  await 数据库.query(
    `UPDATE "群" SET "名称" = $2, "简介" = $3, "加群方式" = $4, "验证问题" = $5, "验证答案" = $6, "允许成员邀请" = $7, "可被搜索" = $8, "禁止成员改群昵称" = $9, "更新时间" = NOW() WHERE "ID" = $1`,
    [qunId, mingCheng, jianJie, jiaQunFangShi, yanZhengWenTi, yanZhengDaAn, yunXuChengYuanYaoQing, keBeiSouSuo, jinZhiGaiQunNiCheng],
  )
  if (mingCheng !== yuanMing) {
    await faSongQunXiTongXiaoXi(qunId, huoQuFanYiMiaoShu('qunLiao', 'xiTongGaiQunMing', { ming: mingCheng }))
  }
  await tuiSongQunShiJian(qunId, '群资料变更', { qun_id: qunId, dong_zuo: 'geng_xin' })
  return { cheng_gong: true }
}

export async function gengXinQunTouXiang(
  qunId: string,
  operatorId: string,
  touXiang: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  await 数据库.query(`UPDATE "群" SET "头像" = $2, "更新时间" = NOW() WHERE "ID" = $1`, [qunId, touXiang])
  await tuiSongQunShiJian(qunId, '群资料变更', { qun_id: qunId, dong_zuo: 'tou_xiang' })
  return { cheng_gong: true }
}

export async function sheZhiQunChengYuanJiaoSe(
  qunId: string,
  operatorId: string,
  chengYuanId: string,
  jiaoSe: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiQunZhu) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'qunZhuCaiKeSheZhiGuanLi') }
  }
  if (jiaoSe !== '管理员' && jiaoSe !== '成员') {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('tongYong', 'canShuBuHeFa') }
  }
  const muBiaoJieGuo = await 数据库.query(
    `SELECT * FROM "群成员" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = '在群' LIMIT 1`,
    [chengYuanId, qunId],
  )
  const muBiao = muBiaoJieGuo.rows[0] as Record<string, unknown> | undefined
  if (!muBiao) return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
  if (String(muBiao['成员类型']) !== '用户') {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'zhuanRangMuBiaoFeiFa') }
  }
  if (String(muBiao['角色']) === '群主' || String(muBiao['用户ID']) === String(quanXian.qun['群主ID'])) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'buNengCaoZuoQunZhu') }
  }
  await 数据库.query(`UPDATE "群成员" SET "角色" = $2 WHERE "ID" = $1`, [chengYuanId, jiaoSe])
  const ming = await huoQuYongHuMingCheng(String(muBiao['用户ID']))
  await faSongQunXiTongXiaoXi(
    qunId,
    huoQuFanYiMiaoShu('qunLiao', jiaoSe === '管理员' ? 'xiTongSheZhiGuanLi' : 'xiTongQuXiaoGuanLi', { ming }),
  )
  await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jiao_se' })
  return { cheng_gong: true }
}

export async function sheZhiQunChengYuanJinYan(
  qunId: string,
  operatorId: string,
  chengYuanId: string,
  miao: number,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const muBiaoJieGuo = await 数据库.query(
    `SELECT * FROM "群成员" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = '在群' LIMIT 1`,
    [chengYuanId, qunId],
  )
  const muBiao = muBiaoJieGuo.rows[0] as Record<string, unknown> | undefined
  if (!muBiao) return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
  if (String(muBiao['成员类型']) === '用户') {
    if (String(muBiao['角色']) === '群主' || String(muBiao['用户ID']) === String(quanXian.qun['群主ID'])) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'buNengCaoZuoQunZhu') }
    }
    if (String(muBiao['角色']) === '管理员') {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'buNengJinYanGuanLiYuan') }
    }
  }
  const anQuanMiao = Math.max(0, Math.min(QunPeiZhi.jinYanZuiChangHaoMiao / 1000, Math.floor(miao)))
  let ming = ''
  if (String(muBiao['成员类型']) === '用户') {
    ming = await huoQuYongHuMingCheng(String(muBiao['用户ID']))
  } else {
    const jiaoSeJieGuo = await 数据库.query(`SELECT "名字", "微信昵称" FROM "角色" WHERE "ID" = $1 LIMIT 1`, [String(muBiao['角色ID'])])
    const jiaoSeHang = jiaoSeJieGuo.rows[0] as Record<string, unknown> | undefined
    ming = String(jiaoSeHang?.['微信昵称'] || jiaoSeHang?.['名字'] || '')
  }
  if (anQuanMiao === 0) {
    await 数据库.query(`UPDATE "群成员" SET "禁言至" = NULL WHERE "ID" = $1`, [chengYuanId])
    await faSongQunXiTongXiaoXi(qunId, huoQuFanYiMiaoShu('qunLiao', 'xiTongJieChuJinYan', { ming }))
  } else {
    const jieZhi = new Date(Date.now() + anQuanMiao * 1000).toISOString()
    await 数据库.query(`UPDATE "群成员" SET "禁言至" = $2 WHERE "ID" = $1`, [chengYuanId, jieZhi])
    await faSongQunXiTongXiaoXi(
      qunId,
      huoQuFanYiMiaoShu('qunLiao', 'xiTongJinYan', { ming, shiJian: geShiShengYuShiJian(anQuanMiao * 1000) }),
    )
  }
  await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jin_yan' })
  return { cheng_gong: true }
}

export async function yiChuQunChengYuan(
  qunId: string,
  operatorId: string,
  chengYuanId: string,
  jiaRuHeiMingDan: boolean,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const muBiaoJieGuo = await 数据库.query(
    `SELECT * FROM "群成员" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = '在群' LIMIT 1`,
    [chengYuanId, qunId],
  )
  const muBiao = muBiaoJieGuo.rows[0] as Record<string, unknown> | undefined
  if (!muBiao) return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
  const leiXing = String(muBiao['成员类型'])
  if (leiXing === '用户') {
    if (!quanXian.shiGuanLiYuan) {
      return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
    }
    if (String(muBiao['角色']) === '群主' || String(muBiao['用户ID']) === String(quanXian.qun['群主ID'])) {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'buNengCaoZuoQunZhu') }
    }
  } else {
    const shiWoDeAi = String(muBiao['角色归属用户ID'] || '') === operatorId
    if (!quanXian.shiGuanLiYuan && !shiWoDeAi) {
      return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
    }
  }
  await 数据库.query(
    `UPDATE "群成员" SET "状态" = '被移出', "离开时间" = NOW() WHERE "ID" = $1`,
    [chengYuanId],
  )
  const qunMing = String(quanXian.qun['名称'])
  let ming = ''
  if (leiXing === '用户') {
    const muBiaoYongHuId = String(muBiao['用户ID'])
    ming = await huoQuYongHuMingCheng(muBiaoYongHuId)
    if (jiaRuHeiMingDan) {
      await 数据库.query(
        `INSERT INTO "群黑名单" ("群ID", "用户ID", "操作者ID") VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [qunId, muBiaoYongHuId, operatorId],
      )
    }
    try {
      await chuangJianQunBeiYiChuTongZhi({
        fa_song_zhe_id: operatorId,
        jie_shou_zhe_id: muBiaoYongHuId,
        qun_id: qunId,
        qun_ming: qunMing,
      })
    } catch {
    }
  } else {
    const jiaoSeJieGuo = await 数据库.query(`SELECT "名字", "微信昵称" FROM "角色" WHERE "ID" = $1 LIMIT 1`, [String(muBiao['角色ID'])])
    const jiaoSeHang = jiaoSeJieGuo.rows[0] as Record<string, unknown> | undefined
    ming = String(jiaoSeHang?.['微信昵称'] || jiaoSeHang?.['名字'] || '')
  }
  await faSongQunXiTongXiaoXi(qunId, huoQuFanYiMiaoShu('qunLiao', 'xiTongYiChu', { ming }))
  await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'yi_chu' })
  return { cheng_gong: true }
}

export async function sheZhiQunNiCheng(
  qunId: string,
  userId: string,
  niCheng: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  if (quanXian.qun['禁止成员改群昵称'] === true && !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'jinZhiGaiQunNiCheng') }
  }
  const qing = niCheng.trim()
  if (Array.from(qing).length > QunPeiZhi.qunNiChengZuiDaZiFu) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunNiChengGuoChang') }
  }
  await 数据库.query(
    `UPDATE "群成员" SET "群昵称" = $3 WHERE "群ID" = $1 AND "用户ID" = $2 AND "成员类型" = '用户' AND "状态" = '在群'`,
    [qunId, userId, qing],
  )
  await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'ni_cheng' })
  return { cheng_gong: true }
}

export async function sheZhiWoDeQunSheZhi(
  qunId: string,
  userId: string,
  qingQiuTi: Record<string, unknown>,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const chengYuan = quanXian.chengYuan
  const zhiDing =
    qingQiuTi['zhiDing'] !== undefined || qingQiuTi['zhi_ding'] !== undefined || qingQiuTi['置顶'] !== undefined
      ? quBuErZhi(qingQiuTi, 'zhiDing', 'zhi_ding', '置顶')
      : chengYuan['置顶'] === true
  const mianDaRao =
    qingQiuTi['mianDaRao'] !== undefined || qingQiuTi['mian_da_rao'] !== undefined || qingQiuTi['免打扰'] !== undefined
      ? quBuErZhi(qingQiuTi, 'mianDaRao', 'mian_da_rao', '免打扰')
      : chengYuan['免打扰'] === true
  await 数据库.query(
    `UPDATE "群成员" SET "置顶" = $3, "免打扰" = $4 WHERE "群ID" = $1 AND "用户ID" = $2 AND "成员类型" = '用户' AND "状态" = '在群'`,
    [qunId, userId, zhiDing, mianDaRao],
  )
  const sanTaiRaw = quZiFuChuan(qingQiuTi, 'tongZhiSanTai', 'tong_zhi_san_tai', '通知三态')
  if (sanTaiRaw) {
    if (sanTaiRaw !== 'genSui' && sanTaiRaw !== 'qiangZhiKai' && sanTaiRaw !== 'qiangZhiGuan') {
      return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('tongYong', 'canShuBuHeFa') }
    }
    await 数据库.query(
      `INSERT INTO "通知偏好" ("用户ID", "对象类型", "对象ID", "状态", "更新时间")
       VALUES ($1, 'qun', $2, $3, NOW())
       ON CONFLICT ("用户ID", "对象类型", "对象ID") DO UPDATE SET "状态" = EXCLUDED."状态", "更新时间" = NOW()`,
      [userId, qunId, sanTaiRaw],
    )
  }
  return { cheng_gong: true }
}

export async function tuiQun(
  qunId: string,
  userId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  if (quanXian.shiQunZhu) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'qunZhuBuNengTuiQun') }
  }
  await 数据库.query(
    `UPDATE "群成员" SET "状态" = '已退群', "离开时间" = NOW() WHERE "群ID" = $1 AND "用户ID" = $2 AND "成员类型" = '用户' AND "状态" = '在群'`,
    [qunId, userId],
  )
  const qunMing = String(quanXian.qun['名称'])
  const tuiQunZheMing = await huoQuYongHuMingCheng(userId)
  const guanLiYuanIds = await huoQuQunGuanLiYuanIds(qunId)
  for (const guanLiYuanId of guanLiYuanIds) {
    if (guanLiYuanId === userId) continue
    try {
      await chuangJianQunTuiQunTongZhi({
        fa_song_zhe_id: userId,
        jie_shou_zhe_id: guanLiYuanId,
        qun_id: qunId,
        qun_ming: qunMing,
        tui_qun_zhe_ming: tuiQunZheMing,
      })
    } catch {
    }
  }
  await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'tui_qun' })
  return { cheng_gong: true }
}

export async function zhuanRangQunZhu(
  qunId: string,
  ownerId: string,
  muBiaoBiaoShi: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, ownerId)
  if (!quanXian || !quanXian.shiQunZhu) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'qunZhuCaiKeZhuanRang') }
  }
  const muBiaoYongHuId = await guiYiHuaYongHuBiaoShi(muBiaoBiaoShi)
  if (!muBiaoYongHuId || muBiaoYongHuId === ownerId) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'zhuanRangMuBiaoFeiFa') }
  }
  const muBiao = await duQuZaiQunYongHuChengYuan(qunId, muBiaoYongHuId)
  if (!muBiao) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'zhuanRangMuBiaoFeiFa') }
  }
  await 数据库.query(`UPDATE "群" SET "群主ID" = $2, "更新时间" = NOW() WHERE "ID" = $1`, [qunId, muBiaoYongHuId])
  await 数据库.query(
    `UPDATE "群成员" SET "角色" = '群主' WHERE "群ID" = $1 AND "用户ID" = $2 AND "成员类型" = '用户' AND "状态" = '在群'`,
    [qunId, muBiaoYongHuId],
  )
  await 数据库.query(
    `UPDATE "群成员" SET "角色" = '成员' WHERE "群ID" = $1 AND "用户ID" = $2 AND "成员类型" = '用户' AND "状态" = '在群'`,
    [qunId, ownerId],
  )
  const qunMing = String(quanXian.qun['名称'])
  const yuanMing = await huoQuYongHuMingCheng(ownerId)
  const xinMing = await huoQuYongHuMingCheng(muBiaoYongHuId)
  await faSongQunXiTongXiaoXi(
    qunId,
    huoQuFanYiMiaoShu('qunLiao', 'xiTongZhuanRang', { yuanQunZhu: yuanMing, xinQunZhu: xinMing }),
  )
  try {
    await chuangJianQunZhuanRangTongZhi({
      fa_song_zhe_id: ownerId,
      jie_shou_zhe_id: muBiaoYongHuId,
      qun_id: qunId,
      qun_ming: qunMing,
    })
  } catch {
  }
  await tuiSongQunShiJian(qunId, '群资料变更', { qun_id: qunId, dong_zuo: 'zhuan_rang' })
  await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'zhuan_rang' })
  return { cheng_gong: true }
}

export async function jieSanQun(
  qunId: string,
  ownerId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, ownerId)
  if (!quanXian || !quanXian.shiQunZhu) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'qunZhuCaiKeJieSan') }
  }
  const qunMing = String(quanXian.qun['名称'])
  const chengYuanIds = await huoQuQunYongHuChengYuanIds(qunId)
  await 数据库.query(`UPDATE "群" SET "解散时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1`, [qunId])
  for (const chengYuanId of chengYuanIds) {
    try {
      await chuangJianQunJieSanTongZhi({
        fa_song_zhe_id: ownerId,
        jie_shou_zhe_id: chengYuanId,
        qun_id: qunId,
        qun_ming: qunMing,
      })
    } catch {
    }
  }
  await tuiSongQunShiJian(qunId, '群资料变更', { qun_id: qunId, dong_zuo: 'jie_san' })
  return { cheng_gong: true }
}

export async function sheZhiQuanYuanJinYan(
  qunId: string,
  operatorId: string,
  kai: boolean,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  await 数据库.query(`UPDATE "群" SET "全员禁言" = $2, "更新时间" = NOW() WHERE "ID" = $1`, [qunId, kai])
  await faSongQunXiTongXiaoXi(
    qunId,
    huoQuFanYi('qunLiao', kai ? 'xiTongQuanYuanJinYanKai' : 'xiTongQuanYuanJinYanGuan'),
  )
  await tuiSongQunShiJian(qunId, '群资料变更', { qun_id: qunId, dong_zuo: 'quan_yuan_jin_yan' })
  return { cheng_gong: true }
}

export async function huoQuQunHeiMingDan(
  qunId: string,
  operatorId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; lie_biao?: Array<Record<string, unknown>> }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  const jieGuo = await 数据库.query(
    `SELECT h."用户ID", h."创建时间", u."用户名", u."昵称", u."头像"
     FROM "群黑名单" h LEFT JOIN "用户" u ON u."ID" = h."用户ID"
     WHERE h."群ID" = $1 ORDER BY h."创建时间" DESC LIMIT 200`,
    [qunId],
  )
  return {
    cheng_gong: true,
    lie_biao: jieGuo.rows.map((r) => {
      const hang = r as Record<string, unknown>
      return {
        id: String(hang['用户ID']),
        yong_hu_ming: hang['昵称'] ?? null,
        ni_cheng: hang['昵称'] ?? null,
        tou_xiang: qianMingTouXiangChuCan(hang['头像'], operatorId),
        chuang_jian_shi_jian: hang['创建时间'],
      }
    }),
  }
}

export async function yiChuQunHeiMingDan(
  qunId: string,
  operatorId: string,
  yongHuId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian') }
  }
  await 数据库.query(`DELETE FROM "群黑名单" WHERE "群ID" = $1 AND "用户ID" = $2`, [qunId, yongHuId])
  return { cheng_gong: true }
}

export async function huoQuQunAiSheZhi(
  qunId: string,
  userId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; lie_biao?: Array<Record<string, unknown>> }> {
  const quanXian = await huoQuQunQuanXian(qunId, userId)
  if (!quanXian) return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan') }
  const jieGuo = await 数据库.query(
    `SELECT m."角色ID", m."角色归属用户ID", r."名字", r."微信昵称", r."头像", r."公开编号" AS "角色公开编号", COALESCE(s."主动发言", FALSE) AS "主动发言"
     FROM "群成员" m
     JOIN "角色" r ON r."ID" = m."角色ID"
     LEFT JOIN "群AI设置" s ON s."群ID" = m."群ID" AND s."角色ID" = m."角色ID"
     WHERE m."群ID" = $1 AND m."成员类型" = '角色' AND m."状态" = '在群'
     ORDER BY m."加入时间" ASC`,
    [qunId],
  )
  return {
    cheng_gong: true,
    lie_biao: jieGuo.rows.map((r) => {
      const hang = r as Record<string, unknown>
      const jiaoSeId = String(hang['角色ID'])
      const guiShuId = String(hang['角色归属用户ID'] || '')
      const bianHao = String(hang['角色公开编号'] || '').trim() || shengChengAiBianHao(jiaoSeId)
      return {
        jiao_se_id: bianHao,
        jiao_se_ming: String(hang['微信昵称'] || hang['名字'] || ''),
        tou_xiang: qianMingTouXiangChuCan(hang['头像'], userId),
        zhu_dong_fa_yan: hang['主动发言'] === true,
        ...(guiShuId === userId ? { gui_shu_yong_hu_id: guiShuId } : {}),
      }
    }),
  }
}

export async function sheZhiQunAiZhuDong(
  qunId: string,
  operatorId: string,
  jiaoSeId: string,
  zhuDong: boolean,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const quanXian = await huoQuQunQuanXian(qunId, operatorId)
  if (!quanXian || !quanXian.shiQunZhu) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'aiZhuDongSheZhiWuQuanXian') }
  }
  const jiaoSeUUID = await guiYiHuaJiaoSeBiaoShi(jiaoSeId)
  if (!jiaoSeUUID || !(await duQuZaiQunJiaoSeChengYuan(qunId, jiaoSeUUID))) {
    return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
  }
  await 数据库.query(
    `INSERT INTO "群AI设置" ("群ID", "角色ID", "主动发言", "更新时间") VALUES ($1, $2, $3, NOW())
     ON CONFLICT ("群ID", "角色ID") DO UPDATE SET "主动发言" = EXCLUDED."主动发言", "更新时间" = NOW()`,
    [qunId, jiaoSeUUID, zhuDong],
  )
  await tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'ai_she_zhi' })
  return { cheng_gong: true }
}

export async function shengChengQunAiHuiFu(canShu: {
  qunMing: string
  gongGao: string
  jiaoSe: { ming: string; xingGe: string; yanYu: string; beiJing: string; mbti: string }
  liShi: Array<{ faSongZhe: string; neiRong: string; shiZiJi: boolean }>
  chuFaNeiRong: string
  chuFaZheMing: string
}): Promise<string> {
  const xiTong = huoQuFanYiMiaoShu('qunLiao', 'aiQunXiTongTiShi', {
    qunMing: canShu.qunMing,
    ming: canShu.jiaoSe.ming,
  })
  const renShe = huoQuFanYiMiaoShu('qunLiao', 'aiQunRenShe', {
    xingGe: canShu.jiaoSe.xingGe,
    yanYu: canShu.jiaoSe.yanYu,
    beiJing: canShu.jiaoSe.beiJing,
  })
  const gongGao = canShu.gongGao ? huoQuFanYiMiaoShu('qunLiao', 'aiQunGongGao', { gongGao: canShu.gongGao }) : ''
  const xiaoXi: 对话消息[] = [
    { jiaoSe: 'system', neiRong: [xiTong, renShe, gongGao].filter(Boolean).join('\n') },
    ...canShu.liShi.map((xiang) => ({
      jiaoSe: (xiang.shiZiJi ? 'assistant' : 'user') as 'assistant' | 'user',
      neiRong: xiang.faSongZhe ? `${xiang.faSongZhe}：${xiang.neiRong}` : xiang.neiRong,
    })),
    { jiaoSe: 'user', neiRong: `${canShu.chuFaZheMing}：${canShu.chuFaNeiRong}` },
  ]
  const xiangYing = await 按配置调用(
    'XieShou',
    xiaoXi,
    { jiaoSe: { xing_ge: canShu.jiaoSe.xingGe, yan_yu_feng_ge: canShu.jiaoSe.yanYu } },
    undefined,
    '交互',
  )
  const wenBen = String(xiangYing.neiRong || '')
    .trim()
    .replace(/^["「『]|["」』]$/g, '')
    .slice(0, 300)
  if (!wenBen) return ''
  const shenHe = await shenHeNeiRongAnQuan(wenBen)
  if (shenHe.wei_gui) return ''
  return wenBen
}

export async function chuLiQunAiChuFa(
  qunId: string,
  xiaoXiId: string,
  senderUserId: string,
): Promise<{ yiChuFa: boolean; jiaoSeId?: string; yuanYin?: string }> {
  const qun = await duQuQun(qunId)
  if (!qun) return { yiChuFa: false, yuanYin: 'qun_bu_cun_zai' }
  const xiaoXi = await 查单条群消息(xiaoXiId)
  if (!xiaoXi) return { yiChuFa: false, yuanYin: 'xiao_xi_bu_cun_zai' }
  if (String(xiaoXi['发送者类型']) !== '用户') return { yiChuFa: false, yuanYin: 'fei_yong_hu_xiao_xi' }
  if (String(xiaoXi['发送者用户ID'] || '') !== senderUserId) return { yiChuFa: false, yuanYin: 'fa_song_zhe_bu_fu' }
  const aiJieGuo = await 数据库.query(
    `SELECT m.*, r."名字", r."微信昵称", r."性格", r."言语风格", r."背景故事", r."MBTI", r."是否渣型"
     FROM "群成员" m JOIN "角色" r ON r."ID" = m."角色ID"
     WHERE m."群ID" = $1 AND m."成员类型" = '角色' AND m."状态" = '在群'
     ORDER BY m."加入时间" ASC`,
    [qunId],
  )
  const aiChengYuan = aiJieGuo.rows as Record<string, unknown>[]
  if (!aiChengYuan.length) return { yiChuFa: false, yuanYin: 'wu_ai' }
  const tiJiJiaoSeIds = Array.isArray(xiaoXi['提及角色IDs']) ? (xiaoXi['提及角色IDs'] as unknown[]).map(String) : []
  let muBiao: Record<string, unknown> | null = null
  let zhuDong = false
  if (tiJiJiaoSeIds.length > 0) {
    muBiao = aiChengYuan.find((r) => tiJiJiaoSeIds.includes(String(r['角色ID']))) ?? null
    if (!muBiao) return { yiChuFa: false, yuanYin: 'ti_ji_fei_ai' }
  } else {
    const sheZhi = await huoQuQunAiSheZhiBiao(qunId)
    const houXuan = aiChengYuan.filter((r) => {
      const jiaoSeId = String(r['角色ID'])
      const jinYanZhi = r['禁言至'] ? shiJianChuo(r['禁言至']) : 0
      return sheZhi.get(jiaoSeId) === true && jinYanZhi <= Date.now()
    })
    if (!houXuan.length) return { yiChuFa: false, yuanYin: 'wei_ti_ji' }
    let suoYin = randomInt(houXuan.length)
    try {
      const lunJian = `qun:ai:zhudong:lun:${qunId}`
      const ci = await redis.incr(lunJian)
      if (typeof ci === 'number' && ci > 0) suoYin = (ci - 1) % houXuan.length
    } catch {
    }
    muBiao = houXuan[suoYin]
    zhuDong = true
  }
  const jinYanZhi = muBiao['禁言至'] ? shiJianChuo(muBiao['禁言至']) : 0
  if (jinYanZhi > Date.now()) return { yiChuFa: false, yuanYin: 'ai_jin_yan' }
  const jiaoSeId = String(muBiao['角色ID'])
  if (zhuDong) {
    try {
      const jian = `qun:ai:zhudong:${qunId}:${jiaoSeId}`
      const ke = await redis.set(jian, '1', 'PX', QunPeiZhi.meiAiZhuDongFaYanJianGeHaoMiao, 'NX')
      if (ke !== 'OK') return { yiChuFa: false, jiaoSeId, yuanYin: 'zhu_dong_jian_ge' }
    } catch {
    }
    try {
      const riQi = dangQianBeiJingRiQi()
      const riJian = `qun:ai:zhudong:day:${qunId}:${riQi}`
      const ci = await redis.incr(riJian)
      if (ci === 1) await redis.expire(riJian, 2 * 24 * 60 * 60)
      if (ci > QunPeiZhi.meiQunMeiRiZhuDongFaYanShangXian) {
        return { yiChuFa: false, jiaoSeId, yuanYin: 'zhu_dong_ri_xian' }
      }
    } catch {
    }
  }
  const jinRi = dangQianBeiJingRiQi()
  const jiShuJieGuo = await 数据库.query(
    `INSERT INTO "群AI调用计数" ("群ID", "日期", "调用次数") VALUES ($1, $2::date, 1)
     ON CONFLICT ("群ID", "日期") DO UPDATE SET "调用次数" = "群AI调用计数"."调用次数" + 1
     RETURNING "调用次数"`,
    [qunId, jinRi],
  )
  const diaoYongCiShu = Number(jiShuJieGuo.rows[0]?.['调用次数'] ?? 1)
  if (diaoYongCiShu > QunPeiZhi.meiQunMeiRiAiDiaoYongShangXian) {
    return { yiChuFa: false, jiaoSeId, yuanYin: 'mei_ri_shang_xian' }
  }
  await tuiSongQunAiZhuangTai(qunId, jiaoSeId, 'zheng_zai_shu_ru')
  try {
    const gongGaoJieGuo = await 数据库.query(
      `SELECT "内容" FROM "群公告" WHERE "群ID" = $1 AND "删除时间" IS NULL ORDER BY "置顶" DESC, "创建时间" DESC LIMIT 1`,
      [qunId],
    )
    const gongGao = gongGaoJieGuo.rows[0] ? String(gongGaoJieGuo.rows[0]['内容'] || '') : ''
    const liShiJieGuo = await 数据库.query(
      `SELECT m."发送者类型", m."发送者用户ID", m."发送者角色ID", m."内容", m."类型", m."撤回", u."昵称", u."用户名", r."微信昵称", r."名字"
       FROM "群消息" m
       LEFT JOIN "用户" u ON u."ID" = m."发送者用户ID"
       LEFT JOIN "角色" r ON r."ID" = m."发送者角色ID"
       WHERE m."群ID" = $1 AND m."撤回" = FALSE AND m."类型" <> 'xiTong' AND m."序号" <= $2
       ORDER BY m."序号" DESC LIMIT 50`,
      [qunId, Number(xiaoXi['序号'] ?? 0)],
    )
    const liShi = (liShiJieGuo.rows as Record<string, unknown>[]).reverse().map((r) => {
      const shiZiJi = String(r['发送者类型']) === '角色' && String(r['发送者角色ID']) === jiaoSeId
      const faSongZhe =
        String(r['发送者类型']) === '角色'
          ? String(r['微信昵称'] || r['名字'] || '')
          : String(r['昵称'] || r['用户名'] || '')
      return { faSongZhe, neiRong: String(r['内容'] || ''), shiZiJi }
    })
    const faSongZheMing = String(xiaoXi['昵称'] || xiaoXi['用户名'] || '')
    const huiFu = await shengChengQunAiHuiFu({
      qunMing: String(qun['名称'] || ''),
      gongGao,
      jiaoSe: {
        ming: String(muBiao['微信昵称'] || muBiao['名字'] || ''),
        xingGe: String(muBiao['性格'] || ''),
        yanYu: String(muBiao['言语风格'] || ''),
        beiJing: String(muBiao['背景故事'] || ''),
        mbti: String(muBiao['MBTI'] || ''),
      },
      liShi,
      chuFaNeiRong: String(xiaoXi['内容'] || ''),
      chuFaZheMing: faSongZheMing,
    })
    if (!huiFu) return { yiChuFa: false, jiaoSeId, yuanYin: 'kong_hui_fu' }
    const chaRu = await 数据库.query(
      `INSERT INTO "群消息" ("群ID", "发送者类型", "发送者角色ID", "内容", "类型") VALUES ($1, '角色', $2, $3, 'wenben') RETURNING "ID"`,
      [qunId, jiaoSeId, huiFu],
    )
    const xinId = String(chaRu.rows[0]['ID'])
    const wanZheng = await 查单条群消息(xinId)
    if (wanZheng) {
      await tuiSongQunXiaoXi(qunId, wanZheng)
      try {
        const qiangZhiKaiJieGuo = await 数据库.query(
          `SELECT "用户ID" FROM "通知偏好" WHERE "对象类型" = 'qun' AND "对象ID" = $1 AND "状态" = 'qiangZhiKai'`,
          [qunId],
        )
        const qiangZhiKaiIds = new Set(qiangZhiKaiJieGuo.rows.map((r) => String(r['用户ID'])))
        const chengYuanIds = await huoQuQunYongHuChengYuanIds(qunId)
        for (const chengYuanId of chengYuanIds) {
          if (!qiangZhiKaiIds.has(chengYuanId)) continue
          await chuangJianQunXiaoXiTongZhi({
            fa_song_zhe_id: jiaoSeId,
            jie_shou_zhe_id: chengYuanId,
            qun_id: qunId,
            qun_ming: String(qun['名称'] || ''),
            fa_song_zhe_ming: String(muBiao['微信昵称'] || muBiao['名字'] || ''),
            nei_rong: huiFu,
          })
        }
      } catch {
      }
    }
    return { yiChuFa: true, jiaoSeId }
  } catch (cuoWu) {
    debug日志.warn('群聊AI', '群AI回复失败，静默跳过', {
      xiang_qing: { qun_id: qunId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu) },
    })
    return { yiChuFa: false, jiaoSeId, yuanYin: 'diao_yong_shi_bai' }
  } finally {
    await tuiSongQunAiZhuangTai(qunId, jiaoSeId, 'kong_xian')
  }
}
