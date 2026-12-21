<template>
  <div class="shuru-kuang-waike">
    <div
      ref="bianJiQiRef"
      class="shuru-kuang"
      :class="{
        'zhan-kai': zhanKai,
        'wei-kong': buYouNeiRong && !zuHeiZhong,
        'zu-he-zhong': zuHeiZhong,
      }"
      contenteditable="true"
      data-chat-input="true"
      spellcheck="false"
      role="textbox"
      aria-multiline="true"
      :aria-label="zhanWeiFu"
      :data-zhan-wei="zhanWeiFu"
      data-testid="tuwen-shuruqu"
      @focus="chuLiJuJiao"
      @input="chuLiBianJi"
      @beforeinput="chuLiQianZhiShuRu"
      @keydown="chuLiJianPan"
      @paste="chuLiZhanTie"
      @drop.prevent="chuLiDuoLuo"
      @dragover="chuLiTuoHangGuo"
      @dragstart="chuLiKuaiTuoZhan"
      @dragend="jieShuKuaiTuoZhan"
      @click="chuLiDianJi"
      @copy="chuLiFuZhi"
      @keyup="shangBaoGuangBiao"
      @compositionstart="kaiShiZuHe"
      @compositionend="jieShuZuHe"
      @transitionend="处理高度过渡结束"
      @transitioncancel="处理高度过渡取消"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { keYiJieGuanXuanQu } from '@/composables/use长按菜单'
import {
  quKongHangShou,
  shiBiaoQingBaoKuai,
  shiXuanGuaMoWeiHuanXing,
  ShuRuKongHangShou,
  XiaoXiKuaiLeiXingZhi,
  yingSheChuDuanPianYi,
  yingSheHuiDuanPianYi,
} from '@/utils/消息内容块'
import { chaZhaoWeiXinXiaoBiaoQing, weiXinXiaoBiaoQingURL } from '@/config/微信原生表情'
import { qieFenWenBenWeiXinBiaoQing } from '@/utils/微信小表情渲染'
import type { BianJiQiDuan, DaiFaGuangBiao, DaiFaKuai } from '@/composables/use待发图文'

const props = defineProps<{
  kuaiLieBiao: DaiFaKuai[]
  wenBen: string
  guangBiao: DaiFaGuangBiao
  zhanWeiFu: string
  zuiDaChangDu: number
  zhanKai?: boolean
  jinZhiJuJiao?: boolean
}>()

const emit = defineEmits<{
  (e: 'bian-ji', duan: BianJiQiDuan[], xianShiXuanRanIds: string[]): void
  (e: 'geng-xin-guang-biao', guangBiao: DaiFaGuangBiao): void
  (e: 'cha-ru-wen-ben', wenBen: string, guangBiao: DaiFaGuangBiao): void
  (e: 'fa-song'): void
  (e: 'ju-jiao'): void
  (e: 'zhan-tie', shiJian: ClipboardEvent): void
  (e: 'tuo-fang', shiJian: DragEvent): void
  (e: 'shan-chu', kuaiId: string): void
  (e: 'yi-dong', congId: string, daoXiaBiao: number): void
  (e: 'nei-rong-bian-hua', duoHang: boolean): void
  (e: 'gao-bian', gao: number): void
}>()

const bianJiQiRef = ref<HTMLDivElement | null>(null)
const zuHeiZhong = ref(false)
let 尺寸观察: ResizeObserver | null = null
let 布局观察: ResizeObserver | null = null
let 重排帧: number | null = null
let 可用高 = 0
let 上次其它行高 = 0
let 上次视口底 = 0
let 上次高度 = 0
let 上次目标高 = 0
let yiXuanRanQianMing = ''
let yiXuanRanKuaiIds: string[] = []
let tuoZhanKuaiId = ''
let chengXuJuJiaoZhong = false

const buYouNeiRong = computed(
  () => props.kuaiLieBiao.length === 0 && props.wenBen === '',
)

function keWenBen(jieDian: Node | null | undefined): boolean {
  return !!jieDian && jieDian.nodeType === Node.TEXT_NODE
}

function shuXing(jieDian: Node | null, ming: string): string {
  if (!jieDian || jieDian.nodeType !== Node.ELEMENT_NODE) return ''
  return (jieDian as HTMLElement).getAttribute?.(ming) ?? ''
}

function shiKuaiYuanSu(jieDian: Node): boolean {
  const ming = jieDian.nodeName
  return ming === 'DIV' || ming === 'P' || ming === 'LI' || ming === 'BLOCKQUOTE'
}

function shiTuKuaiYuanSu(jieDian: Node | null): boolean {
  if (!jieDian || jieDian.nodeType !== Node.ELEMENT_NODE) return false
  const ele = jieDian as HTMLElement
  return !!ele.classList && ele.classList.contains('dai-fa-kuai--tu') && shuXing(ele, 'data-kuai-id') !== ''
}

function shiBiaoQingYuanSu(jieDian: Node | null): boolean {
  if (!jieDian || jieDian.nodeType !== Node.ELEMENT_NODE) return false
  const ele = jieDian as HTMLElement
  return !!ele.classList && ele.classList.contains('dai-fa-biaoqing')
}

function biaoQingWenBenChangDu(jieDian: Node): number {
  return biaoQingWenBen(jieDian).length
}

function biaoQingWenBen(jieDian: Node): string {
  const tu = (jieDian as HTMLElement).querySelector('img')
  return tu?.getAttribute('alt') ?? ''
}

function kuaiWenBenChangDu(fu: Node): number {
  let chang = 0
  for (const zi of Array.from(fu.childNodes)) {
    if (keWenBen(zi)) chang += quKongHangShou(zi.textContent ?? '').length
    else if (zi.nodeName === 'BR') chang += 1
    else if (shiBiaoQingYuanSu(zi)) chang += biaoQingWenBenChangDu(zi)
    else if (zi.nodeType === Node.ELEMENT_NODE && !shiTuKuaiYuanSu(zi)) chang += kuaiWenBenChangDu(zi)
  }
  return chang
}

function xuLieHua(): { duan: BianJiQiDuan[]; guangBiao: DaiFaGuangBiao } {
  const cao = bianJiQiRef.value
  const duan: BianJiQiDuan[] = []
  if (!cao) return { duan, guangBiao: { kuaiId: '', pianYi: 0 } }
  const xuanQu = typeof window !== 'undefined' && typeof window.getSelection === 'function'
    ? window.getSelection()
    : null
  const guangJieDian = xuanQu && xuanQu.rangeCount > 0 ? xuanQu.anchorNode : null
  const guangZaiJia = xuanQu && xuanQu.rangeCount > 0 ? xuanQu.anchorOffset : 0
  let wen = ''
  let guiShu = ''
  let yiDingWei = false
  let guang: DaiFaGuangBiao = { kuaiId: '', pianYi: 0 }

  const jiangDuan = (): void => {
    if (guiShu !== '' || wen !== '') duan[duan.length] = { leiXing: 'wenzi', kuaiId: guiShu, neiRong: wen }
    wen = ''
    guiShu = ''
  }
  const jiLuGuangBiao = (pianYi: number): void => {
    if (yiDingWei) return
    yiDingWei = true
    guang = { kuaiId: guiShu, pianYi }
  }
  const jiLuGuangBiaoZai = (kuaiId: string, pianYi: number): void => {
    if (yiDingWei) return
    yiDingWei = true
    guang = { kuaiId, pianYi }
  }
  const luoDingRongQi = (ziList: Node[], xiaBiao: number): void => {
    const qian = xiaBiao > 0 ? ziList[xiaBiao - 1] : null
    const hou = xiaBiao < ziList.length ? ziList[xiaBiao] : null
    if (qian && shiBiaoQingYuanSu(qian)) {
      jiLuGuangBiao(wen.length)
      return
    }
    if (hou && shiBiaoQingYuanSu(hou)) {
      jiLuGuangBiao(wen.length)
      return
    }
    if (qian && (keWenBen(qian) || qian.nodeName === 'BR')) {
      jiLuGuangBiao(wen.length)
      return
    }
    if (qian && qian.nodeType === Node.ELEMENT_NODE && !shiTuKuaiYuanSu(qian)) {
      const id = shuXing(qian, 'data-kuai-id')
      if (id !== '') {
        jiLuGuangBiaoZai(id, kuaiWenBenChangDu(qian))
        return
      }
    }
    if (hou && hou.nodeType === Node.ELEMENT_NODE && !shiTuKuaiYuanSu(hou)) {
      const id = shuXing(hou, 'data-kuai-id')
      if (id !== '') {
        jiLuGuangBiaoZai(id, 0)
        return
      }
    }
    if (hou && keWenBen(hou)) {
      jiLuGuangBiao(wen.length)
      return
    }
    if (qian && shiTuKuaiYuanSu(qian)) {
      jiLuGuangBiaoZai(shuXing(qian, 'data-kuai-id'), 1)
      return
    }
    if (hou && shiTuKuaiYuanSu(hou)) {
      jiLuGuangBiaoZai(shuXing(hou, 'data-kuai-id'), 0)
      return
    }
    jiLuGuangBiao(wen.length)
  }
  const bianLi = (fu: Node): void => {
    const ziList = Array.from(fu.childNodes)
    ziList.forEach((zi, xiaBiao) => {
      if (!yiDingWei && fu === guangJieDian && xiaBiao === guangZaiJia) luoDingRongQi(ziList, xiaBiao)
      if (keWenBen(zi)) {
        const yuan = zi.textContent ?? ''
        if (!yiDingWei && zi === guangJieDian) jiLuGuangBiao(wen.length + yingSheChuDuanPianYi(yuan, guangZaiJia))
        wen += quKongHangShou(yuan)
        return
      }
      if (zi.nodeName === 'BR') {
        if (!shiXuanGuaMoWeiHuanXing(cao, zi)) wen += '\n'
        return
      }
      if (zi.nodeType !== Node.ELEMENT_NODE) return
      if (shiTuKuaiYuanSu(zi)) {
        jiangDuan()
        duan[duan.length] = { leiXing: 'tupian', kuaiId: shuXing(zi, 'data-kuai-id') }
        return
      }
      if (shiBiaoQingYuanSu(zi)) {
        wen += biaoQingWenBen(zi)
        return
      }
      const xinGuiShu = shuXing(zi, 'data-kuai-id')
      if (xinGuiShu !== '' && xinGuiShu !== guiShu) jiangDuan()
      if (shiKuaiYuanSu(zi) && wen !== '') wen += '\n'
      if (xinGuiShu !== '') guiShu = xinGuiShu
      bianLi(zi)
      if (xinGuiShu !== '' && xinGuiShu === guiShu) jiangDuan()
    })
    if (!yiDingWei && fu === guangJieDian && guangZaiJia === ziList.length) luoDingRongQi(ziList, ziList.length)
  }
  bianLi(cao)
  jiangDuan()
  if (!yiDingWei) guang = { kuaiId: guiShu, pianYi: wen.length }
  return { duan, guangBiao: guang }
}

function duanWenBen(duan: BianJiQiDuan[]): string {
  let wen = ''
  for (const xiang of duan) {
    if (xiang.leiXing === 'wenzi') wen += xiang.neiRong ?? ''
  }
  return wen
}

function qianMing(weiBenCiBianJiWenBen?: string): string {
  if (props.kuaiLieBiao.length === 0) return `w:${weiBenCiBianJiWenBen ?? props.wenBen}`
  return props.kuaiLieBiao
    .map((kuai) => {
      if (kuai.lei_xing === XiaoXiKuaiLeiXingZhi.tuPian) {
        return `i:${kuai.id}:${kuai.yu_lan_url ?? kuai.mei_ti_id ?? ''}:${shiBiaoQingBaoKuai(kuai) ? 1 : 0}`
      }
      return `t:${kuai.id}:${kuai.nei_rong}`
    })
    .join('|')
}

function zaoBiaoQingYuanSu(mingCheng: string, yuanWen?: string): HTMLElement | null {
  const diZhi = weiXinXiaoBiaoQingURL(mingCheng)
  if (!diZhi) return null
  const wai = document.createElement('span')
  wai.className = 'dai-fa-biaoqing'
  wai.setAttribute('contenteditable', 'false')
  const tu = document.createElement('img')
  tu.className = 'dai-fa-biaoqing-tu'
  tu.setAttribute('src', diZhi)
  tu.setAttribute('alt', yuanWen ?? `[${mingCheng}]`)
  tu.setAttribute('draggable', 'false')
  wai.appendChild(tu)
  return wai
}

const JieDianShuXingMing = [
  'data-kuai-id',
  'contenteditable',
  'draggable',
  'src',
  'alt',
  'aria-label',
  'type',
] as const

function tongBuJieDianShuXing(cong: Node, dao: Node): void {
  if (cong.nodeType !== Node.ELEMENT_NODE || dao.nodeType !== Node.ELEMENT_NODE) return
  const congYuanSu = cong as HTMLElement
  const daoYuanSu = dao as HTMLElement
  if (congYuanSu.className !== daoYuanSu.className) congYuanSu.className = daoYuanSu.className
  for (const ming of JieDianShuXingMing) {
    const congZhi = congYuanSu.getAttribute(ming)
    const daoZhi = daoYuanSu.getAttribute(ming)
    if (congZhi !== daoZhi) {
      if (daoZhi === null) congYuanSu.removeAttribute(ming)
      else congYuanSu.setAttribute(ming, daoZhi)
    }
  }
  if (daoYuanSu.nodeName === 'IMG') {
    const congTu = congYuanSu as HTMLImageElement
    const daoTu = daoYuanSu as HTMLImageElement
    if (congTu.src !== daoTu.src) congTu.src = daoTu.src
    if (congTu.alt !== daoTu.alt) congTu.alt = daoTu.alt
  }
}

function jieDianXiangTong(cong: Node, dao: Node): boolean {
  if (cong.nodeType !== dao.nodeType || cong.nodeName !== dao.nodeName) return false
  if (keWenBen(cong)) return (cong.textContent ?? '') === (dao.textContent ?? '')
  if (cong.nodeName === 'BR') return true
  if (cong.nodeType !== Node.ELEMENT_NODE) return false
  const congYuanSu = cong as HTMLElement
  const daoYuanSu = dao as HTMLElement
  if (congYuanSu.className !== daoYuanSu.className) return false
  if (JieDianShuXingMing.some((ming) => congYuanSu.getAttribute(ming) !== daoYuanSu.getAttribute(ming))) return false
  const congZi = Array.from(cong.childNodes)
  const daoZi = Array.from(dao.childNodes)
  if (congZi.length !== daoZi.length) return false
  return congZi.every((zi, xiaBiao) => jieDianXiangTong(zi, daoZi[xiaBiao]))
}

function muBiaoJieDianLista(muBiao: HTMLElement): Node[] {
  if (muBiao.childNodes.length === 0) return []
  const ziList = Array.from(muBiao.childNodes)
  const moWei = ziList[ziList.length - 1]
  if (keWenBen(moWei) && (moWei.textContent ?? '') === ShuRuKongHangShou) return ziList.slice(0, -1)
  return ziList
}

function baoLiuYuanShengCheXiao(cao: HTMLElement, muBiao: HTMLElement): void {
  const xianYou: Node[] = Array.from(cao.childNodes)
  const muBiaoZi = muBiaoJieDianLista(muBiao)
  const congWei = new Map<Node, number>()
  xianYou.forEach((jieDian, xiaBiao) => congWei.set(jieDian, xiaBiao))
  for (const zi of muBiaoZi) {
    const wei = congWei.get(zi)
    if (wei === undefined) continue
    const dangQian = xianYou[wei]
    if (dangQian === zi) continue
    if (jieDianXiangTong(dangQian, zi)) {
      tongBuJieDianShuXing(dangQian, zi)
      continue
    }
    const fu = dangQian.parentNode
    if (!fu) continue
    fu.replaceChild(zi, dangQian)
    xianYou[wei] = zi
    congWei.delete(dangQian)
    congWei.set(zi, wei)
  }
  xianYou.forEach((jieDian, xiaBiao) => {
    if (congWei.get(jieDian) === xiaBiao && muBiaoZi.includes(jieDian)) return
    if (jieDian.parentNode !== cao) return
    cao.removeChild(jieDian)
  })
  let caoZi = Array.from(cao.childNodes)
  muBiaoZi.forEach((zi, xiaBiao) => {
    if (caoZi[xiaBiao] === zi) return
    if (zi.parentNode && zi.parentNode !== cao) zi.parentNode.removeChild(zi)
    cao.insertBefore(zi, caoZi[xiaBiao] ?? null)
    caoZi = Array.from(cao.childNodes)
  })
  const moWei = muBiao.childNodes[muBiao.childNodes.length - 1]
  if (keWenBen(moWei) && (moWei.textContent ?? '') === ShuRuKongHangShou && moWei.parentNode !== cao) {
    cao.appendChild(moWei)
  }
}

function xieRuWenDuan(rongQi: HTMLElement, wenBen: string): void {
  for (const pian of qieFenWenBenWeiXinBiaoQing(wenBen)) {
    if (pian.leiXing === 'wenZi') {
      rongQi.appendChild(document.createTextNode(pian.neiRong))
      continue
    }
    const tu = zaoBiaoQingYuanSu(pian.neiRong, `[${pian.neiRong}]`)
    if (tu) rongQi.appendChild(tu)
    else rongQi.appendChild(document.createTextNode(`[${pian.neiRong}]`))
  }
}

function guiYiBiaoQingKongBai(wenBen: string): string {
  return wenBen.replace(/\[\s*([^\[\]]{1,12}?)\s*\]/g, (zhengTi, ming) => {
    return chaZhaoWeiXinXiaoBiaoQing(ming) !== null ? `[${ming}]` : zhengTi
  })
}

function xieRuWenBen(rongQi: HTMLElement, wenBen: string): void {
  guiYiBiaoQingKongBai(wenBen).split('\n').forEach((yiDuan, xiaBiao) => {
    if (xiaBiao > 0) rongQi.appendChild(document.createElement('br'))
    if (yiDuan !== '') xieRuWenDuan(rongQi, yiDuan)
  })
  if (wenBen === '' || wenBen.endsWith('\n')) {
    rongQi.appendChild(document.createTextNode(ShuRuKongHangShou))
  }
}

function zaoWenZiKuai(kuai: DaiFaKuai): HTMLElement {
  const xiang = document.createElement('span')
  xiang.className = 'dai-fa-kuai dai-fa-kuai--wen'
  xiang.setAttribute('data-kuai-id', kuai.id)
  xieRuWenBen(xiang, kuai.nei_rong)
  return xiang
}

function zaoTuPianKuai(kuai: DaiFaKuai): HTMLElement {
  const xiang = document.createElement('span')
  xiang.className = 'dai-fa-kuai dai-fa-kuai--tu'
  xiang.setAttribute('data-kuai-id', kuai.id)
  xiang.setAttribute('contenteditable', 'false')
  xiang.setAttribute('draggable', 'true')
  const tu = document.createElement('img')
  tu.className = shiBiaoQingBaoKuai(kuai)
    ? 'dai-fa-kuai-tu dai-fa-kuai-tu--biaoqingbao'
    : 'dai-fa-kuai-tu'
  if (kuai.yu_lan_url) tu.setAttribute('src', kuai.yu_lan_url)
  tu.setAttribute('alt', huoQuFanYi('duoMeiTi', 'tuPianYuLan'))
  tu.setAttribute('draggable', 'false')
  const shanChu = document.createElement('button')
  shanChu.className = 'dai-fa-kuai-shanchu'
  shanChu.setAttribute('type', 'button')
  shanChu.setAttribute('aria-label', huoQuFanYi('duoMeiTi', 'kuaiShanChu'))
  shanChu.textContent = '×'
  xiang.appendChild(tu)
  xiang.appendChild(shanChu)
  return xiang
}

function zhaoKuaiYuanShu(fu: Node, kuaiId: string): HTMLElement | null {
  if (kuaiId === '') return null
  for (const zi of Array.from(fu.childNodes)) {
    if (zi.nodeType !== Node.ELEMENT_NODE) continue
    if (shiTuKuaiYuanSu(zi)) continue
    if (shuXing(zi, 'data-kuai-id') === kuaiId) return zi as HTMLElement
    const xia = zhaoKuaiYuanShu(zi, kuaiId)
    if (xia) return xia
  }
  return null
}

function dingWeiPianYi(fanWei: Node, pianYi: number): { jieDian: Node; pianYi: number } | null {
  if (pianYi < 0) return null
  if (keWenBen(fanWei)) {
    const yuan = fanWei.textContent ?? ''
    const chang = quKongHangShou(yuan).length
    return pianYi <= chang ? { jieDian: fanWei, pianYi: yingSheHuiDuanPianYi(yuan, pianYi) } : null
  }
  let shengYu = pianYi
  const ziList = Array.from(fanWei.childNodes)
  for (const zi of ziList) {
    if (keWenBen(zi)) {
      const yuan = zi.textContent ?? ''
      const chang = quKongHangShou(yuan).length
      if (shengYu <= chang) return { jieDian: zi, pianYi: yingSheHuiDuanPianYi(yuan, shengYu) }
      shengYu -= chang
      continue
    }
    if (zi.nodeName === 'BR') {
      if (shengYu === 0) return { jieDian: fanWei, pianYi: ziList.indexOf(zi) }
      shengYu -= 1
      continue
    }
    if (zi.nodeType !== Node.ELEMENT_NODE) continue
    if (shiBiaoQingYuanSu(zi)) {
      const chang = biaoQingWenBenChangDu(zi)
      if (shengYu === 0) return { jieDian: fanWei, pianYi: ziList.indexOf(zi) }
      if (shengYu < chang) return { jieDian: fanWei, pianYi: ziList.indexOf(zi) + 1 }
      shengYu -= chang
      continue
    }
    const nei = dingWeiPianYi(zi, shengYu)
    if (nei) return nei
    shengYu -= Math.max(1, quKongHangShou(zi.textContent ?? '').length)
  }
  if (shengYu === 0) return { jieDian: fanWei, pianYi: ziList.length }
  const moWei = ziList[ziList.length - 1]
  if (keWenBen(moWei)) return { jieDian: moWei, pianYi: (moWei.textContent ?? '').length }
  if (ziList.length === 0) return { jieDian: fanWei, pianYi: 0 }
  return null
}

function huoQuXuanQu(): Selection | null {
  if (typeof window === 'undefined' || typeof window.getSelection !== 'function') return null
  if (typeof document.createRange !== 'function') return null
  return window.getSelection()
}

function fuYuanGuangBiao(weiZhi: DaiFaGuangBiao | null): void {
  const cao = bianJiQiRef.value
  const xuanQu = huoQuXuanQu()
  if (!cao || !xuanQu) return
  const miaoShu = weiZhi
    ? dingWeiPianYi(weiZhi.kuaiId === '' ? cao : (zhaoKuaiYuanShu(cao, weiZhi.kuaiId) ?? cao), weiZhi.pianYi)
    : null
  const fanWei = document.createRange()
  if (miaoShu) {
    fanWei.setStart(miaoShu.jieDian, miaoShu.pianYi)
    fanWei.collapse(true)
  } else {
    fanWei.selectNodeContents(cao)
    fanWei.collapse(false)
  }
  xuanQu.removeAllRanges()
  xuanQu.addRange(fanWei)
}

function keYongGuangBiao(cao: Node, xianCha: DaiFaGuangBiao): DaiFaGuangBiao {
  const caiJi = props.guangBiao
  if (!caiJi) return xianCha
  if (caiJi.kuaiId === '') return props.kuaiLieBiao.length === 0 ? caiJi : xianCha
  return zhaoKuaiYuanShu(cao, caiJi.kuaiId) ? caiJi : xianCha
}

function xuanRan(): void {
  const cao = bianJiQiRef.value
  if (!cao) return
  const xianCha = xuLieHua().guangBiao
  const yuJieGuan = keYiJieGuanXuanQu(cao, huoQuXuanQu())
  const muBiao = document.createElement('div')
  if (props.kuaiLieBiao.length === 0) {
    xieRuWenBen(muBiao, props.wenBen)
  } else {
    props.kuaiLieBiao.forEach((kuai) => {
      muBiao.appendChild(kuai.lei_xing === XiaoXiKuaiLeiXingZhi.tuPian ? zaoTuPianKuai(kuai) : zaoWenZiKuai(kuai))
    })
  }
  baoLiuYuanShengCheXiao(cao, muBiao)
  yiXuanRanQianMing = qianMing()
  yiXuanRanKuaiIds = props.kuaiLieBiao.map((kuai) => kuai.id)
  if (yuJieGuan) fuYuanGuangBiao(keYongGuangBiao(cao, xianCha))
}

function jieGouXiangDeng(duan: BianJiQiDuan[]): boolean {
  if (props.kuaiLieBiao.length === 0) return !duan.some((xiang) => xiang.leiXing === 'tupian')
  if (duan.length !== props.kuaiLieBiao.length) return false
  return duan.every((xiang, xiaBiao) => xiang.kuaiId === props.kuaiLieBiao[xiaBiao].id)
}

const 收起可见行数 = 1

function shiFouDuoHang(): boolean {
  const cao = bianJiQiRef.value
  if (!cao) return false
  const fengGe = getComputedStyle(cao)
  const hangGao = parseFloat(fengGe.lineHeight)
  const danHangGao = Number.isFinite(hangGao) && hangGao > 0
    ? hangGao
    : parseFloat(fengGe.fontSize) * 1.4
  const shangNei = parseFloat(fengGe.paddingTop) || 0
  const xiaNei = parseFloat(fengGe.paddingBottom) || 0
  const neiRongGao = cao.scrollHeight - shangNei - xiaNei
  return neiRongGao > danHangGao * 收起可见行数 + 1
}

let duoHangZhen: number | null = null

function 光标矩形(cao: HTMLElement): DOMRect | null {
  const xuanQu = huoQuXuanQu()
  if (!xuanQu || xuanQu.rangeCount === 0) return null
  const yuanshi = xuanQu.getRangeAt(0)
  if (!cao.contains(yuanshi.startContainer)) return null
  const fanWei = yuanshi.cloneRange()
  if (typeof fanWei.getBoundingClientRect !== 'function') return null
  const ju = fanWei.getBoundingClientRect()
  if (!(ju.height > 0) && !(ju.width > 0)) return null
  return ju
}

function 跟随光标(): void {
  const cao = bianJiQiRef.value
  if (!cao) return
  const ju = 光标矩形(cao)
  if (!ju) {
    cao.scrollTop = cao.scrollHeight
    return
  }
  const fengGe = getComputedStyle(cao)
  const kuang = cao.getBoundingClientRect()
  const 可见上 = kuang.top + (parseFloat(fengGe.paddingTop) || 0)
  const 可见下 = kuang.bottom - (parseFloat(fengGe.paddingBottom) || 0)
  if (ju.bottom > 可见下) cao.scrollTop += ju.bottom - 可见下
  else if (ju.top < 可见上) cao.scrollTop -= 可见上 - ju.top
}

function 平滑跟随内容(): void {
  if (!props.zhanKai) return
  播放高度过渡()
}

function shangBaoDuoHang(): void {
  if (duoHangZhen !== null) return
  duoHangZhen = requestAnimationFrame(() => {
    duoHangZhen = null
    const yiChu = shiFouDuoHang()
    if (props.zhanKai) 平滑跟随内容()
    else if (yiChu) 跟随光标()
    emit('nei-rong-bian-hua', yiChu)
  })
}

function chuLiBianJi(): void {
  if (zuHeiZhong.value) return
  if (!bianJiQiRef.value) return
  const { duan, guangBiao: caiJi } = xuLieHua()
  emit('geng-xin-guang-biao', caiJi)
  emit('bian-ji', duan, yiXuanRanKuaiIds)
  yiXuanRanQianMing = qianMing(duanWenBen(duan))
  if (!jieGouXiangDeng(duan)) xuanRan()
  else yiXuanRanKuaiIds = props.kuaiLieBiao.map((kuai) => kuai.id)
  shangBaoDuoHang()
}

function 清理内联高(): void {
  const cao = bianJiQiRef.value
  if (!cao) return
  if (cao.style.height !== '') cao.style.height = ''
  if (cao.style.maxHeight !== '') cao.style.maxHeight = ''
}

function 折叠高(cao: HTMLElement): number {
  const 值 = parseFloat(getComputedStyle(cao).minHeight)
  return Number.isFinite(值) && 值 > 0 ? 值 : 0
}

function 行高值(cao: HTMLElement): number {
  const 式 = getComputedStyle(cao)
  const 声明 = parseFloat(式.lineHeight)
  if (Number.isFinite(声明) && 声明 > 0) return 声明
  const 字号 = parseFloat(式.fontSize)
  return Number.isFinite(字号) && 字号 > 0 ? 字号 * 1.4 : 0
}

function 量内容高(cao: HTMLElement): number {
  const 行高 = 行高值(cao)
  if (!(行高 > 0) || typeof document.createRange !== 'function') return cao.scrollHeight
  const 范围 = document.createRange()
  if (typeof 范围.getBoundingClientRect !== 'function') return cao.scrollHeight
  范围.selectNodeContents(cao)
  const 矩 = 范围.getBoundingClientRect()
  if (!(矩.height > 0)) return cao.scrollHeight
  const 式 = getComputedStyle(cao)
  const 内边 = (parseFloat(式.paddingTop) || 0) + (parseFloat(式.paddingBottom) || 0)
  const 行数 = Math.max(1, Math.ceil(矩.height / 行高 - 0.001))
  return Math.ceil(行数 * 行高 + 内边)
}

function 可视底(): number {
  const 视口 = window.visualViewport
  if (视口 && 视口.height > 0) return 视口.offsetTop + 视口.height
  return window.innerHeight
}

function 测量可用高(cao: HTMLElement): number {
  const 栏 = cao.closest('footer')
  if (!栏) return 0
  const 滚动区 = 栏.parentElement?.querySelector('.xiaoxi-quyu')
  const 最小 = 折叠高(cao)
  const 原高 = cao.style.height
  const 原上限 = cao.style.maxHeight
  const 原过渡 = cao.style.transitionProperty
  cao.style.transitionProperty = 'none'
  cao.style.height = `${最小}px`
  cao.style.maxHeight = `${最小}px`
  const 框 = cao.getBoundingClientRect()
  const 上界 = 滚动区 ? 滚动区.getBoundingClientRect().top : 框.top
  const 下方 = 栏.getBoundingClientRect().bottom - 框.bottom
  cao.style.height = 原高
  cao.style.maxHeight = 原上限
  cao.style.transitionProperty = 原过渡
  const 可用 = 可视底() - 上界 - (下方 > 0 ? 下方 : 0)
  return 可用 > 最小 + 1 ? Math.floor(可用) : 0
}

function 布局未变(cao: HTMLElement): boolean {
  const 栏 = cao.closest('footer')
  if (!栏 || 可用高 <= 0) return false
  const 其它 = 栏.getBoundingClientRect().height - cao.getBoundingClientRect().height
  return Math.abs(其它 - 上次其它行高) <= 1 && 可视底() === 上次视口底
}

function 应用展开上限(重排 = false): void {
  const cao = bianJiQiRef.value
  if (!cao) return
  if (重排 && (高度过渡进行中(cao) || 布局未变(cao))) return
  const 栏 = cao.closest('footer')
  const 新值 = props.zhanKai ? 测量可用高(cao) : 0
  上次其它行高 = 栏 ? 栏.getBoundingClientRect().height - cao.getBoundingClientRect().height : 0
  上次视口底 = 可视底()
  const 变了 = Math.abs(新值 - 可用高) > 1
  可用高 = 新值
  if (可用高 > 0) cao.style.setProperty('--shuru-zhan-kai-dangqian', `${可用高}px`)
  else cao.style.removeProperty('--shuru-zhan-kai-dangqian')
  if (重排 && 变了 && props.zhanKai) 播放高度过渡()
}

function 样式高上限(cao: HTMLElement): number {
  const 内联 = cao.style.maxHeight
  if (内联 === '') return parseFloat(getComputedStyle(cao).maxHeight)
  cao.style.maxHeight = ''
  const 值 = parseFloat(getComputedStyle(cao).maxHeight)
  cao.style.maxHeight = 内联
  return 值
}

function 目标高(cao: HTMLElement): number {
  const 最小 = 折叠高(cao)
  const 上限 = [Math.max(量内容高(cao), 最小)]
  if (可用高 > 0) 上限.push(可用高)
  else {
    const 样式值 = 样式高上限(cao)
    if (Number.isFinite(样式值) && 样式值 > 0) 上限.push(样式值)
  }
  return Math.min(...上限)
}

function 播放高度过渡(起始高 = 0): void {
  const cao = bianJiQiRef.value
  if (!cao) return
  const 当前 = 起始高 > 0 ? 起始高 : cao.getBoundingClientRect().height
  if (!(当前 > 0)) return
  const 终高 = 目标高(cao)
  上次目标高 = 终高
  if (Math.abs(终高 - 当前) < 0.5) {
    if (!props.zhanKai) 清理内联高()
    return
  }
  const 时长 = parseFloat(getComputedStyle(cao).transitionDuration)
  cao.style.transitionProperty = 'none'
  cao.style.maxHeight = 'none'
  cao.style.height = `${当前}px`
  void cao.offsetHeight
  cao.style.transitionProperty = ''
  cao.style.height = `${终高}px`
  if (!(时长 > 0)) 清理内联高()
}

function 高度过渡进行中(cao: HTMLElement): boolean {
  const 动画 = cao.getAnimations?.() ?? []
  return 动画.some(
    (xiang) => (xiang as CSSTransition).transitionProperty === 'height' && xiang.playState === 'running',
  )
}

function 处理高度过渡取消(): void {
  const cao = bianJiQiRef.value
  if (cao && 高度过渡进行中(cao)) return
  清理内联高()
}

function 处理高度过渡结束(shiJian: TransitionEvent): void {
  if (shiJian.target !== bianJiQiRef.value || shiJian.propertyName !== 'height') return
  const cao = bianJiQiRef.value
  if (!cao) return
  if (Math.abs(cao.getBoundingClientRect().height - 上次目标高) > 0.5) return
  清理内联高()
}

function 处理视口变化(): void {
  应用展开上限(true)
  const cao = bianJiQiRef.value
  if (!cao || document.activeElement !== cao) return
  requestAnimationFrame(跟随光标)
}

function 上报高度(): void {
  const cao = bianJiQiRef.value
  if (!cao) return
  const 高 = cao.getBoundingClientRect().height
  if (!(高 > 0)) {
    清理内联高()
    上次高度 = 0
    return
  }
  if (高 === 上次高度) return
  上次高度 = 高
  emit('gao-bian', 高)
}

function chuLiQianZhiShuRu(shiJian: Event): void {
  if (zuHeiZhong.value) return
  const leiXing = (shiJian as InputEvent).inputType
  if (typeof leiXing !== 'string' || !leiXing.startsWith('insert') || leiXing.includes('Composition')) return
  const yaoCha = (shiJian as InputEvent).data
  if (typeof yaoCha !== 'string' || yaoCha === '') return
  if (props.wenBen.length + yaoCha.length > props.zuiDaChangDu) shiJian.preventDefault()
}

function chuLiJianPan(shiJian: KeyboardEvent): void {
  if (shiJian.key?.toLowerCase() !== 'enter' || zuHeiZhong.value || shiJian.isComposing) return
  if (shiJian.shiftKey) {
    shiJian.preventDefault()
    const { guangBiao: caiJi } = xuLieHua()
    emit('cha-ru-wen-ben', '\n', caiJi)
    return
  }
  shiJian.preventDefault()
  emit('fa-song')
}

function chuLiZhanTie(shiJian: ClipboardEvent): void {
  const { guangBiao: caiJi } = xuLieHua()
  emit('geng-xin-guang-biao', caiJi)
  emit('zhan-tie', shiJian)
  if (shiJian.defaultPrevented) return
  const wenBen = shiJian.clipboardData?.getData('text/plain') ?? ''
  shiJian.preventDefault()
  if (wenBen === '') return
  emit('cha-ru-wen-ben', wenBen.replace(/\r\n/g, '\n'), caiJi)
}

function shiWenJianTuoFang(shiJian: DragEvent): boolean {
  const leiXing = shiJian.dataTransfer?.types
  if (!leiXing) return false
  for (let xiaBiao = 0; xiaBiao < leiXing.length; xiaBiao++) {
    if (leiXing[xiaBiao] === 'Files') return true
  }
  return false
}

function chuLiDuoLuo(shiJian: DragEvent): void {
  if (shiWenJianTuoFang(shiJian)) {
    emit('tuo-fang', shiJian)
    return
  }
  const cong = tuoZhanKuaiId
  tuoZhanKuaiId = ''
  if (!cong) return
  const luoDian = zuiJinKuaiId(shiJian.target as Node | null)
  if (!luoDian || luoDian === cong) return
  const muBiao = props.kuaiLieBiao.findIndex((kuai) => kuai.id === luoDian)
  if (muBiao !== -1) emit('yi-dong', cong, muBiao)
}

function chuLiTuoHangGuo(shiJian: DragEvent): void {
  if (tuoZhanKuaiId || shiWenJianTuoFang(shiJian)) shiJian.preventDefault()
}

function chuLiKuaiTuoZhan(shiJian: DragEvent): void {
  const yuanSu = zuiJinKuaiYuanSu(shiJian.target as Node | null)
  tuoZhanKuaiId = yuanSu && shiTuKuaiYuanSu(yuanSu) ? shuXing(yuanSu, 'data-kuai-id') : ''
}

function jieShuKuaiTuoZhan(): void {
  tuoZhanKuaiId = ''
}

function zuiJinKuaiYuanSu(jieDian: Node | null): HTMLElement | null {
  let dangQian: Node | null = jieDian
  while (keWenBen(dangQian)) dangQian = dangQian!.parentNode
  while (dangQian && dangQian !== bianJiQiRef.value) {
    if (shuXing(dangQian, 'data-kuai-id') !== '') return dangQian as HTMLElement
    dangQian = dangQian.parentNode
  }
  return null
}

function zuiJinKuaiId(jieDian: Node | null): string {
  const yuanSu = zuiJinKuaiYuanSu(jieDian)
  return yuanSu ? shuXing(yuanSu, 'data-kuai-id') : ''
}

function chuLiDianJi(shiJian: MouseEvent): void {
  const mubiao = shiJian.target as HTMLElement | null
  if (mubiao?.classList?.contains('dai-fa-kuai-shanchu')) {
    const kuaiId = zuiJinKuaiId(mubiao)
    shiJian.preventDefault()
    shiJian.stopPropagation()
    if (kuaiId) emit('shan-chu', kuaiId)
    return
  }
  shangBaoGuangBiao()
}

function chuLiJuJiao(): void {
  if (chengXuJuJiaoZhong) return
  emit('ju-jiao')
}

function shangBaoGuangBiao(): void {
  if (zuHeiZhong.value) return
  emit('geng-xin-guang-biao', xuLieHua().guangBiao)
}

function xuLieHuaXuanQu(fanWei: Range): string {
  const rongQi = document.createElement('div')
  rongQi.appendChild(fanWei.cloneContents())
  let wen = ''
  const zou = (fu: Node): void => {
    for (const zi of Array.from(fu.childNodes)) {
      if (keWenBen(zi)) {
        wen += zi.textContent ?? ''
        continue
      }
      if (zi.nodeName === 'BR') {
        wen += '\n'
        continue
      }
      if (zi.nodeType !== Node.ELEMENT_NODE) continue
      if (shiBiaoQingYuanSu(zi)) {
        wen += biaoQingWenBen(zi)
        continue
      }
      if (shiTuKuaiYuanSu(zi)) continue
      zou(zi)
    }
  }
  zou(rongQi)
  return wen
}

function chuLiFuZhi(shiJian: ClipboardEvent): void {
  const xuanQu = huoQuXuanQu()
  if (!xuanQu || xuanQu.rangeCount === 0 || xuanQu.isCollapsed) return
  const shuJu = shiJian.clipboardData
  if (!shuJu) return
  shiJian.preventDefault()
  shuJu.setData('text/plain', xuLieHuaXuanQu(xuanQu.getRangeAt(0)))
}

function huiYingWaiLaiGuangBiao(): void {
  const cao = bianJiQiRef.value
  if (!cao || zuHeiZhong.value) return
  if (props.jinZhiJuJiao) return
  const muBiao = props.guangBiao
  const xuanQu = huoQuXuanQu()
  if (keYiJieGuanXuanQu(cao, xuanQu)) {
    const xianZai = xuLieHua().guangBiao
    if (xianZai.kuaiId === muBiao.kuaiId && xianZai.pianYi === muBiao.pianYi) return
  }
  chengXuJuJiaoZhong = true
  try {
    if (document.activeElement !== cao) cao.focus({ preventScroll: true })
    fuYuanGuangBiao(muBiao)
  } finally {
    chengXuJuJiaoZhong = false
  }
}

function kaiShiZuHe(): void {
  zuHeiZhong.value = true
}

function juJiaoMoWei(): void {
  const cao = bianJiQiRef.value
  if (!cao) return
  if (qianMing() !== yiXuanRanQianMing) xuanRan()
  if (document.activeElement !== cao) cao.focus({ preventScroll: true })
  fuYuanGuangBiao(null)
}

function jieShuZuHe(): void {
  zuHeiZhong.value = false
  chuLiBianJi()
}

watch(
  () => qianMing(),
  (xin) => {
    if (zuHeiZhong.value) return
    if (xin === yiXuanRanQianMing) return
    xuanRan()
  },
  { flush: 'post' },
)

watch(
  () => [props.guangBiao.kuaiId, props.guangBiao.pianYi] as const,
  () => {
    huiYingWaiLaiGuangBiao()
  },
  { flush: 'post' },
)

let neiRongGuanCha: MutationObserver | null = null

watch(
  () => props.zhanKai,
  () => {
    const cao = bianJiQiRef.value
    if (!cao) return
    const 起始高 = cao.getBoundingClientRect().height
    应用展开上限()
    void nextTick(() => 播放高度过渡(起始高))
  },
)

onMounted(() => {
  xuanRan()
  应用展开上限()
  if (props.zhanKai) 播放高度过渡()
  const 滚动区 = bianJiQiRef.value?.closest('footer')?.parentElement?.querySelector('.xiaoxi-quyu')
  if (滚动区 && typeof ResizeObserver === 'function') {
    布局观察 = new ResizeObserver(() => {
      if (重排帧 !== null) return
      重排帧 = requestAnimationFrame(() => {
        重排帧 = null
        应用展开上限(true)
      })
    })
    布局观察.observe(滚动区)
  }
  if (bianJiQiRef.value && typeof MutationObserver === 'function') {
    neiRongGuanCha = new MutationObserver(shangBaoDuoHang)
    neiRongGuanCha.observe(bianJiQiRef.value, {
      childList: true,
      characterData: true,
      subtree: true,
    })
  }
  if (bianJiQiRef.value && typeof ResizeObserver === 'function') {
    尺寸观察 = new ResizeObserver(上报高度)
    尺寸观察.observe(bianJiQiRef.value)
    上报高度()
  }
  window.visualViewport?.addEventListener('resize', 处理视口变化)
  window.visualViewport?.addEventListener('scroll', 处理视口变化)
  window.addEventListener('resize', 处理视口变化)
  void nextTick(() => {
    if (qianMing() !== yiXuanRanQianMing) xuanRan()
    shangBaoDuoHang()
  })
})

onBeforeUnmount(() => {
  tuoZhanKuaiId = ''
  尺寸观察?.disconnect()
  尺寸观察 = null
  布局观察?.disconnect()
  布局观察 = null
  if (重排帧 !== null) {
    cancelAnimationFrame(重排帧)
    重排帧 = null
  }
  window.visualViewport?.removeEventListener('resize', 处理视口变化)
  window.visualViewport?.removeEventListener('scroll', 处理视口变化)
  window.removeEventListener('resize', 处理视口变化)
  清理内联高()
  if (duoHangZhen !== null) {
    cancelAnimationFrame(duoHangZhen)
    duoHangZhen = null
  }
  neiRongGuanCha?.disconnect()
  neiRongGuanCha = null
})

defineExpose({
  focus: () => bianJiQiRef.value?.focus?.(),
  juJiaoMoWei,
  huoQuYuansu: () => bianJiQiRef.value,
})
</script>

<style scoped>

.shuru-kuang-waike {
  flex: 1;
  min-width: 0;
  background: var(--beijing-kaopian);
  border-radius: var(--shuru-kuang-yuanjiao);
  display: flex;
  align-items: flex-end;
  border: var(--shuru-kuang-biankuang) solid var(--shuru-quyu-biankuang);
  min-height: var(--shuru-tiao-zong-gao);
  box-sizing: border-box;
}

.shuru-kuang {
  flex: 1 1 auto;
  min-width: 0;
  height: var(--shuru-changtai-gao-du);
  min-height: var(--shuru-changtai-gao-du);
  max-height: var(--shuru-changtai-gao-du);
  padding: var(--shuru-kuang-shang-xia-neidian) var(--shuru-kuang-zuo-you-neidian);
  border: none;
  background: transparent;
  font-size: var(--shuru-kuang-zihao);
  color: var(--wenben-zhuse);
  line-height: var(--shuru-kuang-hangao);
  border-radius: var(--shuru-kuang-yuanjiao);
  box-sizing: border-box;
  display: block;
  position: relative;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  overflow-y: auto;
  scrollbar-gutter: stable;
  resize: none;
  transition: height var(--shuru-gao-du-guodu) var(--quxian-tan-chu);
}

.shuru-kuang.wei-kong {
  color: transparent;
  -webkit-text-fill-color: transparent;
  caret-color: var(--wenben-zhuse);
}

.shuru-kuang.zu-he-zhong {
  color: var(--wenben-zhuse);
  -webkit-text-fill-color: var(--wenben-zhuse);
}
.shuru-kuang.zu-he-zhong::before {
  content: none;
}
.shuru-kuang::selection,
.shuru-kuang *::selection {
  background: color-mix(in srgb, var(--jujiao-huan-yanse) 32%, transparent);
  color: inherit;
}

.shuru-kuang.zhan-kai {
  height: auto;
  max-height: var(--shuru-zhan-kai-dangqian, var(--shuru-zhan-kai-gao-du));
}

.shuru-kuang.wei-kong::before {
  content: attr(data-zhan-wei);
  color: var(--shuru-zhanwei-se);
  -webkit-text-fill-color: var(--shuru-zhanwei-se);
  position: absolute;
  left: var(--shuru-kuang-zuo-you-neidian);
  top: var(--shuru-kuang-shang-xia-neidian);
  right: var(--shuru-kuang-zuo-you-neidian);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .shuru-kuang {
    transition: none;
  }
}

@media (max-width: 360px) {
  .shuru-kuang {
    padding-inline: var(--jiange-xiao);
  }

  .shuru-kuang.wei-kong::before {
    left: var(--jiange-xiao);
    right: var(--jiange-xiao);
  }
}
</style>

<style>

.dai-fa-kuai {
  position: relative;
}

.dai-fa-kuai--tu {
  display: inline-block;
  max-width: 100%;
  vertical-align: bottom;
  cursor: grab;
  margin: 0 var(--daifa-kuai-tu-jiange);
}

.dai-fa-kuai-tu {
  display: block;
  width: var(--daifa-kuai-tu-kuan);
  height: var(--daifa-kuai-tu-gao);
  object-fit: cover;
  border-radius: var(--daifa-kuai-tu-yuanjiao);
}


.dai-fa-kuai-tu--biaoqingbao {
  object-fit: contain;
}

.dai-fa-biaoqing {
  display: inline-block;
  width: var(--shuru-biaoqing-chicun);
  height: var(--shuru-biaoqing-chicun);
  vertical-align: text-bottom;
  line-height: 1;
  margin: 0 var(--jiange-1);
}

.dai-fa-biaoqing-tu {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}

.dai-fa-kuai-shanchu {
  position: absolute;
  top: 0;
  right: 0;
  padding: 0 var(--jiange-xiao);
  border: none;
  background: var(--beijing-kaopian);
  color: var(--wenben-ciuse);
  font-size: var(--ziti-xiao);
  line-height: var(--shuru-kuang-hangao);
  cursor: pointer;
}
</style>
