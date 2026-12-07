import { zhuCeMoXingChi, type ChiChengYuanPeiZhi } from '../utils/通用模型调用'
import { debug日志 } from '../utils/debug日志'
import { 读取生产竞速池成员 } from './模型母本'

let yiZhuCe = false

function duQuHuanJing(ming: string): string {
  return (process.env[ming] || '').trim()
}

export const 官方成员后缀 = '@官方'

function 官方直连配置(): { jiChu: string; miYao: string } | null {
  const jiChu = (process.env.DEEPSEEK_OFFICIAL_BASE_URL || 'https://api.deepseek.com').trim().replace(/\/$/, '').replace(/\/v1$/, '')
  const miYao = (process.env.DEEPSEEK_OFFICIAL_API_KEY || '').trim()
  if (jiChu === '' || miYao === '') return null
  return { jiChu, miYao }
}

function jieXiChi(qingDan: string, jiChu: string, miYao: string): ChiChengYuanPeiZhi[] {
  const jieGuo: ChiChengYuanPeiZhi[] = []
  for (const xiang of qingDan.split(',')) {
    const qingLi = xiang.trim()
    if (qingLi === '') continue
    const fen = qingLi.split('|')
    let ming = (fen[0] || '').trim()
    if (ming === '') continue
    const quanZhong = fen.length > 1 ? Number(fen[1]) : 1
    let chengYuanJiChu = jiChu
    let chengYuanMiYao = miYao
    if (ming.endsWith(官方成员后缀)) {
      ming = ming.slice(0, -官方成员后缀.length).trim()
      const guanFang = 官方直连配置()
      if (ming === '' || !guanFang) {
        debug日志.warn('模型路由', '官方直连成员缺少模型名或官方密钥，已跳过', {
          xiang_qing: { yuan_wen: qingLi, you_mi_yao: guanFang !== null },
        })
        continue
      }
      chengYuanJiChu = guanFang.jiChu
      chengYuanMiYao = guanFang.miYao
    }
    jieGuo.push({
      moXing: ming,
      jiChu: chengYuanJiChu,
      miYao: chengYuanMiYao,
      quanZhong: Number.isFinite(quanZhong) && quanZhong > 0 ? quanZhong : 1,
    })
  }
  return jieGuo
}

export function chuShiHuaMoXingLuYou(): void {
  if (yiZhuCe) return
  yiZhuCe = true

  const chiJiChu = duQuHuanJing('MAGPIE_MO_XING_CHI_JI_CHU')
  const chiMiYao = duQuHuanJing('MAGPIE_MO_XING_CHI_MI_YAO')
  if (chiJiChu === '' || chiMiYao === '') {
    debug日志.warn('模型路由', '模型池配置缺少地址或密钥，未启用', {
      xiang_qing: { you_qing_dan: duQuHuanJing('MAGPIE_MO_XING_CHI') !== '', you_ji_chu: chiJiChu !== '', you_mi_yao: chiMiYao !== '' },
    })
    return
  }

  const chiQingDan = duQuHuanJing('MAGPIE_MO_XING_CHI')
  const huanJingChengYuan = jieXiChi(chiQingDan, chiJiChu, chiMiYao)
  if (huanJingChengYuan.length > 0) {
    zhuCeMoXingChi(huanJingChengYuan)
    debug日志.info('模型路由', '模型池来源=环境变量覆盖', {
      xiang_qing: {
        lai_yuan: 'MAGPIE_MO_XING_CHI',
        cheng_yuan_shu: huanJingChengYuan.length,
        mo_xing: huanJingChengYuan.map((x) => `${x.moXing}(w${x.quanZhong})`),
      },
    })
    return
  }

  const muBen = 读取生产竞速池成员()
  if (muBen.是否可用) {
    const muBenChengYuan: ChiChengYuanPeiZhi[] = muBen.成员.map((ming) => ({
      moXing: ming,
      jiChu: chiJiChu,
      miYao: chiMiYao,
      quanZhong: 1,
    }))
    zhuCeMoXingChi(muBenChengYuan)
    debug日志.info('模型路由', '模型池来源=公共母本', {
      xiang_qing: {
        lai_yuan: muBen.路径,
        cheng_yuan_shu: muBenChengYuan.length,
        mo_xing: muBenChengYuan.map((x) => x.moXing),
      },
    })
    return
  }

  debug日志.warn('模型路由', '公共母本读取失败，回退到环境变量模型池', {
    xiang_qing: { lai_yuan: muBen.路径, yuan_yin: muBen.原因, you_qing_dan: chiQingDan !== '' },
  })
  debug日志.info('模型路由', '未配置模型池，使用默认模型', {
    xiang_qing: { lai_yuan: 'moRenMoXing' },
  })
}
