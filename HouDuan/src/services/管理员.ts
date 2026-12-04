import { 数据库 } from '../数据库'
import { redis } from '../redis'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { peiZhi } from '../config'
import { debug日志 } from '../utils/debug日志'
import { shengChengLingPai } from '../utils/jwt'
import { huoQuFanYi } from '../config/translations'
import { yinBiShouJiHao } from '../utils/掩码'
import { huoQuJieDuanMing } from './好感度'
import { huoQuAIJiaoSeXinXi } from './AI输入准备'
import { jiaoSeShiFouBeiDuoShe } from './夺舍'
import { 映射用户, 确保账号镜像 } from './认证'
import { qingChuJiaoSeHuanCun } from '../middleware/管理员'
import { 取管理角色, 管理产品, type 管理角色 } from '../utils/角色能力'
import type { YongHuXinXi } from '../types'

export interface YongHuLieBiaoXiang {
  id: string
  shou_ji_hao: string
  yong_hu_ming: string | null
  jiao_se: 管理角色 | null
  ce_shi: boolean
  jiao_se_shu: number
  xiao_xi_shu: number
  chuang_jian_shi_jian: string
}

export interface DuiHuaLieBiaoXiang {
  jiao_se_id: string
  yong_hu_id: string
  yong_hu_ming: string | null
  jiao_se_ming: string
  jie_duan: string
  zong_fen: number
  duo_she_zhuang_tai: boolean
  chuang_jian_shi_jian: string
}

export interface DuiHuaXiangQing {
  jiao_se: Awaited<ReturnType<typeof huoQuAIJiaoSeXinXi>>
  yong_hu: YongHuXinXi | null
  xiao_xi_lie_biao: unknown[]
  hao_gan_du: {
    jie_duan: string
    zong_fen: number
    xin_ren_du: number
    qin_mi_du: number
    qu_wei_du: number
    guan_huai_du: number
  } | null
}

export interface JiaoSeXinXiXiangYing {
  jiao_se: Awaited<ReturnType<typeof huoQuAIJiaoSeXinXi>>
  duo_she_zhuang_tai: boolean
}

export interface XiTongZhuangTai {
  yong_hu_shu: number
  jiao_se_shu: number
  xiao_xi_shu: number
  jin_ri_xin_zeng: {
    yong_hu: number
    jiao_se: number
    xiao_xi: number
  }
  redis_jian_shu: number
  shen_ji_ri_zhi: unknown[]
}

function 映射消息(row: Record<string, unknown>): Record<string, unknown> {
  return {
    id: String(row.ID),
    hui_hua_id: String(row.角色ID),
    fa_song_zhe_id: row.发送者 === 'yonghu' ? String(row.用户ID) : String(row.角色ID),
    fa_song_zhe_lei_xing: row.发送者,
    nei_rong: String(row.内容),
    lei_xing: String(row.类型 || 'wenben'),
    shi_jian: row.创建时间 ? String(row.创建时间) : new Date().toISOString(),
    yi_du: Boolean(row.已读),
    yi_che_hui: Boolean(row.已撤回),
  }
}

function yingSheShenJiRiZhi(row: Record<string, unknown>): Record<string, unknown> {
  return {
    id: String(row.ID),
    yong_hu_id: row.用户ID ? String(row.用户ID) : null,
    ip: String(row.IP),
    shi_jian_lei_xing: String(row.事件类型),
    xiang_qing: row.详情 || null,
    lei_xing: String(row.类型 || '普通'),
    chuang_jian_shi_jian: row.创建时间 ? String(row.创建时间) : new Date().toISOString(),
  }
}

export async function huoQuYongHuLieBiao(): Promise<YongHuLieBiaoXiang[]> {
  const jieGuo = await 数据库.query(
    `SELECT
       u."ID", u."手机号", u."用户名", p."角色", u."测试", u."创建时间",
       (SELECT COUNT(*) FROM "角色" r WHERE r."用户ID" = u."ID") AS jiao_se_shu,
       (SELECT COUNT(*) FROM "消息" m WHERE m."用户ID" = u."ID") AS xiao_xi_shu
     FROM "用户" u
     LEFT JOIN "账号权限" p ON p."用户ID" = u."ID" AND p."产品" = '恋爱吧'
     ORDER BY u."创建时间" DESC
`,
  )

  return jieGuo.rows.map((row): YongHuLieBiaoXiang => ({
    id: String(row.ID),
    shou_ji_hao: yinBiShouJiHao(String(row.手机号)),
    yong_hu_ming: row.用户名 ? String(row.用户名) : null,
    jiao_se: 取管理角色(row),
    ce_shi: Boolean(row.测试),
    jiao_se_shu: Number(row.jiao_se_shu || 0),
    xiao_xi_shu: Number(row.xiao_xi_shu || 0),
    chuang_jian_shi_jian: row.创建时间 ? String(row.创建时间) : new Date().toISOString(),
  }))
}

export async function huoQuDuiHuaLieBiao(): Promise<DuiHuaLieBiaoXiang[]> {
  const jieGuo = await 数据库.query(
    `SELECT
       r."ID" AS jiao_se_id,
       r."用户ID" AS yong_hu_id,
       r."名字" AS jiao_se_ming,
       r."创建时间",
       u."用户名" AS yong_hu_ming,
       h."总分" AS zong_fen
     FROM "角色" r
     JOIN "用户" u ON u."ID" = r."用户ID"
     LEFT JOIN "好感度" h ON h."用户ID" = r."用户ID" AND h."角色ID" = r."ID"
     ORDER BY r."创建时间" DESC`,
  )

  const lieBiao: DuiHuaLieBiaoXiang[] = []
  for (const row of jieGuo.rows) {
    const jiaoSeId = String(row.jiao_se_id)
    const zongFen = Number(row.zong_fen || 0)
    lieBiao.push({
      jiao_se_id: jiaoSeId,
      yong_hu_id: String(row.yong_hu_id),
      yong_hu_ming: row.yong_hu_ming ? String(row.yong_hu_ming) : null,
      jiao_se_ming: String(row.jiao_se_ming),
      jie_duan: huoQuJieDuanMing(zongFen),
      zong_fen: zongFen,
      duo_she_zhuang_tai: await jiaoSeShiFouBeiDuoShe(jiaoSeId),
      chuang_jian_shi_jian: row.创建时间 ? String(row.创建时间) : new Date().toISOString(),
    })
  }
  return lieBiao
}

export async function huoQuDuiHuaXiangQing(jiao_se_id: string): Promise<DuiHuaXiangQing | null> {
  const jiaoSe = await huoQuAIJiaoSeXinXi(jiao_se_id)
  if (!jiaoSe) return null

  const jieGuo = await 数据库.query(
    `SELECT r."用户ID", u.* FROM "角色" r JOIN "用户完整资料" u ON u."ID" = r."用户ID" WHERE r."ID" = $1 LIMIT 1`,
    [jiao_se_id],
  )
  const yongHu = jieGuo.rows.length > 0 ? 映射用户(jieGuo.rows[0]) : null

  const xiaoXiJieGuo = await 数据库.query(
    `SELECT * FROM "消息" WHERE "角色ID" = $1 ORDER BY "创建时间" DESC LIMIT 200`,
    [jiao_se_id],
  )

  const haoGanDuJieGuo = await 数据库.query(
    `SELECT * FROM "好感度" WHERE "角色ID" = $1 LIMIT 1`,
    [jiao_se_id],
  )
  const haoGanDuHang = haoGanDuJieGuo.rows[0]
  const haoGanDu = haoGanDuHang
    ? {
        jie_duan: huoQuJieDuanMing(Number(haoGanDuHang.总分 || 0)),
        zong_fen: Number(haoGanDuHang.总分 || 0),
        xin_ren_du: Number(haoGanDuHang.信任度 || 0),
        qin_mi_du: Number(haoGanDuHang.亲密度 || 0),
        qu_wei_du: Number(haoGanDuHang.趣味度 || 0),
        guan_huai_du: Number(haoGanDuHang.关怀度 || 0),
      }
    : null

  return {
    jiao_se: jiaoSe,
    yong_hu: yongHu,
    xiao_xi_lie_biao: xiaoXiJieGuo.rows.reverse().map(映射消息),
    hao_gan_du: haoGanDu,
  }
}

export async function huoQuJiaoSeXinXi(jiao_se_id: string): Promise<JiaoSeXinXiXiangYing | null> {
  const jiaoSe = await huoQuAIJiaoSeXinXi(jiao_se_id)
  if (!jiaoSe) return null

  return {
    jiao_se: jiaoSe,
    duo_she_zhuang_tai: await jiaoSeShiFouBeiDuoShe(jiao_se_id),
  }
}

export interface ChuangJianCeShiYongHuJieGuo {
  cheng_gong: boolean
  yong_hu?: YongHuXinXi
  chu_shi_mi_ma?: string
  ti_shi?: string
  zhuang_tai_ma?: number
}

export async function chuangJianCeShiYongHu(
  shou_ji_hao: string,
  yong_hu_ming: string,
): Promise<ChuangJianCeShiYongHuJieGuo> {
  if (typeof shou_ji_hao !== 'string' || !peiZhi.shouJiHao.zhengZe.test(shou_ji_hao)) {
    return { cheng_gong: false, ti_shi: huoQuFanYi('renZheng', 'shouJiHaoGeShiCuoWu'), zhuang_tai_ma: 400 }
  }
  if (typeof yong_hu_ming !== 'string' || !peiZhi.yongHuMing.白名单.test(yong_hu_ming.trim())) {
    return { cheng_gong: false, ti_shi: huoQuFanYi('renZheng', 'yongHuMingTeShuZiFu'), zhuang_tai_ma: 400 }
  }
  const yiCunZai = await 数据库.query(
    `SELECT 1 FROM "用户" WHERE "手机号" = $1 LIMIT 1`,
    [shou_ji_hao],
  )
  if (yiCunZai.rows.length > 0) {
    return { cheng_gong: false, ti_shi: huoQuFanYi('renZheng', 'shouJiHaoYiZhuCe'), zhuang_tai_ma: 409 }
  }

  const chuShiMiMa = crypto.randomBytes(18).toString('base64url')
  const miMaHaXi = await bcrypt.hash(chuShiMiMa, 12)
  const chaRuJieGuo = await 数据库.query(
    `INSERT INTO "用户" ("手机号", "用户名", "密码哈希", "管理员", "测试")
     VALUES ($1, $2, $3, false, true)
     RETURNING *`,
    [shou_ji_hao, yong_hu_ming, miMaHaXi],
  )

  const 新用户行 = chaRuJieGuo.rows[0]
  const 新用户ID = String(新用户行.ID)
  if (!(await 确保账号镜像(新用户ID))) {
    return { cheng_gong: false, ti_shi: huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'), zhuang_tai_ma: 500 }
  }
  const 完整行 = await 数据库.query(`SELECT * FROM "用户完整资料" WHERE "ID" = $1 LIMIT 1`, [新用户ID])

  return {
    cheng_gong: true,
    yong_hu: 映射用户(完整行.rows[0] ?? 新用户行),
    chu_shi_mi_ma: chuShiMiMa,
  }
}

export async function dengLuCeShiYongHu(
  shou_ji_hao: string,
): Promise<{ cheng_gong: boolean; ling_pai?: string; yong_hu?: YongHuXinXi; ti_shi?: string; zhuang_tai_ma?: number }> {
  const jieGuo = await 数据库.query(
    `SELECT * FROM "用户完整资料" WHERE "手机号" = $1 AND "测试" = true LIMIT 1`,
    [shou_ji_hao],
  )
  if (jieGuo.rows.length === 0) {
    return { cheng_gong: false, ti_shi: huoQuFanYi('renZheng', 'shouJiHaoWeiZhuCe'), zhuang_tai_ma: 404 }
  }

  const yongHu = 映射用户(jieGuo.rows[0])
  const lingPai = shengChengLingPai({ 用户ID: yongHu.id })
  return { cheng_gong: true, ling_pai: lingPai, yong_hu: yongHu }
}

export async function shanChuYongHu(
  cao_zuo_zhe_id: string,
  mu_biao_yong_hu_id: string,
): Promise<{ cheng_gong: boolean; ti_shi?: string; zhuang_tai_ma?: number }> {
  if (cao_zuo_zhe_id === mu_biao_yong_hu_id) {
    return { cheng_gong: false, ti_shi: huoQuFanYi('guanLiYuan', 'buNengShanChuZiJi'), zhuang_tai_ma: 400 }
  }

  await 数据库.query(`DELETE FROM "用户编号" WHERE "ID" = $1`, [mu_biao_yong_hu_id])
  const jieGuo = await 数据库.query(
    `DELETE FROM "用户" WHERE "ID" = $1 RETURNING *`,
    [mu_biao_yong_hu_id],
  )
  if (jieGuo.rows.length === 0) {
    return { cheng_gong: false, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai'), zhuang_tai_ma: 404 }
  }

  return { cheng_gong: true }
}

export async function huoQuXiTongZhuangTai(): Promise<XiTongZhuangTai> {
  const [yongHuJieGuo, jiaoSeJieGuo, xiaoXiJieGuo, jinRiYongHu, jinRiJiaoSe, jinRiXiaoXi] = await Promise.all([
    数据库.query(`SELECT COUNT(*) FROM "用户"`),
    数据库.query(`SELECT COUNT(*) FROM "角色"`),
    数据库.query(`SELECT COUNT(*) FROM "消息"`),
    数据库.query(`SELECT COUNT(*) FROM "用户" WHERE "创建时间" >= NOW() - INTERVAL '1 day'`),
    数据库.query(`SELECT COUNT(*) FROM "角色" WHERE "创建时间" >= NOW() - INTERVAL '1 day'`),
    数据库.query(`SELECT COUNT(*) FROM "消息" WHERE "创建时间" >= NOW() - INTERVAL '1 day'`),
  ])

  const redisJianShu = await redis.dbsize()

  const shenJiJieGuo = await 数据库.query(
    `SELECT * FROM "审计日志"
     WHERE "事件类型" NOT LIKE '%积分%'
     ORDER BY "创建时间" DESC LIMIT 20`,
  )

  return {
    yong_hu_shu: Number(yongHuJieGuo.rows[0].count || 0),
    jiao_se_shu: Number(jiaoSeJieGuo.rows[0].count || 0),
    xiao_xi_shu: Number(xiaoXiJieGuo.rows[0].count || 0),
    jin_ri_xin_zeng: {
      yong_hu: Number(jinRiYongHu.rows[0].count || 0),
      jiao_se: Number(jinRiJiaoSe.rows[0].count || 0),
      xiao_xi: Number(jinRiXiaoXi.rows[0].count || 0),
    },
    redis_jian_shu: redisJianShu,
    shen_ji_ri_zhi: shenJiJieGuo.rows.map(yingSheShenJiRiZhi),
  }
}

export interface SheZhiGuanLiYuanJieGuo {
  cheng_gong: boolean
  yi_bian_geng: boolean
  jiao_se: 管理角色 | null
  ti_shi?: string
  zhuang_tai_ma?: number
}

async function 写入超管授权(yong_hu_id: string): Promise<void> {
  const 更新 = (await 数据库.query(
    `UPDATE "账号权限" SET "角色" = $3, "授予时间" = NOW() WHERE "用户ID" = $1 AND "产品" = $2`,
    [yong_hu_id, 管理产品, 'chao_guan'],
  )) as { rowCount?: number | null }
  if ((更新.rowCount ?? 0) === 0) {
    await 数据库.query(
      `INSERT INTO "账号权限" ("用户ID", "产品", "角色") VALUES ($1, $2, $3)`,
      [yong_hu_id, 管理产品, 'chao_guan'],
    )
  }
}

export async function sheZhiGuanLiYuanZhuangTai(
  mu_biao_yong_hu_id: string,
  mu_biao_zhuang_tai: boolean,
): Promise<SheZhiGuanLiYuanJieGuo> {
  const cunZai = await 数据库.query(`SELECT 1 AS "存在" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [mu_biao_yong_hu_id])
  if (cunZai.rows.length === 0) {
    return {
      cheng_gong: false,
      yi_bian_geng: false,
      jiao_se: null,
      ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai'),
      zhuang_tai_ma: 404,
    }
  }

  const dangQian = await 数据库.query(
    `SELECT "角色" FROM "账号权限" WHERE "用户ID" = $1 AND "产品" = $2 LIMIT 1`,
    [mu_biao_yong_hu_id, 管理产品],
  )
  const dangQianJiaoSe = dangQian.rows.length === 0 ? null : 取管理角色(dangQian.rows[0] as Record<string, unknown>)
  if (mu_biao_zhuang_tai && dangQianJiaoSe === 'chao_guan') {
    qingChuJiaoSeHuanCun(mu_biao_yong_hu_id)
    return { cheng_gong: true, yi_bian_geng: false, jiao_se: 'chao_guan' }
  }
  if (!mu_biao_zhuang_tai && dangQianJiaoSe === null) {
    qingChuJiaoSeHuanCun(mu_biao_yong_hu_id)
    return { cheng_gong: true, yi_bian_geng: false, jiao_se: null }
  }

  if (mu_biao_zhuang_tai) {
    await 写入超管授权(mu_biao_yong_hu_id)
  } else {
    await 数据库.query(
      `DELETE FROM "账号权限" WHERE "用户ID" = $1 AND "产品" = $2`,
      [mu_biao_yong_hu_id, 管理产品],
    )
  }
  qingChuJiaoSeHuanCun(mu_biao_yong_hu_id)
  return { cheng_gong: true, yi_bian_geng: true, jiao_se: mu_biao_zhuang_tai ? 'chao_guan' : null }
}

export async function zhiXingGuanLiYuanZhongZi(): Promise<number> {
  const 白名单 = peiZhi.shenYongYuan.yunXuLieBiao
  if (白名单.length === 0) {
    debug日志.info('管理员种子引导', '[管理员种子引导] ADMIN_PHONES 为空，跳过')
    return 0
  }

  let tiShengShu = 0
  for (const shouJiHao of 白名单) {
    const jieGuo = await 数据库.query(
      `SELECT "ID" FROM "用户" WHERE "手机号" IN ($1, $2)`,
      [shouJiHao, shouJiHao.startsWith('+') ? shouJiHao : `+86` + shouJiHao],
    )
    for (const 行 of jieGuo.rows as Array<{ ID: string }>) {
      const 编号 = String(行.ID)
      const 现有 = await 数据库.query(
        `SELECT "角色" FROM "账号权限" WHERE "用户ID" = $1 AND "产品" = $2 LIMIT 1`,
        [编号, 管理产品],
      )
      if (现有.rows.length > 0 && 取管理角色(现有.rows[0] as Record<string, unknown>) === 'chao_guan') {
        continue
      }
      await 写入超管授权(编号)
      qingChuJiaoSeHuanCun(编号)
      tiShengShu += 1
    }
  }
  debug日志.info(
    '管理员种子引导',
    `[管理员种子引导] 白名单共 ${白名单.length} 个手机号，本次提升 ${tiShengShu} 个账号为管理员`,
  )
  return tiShengShu
}

if (peiZhi.shenYongYuan.zhongZiYinDaoKaiGuan && !process.env.VITEST) {
  void zhiXingGuanLiYuanZhongZi().catch((cuoWu) => {
    debug日志.error('管理员种子引导', '[管理员种子引导] 执行失败，请检查数据库后手动处理', {
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
  })
}
