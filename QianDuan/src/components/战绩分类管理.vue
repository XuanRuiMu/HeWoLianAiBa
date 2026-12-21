<template>
  <section class="fenlei-guan-li-lan" :aria-busy="caoZuoZhong ? 'true' : 'false'">
    <div class="fenlei-biao-qian-lan">
      <VueDraggable
        :model-value="fenLeiBiaoFuBen"
        :disabled="caoZuoZhong"
        :animation="tuoZhuaiDongHua"
        direction="horizontal"
        :filter="'.fenlei-tu-biao-anniu'"
        :prevent-on-filter="false"
        :ghost-class="拖拽幽灵类名"
        :chosen-class="拖拽选中类名"
        :drag-class="拖拽类名"
        :fallback-class="拖拽类名"
        :force-fallback="true"
        :fallback-on-body="true"
        class="fenlei-tuoyuan-zu"
        role="tablist"
        aria-orientation="horizontal"
        :aria-label="huoQuFanYi('zhanJi', 'fenLeiFenZu')"
        @start="记录拖拽开始"
        @end="记录拖拽结束"
        @update:model-value="onPaiXuGengXin"
      >
        <div
          v-for="(fenLei, suoYin) in fenLeiBiaoFuBen"
          :key="fenLei.id"
          class="fenlei-biao-qian"
          :data-id="fenLei.id"
          :data-jihuo="fenLei.id === dangQianFenLeiId ? 'true' : 'false'"
          @click="qieHuan(fenLei.id)"
        >
          <button
            type="button"
            class="fenlei-biao-qian-an-niu"
            role="tab"
            :aria-selected="fenLei.id === dangQianFenLeiId"
            :tabindex="fenLei.id === dangQianFenLeiId ? 0 : -1"
            :disabled="caoZuoZhong"
            @click.stop="qieHuan(fenLei.id)"
            @keydown="chuLiBiaoQianJianPan($event, suoYin)"
          >
            <span class="fenlei-ming-cheng">{{ fenLei.name }}</span>
            <span class="fenlei-ji-shu">{{ fenLei.record_count }}</span>
          </button>
          <button
            type="button"
            class="fenlei-tu-biao-anniu gengMing-fenlei-anniu"
            :aria-label="`${huoQuFanYi('zhanJi', 'gengMing')}: ${fenLei.name}`"
            :disabled="caoZuoZhong"
            @click.stop="kaiShiGengMing(fenLei)"
          >
            ✎
          </button>
          <button
            v-if="!fenLei.is_default"
            type="button"
            class="fenlei-tu-biao-anniu shanChu-fenlei-anniu"
            :aria-label="`${huoQuFanYi('zhanJi', 'shanChu')}: ${fenLei.name}`"
            :disabled="caoZuoZhong"
            @click.stop="queRenShanChu(fenLei)"
          >
            ×
          </button>
          <button
            v-if="!fenLei.is_default"
            type="button"
            class="fenlei-tu-biao-anniu she-zhi-mo-ren-anniu"
            :aria-label="huoQuFanYi('zhanJi', 'sheZhiMoRenFenLei') + ': ' + fenLei.name"
            :disabled="caoZuoZhong"
            @click.stop="sheZhiMoRen(fenLei)"
          >
            ★
          </button>
        </div>
      </VueDraggable>
      <button
        type="button"
        class="chuangJian-fenlei-anniu"
        :aria-label="huoQuFanYi('zhanJi', 'chuangJianFenLei')"
        :disabled="caoZuoZhong"
        @click="kaiShiChuangJian"
      >
        +
      </button>
    </div>
    <form v-if="bianJiMoShi" class="fenlei-bian-ji" @submit.prevent="tiJiaoBianJi">
      <ChangFangShuRuKuang
        ref="mingChengShuRuKuang"
        :模型值="bianJiMingCheng"
        :最大长度="20"
        :标签="dangQianFenLei ? `${huoQuFanYi('zhanJi', 'gengMingFenLeiMingCheng')}: ${dangQianFenLei.name}` : huoQuFanYi('zhanJi', 'chuangJianFenLeiMingCheng')"
        :禁用="caoZuoZhong"
        @geng-xin="bianJiMingCheng = $event"
        @keydown.esc="guanBiBianJi"
      />
      <button
        type="submit"
        class="fenlei-bao-cun"
        :aria-label="huoQuFanYi('zhanJi', 'baoCun')"
        :disabled="caoZuoZhong || !bianJiMingCheng.trim()"
      >
        ✓
      </button>
      <button
        type="button"
        class="fenlei-qu-xiao"
        :aria-label="huoQuFanYi('tongYong', 'quXiao')"
        :disabled="caoZuoZhong"
        @click="guanBiBianJi"
      >
        ×
      </button>
    </form>
  </section>
</template>

<script setup lang="ts">

const tuoZhuaiDongHua = jianShaoDongXiaoGuo() ? 0 : 200
import { computed, nextTick, ref } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import { huoQuFanYi } from '@/config/翻译表'
import { jianShaoDongXiaoGuo } from '@/utils/动效偏好'
import ChangFangShuRuKuang from '@/components/表单/长方框输入框.vue'
import { use拖拽兜底 } from '@/composables/use拖拽兜底'
import type { ZhanJiFenLei } from '@/types/类型定义'

const props = defineProps<{
  fenLeiLieBiao: ZhanJiFenLei[]
  dangQianFenLeiId: string
  caoZuoZhong: boolean
}>()

const emit = defineEmits<{
  qieHuan: [fenLeiId: string]
  chuangJian: [mingCheng: string]
  gengMing: [fenLeiId: string, mingCheng: string]
  shanChu: [fenLeiId: string]
  sheZhiMoRen: [fenLeiId: string]
  paiXu: [fenLeiIds: string[]]
}>()

const bianJiMoShi = ref<'chuangJian' | 'gengMing' | null>(null)
const bianJiFenLeiId = ref('')
const bianJiMingCheng = ref('')
const mingChengShuRuKuang = ref<{ 聚焦: () => void } | null>(null)
const dangQianFenLei = computed(() =>
  props.fenLeiLieBiao.find((item) => item.id === props.dangQianFenLeiId),
)
const fenLeiBiaoFuBen = computed(() => [...props.fenLeiLieBiao])

const 拖拽类名 = 'fenlei-sortable-drag'
const 拖拽幽灵类名 = 'fenlei-sortable-ghost'
const 拖拽选中类名 = 'fenlei-sortable-chosen'

const { 记录拖拽开始, 记录拖拽结束 } = use拖拽兜底({
  容器选择器: '.fenlei-tuoyuan-zu',
  拖拽类名,
  幽灵类名: 拖拽幽灵类名,
  选中类名: 拖拽选中类名,
})

function qieHuan(fenLeiId: string): void {
  if (props.caoZuoZhong) return
  emit('qieHuan', fenLeiId)
}

async function kaiShiChuangJian(): Promise<void> {
  bianJiMoShi.value = 'chuangJian'
  bianJiFenLeiId.value = ''
  bianJiMingCheng.value = ''
  await nextTick()
  mingChengShuRuKuang.value?.聚焦()
}

async function kaiShiGengMing(fenLei: ZhanJiFenLei): Promise<void> {
  bianJiMoShi.value = 'gengMing'
  bianJiFenLeiId.value = fenLei.id
  bianJiMingCheng.value = fenLei.name
  await nextTick()
  mingChengShuRuKuang.value?.聚焦()
}

function guanBiBianJi(): void {
  bianJiMoShi.value = null
  bianJiFenLeiId.value = ''
  bianJiMingCheng.value = ''
}

function tiJiaoBianJi(): void {
  const mingCheng = bianJiMingCheng.value.trim()
  if (!mingCheng || props.caoZuoZhong) return
  if (bianJiMoShi.value === 'gengMing') emit('gengMing', bianJiFenLeiId.value, mingCheng)
  else emit('chuangJian', mingCheng)
  guanBiBianJi()
}

function queRenShanChu(fenLei: ZhanJiFenLei): void {
  if (props.caoZuoZhong) return
  const queRenWenBen = `${huoQuFanYi('zhanJi', 'shanChu')}: ${fenLei.name}`
  if (window.confirm(queRenWenBen)) emit('shanChu', fenLei.id)
}

function chuLiBiaoQianJianPan(shiJian: KeyboardEvent, suoYin: number): void {
  if (props.caoZuoZhong) return
  const zongShu = fenLeiBiaoFuBen.value.length
  if (!zongShu) return
  const xiaYiGe =
    shiJian.key === 'ArrowRight' || shiJian.key === 'ArrowDown'
      ? (suoYin + 1) % zongShu
      : shiJian.key === 'ArrowLeft' || shiJian.key === 'ArrowUp'
        ? (suoYin - 1 + zongShu) % zongShu
        : shiJian.key === 'Home'
          ? 0
          : shiJian.key === 'End'
            ? zongShu - 1
            : -1
  if (xiaYiGe < 0) return
  shiJian.preventDefault()
  const muBiao = fenLeiBiaoFuBen.value[xiaYiGe]
  if (!muBiao) return
  qieHuan(muBiao.id)
  const lan = (shiJian.currentTarget as HTMLElement).closest('.fenlei-biao-qian-lan')
  const anNiuMen = Array.from(lan?.querySelectorAll<HTMLButtonElement>('.fenlei-biao-qian-an-niu') ?? [])
  anNiuMen[xiaYiGe]?.focus()
}

function sheZhiMoRen(fenLei: ZhanJiFenLei): void {
  if (props.caoZuoZhong) return
  emit('sheZhiMoRen', fenLei.id)
}

function onPaiXuGengXin(xinLieBiao: ZhanJiFenLei[]): void {
  if (props.caoZuoZhong) return
  const ids = xinLieBiao.map((item) => item.id)
  const paiXuZiDuan = ids.length === new Set(ids).size && ids.length === props.fenLeiLieBiao.length
  if (!paiXuZiDuan) return
  emit('paiXu', ids)
}
</script>

<style scoped>

.fenlei-guan-li-lan {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-10);
  width: 100%;
  max-width: 100%;
  min-width: 0;
}

.fenlei-biao-qian-lan {
  display: flex;
  align-items: stretch;
  gap: var(--jiange-xiao);
  width: 100%;
  max-width: 100%;
  min-width: 0;
  
  padding-bottom: var(--jiange-4);
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scrollbar-width: thin;
}

.fenlei-biao-qian,
.chuangJian-fenlei-anniu {
  flex: 0 0 auto;
  min-height: 42px;
  border: 2px solid var(--biankuang-yanse);
  border-radius: 12px;
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
}

.fenlei-tuoyuan-zu {
  display: flex;
  align-items: stretch;
  gap: var(--jiange-xiao);
  min-width: 0;
  flex-wrap: nowrap;
}

.fenlei-sortable-ghost {
  opacity: 0.4;
}

.fenlei-sortable-drag {
  opacity: 0.95;
}

.fenlei-biao-qian {
  display: flex;
  align-items: stretch;
  max-width: min(360px, calc(100vw - 96px));
  overflow: hidden;
}

.fenlei-biao-qian[data-jihuo='true'] {
  border-color: var(--yanse-zhanji);
  background: color-mix(in srgb, var(--yanse-zhanji) 12%, var(--beijing-kaopian));
  box-shadow: 3px 3px 0 var(--xuanzhong-qiangdiao-yinying);
}

.fenlei-biao-qian:not([data-jihuo='true']):hover {
  border-color: var(--yanse-zhanji-qian);
  background: color-mix(in srgb, var(--yanse-zhanji) 6%, var(--beijing-kaopian));
}

.fenlei-tu-biao-anniu:hover:not(:disabled) {
  background: color-mix(in srgb, var(--yanse-zhanji) 10%, transparent);
}

.fenlei-biao-qian-an-niu,
.fenlei-tu-biao-anniu,
.chuangJian-fenlei-anniu {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.fenlei-biao-qian-an-niu {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  min-width: 0;
  padding: var(--jiange-6) var(--jiange-10);
  font: inherit;
  font-weight: 800;
}

.fenlei-ming-cheng {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fenlei-ji-shu {
  flex: 0 0 auto;
  min-width: 24px;
  padding: var(--jiange-2) var(--jiange-6);
  border-radius: 999px;
  background: var(--yanse-zhanji);
  color: var(--beijing-zhuse);
  text-align: center;
  font-size: 11px;
}

.fenlei-tu-biao-anniu {
  width: 34px;
  padding: 0;
  border-left: 1px solid var(--biankuang-yanse);
  font-size: 18px;
  font-weight: 900;
}

.shanChu-fenlei-anniu:hover:not(:disabled) {
  background: transparent;
  color: var(--yanse-weixian);
}

.chuangJian-fenlei-anniu {
  width: 42px;
  font-size: 24px;
  font-weight: 900;
}

.fenlei-bian-ji {
  transition:
    opacity var(--dongxiao-man) var(--quxian-biao-zhun),
    transform var(--dongxiao-man) var(--quxian-tan-chu);
  transition-behavior: allow-discrete;
}

@starting-style {
  .fenlei-bian-ji {
    opacity: 0;
    transform: translateY(-10px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fenlei-bian-ji {
    transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
  }

  @starting-style {
    .fenlei-bian-ji {
      transform: none;
    }
  }
}

.fenlei-bian-ji {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: var(--jiange-xiao);
  width: 100%;
  max-width: 100%;
  min-width: 0;
}

.fenlei-bao-cun,
.fenlei-qu-xiao {
  min-height: 42px;
  border: 2px solid var(--biankuang-yanse);
  border-radius: var(--juxing-shuru-yuanjiao);
  font: inherit;
  width: 42px;
  padding: 0;
  background: var(--yanse-zhanji);
  color: var(--beijing-zhuse);
  cursor: pointer;
  font-size: 18px;
  font-weight: 900;
}

button:focus-visible,
.fenlei-bao-cun:focus-visible,
.fenlei-qu-xiao:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

:root[data-theme='light'] .fenlei-biao-qian,
:root[data-theme='light'] .chuangJian-fenlei-anniu {
  border-color: var(--beijing-zhuse);
  background: var(--beijing-kaopian);
  color: var(--beijing-zhuse);
}

:root[data-theme='light'] .fenlei-biao-qian[data-jihuo='true'] {
  background: color-mix(in srgb, var(--yanse-zhanji) 8%, var(--beijing-kaopian));
}

:root[data-theme='light'] .fenlei-tu-biao-anniu {
  border-left-color: var(--beijing-zhuse);
}

@media (max-width: 767px) {
  .fenlei-biao-qian,
  .chuangJian-fenlei-anniu,
  .fenlei-biao-qian-an-niu,
  .fenlei-tu-biao-anniu {
    min-height: 44px;
  }

  .fenlei-tu-biao-anniu,
  .chuangJian-fenlei-anniu,
  .fenlei-bao-cun,
  .fenlei-qu-xiao {
    min-width: 44px;
    min-height: 44px;
  }
}

@media (max-width: 640px) {
  .fenlei-biao-qian {
    max-width: calc(100vw - 74px);
  }

  .fenlei-bian-ji {
    gap: var(--jiange-6);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fenlei-guan-li-lan *,
  .fenlei-guan-li-lan *::before,
  .fenlei-guan-li-lan *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
</style>
