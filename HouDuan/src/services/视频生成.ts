import { Readable } from 'stream'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { debug日志 } from '../utils/debug日志'
import { huoQuFanYi } from '../config/translations'
import {
  huoQuDuoMoTaiPeiZhi,
  huoQuShiPinShengChengMiYao,
  huoQuWanShiPinMiYao,
} from '../config/多模态配置'
import { redis } from '../redis'
import { liuShiBaoCunMeiTi, MeiTiCunChuCuoWu } from './媒体存储'
import { 保存角色媒体消息, type 消息信息 } from './消息'
import { shenHeNeiRongAnQuan } from './安全审核'
import { huoQuIo } from '../socket/io'
import { 发出角色事件 } from '../socket/事件出口'
import { 转对外消息列表 } from './消息出参收口'
import { yanZhengYuanChengURL, liuShiXiaZaiYuanChengWenJian } from '../utils/远端拉取'
import { shengChengShiPin } from './视频多模态'

export type ShiPinShengChengLaiYuan = 'wanjia' | 'zhu_dong'

export interface 提交视频生成参数 {
  yong_hu_id: string
  jiao_se_id: string
  ti_shi_ci: string
  shi_chang_miao?: number | string | null
  bi_li?: string | null
  lai_yuan?: ShiPinShengChengLaiYuan
  nei_rong?: string
}

export interface 提交视频生成结果 {
  cheng_gong: boolean
  task_id?: string
  zhuang_tai?: string
  cuo_wu_ma?: string
  ti_shi?: string
  zhuang_tai_ma?: number
}

const YunXuBiLi = ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9'] as const
const MoRenBiLi = '16:9'
const ZuiXiaoShiChangMiao = 2

const neiCunPeiE = new Map<string, { count: number; resetTime: number }>()
const neiCunBingFa = new Map<string, number>()
const jinXingRenWu = new Map<string, Promise<void>>()

function huoQuRiQi(): string {
  return new Date().toISOString().slice(0, 10)
}

function jiFeiJian(用户ID: string): string {
  return `sheng_cheng_ji_fei:${用户ID}:${huoQuRiQi()}:shipin`
}

function bingFaJian(用户ID: string): string {
  return `sheng_cheng_ji_fei:${用户ID}:shipin:jinxing`
}

function shuiMian(haoMiao: number): Promise<void> {
  return new Promise((jieJue) => setTimeout(jieJue, haoMiao))
}

function qingXiTiShiCi(yuan: unknown): string {
  if (typeof yuan !== 'string') return ''
  return yuan.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim()
}

export function shiHeFaMp4(ziJie: Buffer): boolean {
  if (!ziJie || ziJie.length < 12) return false
  return ziJie.subarray(4, 8).toString('ascii') === 'ftyp'
}

export function shiPinShengChengKeYong(): boolean {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  if (peiZhi.shiPinShengChengFangShi === 'guiji') {
    return (
      peiZhi.shiPinShengChengQiYong &&
      huoQuShiPinShengChengMiYao().trim() !== '' &&
      peiZhi.shiPinShengChengMoXing.trim() !== ''
    )
  }
  return peiZhi.wanShiPinQiYong && huoQuWanShiPinMiYao().trim() !== ''
}

function yanZhengCanShu(canShu: 提交视频生成参数): {
  heFa: boolean
  tiShiCi?: string
  shiChang?: number
  biLi?: string
  cuoWuMa?: string
  tiShi?: string
  zhuangTaiMa?: number
} {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const tiShiCi = qingXiTiShiCi(canShu.ti_shi_ci)
  if (!tiShiCi) {
    return {
      heFa: false,
      cuoWuMa: 'SHI_PIN_TI_SHI_CI_WEI_KONG',
      tiShi: huoQuFanYi('liaoTian', 'shiPinTiShiCiWeiKong'),
      zhuangTaiMa: 400,
    }
  }
  if (tiShiCi.length > peiZhi.shiPinTiShiCiZuiDaZiFu) {
    return {
      heFa: false,
      cuoWuMa: 'SHI_PIN_TI_SHI_CI_TAI_CHANG',
      tiShi: huoQuFanYi('liaoTian', 'shiPinTiShiCiTaiChang'),
      zhuangTaiMa: 400,
    }
  }
  let shiChang = peiZhi.wanShiPinMoRenMiao
  const yuanShiChang = canShu.shi_chang_miao
  if (yuanShiChang !== undefined && yuanShiChang !== null && String(yuanShiChang).trim() !== '') {
    const shu = Number(yuanShiChang)
    if (!Number.isInteger(shu) || shu < ZuiXiaoShiChangMiao || shu > peiZhi.wanShiPinZuiDaMiao) {
      return {
        heFa: false,
        cuoWuMa: 'SHI_PIN_SHI_CHANG_BU_HE_FA',
        tiShi: huoQuFanYi('liaoTian', 'shiPinShiChangBuHeFa'),
        zhuangTaiMa: 400,
      }
    }
    shiChang = shu
  }
  const yuanBiLi = typeof canShu.bi_li === 'string' ? canShu.bi_li.trim() : ''
  const biLi = yuanBiLi === '' ? MoRenBiLi : yuanBiLi
  if (!(YunXuBiLi as readonly string[]).includes(biLi)) {
    return {
      heFa: false,
      cuoWuMa: 'SHI_PIN_BI_LI_BU_HE_FA',
      tiShi: huoQuFanYi('liaoTian', 'shiPinBiLiBuHeFa'),
      zhuangTaiMa: 400,
    }
  }
  return { heFa: true, tiShiCi, shiChang, biLi }
}

async function zhanYongPeiE(用户ID: string): Promise<{ yunXu: boolean }> {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const jian = jiFeiJian(用户ID)
  try {
    const yiYong = await redis.incr(jian)
    if (yiYong === 1) await redis.expire(jian, 2 * 24 * 60 * 60)
    if (yiYong > peiZhi.shiPinMeiRiShangXian) {
      await redis.decr(jian).catch(() => undefined)
      return { yunXu: false }
    }
    return { yunXu: true }
  } catch {
    const xianZai = Date.now()
    for (const [k, v] of neiCunPeiE) {
      if (xianZai > v.resetTime) neiCunPeiE.delete(k)
    }
    const jiLu = neiCunPeiE.get(jian)
    if (!jiLu) {
      if (peiZhi.shiPinMeiRiShangXian <= 0) return { yunXu: false }
      neiCunPeiE.set(jian, { count: 1, resetTime: xianZai + 24 * 60 * 60 * 1000 })
      return { yunXu: true }
    }
    if (jiLu.count >= peiZhi.shiPinMeiRiShangXian) return { yunXu: false }
    jiLu.count += 1
    return { yunXu: true }
  }
}

async function tuiHuiPeiE(用户ID: string): Promise<void> {
  const jian = jiFeiJian(用户ID)
  try {
    await redis.decr(jian)
  } catch {
    const jiLu = neiCunPeiE.get(jian)
    if (jiLu && jiLu.count > 0) jiLu.count -= 1
  }
}

async function zhanYongBingFa(用户ID: string): Promise<boolean> {
  const xianZai = Date.now()
  for (const [k, daoQi] of neiCunBingFa) {
    if (daoQi <= xianZai) neiCunBingFa.delete(k)
  }
  if (neiCunBingFa.has(用户ID)) return false
  const ttl = Math.ceil(huoQuDuoMoTaiPeiZhi().wanShiPinZongChaoShiHaoMiao / 1000) + 120
  try {
    const jieGuo = await redis.set(bingFaJian(用户ID), '1', 'EX', ttl, 'NX')
    if (jieGuo !== 'OK') return false
  } catch {
  }
  neiCunBingFa.set(用户ID, xianZai + ttl * 1000)
  return true
}

async function shiFangBingFa(用户ID: string): Promise<void> {
  neiCunBingFa.delete(用户ID)
  try {
    await redis.del(bingFaJian(用户ID))
  } catch {
  }
}

async function tuiSongShiPinXiaoXi(
  xiaoXi: 消息信息,
  jiao_se_id: string,
  yong_hu_id: string,
): Promise<void> {
  try {
    const io = huoQuIo()
    if (!io) return
    await 发出角色事件({
      io,
      房间: yong_hu_id,
      事件名: '角色回复',
      角色ID: jiao_se_id,
      构造载荷: (gongKaiBianHao) => ({
        角色ID: gongKaiBianHao,
        消息列表: 转对外消息列表([xiaoXi], jiao_se_id, gongKaiBianHao),
      }),
    })
  } catch (cuoWu) {
    debug日志.warn('视频生成', '视频消息实时推送失败，已落库可刷新获取', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
  }
}

async function tuiSongShiBaiShiJian(
  yong_hu_id: string,
  jiao_se_id: string,
  tiShi: string,
  cuoWuMa: string,
): Promise<void> {
  try {
    const io = huoQuIo()
    if (!io) return
    await 发出角色事件({
      io,
      房间: yong_hu_id,
      事件名: '视频生成失败',
      角色ID: jiao_se_id,
      构造载荷: (gongKaiBianHao) => ({
        角色ID: gongKaiBianHao,
        ti_shi: tiShi,
        cuo_wu_ma: cuoWuMa,
      }),
    })
  } catch (cuoWu) {
    debug日志.warn('视频生成', '视频生成失败事件推送失败', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
  }
}

async function cunChuBingTuiSong(canShu: {
  yong_hu_id: string
  jiao_se_id: string
  tiShiCi: string
  neiRong: string
  shiChangMiao: number
  ziJie: Buffer
}): Promise<{ chengGong: boolean; cuoWuMa?: string; tiShi?: string; yuanYin?: string }> {
  const wenJianMing = `shengcheng-${Date.now()}.mp4`
  let cunChu: Awaited<ReturnType<typeof liuShiBaoCunMeiTi>>
  try {
    cunChu = await liuShiBaoCunMeiTi(
      Readable.from(canShu.ziJie),
      wenJianMing,
      'video/mp4',
      'wenjian',
      canShu.yong_hu_id,
      canShu.shiChangMiao * 1000,
    )
  } catch (cuoWu) {
    const tiShi =
      cuoWu instanceof MeiTiCunChuCuoWu
        ? huoQuFanYi('liaoTian', cuoWu.fanYiJian)
        : huoQuFanYi('liaoTian', 'shiPinShengChengShiBai')
    return {
      chengGong: false,
      cuoWuMa: 'SHI_PIN_MEI_TI_LUO_KU_SHI_BAI',
      tiShi,
      yuanYin: `媒体入库失败：${String(cuoWu)}`,
    }
  }
  let xiaoXi: 消息信息
  try {
    xiaoXi = await 保存角色媒体消息({
      yong_hu_id: canShu.yong_hu_id,
      jiao_se_id: canShu.jiao_se_id,
      nei_rong: canShu.neiRong.slice(0, 500),
      lei_xing: 'wenJian',
      mei_ti_id: cunChu.mediaId,
    })
  } catch (cuoWu) {
    return {
      chengGong: false,
      cuoWuMa: 'SHI_PIN_XIAO_XI_LUO_KU_SHI_BAI',
      tiShi: huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
      yuanYin: `消息落库失败：${String(cuoWu)}`,
    }
  }
  await tuiSongShiPinXiaoXi(xiaoXi, canShu.jiao_se_id, canShu.yong_hu_id)
  return { chengGong: true }
}

async function xiaZaiBingLuoKu(canShu: {
  yong_hu_id: string
  jiao_se_id: string
  tiShiCi: string
  neiRong: string
  shiChangMiao: number
  videoUrl: string
}): Promise<{ chengGong: boolean; ziJie?: number; cuoWuMa?: string; tiShi?: string; yuanYin?: string }> {
  const urlHeFa = await yanZhengYuanChengURL(canShu.videoUrl)
  if (!urlHeFa.he_fa) {
    return {
      chengGong: false,
      cuoWuMa: 'SHI_PIN_DI_ZHI_BU_HE_FA',
      tiShi: urlHeFa.ti_shi || huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
      yuanYin: '视频地址校验未通过',
    }
  }
  const linShiLuJing = path.join(
    os.tmpdir(),
    `sheng-shipin-${Date.now()}-${Math.random().toString(36).slice(2)}.mp4`,
  )
  try {
    const xiaZai = await liuShiXiaZaiYuanChengWenJian(canShu.videoUrl, linShiLuJing)
    if (!xiaZai.cheng_gong) {
      return {
        chengGong: false,
        cuoWuMa: 'SHI_PIN_XIA_ZAI_SHI_BAI',
        tiShi: xiaZai.ti_shi || huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
        yuanYin: `下载失败：${xiaZai.ti_shi ?? ''}`,
      }
    }
    const ziJie = await fs.promises.readFile(linShiLuJing)
    if (!ziJie.length) {
      return {
        chengGong: false,
        cuoWuMa: 'SHI_PIN_WEN_JIAN_WEI_KONG',
        tiShi: huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
        yuanYin: '下载文件为空',
      }
    }
    if (!shiHeFaMp4(ziJie)) {
      return {
        chengGong: false,
        cuoWuMa: 'SHI_PIN_WEN_JIAN_BU_HE_FA',
        tiShi: huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
        yuanYin: '下载内容不是合法MP4',
      }
    }
    const luoKu = await cunChuBingTuiSong({
      yong_hu_id: canShu.yong_hu_id,
      jiao_se_id: canShu.jiao_se_id,
      tiShiCi: canShu.tiShiCi,
      neiRong: canShu.neiRong,
      shiChangMiao: canShu.shiChangMiao,
      ziJie,
    })
    if (!luoKu.chengGong) return luoKu
    return { chengGong: true, ziJie: ziJie.length }
  } finally {
    await fs.promises.unlink(linShiLuJing).catch(() => undefined)
  }
}

async function shiBaiShouWei(canShu: {
  taskId: string
  yong_hu_id: string
  jiao_se_id: string
  laiYuan: ShiPinShengChengLaiYuan
  yuanYin: string
  cuoWuMa: string
  tiShi: string
  haoShi: number
  zuiHouZhuangTai: string
}): Promise<void> {
  await tuiHuiPeiE(canShu.yong_hu_id)
  debug日志.warn('视频生成', '视频生成失败', {
    yong_hu_id: canShu.yong_hu_id,
    jiao_se_id: canShu.jiao_se_id,
    xiang_qing: {
      task_id: canShu.taskId,
      cuo_wu_ma: canShu.cuoWuMa,
      yuan_yin: canShu.yuanYin.slice(0, 300),
      zui_hou_zhuang_tai: canShu.zuiHouZhuangTai,
      hao_miao: canShu.haoShi,
      lai_yuan: canShu.laiYuan,
    },
  })
  if (canShu.laiYuan !== 'wanjia') return
  await tuiSongShiBaiShiJian(canShu.yong_hu_id, canShu.jiao_se_id, canShu.tiShi, canShu.cuoWuMa)
}

async function chaXunWanRenWu(
  taskId: string,
  miYao: string,
  jiChu: string,
  chaoShiHaoMiao: number,
): Promise<{ zhuangTai: string; videoUrl: string; cuoWu?: string }> {
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), chaoShiHaoMiao)
  try {
    const xiangYing = await fetch(`${jiChu}/tasks/${encodeURIComponent(taskId)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${miYao}` },
      signal: kongZhi.signal,
    })
    const shuJu = (await xiangYing.json().catch(() => ({}))) as Record<string, unknown>
    const shuChu = (shuJu['output'] as Record<string, unknown>) || {}
    const zhuangTai = String(shuChu['task_status'] || '').toUpperCase()
    const videoUrl = typeof shuChu['video_url'] === 'string' ? shuChu['video_url'] : ''
    const cuoWu = [shuChu['code'], shuChu['message']]
      .filter((xiang) => typeof xiang === 'string' && xiang !== '')
      .join(': ')
    if (!xiangYing.ok) {
      return { zhuangTai: '', videoUrl: '', cuoWu: `HTTP ${xiangYing.status} ${cuoWu}`.trim() }
    }
    return { zhuangTai, videoUrl, cuoWu }
  } finally {
    clearTimeout(dingShi)
  }
}

async function lunXunWanRenWu(canShu: {
  taskId: string
  yong_hu_id: string
  jiao_se_id: string
  tiShiCi: string
  neiRong: string
  shiChangMiao: number
  biLi: string
  laiYuan: ShiPinShengChengLaiYuan
}): Promise<void> {
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const miYao = huoQuWanShiPinMiYao()
  const jiChu = peiZhi.wanShiPinJiChuUrl.replace(/\/$/, '')
  const kaiShi = Date.now()
  const jieZhi = kaiShi + peiZhi.wanShiPinZongChaoShiHaoMiao
  let zuiHouZhuangTai = ''
  try {
    for (;;) {
      const shengYu = jieZhi - Date.now()
      if (shengYu <= 0) break
      await shuiMian(Math.min(peiZhi.wanShiPinLunXunJianGeHaoMiao, shengYu))
      if (Date.now() > jieZhi) break
      let jieGuo: { zhuangTai: string; videoUrl: string; cuoWu?: string }
      try {
        jieGuo = await chaXunWanRenWu(
          canShu.taskId,
          miYao,
          jiChu,
          Math.min(peiZhi.qingQiuChaoShiHaoMiao, 15000),
        )
      } catch (cuoWu) {
        debug日志.warn('视频生成', '轮询百炼视频任务异常，稍后重试', {
          yong_hu_id: canShu.yong_hu_id,
          jiao_se_id: canShu.jiao_se_id,
          xiang_qing: { task_id: canShu.taskId, cuo_wu: String(cuoWu) },
        })
        continue
      }
      if (jieGuo.cuoWu) {
        debug日志.warn('视频生成', '轮询百炼视频任务返回异常信息', {
          yong_hu_id: canShu.yong_hu_id,
          jiao_se_id: canShu.jiao_se_id,
          xiang_qing: {
            task_id: canShu.taskId,
            zhuang_tai: jieGuo.zhuangTai,
            cuo_wu: jieGuo.cuoWu.slice(0, 200),
          },
        })
      }
      if (jieGuo.zhuangTai) zuiHouZhuangTai = jieGuo.zhuangTai
      if (jieGuo.zhuangTai === 'SUCCEEDED') {
        if (!jieGuo.videoUrl) {
          await shiBaiShouWei({
            taskId: canShu.taskId,
            yong_hu_id: canShu.yong_hu_id,
            jiao_se_id: canShu.jiao_se_id,
            laiYuan: canShu.laiYuan,
            yuanYin: '成功状态缺少视频地址',
            cuoWuMa: 'SHI_PIN_QUE_SHAO_DI_ZHI',
            tiShi: huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
            haoShi: Date.now() - kaiShi,
            zuiHouZhuangTai,
          })
          return
        }
        const luoKu = await xiaZaiBingLuoKu({
          yong_hu_id: canShu.yong_hu_id,
          jiao_se_id: canShu.jiao_se_id,
          tiShiCi: canShu.tiShiCi,
          neiRong: canShu.neiRong,
          shiChangMiao: canShu.shiChangMiao,
          videoUrl: jieGuo.videoUrl,
        })
        if (!luoKu.chengGong) {
          await shiBaiShouWei({
            taskId: canShu.taskId,
            yong_hu_id: canShu.yong_hu_id,
            jiao_se_id: canShu.jiao_se_id,
            laiYuan: canShu.laiYuan,
            yuanYin: luoKu.yuanYin || '视频下载或落库失败',
            cuoWuMa: luoKu.cuoWuMa || 'SHI_PIN_LUO_KU_SHI_BAI',
            tiShi: luoKu.tiShi || huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
            haoShi: Date.now() - kaiShi,
            zuiHouZhuangTai,
          })
          return
        }
        debug日志.info('视频生成', '视频生成成功并已落库推送', {
          yong_hu_id: canShu.yong_hu_id,
          jiao_se_id: canShu.jiao_se_id,
          xiang_qing: {
            task_id: canShu.taskId,
            mo_xing: peiZhi.wanShiPinMoXing,
            fen_bian_lv: peiZhi.wanShiPinFenBianLv,
            shi_chang_miao: canShu.shiChangMiao,
            bi_li: canShu.biLi,
            zi_jie: luoKu.ziJie ?? 0,
            hao_miao: Date.now() - kaiShi,
            lai_yuan: canShu.laiYuan,
          },
        })
        return
      }
      if (
        jieGuo.zhuangTai === 'FAILED' ||
        jieGuo.zhuangTai === 'CANCELED' ||
        jieGuo.zhuangTai === 'UNKNOWN'
      ) {
        await shiBaiShouWei({
          taskId: canShu.taskId,
          yong_hu_id: canShu.yong_hu_id,
          jiao_se_id: canShu.jiao_se_id,
          laiYuan: canShu.laiYuan,
          yuanYin: `任务状态${jieGuo.zhuangTai}${jieGuo.cuoWu ? `：${jieGuo.cuoWu}` : ''}`,
          cuoWuMa: 'SHI_PIN_REN_WU_SHI_BAI',
          tiShi: huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
          haoShi: Date.now() - kaiShi,
          zuiHouZhuangTai,
        })
        return
      }
    }
    await shiBaiShouWei({
      taskId: canShu.taskId,
      yong_hu_id: canShu.yong_hu_id,
      jiao_se_id: canShu.jiao_se_id,
      laiYuan: canShu.laiYuan,
      yuanYin: '轮询超时',
      cuoWuMa: 'SHI_PIN_REN_WU_CHAO_SHI',
      tiShi: huoQuFanYi('liaoTian', 'shiPinShengChengChaoShi'),
      haoShi: Date.now() - kaiShi,
      zuiHouZhuangTai,
    })
  } catch (cuoWu) {
    await shiBaiShouWei({
      taskId: canShu.taskId,
      yong_hu_id: canShu.yong_hu_id,
      jiao_se_id: canShu.jiao_se_id,
      laiYuan: canShu.laiYuan,
      yuanYin: `轮询异常：${String(cuoWu)}`,
      cuoWuMa: 'SHI_PIN_REN_WU_YI_CHANG',
      tiShi: huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
      haoShi: Date.now() - kaiShi,
      zuiHouZhuangTai,
    })
  } finally {
    await shiFangBingFa(canShu.yong_hu_id)
  }
}

async function paoGuiJiRenWu(canShu: {
  taskId: string
  yong_hu_id: string
  jiao_se_id: string
  tiShiCi: string
  neiRong: string
  shiChangMiao: number
  laiYuan: ShiPinShengChengLaiYuan
}): Promise<void> {
  const kaiShi = Date.now()
  try {
    const jieGuo = await shengChengShiPin({ tiShiCi: canShu.tiShiCi, 用户ID: canShu.yong_hu_id })
    if (!jieGuo.cheng_gong || !jieGuo.shiPinZiJie) {
      debug日志.warn('视频生成', '硅基视频生成失败', {
        yong_hu_id: canShu.yong_hu_id,
        jiao_se_id: canShu.jiao_se_id,
        xiang_qing: {
          task_id: canShu.taskId,
          yuan_yin: jieGuo.ti_shi || '未知原因',
          hao_miao: Date.now() - kaiShi,
          lai_yuan: canShu.laiYuan,
        },
      })
      if (canShu.laiYuan === 'wanjia') {
        await tuiSongShiBaiShiJian(
          canShu.yong_hu_id,
          canShu.jiao_se_id,
          jieGuo.ti_shi || huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
          'SHI_PIN_REN_WU_SHI_BAI',
        )
      }
      return
    }
    if (!shiHeFaMp4(jieGuo.shiPinZiJie)) {
      debug日志.warn('视频生成', '硅基返回内容不是合法MP4', {
        yong_hu_id: canShu.yong_hu_id,
        jiao_se_id: canShu.jiao_se_id,
        xiang_qing: { task_id: canShu.taskId, zi_jie: jieGuo.shiPinZiJie.length },
      })
      if (canShu.laiYuan === 'wanjia') {
        await tuiSongShiBaiShiJian(
          canShu.yong_hu_id,
          canShu.jiao_se_id,
          huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
          'SHI_PIN_WEN_JIAN_BU_HE_FA',
        )
      }
      return
    }
    const luoKu = await cunChuBingTuiSong({
      yong_hu_id: canShu.yong_hu_id,
      jiao_se_id: canShu.jiao_se_id,
      tiShiCi: canShu.tiShiCi,
      neiRong: canShu.neiRong,
      shiChangMiao: canShu.shiChangMiao,
      ziJie: jieGuo.shiPinZiJie,
    })
    if (!luoKu.chengGong) {
      debug日志.warn('视频生成', '硅基视频落库失败', {
        yong_hu_id: canShu.yong_hu_id,
        jiao_se_id: canShu.jiao_se_id,
        xiang_qing: { task_id: canShu.taskId, yuan_yin: luoKu.yuanYin ?? '' },
      })
      if (canShu.laiYuan === 'wanjia') {
        await tuiSongShiBaiShiJian(
          canShu.yong_hu_id,
          canShu.jiao_se_id,
          luoKu.tiShi || huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
          luoKu.cuoWuMa || 'SHI_PIN_LUO_KU_SHI_BAI',
        )
      }
      return
    }
    debug日志.info('视频生成', '硅基视频生成成功并已落库推送', {
      yong_hu_id: canShu.yong_hu_id,
      jiao_se_id: canShu.jiao_se_id,
      xiang_qing: {
        task_id: canShu.taskId,
        zi_jie: jieGuo.shiPinZiJie.length,
        hao_miao: Date.now() - kaiShi,
        lai_yuan: canShu.laiYuan,
      },
    })
  } catch (cuoWu) {
    debug日志.warn('视频生成', '硅基视频任务异常', {
      yong_hu_id: canShu.yong_hu_id,
      jiao_se_id: canShu.jiao_se_id,
      xiang_qing: { task_id: canShu.taskId, cuo_wu: String(cuoWu) },
    })
    if (canShu.laiYuan === 'wanjia') {
      await tuiSongShiBaiShiJian(
        canShu.yong_hu_id,
        canShu.jiao_se_id,
        huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
        'SHI_PIN_REN_WU_YI_CHANG',
      )
    }
  } finally {
    await shiFangBingFa(canShu.yong_hu_id)
  }
}

export async function tiJiaoShiPinShengCheng(canShu: 提交视频生成参数): Promise<提交视频生成结果> {
  const yong_hu_id = String(canShu.yong_hu_id || '')
  const jiao_se_id = String(canShu.jiao_se_id || '')
  const laiYuan: ShiPinShengChengLaiYuan = canShu.lai_yuan === 'zhu_dong' ? 'zhu_dong' : 'wanjia'
  const kaiShi = Date.now()
  const yanZheng = yanZhengCanShu(canShu)
  if (!yanZheng.heFa) {
    debug日志.warn('视频生成', '参数校验未通过', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { cuo_wu_ma: yanZheng.cuoWuMa, lai_yuan: laiYuan },
    })
    return {
      cheng_gong: false,
      cuo_wu_ma: yanZheng.cuoWuMa,
      ti_shi: yanZheng.tiShi,
      zhuang_tai_ma: yanZheng.zhuangTaiMa,
    }
  }
  const tiShiCi = yanZheng.tiShiCi as string
  const shiChangMiao = yanZheng.shiChang as number
  const biLi = yanZheng.biLi as string
  const neiRong = (canShu.nei_rong || tiShiCi).trim().slice(0, 500) || tiShiCi
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  if (!shiPinShengChengKeYong()) {
    debug日志.warn('视频生成', '视频生成服务未配置或未开启', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { fang_shi: peiZhi.shiPinShengChengFangShi, lai_yuan: laiYuan },
    })
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHI_PIN_FU_WU_BU_KE_YONG',
      ti_shi: huoQuFanYi('liaoTian', 'duoMoTaiFuWuBuKeYong'),
      zhuang_tai_ma: 503,
    }
  }
  const shenHe = await shenHeNeiRongAnQuan(tiShiCi)
  if (shenHe.wei_gui) {
    debug日志.warn('视频生成', '画面描述未通过内容安全审核，已拦截', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { lei_xing: shenHe.lei_xing ?? '', lai_yuan: laiYuan },
    })
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHI_PIN_SHENG_CHENG_SHEN_HE',
      ti_shi: huoQuFanYi('liaoTian', 'shiPinShengChengShenHe'),
      zhuang_tai_ma: 400,
    }
  }
  if (!(await zhanYongBingFa(yong_hu_id))) {
    debug日志.warn('视频生成', '同一用户已有视频任务进行中，已拒绝', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { lai_yuan: laiYuan },
    })
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHI_PIN_REN_WU_JIN_XING_ZHONG',
      ti_shi: huoQuFanYi('liaoTian', 'shiPinShengChengZhong'),
      zhuang_tai_ma: 409,
    }
  }
  if (peiZhi.shiPinShengChengFangShi === 'guiji') {
    const renWuId = `guiji-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const renWu = paoGuiJiRenWu({
      taskId: renWuId,
      yong_hu_id,
      jiao_se_id,
      tiShiCi,
      neiRong,
      shiChangMiao,
      laiYuan,
    })
      .catch((cuoWu) => {
        debug日志.error('视频生成', '硅基视频后台任务未捕获异常', {
          yong_hu_id,
          jiao_se_id,
          xiang_qing: { task_id: renWuId, cuo_wu: String(cuoWu) },
        })
      })
      .finally(() => {
        jinXingRenWu.delete(renWuId)
      })
    jinXingRenWu.set(renWuId, renWu)
    debug日志.info('视频生成', '硅基视频任务已受理', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { task_id: renWuId, shi_chang_miao: shiChangMiao, bi_li: biLi, lai_yuan: laiYuan },
    })
    return { cheng_gong: true, task_id: renWuId, zhuang_tai: 'PENDING' }
  }
  const peiE = await zhanYongPeiE(yong_hu_id)
  if (!peiE.yunXu) {
    await shiFangBingFa(yong_hu_id)
    debug日志.warn('视频生成', '今日视频生成额度已用完', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { shang_xian: peiZhi.shiPinMeiRiShangXian, lai_yuan: laiYuan },
    })
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHI_PIN_PEI_E_YONG_JIN',
      ti_shi: huoQuFanYi('liaoTian', 'shiPinPeiEYongJin'),
      zhuang_tai_ma: 429,
    }
  }
  const miYao = huoQuWanShiPinMiYao()
  const jiChu = peiZhi.wanShiPinJiChuUrl.replace(/\/$/, '')
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), Math.max(peiZhi.qingQiuChaoShiHaoMiao, 15000))
  let taskId = ''
  try {
    const xiangYing = await fetch(`${jiChu}/services/aigc/video-generation/video-synthesis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${miYao}`,
        'X-DashScope-Async': 'enable',
      },
      body: JSON.stringify({
        model: peiZhi.wanShiPinMoXing,
        input: { prompt: tiShiCi },
        parameters: {
          resolution: peiZhi.wanShiPinFenBianLv,
          duration: shiChangMiao,
          ratio: biLi,
        },
      }),
      signal: kongZhi.signal,
    })
    const shuJu = (await xiangYing.json().catch(() => ({}))) as Record<string, unknown>
    const shuChu = (shuJu['output'] as Record<string, unknown>) || {}
    taskId = typeof shuChu['task_id'] === 'string' ? shuChu['task_id'] : ''
    if (!xiangYing.ok || !taskId) {
      await tuiHuiPeiE(yong_hu_id)
      await shiFangBingFa(yong_hu_id)
      debug日志.warn('视频生成', '百炼创建视频任务失败', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: {
          zhuang_tai_ma: xiangYing.status,
          cuo_wu_ma: typeof shuJu['code'] === 'string' ? shuJu['code'] : '',
          cuo_wu_xin_xi: String(shuJu['message'] ?? '').slice(0, 200),
          hao_miao: Date.now() - kaiShi,
          lai_yuan: laiYuan,
        },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'SHI_PIN_REN_WU_CHUANG_JIAN_SHI_BAI',
        ti_shi: huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
        zhuang_tai_ma: 502,
      }
    }
  } catch (cuoWu) {
    await tuiHuiPeiE(yong_hu_id)
    await shiFangBingFa(yong_hu_id)
    debug日志.warn('视频生成', '百炼创建视频任务异常', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { cuo_wu: String(cuoWu), hao_miao: Date.now() - kaiShi, lai_yuan: laiYuan },
    })
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHI_PIN_REN_WU_CHUANG_JIAN_SHI_BAI',
      ti_shi: huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
      zhuang_tai_ma: 502,
    }
  } finally {
    clearTimeout(dingShi)
  }
  debug日志.info('视频生成', '百炼视频任务已受理', {
    yong_hu_id,
    jiao_se_id,
    xiang_qing: {
      task_id: taskId,
      mo_xing: peiZhi.wanShiPinMoXing,
      fen_bian_lv: peiZhi.wanShiPinFenBianLv,
      shi_chang_miao: shiChangMiao,
      bi_li: biLi,
      hao_miao: Date.now() - kaiShi,
      lai_yuan: laiYuan,
    },
  })
  const renWu = lunXunWanRenWu({
    taskId,
    yong_hu_id,
    jiao_se_id,
    tiShiCi,
    neiRong,
    shiChangMiao,
    biLi,
    laiYuan,
  })
    .catch((cuoWu) => {
      debug日志.error('视频生成', '百炼视频后台任务未捕获异常', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { task_id: taskId, cuo_wu: String(cuoWu) },
      })
    })
    .finally(() => {
      jinXingRenWu.delete(taskId)
    })
  jinXingRenWu.set(taskId, renWu)
  return { cheng_gong: true, task_id: taskId, zhuang_tai: 'PENDING' }
}

export async function dengDaiShiPinRenWu(taskId?: string): Promise<void> {
  if (taskId) {
    await jinXingRenWu.get(taskId)
    return
  }
  await Promise.allSettled([...jinXingRenWu.values()])
}

export function 重置视频生成状态(): void {
  neiCunPeiE.clear()
  neiCunBingFa.clear()
  jinXingRenWu.clear()
}
