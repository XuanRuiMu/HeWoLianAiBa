const 编号单字 = '[EeＥｅ]'
const 编号数字 = '[\\d０-９]{1,3}'
const 连接词 = '[、,，和与及/／\\-–—~～]'
const 左括号 = '[（(【\\[［]'
const 右括号 = '[）)】\\]］]'
const 句末标点 = new Set(['。', '！', '？', '!', '?', '；', ';'])

const 编号模式 = new RegExp(`${编号单字}\\s*${编号数字}`, 'g')
const 括号内编号整组 = new RegExp(
  `${左括号}\\s*${编号单字}\\s*${编号数字}(?:\\s*${连接词}\\s*${编号单字}?\\s*${编号数字})*\\s*${右括号}`,
  'g',
)
const 编号整组 = new RegExp(
  `${编号单字}\\s*${编号数字}(?:\\s*${连接词}\\s*${编号单字}?\\s*${编号数字})*`,
  'g',
)
const 全角数字 = /[０-９]/g

const 段号带引文 = /第\s*[\d０-９]{1,3}\s*(?:[～~\-–—至到]\s*[\d０-９]{1,3}\s*)?段\s*[『「“"]([^』」”"]*)[』」”"]/g
const 段号引用 = /第\s*[\d０-９]{1,3}\s*(?:[～~\-–—至到]\s*[\d０-９]{1,3}\s*)?段/g

export function 抹去段号引用(文本: string): string {
  if (!文本) return ''
  return 半角数字(文本)
    .replace(段号带引文, '「$1」')
    .replace(段号引用, '')
    .replace(/[（(【\[]\s*[）)】\]]/g, '')
    .replace(/([，,、])\s*([，,。！？；;])/g, '$2')
    .replace(/^[，,、\s]+/g, '')
    .replace(/[ 	]{2,}/g, ' ')
    .trim()
}

function 半角数字(文本: string): string {
  return 文本.replace(全角数字, (字) => String(字.charCodeAt(0) - 0xff10))
}

export function 含证据段编号(文本: string): boolean {
  if (!文本) return false
  return new RegExp(编号模式.source).test(半角数字(文本))
}

interface 切句结果 {
  文本: string
  有编号: boolean
}

function 切句(文本: string): 切句结果[] {
  const 结果: 切句结果[] = []
  let 当前 = ''
  for (const 字 of 文本) {
    if (字 === '\n') {
      if (当前.trim() !== '') 结果.push({ 文本: 当前, 有编号: 含证据段编号(当前) })
      if (当前.trim() === '') 结果.push({ 文本: '\n', 有编号: false })
      当前 = ''
      continue
    }
    当前 += 字
    if (句末标点.has(字)) {
      结果.push({ 文本: 当前, 有编号: 含证据段编号(当前) })
      当前 = ''
    }
  }
  if (当前 !== '') 结果.push({ 文本: 当前, 有编号: 含证据段编号(当前) })
  return 结果
}

function 清理残标点(文本: string): string {
  return 文本
    .replace(/[（(【\[]\s*[）)】\]]/g, '')
    .replace(/[，,]\s*[，,]/g, '，')
    .replace(/([。！？；;])\s*[，,、]/g, '$1')
    .replace(/^[，,、和与及\s]+/, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/([，,。！？；;])\s+$/g, '$1')
    .trim()
}

export function 抹去分段的证据段编号<T extends object>(分段: T): T {
  const 结果 = { ...分段 } as Record<string, unknown>
  for (const 键 of Object.keys(结果)) {
    const 值 = 结果[键]
    if (typeof 值 === 'string') 结果[键] = 抹去证据段编号(值)
  }
  return 结果 as T
}

export function 抹去证据段编号(文本: string): string {
  if (!文本) return ''
  const yuanShi = 抹去段号引用(文本)
  const 原文 = 半角数字(yuanShi)
  if (!含证据段编号(原文)) return yuanShi
  const 干净 = 切句(原文)
    .map((句) => {
      if (!句.有编号) return 句.文本
      const 去编号 = 句.文本.replace(括号内编号整组, '').replace(编号整组, '')
      const 清理后 = 清理残标点(去编号)
      const 有效字 = 清理后.replace(/[\s，,。！？；;、]/g, '')
      return 有效字.length < 3 ? '' : 清理后
    })
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim()
  if (含证据段编号(干净)) return ''
  return 干净
}
