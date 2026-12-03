const 维度数字Re =
  /(信任度|亲密度|趣味度|关怀度|信任|亲密|趣味|关怀|总好感|好感度|总分|分值|阶段值|阶段名)[^\d。！？\n]{0,8}\d+(?:\.\d+)?\s*(?:分|点)?/g

const 裸分数Re = /\d{1,4}(?:\.\d+)?\s*分(?!钟|钱|之一)/

const 语境数字Re = /(?:关系|好感|分数|分值|总分|温度|阶段|评分)[^\d。！？\n]{0,6}\d{2,4}/

function 逐句去分(hang: string): string {
  if (!hang) return ''
  if (!裸分数Re.test(hang) && !语境数字Re.test(hang)) return hang
  const juLie = hang.split(/(?<=[。！？；])/)
  return juLie.filter((ju) => !裸分数Re.test(ju) && !语境数字Re.test(ju)).join('')
}

export function xiaoChuShuZhiXieLu(wenBen: string): string {
  if (!wenBen) return ''
  return wenBen
    .replace(维度数字Re, '')
    .split('\n')
    .map((hang) => 逐句去分(hang))
    .join('\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}
