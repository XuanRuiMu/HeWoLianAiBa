if (process.env.XU_KE_ZHEN_SHI_WAI_HU !== 'true') throw new Error('全链路实测脚本仅允许在显式许可真实外呼的独立进程中运行')
if ((process.env.NODE_ENV || '').toLowerCase() === 'production') throw new Error('全链路实测脚本禁止连接生产环境')

import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Client } from 'pg'
import type { Server } from 'socket.io'
import { 数据库 } from '../src/数据库'
import { redis } from '../src/redis'
import { AI回复调度器 } from '../src/services/AI回复调度器'
import { huoQuAIJiaoSeXinXi, huoQuZuiJinDuiHuaLiShi } from '../src/services/AI输入准备'
import { huoQuWanZhengHaoGanDu } from '../src/services/好感度'
import { huoQuChongTuXinXi } from '../src/services/冲突弧'
import { duQuDangQianXinQing } from '../src/services/当前心情'
import { huoQuShiJianChangJingWenBen } from '../src/config/时间场景配置'
import { 获取未兑现承诺 } from '../src/services/承诺兑现'
import { jieXiDirectorXiangYing } from '../src/services/Director'
import { dingYueRiZhi } from '../src/utils/日志订阅'
import type { 对话块, 对话消息, 调用结果 } from '../src/utils/通用模型调用'

const 真实Date = Date
const 固定时刻 = 真实Date.parse('2026-12-01T18:56:30+08:00')
class 实测时钟 extends 真实Date {
  constructor(...canShu: unknown[]) {
    if (canShu.length === 0) super(固定时刻)
    else super(...(canShu as [string]))
  }
  static now(): number {
    return 固定时刻
  }
}
;(globalThis as unknown as { Date: typeof Date }).Date = 实测时钟 as unknown as typeof Date

const 测试标记 = '经期压测_临时'
const 用户ID = randomUUID()
const 角色ID = randomUUID()
const 源角色ID = '55cd46ec-3c97-4d93-9030-1c3cb857ce98'
const 用户手机号 = '+8613900009999'
const 场景日期 = '2026-12-01'
const 输出目录 = resolve(__dirname, '实测输出')
const 运行标记 = `${真实Date.now()}`

interface 调用记录 {
  序号: number
  模型类型: string
  开始时刻: string
  耗时毫秒: number
  输入: Array<{ jiaoSe: string; neiRong: string }>
  返回内容: string
  返回思考: string | null
  实际模型: string | null
  用量: unknown
  错误: string | null
}

interface 事件记录 {
  序号: number
  事件: string
  房间: string
  载荷: unknown
}

const 调用记录: 调用记录[] = []
const 事件记录: 事件记录[] = []
const 日志记录: Array<{ 级别: string; 类型: string; 内容: string; 详情: unknown }> = []

function 文本化(neiRong: string | 对话块[]): string {
  if (typeof neiRong === 'string') return neiRong
  return neiRong
    .map((kuai) => (kuai.type === 'input_text' ? kuai.text : '[图片块]'))
    .join('\n')
}

const 模型模块 = require('../src/utils/通用模型调用') as {
  按配置调用: (
    模型类型: string,
    xiaoXi: 对话消息[],
    shangXiaWen?: unknown,
    waiBuXinHao?: AbortSignal,
  ) => Promise<调用结果>
}
const 原始按配置调用 = 模型模块.按配置调用

模型模块.按配置调用 = async (模型类型, xiaoXi, shangXiaWen, waiBuXinHao) => {
  const 序号 = 调用记录.length + 1
  const 开始 = 真实Date.now()
  const 输入 = xiaoXi.map((xiang) => ({ jiaoSe: xiang.jiaoSe, neiRong: 文本化(xiang.neiRong) }))
  try {
    const 结果 = await 原始按配置调用(模型类型, xiaoXi, shangXiaWen, waiBuXinHao)
    调用记录.push({
      序号,
      模型类型,
      开始时刻: new 真实Date(开始).toISOString(),
      耗时毫秒: 真实Date.now() - 开始,
      输入,
      返回内容: 结果.neiRong,
      返回思考: 结果.siKaoNeiRong ?? null,
      实际模型: 结果.moXing ?? null,
      用量: 结果.shiYongLiang ?? null,
      错误: null,
    })
    return 结果
  } catch (cuoWu) {
    调用记录.push({
      序号,
      模型类型,
      开始时刻: new 真实Date(开始).toISOString(),
      耗时毫秒: 真实Date.now() - 开始,
      输入,
      返回内容: '',
      返回思考: null,
      实际模型: null,
      用量: null,
      错误: cuoWu instanceof Error ? cuoWu.message : String(cuoWu),
    })
    throw cuoWu
  }
}

dingYueRiZhi((tiaoMu) => {
  日志记录.push({
    级别: tiaoMu.ji_bie,
    类型: tiaoMu.lei_xing,
    内容: tiaoMu.xiao_xi,
    详情: tiaoMu.xiang_qing ?? null,
  })
})

const 假Socket = {
  to(房间: string) {
    return {
      emit(事件: string, 载荷: unknown) {
        事件记录.push({ 序号: 事件记录.length + 1, 事件, 房间, 载荷 })
      },
    }
  },
} as unknown as Server

async function 克隆行(
  客户端: Client,
  表名: string,
  源主键值: string,
  覆盖: Record<string, unknown>,
): Promise<void> {
  const 列结果 = await 客户端.query(
    `SELECT column_name FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position`,
    [表名],
  )
  const 列 = 列结果.rows.map((行) => String(行.column_name))
  const 参数值: unknown[] = []
  const 表达式 = 列.map((名) => {
    if (Object.prototype.hasOwnProperty.call(覆盖, 名)) {
      参数值.push(覆盖[名])
      return `$${参数值.length}`
    }
    return `"${名}"`
  })
  参数值.push(源主键值)
  await 客户端.query(
    `INSERT INTO "${表名}" (${列.map((名) => `"${名}"`).join(',')}) SELECT ${表达式.join(',')} FROM "${表名}" WHERE "ID" = $${参数值.length}`,
    参数值,
  )
}

async function 删除测试数据(客户端: Client): Promise<Array<{ 表: string; 列: string; 行数: number }>> {
  const 结果: Array<{ 表: string; 列: string; 行数: number }> = []
  const 列信息 = await 客户端.query(
    `SELECT table_name, column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND column_name IN ('用户ID', '角色ID') ORDER BY table_name, column_name`,
  )
  for (const 行 of 列信息.rows) {
    const 表 = String(行.table_name)
    const 列 = String(行.column_name)
    if (表 === '用户' || 表 === '角色') continue
    const 目标 = 列 === '用户ID' ? 用户ID : 角色ID
    try {
      const 删除 = await 客户端.query(`DELETE FROM "${表}" WHERE "${列}"::text = $1`, [目标])
      if ((删除.rowCount ?? 0) > 0) 结果.push({ 表, 列, 行数: 删除.rowCount ?? 0 })
    } catch {
      continue
    }
  }
  const 删用户 = await 客户端.query(`DELETE FROM "用户" WHERE "ID" = $1`, [用户ID])
  if ((删用户.rowCount ?? 0) > 0) 结果.push({ 表: '用户', 列: 'ID', 行数: 删用户.rowCount ?? 0 })
  const 删角色 = await 客户端.query(`DELETE FROM "角色" WHERE "ID" = $1`, [角色ID])
  if ((删角色.rowCount ?? 0) > 0) 结果.push({ 表: '角色', 列: 'ID', 行数: 删角色.rowCount ?? 0 })
  return 结果
}

async function 主流程(): Promise<void> {
  const 客户端 = new Client({ connectionString: process.env.DATABASE_URL })
  await 客户端.connect()
  const 快照: Record<string, unknown> = {}
  let 清理结果: Array<{ 表: string; 列: string; 行数: number }> = []
  let 驱动消息ID = ''
  const 主流程开始 = 真实Date.now()

  try {
    await 克隆行(客户端, '用户', '0068231c-fdfe-40f1-a465-7b5d994bf3be', {
      ID: 用户ID,
      手机号: 用户手机号,
      用户名: `${测试标记}_玩家`,
      昵称: `${测试标记}_玩家`,
      活跃角色ID: 角色ID,
      管理员: false,
      审核员: false,
      运营: false,
      测试: true,
      时区: 'Asia/Shanghai',
      公开编号: `YH${运行标记.slice(-16).toUpperCase().padStart(16, '0')}`,
    })
    await 克隆行(客户端, '角色', 源角色ID, {
      ID: 角色ID,
      用户ID: 用户ID,
      微信昵称: '沈清漪',
      公开编号: `TEST-${运行标记}`,
    })

    await 客户端.query(
      `INSERT INTO "好感度" ("用户ID","角色ID","信任度","亲密度","趣味度","关怀度","总分","关系阶段","互动次数","最后互动时间","创建时间","冲突状态","冲突升级计数")
       VALUES ($1,$2,240,160,100,100,600,'好友',86,$3,$4,'wu',0)`,
      [用户ID, 角色ID, `2026-12-01T18:56:00+08:00`, `2026-11-20T09:00:00+08:00`],
    )

    const 消息定义 = [
      { 内容: '今天中午一起吃饭吗？', 发送者: 'yonghu', 时间: `${场景日期}T10:23:00+08:00`, 已读: true },
      { 内容: '好啊。', 发送者: 'jiaose', 时间: `${场景日期}T10:23:40+08:00`, 已读: true },
      { 内容: '走吧，去吃饭。', 发送者: 'yonghu', 时间: `${场景日期}T18:56:00+08:00`, 已读: false },
    ]
    for (const 条 of 消息定义) {
      const 消息ID = randomUUID()
      if (条.发送者 === 'yonghu') 驱动消息ID = 消息ID
      await 客户端.query(
        `INSERT INTO "消息" ("ID","用户ID","角色ID","内容","发送者","类型","已读","已撤回","创建时间")
         VALUES ($1,$2,$3,$4,$5,'wenben',$6,false,$7)`,
        [消息ID, 用户ID, 角色ID, 条.内容, 条.发送者, 条.已读, 条.时间],
      )
    }

    快照.造数据 = {
      用户ID,
      角色ID,
      源角色ID,
      场景日期,
      固定现在: new Date().toISOString(),
      驱动消息ID,
    }

    快照.状态读取 = {
      角色: await huoQuAIJiaoSeXinXi(角色ID),
      好感度: await huoQuWanZhengHaoGanDu(用户ID, 角色ID),
      心情: await duQuDangQianXinQing(角色ID),
      冲突: await huoQuChongTuXinXi(用户ID, 角色ID),
      时段场景: huoQuShiJianChangJingWenBen(),
      未兑现承诺: await 获取未兑现承诺(用户ID, 角色ID),
      历史条数: (await huoQuZuiJinDuiHuaLiShi(用户ID, 角色ID)).length,
      历史: await huoQuZuiJinDuiHuaLiShi(用户ID, 角色ID),
    }

    const 调度器 = new AI回复调度器(角色ID, 用户ID, 'I', 假Socket, 0)
    await 调度器.处理用户消息(驱动消息ID)

    const 等待上限 = 真实Date.now() + 300000
    let 最后活动 = 真实Date.now()
    let 观察调用数 = 调用记录.length
    while (真实Date.now() < 等待上限) {
      await new Promise((解决) => setTimeout(解决, 500))
      if (调用记录.length !== 观察调用数) {
        观察调用数 = 调用记录.length
        最后活动 = 真实Date.now()
      }
      const 已回复 = 事件记录.some((事件) => 事件.事件 === '角色回复')
      if (已回复 && 真实Date.now() - 最后活动 > 25000) break
    }
    快照.等待超时 = !事件记录.some((事件) => 事件.事件 === '角色回复')

    快照.运行耗时毫秒 = 真实Date.now() - 主流程开始
    快照.模型调用 = 调用记录
    快照.Director解析 = (() => {
      const 导演 = 调用记录.find((记录) => 记录.模型类型 === 'DaoYan')
      if (!导演 || 导演.错误) return null
      return jieXiDirectorXiangYing(导演.返回内容)
    })()
    快照.事件 = 事件记录
    快照.日志 = 日志记录

    快照.落库 = {
      消息: (await 客户端.query(
        `SELECT "ID","内容","发送者","类型","创建时间" FROM "消息" WHERE "角色ID" = $1 ORDER BY "创建时间"`,
        [角色ID],
      )).rows,
      好感度: (await 客户端.query(`SELECT * FROM "好感度" WHERE "角色ID" = $1`, [角色ID])).rows,
      好感度变化历史: (await 客户端.query(`SELECT * FROM "好感度变化历史" WHERE "角色ID" = $1`, [角色ID]).catch(() => ({ rows: [] }))).rows,
      LLM用量: (await 客户端.query(`SELECT * FROM "LLM用量" WHERE "用户ID" = $1`, [用户ID]).catch(() => ({ rows: [] }))).rows,
      思考记录: (await 客户端.query(`SELECT * FROM "思考记录" WHERE "用户ID" = $1`, [用户ID]).catch(() => ({ rows: [] }))).rows,
      日程: (await 客户端.query(`SELECT * FROM "角色日程" WHERE "角色ID" = $1`, [角色ID])).rows,
      对话摘要: (await 客户端.query(`SELECT * FROM "对话摘要" WHERE "角色ID" = $1`, [角色ID])).rows,
    }
  } finally {
    清理结果 = await 删除测试数据(客户端)
    快照.清理 = 清理结果
    await 客户端.end()
    await new Promise<void>((解决) => {
      数据库.end().then(() => 解决()).catch(() => 解决())
    })
    redis.disconnect()
  }

  const 时间戳 = new 真实Date().toISOString().replace(/[:.]/g, '-')
  mkdirSync(输出目录, { recursive: true })
  const JSON路径 = resolve(输出目录, `全链路实测600好感-${时间戳}.json`)
  writeFileSync(JSON路径, JSON.stringify(快照, null, 2), 'utf8')
  const 文本路径 = resolve(输出目录, `全链路实测600好感-${时间戳}.md`)
  writeFileSync(文本路径, 渲染报告(快照), 'utf8')
  console.log(`JSON=${JSON路径}`)
  console.log(`MD=${文本路径}`)
  console.log(`清理=${JSON.stringify(清理结果)}`)
}

function 渲染报告(快照: Record<string, unknown>): string {
  const 调用 = (快照.模型调用 as 调用记录[]) ?? []
  const 日志 = (快照.日志 as Array<{ 级别: string; 类型: string; 内容: string; 详情: unknown }>) ?? []
  const 事件 = (快照.事件 as 事件记录[]) ?? []
  const 落库 = (快照.落库 as Record<string, Array<Record<string, unknown>>>) ?? {}
  const 行: string[] = []
  const 输出 = (值: unknown): void => {
    行.push(typeof 值 === 'string' ? 值 : JSON.stringify(值, null, 2))
  }

  行.push('# 全链路实测报告：600 好感 / 隔八小时的一条消息')
  行.push('')
  行.push('## 1. 运行条件')
  输出(快照.造数据)
  行.push('')
  行.push('## 2. 状态读取快照（本轮开始前）')
  输出(快照.状态读取)
  行.push('')
  行.push('## 3. 模型调用一览')
  输出(调用.map((记录) => ({
    序号: 记录.序号,
    模型类型: 记录.模型类型,
    耗时毫秒: 记录.耗时毫秒,
    实际模型: 记录.实际模型,
    输入段数: 记录.输入.length,
    输入字符数: 记录.输入.reduce((和, 段) => 和 + 段.neiRong.length, 0),
    返回字符数: 记录.返回内容.length,
    错误: 记录.错误,
  })))
  行.push('')
  for (const 类型 of ['DaoYan', 'XieShou']) {
    const 记录 = 调用.find((项) => 项.模型类型 === 类型)
    行.push(`## 4. ${类型 === 'DaoYan' ? 'Director（导演）' : 'Writer（写手）'} 完整输入`)
    if (!记录) {
      行.push('本轮没有这条调用')
      continue
    }
    for (const [序号, 段] of 记录.输入.entries()) {
      行.push(`### 第 ${序号 + 1} 段（${段.jiaoSe}）`)
      行.push('```text')
      行.push(段.neiRong)
      行.push('```')
    }
    行.push(`### ${类型 === 'DaoYan' ? 'Director' : 'Writer'} 模型原始返回`)
    行.push('```text')
    行.push(记录.返回内容)
    行.push('```')
    if (记录.返回思考) {
      行.push(`### ${类型} 思考内容`)
      行.push('```text')
      行.push(记录.返回思考)
      行.push('```')
    }
    行.push(`耗时：${记录.耗时毫秒} 毫秒；实际模型：${记录.实际模型 ?? '未知'}；错误：${记录.错误 ?? '无'}`)
    行.push('')
  }
  行.push('## 5. Director 解析后策略')
  输出(快照.Director解析)
  行.push('')
  行.push('## 6. 其它模型调用原始返回')
  for (const 记录 of 调用.filter((项) => 项.模型类型 !== 'DaoYan' && 项.模型类型 !== 'XieShou')) {
    行.push(`### ${记录.模型类型}（第 ${记录.序号} 次）`)
    for (const 段 of 记录.输入) {
      行.push('```text')
      行.push(段.neiRong)
      行.push('```')
    }
    行.push('```text')
    行.push(记录.返回内容)
    行.push('```')
  }
  行.push('')
  行.push('## 7. 落库结果')
  输出(落库)
  行.push('')
  行.push('## 8. socket 推送事件')
  输出(事件)
  行.push('')
  行.push('## 9. 运行日志')
  for (const 项 of 日志) {
    行.push(`- [${项.级别}] ${项.类型}：${项.内容} ${项.详情 ? JSON.stringify(项.详情) : ''}`)
  }
  行.push('')
  行.push('## 10. 清理')
  输出(快照.清理)
  行.push('')
  return 行.join('\n')
}

主流程()
  .then(() => process.exit(0))
  .catch((错误) => {
    console.error('实测失败：', 错误)
    process.exit(1)
  })
