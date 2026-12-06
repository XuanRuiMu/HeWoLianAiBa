import { spawn } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import fs from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

const 本目录 = path.dirname(fileURLToPath(import.meta.url))
const 前端根 = path.resolve(本目录, '..')
const 仓库根 = path.resolve(前端根, '..')
const 公共根 = path.join(前端根, 'public')
const 临时素材根 = path.join(公共根, '验收素材')
const 表情包源 = path.join(仓库根, '表情包')
const 验收页 = '/tests/布局验收/布局验收.html'
const 素材前缀 = '/验收素材/'
const 慢装参数 = '?慢=1'
const 慢装毫秒 = 1500
const 容差 = 0.5

const 静态用例 = [
  { 编号: '方形', 文件: 'emoji捂嘴笑.png' },
  { 编号: '竖图', 文件: '3D小猫点赞.png' },
  { 编号: '横图', 文件: '40米大长刀.png' },
  { 编号: '带留白', 文件: '小猪抱膝流泪.png' },
  { 编号: '竖三比四', 生成: { 文件: '竖三比四.png', 宽: 800, 高: 1067 } },
  { 编号: '横十六比九', 生成: { 文件: '横十六比九.png', 宽: 1280, 高: 720 } },
  { 编号: '动图', 文件: 'Hello在吗.gif', 动图: true },
]

const 照片用例 = { 文件: '照片四比三.jpg', 宽: 800, 高: 600 }

const 首帧用例 = ['横图', '竖图', '竖三比四', '横十六比九', '动图', '照片']

const 失败 = []

function 断言(条件, 描述) {
  console.log(`${条件 ? '  ✓' : '  ✗'} ${描述}`)
  if (!条件) 失败.push(描述)
}

function 同步清理素材() {
  try {
    rmSync(临时素材根, { recursive: true, force: true })
  } catch {
    void 0
  }
}

function 挂清理钩() {
  for (const 信号 of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
    process.on(信号, () => {
      同步清理素材()
      process.exit(130)
    })
  }
  process.on('exit', 同步清理素材)
  process.on('uncaughtException', (错误) => {
    console.error(错误)
    同步清理素材()
    process.exit(1)
  })
}

function 找空闲端口() {
  return new Promise((解决, 拒绝) => {
    const 服务 = net.createServer()
    服务.unref()
    服务.on('error', 拒绝)
    服务.listen(0, '127.0.0.1', () => {
      const 端口 = 服务.address().port
      服务.close(() => 解决(端口))
    })
  })
}

function 找浏览器() {
  const 候选 = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ].filter(Boolean)
  const 命中 = 候选.find((项) => existsSync(项))
  if (!命中) throw new Error(`找不到本机 Chrome：${候选.join('、')}`)
  return 命中
}

async function 读取墨迹边界(文件) {
  const { data, info } = await sharp(文件).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let 左 = info.width
  let 右 = 0
  let 上 = info.height
  let 下 = 0
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] < 16) continue
      if (x < 左) 左 = x
      if (x > 右) 右 = x
      if (y < 上) 上 = y
      if (y > 下) 下 = y
    }
  }
  return { 宽: info.width, 高: info.height, 左, 右: 右 + 1, 上, 下: 下 + 1 }
}

function 期望裁边(边界, 规格) {
  const 缩放 = Math.min(1, 规格.最大边长 / 边界.宽, 规格.最大边长 / 边界.高)
  const 显示宽 = 边界.宽 * 缩放
  const 显示高 = 边界.高 * 缩放
  const 取裁 = (留白, 边长) =>
    留白 >= 规格.最小留白 && 留白 <= 边长 * 规格.最大留白比 ? 留白 : 0
  const 裁左 = 取裁(边界.左 * 缩放, 显示宽)
  const 裁右 = 取裁((边界.宽 - 边界.右) * 缩放, 显示宽)
  const 裁上 = 取裁(边界.上 * 缩放, 显示高)
  const 裁下 = 取裁((边界.高 - 边界.下) * 缩放, 显示高)
  return {
    显示宽,
    显示高,
    块宽: 显示宽 - 裁左 - 裁右,
    块高: 显示高 - 裁上 - 裁下,
    是否裁: 裁左 + 裁右 + 裁上 + 裁下 > 0,
  }
}

async function 生成纯色(目标, 宽, 高) {
  await sharp({ create: { width: 宽, height: 高, channels: 3, background: { r: 208, g: 226, b: 240 } } })
    .png()
    .toFile(目标)
}

async function 准备素材() {
  同步清理素材()
  await fs.mkdir(临时素材根, { recursive: true })
  for (const 项 of 静态用例) {
    const 文件 = 项.生成 ? 项.生成.文件 : 项.文件
    const 目标 = path.join(临时素材根, 文件)
    if (项.生成) {
      await 生成纯色(目标, 项.生成.宽, 项.生成.高)
      continue
    }
    const 源 = path.join(表情包源, 文件)
    if (!existsSync(源)) throw new Error(`缺少表情包素材：${源}`)
    await fs.copyFile(源, 目标)
  }
  const 照片目标 = path.join(临时素材根, 照片用例.文件)
  await sharp({ create: { width: 照片用例.宽, height: 照片用例.高, channels: 3, background: { r: 208, g: 226, b: 240 } } })
    .jpeg({ quality: 82 })
    .toFile(照片目标)
}

async function 启动前端() {
  const 端口 = await 找空闲端口()
  const vite入口 = path.join(前端根, 'node_modules', 'vite', 'bin', 'vite.js')
  const 子进程 = spawn(
    process.execPath,
    [vite入口, '--port', String(端口), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'],
    { cwd: 前端根, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  let 日志 = ''
  子进程.stdout.on('data', (块) => {
    日志 += 块.toString()
  })
  子进程.stderr.on('data', (块) => {
    日志 += 块.toString()
  })
  const 地址 = `http://127.0.0.1:${端口}`
  const 截止 = Date.now() + 60000
  while (Date.now() < 截止) {
    try {
      const 页面就绪 = (await fetch(`${地址}${验收页}`)).ok
      const 素材就绪 = (await fetch(`${地址}${素材前缀}${静态用例[0].文件}`)).ok
      if (页面就绪 && 素材就绪) return { 地址, 子进程 }
    } catch {
      void 0
    }
    await new Promise((解决) => setTimeout(解决, 300))
  }
  子进程.kill()
  throw new Error(`Vite 启动超时或素材未就绪：\n${日志}`)
}

const 量取脚本 = () => {
  const 矩形 = (元素) => {
    if (!元素) return null
    const 框 = 元素.getBoundingClientRect()
    return { 左: 框.left, 上: 框.top, 右: 框.right, 下: 框.bottom, 宽: 框.width, 高: 框.height }
  }
  const 区 = document.querySelector('#行内流')
  const 气泡 = 区?.querySelector('.qipao-neirong')
  const 图 = 区?.querySelector('.wenben-neilian-biaoqing')
  const 表情框 = 区?.querySelector('.wenben-neilian-biaoqing-kuai')
  const 文字片段 = 区 ? [...区.querySelectorAll('.wenben-neilian-wenzi')] : []
  const 末段 = 文字片段[文字片段.length - 1]
  let 图顶 = null
  let 文字顶 = null
  let 行数 = 0
  if (图 && 末段 && 气泡) {
    const 图框 = 图.getBoundingClientRect()
    const 末段范围 = document.createRange()
    末段范围.selectNodeContents(末段)
    const 末行矩形 = [...末段范围.getClientRects()]
    图顶 = 图框.top
    文字顶 = 末行矩形[末行矩形.length - 1]?.top ?? null
    const 顶点 = new Set()
    for (const 片段 of 文字片段) {
      const 范围 = document.createRange()
      范围.selectNodeContents(片段)
      for (const 框 of 范围.getClientRects()) 顶点.add(Math.round(框.top * 2))
    }
    行数 = 顶点.size
  }
  const 样式 = 气泡 ? getComputedStyle(气泡) : null
  const 内边距和 = 样式 ? parseFloat(样式.paddingTop) + parseFloat(样式.paddingBottom) : null
  const 行高 = 样式 ? parseFloat(样式.lineHeight) : null
  const 字号 = 样式 ? parseFloat(样式.fontSize) : null
  let 字体框高 = null
  if (末段) {
    const 末段范围 = document.createRange()
    末段范围.selectNodeContents(末段)
    const 末段框 = [...末段范围.getClientRects()]
    字体框高 = 末段框[末段框.length - 1]?.height ?? null
  }
  const 竖边 = {}
  for (const 编号 of [
    '方形',
    '竖图',
    '横图',
    '带留白',
    '竖三比四',
    '横十六比九',
    '动图',
    '本人方形',
  ]) {
    const 组 = document.querySelector(`#竖边-${编号}`)
    if (!组) continue
    const 块 = 组.querySelector('.tupian-kuai')
    const 文字泡 = 组.querySelector('.qipao-neirong')
    竖边[编号] = {
      表情块: 矩形(块),
      文字气泡: 矩形(文字泡),
      已裁: !!块?.classList.contains('tupian-kuai--cai'),
    }
  }
  return {
    行内流: {
      图顶,
      文字顶,
      行数,
      行高,
      内边距和,
      气泡高: 气泡 ? 气泡.getBoundingClientRect().height : null,
      表情框高: 表情框 ? 表情框.getBoundingClientRect().height : null,
      字体框高,
      字号,
    },
    竖边,
  }
}

const 量取首帧 = (编号集) => {
  const 出 = {}
  for (const 编号 of 编号集) {
    const 组 = document.querySelector(`#首帧-${编号}`)
    const 块 = 组?.querySelector('.tupian-kuai')
    出[编号] = {
      高: 块 ? 块.getBoundingClientRect().height : null,
      宽: 块 ? 块.getBoundingClientRect().width : null,
      骨架: 组?.querySelectorAll('.tupian-kuai-gujia').length ?? 0,
      已裁: !!块?.classList.contains('tupian-kuai--cai'),
    }
  }
  return 出
}

async function 等待图片(页) {
  await 页.waitForFunction(() => [...document.images].every((图) => 图.complete), null, { timeout: 30000 })
  await 页.evaluate(() => Promise.all([...document.images].map((图) => 图.decode().catch(() => undefined))))
  await 页.evaluate(() => new Promise((解决) => requestAnimationFrame(() => requestAnimationFrame(解决))))
  await new Promise((解决) => setTimeout(解决, 400))
}

async function 挂慢装(页) {
  await 页.route(
    (请求地址) => 请求地址.searchParams.has('慢'),
    async (路由) => {
      await new Promise((解决) => setTimeout(解决, 慢装毫秒))
      await 路由.continue()
    },
  )
}

async function 量首帧(页) {
  await 页.waitForFunction(() => document.documentElement.dataset.yanShou === 'ready')
  const 载入前 = await 页.evaluate(量取首帧, 首帧用例)
  await 页.waitForFunction(() => [...document.images].every((图) => 图.complete), null, { timeout: 30000 })
  await 页.evaluate(() => Promise.all([...document.images].map((图) => 图.decode().catch(() => undefined))))
  await 页.waitForFunction(() => document.querySelectorAll('.tupian-kuai-gujia').length === 0, null, {
    timeout: 30000,
  })
  await new Promise((解决) => setTimeout(解决, 400))
  const 载入后 = await 页.evaluate(量取首帧, 首帧用例)
  return { 载入前, 载入后 }
}

let 浏览器 = null
let 前端 = null

挂清理钩()

try {
  await 准备素材()
  前端 = await 启动前端()
  浏览器 = await chromium.launch({ executablePath: 找浏览器(), headless: true })
  const 上下文 = await 浏览器.newContext({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 1 })
  const 页 = await 上下文.newPage()
  const 地址 = `${前端.地址}${验收页}`

  const 规格 = await 页.goto(地址, { waitUntil: 'domcontentloaded' }).then(async () =>
    页.evaluate(() => import('/src/utils/图片墨迹.ts').then((模块) => 模块.图片裁边规格)),
  )
  console.log(`\n[生产规格] ${JSON.stringify(规格)}（取自 src/utils/图片墨迹.ts 导出）`)

  const 一轮 = async (宽, 标签) => {
    await 页.setViewportSize({ width: 宽, height: 1400 })
    await 页.goto(地址, { waitUntil: 'domcontentloaded' })
    await 页.waitForFunction(() => document.documentElement.dataset.yanShou === 'ready')
    await 等待图片(页)
    const 数据 = await 页.evaluate(量取脚本)
    console.log(`\n[${标签}] 视口 ${宽}px 字号 ${数据.行内流.字号}`)
    const 差 = Math.abs(数据.行内流.图顶 - 数据.行内流.文字顶)
    const 预期高 = 数据.行内流.行数 * 数据.行内流.行高 + 数据.行内流.内边距和
    const 表情比 = 数据.行内流.表情框高 / 数据.行内流.字号
    console.log(
      `  行内流：表情顶 ${数据.行内流.图顶.toFixed(2)}，末段文字顶 ${数据.行内流.文字顶.toFixed(2)}，差 ${差.toFixed(2)}px`,
    )
    console.log(
      `  气泡高 ${数据.行内流.气泡高.toFixed(2)}，行数 ${数据.行内流.行数} × 行高 ${数据.行内流.行高.toFixed(2)} + 内边距 ${数据.行内流.内边距和} = ${预期高.toFixed(2)}`,
    )
    console.log(
      `  内联表情框高 ${数据.行内流.表情框高.toFixed(2)}px / 字体框高 ${数据.行内流.字体框高.toFixed(2)}px / 行高 ${数据.行内流.行高.toFixed(2)}px，为字号的 ${表情比.toFixed(3)} 倍（令牌兜底 1.15em）`,
    )
    断言(差 <= 容差, `[${标签}] 表情 top 与末段文字 top 差 ${差.toFixed(2)}px ≤ ${容差}`)
    断言(
      Math.abs(数据.行内流.气泡高 - 预期高) <= 容差,
      `[${标签}] 气泡高与 行数×行高+16 差 ${Math.abs(数据.行内流.气泡高 - 预期高).toFixed(2)}px ≤ ${容差}`,
    )
    断言(
      Math.abs(数据.行内流.表情框高 - 数据.行内流.字体框高) <= 容差,
      `[${标签}] 内联表情边长等于字体框高（${数据.行内流.表情框高.toFixed(2)} vs ${数据.行内流.字体框高.toFixed(2)}）`,
    )
    断言(
      数据.行内流.表情框高 > 数据.行内流.字号 * 1.15 + 容差,
      `[${标签}] 内联表情大于令牌兜底 1.15em（${数据.行内流.表情框高.toFixed(2)} > ${(数据.行内流.字号 * 1.15).toFixed(2)}）`,
    )
    for (const [编号, 项] of Object.entries(数据.竖边)) {
      if (!项.表情块 || !项.文字气泡) continue
      const 本人 = 编号.startsWith('本人')
      const 偏差 = 本人
        ? Math.abs(项.表情块.右 - 项.文字气泡.右)
        : Math.abs(项.表情块.左 - 项.文字气泡.左)
      console.log(
        `  竖边 ${编号}：表情块 ${项.表情块.宽.toFixed(2)}×${项.表情块.高.toFixed(2)}（${项.已裁 ? '已裁' : '未裁'}）左 ${项.表情块.左.toFixed(2)} 右 ${项.表情块.右.toFixed(2)}；文字泡 左 ${项.文字气泡.左.toFixed(2)} 右 ${项.文字气泡.右.toFixed(2)}；近头像侧偏差 ${偏差.toFixed(2)}px`,
      )
      断言(偏差 <= 容差, `[${标签}] 竖边 ${编号} 近头像侧偏差 ${偏差.toFixed(2)}px ≤ ${容差}`)
    }
    return 数据
  }

  await 一轮(900, '16px 断点')
  await 一轮(390, '15px 断点')

  const 期望表 = {}
  for (const 项 of 静态用例) {
    const 边界 = await 读取墨迹边界(path.join(临时素材根, 项.生成 ? 项.生成.文件 : 项.文件))
    const 期望 = 期望裁边(边界, 规格)
    if (项.动图) {
      期望.块宽 = 期望.显示宽
      期望.块高 = 期望.显示高
      期望.是否裁 = false
    }
    期望表[项.编号] = { ...期望, 动图: !!项.动图 }
  }

  console.log('\n[裁边期望 vs 实测]')
  await 页.setViewportSize({ width: 900, height: 1400 })
  await 页.goto(地址, { waitUntil: 'domcontentloaded' })
  await 页.waitForFunction(() => document.documentElement.dataset.yanShou === 'ready')
  await 等待图片(页)
  const 数据 = await 页.evaluate(量取脚本)
  for (const 项 of 静态用例) {
    const 期望 = 期望表[项.编号]
    const 实测 = 数据.竖边[项.编号]
    if (!实测?.表情块) continue
    console.log(
      `  ${项.编号}：期望块 ${期望.块宽.toFixed(2)}×${期望.块高.toFixed(2)}（${期望.是否裁 ? '裁' : '不裁'}），实测 ${实测.表情块.宽.toFixed(2)}×${实测.表情块.高.toFixed(2)}（${实测.已裁 ? '已裁' : '未裁'}）`,
    )
    if (期望.动图) {
      断言(!实测.已裁, `${项.编号} 动图不裁边（GIF 全帧并集与首帧不同，裁了会切边）`)
    } else {
      断言(实测.已裁 === 期望.是否裁, `${项.编号} 裁边判定与 alpha bbox 一致`)
    }
    断言(
      Math.abs(实测.表情块.宽 - 期望.块宽) <= 容差 && Math.abs(实测.表情块.高 - 期望.块高) <= 容差,
      `${项.编号} 裁边后块尺寸与 alpha bbox 期望一致（±${容差}px）`,
    )
  }

  console.log('\n[首帧占位·台账已热（媒体比例已知）]')
  await 挂慢装(页)
  await 页.setViewportSize({ width: 900, height: 1400 })
  await 页.goto(`${地址}?首帧=1`, { waitUntil: 'domcontentloaded' })
  const 热 = await 量首帧(页)
  for (const 编号 of 首帧用例) {
    const 前 = 热.载入前[编号]
    const 后 = 热.载入后[编号]
    console.log(
      `  ${编号}：载入前 ${前.高.toFixed(2)}×${前.宽.toFixed(2)}（骨架 ${前.骨架}）→ 载入后 ${后.高.toFixed(2)}×${后.宽.toFixed(2)}，高度差 ${Math.abs(后.高 - 前.高).toFixed(2)}px`,
    )
    断言(前.骨架 === 1 && 前.高 > 0, `${编号} 首帧先占住盒子，不等图片（高 ${前.高.toFixed(2)}px）`)
    断言(
      Math.abs(后.高 - 前.高) <= 容差,
      `${编号} 首帧前后高度双向偏差 ${Math.abs(后.高 - 前.高).toFixed(2)}px ≤ ${容差}`,
    )
  }

  console.log('\n[首帧占位·冷启动首见（台账未热，走类别缺省比）]')
  const 冷上下文 = await 浏览器.newContext({ viewport: { width: 900, height: 1400 }, deviceScaleFactor: 1 })
  const 冷页 = await 冷上下文.newPage()
  await 挂慢装(冷页)
  await 冷页.goto(`${地址}?首帧=1`, { waitUntil: 'domcontentloaded' })
  const 冷 = await 量首帧(冷页)
  for (const 编号 of 首帧用例) {
    const 前 = 冷.载入前[编号]
    const 后 = 冷.载入后[编号]
    console.log(
      `  ${编号}：载入前 ${前.高.toFixed(2)}（骨架 ${前.骨架}）→ 载入后 ${后.高.toFixed(2)}，高度差 ${Math.abs(后.高 - 前.高).toFixed(2)}px`,
    )
    断言(前.骨架 === 1 && 前.高 > 0, `冷启动 ${编号} 有占位，不出现 0 → N 撑开`)
  }
  await 冷上下文.close()

  console.log(`\n${失败.length === 0 ? '全部通过' : `失败 ${失败.length} 项`}`)
  if (失败.length > 0) process.exitCode = 1
} catch (错误) {
  console.error(错误)
  process.exitCode = 1
} finally {
  await 浏览器?.close().catch(() => undefined)
  if (前端?.子进程) 前端.子进程.kill()
  同步清理素材()
}
