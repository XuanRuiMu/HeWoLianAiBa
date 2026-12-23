import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { Transform } from 'stream'
import { pipeline } from 'stream/promises'
import type { Readable } from 'stream'
import type { PoolClient } from 'pg'
import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'
import { redis } from '../redis'
import { 用户缓存键前缀 as 键前缀 } from '../config/用户缓存键'
import { peiZhi } from '../config'
import type { FanYiJian } from '../config/translations'
import {
  MeiTiPeiZhi,
  huoQuWenJianDaXiaoShangXianZiJie,
  shiHeFaLeiBie,
  shiYunXuMIME,
} from '../config/媒体配置'
import { shenHeTuPianAnQuan } from './TuPianAnQuanShenHe'
import { 删除媒体文件, 媒体文件路径 } from '../utils/媒体文件'
import { yanZhengUUID } from '../utils/验证'
import { 读取图片尺寸 } from '../utils/图片尺寸'

export interface MeiTiBaoCunJieGuo {
  mediaId: string
  sha256: string
  mime: string
  daXiao: number
  leiBie: string
  yuanShiWenJianMing: string
  kuan: number | null
  gao: number | null
}

const PNG结尾 = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])
const JPEG结尾 = [0xff, 0xd9]
const GIF结尾 = 0x3b

async function 读取文件尾部(luJing: string, ziJieShu: number): Promise<Buffer> {
  const chang = Math.min(65536, Math.max(0, ziJieShu))
  if (chang <= 0) return Buffer.alloc(0)
  const juBing = await fs.promises.open(luJing, 'r')
  try {
    const huanChong = Buffer.alloc(chang)
    const { bytesRead } = await juBing.read(huanChong, 0, chang, Math.max(0, ziJieShu - chang))
    return huanChong.subarray(0, bytesRead)
  } finally {
    await juBing.close().catch(() => undefined)
  }
}

export async function 图片容器完整(
  mime: string,
  luJing: string,
  ziJieShu: number,
  touBu: Buffer,
): Promise<boolean> {
  const weiBa = await 读取文件尾部(luJing, ziJieShu)
  if (weiBa.length === 0) return false
  if (mime === 'image/png') {
    return ziJieShu >= PNG结尾.length && weiBa.subarray(-PNG结尾.length).equals(PNG结尾)
  }
  if (mime === 'image/jpeg') {
    for (let weiZhi = weiBa.length - 2; weiZhi >= 0; weiZhi--) {
      if (weiBa[weiZhi] === JPEG结尾[0] && weiBa[weiZhi + 1] === JPEG结尾[1]) return true
    }
    return false
  }
  if (mime === 'image/gif') {
    let weiZhi = weiBa.length - 1
    while (weiZhi >= 0 && weiBa[weiZhi] === 0) weiZhi--
    return weiZhi >= 0 && weiBa[weiZhi] === GIF结尾
  }
  if (mime === 'image/webp') {
    if (ziJieShu < 12 || touBu.length < 8) return false
    return touBu.readUInt32LE(4) + 8 <= ziJieShu
  }
  return true
}

export class MeiTiCunChuCuoWu extends Error {
  readonly fanYiJian: FanYiJian<'liaoTian'>

  constructor(fanYiJian: FanYiJian<'liaoTian'>) {
    super(fanYiJian)
    this.name = 'MeiTiCunChuCuoWu'
    this.fanYiJian = fanYiJian
  }
}

const Sha256GeShi = /^[0-9a-f]{64}$/
const UuidGeShi = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const YunXuQianMingSuanFa = new Set(['sha256'])
let meiTiQianMingMiYaoHuanCun: string | null = null

function yanZhengMiYaoShang(miYao: string): void {
  if (!miYao || miYao.trim().length < 32) {
    throw new Error('媒体签名密钥熵不足：长度至少32字节')
  }
}

export function huoQuMeiTiQianMingMiYao(): string {
  if (meiTiQianMingMiYaoHuanCun) return meiTiQianMingMiYaoHuanCun

  const xianShiPeiZhi = peiZhi.meiTiQianMingMiYao
  if (xianShiPeiZhi && xianShiPeiZhi.trim() !== '') {
    yanZhengMiYaoShang(xianShiPeiZhi.trim())
    meiTiQianMingMiYaoHuanCun = xianShiPeiZhi
    return meiTiQianMingMiYaoHuanCun
  }

  yanZhengMiYaoShang(peiZhi.jwtMiYao)
  const paiShengZhi = crypto.hkdfSync(
    'sha256',
    peiZhi.jwtMiYao,
    'mei-ti-qian-ming-mi-yao-v1',
    'hewolianba-media-signing',
    32,
  )
  meiTiQianMingMiYaoHuanCun = Buffer.from(paiShengZhi).toString('hex')
  return meiTiQianMingMiYaoHuanCun
}

void YunXuQianMingSuanFa

async function queBaoMuLu(cunZai: string): Promise<void> {
  await fs.promises.mkdir(cunZai, { recursive: true })
}

function huoQuLinShiMuLu(): string {
  return path.join(MeiTiPeiZhi.cunChuGenMuLu, 'tmp')
}

async function qingChuWenJian(luJing: string): Promise<void> {
  try {
    await fs.promises.unlink(luJing)
  } catch {
  }
}

async function zhiXingBingDuSaoMiao(linShiLuJing: string): Promise<void> {
  const qiYong = peiZhi.bingDuSaoMiaoShengChanMoRen
  const saoMiao = { ...peiZhi.bingDuSaoMiao, qiYong }
  if (!saoMiao.qiYong || saoMiao.fuWuUrl.trim() === '') return
  const kongZhi = new AbortController()
  const dingShi = setTimeout(() => kongZhi.abort(), saoMiao.chaoShiHaoMiao)
  try {
    const wenJianLiu = fs.createReadStream(linShiLuJing)
    const biaoDan = new FormData()
    biaoDan.append('file', new Blob([new Uint8Array(await streamToBuffer(wenJianLiu))]))
    const xiangYing = await fetch(`${saoMiao.fuWuUrl.replace(/\/$/, '')}/scan`, {
      method: 'POST',
      body: biaoDan,
      signal: kongZhi.signal,
    })
    if (!xiangYing.ok) throw new MeiTiCunChuCuoWu('bingDuSaoMiaoShiBai')
    const jieGuo = (await xiangYing.json()) as Record<string, unknown>
    if (jieGuo['infected'] === true || jieGuo['gan_ran'] === true) {
      throw new MeiTiCunChuCuoWu('bingDuSaoMiaoShiBai')
    }
  } catch (cuoWu) {
    if (cuoWu instanceof MeiTiCunChuCuoWu) throw cuoWu
    throw new MeiTiCunChuCuoWu('bingDuSaoMiaoShiBai')
  } finally {
    clearTimeout(dingShi)
  }
}

async function streamToBuffer(liu: fs.ReadStream): Promise<Buffer> {
  const kuaiLieBiao: Buffer[] = []
  for await (const kuai of liu) kuaiLieBiao.push(Buffer.from(kuai))
  return Buffer.concat(kuaiLieBiao)
}

export async function liuShiBaoCunMeiTi(
  keDuLiu: Readable,
  yuanShiWenJianMing: string,
  mime: string,
  leiBie: string,
  用户ID: string,
  shiChangHaoMiao?: number | null,
): Promise<MeiTiBaoCunJieGuo> {
  if (!shiHeFaLeiBie(leiBie)) {
    throw new MeiTiCunChuCuoWu('meiTiLeiXingFeiFa')
  }
  const qingLiMIME = String(mime || '').split(';')[0].trim().toLowerCase()
  if (!qingLiMIME || !shiYunXuMIME(leiBie, qingLiMIME)) {
    throw new MeiTiCunChuCuoWu('meiTiMIMEBuZhiChi')
  }

  const daXiaoShangXian =
    leiBie === 'wenjian'
      ? huoQuWenJianDaXiaoShangXianZiJie(yuanShiWenJianMing, qingLiMIME)
      : MeiTiPeiZhi.daXiaoShangXianZiJie[leiBie as keyof typeof MeiTiPeiZhi.daXiaoShangXianZiJie]
  const linShiMuLu = huoQuLinShiMuLu()
  await queBaoMuLu(MeiTiPeiZhi.cunChuGenMuLu)
  await queBaoMuLu(linShiMuLu)
  const linShiLuJing = path.join(linShiMuLu, `${crypto.randomUUID()}.tmp`)

  const shiTuPiangLei = qingLiMIME.startsWith('image/')
  let touBuHuanChong: Buffer | null = null

  let ziJieShu = 0
  let yiChaoXian = false
  const haXi = crypto.createHash('sha256')
  const jiSuanLiu = new Transform({
    transform(kuai: Buffer, _bianMa: BufferEncoding, huiDiao: (cuoWu: Error | null, shuJu?: Buffer) => void) {
      if (yiChaoXian) {
        huiDiao(null)
        return
      }
      ziJieShu += kuai.length
      if (ziJieShu > daXiaoShangXian) {
        yiChaoXian = true
        huiDiao(null)
        return
      }
      if (shiTuPiangLei && touBuHuanChong === null) {
        touBuHuanChong = Buffer.from(kuai.subarray(0, 64))
      } else if (shiTuPiangLei && touBuHuanChong !== null && touBuHuanChong.length < 64) {
        touBuHuanChong = Buffer.concat([touBuHuanChong, kuai.subarray(0, 64 - touBuHuanChong.length)])
      }
      haXi.update(kuai)
      huiDiao(null, kuai)
    },
  })

  try {
    await pipeline(keDuLiu, jiSuanLiu, fs.createWriteStream(linShiLuJing))
  } catch (cuoWu) {
    await qingChuWenJian(linShiLuJing)
    throw cuoWu
  }

  if (yiChaoXian) {
    await qingChuWenJian(linShiLuJing)
    throw new MeiTiCunChuCuoWu('meiTiGuoDa')
  }

  if (shiTuPiangLei) {
    const touBu = touBuHuanChong || Buffer.alloc(0)
    let moShuPiPei = false
    if (qingLiMIME === 'image/png') {
      moShuPiPei =
        touBu.length >= 8 &&
        touBu[0] === 0x89 && touBu[1] === 0x50 && touBu[2] === 0x4e && touBu[3] === 0x47
      if (moShuPiPei && touBu.length >= 24) {
        const kuan = touBu.readUInt32BE(16)
        const gao = touBu.readUInt32BE(20)
        if (kuan > 10000 || gao > 10000) {
          await qingChuWenJian(linShiLuJing)
          throw new MeiTiCunChuCuoWu('meiTiMIMEBuZhiChi')
        }
      }
    } else if (qingLiMIME === 'image/jpeg') {
      moShuPiPei = touBu.length >= 3 && touBu[0] === 0xff && touBu[1] === 0xd8 && touBu[2] === 0xff
    } else if (qingLiMIME === 'image/gif') {
      moShuPiPei = touBu.length >= 6 && touBu.subarray(0, 6).toString('ascii').startsWith('GIF8')
    } else if (qingLiMIME === 'image/webp') {
      moShuPiPei =
        touBu.length >= 12 &&
        touBu.subarray(0, 4).toString('ascii') === 'RIFF' &&
        touBu.subarray(8, 12).toString('ascii') === 'WEBP'
    }
    if (!moShuPiPei) {
      await qingChuWenJian(linShiLuJing)
      throw new MeiTiCunChuCuoWu('meiTiNeiRongYuMIMEBuFu')
    }
    if (!(await 图片容器完整(qingLiMIME, linShiLuJing, ziJieShu, touBu))) {
      await qingChuWenJian(linShiLuJing)
      throw new MeiTiCunChuCuoWu('meiTiNeiRongBuWanZheng')
    }
  }

  try {
    await zhiXingBingDuSaoMiao(linShiLuJing)
  } catch (cuoWu) {
    await qingChuWenJian(linShiLuJing)
    throw cuoWu
  }

const sha256 = haXi.digest('hex').toLowerCase()

  const shiTuPianLeiBie = leiBie === 'tupian' || leiBie === 'biaoqingshu'
  const tuPianChiCun = qingLiMIME.startsWith('image/') ? await 读取图片尺寸(linShiLuJing) : null
  if (shiTuPianLeiBie) {
    const shenHeJieGuo = await shenHeTuPianAnQuan(linShiLuJing)
    if (shenHeJieGuo.wei_gui) {
      await qingChuWenJian(linShiLuJing)
      throw new MeiTiCunChuCuoWu(shenHeJieGuo.lei_xing as FanYiJian<'liaoTian'>)
    }
  }

  const muBiaoMuLu = path.join(MeiTiPeiZhi.cunChuGenMuLu, sha256.slice(0, 2))
  const muBiaoLuJing = path.join(muBiaoMuLu, sha256)
  await queBaoMuLu(muBiaoMuLu)

  let muBiaoYiCunZai = false
  try {
    await fs.promises.access(muBiaoLuJing)
    muBiaoYiCunZai = true
  } catch {
    muBiaoYiCunZai = false
  }

  if (muBiaoYiCunZai) {
    await qingChuWenJian(linShiLuJing)
  } else {
    try {
      await fs.promises.rename(linShiLuJing, muBiaoLuJing)
    } catch {
      let jingZhengDuiShouYiLuoWei = false
      try {
        await fs.promises.access(muBiaoLuJing)
        jingZhengDuiShouYiLuoWei = true
      } catch {
        jingZhengDuiShouYiLuoWei = false
      }
      if (jingZhengDuiShouYiLuoWei) {
        await qingChuWenJian(linShiLuJing)
      } else {
        try {
          await fs.promises.rename(linShiLuJing, muBiaoLuJing)
        } catch (chongShiCuoWu) {
          await qingChuWenJian(linShiLuJing)
          throw chongShiCuoWu
        }
      }
    }
  }

  const chaRuJieGuo = await 数据库.query(
    `INSERT INTO "媒体文件" ("SHA256", "原始文件名", "MIME", "大小字节", "类别", "上传者ID", "时长毫秒", "宽", "高")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING "ID"`,
    [
      sha256,
      yuanShiWenJianMing,
      qingLiMIME,
      ziJieShu,
      leiBie,
      用户ID,
      shiChangHaoMiao ?? null,
      tuPianChiCun?.宽 ?? null,
      tuPianChiCun?.高 ?? null,
    ],
  )

  const meiTiId = String(chaRuJieGuo.rows[0].ID)

  return {
    mediaId: meiTiId,
    sha256,
    mime: qingLiMIME,
    daXiao: ziJieShu,
    leiBie,
    yuanShiWenJianMing,
    kuan: tuPianChiCun?.宽 ?? null,
    gao: tuPianChiCun?.高 ?? null,
  }
}

export function shengChengQianMingURL(sha256: string, 用户ID: string, youXiaoMiao?: number): string {
  const youXiaoQi = youXiaoMiao ?? MeiTiPeiZhi.qianMingYouXiaoMiaoRenZheng
  const guoQiMiao = Math.floor(Date.now() / 1000) + youXiaoQi
  const qianFaHaoMiao = Date.now()
  const qianMing = crypto
    .createHmac('sha256', huoQuMeiTiQianMingMiYao())
    .update(`${sha256}:${guoQiMiao}:${用户ID}:${qianFaHaoMiao}`)
    .digest('hex')
  return `/api/媒体/${sha256}?e=${guoQiMiao}&u=${用户ID}&t=${qianFaHaoMiao}&s=${qianMing}`
}

export function shengChengMeiTiYinYong(sha256: string): string {
  return `/api/媒体/${sha256.toLowerCase()}`
}

const MeiTiYinYongGeShi = /^\/api\/媒体\/([0-9a-f]{64})(\?.*)?$/i

export function tiQuMeiTiSha(cunChuZhi: unknown): string | null {
  if (typeof cunChuZhi !== 'string') return null
  const piPei = MeiTiYinYongGeShi.exec(cunChuZhi.trim())
  if (!piPei) return null
  return piPei[1].toLowerCase()
}

export function zhongXinQianMingMeiTiURL(
  cunChuZhi: string | null | undefined,
  用户ID: string,
  youXiaoMiao?: number,
): string | null {
  if (!cunChuZhi) return null
  const sha256 = tiQuMeiTiSha(cunChuZhi)
  if (!sha256) return cunChuZhi
  return shengChengQianMingURL(sha256, 用户ID, youXiaoMiao ?? MeiTiPeiZhi.zhanShiYouXiaoMiao)
}

export function qianMingTouXiangChuCan(cun: unknown, 用户ID: string): string | null {
  const wenBen = cun ? String(cun) : ''
  if (!wenBen) return null
  try {
    return zhongXinQianMingMeiTiURL(wenBen, 用户ID) || wenBen
  } catch (cuoWu) {
    debug日志.warn('媒体签名', '头像中心签名失败，回退原引用', {
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
    return wenBen
  }
}

function huoQuMeiTiCheXiaoJian(用户ID: string): string {
  return `${键前缀.媒体签名吊销}${用户ID}`
}

export async function cheXiaoYongHuMeiTiQianMing(用户ID: string): Promise<void> {
  await redis.set(huoQuMeiTiCheXiaoJian(用户ID), String(Date.now()), 'EX', 30 * 24 * 60 * 60)
}

const MeiTiKeDuYuJu = `
SELECT 1
  FROM "媒体文件" mf
 WHERE mf."SHA256" = $1
   AND (
        mf."上传者ID" = $2
     OR EXISTS (
          SELECT 1
            FROM "好友消息" hm
            JOIN "好友申请" ha
              ON ha."状态" = 'accepted'
             AND ((ha."申请者ID" = hm."发送者ID" AND ha."接收者ID" = hm."接收者ID")
               OR (ha."申请者ID" = hm."接收者ID" AND ha."接收者ID" = hm."发送者ID"))
           WHERE hm."媒体ID" = mf."ID"
             AND hm."撤回" = FALSE
             AND $2 IN (hm."发送者ID", hm."接收者ID")
        )
     OR EXISTS (
          SELECT 1
            FROM "群消息" gm
            JOIN "群成员" cm
              ON cm."群ID" = gm."群ID"
             AND cm."用户ID" = $2
             AND cm."成员类型" = '用户'
             AND cm."状态" = '在群'
           WHERE gm."媒体ID" = mf."ID"
             AND gm."撤回" = FALSE
        )
     OR EXISTS (
          SELECT 1
            FROM "群" q
            JOIN "群成员" cm
              ON cm."群ID" = q."ID"
             AND cm."用户ID" = $2
             AND cm."成员类型" = '用户'
             AND cm."状态" = '在群'
           WHERE q."头像" = '/api/媒体/' || mf."SHA256"
        )
     OR EXISTS (
          SELECT 1
            FROM "用户" yh
           WHERE yh."头像" = '/api/媒体/' || mf."SHA256"
        )
   )
 LIMIT 1`

async function yanZhengMeiTiKeDu(meiTiSha: string, 用户ID: string): Promise<boolean> {
  const jieGuo = await 数据库.query(MeiTiKeDuYuJu, [meiTiSha, 用户ID])
  return jieGuo.rows.length > 0
}

export async function yanZhengQianMing(
  sha256: unknown,
  e: unknown,
  u: unknown,
  s: unknown,
  t: unknown,
): Promise<boolean> {
  if (typeof sha256 !== 'string' || !Sha256GeShi.test(sha256)) return false
  if (typeof e !== 'string' || e === '' || typeof s !== 'string' || s === '') return false
  if (!/^\d{1,12}$/.test(e)) return false
  const guoQiMiao = parseInt(e, 10)
  if (guoQiMiao * 1000 <= Date.now()) return false
  if (typeof u !== 'string' || u === '' || typeof t !== 'string' || t === '') return false
  if (!UuidGeShi.test(u) || !/^\d{1,15}$/.test(t)) return false
  const yuQiQianMing = crypto
    .createHmac('sha256', huoQuMeiTiQianMingMiYao())
    .update(`${sha256}:${e}:${u}:${t}`)
    .digest('hex')
  const a = Buffer.from(yuQiQianMing, 'utf8')
  const b = Buffer.from(s, 'utf8')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false
  try {
    const cheXiaoShiJian = await redis.get(huoQuMeiTiCheXiaoJian(u))
    if (cheXiaoShiJian !== null && Number(t) <= Number(cheXiaoShiJian)) return false
    return await yanZhengMeiTiKeDu(sha256.toLowerCase(), u)
  } catch {
    return false
  }
}

export function huoQuBenDiLuJing(sha256: string): string | null {
  return 媒体文件路径(sha256)
}

export async function shanChuMeiTiWenJian(sha256: string): Promise<void> {
  await 删除媒体文件(sha256)
}

interface MeiTiHuiShouJieGuo {
  shan_chu_hang_shu: number
  dai_qing_wen_jian: string[]
}

export async function huiShouWuYinYongMeiTi(
  keHuDuan: Pick<PoolClient, 'query'>,
  meiTiIds: readonly string[],
): Promise<MeiTiHuiShouJieGuo> {
  const youXiao = [...new Set(meiTiIds.filter((zhi) => yanZhengUUID(zhi)))]
  if (youXiao.length === 0) return { shan_chu_hang_shu: 0, dai_qing_wen_jian: [] }
  const yinYong = await keHuDuan.query<{ ID: string }>(
    `SELECT DISTINCT "媒体ID"::text AS "ID" FROM "消息" WHERE "媒体ID" = ANY($1::uuid[])
     UNION
     SELECT DISTINCT "媒体ID"::text AS "ID" FROM "好友消息" WHERE "媒体ID" = ANY($1::uuid[])
     UNION
     SELECT DISTINCT "媒体ID"::text AS "ID" FROM "用户表情" WHERE "媒体ID" = ANY($1::uuid[])
     UNION
     SELECT DISTINCT "媒体ID"::text AS "ID" FROM "群消息" WHERE "媒体ID" = ANY($1::uuid[])
     UNION
     SELECT DISTINCT mf2."ID"::text AS "ID"
       FROM "媒体文件" mf2
       JOIN "群" q ON q."头像" = '/api/媒体/' || mf2."SHA256"
      WHERE mf2."ID" = ANY($1::uuid[])
     UNION
     SELECT DISTINCT kuai->>'mei_ti_id' AS "ID"
       FROM "消息" m
       CROSS JOIN LATERAL jsonb_array_elements(
         CASE WHEN jsonb_typeof(m."内容块") = 'array' THEN m."内容块" ELSE '[]'::jsonb END
       ) kuai
      WHERE kuai->>'mei_ti_id' = ANY($1::text[])
     UNION
     SELECT DISTINCT kuai->>'mei_ti_id' AS "ID"
       FROM "好友消息" hm
       CROSS JOIN LATERAL jsonb_array_elements(
         CASE WHEN jsonb_typeof(hm."内容块") = 'array' THEN hm."内容块" ELSE '[]'::jsonb END
       ) kuai
      WHERE kuai->>'mei_ti_id' = ANY($1::text[])
     UNION
     SELECT DISTINCT kuai->>'mei_ti_id' AS "ID"
       FROM "群消息" gm
       CROSS JOIN LATERAL jsonb_array_elements(
         CASE WHEN jsonb_typeof(gm."内容块") = 'array' THEN gm."内容块" ELSE '[]'::jsonb END
       ) kuai
      WHERE kuai->>'mei_ti_id' = ANY($1::text[])`,
    [youXiao],
  )
  const zhengZaiYinYong = [...new Set(yinYong.rows.map((hang) => String(hang.ID)))]
  if (zhengZaiYinYong.length >= youXiao.length) return { shan_chu_hang_shu: 0, dai_qing_wen_jian: [] }
  const jieGuo = await keHuDuan.query<{ SHA256: string }>(
    `DELETE FROM "媒体文件"
     WHERE "ID" = ANY($1::uuid[]) AND NOT ("ID" = ANY($2::uuid[]))
     RETURNING "SHA256"`,
    [youXiao, zhengZaiYinYong],
  )
  const daiQing = [...new Set(jieGuo.rows.map((hang) => String(hang.SHA256)))]
  return { shan_chu_hang_shu: Number(jieGuo.rowCount ?? jieGuo.rows.length), dai_qing_wen_jian: daiQing }
}

export async function qingLiWuYinYongMeiTiWenJian(shas: readonly string[]): Promise<number> {
  let shanChuShu = 0
  for (const sha of new Set(shas)) {
    const yinYong = await 数据库.query('SELECT 1 FROM "媒体文件" WHERE "SHA256" = $1 LIMIT 1', [sha])
    if ((yinYong.rowCount ?? 0) > 0) continue
    await 删除媒体文件(sha)
    shanChuShu += 1
  }
  return shanChuShu
}
