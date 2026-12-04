

const ZiShu = 2

export function qingLiXiaoXi(neiRong: string): string[] {
  if (!neiRong) return []
  return neiRong
    .split('\n')
    .map((hang) => hang.trim())
    .filter((hang) => hang.length > 0)
    .map((hang) => qingLiGeShiXianLieShi(hang))
    .filter((hang) => hang.length > 0)
}

export function qingLiGeShiXianLieShi(hang: string): string {
  return hang
    .replace(/^\d+[\.、]\s*/, '')
    // 颜文字 + 可选时间戳。实测泄漏原话是 `^\_^(20:42): `（含反斜杠转义），
    // 故字符类必须允许 `\_^` / `^_^` / `^^` / `_^` 四种组合 + 可选反斜杠。
    .replace(/^(?:\^\\?[\^_]{1,2}|_\\?\^|OTZ|orz)\s*(?:\(\d{1,2}:\d{2}\)\s*[:：]?\s*)?/i, '')
    // 裸时间戳前缀，如 `(20:42): ` / `（20:42）` / `[20:42] `
    .replace(/^(?:\(\d{1,2}:\d{2}\)|（\d{1,2}：\d{2}）|\[\d{1,2}:\d{2}\])\s*[:：]?\s*/, '')
    // 再剥一次：剥掉颜文字后可能只剩光秃秃的时间戳（如 `^\_^(20:42): ` 无正文）
    .replace(/^(?:\(\d{1,2}:\d{2}\)|（\d{1,2}：\d{2}）|\[\d{1,2}:\d{2}\])\s*[:：]?\s*/, '')
    .trim()
// ⚠️ 顺序很重要：先剥格式，最后才处理计数（剥离后的内容才参与计数判定）
    .replace(renZhiShouZiCountZhi(), (m) => (baiMianShuoYiCi.test(m) ? m : m.replace(/[一二三四五六七八九十两0-9]{1,3}\s*(次|遍)/, '好几$1')))
    .trim()
}

export const baiMianShuoYiCi = /(说|提|聊|问|念|喊)(一)(次|句|下)/

export function haiYouZiShouZiCountZhi(wenBen: string): boolean {
  const re = renZhiShouZiCountZhi()
  const piao = wenBen.match(re)
  return piao !== null && !piao.every((m) => baiMianShuoYiCi.test(m))
}

export function renZhiShouZiCountZhi(): RegExp {
  return /我(都|又|已经|好像|老是)*[^，。！？\n]{0,6}?(提|说|聊|问|念|喊)(了|过)?\s*(?:已经|第)?\s*[一二三四五六七八九十两0-9]{1,3}\s*(次|遍)(?:了)?/g
}

export function quChuKaiChangToken(wenBen: string, ziShu: number = ZiShu): string | null {
  const zheng = wenBen.replace(/[\s　]+/g, '')
  if (zheng.length < ziShu) return null
  return zheng.slice(0, ziShu)
}

export function jianChaFuCong(yuanWen: string, houXuan: string[]): boolean | null {
  const shouTiao = qingLiXiaoXi(yuanWen)[0]
  if (!shouTiao) return null
  const biaoJi = quChuKaiChangToken(shouTiao)
  if (!biaoJi) return null
  return houXuan.some((x) => quChuKaiChangToken(x) === biaoJi)
}