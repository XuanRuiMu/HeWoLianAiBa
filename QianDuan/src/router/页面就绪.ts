const 等待表 = new Map<string, Array<() => void>>()
const 就绪时刻表 = new Map<string, number>()
const 声明表 = new Set<string>()
const 就绪时刻上限 = 64

export function 声明页面就绪(路径: string): void {
  声明表.add(路径)
  就绪时刻表.delete(路径)
}

export function 是否声明就绪(路径: string): boolean {
  return 声明表.has(路径)
}

export function 开始等待页面就绪(路径: string, 自时刻 = 0): Promise<void> {
  const 已就绪于 = 就绪时刻表.get(路径)
  if (已就绪于 !== undefined && 已就绪于 >= 自时刻) return Promise.resolve()
  return new Promise<void>((jieJue) => {
    const 列 = 等待表.get(路径) ?? []
    列.push(jieJue)
    等待表.set(路径, 列)
  })
}

export function 标记页面就绪(路径: string): void {
  if (就绪时刻表.size >= 就绪时刻上限) {
    const 最先 = 就绪时刻表.keys().next()
    if (!最先.done) 就绪时刻表.delete(最先.value)
  }
  就绪时刻表.set(路径, Date.now())
  const 列 = 等待表.get(路径)
  if (!列) return
  等待表.delete(路径)
  for (const jieJue of 列) jieJue()
}

export function 撤销页面就绪(路径: string): void {
  声明表.delete(路径)
  就绪时刻表.delete(路径)
  等待表.delete(路径)
}
