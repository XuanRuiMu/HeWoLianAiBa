<template>
  <Teleport to="body">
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
    <div v-else class="luyin-huifan-ceng" @click="emit('guanBi')">
      <div class="luyin-nei-rong" @click.stop>
        <div class="luyin-bo-xing-qi-pao" :class="{ 'yao-qu-xiao': anZhuMoShi && luYinShangHuaQuXiao }">
          <span class="luyin-bo-xing-zu" aria-hidden="true">
            <span
              v-for="(qiangDu, xuHao) in luYinBoXing"
              :key="xuHao"
              class="luyin-bo-xing-tiao luyin-dianping-tiao"
              :style="{ height: yinBoGaoDu(qiangDu) }"
            />
          </span>
          <span
            v-if="anZhuMoShi"
            class="luyin-zhuan-wen-zi-an"
            :class="{ 'huo-yue': luYinHuaDongZhuanWenZi }"
          >{{ huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi') }}</span>
        </div>
        <span class="luyin-jishi">{{ luYinMiao }}s</span>
        <p class="luyin-fa-song-ti-shi">
          {{ anZhuMoShi ? huoQuFanYi('duoMeiTi', 'songKaiFaYuYin') : huoQuFanYi('duoMeiTi', 'dianJiJieShuFaSong') }}
        </p>
        <div class="luyin-caozuo-hang">
          <button
            type="button"
            class="luyin-caozuo-an quxiao luyin-qu-xiao-an"
            :class="{ 'huo-yue': anZhuMoShi && luYinShangHuaQuXiao }"
            @click="emit('quXiao')"
          >{{ huoQuFanYi('duoMeiTi', 'quXiaoLuYin') }}</button>
          <button
            type="button"
            class="luyin-caozuo-an zhuanwenzi"
            :class="{ 'huo-yue': anZhuMoShi && luYinHuaDongZhuanWenZi }"
            @click="emit('zhuanWenZi')"
          >{{ huoQuFanYi('duoMeiTi', 'zhuanWenZi') }}</button>
        </div>
      </div>
      <button
        type="button"
        class="luyin-anzhu-an"
        :class="anZhuLeiMing"
        aria-hidden="true"
        tabindex="-1"
        @pointerdown.prevent="chuLiAnXia"
        @pointermove="chuLiYiDong"
        @pointerup.prevent="chuLiSongKai"
        @pointercancel="chuLiQuXiao"
      >{{ anZhuWenAn }}</button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { 录音交互方式, 预测触摸设备, huoQuJiaoHuLaiYuan, sheZhiJiaoHuLaiYuan } from '@/utils/录音交互'

const shuXing = defineProps<{
  luYinMoShi: boolean
  luYinZhong: boolean
  luYinShangHuaQuXiao: boolean
  luYinHuaDongZhuanWenZi?: boolean
  luYinBoXing: number[]
  luYinMiao: number
}>()

const emit = defineEmits<{
  (e: 'zhunBei', shiJian: PointerEvent): void
  (e: 'kaiShi'): void
  (e: 'dianJi'): void
  (e: 'yiDong', shiJian: PointerEvent): void
  (e: 'songKai'): void
  (e: 'quXiao'): void
  (e: 'zhuanWenZi'): void
  (e: 'guanBi'): void
}>()

const anZhuMoShi = ref(预测触摸设备())
const juTiZaiLuYin = ref(false)
const zaiLuYin = computed(() => Boolean(shuXing.luYinZhong || juTiZaiLuYin.value))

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

const anZhuLeiMing = computed(() => ({
  'yao-quxiao': anZhuMoShi.value && shuXing.luYinShangHuaQuXiao,
  'zhuan-wen-zi':
    anZhuMoShi.value && Boolean(shuXing.luYinHuaDongZhuanWenZi) && !shuXing.luYinShangHuaQuXiao,
}))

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
  if (!anZhuMoShi.value) return
  emit('yiDong', shiJian)
}

function chuLiSongKai(): void {
  if (!anZhuMoShi.value) return
  juTiZaiLuYin.value = false
  emit('songKai')
}

function chuLiQuXiao(): void {
  if (!anZhuMoShi.value) return
  juTiZaiLuYin.value = false
  emit('quXiao')
}

function yinBoGaoDu(qiangDu: number): string {
  const biLi = Math.max(0.08, Math.min(1, Number(qiangDu) || 0))
  return `${Math.round(biLi * 100)}%`
}
</script>

<style scoped>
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
  position: fixed;
  inset: 0;
  z-index: var(--ceng-shouquan);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(var(--jiange-da) * 3);
  padding: calc(var(--anquan-quyu-shang) + var(--jiange-da)) var(--jiange-da)
    calc(var(--anquan-quyu-xia) + var(--jiange-da));
  background: var(--zhezhao-beijing);
  box-sizing: border-box;
  touch-action: none;
}

.luyin-nei-rong {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-zhong);
  width: min(100%, calc(var(--jiange-da) * 17 + var(--jiange-12)));
  pointer-events: none;
}

.luyin-bo-xing-qi-pao {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-xiao);
  min-width: min(58vw, calc(var(--jiange-da) * 8 + var(--jiange-xiao)));
  height: calc(var(--jiange-da) * 3 + var(--jiange-4));
  padding: var(--jiange-xiao) var(--jiange-da);
  border-radius: var(--yuanjiao-da);
  background: var(--chenggong-yanse);
  color: #072b18;
  box-shadow: 0 var(--jiange-10) calc(var(--jiange-da) + var(--jiange-4)) rgba(0, 0, 0, 0.24);
  transition:
    background var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun),
    transform var(--moshi-kapian-dong-xiao) var(--quxian-huan-ying);
}

.luyin-bo-xing-qi-pao::after {
  content: '';
  position: absolute;
  bottom: calc(var(--jiange-10) * -1);
  left: 50%;
  width: 0;
  height: 0;
  transform: translateX(-50%);
  border-left: var(--jiange-10) solid transparent;
  border-right: var(--jiange-10) solid transparent;
  border-top: var(--jiange-10) solid var(--chenggong-yanse);
}

.luyin-bo-xing-qi-pao.yao-qu-xiao {
  background: var(--cuowu-yanse);
  color: #3b0d0d;
  transform: scale(0.96);
}

.luyin-bo-xing-qi-pao.yao-qu-xiao::after {
  border-top-color: var(--cuowu-yanse);
}

.luyin-bo-xing-zu {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-2);
  width: 100%;
  height: calc(var(--jiange-zhong) * 2 + var(--jiange-2));
}

.luyin-dianping-tiao {
  width: var(--jiange-3);
  min-height: var(--jiange-3);
  border-radius: var(--yuanjiao-da);
  background: currentColor;
  opacity: 0.82;
  transition: height var(--moshi-kapian-dong-xiao) linear;
}

.luyin-zhuan-wen-zi-an {
  color: inherit;
  font-size: var(--ziti-xiao);
  opacity: 0.7;
}

.luyin-zhuan-wen-zi-an.huo-yue {
  opacity: 1;
  font-weight: 600;
}

.luyin-jishi {
  color: var(--fasong-anniu-wenben);
  font-size: var(--ziti-da);
  text-shadow: 0 var(--jiange-1) var(--jiange-xiao) rgba(0, 0, 0, 0.6);
}

.luyin-fa-song-ti-shi {
  margin: var(--jiange-6) 0 0;
  color: var(--fasong-anniu-wenben);
  font-size: var(--ziti-da);
  letter-spacing: 0.08em;
  text-align: center;
  text-shadow: 0 var(--jiange-1) var(--jiange-xiao) rgba(0, 0, 0, 0.6);
}

.luyin-caozuo-hang {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: var(--jiange-10);
  width: 100%;
  pointer-events: auto;
}

.luyin-caozuo-an {
  flex: 1;
  min-height: calc(var(--jiange-da) * 3 + var(--jiange-4) + var(--jiange-2));
  padding: var(--jiange-xiao) var(--jiange-zhong);
  border: var(--jiange-1) solid var(--tanchuang-biankuang);
  border-radius: var(--yuanjiao-da);
  background: var(--tanchuang-beijing);
  color: var(--tanchuang-biaoti);
  font-size: var(--ziti-zhong);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  backdrop-filter: var(--boli-mohu);
  transition:
    transform var(--moshi-kapian-dong-xiao) var(--quxian-tan-chu),
    background var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun),
    border-color var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun);
}

.luyin-caozuo-an:active,
.luyin-caozuo-an.huo-yue {
  transform: scale(0.97);
  background: var(--chenggong-yanse);
  color: var(--fasong-anniu-wenben);
  border-color: var(--chenggong-yanse);
}

.luyin-anzhu-an {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  border: none;
  padding: 0;
  background: transparent;
  color: transparent;
  opacity: 0;
  touch-action: none;
  z-index: var(--jiange-1);
}

@media (orientation: landscape) and (max-height: 520px) {
  .luyin-huifan-ceng {
    gap: var(--jiange-zhong);
    flex-direction: row;
    justify-content: space-evenly;
  }

  .luyin-nei-rong {
    width: min(46%, calc(var(--jiange-da) * 13 + var(--jiange-xiao)));
  }

  .luyin-bo-xing-qi-pao {
    min-width: 0;
    width: 100%;
    height: calc(var(--jiange-da) * 2 + var(--jiange-xiao) + var(--jiange-4));
  }

  .luyin-caozuo-hang {
    width: min(46%, calc(var(--jiange-da) * 13 + var(--jiange-xiao)));
  }

  .luyin-caozuo-an {
    min-height: calc(var(--jiange-da) * 2 + var(--jiange-xiao) + var(--jiange-xiao));
  }
}

@media (min-width: 768px) {
  .luyin-nei-rong,
  .luyin-caozuo-hang {
    width: calc(var(--jiange-da) * 17 + var(--jiange-12));
  }
}
</style>
