import { chuFaCuoWuShangBao } from '@/utils/错误上报'
import { 前端日志 } from '@/utils/前端日志'
import { 取图片URL, 笔刷过渡路径 } from '@/config/图片资源'

interface 配色方案 {
  带: string
}

const 配色表: Record<'深' | '浅', 配色方案> = {
  深: { 带: '#0a0a0c' },
  浅: { 带: '#B8741A' },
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

const 顶点着色 =
  'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }'

const 片元着色 =
  'precision mediump float; varying vec2 vUv; uniform sampler2D uSrc; uniform vec4 uBox;' +
  ' uniform vec3 uInk;' +
  ' void main(){ vec2 p = vec2(mix(uBox.x, uBox.z, vUv.x), mix(uBox.w, uBox.y, vUv.y));' +
  ' vec3 c = texture2D(uSrc, p).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));' +
  ` float a = 1.0 - smoothstep(${遮罩软起}, ${遮罩软止}, l);` +
  ' gl_FragColor = vec4(uInk * a, a); }'

interface 着色器 {
  上下文: WebGLRenderingContext
  程序: WebGLProgram
  贴图: WebGLTexture
  源位: WebGLUniformLocation | null
  框位: WebGLUniformLocation | null
  墨位: WebGLUniformLocation | null
}

export interface 渲染器 {
  设尺寸(宽: number, 高: number, 比: number): void
  起播(铺墨时长毫秒: number): void
  加速铺墨(剩余毫秒: number, 已覆盖: number): void
  画(铺墨进度: number, 配色: 配色方案, banBen: number, 盖严: boolean): void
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
    const 贴图 = gl.createTexture()!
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

  function 加速铺墨(剩余毫秒: number, 已覆盖: number): void {
    if (!视频) return
    const 盖满秒 = 取盖满秒(视频.duration)
    if (盖满秒 === null) return
    const 进 = 夹(已覆盖)
    const 剩余秒 = Math.max(0.001, 剩余毫秒 / 1000)
    视频.pause()
    视频.currentTime = 盖满秒 * 进
    视频.playbackRate = Math.min(速率上限倍数, Math.max(1, (盖满秒 * (1 - 进)) / 剩余秒))
    const 起 = 视频.play()
    if (起 && typeof 起.catch === 'function') 起.catch(() => undefined)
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
    平笔.fillStyle = `rgba(${Math.round(墨[0] * 255)}, ${Math.round(墨[1] * 255)}, ${Math.round(墨[2] * 255)}, 1)`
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
      const { 上下文: gl, 贴图, 源位, 框位, 墨位 } = 着色
      const [左, 顶, 右, 底] = 取采样区(宽, 高, 视频.videoWidth, 视频.videoHeight)
      gl.viewport(0, 0, 画布.width, 画布.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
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
    盖严: boolean,
  ): void {
    if (!宽 || !高) return
    if (banBen !== 当前批) 当前批 = banBen
    const 墨 = 拆色(配色.带)
    const 进 = 夹(铺墨进度)
    if (盖严 || 进 >= 1) {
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

  return { 设尺寸, 起播, 加速铺墨, 画, 释放 }
}
