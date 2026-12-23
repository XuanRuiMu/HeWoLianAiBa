import { chuFaCuoWuShangBao } from '@/utils/错误上报'
import { 前端日志 } from '@/utils/前端日志'
import { 取图片URL, 笔刷过渡路径 } from '@/config/图片资源'

interface 配色方案 {
  带: string
  光: string
}

const 配色表: Record<'深' | '浅', 配色方案> = {
  深: { 带: '#0a0a0c', 光: '#d9d7e2' },
  浅: { 带: '#B8741A', 光: '#f6e9c8' },
}

export function 取配色(浅色: boolean): 配色方案 {
  return 浅色 ? 配色表.浅 : 配色表.深
}

export const 遮罩软起 = 0.05
export const 遮罩软止 = 0.15

const 视频地址 = 取图片URL(笔刷过渡路径)
const 取样宽上限 = 320
const 速率上限倍数 = 8
const 盖满占比下限 = 0.52
const 盖满占比上限 = 0.57
export const 素材盖满占比 = 0.53
const 归零阈 = 0.001
export const 呼吸最大半径比 = 0.25

const 夹 = (值: number): number => Math.min(1, Math.max(0, 值))

function 平滑(起: number, 止: number, 值: number): number {
  const 段 = 夹((值 - 起) / (止 - 起))
  return 段 * 段 * (3 - 2 * 段)
}

export function 取遮罩(亮度: number): number {
  return 1 - 平滑(遮罩软起, 遮罩软止, 亮度)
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

export const 拆色 = (色: string): [number, number, number] => {
  const 值 = Number.parseInt(色.trim().replace('#', ''), 16)
  if (!Number.isFinite(值)) return [0.039, 0.039, 0.047]
  return [((值 >> 16) & 255) / 255, ((值 >> 8) & 255) / 255, (值 & 255) / 255]
}

export function 取盖满秒(视频秒: number): number | null {
  if (!Number.isFinite(视频秒) || 视频秒 <= 0) return null
  return 视频秒 * Math.min(盖满占比上限, Math.max(盖满占比下限, 素材盖满占比))
}

export function 取铺墨速率(视频秒: number, 铺墨毫秒: number): number | null {
  const 盖满秒 = 取盖满秒(视频秒)
  if (盖满秒 === null) return null
  const 铺墨秒 = Math.max(0.001, 铺墨毫秒 / 1000)
  return Math.min(速率上限倍数, 盖满秒 / 铺墨秒)
}

export interface 呼吸形态 {
  半径比: number
  强度: number
}

const 呼吸关键帧: ReadonlyArray<{ 相位: number; 半径比: number; 强度: number }> = [
  { 相位: 0 / 6, 半径比: 0, 强度: 0 },
  { 相位: 1 / 6, 半径比: 0.14, 强度: 0.28 },
  { 相位: 2 / 6, 半径比: 0.58, 强度: 0.34 },
  { 相位: 3 / 6, 半径比: 1, 强度: 0.62 },
  { 相位: 4 / 6, 半径比: 0.58, 强度: 0.34 },
  { 相位: 5 / 6, 半径比: 0.14, 强度: 0.28 },
  { 相位: 6 / 6, 半径比: 0, 强度: 0 },
]

export function 取呼吸形态(相位: number): 呼吸形态 {
  const 归一 = Number.isFinite(相位) ? ((相位 % 1) + 1) % 1 : 0
  const 段数 = 呼吸关键帧.length - 1
  const 位 = 归一 * 段数
  const 序 = Math.min(段数 - 1, Math.floor(位))
  const 内 = 位 - 序
  const 滑 = 内 * 内 * (3 - 2 * 内)
  const 前 = 呼吸关键帧[序]
  const 后 = 呼吸关键帧[序 + 1]
  return {
    半径比: 前.半径比 + (后.半径比 - 前.半径比) * 滑,
    强度: 前.强度 + (后.强度 - 前.强度) * 滑,
  }
}

export function 取呼吸半径(宽: number, 高: number): number {
  const 短边 = Math.min(宽, 高)
  if (!Number.isFinite(短边) || 短边 <= 0) return 0
  return 短边 * 呼吸最大半径比
}

const 顶点着色 =
  'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }'

const 片元着色 =
  'precision mediump float; varying vec2 vUv; uniform sampler2D uSrc; uniform vec4 uBox;' +
  ' uniform vec3 uInk;' +
  ' void main(){ vec2 p = vec2(mix(uBox.x, uBox.z, vUv.x), mix(uBox.w, uBox.y, vUv.y));' +
  ' vec3 c = texture2D(uSrc, p).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));' +
  ` float a = 1.0 - smoothstep(${遮罩软起}, ${遮罩软止}, l);` +
  ' gl_FragColor = vec4(uInk * a, a); }'

const 呼吸片元着色 =
  'precision mediump float; varying vec2 vUv; uniform vec3 uInk; uniform vec3 uLight;' +
  ' uniform float uAspect; uniform float uRadius; uniform float uStrength;' +
  ' void main(){ vec2 p = (vUv - vec2(0.5)) * vec2(uAspect, 1.0);' +
  ' float d = length(p) / max(uRadius, 0.0001);' +
  ' float g = smoothstep(1.0, 0.0, d); g = g * g * (3.0 - 2.0 * g);' +
  ' vec3 c = mix(uInk, uLight, clamp(g * uStrength, 0.0, 1.0));' +
  ' gl_FragColor = vec4(c, 1.0); }'

interface 着色器 {
  上下文: WebGLRenderingContext
  缓冲: WebGLBuffer
  程序: WebGLProgram
  主槽: number
  贴图: WebGLTexture
  源位: WebGLUniformLocation | null
  框位: WebGLUniformLocation | null
  墨位: WebGLUniformLocation | null
  呼吸程序: WebGLProgram | null
  呼槽: number
  呼墨位: WebGLUniformLocation | null
  呼光位: WebGLUniformLocation | null
  呼横比位: WebGLUniformLocation | null
  呼径位: WebGLUniformLocation | null
  呼强位: WebGLUniformLocation | null
}

export interface 渲染器 {
  设尺寸(宽: number, 高: number, 比: number): void
  起播(铺墨时长毫秒: number): void
  冻结(): void
  画(
    铺墨进度: number,
    配色: 配色方案,
    banBen: number,
    呼吸相位: number,
    冻结: boolean,
  ): void
  释放(): void
}

function 建视频(cuoWuHuiDiao: (码: number) => void): HTMLVideoElement | null {
  if (typeof document === 'undefined' || !document.body) return null
  const 子 = document.createElement('video')
  子.muted = true
  子.playsInline = true
  子.preload = 'auto'
  子.setAttribute('playsinline', '')
  子.setAttribute('webkit-playsinline', '')
  子.style.cssText =
    'position:fixed;left:-9999px;top:0;width:320px;height:206px;opacity:0;pointer-events:none'
  子.addEventListener('error', () => cuoWuHuiDiao(子.error?.code ?? 0))
  子.src = 视频地址
  document.body.appendChild(子)
  return 子
}

export function 建渲染器(画布: HTMLCanvasElement): 渲染器 {
  let 宽 = Math.max(1, 画布.clientWidth || 1)
  let 高 = Math.max(1, 画布.clientHeight || 1)
  let 比 = 1
  let 着色: 着色器 | null = null
  let 平笔: CanvasRenderingContext2D | null = null
  let 当前批 = -1
  let 已报视频错 = false
  let 待回卷 = false

  const 取样布 = document.createElement('canvas')
  const 取样笔 = 取样布.getContext('2d', { willReadFrequently: true })

  function 报视频错(码: number): void {
    if (已报视频错) return
    已报视频错 = true
    chuFaCuoWuShangBao({
      leiBie: 'ziYuan',
      cuoWu: new Error(`guoDuShiPinCuoWu:${码}`),
      shiJianChuo: Date.now(),
      fuJia: { laiYuan: 'guoDuShiPin', 码 },
    })
    前端日志.warn('过渡视频', '素材未能解码，铺墨阶段保持透明', 码)
  }

  const 视频 = 建视频(报视频错)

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
    const 链 = (片源: string): WebGLProgram | null => {
      const 顶片 = 编译(gl!.VERTEX_SHADER, 顶点着色)
      const 元片 = 编译(gl!.FRAGMENT_SHADER, 片源)
      if (!顶片 || !元片) return null
      const 程序 = gl!.createProgram()
      if (!程序) return null
      gl!.attachShader(程序, 顶片)
      gl!.attachShader(程序, 元片)
      gl!.linkProgram(程序)
      if (!gl!.getProgramParameter(程序, gl!.LINK_STATUS)) return null
      return 程序
    }
    const 程序 = 链(片元着色)
    if (!程序) return null
    const 呼吸程序 = 链(呼吸片元着色)
    const 缓冲 = gl.createBuffer()
    if (!缓冲) return null
    gl.bindBuffer(gl.ARRAY_BUFFER, 缓冲)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const 贴图 = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, 贴图)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    return {
      上下文: gl,
      缓冲,
      程序,
      主槽: gl.getAttribLocation(程序, 'aPos'),
      贴图,
      源位: gl.getUniformLocation(程序, 'uSrc'),
      框位: gl.getUniformLocation(程序, 'uBox'),
      墨位: gl.getUniformLocation(程序, 'uInk'),
      呼吸程序,
      呼槽: 呼吸程序 ? gl.getAttribLocation(呼吸程序, 'aPos') : -1,
      呼墨位: 呼吸程序 ? gl.getUniformLocation(呼吸程序, 'uInk') : null,
      呼光位: 呼吸程序 ? gl.getUniformLocation(呼吸程序, 'uLight') : null,
      呼横比位: 呼吸程序 ? gl.getUniformLocation(呼吸程序, 'uAspect') : null,
      呼径位: 呼吸程序 ? gl.getUniformLocation(呼吸程序, 'uRadius') : null,
      呼强位: 呼吸程序 ? gl.getUniformLocation(呼吸程序, 'uStrength') : null,
    }
  }

  function 设尺寸(新宽: number, 新高: number, 新比: number): void {
    宽 = Math.max(1, Math.floor(新宽))
    高 = Math.max(1, Math.floor(新高))
    比 = Math.min(Math.max(新比, 1), 1.5)
    画布.width = Math.floor(宽 * 比)
    画布.height = Math.floor(高 * 比)
    const 样宽 = Math.max(1, Math.min(取样宽上限, 宽))
    取样布.width = 样宽
    取样布.height = Math.max(1, Math.round((样宽 * 高) / Math.max(1, 宽)))
    if (着色) 着色.上下文.viewport(0, 0, 画布.width, 画布.height)
  }

  function 停在盖满点(): void {
    if (!视频) return
    const 盖满秒 = 取盖满秒(视频.duration)
    if (盖满秒 === null) return
    if (视频.currentTime < 盖满秒) return
    视频.pause()
    视频.currentTime = 盖满秒
  }

  function 冻住(): void {
    if (视频 && !视频.paused) 视频.pause()
  }

  function 起播(铺墨时长毫秒: number): void {
    if (!视频) return
    const 已备 = 视频.readyState >= 1 && 取铺墨速率(视频.duration, 铺墨时长毫秒) !== null
    if (!已备) {
      视频.addEventListener(
        'loadedmetadata',
        () => {
          起播(铺墨时长毫秒)
        },
        { once: true },
      )
      return
    }
    const 播放 = (): void => {
      待回卷 = false
      const 起 = 视频.play()
      if (起 && typeof 起.catch === 'function') 起.catch(() => undefined)
    }
    视频.pause()
    视频.playbackRate = 取铺墨速率(视频.duration, 铺墨时长毫秒) ?? 1
    if (视频.currentTime <= 0.001) {
      播放()
      return
    }
    待回卷 = true
    视频.addEventListener(
      'seeked',
      () => {
        播放()
      },
      { once: true },
    )
    视频.currentTime = 0
  }

  function 清空(): void {
    if (着色) {
      着色.上下文.clearColor(0, 0, 0, 0)
      着色.上下文.clear(着色.上下文.COLOR_BUFFER_BIT)
      return
    }
    if (!平笔) return
    平笔.setTransform(1, 0, 0, 1, 0, 0)
    平笔.clearRect(0, 0, 画布.width, 画布.height)
  }

  function 色串(色: [number, number, number], 透明: number): string {
    return `rgba(${Math.round(色[0] * 255)}, ${Math.round(色[1] * 255)}, ${Math.round(色[2] * 255)}, ${透明})`
  }

  function 填实(墨: [number, number, number]): void {
    if (着色) {
      const { 上下文: gl } = 着色
      gl.viewport(0, 0, 画布.width, 画布.height)
      gl.clearColor(墨[0], 墨[1], 墨[2], 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      return
    }
    if (!平笔) return
    平笔.setTransform(1, 0, 0, 1, 0, 0)
    平笔.globalAlpha = 1
    平笔.clearRect(0, 0, 画布.width, 画布.height)
    平笔.fillStyle = 色串(墨, 1)
    平笔.fillRect(0, 0, 画布.width, 画布.height)
  }

  function 画呼吸(
    墨: [number, number, number],
    光: [number, number, number],
    半径: number,
    强度: number,
  ): void {
    if (半径 <= 0.5 || 强度 <= 0) {
      填实(墨)
      return
    }
    if (着色) {
      const {
        上下文: gl,
        缓冲,
        呼吸程序,
        呼槽,
        呼墨位,
        呼光位,
        呼横比位,
        呼径位,
        呼强位,
      } = 着色
      if (!呼吸程序) {
        填实(墨)
        return
      }
      gl.viewport(0, 0, 画布.width, 画布.height)
      gl.useProgram(呼吸程序)
      gl.bindBuffer(gl.ARRAY_BUFFER, 缓冲)
      gl.enableVertexAttribArray(呼槽)
      gl.vertexAttribPointer(呼槽, 2, gl.FLOAT, false, 0, 0)
      gl.uniform3f(呼墨位, 墨[0], 墨[1], 墨[2])
      gl.uniform3f(呼光位, 光[0], 光[1], 光[2])
      gl.uniform1f(呼横比位, 宽 / Math.max(1, 高))
      gl.uniform1f(呼径位, 半径 / Math.max(1, 高))
      gl.uniform1f(呼强位, 强度)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return
    }
    if (!平笔) return
    const 缩放 = 画布.width / Math.max(1, 宽)
    平笔.setTransform(1, 0, 0, 1, 0, 0)
    平笔.globalAlpha = 1
    平笔.clearRect(0, 0, 画布.width, 画布.height)
    平笔.fillStyle = 色串(墨, 1)
    平笔.fillRect(0, 0, 画布.width, 画布.height)
    const 心横 = 画布.width / 2
    const 心纵 = 画布.height / 2
    const 径 = 半径 * 缩放
    const 渐变 = 平笔.createRadialGradient(心横, 心纵, 0, 心横, 心纵, 径)
    渐变.addColorStop(0, 色串(光, 强度))
    渐变.addColorStop(0.5, 色串(光, 强度 * 0.55))
    渐变.addColorStop(1, 色串(光, 0))
    平笔.fillStyle = 渐变
    平笔.fillRect(0, 0, 画布.width, 画布.height)
  }

  function 可取帧(): boolean {
    return 视频 !== null && 视频.readyState >= 2 && 视频.videoWidth > 0
  }

  function 出图(墨: [number, number, number]): void {
    if (!视频 || !可取帧()) {
      清空()
      return
    }
    if (着色) {
      const { 上下文: gl, 缓冲, 程序, 主槽, 贴图, 源位, 框位, 墨位 } = 着色
      const [左, 顶, 右, 底] = 取采样区(宽, 高, 视频.videoWidth, 视频.videoHeight)
      gl.viewport(0, 0, 画布.width, 画布.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(程序)
      gl.bindBuffer(gl.ARRAY_BUFFER, 缓冲)
      gl.enableVertexAttribArray(主槽)
      gl.vertexAttribPointer(主槽, 2, gl.FLOAT, false, 0, 0)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, 贴图)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, 视频)
      gl.uniform1i(源位, 0)
      gl.uniform4f(框位, 左, 顶, 右, 底)
      gl.uniform3f(墨位, 墨[0], 墨[1], 墨[2])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return
    }
    if (!平笔 || !取样笔) return
    const 样宽 = 取样布.width
    const 样高 = 取样布.height
    const [左, 顶, 右, 底] = 取采样区(宽, 高, 视频.videoWidth, 视频.videoHeight)
    取样笔.drawImage(
      视频,
      左 * 视频.videoWidth,
      顶 * 视频.videoHeight,
      (右 - 左) * 视频.videoWidth,
      (底 - 顶) * 视频.videoHeight,
      0,
      0,
      样宽,
      样高,
    )
    const 图 = 取样笔.getImageData(0, 0, 样宽, 样高)
    const 字节 = 图.data
    const 红 = Math.round(墨[0] * 255)
    const 绿 = Math.round(墨[1] * 255)
    const 蓝 = Math.round(墨[2] * 255)
    for (let i = 0; i < 字节.length; i += 4) {
      const 亮 = (字节[i] * 0.299 + 字节[i + 1] * 0.587 + 字节[i + 2] * 0.114) / 255
      字节[i] = 红
      字节[i + 1] = 绿
      字节[i + 2] = 蓝
      字节[i + 3] = Math.round(取遮罩(亮) * 255)
    }
    取样笔.putImageData(图, 0, 0)
    平笔.setTransform(1, 0, 0, 1, 0, 0)
    平笔.clearRect(0, 0, 画布.width, 画布.height)
    平笔.imageSmoothingEnabled = true
    平笔.imageSmoothingQuality = 'high'
    平笔.globalAlpha = 1
    平笔.drawImage(取样布, 0, 0, 画布.width, 画布.height)
    平笔.globalAlpha = 1
  }

  function 画(
    铺墨进度: number,
    配色: 配色方案,
    banBen: number,
    呼吸相位: number,
    冻结: boolean,
  ): void {
    if (!宽 || !高) return
    if (banBen !== 当前批) 当前批 = banBen
    const 墨 = 拆色(配色.带)
    const 光 = 拆色(配色.光)
    if (冻结) 冻住()
    if (呼吸相位 >= 0) {
      冻住()
      const 形态 = 取呼吸形态(呼吸相位)
      画呼吸(墨, 光, 取呼吸半径(宽, 高) * 形态.半径比, 形态.强度)
      return
    }
    const 进 = 夹(铺墨进度)
    if (进 >= 1) {
      填实(墨)
      return
    }
    停在盖满点()
    if (进 <= 归零阈 || 待回卷) {
      清空()
      return
    }
    出图(墨)
  }

  function 释放(): void {
    if (视频) {
      视频.pause()
      视频.removeAttribute('src')
      视频.load()
      视频.remove()
    }
    if (着色) {
      着色.上下文.deleteTexture(着色.贴图)
      着色.上下文.deleteProgram(着色.程序)
      if (着色.呼吸程序) 着色.上下文.deleteProgram(着色.呼吸程序)
      着色.上下文.deleteBuffer(着色.缓冲)
      着色 = null
    }
    平笔 = null
    当前批 = -1
  }

  着色 = 建着色()
  if (!着色) {
    try {
      平笔 = 画布.getContext('2d')
    } catch {
      平笔 = null
    }
  }
  设尺寸(宽, 高, 1)

  return { 设尺寸, 起播, 冻结: 冻住, 画, 释放 }
}
