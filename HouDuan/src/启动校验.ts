import { peiZhi } from './config'
import { CuoWuDaiMa } from './config/错误码注册表'
import { debug日志 } from './utils/debug日志'
import { 数据库, tanCeShuJuKuJiuXu } from './数据库'
import {
  redis,
  dengDaiRedisJiuXu,
  tanCeRedisJiuXu,
  biaoJiRedisYiTanCeShiBai,
  gouJianRedisLianJiePeiZhi,
} from './redis'
import { biaoJiWeiJiuXu, biaoJiYiJiuXu } from './utils/依赖就绪'

export interface 启动判定 {
  keQiDong: boolean
  cuoWuMa: string
  shuoMing: string
}

export function 校验redissTLS(peiZhiShiJi: { tls?: unknown }, lianJie: string): 启动判定 {
  const yaoQiuTLS = /^rediss:\/\//i.test(lianJie.trim())
  if (yaoQiuTLS && peiZhiShiJi.tls === undefined) {
    return {
      keQiDong: false,
      cuoWuMa: CuoWuDaiMa.DOCKER_STARTUP_REDIS_TLS_INVALID,
      shuoMing: 'rediss连接未启用TLS，拒绝明文降级启动',
    }
  }
  return { keQiDong: true, cuoWuMa: '', shuoMing: '' }
}

export async function 加载审核词库(): Promise<void> {
  try {
    const { jiaZaiZuiXinCiKu, huoQuCiKuMuLu } = await import('./services/审核词库')
    const ciKu = await jiaZaiZuiXinCiKu(true)
    biaoJiYiJiuXu('词库')
    debug日志.info('启动校验', '审核词库已加载', { xiang_qing: { ban_ben: ciKu.banBen, lu_jing: huoQuCiKuMuLu() } })
  } catch (cuoWu) {
    biaoJiWeiJiuXu('词库', cuoWu)
    debug日志.error('启动校验', '审核词库不可加载，已降级启动（审核入口按违规拦截，/readyz 返回 503）', {
      xiang_qing: {
        cuo_wu_ma: CuoWuDaiMa.DOCKER_STARTUP_MODERATION_RESOURCE_UNAVAILABLE,
        cuo_wu: String(cuoWu),
        zhan: cuoWu instanceof Error ? cuoWu.stack : undefined,
      },
    })
  }
}

const 拟人化互动服务最低准入年龄 = 18

export function 校验注册准入年龄(zuiXiaoNianLing: number): 启动判定 {
  if (!Number.isFinite(zuiXiaoNianLing) || zuiXiaoNianLing < 拟人化互动服务最低准入年龄) {
    return {
      keQiDong: false,
      cuoWuMa: CuoWuDaiMa.ZHU_CE_NIAN_LING_BU_HE_GUI,
      shuoMing:
        '本应用属于人工智能拟人化互动服务，依《人工智能拟人化互动服务管理暂行办法》第十四条不得向未成年人提供虚拟伴侣类服务，注册最小年龄必须不小于 18 周岁',
    }
  }
  return { keQiDong: true, cuoWuMa: '', shuoMing: '' }
}

export async function 启动前强校验(): Promise<void> {
  const lianJie = String(peiZhi.redisLianJie || '')
  const redissPanDing = 校验redissTLS(gouJianRedisLianJiePeiZhi(lianJie, process.env.REDIS_PASSWORD), lianJie)
  if (!redissPanDing.keQiDong) {
    debug日志.error('启动校验', redissPanDing.shuoMing, {
      xiang_qing: { cuo_wu_ma: redissPanDing.cuoWuMa, lian_jie_qian_zhui: 'rediss://***' },
    })
    process.exit(1)
  }
  if (/^rediss:\/\//i.test(lianJie.trim())) {
    debug日志.info('启动校验', 'rediss加密传输已启用')
  }

  const nianLingPanDing = 校验注册准入年龄(peiZhi.zhuCe.zuiXiaoNianLing)
  if (!nianLingPanDing.keQiDong) {
    debug日志.error('启动校验', nianLingPanDing.shuoMing, {
      xiang_qing: { cuo_wu_ma: nianLingPanDing.cuoWuMa, zui_xiao_nian_ling: peiZhi.zhuCe.zuiXiaoNianLing },
    })
    process.exit(1)
    return
  }

  const redisJiuXu = await tanCeRedisJiuXu()
  if (redisJiuXu) {
    debug日志.info('启动校验', 'Redis 连接正常')
  } else {
    biaoJiRedisYiTanCeShiBai()
    debug日志.error('启动校验', 'Redis 暂不可用，已降级启动（端口继续监听，/readyz 返回 503）', {
      xiang_qing: { cuo_wu_ma: CuoWuDaiMa.DOCKER_STARTUP_REDIS_UNAVAILABLE },
    })
  }

  const shuJuKuJiuXu = await tanCeShuJuKuJiuXu()
  if (shuJuKuJiuXu) {
    debug日志.info('启动校验', 'PostgreSQL 连接正常')
  } else {
    debug日志.error('启动校验', 'PostgreSQL 暂不可用，已降级启动（端口继续监听，/readyz 返回 503）', {
      xiang_qing: { cuo_wu_ma: CuoWuDaiMa.DOCKER_STARTUP_POSTGRES_UNAVAILABLE },
    })
  }

  if (shuJuKuJiuXu) {
    const { 查找缺失结构, 查找缺失拆分结构, 查找部署安全违规, 修复账号镜像, sheZhiBuShuAnQuanWeiGui } = await import('./启动结构自检')
    const queShi = [...(await 查找缺失结构()), ...(await 查找缺失拆分结构())]
    if (queShi.length > 0) {
      debug日志.error('启动校验', '数据库缺少代码依赖的结构，拒绝启动，请先执行对应迁移', {
        xiang_qing: {
          que_shi: queShi.map((xiang) => `${xiang.biao}.${xiang.lie}`),
          lai_yuan_qian_yi: queShi.map((xiang) => xiang.laiYuanQianYi),
        },
      })
      process.exit(1)
      return
    }
    debug日志.info('启动校验', '必需数据结构校验通过')

    const anQuanWeiGui = await 查找部署安全违规()
    const 阻断项 = anQuanWeiGui.filter((xiang) => xiang.zuDuan)
    const 提示项 = anQuanWeiGui.filter((xiang) => !xiang.zuDuan)
    sheZhiBuShuAnQuanWeiGui(anQuanWeiGui)
    if (提示项.length > 0) {
      debug日志.warn('启动校验', `数据库未满足部署安全不变式，仅告警（当前非严格部署；生产请设 BU_SHU_YAN_GE=1 使其成为阻断项）：${提示项.map((xiang) => xiang.shuoMing).join('；')}`, {
        xiang_qing: {
          wei_gui: 提示项.map((xiang) => xiang.leiBie),
          qian_yi: '开发库可继续使用，生产部署请设 BU_SHU_YAN_GE=1 并先执行 QianYi 迁移 078/079',
        },
      })
    }
    if (阻断项.length > 0) {
      debug日志.error('启动校验', `数据库未满足部署安全不变式，拒绝启动：${阻断项.map((xiang) => xiang.shuoMing).join('；')}`, {
        xiang_qing: {
          wei_gui: 阻断项.map((xiang) => xiang.leiBie),
          qian_yi: '请先执行 QianYi 迁移 078/079',
        },
      })
      process.exit(1)
      return
    }
    if (anQuanWeiGui.length === 0) {
      debug日志.info('启动校验', '部署安全不变式校验通过')
    }

    try {
      const 补行数 = await 修复账号镜像()
      debug日志.info('启动校验', '账号镜像自愈完成', { xiang_qing: { bu_hang_shu: 补行数 } })
    } catch (cuoWu) {
      debug日志.error('启动校验', '账号镜像自愈失败，已继续启动', {
        xiang_qing: { cuo_wu: String(cuoWu).slice(0, 300) },
      })
    }
  }

  await 加载审核词库()
}

export { 数据库, redis, dengDaiRedisJiuXu }
