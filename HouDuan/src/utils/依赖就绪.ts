import { peiZhi } from '../config'
import { debug日志, qingLiNeiBuCuoWu } from './debug日志'

export type 依赖名称 = 'postgres' | 'redis'

export type 就绪组件 = 依赖名称 | '词库'

export interface 就绪快照 {
  postgres: boolean
  redis: boolean
  词库: boolean
}

type 变化监听 = (kuaiZhao: 就绪快照) => void

const zhuangTai: 就绪快照 = { postgres: false, redis: false, 词库: false }
const jianTingZhe = new Set<变化监听>()

const 翻转阈值 = peiZhi.shuJuKuJiuXu.shiBaiCiShu
const 失败计数时间窗毫秒 = peiZhi.shuJuKuJiuXu.shiBaiChuangKouHaoMiao
const quanBuZuJian: 就绪组件[] = ['postgres', 'redis', '词库']

interface 连续计数 {
  次数: number
  首次毫秒: number
}

function 空计数(): 连续计数 {
  return { 次数: 0, 首次毫秒: 0 }
}

const 失败计数: Record<就绪组件, 连续计数> = {
  postgres: 空计数(),
  redis: 空计数(),
  词库: 空计数(),
}
const 成功计数: Record<就绪组件, 连续计数> = {
  postgres: 空计数(),
  redis: 空计数(),
  词库: 空计数(),
}
const 因失败翻转 = new Set<就绪组件>()

function 重置计数(jiShu: 连续计数): void {
  jiShu.次数 = 0
  jiShu.首次毫秒 = 0
}

function 推进失败计数(jiShu: 连续计数, xianZai: number): number {
  if (jiShu.次数 === 0 || xianZai < jiShu.首次毫秒 || xianZai - jiShu.首次毫秒 > 失败计数时间窗毫秒) {
    jiShu.次数 = 0
    jiShu.首次毫秒 = xianZai
  }
  jiShu.次数 += 1
  return jiShu.次数
}

function 推进成功计数(jiShu: 连续计数, xianZai: number): number {
  if (jiShu.次数 === 0) jiShu.首次毫秒 = xianZai
  jiShu.次数 += 1
  return jiShu.次数
}

function kuaiZhaoDangQian(): 就绪快照 {
  return { postgres: zhuangTai.postgres, redis: zhuangTai.redis, 词库: zhuangTai.词库 }
}

function zhaiYaoCuoWu(cuoWu: unknown): string {
  if (cuoWu === undefined || cuoWu === null) return ''
  if (cuoWu instanceof Error) return qingLiNeiBuCuoWu(cuoWu).cuo_wu
  return String(cuoWu).slice(0, 300)
}

function tongZhiBianHua(): void {
  const kuaiZhao = kuaiZhaoDangQian()
  for (const jianTing of jianTingZhe) {
    try {
      jianTing(kuaiZhao)
    } catch (cuoWu) {
      debug日志.error('依赖状态', '就绪状态变化监听执行失败', { xiang_qing: { cuo_wu: zhaiYaoCuoWu(cuoWu) } })
    }
  }
}

function zhiWei(ming: 就绪组件, jiuZhi: boolean, yuanYin: string, lianXuCiShu: number): void {
  if (zhuangTai[ming] === jiuZhi) return
  zhuangTai[ming] = jiuZhi
  debug日志.warn('依赖状态', '就绪状态翻转', {
    xiang_qing: {
      组件: ming,
      方向: jiuZhi ? '恢复就绪' : '转为未就绪',
      连续次数: lianXuCiShu,
      阈值: 翻转阈值,
      失败计数时间窗毫秒,
      原因: yuanYin,
    },
  })
  tongZhiBianHua()
}

export function biaoJiYiJiuXu(ming: 就绪组件): void {
  const xianZai = Date.now()
  重置计数(失败计数[ming])
  const lianXuCiShu = 推进成功计数(成功计数[ming], xianZai)
  if (zhuangTai[ming]) {
    重置计数(成功计数[ming])
    return
  }
  if (!因失败翻转.has(ming)) {
    重置计数(成功计数[ming])
    zhiWei(ming, true, '首次探测成功', 1)
    return
  }
  if (lianXuCiShu >= 翻转阈值) {
    因失败翻转.delete(ming)
    重置计数(成功计数[ming])
    zhiWei(ming, true, '连续成功达到阈值', lianXuCiShu)
  }
}

export function biaoJiWeiJiuXu(ming: 就绪组件, cuoWu?: unknown): void {
  const xianZai = Date.now()
  重置计数(成功计数[ming])
  const lianXuCiShu = 推进失败计数(失败计数[ming], xianZai)
  if (!zhuangTai[ming]) return
  if (lianXuCiShu < 翻转阈值) {
    debug日志.warn('依赖状态', '依赖失败计数未达阈值，保持就绪', {
      xiang_qing: { 组件: ming, 连续次数: lianXuCiShu, 阈值: 翻转阈值, 原因: zhaiYaoCuoWu(cuoWu) },
    })
    return
  }
  因失败翻转.add(ming)
  重置计数(失败计数[ming])
  zhiWei(ming, false, zhaiYaoCuoWu(cuoWu) || '连续失败达到阈值', lianXuCiShu)
}

export function shiFouJiuXu(ming: 就绪组件): boolean {
  return zhuangTai[ming]
}

export function huoQuJiuXuKuaiZhao(): 就绪快照 {
  return kuaiZhaoDangQian()
}

export function quanBuJiuXu(): boolean {
  return zhuangTai.postgres && zhuangTai.redis && zhuangTai.词库
}

export function huoQuWeiJiuXuQingDan(): 就绪组件[] {
  const jieGuo: 就绪组件[] = []
  if (!zhuangTai.postgres) jieGuo.push('postgres')
  if (!zhuangTai.redis) jieGuo.push('redis')
  if (!zhuangTai.词库) jieGuo.push('词库')
  return jieGuo
}

export function zhuCeJiuXuBianHuaJianTing(jianTing: 变化监听): () => void {
  jianTingZhe.add(jianTing)
  return () => {
    jianTingZhe.delete(jianTing)
  }
}

export function 重置就绪状态(): void {
  zhuangTai.postgres = false
  zhuangTai.redis = false
  zhuangTai.词库 = false
  jianTingZhe.clear()
  因失败翻转.clear()
  for (const ming of quanBuZuJian) {
    重置计数(失败计数[ming])
    重置计数(成功计数[ming])
  }
}
