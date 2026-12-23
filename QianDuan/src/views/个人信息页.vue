<template>
  <div ref="页根" class="ge-ren-xin-xi">
    <div class="zi-liao-rongqi">
      <header class="zi-liao-dingbu">
        <button
          type="button"
          class="zi-liao-fanhui"
          data-testid="fan-hui"
          :aria-label="huoQuFanYi('ziLiao', 'fanHui')"
          @click="fanHui"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <h1 class="zi-liao-biaoti">{{ huoQuFanYi('ziLiao', 'geRenXinXi') }}</h1>
      </header>

      <section class="zi-liao-ka" :aria-label="huoQuFanYi('ziLiao', 'geRenXinXi')">
        <div class="zi-liao-toubu">
          <div class="zi-liao-touxiang">
            <TouXiang :tou-xiang="touXiang" :mo-ren-zi="touXiangShouZi" />
          </div>
          <div class="zi-liao-mingcheng-qu">
            <p class="zi-liao-mingcheng">{{ mingCheng }}</p>
            <p class="zi-liao-bianhao-hang">
              <span class="zi-liao-bianhao-biaoqian">{{ huoQuFanYi('ziLiao', 'bianHao') }}</span>
              <span class="zi-liao-bianhao" data-testid="bian-hao">{{ bianHao }}</span>
            </p>
          </div>
        </div>

        <div class="zi-liao-qianming-qu">
          <p class="zi-liao-qianming-biaoqian">{{ huoQuFanYi('ziLiao', 'qianMing') }}</p>
          <p class="zi-liao-qianming" data-testid="qian-ming">{{ qianMingWenBen }}</p>
        </div>

        <div class="zi-liao-anniu-hang">
          <AnNiu 层级="主" 尺寸="标准" data-testid="bian-ji-zi-liao" @click="quBianJi">
            {{ huoQuFanYi('ziLiao', 'bianJiZiLiao') }}
          </AnNiu>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import { use页面就绪 } from '@/composables/use页面就绪'
import TouXiang from '@/components/头像.vue'
import AnNiu from '@/components/按钮.vue'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用用户设置仓库 } from '@/stores/用户设置'

const router = useRouter()
const 用户仓库 = 使用用户仓库()
const 设置仓库 = 使用用户设置仓库()
const 页根 = ref<HTMLElement | null>(null)
const { 首屏就绪 } = use页面就绪(() => 页根.value)

const mingCheng = computed(
  () => 用户仓库.dangQianYongHu?.ni_cheng || 用户仓库.dangQianYongHu?.yong_hu_ming || '',
)
const touXiang = computed(() => 设置仓库.touXiang ?? 用户仓库.dangQianYongHu?.tou_xiang ?? null)
const touXiangShouZi = computed(() => (mingCheng.value || '我').slice(0, 1))
const bianHao = computed(() => 设置仓库.yongHuBianHao || 用户仓库.dangQianYongHu?.id || '')
const qianMing = computed(() => 设置仓库.qianMing ?? 用户仓库.dangQianYongHu?.qian_ming ?? null)
const qianMingWenBen = computed(() => qianMing.value || huoQuFanYi('ziLiao', 'zanWuQianMing'))

function fanHui(): void {
  router.back()
}

function quBianJi(): void {
  void router.push('/zhang-hao-an-quan')
}

onMounted(async () => {
  await 设置仓库.jiaZai()
  await 首屏就绪()
})
</script>

<style scoped>
.ge-ren-xin-xi {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: calc(var(--shi-jiao-kou-gao-du) - var(--daohanglan-gao-du));
  min-height: calc(var(--shi-jiao-kou-gao-du) - var(--daohanglan-gao-du));
  padding: var(--jiange-da);
  overflow-y: auto;
  background: transparent;
}

.zi-liao-rongqi {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-zhong);
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
}

.zi-liao-dingbu {
  display: flex;
  align-items: center;
  gap: var(--jiange-12);
  min-height: 36px;
}

.zi-liao-fanhui {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-zhong);
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  cursor: pointer;
  transition: background var(--dongxiao-kuai) var(--quxian-biao-zhun);
}

.zi-liao-fanhui:hover {
  background: var(--zhuse-dan);
}

.zi-liao-fanhui:focus-visible {
  outline: 2px solid var(--zhuse);
  outline-offset: 2px;
}

.zi-liao-fanhui svg {
  width: 20px;
  height: 20px;
}

.zi-liao-biaoti {
  margin: 0;
  font-size: var(--ziti-da);
  font-weight: 700;
  color: var(--wenben-zhuse);
}

.zi-liao-ka {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-zhong);
  padding: var(--jiange-da);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-da);
  background: var(--beijing-kaopian);
  box-shadow: var(--yinying-2);
}

.zi-liao-toubu {
  display: flex;
  align-items: center;
  gap: var(--jiange-zhong);
  min-width: 0;
}

.zi-liao-touxiang {
  width: 72px;
  height: 72px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: var(--yuanjiao-zhong);
  background: var(--zhuse-dan);
  font-size: 28px;
  font-weight: 700;
  color: var(--zhuse);
}

.zi-liao-touxiang :deep(.touxiang) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.zi-liao-mingcheng-qu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
  min-width: 0;
}

.zi-liao-mingcheng {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--wenben-zhuse);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zi-liao-bianhao-hang {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--jiange-6);
  margin: 0;
  min-width: 0;
}

.zi-liao-bianhao-biaoqian {
  font-size: var(--ziti-xiao);
  color: var(--wenben-tishi);
}

.zi-liao-bianhao {
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  word-break: break-all;
}

.zi-liao-qianming-qu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
  padding: var(--jiange-12);
  border-radius: var(--yuanjiao-zhong);
  background: var(--beijing-ciuse);
}

.zi-liao-qianming-biaoqian {
  margin: 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-tishi);
}

.zi-liao-qianming {
  margin: 0;
  font-size: var(--ziti-zhong);
  line-height: 1.7;
  color: var(--wenben-zhuse);
  word-break: break-word;
  white-space: pre-wrap;
}

.zi-liao-anniu-hang {
  display: flex;
  justify-content: flex-end;
  gap: var(--jiange-12);
}
</style>
