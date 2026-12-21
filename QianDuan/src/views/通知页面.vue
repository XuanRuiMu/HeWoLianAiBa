<template>
  <div ref="页根" class="tongzhi-yemian">
    <div class="tongzhi-rongqi">
      <header class="tongzhi-dingbu">
        <div class="tongzhi-biaoti-zu">
          <h1 class="tongzhi-biaoti">{{ huoQuFanYi('yeMianBiaoTi', 'tongZhi') }}</h1>
          <span v-if="通知仓库.weiDuShu > 0" class="weidu-jiaochi">
            {{ huoQuFanYi('tongZhi', 'weiDuJiaoChi').replace('{shu}', jiaoChiShu) }}
          </span>
        </div>
        <button
          v-if="通知仓库.weiDuShu > 0"
          class="quanbu-anniu"
          :disabled="caoZuoZhong"
          @click="biaoJiQuanBuYiDu"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20 6L9 17l-5-5" />
          </svg>
          {{ huoQuFanYi('tongZhi', 'quanBuYiDu') }}
        </button>
      </header>

      <ZhuangTaiJuZhongKe v-if="qianTaiCuoWu" class="tongzhi-cuowu-ke">
        <RequestError
          :cuo-wu="qianTaiCuoWu"
          :zhong-zai="qianTaiZhuangTai === 'loading'"
          @chong-shi="chongShi"
        />
      </ZhuangTaiJuZhongKe>

      <div
        v-else-if="通知仓库.tongZhiLieBiao.length === 0 && qianTaiZhuangTai === 'loading'"
        class="tongzhi-dengdai"
        aria-hidden="true"
      />

      <div v-else-if="通知仓库.tongZhiLieBiao.length === 0" class="tongzhi-kong">
        <span class="kong-tubiao" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4" />
          </svg>
        </span>
        <p class="kong-wenben">{{ huoQuFanYi('tongZhi', 'zanWuTongZhi') }}</p>
        <p class="kong-fuwen">{{ huoQuFanYi('tongZhi', 'xinXiTiShi') }}</p>
      </div>

      <TransitionGroup v-else name="liebiao-guodu" tag="div" class="tongzhi-liebiao">
        <article
          v-for="tongZhi in 通知仓库.tongZhiLieBiao"
          :key="tongZhi.id"
          class="tongzhi-xiang"
          :class="{ weidu: !tongZhi.yi_du }"
          :data-testid="`tongzhi-xiang-${tongZhi.id}`"
          :role="tongZhi.yi_du ? undefined : 'button'"
          :tabindex="tongZhi.yi_du ? undefined : 0"
          @click="biaoJiYiDu(tongZhi.id)"
          @keydown.enter.prevent="biaoJiYiDu(tongZhi.id)"
          @keydown.space.prevent="biaoJiYiDu(tongZhi.id)"
        >
          <span v-if="!tongZhi.yi_du" class="weidu-yuandian" aria-hidden="true" />
          <div class="tongzhi-xiang-shen">
            <div class="tongzhi-xiang-dingbu">
              <span class="tongzhi-xiang-biaoti">{{ tongZhi.biao_ti }}</span>
              <span class="tongzhi-shijian">{{ geShiHuaShiJian(tongZhi.chuang_jian_shi_jian) }}</span>
            </div>
            <p class="tongzhi-neirong">
              {{ tongZhi.nei_rong }}
            </p>
            <div v-if="!tongZhi.yi_du" class="tongzhi-xiang-cao">
              <button
                class="yidu-anniu"
                type="button"
                :aria-label="`${huoQuFanYi('tongZhi', 'biaoWeiYiDu')}：${tongZhi.biao_ti}`"
                @click.stop="biaoJiYiDu(tongZhi.id)"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                {{ huoQuFanYi('tongZhi', 'biaoWeiYiDu') }}
              </button>
            </div>
          </div>
        </article>
      </TransitionGroup>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { 使用通知仓库 } from '@/stores/通知'
import { huoQuFanYi } from '@/config/翻译表'
import { weiDuFengDing } from '@/utils/未读封顶'
import RequestError from '@/components/请求错误.vue'
import ZhuangTaiJuZhongKe from '@/components/状态居中壳.vue'
import { use前台错误 } from '@/composables/use前台错误'
import { use页面就绪 } from '@/composables/use页面就绪'

const 通知仓库 = 使用通知仓库()
const caoZuoZhong = ref(false)
const { cuoWu: qianTaiCuoWu, zhuangTai: qianTaiZhuangTai, yunXing, chongShi } = use前台错误()
const 页根 = ref<HTMLElement | null>(null)
const { 首屏就绪 } = use页面就绪(() => 页根.value)

const jiaoChiShu = computed(() => weiDuFengDing(通知仓库.weiDuShu))

function geShiHuaShiJian(shiJian: string) {
  const riQi = new Date(shiJian)
  if (Number.isNaN(riQi.getTime())) return ''
  const jinTian = new Date()
  const shi = String(riQi.getHours()).padStart(2, '0')
  const fen = String(riQi.getMinutes()).padStart(2, '0')
  if (riQi.toDateString() === jinTian.toDateString()) return `${shi}:${fen}`
  if (riQi.getFullYear() === jinTian.getFullYear())
    return `${riQi.getMonth() + 1}/${riQi.getDate()} ${shi}:${fen}`
  return `${riQi.getFullYear()}/${riQi.getMonth() + 1}/${riQi.getDate()}`
}

async function jiaZaiTongZhi() {
  await yunXing(() => 通知仓库.jiaZaiTongZhi(), { chongShi: jiaZaiTongZhi })
}

async function biaoJiYiDu(tongZhiId: string) {
  await yunXing(() => 通知仓库.biaoJiYiDu(tongZhiId), {
    xianShiJiaZai: false,
    chongShi: () => biaoJiYiDu(tongZhiId),
  })
}

async function biaoJiQuanBuYiDu() {
  caoZuoZhong.value = true
  await yunXing(() => 通知仓库.biaoJiQuanBuYiDu(), {
    xianShiJiaZai: false,
    chongShi: biaoJiQuanBuYiDu,
  })
  caoZuoZhong.value = false
}

onMounted(async () => {
  if (!通知仓库.yiJiaZaiGuo) await jiaZaiTongZhi()
  通知仓库.lianJieSocket()
  await 首屏就绪()
})
</script>

<style scoped>
.tongzhi-yemian {
  --tongzhi-xiang-mian: rgba(32, 32, 37, 0.92);
  --tongzhi-xiang-xuanfu-mian: rgba(45, 45, 51, 0.94);
  --tongzhi-xiang-weidu-mian: color-mix(
    in srgb,
    var(--yanse-biaobai) 12%,
    rgba(32, 32, 37, 0.92)
  );
  --tongzhi-kong-mian: rgba(18, 18, 20, 0.86);
  --tongzhi-mian-biankuang: rgba(255, 255, 255, 0.08);
  --tongzhi-kong-tubiao-di: rgba(255, 255, 255, 0.06);
  --tongzhi-kong-tubiao-se: rgba(255, 255, 255, 0.55);
  --tongzhi-kong-wenben: rgba(255, 255, 255, 0.7);
  --tongzhi-kong-fuwen: rgba(255, 255, 255, 0.4);
  --tongzhi-fen-wenben: #ff8fac;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: calc(var(--shi-jiao-kou-gao-du) - var(--daohanglan-gao-du));
  min-height: calc(var(--shi-jiao-kou-gao-du) - var(--daohanglan-gao-du));
  padding: var(--jiange-da);
  overflow-y: auto;
  background: transparent;
}

:root[data-theme='light'] .tongzhi-yemian {
  --tongzhi-xiang-mian: rgba(255, 255, 255, 0.74);
  --tongzhi-xiang-xuanfu-mian: rgba(255, 255, 255, 0.88);
  --tongzhi-xiang-weidu-mian: color-mix(
    in srgb,
    var(--yanse-biaobai) 8%,
    rgba(255, 255, 255, 0.74)
  );
  --tongzhi-kong-mian: rgba(255, 255, 255, 0.7);
  --tongzhi-mian-biankuang: rgba(0, 0, 0, 0.06);
  --tongzhi-kong-tubiao-di: rgba(0, 0, 0, 0.04);
  --tongzhi-kong-tubiao-se: rgba(0, 0, 0, 0.45);
  --tongzhi-kong-wenben: rgba(0, 0, 0, 0.6);
  --tongzhi-kong-fuwen: rgba(0, 0, 0, 0.35);
  --tongzhi-fen-wenben: #c4385f;
}

.tongzhi-rongqi {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
}

.tongzhi-rongqi > * {
  flex: 0 0 auto;
}

.tongzhi-rongqi > .tongzhi-cuowu-ke {
  flex: 1 1 auto;
  min-height: 0;
}

.tongzhi-cuowu-ke :deep(.zhuangtai-ju-zhong-nei) {
  max-width: 100%;
}

.tongzhi-dingbu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-12);
  margin-bottom: var(--jiange-zhong);
  flex-wrap: wrap;
}

.tongzhi-biaoti-zu {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  min-width: 0;
}

.tongzhi-biaoti {
  font-size: 22px;
  font-weight: 700;
  color: var(--wenben-zhuse);
  margin: 0;
}

.weidu-jiaochi {
  flex-shrink: 0;
  padding: var(--jiange-2) var(--jiange-xiao);
  border-radius: 999px;
  background: color-mix(in srgb, var(--yanse-biaobai) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--yanse-biaobai) 30%, transparent);
  color: var(--tongzhi-fen-wenben);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.6;
  font-variant-numeric: tabular-nums;
}

:root[data-theme='light'] .weidu-jiaochi {
  background: color-mix(in srgb, var(--yanse-biaobai) 10%, transparent);
  border-color: color-mix(in srgb, var(--yanse-biaobai) 24%, transparent);
}

.quanbu-anniu {
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-6);
  padding: var(--jiange-xiao) calc(var(--jiange-12) + var(--jiange-2));
  border-radius: 10px;
  background: var(--boli-beijing-shen);
  color: var(--wenben-zhuse);
  border: 1px solid var(--boli-biankuang);
  font-size: 13px;
  font-weight: 600;
  transition: background var(--dongxiao-biaozhun) ease, opacity var(--dongxiao-biaozhun) ease;
}

.quanbu-anniu svg {
  width: 14px;
  height: 14px;
}

.quanbu-anniu:hover:not(:disabled) {
  filter: brightness(1.08);
}

.quanbu-anniu:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.tongzhi-kong {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-12);
  padding: calc(var(--jiange-da) * 2 + var(--jiange-12)) var(--jiange-da);
  background: var(--tongzhi-kong-mian);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--tongzhi-mian-biankuang);
  border-radius: var(--yuanjiao-da);
}

.kong-tubiao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  border-radius: var(--yuanjiao-zhong);
  background: var(--tongzhi-kong-tubiao-di);
  color: var(--tongzhi-kong-tubiao-se);
}

.kong-tubiao svg {
  width: 36px;
  height: 36px;
}

.kong-wenben {
  font-size: 18px;
  font-weight: 600;
  color: var(--tongzhi-kong-wenben);
  margin: 0;
}

.kong-fuwen {
  font-size: 13px;
  color: var(--tongzhi-kong-fuwen);
  margin: 0;
}

.tongzhi-liebiao {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-10);
}

.tongzhi-xiang {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--jiange-xiao);
  padding: var(--jiange-zhong);
  background: var(--tongzhi-xiang-mian);
  border: 1px solid var(--tongzhi-mian-biankuang);
  border-radius: var(--yuanjiao-zhong);
  cursor: pointer;
  transition:
    background var(--dongxiao-biaozhun) ease,
    border-color var(--dongxiao-biaozhun) ease,
    transform var(--dongxiao-biaozhun) ease;
}

.tongzhi-xiang:hover {
  transform: translateY(-1px);
  background: var(--tongzhi-xiang-xuanfu-mian);
}

.tongzhi-xiang.weidu {
  border-color: color-mix(in srgb, var(--yanse-biaobai) 35%, transparent);
  background: var(--tongzhi-xiang-weidu-mian);
}

.tongzhi-xiang.weidu:hover {
  background: color-mix(in srgb, var(--yanse-biaobai) 12%, var(--tongzhi-xiang-xuanfu-mian));
}

.weidu-yuandian {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  margin-top: var(--jiange-6);
  border-radius: 999px;
  background: var(--yanse-biaobai);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--yanse-biaobai) 18%, transparent);
}

.tongzhi-xiang-shen {
  flex: 1 1 0%;
  min-width: 0;
}

.tongzhi-xiang-dingbu {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--jiange-12);
  margin-bottom: var(--jiange-xiao);
}

.tongzhi-xiang-biaoti {
  color: var(--wenben-zhuse);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.4;
  word-break: break-word;
}

.tongzhi-shijian {
  flex-shrink: 0;
  color: var(--wenben-ciuse);
  font-size: 12px;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}

.tongzhi-neirong {
  margin: 0;
  color: var(--wenben-ciuse);
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}

.tongzhi-xiang-cao {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--jiange-xiao);
}

.yidu-anniu {
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-6);
  padding: var(--jiange-4) var(--jiange-12);
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--yanse-biaobai) 30%, transparent);
  background: color-mix(in srgb, var(--yanse-biaobai) 12%, transparent);
  color: var(--tongzhi-fen-wenben);
  font-size: 12px;
  font-weight: 600;
  transition: background var(--dongxiao-biaozhun) ease, transform var(--dongxiao-biaozhun) ease;
}

:root[data-theme='light'] .yidu-anniu {
  border-color: rgba(196, 56, 95, 0.26);
  background: color-mix(in srgb, var(--yanse-biaobai) 10%, transparent);
}

.yidu-anniu:hover {
  background: color-mix(in srgb, var(--yanse-biaobai) 20%, transparent);
  transform: translateY(-1px);
}

.yidu-anniu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: calc(var(--jujiao-huan-pian-yi) * -1);
}

.yidu-anniu svg {
  width: 13px;
  height: 13px;
}

.liebiao-guodu-enter-active {
  transition: all var(--dongxiao-te-man) var(--quxian-biao-zhun);
}

.liebiao-guodu-leave-active {
  transition: all var(--dongxiao-man) var(--quxian-biao-zhun);
}

.liebiao-guodu-enter-from {
  opacity: 0;
  transform: translateY(12px);
}

.liebiao-guodu-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.liebiao-guodu-move {
  transition: transform var(--dongxiao-te-man) var(--quxian-biao-zhun);
}

@media (max-width: 480px) {
  .tongzhi-yemian {
    padding: var(--jiange-zhong);
  }

  .tongzhi-biaoti {
    font-size: 19px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tongzhi-xiang,
  .tongzhi-xiang:hover,
  .quanbu-anniu,
  .yidu-anniu,
  .yidu-anniu:hover {
    transition: none;
    transform: none;
  }

  .liebiao-guodu-enter-active,
  .liebiao-guodu-leave-active,
  .liebiao-guodu-move {
    transition: none;
  }
}
</style>
