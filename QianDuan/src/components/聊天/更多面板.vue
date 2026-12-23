<template>
  <Transition name="gengduo-zhankai">
    <div v-show="zhanKai" class="gengduo-mianban">
      <template v-if="moShi === 'ruKou'">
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
          v-if="keShengTu"
          type="button"
          class="gengduo-rukou"
          @click="daKaiShengTu"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" />
            <path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
          </svg>
          <span>{{ huoQuFanYi('duoMeiTi', 'shengTu') }}</span>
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
        <button
          type="button"
          class="gengduo-rukou"
          @click="daKaiShiPin"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="2" y="5" width="14" height="14" rx="2" ry="2" />
            <polygon points="16 10 22 7 22 17 16 14 16 10" />
          </svg>
          <span>{{ huoQuFanYi('duoMeiTi', 'shengChengShiPin') }}</span>
        </button>
      </template>

      <div v-else-if="moShi === 'wenJian'" class="shengcheng-qu">
        <div class="shengcheng-tou">
          <span class="shengcheng-biaoti">{{ huoQuFanYi('duoMeiTi', 'xuanZeWenJianGeShi') }}</span>
          <button
            type="button"
            class="shengcheng-fanhui"
            @click="fanHuiRuKou"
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

      <div v-else-if="moShi === 'shengTu'" class="shengcheng-qu">
        <div class="shengcheng-tou">
          <span class="shengcheng-biaoti">{{ huoQuFanYi('duoMeiTi', 'shengTuBiaoTi') }}</span>
          <button
            type="button"
            class="shengcheng-fanhui"
            @click="fanHuiRuKou"
          >
            {{ huoQuFanYi('duoMeiTi', 'fanHui') }}
          </button>
        </div>
        <input
          v-model="shengTuMiaoShu"
          class="shengcheng-xuqiu"
          type="text"
          autocomplete="off"
          maxlength="200"
          :placeholder="huoQuFanYi('duoMeiTi', 'shengTuMiaoShuZhanWei')"
          :aria-label="huoQuFanYi('duoMeiTi', 'shengTuMiaoShuZhanWei')"
          @keydown.enter.prevent="queRenShengTu"
        />
        <div class="shengtu-cankao">
          <div class="shengtu-cankao-tou">
            <span class="shengtu-cankao-biaoqian">{{ huoQuFanYi('duoMeiTi', 'shengTuCanKaoTu') }}</span>
            <button
              v-if="youCanKao"
              type="button"
              class="shengtu-cankao-qingchu"
              :aria-label="huoQuFanYi('duoMeiTi', 'shengTuQingChuCanKao')"
              @click="qingChuCanKao"
            >
              {{ huoQuFanYi('duoMeiTi', 'shengTuQingChuCanKao') }}
            </button>
          </div>
          <div class="shengtu-cankao-lie">
            <button
              v-for="tu in canKaoTuLieBiao"
              :key="tu.meiTiId"
              type="button"
              class="shengtu-cankao-tu"
              :class="{ 'shengtu-cankao-tu--xuan': xuanZhongCanKaoMeiTiId === tu.meiTiId }"
              :aria-pressed="xuanZhongCanKaoMeiTiId === tu.meiTiId"
              :aria-label="huoQuFanYi('duoMeiTi', 'shengTuXuanZeCanKaoTu')"
              @click="qieHuanCanKaoTu(tu.meiTiId)"
            >
              <img :src="tu.meiTiUrl" alt="" loading="lazy" decoding="async" />
            </button>
            <button
              type="button"
              class="shengtu-cankao-tianjia"
              :class="{ 'shengtu-cankao-tianjia--xuan': Boolean(canKaoWenJian) }"
              :aria-pressed="Boolean(canKaoWenJian)"
              @click="daKaiCanKaoXuanZe"
            >
              <img
                v-if="canKaoWenJianYuLan"
                class="shengtu-cankao-yulan"
                :src="canKaoWenJianYuLan"
                alt=""
              />
              <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span>{{ canKaoWenJian ? huoQuFanYi('duoMeiTi', 'shengTuYiXuanTu') : huoQuFanYi('duoMeiTi', 'shengTuCongXiangCe') }}</span>
            </button>
          </div>
        </div>
        <input
          ref="canKaoInputRef"
          class="shengtu-wenjian-shuru"
          type="file"
          accept="image/*"
          @change="chuLiCanKaoXuanZe"
        />
        <button
          type="button"
          class="shengcheng-kaishi"
          :disabled="shengTuZhong || shengTuMiaoShu.trim() === ''"
          @click="queRenShengTu"
        >
          {{ shengTuZhong ? huoQuFanYi('duoMeiTi', 'shengTuShengChengZhong') : huoQuFanYi('duoMeiTi', 'shengTuKaiShi') }}
        </button>
      </div>

      <div v-else class="shengcheng-qu">
        <div class="shengcheng-tou">
          <span class="shengcheng-biaoti">{{ huoQuFanYi('duoMeiTi', 'shengChengShiPin') }}</span>
          <button
            type="button"
            class="shengcheng-fanhui"
            @click="fanHuiRuKou"
          >
            {{ huoQuFanYi('duoMeiTi', 'fanHui') }}
          </button>
        </div>
        <input
          v-model="shiPinTiShiCi"
          class="shengcheng-xuqiu"
          type="text"
          autocomplete="off"
          :maxlength="DuoMeiTiPeiZhi.shiPinTiShiCiZuiDaZiFu"
          :placeholder="huoQuFanYi('duoMeiTi', 'shiPinTiShiCiZhanWei')"
          :aria-label="huoQuFanYi('duoMeiTi', 'shiPinTiShiCiZhanWei')"
          @keydown.enter.prevent="queRenShengChengShiPin"
        />
        <div class="shipin-canshu-lie">
          <label class="shipin-canshu-xiang">
            <span class="shipin-canshu-ming">{{ huoQuFanYi('duoMeiTi', 'shiPinShiChang') }}</span>
            <select
              v-model.number="shiPinShiChang"
              class="shipin-canshu-xuan"
              :aria-label="huoQuFanYi('duoMeiTi', 'shiPinShiChang')"
            >
              <option v-for="miao in shiChangXuanXiang" :key="miao" :value="miao">{{ miao }}秒</option>
            </select>
          </label>
          <label class="shipin-canshu-xiang">
            <span class="shipin-canshu-ming">{{ huoQuFanYi('duoMeiTi', 'shiPinBiLi') }}</span>
            <select
              v-model="shiPinBiLi"
              class="shipin-canshu-xuan"
              :aria-label="huoQuFanYi('duoMeiTi', 'shiPinBiLi')"
            >
              <option v-for="xiang in biLiXuanXiang" :key="xiang.zhi" :value="xiang.zhi">
                {{ huoQuFanYi('duoMeiTi', xiang.jian) }}
              </option>
            </select>
          </label>
        </div>
        <p v-if="shiPinShengChengZhong" class="shipin-zhuangtai" role="status">
          {{ huoQuFanYi('duoMeiTi', 'shiPinShengChengZhongTiShi') }}
        </p>
        <button
          type="button"
          class="shengcheng-kaishi"
          :disabled="!!shiPinShengChengZhong"
          @click="queRenShengChengShiPin"
        >
          {{ shiPinShengChengZhong ? huoQuFanYi('duoMeiTi', 'shiPinShengChengZhong') : huoQuFanYi('duoMeiTi', 'shiPinKaiShiShengCheng') }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { DuoMeiTiPeiZhi } from '@/config/消息配置'

const shuXing = defineProps<{
  zhanKai: boolean
  shengChengZhong?: boolean
  shiPinShengChengZhong?: boolean
  keShengTu?: boolean
  shengTuZhong?: boolean
  canKaoTuLieBiao?: Array<{ meiTiId: string; meiTiUrl: string }>
}>()

const emit = defineEmits<{
  (e: 'dian-ji-xiang-ce'): void
  (e: 'dian-ji-wen-jian'): void
  (e: 'sheng-cheng-wen-jian', neiRong: { geShi: string; xuQiu: string }): void
  (e: 'sheng-cheng-shi-pin', neiRong: { tiShiCi: string; shiChang: number; biLi: string }): void
  (
    e: 'sheng-cheng-tu',
    neiRong: { tiShiCi: string; canKaoMeiTiId?: string; canKaoWenJian?: File },
  ): void
}>()

type WenJianGeShi = 'docx' | 'xlsx' | 'pdf'
type MianBanMoShi = 'ruKou' | 'wenJian' | 'shiPin' | 'shengTu'

const moShi = ref<MianBanMoShi>('ruKou')
const xuanZhongGeShi = ref<WenJianGeShi>('docx')
const xuQiu = ref('')
const shiPinTiShiCi = ref('')
const shiPinShiChang = ref<number>(DuoMeiTiPeiZhi.shiPinMoRenMiao)
const shiPinBiLi = ref<string>('16:9')
const shengTuMiaoShu = ref('')
const xuanZhongCanKaoMeiTiId = ref('')
const canKaoWenJian = ref<File | null>(null)
const canKaoWenJianYuLan = ref('')
const canKaoInputRef = ref<HTMLInputElement | null>(null)

const youCanKao = computed(() => Boolean(xuanZhongCanKaoMeiTiId.value || canKaoWenJian.value))

watch(
  () => shuXing.zhanKai,
  (zhanKai) => {
    if (!zhanKai) moShi.value = 'ruKou'
  },
)

const geshiXuanXiang = [
  { zhi: 'docx' as const, ming: huoQuFanYi('duoMeiTi', 'wenJianGeShiWord') },
  { zhi: 'xlsx' as const, ming: huoQuFanYi('duoMeiTi', 'wenJianGeShiExcel') },
  { zhi: 'pdf' as const, ming: huoQuFanYi('duoMeiTi', 'wenJianGeShiPdf') },
]

const shiChangXuanXiang = Array.from(
  { length: DuoMeiTiPeiZhi.shiPinZuiDaMiao - DuoMeiTiPeiZhi.shiPinZuiXiaoMiao + 1 },
  (_, suoYin) => DuoMeiTiPeiZhi.shiPinZuiXiaoMiao + suoYin,
)

const biLiXuanXiang = [
  { zhi: '16:9', jian: 'shiPinBiLiHeng' },
  { zhi: '9:16', jian: 'shiPinBiLiShu' },
  { zhi: '1:1', jian: 'shiPinBiLiFang' },
] as const

function daKaiXuanZe(): void {
  moShi.value = 'wenJian'
}

function daKaiShiPin(): void {
  moShi.value = 'shiPin'
}

function daKaiShengTu(): void {
  moShi.value = 'shengTu'
}

function fanHuiRuKou(): void {
  moShi.value = 'ruKou'
}

function shiFangCanKaoYuLan(): void {
  if (canKaoWenJianYuLan.value && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(canKaoWenJianYuLan.value)
  }
  canKaoWenJianYuLan.value = ''
}

function qieHuanCanKaoTu(meiTiId: string): void {
  if (xuanZhongCanKaoMeiTiId.value === meiTiId) {
    xuanZhongCanKaoMeiTiId.value = ''
    return
  }
  xuanZhongCanKaoMeiTiId.value = meiTiId
  canKaoWenJian.value = null
  shiFangCanKaoYuLan()
}

function daKaiCanKaoXuanZe(): void {
  canKaoInputRef.value?.click()
}

function chuLiCanKaoXuanZe(shiJian: Event): void {
  const shuRu = shiJian.target as HTMLInputElement
  const wenJian = shuRu.files?.[0]
  shuRu.value = ''
  if (!wenJian || !wenJian.type.startsWith('image/')) return
  xuanZhongCanKaoMeiTiId.value = ''
  canKaoWenJian.value = wenJian
  shiFangCanKaoYuLan()
  if (typeof URL.createObjectURL === 'function') {
    canKaoWenJianYuLan.value = URL.createObjectURL(wenJian)
  }
}

function qingChuCanKao(): void {
  xuanZhongCanKaoMeiTiId.value = ''
  canKaoWenJian.value = null
  shiFangCanKaoYuLan()
}

function queRenShengTu(): void {
  if (shuXing.shengTuZhong) return
  const tiShiCi = shengTuMiaoShu.value.trim()
  if (tiShiCi === '') return
  emit('sheng-cheng-tu', {
    tiShiCi,
    ...(xuanZhongCanKaoMeiTiId.value ? { canKaoMeiTiId: xuanZhongCanKaoMeiTiId.value } : {}),
    ...(canKaoWenJian.value ? { canKaoWenJian: canKaoWenJian.value } : {}),
  })
}

onBeforeUnmount(shiFangCanKaoYuLan)

function queRenShengCheng(): void {
  emit('sheng-cheng-wen-jian', { geShi: xuanZhongGeShi.value, xuQiu: xuQiu.value.trim() })
}

function queRenShengChengShiPin(): void {
  emit('sheng-cheng-shi-pin', {
    tiShiCi: shiPinTiShiCi.value.trim(),
    shiChang: shiPinShiChang.value,
    biLi: shiPinBiLi.value,
  })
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
  grid-template-columns: repeat(auto-fit, minmax(68px, 1fr));
  gap: var(--jiange-xiao);
  margin-top: var(--jiange-xiao);
  padding: var(--jiange-10);
  max-height: 60dvh;
  overflow-y: auto;
  box-sizing: border-box;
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

.shipin-canshu-lie {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--jiange-xiao);
  min-width: 0;
}

.shipin-canshu-xiang {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  min-width: 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
}

.shipin-canshu-ming {
  flex-shrink: 0;
}

.shipin-canshu-xuan {
  flex: 1;
  min-width: 0;
  padding: var(--jiange-6) var(--jiange-xiao);
  border: 0.5px solid var(--shuru-quyu-biankuang);
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
}

.shipin-canshu-xuan:focus {
  outline: none;
  border-color: var(--zhuse);
}

.shipin-zhuangtai {
  margin: 0;
  font-size: var(--ziti-xiao);
  line-height: 1.5;
  color: var(--wenben-ciuse);
}

.shengtu-cankao {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--jiange-4);
  min-width: 0;
}

.shengtu-cankao-tou {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-xiao);
  min-width: 0;
}

.shengtu-cankao-biaoqian {
  flex-shrink: 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
}

.shengtu-cankao-lie {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  padding: var(--jiange-1) 0;
}

.shengtu-cankao-tu {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1.5px solid transparent;
  border-radius: var(--yuanjiao-xiao);
  overflow: hidden;
  background: var(--beijing-kaopian);
  cursor: pointer;
}

.shengtu-cankao-tu--xuan {
  border-color: var(--zhuse);
}

.shengtu-cankao-tu img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.shengtu-cankao-tianjia {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-4);
  height: 40px;
  padding: 0 var(--jiange-10);
  border: 0.5px dashed var(--shuru-quyu-biankuang);
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-xiao);
  white-space: nowrap;
  cursor: pointer;
}

.shengtu-cankao-tianjia--xuan {
  border-style: solid;
  border-color: var(--zhuse);
  background: var(--caidan-active);
}

.shengtu-cankao-tianjia svg {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
}

.shengtu-cankao-yulan {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border-radius: var(--yuanjiao-xiao);
  object-fit: cover;
}

.shengtu-cankao-qingchu {
  flex-shrink: 0;
  border: none;
  background: none;
  padding: var(--jiange-2) 0;
  color: var(--wenben-ciuse);
  font-size: var(--ziti-xiao);
  white-space: nowrap;
  cursor: pointer;
}

.shengtu-wenjian-shuru {
  display: none;
}
</style>
