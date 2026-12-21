<template>
  <CuoWuBianJie @cuo-wu-bu-huo="chuLiCuoWuBuHuo">
    <div class="app-rongqi" :class="{ 'shi-jian-pan': shiLiaoTianLeiLuYou }">
      <DuanWangHengFu />
      <QuanJuCaiDan />
      <main class="app-zhuti">
        <router-view v-slot="{ Component }">
          <KeepAlive :include="['liaoTian']">
            <component :is="Component" v-if="Component" :key="route.path" />
          </KeepAlive>
        </router-view>
      </main>
      <YeMianGuoDuZaiRu />
    </div>
    <div
      class="cao-di-jiang-ji"
      :class="{
        'is-yin-cang': jiangJiYinCang,
        'is-zan-ting': !shiYongCaoDiBeiJing,
        'is-light': shiQianSe,
      }"
      aria-hidden="true"
    >
      <div class="jiang-ji-xing-kong" />
      <div class="jiang-ji-yue-liang" />
      <div class="jiang-ji-ji-guang jiang-ji-ji-guang--yi" />
      <div class="jiang-ji-ji-guang jiang-ji-ji-guang--er" />
      <svg
        class="jiang-ji-di-ping"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cao-di-jiang-ji-yuan-shan" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#3d2168" />
            <stop offset="1" stop-color="#160b26" />
          </linearGradient>
          <linearGradient id="cao-di-jiang-ji-jin-shan" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#2a1547" />
            <stop offset="1" stop-color="#0d0718" />
          </linearGradient>
        </defs>
        <path
          d="M0 118 C 180 58 330 148 520 102 C 720 54 900 132 1100 90 C 1250 60 1360 100 1440 82 L 1440 220 L 0 220 Z"
          fill="url(#cao-di-jiang-ji-yuan-shan)"
        />
        <path
          d="M0 162 C 220 122 400 192 640 152 C 880 112 1100 182 1440 142 L 1440 220 L 0 220 Z"
          fill="url(#cao-di-jiang-ji-jin-shan)"
        />
      </svg>
      <div class="jiang-ji-zao-dian" />
    </div>
    <iframe
      v-if="yingJiaZaiBeiJing"
      ref="grassIframe"
      :src="beiJingDiZhi"
      class="grass-bg-iframe"
      :class="{ 'is-active': shiYongCaoDiBeiJing && beiJingJiuXu, 'is-zan-ting': beiJingGuaQi }"
      :aria-hidden="!(shiYongCaoDiBeiJing && beiJingJiuXu)"
      :title="huoQuFanYi('caoDi', 'beiJingBiaoTi')"
      @load="beiJingYiJiaZai"
      @error="chuLiBeiJingJiaZaiShiBai"
    ></iframe>
    <div v-if="beiJingShiBai" class="cao-di-jia-zai-shi-bai" role="status">
      {{ huoQuFanYi('caoDi', 'jiaZaiShiBai') }}
    </div>
    <ShiShiRiZhi />
    <JieSuanCeng
      :jie-suan="聊天仓库.quanJuJieSuan"
      :bo-dong-hua="聊天仓库.jieSuanBoDongHua"
      @qu-fu-pan="quFuPan"
      @qu-zhan-ji="quZhanJi"
      @hui-shou-ye="huiShouYe"
    />
    <FanKuiTanChuang />
  </CuoWuBianJie>
</template>

<script setup lang="ts">
import { 前端日志 } from '@/utils/前端日志'
import { onMounted, onBeforeUnmount, computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QuanJuCaiDan from '@/components/全局菜单.vue'
import JieSuanCeng from '@/components/结算层.vue'
import CuoWuBianJie from '@/components/错误边界.vue'
import ShiShiRiZhi from '@/components/实时日志.vue'
import DuanWangHengFu from '@/components/断网横幅.vue'
import YeMianGuoDuZaiRu from '@/components/页面过渡载入.vue'
import FanKuiTanChuang from '@/components/意见反馈/反馈弹窗.vue'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用聊天仓库 } from '@/stores/聊天'
import { chuFaCuoWuShangBao } from '@/utils/错误上报'
import { gouJianCaoDiDiZhi, shiFouCaoDiDiaoShi } from '@/utils/CaoDiBeiJing'
import { caoDiPeiZhi } from '@/config/站点配置'
import { guoDuZhuangTai } from '@/router/预取'
import { 读取键盘高, use键盘高度 } from '@/composables/use键盘高度'
import { huoQuFanYi } from '@/config/翻译表'
import { 解析性别 } from '@/utils/性别'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import { 使用主题仓库, 浅色值 } from '@/stores/主题'
import { use禁止自动填充 } from '@/composables/use禁止自动填充'

const route = useRoute()
const router = useRouter()
const 用户仓库 = 使用用户仓库()
const 聊天仓库 = 使用聊天仓库()
const 设置仓库 = 使用用户设置仓库()
const 主题仓库 = 使用主题仓库()
const shiQianSe = computed(() => 主题仓库.dangQianZhuti === 浅色值)

watch(
  () => 用户仓库.令牌,
  (lingPai) => {
    if (lingPai) {
      聊天仓库.lianJieQuanJuSocket()
      return
    }
    聊天仓库.duanKaiSocket()
    聊天仓库.guanBiJieSuanCeng()
  },
)

function quFuPan(): void {
  聊天仓库.biaoJiJieSuanYiQueRen()
  const 结算 = 聊天仓库.quanJuJieSuan
  if (!结算) return
  const 目标 = 结算.dang_an_id
    ? `/chat/${结算.角色ID}?fuPan=1&dangAnId=${encodeURIComponent(结算.dang_an_id)}`
    : '/guo-wang-zhan-ji'
  聊天仓库.guanBiJieSuanCeng()
  void router.push(目标)
}

function quZhanJi(): void {
  聊天仓库.biaoJiJieSuanYiQueRen()
  聊天仓库.guanBiJieSuanCeng()
  void router.push('/guo-wang-zhan-ji')
}

function huiShouYe(): void {
  聊天仓库.biaoJiJieSuanYiQueRen()
  聊天仓库.guanBiJieSuanCeng()
  聊天仓库.qingKongZhuangTai()
  void router.push('/')
}

use禁止自动填充()

watch(
  () => 用户仓库.dangQianYongHu?.mo_ren_xing_bie,
  (值) => {
    document.documentElement.dataset.xingBie = 解析性别(值) === 'nv' ? 'nv' : 'nan'
  },
  { immediate: true },
)
const liaoTianLeiLuYou = new Set(['liaoTian', 'haoYouLiaoTian'])
const shiLiaoTianLeiLuYou = computed(
  () => route.name !== undefined && liaoTianLeiLuYou.has(route.name as string),
)
const shiYongCaoDiBeiJing = computed(
  () => route.name !== undefined && !liaoTianLeiLuYou.has(route.name as string),
)

const beiJingDiZhi = gouJianCaoDiDiZhi()

const beiJingGuaQi = ref(false)
watch(
  () => route.name,
  (luYouMingCheng) => {
    beiJingGuaQi.value = liaoTianLeiLuYou.has(luYouMingCheng as string)
  },
  { immediate: true },
)

const yingJiaZaiBeiJing = ref(false)
const beiJingChongShiCiShu = ref(0)
const beiJingJiuXu = ref(false)
const beiJingShiBai = ref(false)
const jiangJiYinCang = computed(() => !shiYongCaoDiBeiJing.value || beiJingJiuXu.value)
let beiJingDengDaiDingShiQi: ReturnType<typeof setTimeout> | null = null
let beiJingChongShiDengDaiDingShiQi: ReturnType<typeof setTimeout> | null = null
let beiJingChangJingYiJiuXu = false
let boFangYiFa = false
let yiShangBaoBeiJingShiBai = false

function qingLiBeiJingChongShiDengDai(): void {
  if (beiJingChongShiDengDaiDingShiQi === null) return
  clearTimeout(beiJingChongShiDengDaiDingShiQi)
  beiJingChongShiDengDaiDingShiQi = null
}

function qingLiBeiJingDengDai(): void {
  if (beiJingDengDaiDingShiQi === null) return
  clearTimeout(beiJingDengDaiDingShiQi)
  beiJingDengDaiDingShiQi = null
}

function kaiShiBeiJingDengDai(): void {
  qingLiBeiJingDengDai()
  beiJingDengDaiDingShiQi = setTimeout(() => {
    beiJingDengDaiDingShiQi = null
    if (!beiJingChangJingYiJiuXu) chongShiBeiJingJiaZai()
  }, caoDiPeiZhi.beiJingJiuXuChaoShiHaoMiao)
}

function faBoFangKaiShi(): void {
  const chuangKou = grassIframe.value && grassIframe.value.contentWindow
  if (!chuangKou) return
  try {
    chuangKou.postMessage({ type: 'grass-wave-start', yiJiuXu: true }, window.location.origin)
  } catch {
    return
  }
}

function xianShiBingBoFang(): void {
  if (boFangYiFa) return
  boFangYiFa = true
  beiJingJiuXu.value = true
  beiJingShiBai.value = false
  tongBuBeiJingZanTing()
  tongBuBeiJingYuShui()
  faBoFangKaiShi()
}

function chongShiBeiJingJiaZai(): void {
  qingLiBeiJingDengDai()
  qingLiBeiJingChongShiDengDai()
  beiJingChangJingYiJiuXu = false
  boFangYiFa = false
  beiJingJiuXu.value = false
  if (beiJingChongShiCiShu.value >= caoDiPeiZhi.beiJingZuiDaChongShiCiShu) {
    beiJingShiBai.value = true
    return
  }
  beiJingChongShiCiShu.value += 1
  caoDiYiKaiGong = false
  yingJiaZaiBeiJing.value = false
  beiJingChongShiDengDaiDingShiQi = setTimeout(() => {
    beiJingChongShiDengDaiDingShiQi = null
    yingJiaZaiBeiJing.value = true
  }, caoDiPeiZhi.beiJingChongShiDengDaiHaoMiao)
}

function tongBuBeiJingZanTing(): void {
  const chuangKou = grassIframe.value && grassIframe.value.contentWindow
  if (!chuangKou) return
  try {
    chuangKou.postMessage(
      { type: 'grass-pause', paused: beiJingGuaQi.value },
      window.location.origin,
    )
  } catch {
    return
  }
}

function tongBuBeiJingYuShui(): void {
  const chuangKou = grassIframe.value && grassIframe.value.contentWindow
  if (!chuangKou) return
  try {
    chuangKou.postMessage(
      { type: 'grass-rain', enabled: 设置仓库.zhuYeBeiJingYuShui },
      window.location.origin,
    )
  } catch {
    return
  }
}

function chaXunBeiJingYuShui(): void {
  const chuangKou = grassIframe.value && grassIframe.value.contentWindow
  if (!chuangKou) return
  try {
    chuangKou.postMessage({ type: 'grass-rain-query' }, window.location.origin)
  } catch {
    return
  }
}

function quCaoDiGuoDuJinXing(): boolean {
  if (guoDuZhuangTai.value.jieDuan !== 'guanBi') return true
  if (typeof document === 'undefined') return false
  const fuGai = document.querySelector('.guodu-fugai') as HTMLElement | null
  if (!fuGai) return false
  return fuGai.style.display !== 'none'
}

function faCaoDiGuoDu(zhuangTai: boolean): void {
  const chuangKou = grassIframe.value && grassIframe.value.contentWindow
  if (!chuangKou) return
  try {
    chuangKou.postMessage({ type: 'grass-transition', active: zhuangTai }, window.location.origin)
  } catch {
    return
  }
}

let caoDiGuoDuShangCi = false
let caoDiGuoDuDingShiQi: ReturnType<typeof setInterval> | null = null
let caoDiShouCiDingShiQi: ReturnType<typeof setTimeout> | null = null
let caoDiShouCiGuoDuJieShu = false
let caoDiYiKaiGong = false

function faCaoDiKaiGong(): void {
  if (caoDiYiKaiGong) return
  if (quCaoDiGuoDuJinXing()) return
  if (!caoDiShouCiGuoDuJieShu && performance.now() < caoDiPeiZhi.caoDiShouCiYanChiHaoMiao) return
  const chuangKou = grassIframe.value && grassIframe.value.contentWindow
  if (!chuangKou) return
  try {
    chuangKou.postMessage({ type: 'grass-go' }, window.location.origin)
  } catch {
    return
  }
  caoDiYiKaiGong = true
}

function tongBuCaoDiGuoDu(): void {
  const jinXing = quCaoDiGuoDuJinXing()
  if (jinXing !== caoDiGuoDuShangCi) {
    caoDiGuoDuShangCi = jinXing
    faCaoDiGuoDu(jinXing)
    if (!jinXing) caoDiShouCiGuoDuJieShu = true
  }
  faCaoDiKaiGong()
}

watch(
  () => guoDuZhuangTai.value.jieDuan !== 'guanBi',
  () => {
    tongBuCaoDiGuoDu()
    void nextTick(() => tongBuCaoDiGuoDu())
  },
  { flush: 'post' },
)

function beiJingYiJiaZai() {
  beiJingShiBai.value = false
  faCaoDiGuoDu(quCaoDiGuoDuJinXing())
  faCaoDiKaiGong()
  kaiShiBeiJingDengDai()
  tongBuBeiJingZanTing()
  chaXunBeiJingYuShui()
}

function chuLiBeiJingXiaoXi(shiJian: MessageEvent) {
  const shuJu = shiJian.data as {
    source?: unknown
    zhuangTai?: unknown
    yuanYin?: unknown
    tianQi?: unknown
    yuShui?: unknown
  } | null
  if (!shuJu || shuJu.source !== 'cao-di-bei-jing') return
  if (!grassIframe.value) return
  try {
    if (shiJian.source !== grassIframe.value.contentWindow) return
  } catch {
    return
  }
  if (shuJu.zhuangTai === 'tian-qi') {
    if (typeof shuJu.yuShui === 'boolean') 设置仓库.tongBuZhuYeBeiJingYuShui(shuJu.yuShui)
    return
  }
  if (shuJu.zhuangTai === 'jiu-xu') {
    qingLiBeiJingDengDai()
    qingLiBeiJingChongShiDengDai()
    if (beiJingJiuXu.value) {
      tongBuBeiJingZanTing()
      tongBuBeiJingYuShui()
      shuChuCaoDiZhenDuan('jiu-xu', shuJu)
      return
    }
    beiJingChangJingYiJiuXu = true
    boFangYiFa = false
    beiJingJiuXu.value = false
    beiJingShiBai.value = false
    yiShangBaoBeiJingShiBai = false
    tongBuBeiJingZanTing()
    tongBuBeiJingYuShui()
    if (beiJingGuaQi.value) {
      boFangYiFa = true
      shuChuCaoDiZhenDuan('jiu-xu', shuJu)
      return
    }
    shuChuCaoDiZhenDuan('jiu-xu', shuJu)
  } else if (shuJu.zhuangTai === 'ke-bo-fang') {
    if (boFangYiFa) return
    xianShiBingBoFang()
    shuChuCaoDiZhenDuan('ke-bo-fang', shuJu)
  } else if (shuJu.zhuangTai === 'jie-shi-wan-cheng') {
    if (!beiJingJiuXu.value) beiJingJiuXu.value = true
    beiJingShiBai.value = false
    shuChuCaoDiZhenDuan('jie-shi-wan-cheng', shuJu)
  } else if (shuJu.zhuangTai === 'shi-bai') {
    beiJingChangJingYiJiuXu = false
    boFangYiFa = false
    beiJingJiuXu.value = false
    chongShiBeiJingJiaZai()
    if (yiShangBaoBeiJingShiBai) return
    yiShangBaoBeiJingShiBai = true
    const yuanYin = typeof shuJu.yuanYin === 'string' ? shuJu.yuanYin : ''
    shuChuCaoDiZhenDuan('shi-bai', shuJu)
    chuFaCuoWuShangBao({
      leiBie: 'ziYuan',
      cuoWu: new Error(`caoDiMenKongShiBai:${yuanYin || 'weiZhi'}`),
      shiJianChuo: Date.now(),
      fuJia: { laiYuan: 'caoDiMenKong', yuanYin },
    })
  }
}

function shuChuCaoDiZhenDuan(
  zhuangTai: 'jiu-xu' | 'shi-bai' | 'jie-shi-wan-cheng' | 'ke-bo-fang',
  shuJu: unknown,
): void {
  if (!shiFouCaoDiDiaoShi()) return
  let zhenDuan: unknown
  try {
    const chuangKou = grassIframe.value?.contentWindow as
      (Window & { __caoDiZhunBeiZhuangTai?: unknown }) | null
    zhenDuan = chuangKou?.__caoDiZhunBeiZhuangTai ?? null
  } catch {
    zhenDuan = null
  }
  if (zhuangTai === 'shi-bai') 前端日志.warn('草地背景', '失败', { zhenDuan, shuJu })
  else if (zhuangTai === 'jie-shi-wan-cheng') 前端日志.info('草地背景', '揭示完成', { zhenDuan, shuJu })
  else if (zhuangTai === 'ke-bo-fang') 前端日志.info('草地背景', '可播放', { zhenDuan, shuJu })
  else 前端日志.info('草地背景', '就绪', { zhenDuan, shuJu })
}

function chuLiBeiJingJiaZaiShiBai() {
  chongShiBeiJingJiaZai()
}

async function qiDongBeiJingJiaZai() {
  try {
    const moKuai = await import('@/utils/SanWei')
    await moKuai.yuJiaZaiSanWei()
  } catch {
    beiJingShiBai.value = true
  }
  await dengDaiZhuXianChengKongXian()
  await dengDaiCaoDiGuoDuJieShu()
  yingJiaZaiBeiJing.value = true
}

async function dengDaiCaoDiGuoDuJieShu(): Promise<void> {
  const jieZhi = Date.now() + caoDiPeiZhi.caoDiGuoDuDengDaiHaoMiao
  while (quCaoDiGuoDuJinXing() && Date.now() < jieZhi) {
    await new Promise<void>((jieShu) => setTimeout(jieShu, 120))
  }
}

watch(beiJingGuaQi, (暂停) => {
  tongBuBeiJingZanTing()
  if (!暂停 && beiJingChangJingYiJiuXu && boFangYiFa && !beiJingJiuXu.value) {
    boFangYiFa = false
    xianShiBingBoFang()
  }
})
watch(beiJingJiuXu, () => tongBuBeiJingZanTing())
watch(
  () => 设置仓库.zhuYeBeiJingYuShuiQingQiu,
  () => tongBuBeiJingYuShui(),
)

function dengDaiZhuXianChengKongXian(): Promise<void> {
  const kongXian = 'requestIdleCallback' in window ? window.requestIdleCallback : null
  if (kongXian) {
    return new Promise<void>((resolve) => {
      kongXian(() => resolve(), { timeout: caoDiPeiZhi.beiJingKongXianChaoShiHaoMiao })
    })
  }
  return new Promise<void>((resolve) => {
    setTimeout(resolve, caoDiPeiZhi.beiJingKongXianTuiJiHaoMiao)
  })
}


const grassIframe = ref<HTMLIFrameElement | null>(null)
const shangCiGuangBiao = { x: 0, y: 0 }

function chuLiGuangBiaoYiDong(e: PointerEvent) {
  shangCiGuangBiao.x = e.clientX
  shangCiGuangBiao.y = e.clientY
  biaoJiZhiZhenHuoDong(e.pointerType === 'touch')
  zhuRuCaoDiGuangBiao(e.pointerType === 'touch' ? 'touch' : 'mouse')
}

function chuLiPointerDown(e: PointerEvent) {
  shangCiGuangBiao.x = e.clientX
  shangCiGuangBiao.y = e.clientY
  biaoJiZhiZhenHuoDong(e.pointerType === 'touch')
  zhuRuCaoDiGuangBiao(e.pointerType === 'touch' ? 'touch' : 'mouse')
}

function chuLiChuMoYiDong(e: TouchEvent) {
  const dian = e.touches && e.touches[0]
  if (!dian) return
  shangCiGuangBiao.x = dian.clientX
  shangCiGuangBiao.y = dian.clientY
  biaoJiZhiZhenHuoDong(true)
  zhuRuCaoDiGuangBiao('touch')
}

function chuLiChuMoJieShu(): void {
  chumoZhong = false
  zuiHouZhiZhenShiJian = Date.now()
  luoPanJiZhun = null
}

function biaoJiZhiZhenHuoDong(shiChuMo: boolean): void {
  chumoZhong = shiChuMo
  zuiHouZhiZhenShiJian = Date.now()
  if (shiChuMo) {
    queRenLuoPanZhuCe()
    void qiDongLuoPan()
  }
  if (!luoPanYiTing) return
  luoPanYiTing = false
  luoPanJiZhun = null
  luoPanZhiZhen.x = 0
  luoPanZhiZhen.y = 0
}

const luoPanZhiZhen = { x: 0, y: 0 }
const LuoPanManLiang = 10
let luoPanJiZhun: { beta: number; gamma: number } | null = null
let luoPanYiTing = false
let luoPanYiQingQiu = false
let luoPanYiQingQiuGuo = false
let luoPanYiZhuCe = false
let luoPanYiJingQueRen = false
let chumoZhong = false
let zuiHouZhiZhenShiJian = 0

function shouXian(zhi: number): number {
  const fu = LuoPanManLiang
  return zhi > fu ? fu : zhi < -fu ? -fu : zhi
}

function chuLiLuoPan(e: DeviceOrientationEvent) {
  if (chumoZhong) return
  if (Date.now() - zuiHouZhiZhenShiJian < caoDiPeiZhi.luoPanZhiZhenYouXianHaoMiao) return
  const beta = e.beta
  const gamma = e.gamma
  if (beta === null || gamma === null) return
  if (!luoPanJiZhun) luoPanJiZhun = { beta, gamma }
  luoPanZhiZhen.x = shouXian(gamma - luoPanJiZhun.gamma) / LuoPanManLiang
  luoPanZhiZhen.y = -shouXian(beta - luoPanJiZhun.beta) / LuoPanManLiang
  luoPanYiTing = true
  zhuRuCaoDiGuangBiao()
}

function queRenLuoPanZhuCe(): void {
  if (luoPanYiJingQueRen) return
  luoPanYiJingQueRen = true
  zhuCeLuoPan()
}

function shuChuLuoPanTiaoShi(xiaoXi: string): void {
  前端日志.debug('草地背景', '陀螺仪', xiaoXi)
}

function zhuCeLuoPan() {
  if (luoPanYiZhuCe || !luoPanYiJingQueRen || !shiYongCaoDiBeiJing.value) return
  if (typeof window === 'undefined' || typeof window.DeviceOrientationEvent === 'undefined') {
    shuChuLuoPanTiaoShi('方向传感器不可用，静默降级')
    return
  }
  luoPanYiZhuCe = true
  window.addEventListener('deviceorientation', chuLiLuoPan, { passive: true })
}

function zhuXiaoLuoPan() {
  if (!luoPanYiZhuCe) return
  luoPanYiZhuCe = false
  window.removeEventListener('deviceorientation', chuLiLuoPan)
}

async function qiDongLuoPan() {
  zhuCeLuoPan()
  if (!shiYongCaoDiBeiJing.value || luoPanYiQingQiu || luoPanYiQingQiuGuo) return
  const lei = window.DeviceOrientationEvent as unknown as
    { requestPermission?: () => Promise<string> } | undefined
  if (!lei || typeof lei.requestPermission !== 'function') {
    shuChuLuoPanTiaoShi('无需申请方向权限或非安全上下文')
    return
  }
  luoPanYiQingQiu = true
  luoPanYiQingQiuGuo = true
  try {
    const jg = await lei.requestPermission()
    if (jg === 'granted') {
      luoPanJiZhun = null
      zhuCeLuoPan()
    } else {
      zhuXiaoLuoPan()
      luoPanJiZhun = null
      luoPanYiTing = false
    }
  } catch {
    zhuXiaoLuoPan()
    luoPanJiZhun = null
    luoPanYiTing = false
    return
  } finally {
    luoPanYiQingQiu = false
  }
}

watch(shiYongCaoDiBeiJing, (xuYaoBeiJing) => {
  if (!xuYaoBeiJing) {
    zhuXiaoLuoPan()
    luoPanJiZhun = null
    luoPanYiTing = false
    luoPanZhiZhen.x = 0
    luoPanZhiZhen.y = 0
  } else {
    zhuCeLuoPan()
  }
})

function chuLiYeMianKeJian() {
  if (!document.hidden) return
  luoPanJiZhun = null
  luoPanYiTing = false
  luoPanZhiZhen.x = 0
  luoPanZhiZhen.y = 0
  zuiHouZhiZhenShiJian = 0
}

interface CaoDiYinQing {
  pointer?: { normalizedPosition?: { x: number; y: number } }
  sizes?: { width: number; height: number }
  canvas?: HTMLCanvasElement
}

interface CaoDiBeiJingTiYan {
  engine?: CaoDiYinQing
}

type CaoDiBeiJingChuangKou = Window & {
  __experience?: CaoDiBeiJingTiYan
  PointerEvent?: typeof PointerEvent
}

type CaoDiZhiZhenLeiXing = 'mouse' | 'touch'

function zhuRuCaoDiGuangBiao(leiXing: CaoDiZhiZhenLeiXing = 'mouse') {
  if (!shiYongCaoDiBeiJing.value || !beiJingJiuXu.value) return
  const cw = grassIframe.value && grassIframe.value.contentWindow
  if (!cw) return
  const cwChuangKou = cw as CaoDiBeiJingChuangKou
  const tiYanDuiXiang = cwChuangKou.__experience
  if (!tiYanDuiXiang || !tiYanDuiXiang.engine) return
  const engine = tiYanDuiXiang.engine
  const kuan = engine.sizes?.width || cwChuangKou.innerWidth || window.innerWidth
  const gao = engine.sizes?.height || cwChuangKou.innerHeight || window.innerHeight

  try {
    const zhiZhen = engine.pointer
    if (zhiZhen && zhiZhen.normalizedPosition) {
      if (luoPanYiTing) {
        zhiZhen.normalizedPosition.x = luoPanZhiZhen.x
        zhiZhen.normalizedPosition.y = luoPanZhiZhen.y
      } else {
        zhiZhen.normalizedPosition.x = (shangCiGuangBiao.x / kuan - 0.5) * 2
        zhiZhen.normalizedPosition.y = -(shangCiGuangBiao.y / gao - 0.5) * 2
      }
    }
    if (!luoPanYiTing && engine.canvas) {
      const huaBu = engine.canvas
      const juXing = huaBu.getBoundingClientRect ? huaBu.getBoundingClientRect() : null
      const kuan = juXing && juXing.width > 0 ? juXing.width : cwChuangKou.innerWidth || window.innerWidth
      const gao = juXing && juXing.height > 0 ? juXing.height : cwChuangKou.innerHeight || window.innerHeight
      const zuoBiao = {
        clientX: (juXing ? juXing.left : 0) + shangCiGuangBiao.x / (cwChuangKou.innerWidth || kuan) * kuan,
        clientY: (juXing ? juXing.top : 0) + shangCiGuangBiao.y / (cwChuangKou.innerHeight || gao) * gao,
      }
      const PointerLei = cwChuangKou.PointerEvent || window.PointerEvent
      let shiJian: Event
      if (PointerLei) {
        shiJian = new PointerLei('pointermove', {
          clientX: zuoBiao.clientX,
          clientY: zuoBiao.clientY,
          pointerId: 1,
          pointerType: leiXing,
          bubbles: true,
          cancelable: true,
          view: cwChuangKou,
        })
      } else {
        shiJian = new MouseEvent('pointermove', {
          clientX: zuoBiao.clientX,
          clientY: zuoBiao.clientY,
          bubbles: true,
          cancelable: true,
          view: cwChuangKou,
        })
      }
      huaBu.dispatchEvent(shiJian)
    }
  } catch (cuoWu) {
    前端日志.debug('草地背景', '构造媒体手势失败', cuoWu)
  }
}

function chuLiCuoWuBuHuo(xinXi: {
  cuoWu: unknown
  shiLi: unknown
  xinXi: string
  leiXing: string
  shiJianChuo: number
}) {
  chuFaCuoWuShangBao({
    leiBie: 'vue',
    cuoWu: xinXi.cuoWu,
    shiJianChuo: xinXi.shiJianChuo,
    fuJia: {
      laiYuan: 'cuoWuBianJie',
      xinXi: xinXi.xinXi,
      leiXing: xinXi.leiXing,
    },
  })
}

function gengXinShiJiaoKouGaoDu() {
  if (typeof window === 'undefined') return
  const buJuGaoDu = window.innerHeight
  document.documentElement.style.setProperty('--bu-ju-gao-du', `${buJuGaoDu}px`)
  if (!window.visualViewport) {
    document.documentElement.style.setProperty('--shi-jiao-kou-gao-du', `${buJuGaoDu}px`)
    return
  }
  const keShiGaoDu = window.visualViewport.height
  if (keShiGaoDu <= 0) return
  const jianPanZhanKai = 读取键盘高() > 0
  document.documentElement.style.setProperty(
    '--shi-jiao-kou-gao-du',
    `${jianPanZhanKai ? keShiGaoDu : buJuGaoDu}px`,
  )
}

function jianCeAnQuanQuYu() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const gen = document.documentElement
  const zhiChiAnQuanQuYu = typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
    ? CSS.supports('padding-bottom', 'env(safe-area-inset-bottom)')
    : false
  if (zhiChiAnQuanQuYu) {
    gen.style.removeProperty('--anquan-quyu-shang')
    gen.style.removeProperty('--anquan-quyu-xia')
    return
  }
  gen.style.setProperty('--anquan-quyu-shang', '0px')
  gen.style.setProperty('--anquan-quyu-xia', '0px')
}

const { 键盘高: 键盘高度值 } = use键盘高度()
watch(键盘高度值, () => gengXinShiJiaoKouGaoDu())

onMounted(() => {
  用户仓库.queBaoShenFenJiuXu()
  if (用户仓库.令牌) 聊天仓库.lianJieQuanJuSocket()
  聊天仓库.补打未送达作废()
  gengXinShiJiaoKouGaoDu()
  jianCeAnQuanQuYu()
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', gengXinShiJiaoKouGaoDu)
    window.visualViewport.addEventListener('scroll', gengXinShiJiaoKouGaoDu)
  }
  window.addEventListener('pointermove', chuLiGuangBiaoYiDong, { passive: true })
  window.addEventListener('pointerdown', chuLiPointerDown, { passive: true })
  window.addEventListener('touchmove', chuLiChuMoYiDong, { passive: true })
  window.addEventListener('touchend', chuLiChuMoJieShu, { passive: true })
  window.addEventListener('touchcancel', chuLiChuMoJieShu, { passive: true })
  document.addEventListener('visibilitychange', chuLiYeMianKeJian)
  window.addEventListener('message', chuLiBeiJingXiaoXi)
  caoDiShouCiDingShiQi = setTimeout(tongBuCaoDiGuoDu, caoDiPeiZhi.caoDiShouCiYanChiHaoMiao)
  caoDiGuoDuDingShiQi = setInterval(tongBuCaoDiGuoDu, 5000)
  void qiDongBeiJingJiaZai()
})

onBeforeUnmount(() => {
  if (window.visualViewport) {
    window.visualViewport.removeEventListener('resize', gengXinShiJiaoKouGaoDu)
    window.visualViewport.removeEventListener('scroll', gengXinShiJiaoKouGaoDu)
  }
  window.removeEventListener('pointermove', chuLiGuangBiaoYiDong)
  window.removeEventListener('pointerdown', chuLiPointerDown)
  window.removeEventListener('touchmove', chuLiChuMoYiDong)
  window.removeEventListener('touchend', chuLiChuMoJieShu)
  window.removeEventListener('touchcancel', chuLiChuMoJieShu)
  zhuXiaoLuoPan()
  document.removeEventListener('visibilitychange', chuLiYeMianKeJian)
  window.removeEventListener('message', chuLiBeiJingXiaoXi)
  qingLiBeiJingDengDai()
  qingLiBeiJingChongShiDengDai()
  if (caoDiShouCiDingShiQi !== null) {
    clearTimeout(caoDiShouCiDingShiQi)
    caoDiShouCiDingShiQi = null
  }
  if (caoDiGuoDuDingShiQi !== null) {
    clearInterval(caoDiGuoDuDingShiQi)
    caoDiGuoDuDingShiQi = null
  }
  聊天仓库.duanKaiSocket()
})
</script>

<style scoped>
.app-rongqi {
  position: relative;
  background: transparent;
  z-index: 1;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  height: var(--bu-ju-gao-du);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.app-rongqi.shi-jian-pan {
  height: var(--shi-jiao-kou-gao-du);
  background: linear-gradient(180deg, #050814 0%, #0b1028 34%, #191036 66%, #221040 100%);
}

.app-zhuti {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}

.grass-bg-iframe {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.8s ease;
}

.grass-bg-iframe.is-active {
  opacity: 1;
}

.grass-bg-iframe.is-zan-ting {
  visibility: hidden;
}

.cao-di-jia-zai-shi-bai {
  position: fixed;
  inset: 0;
  z-index: 0;
  display: grid;
  place-items: center;
  padding: var(--jiange-da);
  pointer-events: none;
  color: rgba(255, 255, 255, 0.78);
  font-size: 14px;
  text-align: center;
  background: linear-gradient(180deg, #050814 0%, #0b1028 34%, #191036 66%, #221040 100%);
}

.cao-di-jiang-ji {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(180deg, #050814 0%, #0b1028 34%, #191036 66%, #221040 100%);
  opacity: 1;
  transition: opacity 0.9s ease;
}

.cao-di-jiang-ji.is-yin-cang {
  opacity: 0;
  transition: opacity 0.9s ease 0.8s;
}

.jiang-ji-xing-kong {
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(circle, rgba(255, 255, 255, 0.8) 0 1px, transparent 1.6px),
    radial-gradient(circle, rgba(200, 220, 255, 0.55) 0 1px, transparent 1.5px),
    radial-gradient(circle, rgba(255, 255, 255, 0.38) 0 1.5px, transparent 2px);
  background-size:
    240px 200px,
    320px 280px,
    460px 360px;
  background-position:
    20px 30px,
    140px 110px,
    60px 200px;
  opacity: 0.5;
  animation: jiang-ji-xing-guang 7s ease-in-out infinite alternate;
}

.jiang-ji-yue-liang {
  position: absolute;
  top: 12%;
  right: 13%;
  width: clamp(68px, 8vw, 108px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle at 38% 34%, #fdf6e3 0%, #eadfc4 56%, #cdbb96 100%);
  box-shadow:
    0 0 28px rgba(253, 246, 227, 0.42),
    0 0 90px rgba(210, 190, 255, 0.28),
    0 0 180px rgba(168, 140, 255, 0.18);
  animation: jiang-ji-yue-liang-hu-xi 9s ease-in-out infinite alternate;
}

.jiang-ji-ji-guang {
  position: absolute;
  width: 84vw;
  height: 62vh;
  border-radius: 50%;
  filter: blur(72px);
  mix-blend-mode: screen;
  animation: jiang-ji-ji-guang-piao 18s ease-in-out infinite alternate;
}

.jiang-ji-ji-guang--yi {
  left: -22%;
  top: -16%;
  background: radial-gradient(circle, rgba(139, 92, 246, 0.6), transparent 66%);
}

.jiang-ji-ji-guang--er {
  right: -26%;
  top: 12%;
  background: radial-gradient(circle, rgba(56, 189, 248, 0.38), transparent 66%);
  animation-duration: 24s;
  animation-delay: -7s;
}

.jiang-ji-di-ping {
  position: absolute;
  left: -1.5%;
  right: -1.5%;
  bottom: 0;
  width: 103%;
  height: 44vh;
  animation: jiang-ji-di-ping-hu-xi 12s ease-in-out infinite alternate;
}

.jiang-ji-zao-dian {
  position: absolute;
  inset: 0;
  background-image: url('/grass-bg/noise2.png');
  background-size: 320px;
  opacity: 0.1;
  mix-blend-mode: soft-light;
}

.cao-di-jiang-ji.is-light {
  background: linear-gradient(180deg, #bfe0f7 0%, #dcebf3 36%, #f4e8cf 68%, #e7ca92 100%);
}

.cao-di-jiang-ji.is-light .jiang-ji-xing-kong,
.cao-di-jiang-ji.is-light .jiang-ji-ji-guang,
.cao-di-jiang-ji.is-light .jiang-ji-di-ping {
  display: none;
}

.cao-di-jiang-ji.is-light .jiang-ji-yue-liang {
  background: radial-gradient(circle at 38% 34%, #fffdf2 0%, #ffe6a8 54%, #ffc35c 100%);
  box-shadow:
    0 0 28px rgba(255, 220, 140, 0.55),
    0 0 90px rgba(255, 210, 120, 0.35),
    0 0 180px rgba(255, 200, 100, 0.22);
  animation: none;
}

.cao-di-jiang-ji.is-yin-cang .jiang-ji-xing-kong,
.cao-di-jiang-ji.is-yin-cang .jiang-ji-yue-liang,
.cao-di-jiang-ji.is-yin-cang .jiang-ji-ji-guang,
.cao-di-jiang-ji.is-yin-cang .jiang-ji-di-ping,
.cao-di-jiang-ji.is-zan-ting .jiang-ji-xing-kong,
.cao-di-jiang-ji.is-zan-ting .jiang-ji-yue-liang,
.cao-di-jiang-ji.is-zan-ting .jiang-ji-ji-guang,
.cao-di-jiang-ji.is-zan-ting .jiang-ji-di-ping {
  animation-play-state: paused;
}

@keyframes jiang-ji-xing-guang {
  from {
    opacity: 0.34;
  }
  to {
    opacity: 0.62;
  }
}

@keyframes jiang-ji-yue-liang-hu-xi {
  from {
    transform: scale(1);
    box-shadow:
      0 0 28px rgba(253, 246, 227, 0.38),
      0 0 90px rgba(210, 190, 255, 0.24),
      0 0 180px rgba(168, 140, 255, 0.14);
  }
  to {
    transform: scale(1.04);
    box-shadow:
      0 0 36px rgba(253, 246, 227, 0.52),
      0 0 110px rgba(210, 190, 255, 0.34),
      0 0 210px rgba(168, 140, 255, 0.22);
  }
}

@keyframes jiang-ji-ji-guang-piao {
  from {
    transform: translate3d(-3%, -2%, 0) scale(1);
  }
  to {
    transform: translate3d(4%, 3%, 0) scale(1.08);
  }
}

@keyframes jiang-ji-di-ping-hu-xi {
  from {
    transform: translateX(-1.2%);
  }
  to {
    transform: translateX(1.2%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .grass-bg-iframe {
    transition: none;
  }

  .cao-di-jiang-ji {
    transition: none;
  }

  .jiang-ji-xing-kong,
  .jiang-ji-yue-liang,
  .jiang-ji-ji-guang,
  .jiang-ji-di-ping {
    animation: none;
  }
}
</style>
