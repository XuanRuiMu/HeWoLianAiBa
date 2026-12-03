import { debug日志 } from './debug日志'

export type 身份词策略 = 'quanBuJinZhi' | 'jinZhiWaiHao' | 'quanBuYunXu'

export interface 表达过滤选项 {
  身份词策略: 身份词策略
}

const 后台数值词: RegExp[] = [
  /信任度|亲密度|趣味度|关怀度|好感度|总分值?|分值|关系阶段/,
  /你在讨好|讨好(?:对方|TA|她|他)|(?:TA|对方|他|她)?在试探你|试探你的态度/,
]

const 阶段词 = '冷淡|疏远|认识|熟悉|朋友|好友|暧昧|心动|热恋|深爱|试探期'

const 阶段句型 = new RegExp(
  `(?:关系|这段|你们|你俩|你们俩|TA|对方)[^。！？；\\n]{0,8}(?:${阶段词})` +
    `|(?:进入|已经|还在|处在|处于|到了|升到|降到|停在|卡在|迈入|步入)[^。！？；\\n]{0,3}(?:${阶段词})`,
)

function 身份词句型(策略: 身份词策略): RegExp[] {
  if (策略 === 'quanBuYunXu') return []
  if (策略 === 'jinZhiWaiHao') {
    return [
      /对象类型(?:是|为)/i,
      /(?:TA|对方|他|她|这人|对象)(?:是|就是|属于)渣(?!型)/,
      /渣男|渣女|MBTI/i,
    ]
  }
  return [
    /对象类型(?:是|为)/i,
    /渣型|渣男|渣女|MBTI/i,
    /(?:TA|对方|他|她|这人|对象)(?:是|就是|属于)渣/,
  ]
}

const JuWeiBiaoDian = '。！？!?；;'

function qieJu(wenBen: string): string[] {
  const juLie: string[] = []
  let dangQian = ''
  for (const zi of wenBen) {
    dangQian += zi
    if (JuWeiBiaoDian.includes(zi)) {
      juLie.push(dangQian)
      dangQian = ''
    }
  }
  if (dangQian) juLie.push(dangQian)
  return juLie
}

/**
 * 抹去 AI 分析结果里「只有后台才知道」的身份词与读心断言。
 * 只用于军师/复盘出参，不能用于玩家可见的原始聊天内容。
 * 逐句整句丢弃，避免把半句话留在玩家面前。
 */
export function guoLvFenXiBiaoDa(
  wenBen: string,
  changJing: string,
  选项: 表达过滤选项,
): string {
  if (!wenBen) return ''
  const juXing = [...后台数值词, 阶段句型, ...身份词句型(选项.身份词策略)]
  const yuanHang = wenBen.split('\n')
  const baoLiuHang: string[] = []
  let shuaiDiao = 0
  for (const yuan of yuanHang) {
    const juLie = qieJu(yuan)
    const baoLiuJu = juLie.filter((ju) => {
      if (!ju.trim()) return false
      if (juXing.some((xing) => xing.test(ju))) {
        shuaiDiao++
        return false
      }
      return true
    })
    if (baoLiuJu.length > 0) baoLiuHang.push(baoLiuJu.join('').trim())
  }
  if (shuaiDiao > 0) {
    debug日志.debug('分析表达过滤', `${changJing}抹去后台身份/读心表述`, {
      xiang_qing: { changJing, juShu: shuaiDiao, ceLve: 选项.身份词策略 },
    })
  }
  return baoLiuHang.join('\n').trim()
}
