<template>
  <label class="gou-xuan-biao-qian">
    <CheckboxRoot
      class="gou-xuan-kuang"
      :class="dangLei"
      :model-value="neiBuZhi"
      :disabled="禁用"
      :id="标识 || undefined"
      :aria-label="keJianWenAn"
      @update:model-value="chuLiGengXin"
    >
      <CheckboxIndicator
        class="gou-xuan-zhi-shi"
        :transition="gouHuaGuoDu"
        :exit-transition="gouHuaGuoDu"
      >
        <svg class="gou-xuan-gou" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="currentColor"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </CheckboxIndicator>
    </CheckboxRoot>
    <span v-if="文案 || $slots.default" class="gou-xuan-wen-an"><slot>{{ 文案 }}</slot></span>
  </label>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CheckboxIndicator, CheckboxRoot } from '@animate-ui/vue/primitives/reka-ui'
import { jianShaoDongXiaoGuo } from '@/utils/动效偏好'

const 模型值 = defineModel<boolean>('模型值', { default: false })

const props = withDefaults(
  defineProps<{
    档?: 'lan' | 'fen' | 'auto'
    文案?: string
    不确定?: boolean
    标识?: string
    禁用?: boolean
    标签?: string
  }>(),
  {
    档: 'auto',
    文案: '',
    不确定: false,
    标识: '',
    禁用: false,
    标签: '',
  },
)

const jianShaoDongXiao = ref(jianShaoDongXiaoGuo())
let dongXiaoMeiTiChaXun: MediaQueryList | null = null

function chuLiDongXiaoMeiTiBianGeng(shiJian: MediaQueryListEvent): void {
  jianShaoDongXiao.value = shiJian.matches
}

onMounted(() => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
  dongXiaoMeiTiChaXun = window.matchMedia('(prefers-reduced-motion: reduce)')
  jianShaoDongXiao.value = dongXiaoMeiTiChaXun.matches
  dongXiaoMeiTiChaXun.addEventListener?.('change', chuLiDongXiaoMeiTiBianGeng)
})

onBeforeUnmount(() => {
  dongXiaoMeiTiChaXun?.removeEventListener?.('change', chuLiDongXiaoMeiTiBianGeng)
  dongXiaoMeiTiChaXun = null
})

const gouHuaGuoDu = computed(() =>
  jianShaoDongXiao.value
    ? { duration: 0 }
    : { duration: 0.5, delay: 0, ease: [0, 0, 0.58, 1] as [number, number, number, number] },
)

const gouXuanCiShu = ref(模型值.value ? 1 : 0)

watch(模型值, (xinZhi, jiuZhi) => {
  if (!jiuZhi && xinZhi) gouXuanCiShu.value += 1
})

const dang = computed(() => {
  if (props.档 !== 'auto') return props.档
  return gouXuanCiShu.value % 2 === 0 ? 'fen' : 'lan'
})

const dangLei = computed(() => 'gou-xuan-kuang--' + dang.value)

const neiBuZhi = computed<boolean | 'indeterminate'>(() => (props.不确定 ? 'indeterminate' : 模型值.value))

const keJianWenAn = computed(() => props.标签 || props.文案 || undefined)

function chuLiGengXin(zhi: boolean | 'indeterminate'): void {
  模型值.value = zhi === true
}
</script>

<style scoped>
.gou-xuan-biao-qian {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-xiao);
  cursor: pointer;
  user-select: none;
}

.gou-xuan-kuang {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--gou-xuan-chi-cun);
  height: var(--gou-xuan-chi-cun);
  margin: 0;
  padding: 0;
  border: 1.5px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-xiao);
  background: transparent;
  color: var(--gouxuan-lan-gou);
  cursor: pointer;
  transition:
    background-color var(--gouxuan-dongxiao) cubic-bezier(0, 0, 0.58, 1),
    border-color var(--gouxuan-dongxiao) cubic-bezier(0, 0, 0.58, 1);
}

.gou-xuan-kuang::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--shuru-anniu-re-ku);
  height: var(--shuru-anniu-re-ku);
  transform: translate(-50%, -50%);
}

.gou-xuan-kuang--lan {
  color: var(--gouxuan-lan-gou);
}

.gou-xuan-kuang--lan:hover:not(:disabled) {
  border-color: var(--lan-bian);
  background: var(--lan-dan);
}

.gou-xuan-kuang--lan[data-state='checked'],
.gou-xuan-kuang--lan[data-state='indeterminate'] {
  border-color: var(--gouxuan-lan-bian);
  background: var(--gouxuan-lan-di);
}

.gou-xuan-kuang--lan[data-state='checked']:hover:not(:disabled),
.gou-xuan-kuang--lan[data-state='indeterminate']:hover:not(:disabled) {
  border-color: var(--gouxuan-lan-bian);
  background: var(--gouxuan-lan-di);
}

.gou-xuan-kuang--fen {
  color: var(--gouxuan-fen-gou);
}

.gou-xuan-kuang--fen:hover:not(:disabled) {
  border-color: var(--fuse-rou);
  background: var(--fuse-dan);
}

.gou-xuan-kuang--fen[data-state='checked'],
.gou-xuan-kuang--fen[data-state='indeterminate'] {
  border-color: var(--gouxuan-fen-bian);
  background: var(--gouxuan-fen-di);
}

.gou-xuan-kuang--fen[data-state='checked']:hover:not(:disabled),
.gou-xuan-kuang--fen[data-state='indeterminate']:hover:not(:disabled) {
  border-color: var(--gouxuan-fen-bian);
  background: var(--gouxuan-fen-di);
}

.gou-xuan-kuang:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.gou-xuan-kuang:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.gou-xuan-zhi-shi {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.gou-xuan-gou {
  display: block;
  width: 14px;
  height: 14px;
}

.gou-xuan-wen-an {
  font-size: var(--ziti-zhong);
  line-height: 1.5;
  color: var(--wenben-zhuse);
}

@media (prefers-reduced-motion: reduce) {
  .gou-xuan-kuang {
    transition: none;
  }
}
</style>
