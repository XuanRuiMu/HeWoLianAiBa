import { Readable } from 'stream'
import { debug日志 } from '../utils/debug日志'
import { huoQuFanYi } from '../config/translations'
import { huoQuDuoMoTaiPeiZhi } from '../config/多模态配置'
import { huoQuShiJianChangJingWenBen } from '../config/时间场景配置'
import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { 用户缓存键前缀 as 键前缀 } from '../config/用户缓存键'
import { huoQuWanZhengHaoGanDu } from './好感度'
import { diaoYongShengTuJieKou } from './图像生成'
import { liuShiBaoCunMeiTi } from './媒体存储'
import { 保存角色媒体消息 } from './消息'
import { huoQuIo } from '../socket/io'
import { 发出角色事件 } from '../socket/事件出口'
import { 转对外消息列表 } from './消息出参收口'

interface ZhuDongShengTuPanDing {
  zongFen: number
  fengCun: boolean
  suiJiShu: number
  gaiLv: number
  zuiDiFen: number
}

function panDuanKeFouZhuDongShengTu(panDing: ZhuDongShengTuPanDing): boolean {
  if (panDing.fengCun) return false
  if (panDing.zongFen < panDing.zuiDiFen) return false
  return panDing.suiJiShu < panDing.gaiLv
}

const FengJingGuanJianCi: readonly string[] = [
  '天气', '天空', '日出', '日落', '夕阳', '晚霞', '下雨', '下雪', '彩虹',
  '云', '风', '晴', '阴天', '夜景', '星空', '月亮', '湖', '海', '山', '外面',
]

function dangQianJingSeZhuTi(xianZai: Date = new Date()): string {
  const shi = xianZai.getHours()
  if (shi >= 5 && shi < 9) return '清晨的薄雾和柔和的晨光'
  if (shi >= 9 && shi < 16) return '晴朗的天空和大朵的云'
  if (shi >= 16 && shi < 19) return '傍晚的晚霞'
  if (shi >= 19 && shi < 23) return '夜幕初降的天色'
  return '深夜安静的夜空'
}

function panDuanFengJingChangJing(changJingWenBen: string, huiFuWenBen: string): boolean {
  const wenBen = `${changJingWenBen}\n${huiFuWenBen}`
  return FengJingGuanJianCi.some((ci) => wenBen.includes(ci))
}

function huoQuRiQi(): string {
  return new Date().toISOString().slice(0, 10)
}

async function zhuDongShengTuJinRiYiYong(用户ID: string): Promise<number> {
  const zhi = Number(await redis.get(`${键前缀.主动生图}${用户ID}:${huoQuRiQi()}`)) || 0
  return zhi
}

async function jiShuZhuDongShengTu(用户ID: string): Promise<void> {
  const jian = `${键前缀.主动生图}${用户ID}:${huoQuRiQi()}`
  const zhi = await redis.incr(jian)
  if (zhi === 1) await redis.expire(jian, 2 * 24 * 60 * 60)
}

async function huoQuZhuDongShengTuZiGe(
  用户ID: string,
  jiaoSeId: string,
): Promise<{ keYi: boolean; zongFen: number; fengCun: boolean }> {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const haoGanDu = await huoQuWanZhengHaoGanDu(用户ID, jiaoSeId)
  if (!haoGanDu) return { keYi: false, zongFen: 0, fengCun: true }
  const jiaoSe = await 数据库.query(`SELECT "封存" FROM "角色" WHERE "ID" = $1 AND "用户ID" = $2 LIMIT 1`, [
    jiaoSeId,
    用户ID,
  ])
  if (jiaoSe.rows.length === 0) return { keYi: false, zongFen: 0, fengCun: true }
  const fengCun = Boolean(jiaoSe.rows[0].封存)
  const keYi = panDuanKeFouZhuDongShengTu({
    zongFen: haoGanDu.zong_fen,
    fengCun,
    suiJiShu: 0,
    gaiLv: 1,
    zuiDiFen: peiZhi.zhuDongShengTuZuiDiZongFen,
  })
  return { keYi, zongFen: haoGanDu.zong_fen, fengCun }
}

async function huoQuZhuDongShengShiPinZiGe(
  用户ID: string,
  jiaoSeId: string,
): Promise<{ zongFen: number; fengCun: boolean }> {
  const haoGanDu = await huoQuWanZhengHaoGanDu(用户ID, jiaoSeId)
  if (!haoGanDu) return { zongFen: 0, fengCun: true }
  const jiaoSe = await 数据库.query(`SELECT "封存" FROM "角色" WHERE "ID" = $1 AND "用户ID" = $2 LIMIT 1`, [
    jiaoSeId,
    用户ID,
  ])
  if (jiaoSe.rows.length === 0) return { zongFen: 0, fengCun: true }
  return { zongFen: haoGanDu.zong_fen, fengCun: Boolean(jiaoSe.rows[0].封存) }
}

async function zhuDongShengShiPinJinRiYiYong(用户ID: string): Promise<number> {
  const zhi = Number(await redis.get(`${键前缀.主动生视频}${用户ID}:${huoQuRiQi()}`)) || 0
  return zhi
}

async function jiShuZhuDongShengShiPin(用户ID: string): Promise<void> {
  const jian = `${键前缀.主动生视频}${用户ID}:${huoQuRiQi()}`
  const zhi = await redis.incr(jian)
  if (zhi === 1) await redis.expire(jian, 2 * 24 * 60 * 60)
}

export async function changShiZhuDongShengTu(canShu: {
  用户ID: string
  jiaoSeId: string
  huiFuWenBen: string
  suiJiShu?: number
}): Promise<boolean> {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  if (!peiZhi.tuXiangShengChengQiYong) return false
  let ziGe: { keYi: boolean; zongFen: number; fengCun: boolean }
  try {
    ziGe = await huoQuZhuDongShengTuZiGe(canShu.用户ID, canShu.jiaoSeId)
  } catch (cuoWu) {
    debug日志.warn('主动多模态', '主动生图资格查询失败，本轮跳过', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return false
  }
  const suiJiShu = canShu.suiJiShu ?? Math.random()
  if (
    !panDuanKeFouZhuDongShengTu({
      zongFen: ziGe.zongFen,
      fengCun: ziGe.fengCun,
      suiJiShu,
      gaiLv: peiZhi.zhuDongShengTuGaiLv,
      zuiDiFen: peiZhi.zhuDongShengTuZuiDiZongFen,
    })
  ) {
    return false
  }
  if (!panDuanFengJingChangJing(huoQuShiJianChangJingWenBen(), canShu.huiFuWenBen)) {
    return false
  }
  try {
    if ((await zhuDongShengTuJinRiYiYong(canShu.用户ID)) >= peiZhi.zhuDongShengTuRiShangXian) return false
    const tiShiCi = `手机随手拍的写实照片，${dangQianJingSeZhuTi()}，自然光线，真实感`.slice(0, 200)
    const fuMianTiShiCi = '文字,水印,人物,人脸,食物,自拍,手,卡通,插画'
    const jieGuo = await diaoYongShengTuJieKou({ tiShiCi, fuMianTiShiCi })
    if (!jieGuo.cheng_gong || !jieGuo.tuPianZiJie) return false
    const cunChu = await liuShiBaoCunMeiTi(
      Readable.from(jieGuo.tuPianZiJie),
      `zhudong-${Date.now()}.png`,
      jieGuo.mime || 'image/png',
      'tupian',
      canShu.用户ID,
    )
    const xiaoXi = await 保存角色媒体消息({
      yong_hu_id: canShu.用户ID,
      jiao_se_id: canShu.jiaoSeId,
      nei_rong: huoQuFanYi('liaoTian', 'zhuDongFenXiangFengJing'),
      lei_xing: 'tuPian',
      mei_ti_id: cunChu.mediaId,
    })
    await jiShuZhuDongShengTu(canShu.用户ID)
    const io = huoQuIo()
    if (io) {
      await 发出角色事件({
        io,
        房间: canShu.用户ID,
        事件名: '角色回复',
        角色ID: canShu.jiaoSeId,
        构造载荷: (gongKaiBianHao) => ({
          角色ID: gongKaiBianHao,
          消息列表: 转对外消息列表([xiaoXi], canShu.jiaoSeId, gongKaiBianHao),
        }),
      })
    }
    return true
  } catch (cuoWu) {
    debug日志.warn('主动多模态', '主动生图失败，本轮跳过', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return false
  }
}

export async function changShiZhuDongShengShiPin(canShu: {
  用户ID: string
  jiaoSeId: string
  huiFuWenBen: string
  suiJiShu?: number
}): Promise<boolean> {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  if (!peiZhi.zhuDongShengShiPinGaiLv || peiZhi.zhuDongShengShiPinGaiLv <= 0) return false
  if (peiZhi.zhuDongShengShiPinRiShangXian <= 0) return false
  const { shiPinShengChengKeYong, tiJiaoShiPinShengCheng } = await import('./视频生成')
  if (!shiPinShengChengKeYong()) return false
  const suiJiShu = canShu.suiJiShu ?? Math.random()
  if (suiJiShu >= peiZhi.zhuDongShengShiPinGaiLv) return false
  if (!panDuanFengJingChangJing(huoQuShiJianChangJingWenBen(), canShu.huiFuWenBen)) return false
  let ziGe: { zongFen: number; fengCun: boolean }
  try {
    ziGe = await huoQuZhuDongShengShiPinZiGe(canShu.用户ID, canShu.jiaoSeId)
  } catch (cuoWu) {
    debug日志.warn('主动多模态', '主动视频资格查询失败，本轮跳过', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return false
  }
  if (ziGe.fengCun || ziGe.zongFen < peiZhi.zhuDongShengShiPinZuiDiZongFen) return false
  try {
    if ((await zhuDongShengShiPinJinRiYiYong(canShu.用户ID)) >= peiZhi.zhuDongShengShiPinRiShangXian) return false
    const tiShiCi = `手机随手拍的写实短视频，${dangQianJingSeZhuTi()}，自然光线，真实感，镜头轻微晃动`.slice(0, 200)
    const jieGuo = await tiJiaoShiPinShengCheng({
      yong_hu_id: canShu.用户ID,
      jiao_se_id: canShu.jiaoSeId,
      ti_shi_ci: tiShiCi,
      shi_chang_miao: peiZhi.wanShiPinMoRenMiao,
      bi_li: '16:9',
      lai_yuan: 'zhu_dong',
      nei_rong: huoQuFanYi('liaoTian', 'zhuDongFenXiangFengJingShiPin'),
    })
    if (!jieGuo.cheng_gong) return false
    await jiShuZhuDongShengShiPin(canShu.用户ID)
    debug日志.info('主动多模态', '主动视频任务已提交', {
      yong_hu_id: canShu.用户ID,
      jiao_se_id: canShu.jiaoSeId,
      xiang_qing: { task_id: jieGuo.task_id ?? '' },
    })
    return true
  } catch (cuoWu) {
    debug日志.warn('主动多模态', '主动视频提交失败，本轮跳过', { xiang_qing: { cuo_wu: String(cuoWu) } })
    return false
  }
}
