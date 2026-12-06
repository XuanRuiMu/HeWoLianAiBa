import { debug日志 } from '../utils/debug日志'
import { Router } from 'express'
import type { Request, Response } from 'express'
import promClient from 'prom-client'
import { tanCeShuJuKuJiuXu } from '../数据库'
import { tanCeRedisJiuXu } from '../redis'
import { huoQuZhenShiIP, shiDuanKeXinDaiLi } from '../utils/真实IP'
import { chuangJianCuoWuXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { queDingXiangYingZhuanZongId } from '../middleware/日志追踪'
import {CuoWuDaiMa} from '../config/错误码注册表'
import { huoQuJiuXuKuaiZhao } from '../utils/依赖就绪'
import { quBuShuAnQuanBiaoJi } from '../启动结构自检'

const zhuCeBiao = new promClient.Registry()
promClient.collectDefaultMetrics({ register: zhuCeBiao })

const qingQiuJiShu = new promClient.Counter({
  name: 'http_qing_qiu_zong_shu',
  help: 'HTTP请求总数',
  labelNames: ['fang_fa', 'lu_jing', 'zhuang_tai_ma'],
  registers: [zhuCeBiao],
})

const qingQiuHaoShi = new promClient.Histogram({
  name: 'http_qing_qiu_hao_shi_haomi',
  help: 'HTTP请求耗时(毫秒)',
  labelNames: ['fang_fa', 'lu_jing', 'zhuang_tai_ma'],
  buckets: [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000],
  registers: [zhuCeBiao],
})

const TanCeJieLiuHaoMiao = 1000

let shangCiTanCeShiJian = 0
let tanCeJinXingZhong: Promise<void> | null = null

async function anXuTanCe(): Promise<void> {
  const xianZai = Date.now()
  if (xianZai - shangCiTanCeShiJian < TanCeJieLiuHaoMiao) return
  if (tanCeJinXingZhong !== null) {
    await tanCeJinXingZhong
    return
  }
  shangCiTanCeShiJian = xianZai
  tanCeJinXingZhong = (async () => {
    try {
      await Promise.all([tanCeShuJuKuJiuXu(), tanCeRedisJiuXu()])
    } finally {
      tanCeJinXingZhong = null
    }
  })()
  await tanCeJinXingZhong
}

const 账号服务探测超时毫秒 = 800
let 账号服务探测 = { 时间: 0, 可达: false }

async function tanCeZhangHaoFuWu(): Promise<boolean> {
  const 地址 = (process.env.ZHANG_HAO_FU_WU_DI_ZHI ?? '').trim().replace(/\/+$/, '')
  if (!地址) return false
  const 现在 = Date.now()
  if (现在 - 账号服务探测.时间 < TanCeJieLiuHaoMiao) return 账号服务探测.可达
  let 可达 = false
  try {
    const 响应 = await fetch(`${地址}/readyz`, { signal: AbortSignal.timeout(账号服务探测超时毫秒) })
    可达 = 响应.ok
  } catch {
    可达 = false
  }
  账号服务探测 = { 时间: 现在, 可达 }
  return 可达
}

interface JianKangZhuangTai {
  ShuJuKu: 'zhengChang' | 'yiChang'
  huanCun: 'zhengChang' | 'yiChang'
  ciKu: 'zhengChang' | 'yiChang'
  账号服务: 'zhengChang' | 'yiChang'
  daiMa: CuoWuDaiMa | null
}

function xuanCuoWuDaiMa(kuaiZhao: { postgres: boolean; redis: boolean }): CuoWuDaiMa | null {
  if (kuaiZhao.postgres && kuaiZhao.redis) return null
  if (!kuaiZhao.postgres && !kuaiZhao.redis) return CuoWuDaiMa.DEPENDENCIES_UNAVAILABLE
  return kuaiZhao.postgres
    ? CuoWuDaiMa.DEPENDENCY_REDIS_UNAVAILABLE
    : CuoWuDaiMa.DEPENDENCY_POSTGRES_UNAVAILABLE
}

async function jianChaJianKang(): Promise<JianKangZhuangTai> {
  await anXuTanCe()
  const kuaiZhao = huoQuJiuXuKuaiZhao()
  const 账号服务可达 = await tanCeZhangHaoFuWu()
  return {
    ShuJuKu: kuaiZhao.postgres ? 'zhengChang' : 'yiChang',
    huanCun: kuaiZhao.redis ? 'zhengChang' : 'yiChang',
    ciKu: kuaiZhao.词库 ? 'zhengChang' : 'yiChang',
    账号服务: 账号服务可达 ? 'zhengChang' : 'yiChang',
    daiMa: xuanCuoWuDaiMa(kuaiZhao),
  }
}

async function faSongJianKang(xiangYing: Response): Promise<void> {
  let zhuangTai: JianKangZhuangTai
  try {
    zhuangTai = await jianChaJianKang()
  } catch (cuoWu) {
    debug日志.error('健康检查', '健康检查执行失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    zhuangTai = {
      ShuJuKu: 'yiChang',
      huanCun: 'yiChang',
      ciKu: 'yiChang',
      账号服务: 'yiChang',
      daiMa: CuoWuDaiMa.DEPENDENCIES_UNAVAILABLE,
    }
  }

  const 账号服务降级 = !zhuangTai.daiMa && zhuangTai.账号服务 === 'yiChang'
  const shuJu = {
    zhuangTai: zhuangTai.daiMa ? 'yiChang' : 账号服务降级 ? 'jiangJi' : 'jianKang',
    shu_ju_ku: zhuangTai.ShuJuKu,
    huan_cun: zhuangTai.huanCun,
    shen_he_ci_ku: zhuangTai.ciKu,
    zhang_hao_fu_wu: zhuangTai.账号服务,
    bu_shu_an_quan: quBuShuAnQuanBiaoJi(),
    shi_jian_chuo: new Date().toISOString(),
  }
  if (!zhuangTai.daiMa) {
    xiangYing.status(200).json(shuJu)
    return
  }
  const traceId = queDingXiangYingZhuanZongId(xiangYing)
  const cuoWu = chuangJianCuoWuXiangYing(503, '', zhuangTai.daiMa)
  xiangYing.status(503).json({ ...cuoWu, traceId, ...shuJu })
}

const luYou = Router()

luYou.get('/health', async (_qingQiu: Request, xiangYing: Response) => {
  await faSongJianKang(xiangYing)
})

luYou.get('/readyz', async (_qingQiu: Request, xiangYing: Response) => {
  await faSongJianKang(xiangYing)
})

luYou.get('/metrics', (qingQiu: Request, xiangYing: Response) => {
  const duiXiang = huoQuZhenShiIP(qingQiu)
  if (!shiDuanKeXinDaiLi(duiXiang) && !shiDuanKeXinDaiLi(qingQiu.socket.remoteAddress || '')) {
    shiBaiXiangYing(xiangYing, 403, '', CuoWuDaiMa.PERMISSION_DENIED)
    return
  }
  void (async () => {
    try {
      const zhiBiaoWenBen = await zhuCeBiao.metrics()
      xiangYing.set('Content-Type', zhuCeBiao.contentType)
      xiangYing.end(zhiBiaoWenBen)
    } catch (cuoWu) {
      debug日志.error('监控指标', '生成metrics失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      shiBaiXiangYing(xiangYing, 500, '', CuoWuDaiMa.INTERNAL_ERROR)
    }
  })()
})

export { luYou, qingQiuJiShu, qingQiuHaoShi }
export default luYou