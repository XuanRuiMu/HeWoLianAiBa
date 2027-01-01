import { Router } from 'express'
import type { Response } from 'express'
import Busboy from 'busboy'
import { huoQuFanYi } from '../config/translations'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { debug日志 } from '../utils/debug日志'
import { liaoTianXianLiu } from '../middleware/限流'
import type { RenZhengQingQiu } from '../middleware/认证'
import { 数据库 } from '../数据库'
import { yanZhengUUID } from '../utils/验证'
import { 清洗玩家文本 } from '../utils/控制字符'
import { ShenHeFuWuBuKeYongJian } from '../config/媒体配置'
import {
  KeJianXingLieBiao,
  shiHeFaKeJianXing,
  panDuanKeJian,
  chaXunShiHaoYou,
  duQuQianMingKeJianXinXi,
  duQuSheJiaoYinSi,
  shiYiFangLaHei,
  是否公开账号,
  type KeJianXing,
} from '../services/可见性'
import { jiLuShenJiRiZhi } from '../services/审计日志'
import { shenHeNeiRongAnQuan } from '../services/安全审核'
import {
  liuShiBaoCunMeiTi,
  MeiTiCunChuCuoWu,
  shengChengMeiTiYinYong,
  qianMingTouXiangChuCan,
  zhongXinQianMingMeiTiURL,
} from '../services/媒体存储'
import { panDingMeiTiShenHeChuCan } from '../services/媒体审核出参'
import {
  chaXunZhangHaoFengJin,
  jiLuZhangHaoWeiGui,
  tiJiaoShenSu,
} from '../services/账号封禁'
import { 获取IP } from '../services/IP封禁'
import { QiPaoAiMoRen, QiPaoYuSheXuanXiang, QiPaoZiJiMoRen } from '../config/气泡主题'
import {
  guiYiHuaJiaoSeBiaoShi,
  guiYiHuaYongHuBiaoShi,
  shengChengAiBianHao,
  shengChengYongHuBianHao,
  shiHeFaJiaoSeBianHao,
  shiHeFaYongHuBianHao,
} from '../services/公开编号'
import { queBaoAiZiLiao } from '../services/角色生成'

const luYou = Router()

const QiPaoYuShe = new Set<string>(QiPaoYuSheXuanXiang as readonly string[])

const QianMingZuiDaZiFu = 500
const JuBaoYuanYinLieBiao = ['zha_pian', 'yan_han', 'se_qing', 'guang_gao', 'wei_xian', 'qi_ta'] as const
const JuBaoBuChongShuoMingZuiDaZiFu = 500
const BaiMingDanZuiDaRenShu = 200
const TouXiangZuiDaZiJie = 2 * 1024 * 1024
const TouXiangMimeBaiMingDan = new Set(['image/jpeg', 'image/png', 'image/webp'])

function quZiFuChuan(qingQiuTi: Record<string, unknown>, ...jians: string[]): string {
  for (const jian of jians) {
    if (typeof qingQiuTi[jian] === 'string') return qingQiuTi[jian] as string
  }
  return ''
}

async function yanZhengBaiMingDan(zhi: unknown): Promise<{ he_fa: boolean; lie_biao: string[] }> {
  if (!Array.isArray(zhi)) return { he_fa: false, lie_biao: [] }
  const yuanShi = zhi.filter((x) => typeof x === 'string') as string[]
  if (yuanShi.length > BaiMingDanZuiDaRenShu) return { he_fa: false, lie_biao: [] }
  const guiYiHou: string[] = []
  for (const id of yuanShi) {
    const guiYi = await guiYiHuaYongHuBiaoShi(id)
    if (!guiYi) return { he_fa: false, lie_biao: [] }
    if (!guiYiHou.includes(guiYi)) guiYiHou.push(guiYi)
  }
  if (guiYiHou.length === 0) return { he_fa: true, lie_biao: [] }
  const cunZai = await 数据库.query(
    `SELECT COUNT(*) AS shu FROM "用户" WHERE "ID" = ANY($1::uuid[])`,
    [guiYiHou],
  )
  if (Number(cunZai.rows[0]?.shu || 0) !== guiYiHou.length) return { he_fa: false, lie_biao: [] }
  return { he_fa: true, lie_biao: guiYiHou }
}

luYou.put('/签名', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qianMingFengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
  if (qianMingFengJin.beiFengJin) {
    return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
  }
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const qianMing = 清洗玩家文本(quZiFuChuan(qingQiuTi, 'qianMing', 'qian_ming'))
  if (Array.from(qianMing).length > QianMingZuiDaZiFu) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('ziLiao', 'qianMingTaiChang'))
  }
  const keJianXingRaw = quZiFuChuan(qingQiuTi, 'keJianXing', 'ke_jian_xing') || 'gong_kai'
  if (!shiHeFaKeJianXing(keJianXingRaw)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('ziLiao', 'keJianXingFeiFa'))
  }
  const keJianXing: KeJianXing = keJianXingRaw
  let 白名单: string[] = []
  if (keJianXing === 'jin_bu_fen_ren') {
    const yuanShiZhi = (qingQiuTi['白名单'] ?? qingQiuTi['bai_ming_dan']) as unknown
    try {
      const yanZheng = await yanZhengBaiMingDan(yuanShiZhi)
      if (!yanZheng.he_fa) {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('ziLiao', '白名单FeiFa'))
      }
      白名单 = yanZheng.lie_biao.filter((id) => id !== yongHu.用户ID)
    } catch (cuoWu) {
      debug日志.error('资料接口', '校验签名白名单失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  }
  try {
    if (qianMing) {
      const shenHe = await shenHeNeiRongAnQuan(qianMing)
      if (shenHe.wei_gui && shenHe.lei_xing === ShenHeFuWuBuKeYongJian) {
        return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
      }
      if (shenHe.wei_gui) {
        await jiLuZhangHaoWeiGui({
          用户ID: yongHu.用户ID,
          ip: 获取IP(qingQiu),
          yuanYin: shenHe.li_you || shenHe.lei_xing || '签名违规',
          leiXing: '签名',
        })
        return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('ziLiao', 'qianMingHanWeiGui'))
      }
    }
    await 数据库.query(
      `UPDATE "用户" SET "签名" = $1, "签名可见性" = $2, "签名白名单" = $3::uuid[], "更新时间" = NOW() WHERE "ID" = $4`,
      [qianMing || null, keJianXing, 白名单, yongHu.用户ID],
    )
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('资料接口', '保存签名失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/签名白名单', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  try {
    const yanZheng = await yanZhengBaiMingDan(qingQiuTi['白名单'] ?? qingQiuTi['bai_ming_dan'])
    if (!yanZheng.he_fa) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('ziLiao', '白名单FeiFa'))
    }
    const lieBiao = yanZheng.lie_biao.filter((id) => id !== yongHu.用户ID)
    await 数据库.query(`UPDATE "用户" SET "签名白名单" = $1::uuid[], "更新时间" = NOW() WHERE "ID" = $2`, [
      lieBiao,
      yongHu.用户ID,
    ])
    return chengGongXiangYing(xiangYing, { cheng_gong: true })
  } catch (cuoWu) {
    debug日志.error('资料接口', '保存签名白名单失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/头像', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const touXiangFengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
  if (touXiangFengJin.beiFengJin) {
    return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
  }
  const contentType = String(qingQiu.headers['content-type'] || '')
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('ziLiao', 'touXiangQueShaoWenJian'))
  }
  await new Promise<void>((jieJue) => {
    let yiXiangYing = false
    let chuLiGuoWenJian = false
    let wenJianChaoXian = false
    const huiYing = (fn: () => void) => {
      if (yiXiangYing) return
      yiXiangYing = true
      fn()
    }
    const busboy = Busboy({ headers: qingQiu.headers, defParamCharset: 'utf8', limits: { files: 1, fileSize: TouXiangZuiDaZiJie } })
    busboy.on('file', (_fieldMing, wenJianLiu, xinXi) => {
      if (yiXiangYing || chuLiGuoWenJian) {
        wenJianLiu.resume()
        return
      }
      chuLiGuoWenJian = true
      wenJianLiu.on('limit', () => {
        wenJianChaoXian = true
        huiYing(() => shiBaiXiangYing(xiangYing, 413, huoQuFanYi('ziLiao', 'touXiangTaiDa')))
        wenJianLiu.resume()
      })
      const wenJianLeiXing = String(xinXi.mimeType || '').split(';')[0].trim().toLowerCase()
      if (!TouXiangMimeBaiMingDan.has(wenJianLeiXing)) {
        wenJianLiu.resume()
        huiYing(() => shiBaiXiangYing(xiangYing, 400, huoQuFanYi('ziLiao', 'touXiangGeShiCuoWu')))
        return
      }
      liuShiBaoCunMeiTi(wenJianLiu, xinXi.filename || 'touxiang', wenJianLeiXing, 'tupian', yongHu.用户ID)
        .then((jieGuo) => {
          if (wenJianChaoXian) return
          const touXiangYinYong = shengChengMeiTiYinYong(jieGuo.sha256)
          const touXiangURL = zhongXinQianMingMeiTiURL(touXiangYinYong, yongHu.用户ID) || touXiangYinYong
          数据库.query(`UPDATE "用户" SET "头像" = $1, "更新时间" = NOW() WHERE "ID" = $2`, [touXiangYinYong, yongHu.用户ID])
            .then(() => {
              huiYing(() => chengGongXiangYing(xiangYing, { tou_xiang: touXiangURL }))
            })
            .catch((cuoWu) => {
              debug日志.error('资料接口', '保存头像地址失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
              huiYing(() => shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu')))
            })
        })
        .catch(async (cuoWu) => {
          if (cuoWu instanceof MeiTiCunChuCuoWu) {
            const { xuYaoJiWeiGui } = panDingMeiTiShenHeChuCan(String(cuoWu.fanYiJian))
            if (xuYaoJiWeiGui) {
              await jiLuZhangHaoWeiGui({
                用户ID: yongHu.用户ID,
                ip: 获取IP(qingQiu),
                yuanYin: String(cuoWu.fanYiJian),
                leiXing: '头像',
              })
              huiYing(() => shiBaiXiangYing(xiangYing, 403, huoQuFanYi('ziLiao', 'touXiangHanWeiGui')))
              return
            }
            huiYing(() => shiBaiXiangYing(xiangYing, 403, huoQuFanYi('ziLiao', 'touXiangShangChuanShiBai')))
            return
          }
          debug日志.error('资料接口', '头像上传失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
          huiYing(() => shiBaiXiangYing(xiangYing, 500, huoQuFanYi('ziLiao', 'touXiangShangChuanShiBai')))
        })
        .finally(() => {
          if (!wenJianLiu.readableEnded) wenJianLiu.resume()
        })
    })
    busboy.on('error', (cuoWu) => {
      debug日志.error('资料接口', '头像解析失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      huiYing(() => shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa')))
    })
    busboy.on('close', () => {
      if (!chuLiGuoWenJian) {
        huiYing(() => shiBaiXiangYing(xiangYing, 400, huoQuFanYi('ziLiao', 'touXiangQueShaoWenJian')))
      }
      jieJue()
    })
    qingQiu.on('aborted', () => {
      busboy.destroy()
      huiYing(() => undefined)
      jieJue()
    })
    qingQiu.pipe(busboy)
  })
})

async function duQuDuiFangQiPao(muBiaoId: string, lie: string, moRen: string): Promise<string | null> {
  try {
    const jieGuo = await 数据库.query(`SELECT * FROM "用户设置" WHERE "用户ID" = $1 LIMIT 1`, [muBiaoId])
    const hang = jieGuo.rows[0]
    if (lie === '气泡自己') {
      const zhi = hang?.['气泡自己']
      return hang?.['气泡已显式设置'] === true && typeof zhi === 'string' && QiPaoYuShe.has(zhi) ? zhi : null
    }
    if (!hang) return moRen
    const zhi = hang[lie]
    return typeof zhi === 'string' && QiPaoYuShe.has(zhi) ? zhi : moRen
  } catch {
    return moRen
  }
}
luYou.get('/名片/:userId', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  let muBiaoId = String(qingQiu.params.userId || '')
  if (!yanZhengUUID(muBiaoId)) {
    const guiYi = await guiYiHuaYongHuBiaoShi(muBiaoId)
    if (guiYi) {
      muBiaoId = guiYi
    } else if (shiHeFaJiaoSeBianHao(muBiaoId) || shiHeFaYongHuBianHao(muBiaoId)) {
      return shiBaiXiangYing(xiangYing, 200, huoQuFanYi('ziLiao', 'mingPianBuCunZai'), 'WEI_ZHAO_DAO')
    } else {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }
  }
  try {
    const jiChu = await 数据库.query(
      `SELECT "ID", "用户名", "昵称", "头像", "公开编号" FROM "用户" WHERE "ID" = $1 LIMIT 1`,
      [muBiaoId],
    )
    if (!jiChu.rows.length) return shiBaiXiangYing(xiangYing, 200, huoQuFanYi('ziLiao', 'mingPianBuCunZai'), 'WEI_ZHAO_DAO')
    const hang = jiChu.rows[0] as Record<string, unknown>
    const shiZiJi = muBiaoId === yongHu.用户ID
    const sheJiao = await duQuSheJiaoYinSi(muBiaoId)
    const shiHaoYou = shiZiJi ? true : await chaXunShiHaoYou(yongHu.用户ID, muBiaoId)
    if (!shiZiJi && !shiHaoYou) {
      const gongKai = await 数据库.query(
        `SELECT "公开账号" FROM "账号公开设置" WHERE "用户ID" = $1 LIMIT 1`,
        [muBiaoId],
      )
      if (!是否公开账号(gongKai.rows[0]?.['公开账号']) || !sheJiao.keBeiSouSuo) {
        return shiBaiXiangYing(xiangYing, 200, huoQuFanYi('ziLiao', 'mingPianBuCunZai'), 'WEI_ZHAO_DAO')
      }
    }
    const shiLaHei = shiZiJi ? false : await shiYiFangLaHei(yongHu.用户ID, muBiaoId)
    const xinXi = await duQuQianMingKeJianXinXi(muBiaoId)
    let qianMing: string | null = null
    if (xinXi && xinXi.qianMing) {
      if (
        panDuanKeJian(xinXi.keJianXing, {
          chaKanZheId: yongHu.用户ID,
          yongYouZheId: muBiaoId,
          shiHaoYou,
          白名单: xinXi.白名单,
        })
      ) {
        qianMing = xinXi.qianMing
      }
    }
    const niCheng = hang['昵称'] ? String(hang['昵称']) : null
    const gongKaiBianHao = String(hang['公开编号'] || '').trim() || shengChengYongHuBianHao(muBiaoId)
    return chengGongXiangYing(xiangYing, {
      id: shiZiJi ? String(hang['ID']) : gongKaiBianHao,
      bian_hao: gongKaiBianHao,
      yong_hu_ming: shiZiJi ? (hang['用户名'] ? String(hang['用户名']) : null) : niCheng,
      ni_cheng: niCheng,
      tou_xiang: qianMingTouXiangChuCan(hang['头像'], yongHu.用户ID),
      qian_ming: qianMing,
      shi_hao_you: shiHaoYou,
      shi_zi_ji: shiZiJi,
      shi_la_hei: shiLaHei,
      jia_hao_you_fang_shi: sheJiao.jiaHaoYouFangShi,
      yan_zheng_wen_ti: sheJiao.jiaHaoYouFangShi === 'wen_ti_yan_zheng' ? sheJiao.yanZhengWenTi : '',
      qi_pao_zi_ji: await duQuDuiFangQiPao(muBiaoId, '气泡自己', QiPaoZiJiMoRen),
      qi_pao_ai: await duQuDuiFangQiPao(muBiaoId, '气泡AI', QiPaoAiMoRen),
    })
  } catch (cuoWu) {
    debug日志.error('资料接口', '查询名片失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/对象/:jiaoSeId', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const yuanShi = String(qingQiu.params.jiaoSeId || '').trim()
  if (!yanZhengUUID(yuanShi) && !shiHeFaJiaoSeBianHao(yuanShi) && !shiHeFaYongHuBianHao(yuanShi)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(yuanShi)
  if (!jiaoSeId) {
    return shiBaiXiangYing(xiangYing, 200, huoQuFanYi('ziLiao', 'mingPianBuCunZai'), 'WEI_ZHAO_DAO')
  }
  try {
    const jieGuo = await 数据库.query(
      `SELECT "ID", "用户ID", "名字", "头像", "性别", "年龄", "外貌", "性格", "爱好", "家庭背景", "情感经历", "言语风格", "MBTI", "预设类型", "标签", "公开编号", "微信昵称" FROM "角色" WHERE "ID" = $1 AND "删除时间" IS NULL LIMIT 1`,
      [jiaoSeId],
    )
    if (!jieGuo.rows.length) {
      return shiBaiXiangYing(xiangYing, 200, huoQuFanYi('ziLiao', 'mingPianBuCunZai'), 'WEI_ZHAO_DAO')
    }
    const hang = jieGuo.rows[0] as Record<string, unknown>
    const shiZiJi = String(hang['用户ID']) === yongHu.用户ID
    const mingZi = String(hang['名字'] || '')
    const xingGe = String(hang['性格'] || '')
    const mbti = String(hang['MBTI'] || hang['预设类型'] || '').trim()
    const qianMingXinXi = await queBaoAiZiLiao(jiaoSeId, {
      mbti_lei_xing: mbti,
      ming_zi: mingZi,
      wei_xin_ming: String(hang['微信昵称'] || mingZi),
      xing_ge: xingGe,
    })
    const qianMing = qianMingXinXi.qianMingGongKai || shiZiJi ? qianMingXinXi.qianMing : null
    const bianHao = String(hang['公开编号'] || '').trim() || shengChengAiBianHao(jiaoSeId)
    const weiXinMing = String(hang['微信昵称'] || mingZi)
    const touXiang = qianMingTouXiangChuCan(hang['头像'], yongHu.用户ID)
    if (!shiZiJi) {
      return chengGongXiangYing(xiangYing, {
        lei_xing: 'ai',
        bian_hao: bianHao,
        wei_xin_ming: weiXinMing,
        tou_xiang: touXiang,
        qian_ming: qianMing,
        qian_ming_gong_kai: qianMingXinXi.qianMingGongKai,
        shi_zi_ji: false,
      })
    }
    const nianLingYuan = hang['年龄']
    const nianLing =
      nianLingYuan === null || nianLingYuan === undefined || nianLingYuan === ''
        ? null
        : Number(nianLingYuan)
    return chengGongXiangYing(xiangYing, {
      lei_xing: 'ai',
      bian_hao: bianHao,
      ming_zi: mingZi,
      tou_xiang: touXiang,
      xing_bie: String(hang['性别'] || '') || null,
      nian_ling: nianLing !== null && Number.isFinite(nianLing) ? nianLing : null,
      mbti: mbti || null,
      biao_qian: Array.isArray(hang['标签']) ? hang['标签'] : [],
      qian_ming: qianMing,
      qian_ming_gong_kai: qianMingXinXi.qianMingGongKai,
      shi_zi_ji: true,
      geng_duo_zi_liao: {
        wai_mao: String(hang['外貌'] || ''),
        xing_ge: xingGe,
        xi_hao: Array.isArray(hang['爱好']) ? hang['爱好'] : [],
        jia_ting_bei_jing: String(hang['家庭背景'] || ''),
        qing_gan_jing_li: String(hang['情感经历'] || ''),
        yan_yu_feng_ge: String(hang['言语风格'] || ''),
      },
    })
  } catch (cuoWu) {
    debug日志.error('资料接口', '查询对象资料失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/封禁状态', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const zhuangTai = await chaXunZhangHaoFengJin(yongHu.用户ID)
    return chengGongXiangYing(xiangYing, {
      bei_feng_jin: zhuangTai.beiFengJin,
      ji_bie: zhuangTai.jiBie,
      wei_gui_ci_shu: zhuangTai.weiGuiCiShu,
      jie_feng_shi_jian: zhuangTai.jieFengShiJian ? zhuangTai.jieFengShiJian.toISOString() : null,
      shen_su_zhuang_tai: zhuangTai.shenSuZhuangTai,
    })
  } catch (cuoWu) {
    debug日志.error('资料接口', '查询封禁状态失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/申诉', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const liYou = quZiFuChuan(qingQiuTi, 'liYou', 'li_you')
  if (!liYou.trim()) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
  }
  try {
    const jieGuo = await tiJiaoShenSu(yongHu.用户ID, liYou)
    if (!jieGuo.cheng_gong) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }
    return chengGongXiangYing(xiangYing, { cheng_gong: true }, huoQuFanYi('ziLiao', 'shenSuYiTiJiao'))
  } catch (cuoWu) {
    debug日志.error('资料接口', '提交申诉失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/举报', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = qingQiu.body as Record<string, unknown>
  const beiJuBaoZheYuanShi = quZiFuChuan(qingQiuTi, 'beiJuBaoZheId', 'bei_ju_bao_zhe_id', 'yongHuId', 'yong_hu_id')
  const beiJuBaoZheId = await guiYiHuaYongHuBiaoShi(beiJuBaoZheYuanShi)
  if (!beiJuBaoZheId) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  if (beiJuBaoZheId === yongHu.用户ID) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const yuanYin = quZiFuChuan(qingQiuTi, 'yuanYin', 'yuan_yin')
  if (!(JuBaoYuanYinLieBiao as readonly string[]).includes(yuanYin)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  const buChongShuoMing = 清洗玩家文本(quZiFuChuan(qingQiuTi, 'buChongShuoMing', 'bu_chong_shuo_ming')).trim()
  if (Array.from(buChongShuoMing).length > JuBaoBuChongShuoMingZuiDaZiFu) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  const guanLianLeiXing = 清洗玩家文本(quZiFuChuan(qingQiuTi, 'guanLianLeiXing', 'guan_lian_lei_xing')) || 'yong_hu'
  const guanLianId = 清洗玩家文本(quZiFuChuan(qingQiuTi, 'guanLianId', 'guan_lian_id')) || beiJuBaoZheId
  if (Array.from(guanLianLeiXing).length > 20 || Array.from(guanLianId).length > 64) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    const muBiao = await 数据库.query(`SELECT "ID" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [beiJuBaoZheId])
    if (!muBiao.rows.length) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('tongYong', 'ziYuanBuCunZai'))
    const yiYou = await 数据库.query(
      `SELECT "ID" FROM "举报记录" WHERE "举报者ID" = $1 AND "被举报者ID" = $2 AND "状态" = 'dai_chu_li' LIMIT 1`,
      [yongHu.用户ID, beiJuBaoZheId],
    )
    if (yiYou.rows.length) {
      return chengGongXiangYing(xiangYing, { ju_bao_id: String(yiYou.rows[0]['ID']), qu_chong: true })
    }
    const chaRu = await 数据库.query(
      `INSERT INTO "举报记录" ("举报者ID", "被举报者ID", "原因分类", "补充说明", "关联类型", "关联ID")
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING "ID", "创建时间"`,
      [yongHu.用户ID, beiJuBaoZheId, yuanYin, buChongShuoMing, guanLianLeiXing, guanLianId],
    )
    const juBaoId = String(chaRu.rows[0]?.['ID'] || '')
    try {
      await jiLuShenJiRiZhi({
        yong_hu_id: yongHu.用户ID,
        ip: 获取IP(qingQiu),
        shi_jian_lei_xing: '提交举报',
        xiang_qing: {
          ju_bao_id: juBaoId,
          bei_ju_bao_zhe_id: beiJuBaoZheId,
          yuan_yin: yuanYin,
          bu_chong_shuo_ming: buChongShuoMing,
          guan_lian_lei_xing: guanLianLeiXing,
          guan_lian_id: guanLianId,
        },
        lei_xing: '举报',
      })
    } catch (riZhiCuoWu) {
      debug日志.error('资料接口', '记录举报审计日志失败', { xiang_qing: { cuo_wu: String(riZhiCuoWu) } })
    }
    return chengGongXiangYing(xiangYing, {
      ju_bao_id: juBaoId,
      chuang_jian_shi_jian: chaRu.rows[0]?.['创建时间'] ?? null,
    })
  } catch (cuoWu) {
    debug日志.error('资料接口', '提交举报失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

export { KeJianXingLieBiao }
export default luYou
