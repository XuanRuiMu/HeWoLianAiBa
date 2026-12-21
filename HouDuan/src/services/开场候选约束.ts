

export function qingLiXiaoXi(neiRong: string): string[] {
  if (!neiRong) return []
  return neiRong
    .split('\n')
    .map((hang) => hang.trim())
    .filter((hang) => hang.length > 0)
    .map((hang) => qingLiGeShiXianLieShi(hang))
    .filter((hang) => hang.length > 0)
}

function qingLiGeShiXianLieShi(hang: string): string {
  return hang
    .replace(/^\d+[\.、]\s*/, '')
    .replace(/^(?:\^\\?[\^_]{1,2}|_\\?\^|OTZ|orz)\s*(?:\(\d{1,2}:\d{2}\)\s*[:：]?\s*)?/i, '')
    .replace(/^(?:\(\d{1,2}:\d{2}\)|（\d{1,2}：\d{2}）|\[\d{1,2}:\d{2}\])\s*[:：]?\s*/, '')
    .replace(/^(?:\(\d{1,2}:\d{2}\)|（\d{1,2}：\d{2}）|\[\d{1,2}:\d{2}\])\s*[:：]?\s*/, '')
    .trim()
    .replace(renZhiShouZiCountZhi(), (m) => (baiMianShuoYiCi.test(m) ? m : m.replace(/[一二三四五六七八九十两0-9]{1,3}\s*(次|遍)/, '好几$1')))
    .trim()
}

const baiMianShuoYiCi = /(说|提|聊|问|念|喊)(一)(次|句|下)/

function renZhiShouZiCountZhi(): RegExp {
  return /我(都|又|已经|好像|老是)*[^，。！？\n]{0,6}?(提|说|聊|问|念|喊)(了|过)?\s*(?:已经|第)?\s*[一二三四五六七八九十两0-9]{1,3}\s*(次|遍)(?:了)?/g
}