#!/usr/bin/env node
// 一次性运维脚本：清理历史「注销_」墓碑账号（账号库 + 项目库镜像 + GTA6 用户编号镜像）。
//
// 预演（默认，只读）：
//   node HouDuan/scripts/清理注销墓碑.js
// 真正执行（必须显式给出已存在的物理备份文件）：
//   node HouDuan/scripts/清理注销墓碑.js --执行 --备份已存在=总控制台/本地数据库/备份/xxx.dump
//
// 连接串默认取 HouDuan/.env 的 DATABASE_URL（项目库），账号库与游戏库只换库名；
// 可用环境变量 账号库连接 / 游戏库连接 / 项目库连接 覆盖。
// 删除顺序：项目库镜像 → GTA6 用户编号镜像 → 账号库 用户（三库级联各自清子表）。

const fs = require('fs')
const path = require('path')
const { Client } = require('pg')

const 仓库根 = path.resolve(__dirname, '../..')
const 环境文件 = path.join(仓库根, 'HouDuan/.env')

function 读环境(文件, 键) {
  if (!fs.existsSync(文件)) return undefined
  const 行 = fs.readFileSync(文件, 'utf8').split(/\r?\n/).find((l) => l.startsWith(键 + '='))
  return 行 ? 行.slice(键.length + 1) : undefined
}

function 换库名(连接串, 库名) {
  const 位置 = 连接串.lastIndexOf('/')
  return 连接串.slice(0, 位置 + 1) + 库名
}

const 项目库连接 = process.env.项目库连接 || 读环境(环境文件, 'DATABASE_URL')
if (!项目库连接) {
  console.error('缺少 DATABASE_URL（HouDuan/.env 或环境变量 项目库连接）')
  process.exit(1)
}
const 账号库连接 = process.env.账号库连接 || 换库名(项目库连接, 'RanShaoZhiYun')
const 游戏库连接 = process.env.游戏库连接 || 换库名(项目库连接, 'GTA6')

const 参数 = process.argv.slice(2)
const 执行 = 参数.includes('--执行')
const 备份参数 = 参数.find((项) => 项.startsWith('--备份已存在='))
const 备份路径 = 备份参数 ? 备份参数.slice('--备份已存在='.length) : ''
const 备份就绪 = 备份路径 !== '' ? fs.existsSync(path.resolve(仓库根, 备份路径)) : process.env.BEI_FEN_YI_CUN_ZAI === '1'

async function 连接(串, 名称) {
  const 客户端 = new Client({ connectionString: 串 })
  await 客户端.connect()
  console.log(`已连接 ${名称}`)
  return 客户端
}

async function 取墓碑(客户端) {
  const 结果 = await 客户端.query(
    `SELECT "ID", "手机号", "用户名" FROM "用户" WHERE "手机号" LIKE '注销\\_%' ORDER BY "ID"`,
  )
  return 结果.rows
}

async function 计数(客户端, 语句, 参数值) {
  const 结果 = await 客户端.query(语句, 参数值)
  return Number(结果.rows[0]?.['c'] ?? 0)
}

async function main() {
  const 账号库 = await 连接(账号库连接, '账号库 RanShaoZhiYun')
  try {
    const 墓碑 = await 取墓碑(账号库)
    const ID们 = 墓碑.map((行) => 行.ID)
    console.log(`\n账号库墓碑 ${ID们.length} 个：`)
    for (const 行 of 墓碑) console.log(`  ${行.ID}  ${行.手机号}  ${行.用户名 ?? ''}`)

    const 项目库 = await 连接(项目库连接, '项目库 HeWoLianAiBa')
    const 游戏库 = await 连接(游戏库连接, '游戏库 GTA6')
    try {
      let 项目镜像 = 0
      let 游戏镜像 = 0
      if (ID们.length > 0) {
        项目镜像 = await 计数(项目库, `SELECT count(*)::text AS c FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [ID们])
        游戏镜像 = await 计数(游戏库, `SELECT count(*)::text AS c FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [ID们])
      }
      console.log(`\n将删除：账号库 用户 ${ID们.length} 行（级联 好友申请/账号封禁/协议留痕/账号公开设置/账号权限）`)
      console.log(`        项目库 用户编号 ${项目镜像} 行（级联 角色/消息/媒体文件/好感度 等项目数据）`)
      console.log(`        GTA6   用户编号 ${游戏镜像} 行（级联 GTA6 在线状态/玩家反馈/玩家存档）`)

      if (ID们.length === 0) {
        console.log('\n没有需要清理的墓碑账号。')
        return
      }
      if (!执行) {
        console.log('\n这是预演，未改动任何数据。确认后加 --执行 --备份已存在=<备份文件> 真正执行。')
        return
      }
      if (!备份就绪) {
        console.error('\n拒绝执行：未确认物理备份已存在。请先 pg_dump 三库，再用 --备份已存在=<路径> 指出备份文件。')
        process.exitCode = 1
        return
      }

      console.log('\n开始执行...')
      await 项目库.query('BEGIN')
      const 项目删除 = await 项目库.query(`DELETE FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [ID们])
      await 项目库.query('COMMIT')
      console.log(`项目库 用户编号 已删 ${项目删除.rowCount} 行`)

      await 游戏库.query('BEGIN')
      const 游戏删除 = await 游戏库.query(`DELETE FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [ID们])
      await 游戏库.query('COMMIT')
      console.log(`GTA6 用户编号 已删 ${游戏删除.rowCount} 行`)

      await 账号库.query('BEGIN')
      const 账号删除 = await 账号库.query(`DELETE FROM "用户" WHERE "ID" = ANY($1::uuid[])`, [ID们])
      await 账号库.query('COMMIT')
      console.log(`账号库 用户 已删 ${账号删除.rowCount} 行`)

      const 剩余 = await 计数(账号库, `SELECT count(*)::text AS c FROM "用户" WHERE "手机号" LIKE '注销\\_%'`)
      console.log(`\n复检：账号库剩余墓碑 ${剩余} 个`)
    } finally {
      await 项目库.end()
      await 游戏库.end()
    }
  } finally {
    await 账号库.end()
  }
}

main().catch((错误) => {
  console.error('清理失败:', 错误 instanceof Error ? 错误.message : String(错误))
  process.exitCode = 1
})
