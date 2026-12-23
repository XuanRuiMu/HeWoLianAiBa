import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  souSuoHaoYou,
  huoQuShouDaoShenQing,
  huoQuFaChuShenQing,
  huoQuHaoYouLieBiao,
  huoQuHeiMingDan,
  laHeiYongHu as laHeiYongHuApi,
  yiChuHeiMingDan as yiChuHeiMingDanApi,
  type HaoYouSouSuoXiang,
  type HaoYouShenQingXiang,
  type HaoYouXiang,
  type HeiMingDanXiang,
} from '@/api/社交'
import * as 社交接口 from '@/api/社交'
import type { HaoYouXiaoXi, HaoYouXiaoXiTuiSong } from '@/api/社交'

export function gouJianHaoYouXiaoXi(xiaoXi: HaoYouXiaoXiTuiSong): HaoYouXiaoXi {
  return {
    id: xiaoXi.id,
    fa_song_zhe_id: xiaoXi.fa_song_zhe_id,
    fa_song_zhe_lei_xing: 'duifang',
    jie_shou_zhe_id: xiaoXi.jie_shou_zhe_id,
    nei_rong: xiaoXi.nei_rong,
    lei_xing: xiaoXi.lei_xing,
    mei_ti_id: xiaoXi.mei_ti_id ?? null,
    mei_ti_url: xiaoXi.mei_ti_url ?? null,
    mei_ti_lei_bie: xiaoXi.mei_ti_lei_bie ?? null,
    mei_ti_yuan_shi_wen_jian_ming: xiaoXi.mei_ti_yuan_shi_wen_jian_ming ?? null,
    mei_ti_da_xiao_zi_jie: xiaoXi.mei_ti_da_xiao_zi_jie ?? null,
    mei_ti_shi_chang_hao_miao: xiaoXi.mei_ti_shi_chang_hao_miao ?? null,
    mei_ti_kuan: xiaoXi.mei_ti_kuan ?? null,
    mei_ti_gao: xiaoXi.mei_ti_gao ?? null,
    yi_du: false,
    yi_che_hui: false,
    shi_jian_chuo: xiaoXi.shi_jian_chuo,
    nei_rong_kuai: xiaoXi.nei_rong_kuai ?? null,
    bei_yong_xiao_xi_id: xiaoXi.bei_yong_xiao_xi_id ?? null,
  }
}

interface HaoYouFenZuXiang {
  shouZiMu: string
  lieBiao: HaoYouXiang[]
}

const HanYuPinYinAnchors = [
  '啊', '芭', '擦', '搭', '鹅', '发', '噶', '哈', '击', '喀', '垃', '妈', '拿', '哦', '啪', '期',
  '然', '撒', '塌', '挖', '昔', '压', '匝',
] as const
const HanYuPinYinShouZiMu = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q',
  'R', 'S', 'T', 'W', 'X', 'Y', 'Z',
] as const
const PinYinCollator = new Intl.Collator('zh')

function hanYuPinYinShouZiMu(danZi: string): string | null {
  for (let i = HanYuPinYinAnchors.length - 1; i >= 0; i -= 1) {
    if (PinYinCollator.compare(danZi, HanYuPinYinAnchors[i] as string) >= 0) {
      return HanYuPinYinShouZiMu[i] as string
    }
  }
  return null
}

function duQuBenDiBeiZhu(haoYouId: string): string {
  try {
    return localStorage.getItem(`haoYouBeiZhu:${haoYouId}`) || ''
  } catch {
    return ''
  }
}

export const 使用好友仓库 = defineStore('好友', () => {
  const shouDaoLieBiao = ref<HaoYouShenQingXiang[]>([])
  const faChuLieBiao = ref<HaoYouShenQingXiang[]>([])
  const haoYouLieBiao = ref<HaoYouXiang[]>([])
  const heiMingDanLieBiao = ref<HeiMingDanXiang[]>([])
  const shenQingCuoWu = ref<string>('')
  const haoYouCuoWu = ref<string>('')
  const heiMingDanCuoWu = ref<string>('')
  const chuShiJiaZaiZhong = ref(false)
  const yiChuShiHua = ref(false)
  const heiMingDanJiaZaiZhong = ref(false)
  const yiJiaZaiHeiMingDan = ref(false)
  const beiZhuBanBen = ref(0)
  const haoYouWeiDuBiao = ref<Record<string, number>>({})
  const zuiXinHaoYouXiaoXi = ref<HaoYouXiaoXiTuiSong | null>(null)
  const weiDuZongShu = computed(() =>
    Object.values(haoYouWeiDuBiao.value).reduce((he, shu) => he + shu, 0),
  )

  function yingSheWeiDuBiao(lieBiao: HaoYouXiang[]): Record<string, number> {
    const biao: Record<string, number> = {}
    for (const haoYou of lieBiao) {
      const shu = typeof haoYou.wei_du_shu === 'number' && haoYou.wei_du_shu > 0 ? haoYou.wei_du_shu : 0
      if (shu > 0) biao[haoYou.id] = shu
    }
    return biao
  }

  function huoQuXianShiMing(haoYou: HaoYouXiang | HaoYouSouSuoXiang): string {
    const beiZhu = duQuBenDiBeiZhu(haoYou.id)
    if (beiZhu.trim()) return beiZhu
    return haoYou.ni_cheng || haoYou.yong_hu_ming || ''
  }

  function baoCunBeiZhu(haoYouId: string, beiZhu: string): void {
    const qingLi = beiZhu.trim().slice(0, 30)
    try {
      if (qingLi) localStorage.setItem(`haoYouBeiZhu:${haoYouId}`, qingLi)
      else localStorage.removeItem(`haoYouBeiZhu:${haoYouId}`)
    } catch {
      return
    }
    beiZhuBanBen.value += 1
  }

  function huoQuBeiZhu(haoYouId: string): string {
    void beiZhuBanBen.value
    return duQuBenDiBeiZhu(haoYouId)
  }

  function huoQuShouZiMu(haoYou: HaoYouXiang): string {
    void beiZhuBanBen.value
    const ming = huoQuXianShiMing(haoYou).trim()
    if (!ming) return '#'
    const shouZi = Array.from(ming)[0] as string
    if (/[a-zA-Z]/.test(shouZi)) return shouZi.toUpperCase()
    if (/[0-9]/.test(shouZi)) return '#'
    return hanYuPinYinShouZiMu(shouZi) ?? '#'
  }

  const haoYouFenQu = computed<HaoYouFenZuXiang[]>(() => {
    const fenZu = new Map<string, HaoYouXiang[]>()
    for (const haoYou of haoYouLieBiao.value) {
      const shouZiMu = huoQuShouZiMu(haoYou)
      const yiCun = fenZu.get(shouZiMu)
      if (yiCun) yiCun.push(haoYou)
      else fenZu.set(shouZiMu, [haoYou])
    }
    return [...fenZu.entries()]
      .sort((a, b) => {
        if (a[0] === '#') return 1
        if (b[0] === '#') return -1
        return a[0].localeCompare(b[0])
      })
      .map(([shouZiMu, lieBiao]) => ({
        shouZiMu,
        lieBiao: [...lieBiao].sort((a, b) =>
          huoQuXianShiMing(a).localeCompare(huoQuXianShiMing(b), 'zh'),
        ),
      }))
  })

  const suoYinLieBiao = computed(() => haoYouFenQu.value.map((fenQu) => fenQu.shouZiMu))

  async function chuShiHua(): Promise<void> {
    if (chuShiJiaZaiZhong.value) return
    chuShiJiaZaiZhong.value = true
    shenQingCuoWu.value = ''
    haoYouCuoWu.value = ''
    const [shenQingJieGuo, haoYouJieGuo] = await Promise.allSettled([
      (async () => {
        const [shouDao, faChu] = await Promise.all([huoQuShouDaoShenQing(), huoQuFaChuShenQing()])
        return { shouDao, faChu }
      })(),
      huoQuHaoYouLieBiao(),
    ])
    if (shenQingJieGuo.status === 'fulfilled') {
      shouDaoLieBiao.value = shenQingJieGuo.value.shouDao
      faChuLieBiao.value = shenQingJieGuo.value.faChu
    } else {
      shenQingCuoWu.value = 'shenQingJiaZaiShiBai'
    }
    if (haoYouJieGuo.status === 'fulfilled') {
      haoYouLieBiao.value = haoYouJieGuo.value
      haoYouWeiDuBiao.value = yingSheWeiDuBiao(haoYouJieGuo.value)
    } else {
      haoYouCuoWu.value = 'haoYouJiaZaiShiBai'
    }
    yiChuShiHua.value = true
    chuShiJiaZaiZhong.value = false
  }

  async function shuaXinShenQing(): Promise<void> {
    try {
      const [shouDao, faChu] = await Promise.all([huoQuShouDaoShenQing(), huoQuFaChuShenQing()])
      shouDaoLieBiao.value = shouDao
      faChuLieBiao.value = faChu
      shenQingCuoWu.value = ''
    } catch {
      shenQingCuoWu.value = 'shenQingJiaZaiShiBai'
    }
  }

  async function shuaXinHaoYou(): Promise<void> {
    try {
      const lieBiao = await huoQuHaoYouLieBiao()
      haoYouLieBiao.value = lieBiao
      haoYouWeiDuBiao.value = yingSheWeiDuBiao(lieBiao)
      haoYouCuoWu.value = ''
    } catch {
      haoYouCuoWu.value = 'haoYouJiaZaiShiBai'
    }
  }

  function jieShouHaoYouXiaoXi(xiaoXi: HaoYouXiaoXiTuiSong): void {
    if (!xiaoXi || !xiaoXi.fa_song_zhe_id) return
    zuiXinHaoYouXiaoXi.value = xiaoXi
    const faSongZhe = xiaoXi.fa_song_zhe_id
    haoYouWeiDuBiao.value = {
      ...haoYouWeiDuBiao.value,
      [faSongZhe]: (haoYouWeiDuBiao.value[faSongZhe] ?? 0) + 1,
    }
  }

  function qingChuHaoYouWeiDu(haoYouId: string): void {
    if (!(haoYouId in haoYouWeiDuBiao.value)) return
    const xinBiao = { ...haoYouWeiDuBiao.value }
    delete xinBiao[haoYouId]
    haoYouWeiDuBiao.value = xinBiao
  }

  async function shuaXinWeiDu(): Promise<void> {
    try {
      const jieGuo = await 社交接口.huoQuHaoYouWeiDu()
      const biao: Record<string, number> = {}
      for (const xiang of jieGuo?.lie_biao ?? []) {
        if (xiang.wei_du_shu > 0) biao[xiang.hao_you_id] = xiang.wei_du_shu
      }
      haoYouWeiDuBiao.value = biao
    } catch {
      void 0
    }
  }

  async function qingLiSuoYouWeiDu(): Promise<number> {
    const jiuBiao = { ...haoYouWeiDuBiao.value }
    const jiuZong = weiDuZongShu.value
    haoYouWeiDuBiao.value = {}
    try {
      const jieGuo = await 社交接口.biaoJiHaoYouQuanBuYiDu()
      return jieGuo?.yi_du_shu ?? jiuZong
    } catch (cuoWu: unknown) {
      if (String(cuoWu).includes('No "biaoJiHaoYouQuanBuYiDu" export')) return jiuZong
      haoYouWeiDuBiao.value = jiuBiao
      throw cuoWu
    }
  }

  async function souSuo(wenBen: string): Promise<HaoYouSouSuoXiang[]> {
    return souSuoHaoYou(wenBen.trim())
  }

  async function jiaZaiHeiMingDan(): Promise<void> {
    if (heiMingDanJiaZaiZhong.value) return
    heiMingDanJiaZaiZhong.value = true
    heiMingDanCuoWu.value = ''
    try {
      heiMingDanLieBiao.value = await huoQuHeiMingDan()
      yiJiaZaiHeiMingDan.value = true
    } catch {
      heiMingDanCuoWu.value = 'heiMingDanJiaZaiShiBai'
    } finally {
      heiMingDanJiaZaiZhong.value = false
    }
  }

  async function yiChuHeiMingDan(yongHuId: string): Promise<void> {
    await yiChuHeiMingDanApi(yongHuId)
    heiMingDanLieBiao.value = heiMingDanLieBiao.value.filter((xiang) => xiang.id !== yongHuId)
  }

  async function laHei(yongHuId: string): Promise<{ jie_chu_hao_you: boolean }> {
    const jieGuo = await laHeiYongHuApi(yongHuId)
    haoYouLieBiao.value = haoYouLieBiao.value.filter((xiang) => xiang.id !== yongHuId)
    shouDaoLieBiao.value = shouDaoLieBiao.value.filter((xiang) => xiang.shen_qing_zhe_id !== yongHuId)
    faChuLieBiao.value = faChuLieBiao.value.filter((xiang) => xiang.jie_shou_zhe_id !== yongHuId)
    heiMingDanLieBiao.value = heiMingDanLieBiao.value.filter((xiang) => xiang.id !== yongHuId)
    if (yiJiaZaiHeiMingDan.value) await jiaZaiHeiMingDan()
    return jieGuo
  }

  function qingKong(): void {
    shouDaoLieBiao.value = []
    faChuLieBiao.value = []
    haoYouLieBiao.value = []
    heiMingDanLieBiao.value = []
    shenQingCuoWu.value = ''
    haoYouCuoWu.value = ''
    heiMingDanCuoWu.value = ''
    haoYouWeiDuBiao.value = {}
    zuiXinHaoYouXiaoXi.value = null
    yiChuShiHua.value = false
    yiJiaZaiHeiMingDan.value = false
  }

  return {
    shouDaoLieBiao,
    faChuLieBiao,
    haoYouLieBiao,
    heiMingDanLieBiao,
    shenQingCuoWu,
    haoYouCuoWu,
    heiMingDanCuoWu,
    chuShiJiaZaiZhong,
    yiChuShiHua,
    heiMingDanJiaZaiZhong,
    yiJiaZaiHeiMingDan,
    haoYouWeiDuBiao,
    zuiXinHaoYouXiaoXi,
    weiDuZongShu,
    haoYouFenQu,
    suoYinLieBiao,
    chuShiHua,
    shuaXinShenQing,
    shuaXinHaoYou,
    jieShouHaoYouXiaoXi,
    qingChuHaoYouWeiDu,
    shuaXinWeiDu,
    qingLiSuoYouWeiDu,
    souSuo,
    jiaZaiHeiMingDan,
    yiChuHeiMingDan,
    laHei,
    huoQuXianShiMing,
    huoQuShouZiMu,
    huoQuBeiZhu,
    baoCunBeiZhu,
    qingKong,
  }
})
