import fs from 'fs'
import { Readable } from 'stream'
import { debug日志 } from '../utils/debug日志'
import { huoQuFanYi } from '../config/translations'
import { huoQuDuoMoTaiPeiZhi } from '../config/多模态配置'
import { ShenHeFuWuBuKeYongJian } from '../config/媒体配置'
import { 数据库 } from '../数据库'
import { yanZhengUUID } from '../utils/验证'
import { 解析图片尺寸 } from '../utils/图片尺寸'
import { 取角色所有者, 保存角色媒体消息, type 消息信息 } from './消息'
import { huoQuBenDiLuJing, liuShiBaoCunMeiTi, MeiTiCunChuCuoWu } from './媒体存储'
import { panDingMeiTiShenHeChuCan } from './媒体审核出参'
import { shenHeNeiRongAnQuan } from './安全审核'
import {
  diaoYongShengTuJieKou,
  huiTuiShengTuPeiE,
  jianChaShengTuPeiE,
  type ShengTuCanKaoTu,
} from './图像生成'
import { huoQuIo } from '../socket/io'
import { 发出角色事件 } from '../socket/事件出口'
import { 转对外消息列表 } from './消息出参收口'

export interface 生成玩家图片参数 {
  yong_hu_id: string
  jiao_se_id: string
  ti_shi_ci: unknown
  can_kao_mei_ti_id?: unknown
}

export interface 生成玩家图片结果 {
  cheng_gong: boolean
  xiao_xi?: 消息信息
  cuo_wu_ma?: string
  ti_shi?: string
  zhuang_tai_ma?: number
}

const CanKaoTuMimeBaiMingDan = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const CanKaoTuLeiBieBaiMingDan = new Set(['tupian', 'biaoqingshu'])
const Sha256GeShi = /^[0-9a-f]{64}$/i

let 全局占用Shu = 0
const 等待队列: Array<() => void> = []
const 用户占用 = new Set<string>()

async function 申请全局并发(): Promise<void> {
  if (全局占用Shu < huoQuDuoMoTaiPeiZhi().shengTuQuanJuBingFa) {
    全局占用Shu += 1
    return
  }
  await new Promise<void>((jieJue) => 等待队列.push(jieJue))
  全局占用Shu += 1
}

function 释放全局并发(): void {
  全局占用Shu = Math.max(0, 全局占用Shu - 1)
  const xiaYiGe = 等待队列.shift()
  if (xiaYiGe) xiaYiGe()
}

export function 当前生图并发(): { quanJu: number; dengDai: number; yongHuShu: number } {
  return { quanJu: 全局占用Shu, dengDai: 等待队列.length, yongHuShu: 用户占用.size }
}

export function 重置生图并发(): void {
  全局占用Shu = 0
  等待队列.length = 0
  用户占用.clear()
}

function 带超时<T>(renWu: Promise<T>, haoMiao: number, cuoWuWenBen: string): Promise<T> {
  return new Promise<T>((jieJue, juJue) => {
    const dingShi = setTimeout(() => juJue(new Error(cuoWuWenBen)), haoMiao)
    renWu.then(
      (jieGuo) => {
        clearTimeout(dingShi)
        jieJue(jieGuo)
      },
      (cuoWu) => {
        clearTimeout(dingShi)
        juJue(cuoWu)
      },
    )
  })
}

function 清理描述(yuan: unknown): string {
  if (typeof yuan !== 'string') return ''
  return yuan
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

interface 参考图读取结果 {
  cheng_gong: boolean
  tu?: ShengTuCanKaoTu
  cuo_wu_ma?: string
  ti_shi?: string
  zhuang_tai_ma?: number
}

async function 读取参考图(
  yong_hu_id: string,
  mei_ti_id: string,
  zuiDaZiJie: number,
): Promise<参考图读取结果> {
  if (!yanZhengUUID(mei_ti_id)) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_WU_XIAO',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuWuXiao'),
      zhuang_tai_ma: 400,
    }
  }
  const chaXun = await 数据库.query(
    `SELECT "SHA256", "MIME", "类别", "宽", "高", "大小字节", "上传者ID"
       FROM "媒体文件" WHERE "ID" = $1 LIMIT 1`,
    [mei_ti_id],
  )
  const hang = chaXun.rows[0] as Record<string, unknown> | undefined
  if (!hang) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_BU_CUN_ZAI',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuBuCunZai'),
      zhuang_tai_ma: 404,
    }
  }
  if (String(hang['上传者ID'] ?? '') !== yong_hu_id) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_WU_QUAN_XIAN',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuWuQuanXian'),
      zhuang_tai_ma: 403,
    }
  }
  const leiBie = String(hang['类别'] ?? '')
  const mime = String(hang['MIME'] ?? '').trim().toLowerCase()
  if (!CanKaoTuLeiBieBaiMingDan.has(leiBie) || !CanKaoTuMimeBaiMingDan.has(mime)) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_BU_ZHI_CHI',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuBuZhiChi'),
      zhuang_tai_ma: 400,
    }
  }
  const daXiao = Number(hang['大小字节'] ?? 0)
  if (daXiao > zuiDaZiJie) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_GUO_DA',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuGuoDa'),
      zhuang_tai_ma: 413,
    }
  }
  const sha256 = String(hang['SHA256'] ?? '').toLowerCase()
  if (!Sha256GeShi.test(sha256)) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_BU_CUN_ZAI',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuBuCunZai'),
      zhuang_tai_ma: 404,
    }
  }
  const luJing = huoQuBenDiLuJing(sha256)
  if (!luJing) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_BU_CUN_ZAI',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuBuCunZai'),
      zhuang_tai_ma: 404,
    }
  }
  let ziJie: Buffer
  try {
    ziJie = await fs.promises.readFile(luJing)
  } catch {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_BU_CUN_ZAI',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuBuCunZai'),
      zhuang_tai_ma: 404,
    }
  }
  if (ziJie.length === 0) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_WU_XIAO',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuWuXiao'),
      zhuang_tai_ma: 400,
    }
  }
  if (ziJie.length > zuiDaZiJie) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'CAN_KAO_TU_GUO_DA',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuGuoDa'),
      zhuang_tai_ma: 413,
    }
  }
  const chiCun = 解析图片尺寸(ziJie)
  const kuan = Number(hang['宽'] ?? 0) || chiCun?.宽 || null
  const gao = Number(hang['高'] ?? 0) || chiCun?.高 || null
  return { cheng_gong: true, tu: { ziJie, mime, kuan, gao } }
}

async function 推送角色消息(xiaoXi: 消息信息, jiao_se_id: string, yong_hu_id: string): Promise<void> {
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
    debug日志.warn('玩家生图', '图片消息实时推送失败，已落库可刷新获取', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
  }
}

export async function 生成玩家图片消息(canShu: 生成玩家图片参数): Promise<生成玩家图片结果> {
  const yong_hu_id = String(canShu.yong_hu_id || '')
  const jiao_se_id = String(canShu.jiao_se_id || '')
  const peiZhi = huoQuDuoMoTaiPeiZhi()
  const 描述 = 清理描述(canShu.ti_shi_ci)
  if (描述 === '') {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'TI_SHI_CI_WEI_KONG',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuMiaoShuWeiKong'),
      zhuang_tai_ma: 400,
    }
  }
  if (描述.length > peiZhi.shengTuTiShiCiZuiDaZiFu) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'TI_SHI_CI_GUO_CHANG',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuMiaoShuGuoChang'),
      zhuang_tai_ma: 400,
    }
  }

  const suoYouZhe = await 取角色所有者(jiao_se_id)
  if (!suoYouZhe) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'JIAO_SE_BU_CUN_ZAI',
      ti_shi: huoQuFanYi('liaoTian', 'jiaoSeBuCunZai'),
      zhuang_tai_ma: 404,
    }
  }
  if (suoYouZhe.yong_hu_id !== yong_hu_id) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'WU_QUAN_XIAN',
      ti_shi: huoQuFanYi('liaoTian', 'wuQuanXian'),
      zhuang_tai_ma: 403,
    }
  }

  if (用户占用.has(yong_hu_id)) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHENG_TU_SHENG_CHENG_ZHONG',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuShengChengZhong'),
      zhuang_tai_ma: 409,
    }
  }

  用户占用.add(yong_hu_id)
  let 已扣额度 = false
  try {
    const 审核 = await shenHeNeiRongAnQuan(描述)
    if (审核.wei_gui) {
      const fuWuBuKeYong = 审核.lei_xing === ShenHeFuWuBuKeYongJian
      debug日志.warn('玩家生图', '图片描述未通过安全审核，已拦截', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { lei_xing: 审核.lei_xing ?? '', fu_wu_bu_ke_yong: fuWuBuKeYong, ti_shi_ci_chang: 描述.length },
      })
      return fuWuBuKeYong
        ? {
            cheng_gong: false,
            cuo_wu_ma: 'SHEN_HE_FU_WU_BU_KE_YONG',
            ti_shi: huoQuFanYi('anQuan', 'shenHeFuWuBuKeYong'),
            zhuang_tai_ma: 503,
          }
        : {
            cheng_gong: false,
            cuo_wu_ma: 'NEI_RONG_WEI_GUI',
            ti_shi: huoQuFanYi('liaoTian', 'shengTuShenHeBuTongGuo'),
            zhuang_tai_ma: 400,
          }
    }

    let canKaoTu: ShengTuCanKaoTu | undefined
    const yuanCanKao = canShu.can_kao_mei_ti_id
    if (yuanCanKao !== undefined && yuanCanKao !== null && yuanCanKao !== '') {
      if (typeof yuanCanKao !== 'string') {
        return {
          cheng_gong: false,
          cuo_wu_ma: 'CAN_KAO_TU_WU_XIAO',
          ti_shi: huoQuFanYi('liaoTian', 'shengTuCanKaoTuWuXiao'),
          zhuang_tai_ma: 400,
        }
      }
      const canKao = await 读取参考图(yong_hu_id, yuanCanKao.trim(), peiZhi.shengTuCanKaoTuZuiDaZiJie)
      if (!canKao.cheng_gong || !canKao.tu) {
        debug日志.warn('玩家生图', '参考图读取失败，已拦截', {
          yong_hu_id,
          jiao_se_id,
          xiang_qing: { cuo_wu_ma: canKao.cuo_wu_ma ?? '', mei_ti_id: yuanCanKao.trim().slice(0, 36) },
        })
        return {
          cheng_gong: false,
          cuo_wu_ma: canKao.cuo_wu_ma,
          ti_shi: canKao.ti_shi,
          zhuang_tai_ma: canKao.zhuang_tai_ma,
        }
      }
      canKaoTu = canKao.tu
    }

    const peiE = await jianChaShengTuPeiE(yong_hu_id)
    if (!peiE.yunXu) {
      debug日志.info('玩家生图', '今日生图额度已用完，已拦截', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { mei_ri_shang_xian: peiZhi.meiRiShengChengShangXian },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'SHENG_TU_PEI_E_YONG_JIN',
        ti_shi: huoQuFanYi('liaoTian', 'shengTuPeiEYongJin'),
        zhuang_tai_ma: 429,
      }
    }
    已扣额度 = true

    await 申请全局并发()
    const 开始时间 = Date.now()
    try {
      let jieGuo: Awaited<ReturnType<typeof diaoYongShengTuJieKou>>
      try {
        jieGuo = await 带超时(
          diaoYongShengTuJieKou({ tiShiCi: 描述, canKaoTu }),
          peiZhi.shengTuChaoShiHaoMiao,
          '生图超时',
        )
      } catch (cuoWu) {
        const chaoShi = String(cuoWu).includes('超时')
        await huiTuiShengTuPeiE(yong_hu_id)
        已扣额度 = false
        debug日志.warn('玩家生图', chaoShi ? '生图超时，已返还额度' : '生图调用异常，已返还额度', {
          yong_hu_id,
          jiao_se_id,
          xiang_qing: {
            hao_miao: Date.now() - 开始时间,
            chao_shi_hao_miao: peiZhi.shengTuChaoShiHaoMiao,
            cuo_wu: String(cuoWu),
            you_can_kao_tu: Boolean(canKaoTu),
          },
        })
        return chaoShi
          ? {
              cheng_gong: false,
              cuo_wu_ma: 'SHENG_TU_CHAO_SHI',
              ti_shi: huoQuFanYi('liaoTian', 'shengTuChaoShi'),
              zhuang_tai_ma: 504,
            }
          : {
              cheng_gong: false,
              cuo_wu_ma: 'SHENG_TU_SHENG_CHENG_SHI_BAI',
              ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai'),
              zhuang_tai_ma: 502,
            }
      }
      if (!jieGuo.cheng_gong || !jieGuo.tuPianZiJie) {
        await huiTuiShengTuPeiE(yong_hu_id)
        已扣额度 = false
        const chaoShi = jieGuo.cuo_wu_ma === 'SHENG_TU_CHAO_SHI'
        debug日志.warn('玩家生图', '生图失败，已返还额度', {
          yong_hu_id,
          jiao_se_id,
          xiang_qing: {
            cuo_wu_ma: jieGuo.cuo_wu_ma ?? '',
            ti_shi: jieGuo.ti_shi ?? '',
            hao_miao: Date.now() - 开始时间,
            you_can_kao_tu: Boolean(canKaoTu),
          },
        })
        return {
          cheng_gong: false,
          cuo_wu_ma: jieGuo.cuo_wu_ma || 'SHENG_TU_SHENG_CHENG_SHI_BAI',
          ti_shi: jieGuo.ti_shi || huoQuFanYi('liaoTian', chaoShi ? 'shengTuChaoShi' : 'shengTuShiBai'),
          zhuang_tai_ma: chaoShi ? 504 : 502,
        }
      }

      let cunChu: Awaited<ReturnType<typeof liuShiBaoCunMeiTi>>
      try {
        cunChu = await liuShiBaoCunMeiTi(
          Readable.from(jieGuo.tuPianZiJie),
          `shengtu-${Date.now()}.png`,
          jieGuo.mime || 'image/png',
          'tupian',
          yong_hu_id,
        )
      } catch (cuoWu) {
        await huiTuiShengTuPeiE(yong_hu_id)
        已扣额度 = false
        const shiMeiTiCuoWu = cuoWu instanceof MeiTiCunChuCuoWu
        const chuCan = shiMeiTiCuoWu ? panDingMeiTiShenHeChuCan(String(cuoWu.fanYiJian)) : null
        debug日志.error('玩家生图', '生成图片入库失败', {
          yong_hu_id,
          jiao_se_id,
          xiang_qing: { zi_jie: jieGuo.tuPianZiJie.length, cuo_wu: String(cuoWu) },
        })
        return {
          cheng_gong: false,
          cuo_wu_ma: shiMeiTiCuoWu ? 'MEI_TI_CUN_CHU_SHI_BAI' : 'SHENG_TU_LUO_KU_SHI_BAI',
          ti_shi: chuCan ? chuCan.tiShi : huoQuFanYi('liaoTian', 'shengTuShiBai'),
          zhuang_tai_ma: chuCan ? chuCan.zhuangTaiMa : 500,
        }
      }

      let xiaoXi: 消息信息
      try {
        xiaoXi = await 保存角色媒体消息({
          yong_hu_id,
          jiao_se_id,
          nei_rong: 描述,
          lei_xing: 'tuPian',
          mei_ti_id: cunChu.mediaId,
        })
      } catch (cuoWu) {
        await huiTuiShengTuPeiE(yong_hu_id)
        已扣额度 = false
        debug日志.error('玩家生图', '图片消息落库失败', {
          yong_hu_id,
          jiao_se_id,
          xiang_qing: { cuo_wu: String(cuoWu) },
        })
        return {
          cheng_gong: false,
          cuo_wu_ma: 'SHENG_TU_LUO_KU_SHI_BAI',
          ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai'),
          zhuang_tai_ma: 500,
        }
      }

      await 推送角色消息(xiaoXi, jiao_se_id, yong_hu_id)
      debug日志.info('玩家生图', '玩家主动生图成功', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: {
          hao_miao: Date.now() - 开始时间,
          zi_jie: cunChu.daXiao,
          kuan: cunChu.kuan,
          gao: cunChu.gao,
          mime: cunChu.mime,
          you_can_kao_tu: Boolean(canKaoTu),
          ti_shi_ci_chang: 描述.length,
        },
      })
      return { cheng_gong: true, xiao_xi: xiaoXi }
    } finally {
      释放全局并发()
    }
  } catch (cuoWu) {
    if (已扣额度) {
      await huiTuiShengTuPeiE(yong_hu_id)
      已扣额度 = false
    }
    debug日志.error('玩家生图', '生图异常', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHENG_CHENG_YI_CHANG',
      ti_shi: huoQuFanYi('liaoTian', 'shengTuShiBai'),
      zhuang_tai_ma: 500,
    }
  } finally {
    用户占用.delete(yong_hu_id)
  }
}
