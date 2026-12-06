import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { huoQuIo } from '../socket/io'
import { shanChuMeiTiWenJian } from './媒体存储'
import { debug日志 } from '../utils/debug日志'

export interface 注销收尾结果 {
  断开连接数: number
  删除媒体数: number
  清理Redis键数: number
}

const 用户键模式: ReadonlyArray<(用户ID: string) => string> = [
  (id) => `ai_yu_suan:${id}:*`,
  (id) => `ai_yu_suan_yu_jing:${id}:*`,
  (id) => `zhu_dong_sheng_tu:${id}:*`,
  (id) => `军师记录:${id}:*`,
  (id) => `军师哈希:${id}:*`,
  (id) => `军师指导状态:${id}:*`,
  (id) => `que_ren_jie_duan:${id}:*`,
  (id) => `hao_gan_du_ceng_you_zheng_fen:${id}:*`,
  (id) => `hao_gan_du_zeng_liang:${id}:*`,
  (id) => `guan_huai_wen_an:${id}:*`,
  (id) => `zhu_dong_guan_huai_yifa:${id}:*`,
  (id) => `dui_hua_zhai_yao_sheng_cheng_zhong:${id}:*`,
  (id) => `shen_jing_bing_dai_jie_suan:${id}:*`,
  (id) => `dai_que_ren_jiao_se:${id}*`,
  (id) => `biao_qing_bao_xian_liu:${id}|*`,
  (id) => `biao_qing_bao_du:${id}|*`,
  (id) => `biao_qing_bao_quan_zhong:${id}|*`,
]

async function 扫描删键(模式: string): Promise<number> {
  let 游标 = '0'
  let 删除数 = 0
  do {
    const [下一个游标, 键们] = await redis.scan(游标, 'MATCH', 模式, 'COUNT', 200)
    游标 = 下一个游标
    if (键们.length > 0) {
      删除数 += await redis.del(...键们)
    }
  } while (游标 !== '0')
  return 删除数
}

async function 清用户Redis键(用户ID: string): Promise<number> {
  let 删除数 = 0
  for (const 模式 of 用户键模式) {
    删除数 += await 扫描删键(模式(用户ID))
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
