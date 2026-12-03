import {
  GuoDuRuChangHaoMiao,
  GuoDuTuiChangHaoMiao,
  GuoDuTuiChangShouWeiHaoMiao,
} from '@/router/预取'

export const 节奏 = {
  入场总时长: GuoDuRuChangHaoMiao,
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

const 视频地址 = `${import.meta.env.BASE_URL}过渡/笔刷.mp4`
const 覆盖段占比 = 0.55
const 遮罩软起 = 0.05
const 遮罩软止 = 0.15
const 补齐起算 = 0.9
const 回退落满 = 0.9
const 漂移容差 = 0.15
const 连帧间隔 = 120
const 取样宽上限 = 320
const 速率下限 = 0.2
const 速率上限 = 12
const 速率微调阈值 = 0.04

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

export function 取播放速率(入场进度: number, 时刻: number[]): number {
  const 进 = 夹(入场进度)
  const 进甲 = Math.min(1, 进 + 0.02)
  const 进乙 = Math.max(0, 进 - 0.02)
  const 跨 = 进甲 - 进乙
  const 差 = 跨 > 1e-6 ? (取覆盖时刻(进甲, 时刻) - 取覆盖时刻(进乙, 时刻)) / 跨 : 1
  return Math.min(速率上限, Math.max(速率下限, 差 * (1000 / 节奏.入场总时长)))
}

let 共享视频: HTMLVideoElement | null = null
let 静止重画: (() => void) | null = null


function 定位(视频: HTMLVideoElement, 秒: number): void {
  if (Math.abs(视频.currentTime - 秒) < 0.005) return
  视频.currentTime = 秒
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
    if (静止重画) 静止重画()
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
  贴图: WebGLTexture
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
  画(入场进度: number, 退场进度: number | null, 配色: 配色方案): void
  释放(): void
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
  let 已落位 = false
  let 上次进 = -1
  let 上次时刻 = 0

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
    const 贴图 = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, 贴图)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    return {
      上下文: gl,
      程序,
      贴图,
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

  function 驱动(进: number): void {
    if (!视频) return
    const 现在 = performance.now()
    const 连帧 = 现在 - 上次时刻 < 连帧间隔
    上次时刻 = 现在
    if (进 <= 0) {
      停住(0)
      已落位 = false
      上次进 = -1
      return
    }
    if (!覆盖秒 && 视频.duration > 0) 覆盖秒 = 取覆盖秒(视频.duration)
    if (!覆盖秒) return
    const 目标 = 取覆盖时刻(进, 时刻表)
    if (进 >= 1) {
      if (!已落位) {
        已落位 = true
        停住(目标)
      }
      上次进 = 1
      return
    }
    已落位 = false
    if (进 <= 上次进 || !连帧) {
      停住(目标)
    } else if (视频.paused) {
      定位(视频, 目标)
      视频.playbackRate = 取播放速率(进, 时刻表)
      const 起播 = 视频.play()
      if (起播 && typeof 起播.catch === 'function') 起播.catch(() => undefined)
    } else if (Math.abs(视频.currentTime - 目标) > 漂移容差) {
      定位(视频, 目标)
      视频.playbackRate = 取播放速率(进, 时刻表)
    } else {
      const 速率 = 取播放速率(进, 时刻表)
      if (Math.abs(视频.playbackRate - 速率) > 速率微调阈值) 视频.playbackRate = 速率
    }
    上次进 = 进
  }

  function 出图(进: number, 墨: [number, number, number], 淡值: number): void {
    const 补值 = 平滑(补齐起算, 1, 进)
    const 可取样 = 视频 !== null && 视频.readyState >= 2 && 视频.videoWidth > 0
    if (着色) {
      const { 上下文: gl, 贴图, 源位, 框位, 墨位, 淡位, 补位 } = 着色
      gl.viewport(0, 0, 画布.width, 画布.height)
      if (!可取样) {
        const 度 = 取回退罩(进) * 淡值
        gl.clearColor(墨[0] * 度, 墨[1] * 度, 墨[2] * 度, 度)
        gl.clear(gl.COLOR_BUFFER_BIT)
        return
      }
      const [左, 顶, 右, 底] = 取采样区(宽, 高, 视频!.videoWidth, 视频!.videoHeight)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bindTexture(gl.TEXTURE_2D, 贴图)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, 视频)
      gl.uniform1i(源位, 0)
      gl.uniform4f(框位, 左, 顶, 右, 底)
      gl.uniform3f(墨位, 墨[0], 墨[1], 墨[2])
      gl.uniform1f(淡位, 淡值)
      gl.uniform1f(补位, 补值)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return
    }
    if (!平笔) return
    平笔.setTransform(1, 0, 0, 1, 0, 0)
    平笔.globalAlpha = 1
    平笔.clearRect(0, 0, 画布.width, 画布.height)
    if (!可取样) {
      const 度 = 取回退罩(进) * 淡值
      平笔.fillStyle = `rgba(${Math.round(墨[0] * 255)}, ${Math.round(墨[1] * 255)}, ${Math.round(墨[2] * 255)}, ${度})`
      平笔.fillRect(0, 0, 画布.width, 画布.height)
      return
    }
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
    取样笔!.putImageData(图, 0, 0)
    平笔.imageSmoothingEnabled = true
    平笔.imageSmoothingQuality = 'high'
    平笔.globalAlpha = 淡值
    平笔.drawImage(取样布, 0, 0, 画布.width, 画布.height)
    平笔.globalAlpha = 1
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

  function 画(入场进度: number, 退场进度: number | null, 配色: 配色方案): void {
    if (!宽 || !高) return
    const 进 = 夹(入场进度)
    const 淡值 = 退场进度 === null ? 1 : 1 - 夹(退场进度)
    const 墨 = 拆色(配色.带)
    驱动(进)
    if (进 <= 0) {
      清空()
      静止重画 = null
      return
    }
    出图(进, 墨, 淡值)
    静止重画 = () => 出图(进, 墨, 淡值)
  }

  function 释放(): void {
    静止重画 = null
    已落位 = false
    上次进 = -1
    if (视频) {
      视频.pause()
      定位(视频, 0)
    }
    if (着色) {
      着色.上下文.deleteTexture(着色.贴图)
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
  宽 = Math.max(1, 画布.clientWidth || 1)
  高 = Math.max(1, 画布.clientHeight || 1)
  时刻表 = 取覆盖表(宽 / Math.max(1, 高))

  return { 设尺寸, 画, 释放 }
}
