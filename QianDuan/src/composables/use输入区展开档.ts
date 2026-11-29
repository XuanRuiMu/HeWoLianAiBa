import { ref, watch, type Ref } from 'vue'


interface Use输入区展开档依赖 {
  shuRuNeiRong: Ref<string>
  youTuPianKuai: Ref<boolean>
  duoHang?: Ref<boolean>
}

export function use输入区展开档(yiLai: Use输入区展开档依赖) {
  const shuRuKuangZhanKai = ref(false)
  const shouDongSuoDing = ref(false)

  function danHangDang(): boolean {
    return !yiLai.shuRuNeiRong.value.includes('\n') && !yiLai.youTuPianKuai.value && !yiLai.duoHang?.value
  }

  watch([yiLai.shuRuNeiRong, yiLai.youTuPianKuai, () => yiLai.duoHang?.value ?? false], () => {
    if (yiLai.youTuPianKuai.value || yiLai.duoHang?.value) {
      shuRuKuangZhanKai.value = true
      return
    }
    if (shuRuKuangZhanKai.value && danHangDang() && !shouDongSuoDing.value) shuRuKuangZhanKai.value = false
  })

  function qieHuanZhanKaiDang(): void {
    shuRuKuangZhanKai.value = !shuRuKuangZhanKai.value
    shouDongSuoDing.value = shuRuKuangZhanKai.value
  }

  function shouQiZhanKaiDang(): void {
    shuRuKuangZhanKai.value = false
    shouDongSuoDing.value = false
  }

  return {
    shuRuKuangZhanKai,
    danHangDang,
    qieHuanZhanKaiDang,
    shouQiZhanKaiDang,
  }
}
