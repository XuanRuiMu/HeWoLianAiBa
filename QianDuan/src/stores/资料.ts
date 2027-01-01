import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { huoQuAiDuiXiangZiLiao, huoQuMingPian, type AiDuiXiangGengDuoZiLiao } from '@/api/资料'
import type { JiaHaoYouFangShi } from '@/api/社交'
import { 归一前台错误, type QianTaiCuoWu } from '@/utils/前台错误'
import { QianTaiDaiMa } from '@/config/前台错误码'

export interface DuiXiangZiLiao {
  lei_xing: 'ai' | 'yong_hu'
  bian_hao: string
  wei_xin_ming: string
  ming_zi: string
  tou_xiang: string | null
  xing_bie: string | null
  nian_ling: number | null
  mbti: string | null
  biao_qian: string[]
  qian_ming: string | null
  qian_ming_gong_kai: boolean
  shi_zi_ji: boolean
  shi_hao_you: boolean
  shi_la_hei: boolean
  jia_hao_you_fang_shi: JiaHaoYouFangShi
  yan_zheng_wen_ti: string
  geng_duo_zi_liao: AiDuiXiangGengDuoZiLiao | null
}

export const 使用资料仓库 = defineStore('资料', () => {
  const ziLiao = ref<DuiXiangZiLiao | null>(null)
  const cuoWu = shallowRef<QianTaiCuoWu | null>(null)
  const jiaZaiZhong = ref(false)
  let daiCi = 0

  function qingKong(): void {
    daiCi += 1
    ziLiao.value = null
    cuoWu.value = null
    jiaZaiZhong.value = false
  }

  async function jiaZai(id: string): Promise<void> {
    const benCi = ++daiCi
    ziLiao.value = null
    cuoWu.value = null
    jiaZaiZhong.value = true
    try {
      const ai = await huoQuAiDuiXiangZiLiao(id)
      if (benCi !== daiCi) return
      if (ai) {
        ziLiao.value = {
          lei_xing: 'ai',
          bian_hao: ai.bian_hao,
          wei_xin_ming: ai.wei_xin_ming ?? ai.ming_zi ?? '',
          ming_zi: ai.ming_zi ?? '',
          tou_xiang: ai.tou_xiang ?? null,
          xing_bie: ai.xing_bie ?? null,
          nian_ling: ai.nian_ling ?? null,
          mbti: ai.mbti ?? null,
          biao_qian: ai.biao_qian ?? [],
          qian_ming: ai.qian_ming,
          qian_ming_gong_kai: ai.qian_ming_gong_kai ?? true,
          shi_zi_ji: ai.shi_zi_ji,
          shi_hao_you: false,
          shi_la_hei: false,
          jia_hao_you_fang_shi: 'yan_zheng_xiao_xi',
          yan_zheng_wen_ti: '',
          geng_duo_zi_liao: ai.geng_duo_zi_liao ?? null,
        }
        return
      }
      try {
        const mingPian = await huoQuMingPian(id)
        if (benCi !== daiCi) return
        ziLiao.value = {
          lei_xing: 'yong_hu',
          bian_hao: mingPian.bian_hao,
          wei_xin_ming: '',
          ming_zi: mingPian.ni_cheng || mingPian.yong_hu_ming || '',
          tou_xiang: mingPian.tou_xiang,
          xing_bie: null,
          nian_ling: null,
          mbti: null,
          biao_qian: [],
          qian_ming: mingPian.qian_ming,
          qian_ming_gong_kai: true,
          shi_zi_ji: mingPian.shi_zi_ji,
          shi_hao_you: mingPian.shi_hao_you,
          shi_la_hei: mingPian.shi_la_hei === true,
          jia_hao_you_fang_shi: mingPian.jia_hao_you_fang_shi || 'yan_zheng_xiao_xi',
          yan_zheng_wen_ti: mingPian.yan_zheng_wen_ti || '',
          geng_duo_zi_liao: null,
        }
      } catch (cuoWuYuan: unknown) {
        if (benCi !== daiCi) return
        const guiYi = 归一前台错误(cuoWuYuan)
        if (guiYi.code === QianTaiDaiMa.RESOURCE_NOT_FOUND) {
          ziLiao.value = null
          return
        }
        cuoWu.value = guiYi
      }
    } catch (cuoWuYuan: unknown) {
      if (benCi !== daiCi) return
      cuoWu.value = 归一前台错误(cuoWuYuan)
    } finally {
      if (benCi === daiCi) jiaZaiZhong.value = false
    }
  }

  return { ziLiao, cuoWu, jiaZaiZhong, jiaZai, qingKong }
})
