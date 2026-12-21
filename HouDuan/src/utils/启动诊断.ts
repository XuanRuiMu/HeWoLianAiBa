type 启动诊断级别 = 'info' | 'warn'

interface 启动诊断项 {
  ji_bie: 启动诊断级别
  xiao_xi: string
}

const 待输出诊断: 启动诊断项[] = []

export function 记启动诊断(jiBie: 启动诊断级别, xiaoXi: string): void {
  待输出诊断.push({ ji_bie: jiBie, xiao_xi: xiaoXi })
}

export function 取出启动诊断(): 启动诊断项[] {
  return 待输出诊断.splice(0, 待输出诊断.length)
}
