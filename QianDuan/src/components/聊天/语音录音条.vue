<template>
  <Teleport to="body">
    <div class="luyin-ceng-zu" :class="{ 'luyin-zheng-zai-li-chang': 离场中 }">
      <div v-if="!zaiLuYin" class="luyin-dai-ji-qu">
        <button
          type="button"
          class="yuyin-zhunbei-an"
          :aria-pressed="luYinMoShi"
          @pointerdown="chuLiYuBei"
        >
          {{ daiJiWenAn }}
        </button>
        <button type="button" class="luyin-anzhu-an luyin-zhu-bei-an" @pointerdown.prevent="chuLiAnXia">
          {{ daiJiWenAn }}
        </button>
      </div>
      <AnimatePresence>
        <motion.div
          v-if="zaiLuYin"
          key="luyin-huifan-ceng"
          class="luyin-huifan-ceng"
          :initial="减少动效 ? false : { opacity: 0 }"
          :animate="{ opacity: 1 }"
          :exit="减少动效 ? { opacity: 1 } : { opacity: 0 }"
          :transition="层过渡"
          @click="emit('guanBi')"
          @pointermove="chuLiYiDong"
          @pointerup.prevent="chuLiSongKai"
          @pointercancel="chuLiQuXiao"
        >
          <button
            type="button"
            class="luyin-anzhu-an"
            :class="anZhuLeiMing"
            aria-hidden="true"
            tabindex="-1"
            @pointerdown.prevent="chuLiAnXia"
          >{{ anZhuWenAn }}</button>
          <div class="luyin-nei-rong" @click.stop>
            <div class="luyin-bo-xing-qi-pao" :class="{ 'yao-qu-xiao': anZhuMoShi && luYinShangHuaQuXiao }">
              <span class="luyin-bo-xing-zu" aria-hidden="true">
                <span
                  v-for="(qiangDu, xuHao) in luYinBoXing"
                  :key="xuHao"
                  class="luyin-bo-xing-tiao luyin-dianping-tiao"
                  :style="boXingYangShi(qiangDu, xuHao)"
                />
              </span>
            </div>
            <span class="luyin-jishi" role="timer">{{ luYinMiao }}s</span>
            <p class="luyin-fa-song-ti-shi">{{ 提示文案 }}</p>
          </div>
          <motion.div
            class="luyin-caozuo-hang luyin-caozuo-nang"
            :class="胶囊主题类"
            :initial="减少动效 ? false : { opacity: 0, y: 24, scale: 0.96 }"
            :animate="{ opacity: 1, y: 0, scale: 1 }"
            :transition="胶囊过渡"
            @click.stop
          >
            <button
              type="button"
              class="luyin-caozuo-an quxiao luyin-qu-xiao-an"
              :class="{ 'huo-yue': anZhuMoShi && luYinShangHuaQuXiao }"
              @click="emit('quXiao')"
            >
              <ChevronUp :size="16" :stroke-width="1.8" aria-hidden="true" />
              {{ huoQuFanYi('duoMeiTi', 'quXiaoLuYin') }}
            </button>
            <span class="luyin-caozuo-bo-xing" aria-hidden="true">
              <span
                v-for="(qiangDu, xuHao) in luYinBoXing"
                :key="xuHao"
                class="luyin-caozuo-tiao"
                :style="boXingYangShi(qiangDu, xuHao)"
              />
            </span>
            <button
              type="button"
              class="luyin-caozuo-an zhuanwenzi"
              :aria-label="huoQuFanYi('duoMeiTi', 'zhuanWenZi')"
              :class="{ 'huo-yue': anZhuMoShi && luYinHuaDongZhuanWenZi }"
              @click="emit('zhuanWenZi')"
            ><Type class="luyin-caozuo-tubiao" :size="16" :stroke-width="1.8" aria-hidden="true" />{{ huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi') }}</button>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AnimatePresence, motion, useReducedMotion } from 'motion-v'
import { ChevronUp, Type } from '@lucide/vue'
import { huoQuFanYi } from '@/config/翻译表'
import { LuYinPeiZhi } from '@/config/消息配置'
import {
  录音交互方式,
  预测触摸设备,
  huoQuJiaoHuLaiYuan,
  sheZhiJiaoHuLaiYuan,
  type 录音命中结果,
} from '@/utils/录音交互'

const shuXing = defineProps<{
  luYinMoShi: boolean
  luYinZhong: boolean
  luYinAnXiaZhong?: boolean
  luYinShangHuaQuXiao: boolean
  luYinHuaDongZhuanWenZi?: boolean
  luYinBoXing: number[]
  luYinMiao: number
}>()

const emit = defineEmits<{
  (e: 'zhunBei', shiJian: PointerEvent): void
  (e: 'kaiShi'): void
  (e: 'dianJi'): void
  (e: 'yiDong', mingZhong: 录音命中结果): void
  (e: 'songKai', mingZhong?: 录音命中结果): void
  (e: 'quXiao'): void
  (e: 'zhuanWenZi'): void
  (e: 'guanBi'): void
}>()

const anZhuMoShi = ref(预测触摸设备())
const juTiZaiLuYin = ref(false)
const 离场中 = ref(false)
const zaiLuYin = computed(() =>
  Boolean(shuXing.luYinZhong || shuXing.luYinAnXiaZhong || juTiZaiLuYin.value),
)

let 接力接管 = false
let 上次已处理: Event | null = null

watch(
  () => [shuXing.luYinZhong, huoQuJiaoHuLaiYuan()] as const,
  ([luYinZhong, laiYuan]) => {
    if (luYinZhong && laiYuan) anZhuMoShi.value = laiYuan === 'anZhu'
  },
  { immediate: true },
)

const daiJiWenAn = computed(() =>
  anZhuMoShi.value
    ? huoQuFanYi('duoMeiTi', 'anZhuShuoHua')
    : huoQuFanYi('duoMeiTi', 'dianJiShuoHua'),
)

const anZhuWenAn = computed(() => {
  if (!anZhuMoShi.value) return huoQuFanYi('duoMeiTi', 'dianJiJieShuFaSong')
  if (shuXing.luYinShangHuaQuXiao) return huoQuFanYi('duoMeiTi', 'shangHuaQuXiao')
  if (shuXing.luYinHuaDongZhuanWenZi) return huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi')
  return huoQuFanYi('duoMeiTi', 'songKaiFaYuYin')
})

const 提示文案 = computed(() => {
  if (!anZhuMoShi.value) return huoQuFanYi('duoMeiTi', 'dianJiJieShuFaSong')
  if (shuXing.luYinShangHuaQuXiao) return huoQuFanYi('duoMeiTi', 'shangHuaQuXiao')
  if (shuXing.luYinHuaDongZhuanWenZi) return huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi')
  return huoQuFanYi('duoMeiTi', 'songKaiFaYuYin')
})

const anZhuLeiMing = computed(() => ({
  'yao-quxiao': anZhuMoShi.value && shuXing.luYinShangHuaQuXiao,
  'zhuan-wen-zi':
    anZhuMoShi.value && Boolean(shuXing.luYinHuaDongZhuanWenZi) && !shuXing.luYinShangHuaQuXiao,
}))

const 胶囊主题类 = computed(() => ({
  'luyin-caozuo-hang--quxiao': anZhuMoShi.value && shuXing.luYinShangHuaQuXiao,
  'luyin-caozuo-hang--zhuanwenzi':
    anZhuMoShi.value && Boolean(shuXing.luYinHuaDongZhuanWenZi) && !shuXing.luYinShangHuaQuXiao,
}))

const 减少动效 = useReducedMotion()
const 胶囊弹簧: { type: 'spring'; stiffness: number; damping: number } = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
}
const 胶囊过渡 = computed(() => (减少动效.value ? { duration: 0 } : 胶囊弹簧))
const 层过渡 = computed(() =>
  减少动效.value ? { duration: 0 } : { duration: 0.26, ease: [0.4, 0, 0.2, 1] as const },
)

let 按下点: { x: number; y: number; zhiZhenBiaoId: number | null } | null = null

function 记指针按下(shiJian: PointerEvent): void {
  if (按下点) return
  按下点 = {
    x: shiJian.clientX,
    y: shiJian.clientY,
    zhiZhenBiaoId: Number.isInteger(shiJian.pointerId) ? shiJian.pointerId : null,
  }
}

function 记指针抬起(shiJian: PointerEvent): void {
  if (!按下点) return
  if (按下点.zhiZhenBiaoId !== null && shiJian.pointerId !== 按下点.zhiZhenBiaoId) return
  按下点 = null
}

function 同一指针(shiJian: PointerEvent): boolean {
  if (!按下点 || 按下点.zhiZhenBiaoId === null) return true
  return shiJian.pointerId === 按下点.zhiZhenBiaoId
}

function 位移够大(shiJian: { clientX: number; clientY: number }): boolean {
  if (!按下点) return true
  const 横差 = shiJian.clientX - 按下点.x
  const 纵差 = shiJian.clientY - 按下点.y
  return Math.hypot(横差, 纵差) >= LuYinPeiZhi.anZhuYiDongYuZhi
}

function 算出命中(shiJian: { clientX: number; clientY: number } | null): 录音命中结果 {
  if (!shiJian || !位移够大(shiJian)) return { shangHuaQuXiao: false, zhuanWenZi: false }
  const luoDian =
    typeof document.elementFromPoint === 'function'
      ? document.elementFromPoint(shiJian.clientX, shiJian.clientY)
      : null
  const caoZuo = luoDian?.closest('.luyin-caozuo-an') ?? null
  return {
    shangHuaQuXiao: Boolean(caoZuo?.classList.contains('quxiao')),
    zhuanWenZi: Boolean(caoZuo?.classList.contains('zhuanwenzi')),
  }
}

function 转发移动(shiJian: PointerEvent): void {
  if (!anZhuMoShi.value || !同一指针(shiJian)) return
  emit('yiDong', 算出命中(shiJian))
}

function 转发松手(shiJian?: PointerEvent): void {
  if (!anZhuMoShi.value) return
  if (shiJian && !同一指针(shiJian)) return
  juTiZaiLuYin.value = false
  const 命中 = 算出命中(shiJian ?? null)
  按下点 = null
  emit('songKai', 命中)
}

function 转发取消(shiJian?: PointerEvent): void {
  if (!anZhuMoShi.value) return
  if (shiJian && !同一指针(shiJian)) return
  juTiZaiLuYin.value = false
  按下点 = null
  emit('quXiao')
}

function 只处理一次(shiJian: Event, zhiXing: () => void): void {
  if (上次已处理 === shiJian) return
  上次已处理 = shiJian
  zhiXing()
}

function 挂接力(): void {
  if (接力接管) return
  接力接管 = true
  window.addEventListener('pointermove', chuLiYiDong, true)
  window.addEventListener('pointerup', chuLiSongKai, true)
  window.addEventListener('pointercancel', chuLiQuXiao, true)
}

function 摘接力(): void {
  if (!接力接管) return
  接力接管 = false
  window.removeEventListener('pointermove', chuLiYiDong, true)
  window.removeEventListener('pointerup', chuLiSongKai, true)
  window.removeEventListener('pointercancel', chuLiQuXiao, true)
}

watch(
  () => [zaiLuYin.value, anZhuMoShi.value] as const,
  ([zai, anZhu]) => {
    if (zai && anZhu) 挂接力()
    else 摘接力()
  },
  { immediate: true },
)

watch(zaiLuYin, (zai) => {
  if (zai) return
  摘接力()
})

let 离场定时器: ReturnType<typeof setTimeout> | null = null

watch(zaiLuYin, (zai, qian) => {
  if (离场定时器 !== null) {
    clearTimeout(离场定时器)
    离场定时器 = null
  }
  if (zai) {
    离场中.value = false
    return
  }
  if (!qian) return
  离场中.value = true
  离场定时器 = setTimeout(() => {
    离场中.value = false
    离场定时器 = null
  }, 260)
})

onBeforeUnmount(() => {
  if (离场定时器 !== null) {
    clearTimeout(离场定时器)
    离场定时器 = null
  }
  摘接力()
  window.removeEventListener('pointerdown', 记指针按下, true)
  window.removeEventListener('pointerup', 记指针抬起)
  window.removeEventListener('pointercancel', 记指针抬起)
})

onMounted(() => {
  window.addEventListener('pointerdown', 记指针按下, true)
  window.addEventListener('pointerup', 记指针抬起)
  window.addEventListener('pointercancel', 记指针抬起)
})

function chuLiYuBei(shiJian: PointerEvent): void {
  sheZhiJiaoHuLaiYuan(shiJian)
  anZhuMoShi.value = 录音交互方式(shiJian) === 'anZhu'
  emit('zhunBei', shiJian)
}

function chuLiAnXia(shiJian: PointerEvent): void {
  sheZhiJiaoHuLaiYuan(shiJian)
  anZhuMoShi.value = 录音交互方式(shiJian) === 'anZhu'
  if (anZhuMoShi.value) {
    juTiZaiLuYin.value = true
    emit('kaiShi')
  } else {
    emit('dianJi')
  }
}

function chuLiYiDong(shiJian: PointerEvent): void {
  只处理一次(shiJian, () => 转发移动(shiJian))
}

function chuLiSongKai(shiJian: PointerEvent): void {
  只处理一次(shiJian, () => 转发松手(shiJian))
}

function chuLiQuXiao(shiJian?: PointerEvent): void {
  if (!shiJian) {
    转发取消()
    return
  }
  只处理一次(shiJian, () => 转发取消(shiJian))
}

function yinBoGaoDu(qiangDu: number): string {
  const biLi = Math.max(0.08, Math.min(1, Number(qiangDu) || 0))
  return `${Math.round(biLi * 100)}%`
}

function yinBoFeng(xuHao: number): string {
  const zongShu = Math.max(1, shuXing.luYinBoXing.length)
  return (0.34 + 0.66 * Math.sin((Math.PI * (xuHao + 0.5)) / zongShu)).toFixed(2)
}

function boXingYangShi(qiangDu: number, xuHao: number): Record<string, string> {
  return {
    height: yinBoGaoDu(qiangDu),
    transform: `scaleY(${yinBoFeng(xuHao)})`,
  }
}
</script>

<style scoped>
.luyin-ceng-zu {
  display: contents;
}

.luyin-zheng-zai-li-chang .luyin-huifan-ceng {
  pointer-events: none;
}

.luyin-dai-ji-qu {
  position: fixed;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}

.luyin-huifan-ceng {
  --luyin-zhezhao: rgba(0, 0, 0, 0.86);
  --luyin-caozuo-tianchong: #1b1b1b;
  --luyin-caozuo-wenben: #f2f2f2;
  --luyin-caozuo-yuanjiao: 28px;
  --luyin-caozuo-gao: calc(var(--jiange-da) * 2.75);
  --luyin-tishi-zihao: var(--ziti-zhong);
  position: fixed;
  inset: 0;
  z-index: var(--ceng-shouquan);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--jiange-da);
  background: var(--luyin-zhezhao);
  box-sizing: border-box;
  touch-action: none;
}

.luyin-nei-rong {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-zhong);
  max-width: 100%;
}

.luyin-bo-xing-qi-pao {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--luyin-qipao-kuan);
  height: var(--luyin-qipao-gao);
  border-radius: var(--luyin-qipao-yuanjiao);
  background: var(--luyin-qipao-tianchong);
  color: var(--luyin-bo-xing-se);
  transition:
    background var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun),
    transform var(--moshi-kapian-dong-xiao) var(--quxian-huan-ying);
}

.luyin-bo-xing-qi-pao::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  width: 0;
  height: 0;
  transform: translateX(-50%);
  border-left: calc(var(--luyin-qipao-wei-kuan) / 2) solid transparent;
  border-right: calc(var(--luyin-qipao-wei-kuan) / 2) solid transparent;
  border-top: var(--luyin-qipao-wei-gao) solid var(--luyin-qipao-tianchong);
}

.luyin-bo-xing-qi-pao.yao-qu-xiao {
  background: var(--cuowu-yanse);
  transform: scale(0.96);
}

.luyin-bo-xing-qi-pao.yao-qu-xiao::after {
  border-top-color: var(--cuowu-yanse);
}

.luyin-bo-xing-zu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: var(--luyin-bo-xing-kuan);
  height: var(--luyin-bo-xing-gao);
}

.luyin-dianping-tiao {
  width: var(--luyin-bo-xing-tiao-kuan);
  min-height: var(--luyin-bo-xing-tiao-kuan);
  border-radius: calc(var(--luyin-bo-xing-tiao-kuan) / 2);
  background: currentColor;
  transform-origin: center;
  transition: height var(--moshi-kapian-dong-xiao) linear;
}

.luyin-jishi {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: calc(var(--jiange-1) * -1);
  border: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.luyin-fa-song-ti-shi {
  margin: 0;
  color: var(--fasong-anniu-wenben);
  font-size: var(--ziti-zhong);
  letter-spacing: 0.08em;
  text-align: center;
  text-shadow: 0 var(--jiange-1) var(--jiange-xiao) rgba(0, 0, 0, 0.6);
}

.luyin-caozuo-hang {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(var(--anquan-quyu-xia) + var(--jiange-da));
  margin-inline: auto;
  z-index: 2;
  width: min(calc(100% - var(--jiange-da) * 2), var(--zhuangtai-ke-nei-kuan));
  height: 56px;
  border-radius: var(--yuanjiao-da);
  padding: var(--jiange-4);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  background: color-mix(in srgb, var(--beijing-ciuse) 92%, var(--zhuse) 8%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid color-mix(in srgb, var(--zhuse) 24%, transparent);
  box-shadow: var(--yinying-2);
  color: var(--wenben-zhuse);
}

.luyin-caozuo-hang--quxiao {
  background: color-mix(in srgb, var(--beijing-ciuse) 82%, var(--cuowu-yanse) 18%);
  border-color: color-mix(in srgb, var(--cuowu-yanse) 48%, transparent);
}

.luyin-caozuo-hang--quxiao .luyin-caozuo-an.quxiao {
  background: var(--cuowu-yanse);
  color: var(--chunbai-yanse);
}

.luyin-caozuo-hang--quxiao .luyin-caozuo-bo-xing {
  color: var(--cuowu-yanse);
}

.luyin-caozuo-hang--zhuanwenzi {
  background: color-mix(in srgb, var(--beijing-ciuse) 82%, var(--chenggong-yanse) 18%);
  border-color: color-mix(in srgb, var(--chenggong-yanse) 48%, transparent);
}

.luyin-caozuo-hang--zhuanwenzi .luyin-caozuo-an.zhuanwenzi {
  background: var(--chenggong-yanse);
  color: var(--xiaoxi-yonghu-wenben);
}

.luyin-caozuo-bo-xing {
  flex: 1;
  min-width: 0;
  height: calc(var(--jiange-da) + var(--jiange-xiao));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-1);
  overflow: hidden;
  color: var(--zhuse);
}

.luyin-caozuo-tiao {
  flex: 1;
  min-width: 2px;
  max-width: 3px;
  min-height: 3px;
  border-radius: 999px;
  background: currentColor;
  transform-origin: center;
  transition: height var(--moshi-kapian-dong-xiao) linear;
}

.luyin-caozuo-an {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-4);
  flex: none;
  min-height: var(--wai-guan-re-ku);
  padding: var(--jiange-xiao) var(--jiange-12);
  border: none;
  border-radius: var(--yuanjiao-xiao);
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: var(--ziti-zhong);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  touch-action: none;
  transition:
    background var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun),
    color var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun),
    transform var(--moshi-kapian-dong-xiao) var(--quxian-huan-ying);
}

.luyin-caozuo-tubiao {
  flex: none;
}

.luyin-caozuo-an.quxiao.huo-yue {
  background: var(--cuowu-yanse);
  color: var(--chunbai-yanse);
  transform: scale(0.97);
}

.luyin-caozuo-an.zhuanwenzi.huo-yue {
  background: var(--chenggong-yanse);
  color: var(--xiaoxi-yonghu-wenben);
  transform: scale(0.97);
}

@media (prefers-reduced-motion: reduce) {
  .luyin-caozuo-an,
  .luyin-caozuo-an.quxiao.huo-yue,
  .luyin-caozuo-an.zhuanwenzi.huo-yue,
  .luyin-caozuo-tiao {
    transition: none;
    transform: none;
  }
}

.luyin-anzhu-an {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  border: none;
  padding: 0;
  background: transparent;
  color: transparent;
  opacity: 0;
  touch-action: none;
}

@media (prefers-reduced-motion: reduce) {
  .luyin-bo-xing-qi-pao {
    transition: none;
  }

  .luyin-bo-xing-qi-pao.yao-qu-xiao {
    transform: none;
  }

  .luyin-dianping-tiao {
    transition: none;
  }
}
</style>
