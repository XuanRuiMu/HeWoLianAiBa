import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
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
const 微信表情根 = path.join(公共根, 'wechat-emojis', 'face')

const 表情包源 = path.join(仓库根, '表情包')
const 微信表情源 = path.join(仓库根, '图片', '表情小图', 'face', '微笑.png')

const 最大边长 = 120
const 最小留白 = 6
const 最大留白比 = 0.3
const 容差 = 0.5

const 用例 = [
  { 编号: '方形', 文件: 'emoji捂嘴笑.png', 延迟名: null },
  { 编号: '竖图', 文件: '3D小猫点赞.png', 延迟名: null },
  { 编号: '横图', 文件: '40米大长刀.png', 延迟名: 'slow-emoji.png' },
  { 编号: '带留白', 文件: '小猪抱膝流泪.png', 延迟名: null },
]

const 待清理 = []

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

function 期望裁边(边界) {
  const 缩放 = Math.min(1, 最大边长 / 边界.宽, 最大边长 / 边界.高)
  const 显示宽 = 边界.宽 * 缩放
  const 显示高 = 边界.高 * 缩放
  const 取裁 = (留白, 边长) => (留白 >= 最小留白 && 留白 <= 边长 * 最大留白比 ? 留白 : 0)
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

async function 准备素材() {
  await fs.mkdir(临时素材根, { recursive: true })
  await fs.mkdir(微信表情根, { recursive: true })
  for (const 项 of 用例) {
    const 源 = path.join(表情包源, 项.文件)
    if (!existsSync(源)) throw new Error(`缺少表情包素材：${源}`)
    const 目标 = path.join(临时素材根, 项.文件)
    await fs.copyFile(源, 目标)
    待清理.push(目标)
    if (项.延迟名) {
      const 延迟目标 = path.join(临时素材根, 项.延迟名)
      await fs.copyFile(源, 延迟目标)
      待清理.push(延迟目标)
    }
  }
  const 照片目标 = path.join(临时素材根, 'slow-photo.jpg')
  await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 208, g: 226, b: 240 } } })
    .jpeg({ quality: 82 })
    .toFile(照片目标)
  待清理.push(照片目标)
  const 微信目标 = path.join(微信表情根, '微笑.png')
  await fs.copyFile(微信表情源, 微信目标)
  待清理.push(微信目标)
}

async function 启动前端() {
  const 端口 = await 找空闲端口()
  const vite入口 = path.join(前端根, 'node_modules', 'vite', 'bin', 'vite.js')
  const 子进程 = spawn(process.execPath, [vite入口, '--port', String(端口), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], {
    cwd: 前端根,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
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
      const 响应 = await fetch(`${地址}/tests/布局验收/布局验收.html`)
      if (响应.ok) return { 地址, 子进程 }
    } catch {
      /* 服务尚未就绪 */
    }
    await new Promise((解决) => setTimeout(解决, 300))
  }
  子进程.kill()
  throw new Error(`Vite 启动超时：\n${日志}`)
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
  const 竖边 = {}
  for (const 编号 of ['方形', '竖图', '横图', '带留白', '本人方形']) {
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
    行内流: { 图顶, 文字顶, 行数, 行高, 内边距和, 气泡高: 气泡 ? 气泡.getBoundingClientRect().height : null },
    竖边,
    字体: 气泡 ? getComputedStyle(气泡).fontSize : null,
  }
}

const 量取首帧 = () => {
  const 表情组 = document.querySelector('#首帧表情')
  const 照片组 = document.querySelector('#首帧照片')
  return {
    表情高: 表情组?.querySelector('.qipao-waike')?.getBoundingClientRect().height ?? null,
    表情骨架: 表情组?.querySelectorAll('.tupian-gujia').length ?? null,
    照片高: 照片组?.querySelector('.tupian-qipao')?.getBoundingClientRect().height ?? null,
    照片骨架: 照片组?.querySelectorAll('.tupian-gujia').length ?? null,
  }
}

async function 等待图片(页) {
  await 页.waitForFunction(() => [...document.images].every((图) => 图.complete), null, { timeout: 30000 })
  await 页.evaluate(() => Promise.all([...document.images].map((图) => 图.decode().catch(() => undefined))))
  await 页.evaluate(() => new Promise((解决) => requestAnimationFrame(() => requestAnimationFrame(解决))))
  await new Promise((解决) => setTimeout(解决, 400))
}

const 失败 = []
function 断言(条件, 描述) {
  console.log(`${条件 ? '  ✓' : '  ✗'} ${描述}`)
  if (!条件) 失败.push(描述)
}

let 浏览器 = null
let 前端 = null

try {
  await 准备素材()
  前端 = await 启动前端()
  浏览器 = await chromium.launch({ executablePath: 找浏览器(), headless: true })
  const 上下文 = await 浏览器.newContext({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 1 })
  const 页 = await 上下文.newPage()
  const 地址 = `${前端.地址}/tests/布局验收/布局验收.html`

  const 一轮 = async (宽, 标签) => {
    await 页.setViewportSize({ width: 宽, height: 1200 })
    await 页.goto(地址, { waitUntil: 'domcontentloaded' })
    await 页.waitForFunction(() => document.documentElement.dataset.yanShou === 'ready')
    await 等待图片(页)
    const 数据 = await 页.evaluate(量取脚本)
    console.log(`\n[${标签}] 视口 ${宽}px 字号 ${数据.字体}`)
    const 差 = Math.abs(数据.行内流.图顶 - 数据.行内流.文字顶)
    const 预期高 = 数据.行内流.行数 * 数据.行内流.行高 + 数据.行内流.内边距和
    console.log(
      `  行内流：表情顶 ${数据.行内流.图顶.toFixed(2)}，末段文字顶 ${数据.行内流.文字顶.toFixed(2)}，差 ${差.toFixed(2)}px`,
    )
    console.log(
      `  气泡高 ${数据.行内流.气泡高.toFixed(2)}，行数 ${数据.行内流.行数} × 行高 ${数据.行内流.行高.toFixed(2)} + 内边距 ${数据.行内流.内边距和} = ${预期高.toFixed(2)}`,
    )
    断言(差 <= 容差, `[${标签}] 表情 top 与末段文字 top 差 ${差.toFixed(2)}px ≤ ${容差}`)
    断言(
      Math.abs(数据.行内流.气泡高 - 预期高) <= 容差,
      `[${标签}] 气泡高与 行数×行高+16 差 ${Math.abs(数据.行内流.气泡高 - 预期高).toFixed(2)}px ≤ ${容差}`,
    )
    for (const [编号, 项] of Object.entries(数据.竖边)) {
      if (!项.表情块 || !项.文字气泡) continue
      const 本人 = 编号.startsWith('本人')
      const 偏差 = 本人 ? Math.abs(项.表情块.右 - 项.文字气泡.右) : Math.abs(项.表情块.左 - 项.文字气泡.左)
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
  for (const 项 of 用例) {
    const 边界 = await 读取墨迹边界(path.join(临时素材根, 项.文件))
    期望表[项.编号] = 期望裁边(边界)
  }

  console.log('\n[裁边期望 vs 实测]')
  await 页.setViewportSize({ width: 900, height: 1200 })
  await 页.goto(地址, { waitUntil: 'domcontentloaded' })
  await 页.waitForFunction(() => document.documentElement.dataset.yanShou === 'ready')
  await 等待图片(页)
  const 数据 = await 页.evaluate(量取脚本)
  for (const 项 of 用例) {
    const 期望 = 期望表[项.编号]
    const 实测 = 数据.竖边[项.编号].表情块
    console.log(
      `  ${项.编号}：期望块 ${期望.块宽.toFixed(2)}×${期望.块高.toFixed(2)}（${期望.是否裁 ? '裁' : '不裁'}），实测 ${实测.宽.toFixed(2)}×${实测.高.toFixed(2)}`,
    )
    断言(
      Math.abs(实测.宽 - 期望.块宽) <= 容差 && Math.abs(实测.高 - 期望.块高) <= 容差,
      `${项.编号} 裁边后块尺寸与 alpha bbox 期望一致（±${容差}px）`,
    )
  }

  console.log('\n[首帧占位]')
  const 首帧页 = await 上下文.newPage()
  await 首帧页.route('**/slow-*', async (路由) => {
    await new Promise((解决) => setTimeout(解决, 1500))
    await 路由.continue()
  })
  await 首帧页.setViewportSize({ width: 900, height: 900 })
  await 首帧页.goto(`${地址}?首帧=1`, { waitUntil: 'domcontentloaded' })
  await 首帧页.waitForFunction(() => document.documentElement.dataset.yanShou === 'ready')
  const 载入前 = await 首帧页.evaluate(量取首帧)
  await 首帧页.waitForFunction(() => [...document.images].every((图) => 图.complete), null, { timeout: 30000 })
  await 首帧页.evaluate(() => Promise.all([...document.images].map((图) => 图.decode().catch(() => undefined))))
  await new Promise((解决) => setTimeout(解决, 400))
  const 载入后 = await 首帧页.evaluate(量取首帧)
  const 表情塌陷 = 载入前.表情高 - 载入后.表情高
  const 照片塌陷 = 载入前.照片高 - 载入后.照片高
  console.log(`  表情包：载入前 ${载入前.表情高.toFixed(2)} → 载入后 ${载入后.表情高.toFixed(2)}，塌陷 ${表情塌陷.toFixed(2)}px，骨架 ${载入前.表情骨架} 个`)
  console.log(`  照片：载入前 ${载入前.照片高.toFixed(2)} → 载入后 ${载入后.照片高.toFixed(2)}，塌陷 ${照片塌陷.toFixed(2)}px，骨架 ${载入前.照片骨架} 个`)
  断言(载入前.表情骨架 === 0, '表情包首帧不渲染方骨架')
  断言(表情塌陷 <= 容差, `表情包首帧高度不塌（${表情塌陷.toFixed(2)} ≤ ${容差}）`)
  断言(载入前.照片骨架 === 1, '照片首帧保留 4:3 骨架')
  断言(照片塌陷 <= 容差, `照片首帧高度不塌（${照片塌陷.toFixed(2)} ≤ ${容差}）`)

  console.log(`\n${失败.length === 0 ? '全部通过' : `失败 ${失败.length} 项`}`)
  if (失败.length > 0) process.exitCode = 1
} catch (错误) {
  console.error(错误)
  process.exitCode = 1
} finally {
  await 浏览器?.close().catch(() => undefined)
  if (前端?.子进程) {
    前端.子进程.kill()
  }
  for (const 文件 of 待清理) {
    await fs.rm(文件, { force: true }).catch(() => undefined)
  }
  await fs.rm(临时素材根, { recursive: true, force: true }).catch(() => undefined)
  await fs.rmdir(微信表情根).catch(() => undefined)
  await fs.rmdir(path.dirname(微信表情根)).catch(() => undefined)
}
