import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { huoQuIo } from '../socket/io'
import { shanChuMeiTiWenJian } from './媒体存储'
import { debug日志 } from '../utils/debug日志'
import { 用户键模式 } from '../config/用户缓存键'

export interface 注销收尾结果 {
  断开连接数: number
  删除媒体数: number
  清理Redis键数: number
}

const 扫描每批数量 = 200
const 补扫最多轮数 = 20

async function 扫描删键(模式: string): Promise<number> {
  let 删除数 = 0
  for (let 轮 = 0; 轮 < 补扫最多轮数; 轮 += 1) {
    let 游标 = '0'
    let 本轮删除 = 0
    do {
      const [下一个游标, 键们] = await redis.scan(游标, 'MATCH', 模式, 'COUNT', 扫描每批数量)
      游标 = 下一个游标
      if (键们.length > 0) {
        本轮删除 += await redis.del(...键们)
      }
    } while (游标 !== '0')
    删除数 += 本轮删除
    if (本轮删除 === 0) break
  }
  return 删除数
}

async function 清用户Redis键(用户ID: string): Promise<number> {
  let 删除数 = 0
  for (const 模式 of 用户键模式(用户ID)) {
    删除数 += await 扫描删键(模式)
  }
  return 删除数
}

async function 删除媒体文件(待删媒体: readonly string[]): Promise<number> {
  let 删除数 = 0
  for (const sha256 of 待删媒体) {
    const 他处引用 = await 数据库.query(`SELECT 1 FROM "媒体文件" WHERE "SHA256" = $1 LIMIT 1`, [sha256])
    if (他处引用.rows.length > 0) continue
    await shanChuMeiTiWenJian(sha256)
    删除数 += 1
  }
  return 删除数
}

async function 断开用户连接(用户ID: string): Promise<number> {
  const io = huoQuIo()
  if (!io) return 0
  const 连接们 = await io.in(用户ID).fetchSockets()
  for (const 连接 of 连接们) {
    连接.disconnect(true)
  }
  return 连接们.length
}

export async function 执行注销收尾(
  用户ID: string,
  待删媒体: readonly string[],
): Promise<注销收尾结果> {
  const 结果: 注销收尾结果 = { 断开连接数: 0, 删除媒体数: 0, 清理Redis键数: 0 }
  try {
    结果.断开连接数 = await 断开用户连接(用户ID)
  } catch (错误) {
    debug日志.warn('账号事件', '注销收尾断开连接失败', {
      xiang_qing: { yong_hu_id: 用户ID, cuo_wu: String(错误).slice(0, 200) },
    })
  }
  try {
    结果.删除媒体数 = await 删除媒体文件(待删媒体)
  } catch (错误) {
    debug日志.warn('账号事件', '注销收尾删除媒体失败', {
      xiang_qing: { yong_hu_id: 用户ID, cuo_wu: String(错误).slice(0, 200) },
    })
  }
  try {
    结果.清理Redis键数 = await 清用户Redis键(用户ID)
  } catch (错误) {
    debug日志.warn('账号事件', '注销收尾清理Redis失败', {
      xiang_qing: { yong_hu_id: 用户ID, cuo_wu: String(错误).slice(0, 200) },
    })
  }
  return 结果
}
