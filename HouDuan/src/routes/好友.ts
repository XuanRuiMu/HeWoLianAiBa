import { Router } from 'express'
import type { Response } from 'express'
import type { PoolClient } from 'pg'
import Busboy from 'busboy'
import { huoQuFanYi } from '../config/translations'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { debug日志 } from '../utils/debug日志'
import { liaoTianXianLiu } from '../middleware/限流'
import { huoQuCheHuiShiXianHaoMiao } from '../config/消息配置'
import type { RenZhengQingQiu } from '../middleware/认证'
import { 数据库 } from '../数据库'
import { huoQuIo } from '../socket/io'
import { yanZhengUUID } from '../utils/验证'
import { 清洗玩家文本 } from '../utils/控制字符'
import { ShenHeFuWuBuKeYongJian, YunXuXiaoXiLeiXing, guiYiHuaShangChuanShiChang, shiHaoYouShangChuanLeiBie } from '../config/媒体配置'
import { qianMingTouXiangChuCan } from '../services/媒体存储'
import { liuShiBaoCunMeiTi, MeiTiCunChuCuoWu, shengChengQianMingURL } from '../services/媒体存储'
import { panDingMeiTiShenHeChuCan } from '../services/媒体审核出参'
import {
  panDuanKeJian,
  shiHeFaKeJianXing,
  是否公开账号,
  是否可被搜索,
  duQuSheJiaoYinSi,
  cunZaiLaHeiGuanXi,
  type JiaHaoYouFangShi,
} from '../services/可见性'
import { shenHeNeiRongAnQuan } from '../services/安全审核'
import { guiYiHuaYongHuBiaoShi } from '../services/公开编号'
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

const YanZhengXiaoXiZuiDaZiFu = 50

function guiYiDaAn(zhi: string): string {
  return zhi.trim().toLowerCase()
}

function shiFouDaAnZhengQue(tiGong: string, zhengQue: string): boolean {
  return guiYiDaAn(tiGong) === guiYiDaAn(zhengQue)
}

function moRenYanZhengXiaoXi(ming: string): string {
  const qing = ming.trim()
  const quan = Array.from(qing ? `我是${qing}` : '我是')
  return quan.slice(0, YanZhengXiaoXiZuiDaZiFu).join('')
}

async function duQuYongHuMingCheng(yongHuId: string): Promise<string> {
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

async function xieRuShenQing(
  shenQingZheId: string,
  jieShouZheId: string,
  状态: string,
  验证方式: JiaHaoYouFangShi,
  验证状态: string,
  验证消息: string,
  答错次数: number,
): Promise<string> {
  const yiCun = await 数据库.query(
    `SELECT "ID" FROM "好友申请" WHERE "申请者ID" = $1 AND "接收者ID" = $2 LIMIT 1`,
    [shenQingZheId, jieShouZheId],
  )
  let shenQingId = ''
  if (yiCun.rows.length > 0) {
    shenQingId = String(yiCun.rows[0]['ID'])
    await 数据库.query(
      `UPDATE "好友申请" SET "状态" = $2, "更新时间" = NOW() WHERE "ID" = $1`,
      [shenQingId, 状态],
    )
  } else {
    try {
      const chaRu = await 数据库.query(
        `INSERT INTO "好友申请" ("申请者ID", "接收者ID", "状态") VALUES ($1, $2, $3) RETURNING "ID"`,
        [shenQingZheId, jieShouZheId, 状态],
      )
      if (!chaRu.rows.length) return ''
      shenQingId = String(chaRu.rows[0]['ID'])
    } catch (cuoWu) {
      if ((cuoWu as { code?: string }).code !== '23505') throw cuoWu
      const chongCha = await 数据库.query(
        `SELECT "ID" FROM "好友申请" WHERE "申请者ID" = $1 AND "接收者ID" = $2 LIMIT 1`,
        [shenQingZheId, jieShouZheId],
      )
      if (!chongCha.rows.length) return ''
      shenQingId = String(chongCha.rows[0]['ID'])
      await 数据库.query(
        `UPDATE "好友申请" SET "状态" = $2, "更新时间" = NOW() WHERE "ID" = $1`,
        [shenQingId, 状态],
      )
    }
  }
  await 数据库.query(
    `INSERT INTO "好友申请验证" ("申请ID", "验证消息", "验证方式", "验证状态", "答错次数", "更新时间")
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT ("申请ID") DO UPDATE SET "验证消息" = EXCLUDED."验证消息", "验证方式" = EXCLUDED."验证方式", "验证状态" = EXCLUDED."验证状态", "答错次数" = EXCLUDED."答错次数", "更新时间" = NOW()`,
    [shenQingId, 验证消息, 验证方式, 验证状态, 答错次数],
  )
  return shenQingId
}

async function gengXinShenQingZhuangTai(
  shenQingId: string,
  状态: string,
  验证状态: string,
  答错次数: number,
): Promise<void> {
  await 数据库.query(
    `UPDATE "好友申请" SET "状态" = $2, "更新时间" = NOW() WHERE "ID" = $1`,
    [shenQingId, 状态],
  )
  await 数据库.query(
    `UPDATE "好友申请验证" SET "验证状态" = $2, "答错次数" = $3, "更新时间" = NOW() WHERE "申请ID" = $1`,
    [shenQingId, 验证状态, 答错次数],
  )
}

async function faHaoYouShenQingTongZhi(
  shenQingZheId: string,
  jieShouZheId: string,
  yanZhengXiaoXi?: string,
): Promise<void> {
  try {
    const tongZhi = await import('../services/通知')
    if (typeof tongZhi.chuangJianHaoYouShenQingTongZhi === 'function') {
      await tongZhi.chuangJianHaoYouShenQingTongZhi({
        shen_qing_zhe_id: shenQingZheId,
        jie_shou_zhe_id: jieShouZheId,
        yan_zheng_xiao_xi: yanZhengXiaoXi,
      })
      return
    }
    await tongZhi.chuangJianTongZhi({
      fa_song_zhe_id: shenQingZheId,
      jie_shou_zhe_id: jieShouZheId,
      biao_ti: huoQuFanYi('tongZhi', 'xinHaoYouShenQingBiaoTi'),
      nei_rong: huoQuFanYi('tongZhi', 'xinHaoYouShenQingZhengWen'),
    })
  } catch {
    return
  }
}

luYou.get('/搜索', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const guanJianZi = String(qingQiu.query.q || '').trim().slice(0, 50)
  if (!guanJianZi) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'), 'CAN_SHU_CUO_WU')
  if (
    !yanZhengUUID(guanJianZi) &&
    !/^\+?\d{6,15}$/.test(guanJianZi) &&
    !/^[\u4e00-\u9fa5A-Za-z0-9_-]{1,30}$/.test(guanJianZi)
  ) {
    return chengGongXiangYing(xiangYing, { lie_biao: [] })
  }
  try {
    const jieGuo = await 数据库.query(
      `SELECT u."ID", u."手机号", u."用户名", u."昵称", u."头像", u."签名", u."签名可见性", u."签名白名单", u."公开编号", a."公开账号", a."公开手机号", s."可被搜索", s."加好友方式", s."验证问题"
       FROM "用户" u LEFT JOIN "账号公开设置" a ON a."用户ID" = u."ID" LEFT JOIN "社交隐私设置" s ON s."用户ID" = u."ID"
       WHERE (u."手机号" = $1 OR right(u."手机号", 11) = $1 OR u."用户名" = $1 OR u."公开编号" = $1 OR u."ID"::text = $1) AND u."ID" <> $2 LIMIT 10`,
      [guanJianZi, yongHu.用户ID],
    )
    const lieBiao = []
    for (const row of jieGuo.rows) {
      if (!是否公开账号(row['公开账号']) || !是否可被搜索(row['可被搜索'])) continue
      const duiFangId = String(row['ID'])
      if (await cunZaiLaHeiGuanXi(yongHu.用户ID, duiFangId)) continue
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
      const duiFangYinSi = await duQuSheJiaoYinSi(duiFangId)
      const jiaHaoYouFangShi: JiaHaoYouFangShi = duiFangYinSi.jiaHaoYouFangShi
      const yanZhengWenTi =
        jiaHaoYouFangShi === 'wen_ti_yan_zheng' ? duiFangYinSi.yanZhengWenTi : ''
      lieBiao.push({
        id: duiFangId,
        yong_hu_ming: row['昵称'],
        ni_cheng: row['昵称'],
        tou_xiang: qianMingTouXiangChuCan(row['头像'], yongHu.用户ID),
        qian_ming: qianMing,
        shou_ji_hao: yanMaShouJiHao(String(row['手机号'] || ''), row['公开手机号'] === true),
        shi_hao_you: youShiHaoYou,
        gong_kai_bian_hao: row['公开编号'] ? String(row['公开编号']) : null,
        jia_hao_you_fang_shi: jiaHaoYouFangShi,
        yan_zheng_wen_ti: yanZhengWenTi,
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
  const jieShouZheYuanShi = huoQuZiFuChuan(qingQiuTi, 'jieShouZheId') || huoQuZiFuChuan(qingQiuTi, 'jie_shou_zhe_id')
  const jieShouZheId = await guiYiHuaYongHuBiaoShi(jieShouZheYuanShi)
  if (!jieShouZheId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  if (jieShouZheId === yongHu.用户ID) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'buNengTianJiaZiJi'))
  const yuanYanZhengXiaoXi = 清洗玩家文本(huoQuZiFuChuan(qingQiuTi, 'yanZhengXiaoXi') || huoQuZiFuChuan(qingQiuTi, 'yan_zheng_xiao_xi'))
  const yuanYanZhengDaAn = (huoQuZiFuChuan(qingQiuTi, 'yanZhengDaAn') || huoQuZiFuChuan(qingQiuTi, 'yan_zheng_da_an')).trim()
  try {
    const muBiao = await 数据库.query(`SELECT "ID" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [jieShouZheId])
    if (!muBiao.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('tongYong', 'ziYuanBuCunZai'))
    if (await cunZaiLaHeiGuanXi(yongHu.用户ID, jieShouZheId)) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'duiFangJuJueTianJia'))
    }
    const sheZhi = await 数据库.query(`SELECT "公开账号" FROM "账号公开设置" WHERE "用户ID" = $1 LIMIT 1`, [jieShouZheId])
    if (sheZhi.rows.length > 0 && !是否公开账号(sheZhi.rows[0]['公开账号'])) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'duiFangJuJueTianJia'))
    }
    if (await shiHaoYou(yongHu.用户ID, jieShouZheId)) {
      return shiBaiXiangYing(xiangYing, 409, huoQuFanYi('haoYou', 'yiShiHaoYou'))
    }
    const duiFangYinSi = await duQuSheJiaoYinSi(jieShouZheId)
    const fangShi: JiaHaoYouFangShi =
      duiFangYinSi.jiaHaoYouFangShi === 'wen_ti_yan_zheng' &&
      (!duiFangYinSi.yanZhengWenTi.trim() || !duiFangYinSi.yanZhengDaAn.trim())
        ? 'yan_zheng_xiao_xi'
        : duiFangYinSi.jiaHaoYouFangShi
    const yiCun = await 数据库.query(
      `SELECT a."ID", a."状态", a."申请者ID", v."验证状态", v."验证方式", v."答错次数"
       FROM "好友申请" a LEFT JOIN "好友申请验证" v ON v."申请ID" = a."ID"
       WHERE ((a."申请者ID" = $1 AND a."接收者ID" = $2) OR (a."申请者ID" = $2 AND a."接收者ID" = $1)) AND a."状态" = 'pending' LIMIT 1`,
      [yongHu.用户ID, jieShouZheId],
    )
    const yiCunHang = yiCun.rows[0] as Record<string, unknown> | undefined
    const shiWenTiChongShi = Boolean(
      yiCunHang &&
        String(yiCunHang['申请者ID']) === yongHu.用户ID &&
        String(yiCunHang['验证状态'] || 'wu') === 'dai_yan_zheng',
    )
    if (yiCunHang && !shiWenTiChongShi) {
      return shiBaiXiangYing(xiangYing, 409, huoQuFanYi('haoYou', 'yiFaSongShenQing'))
    }
    if (shiWenTiChongShi && yiCunHang) {
      const shenQingId = String(yiCunHang['ID'])
      if (fangShi !== 'wen_ti_yan_zheng') {
        const ming = await duQuYongHuMingCheng(yongHu.用户ID)
        const xiaoXi = yuanYanZhengXiaoXi || moRenYanZhengXiaoXi(ming)
        if (Array.from(xiaoXi).length > YanZhengXiaoXiZuiDaZiFu) {
          return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'), 'YAN_ZHENG_XIAO_XI_GUO_CHANG')
        }
        await xieRuShenQing(yongHu.用户ID, jieShouZheId, 'pending', 'yan_zheng_xiao_xi', 'wu', xiaoXi, 0)
        await faHaoYouShenQingTongZhi(yongHu.用户ID, jieShouZheId, xiaoXi)
        return chengGongXiangYing(xiangYing, { cheng_gong: true, jie_guo: 'yi_fa_song' })
      }
      if (!yuanYanZhengDaAn) {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'), 'YAN_ZHENG_DA_AN_QUE_SHAO')
      }
      if (shiFouDaAnZhengQue(yuanYanZhengDaAn, duiFangYinSi.yanZhengDaAn)) {
        await gengXinShenQingZhuangTai(shenQingId, 'accepted', 'zi_dong_tong_guo', 0)
        return chengGongXiangYing(xiangYing, { cheng_gong: true, jie_guo: 'zi_dong_tong_guo' })
      }
      await gengXinShenQingZhuangTai(shenQingId, 'pending', 'dai_ren_gong', 2)
      await faHaoYouShenQingTongZhi(yongHu.用户ID, jieShouZheId)
      return chengGongXiangYing(xiangYing, { cheng_gong: true, jie_guo: 'dai_ren_gong' })
    }
    if (fangShi === 'wu_xu_yan_zheng') {
      await xieRuShenQing(yongHu.用户ID, jieShouZheId, 'accepted', 'wu_xu_yan_zheng', 'zi_dong_tong_guo', '', 0)
      return chengGongXiangYing(xiangYing, { cheng_gong: true, jie_guo: 'zi_dong_tong_guo' })
    }
    if (fangShi === 'wen_ti_yan_zheng') {
      if (!yuanYanZhengDaAn) {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'), 'YAN_ZHENG_DA_AN_QUE_SHAO')
      }
      if (shiFouDaAnZhengQue(yuanYanZhengDaAn, duiFangYinSi.yanZhengDaAn)) {
        await xieRuShenQing(yongHu.用户ID, jieShouZheId, 'accepted', 'wen_ti_yan_zheng', 'zi_dong_tong_guo', '', 0)
        return chengGongXiangYing(xiangYing, { cheng_gong: true, jie_guo: 'zi_dong_tong_guo' })
      }
      await xieRuShenQing(yongHu.用户ID, jieShouZheId, 'pending', 'wen_ti_yan_zheng', 'dai_yan_zheng', '', 1)
      return chengGongXiangYing(xiangYing, { cheng_gong: true, jie_guo: 'da_an_cuo_wu', sheng_yu_chong_shi_ci_shu: 1 })
    }
    const ming = await duQuYongHuMingCheng(yongHu.用户ID)
    const xiaoXi = yuanYanZhengXiaoXi || moRenYanZhengXiaoXi(ming)
    if (Array.from(xiaoXi).length > YanZhengXiaoXiZuiDaZiFu) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'), 'YAN_ZHENG_XIAO_XI_GUO_CHANG')
    }
    await xieRuShenQing(yongHu.用户ID, jieShouZheId, 'pending', 'yan_zheng_xiao_xi', 'wu', xiaoXi, 0)
    await faHaoYouShenQingTongZhi(yongHu.用户ID, jieShouZheId, xiaoXi)
    return chengGongXiangYing(xiangYing, { cheng_gong: true, jie_guo: 'yi_fa_song' })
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
      `SELECT a."ID", a."申请者ID", a."创建时间", u."用户名", u."昵称", u."头像",
              COALESCE(v."验证消息", '') AS "验证消息",
              COALESCE(v."验证方式", 'yan_zheng_xiao_xi') AS "验证方式",
              COALESCE(v."验证状态", 'wu') AS "验证状态"
       FROM "好友申请" a JOIN "用户" u ON u."ID" = a."申请者ID"
       LEFT JOIN "好友申请验证" v ON v."申请ID" = a."ID"
       WHERE a."接收者ID" = $1 AND a."状态" = 'pending' AND COALESCE(v."验证状态", 'wu') <> 'dai_yan_zheng'
       ORDER BY a."创建时间" DESC LIMIT 50`,
      [yongHu.用户ID],
    )
    return chengGongXiangYing(xiangYing, {
      lie_biao: jieGuo.rows.map((r) => ({
        id: String(r['ID']),
        shen_qing_zhe_id: String(r['申请者ID']),
        yong_hu_ming: r['昵称'],
        ni_cheng: r['昵称'],
        tou_xiang: qianMingTouXiangChuCan(r['头像'], yongHu.用户ID),
        chuang_jian_shi_jian: r['创建时间'],
        yan_zheng_xiao_xi: String(r['验证消息'] || ''),
        yan_zheng_fang_shi: String(r['验证方式'] || 'yan_zheng_xiao_xi'),
        yan_zheng_zhuang_tai: String(r['验证状态'] || 'wu'),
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
      `SELECT a."ID", a."接收者ID", a."状态", a."创建时间", u."用户名", u."昵称", u."头像",
              COALESCE(v."验证消息", '') AS "验证消息",
              COALESCE(v."验证方式", 'yan_zheng_xiao_xi') AS "验证方式",
              COALESCE(v."验证状态", 'wu') AS "验证状态"
       FROM "好友申请" a JOIN "用户" u ON u."ID" = a."接收者ID"
       LEFT JOIN "好友申请验证" v ON v."申请ID" = a."ID"
       WHERE a."申请者ID" = $1 AND a."状态" = 'pending'
       ORDER BY a."创建时间" DESC LIMIT 50`,
      [yongHu.用户ID],
    )
    return chengGongXiangYing(xiangYing, {
      lie_biao: jieGuo.rows.map((r) => ({
        id: String(r['ID']),
        jie_shou_zhe_id: String(r['接收者ID']),
        zhuang_tai: r['状态'],
        yong_hu_ming: r['昵称'],
        ni_cheng: r['昵称'],
        tou_xiang: qianMingTouXiangChuCan(r['头像'], yongHu.用户ID),
        chuang_jian_shi_jian: r['创建时间'],
        yan_zheng_xiao_xi: String(r['验证消息'] || ''),
        yan_zheng_fang_shi: String(r['验证方式'] || 'yan_zheng_xiao_xi'),
        yan_zheng_zhuang_tai: String(r['验证状态'] || 'wu'),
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
    try {
      const tongZhi = await import('../services/通知')
      if (typeof tongZhi.chuangJianHaoYouShenQingJieGuoTongZhi === 'function') {
        await tongZhi.chuangJianHaoYouShenQingJieGuoTongZhi({
          shen_qing_zhe_id: String(jieGuo.rows[0]['申请者ID']),
          jie_shou_zhe_id: yongHu.用户ID,
          jie_guo: 'accepted',
        })
      }
    } catch {
    }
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
       WHERE "ID" = $1 AND "接收者ID" = $2 AND "状态" = 'pending' RETURNING "ID", "申请者ID"`,
      [shenQingId, yongHu.用户ID],
    )
    if (!jieGuo.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('haoYou', 'shenQingBuCunZai'))
    try {
      const shenQingZheId = jieGuo.rows[0]['申请者ID'] ? String(jieGuo.rows[0]['申请者ID']) : ''
      if (shenQingZheId) {
        const tongZhi = await import('../services/通知')
        if (typeof tongZhi.chuangJianHaoYouShenQingJieGuoTongZhi === 'function') {
          await tongZhi.chuangJianHaoYouShenQingJieGuoTongZhi({
            shen_qing_zhe_id: shenQingZheId,
            jie_shou_zhe_id: yongHu.用户ID,
            jie_guo: 'rejected',
          })
        }
      }
    } catch {
    }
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
        u."用户名", u."昵称", u."头像", u."签名", u."签名可见性", u."签名白名单", u."公开编号",
        (SELECT COUNT(*) FROM "好友消息" m
         WHERE m."发送者ID" = CASE WHEN a."申请者ID" = $1 THEN a."接收者ID" ELSE a."申请者ID" END
           AND m."接收者ID" = $1 AND m."已读" = FALSE AND m."撤回" = FALSE) AS "未读数"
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
          yong_hu_ming: r['昵称'],
          ni_cheng: r['昵称'],
          tou_xiang: qianMingTouXiangChuCan(r['头像'], yongHu.用户ID),
          qian_ming: qianMing,
          gong_kai_bian_hao: r['公开编号'] ? String(r['公开编号']) : null,
          wei_du_shu: Number(r['未读数'] || 0),
        }
      }),
    })
  } catch (cuoWu) {
    debug日志.error('好友接口', '查询好友列表失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/未读', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const jieGuo = await 数据库.query(
      `SELECT "发送者ID", COUNT(*) AS "未读数" FROM "好友消息"
       WHERE "接收者ID" = $1 AND "已读" = FALSE AND "撤回" = FALSE
       GROUP BY "发送者ID"`,
      [yongHu.用户ID],
    )
    const lieBiao = jieGuo.rows.map((r) => ({
      hao_you_id: String(r['发送者ID']),
      wei_du_shu: Number(r['未读数'] || 0),
    }))
    const zongShu = lieBiao.reduce((he, xiang) => he + xiang.wei_du_shu, 0)
    return chengGongXiangYing(xiangYing, { zong_shu: zongShu, lie_biao: lieBiao })
  } catch (cuoWu) {
    debug日志.error('好友接口', '查询好友未读失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/黑名单', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const jieGuo = await 数据库.query(
      `SELECT h."被拉黑者ID", h."创建时间", u."用户名", u."昵称", u."头像"
       FROM "黑名单" h JOIN "用户" u ON u."ID" = h."被拉黑者ID"
       WHERE h."用户ID" = $1 ORDER BY h."创建时间" DESC LIMIT 200`,
      [yongHu.用户ID],
    )
    return chengGongXiangYing(xiangYing, {
      lie_biao: jieGuo.rows.map((r) => ({
        id: String(r['被拉黑者ID']),
        yong_hu_ming: r['昵称'],
        ni_cheng: r['昵称'],
        tou_xiang: qianMingTouXiangChuCan(r['头像'], yongHu.用户ID),
        chuang_jian_shi_jian: r['创建时间'],
      })),
    })
  } catch (cuoWu) {
    debug日志.error('好友接口', '查询黑名单失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/黑名单', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const beiLaHeiZheYuanShi =
    huoQuZiFuChuan(qingQiuTi, 'yongHuId') ||
    huoQuZiFuChuan(qingQiuTi, 'yong_hu_id') ||
    huoQuZiFuChuan(qingQiuTi, 'beiLaHeiZheId') ||
    huoQuZiFuChuan(qingQiuTi, 'bei_la_hei_zhe_id')
  const beiLaHeiZheId = await guiYiHuaYongHuBiaoShi(beiLaHeiZheYuanShi)
  if (!beiLaHeiZheId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  if (beiLaHeiZheId === yongHu.用户ID) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  let keHu: PoolClient | null = null
  try {
    const muBiao = await 数据库.query(`SELECT "ID" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [beiLaHeiZheId])
    if (!muBiao.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('tongYong', 'ziYuanBuCunZai'))
    keHu = await 数据库.connect()
    await keHu.query('BEGIN')
    await keHu.query(
      `INSERT INTO "黑名单" ("用户ID", "被拉黑者ID") VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [yongHu.用户ID, beiLaHeiZheId],
    )
    const jieChu = await keHu.query(
      `UPDATE "好友申请" SET "状态" = 'rejected', "更新时间" = NOW()
       WHERE "状态" IN ('accepted', 'pending') AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1))`,
      [yongHu.用户ID, beiLaHeiZheId],
    )
    await keHu.query('COMMIT')
    return chengGongXiangYing(xiangYing, { cheng_gong: true, jie_chu_hao_you: (jieChu.rowCount || 0) > 0 })
  } catch (cuoWu) {
    if (keHu) {
      try {
        await keHu.query('ROLLBACK')
      } catch {
        void 0
      }
    }
    debug日志.error('好友接口', '拉黑用户失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  } finally {
    keHu?.release()
  }
})

luYou.delete('/黑名单/:yongHuId', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const beiLaHeiZheYuanShi = String(qingQiu.params.yongHuId || '')
  const beiLaHeiZheId = await guiYiHuaYongHuBiaoShi(beiLaHeiZheYuanShi)
  if (!beiLaHeiZheId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    await 数据库.query(
      `DELETE FROM "黑名单" WHERE "用户ID" = $1 AND "被拉黑者ID" = $2`,
      [yongHu.用户ID, beiLaHeiZheId],
    )
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('好友接口', '移除黑名单失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.delete('/:haoYouId', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const haoYouYuanShi = String(qingQiu.params.haoYouId || '')
  const haoYouId = await guiYiHuaYongHuBiaoShi(haoYouYuanShi)
  if (!haoYouId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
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
  查单条消息: `
  SELECT m."ID", m."发送者ID", m."接收者ID", m."内容", m."类型", m."媒体ID",
         m."已读", m."撤回", m."创建时间", m."内容块", m."被引用消息ID",
         f."SHA256", f."类别", f."原始文件名", f."大小字节", f."时长毫秒", f."宽", f."高"
    FROM "好友消息" m
    LEFT JOIN "媒体文件" f ON f."ID" = m."媒体ID"
   WHERE m."ID" = $1 LIMIT 1`,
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
  const haoYouYuanShi = String(qingQiu.params.haoYouId || '')
  const haoYouId = await guiYiHuaYongHuBiaoShi(haoYouYuanShi)
  if (!haoYouId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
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
    if (await cunZaiLaHeiGuanXi(yongHu.用户ID, haoYouId)) {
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

  const jieShouZheYuanShi = String(qingQiu.query.jieShouZheId ?? qingQiu.query.jie_shou_zhe_id ?? '')
  const jieShouZheId = await guiYiHuaYongHuBiaoShi(jieShouZheYuanShi)
  if (!jieShouZheId) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  if (jieShouZheId === yongHu.用户ID) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('haoYou', 'buNengTianJiaZiJi'))
  }
  try {
    if (!(await shiHaoYou(yongHu.用户ID, jieShouZheId))) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'feiHaoYou'))
    }
    if (await cunZaiLaHeiGuanXi(yongHu.用户ID, jieShouZheId)) {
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
  const jieShouZheYuanShi = huoQuZiFuChuan(qingQiuTi, 'jieShouZheId') || huoQuZiFuChuan(qingQiuTi, 'jie_shou_zhe_id')
  const jieShouZheId = await guiYiHuaYongHuBiaoShi(jieShouZheYuanShi)
  const yuanNeiRong = (huoQuZiFuChuan(qingQiuTi, 'neiRong') || huoQuZiFuChuan(qingQiuTi, 'nei_rong')).trim().slice(0, 500)
  const yuanLeiXing = huoQuZiFuChuan(qingQiuTi, 'leiXing') || huoQuZiFuChuan(qingQiuTi, 'lei_xing') || 'wenben'
  const yuanMeiTiId = huoQuZiFuChuan(qingQiuTi, 'meiTiId') || huoQuZiFuChuan(qingQiuTi, 'mei_ti_id') || null
  if (!jieShouZheId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  if (!HaoYouXiaoXiLeiXing.has(yuanLeiXing)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const tiJiaoKuaiZhi = qingQiuTi['nei_rong_kuai'] ?? qingQiuTi['neiRongKuai'] ?? qingQiuTi['内容块']
  const yuanShiBeiYongZhi = qingQiuTi['beiYongXiaoXiId'] ?? qingQiuTi['bei_yong_xiao_xi_id'] ?? qingQiuTi['被引用消息ID']
  try {
    if (!(await shiHaoYou(yongHu.用户ID, jieShouZheId))) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('haoYou', 'feiHaoYou'))
    }
    if (await cunZaiLaHeiGuanXi(yongHu.用户ID, jieShouZheId)) {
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
    const xiaoXiId = String(chaRu.rows[0]['ID'])
    const shiJianChuo = new Date(chaRu.rows[0]['创建时间']).getTime()
    let tuiSongZaiHe: HaoYouXiaoXiChuCan | null = null
    try {
      const wanZheng = await 数据库.query(HaoYouYuJu.查单条消息, [xiaoXiId])
      const hang = wanZheng.rows[0] as Record<string, unknown> | undefined
      if (hang) {
        const kuaiShangXiaWen = await gou块上下文([hang], 好友块头像(jieShouZheId))
        tuiSongZaiHe = yingSheHaoYouXiaoXi(hang, jieShouZheId, kuaiShangXiaWen)
      }
    } catch {
    }
    try {
      const io = huoQuIo()
      if (io) {
        io.to(jieShouZheId).emit(
          '好友消息新',
          tuiSongZaiHe ?? {
            id: xiaoXiId,
            fa_song_zhe_id: yongHu.用户ID,
            fa_song_zhe_lei_xing: 'duifang',
            jie_shou_zhe_id: jieShouZheId,
            nei_rong: neiRong,
            lei_xing: leiXing,
            nei_rong_kuai: [],
            bei_yong_xiao_xi_id: beiYong.id ?? null,
            mei_ti_id: meiTiId || null,
            mei_ti_url: null,
            mei_ti_lei_bie: null,
            mei_ti_yuan_shi_wen_jian_ming: null,
            mei_ti_da_xiao_zi_jie: null,
            mei_ti_shi_chang_hao_miao: null,
            mei_ti_kuan: null,
            mei_ti_gao: null,
            yi_du: false,
            yi_che_hui: false,
            shi_jian_chuo: shiJianChuo,
          },
        )
      }
    } catch {
    }
    try {
      const { chuangJianTongZhi } = await import('../services/通知')
      await chuangJianTongZhi({
        fa_song_zhe_id: yongHu.用户ID,
        jie_shou_zhe_id: jieShouZheId,
        biao_ti: huoQuFanYi('tongZhi', 'xinHaoYouXiaoXiBiaoTi'),
        nei_rong: neiRong.slice(0, 50) || huoQuFanYi('tongZhi', 'xinHaoYouXiaoXiFallback'),
        lei_xing: 'haoYouXiaoXi',
        mu_biao_id: yongHu.用户ID,
        dui_xiang_lei_xing: 'haoYou',
        dui_xiang_id: yongHu.用户ID,
      })
    } catch {
      /* 通知失败不阻断发送 */
    }
    return chengGongXiangYing(xiangYing, {
      id: xiaoXiId,
      shi_jian_chuo: shiJianChuo,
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

luYou.put('/消息/全部已读', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const jieGuo = await 数据库.query(
      `UPDATE "好友消息" SET "已读" = TRUE WHERE "接收者ID" = $1 AND "已读" = FALSE`,
      [yongHu.用户ID],
    )
    await 数据库
      .query(
        `UPDATE "通知" SET "已读" = true, "已读时间" = NOW()
         WHERE "接收者ID" = $1 AND "类型" = 'haoYouXiaoXi' AND "已读" = false`,
        [yongHu.用户ID],
      )
      .catch(() => undefined)
    return chengGongXiangYing(xiangYing, { yi_du_shu: jieGuo.rowCount || 0 })
  } catch (cuoWu) {
    debug日志.error('好友接口', '全部已读好友消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/消息/已读/:haoYouId', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const haoYouYuanShi = String(qingQiu.params.haoYouId || '')
  const haoYouId = await guiYiHuaYongHuBiaoShi(haoYouYuanShi)
  if (!haoYouId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    await 数据库.query(`UPDATE "好友消息" SET "已读" = TRUE WHERE "发送者ID" = $1 AND "接收者ID" = $2 AND "已读" = FALSE`, [
      haoYouId,
      yongHu.用户ID,
    ])
    await 数据库
      .query(
        `UPDATE "通知" SET "已读" = true, "已读时间" = NOW()
         WHERE "接收者ID" = $1 AND "类型" = 'haoYouXiaoXi' AND "目标ID" = $2 AND "已读" = false`,
        [yongHu.用户ID, haoYouId],
      )
      .catch(() => undefined)
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('好友接口', '标记好友消息已读失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

export default luYou
