#!/usr/bin/env node
const fs = require('fs')
const path = require('path')
const { Client } = require('pg')
const Redis = require('ioredis')
const 账号包 = require('@ranshaozhiyun/zhanghao')

const 仓库根 = path.resolve(__dirname, '../..')
const 环境文件 = path.join(仓库根, 'HouDuan/.env')

function 读环境(文件, 键) {
  if (!fs.existsSync(文件)) return undefined
  const 行 = fs.readFileSync(文件, 'utf8').split(/\r?\n/).find((行) => 行.startsWith(键 + '='))
  return 行 ? 行.slice(键.length + 1) : undefined
}

function 换库名(连接串, 库名) {
  const 位置 = 连接串.lastIndexOf('/')
  return 连接串.slice(0, 位置 + 1) + 库名
}

const 参数 = process.argv.slice(2)
function 取参数(名) {
  const 项 = 参数.find((值) => 值.startsWith(`--${名}=`))
  return 项 ? 项.slice(名.length + 3) : ''
}

const 执行 = 参数.includes('--执行')
const 备份参数 = 参数.find((项) => 项.startsWith('--备份已存在='))
const 备份路径 = 备份参数 ? 备份参数.slice('--备份已存在='.length) : ''
const 备份就绪 = 备份路径 !== '' ? fs.existsSync(path.resolve(仓库根, 备份路径)) : process.env.BEI_FEN_YI_CUN_ZAI === '1'

const 项目库连接 = process.env.项目库连接 || 读环境(环境文件, 'DATABASE_URL')
const 账号库名 = 取参数('账号库') || process.env.账号库名 || 读环境(环境文件, '账号库名')
const 游戏库名 = 取参数('游戏库') || process.env.游戏库名 || 读环境(环境文件, '游戏库名')
const redis连接 = process.env.REDIS_URL || 读环境(环境文件, 'REDIS_URL')

if (!项目库连接) {
  console.error('缺少 DATABASE_URL（HouDuan/.env 或环境变量 项目库连接）')
  process.exit(1)
}
if (!账号库名 || !游戏库名) {
  console.error('缺少库名：用 --账号库=<名> --游戏库=<名> 或环境变量 账号库名 / 游戏库名 指定，不再内置库名')
  process.exit(1)
}
if (!redis连接) {
  console.error('缺少 REDIS_URL（HouDuan/.env 或环境变量 REDIS_URL）')
  process.exit(1)
}

const 账号库连接 = process.env.账号库连接 || 换库名(项目库连接, 账号库名)
const 游戏库连接 = process.env.游戏库连接 || 换库名(项目库连接, 游戏库名)

let 媒体工具
try {
  媒体工具 = require(path.join(仓库根, 'HouDuan/dist/utils/媒体文件.js'))
} catch {
  console.error('缺少 HouDuan/dist/utils/媒体文件.js，先在 HouDuan 执行 npm run build')
  process.exit(1)
}

const Sha256GeShi = /^[0-9a-f]{64}$/i
const 媒体根 = 媒体工具.媒体根目录()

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

async function 取无主镜像(客户端) {
  const 结果 = await 客户端.query(
    `SELECT m."ID" FROM "用户编号" m
      WHERE NOT EXISTS (SELECT 1 FROM "用户" u WHERE u."ID" = m."ID")
      ORDER BY m."ID"`,
  )
  return 结果.rows.map((行) => 行.ID)
}

function 列盘上文件() {
  if (!fs.existsSync(媒体根)) return []
  const 结果 = []
  for (const 子目录 of fs.readdirSync(媒体根, { withFileTypes: true })) {
    if (!子目录.isDirectory() || 子目录.name === 'tmp') continue
    for (const 文件 of fs.readdirSync(path.join(媒体根, 子目录.name), { withFileTypes: true })) {
      if (!文件.isFile() || !Sha256GeShi.test(文件.name)) continue
      结果.push(文件.name.toLowerCase())
    }
  }
  return 结果
}

function 转正则(模式) {
  const 转义 = 模式.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${转义}$`)
}

async function 取命中键(redis, 模式) {
  const 命中 = []
  let 游标 = '0'
  do {
    const [下一游标, 键们] = await redis.scan(游标, 'MATCH', 模式, 'COUNT', 扫描每批数量)
    游标 = 下一游标
    for (const 键 of 键们) if (转正则(模式).test(键)) 命中.push(键)
  } while (游标 !== '0')
  return 命中
}

function 手机号键候选模式() {
  const 前 = 账号包.手机号键前缀
  return [
    `${前.短信日配额}*`,
    `${前.登录失败}*`,
    `${前.发送间隔}*`,
    `${前.手机号限流}*`,
    `${前.验证码}*`,
    `${前.验证码错误}*`,
    `${前.注册失败次数}shouji:*`,
  ]
}

function 提取手机号(键) {
  const 前 = 账号包.手机号键前缀
  if (键.startsWith(前.短信日配额)) return 键.slice(前.短信日配额.length).split(':')[0]
  if (键.startsWith(前.注册失败次数)) return 键.slice(前.注册失败次数.length + 'shouji:'.length)
  if (键.startsWith(前.验证码错误)) return 键.slice(前.验证码错误.length).split(':').slice(1).join(':')
  if (键.startsWith(前.验证码)) return 键.slice(前.验证码.length).split(':').slice(1).join(':')
  for (const 前缀 of [前.登录失败, 前.发送间隔, 前.手机号限流]) {
    if (键.startsWith(前缀)) return 键.slice(前缀.length)
  }
  return ''
}

async function 取无主手机号键(redis, 存活手机号) {
  const 无主 = []
  for (const 模式 of 手机号键候选模式()) {
    for (const 键 of await 取命中键(redis, 模式)) {
      const 手机号 = 提取手机号(键)
      if (手机号 && !存活手机号.has(手机号)) 无主.push(键)
    }
  }
  return [...new Set(无主)]
}

const 扫描每批数量 = 200
const 补扫最多轮数 = 20

async function 扫描删键(redis, 模式) {
  let 删除数 = 0
  for (let 轮 = 0; 轮 < 补扫最多轮数; 轮 += 1) {
    let 游标 = '0'
    let 本轮 = 0
    do {
      const [下一游标, 键们] = await redis.scan(游标, 'MATCH', 模式, 'COUNT', 扫描每批数量)
      游标 = 下一游标
      if (键们.length > 0) 本轮 += await redis.del(...键们)
    } while (游标 !== '0')
    删除数 += 本轮
    if (本轮 === 0) break
  }
  return 删除数
}

async function main() {
  const 账号库 = await 连接(账号库连接, `账号库 ${账号库名}`)
  const redis = new Redis(redis连接, { maxRetriesPerRequest: 3 })
  try {
    const 墓碑 = await 取墓碑(账号库)
    const ID们 = 墓碑.map((行) => 行.ID)
    const 手机号们 = [...new Set(墓碑.map((行) => 行.手机号))]
    console.log(`\n账号库墓碑 ${ID们.length} 个（手机号 ${手机号们.length} 个）：`)
    for (const 行 of 墓碑) console.log(`  ${行.ID}  ${行.手机号}  ${行.用户名 ?? ''}`)

    const 项目库 = await 连接(项目库连接, '项目库')
    const 游戏库 = await 连接(游戏库连接, `游戏库 ${游戏库名}`)
    try {
      const 项目无主 = await 取无主镜像(项目库)
      const 游戏无主 = await 取无主镜像(游戏库)
      const 项目墓碑镜像 = ID们.length
        ? await 计数(项目库, `SELECT count(*)::text AS c FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [ID们])
        : 0
      const 游戏墓碑镜像 = ID们.length
        ? await 计数(游戏库, `SELECT count(*)::text AS c FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [ID们])
        : 0

      let 待删媒体 = []
      let 库内SHA = []
      if (ID们.length > 0) {
        const 引用 = await 项目库.query(
          `SELECT DISTINCT "SHA256" AS sha FROM "媒体文件"
            WHERE "上传者ID" = ANY($1::uuid[])
              AND NOT EXISTS (
                SELECT 1 FROM "媒体文件" 其他
                 WHERE 其他."SHA256" = "媒体文件"."SHA256"
                   AND (其他."上传者ID" IS NULL OR NOT (其他."上传者ID" = ANY($1::uuid[])))
              )`,
          [ID们],
        )
        待删媒体 = 引用.rows.map((行) => String(行.sha).toLowerCase()).filter((sha) => Sha256GeShi.test(sha))
      }
      const 全部SHA = await 项目库.query(`SELECT DISTINCT "SHA256" AS sha FROM "媒体文件"`)
      库内SHA = 全部SHA.rows.map((行) => String(行.sha).toLowerCase())
      const 盘上 = 列盘上文件()
      const 库内集 = new Set(库内SHA)
      const 盘上孤儿 = 盘上.filter((sha) => !库内集.has(sha))

      const redis键 = new Set()
      for (const 手机号 of 手机号们) {
        for (const 模式 of 账号包.手机号键模式(手机号)) {
          for (const 键 of await 取命中键(redis, 模式)) redis键.add(键)
        }
      }

      const 存活手机号 = new Set(
        (await 账号库.query(`SELECT "手机号" FROM "用户"`)).rows.map((行) => String(行.手机号)),
      )
      const 无主手机号键 = (await 取无主手机号键(redis, 存活手机号)).filter((键) => !redis键.has(键))

      console.log(`\n将删除：`)
      console.log(`  账号库 用户 ${ID们.length} 行（级联 好友申请/账号封禁/协议留痕/账号公开设置/账号权限）`)
      console.log(`  项目库 用户编号 墓碑镜像 ${项目墓碑镜像} 行；无主镜像 ${项目无主.length} 行`)
      console.log(`  游戏库 用户编号 墓碑镜像 ${游戏墓碑镜像} 行；无主镜像 ${游戏无主.length} 行`)
      console.log(`  磁盘 墓碑用户媒体 ${待删媒体.length} 个：${待删媒体.join(' ') || '无'}`)
      console.log(`  磁盘 孤儿文件（库内无 SHA 记录）${盘上孤儿.length} 个：${盘上孤儿.join(' ') || '无'}`)
      console.log(`  Redis 墓碑手机号键 ${redis键.size} 个：${[...redis键].join(' ') || '无'}`)
      console.log(`  Redis 无主手机号键（手机号已无账号）${无主手机号键.length} 个：${无主手机号键.join(' ') || '无'}`)

      const 无事可做 =
        ID们.length === 0 &&
        项目无主.length === 0 &&
        游戏无主.length === 0 &&
        待删媒体.length === 0 &&
        盘上孤儿.length === 0 &&
        redis键.size === 0 &&
        无主手机号键.length === 0
      if (无事可做) {
        console.log('\n没有需要清理的存量。')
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
      let 删盘数 = 0
      for (const sha of 待删媒体) {
        if (await 媒体工具.删除媒体文件(sha)) 删盘数 += 1
      }
      for (const sha of 盘上孤儿) {
        if (await 媒体工具.删除媒体文件(sha)) 删盘数 += 1
      }
      console.log(`磁盘 已删 ${删盘数} 个文件`)

      await 项目库.query('BEGIN')
      const 项目墓碑删除 = ID们.length
        ? await 项目库.query(`DELETE FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [ID们])
        : { rowCount: 0 }
      const 项目无主删除 = await 项目库.query(
        `DELETE FROM "用户编号" m WHERE NOT EXISTS (SELECT 1 FROM "用户" u WHERE u."ID" = m."ID")`,
      )
      await 项目库.query('COMMIT')
      console.log(`项目库 用户编号 墓碑镜像删 ${项目墓碑删除.rowCount} 行，无主镜像删 ${项目无主删除.rowCount} 行`)

      await 游戏库.query('BEGIN')
      const 游戏墓碑删除 = ID们.length
        ? await 游戏库.query(`DELETE FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [ID们])
        : { rowCount: 0 }
      const 游戏无主删除 = await 游戏库.query(
        `DELETE FROM "用户编号" m WHERE NOT EXISTS (SELECT 1 FROM "用户" u WHERE u."ID" = m."ID")`,
      )
      await 游戏库.query('COMMIT')
      console.log(`游戏库 用户编号 墓碑镜像删 ${游戏墓碑删除.rowCount} 行，无主镜像删 ${游戏无主删除.rowCount} 行`)

      await 账号库.query('BEGIN')
      const 账号删除 = ID们.length
        ? await 账号库.query(`DELETE FROM "用户" WHERE "ID" = ANY($1::uuid[])`, [ID们])
        : { rowCount: 0 }
      await 账号库.query('COMMIT')
      console.log(`账号库 用户 已删 ${账号删除.rowCount} 行`)

      let redis删除 = 0
      for (const 手机号 of 手机号们) {
        for (const 模式 of 账号包.手机号键模式(手机号)) {
          redis删除 += await 扫描删键(redis, 模式)
        }
      }
      if (无主手机号键.length > 0) {
        redis删除 += await redis.del(...无主手机号键)
      }
      console.log(`Redis 已删 ${redis删除} 个键`)

      const 剩余墓碑 = await 计数(账号库, `SELECT count(*)::text AS c FROM "用户" WHERE "手机号" LIKE '注销\\_%'`)
      const 剩余项目无主 = await 计数(项目库, `SELECT count(*)::text AS c FROM "用户编号" m WHERE NOT EXISTS (SELECT 1 FROM "用户" u WHERE u."ID" = m."ID")`)
      const 剩余游戏无主 = await 计数(游戏库, `SELECT count(*)::text AS c FROM "用户编号" m WHERE NOT EXISTS (SELECT 1 FROM "用户" u WHERE u."ID" = m."ID")`)
      const 剩余盘上 = 列盘上文件().length
      const 剩余无主键 = await 取无主手机号键(redis, 存活手机号)
      console.log(
        `\n复检：账号库墓碑 ${剩余墓碑}，项目库无主镜像 ${剩余项目无主}，游戏库无主镜像 ${剩余游戏无主}，盘上文件 ${剩余盘上}，无主手机号键 ${剩余无主键.length}`,
      )
    } finally {
      await 项目库.end()
      await 游戏库.end()
    }
  } finally {
    await redis.quit().catch(() => redis.disconnect())
    await 账号库.end()
  }
}

main().catch((错误) => {
  console.error('清理失败:', 错误 instanceof Error ? 错误.message : String(错误))
  process.exitCode = 1
})
