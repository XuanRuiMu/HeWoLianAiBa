export interface WangYeSouSuoTiaoMu {
  title: string
  url: string
  snippet: string
  summary: string
  content: string
  site_name: string | null
  date: string | null
  authority: number
  rerank_score: number
}

export interface WangYeSouSuoJieGuo {
  cheng_gong: boolean
  tiaoMu: WangYeSouSuoTiaoMu[]
  ti_shi?: string
}

export interface ZhuaQuJieGuo {
  cheng_gong: boolean
  title: string
  neiRong: string
  ti_shi?: string
}

export interface OCRJieGuo {
  cheng_gong: boolean
  yeShu: number
  wenBen: string
  ti_shi?: string
}

export interface ASRJieGuo {
  cheng_gong: boolean
  wenBen: string
  shiChangHaoMiao: number | null
  ti_shi?: string
}

export interface TTSJieGuo {
  cheng_gong: boolean
  yinPin: Buffer | null
  mime: string
  shiChangHaoMiao: number | null
  ti_shi?: string
  laiYuan?: string
  moXing?: string
  yinSe?: string
  ziFuShu?: number
  huiTui?: boolean
}
