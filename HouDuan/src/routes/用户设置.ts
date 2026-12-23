import { Router } from 'express'
import type { Response } from 'express'
import Busboy from 'busboy'
import { huoQuFanYi } from '../config/translations'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { debug日志 } from '../utils/debug日志'
import { liaoTianXianLiu } from '../middleware/限流'
import type { RenZhengQingQiu } from '../middleware/认证'
import { 数据库 } from '../数据库'
import {
  liuShiBaoCunMeiTi,
  MeiTiCunChuCuoWu,
  shengChengMeiTiYinYong,
  shengChengQianMingURL,
  qianMingTouXiangChuCan,
  zhongXinQianMingMeiTiURL,
  type MeiTiBaoCunJieGuo,
} from '../services/媒体存储'
import {
  WaiGuanCuoWu,
  guiYiCunChuShuJu,
  guiYiShangChuanShuJu,
  shengChengChuCan,
  tiQuShuJuNeiSha,
} from '../services/外观自定义'
import { panDingMeiTiShenHeChuCan } from '../services/媒体审核出参'
import { chaXunZhangHaoFengJin, jiLuZhangHaoWeiGui } from '../services/账号封禁'
import {
  是否公开账号,
  duQuSheJiaoYinSi,
  shiHeFaJiaHaoYouFangShi,
  type JiaHaoYouFangShi,
} from '../services/可见性'
import { 获取IP } from '../services/IP封禁'
import { 清洗玩家文本 } from '../utils/控制字符'
import {
  QiPaoAiMoRen,
  QiPaoZiJiMoRen,
  shiHeFaQiPao as danYuanShiHeFaQiPao,
} from '../config/气泡主题'

const luYou = Router()

const LiaoTianBeiJingYuShe = new Set(['moRen', 'miWuSenLin', 'haiYangZhiLan', 'fenSeMengJing', 'yeKongXingHe', 'miSeTianYuan', 'chenWuQing', 'muZiXingYe'])
const BeiJingUrlZuiDaChangDu = 2000
const MeiTiQianMingLuJing = /^\/api\/媒体\/[0-9a-f]{64}(\?e=\d{1,12}&s=[0-9a-f]+)?$/
const NeiWangZhuJi = [/^localhost$/i, /^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^0\.0\.0\.0$/, /^169\.254\./, /^\[?(::1|::ffff:.*|::)\]?$/i]

function shiZiDingYiBeiJingURL(zhi: unknown): boolean {
  if (typeof zhi !== 'string') return false
  const qingLi = zhi.trim()
  if (!qingLi || qingLi.length > BeiJingUrlZuiDaChangDu) return false
  if (qingLi.startsWith('/')) {
    if (MeiTiQianMingLuJing.test(qingLi)) return true
    const xinQianMing = /^\/api\/媒体\/[0-9a-f]{64}\?e=\d{1,12}&u=[0-9a-f-]{36}&t=\d{1,15}&s=[0-9a-f]+$/i.test(qingLi)
    return xinQianMing
  }
  let jieXi: URL
  try {
    jieXi = new URL(qingLi)
  } catch {
    return false
  }
  if (jieXi.protocol !== 'https:') return false
  if (jieXi.username || jieXi.password) return false
  if (NeiWangZhuJi.some((biaoDaShi) => biaoDaShi.test(jieXi.hostname))) return false
  return true
}

function shiHeFaLiaoTianBeiJing(zhi: unknown): zhi is string {
  return typeof zhi === 'string' && (LiaoTianBeiJingYuShe.has(zhi) || shiZiDingYiBeiJingURL(zhi))
}

export function shiHeFaQiPao(zhi: unknown): zhi is string {
  return danYuanShiHeFaQiPao(zhi)
}

function duQuQiPao(sheZhi: Record<string, unknown>, jian: string, moRen: string): string {
  const zhi = sheZhi[jian]
  return shiHeFaQiPao(zhi) ? String(zhi) : moRen
}

async function queBaoSheZhiHang(用户ID: string): Promise<Record<string, unknown>> {
  await 数据库.query(
    `INSERT INTO "用户设置" ("用户ID") VALUES ($1) ON CONFLICT DO NOTHING`,
    [用户ID],
  )
  const jieGuo = await 数据库.query(`SELECT * FROM "用户设置完整" WHERE "用户ID" = $1 LIMIT 1`, [用户ID])
  return jieGuo.rows[0] as Record<string, unknown>
}

async function 写入账号公开设置(
  用户ID: string,
  字段: Partial<{ 公开账号: boolean; 公开手机号: boolean; 公开邮箱: boolean }>,
): Promise<void> {
  const 键 = (Object.keys(字段) as Array<keyof typeof 字段>).filter((jian) => 字段[jian] !== undefined)
  if (键.length === 0) return
  const 参数 = 键.map((jian) => 字段[jian] as unknown)
  const 赋值 = 键.map((jian, xu) => `"${jian}" = $${xu + 1}`).join(', ')
  const gengXin = await 数据库.query(
    `UPDATE "账号公开设置" SET ${赋值}, "更新时间" = NOW() WHERE "用户ID" = $${键.length + 1}`,
    [...参数, 用户ID],
  )
  if ((gengXin.rowCount || 0) > 0) return
  const 列 = 键.map((jian) => `"${jian}"`).join(', ')
  const 占位 = 键.map((_, xu) => `$${xu + 2}`).join(', ')
  const chaRu = await 数据库.query(
    `INSERT INTO "账号公开设置" ("用户ID", ${列}) VALUES ($1, ${占位}) ON CONFLICT DO NOTHING`,
    [用户ID, ...参数],
  )
  if ((chaRu.rowCount || 0) === 0) {
    await 数据库.query(
      `UPDATE "账号公开设置" SET ${赋值}, "更新时间" = NOW() WHERE "用户ID" = $${键.length + 1}`,
      [...参数, 用户ID],
    )
  }
}

async function jieShouTuPianShangChuan(
  qingQiu: RenZhengQingQiu,
  xiangYing: Response,
  weiGuiLeiXing: string,
  chengGong: (
    用户ID: string,
    jieGuo: MeiTiBaoCunJieGuo,
  ) => Promise<Record<string, unknown>> | Record<string, unknown>,
): Promise<void> {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) {
    shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    return
  }
  const shangChuanFengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
  if (shangChuanFengJin.beiFengJin) {
    shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
    return
  }
  const contentType = String(qingQiu.headers['content-type'] || '')
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiQueShaoWenJian'))
    return
  }
  await new Promise<void>((jieJue) => {
    let yiXiangYing = false
    let chuLiGuoWenJian = false
    const huiYing = (fn: () => void) => {
      if (yiXiangYing) return
      yiXiangYing = true
      fn()
    }
    const busboy = Busboy({ headers: qingQiu.headers, defParamCharset: 'utf8', limits: { files: 1 } })
    busboy.on('file', (_fieldMing, wenJianLiu, xinXi) => {
      if (yiXiangYing || chuLiGuoWenJian) {
        wenJianLiu.resume()
        return
      }
      chuLiGuoWenJian = true
      liuShiBaoCunMeiTi(
        wenJianLiu,
        xinXi.filename || 'wai-guan-tu-pian',
        xinXi.mimeType || '',
        'tupian',
        yongHu.用户ID,
      )
        .then(async (jieGuo) => {
          try {
            const shuJu = await chengGong(yongHu.用户ID, jieGuo)
            huiYing(() => chengGongXiangYing(xiangYing, shuJu))
          } catch (cuoWu) {
            if (cuoWu instanceof WaiGuanCuoWu) {
              huiYing(() => shiBaiXiangYing(xiangYing, 400, cuoWu.fanYiJian))
              return
            }
            debug日志.error('用户设置接口', '外观图片落库失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
            huiYing(() => shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu')))
          }
        })
        .catch(async (cuoWu) => {
          if (cuoWu instanceof MeiTiCunChuCuoWu) {
            const chuCan = panDingMeiTiShenHeChuCan(String(cuoWu.fanYiJian))
            if (chuCan.xuYaoJiWeiGui) {
              await jiLuZhangHaoWeiGui({
                用户ID: yongHu.用户ID,
                ip: 获取IP(qingQiu),
                yuanYin: String(cuoWu.fanYiJian),
                leiXing: weiGuiLeiXing,
              })
            }
            huiYing(() => shiBaiXiangYing(xiangYing, chuCan.zhuangTaiMa, chuCan.tiShi))
            return
          }
          debug日志.error('用户设置接口', '外观图片上传失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
          huiYing(() => shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'meiTiShangChuanShiBai')))
        })
        .finally(() => {
          if (!wenJianLiu.readableEnded) wenJianLiu.resume()
        })
    })
    busboy.on('error', (cuoWu) => {
      debug日志.error('用户设置接口', '外观图片解析失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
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
}

luYou.get('/', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const sheZhi = await queBaoSheZhiHang(yongHu.用户ID)
    const yongHuHang = await 数据库.query(
      `SELECT "ID", "手机号", "用户名", "昵称", "头像", "签名", "签名可见性", "签名白名单", "公开编号" FROM "用户" WHERE "ID" = $1 LIMIT 1`,
      [yongHu.用户ID],
    )
    const hang = yongHuHang.rows[0] as Record<string, unknown> | undefined
    const 白名单Raw = hang?.['签名白名单']
    const sheJiao = await duQuSheJiaoYinSi(yongHu.用户ID)
    const { tiQuMeiTiSha } = await import('../services/媒体存储')
    const cunChuBeiJing = String(sheZhi['聊天背景'] || 'moRen')
    const beiJingSha = tiQuMeiTiSha(cunChuBeiJing)
    const zhanShiBeiJing = beiJingSha ? zhongXinQianMingMeiTiURL(cunChuBeiJing, yongHu.用户ID) || 'moRen' : cunChuBeiJing
    const cunChuQian = String(sheZhi['聊天背景浅色'] || '')
    const cunChuShen = String(sheZhi['聊天背景深色'] || '')
    const jieSuoBeiJing = (cunChu: string): string => {
      const luoKu = cunChu || cunChuBeiJing
      const sha = tiQuMeiTiSha(luoKu)
      return sha ? zhongXinQianMingMeiTiURL(luoKu, yongHu.用户ID) || 'moRen' : luoKu
    }
    const zhanShiQian = jieSuoBeiJing(cunChuQian)
    const zhanShiShen = jieSuoBeiJing(cunChuShen)
    const duiXiang = await 数据库.query(
      `SELECT "ID", "头像" FROM "角色" WHERE "用户ID" = $1 ORDER BY "创建时间" DESC LIMIT 1`,
      [yongHu.用户ID],
    )
    const duiXiangHang = duiXiang.rows[0] as Record<string, unknown> | undefined
    const duiXiangTouXiangCun = duiXiangHang?.['头像'] ? String(duiXiangHang['头像']) : ''
    const duiXiangTouXiang = duiXiangTouXiangCun
      ? zhongXinQianMingMeiTiURL(duiXiangTouXiangCun, yongHu.用户ID) || duiXiangTouXiangCun
      : null
    const waiGuan = guiYiCunChuShuJu(sheZhi['外观自定义'])
    return chengGongXiangYing(xiangYing, {
      uid: yongHu.用户ID,
      shou_ji_hao: String(hang?.['手机号'] || ''),
      tou_xiang: qianMingTouXiangChuCan(hang?.['头像'], yongHu.用户ID),
      qian_ming: hang?.['签名'] ? String(hang['签名']) : null,
      qian_ming_ke_jian_xing: typeof hang?.['签名可见性'] === 'string' ? String(hang['签名可见性']) : 'gong_kai',
      qian_ming_bai_ming_dan: Array.isArray(白名单Raw) ? 白名单Raw.map((x) => String(x)) : [],
      liao_tian_bei_jing: zhanShiBeiJing,
      liao_tian_bei_jing_qian: zhanShiQian,
      liao_tian_bei_jing_shen: zhanShiShen,
      qi_pao_zi_ji: duQuQiPao(sheZhi, '气泡自己', QiPaoZiJiMoRen),
      qi_pao_ai: duQuQiPao(sheZhi, '气泡AI', QiPaoAiMoRen),
      gong_kai_zhang_hao: 是否公开账号(sheZhi['公开账号']),
      gong_kai_shou_ji_hao: sheZhi['公开手机号'] === true,
      gong_kai_you_xiang: sheZhi['公开邮箱'] === true,
      ke_bei_sou_suo: 是否公开账号(sheZhi['公开账号']) ? sheJiao.keBeiSouSuo : false,
      jia_hao_you_fang_shi: sheJiao.jiaHaoYouFangShi,
      yan_zheng_wen_ti: sheJiao.yanZhengWenTi,
      yan_zheng_da_an: sheJiao.yanZhengDaAn,
      gong_kai_bian_hao: hang?.['公开编号'] ? String(hang['公开编号']) : '',
      bang_ding_you_xiang: String(sheZhi['绑定邮箱'] || ''),
      wai_guan: shengChengChuCan(waiGuan, yongHu.用户ID),
      dui_xiang_jiao_se_id: duiXiangHang ? String(duiXiangHang['ID']) : null,
      dui_xiang_tou_xiang: duiXiangTouXiang,
    })
  } catch (cuoWu) {
    debug日志.error('用户设置接口', '查询设置失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/聊天背景', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const beiJing = typeof qingQiuTi['beiJing'] === 'string' ? qingQiuTi['beiJing'] : typeof qingQiuTi['bei_jing'] === 'string' ? String(qingQiuTi['bei_jing']) : ''
  const moShiYuanShi = typeof qingQiuTi['moShi'] === 'string' ? qingQiuTi['moShi'] : typeof qingQiuTi['mo_shi'] === 'string' ? String(qingQiuTi['mo_shi']) : ''
  const moShi = moShiYuanShi === 'qian' || moShiYuanShi === 'shen' ? moShiYuanShi : ''
  if (!shiHeFaLiaoTianBeiJing(beiJing)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    await queBaoSheZhiHang(yongHu.用户ID)
    const { tiQuMeiTiSha: tiQuSha, shengChengMeiTiYinYong } = await import('../services/媒体存储')
    let luoKuZhi = beiJing
    const beiJingSha = tiQuSha(beiJing)
    if (beiJingSha) {
      const guiShu = await 数据库.query(`SELECT 1 FROM "媒体文件" WHERE "SHA256" = $1 AND "上传者ID" = $2 LIMIT 1`, [beiJingSha, yongHu.用户ID])
      if (guiShu.rows.length === 0) {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiWuQuanXian'))
      }
      luoKuZhi = shengChengMeiTiYinYong(beiJingSha)
    }
    if (moShi === 'qian') {
      await 数据库.query(`UPDATE "用户设置" SET "聊天背景浅色" = $1, "更新时间" = NOW() WHERE "用户ID" = $2`, [luoKuZhi, yongHu.用户ID])
    } else if (moShi === 'shen') {
      await 数据库.query(`UPDATE "用户设置" SET "聊天背景深色" = $1, "更新时间" = NOW() WHERE "用户ID" = $2`, [luoKuZhi, yongHu.用户ID])
    } else {
      await 数据库.query(`UPDATE "用户设置" SET "聊天背景" = $1, "聊天背景浅色" = $1, "聊天背景深色" = $1, "更新时间" = NOW() WHERE "用户ID" = $2`, [luoKuZhi, yongHu.用户ID])
    }
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('用户设置接口', '保存聊天背景失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/聊天背景/上传', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  await jieShouTuPianShangChuan(qingQiu, xiangYing, '聊天背景', (用户ID, jieGuo) => {
    return { bei_jing: shengChengQianMingURL(jieGuo.sha256, 用户ID) }
  })
})

luYou.post('/外观/上传', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  await jieShouTuPianShangChuan(qingQiu, xiangYing, '自定义外观', (用户ID, jieGuo) => {
    return { tu_di_zhi: shengChengQianMingURL(jieGuo.sha256, 用户ID) }
  })
})

luYou.post('/对象头像', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  await jieShouTuPianShangChuan(qingQiu, xiangYing, '对象头像', async (用户ID, jieGuo) => {
    const jiaoSe = await 数据库.query(
      `SELECT "ID" FROM "角色" WHERE "用户ID" = $1 ORDER BY "创建时间" DESC LIMIT 1`,
      [用户ID],
    )
    if (jiaoSe.rows.length === 0) {
      throw new WaiGuanCuoWu(huoQuFanYi('sheZhi', 'duiXiangJiaoSeMeiYou'))
    }
    const jiaoSeId = String(jiaoSe.rows[0].ID)
    const yinYong = shengChengMeiTiYinYong(jieGuo.sha256)
    await 数据库.query(
      `UPDATE "角色" SET "头像" = $1, "头像描述" = $2, "情绪基调" = NULL, "头像版本" = COALESCE("头像版本", 0) + 1, "头像变更时间" = NOW() WHERE "ID" = $3`,
      [yinYong, '用户上传了新头像，具体样子以图为准', jiaoSeId],
    )
    return {
      dui_xiang_jiao_se_id: jiaoSeId,
      dui_xiang_tou_xiang: zhongXinQianMingMeiTiURL(yinYong, 用户ID),
    }
  })
})

luYou.put('/外观', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const shuJu = guiYiShangChuanShuJu(qingQiu.body)
    const shaLie = tiQuShuJuNeiSha(shuJu)
    if (shaLie.length > 0) {
      const guiShu = await 数据库.query(
        `SELECT DISTINCT "SHA256" FROM "媒体文件" WHERE "SHA256" = ANY($1::text[]) AND "上传者ID" = $2`,
        [shaLie, yongHu.用户ID],
      )
      const yiYou = new Set(guiShu.rows.map((hang) => String(hang.SHA256).toLowerCase()))
      if (shaLie.some((sha) => !yiYou.has(sha))) {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiWuQuanXian'))
      }
    }
    await queBaoSheZhiHang(yongHu.用户ID)
    await 数据库.query(
      `UPDATE "用户设置" SET "外观自定义" = $1::jsonb, "更新时间" = NOW() WHERE "用户ID" = $2`,
      [JSON.stringify(shuJu), yongHu.用户ID],
    )
    return chengGongXiangYing(xiangYing, shengChengChuCan(shuJu, yongHu.用户ID))
  } catch (cuoWu) {
    if (cuoWu instanceof WaiGuanCuoWu) {
      return shiBaiXiangYing(xiangYing, 400, cuoWu.fanYiJian)
    }
    debug日志.error('用户设置接口', '保存外观自定义失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/气泡', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const ziJi = qingQiuTi['ziJi'] ?? qingQiuTi['zi_ji']
  const ai = qingQiuTi['ai']
  if ((ziJi !== undefined && !shiHeFaQiPao(ziJi)) || (ai !== undefined && !shiHeFaQiPao(ai))) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  if (ziJi === undefined && ai === undefined) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
  }
  try {
    await queBaoSheZhiHang(yongHu.用户ID)
    if (ziJi !== undefined) {
      await 数据库.query(`UPDATE "用户设置" SET "气泡自己" = $1, "气泡已显式设置" = true, "更新时间" = NOW() WHERE "用户ID" = $2`, [String(ziJi), yongHu.用户ID])
    }
    if (ai !== undefined) {
      await 数据库.query(`UPDATE "用户设置" SET "气泡AI" = $1, "更新时间" = NOW() WHERE "用户ID" = $2`, [String(ai), yongHu.用户ID])
    }
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('用户设置接口', '保存气泡主题失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/隐私', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const quZhi = (jian: string, xiaHuaJian: string): boolean | null => {
    if (typeof qingQiuTi[jian] === 'boolean') return qingQiuTi[jian] as boolean
    if (typeof qingQiuTi[xiaHuaJian] === 'boolean') return qingQiuTi[xiaHuaJian] as boolean
    return null
  }
  const quZiChuan = (jian: string, xiaHuaJian: string): string | undefined => {
    if (typeof qingQiuTi[jian] === 'string') return qingQiuTi[jian] as string
    if (typeof qingQiuTi[xiaHuaJian] === 'string') return qingQiuTi[xiaHuaJian] as string
    return undefined
  }
  const gongKaiZhangHao = quZhi('gongKaiZhangHao', 'gong_kai_zhang_hao')
  const gongKaiShouJi = quZhi('gongKaiShouJiHao', 'gong_kai_shou_ji_hao')
  const gongKaiYouXiang = quZhi('gongKaiYouXiang', 'gong_kai_you_xiang')
  const keBeiSouSuo = quZhi('keBeiSouSuo', 'ke_bei_sou_suo')
  const jiaHaoYouFangShiRaw = quZiChuan('jiaHaoYouFangShi', 'jia_hao_you_fang_shi')
  const yanZhengWenTiRaw = quZiChuan('yanZhengWenTi', 'yan_zheng_wen_ti')
  const yanZhengDaAnRaw = quZiChuan('yanZhengDaAn', 'yan_zheng_da_an')
  if (jiaHaoYouFangShiRaw !== undefined && !shiHeFaJiaHaoYouFangShi(jiaHaoYouFangShiRaw)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'), 'JIA_HAO_YOU_FANG_SHI_BU_HE_FA')
  }
  const wenTi = yanZhengWenTiRaw !== undefined ? 清洗玩家文本(yanZhengWenTiRaw).trim() : undefined
  const daAn = yanZhengDaAnRaw !== undefined ? 清洗玩家文本(yanZhengDaAnRaw).trim() : undefined
  if (wenTi !== undefined && Array.from(wenTi).length > 50) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'), 'YAN_ZHENG_WEN_TI_GUO_CHANG')
  }
  if (daAn !== undefined && Array.from(daAn).length > 50) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'), 'YAN_ZHENG_DA_AN_GUO_CHANG')
  }
  try {
    await queBaoSheZhiHang(yongHu.用户ID)
    const sheJiao = await duQuSheJiaoYinSi(yongHu.用户ID)
    const 最终方式: JiaHaoYouFangShi =
      jiaHaoYouFangShiRaw !== undefined ? jiaHaoYouFangShiRaw : sheJiao.jiaHaoYouFangShi
    const 最终问题 = wenTi !== undefined ? wenTi : sheJiao.yanZhengWenTi
    const 最终答案 = daAn !== undefined ? daAn : sheJiao.yanZhengDaAn
    if (最终方式 === 'wen_ti_yan_zheng' && (!最终问题 || !最终答案)) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'), 'YAN_ZHENG_WEN_TI_QUE_SHAO')
    }
    const 公开字段: Partial<{ 公开账号: boolean; 公开手机号: boolean; 公开邮箱: boolean }> = {}
    let 目标可被搜索: boolean | null = keBeiSouSuo
    if (gongKaiZhangHao === false) {
      公开字段.公开账号 = false
      目标可被搜索 = false
    } else if (keBeiSouSuo === true) {
      公开字段.公开账号 = true
      目标可被搜索 = true
    } else if (gongKaiZhangHao !== null) {
      公开字段.公开账号 = gongKaiZhangHao
    }
    if (gongKaiShouJi !== null) 公开字段.公开手机号 = gongKaiShouJi
    if (gongKaiYouXiang !== null) 公开字段.公开邮箱 = gongKaiYouXiang
    await 写入账号公开设置(yongHu.用户ID, 公开字段)
    const 需要写社交 =
      目标可被搜索 !== null ||
      jiaHaoYouFangShiRaw !== undefined ||
      wenTi !== undefined ||
      daAn !== undefined
    if (需要写社交) {
      const 最终可被搜索 = 目标可被搜索 !== null ? 目标可被搜索 : sheJiao.keBeiSouSuo
      await 数据库.query(
        `INSERT INTO "社交隐私设置" ("用户ID", "可被搜索", "加好友方式", "验证问题", "验证答案")
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT ("用户ID") DO UPDATE SET
           "可被搜索" = EXCLUDED."可被搜索",
           "加好友方式" = EXCLUDED."加好友方式",
           "验证问题" = EXCLUDED."验证问题",
           "验证答案" = EXCLUDED."验证答案",
           "更新时间" = NOW()`,
        [yongHu.用户ID, 最终可被搜索, 最终方式, 最终问题, 最终答案],
      )
    }
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('用户设置接口', '保存隐私设置失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

export default luYou
