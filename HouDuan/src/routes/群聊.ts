import { Router } from 'express'
import type { Response } from 'express'
import Busboy from 'busboy'
import { huoQuFanYi, huoQuFanYiMiaoShu } from '../config/translations'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { debug日志 } from '../utils/debug日志'
import { liaoTianXianLiu } from '../middleware/限流'
import type { RenZhengQingQiu } from '../middleware/认证'
import { yanZhengUUID } from '../utils/验证'
import { 获取IP } from '../services/IP封禁'
import { chaXunZhangHaoFengJin, jiLuZhangHaoWeiGui } from '../services/账号封禁'
import { guiYiHuaShangChuanShiChang, shiHaoYouShangChuanLeiBie } from '../config/媒体配置'
import {
  liuShiBaoCunMeiTi,
  MeiTiCunChuCuoWu,
  shengChengMeiTiYinYong,
  shengChengQianMingURL,
  zhongXinQianMingMeiTiURL,
} from '../services/媒体存储'
import { panDingMeiTiShenHeChuCan } from '../services/媒体审核出参'
import { 数据库 } from '../数据库'
import { cunZaiLaHeiGuanXi } from '../services/可见性'
import { chuangJianQunYaoQingTongZhi } from '../services/通知'
import * as Qun from '../services/群聊'
import {
  guiYiHuaJiaoSeBiaoShi,
  guiYiHuaYongHuBiaoShi,
  shiHeFaJiaoSeBianHao,
} from '../services/公开编号'

const luYou = Router()

const QunTouXiangZuiDaZiJie = 2 * 1024 * 1024
const QunTouXiangMimeBaiMingDan = new Set(['image/jpeg', 'image/png', 'image/webp'])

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
      return zhi
        .filter((xiang): xiang is string => typeof xiang === 'string')
        .map((xiang) => xiang.trim())
        .filter(Boolean)
    }
  }
  return []
}

async function guiYiJiaoSeIds(qingQiuTi: Record<string, unknown>): Promise<string[]> {
  const yuanShi = quZiFuChuanShuZu(qingQiuTi, 'jiaoSeIds', 'AI角色IDs')
  const jieGuo: string[] = []
  for (const zhi of yuanShi) {
    const guiYi = await guiYiHuaJiaoSeBiaoShi(zhi)
    if (guiYi && !jieGuo.includes(guiYi)) jieGuo.push(guiYi)
  }
  return jieGuo
}

async function guiYiYongHuIds(qingQiuTi: Record<string, unknown>): Promise<string[]> {
  const yuanShi = quZiFuChuanShuZu(qingQiuTi, 'yongHuIds', 'chengYuanIds', '好友IDs')
  const jieGuo: string[] = []
  for (const zhi of yuanShi) {
    const guiYi = await guiYiHuaYongHuBiaoShi(zhi)
    if (guiYi && !jieGuo.includes(guiYi)) jieGuo.push(guiYi)
  }
  return jieGuo
}

function quShuZi(qingQiuTi: Record<string, unknown>, moRen: number, ...jians: string[]): number {
  for (const jian of jians) {
    const zhi = qingQiuTi[jian]
    if (typeof zhi === 'number' && Number.isFinite(zhi)) return zhi
    if (typeof zhi === 'string' && zhi.trim() !== '') {
      const jieXi = Number(zhi)
      if (Number.isFinite(jieXi)) return jieXi
    }
  }
  return moRen
}

function huiYingQunJieGuo(
  xiangYing: Response,
  jieGuo: { cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string } & Record<string, unknown>,
): void {
  if (!jieGuo.cheng_gong) {
    shiBaiXiangYing(
      xiangYing,
      jieGuo.zhuang_tai_ma ?? 400,
      jieGuo.ti_shi ?? huoQuFanYi('tongYong', 'canShuBuHeFa'),
    )
    return
  }
  const qiYu: Record<string, unknown> = {}
  for (const [jian, zhi] of Object.entries(jieGuo)) {
    if (jian === 'cheng_gong' || jian === 'zhuang_tai_ma' || jian === 'ti_shi') continue
    qiYu[jian] = zhi
  }
  chengGongXiangYing(xiangYing, qiYu)
}

luYou.get('/列表', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const lieBiao = await Qun.huoQuQunLieBiao(yongHu.用户ID)
    chengGongXiangYing(xiangYing, { lie_biao: lieBiao })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取群列表失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/全部已读', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const yiDuShu = await Qun.qingLiSuoYouQunWeiDu(yongHu.用户ID)
    chengGongXiangYing(xiangYing, { yi_du_shu: yiDuShu })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '全部群已读失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const jieGuo = await Qun.chuangJianQun({
      qunZhuId: yongHu.用户ID,
      mingCheng: quZiFuChuan(qingQiuTi, 'mingCheng', 'ming_cheng', '名称'),
      yongHuIds: await guiYiYongHuIds(qingQiuTi),
      jiaoSeIds: await guiYiJiaoSeIds(qingQiuTi),
    })
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '创建群聊失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/面对面', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const jieGuo = await Qun.mianDuiMianJianQun(yongHu.用户ID, quZiFuChuan(qingQiuTi, 'kouLing', 'kou_ling', '口令'))
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '面对面建群失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/我的AI', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const lieBiao = await Qun.huoQuWoDeAiLieBiao(yongHu.用户ID)
    chengGongXiangYing(xiangYing, { lie_biao: lieBiao })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取我的AI列表失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/搜索', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunHao = String(qingQiu.query.q ?? qingQiu.query.qunHao ?? qingQiu.query.qun_hao ?? '')
  if (!Qun.yanZhengQunHao(qunHao)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('qunLiao', 'qunHaoGeShiCuoWu'))
  }
  try {
    const qun = await Qun.souSuoQun(qunHao, yongHu.用户ID)
    if (!qun) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('qunLiao', 'qunBuCunZai'))
    chengGongXiangYing(xiangYing, { qun })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '搜索群聊失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/邀请/:token', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  try {
    const qun = await Qun.huoQuQunYaoQingKaPian(String(qingQiu.params.token ?? ''), yongHu.用户ID)
    if (!qun) return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('qunLiao', 'qunBuCunZai'))
    chengGongXiangYing(xiangYing, { qun })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取群邀请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/:qunId', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const xiangQing = await Qun.huoQuQunXiangQing(qunId, yongHu.用户ID)
    if (!xiangQing) return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('qunLiao', 'buShiQunChengYuan'))
    chengGongXiangYing(xiangYing, { qun: xiangQing })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取群详情失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.gengXinQunZiLiao(qunId, yongHu.用户ID, (qingQiu.body ?? {}) as Record<string, unknown>)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '更新群资料失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.delete('/:qunId', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.jieSanQun(qunId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '解散群聊失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/退出', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.tuiQun(qunId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '退出群聊失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/转让', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  const muBiaoId = quZiFuChuan(qingQiuTi, 'muBiaoYongHuId', 'mu_biao_yong_hu_id', 'yongHuId', '用户ID')
  try {
    const jieGuo = await Qun.zhuanRangQunZhu(qunId, yongHu.用户ID, muBiaoId)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '转让群主失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/:qunId/成员', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const quanXian = await Qun.huoQuQunQuanXian(qunId, yongHu.用户ID)
    if (!quanXian) return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('qunLiao', 'buShiQunChengYuan'))
    const lieBiao = await Qun.huoQuQunChengYuanLieBiao(qunId, yongHu.用户ID)
    chengGongXiangYing(xiangYing, { lie_biao: lieBiao })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取群成员失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

interface QunYaoQingDaiQueRenJieGuo {
  zhuang_tai: 'dai_que_ren' | 'shi_bai' | 'tiao_guo'
  yuan_yin?: string
}

async function chuangJianQunYaoQingDaiQueRen(
  qunId: string,
  inviterId: string,
  yaoQingRenMing: string,
  yongHuId: string,
  qun: Record<string, unknown>,
  shiGuanLiYuan: boolean,
): Promise<QunYaoQingDaiQueRenJieGuo> {
  if (await Qun.duQuZaiQunYongHuChengYuan(qunId, yongHuId)) return { zhuang_tai: 'tiao_guo' }
  if (!(await Qun.shiHaoYouGuanXi(inviterId, yongHuId))) {
    return { zhuang_tai: 'shi_bai', yuan_yin: huoQuFanYi('qunLiao', 'zhiNengYaoQingHaoYou') }
  }
  if ((await cunZaiLaHeiGuanXi(inviterId, yongHuId)) || (await Qun.cunZaiQuanJuHeiMingDanZuGe(qunId, yongHuId))) {
    return { zhuang_tai: 'shi_bai', yuan_yin: huoQuFanYi('qunLiao', 'beiLaHeiWuFaLaRu') }
  }
  if ((await Qun.zaiQunHeiMingDan(qunId, yongHuId)) && !shiGuanLiYuan) {
    return { zhuang_tai: 'shi_bai', yuan_yin: huoQuFanYi('qunLiao', 'beiQunLaHei') }
  }
  const { zongShu } = await Qun.huoQuQunChengYuanShu(qunId)
  if (zongShu >= Number(qun['成员上限'] ?? Qun.QunPeiZhi.qunZongRenShuShangXian)) {
    return { zhuang_tai: 'shi_bai', yuan_yin: huoQuFanYi('qunLiao', 'qunRenShuYiMan') }
  }
  const yiCun = await 数据库.query(
    `SELECT "ID", "邀请人ID" FROM "群加入申请" WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = '用户' AND "状态" = 'pending' LIMIT 1`,
    [qunId, yongHuId],
  )
  const yiCunHang = yiCun.rows[0] as Record<string, unknown> | undefined
  if (yiCunHang) {
    if (yiCunHang['邀请人ID']) return { zhuang_tai: 'dai_que_ren' }
    return { zhuang_tai: 'shi_bai', yuan_yin: huoQuFanYi('qunLiao', 'yiTiJiaoShenQing') }
  }
  await 数据库.query(
    `INSERT INTO "群加入申请" ("群ID", "申请者ID", "申请类型", "邀请人ID", "验证消息") VALUES ($1, $2, '用户', $3, '') RETURNING "ID"`,
    [qunId, yongHuId, inviterId],
  )
  try {
    await chuangJianQunYaoQingTongZhi({
      fa_song_zhe_id: inviterId,
      jie_shou_zhe_id: yongHuId,
      qun_id: qunId,
      qun_ming: String(qun['名称'] ?? ''),
      yao_qing_ren_ming: yaoQingRenMing,
    })
  } catch {
  }
  return { zhuang_tai: 'dai_que_ren' }
}

async function zhaoDaiQueRenQunYaoQing(
  qunId: string,
  yongHuId: string,
): Promise<Record<string, unknown> | null> {
  const jieGuo = await 数据库.query(
    `SELECT "ID", "邀请人ID" FROM "群加入申请" WHERE "群ID" = $1 AND "申请者ID" = $2 AND "申请类型" = '用户' AND "邀请人ID" IS NOT NULL AND "状态" = 'pending' LIMIT 1`,
    [qunId, yongHuId],
  )
  return (jieGuo.rows[0] as Record<string, unknown> | undefined) ?? null
}

async function jieShouQunYaoQing(
  qunId: string,
  userId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string; qun_id?: string; qun_ming?: string }> {
  const shenQing = await zhaoDaiQueRenQunYaoQing(qunId, userId)
  if (!shenQing) {
    return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'shenQingBuCunZai') }
  }
  const qun = await Qun.duQuQun(qunId)
  if (!qun) {
    return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'qunBuCunZai') }
  }
  if (await Qun.duQuZaiQunYongHuChengYuan(qunId, userId)) {
    return { cheng_gong: false, zhuang_tai_ma: 409, ti_shi: huoQuFanYi('qunLiao', 'yiZaiQunZhong') }
  }
  if (await Qun.zaiQunHeiMingDan(qunId, userId)) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'beiQunLaHei') }
  }
  if (await Qun.cunZaiQuanJuHeiMingDanZuGe(qunId, userId)) {
    return { cheng_gong: false, zhuang_tai_ma: 403, ti_shi: huoQuFanYi('qunLiao', 'beiLaHeiWuFaLaRu') }
  }
  const { zongShu } = await Qun.huoQuQunChengYuanShu(qunId)
  if (zongShu >= Number(qun['成员上限'] ?? Qun.QunPeiZhi.qunZongRenShuShangXian)) {
    return { cheng_gong: false, zhuang_tai_ma: 400, ti_shi: huoQuFanYi('qunLiao', 'qunRenShuYiMan') }
  }
  const inviterId = String(shenQing['邀请人ID'])
  const qunMing = String(qun['名称'] ?? '')
  const jiaRu = await Qun.jiaRuQunChengYuan(qunId, {
    leiXing: '用户',
    yongHuId: userId,
    jiaRuFangShi: '邀请',
    yaoQingRenId: inviterId,
  })
  if (!jiaRu) {
    return { cheng_gong: false, zhuang_tai_ma: 409, ti_shi: huoQuFanYi('qunLiao', 'yiZaiQunZhong') }
  }
  await 数据库.query(
    `UPDATE "群加入申请" SET "状态" = 'accepted', "处理人ID" = $2, "处理时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1 AND "状态" = 'pending'`,
    [String(shenQing['ID']), userId],
  )
  const yaoQingRenMing = await Qun.huoQuYongHuMingCheng(inviterId)
  const beiYaoQingRenMing = await Qun.huoQuYongHuMingCheng(userId)
  await Qun.faSongQunXiTongXiaoXi(
    qunId,
    huoQuFanYiMiaoShu('qunLiao', 'xiTongYaoQingRuQun', {
      yaoQingRen: yaoQingRenMing,
      beiYaoQingRen: beiYaoQingRenMing,
    }),
  )
  await Qun.tuiSongQunShiJian(qunId, '群成员变更', { qun_id: qunId, dong_zuo: 'jia_ru' })
  await Qun.faSongXinChengYuanGongGaoTongZhi(qunId, qunMing, userId)
  return { cheng_gong: true, qun_id: qunId, qun_ming: qunMing }
}

async function juJueQunYaoQing(
  qunId: string,
  userId: string,
): Promise<{ cheng_gong: boolean; zhuang_tai_ma?: number; ti_shi?: string }> {
  const shenQing = await zhaoDaiQueRenQunYaoQing(qunId, userId)
  if (!shenQing) {
    return { cheng_gong: false, zhuang_tai_ma: 404, ti_shi: huoQuFanYi('qunLiao', 'shenQingBuCunZai') }
  }
  await 数据库.query(
    `UPDATE "群加入申请" SET "状态" = 'rejected', "处理人ID" = $2, "处理时间" = NOW(), "更新时间" = NOW() WHERE "ID" = $1 AND "状态" = 'pending'`,
    [String(shenQing['ID']), userId],
  )
  return { cheng_gong: true }
}

luYou.post('/:qunId/成员', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const quanXian = await Qun.huoQuQunQuanXian(qunId, yongHu.用户ID)
    if (!quanXian) {
      return huiYingQunJieGuo(xiangYing, {
        cheng_gong: false,
        zhuang_tai_ma: 403,
        ti_shi: huoQuFanYi('qunLiao', 'buShiQunChengYuan'),
      })
    }
    if (!quanXian.shiGuanLiYuan && quanXian.qun['允许成员邀请'] === false) {
      return huiYingQunJieGuo(xiangYing, {
        cheng_gong: false,
        zhuang_tai_ma: 403,
        ti_shi: huoQuFanYi('qunLiao', 'wuQunQuanXian'),
      })
    }
    const yongHuIds = await guiYiYongHuIds(qingQiuTi)
    const jiaoSeIds = await guiYiJiaoSeIds(qingQiuTi)
    const yaoQingRenMing = await Qun.huoQuYongHuMingCheng(yongHu.用户ID)
    const daiQueRenIds: string[] = []
    const shiBai: Array<{ id: string; yuan_yin: string }> = []
    for (const yongHuId of yongHuIds) {
      if (!yanZhengUUID(yongHuId) || yongHuId === yongHu.用户ID) continue
      const jieGuo = await chuangJianQunYaoQingDaiQueRen(
        qunId,
        yongHu.用户ID,
        yaoQingRenMing,
        yongHuId,
        quanXian.qun,
        quanXian.shiGuanLiYuan,
      )
      if (jieGuo.zhuang_tai === 'dai_que_ren') daiQueRenIds.push(yongHuId)
      else if (jieGuo.zhuang_tai === 'shi_bai') {
        shiBai.push({ id: yongHuId, yuan_yin: jieGuo.yuan_yin || huoQuFanYi('tongYong', 'caoZuoShiBai') })
      }
    }
    const fuWuJieGuo = await Qun.yaoQingChengYuan(qunId, yongHu.用户ID, {
      yongHuIds: [],
      jiaoSeIds,
    })
    if (!fuWuJieGuo.cheng_gong) {
      return huiYingQunJieGuo(xiangYing, fuWuJieGuo as never)
    }
    return huiYingQunJieGuo(xiangYing, {
      cheng_gong: true,
      zhi_jie_jia_ru: fuWuJieGuo.zhi_jie_jia_ru ?? [],
      dai_shen_he: fuWuJieGuo.dai_shen_he ?? [],
      dai_que_ren: daiQueRenIds,
      shi_bai: [...shiBai, ...(fuWuJieGuo.shi_bai ?? [])],
    })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '邀请成员失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/邀请/接受', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await jieShouQunYaoQing(qunId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '接受群邀请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/邀请/拒绝', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await juJueQunYaoQing(qunId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '拒绝群邀请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId/成员/我', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.sheZhiWoDeQunSheZhi(qunId, yongHu.用户ID, (qingQiu.body ?? {}) as Record<string, unknown>)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '更新我的群设置失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId/群昵称', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const jieGuo = await Qun.sheZhiQunNiCheng(qunId, yongHu.用户ID, quZiFuChuan(qingQiuTi, 'niCheng', 'ni_cheng', '群昵称'))
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '修改群昵称失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId/成员/:chengYuanId/角色', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const chengYuanId = String(qingQiu.params.chengYuanId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(chengYuanId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const jieGuo = await Qun.sheZhiQunChengYuanJiaoSe(qunId, yongHu.用户ID, chengYuanId, quZiFuChuan(qingQiuTi, 'jiaoSe', '角色'))
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '设置成员角色失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId/成员/:chengYuanId/禁言', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const chengYuanId = String(qingQiu.params.chengYuanId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(chengYuanId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  const miao = quShuZi(qingQiuTi, 0, 'miao', 'miaoShu', 'shiChangMiao', '时长秒')
  try {
    const jieGuo = await Qun.sheZhiQunChengYuanJinYan(qunId, yongHu.用户ID, chengYuanId, miao)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '设置成员禁言失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId/禁言/全员', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const jieGuo = await Qun.sheZhiQuanYuanJinYan(qunId, yongHu.用户ID, quBuErZhi(qingQiuTi, 'kai', 'quanYuanJinYan', '开启'))
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '设置全员禁言失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.delete('/:qunId/成员/:chengYuanId', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const chengYuanId = String(qingQiu.params.chengYuanId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(chengYuanId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  const jiaRuHeiMingDan =
    quBuErZhi(qingQiuTi, 'jiaRuHeiMingDan', '拉黑') ||
    String(qingQiu.query.jiaRuHeiMingDan ?? qingQiu.query.laHei ?? '') === 'true'
  try {
    const jieGuo = await Qun.yiChuQunChengYuan(qunId, yongHu.用户ID, chengYuanId, jiaRuHeiMingDan)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '移出成员失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/头像', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const fengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
  if (fengJin.beiFengJin) {
    return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
  }
  const quanXian = await Qun.huoQuQunQuanXian(qunId, yongHu.用户ID)
  if (!quanXian || !quanXian.shiGuanLiYuan) {
    return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('qunLiao', 'wuQunQuanXian'))
  }
  const contentType = String(qingQiu.headers['content-type'] || '')
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('qunLiao', 'qunTouXiangShangChuanShiBai'))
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
    const busboy = Busboy({
      headers: qingQiu.headers,
      defParamCharset: 'utf8',
      limits: { files: 1, fileSize: QunTouXiangZuiDaZiJie },
    })
    busboy.on('file', (_fieldMing, wenJianLiu, xinXi) => {
      if (yiXiangYing || chuLiGuoWenJian) {
        wenJianLiu.resume()
        return
      }
      chuLiGuoWenJian = true
      wenJianLiu.on('limit', () => {
        wenJianChaoXian = true
        huiYing(() => shiBaiXiangYing(xiangYing, 413, huoQuFanYi('qunLiao', 'qunTouXiangGuoDa')))
        wenJianLiu.resume()
      })
      const wenJianLeiXing = String(xinXi.mimeType || '').split(';')[0].trim().toLowerCase()
      if (!QunTouXiangMimeBaiMingDan.has(wenJianLeiXing)) {
        wenJianLiu.resume()
        huiYing(() => shiBaiXiangYing(xiangYing, 400, huoQuFanYi('qunLiao', 'qunTouXiangGeShiCuoWu')))
        return
      }
      liuShiBaoCunMeiTi(wenJianLiu, xinXi.filename || 'quntouxiang', wenJianLeiXing, 'tupian', yongHu.用户ID)
        .then(async (jieGuo) => {
          if (wenJianChaoXian) return
          const touXiangYinYong = shengChengMeiTiYinYong(jieGuo.sha256)
          const touXiangURL = zhongXinQianMingMeiTiURL(touXiangYinYong, yongHu.用户ID) || touXiangYinYong
          const baoCun = await Qun.gengXinQunTouXiang(qunId, yongHu.用户ID, touXiangYinYong)
          if (!baoCun.cheng_gong) {
            huiYing(() =>
              shiBaiXiangYing(
                xiangYing,
                baoCun.zhuang_tai_ma ?? 400,
                baoCun.ti_shi ?? huoQuFanYi('qunLiao', 'qunTouXiangShangChuanShiBai'),
              ),
            )
            return
          }
          huiYing(() => chengGongXiangYing(xiangYing, { tou_xiang: touXiangURL }))
        })
        .catch(async (cuoWu) => {
          if (cuoWu instanceof MeiTiCunChuCuoWu) {
            const { xuYaoJiWeiGui } = panDingMeiTiShenHeChuCan(String(cuoWu.fanYiJian))
            if (xuYaoJiWeiGui) {
              await jiLuZhangHaoWeiGui({
                用户ID: yongHu.用户ID,
                ip: 获取IP(qingQiu),
                yuanYin: String(cuoWu.fanYiJian),
                leiXing: '群头像',
              })
            }
            huiYing(() => shiBaiXiangYing(xiangYing, 403, huoQuFanYi('qunLiao', 'qunTouXiangShangChuanShiBai')))
            return
          }
          debug日志.error('群聊接口', '群头像上传失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
          huiYing(() => shiBaiXiangYing(xiangYing, 500, huoQuFanYi('qunLiao', 'qunTouXiangShangChuanShiBai')))
        })
        .finally(() => {
          if (!wenJianLiu.readableEnded) wenJianLiu.resume()
        })
    })
    busboy.on('error', (cuoWu) => {
      debug日志.error('群聊接口', '群头像解析失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      huiYing(() => shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa')))
    })
    busboy.on('close', () => {
      if (!chuLiGuoWenJian) {
        huiYing(() => shiBaiXiangYing(xiangYing, 400, huoQuFanYi('qunLiao', 'qunTouXiangShangChuanShiBai')))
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

luYou.post('/:qunId/申请', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const jieGuo = await Qun.shenQingJiaQun(qunId, yongHu.用户ID, {
      yanZhengXiaoXi: quZiFuChuan(qingQiuTi, 'yanZhengXiaoXi', 'yan_zheng_xiao_xi', '验证消息'),
      yanZhengDaAn: quZiFuChuan(qingQiuTi, 'yanZhengDaAn', 'yan_zheng_da_an', '问题答案'),
    })
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '提交加群申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/:qunId/申请列表', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.huoQuQunShenQingLieBiao(qunId, yongHu.用户ID)
    if (jieGuo.cheng_gong && jieGuo.lie_biao) {
      jieGuo.lie_biao = jieGuo.lie_biao.filter(
        (xiang) => !(xiang.shen_qing_lei_xing === '用户' && xiang.yao_qing_ren_id),
      )
    }
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取加群申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/申请/:shenQingId/接受', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const shenQingId = String(qingQiu.params.shenQingId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(shenQingId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    const daiQueRen = await 数据库.query(
      `SELECT "邀请人ID", "申请类型" FROM "群加入申请" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = 'pending' LIMIT 1`,
      [shenQingId, qunId],
    )
    const daiQueRenHang = daiQueRen.rows[0] as Record<string, unknown> | undefined
    if (daiQueRenHang && String(daiQueRenHang['申请类型']) === '用户' && daiQueRenHang['邀请人ID']) {
      return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('qunLiao', 'shenQingBuCunZai'))
    }
    const jieGuo = await Qun.shenPiQunShenQing(qunId, shenQingId, yongHu.用户ID, 'accepted')
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '通过加群申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/申请/:shenQingId/拒绝', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const shenQingId = String(qingQiu.params.shenQingId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(shenQingId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const daiQueRen = await 数据库.query(
      `SELECT "邀请人ID", "申请类型" FROM "群加入申请" WHERE "ID" = $1 AND "群ID" = $2 AND "状态" = 'pending' LIMIT 1`,
      [shenQingId, qunId],
    )
    const daiQueRenHang = daiQueRen.rows[0] as Record<string, unknown> | undefined
    if (daiQueRenHang && String(daiQueRenHang['申请类型']) === '用户' && daiQueRenHang['邀请人ID']) {
      return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('qunLiao', 'shenQingBuCunZai'))
    }
    const jieGuo = await Qun.shenPiQunShenQing(
      qunId,
      shenQingId,
      yongHu.用户ID,
      'rejected',
      quBuErZhi(qingQiuTi, 'jiaRuHeiMingDan', '拉黑'),
    )
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '拒绝加群申请失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/:qunId/公告', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const quanXian = await Qun.huoQuQunQuanXian(qunId, yongHu.用户ID)
    if (!quanXian) return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('qunLiao', 'buShiQunChengYuan'))
    const lieBiao = await Qun.huoQuQunGongGaoLieBiao(qunId, yongHu.用户ID)
    chengGongXiangYing(xiangYing, { lie_biao: lieBiao })
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取群公告失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/公告', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.faBuQunGongGao(qunId, yongHu.用户ID, (qingQiu.body ?? {}) as Record<string, unknown>)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '发布群公告失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId/公告/:gongGaoId', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const gongGaoId = String(qingQiu.params.gongGaoId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(gongGaoId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    const jieGuo = await Qun.bianJiQunGongGao(qunId, gongGaoId, yongHu.用户ID, (qingQiu.body ?? {}) as Record<string, unknown>)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '编辑群公告失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.delete('/:qunId/公告/:gongGaoId', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const gongGaoId = String(qingQiu.params.gongGaoId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(gongGaoId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    const jieGuo = await Qun.shanChuQunGongGao(qunId, gongGaoId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '删除群公告失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/公告/:gongGaoId/确认', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const gongGaoId = String(qingQiu.params.gongGaoId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(gongGaoId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    const jieGuo = await Qun.queRenQunGongGao(qunId, gongGaoId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '确认群公告失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/:qunId/消息', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const beforeRaw = qingQiu.query.before ?? qingQiu.query.beforeXuHao ?? qingQiu.query.before_xu_hao
  const afterRaw = qingQiu.query.after ?? qingQiu.query.afterXuHao ?? qingQiu.query.after_xu_hao
  const limitRaw = qingQiu.query.limit ?? qingQiu.query.xianZhi
  const before = beforeRaw != null && String(beforeRaw).trim() !== '' ? Number(beforeRaw) : null
  const after = afterRaw != null && String(afterRaw).trim() !== '' ? Number(afterRaw) : null
  const limit = limitRaw != null && String(limitRaw).trim() !== '' ? Number(limitRaw) : 30
  try {
    const jieGuo = await Qun.huoQuQunXiaoXiLieBiao(qunId, yongHu.用户ID, {
      beforeXuHao: before != null && Number.isFinite(before) ? before : null,
      afterXuHao: after != null && Number.isFinite(after) ? after : null,
      limit: Number.isFinite(limit) ? limit : 30,
    })
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取群消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/消息', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.faSongQunXiaoXi(
      qunId,
      yongHu.用户ID,
      (qingQiu.body ?? {}) as Record<string, unknown>,
      获取IP(qingQiu),
    )
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '发送群消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.post('/:qunId/媒体', liaoTianXianLiu, async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const fengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
  if (fengJin.beiFengJin) {
    return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
  }
  const quanXian = await Qun.huoQuQunQuanXian(qunId, yongHu.用户ID)
  if (!quanXian) return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('qunLiao', 'buShiQunChengYuan'))
  const leiBie = String(qingQiu.query.leiBie ?? '')
  if (!shiHaoYouShangChuanLeiBie(leiBie)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiLeiXingFeiFa'))
  }
  const shiChangHaoMiao = leiBie === 'yuyin' ? guiYiHuaShangChuanShiChang(qingQiu.query.shiChangHaoMiao) : null
  const contentType = String(qingQiu.headers['content-type'] || '')
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiQueShaoWenJian'))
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
                leiXing: '群媒体',
              })
            }
            huiYing(() => shiBaiXiangYing(xiangYing, chuCan.zhuangTaiMa, chuCan.tiShi))
            return
          }
          debug日志.error('群聊接口', '群媒体上传失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
          huiYing(() => shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'meiTiShangChuanShiBai')))
        })
        .finally(() => {
          if (!wenJianLiu.readableEnded) wenJianLiu.resume()
        })
    })
    busboy.on('error', (cuoWu) => {
      debug日志.error('群聊接口', '群媒体解析失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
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

luYou.put('/:qunId/消息/:xiaoXiId/撤回', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const xiaoXiId = String(qingQiu.params.xiaoXiId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(xiaoXiId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    const jieGuo = await Qun.cheHuiQunXiaoXi(qunId, xiaoXiId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '撤回群消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/:qunId/消息/:xiaoXiId/重编原文', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const xiaoXiId = String(qingQiu.params.xiaoXiId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(xiaoXiId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    const jieGuo = await Qun.chongBianQunYuanWen(qunId, xiaoXiId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '重编群消息原文失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId/已读', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  const xuHao = quShuZi(qingQiuTi, 0, 'xuHao', 'xu_hao', '序号')
  try {
    const jieGuo = await Qun.biaoJiQunYiDu(qunId, yongHu.用户ID, xuHao)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '标记群已读失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/:qunId/黑名单', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.huoQuQunHeiMingDan(qunId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取群黑名单失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.delete('/:qunId/黑名单/:yongHuId', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const yongHuId = String(qingQiu.params.yongHuId ?? '')
  if (!yanZhengUUID(qunId) || !yanZhengUUID(yongHuId)) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  try {
    const jieGuo = await Qun.yiChuQunHeiMingDan(qunId, yongHu.用户ID, yongHuId)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '移出群黑名单失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.get('/:qunId/AI设置', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  if (!yanZhengUUID(qunId)) return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  try {
    const jieGuo = await Qun.huoQuQunAiSheZhi(qunId, yongHu.用户ID)
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '读取群AI设置失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

luYou.put('/:qunId/AI设置/:jiaoSeId', async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
  const yongHu = qingQiu.yong_hu
  if (!yongHu) return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
  const qunId = String(qingQiu.params.qunId ?? '')
  const jiaoSeId = String(qingQiu.params.jiaoSeId ?? '')
  if (!yanZhengUUID(qunId) || (!yanZhengUUID(jiaoSeId) && !shiHeFaJiaoSeBianHao(jiaoSeId))) {
    return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
  }
  const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
  try {
    const jieGuo = await Qun.sheZhiQunAiZhuDong(
      qunId,
      yongHu.用户ID,
      jiaoSeId,
      quBuErZhi(qingQiuTi, 'zhuDongFaYan', 'zhu_dong_fa_yan', '主动发言'),
    )
    huiYingQunJieGuo(xiangYing, jieGuo as never)
  } catch (cuoWu) {
    debug日志.error('群聊接口', '设置群AI发言方式失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
  }
})

export default luYou
