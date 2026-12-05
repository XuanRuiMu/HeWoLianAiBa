import { 按ID查用户 } from '@ranshaozhiyun/zhanghao'
import { debug日志 } from './debug日志'

export async function zhangHaoCunZai(用户ID: string): Promise<boolean> {
  try {
    return (await 按ID查用户(用户ID)) !== null
  } catch {
    debug日志.warn('账号存在性', '按ID查用户失败，本次按存在处理', {
      xiang_qing: { yong_hu_id: 用户ID },
    })
    return true
  }
}
