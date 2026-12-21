import type { Server } from 'socket.io'
import { huoQuJiaoSeBianHao, shiHeFaJiaoSeBianHao } from '../services/公开编号'
import { debug日志 } from '../utils/debug日志'

interface 角色事件请求 {
  io: Server
  房间: string
  事件名: string
  角色ID: string
  构造载荷: (gongKaiBianHao: string) => unknown
  已知公开编号?: string | null
}

function 可用编号(zhi: unknown): string | null {
  const wenBen = typeof zhi === 'string' ? zhi.trim() : ''
  return shiHeFaJiaoSeBianHao(wenBen) ? wenBen : null
}

function 记录缺编号(请求: 角色事件请求): void {
  debug日志.error('事件出口', '查不到角色公开编号，事件不发送', {
    xiang_qing: {
      shi_jian_ming: 请求.事件名,
      fang_jian: 请求.房间,
      jiao_se_id: 请求.角色ID,
    },
  })
}

async function 解析公开编号(请求: 角色事件请求): Promise<string | null> {
  const 已知 = 可用编号(请求.已知公开编号)
  if (已知) return 已知
  const jiaoSeId = typeof 请求.角色ID === 'string' ? 请求.角色ID.trim() : ''
  if (!jiaoSeId) return null
  try {
    const 解析 = 可用编号(await huoQuJiaoSeBianHao(jiaoSeId))
    if (解析) return 解析
  } catch (cuoWu) {
    debug日志.error('事件出口', '角色公开编号读取失败，事件不发送', {
      xiang_qing: { shi_jian_ming: 请求.事件名, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu) },
    })
    return null
  }
  记录缺编号(请求)
  return null
}

function 发送(请求: 角色事件请求, gongKaiBianHao: string): boolean {
  try {
    请求.io.to(请求.房间).emit(请求.事件名, 请求.构造载荷(gongKaiBianHao))
    return true
  } catch (cuoWu) {
    debug日志.error('事件出口', '角色事件发送失败', {
      xiang_qing: { shi_jian_ming: 请求.事件名, jiao_se_id: 请求.角色ID, cuo_wu: String(cuoWu) },
    })
    return false
  }
}

export async function 发出角色事件(请求: 角色事件请求): Promise<boolean> {
  const gongKaiBianHao = await 解析公开编号(请求)
  if (!gongKaiBianHao) return false
  return 发送(请求, gongKaiBianHao)
}

export function 发出角色事件即发(请求: 角色事件请求): void {
  const 已知 = 可用编号(请求.已知公开编号)
  if (已知) {
    发送(请求, 已知)
    return
  }
  void 发出角色事件(请求).catch(() => undefined)
}
