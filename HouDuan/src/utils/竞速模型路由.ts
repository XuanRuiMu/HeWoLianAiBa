export interface JingSuChengYuan {
  标识: string
  执行(信号: AbortSignal, 通知首响应: () => void): Promise<string>
}

export interface JingSuPeiZhi {
  每组成员数: number
  首字窗口毫秒: number
  全程窗口毫秒: number
  重试窗口毫秒: number
  最多重试轮数: number
}

export interface JingSuJieGuo {
  正文: string
  胜出标识: string
  轮次: number
  组序号: number
}

export interface JingSuLiuShiJieGuo {
  正文: string
  模型: string
  有正文: boolean
  已结束: boolean
}

const MoRenPeiZhi: JingSuPeiZhi = {
  每组成员数: 5,
  首字窗口毫秒: 10000,
  全程窗口毫秒: 30000,
  重试窗口毫秒: 20000,
  最多重试轮数: 1,
}

const MoRenYuSuanHuanChongHaoMiao = 5000
const YuSuanHuanChongXiaXianHaoMiao = 0
const YuSuanHuanChongShangXianHaoMiao = 600000

export function huoQuYuSuanHuanChongHaoMiao(huanJing: Record<string, string | undefined> = process.env): number {
  const 原值 = Number(huanJing['AI_JING_SU_YU_SUAN_HUAN_CHONG_HAO_MIAO'])
  if (!Number.isFinite(原值) || 原值 < YuSuanHuanChongXiaXianHaoMiao || 原值 > YuSuanHuanChongShangXianHaoMiao) return MoRenYuSuanHuanChongHaoMiao
  return Math.trunc(原值)
}

export function huoQuJingSuPeiZhi(huanJing: Record<string, string | undefined> = process.env): JingSuPeiZhi {
  const quZhengShu = (ming: string, moRen: number, xiaXian: number, shangXian: number): number => {
    const yuan = Number(huanJing[ming])
    if (!Number.isFinite(yuan) || yuan < xiaXian || yuan > shangXian) return moRen
    return Math.trunc(yuan)
  }
  return {
    每组成员数: quZhengShu('AI_JING_SU_MEI_ZU_CHENG_YUAN_SHU', MoRenPeiZhi.每组成员数, 1, 50),
    首字窗口毫秒: quZhengShu('AI_JING_SU_SHOU_ZI_CHUANG_KOU_HAO_MIAO', MoRenPeiZhi.首字窗口毫秒, 100, 300000),
    全程窗口毫秒: quZhengShu('AI_JING_SU_QUAN_CHENG_CHUANG_KOU_HAO_MIAO', MoRenPeiZhi.全程窗口毫秒, 1000, 1800000),
    重试窗口毫秒: quZhengShu('AI_JING_SU_CHONG_SHI_CHUANG_KOU_HAO_MIAO', MoRenPeiZhi.重试窗口毫秒, 100, 300000),
    最多重试轮数: quZhengShu('AI_JING_SU_ZUI_DUO_CHONG_SHI_LUN_SHU', MoRenPeiZhi.最多重试轮数, 0, 5),
  }
}

export function qieFenZu(chengYuan: JingSuChengYuan[], meiZu: number): JingSuChengYuan[][] {
  const 组: JingSuChengYuan[][] = []
  const 大小 = Math.max(1, meiZu)
  for (let 位置 = 0; 位置 < chengYuan.length; 位置 += 大小) {
    组.push(chengYuan.slice(位置, 位置 + 大小))
  }
  return 组
}

export interface 流式读取状态 {
  正文: string
  模型: string
  有正文: boolean
  已结束: boolean
  首字通知: Promise<void>
  完成: Promise<string>
}

export function 创建流式读取器(流: ReadableStream<Uint8Array> | null, 默认模型: string): 流式读取状态 {
  let 正文 = ''
  let 模型 = 默认模型
  let 有正文 = false
  let 已结束 = false
  let 错误: Error | null = null
  let 标记首字: (() => void) = () => undefined
  const 首字通知 = new Promise<void>((resolve) => { 标记首字 = resolve })
  let 缓存 = ''
  const 解码器 = new TextDecoder()

  const 处理事件 = (事件: unknown): void => {
    if (!事件 || typeof 事件 !== 'object') return
    const 值 = 事件 as Record<string, unknown>
    const 类型 = typeof 值.type === 'string' ? 值.type : ''
    if (类型 === 'error' || 类型 === 'response.failed') {
      const 响应 = 值.response && typeof 值.response === 'object'
        ? 值.response as Record<string, unknown>
        : 值
      const 详情 = 响应.error && typeof 响应.error === 'object'
        ? 响应.error as Record<string, unknown>
        : {}
      错误 = new Error(typeof 详情.message === 'string' ? 详情.message : '上游流式响应失败')
      已结束 = true
      return
    }
    if (类型 === 'response.incomplete') {
      错误 = new Error('上游流式响应未完整结束')
      已结束 = true
      return
    }
    if (类型 === 'response.output_text.delta') {
      const 增量 = typeof 值.delta === 'string' ? 值.delta : ''
      if (增量 === '') return
      正文 += 增量
      if (!有正文) {
        有正文 = true
        标记首字()
        标记首字 = () => undefined
      }
      return
    }
    if (类型 === 'response.output_text.done') {
      const 完成正文 = typeof 值.text === 'string' ? 值.text : ''
      if (!有正文 && 完成正文 !== '') {
        正文 += 完成正文
        有正文 = true
        标记首字()
        标记首字 = () => undefined
      }
      return
    }
    if (类型 === 'response.completed') {
      const 响应 = 值.response
      if (响应 && typeof 响应 === 'object') {
        const 响应值 = 响应 as Record<string, unknown>
        if (typeof 响应值.model === 'string' && 响应值.model.trim() !== '') 模型 = 响应值.model.trim()
        if (!有正文) {
          const 输出 = Array.isArray(响应值.output) ? 响应值.output : []
          const 文本 = 输出.flatMap((项) => {
            if (!项 || typeof 项 !== 'object') return []
            const 输出项 = 项 as Record<string, unknown>
            if (!Array.isArray(输出项.content)) return []
            return 输出项.content.flatMap((内容) => {
              if (!内容 || typeof 内容 !== 'object') return []
              const 内容项 = 内容 as Record<string, unknown>
              return typeof 内容项.text === 'string' ? [内容项.text] : []
            })
          }).join('')
          if (文本 !== '') {
            正文 += 文本
            有正文 = true
            标记首字()
            标记首字 = () => undefined
          }
        }
      }
      已结束 = true
      return
    }
    const 完成正文 = typeof 值.text === 'string' ? 值.text : ''
    if (!有正文 && 完成正文 !== '') {
      正文 += 完成正文
      有正文 = true
      标记首字()
      标记首字 = () => undefined
    }
  }

  const 处理文本 = (文本: string): void => {
    缓存 += 文本.replace(/\r\n/g, '\n')
    while (缓存.includes('\n\n')) {
      const 位置 = 缓存.indexOf('\n\n')
      const 帧 = 缓存.slice(0, 位置)
      缓存 = 缓存.slice(位置 + 2)
      const 数据行 = 帧.split('\n').filter((行) => 行.startsWith('data:')).map((行) => 行.slice(5).trim()).join('\n')
      if (数据行 === '' || 数据行 === '[DONE]') continue
      try { 处理事件(JSON.parse(数据行)) } catch { continue }
    }
  }

  const 完成 = (async (): Promise<string> => {
    if (!流) return 正文
    const 读取器 = 流.getReader()
    try {
      while (true) {
        const 项 = await 读取器.read()
        if (项.done) break
        if (错误) throw 错误
        处理文本(解码器.decode(项.value, { stream: true }))
        if (错误) throw 错误
      }
      处理文本(解码器.decode())
      if (缓存.trim() !== '') 处理文本(`${缓存}\n\n`)
      if (错误) throw 错误
      return 正文
    } finally {
      已结束 = true
      标记首字()
      读取器.releaseLock()
    }
  })()

  return {
    get 正文() { return 正文 },
    get 模型() { return 模型 },
    get 有正文() { return 有正文 },
    get 已结束() { return 已结束 },
    首字通知,
    完成,
  }
}

export async function 读取流式首字与正文(流: ReadableStream<Uint8Array> | null, 默认模型: string): Promise<JingSuLiuShiJieGuo> {
  const 读取器 = 创建流式读取器(流, 默认模型)
  await 读取器.完成
  return { 正文: 读取器.正文, 模型: 读取器.模型, 有正文: 读取器.有正文, 已结束: 读取器.已结束 }
}

interface 单组结果 {
  正文: string
  胜出标识: string
}

async function jingSuYiZu(
  组: JingSuChengYuan[],
  首字窗口: number,
  全程窗口: number,
  外部信号?: AbortSignal,
): Promise<单组结果 | null> {
  if (组.length === 0) return null
  if (外部信号?.aborted) throw new DOMException('调用已取消', 'AbortError')

  const 控制器 = 组.map(() => new AbortController())
  let 已结算 = false
  let 胜出序号: number | null = null
  let 等待数 = 组.length
  let 结算: ((值: 单组结果 | null) => void) | null = null
  const 结算承诺 = new Promise<单组结果 | null>((resolve) => { 结算 = resolve })
  let 首响应计时器: ReturnType<typeof setTimeout> | null = null
  let 全程计时器: ReturnType<typeof setTimeout> | null = null

  const 取消全部 = (): void => {
    控制器.forEach((项) => { if (!项.signal.aborted) 项.abort() })
  }
  const 结束 = (值: 单组结果 | null): void => {
    if (已结算) return
    已结算 = true
    if (首响应计时器) clearTimeout(首响应计时器)
    if (全程计时器) clearTimeout(全程计时器)
    取消全部()
    结算?.(值)
  }
  const 外部取消 = (): void => { 结束(null) }
  外部信号?.addEventListener('abort', 外部取消, { once: true })

  组.forEach((成员, 序号) => {
    const 通知 = (): void => {
      if (已结算 || 胜出序号 !== null) return
      胜出序号 = 序号
      if (首响应计时器) clearTimeout(首响应计时器)
      控制器.forEach((项, 位置) => {
        if (位置 !== 序号 && !项.signal.aborted) 项.abort()
      })
      全程计时器 = setTimeout(() => 结束(null), 全程窗口)
    }
    Promise.resolve().then(() => 成员.执行(控制器[序号].signal, 通知)).then(
      (正文) => {
        if (已结算 || 控制器[序号].signal.aborted) return
        if (正文.trim() !== '') {
          结束({ 正文, 胜出标识: 成员.标识 })
          return
        }
        if (正文.trim() === '') {
          if (胜出序号 === 序号) 结束(null)
          else if (!已结算) {
            等待数--
            if (等待数 === 0) 结束(null)
          }
          return
        }
      },
      () => {
        if (已结算 || 控制器[序号].signal.aborted) return
        if (胜出序号 === 序号) 结束(null)
        else if (!已结算) {
          等待数--
          if (等待数 === 0) 结束(null)
        }
      },
    )
  })

  首响应计时器 = setTimeout(() => 结束(null), 首字窗口)
  const 结果 = await 结算承诺
  外部信号?.removeEventListener('abort', 外部取消)
  结束(null)
  return 结果
}

export function 计算竞速总预算毫秒(候选数: number, peiZhi: JingSuPeiZhi = huoQuJingSuPeiZhi()): number {
  const 配置 = { ...peiZhi, 每组成员数: Math.max(1, peiZhi.每组成员数) }
  const 组数 = Math.ceil(Math.max(0, 候选数) / 配置.每组成员数)
  const 首轮预算 = 配置.首字窗口毫秒 + 配置.全程窗口毫秒
  const 重试预算 = 配置.重试窗口毫秒 + 配置.全程窗口毫秒
  const 缓冲毫秒 = huoQuYuSuanHuanChongHaoMiao()
  return 首轮预算 * 组数 + 重试预算 * 配置.最多重试轮数 * 组数 + 缓冲毫秒
}

export async function 执行分组竞速(
  chengYuan: JingSuChengYuan[],
  peiZhi: JingSuPeiZhi = MoRenPeiZhi,
  外部信号?: AbortSignal,
): Promise<JingSuJieGuo> {
  if (chengYuan.length === 0) throw new Error('[竞速路由] 没有可用成员')
  if (外部信号?.aborted) throw new DOMException('调用已取消', 'AbortError')

  const 配置 = { ...peiZhi, 每组成员数: Math.max(1, peiZhi.每组成员数) }
  for (let 轮次 = 0; 轮次 <= 配置.最多重试轮数; 轮次++) {
    const 窗口 = 轮次 === 0 ? 配置.首字窗口毫秒 : 配置.重试窗口毫秒
    const 组 = qieFenZu(chengYuan, 配置.每组成员数)
    for (let 组序号 = 0; 组序号 < 组.length; 组序号++) {
      const 结果 = await jingSuYiZu(组[组序号], 窗口, 配置.全程窗口毫秒, 外部信号)
      if (结果) return { ...结果, 轮次, 组序号 }
    }
  }
  throw new Error(`[竞速路由] 所有模型在 ${配置.最多重试轮数 + 1} 轮内均无有效响应`)
}
