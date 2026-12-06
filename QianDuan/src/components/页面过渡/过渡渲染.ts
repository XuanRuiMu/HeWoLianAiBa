import { GuoDuTuiChangHaoMiao, GuoDuTuiChangShouWeiHaoMiao } from '@/router/预取'
import { chuFaCuoWuShangBao } from '@/utils/错误上报'
import { 取图片URL, 笔刷过渡路径 } from '@/config/图片资源'

export const 节奏 = {
  入场最短停留: GuoDuTuiChangShouWeiHaoMiao,
  退场总时长: GuoDuTuiChangHaoMiao,
}

export interface 配色方案 {
  底: string
  带: string
}

export const 配色表: Record<'深' | '浅', 配色方案> = {
  深: { 底: '#b9d7ec', 带: '#0a0a0c' },
  浅: { 底: '#EDEDED', 带: '#B8741A' },
}

export function 取配色(浅色: boolean): 配色方案 {
  return 浅色 ? 配色表.浅 : 配色表.深
}

const 视频地址 = 取图片URL(笔刷过渡路径)
const 覆盖段占比 = 0.55
const 遮罩软起 = 0.05
const 遮罩软止 = 0.15
const 补齐起算 = 0.9
const 回退落满 = 0.9
export const 归零阈 = 0.005
const 容差上限α = 0.05
const 追帧窗口毫秒 = 120
const 追帧上限α每帧 = 0.02
const 判据帧每秒 = 60
const 判据帧毫秒 = 1000 / 判据帧每秒
const 呈现最小间隔毫秒 = 判据帧毫秒 - 0.5
const 追帧容量α = 追帧上限α每帧 * 判据帧每秒 * (追帧窗口毫秒 / 1000)
const 追帧速率上限 = 1.5
const 跨帧触发倍 = 0.5
const 跨帧上限帧数 = 4
const 混合帧数 = 3
const 取样宽上限 = 320
const 速率下限 = 0.2
const 速率初值 = 12
let 速率上限 = 速率初值
const 速率安全值 = 8
const 速率微调阈值 = 0.04
const 自然速率 = 1
const 入场α每帧预算 = 0.03
export const 未就绪封顶 = 0.999

export interface 过渡诊断 {
  就绪: number
  淡出: number
  出图数: number
  首图: number
}

export const 诊断: 过渡诊断 | null = import.meta.env.DEV ? { 就绪: -1, 淡出: -1, 出图数: 0, 首图: -1 } : null
if (import.meta.env.DEV && 诊断) (window as unknown as Record<string, unknown>).__过渡诊断 = 诊断

export const 覆盖曲线: Array<{ 比例: number; 时刻: number[] }> = [
  { 比例: 0.46, 时刻: [0, 1.004, 1.059, 1.075, 1.091, 1.107, 1.122, 1.138, 1.153, 1.169, 1.184, 1.2, 1.218, 1.236, 1.254, 1.272, 1.29, 1.311, 1.334, 1.375, 1.65] },
  { 比例: 0.75, 时刻: [0, 0.907, 0.991, 1.036, 1.063, 1.084, 1.105, 1.129, 1.153, 1.179, 1.204, 1.233, 1.261, 1.288, 1.311, 1.332, 1.353, 1.382, 1.421, 1.48, 1.65] },
  { 比例: 1, 时刻: [0, 0.848, 0.909, 0.973, 1.021, 1.056, 1.084, 1.113, 1.145, 1.178, 1.214, 1.252, 1.287, 1.317, 1.344, 1.371, 1.399, 1.431, 1.475, 1.55, 1.75] },
  { 比例: 1.25, 时刻: [0, 0.759, 0.841, 0.901, 0.957, 1.013, 1.056, 1.091, 1.129, 1.17, 1.214, 1.261, 1.304, 1.338, 1.372, 1.406, 1.441, 1.493, 1.567, 1.633, 1.85] },
  { 比例: 1.6, 时刻: [0, 0.681, 0.756, 0.82, 0.885, 0.949, 1.015, 1.066, 1.109, 1.158, 1.211, 1.269, 1.318, 1.361, 1.403, 1.448, 1.526, 1.606, 1.676, 1.777, 2.1] },
  { 比例: 2.1, 时刻: [0, 0.679, 0.75, 0.809, 0.894, 0.967, 1.02, 1.066, 1.113, 1.161, 1.215, 1.269, 1.314, 1.353, 1.396, 1.477, 1.555, 1.612, 1.664, 1.743, 2.1] },
]

const 夹 = (值: number): number => Math.min(1, Math.max(0, 值))

export function 平滑(起: number, 止: number, 值: number): number {
  const 段 = 夹((值 - 起) / (止 - 起))
  return 段 * 段 * (3 - 2 * 段)
}

export function 取遮罩(亮度: number, 补齐: number): number {
  const 罩 = 1 - 平滑(遮罩软起, 遮罩软止, 亮度)
  return 罩 + (1 - 罩) * 夹(补齐)
}

export function 取覆盖秒(时长: number): number {
  return 时长 * 覆盖段占比
}

export function 取回退罩(入场进度: number): number {
  return 平滑(0, 回退落满, 入场进度)
}

export function 取采样区(
  宽: number,
  高: number,
  视频宽: number,
  视频高: number,
): [number, number, number, number] {
  if (宽 <= 0 || 高 <= 0 || 视频宽 <= 0 || 视频高 <= 0) return [0, 0, 1, 1]
  const 缩 = Math.max(宽 / 视频宽, 高 / 视频高)
  const 横比 = Math.min(1, 宽 / (视频宽 * 缩))
  const 纵比 = Math.min(1, 高 / (视频高 * 缩))
  const 左 = (1 - 横比) / 2
  const 顶 = (1 - 纵比) / 2
  return [左, 顶, 左 + 横比, 顶 + 纵比]
}

export function 取覆盖表(宽高比: number): number[] {
  const 比 = Math.min(Math.max(宽高比, 1e-3), 1e6)
  const 首 = 覆盖曲线[0]
  const 末 = 覆盖曲线[覆盖曲线.length - 1]
  if (比 <= 首.比例) return 首.时刻
  if (比 >= 末.比例) return 末.时刻
  for (let i = 1; i < 覆盖曲线.length; i += 1) {
    const 上 = 覆盖曲线[i]
    if (比 > 上.比例) continue
    const 下 = 覆盖曲线[i - 1]
    const 权 = (比 - 下.比例) / (上.比例 - 下.比例)
    return 下.时刻.map((值, 序) => 值 + (上.时刻[序] - 值) * 权)
  }
  return 末.时刻
}

export function 取覆盖时刻(入场进度: number, 时刻: number[]): number {
  const 进 = 夹(入场进度)
  const 格 = 进 * (时刻.length - 1)
  const 低 = Math.floor(格)
  const 高 = Math.min(低 + 1, 时刻.length - 1)
  return 时刻[低] + (时刻[高] - 时刻[低]) * (格 - 低)
}

export function 取覆盖进(视频秒: number, 时刻: number[]): number {
  if (!时刻.length || !Number.isFinite(视频秒)) return 0
  const 首 = 时刻[0]
  const 末 = 时刻[时刻.length - 1]
  if (!(末 > 首)) return 0
  if (视频秒 <= 首) return 0
  if (视频秒 >= 末) return 1
  for (let i = 1; i < 时刻.length; i += 1) {
    if (视频秒 > 时刻[i]) continue
    const 段 = (视频秒 - 时刻[i - 1]) / Math.max(1e-9, 时刻[i] - 时刻[i - 1])
    return 夹((i - 1 + 段) / (时刻.length - 1))
  }
  return 1
}

export function 取播放速率(入场进度: number, 时刻: number[]): number {
  const 进 = 夹(入场进度)
  const 差 = 取覆盖斜率(进, 时刻)
  const 斜率 = 差
  const 按判据 =
    斜率 > 0 && Number.isFinite(斜率) ? 入场α每帧预算 * 斜率 * 判据帧每秒 : Number.POSITIVE_INFINITY
  return Math.min(速率上限, 按判据, 自然速率)
}

export function 取覆盖斜率(进: number, 时刻: number[]): number {
  const 进甲 = Math.min(1, 夹(进) + 0.02)
  const 进乙 = Math.max(0, 夹(进) - 0.02)
  const 跨 = 进甲 - 进乙
  return 跨 > 1e-6 ? (取覆盖时刻(进甲, 时刻) - 取覆盖时刻(进乙, 时刻)) / 跨 : 0
}

export function 取漂移容差(进: number, 时刻: number[]): number {
  const 斜率 = 取覆盖斜率(进, 时刻)
  if (!(斜率 > 0) || !Number.isFinite(斜率)) return 0
  return 容差上限α * 斜率
}

export function 校正可行(容差秒: number, 整片秒: number): boolean {
  if (!(容差秒 > 0) || !Number.isFinite(容差秒)) return false
  if (!(整片秒 > 0) || !Number.isFinite(整片秒)) return false
  return 容差秒 <= 整片秒
}

export function 取追帧速率(速率: number, 差: number, 斜率: number): number {
  if (!(Math.abs(差) > 归零阈) || !Number.isFinite(差)) return 夹速率(速率)
  const 按窗口 = Math.abs(差) / (追帧窗口毫秒 / 1000)
  const 按步长 =
    斜率 > 0 && Number.isFinite(斜率)
      ? 追帧上限α每帧 * 斜率 * 判据帧每秒
      : Number.POSITIVE_INFINITY
  const 追 = 速率 + Math.sign(差) * Math.min(按窗口, 按步长)
  return Math.min(夹速率(追), Math.max(夹速率(速率), 追帧速率上限))
}

export function 夹速率(值: number): number {
  if (!Number.isFinite(值)) return 速率安全值
  return Math.min(速率上限, Math.max(速率下限, 值))
}

export function 设播放速率(视频: HTMLVideoElement, 值: number): void {
  const 安全 = 夹速率(值)
  try {
    视频.playbackRate = 安全
    return
  } catch {
    if (!报过速率降级) {
      报过速率降级 = true
      if (import.meta.env.DEV) console.warn('[过渡视频] 播放速率被拒，上限降级到安全值', 速率安全值)
      chuFaCuoWuShangBao({
        leiBie: 'ziYuan',
        cuoWu: new Error(`guoDuSuLvJiangJi:${速率安全值}`),
        shiJianChuo: Date.now(),
        fuJia: { laiYuan: 'guoDuSuLv', 值: 速率安全值 },
      })
    }
    速率上限 = 速率安全值
  }
  try {
    视频.playbackRate = 夹速率(值)
  } catch {
    return
  }
}

export function 取样资格(
  就绪: number,
  视频宽: number,
  正在寻帧: boolean,
  令牌匹配: boolean,
  本批已落位: boolean,
): boolean {
  if (正在寻帧) return false
  if (!令牌匹配 || !本批已落位) return false
  return 就绪 >= 2 && 视频宽 > 0
}

export interface 决策输入 {
  进: number
  目标秒: number
  视频秒: number
  就绪: number
  视频宽: number
  令牌匹配: boolean
  本批已落位: boolean
  正在寻帧: boolean
  本批已校正: boolean
  斜率: number
  整片秒: number
  速率: number
  落位毫秒: number
  上次定位: number
  现在: number
  时刻: number[]
  上帧视频秒: number
  上帧备妥: boolean
  跨帧权重: number
  跨帧帧数: number
  跨帧剩余: number
  退场进度: number | null
}

export interface 本帧决策 {
  取样: boolean
  复位: boolean
  寻帧?: number
  速率: number
  跨帧权重: number
  跨帧帧数: number
  跨帧剩余: number
  阶段: 入场阶段
}

export type 入场阶段 = '未就绪' | '首次定位' | '已落位' | '追帧' | '定帧'

export interface 阶段输入 {
  进: number
  就绪: number
  视频宽: number
  退场进度: number | null
  本批已落位: boolean
  本批已校正: boolean
}

export function 取本帧阶段(输: 阶段输入): 入场阶段 {
  if (输.进 <= 归零阈) return '未就绪'
  if (!(输.就绪 >= 2) || !(输.视频宽 > 0)) return '未就绪'
  if (输.退场进度 !== null || 输.进 >= 1) return '定帧'
  if (!输.本批已落位) return '首次定位'
  if (输.本批已校正) return '追帧'
  return '已落位'
}

export function 步进校正(前: boolean, 定位成功: boolean): boolean {
  return 前 || 定位成功
}

export function 取跨帧帧数(跳秒: number): number {
  const 帧秒 = 1 / 判据帧每秒
  if (!(跳秒 > 跨帧触发倍 * 帧秒) || !Number.isFinite(跳秒)) return 0
  return Math.min(跨帧上限帧数, Math.max(2, Math.ceil(跳秒 / 帧秒)))
}

export function 取下一跨帧剩余(剩余: number): number {
  if (!(剩余 > 0) || !Number.isFinite(剩余)) return 0
  return 剩余 - 1
}

export function 取本帧决策(输: 决策输入): 本帧决策 {
  const 阶段 = 取本帧阶段({
    进: 输.进,
    就绪: 输.就绪,
    视频宽: 输.视频宽,
    退场进度: 输.退场进度,
    本批已落位: 输.本批已落位,
    本批已校正: 输.本批已校正,
  })
  if (输.进 <= 归零阈) {
    return { 取样: false, 复位: true, 寻帧: 0, 速率: 1, 跨帧权重: 0, 跨帧帧数: 0, 跨帧剩余: 0, 阶段 }
  }
  const 取样 = 取样资格(输.就绪, 输.视频宽, 输.正在寻帧, 输.令牌匹配, 输.本批已落位)
  const 差 = 输.目标秒 - 输.视频秒
  const 差α = 输.斜率 > 0 && Number.isFinite(差) ? Math.abs(差) / 输.斜率 : Number.POSITIVE_INFINITY
  const 可寻 = 可取寻帧(输.现在, 输.上次定位, 输.落位毫秒, 输.视频秒, 输.目标秒, 输.正在寻帧, 输.就绪)
  const 容差秒 = 取漂移容差(输.进, 输.时刻)
  const 该校正 =
    !输.本批已校正 &&
    差α > 容差上限α &&
    校正可行(容差秒, 输.整片秒) &&
    Math.abs(差) >= 归零阈
  const 跳秒 =
    输.上帧备妥 && Number.isFinite(输.上帧视频秒) ? Math.abs(输.视频秒 - 输.上帧视频秒) : 0
  const 起跨 = 取样 ? 取跨帧帧数(跳秒) : 0
  const 跨帧帧数 = 起跨 > 0 ? 起跨 : 输.跨帧帧数
  const 跨帧权重 = 起跨 > 0 ? 1 / 起跨 : 输.跨帧权重
  const 跨帧剩余 = 起跨 > 0 ? 取下一跨帧剩余(起跨) : 取样 ? 取下一跨帧剩余(输.跨帧剩余) : 输.跨帧剩余
  const 跨 = 起跨 > 0 || 输.跨帧剩余 > 0 ? 跨帧权重 : 0
  if (该校正 && 可寻) {
    return {
      取样,
      复位: false,
      寻帧: 输.目标秒,
      速率: 输.速率,
      跨帧权重: 跨,
      跨帧帧数,
      跨帧剩余,
      阶段,
    }
  }
  return {
    取样,
    复位: false,
    速率: 取追帧速率(输.速率, 差, 输.斜率),
    跨帧权重: 跨,
    跨帧帧数,
    跨帧剩余,
    阶段,
  }
}

let 共享视频: HTMLVideoElement | null = null
let 静止重画: (() => void) | null = null
let 报过视频错 = false
let 报过速率降级 = false

export function 可取寻帧(
  现在: number,
  上次定位: number,
  落位毫秒: number,
  视频秒: number,
  目标秒: number,
  正在寻帧: boolean,
  就绪: number,
): boolean {
  if (正在寻帧) return false
  if (!(就绪 >= 2)) return false
  if (Math.abs(视频秒 - 目标秒) < 归零阈) return false
  return 现在 - 上次定位 >= 落位毫秒
}

const 落位上限毫秒 = 250
let 本批已校正 = false
let 混合权重 = 0
let 上帧是遮罩 = false
let 跨帧权重 = 0
let 跨帧帧数 = 0
let 跨帧剩余 = 0
let 本帧取样 = false
let 本批已落位 = false
let 入场进度 = 0
let 需归零 = true
let 上次出图 = Number.NEGATIVE_INFINITY
let 阶段: 入场阶段 = '未就绪'
let 上帧视频秒 = Number.NaN
let 上帧备妥 = false
let 上帧字节: Uint8ClampedArray | null = null
let 落位耗时 = 0
let 寻帧起点 = -1
let 上次定位 = Number.NEGATIVE_INFINITY
let 当前令牌 = 0
let 在飞令牌 = -1

export function 本批落位(): boolean {
  return 本批已落位
}

function 复位批次(): void {
  当前令牌 += 1
  在飞令牌 = -1
  本批已校正 = false
  混合权重 = 0
  上帧是遮罩 = false
  跨帧权重 = 0
  跨帧帧数 = 0
  跨帧剩余 = 0
  本帧取样 = false
  本批已落位 = false
  入场进度 = 0
  需归零 = true
  上次出图 = Number.NEGATIVE_INFINITY
  阶段 = '未就绪'
  上帧视频秒 = Number.NaN
  上帧备妥 = false
  上帧字节 = null
  落位耗时 = 0
  寻帧起点 = -1
  上次定位 = Number.NEGATIVE_INFINITY
}

function 定位(视频: HTMLVideoElement, 秒: number): boolean {
  const 现在 = performance.now()
  if (!可取寻帧(现在, 上次定位, 落位耗时, 视频.currentTime, 秒, 视频.seeking, 视频.readyState)) {
    if (视频.readyState >= 2 && Math.abs(视频.currentTime - 秒) < 归零阈) 本批已落位 = true
    return false
  }
  上次定位 = 现在
  寻帧起点 = 现在
  在飞令牌 = 当前令牌
  视频.currentTime = 秒
  return true
}

function 建视频源(): HTMLVideoElement | null {
  if (共享视频) return 共享视频
  if (typeof document === 'undefined' || !document.body) return null
  const 子 = document.createElement('video')
  子.muted = true
  子.playsInline = true
  子.preload = 'auto'
  子.setAttribute('playsinline', '')
  子.setAttribute('webkit-playsinline', '')
  子.style.cssText =
    'position:fixed;left:-9999px;top:0;width:320px;height:206px;opacity:0;pointer-events:none'
  子.addEventListener('seeked', () => {
    if (在飞令牌 !== 当前令牌) return
    在飞令牌 = -1
    if (寻帧起点 >= 0) {
      落位耗时 = Math.min(落位上限毫秒, Math.max(0, performance.now() - 寻帧起点))
      寻帧起点 = -1
    }
    if (子.readyState < 2) return
    if (上帧是遮罩) 混合权重 = 1
    本批已落位 = true
    if (静止重画) 静止重画()
  })
  子.addEventListener('error', () => {
    if (报过视频错) return
    报过视频错 = true
    const 码 = 子.error?.code ?? 0
    chuFaCuoWuShangBao({
      leiBie: 'ziYuan',
      cuoWu: new Error(`guoDuShiPinCuoWu:${码}`),
      shiJianChuo: Date.now(),
      fuJia: { laiYuan: 'guoDuShiPin', 码 },
    })
    if (import.meta.env.DEV) console.warn('[过渡视频] 素材未能解码，按回退遮罩走', 码)
  })
  子.addEventListener('stalled', () => {
    if (import.meta.env.DEV) console.warn('[过渡视频] 取流停滞，等它自己恢复')
  })
  子.src = 视频地址
  document.body.appendChild(子)
  共享视频 = 子
  return 子
}

if (typeof document !== 'undefined') {
  const 预热 = (): void => {
    建视频源()
  }
  if (document.body) 预热()
  else document.addEventListener('DOMContentLoaded', 预热, { once: true })
}

const 顶点着色 =
  'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }'

const 片元着色 =
  'precision mediump float; varying vec2 vUv; uniform sampler2D uSrc; uniform vec4 uBox;' +
  ' uniform vec3 uInk; uniform float uFade; uniform float uFill;' +
  ' void main(){ vec2 p = vec2(mix(uBox.x, uBox.z, vUv.x), mix(uBox.w, uBox.y, vUv.y));' +
  ' vec3 c = texture2D(uSrc, p).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));' +
  ' float m = 1.0 - smoothstep(0.05, 0.15, l); m = m + (1.0 - m) * uFill;' +
  ' float a = m * uFade; gl_FragColor = vec4(uInk * a, a); }'

interface 着色器 {
  上下文: WebGLRenderingContext
  程序: WebGLProgram
  贴图甲: WebGLTexture
  贴图乙: WebGLTexture
  用甲: boolean
  源位: WebGLUniformLocation | null
  框位: WebGLUniformLocation | null
  墨位: WebGLUniformLocation | null
  淡位: WebGLUniformLocation | null
  补位: WebGLUniformLocation | null
}

const 拆色 = (色: string): [number, number, number] => {
  const 值 = Number.parseInt(色.trim().replace('#', ''), 16)
  if (!Number.isFinite(值)) return [0.039, 0.039, 0.047]
  return [((值 >> 16) & 255) / 255, ((值 >> 8) & 255) / 255, (值 & 255) / 255]
}

export interface 渲染器 {
  设尺寸(宽: number, 高: number, 比: number): void
  取入场进度(页面就绪: boolean, banBen?: number): number
  画(入场进度: number, 退场进度: number | null, 配色: 配色方案, banBen?: number, 页面就绪?: boolean): void
  释放(): void
}

let 已预热素材 = false

export function 预热过渡素材(): void {
  if (已预热素材) return
  已预热素材 = true
  const 预热视频 = 建视频源()
  if (!预热视频) return
  const 停住预热 = (): void => {
    预热视频.pause()
  }
  const 起播预热 = 预热视频.play()
  if (起播预热 && typeof 起播预热.catch === 'function') 起播预热.catch(() => undefined)
  if (预热视频.readyState >= 2) 停住预热()
  else 预热视频.addEventListener('loadeddata', 停住预热, { once: true })
}

export function 建渲染器(画布: HTMLCanvasElement): 渲染器 {
  let 宽 = 0
  let 高 = 0
  let 比 = 1
  let 着色: 着色器 | null = null
  let 平笔: CanvasRenderingContext2D | null = null
  let 视频: HTMLVideoElement | null = null
  let 覆盖秒 = 0
  let 时刻表: number[] = []
  let 当前批次 = -1
  let 已上传真实帧 = false
  let 已上报空批次 = false

  const 取样布 = document.createElement('canvas')
  const 取样笔 = 取样布.getContext('2d', { willReadFrequently: true })

  function 建着色(): 着色器 | null {
    let gl: WebGLRenderingContext | null = null
    try {
      gl = 画布.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
      }) as WebGLRenderingContext | null
    } catch {
      gl = null
    }
    if (!gl) return null
    const 编译 = (型: number, 源: string): WebGLShader | null => {
      const 片 = gl!.createShader(型)
      if (!片) return null
      gl!.shaderSource(片, 源)
      gl!.compileShader(片)
      return gl!.getShaderParameter(片, gl!.COMPILE_STATUS) ? 片 : null
    }
    const 顶片 = 编译(gl.VERTEX_SHADER, 顶点着色)
    const 元片 = 编译(gl.FRAGMENT_SHADER, 片元着色)
    if (!顶片 || !元片) return null
    const 程序 = gl.createProgram()
    if (!程序) return null
    gl.attachShader(程序, 顶片)
    gl.attachShader(程序, 元片)
    gl.linkProgram(程序)
    if (!gl.getProgramParameter(程序, gl.LINK_STATUS)) return null
    gl.useProgram(程序)
    const 缓冲 = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, 缓冲)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const 槽 = gl.getAttribLocation(程序, 'aPos')
    gl.enableVertexAttribArray(槽)
    gl.vertexAttribPointer(槽, 2, gl.FLOAT, false, 0, 0)
    const 建贴图 = (): WebGLTexture => {
      const 贴 = gl!.createTexture()!
      gl!.activeTexture(gl!.TEXTURE0)
      gl!.bindTexture(gl!.TEXTURE_2D, 贴)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR)
      return 贴
    }
    return {
      上下文: gl,
      程序,
      贴图甲: 建贴图(),
      贴图乙: 建贴图(),
      用甲: false,
      源位: gl.getUniformLocation(程序, 'uSrc'),
      框位: gl.getUniformLocation(程序, 'uBox'),
      墨位: gl.getUniformLocation(程序, 'uInk'),
      淡位: gl.getUniformLocation(程序, 'uFade'),
      补位: gl.getUniformLocation(程序, 'uFill'),
    }
  }

  function 停住(秒: number): void {
    if (!视频) return
    if (!视频.paused) 视频.pause()
    定位(视频, 秒)
  }

  function 起播(视频: HTMLVideoElement): void {
    const 起播 = 视频.play()
    if (起播 && typeof 起播.catch === 'function') 起播.catch(() => undefined)
  }

  function 驱动(进: number, 退场进度: number | null, banBen: number, 页面就绪: boolean): void {
    if (!视频) return
    if (banBen !== 当前批次) {
      当前批次 = banBen
      复位批次()
    }
    if (进 <= 归零阈) {
      if (阶段 !== '未就绪') {
        复位批次()
        停住(0)
        return
      }
      if (退场进度 !== null) {
        停住(0)
        return
      }
      if (需归零) {
        if (!(视频.readyState >= 2 && 视频.videoWidth > 0 && Math.abs(视频.currentTime) < 归零阈)) {
          停住(0)
          return
        }
        需归零 = false
      }
      本批已落位 = true
      设播放速率(视频, 取播放速率(进, 时刻表))
      if (视频.paused) 起播(视频)
      return
    }
    if (!覆盖秒 && 视频.duration > 0) 覆盖秒 = 取覆盖秒(视频.duration)
    if (!覆盖秒) return
    const 目标 = 取覆盖时刻(进, 时刻表)
    if (退场进度 !== null || 进 >= 1) {
      if (!视频.paused) 视频.pause()
      跨帧权重 = 0
      跨帧帧数 = 0
      跨帧剩余 = 0
      混合权重 = 0
      上帧是遮罩 = false
      本帧取样 = 视频.readyState >= 2 && 视频.videoWidth > 0
      定位(视频, 目标)
      if (!已上传真实帧 && !已上报空批次) {
        已上报空批次 = true
        const 原因 = 视频.readyState < 2 ? 'weiJiuXu' : 'weiCaiYang'
        if (import.meta.env.DEV) console.warn('[过渡视频] 本批次未取到真实帧，按回退遮罩走', 原因)
        chuFaCuoWuShangBao({
          leiBie: 'ziYuan',
          cuoWu: new Error(`guoDuHuiTuiMo:${原因}`),
          shiJianChuo: Date.now(),
          fuJia: { laiYuan: 'guoDuHuiTuiMo', 原因 },
        })
      }
      return
    }
    if (!页面就绪 && 进 >= 未就绪封顶 - 1e-9) {
      if (!视频.paused) 视频.pause()
      跨帧权重 = 0
      跨帧帧数 = 0
      跨帧剩余 = 0
      本批已落位 = true
    }
    const 决策 = 取本帧决策({
      进,
      目标秒: 目标,
      视频秒: 视频.currentTime,
      就绪: 视频.readyState,
      视频宽: 视频.videoWidth,
      令牌匹配: 当前令牌 === 在飞令牌 || 本批已落位,
      本批已落位,
      正在寻帧: 视频.seeking,
      本批已校正,
      斜率: 取覆盖斜率(进, 时刻表),
      整片秒: 覆盖秒,
      速率: 取播放速率(进, 时刻表),
      落位毫秒: 落位耗时,
      上次定位,
      现在: performance.now(),
      时刻: 时刻表,
      上帧视频秒,
      上帧备妥,
      跨帧权重,
      跨帧帧数,
      跨帧剩余,
      退场进度,
    })
    跨帧权重 = 决策.跨帧权重
    跨帧帧数 = 决策.跨帧帧数
    跨帧剩余 = 决策.跨帧剩余
    本帧取样 = 决策.取样
    阶段 = 决策.阶段
    if (决策.寻帧 !== undefined) {
      本批已校正 = 步进校正(本批已校正, 定位(视频, 决策.寻帧))
    } else if (Math.abs(视频.playbackRate - 决策.速率) > 速率微调阈值) {
      设播放速率(视频, 决策.速率)
    }
    if (视频.paused) {
      const 起播 = 视频.play()
      if (起播 && typeof 起播.catch === 'function') 起播.catch(() => undefined)
    }
  }

  function 取下一混合权重(权重: number, 遮罩: number): number {
    const 按帧 = 1 / 混合帧数
    const 按判据 = 容差上限α / Math.max(遮罩, 1e-6)
    return Math.max(0, 权重 - Math.min(按帧, 按判据))
  }

  function 出图(进: number, 墨: [number, number, number], 淡值: number): void {
    if (诊断) {
      诊断.出图数 += 1
      if (诊断.首图 < 0) 诊断.首图 = performance.now()
    }
    const 补值 = 平滑(补齐起算, 1, 进)
    const 可取样 = 视频 !== null && 本帧取样

    const 混 = 可取样 ? 混合权重 : 0
    const 有上帧 = 上帧备妥
    const 跨 = 可取样 && 有上帧 ? 跨帧权重 : 0
    const 可沿用 = !可取样 && 已上传真实帧 && 补值 <= 0
    if (着色) {
      const { 上下文: gl, 贴图甲, 贴图乙, 源位, 框位, 墨位, 淡位, 补位 } = 着色
      gl.viewport(0, 0, 画布.width, 画布.height)
      if (!可取样 && !可沿用) {
        混合权重 = 1
        上帧是遮罩 = true
        const 度 = 取回退罩(进) * 淡值
        gl.clearColor(墨[0] * 度, 墨[1] * 度, 墨[2] * 度, 度)
        gl.clear(gl.COLOR_BUFFER_BIT)
        return
      }
      const [左, 顶, 右, 底] = 取采样区(宽, 高, 视频!.videoWidth, 视频!.videoHeight)
      if (混 > 0) {
        const 垫 = 取回退罩(进) * 淡值 * 混
        gl.clearColor(墨[0] * 垫, 墨[1] * 垫, 墨[2] * 垫, 垫)
      } else {
        gl.clearColor(0, 0, 0, 0)
      }
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (可取样) {
        const 新贴图 = 着色.用甲 ? 贴图乙 : 贴图甲
        gl.bindTexture(gl.TEXTURE_2D, 新贴图)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, 视频)
        着色.用甲 = !着色.用甲
        已上传真实帧 = true
        上帧视频秒 = 视频!.currentTime
        上帧备妥 = true
      }
      const 现贴图 = 着色.用甲 ? 贴图甲 : 贴图乙
      const 旧贴图 = 着色.用甲 ? 贴图乙 : 贴图甲
      gl.uniform1i(源位, 0)
      gl.uniform4f(框位, 左, 顶, 右, 底)
      gl.uniform3f(墨位, 墨[0], 墨[1], 墨[2])
      gl.uniform1f(补位, 补值)
      if (跨 > 0 && 有上帧) {
        gl.bindTexture(gl.TEXTURE_2D, 旧贴图)
        gl.uniform1f(淡位, 淡值 * (1 - 混) * (1 - 跨))
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      gl.bindTexture(gl.TEXTURE_2D, 现贴图)
      gl.uniform1f(淡位, 淡值 * (1 - 混) * (跨 > 0 ? 跨 : 1))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      上帧是遮罩 = false
      if (可取样 && 混合权重 > 0) 混合权重 = 取下一混合权重(混合权重, 取回退罩(进))
      return
    }
    if (!平笔) return
    平笔.setTransform(1, 0, 0, 1, 0, 0)
    平笔.globalAlpha = 1
    平笔.clearRect(0, 0, 画布.width, 画布.height)
    if (!可取样 && !可沿用) {
      混合权重 = 1
      上帧是遮罩 = true
      const 度 = 取回退罩(进) * 淡值
      平笔.fillStyle = `rgba(${Math.round(墨[0] * 255)}, ${Math.round(墨[1] * 255)}, ${Math.round(墨[2] * 255)}, ${度})`
      平笔.fillRect(0, 0, 画布.width, 画布.height)
      return
    }
    if (混 > 0) {
      const 垫 = 取回退罩(进) * 淡值 * 混
      平笔.fillStyle = `rgba(${Math.round(墨[0] * 255)}, ${Math.round(墨[1] * 255)}, ${Math.round(墨[2] * 255)}, ${垫})`
      平笔.fillRect(0, 0, 画布.width, 画布.height)
    }
    if (可取样) {
      const 源 = 视频!
      const 样宽 = 取样布.width
      const 样高 = 取样布.height
      const [左, 顶, 右, 底] = 取采样区(宽, 高, 源.videoWidth, 源.videoHeight)
      取样笔!.drawImage(
        源,
        左 * 源.videoWidth,
        顶 * 源.videoHeight,
        (右 - 左) * 源.videoWidth,
        (底 - 顶) * 源.videoHeight,
        0,
        0,
        样宽,
        样高,
      )
      const 图 = 取样笔!.getImageData(0, 0, 样宽, 样高)
      const 字节 = 图.data
      const 红 = Math.round(墨[0] * 255)
      const 绿 = Math.round(墨[1] * 255)
      const 蓝 = Math.round(墨[2] * 255)
      for (let i = 0; i < 字节.length; i += 4) {
        const 亮 = (字节[i] * 0.299 + 字节[i + 1] * 0.587 + 字节[i + 2] * 0.114) / 255
        字节[i] = 红
        字节[i + 1] = 绿
        字节[i + 2] = 蓝
        字节[i + 3] = Math.round(取遮罩(亮, 补值) * 255)
      }
      const 实帧 = new Uint8ClampedArray(字节)
      if (跨 > 0 && 上帧字节 && 上帧字节.length === 字节.length) {
        for (let i = 0; i < 字节.length; i += 4) {
          for (let k = 0; k < 4; k += 1) 字节[i + k] = Math.round((1 - 跨) * 上帧字节[i + k] + 跨 * 字节[i + k])
        }
      }
      取样笔!.putImageData(图, 0, 0)
      上帧字节 = 实帧
      上帧视频秒 = 视频!.currentTime
      上帧备妥 = true
      已上传真实帧 = true
    }
    平笔.imageSmoothingEnabled = true
    平笔.imageSmoothingQuality = 'high'
    平笔.globalAlpha = 淡值 * (1 - 混)
    平笔.drawImage(取样布, 0, 0, 画布.width, 画布.height)
    平笔.globalAlpha = 1
    if (可取样 && 混合权重 > 0) 混合权重 = 取下一混合权重(混合权重, 取回退罩(进))
  }

  function 清空(): void {
    if (着色) {
      着色.上下文.clearColor(0, 0, 0, 0)
      着色.上下文.clear(着色.上下文.COLOR_BUFFER_BIT)
      return
    }
    if (!平笔) return
    平笔.setTransform(1, 0, 0, 1, 0, 0)
    平笔.globalAlpha = 1
    平笔.clearRect(0, 0, 画布.width, 画布.height)
  }

  function 设尺寸(新宽: number, 新高: number, 新比: number): void {
    宽 = Math.max(1, Math.floor(新宽))
    高 = Math.max(1, Math.floor(新高))
    比 = Math.min(Math.max(新比, 1), 1.5)
    时刻表 = 取覆盖表(宽 / Math.max(1, 高))
    上次出图 = Number.NEGATIVE_INFINITY
    画布.width = Math.floor(宽 * 比)
    画布.height = Math.floor(高 * 比)
    const 样宽 = Math.max(1, Math.min(取样宽上限, 宽))
    取样布.width = 样宽
    取样布.height = Math.max(1, Math.round((样宽 * 高) / Math.max(1, 宽)))
    if (着色) 着色.上下文.viewport(0, 0, 画布.width, 画布.height)
    if (平笔) {
      平笔.setTransform(1, 0, 0, 1, 0, 0)
      平笔.clearRect(0, 0, 画布.width, 画布.height)
    }
  }

  function 取入场进度(页面就绪: boolean, banBen: number): number {
    if (banBen !== 当前批次) return 0
    if (!视频 || !时刻表.length) return 入场进度
    if (!(视频.readyState >= 2) || !(视频.videoWidth > 0)) return 入场进度
    const 封顶 = 页面就绪 ? 1 : 未就绪封顶
    入场进度 = Math.min(封顶, Math.max(入场进度, 取覆盖进(视频.currentTime, 时刻表)))
    return 入场进度
  }

  function 画(入场进度值: number, 退场进度: number | null, 配色: 配色方案, banBen = 0, 页面就绪 = false): void {
    if (!宽 || !高) return
    if (诊断) {
      if (页面就绪 && 诊断.就绪 < 0) 诊断.就绪 = performance.now()
      if (退场进度 !== null && 诊断.淡出 < 0) 诊断.淡出 = performance.now()
    }
    const 进 = 夹(入场进度值)
    const 淡值 = 退场进度 === null ? 1 : 1 - 夹(退场进度)
    const 墨 = 拆色(配色.带)
    驱动(进, 退场进度, banBen, 页面就绪)
    if (进 <= 归零阈) {
      清空()
      静止重画 = null
      return
    }
    if (退场进度 === null && performance.now() - 上次出图 < 呈现最小间隔毫秒) {
      return
    }
    上次出图 = performance.now()
    出图(进, 墨, 淡值)
    静止重画 = () => 画(进, 退场进度, 配色, banBen, 页面就绪)
  }

  function 释放(): void {
    静止重画 = null
    当前批次 = -1
    if (视频) 视频.pause()
    视频 = null
    if (共享视频) {
      共享视频.pause()
      共享视频.removeAttribute('src')
      共享视频.load()
      共享视频.remove()
      共享视频 = null
    }
    报过视频错 = false
    报过速率降级 = false
    速率上限 = 速率初值
    复位批次()
    if (着色) {
      着色.上下文.deleteTexture(着色.贴图甲)
      着色.上下文.deleteTexture(着色.贴图乙)
      着色.上下文.deleteProgram(着色.程序)
      着色 = null
    }
  }

  着色 = 建着色()
  if (!着色) {
    try {
      平笔 = 画布.getContext('2d')
    } catch {
      平笔 = null
    }
  }
  视频 = 建视频源()
  if (视频 && Number.isFinite(视频.duration) && 视频.duration > 0) {
    覆盖秒 = 取覆盖秒(视频.duration)
  }
  if (视频) 定位(视频, 时刻表[0] ?? 0)
  宽 = Math.max(1, 画布.clientWidth || 1)
  高 = Math.max(1, 画布.clientHeight || 1)
  时刻表 = 取覆盖表(宽 / Math.max(1, 高))

  return { 设尺寸, 取入场进度, 画, 释放 }
}
