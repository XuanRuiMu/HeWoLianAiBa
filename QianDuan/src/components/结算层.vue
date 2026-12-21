<template>
  <Teleport to="body">
    <Transition name="jiesuan-li-chang" @after-leave="离场收尾">
    <div
      v-if="当前结算"
      class="jiesuan-ceng"
      data-testid="jie-suan-ceng"
    >
      <div class="jiesuan-zhezhao" aria-hidden="true" />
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
            ref="主按钮"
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
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { jianShaoDongXiaoGuo } from '@/utils/动效偏好'
import type { JieSuanZhuangTai } from '@/stores/聊天'

const props = defineProps<{ jieSuan: JieSuanZhuangTai | null; boDongHua: boolean }>()
const 当前结算 = ref<JieSuanZhuangTai | null>(null)
const 发出 = defineEmits<{
  (shiJian: 'qu-fu-pan' | 'qu-zhan-ji' | 'hui-shou-ye'): void
}>()

const 已展开 = ref(false)
const 主按钮 = ref<HTMLButtonElement | null>(null)
let 定时: ReturnType<typeof setTimeout> | null = null

const 压暗毫秒 = 260
const 弹窗进场毫秒 = Math.round(压暗毫秒 * 0.6)

function 清理(): void {
  if (定时 !== null) clearTimeout(定时)
  定时 = null
}

function 启幕(): void {
  清理()
  if (!props.boDongHua || jianShaoDongXiaoGuo()) {
    已展开.value = true
    void nextTick(() => 主按钮.value?.focus())
    return
  }
  已展开.value = false
  定时 = setTimeout(() => {
    已展开.value = true
    void nextTick(() => 主按钮.value?.focus())
  }, 弹窗进场毫秒)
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
  overflow: hidden;
}

.jiesuan-zhezhao {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.66);
  animation: jiesuan-zhezhao-ru var(--dongxiao-man) var(--quxian-biao-zhun) both;
}

@keyframes jiesuan-zhezhao-ru {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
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
  .jiesuan-zhezhao {
    animation: none;
  }

  .jiesuan-ka {
    animation: none;
  }
}
</style>
