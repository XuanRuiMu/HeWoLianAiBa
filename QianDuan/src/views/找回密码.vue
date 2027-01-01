<template>
  <div class="zhaohui-ju-ke">
    <div class="biaodan-rongqi renzheng-ka-pei-se">
      <div class="juanzhou-gan juanzhou-gan-shang" />
      <div class="biaodan-neirong-qu">
        <div class="biaodan-tou">
          <div class="app-tubiao">💕</div>
          <h1 class="biaodan-biaoti">{{ huoQuFanYi('renZheng', 'wangJiMiMaBiaoTi') }}</h1>
          <p class="biaodan-fu-biaoti">{{ huoQuFanYi('renZheng', 'wangJiMiMaFuBiaoTi') }}</p>
        </div>

        <ol v-if="!chongZhiWanCheng" class="zhaohui-jin-du">
          <li
            v-for="(buZhouMing, xuHao) in buZhouLieBiao"
            :key="buZhouMing"
            class="zhaohui-jin-du-xiang"
            :class="{ huoYue: dangQianBuZhou === xuHao + 1, yiWanCheng: dangQianBuZhou > xuHao + 1 }"
            :aria-current="dangQianBuZhou === xuHao + 1 ? 'step' : undefined"
          >
            <span class="zhaohui-xu-hao">{{ xuHao + 1 }}</span>
            <span class="zhaohui-bu-zhou-wen">{{ buZhouMing }}</span>
          </li>
        </ol>

        <Transition name="zhaohui-jie-guo" mode="out-in">
        <div v-if="chongZhiWanCheng" class="zhaohui-cheng-gong" role="status">
          <p class="zhaohui-cheng-gong-biao-ti">{{ huoQuFanYi('renZheng', 'zhaoHuiChengGongBiaoTi') }}</p>
          <p class="zhaohui-cheng-gong-shuo-ming">{{ huoQuFanYi('renZheng', 'zhaoHuiChengGongShuoMing') }}</p>
          <p class="zhaohui-dao-ji-shi">{{ tiaoZhuanWenBen }}</p>
          <RouterLink class="zhaohui-zhu-anniu zhaohui-qu-deng-lu" :to="dengLuLuYou">
            {{ huoQuFanYi('renZheng', 'zhaoHuiQuDengLu') }}
          </RouterLink>
        </div>

        <form v-else class="zhaohui-biao-dan" @submit.prevent="zhiXingTiJiao">
          <p class="zhaohui-shuo-ming">
            {{ dangQianBuZhou === 1 ? huoQuFanYi('renZheng', 'wangJiMiMaShuoMing') : huoQuFanYi('renZheng', 'wangJiMiMaTiShi') }}
          </p>

          <div class="zhaohui-zi-duan">
            <HengTiaoShuRuKuang
              ref="shouJiHaoKuang"
              标识="zhaohui-shoujihao"
              :class="{ 'gu-ding-shu-ru': dangQianBuZhou === 2 }"
              :模型值="shouJiHao"
              类型="tel"
              :最大长度="11"
              输入模式="numeric"
              自动完成="tel"
              :只读="dangQianBuZhou === 2"
              :上浮="shouJiHaoShangFu"
              :无效="dangQianBuZhou === 1 && shouJiHaoTiShi !== ''"
              必填
              :标签="huoQuFanYi('ui', 'shouJiHao')"
              @geng-xin="shouJiHao = $event"
              @shu-ru="qingLiTiShi"
              @shi-jiao="shouJiHaoShiJiao"
              @pointerdown="zuZhiGuDingJuJiao"
            >
              <template #前缀>
                <span class="gu-ding-qu-hao">+{{ DaLuQuHao }}</span>
              </template>
            </HengTiaoShuRuKuang>
            <p v-if="dangQianBuZhou === 1 && shouJiHaoCuoWuWenBen !== ''" class="zhaohui-zi-duan-ti-shi" role="alert">
              {{ shouJiHaoCuoWuWenBen }}
            </p>
          </div>

          <button
            v-if="dangQianBuZhou === 1"
            type="submit"
            class="zhaohui-zhu-anniu"
            :aria-busy="faSongZhong ? 'true' : 'false'"
            :disabled="!keYiFaSong"
            @click="zhiXingFaSong"
          >
            {{ faSongWenBen }}
          </button>

          <template v-else>
            <div class="zhaohui-zi-duan">
              <HengTiaoShuRuKuang
                ref="yanZhengMaKuang"
                标识="zhaohui-yanzhengma"
                :模型值="yanZhengMa"
                类型="tel"
                :最大长度="6"
                输入模式="numeric"
                自动完成="one-time-code"
                :上浮="yanZhengMaShangFu"
                必填
                :标签="huoQuFanYi('ui', 'yanZhengMa')"
                @geng-xin="yanZhengMa = $event"
                @shu-ru="qingLiTiShi"
              >
                <template #后缀>
                  <button
                    type="button"
                    class="yanzhengma-anniu"
                    :aria-busy="faSongZhong ? 'true' : 'false'"
                    :disabled="!keYiChongFa"
                    @click="zhiXingFaSong"
                  >
                    {{ chongFaWenBen }}
                  </button>
                </template>
              </HengTiaoShuRuKuang>
              <p v-if="yanZhengMaCuoWuWenBen !== ''" class="zhaohui-zi-duan-ti-shi" role="alert">
                {{ yanZhengMaCuoWuWenBen }}
              </p>
            </div>

            <div class="zhaohui-zi-duan">
              <HengTiaoShuRuKuang
                ref="xinMiMaKuang"
                标识="zhaohui-xinmima"
                :模型值="xinMiMa"
                :类型="xianShiXinMiMa ? 'text' : 'password'"
                自动完成="new-password"
                :上浮="xinMiMaShangFu"
                必填
                :标签="huoQuFanYi('renZheng', 'xinMiMa')"
                @geng-xin="xinMiMa = $event"
                @shu-ru="qingLiTiShi"
                @shi-jiao="biaoJiXinMiMaShiJiao"
              >
                <template #后缀>
                  <button
                    type="button"
                    class="mima-qiehuan"
                    :aria-label="xianShiXinMiMa ? huoQuFanYi('ui', 'yinCangMiMa') : huoQuFanYi('ui', 'xianShiMiMa')"
                    :aria-pressed="xianShiXinMiMa"
                    @mousedown.prevent
                    @click="xianShiXinMiMa = !xianShiXinMiMa"
                  >
                    <svg
                      v-if="xianShiXinMiMa"
                      class="mima-tubiao"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path
                        d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
                      />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                    <svg
                      v-else
                      class="mima-tubiao"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </template>
              </HengTiaoShuRuKuang>
            </div>

            <div class="zhaohui-zi-duan">
              <HengTiaoShuRuKuang
                标识="zhaohui-querenmima"
                :模型值="queRenXinMiMa"
                :类型="xianShiQueRenMiMa ? 'text' : 'password'"
                自动完成="new-password"
                :上浮="queRenMiMaShangFu"
                必填
                :标签="huoQuFanYi('renZheng', 'queRenXinMiMa')"
                @geng-xin="queRenXinMiMa = $event"
                @shu-ru="qingLiTiShi"
              >
                <template #后缀>
                  <button
                    type="button"
                    class="mima-qiehuan"
                    :aria-label="
                      xianShiQueRenMiMa ? huoQuFanYi('ui', 'yinCangMiMa') : huoQuFanYi('ui', 'xianShiMiMa')
                    "
                    :aria-pressed="xianShiQueRenMiMa"
                    @mousedown.prevent
                    @click="xianShiQueRenMiMa = !xianShiQueRenMiMa"
                  >
                    <svg
                      v-if="xianShiQueRenMiMa"
                      class="mima-tubiao"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path
                        d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
                      />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                    <svg
                      v-else
                      class="mima-tubiao"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </template>
              </HengTiaoShuRuKuang>
              <p v-if="miMaCuoWuWenBen !== ''" class="zhaohui-zi-duan-ti-shi" role="alert">
                {{ miMaCuoWuWenBen }}
              </p>
            </div>

            <p v-if="biaoDanCuoWuWenBen !== ''" class="zhaohui-biao-dan-ti-shi" role="alert">
              {{ biaoDanCuoWuWenBen }}
            </p>

            <div class="zhaohui-hang">
              <button type="button" class="zhaohui-shang-yi-bu" @click="fanHuiShangYiBu">
                {{ huoQuFanYi('renZheng', 'zhaoHuiShangYiBu') }}
              </button>
              <button
                type="submit"
                class="zhaohui-zhu-anniu zhaohui-ti-jiao"
                :aria-busy="chongZhiZhong ? 'true' : 'false'"
                :disabled="!keYiChongZhi"
              >
                {{ chongZhiZhong ? huoQuFanYi('renZheng', 'chongZhiZhong') : huoQuFanYi('renZheng', 'chongZhiMiMa') }}
              </button>
            </div>
          </template>

        </form>
        </Transition>

        <RouterLink
          v-if="!chongZhiWanCheng"
          class="zhaohui-fan-hui"
          :to="{ name: 'dengLu' }"
          @pointerdown="zhengZaiFanHui = true"
          @blur="zhengZaiFanHui = false"
        >
          {{ huoQuFanYi('renZheng', 'fanHuiDengLu') }}
        </RouterLink>
      </div>
      <div class="juanzhou-gan juanzhou-gan-xia" />
    </div>
    <RenJiYanZheng
      ref="renJiZuJian"
      :xian-shi="renJiXianShi"
      :yong-tu="YanZhengMaYongTu.chongZhiMiMa"
      :deng-dai-zhong="faSongZhong"
      @guan-bi="renJiXianShi = false"
      @ti-jiao="tiJiaoRenJi"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { chongZhiMiMa, faSongMa, YanZhengMaYongTu, type 人机验证答案 } from '@/api/认证'
import HengTiaoShuRuKuang from '@/components/表单/横条输入框.vue'
import RenJiYanZheng from '@/components/认证/人机测试.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { use前台错误 } from '@/composables/use前台错误'
import { 使用认证表单仓库 } from '@/stores/认证表单'
import { shiRenJiYanZhengShiBai, type 人机测试实例 } from '@/utils/人机验证'
import { DaLuQuHao } from '@/utils/手机号'
import { yanZhengMiMa } from '@/utils/输入验证'

const ShouJiHaoZhengZe = /^1[3-9]\d{9}$/
const YanZhengMaZhengZe = /^\d{6}$/

const bd = 使用认证表单仓库()
const route = useRoute()
const router = useRouter()
const { cuoWu: qianTaiCuoWu, jieShou: jieShouQianTai, qingLi: qingLiQianTai } = use前台错误()

const shouJiHao = ref('')
const yanZhengMa = ref('')
const xinMiMa = ref('')
const queRenXinMiMa = ref('')
const xianShiXinMiMa = ref(false)
const xianShiQueRenMiMa = ref(false)
const dangQianBuZhou = ref<1 | 2>(1)
const faSongZhong = ref(false)
const renJiXianShi = ref(false)
const renJiZuJian = ref<人机测试实例 | null>(null)
const chongZhiZhong = ref(false)
const daoJiShi = ref(0)
const tiaoZhuanMiao = ref(0)
const chongZhiWanCheng = ref(false)
const shouJiHaoJiaoCuo = ref(false)
const xinMiMaShiJiao = ref(false)
const zhengZaiFanHui = ref(false)
type ShuRuKuangShiLi = { 聚焦: () => void }
const shouJiHaoKuang = ref<ShuRuKuangShiLi | null>(null)
const yanZhengMaKuang = ref<ShuRuKuangShiLi | null>(null)
const xinMiMaKuang = ref<ShuRuKuangShiLi | null>(null)

let daiCi = 0
let yiTiaoZhuan = false
let daoJiShiDingShiQi: ReturnType<typeof setInterval> | null = null
let tiaoZhuanDingShiQi: ReturnType<typeof setInterval> | null = null

const shouJiHaoShangFu = computed(() => shouJiHao.value.length > 0)
const yanZhengMaShangFu = computed(() => yanZhengMa.value.length > 0)
const xinMiMaShangFu = computed(() => xinMiMa.value.length > 0)
const queRenMiMaShangFu = computed(() => queRenXinMiMa.value.length > 0)

const shouJiHaoHeFa = computed(() => ShouJiHaoZhengZe.test(shouJiHao.value.trim()))
const yanZhengMaHeFa = computed(() => YanZhengMaZhengZe.test(yanZhengMa.value))
const xinMiMaJieGuo = computed(() => yanZhengMiMa(xinMiMa.value))
const xinMiMaHeFa = computed(() => xinMiMaJieGuo.value.heFa)
const miMaYiZhi = computed(() => xinMiMa.value.length > 0 && xinMiMa.value === queRenXinMiMa.value)

const keYiFaSong = computed(
  () => shouJiHaoHeFa.value && daoJiShi.value === 0 && !faSongZhong.value,
)
const keYiChongFa = computed(() => keYiFaSong.value && dangQianBuZhou.value === 2)
const keYiChongZhi = computed(
  () => yanZhengMaHeFa.value && xinMiMaHeFa.value && miMaYiZhi.value && !chongZhiZhong.value,
)

const shouJiHaoTiShi = computed(() =>
  shouJiHaoJiaoCuo.value && !shouJiHaoHeFa.value ? huoQuFanYi('renZheng', 'shouJiHaoGeShiCuoWu') : '',
)

const miMaTiShi = computed(() => {
  if (!xinMiMaShiJiao.value && queRenXinMiMa.value.length === 0) return ''
  if (!xinMiMaJieGuo.value.heFa) return xinMiMaJieGuo.value.xiaoXi ?? ''
  if (queRenXinMiMa.value.length > 0 && !miMaYiZhi.value) return huoQuFanYi('renZheng', 'miMaBuYiZhi')
  return ''
})

const qingQiuCuoWuWeiZhi = ref<'' | 'shouJiHao' | 'yanZhengMa' | 'miMa' | 'biaoDan'>('')

const qingQiuCuoWuWenBen = computed(() => {
  if (qingQiuCuoWuWeiZhi.value === '') return ''
  return qianTaiCuoWu.value?.lianAiWenAn || ''
})

const biaoDanCuoWuWenBen = computed(() =>
  qingQiuCuoWuWeiZhi.value === 'biaoDan' ? qingQiuCuoWuWenBen.value : '',
)

const shouJiHaoCuoWuWenBen = computed(() => {
  if (qingQiuCuoWuWeiZhi.value === 'shouJiHao') return qingQiuCuoWuWenBen.value
  return shouJiHaoTiShi.value
})

const yanZhengMaCuoWuWenBen = computed(() =>
  qingQiuCuoWuWeiZhi.value === 'yanZhengMa' ? qingQiuCuoWuWenBen.value : '',
)

const miMaCuoWuWenBen = computed(() => {
  if (qingQiuCuoWuWeiZhi.value === 'miMa') return qingQiuCuoWuWenBen.value
  return miMaTiShi.value
})

const buZhouLieBiao = computed(() => [
  huoQuFanYi('renZheng', 'zhaoHuiBuZhouYi'),
  huoQuFanYi('renZheng', 'zhaoHuiBuZhouEr'),
])

const faSongWenBen = computed(() =>
  faSongZhong.value ? huoQuFanYi('renZheng', 'faSongZhong') : huoQuFanYi('renZheng', 'huoQuYanZhengMa'),
)

const chongFaWenBen = computed(() => {
  if (faSongZhong.value) return huoQuFanYi('renZheng', 'faSongZhong')
  if (daoJiShi.value > 0) {
    return huoQuFanYi('renZheng', 'zhaoHuiDaoJiShi').replace('{miao}', String(daoJiShi.value))
  }
  return huoQuFanYi('renZheng', 'zhaoHuiChongFa')
})

const tiaoZhuanWenBen = computed(() =>
  huoQuFanYi('renZheng', 'zhaoHuiZiDongTiaoZhuan').replace('{miao}', String(tiaoZhuanMiao.value)),
)

const dengLuLuYou = computed(() => ({
  name: 'dengLu',
  query: shouJiHaoHeFa.value ? { shouJiHao: shouJiHao.value.trim() } : {},
}))

function duQuZhiBiaoMiao(ming: string, houBei: number): number {
  const yuanShi = getComputedStyle(document.documentElement).getPropertyValue(ming).trim()
  const zhi = Number.parseFloat(yuanShi)
  return Number.isFinite(zhi) && zhi > 0 ? Math.round(zhi) : houBei
}

function tingZhiDaoJiShi(): void {
  if (daoJiShiDingShiQi !== null) {
    clearInterval(daoJiShiDingShiQi)
    daoJiShiDingShiQi = null
  }
}

function tingZhiTiaoZhuan(): void {
  if (tiaoZhuanDingShiQi !== null) {
    clearInterval(tiaoZhuanDingShiQi)
    tiaoZhuanDingShiQi = null
  }
}

function kaiShiDaoJiShi(): void {
  tingZhiDaoJiShi()
  daoJiShi.value = duQuZhiBiaoMiao('--zhao-hui-dao-ji-shi-miao', 60)
  daoJiShiDingShiQi = setInterval(() => {
    daoJiShi.value -= 1
    if (daoJiShi.value <= 0) {
      daoJiShi.value = 0
      tingZhiDaoJiShi()
    }
  }, 1000)
}

function kaiShiTiaoZhuan(): void {
  tingZhiTiaoZhuan()
  tiaoZhuanMiao.value = duQuZhiBiaoMiao('--zhao-hui-tiao-zhuan-miao', 8)
  tiaoZhuanDingShiQi = setInterval(() => {
    tiaoZhuanMiao.value -= 1
    if (tiaoZhuanMiao.value <= 0) {
      tiaoZhuanMiao.value = 0
      tingZhiTiaoZhuan()
      qianWangDengLu()
    }
  }, 1000)
}

function qingLiTiShi(): void {
  qingQiuCuoWuWeiZhi.value = ''
  qingLiQianTai()
}

function shouJiHaoShiJiao(): void {
  if (zhengZaiFanHui.value) return
  shouJiHaoJiaoCuo.value = true
}

function biaoJiXinMiMaShiJiao(): void {
  if (zhengZaiFanHui.value) return
  xinMiMaShiJiao.value = true
}

function juJiao(kong: typeof shouJiHaoKuang): void {
  void nextTick(() => kong.value?.聚焦())
}

function zuZhiGuDingJuJiao(shiJian: PointerEvent): void {
  if (dangQianBuZhou.value === 2) shiJian.preventDefault()
}

function fanHuiShangYiBu(): void {
  daiCi += 1
  faSongZhong.value = false
  dangQianBuZhou.value = 1
  qingLiTiShi()
  juJiao(shouJiHaoKuang)
}

function qianWangDengLu(): void {
  if (yiTiaoZhuan) return
  yiTiaoZhuan = true
  tingZhiDaoJiShi()
  tingZhiTiaoZhuan()
  void router.push(dengLuLuYou.value)
}

function zhiXingFaSong(): void {
  if (!keYiFaSong.value || renJiXianShi.value) return
  shouJiHaoJiaoCuo.value = true
  if (dangQianBuZhou.value === 1 && !shouJiHaoHeFa.value) {
    juJiao(shouJiHaoKuang)
    return
  }
  renJiXianShi.value = true
}

async function tiJiaoRenJi(yanZheng: 人机验证答案): Promise<void> {
  if (faSongZhong.value) return
  const dai = ++daiCi
  const hao = shouJiHao.value.trim()
  faSongZhong.value = true
  qingLiTiShi()
  qingQiuCuoWuWeiZhi.value = dangQianBuZhou.value === 1 ? 'shouJiHao' : 'yanZhengMa'
  try {
    await faSongMa(hao, YanZhengMaYongTu.chongZhiMiMa, undefined, yanZheng)
    if (dai !== daiCi) return
    renJiXianShi.value = false
    shouJiHao.value = hao
    dangQianBuZhou.value = 2
    kaiShiDaoJiShi()
  } catch (cuoWu) {
    if (dai !== daiCi) return
    if (shiRenJiYanZhengShiBai(cuoWu)) {
      qingQiuCuoWuWeiZhi.value = ''
      renJiZuJian.value?.biaoShiYanZhengShiBai()
      return
    }
    renJiXianShi.value = false
    jieShouQianTai(cuoWu, zhiXingFaSong)
  } finally {
    if (dai === daiCi) faSongZhong.value = false
  }
}

function zhiXingTiJiao(): void {
  if (dangQianBuZhou.value === 1) {
    void zhiXingFaSong()
    return
  }
  if (chongZhiZhong.value) return
  if (!keYiChongZhi.value) {
    if (!yanZhengMaHeFa.value) juJiao(yanZhengMaKuang)
    else if (!xinMiMaHeFa.value || !miMaYiZhi.value) {
      xinMiMaShiJiao.value = true
      juJiao(xinMiMaKuang)
    }
    return
  }
  void zhiXingChongZhi()
}

async function zhiXingChongZhi(): Promise<void> {
  const dai = ++daiCi
  const hao = shouJiHao.value.trim()
  const ma = yanZhengMa.value
  const miMa = xinMiMa.value
  const queRen = queRenXinMiMa.value
  chongZhiZhong.value = true
  qingLiTiShi()
  qingQiuCuoWuWeiZhi.value = 'biaoDan'
  try {
    await chongZhiMiMa({ shouJiHao: hao, yanZhengMa: ma, xinMiMa: miMa, queRenXinMiMa: queRen })
    if (dai !== daiCi) return
    tingZhiDaoJiShi()
    daoJiShi.value = 0
    bd.qingKongDengLuZhuCe()
    bd.dengLuShouJiHao = hao
    bd.dengLuMiMa = ''
    yanZhengMa.value = ''
    xinMiMa.value = ''
    queRenXinMiMa.value = ''
    chongZhiWanCheng.value = true
    kaiShiTiaoZhuan()
  } catch (cuoWu) {
    if (dai !== daiCi) return
    jieShouQianTai(cuoWu, zhiXingChongZhi)
  } finally {
    if (dai === daiCi) chongZhiZhong.value = false
  }
}

onMounted(() => {
  const daiRu = typeof route.query.shouJiHao === 'string' ? route.query.shouJiHao.trim() : ''
  if (ShouJiHaoZhengZe.test(daiRu)) shouJiHao.value = daiRu
  else if (ShouJiHaoZhengZe.test(bd.dengLuShouJiHao)) shouJiHao.value = bd.dengLuShouJiHao
  juJiao(shouJiHaoKuang)
})

onBeforeUnmount(() => {
  daiCi += 1
  tingZhiDaoJiShi()
  tingZhiTiaoZhuan()
})
</script>

<style scoped>.zhaohui-ju-ke {

.zhaohui-jie-guo-enter-active,
.zhaohui-jie-guo-leave-active {
  transition:
    opacity var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    transform var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.zhaohui-jie-guo-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.zhaohui-jie-guo-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@media (prefers-reduced-motion: reduce) {
  .zhaohui-jie-guo-enter-active,
  .zhaohui-jie-guo-leave-active {
    transition: opacity var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
  }

  .zhaohui-jie-guo-enter-from,
  .zhaohui-jie-guo-leave-to {
    transform: none;
  }
}
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: var(--zhao-hui-ju-ke-kuan);
  margin: auto;
}

.biaodan-rongqi {
  --zihao-biaoti: 20px;
  --zihao-tubiao: 22px;
  width: 100%;
  display: flex;
  flex-direction: column;
  --ka-heng-nei-ju: var(--ka-heng-nei-ju-dangqian, var(--renzheng-ka-nei-ju-heng));
  background-color: var(--renzheng-mian-se);
  border: var(--renzheng-ka-bian-kuan) solid var(--ka-jin-xian);
  border-radius: var(--yuanjiao-xiao);
  outline: var(--renzheng-ka-bian-kuan) solid var(--ka-jin-xian);
  outline-offset: calc(var(--renzheng-ka-nei-xian-pian-yi) * -1);
  box-shadow:
    0 24px 48px rgba(2, 4, 14, 0.42),
    0 6px 14px rgba(2, 4, 14, 0.34);
  padding: var(--ka-duan-luo) var(--ka-heng-nei-ju);
  position: relative;
  overflow: hidden;
}

.biaodan-rongqi::before {
  content: '';
  position: absolute;
  top: 7px;
  left: 7px;
  right: 7px;
  height: 14px;
  background: repeating-conic-gradient(
    from var(--renzheng-shan-guang-qi-jiao) at 50% 130%,
    var(--ka-guang-wen) 0deg 6deg,
    transparent 6deg 12deg
  );
  border-radius: 0 0 999px 999px;
  pointer-events: none;
}

.juanzhou-gan {
  opacity: 0;
}

.biaodan-neirong-qu {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.biaodan-tou {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-6);
  margin-bottom: var(--jiange-da);
}

.app-tubiao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  margin-bottom: 0;
  font-size: var(--zihao-tubiao);
  line-height: 1;
  border: 1px solid var(--ka-jin-xian);
  border-radius: 50%;
  background-color: var(--ka-jin-mian);
  filter: none;
  animation: none;
}

.biaodan-biaoti {
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'STSong', SimSun, serif;
  font-size: var(--zihao-biaoti);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.12em;
  text-indent: 0.12em;
  color: var(--ka-zhu-wen);
  margin: 0;
  text-shadow: none;
}

.biaodan-fu-biaoti {
  font-size: var(--ziti-xiao);
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.06em;
  text-indent: 0.06em;
  color: var(--ka-ci-wen);
  text-shadow: none;
  margin: 0;
}

.zhaohui-jin-du {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--zhao-hui-jin-du-jian-ju);
  margin: 0 0 var(--zhao-hui-jin-du-xia-ju);
  padding: 0;
  list-style: none;
}

.zhaohui-jin-du-xiang {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  padding-bottom: var(--zhao-hui-jin-du-xian-gao);
  border-bottom: var(--zhao-hui-jin-du-xian-gao) solid transparent;
  font-size: var(--ziti-xiao);
  color: var(--ka-san-wen);
  transition:
    color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.zhaohui-jin-du-xiang.huoYue {
  color: var(--ka-zhu-wen);
  font-weight: 700;
  border-bottom-color: var(--ka-jin);
}

.zhaohui-jin-du-xiang.yiWanCheng {
  color: var(--ka-ci-wen);
}

.zhaohui-xu-hao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--zhao-hui-xu-hao-chi-cun);
  height: var(--zhao-hui-xu-hao-chi-cun);
  border: var(--shuru-kuang-biankuang) solid currentColor;
  border-radius: 50%;
  font-size: var(--ziti-xiao);
  font-weight: 700;
  line-height: 1;
  flex-shrink: 0;
}

.zhaohui-biao-dan {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-da);
  width: 100%;
}

.zhaohui-shuo-ming {
  margin: 0;
  font-size: var(--ziti-xiao);
  font-weight: 400;
  line-height: 1.7;
  color: var(--ka-san-wen);
}

.zhaohui-zi-duan {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-2);
  min-width: 0;
}

.zhaohui-zi-duan-ti-shi {
  margin: 0;
  font-size: var(--ziti-xiao);
  font-weight: 400;
  line-height: 1.6;
  color: var(--ka-cuo);
}

.zhaohui-biao-dan-ti-shi {
  margin: 0;
  font-size: var(--ziti-xiao);
  font-weight: 400;
  line-height: 1.6;
  color: var(--ka-cuo);
}

.zhaohui-hang {
  display: flex;
  align-items: flex-start;
  gap: var(--jiange-12);
}

.zhaohui-ti-jiao {
  flex: 1;
  min-width: 0;
  width: auto;
}

.zhaohui-shang-yi-bu {
  flex: none;
  height: var(--zhao-hui-shang-yi-bu-gao);
  min-height: var(--zhao-hui-shang-yi-bu-gao);
  padding: 0 var(--jiange-zhong);
  background: transparent;
  color: var(--ka-ci-wen);
  border: 1px solid var(--ka-jin);
  border-radius: var(--yuanjiao-xiao);
  font-family: inherit;
  font-size: var(--ziti-zhong);
  font-weight: 400;
  cursor: pointer;
  transition:
    background-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.zhaohui-shang-yi-bu:hover:not(:disabled) {
  background: var(--ka-jin-mian);
  color: var(--ka-zhu-wen);
  border-color: var(--ka-jin);
}

.zhaohui-shang-yi-bu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.zhaohui-shang-yi-bu:active:not(:disabled) {
  background: var(--ka-jin-xian);
}

.zhaohui-shang-yi-bu:disabled {
  color: var(--ka-san-wen);
  border-color: var(--ka-jin-xian);
  cursor: not-allowed;
}

.zhaohui-cheng-gong {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-da);
}

.zhaohui-cheng-gong-biao-ti {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-4);
  font-size: var(--zihao-biaoti);
  font-weight: 700;
  line-height: 1.4;
  color: var(--ka-zhu-wen);
}

.zhaohui-cheng-gong-shuo-ming {
  margin: 0;
  font-size: var(--ziti-zhong);
  font-weight: 400;
  line-height: 1.7;
  color: var(--ka-zhu-wen);
}

.zhaohui-dao-ji-shi {
  font-size: var(--ziti-zhong);
  font-weight: 400;
  color: var(--ka-san-wen);
  text-align: center;
}

.zhaohui-fan-hui {
  position: relative;
  display: inline-flex;
  align-self: center;
  align-items: center;
  justify-content: center;
  margin-top: var(--jiange-xiao);
  padding: 0 var(--jiange-12);
  font-size: var(--ziti-zhong);
  font-weight: 400;
  color: var(--ka-ci-wen);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  cursor: pointer;
  transition: color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.zhaohui-fan-hui::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  width: 100%;
  min-width: var(--shuru-anniu-re-ku);
  height: var(--shuru-anniu-re-ku);
  transform: translateX(-50%);
}

.zhaohui-fan-hui:hover {
  color: var(--ka-zhu-wen);
}

.zhaohui-fan-hui:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.zhaohui-fan-hui:active {
  color: var(--ka-jin-shen);
}

:root[data-theme='light'] .biaodan-biaoti {
  color: var(--ka-zhu-wen);
}

:root[data-theme='light'] .biaodan-fu-biaoti {
  color: var(--ka-ci-wen);
}

.zhaohui-zhu-anniu {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: var(--zhao-hui-shang-yi-bu-gao);
  min-height: var(--shuru-anniu-re-ku);
  margin: 0;
  padding: 0 var(--jiange-da);
  background: linear-gradient(180deg, var(--ka-jin-liang), var(--ka-jin));
  color: var(--ka-mo);
  border: 1px solid var(--ka-jin-shen);
  border-radius: var(--yuanjiao-xiao);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'STSong', SimSun, serif;
  font-size: var(--ziti-zhong);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-indent: 0.08em;
  text-decoration: none;
  cursor: pointer;
  box-shadow:
    0 4px 10px rgba(2, 4, 14, 0.32),
    0 1px 2px rgba(2, 4, 14, 0.24);
  overflow: visible;
  position: relative;
  transition:
    filter var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    transform var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    box-shadow var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.zhaohui-zhu-anniu:hover:not(:disabled) {
  background: linear-gradient(180deg, var(--ka-jin-liang), var(--ka-jin));
  color: var(--ka-mo);
  border-color: var(--ka-jin-shen);
  box-shadow:
    0 6px 14px rgba(2, 4, 14, 0.34),
    0 1px 2px rgba(2, 4, 14, 0.24);
  filter: brightness(1.04);
  transform: none;
}

.zhaohui-zhu-anniu:active:not(:disabled) {
  background: linear-gradient(180deg, var(--ka-jin-liang), var(--ka-jin));
  filter: brightness(0.96);
  transform: translateY(1px);
  box-shadow: 0 2px 6px rgba(2, 4, 14, 0.3);
}

.zhaohui-zhu-anniu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.zhaohui-zhu-anniu:disabled {
  background: var(--ka-jin-mian);
  background-image: none;
  border-color: var(--ka-jin-xian);
  color: var(--ka-san-wen);
  cursor: not-allowed;
  opacity: 1;
  transform: none;
  box-shadow: none;
}

:deep(.shuru-zu.gu-ding-shu-ru .shuru-zhu-ti::after) {
  background-size: 0% 100%, 100% 100%;
  transition: none;
}

:deep(.shuru-zu.gu-ding-shu-ru .fudong-biaoqian) {
  transition: none;
}

:deep(.shuru-zu.gu-ding-shu-ru .fenlie-shuru[readonly]) {
  caret-color: transparent;
  cursor: default;
}

.yanzhengma-anniu {
  flex: none;
  min-height: var(--shuru-anniu-re-ku);
  padding: 0 var(--jiange-12);
  background: transparent;
  color: var(--ka-ci-wen);
  border: 1px solid var(--ka-jin);
  border-radius: var(--yuanjiao-xiao);
  font-family: inherit;
  font-size: var(--ziti-xiao);
  font-weight: 400;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.yanzhengma-anniu:hover:not(:disabled) {
  background: var(--ka-jin-mian);
  color: var(--ka-zhu-wen);
  border-color: var(--ka-jin);
}

.yanzhengma-anniu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.yanzhengma-anniu:disabled {
  color: var(--ka-san-wen);
  border-color: var(--ka-jin-xian);
  cursor: not-allowed;
  opacity: 1;
}

:deep(.fenlie-shuru) {
  color: var(--ka-zhu-wen);
  caret-color: var(--ka-ci-wen);
  font-size: var(--shuru-kuang-zihao);
  letter-spacing: 0.02em;
  -webkit-text-fill-color: var(--ka-zhu-wen);
}

:deep(.fenlie-shuru:-webkit-autofill),
:deep(.fenlie-shuru:-webkit-autofill:hover),
:deep(.fenlie-shuru:-webkit-autofill:focus),
:deep(.fenlie-shuru:-webkit-autofill:active) {
  -webkit-text-fill-color: var(--ka-zhu-wen) !important;
  caret-color: var(--ka-ci-wen) !important;
  background-color: var(--renzheng-mian-se) !important;
}

:deep(.fudong-biaoqian) {
  color: var(--ka-ci-wen);
  font-size: var(--shuru-kuang-zihao);
  letter-spacing: 0.02em;
}

:deep(.shuru-zu.shangFu .fudong-biaoqian),
:deep(.shuru-zu:has(> .shuru-zhu-ti > .fenlie-shuru:focus) .fudong-biaoqian),
:deep(.shuru-zu:has(.fenlie-shuru:-webkit-autofill) .fudong-biaoqian) {
  color: var(--ka-ci-wen);
  font-size: var(--ziti-xiao);
}

.mima-qiehuan {
  position: relative;
  align-self: flex-end;
  padding: 0 0 var(--jiange-10);
  color: var(--ka-ci-wen);
  border-radius: var(--yuanjiao-xiao);
}

.mima-qiehuan::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--shuru-anniu-re-ku);
  height: var(--shuru-anniu-re-ku);
  transform: translate(-50%, -50%);
}

.mima-qiehuan:hover {
  color: var(--ka-zhu-wen);
}

.mima-qiehuan:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

@media (max-width: 767px) {
  .zhaohui-hang {
    flex-direction: column-reverse;
  }
  .zhaohui-shang-yi-bu {
    width: 100%;
  }
  .zhaohui-hang .zhaohui-zhu-anniu {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  :deep(.fudong-biaoqian),
  .app-tubiao,
  .biaodan-tou,
  .zhaohui-jin-du-xiang,
  .zhaohui-shang-yi-bu,
  .zhaohui-fan-hui,
  .zhaohui-zhu-anniu,
  .mima-qiehuan {
    transition: none !important;
  }
}
</style>