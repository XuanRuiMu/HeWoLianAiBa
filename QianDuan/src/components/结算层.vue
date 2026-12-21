<template>
  <Teleport to="body">
    <Transition name="jiesuan-li-chang" @after-leave="离场收尾">
    <div
      v-if="当前结算"
      class="jiesuan-ceng"
      :class="{ 'jiesuan-ceng--pu': 已铺墨, 'jiesuan-ceng--tan': 已展开 }"
      :style="层样式"
      data-testid="jie-suan-ceng"
    >
      <div class="jiesuan-mo" aria-hidden="true">
        <i
          v-for="序 in 3"
          :key="序"
          :class="'jiesuan-mo-dian jiesuan-mo-dian--' + 序"
          :style="{ background: 墨色 }"
        />
      </div>
      <div
        v-if="已展开"
        class="jiesuan-ka"
        role="dialog"
        aria-modal="true"
        aria-labelledby="jiesuan-biaoti"
        data-testid="jie-suan-tan-chuang"
        @keydown.esc.stop.prevent
        @keydown.tab="yaoZhuJiaoDian"
      >
        <p class="jiesuan-yin" :class="当前结算.tong_guan ? 'sheng' : 'bai'">
          {{ 当前结算.tong_guan ? huoQuFanYi('liaoTian', 'jieSuanBiaoTiShengLi') : huoQuFanYi('liaoTian', 'jieSuanBiaoTiShiBai') }}
        </p>
        <h2 id="jiesuan-biaoti" class="jiesuan-biaoti">
          {{ 当前结算.tong_guan ? huoQuFanYi('liaoTian', 'gongXiTongGuan') : huoQuFanYi('liaoTian', 'gongLueShiBai') }}
        </h2>
        <p class="jiesuan-wenan" data-testid="jie-suan-wen-an">{{ 当前结算.wen_an }}</p>
        <div class="jiesuan-zha" data-testid="jie-suan-zha-xing">
          <span class="jiesuan-zha-biaoqian">{{ huoQuFanYi('liaoTian', 'jieSuanZhaXingJieXiao') }}</span>
          <span class="jiesuan-zha-zhi" :class="{ 'shi-zha': 当前结算.zha_xing }">
            {{ 当前结算.zha_xing ? huoQuFanYi('liaoTian', 'jieSuanZhaXingShi') : huoQuFanYi('liaoTian', 'jieSuanZhaXingFei') }}
          </span>
        </div>
        <div class="jiesuan-anniu-zu">
          <button
            ref="zhuAnniu"
            type="button"
            class="jiesuan-anniu jiesuan-anniu--zhu"
            data-testid="jie-suan-qu-fupan"
            @click="faChu('qu-fu-pan')"
          >
            {{ huoQuFanYi('liaoTian', 'jieSuanQuFuPan') }}
          </button>
          <button
            type="button"
            class="jiesuan-anniu"
            data-testid="jie-suan-qu-zhan-ji"
            @click="faChu('qu-zhan-ji')"
          >
            {{ huoQuFanYi('liaoTian', 'chaKanZhanJi') }}
          </button>
          <button
            type="button"
            class="jiesuan-anniu"
            data-testid="jie-suan-hui-shou-ye"
            @click="faChu('hui-shou-ye')"
          >
            {{ huoQuFanYi('liaoTian', 'fanHuiShouYe') }}
          </button>
        </div>
      </div>
    </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { 取配色 } from '@/components/页面过渡/过渡渲染'
import { 使用主题仓库, 浅色值 } from '@/stores/主题'
import { jianShaoDongXiaoGuo } from '@/utils/动效偏好'
import type { JieSuanZhuangTai } from '@/stores/聊天'

const props = defineProps<{ jieSuan: JieSuanZhuangTai | null; boDongHua: boolean }>()
const 当前结算 = ref<JieSuanZhuangTai | null>(null)
const 发出 = defineEmits<{
  (shiJian: 'qu-fu-pan' | 'qu-zhan-ji' | 'hui-shou-ye'): void
}>()

const 墨色 = computed(() => 取配色(使用主题仓库().dangQianZhuti === 浅色值).带)
const 墨径 = ref(0)
const 层样式 = computed(() => ({
  background: 已展开.value ? 'var(--zhezhao-beijing)' : 'transparent',
  '--jiesuan-mo-jing': `${墨径.value}px`,
}))
const 已铺墨 = ref(false)
const 已展开 = ref(false)
const 主按钮 = ref<HTMLButtonElement | null>(null)
let 定时: ReturnType<typeof setTimeout> | null = null
let 定时二: ReturnType<typeof setTimeout> | null = null

const 铺墨毫秒 = 16
const 停留毫秒 = 980
const 墨径倍率 = 1.06

function 清理(): void {
  if (定时 !== null) clearTimeout(定时)
  if (定时二 !== null) clearTimeout(定时二)
  定时 = null
  定时二 = null
}

function 量墨径(): void {
  if (typeof window === 'undefined') return
  const 宽 = window.innerWidth || 0
  const 高 = window.innerHeight || 0
  if (宽 <= 0 || 高 <= 0) return
  墨径.value = Math.ceil(Math.hypot(宽, 高) * 墨径倍率)
}

function 启幕(): void {
  清理()
  量墨径()
  if (!props.boDongHua || jianShaoDongXiaoGuo()) {
    已铺墨.value = false
    已展开.value = true
    void nextTick(() => 主按钮.value?.focus())
    return
  }
  已铺墨.value = false
  已展开.value = false
  定时 = setTimeout(() => {
    已铺墨.value = true
  }, 铺墨毫秒)
  定时二 = setTimeout(() => {
    已展开.value = true
    void nextTick(() => 主按钮.value?.focus())
  }, 停留毫秒)
}

function faChu(shiJian: 'qu-fu-pan' | 'qu-zhan-ji' | 'hui-shou-ye'): void {
  发出(shiJian)
}

function yaoZhuJiaoDian(shiJian: KeyboardEvent): void {
  const 卡 = (shiJian.currentTarget as HTMLElement | null) ?? null
  if (!卡) return
  const 按钮 = Array.from(卡.querySelectorAll<HTMLButtonElement>('button'))
  if (按钮.length === 0) return
  const 首 = 按钮[0]
  const 末 = 按钮[按钮.length - 1]
  if (shiJian.shiftKey && document.activeElement === 首) {
    shiJian.preventDefault()
    末.focus()
    return
  }
  if (!shiJian.shiftKey && document.activeElement === 末) {
    shiJian.preventDefault()
    首.focus()
  }
}

watch(
  () => 已展开.value,
  (kai) => {
    if (kai) void nextTick(() => 主按钮.value?.focus())
  },
)

function 离场收尾(): void {
  清理()
  已铺墨.value = false
  已展开.value = false
}

watch(
  () => props.jieSuan,
  (jieSuan) => {
    if (!jieSuan) {
      当前结算.value = null
      return
    }
    当前结算.value = jieSuan
    启幕()
  },
  { immediate: true },
)
onBeforeUnmount(清理)
</script>

<style scoped>
.jiesuan-ceng {
  position: fixed;
  inset: 0;
  z-index: var(--ceng-jiesuan);
  display: grid;
  place-items: center;
  padding: var(--jiange-zhong);
  transition: background var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
  overflow: hidden;
}

.jiesuan-mo {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: opacity var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.jiesuan-ceng--tan .jiesuan-mo {
  opacity: 0;
}

.jiesuan-mo-dian {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(var(--jiesuan-mo-jing, 140vmax) * var(--mo-bei-shu, 1));
  height: calc(var(--jiesuan-mo-jing, 140vmax) * var(--mo-bei-shu, 1));
  border-radius: 46% 54% 58% 42%;
  transform: translate(-50%, -50%) scale(0);
  will-change: transform;
}

.jiesuan-mo-dian--1 {
  --mo-bei-shu: 1;
}

.jiesuan-mo-dian--2 {
  --mo-bei-shu: 0.78;
  top: 58%;
  left: 43%;
}

.jiesuan-mo-dian--3 {
  --mo-bei-shu: 0.56;
  top: 44%;
  left: 57%;
}

.jiesuan-ceng--pu .jiesuan-mo-dian--1 {
  animation: jiesuan-po-1 0.62s var(--quxian-biao-zhun) forwards;
}

.jiesuan-ceng--pu .jiesuan-mo-dian--2 {
  animation: jiesuan-po-2 0.54s var(--quxian-biao-zhun) forwards;
}

.jiesuan-ceng--pu .jiesuan-mo-dian--3 {
  animation: jiesuan-po-3 0.48s var(--quxian-biao-zhun) forwards;
}

@keyframes jiesuan-po-1 {
  from {
    transform: translate(-50%, -50%) scale(0) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) scale(1) rotate(12deg);
  }
}

@keyframes jiesuan-po-2 {
  from {
    transform: translate(-50%, -50%) scale(0) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) scale(1) rotate(-9deg);
  }
}

@keyframes jiesuan-po-3 {
  from {
    transform: translate(-50%, -50%) scale(0) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) scale(1) rotate(6deg);
  }
}

.jiesuan-ka {
  position: relative;
  width: min(88vw, 420px);
  max-height: calc(100dvh - var(--jiange-da) * 2);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-zhong);
  padding: var(--jiange-da);
  border: 1.5px solid var(--tanchuang-biankuang);
  border-radius: var(--yuanjiao-da);
  background: var(--tanchuang-beijing);
  box-shadow: var(--tanchuang-yinying);
  color: var(--wenben-zhuse);
  animation: jiesuan-ka-ru 0.28s var(--quxian-tan-chu) both;
}

@keyframes jiesuan-ka-ru {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.jiesuan-yin {
  margin: 0;
  font-size: var(--ziti-xiao);
  letter-spacing: 0.16em;
  color: var(--wenben-tishi);
}

.jiesuan-yin.sheng {
  color: var(--chenggong-yanse);
}

.jiesuan-yin.bai {
  color: var(--wenben-tishi);
}

.jiesuan-biaoti {
  margin: 0;
  font-size: var(--ziti-da);
  font-weight: 600;
  line-height: 1.35;
  color: var(--tanchuang-biaoti);
}

.jiesuan-wenan {
  margin: 0;
  font-size: var(--ziti-zhong);
  line-height: 1.7;
  color: var(--wenben-ciuse);
}

.jiesuan-zha {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  padding: var(--jiange-xiao) var(--jiange-zhong);
  border-radius: var(--yuanjiao-zhong);
  background: var(--tanchuang-fanhui-beijing);
}

.jiesuan-zha-biaoqian {
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
}

.jiesuan-zha-zhi {
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.jiesuan-zha-zhi.shi-zha {
  color: var(--cuowu-yanse);
}

.jiesuan-anniu-zu {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-12);
}

.jiesuan-anniu {
  flex: 1 1 30%;
  min-height: 44px;
  padding: 0 var(--jiange-zhong);
  border-radius: var(--yuanjiao-zhong);
  border: 1px solid var(--biankuang-yanse);
  background: var(--tanchuang-fanhui-beijing);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-zhong);
  cursor: pointer;
}

.jiesuan-anniu--zhu {
  background: var(--zhuse);
  border-color: transparent;
  color: var(--xiaoxi-yonghu-wenben);
}

.jiesuan-anniu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

@media (max-width: 480px) {
  .jiesuan-anniu {
    flex: 1 1 100%;
  }
}

.jiesuan-ceng.jiesuan-li-chang-leave-active {
  transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
}

.jiesuan-ceng.jiesuan-li-chang-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .jiesuan-mo-dian {
    animation: none !important;
    transform: translate(-50%, -50%) scale(1);
  }

  .jiesuan-ka {
    animation: none;
  }
}
</style>
