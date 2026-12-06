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
  type KeJianXing,
} from '../services/可见性'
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

const luYou = Router()

const QiPaoYuShe = new Set<string>(QiPaoYuSheXuanXiang as readonly string[])

const QianMingZuiDaZiFu = 500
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
  const quChong = [...new Set(zhi.filter((x) => typeof x === 'string'))] as string[]
  if (quChong.length > BaiMingDanZuiDaRenShu) return { he_fa: false, lie_biao: [] }
  if (!quChong.every((id) => yanZhengUUID(id))) return { he_fa: false, lie_biao: [] }
  if (quChong.length === 0) return { he_fa: true, lie_biao: [] }
  const cunZai = await 数据库.query(
    `SELECT COUNT(*) AS shu FROM "用户" WHERE "ID" = ANY($1::uuid[])`,
    [quChong],
  )
  if (Number(cunZai.rows[0]?.shu || 0) !== quChong.length) return { he_fa: false, lie_biao: [] }
  return { he_fa: true, lie_biao: quChong }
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
  const muBiaoId = String(qingQiu.params.userId || '')
  if (!yanZhengUUID(muBiaoId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jiChu = await 数据库.query(
      `SELECT "ID", "用户名", "昵称", "头像" FROM "用户" WHERE "ID" = $1 LIMIT 1`,
      [muBiaoId],
    )
    if (!jiChu.rows.length) return shiBaiXiangYing(xiangYing, 200, huoQuFanYi('ziLiao', 'mingPianBuCunZai'), 'WEI_ZHAO_DAO')
    const hang = jiChu.rows[0] as Record<string, unknown>
    const shiZiJi = muBiaoId === yongHu.用户ID
    const shiHaoYou = shiZiJi ? true : await chaXunShiHaoYou(yongHu.用户ID, muBiaoId)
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
    return chengGongXiangYing(xiangYing, {
      id: String(hang['ID']),
      yong_hu_ming: hang['用户名'] ? String(hang['用户名']) : null,
      ni_cheng: hang['昵称'] ? String(hang['昵称']) : null,
      tou_xiang: qianMingTouXiangChuCan(hang['头像'], yongHu.用户ID),
      qian_ming: qianMing,
      shi_hao_you: shiHaoYou,
      shi_zi_ji: shiZiJi,
      qi_pao_zi_ji: await duQuDuiFangQiPao(muBiaoId, '气泡自己', QiPaoZiJiMoRen),
      qi_pao_ai: await duQuDuiFangQiPao(muBiaoId, '气泡AI', QiPaoAiMoRen),
    })
  } catch (cuoWu) {
    debug日志.error('资料接口', '查询名片失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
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

export { KeJianXingLieBiao }
export default luYou
