import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  取覆盖表,
  取覆盖时刻,
  取覆盖进,
  取覆盖斜率,
  取播放速率,
  取本帧决策,
  取样资格,
  取回退罩,
  取覆盖秒,
  平滑,
  归零阈,
  未就绪封顶,
} from '@/components/页面过渡/过渡渲染'

export const 基准目录 = resolve(__dirname, '过渡基准帧')
export const 帧毫秒 = 1000 / 60
export const 退场毫秒 = 420
export const 入场最短停留 = 120
export const 落位上限毫秒 = 250
export const 混合帧数 = 3

export const 设备表 = [
  { 名: '桌面', 宽: 1440, 高: 900, 比: 1.6 },
  { 名: '手机', 宽: 390, 高: 844, 比: 0.46 },
]

interface 素材帧 {
  罩均: number
  块极差: number
}

let 素材缓存: Record<string, 素材帧[]> | null = null

export function 读素材(名: string): 素材帧[] {
  if (!素材缓存) {
    素材缓存 = JSON.parse(readFileSync(resolve(基准目录, '素材帧级.json'), 'utf8')).档 as Record<string, 素材帧[]>
  }
  return 素材缓存[名]
}

export interface 夹具 {
  比: number
  名: string
  退场毫秒?: number
  落位毫秒: number
  页面就绪?: number
  走满全程?: boolean
  白底?: boolean
  禁跨帧?: boolean
  调试?: boolean
  停顿?: Array<{ 起: number; 长: number }>
  总帧?: number
  帧率?: number
}

export interface 采样帧 {
  n: number
  进: number
  退场中: boolean
  视秒: number
  罩: number
  块: number
  真帧: boolean
  混: number
  跨: number
}

export interface 回放结果 {
  序: 采样帧[]
  发: number
  取消: number
  最小间隔: number
  锚点: number
  退场开始: number
  冻结点: number
  呈现: number
  入场墙钟: number
}

export function 回放(设: 夹具): 回放结果 {
  const 表 = 取覆盖表(设.比)
  const 列 = 读素材(设.名)
  const 退Ms = 设.退场毫秒 ?? 退场毫秒
  const 就绪时刻 = 设.页面就绪 ?? -1
  const 整片秒 = 列.length / 60
  const 覆盖秒 = 取覆盖秒(整片秒)
  const 停顿 = 设.停顿 ?? []
  const 步毫秒 = 1000 / (设.帧率 ?? 60)
  const 呈现最小间隔毫秒 = 帧毫秒 - 0.5
  let 上次出图 = Number.NEGATIVE_INFINITY
  let 呈现 = 0
  let 末刻 = 0
  const 取帧号 = (秒: number): number =>
    Math.min(列.length - 1, Math.max(0, Math.floor(秒 * 60 + 1e-9)))

  let 令牌 = 0
  let 在飞令牌 = -1
  let 本批已落位 = false
  let 本批已校正 = false
  let 落位耗时 = 0
  let 上次定位 = Number.NEGATIVE_INFINITY
  let 视秒 = 0
  let 停 = true
  let 速率 = 1
  let 入场进度 = 0
  let 需归零 = true
  let 阶段: string = '未就绪'
  let 在飞: { 目标: number; 起: number; 落地: number } | null = null
  let 已上传真实帧 = false
  let 上次贴图 = 0
  let 混合权重 = 0
  let 上帧是遮罩 = false
  let 跨帧权重 = 0
  let 跨帧帧数 = 0
  let 跨帧剩余 = 0
  let 上帧视频秒 = Number.NaN
  let 上帧备妥 = false
  let 上帧罩 = Number.NaN
  let 锚点 = -1
  let 退场中 = false
  let 退场锚点 = -1
  let 退场开始 = -1
  let 冻结进 = 0
  let 发 = 0
  let 取消 = 0
  let 最小间隔 = Number.POSITIVE_INFINITY
  const 序: 采样帧[] = []
  const 总帧 = 设.总帧 ?? 160

  const 影片就绪 = (现在: number): number => (现在 >= 设.落位毫秒 ? 4 : 0)
  const 页就绪 = (现在: number): boolean => 就绪时刻 >= 0 && 现在 >= 就绪时刻
  const 原位 = (现在: number): boolean =>
    影片就绪(现在) >= 2 && Math.abs(视秒) < 归零阈

  const 复位批次 = (): void => {
    令牌 += 1
    在飞令牌 = -1
    本批已校正 = false
    混合权重 = 0
    上帧是遮罩 = false
    跨帧权重 = 0
    跨帧帧数 = 0
    跨帧剩余 = 0
    本批已落位 = false
    阶段 = '未就绪'
    入场进度 = 0
    需归零 = true
    上帧视频秒 = Number.NaN
    上帧备妥 = false
    上帧罩 = Number.NaN
    落位耗时 = 0
    上次定位 = Number.NEGATIVE_INFINITY
    上次出图 = Number.NEGATIVE_INFINITY
  }

  const 寻帧 = (现在: number, 目标: number): boolean => {
    if (在飞) {
      取消 += 1
      return false
    }
    if (现在 - 上次定位 < 落位耗时 || Math.abs(视秒 - 目标) < 归零阈 || 影片就绪(现在) < 2) {
      if (影片就绪(现在) >= 2 && Math.abs(视秒 - 目标) < 归零阈) 本批已落位 = true
      return false
    }
    if (上次定位 > Number.NEGATIVE_INFINITY) 最小间隔 = Math.min(最小间隔, 现在 - 上次定位)
    发 += 1
    上次定位 = 现在
    在飞令牌 = 令牌
    在飞 = { 目标, 起: 现在, 落地: 现在 + 设.落位毫秒 }
    return true
  }

  const 停住 = (现在: number, 秒: number): void => {
    停 = true
    寻帧(现在, 秒)
  }

  for (let n = 0; n < 总帧; n += 1) {
    const 现在 = n * 步毫秒
    末刻 = 现在
    if (在飞 && 现在 >= 在飞.落地) {
      视秒 = 在飞.目标
      落位耗时 = Math.min(落位上限毫秒, Math.max(0, 现在 - 在飞.起))
      在飞 = null
      在飞令牌 = -1
      if (影片就绪(现在) >= 2) 本批已落位 = true
    }
    if (锚点 < 0 && (本批已落位 || 现在 >= 入场最短停留)) 锚点 = 现在
    if (影片就绪(现在) >= 2) {
      const 封 = 页就绪(现在) ? 1 : 未就绪封顶
      入场进度 = Math.min(封, Math.max(入场进度, 取覆盖进(视秒, 表)))
    }
    if (!退场中 && 页就绪(现在) && 锚点 >= 0 && 现在 - 锚点 >= 入场最短停留) {
      if (!设.走满全程 || 入场进度 >= 1 - 1e-9) {
        退场中 = true
        退场开始 = 现在
        退场锚点 = 现在
        冻结进 = 入场进度
      }
    }

    const 进 = 退场中 ? 冻结进 : 入场进度
    const 目标 = 取覆盖时刻(进, 表)
    if (进 <= 归零阈) {
      if (阶段 !== '未就绪') {
        复位批次()
        停住(现在, 0)
      } else if (退场中) {
        停住(现在, 0)
      } else if (需归零) {
        if (!原位(现在)) 停住(现在, 0)
        else {
          需归零 = false
          本批已落位 = true
          速率 = 取播放速率(进, 表)
          停 = false
        }
      } else {
        本批已落位 = true
        速率 = 取播放速率(进, 表)
        停 = false
      }
    } else if (退场中 || 进 >= 1) {
      停 = true
      跨帧权重 = 0
      跨帧帧数 = 0
      跨帧剩余 = 0
      寻帧(现在, 目标)
    } else if (!页就绪(现在) && 进 >= 未就绪封顶 - 1e-9) {
      停 = true
      跨帧权重 = 0
      跨帧帧数 = 0
      跨帧剩余 = 0
      本批已落位 = true
    } else {
      const 决策 = 取本帧决策({
        进,
        目标秒: 目标,
        视频秒: 视秒,
        就绪: 影片就绪(现在),
        视频宽: 320,
        令牌匹配: 在飞令牌 === 令牌 || 本批已落位,
        本批已落位,
        正在寻帧: 在飞 !== null,
        本批已校正,
        斜率: 取覆盖斜率(进, 表),
        整片秒: 覆盖秒,
        速率: 取播放速率(进, 表),
        落位毫秒: 落位耗时,
        上次定位,
        现在,
        时刻: 表,
        上帧视频秒,
        上帧备妥,
        跨帧权重,
        跨帧帧数,
        跨帧剩余,
        退场进度: null,
      })
      if (设.调试 && n > 60 && n < 70) console.log('DBG', n, '跳', Math.abs(视秒 - 上帧视频秒).toFixed(5), '决策跨', 决策.跨帧权重.toFixed(2), 决策.跨帧帧数, 决策.跨帧剩余, '取样', 决策.取样, '上帧备妥', 上帧备妥)
      跨帧权重 = 决策.跨帧权重
      跨帧帧数 = 决策.跨帧帧数
      跨帧剩余 = 决策.跨帧剩余
      阶段 = 决策.阶段
      if (决策.寻帧 !== undefined) {
        if (!本批已校正) 本批已校正 = 寻帧(现在, 决策.寻帧)
      } else {
        速率 = 决策.速率
      }
    }

    const 可取样 = 取样资格(影片就绪(现在), 320, 在飞 !== null, 在飞令牌 === 令牌 || 本批已落位, 本批已落位)
    const 补值 = 平滑(0.9, 1, 进)
    const 混 = 可取样 ? 混合权重 : 0
    const 有上帧 = 上帧备妥
    const 跨 = 可取样 && 有上帧 && !设.禁跨帧 ? 跨帧权重 : 0
    let 罩: number
    let 块 = 0
    let 真帧 = false
    if (设.白底) {
      罩 = 取回退罩(进)
    } else if (可取样) {
      const 帧 = 列[取帧号(视秒)]
      const 本帧 = (1 - 混) * 帧.罩均 + 混 * 取回退罩(进)
      const 跨罩 = 跨 > 0 ? (1 - 跨) * 上帧罩 + 跨 * 本帧 : 本帧
      块 = 帧.块极差
      真帧 = true
      罩 = 跨罩
      上帧是遮罩 = false
      上帧视频秒 = 视秒
      上帧备妥 = true
      已上传真实帧 = true
      上次贴图 = 罩
    } else if (已上传真实帧 && 补值 <= 0) {
      罩 = 上次贴图
    } else {
      混合权重 = 1
      上帧是遮罩 = true
      罩 = 取回退罩(进)
    }
    上帧罩 = 罩
    const 淡值 = 退场中 ? Math.min(1, Math.max(0, 1 - (现在 - 退场锚点) / Math.max(1, 退Ms))) : 1
    if (退场中 || 现在 - 上次出图 >= 呈现最小间隔毫秒) {
      上次出图 = 现在
      呈现 += 1
      序.push({ n, 进, 退场中, 视秒, 罩: 罩 * 淡值, 块, 真帧, 混, 跨 })
    }
    if (可取样 && 混合权重 > 0) {
      const 按判据 = 0.05 / Math.max(取回退罩(进), 1e-6)
      混合权重 = Math.max(0, 混合权重 - Math.min(1 / 混合帧数, 按判据))
    }
    if (!停 && 在飞 === null && !停顿.some((x) => 现在 >= x.起 && 现在 < x.起 + x.长)) {
      视秒 = Math.min(整片秒, 视秒 + 速率 * (步毫秒 / 1000))
    }
    if (退场中 && 淡值 <= 0) break
  }
  return {
    序,
    发,
    取消,
    最小间隔: Number.isFinite(最小间隔) ? 最小间隔 : Number.POSITIVE_INFINITY,
    锚点,
    退场开始,
    冻结点: 退场中 ? 冻结进 : -1,
    呈现,
    入场墙钟: (退场中 ? 退场开始 : 末刻) - Math.max(0, 锚点),
  }
}

export const 窗内 = (进: number): boolean => 进 >= 0.05 && 进 < 0.9

export interface 评结果 {
  窗内帧数: number
  平台: number[]
  均匀: number[]
  Δα最大: number
  最大窗内步: number
}

export function 评(序: 采样帧[], 名: string): 评结果 {
  const 列 = 读素材(名)
  const 取帧号 = (秒: number): number =>
    Math.min(列.length - 1, Math.max(0, Math.floor(秒 * 60 + 1e-9)))
  const 窗 = 序.filter((x) => !x.退场中 && 窗内(x.进))
  const 平台: number[] = []
  const 均匀: number[] = []
  for (let i = 1; i < 窗.length; i += 1) {
    const 前 = 窗[i - 1]
    const 当 = 窗[i]
    if (当.视秒 - 前.视秒 < 1 / 60 || Math.abs(当.罩 - 前.罩) >= 1e-4) continue
    const 材前 = 列[取帧号(前.视秒)].罩均
    const 材当 = 列[取帧号(当.视秒)].罩均
    if (Math.abs(材当 - 材前) < 1e-4) continue
    平台.push(+当.进.toFixed(4))
  }
  let 最大窗内步 = 0
  for (let i = 1; i < 窗.length; i += 1) 最大窗内步 = Math.max(最大窗内步, Math.abs(窗[i].罩 - 窗[i - 1].罩))
  for (const 项 of 窗) if (项.真帧 && 项.块 < 0.05 && 项.罩 > 0.1) 均匀.push(+项.进.toFixed(4))
  let 最大 = 0
  for (let i = 1; i < 序.length; i += 1) 最大 = Math.max(最大, Math.abs(序[i].罩 - 序[i - 1].罩))
  return { 窗内帧数: 窗.length, 平台, 均匀, Δα最大: +最大.toFixed(4), 最大窗内步: +最大窗内步.toFixed(4) }
}

export function 取窗口最大步(序: 采样帧[]): number {
  const 窗 = 序.filter((x) => !x.退场中 && x.进 >= 0.05 && x.进 < 0.9)
  let 最大 = 0
  for (let i = 1; i < 窗.length; i += 1) 最大 = Math.max(最大, Math.abs(窗[i].罩 - 窗[i - 1].罩))
  return +最大.toFixed(4)
}
