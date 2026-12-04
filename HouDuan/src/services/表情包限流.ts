import { redis } from '../redis'
import { debug日志 } from '../utils/debug日志'
import { BiaoQingPinKong, 表情爱用图配置 } from '../config/表情包配置'
import { 数据库 } from '../数据库'
import { 取全部启用 } from './表情包库'
import { 挑选爱用图种子 } from './表情口味'
import {
  衰减连续次数,
  累加爱用图权重,
  衰减爱用图权重,
  计算近期抑制,
  推演冷场值,
  type BiaoQingDuZhuangTai,
} from './表情包频率'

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
    进程内度.clear()
    进程内权重.clear()
    轮次冷场.clear()
    已载入状态.clear()
    return
  }
  const jian = 转键(用户ID, 角色ID)
  进程内登记表.delete(jian)
  进程内度.delete(jian)
  进程内权重.delete(jian)
  轮次冷场.delete(jian)
  已载入状态.delete(jian)
}

export interface BiaoQingAiYongQuanZhongXiang {
  quanZhong: number
  shangCiShiKe: number
  lianXu: number
}

const 度键前缀 = 'biao_qing_bao_du:'

const 权重键前缀 = 'biao_qing_bao_quan_zhong:'

const 状态过期秒数 = 30 * 24 * 60 * 60

const 进程内度 = new Map<string, BiaoQingDuZhuangTai>()

const 进程内权重 = new Map<string, Map<string, BiaoQingAiYongQuanZhongXiang>>()

const 已载入状态 = new Set<string>()

const 轮次冷场 = new Map<string, { jian: string; zhi: number }>()

function 是否测试环境(): boolean {
  return process.env.VITEST === 'true' || process.env.NODE_ENV === 'test'
}

function 转状态键(用户ID: string, 角色ID: string): string {
  return 转键(用户ID, 角色ID)
}

function 取整权重(zhi: number): number {
  if (!Number.isFinite(zhi)) return 表情爱用图配置.jiChuQuanZhong
  return Number(
    Math.max(
      表情爱用图配置.quanZhongXiaXian,
      Math.min(表情爱用图配置.quanZhongShangXian, zhi),
    ).toFixed(3),
  )
}

export function 读取度状态(用户ID: string, 角色ID: string, xianZai: number = Date.now()): BiaoQingDuZhuangTai {
  const 存 = 进程内度.get(转状态键(用户ID, 角色ID))
  if (!存) return { lengChangZhi: 0, gengXinShiKe: xianZai }
  return { lengChangZhi: 存.lengChangZhi, gengXinShiKe: 存.gengXinShiKe }
}

export function 读取爱用图权重(用户ID: string, 角色ID: string): ReadonlyMap<string, number> {
  const 表 = 进程内权重.get(转状态键(用户ID, 角色ID))
  const 结果 = new Map<string, number>()
  if (!表) return 结果
  const xianZai = Date.now()
  for (const [duanMing, xiang] of 表) {
    const 经过 = xianZai - xiang.shangCiShiKe
    const 偏好 = 衰减爱用图权重(xiang.quanZhong, 经过)
    const 抑制 = 计算近期抑制(衰减连续次数(xiang.lianXu, 经过))
    结果.set(duanMing, 取整权重(偏好 * 抑制))
  }
  return 结果
}

export function 推进冷场记忆(
  用户ID: string,
  角色ID: string,
  本轮冷场: boolean,
  轮次键 = '',
): number {
  const jian = 转状态键(用户ID, 角色ID)
  const 上次 = 轮次冷场.get(jian)
  if (轮次键 !== '' && 上次?.jian === 轮次键) return 上次.zhi
  const xianZai = Date.now()
  const 现 = 读取度状态(用户ID, 角色ID, xianZai)
  const 新值 = 推演冷场值(现.lengChangZhi, 本轮冷场, xianZai - 现.gengXinShiKe)
  进程内度.set(jian, { lengChangZhi: 新值, gengXinShiKe: xianZai })
  if (轮次键 !== '') 轮次冷场.set(jian, { jian: 轮次键, zhi: 新值 })
  void 保存冷场值(用户ID, 角色ID, 新值)
  return 新值
}

async function 保存冷场值(用户ID: string, 角色ID: string, zhi: number): Promise<void> {
  if (是否测试环境()) return
  if (Redis可用()) {
    try {
      await 限时(redis.set(`${度键前缀}${转状态键(用户ID, 角色ID)}`, String(zhi), 'EX', 状态过期秒数))
    } catch (cuoWu) {
      debug日志.warn(RiZhiLeiXing, '关系度状态写 Redis 失败，只留进程内', {
        xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
  }
  try {
    await 限时(
      数据库.query(
        `INSERT INTO "表情包关系度状态" ("用户ID", "角色ID", "冷场值", "更新时刻")
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT ("用户ID", "角色ID")
         DO UPDATE SET "冷场值" = EXCLUDED."冷场值", "更新时刻" = NOW()`,
        [用户ID, 角色ID, zhi],
      ),
    )
  } catch (cuoWu) {
    debug日志.debug(RiZhiLeiXing, '关系度状态落库失败，只留进程内', {
      xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

async function 保存权重行(
  用户ID: string,
  角色ID: string,
  短名: string,
  权重: number,
  发送时刻: number,
): Promise<void> {
  if (是否测试环境()) return
  const jian = `${权重键前缀}${转状态键(用户ID, 角色ID)}`
  if (Redis可用()) {
    try {
      await 限时(
        redis
          .multi()
          .hset(jian, 短名, JSON.stringify({ quanZhong: 权重, shangCiShiKe: 发送时刻 }))
          .expire(jian, 状态过期秒数)
          .exec(),
      )
    } catch (cuoWu) {
      debug日志.warn(RiZhiLeiXing, '爱用图权重写 Redis 失败，只留进程内', {
        xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, duan_ming: 短名, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
  }
  try {
    await 限时(
      数据库.query(
        `INSERT INTO "表情包爱用图权重" ("用户ID", "角色ID", "短名", "权重", "最后发送时刻", "更新时刻")
         VALUES ($1, $2, $3, $4, to_timestamp($5::double precision / 1000), NOW())
         ON CONFLICT ("用户ID", "角色ID", "短名")
         DO UPDATE SET "权重" = EXCLUDED."权重", "最后发送时刻" = EXCLUDED."最后发送时刻", "更新时刻" = NOW()`,
        [用户ID, 角色ID, 短名, 权重, 发送时刻],
      ),
    )
  } catch (cuoWu) {
    debug日志.debug(RiZhiLeiXing, '爱用图权重落库失败，只留进程内', {
      xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, duan_ming: 短名, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

export async function 载入表情状态(用户ID: string, 角色ID: string): Promise<void> {
  const jian = 转状态键(用户ID, 角色ID)
  if (已载入状态.has(jian)) return
  已载入状态.add(jian)
  if (是否测试环境()) return
  if (Redis可用()) {
    try {
      const [度原, 权重原] = await 限时(
        Promise.all([
          redis.get(`${度键前缀}${jian}`),
          redis.hgetall(`${权重键前缀}${jian}`),
        ]),
      )
      if (typeof 度原 === 'string' && 度原.trim() !== '') {
        const 值 = Number(度原)
        if (Number.isFinite(值)) 进程内度.set(jian, { lengChangZhi: 值, gengXinShiKe: Date.now() })
      }
      if (权重原 && typeof 权重原 === 'object') {
        const 表 = new Map<string, BiaoQingAiYongQuanZhongXiang>()
        for (const [短名, 内容] of Object.entries(权重原)) {
          if (typeof 内容 !== 'string') continue
          try {
            const 解析 = JSON.parse(内容) as Partial<BiaoQingAiYongQuanZhongXiang>
            if (!Number.isFinite(解析.quanZhong) || !Number.isFinite(解析.shangCiShiKe)) continue
            表.set(短名, {
              quanZhong: Number(解析.quanZhong),
              shangCiShiKe: Number(解析.shangCiShiKe),
              lianXu: Number.isFinite(解析.lianXu) ? Number(解析.lianXu) : 0,
            })
          } catch {
            continue
          }
        }
        if (表.size > 0) 进程内权重.set(jian, 表)
      }
    } catch (cuoWu) {
      debug日志.warn(RiZhiLeiXing, '读取表情状态缓存失败，改用库表', {
        xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
  }
  if (!进程内度.has(jian)) {
    try {
      const jieGuo = await 限时(
        数据库.query(`SELECT "冷场值" FROM "表情包关系度状态" WHERE "用户ID" = $1 AND "角色ID" = $2 LIMIT 1`, [
          用户ID,
          角色ID,
        ]),
      )
      const 行 = (jieGuo as { rows?: Array<Record<string, unknown>> }).rows?.[0]
      const 值 = Number(行?.['冷场值'])
      if (Number.isFinite(值)) 进程内度.set(jian, { lengChangZhi: 值, gengXinShiKe: Date.now() })
    } catch (cuoWu) {
      debug日志.debug(RiZhiLeiXing, '读取关系度状态失败，按无记忆处理', {
        xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
  }
  if (!进程内权重.has(jian)) {
    try {
      const jieGuo = await 限时(
        数据库.query(
          `SELECT "短名", "权重", EXTRACT(EPOCH FROM COALESCE("最后发送时刻", NOW())) * 1000 AS "发送毫秒"
             FROM "表情包爱用图权重" WHERE "用户ID" = $1 AND "角色ID" = $2`,
          [用户ID, 角色ID],
        ),
      )
      const 表 = new Map<string, BiaoQingAiYongQuanZhongXiang>()
      for (const 行 of (jieGuo as { rows?: Array<Record<string, unknown>> }).rows ?? []) {
        const 短名 = typeof 行['短名'] === 'string' ? 行['短名'].trim() : ''
        const 权重 = Number(行['权重'])
        const 毫秒 = Number(行['发送毫秒'])
        const 连 = Number(行['连续次数'])
        if (短名 === '' || !Number.isFinite(权重)) continue
        表.set(短名, {
          quanZhong: 权重,
          shangCiShiKe: Number.isFinite(毫秒) ? 毫秒 : Date.now(),
          lianXu: Number.isFinite(连) ? 连 : 0,
        })
      }
      if (表.size > 0) 进程内权重.set(jian, 表)
    } catch (cuoWu) {
      debug日志.debug(RiZhiLeiXing, '读取爱用图权重失败，按空表处理', {
        xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
  }
}

export async function 确保爱用图权重(
  用户ID: string,
  角色ID: string,
  人设种子键: string,
): Promise<ReadonlyMap<string, number>> {
  await 载入表情状态(用户ID, 角色ID)
  const jian = 转状态键(用户ID, 角色ID)
  const 已有 = 进程内权重.get(jian)
  if (已有 && 已有.size > 0) return 读取爱用图权重(用户ID, 角色ID)
  try {
    const 全部 = await 取全部启用()
    const 种子 = 挑选爱用图种子(全部, 人设种子键, 表情爱用图配置.zhongZiShuLiang)
    if (种子.length === 0) return new Map<string, number>()
    const xianZai = Date.now()
    const 表 = new Map<string, BiaoQingAiYongQuanZhongXiang>()
    for (const 短名 of 种子) {
      表.set(短名, {
        quanZhong: 表情爱用图配置.zhongZiQuanZhong,
        shangCiShiKe: xianZai - 表情爱用图配置.banShuaiHaoMiao,
        lianXu: 0,
      })
    }
    进程内权重.set(jian, 表)
    for (const 短名 of 种子) {
      await 保存权重行(用户ID, 角色ID, 短名, 表情爱用图配置.zhongZiQuanZhong, xianZai - 表情爱用图配置.banShuaiHaoMiao)
    }
    debug日志.debug(RiZhiLeiXing, '按人设播下了爱用图种子', {
      xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, zhong_zi_shu: 种子.length },
    })
    return 读取爱用图权重(用户ID, 角色ID)
  } catch (cuoWu) {
    debug日志.warn(RiZhiLeiXing, '爱用图播种失败，本轮按无偏好处理', {
      xiang_qing: { yong_hu_id: 用户ID, jiao_se_id: 角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return new Map<string, number>()
  }
}

export async function 登记爱用图发送(
  用户ID: string,
  角色ID: string,
  短名: string,
): Promise<void> {
  const jianHua = typeof 短名 === 'string' ? 短名.trim() : ''
  if (jianHua === '') return
  const jian = 转状态键(用户ID, 角色ID)
  const 表 = 进程内权重.get(jian) ?? new Map<string, BiaoQingAiYongQuanZhongXiang>()
  const xianZai = Date.now()
  const 旧 = 表.get(jianHua)
  const 经过 = 旧 ? xianZai - 旧.shangCiShiKe : 0
  const 新权重 = 取整权重(
    累加爱用图权重(旧?.quanZhong ?? 表情爱用图配置.jiChuQuanZhong, 经过),
  )
  const 新连续 = 衰减连续次数(旧?.lianXu ?? 0, 经过) + 1
  表.set(jianHua, { quanZhong: 新权重, shangCiShiKe: xianZai, lianXu: 新连续 })
  进程内权重.set(jian, 表)
  await 保存权重行(用户ID, 角色ID, jianHua, 新权重, xianZai)
}
