import { Router } from 'express'
import type { Response } from 'express'
import Busboy from 'busboy'
import { huoQuFanYi } from '../config/translations'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { debug日志 } from '../utils/debug日志'
import { liaoTianXianLiu } from '../middleware/限流'
import { huoQuCheHuiShiXianHaoMiao } from '../config/消息配置'
import type { RenZhengQingQiu } from '../middleware/认证'
import { 数据库 } from '../数据库'
import { yanZhengUUID } from '../utils/验证'
import { ShenHeFuWuBuKeYongJian, YunXuXiaoXiLeiXing, guiYiHuaShangChuanShiChang, shiHaoYouShangChuanLeiBie } from '../config/媒体配置'
import { qianMingTouXiangChuCan } from '../services/媒体存储'
import { liuShiBaoCunMeiTi, MeiTiCunChuCuoWu, shengChengQianMingURL } from '../services/媒体存储'
import { panDingMeiTiShenHeChuCan } from '../services/媒体审核出参'
import { panDuanKeJian, shiHeFaKeJianXing, 是否公开账号 } from '../services/可见性'
import { shenHeNeiRongAnQuan } from '../services/安全审核'
import { chaXunZhangHaoFengJin, jiLuZhangHaoWeiGui } from '../services/账号封禁'
import { 获取IP } from '../services/IP封禁'
import {
  HaoYou被引用面向,
  gou块上下文,
  好友块头像,
  qingLi消息块XieRu,
  校验被引用,
  映射块出参,
  type 块上下文,
} from '../services/消息'
import { kuaiShenHeWenBen } from '../services/消息内容块'
import type { HaoYouXiaoXiChuCan } from '../types'

const luYou = Router()

function huoQuZiFuChuan(qingQiuTi: Record<string, unknown>, jian: string): string {
  const zhi = qingQiuTi[jian]
  return typeof zhi === 'string' ? zhi : ''
}

function yanMaShouJiHao(wenBen: string, gongKai: boolean): string {
  if (gongKai) return wenBen
  if (/^1[3-9]\d{9}$/.test(wenBen)) return `${wenBen.slice(0, 3)}****${wenBen.slice(7)}`
  return wenBen
}

async function shiHaoYou(a: string, b: string): Promise<boolean> {
  const jieGuo = await 数据库.query(
    `SELECT 1 FROM "好友申请" WHERE "状态" = 'accepted' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1)) LIMIT 1`,
    [a, b],
  )
  return jieGuo.rows.length > 0
}

luYou.get('/搜索', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const guanJianZi = String(qingQiu.query.q || '').trim().slice(0, 50)
  if (!guanJianZi) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'), 'CAN_SHU_CUO_WU')
  if (!yanZhengUUID(guanJianZi) && !/^1[3-9]\d{9}$/.test(guanJianZi) && !/^[\u4e00-\u9fa5A-Za-z0-9_-]{1,30}$/.test(guanJianZi)) {
    return chengGongXiangYing(xiangYing, { lie_biao: [] })
  }
  try {
    const jieGuo = await 数据库.query(
      `SELECT u."ID", u."手机号", u."用户名", u."昵称", u."头像", u."签名", u."签名可见性", u."签名白名单", a."公开账号", a."公开手机号"
       FROM "用户" u LEFT JOIN "账号公开设置" a ON a."用户ID" = u."ID"
       WHERE (u."手机号" = $1 OR u."用户名" = $1 OR u."ID"::text = $1) AND u."ID" <> $2 LIMIT 10`,
      [guanJianZi, yongHu.用户ID],
    )
    const lieBiao = []
    for (const row of jieGuo.rows) {
      if (!是否公开账号(row['公开账号'])) continue
      const duiFangId = String(row['ID'])
      const youShiHaoYou = await shiHaoYou(yongHu.用户ID, duiFangId)
      const keJianXingRaw = row['签名可见性']
      const keJianXing = shiHeFaKeJianXing(keJianXingRaw) ? keJianXingRaw : 'gong_kai'
      const 白名单Raw = row['签名白名单']
      const 白名单 = Array.isArray(白名单Raw) ? 白名单Raw.map((x) => String(x)) : []
      const qianMing = row['签名']
        ? panDuanKeJian(keJianXing, {
            chaKanZheId: yongHu.用户ID,
            yongYouZheId: duiFangId,
            shiHaoYou: youShiHaoYou,
            白名单,
          })
          ? String(row['签名'])
          : null
        : null
      lieBiao.push({
        id: duiFangId,
        yong_hu_ming: row['用户名'],
        ni_cheng: row['昵称'],
        tou_xiang: qianMingTouXiangChuCan(row['头像'], yongHu.用户ID),
        qian_ming: qianMing,
        shou_ji_hao: yanMaShouJiHao(String(row['手机号'] || ''), row['公开手机号'] === true),
        shi_hao_you: youShiHaoYou,
      })
    }
    if (!lieBiao.length) return chengGongXiangYing(xiangYing, { lie_biao: [] })
    return chengGongXiangYing(xiangYing, { lie_biao: lieBiao })
  } catch (cuoWu) {
    debug日志.error('好友接口', '搜索用户失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/申请', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const jieShouZheId = huoQuZiFuChuan(qingQiuTi, 'jieShouZheId') || huoQuZiFuChuan(qingQiuTi, 'jie_shou_zhe_id')
  if (!yanZhengUUID(jieShouZheId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  if (jieShouZheId === yongHu.用户ID) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'buNengTianJiaZiJi'))
  try {
    const muBiao = await 数据库.query(`SELECT "ID" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [jieShouZheId])
    if (!muBiao.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('tongYong', 'ziYuanBuCunZai'))
    const sheZhi = await 数据库.query(`SELECT "公开账号" FROM "账号公开设置" WHERE "用户ID" = $1 LIMIT 1`, [jieShouZheId])
    if (sheZhi.rows.length > 0 && !是否公开账号(sheZhi.rows[0]['公开账号'])) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'duiFangJuJueTianJia'))
    }
    if (await shiHaoYou(yongHu.用户ID, jieShouZheId)) {
      return shiBaiXiangYing(xiangYing, 409, huoQuFanYi('haoYou', 'yiShiHaoYou'))
    }
    const yiCun = await 数据库.query(
      `SELECT "ID", "状态" FROM "好友申请" WHERE (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1)) AND "状态" = 'pending' LIMIT 1`,
      [yongHu.用户ID, jieShouZheId],
    )
    if (yiCun.rows.length > 0) {
      return shiBaiXiangYing(xiangYing, 409, huoQuFanYi('haoYou', 'yiFaSongShenQing'))
    }
    const gengXinShenQing = await 数据库.query(
      `UPDATE "好友申请" SET "状态" = 'pending', "更新时间" = NOW()
       WHERE "申请者ID" = $1 AND "接收者ID" = $2`,
      [yongHu.用户ID, jieShouZheId],
    )
    if ((gengXinShenQing.rowCount || 0) === 0) {
      await 数据库.query(
        `INSERT INTO "好友申请" ("申请者ID", "接收者ID", "状态") VALUES ($1, $2, 'pending')
         ON CONFLICT DO NOTHING`,
        [yongHu.用户ID, jieShouZheId],
      )
    }
    try {
      const { chuangJianTongZhi } = await import('../services/通知')
      await chuangJianTongZhi({ jie_shou_zhe_id: jieShouZheId, biao_ti: huoQuFanYi('tongZhi', 'xinHaoYouShenQingBiaoTi'), nei_rong: huoQuFanYi('tongZhi', 'xinHaoYouShenQingZhengWen') })
    } catch {
      /* 通知失败不阻断申请 */
    }
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('好友接口', '发送好友申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/申请/收到的', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const jieGuo = await 数据库.query(
      `SELECT a."ID", a."申请者ID", a."创建时间", u."用户名", u."昵称", u."头像"
       FROM "好友申请" a JOIN "用户" u ON u."ID" = a."申请者ID"
       WHERE a."接收者ID" = $1 AND a."状态" = 'pending' ORDER BY a."创建时间" DESC LIMIT 50`,
      [yongHu.用户ID],
    )
    return chengGongXiangYing(xiangYing, {
      lie_biao: jieGuo.rows.map((r) => ({
        id: String(r['ID']),
        shen_qing_zhe_id: String(r['申请者ID']),
        yong_hu_ming: r['用户名'],
        ni_cheng: r['昵称'],
        tou_xiang: qianMingTouXiangChuCan(r['头像'], yongHu.用户ID),
        chuang_jian_shi_jian: r['创建时间'],
      })),
    })
  } catch (cuoWu) {
    debug日志.error('好友接口', '查询收到的申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/申请/发出的', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const jieGuo = await 数据库.query(
      `SELECT a."ID", a."接收者ID", a."状态", a."创建时间", u."用户名", u."昵称", u."头像"
       FROM "好友申请" a JOIN "用户" u ON u."ID" = a."接收者ID"
       WHERE a."申请者ID" = $1 AND a."状态" = 'pending' ORDER BY a."创建时间" DESC LIMIT 50`,
      [yongHu.用户ID],
    )
    return chengGongXiangYing(xiangYing, {
      lie_biao: jieGuo.rows.map((r) => ({
        id: String(r['ID']),
        jie_shou_zhe_id: String(r['接收者ID']),
        zhuang_tai: r['状态'],
        yong_hu_ming: r['用户名'],
        ni_cheng: r['昵称'],
        tou_xiang: qianMingTouXiangChuCan(r['头像'], yongHu.用户ID),
        chuang_jian_shi_jian: r['创建时间'],
      })),
    })
  } catch (cuoWu) {
    debug日志.error('好友接口', '查询发出的申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/申请/:id/接受', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const shenQingId = String(qingQiu.params.id || '')
  if (!yanZhengUUID(shenQingId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await 数据库.query(
      `UPDATE "好友申请" SET "状态" = 'accepted', "更新时间" = NOW()
       WHERE "ID" = $1 AND "接收者ID" = $2 AND "状态" = 'pending' RETURNING "申请者ID"`,
      [shenQingId, yongHu.用户ID],
    )
    if (!jieGuo.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('haoYou', 'shenQingBuCunZai'))
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('好友接口', '接受好友申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/申请/:id/拒绝', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const shenQingId = String(qingQiu.params.id || '')
  if (!yanZhengUUID(shenQingId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await 数据库.query(
      `UPDATE "好友申请" SET "状态" = 'rejected', "更新时间" = NOW()
       WHERE "ID" = $1 AND "接收者ID" = $2 AND "状态" = 'pending' RETURNING "ID"`,
      [shenQingId, yongHu.用户ID],
    )
    if (!jieGuo.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('haoYou', 'shenQingBuCunZai'))
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('好友接口', '拒绝好友申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/列表', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const jieGuo = await 数据库.query(
      `SELECT DISTINCT CASE WHEN a."申请者ID" = $1 THEN a."接收者ID" ELSE a."申请者ID" END AS "好友ID",
        u."用户名", u."昵称", u."头像", u."签名", u."签名可见性", u."签名白名单"
       FROM "好友申请" a JOIN "用户" u ON u."ID" = CASE WHEN a."申请者ID" = $1 THEN a."接收者ID" ELSE a."申请者ID" END
       WHERE a."状态" = 'accepted' AND (a."申请者ID" = $1 OR a."接收者ID" = $1) ORDER BY "好友ID" LIMIT 200`,
      [yongHu.用户ID],
    )
    return chengGongXiangYing(xiangYing, {
      lie_biao: jieGuo.rows.map((r) => {
        const haoYouId = String(r['好友ID'])
        const keJianXingRaw = r['签名可见性']
        const keJianXing = shiHeFaKeJianXing(keJianXingRaw) ? keJianXingRaw : 'gong_kai'
        const 白名单Raw = r['签名白名单']
        const 白名单 = Array.isArray(白名单Raw) ? 白名单Raw.map((x) => String(x)) : []
        const qianMing = r['签名']
          ? panDuanKeJian(keJianXing, {
              chaKanZheId: yongHu.用户ID,
              yongYouZheId: haoYouId,
              shiHaoYou: true,
              白名单,
            })
            ? String(r['签名'])
            : null
          : null
        return {
          id: haoYouId,
          yong_hu_ming: r['用户名'],
          ni_cheng: r['昵称'],
          tou_xiang: qianMingTouXiangChuCan(r['头像'], yongHu.用户ID),
          qian_ming: qianMing,
        }
      }),
    })
  } catch (cuoWu) {
    debug日志.error('好友接口', '查询好友列表失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.delete('/:haoYouId', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const haoYouId = String(qingQiu.params.haoYouId || '')
  if (!yanZhengUUID(haoYouId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    await 数据库.query(
      `UPDATE "好友申请" SET "状态" = 'rejected', "更新时间" = NOW()
       WHERE "状态" = 'accepted' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1))`,
      [yongHu.用户ID, haoYouId],
    )
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('好友接口', '删除好友失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

const HaoYouXiaoXiLeiXing = new Set<string>(YunXuXiaoXiLeiXing)

export const HaoYouYuJu = {
  查消息列表: `
  SELECT m."ID", m."发送者ID", m."接收者ID", m."内容", m."类型", m."媒体ID",
         m."已读", m."撤回", m."创建时间", m."内容块", m."被引用消息ID",
         f."SHA256", f."类别", f."原始文件名", f."大小字节", f."时长毫秒", f."宽", f."高"
    FROM "好友消息" m
    LEFT JOIN "媒体文件" f ON f."ID" = m."媒体ID"
   WHERE ((m."发送者ID" = $1 AND m."接收者ID" = $2)
       OR (m."发送者ID" = $2 AND m."接收者ID" = $1))
   ORDER BY m."创建时间" DESC LIMIT $3`,
  查更早消息: `
  SELECT m."ID", m."发送者ID", m."接收者ID", m."内容", m."类型", m."媒体ID",
         m."已读", m."撤回", m."创建时间", m."内容块", m."被引用消息ID",
         f."SHA256", f."类别", f."原始文件名", f."大小字节", f."时长毫秒", f."宽", f."高"
    FROM "好友消息" m
    LEFT JOIN "媒体文件" f ON f."ID" = m."媒体ID"
   WHERE ((m."发送者ID" = $1 AND m."接收者ID" = $2)
       OR (m."发送者ID" = $2 AND m."接收者ID" = $1))
     AND (m."创建时间", m."ID") < ($4::timestamptz, $5::uuid)
   ORDER BY m."创建时间" DESC, m."ID" DESC LIMIT $3`,
  插入消息: `
  INSERT INTO "好友消息" ("发送者ID", "接收者ID", "内容", "类型", "媒体ID", "内容块", "被引用消息ID")
  VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
  RETURNING "ID", "创建时间"`,
} as const

export function yingSheHaoYouXiaoXi(
  row: Record<string, unknown>,
  duZheId: string,
  kuaiShangXiaWen: 块上下文,
): HaoYouXiaoXiChuCan {
  const yiCheHui = row['撤回'] === true
  const sha256 = row['SHA256'] ? String(row['SHA256']).toLowerCase() : ''
  return {
    id: String(row['ID']),
    fa_song_zhe_id: String(row['发送者ID']),
    fa_song_zhe_lei_xing: String(row['发送者ID']) === duZheId ? 'yonghu' : 'duifang',
    jie_shou_zhe_id: String(row['接收者ID']),
    nei_rong: yiCheHui ? '' : String(row['内容'] || ''),
    lei_xing: String(row['类型']),
    nei_rong_kuai: 映射块出参(row, kuaiShangXiaWen, '', 好友块头像(duZheId)),
    bei_yong_xiao_xi_id: row['被引用消息ID'] ? String(row['被引用消息ID']) : null,
    mei_ti_id: yiCheHui || !row['媒体ID'] ? null : String(row['媒体ID']),
    mei_ti_url: yiCheHui || sha256 === '' ? null : shengChengQianMingURL(sha256, duZheId),
    mei_ti_lei_bie: yiCheHui || !row['类别'] ? null : String(row['类别']),
    mei_ti_yuan_shi_wen_jian_ming:
      yiCheHui || !row['原始文件名'] ? null : String(row['原始文件名']),
    mei_ti_da_xiao_zi_jie: yiCheHui || row['大小字节'] == null ? null : Number(row['大小字节']),
    mei_ti_shi_chang_hao_miao: yiCheHui || row['时长毫秒'] == null ? null : Number(row['时长毫秒']),
    mei_ti_kuan: yiCheHui || row['宽'] == null ? null : Number(row['宽']),
    mei_ti_gao: yiCheHui || row['高'] == null ? null : Number(row['高']),
    yi_du: row['已读'] === true,
    yi_che_hui: yiCheHui,
    shi_jian_chuo: new Date(row['创建时间'] as string | Date).getTime(),
  }
}

luYou.get('/消息/:haoYouId', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const haoYouId = String(qingQiu.params.haoYouId || '')
  if (!yanZhengUUID(haoYouId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const xianZhi = Math.max(1, Math.min(50, parseInt(String(qingQiu.query.limit || '20'), 10) || 20))
  const yuanWenYouBiao = String(qingQiu.query.you_biao_shi_jian_chuo ?? '')
  const youBiaoShiJianChuo = /^\d{1,15}$/.test(yuanWenYouBiao) ? Number(yuanWenYouBiao) : null
  const yuanWenYouBiaoId = String(qingQiu.query.you_biao_id ?? '')
  const youBiaoId = yanZhengUUID(yuanWenYouBiaoId) ? yuanWenYouBiaoId : null
  const shiYongYouBiao = youBiaoShiJianChuo !== null && youBiaoId !== null
  try {
    if (!(await shiHaoYou(yongHu.用户ID, haoYouId))) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'feiHaoYou'))
    }
    const jieGuo = shiYongYouBiao
      ? await 数据库.query(HaoYouYuJu.查更早消息, [
          yongHu.用户ID,
          haoYouId,
          xianZhi + 1,
          new Date(youBiaoShiJianChuo as number),
          youBiaoId,
        ])
      : await 数据库.query(HaoYouYuJu.查消息列表, [yongHu.用户ID, haoYouId, xianZhi + 1])
    const hangLie = jieGuo.rows as Record<string, unknown>[]
    const haiYouGengDuo = hangLie.length > xianZhi
    const youXiaoHang = hangLie.slice(0, xianZhi)
    const kuaiShangXiaWen = await gou块上下文(youXiaoHang, 好友块头像(yongHu.用户ID))
    return chengGongXiangYing(xiangYing, {
      lie_biao: youXiaoHang
        .map((r) => yingSheHaoYouXiaoXi(r, yongHu.用户ID, kuaiShangXiaWen))
        .reverse(),
      hai_you_geng_duo: haiYouGengDuo,
    })
  } catch (cuoWu) {
    debug日志.error('好友接口', '查询好友消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/媒体', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))

  const fengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
  if (fengJin.beiFengJin) {
    return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
  }

  const leiBie = String(qingQiu.query.leiBie ?? '')
  if (!shiHaoYouShangChuanLeiBie(leiBie)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiLeiXingFeiFa'))
  }
  const shiChangHaoMiao = leiBie === 'yuyin' ? guiYiHuaShangChuanShiChang(qingQiu.query.shiChangHaoMiao) : null

  const jieShouZheId = String(qingQiu.query.jieShouZheId ?? qingQiu.query.jie_shou_zhe_id ?? '')
  if (!yanZhengUUID(jieShouZheId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  if (jieShouZheId === yongHu.用户ID) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'buNengTianJiaZiJi'))
  }
  try {
    if (!(await shiHaoYou(yongHu.用户ID, jieShouZheId))) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'feiHaoYou'))
    }
  } catch (cuoWu) {
    debug日志.error('好友接口', '好友媒体上传前好友关系校验失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }

  const contentType = String(qingQiu.headers['content-type'] || '')
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiQueShaoWenJian'))
  }

  await new Promise<void>((jieJue) => {
    let yiXiangYing = false
    let chuLiGuoWenJian = false
    const huiYing = (zhi: () => void) => {
      if (yiXiangYing) return
      yiXiangYing = true
      zhi()
    }
    const busboy = Busboy({ headers: qingQiu.headers, defParamCharset: 'utf8', limits: { files: 1 } })

    busboy.on('file', (_fieldMing, wenJianLiu, xinXi) => {
      if (yiXiangYing || chuLiGuoWenJian) {
        wenJianLiu.resume()
        return
      }
      chuLiGuoWenJian = true
      liuShiBaoCunMeiTi(wenJianLiu, xinXi.filename || 'weimingming', xinXi.mimeType || '', leiBie, yongHu.用户ID, shiChangHaoMiao)
        .then((jieGuo) => {
          huiYing(() =>
            chengGongXiangYing(xiangYing, {
              mediaId: jieGuo.mediaId,
              sha256: jieGuo.sha256,
              mime: jieGuo.mime,
              daXiao: jieGuo.daXiao,
              leiBie: jieGuo.leiBie,
              yuanShiWenJianMing: jieGuo.yuanShiWenJianMing,
              mei_ti_url: shengChengQianMingURL(jieGuo.sha256, yongHu.用户ID),
              kuan: jieGuo.kuan,
              gao: jieGuo.gao,
            }),
          )
        })
        .catch(async (cuoWu) => {
          if (cuoWu instanceof MeiTiCunChuCuoWu) {
            const jian = String(cuoWu.fanYiJian)
            const chuCan = panDingMeiTiShenHeChuCan(jian)
            if (chuCan.xuYaoJiWeiGui) {
              await jiLuZhangHaoWeiGui({
                用户ID: yongHu.用户ID,
                ip: 获取IP(qingQiu),
                yuanYin: jian,
                leiXing: '好友媒体',
              })
            }
            huiYing(() => shiBaiXiangYing(xiangYing, chuCan.zhuangTaiMa, chuCan.tiShi))
            return
          }
          debug日志.error('好友接口', '好友媒体上传失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
          huiYing(() => shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'meiTiShangChuanShiBai')))
        })
        .finally(() => {
          if (!wenJianLiu.readableEnded) wenJianLiu.resume()
        })
    })

    busboy.on('error', (cuoWu) => {
      debug日志.error('好友接口', '好友媒体解析失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      huiYing(() => shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa')))
    })

    busboy.on('close', () => {
      if (!chuLiGuoWenJian) {
        huiYing(() => shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiQueShaoWenJian')))
      }
      jieJue()
    })

    qingQiu.pipe(busboy)
  })
})

luYou.post('/消息', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const jieShouZheId = huoQuZiFuChuan(qingQiuTi, 'jieShouZheId') || huoQuZiFuChuan(qingQiuTi, 'jie_shou_zhe_id')
  const yuanNeiRong = (huoQuZiFuChuan(qingQiuTi, 'neiRong') || huoQuZiFuChuan(qingQiuTi, 'nei_rong')).trim().slice(0, 500)
  const yuanLeiXing = huoQuZiFuChuan(qingQiuTi, 'leiXing') || huoQuZiFuChuan(qingQiuTi, 'lei_xing') || 'wenben'
  const yuanMeiTiId = huoQuZiFuChuan(qingQiuTi, 'meiTiId') || huoQuZiFuChuan(qingQiuTi, 'mei_ti_id') || null
  if (!yanZhengUUID(jieShouZheId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  if (!HaoYouXiaoXiLeiXing.has(yuanLeiXing)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const tiJiaoKuaiZhi = qingQiuTi['nei_rong_kuai'] ?? qingQiuTi['neiRongKuai'] ?? qingQiuTi['内容块']
  const yuanShiBeiYongZhi = qingQiuTi['beiYongXiaoXiId'] ?? qingQiuTi['bei_yong_xiao_xi_id'] ?? qingQiuTi['被引用消息ID']
  try {
    if (!(await shiHaoYou(yongHu.用户ID, jieShouZheId))) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'feiHaoYou'))
    }
    const haoYouFengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
    if (haoYouFengJin.beiFengJin) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
    }
    const kuaiXieRu = await qingLi消息块XieRu(tiJiaoKuaiZhi, yongHu.用户ID, '好友消息发送')
    if (!kuaiXieRu.cheng_gong) {
      return shiBaiXiangYing(
        xiangYing,
        kuaiXieRu.zhuang_tai_ma ?? 400,
        kuaiXieRu.ti_shi ?? huoQuFanYi('tongYong', 'canShuBuHeFa'),
      )
    }
    const luoKuKuai = kuaiXieRu.kuai
    const jianYing = kuaiXieRu.jianYing
    const leiXing = jianYing ? jianYing.lei_xing : yuanLeiXing
    const meiTiId = jianYing ? jianYing.mei_ti_id : yuanMeiTiId
    const neiRong = jianYing ? jianYing.nei_rong : yuanNeiRong
    if (!HaoYouXiaoXiLeiXing.has(leiXing)) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }
    if (!neiRong && !meiTiId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'xiaoXiWeiKong'))
    const shenHeWenBen = luoKuKuai ? kuaiShenHeWenBen(luoKuKuai) : neiRong
    const { yanZhengHaoYouMeiTiGuiShu } = await import('../services/好友媒体')
    if (luoKuKuai === null && (leiXing !== 'wenben' || meiTiId)) {
      if (!meiTiId || !yanZhengUUID(meiTiId)) {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiBiXuXianChuanShu'))
      }
      const guiShu = await yanZhengHaoYouMeiTiGuiShu(meiTiId, yongHu.用户ID, leiXing)
      if (!guiShu.he_fa) {
        return shiBaiXiangYing(xiangYing, 400, guiShu.ti_shi)
      }
    }
    if (shenHeWenBen) {
      let shenHe: Awaited<ReturnType<typeof shenHeNeiRongAnQuan>>
      try {
        shenHe = await shenHeNeiRongAnQuan(shenHeWenBen)
      } catch (cuoWu) {
        debug日志.error('好友接口', '好友消息审核异常拦截', { xiang_qing: { cuo_wu: String(cuoWu) } })
        return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
      }
      if (shenHe.wei_gui) {
        if (shenHe.lei_xing !== ShenHeFuWuBuKeYongJian) {
          await jiLuZhangHaoWeiGui({
            用户ID: yongHu.用户ID,
            ip: 获取IP(qingQiu),
            yuanYin: shenHe.li_you || shenHe.lei_xing || '内容违规',
            leiXing: '好友聊天',
          })
          return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui'))
        }
        return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
      }
    }
    if (!neiRong && meiTiId) {
      const { shenHeHaoYouMeiTi } = await import('../services/好友媒体')
      const meiTiShenHe = await shenHeHaoYouMeiTi(meiTiId)
      if (meiTiShenHe.wei_gui) {
        if (meiTiShenHe.lei_xing !== ShenHeFuWuBuKeYongJian) {
          await jiLuZhangHaoWeiGui({
            用户ID: yongHu.用户ID,
            ip: 获取IP(qingQiu),
            yuanYin: meiTiShenHe.li_you || meiTiShenHe.lei_xing || '媒体违规',
            leiXing: '好友媒体',
          })
          return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui'))
        }
        return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
      }
    }
    const beiYong = await 校验被引用(
      yuanShiBeiYongZhi,
      yongHu.用户ID,
      jieShouZheId,
      HaoYou被引用面向,
    )
    if (!beiYong.cheng_gong) {
      return shiBaiXiangYing(
        xiangYing,
        beiYong.zhuang_tai_ma ?? 400,
        beiYong.ti_shi ?? huoQuFanYi('liaoTian', 'yinYongXiaoXiFeiFa'),
      )
    }
    const chaRu = await 数据库.query(HaoYouYuJu.插入消息, [
      yongHu.用户ID,
      jieShouZheId,
      neiRong,
      leiXing,
      meiTiId || null,
      luoKuKuai ? JSON.stringify(luoKuKuai) : null,
      beiYong.id ?? null,
    ])
    try {
      const { chuangJianTongZhi } = await import('../services/通知')
      await chuangJianTongZhi({ jie_shou_zhe_id: jieShouZheId, biao_ti: huoQuFanYi('tongZhi', 'xinHaoYouXiaoXiBiaoTi'), nei_rong: neiRong.slice(0, 50) || huoQuFanYi('tongZhi', 'xinHaoYouXiaoXiFallback') })
    } catch {
      /* 通知失败不阻断发送 */
    }
    return chengGongXiangYing(xiangYing, {
      id: String(chaRu.rows[0]['ID']),
      shi_jian_chuo: new Date(chaRu.rows[0]['创建时间']).getTime(),
    })
  } catch (cuoWu) {
    debug日志.error('好友接口', '发送好友消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/消息/:id/撤回', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const xiaoXiId = String(qingQiu.params.id || '')
  if (!yanZhengUUID(xiaoXiId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const chaXun = await 数据库.query(
      `SELECT "发送者ID", "创建时间", "类型" FROM "好友消息" WHERE "ID" = $1 LIMIT 1`,
      [xiaoXiId],
    )
    if (!chaXun.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('tongYong', 'ziYuanBuCunZai'))
    if (String(chaXun.rows[0]['发送者ID']) !== yongHu.用户ID) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'wuQuanXian'))
    }
    if (Date.now() - new Date(chaXun.rows[0]['创建时间']).getTime() > huoQuCheHuiShiXianHaoMiao(chaXun.rows[0]['类型'])) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'cheHuiChaoShi'))
    }
    await 数据库.query(`UPDATE "好友消息" SET "撤回" = TRUE WHERE "ID" = $1 AND "撤回" = FALSE`, [xiaoXiId])
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('好友接口', '撤回好友消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/消息/:id/重编原文', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  if (qingQiu.params.id === '重编原文') {
    xiangYing.status(404).json({ cheng_gong: false, shu_ju: null })
    return
  }
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const xiaoXiId = String(qingQiu.params.id || '')
  if (!yanZhengUUID(xiaoXiId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const chaXun = await 数据库.query(
      `SELECT "发送者ID", "接收者ID", "类型", "内容", "内容块", "撤回", "创建时间" FROM "好友消息" WHERE "ID" = $1 LIMIT 1`,
      [xiaoXiId],
    )
    if (!chaXun.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('tongYong', 'ziYuanBuCunZai'))
    const hang = chaXun.rows[0] as Record<string, unknown>
    if (String(hang['发送者ID']) !== yongHu.用户ID) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'wuQuanXian'))
    }
    if (hang['撤回'] !== true) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'cheHuiChaoShi'))
    }
    const leiXing = String(hang['类型'] ?? '')
    if (leiXing !== 'wenben' && leiXing !== 'tuPian') {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'cheHuiChaoShi'))
    }
    const chuangJianShiJian = new Date(String(hang['创建时间'])).getTime()
    if (!Number.isFinite(chuangJianShiJian) || Date.now() - chuangJianShiJian > huoQuCheHuiShiXianHaoMiao(leiXing)) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'cheHuiChaoShi'))
    }

    let yuanWen = ''
    if (leiXing === 'tuPian') {
      const kuaiYuan = hang['内容块']
      const kuaiLieBiao = Array.isArray(kuaiYuan) ? kuaiYuan : []
      const wenZiKuai = kuaiLieBiao
        .filter(
          (xiang): xiang is Record<string, unknown> =>
            typeof xiang === 'object' && xiang !== null && xiang['lei_xing'] === 'wenzi',
        )
        .map((xiang) => (typeof xiang['nei_rong'] === 'string' ? xiang['nei_rong'] : ''))
        .filter((wenZi) => wenZi !== '')
      yuanWen = wenZiKuai.join('\n')
    } else {
      yuanWen = String(hang['内容'] ?? '')
    }
    xiangYing.set('Cache-Control', 'no-store')
    return chengGongXiangYing(xiangYing, {
      yuanWen,
      fuWuQiShiJianChuo: Date.now(),
    })
  } catch (cuoWu) {
    debug日志.error('好友接口', '重新编辑原文查询失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/消息/已读/:haoYouId', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const haoYouId = String(qingQiu.params.haoYouId || '')
  if (!yanZhengUUID(haoYouId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    await 数据库.query(`UPDATE "好友消息" SET "已读" = TRUE WHERE "发送者ID" = $1 AND "接收者ID" = $2 AND "已读" = FALSE`, [
      haoYouId,
      yongHu.用户ID,
    ])
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('好友接口', '标记好友消息已读失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

export default luYou
