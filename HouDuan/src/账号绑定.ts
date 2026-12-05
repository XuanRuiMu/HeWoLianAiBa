import { 设置认证依赖 } from '@ranshaozhiyun/zhanghao'
import { 创建账号依赖 } from './账号依赖'

let 已绑定 = false

export function 绑定账号依赖(): void {
  if (已绑定) return
  设置认证依赖(创建账号依赖())
  已绑定 = true
}

绑定账号依赖()
