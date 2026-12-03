import { redis } from '../redis'
import { debug日志 } from '../utils/debug日志'
import { BiaoQingPinKong } from '../config/表情包配置'

const RiZhiLeiXing = '表情包限流'

const JianQianZhui = 'biao_qing_bao_xian_liu:'

const XiaoShiHaoMiao = 60 * 60 * 1000

const 命令等待上限毫秒 = 300

const 进程内上限条数 = 500

export interface 发图记录 {
  时刻: number[]
  短名时刻: Map<string, number>
}

interface 进程内登记 {
  记录: 发图记录
  更新时刻: number
}

const 进程内登记表 = new Map<string, 进程内登记>()

function 转键(用户ID: string, 角色ID: string): string {
  return `${用户ID}|${角色ID}`
}

function 转Redis键(用户ID: string, 角色ID: string): string {
  return `${JianQianZhui}${用户ID}|${角色ID}`
}

function 剪枝(记录: 发图记录, xianZai: number): 发图记录 {
  const chuangKou = BiaoQingPinKong.tongTuQuChongXiaoShi * XiaoShiHaoMiao
  const jiLu: 发图记录 = { 时刻: [], 短名时刻: new Map<string, number>() }
  for (const [duanMing, shiKe] of 记录.短名时刻) {
    if (!Number.isFinite(shiKe)) continue
    if (xianZai - shiKe >= chuangKou) continue
    jiLu.短名时刻.set(duanMing, shiKe)
    jiLu.时刻.push(shiKe)
  }
  jiLu.时刻.sort((jia, yi) => jia - yi)
  return jiLu
}

function 剪枝进程内(xianZai: number): void {
  if (进程内登记表.size === 0) return
  const chuangKou = BiaoQingPinKong.tongTuQuChongXiaoShi * XiaoShiHaoMiao
  for (const [jian, dengJi] of 进程内登记表) {
    if (xianZai - dengJi.更新时刻 >= chuangKou) 进程内登记表.delete(jian)
  }
  while (进程内登记表.size > 进程内上限条数) {
    const zuiJiu = [...进程内登记表.entries()].sort((jia, yi) => jia[1].更新时刻 - yi[1].更新时刻)[0]
    if (!zuiJiu) break
    进程内登记表.delete(zuiJiu[0])
  }
}

function 取进程内(用户ID: string, 角色ID: string, xianZai: number): 发图记录 {
  剪枝进程内(xianZai)
  const jian = 转键(用户ID, 角色ID)
  const dengJi = 进程内登记表.get(jian)
  if (!dengJi) {
    const kong: 发图记录 = { 时刻: [], 短名时刻: new Map<string, number>() }
    进程内登记表.set(jian, { 记录: kong, 更新时刻: xianZai })
    return kong
  }
  dengJi.记录 = 剪枝(dengJi.记录, xianZai)
  return dengJi.记录
}

function 记进程内(用户ID: string, 角色ID: string, duanMing: string, shiKe: number): void {
  const jiLu = 取进程内(用户ID, 角色ID, shiKe)
  jiLu.短名时刻.set(duanMing, shiKe)
  jiLu.时刻.push(shiKe)
  const dengJi = 进程内登记表.get(转键(用户ID, 角色ID))
  if (dengJi) dengJi.更新时刻 = shiKe
}

async function 限时<T>(renWu: Promise<T>): Promise<T> {
  return await Promise.race([
    renWu,
    new Promise<T>((_, juJue) => {
      setTimeout(() => juJue(new Error(`超时 ${命令等待上限毫秒}ms`)), 命令等待上限毫秒).unref?.()
    }),
  ])
}

function Redis可用(): boolean {
  return redis.status === 'ready'
}

export async function 读取发图记录(用户ID: string, 角色ID: string): Promise<发图记录> {
  const xianZai = Date.now()
  if (!Redis可用()) return 取进程内(用户ID, 角色ID, xianZai)
  try {
    const yuanShi = await 限时(redis.zrangebyscore(转Redis键(用户ID, 角色ID), xianZai - BiaoQingPinKong.tongTuQuChongXiaoShi * XiaoShiHaoMiao, '+inf', 'WITHSCORES'))
    const jiLu: 发图记录 = { 时刻: [], 短名时刻: new Map<string, number>() }
    for (let wei = 0; wei + 1 < yuanShi.length; wei += 2) {
      const duanMing = yuanShi[wei]
      const shiKe = Number(yuanShi[wei + 1])
      if (typeof duanMing !== 'string' || duanMing === '' || !Number.isFinite(shiKe)) continue
      jiLu.短名时刻.set(duanMing, shiKe)
      jiLu.时刻.push(shiKe)
    }
    jiLu.时刻.sort((jia, yi) => jia - yi)
    return jiLu
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '读取跨实例发图记录失败，本次退回进程内计数', {
      xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return 取进程内(用户ID, 角色ID, xianZai)
  }
}

export async function 登记发图(记录: 发图记录, 用户ID: string, 角色ID: string, duanMing: string): Promise<void> {
  const jianHua = typeof duanMing === 'string' ? duanMing.trim() : ''
  if (jianHua === '') return
  const xianZai = Date.now()
  记录.短名时刻.set(jianHua, xianZai)
  记录.时刻.push(xianZai)
  记进程内(用户ID, 角色ID, jianHua, xianZai)
  剪枝(记录, xianZai)
  if (!Redis可用()) return
  try {
    const jian = 转Redis键(用户ID, 角色ID)
    const guoQi = String(xianZai - BiaoQingPinKong.tongTuQuChongXiaoShi * XiaoShiHaoMiao)
    await 限时(
      redis
        .multi()
        .zadd(jian, xianZai, jianHua)
        .zremrangebyscore(jian, '-inf', guoQi)
        .expire(jian, BiaoQingPinKong.tongTuQuChongXiaoShi * 3600 + 3600)
        .exec(),
    )
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '写入跨实例发图记录失败，只保留进程内计数', {
      xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, duan_ming: jianHua, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

export function 计一小时内(记录: 发图记录, xianZai: number = Date.now()): number {
  let shu = 0
  for (const shiKe of 记录.时刻) {
    if (xianZai - shiKe < XiaoShiHaoMiao) shu += 1
  }
  return shu
}

export function 是重发同一张(记录: 发图记录, duanMing: string, xianZai: number = Date.now()): boolean {
  const jianHua = typeof duanMing === 'string' ? duanMing.trim() : ''
  if (jianHua === '') return false
  const shangCi = 记录.短名时刻.get(jianHua)
  if (typeof shangCi !== 'number') return false
  return xianZai - shangCi < BiaoQingPinKong.tongTuQuChongXiaoShi * XiaoShiHaoMiao
}

export async function 清空发图记录(用户ID: string, 角色ID: string): Promise<void> {
  清空进程内记录(用户ID, 角色ID)
  if (!Redis可用()) return
  try {
    await 限时(redis.del(转Redis键(用户ID, 角色ID)))
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '清理发图记录失败', {
      xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

export function 清空进程内记录(用户ID?: string, 角色ID?: string): void {
  if (用户ID === undefined || 角色ID === undefined) {
    进程内登记表.clear()
    return
  }
  进程内登记表.delete(转键(用户ID, 角色ID))
}
