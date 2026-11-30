import { onBeforeUnmount, onMounted } from 'vue'

const QI_PAO_XUAN_ZE_QI = '.qipao-waike'
const XIAO_XI_XIANG_MU_XUAN_ZE_QI = '.xiaoxi-xiangmu'
const SHU_RU_QU_XUAN_ZE_QI = ['[data-testid="tuwen-shuruqu"]', '.shuru-rongqi']
const KE_BIAN_JI_XUAN_ZE_QI = '[contenteditable]:not([contenteditable="false"])'

let shangCiDianJiQiPao: Element | null = null
let guaZaiCiShu = 0

function zhuanYuanSu(muBiao: EventTarget | null): Element | null {
  return muBiao instanceof Element ? muBiao : null
}

function zaiShuRuQu(muBiao: EventTarget | null): boolean {
  const yuanSu = zhuanYuanSu(muBiao)
  if (!yuanSu) return false
  if (SHU_RU_QU_XUAN_ZE_QI.some((xuanZeQi) => yuanSu.closest(xuanZeQi) !== null)) return true
  if (yuanSu.closest(KE_BIAN_JI_XUAN_ZE_QI) !== null) return true
  return muBiao instanceof HTMLElement && muBiao.isContentEditable === true
}

function zhaoQiPao(muBiao: EventTarget | null): Element | null {
  const yuanSu = zhuanYuanSu(muBiao)
  if (!yuanSu) return null
  return yuanSu.closest(QI_PAO_XUAN_ZE_QI) ?? yuanSu.closest(XIAO_XI_XIANG_MU_XUAN_ZE_QI)
}

function xuanZhongQiPaoNeiRong(qiPao: Element): void {
  const xuanQu = window.getSelection()
  if (!xuanQu) return
  const fanWei = document.createRange()
  fanWei.selectNodeContents(qiPao)
  xuanQu.removeAllRanges()
  xuanQu.addRange(fanWei)
}

function zaiKongMuBiao(muBiao: EventTarget | null): boolean {
  const yuanSu = zhuanYuanSu(muBiao)
  return !yuanSu || yuanSu === document.body || yuanSu === document.documentElement
}

function chuLiQuanXuan(shiJian: KeyboardEvent): void {
  const shiQuanXuanJian = shiJian.ctrlKey || shiJian.metaKey
  if (!shiQuanXuanJian || shiJian.altKey) return
  if (shiJian.key?.toLowerCase() !== 'a') return
  if (zaiShuRuQu(shiJian.target)) return
  if (zaiKongMuBiao(shiJian.target) && zaiShuRuQu(document.activeElement)) return
  const shangCi = shangCiDianJiQiPao?.isConnected ? shangCiDianJiQiPao : null
  if (!shangCi) shangCiDianJiQiPao = null
  const muBiaoQiPao = zhaoQiPao(shiJian.target) ?? shangCi
  if (!muBiaoQiPao) return
  shiJian.preventDefault()
  xuanZhongQiPaoNeiRong(muBiaoQiPao)
}

function jiLuDianJiQiPao(shiJian: Event): void {
  const qiPao = zhaoQiPao(shiJian.target)
  if (!qiPao) return
  shangCiDianJiQiPao = qiPao
}

export function use气泡全选(): void {
  onMounted(() => {
    guaZaiCiShu += 1
    if (guaZaiCiShu > 1) return
    document.addEventListener('keydown', chuLiQuanXuan, true)
    document.addEventListener('pointerdown', jiLuDianJiQiPao, true)
    document.addEventListener('click', jiLuDianJiQiPao, true)
  })
  onBeforeUnmount(() => {
    guaZaiCiShu = Math.max(0, guaZaiCiShu - 1)
    if (guaZaiCiShu > 0) return
    document.removeEventListener('keydown', chuLiQuanXuan, true)
    document.removeEventListener('pointerdown', jiLuDianJiQiPao, true)
    document.removeEventListener('click', jiLuDianJiQiPao, true)
    shangCiDianJiQiPao = null
  })
}
