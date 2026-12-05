const KongBaiZiShuYuZhi = 3000
const KongBaiZiJieBiYuZhi = 0.02
const KongBaiPdfZiJieMeiYeYuZhi = 20000
const FuDuHangShuYuZhi = 5
const ChangDuBiXiShu = 20
const ChaYiBiYuZhi = 0.25

export interface TuPianChiCun {
  kuan: number
  gao: number
}

export function tuPianChiCun(ziJie: Buffer): TuPianChiCun | null {
  if (ziJie.length > 24 && ziJie[0] === 0x89 && ziJie[1] === 0x50 && ziJie[2] === 0x4e && ziJie[3] === 0x47) {
    const kuan = ziJie.readUInt32BE(16)
    const gao = ziJie.readUInt32BE(20)
    return kuan > 0 && gao > 0 ? { kuan, gao } : null
  }
  if (ziJie.length > 10 && ziJie.toString('latin1', 0, 3) === 'GIF') {
    const kuan = ziJie.readUInt16LE(6)
    const gao = ziJie.readUInt16LE(8)
    return kuan > 0 && gao > 0 ? { kuan, gao } : null
  }
  if (ziJie.length > 26 && ziJie.toString('latin1', 0, 2) === 'BM') {
    const kuan = Math.abs(ziJie.readInt32LE(18))
    const gao = Math.abs(ziJie.readInt32LE(22))
    return kuan > 0 && gao > 0 ? { kuan, gao } : null
  }
  if (ziJie.length > 4 && ziJie[0] === 0xff && ziJie[1] === 0xd8) {
    let wei = 2
    while (wei + 9 < ziJie.length) {
      if (ziJie[wei] !== 0xff) {
        wei += 1
        continue
      }
      const biaoJi = ziJie[wei + 1]
      if (biaoJi >= 0xc0 && biaoJi <= 0xcf && biaoJi !== 0xc4 && biaoJi !== 0xc8 && biaoJi !== 0xcc) {
        const gao = ziJie.readUInt16BE(wei + 5)
        const kuan = ziJie.readUInt16BE(wei + 7)
        return kuan > 0 && gao > 0 ? { kuan, gao } : null
      }
      const changDu = ziJie.readUInt16BE(wei + 2)
      if (changDu < 2) return null
      wei += 2 + changDu
    }
  }
  return null
}

export function kongBaiHuanJue(ziJie: Buffer, wenBen: string, yeShu = 1): boolean {
  const ziShu = wenBen.replace(/\s+/g, '').length
  if (ziShu <= KongBaiZiShuYuZhi) return false
  const chiCun = tuPianChiCun(ziJie)
  if (chiCun && chiCun.kuan > 0 && chiCun.gao > 0) {
    if (ziJie.length / (chiCun.kuan * chiCun.gao) < KongBaiZiJieBiYuZhi) return true
  } else if (yeShu > 0 && ziJie.length / yeShu < KongBaiPdfZiJieMeiYeYuZhi) {
    return true
  }
  const quKong = wenBen.replace(/\s+/g, '')
  if (quKong.length > 200 && new Set(quKong).size / quKong.length < 0.05) return true
  return false
}

export function jieZhiFuDu(wenBen: string): { wenBen: string; beiJieZhi: boolean } {
  const hang = wenBen.split('\n')
  const jiShu = new Map<string, number>()
  const baoLiu: string[] = []
  for (const yuanHang of hang) {
    const jian = yuanHang.trim()
    if (jian === '') {
      baoLiu.push(yuanHang)
      continue
    }
    const ci = (jiShu.get(jian) || 0) + 1
    jiShu.set(jian, ci)
    if (ci > FuDuHangShuYuZhi) return { wenBen: baoLiu.join('\n').trim(), beiJieZhi: true }
    baoLiu.push(yuanHang)
  }
  return { wenBen: wenBen.trim(), beiJieZhi: false }
}

export function changDuBiYiChang(ziJie: Buffer, wenBen: string): boolean {
  const chiCun = tuPianChiCun(ziJie)
  if (!chiCun) return false
  const ziShu = wenBen.replace(/\s+/g, '').length
  return ziShu > Math.max(500, (chiCun.kuan * chiCun.gao) / ChangDuBiXiShu)
}

export function wenBenChaYiBi(jia: string, yi: string): number {
  const a = jia.replace(/\s+/g, '').slice(0, 4000)
  const b = yi.replace(/\s+/g, '').slice(0, 4000)
  const zuiDa = Math.max(a.length, b.length)
  if (zuiDa === 0) return 0
  let shangYiPai = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const dangQian = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const tiDai = shangYiPai[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      dangQian[j] = Math.min(shangYiPai[j] + 1, dangQian[j - 1] + 1, tiDai)
    }
    shangYiPai = dangQian
  }
  return shangYiPai[b.length] / zuiDa
}

export function chaYiChaoYuZhi(jia: string, yi: string): boolean {
  return wenBenChaYiBi(jia, yi) > ChaYiBiYuZhi
}
