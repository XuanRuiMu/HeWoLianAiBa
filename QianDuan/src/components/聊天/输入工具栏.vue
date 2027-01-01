<template>
  <div class="shuru-rongqi" :class="{ 'lu-yin-dai-ji': luYinDaiJi }">
    <slot name="yin-yong" />
    <div class="shuru-cao-kong-hang">
      <button
        type="button"
        class="yuyin-anniu"
        :class="{ huoyue: luYinHuoyue }"
        :title="luYinBiaoTi"
        :aria-label="luYinBiaoTi"
        :aria-pressed="luYinHuoyue"
        data-testid="yuyin-anniu"
        @click="emit('dian-ji-lu-yin')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
          <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
      </button>
      <button
        v-if="xianShiTiJi"
        type="button"
        class="tiji-anniu"
        :class="{ huoyue: tiJiHuoyue }"
        :title="tiJiBiaoTi"
        :aria-label="tiJiBiaoTi"
        :aria-pressed="tiJiHuoyue"
        data-testid="tiji-anniu"
        @click="emit('dian-ji-ti-ji')"
      >
        <span class="tiji-tubiao" aria-hidden="true">@</span>
      </button>
      <div class="shuru-neirong-cao">
        <Transition name="shuru-qie-huan">
          <div v-show="!luYinDaiJi" class="shuru-zhuti-qu" :class="{ 'yin-cang': luYinDaiJi }">
            <slot />
          </div>
        </Transition>
        <Transition name="shuru-qie-huan">
          <div v-show="luYinDaiJi" class="yuyin-zhunbei-waike" :class="{ 'xian-shi': luYinDaiJi }">
            <button
              type="button"
              class="yuyin-zhunbei-an"
              :aria-pressed="luYinHuoyue"
              data-testid="yuyin-anzhu"
              @pointerdown="chuLiAnXia"
              @pointermove="chuLiYiDong"
              @pointerup="chuLiSongKai"
              @pointercancel="chuLiQuXiao"
            >
              {{ 待机按钮文案 }}
            </button>
          </div>
        </Transition>
      </div>
      <button
        ref="zhanKaiAnRef"
        type="button"
        class="zhan-kai-anniu"
        :class="{ 'ke-jian': 可收起 }"
        :aria-label="zhanKai ? shouQiBiaoTi : zhanKaiBiaoTi"
        :aria-hidden="!可收起"
        :tabindex="可收起 ? 0 : -1"
        :title="zhanKai ? shouQiBiaoTi : zhanKaiBiaoTi"
        data-testid="zhan-kai-anniu"
        @pointerdown.prevent
        @click="emit('qie-huan-zhan-kai')"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          class="zhan-kai-tubiao"
        >
          <g class="zhan-kai-hua" :class="{ 'zhan-kai-hua--shou': zhanKai }">
            <path d="M6 10.2 12 4.6l6 5.6" />
          </g>
          <g class="zhan-kai-hua" :class="{ 'zhan-kai-hua--shou': zhanKai }">
            <path d="M6 13.8l6 5.6 6-5.6" />
          </g>
        </svg>
      </button>
      <button
        type="button"
        class="biaoqing-anniu"
        :class="{ huoyue: biaoQingHuoyue }"
        :title="biaoQingBiaoTi"
        :aria-label="biaoQingBiaoTi"
        :aria-expanded="biaoQingHuoyue"
        data-testid="biaoqing-anniu"
        @pointerdown.prevent
        @click="emit('dian-ji-biao-qing')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>
      </button>
      <button
        v-if="!shiShouJi"
        type="button"
        class="fasong-anniu"
        :disabled="!keFaSong"
        data-testid="fasong-anniu"
        @click="emit('fa-song')"
      >
        {{ faSongWenZi }}
      </button>
      <div v-if="shiShouJi" class="shou-ji-cao-wei">
        <button
          v-if="youNeiRong"
          type="button"
          class="fasong-anniu shou-ji-fasong-anniu"
          :disabled="!keFaSong"
          data-testid="fasong-anniu"
          @click="emit('fa-song')"
        >
          {{ faSongWenZi }}
        </button>
        <button
          v-else
          type="button"
          class="gengduo-plus-anniu"
          :class="{ huoyue: gengDuoHuoyue }"
          :title="gengDuoBiaoTi"
          :aria-label="gengDuoBiaoTi"
          :aria-expanded="gengDuoHuoyue"
          data-testid="gengduo-anniu"
          @pointerdown.prevent
          @click.stop="emit('dian-ji-geng-duo')"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>
      <button
        v-else
        type="button"
        class="gengduo-plus-anniu"
        :class="{ huoyue: gengDuoHuoyue }"
        :title="gengDuoBiaoTi"
        :aria-label="gengDuoBiaoTi"
        :aria-expanded="gengDuoHuoyue"
        data-testid="gengduo-anniu"
        @pointerdown.prevent
        @click.stop="emit('dian-ji-geng-duo')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { huoQuJiaoHuLaiYuan, sheZhiJiaoHuLaiYuan, 录音交互方式, 预测触摸设备 } from '@/utils/录音交互'

const props = withDefaults(
  defineProps<{
    keFaSong?: boolean
    faSongWenZi: string
    luYinBiaoTi: string
    biaoQingBiaoTi: string
    gengDuoBiaoTi: string
    zhanKaiBiaoTi: string
    shouQiBiaoTi: string
    luYinHuoyue?: boolean
    biaoQingHuoyue?: boolean
    gengDuoHuoyue?: boolean
    luYinDaiJi?: boolean
    luYinZhong?: boolean
    zhanKai?: boolean
    keZhanKai?: boolean
    shiShouJi?: boolean
    youNeiRong?: boolean
    xianShiTiJi?: boolean
    tiJiHuoyue?: boolean
    tiJiBiaoTi?: string
  }>(),
  {
    keFaSong: false,
    luYinHuoyue: false,
    biaoQingHuoyue: false,
    gengDuoHuoyue: false,
    luYinDaiJi: false,
    luYinZhong: false,
    zhanKai: false,
    keZhanKai: false,
    shiShouJi: false,
    youNeiRong: false,
    xianShiTiJi: false,
    tiJiHuoyue: false,
    tiJiBiaoTi: '',
  },
)

const 待机按钮文案 = computed(() => {
  const laiYuan = huoQuJiaoHuLaiYuan() ?? (预测触摸设备() ? 'anZhu' : 'dianJi')
  return laiYuan === 'anZhu'
    ? huoQuFanYi('duoMeiTi', 'anZhuShuoHua')
    : huoQuFanYi('duoMeiTi', 'dianJiShuoHua')
})

const zhanKaiAnRef = ref<HTMLButtonElement | null>(null)

const 可收起 = computed(() => props.keZhanKai && !props.luYinDaiJi && !props.luYinZhong)

watch(可收起, (ke) => {
  if (ke) return
  if (zhanKaiAnRef.value && document.activeElement === zhanKaiAnRef.value) {
    zhanKaiAnRef.value.blur()
  }
})

const emit = defineEmits<{
  (e: 'dian-ji-lu-yin'): void
  (e: 'zhunBei', shiJian: PointerEvent): void
  (e: 'kaiShi'): void
  (e: 'yiDong', shiJian: PointerEvent): void
  (e: 'songKai'): void
  (e: 'quXiao'): void
  (e: 'dian-ji-biao-qing'): void
  (e: 'dian-ji-geng-duo'): void
  (e: 'dian-ji-ti-ji'): void
  (e: 'fa-song'): void
  (e: 'qie-huan-zhan-kai'): void
}>()

const 按住中 = { zhi: false }
let 松手监听: (() => void) | null = null
let 取消监听: (() => void) | null = null

function 摘收尾监听(): void {
  if (松手监听) {
    window.removeEventListener('pointerup', 松手监听)
    松手监听 = null
  }
  if (取消监听) {
    window.removeEventListener('pointercancel', 取消监听)
    取消监听 = null
  }
}

function 挂收尾监听(): void {
  摘收尾监听()
  const 收尾 = (shiFouSongKai: boolean): void => {
    const 按住过 = 按住中.zhi
    按住中.zhi = false
    摘收尾监听()
    if (!按住过) return
    if (shiFouSongKai) emit('songKai')
    else emit('quXiao')
  }
  松手监听 = () => 收尾(true)
  取消监听 = () => 收尾(false)
  window.addEventListener('pointerup', 松手监听)
  window.addEventListener('pointercancel', 取消监听)
}

onBeforeUnmount(摘收尾监听)

function chuLiAnXia(shiJian: PointerEvent): void {
  sheZhiJiaoHuLaiYuan(shiJian)
  if (录音交互方式(shiJian) !== 'anZhu') {
    emit('zhunBei', shiJian)
    return
  }
  按住中.zhi = true
  挂收尾监听()
  emit('kaiShi')
}

function chuLiYiDong(shiJian: PointerEvent): void {
  if (!按住中.zhi) return
  emit('yiDong', shiJian)
}

function chuLiSongKai(): void {
  if (!按住中.zhi) return
  按住中.zhi = false
  摘收尾监听()
  emit('songKai')
}

function chuLiQuXiao(): void {
  if (!按住中.zhi) return
  按住中.zhi = false
  摘收尾监听()
  emit('quXiao')
}
</script>

<style scoped>
.shuru-rongqi {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--jiange-xiao);
}

.shuru-cao-kong-hang {
  display: flex;
  align-items: flex-end;
  flex-wrap: nowrap;
  gap: var(--jiange-xiao);
  min-width: 0;
}

.yuyin-anniu,
.tiji-anniu,
.biaoqing-anniu,
.gengduo-plus-anniu {
  position: relative;
  width: var(--shuru-tubiao-chicun);
  height: var(--shuru-tubiao-chicun);
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: var(--shuru-fu-anniu-se);
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
}

.tiji-tubiao {
  font-size: var(--shuru-tubiao-glyph-chicun);
  font-weight: 500;
  line-height: 1;
}

.yuyin-anniu svg,
.biaoqing-anniu svg,
.gengduo-plus-anniu svg {
  width: var(--shuru-tubiao-glyph-chicun);
  height: var(--shuru-tubiao-glyph-chicun);
}

.yuyin-anniu::before,
.tiji-anniu::before,
.biaoqing-anniu::before,
.gengduo-plus-anniu::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--shuru-anniu-re-ku);
  height: var(--shuru-anniu-re-ku);
  transform: translate(-50%, -50%);
}

.yuyin-anniu.huoyue,
.tiji-anniu.huoyue,
.biaoqing-anniu.huoyue,
.gengduo-plus-anniu.huoyue {
  color: var(--zhuse);
}

.zhan-kai-anniu {
  position: relative;
  display: flex;
  visibility: hidden;
  width: var(--shuru-zhan-kai-kuan-du);
  min-width: var(--shuru-zhan-kai-kuan-du);
  height: var(--shuru-kongzhi-gao-du);
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: var(--shuru-fu-anniu-se);
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition:
    background-color var(--dongxiao-biaozhun) ease,
    color var(--dongxiao-biaozhun) ease;
}

.zhan-kai-anniu::before {
  content: '';
  position: absolute;
  top: calc(var(--jiange-4) * -1);
  bottom: calc(var(--jiange-4) * -1);
  left: 0;
  right: 0;
}

.zhan-kai-anniu.ke-jian {
  visibility: visible;
}

.zhan-kai-anniu.ke-jian:hover {
  background: color-mix(in srgb, var(--shuru-fu-anniu-se) 12%, transparent);
  color: var(--wenben-zhuse);
}

.zhan-kai-anniu svg {
  width: var(--shuru-zhan-kai-tubiao);
  height: var(--shuru-zhan-kai-tubiao);
}

.zhan-kai-hua {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform var(--moshi-kapian-dong-xiao) var(--quxian-tan-chu);
}

.zhan-kai-hua--shou {
  transform: rotate(180deg);
}

@media (prefers-reduced-motion: reduce) {
  .zhan-kai-hua {
    transition: none;
  }
}

.yuyin-zhunbei-waike {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: var(--shuru-tiao-zong-gao);
  border: var(--shuru-kuang-biankuang) solid var(--shuru-quyu-biankuang);
  border-radius: var(--shuru-kuang-yuanjiao);
  background: var(--liaotian-shuru-beijing);
  box-sizing: border-box;
}

.yuyin-zhunbei-an {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--shuru-kuang-shang-xia-neidian) var(--shuru-kuang-zuo-you-neidian);
  border: none;
  border-radius: var(--shuru-kuang-yuanjiao);
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: var(--shuru-kuang-zihao);
  font-weight: 400;
  line-height: var(--shuru-kuang-hangao);
  letter-spacing: 0.12em;
  box-sizing: border-box;
  cursor: pointer;
  touch-action: none;
  user-select: none;
  transition:
    transform var(--moshi-kapian-dong-xiao) var(--quxian-tan-chu),
    filter var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun);
}

.shuru-neirong-cao {
  position: relative;
  display: flex;
  align-items: flex-end;
  flex: 1;
  min-width: 0;
}

.shuru-zhuti-qu {
  position: relative;
  display: flex;
  align-items: flex-end;
  flex: 1;
  min-width: 0;
}

:global(.shuru-rongqi .shuru-zhuti-qu .shuru-kuang-waike) {
  background: var(--liaotian-shuru-beijing);
}

.shuru-qie-huan-enter-active,
.shuru-qie-huan-leave-active {
  transition:
    opacity var(--dongxiao-biaozhun) var(--quxian-tan-chu),
    transform var(--dongxiao-biaozhun) var(--quxian-tan-chu);
}

.shuru-qie-huan-leave-active {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  max-height: 100%;
  overflow: hidden;
  pointer-events: none;
}

.shuru-qie-huan-enter-from {
  opacity: 0;
  transform: translateY(4px) scale(0.98);
}

.shuru-qie-huan-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .shuru-qie-huan-enter-active,
  .shuru-qie-huan-leave-active {
    transition: none;
  }

  .shuru-qie-huan-enter-from,
  .shuru-qie-huan-leave-to {
    opacity: 1;
    transform: none;
  }
}

.yuyin-zhunbei-an:active {
  transform: scale(0.985);
  filter: brightness(0.96);
}

.shou-ji-cao-wei {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: var(--shuru-shou-ji-cao-kuan-du);
  min-width: var(--shuru-shou-ji-cao-kuan-du);
  flex-shrink: 0;
}

.shou-ji-fasong-anniu {
  width: 100%;
  min-width: 0;
  padding: 0 var(--jiange-xiao);
}

.fasong-anniu {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--shuru-kongzhi-gao-du);
  padding: 0 var(--shuru-fasong-neidian);
  border: none;
  min-width: var(--shuru-anniu-re-ku);
  line-height: 1;
  flex-shrink: 0;
  background: var(--liaotian-fasong-beijing);
  color: var(--fasong-anniu-wenben);
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: filter var(--dongxiao-biaozhun) ease;
}

.fasong-anniu::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 100%;
  height: var(--shuru-anniu-re-ku);
  transform: translate(-50%, -50%);
}

@media (hover: hover) {
  .fasong-anniu:hover:not(:disabled) {
    filter: brightness(1.08);
  }
}

.fasong-anniu:disabled {
  background: var(--liaotian-fasong-beijing);
  color: var(--fasong-anniu-wenben);
  cursor: not-allowed;
  filter: brightness(var(--fasong-anniu-jinyong-liang-du));
}

@media (max-width: 360px) {
  .shuru-rongqi,
  .shuru-cao-kong-hang {
    gap: var(--jiange-4);
  }

  .shou-ji-cao-wei {
    width: var(--shuru-zhaikuan-fasong-kuan);
    min-width: var(--shuru-zhaikuan-fasong-kuan);
  }
}
</style>
