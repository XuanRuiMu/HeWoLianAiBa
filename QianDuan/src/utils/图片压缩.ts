import { huoQuFanYi } from '@/config/翻译表'

export const YaSuoChangBianShangXian = 1280
export const YaSuoZhiLiang = 0.8

export interface WeiTuYuan {
  width: number
  height: number
  huiZhi: (huaBuShangXiaWen: CanvasRenderingContext2D, kuan: number, gao: number) => void
  shiFang: () => void
}

function jiaZaiBitmap(wenJian: Blob): Promise<WeiTuYuan> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(wenJian).then((bitmap) => ({
      width: bitmap.width,
      height: bitmap.height,
      huiZhi: (huaBuShangXiaWen, kuan, gao) =>
        huaBuShangXiaWen.drawImage(bitmap as unknown as CanvasImageSource, 0, 0, kuan, gao),
      shiFang: () => {
        if ('close' in bitmap && typeof bitmap.close === 'function') bitmap.close()
      },
    }))
  }
  return new Promise((jieJue, juJue) => {
    const diZhi = URL.createObjectURL(wenJian)
    const tu = new Image()
    tu.onload = () => {
      jieJue({
        width: tu.naturalWidth || tu.width,
        height: tu.naturalHeight || tu.height,
        huiZhi: (huaBuShangXiaWen, kuan, gao) => huaBuShangXiaWen.drawImage(tu, 0, 0, kuan, gao),
        shiFang: () => URL.revokeObjectURL(diZhi),
      })
    }
    tu.onerror = () => {
      URL.revokeObjectURL(diZhi)
      juJue(new Error(huoQuFanYi('duoMeiTi', 'yaSuoShiBai')))
    }
    tu.src = diZhi
  })
}

function zhuanBlob(huaBu: HTMLCanvasElement, leiXing: string, zhiLiang?: number): Promise<Blob> {
  return new Promise((jieJue, juJue) => {
    huaBu.toBlob(
      (blob) => {
        if (blob) jieJue(blob)
        else juJue(new Error(huoQuFanYi('duoMeiTi', 'yaSuoShiBai')))
      },
      leiXing,
      zhiLiang,
    )
  })
}

export class TuPianChiCunCuoWu extends Error {
  constructor() {
    super('tupian-chicun-chaochu-shangxian')
    this.name = 'TuPianChiCunCuoWu'
  }
}

export const 头像字节预算 = 2 * 1024 * 1024 - 64 * 1024

export async function yaSuoTouXiangZhiYuSuan(
  file: File | Blob,
  yuSuan: number = 头像字节预算,
): Promise<Blob> {
  if (file.size <= yuSuan) return file
  const weiTu = await jiaZaiBitmap(file)
  try {
    const jiHua: Array<{ bian: number; zhi: number }> = [
      { bian: 1024, zhi: 0.9 },
      { bian: 768, zhi: 0.86 },
      { bian: 640, zhi: 0.8 },
      { bian: 512, zhi: 0.72 },
      { bian: 384, zhi: 0.65 },
    ]
    let zuiXiao: Blob | null = null
    for (const bu of jiHua) {
      const changBian = Math.max(weiTu.width, weiTu.height)
      const biLi = Math.min(1, bu.bian / changBian)
      const huaBu = document.createElement('canvas')
      huaBu.width = Math.max(1, Math.round(weiTu.width * biLi))
      huaBu.height = Math.max(1, Math.round(weiTu.height * biLi))
      const shangXiaWen = huaBu.getContext('2d')
      if (!shangXiaWen) break
      shangXiaWen.fillStyle = '#ffffff'
      shangXiaWen.fillRect(0, 0, huaBu.width, huaBu.height)
      weiTu.huiZhi(shangXiaWen, huaBu.width, huaBu.height)
      const blob = await zhuanBlob(huaBu, 'image/jpeg', bu.zhi)
      if (!zuiXiao || blob.size < zuiXiao.size) zuiXiao = blob
      if (blob.size <= yuSuan) return blob
    }
    return zuiXiao ?? file
  } finally {
    weiTu.shiFang()
  }
}

export async function yaSuoTuPiang(file: File | Blob, zuiDaChiCun?: number): Promise<Blob> {
  const mime = (file.type || '').toLowerCase()
  if (mime.includes('gif')) {
    if (zuiDaChiCun === undefined) return file
    const dongTai = await jiaZaiBitmap(file).catch(() => null)
    if (!dongTai) throw new Error(huoQuFanYi('duoMeiTi', 'yaSuoShiBai'))
    try {
      if (dongTai.width > zuiDaChiCun || dongTai.height > zuiDaChiCun) throw new TuPianChiCunCuoWu()
    } finally {
      dongTai.shiFang()
    }
    return file
  }

  let weiTu: WeiTuYuan
  try {
    weiTu = await jiaZaiBitmap(file)
  } catch {
    throw new Error(huoQuFanYi('duoMeiTi', 'yaSuoShiBai'))
  }

  try {
    if (zuiDaChiCun !== undefined && (weiTu.width > zuiDaChiCun || weiTu.height > zuiDaChiCun)) {
      throw new TuPianChiCunCuoWu()
    }
    const changBian = Math.max(weiTu.width, weiTu.height)
    const suoFangBiLi =
      changBian > YaSuoChangBianShangXian ? YaSuoChangBianShangXian / changBian : 1

    const huaBu = document.createElement('canvas')
    huaBu.width = Math.max(1, Math.round(weiTu.width * suoFangBiLi))
    huaBu.height = Math.max(1, Math.round(weiTu.height * suoFangBiLi))
    const huaBuShangXiaWen = huaBu.getContext('2d')
    if (!huaBuShangXiaWen) return file
    weiTu.huiZhi(huaBuShangXiaWen, huaBu.width, huaBu.height)
    return await zhuanBlob(huaBu, 'image/jpeg', YaSuoZhiLiang)
  } finally {
    weiTu.shiFang()
  }
}
