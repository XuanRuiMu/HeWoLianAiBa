<template>
  <Transition name="gengduo-zhankai">
    <div v-show="zhanKai" class="gengduo-mianban">
      <template v-if="!xuanZeZhong">
        <button
          type="button"
          class="gengduo-rukou"
          @click="emit('dian-ji-xiang-ce')"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
          <span>{{ huoQuFanYi('duoMeiTi', 'xiangCe') }}</span>
        </button>
        <button
          type="button"
          class="gengduo-rukou"
          @click="emit('dian-ji-wen-jian')"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
            <polyline points="13 2 13 9 20 9" />
          </svg>
          <span>{{ huoQuFanYi('duoMeiTi', 'wenJian') }}</span>
        </button>
        <button
          type="button"
          class="gengduo-rukou"
          @click="daKaiXuanZe"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="12" y1="11" x2="12" y2="17" />
            <line x1="9" y1="14" x2="15" y2="14" />
          </svg>
          <span>{{ huoQuFanYi('duoMeiTi', 'shengChengWenJian') }}</span>
        </button>
      </template>

      <div v-else class="shengcheng-qu">
        <div class="shengcheng-tou">
          <span class="shengcheng-biaoti">{{ huoQuFanYi('duoMeiTi', 'xuanZeWenJianGeShi') }}</span>
          <button
            type="button"
            class="shengcheng-fanhui"
            @click="guanBiXuanZe"
          >
            {{ huoQuFanYi('duoMeiTi', 'fanHui') }}
          </button>
        </div>
        <div class="shengcheng-geshi-lie">
          <button
            v-for="xiang in geshiXuanXiang"
            :key="xiang.zhi"
            type="button"
            class="shengcheng-geshi"
            :class="{ 'shengcheng-geshi--xuan': xuanZhongGeShi === xiang.zhi }"
            :aria-pressed="xuanZhongGeShi === xiang.zhi"
            @click="xuanZhongGeShi = xiang.zhi"
          >
            <span class="shengcheng-geshi-tubiao" :class="`shengcheng-geshi-tubiao--${xiang.zhi}`">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </span>
            <span class="shengcheng-geshi-ming">{{ xiang.ming }}</span>
          </button>
        </div>
        <input
          v-model="xuQiu"
          class="shengcheng-xuqiu"
          type="text"
          autocomplete="off"
          maxlength="200"
          :placeholder="huoQuFanYi('duoMeiTi', 'wenJianXuQiuZhanWei')"
          :aria-label="huoQuFanYi('duoMeiTi', 'wenJianXuQiuZhanWei')"
          @keydown.enter.prevent="queRenShengCheng"
        />
        <button
          type="button"
          class="shengcheng-kaishi"
          :disabled="!!shengChengZhong"
          @click="queRenShengCheng"
        >
          {{ shengChengZhong ? huoQuFanYi('duoMeiTi', 'wenJianShengChengZhong') : huoQuFanYi('duoMeiTi', 'wenJianKaiShiShengCheng') }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'

const shuXing = defineProps<{
  zhanKai: boolean
  shengChengZhong?: boolean
}>()

const emit = defineEmits<{
  (e: 'dian-ji-xiang-ce'): void
  (e: 'dian-ji-wen-jian'): void
  (e: 'sheng-cheng-wen-jian', neiRong: { geShi: string; xuQiu: string }): void
}>()

type WenJianGeShi = 'docx' | 'xlsx' | 'pdf'

const xuanZeZhong = ref(false)
const xuanZhongGeShi = ref<WenJianGeShi>('docx')
const xuQiu = ref('')

watch(
  () => shuXing.zhanKai,
  (zhanKai) => {
    if (!zhanKai) xuanZeZhong.value = false
  },
)

const geshiXuanXiang = [
  { zhi: 'docx' as const, ming: huoQuFanYi('duoMeiTi', 'wenJianGeShiWord') },
  { zhi: 'xlsx' as const, ming: huoQuFanYi('duoMeiTi', 'wenJianGeShiExcel') },
  { zhi: 'pdf' as const, ming: huoQuFanYi('duoMeiTi', 'wenJianGeShiPdf') },
]

function daKaiXuanZe(): void {
  xuanZeZhong.value = true
}

function guanBiXuanZe(): void {
  xuanZeZhong.value = false
}

function queRenShengCheng(): void {
  emit('sheng-cheng-wen-jian', { geShi: xuanZhongGeShi.value, xuQiu: xuQiu.value.trim() })
}
</script>

<style scoped>
.gengduo-zhankai-enter-active,
.gengduo-zhankai-leave-active {
  transition:
    opacity var(--moshi-kapian-dong-xiao) var(--quxian-tan-chu),
    transform var(--moshi-kapian-dong-xiao) var(--quxian-tan-chu);
  transform-origin: bottom center;
}

.gengduo-zhankai-enter-from,
.gengduo-zhankai-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (prefers-reduced-motion: reduce) {
  .gengduo-zhankai-enter-active,
  .gengduo-zhankai-leave-active {
    transition: none;
  }
}

.gengduo-mianban {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--jiange-xiao);
  margin-top: var(--jiange-xiao);
  padding: var(--jiange-10);
  background: var(--beijing-ciuse);
  border-top: 0.5px solid var(--shuru-quyu-biankuang);
  border-radius: var(--yuanjiao-zhong);
}

.gengduo-rukou {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-6);
  padding: var(--jiange-12) var(--jiange-4);
  border: none;
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
  cursor: pointer;
  transition: background var(--dongxiao-biaozhun) ease;
}

.gengduo-rukou:hover {
  background: var(--caidan-hover);
}

.gengduo-rukou:active {
  background: var(--caidan-active);
}

.gengduo-rukou svg {
  width: var(--shuru-tubiao-glyph-chicun);
  height: var(--shuru-tubiao-glyph-chicun);
}

.shengcheng-qu {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.shengcheng-tou {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-xiao);
}

.shengcheng-biaoti {
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
}

.shengcheng-fanhui {
  border: none;
  background: none;
  padding: var(--jiange-2) var(--jiange-6);
  color: var(--zhuse);
  font-size: var(--ziti-xiao);
  cursor: pointer;
}

.shengcheng-geshi-lie {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--jiange-xiao);
  min-width: 0;
}

.shengcheng-geshi {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-4);
  min-width: 0;
  padding: var(--jiange-10) var(--jiange-4);
  border: 0.5px solid var(--shuru-quyu-biankuang);
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
  cursor: pointer;
  transition:
    border-color var(--dongxiao-biaozhun) ease,
    background var(--dongxiao-biaozhun) ease;
}

.shengcheng-geshi--xuan {
  border-color: var(--zhuse);
  background: var(--caidan-active);
}

.shengcheng-geshi-tubiao {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--shuru-tubiao-glyph-chicun);
  height: var(--shuru-tubiao-glyph-chicun);
}

.shengcheng-geshi-tubiao svg {
  width: 100%;
  height: 100%;
}

.shengcheng-geshi-tubiao--docx {
  color: var(--wenjian-se-word);
}

.shengcheng-geshi-tubiao--xlsx {
  color: var(--wenjian-se-excel);
}

.shengcheng-geshi-tubiao--pdf {
  color: var(--wenjian-se-pdf);
}

.shengcheng-geshi-ming {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shengcheng-xuqiu {
  width: 100%;
  box-sizing: border-box;
  padding: var(--jiange-xiao) var(--jiange-10);
  border: 0.5px solid var(--shuru-quyu-biankuang);
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
}

.shengcheng-xuqiu:focus {
  outline: none;
  border-color: var(--zhuse);
}

.shengcheng-kaishi {
  width: 100%;
  padding: var(--jiange-10);
  border: none;
  border-radius: var(--yuanjiao-xiao);
  background: var(--zhuse);
  color: var(--chunbai-yanse);
  font-size: var(--ziti-zhong);
  cursor: pointer;
}

.shengcheng-kaishi:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
