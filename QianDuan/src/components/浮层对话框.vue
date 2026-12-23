<template>
  <DialogRoot :open="xianShi" @update:open="chuLiKaiGuan">
    <DialogPortal>
      <DialogOverlay as-child :transition="zheZhaoGuoDu" :exit-transition="zheZhaoGuoDu">
        <div class="fu-ceng-zhe-zhao" @click.self="dianJiZheZhao"></div>
      </DialogOverlay>
      <div class="fu-ceng-dingwei">
        <DialogContent
          as-child
          :transition="neiRongGuoDu"
          :exit-transition="neiRongGuoDu"
          v-bind="miaoShu ? {} : { 'aria-describedby': '' }"
          @open-auto-focus="chuLiZiDongJuJiao"
          @pointer-down-outside="zuZhiWaiBuGuanBi"
        >
          <div
            ref="kuang"
            class="fu-ceng-kuang"
            :class="'fu-ceng-kuang--' + kuan"
            role="dialog"
            aria-modal="true"
            tabindex="-1"
          >
            <div class="fu-ceng-tou">
              <DialogTitle as="h3" class="fu-ceng-biao-ti">{{ biaoTi }}</DialogTitle>
              <button type="button" class="fu-ceng-guan-bi" :aria-label="guanBiWenAn" @click="faChu('guan-bi')">
                ×
              </button>
            </div>
            <DialogDescription v-if="miaoShu" class="fu-ceng-miao-shu">{{ miaoShu }}</DialogDescription>
            <div v-if="$slots.default" class="fu-ceng-nei-rong">
              <slot />
            </div>
            <div v-if="$slots.jiaoBu" class="fu-ceng-jiao-bu">
              <slot name="jiaoBu" />
            </div>
          </div>
        </DialogContent>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from '@animate-ui/vue/primitives/reka-ui'
import { huoQuFanYi } from '@/config/翻译表'

const props = withDefaults(
  defineProps<{
    xianShi: boolean
    biaoTi: string
    miaoShu?: string
    kuan?: 'zhong' | 'da'
    dianJiZheZhaoGuanBi?: boolean
  }>(),
  {
    miaoShu: '',
    kuan: 'zhong',
    dianJiZheZhaoGuanBi: true,
  },
)

const faChu = defineEmits<{
  (shiJian: 'guan-bi'): void
}>()

const kuang = ref<HTMLElement | null>(null)
const guanBiWenAn = huoQuFanYi('tongYong', 'guanBi')

const zheZhaoGuoDu = { duration: 0.26, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] }
const neiRongGuoDu = { duration: 0.26, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }

function chuLiKaiGuan(kai: boolean): void {
  if (!kai) faChu('guan-bi')
}

function dianJiZheZhao(): void {
  if (props.dianJiZheZhaoGuanBi) faChu('guan-bi')
}

function chuLiZiDongJuJiao(shiJian: Event): void {
  shiJian.preventDefault()
  kuang.value?.focus({ preventScroll: true })
}

function zuZhiWaiBuGuanBi(shiJian: Event): void {
  shiJian.preventDefault()
}
</script>

<style scoped>
.fu-ceng-zhe-zhao {
  position: fixed;
  inset: 0;
  z-index: var(--ceng-xieyi);
  background: var(--zhezhao-beijing);
  pointer-events: auto;
}

.fu-ceng-dingwei {
  position: fixed;
  inset: 0;
  z-index: var(--ceng-xieyi);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--jiange-zhong);
  pointer-events: none;
}

.fu-ceng-kuang {
  width: 100%;
  max-height: calc(100dvh - var(--jiange-da) * 2);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  padding: calc(var(--jiange-da) + var(--jiange-4)) var(--jiange-da);
  border: 1.5px solid var(--tanchuang-biankuang);
  border-radius: var(--yuanjiao-da);
  background: var(--tanchuang-beijing);
  box-shadow: var(--tanchuang-yinying);
  color: var(--wenben-zhuse);
  pointer-events: auto;
}

.fu-ceng-kuang--zhong {
  max-width: 440px;
}

.fu-ceng-kuang--da {
  max-width: 640px;
}

.fu-ceng-tou {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--jiange-12);
}

.fu-ceng-biao-ti {
  margin: 0;
  font-size: var(--ziti-da);
  font-weight: 600;
  line-height: 1.35;
  color: var(--tanchuang-biaoti);
}

.fu-ceng-guan-bi {
  flex: none;
  width: var(--wai-guan-re-ku);
  height: var(--wai-guan-re-ku);
  margin: calc(var(--jiange-10) * -1) calc(var(--jiange-12) * -1) 0 0;
  border: none;
  border-radius: var(--yuanjiao-zhong);
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: var(--ziti-da);
  line-height: 1;
  cursor: pointer;
}

.fu-ceng-guan-bi:hover {
  background: var(--tanchuang-fanhui-beijing);
  color: var(--wenben-zhuse);
}

.fu-ceng-guan-bi:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.fu-ceng-miao-shu {
  margin: 0;
  font-size: var(--ziti-zhong);
  line-height: 1.65;
  color: var(--wenben-ciuse);
}

.fu-ceng-nei-rong {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  min-width: 0;
}

.fu-ceng-jiao-bu {
  display: flex;
  justify-content: flex-end;
  gap: var(--jiange-12);
  flex-wrap: wrap;
  padding-top: var(--jiange-4);
}
</style>
