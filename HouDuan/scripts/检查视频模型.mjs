import fs from 'node:fs'
import path from 'node:path'

const 后端目录 = path.resolve(import.meta.dirname, '..')
const 根目录 = path.resolve(后端目录, '..')

function 读配置(路径) {
  const 结果 = {}
  if (!fs.existsSync(路径)) return 结果
  for (const 行 of fs.readFileSync(路径, 'utf8').split(/\r?\n/)) {
    const 修整 = 行.trim()
    if (!修整 || 修整.startsWith('#')) continue
    const 等号 = 修整.indexOf('=')
    if (等号 > 0) 结果[修整.slice(0, 等号).trim()] = 修整.slice(等号 + 1).trim()
  }
  return 结果
}

const 配置 = { ...读配置(path.join(根目录, '.env')), ...读配置(path.join(后端目录, '.env')) }
const 基址 = (配置.GUI_JI_LIU_DONG_JI_CHU_URL || 'https://api.siliconflow.cn/v1').trim().replace(/\/+$/, '')
const 密钥 = (配置.GUI_JI_LIU_DONG_API_MI_YAO || '').trim()
const 期望模型 = (配置.SHI_PIN_SHENG_CHENG_MO_XING || '').trim()
const 时间 = new Date().toISOString()

function 输出(码, 内容) {
  console.log(JSON.stringify({ 时间, ...内容 }))
  process.exit(码)
}

if (!密钥) 输出(1, { 结论: '未配置', 原因: 'GUI_JI_LIU_DONG_API_MI_YAO 为空' })
if (!期望模型) 输出(1, { 结论: '未配置', 原因: 'SHI_PIN_SHENG_CHENG_MO_XING 为空' })

let 响应
try {
  响应 = await fetch(`${基址}/models?type=video`, {
    headers: { Authorization: `Bearer ${密钥}` },
    signal: AbortSignal.timeout(20000),
  })
} catch (错误) {
  输出(2, { 结论: '网络失败', 原因: String(错误?.message || 错误) })
}

if (!响应.ok) 输出(2, { 结论: '目录接口异常', 状态码: 响应.status })

let 数据
try {
  数据 = await 响应.json()
} catch {
  输出(2, { 结论: '目录不是 JSON', 状态码: 响应.status })
}

const 模型列表 = Array.isArray(数据?.data) ? 数据.data.map((项) => String(项?.id || '')).filter(Boolean) : []
if (模型列表.includes(期望模型)) {
  输出(0, { 结论: '正常', 期望模型, 视频模型数: 模型列表.length, 可用模型: 模型列表 })
}

输出(1, {
  结论: '模型已不在目录',
  期望模型,
  视频模型数: 模型列表.length,
  可用模型: 模型列表,
  处理: '从模型列表里选一个替换 SHI_PIN_SHENG_CHENG_MO_XING，并在 模型/多模态.json 与 .env.example 同步更新',
})
