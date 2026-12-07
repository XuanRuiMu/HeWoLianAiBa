const 等待表 = new Map<string, Array<() => void>>()

export function 开始等待页面就绪(路径: string): Promise<void> {
  return new Promise<void>((jieJue) => {
    const 列 = 等待表.get(路径) ?? []
    列.push(jieJue)
    等待表.set(路径, 列)
  })
}

export function 标记页面就绪(路径: string): void {
  const 列 = 等待表.get(路径)
  if (!列) return
  等待表.delete(路径)
  for (const jieJue of 列) jieJue()
}

export function 撤销页面就绪(路径: string): void {
  等待表.delete(路径)
}
