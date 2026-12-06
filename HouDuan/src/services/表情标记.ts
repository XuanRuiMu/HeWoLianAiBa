import { 表情标记 } from '../config/表情包配置'
import { debug日志 } from '../utils/debug日志'
import { 微信表情名单, Emoji名称表, Emoji字符 } from './表情码表'

const 表情片段正则 = /[\[【]\s*表情\s*[:：]\s*([^\]】\n\r]{1,40}?)\s*[\]】]/g

const 来源前缀 = ['微信', 'wechat', 'WeChat', 'emoji', 'Emoji', 'EMOJI', 'wx', 'WX']

const 来源分隔符 = /^[\s_\-:：·.]+/

const 符号表情正则 =
  '\\p{Extended_Pictographic}\\uFE0F?[\\u{1F3FB}-\\u{1F3FF}]?(?:\\u200D\\p{Extended_Pictographic}\\uFE0F?[\\u{1F3FB}-\\u{1F3FF}]?)*'

const 表情记号正则 = new RegExp(`\\[[^\\[\\]]{1,12}\\]|${符号表情正则}`, 'gu')

const 微信表情记号正则 = /^\[([^\[\]]{1,12})\]$/

const 空白尾巴 = /[ \t\u3000]+$/

const 空白开头 = /^[ \t\u3000]+/

const 英数字尾巴 = /[A-Za-z0-9]$/

const 英数字开头 = /^[A-Za-z0-9]/

export interface 表情解析结果 {
  laiYuan: '微信' | 'emoji' | null
  mingCheng: string
  tiHuan: string
}

function 去来源前缀(yuanWen: string): { laiYuan: '微信' | 'emoji' | null; mingCheng: string } {
  const jianHua = yuanWen.trim()
  for (const qianZhui of 来源前缀) {
    if (!jianHua.startsWith(qianZhui)) continue
    const shengYu = jianHua.slice(qianZhui.length).replace(来源分隔符, '').trim()
    if (shengYu === '') continue
    const laiYuan = qianZhui === '微信' || qianZhui.toLowerCase() === 'wx' || qianZhui.toLowerCase() === 'wechat' ? '微信' : 'emoji'
    return { laiYuan, mingCheng: shengYu }
  }
  return { laiYuan: null, mingCheng: jianHua }
}

export function 解析表情(neiRong: string): 表情解析结果 | null {
  const { laiYuan, mingCheng } = 去来源前缀(neiRong)
  if (mingCheng === '') return null
  if (laiYuan === '微信') {
    if (!微信表情名单.has(mingCheng)) return null
    return { laiYuan: '微信', mingCheng, tiHuan: `[${mingCheng}]` }
  }
  if (laiYuan === 'emoji') {
    const ziFu = Emoji字符(mingCheng)
    if (!ziFu) return null
    return { laiYuan: 'emoji', mingCheng, tiHuan: ziFu }
  }
  if (微信表情名单.has(mingCheng)) return { laiYuan: '微信', mingCheng, tiHuan: `[${mingCheng}]` }
  if (Emoji名称表[mingCheng]) return { laiYuan: 'emoji', mingCheng, tiHuan: Emoji名称表[mingCheng] }
  const ziFu = Emoji字符(mingCheng)
  if (ziFu) return { laiYuan: 'emoji', mingCheng, tiHuan: ziFu }
  return null
}

export function 收紧表情空格(wenBen: string): string {
  if (typeof wenBen !== 'string' || wenBen === '') return wenBen
  const 段: string[] = []
  let 光标 = 0
  for (const 匹 of wenBen.matchAll(表情记号正则)) {
    const 记号 = 匹[0]
    const 起点 = 匹.index ?? 0
    const 微信记号 = 微信表情记号正则.exec(记号)
    if (微信记号 && !微信表情名单.has(微信记号[1].trim())) continue
    let 前文 = wenBen.slice(光标, 起点)
    const 前去白 = 前文.replace(空白尾巴, '')
    if (前去白 !== 前文 && 英数字尾巴.test(前去白)) 前文 = 前去白
    let 后光标 = 起点 + 记号.length
    const 后文 = wenBen.slice(后光标)
    const 后去白 = 后文.replace(空白开头, '')
    if (后去白 !== 后文 && 英数字开头.test(后去白)) 后光标 += 后文.length - 后去白.length
    段.push(前文, 记号)
    光标 = 后光标
  }
  段.push(wenBen.slice(光标))
  return 段.join('')
}

export function 转义表情标记(wenBen: string): string {
  if (typeof wenBen !== 'string' || wenBen === '') return wenBen
  const 转义后 = wenBen.replace(表情片段正则, (quan: string, neiRong: string) => {
    const jieGuo = 解析表情(neiRong)
    if (!jieGuo) {
      debug日志.warn('表情标记', '无法识别的表情标记，按原样保留', {
        xiang_qing: { yuan_wen: quan.slice(0, 表情标记.yuanWenZuiDaChang), nei_rong: neiRong.slice(0, 表情标记.yuanWenZuiDaChang) },
      })
      return quan
    }
    return jieGuo.tiHuan
  })
  return 收紧表情空格(转义后)
}

export function 含表情标记(wenBen: string): boolean {
  if (typeof wenBen !== 'string' || wenBen === '') return false
  return 表情片段正则.test(wenBen)
}

export function 提取表情标记(wenBen: string): Array<{ laiYuan: '微信' | 'emoji'; mingCheng: string }> {
  if (typeof wenBen !== 'string' || wenBen === '') return []
  const jieGuo: Array<{ laiYuan: '微信' | 'emoji'; mingCheng: string }> = []
  for (const piPei of wenBen.matchAll(表情片段正则)) {
    const jieXi = 解析表情(piPei[1])
    if (!jieXi || !jieXi.laiYuan) continue
    jieGuo.push({ laiYuan: jieXi.laiYuan, mingCheng: jieXi.mingCheng })
  }
  return jieGuo
}

export function 清掉表情标记(wenBen: string): string {
  if (typeof wenBen !== 'string' || wenBen === '') return ''
  return wenBen.replace(表情片段正则, '')
}
