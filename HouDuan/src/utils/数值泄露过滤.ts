const 后台字段词 = '信任度|亲密度|趣味度|关怀度|好感度|总分|分值|关系阶段|关系|好感|分数'

const 数值单位 = '分|点|度'

export const 后台数值报值Re = new RegExp(
  `(?:${后台字段词})[^。！？；\\n]{0,8}?\\d+(?:\\.\\d+)?\\s*(?:${数值单位})` +
    `|\\d+(?:\\.\\d+)?\\s*(?:${数值单位})[^。！？；\\n]{0,4}?(?:${后台字段词})`,
)

const JuWeiBiaoDian = '。！？!?；;'

function qieJu(hang: string): string[] {
  const juLie: string[] = []
  let dangQian = ''
  for (const zi of hang) {
    dangQian += zi
    if (JuWeiBiaoDian.includes(zi)) {
      juLie.push(dangQian)
      dangQian = ''
    }
  }
  if (dangQian) juLie.push(dangQian)
  return juLie
}

function qingLiBiaoDian(wenBen: string): string {
  return wenBen
    .replace(/^[\s，,、；;]+/, '')
    .replace(/[\s，,、]{2,}/g, '，')
    .replace(/，(?=[。！？!?；;]|$)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

function 去一句报值(ju: string): string {
  if (!后台数值报值Re.test(ju)) return ju
  if (!/[，,、]/.test(ju)) return ''
  let wenBen = ju
  for (let ci = 0; ci < 8 && 后台数值报值Re.test(wenBen); ci++) {
    const xiaYiJu = wenBen.replace(后台数值报值Re, '')
    if (xiaYiJu === wenBen) break
    wenBen = xiaYiJu
  }
  return qingLiBiaoDian(wenBen)
}

export function xiaoChuShuZhiXieLu(wenBen: string): string {
  if (!wenBen) return ''
  return wenBen
    .split('\n')
    .map((hang) => qieJu(hang).map((ju) => 去一句报值(ju)).join(''))
    .join('\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}
