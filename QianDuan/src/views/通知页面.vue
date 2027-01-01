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
        <div class="tongzhi-dingbu-cao">
          <button
            class="shezhi-anniu"
            type="button"
            data-testid="tongzhi-she-zhi"
            @click="daKaiSheZhi"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
            </svg>
            {{ huoQuFanYi('tongZhi', 'tongZhiSheZhi') }}
          </button>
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
        </div>
      </header>

      <p
        v-if="qunYaoQingTiShi"
        class="tongzhi-yaoqing-jieguo"
        role="status"
        data-testid="tongzhi-yaoqing-jieguo"
      >
        {{ qunYaoQingTiShi }}
      </p>

      <div class="leixing-shai" role="tablist" :aria-label="huoQuFanYi('tongZhi', 'quanBu')">
        <button
          v-for="xiang in leiXingXuanXiang"
          :key="xiang.zhi || 'quanBu'"
          type="button"
          class="leixing-chip"
          :class="{ 'leixing-chip--xuan': dangQianLeiXing === xiang.zhi }"
          :data-testid="`leixing-chip-${xiang.zhi || 'quanBu'}`"
          role="tab"
          :aria-selected="dangQianLeiXing === xiang.zhi"
          @click="qieHuanLeiXing(xiang.zhi)"
        >
          {{ xiang.wenZi }}
        </button>
      </div>

      <ZhuangTaiJuZhongKe v-if="qianTaiCuoWu" class="tongzhi-cuowu-ke">
        <RequestError
          :cuo-wu="qianTaiCuoWu"
          :zhong-zai="qianTaiZhuangTai === 'loading'"
          @chong-shi="chongShi"
        />
      </ZhuangTaiJuZhongKe>

      <div
        v-else-if="xianShiLieBiao.length === 0 && qianTaiZhuangTai === 'loading'"
        class="tongzhi-dengdai"
        aria-hidden="true"
      />

      <div v-else-if="xianShiLieBiao.length === 0" class="tongzhi-kong">
        <span class="kong-tubiao" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4" />
          </svg>
        </span>
        <p class="kong-wenben">{{ huoQuFanYi('tongZhi', 'zanWuTongZhi') }}</p>
        <p class="kong-fuwen">{{ huoQuFanYi('tongZhi', 'xinXiTiShi') }}</p>
      </div>

      <div v-else class="tongzhi-fenzu-liebiao">
        <section
          v-for="zu in fenZuLieBiao"
          :key="zu.lei_xing"
          class="tongzhi-fenzu"
          :data-leixing="zu.lei_xing"
        >
          <h2 class="fenzu-biaoti">{{ leiXingWenBen(zu.lei_xing) }}</h2>
          <TransitionGroup name="liebiao-guodu" tag="div" class="tongzhi-liebiao">
            <article
              v-for="tongZhi in zu.lie_biao"
              :key="tongZhi.id"
              class="tongzhi-xiang"
              :class="{ weidu: !tongZhi.yi_du }"
              :data-testid="`tongzhi-xiang-${tongZhi.id}`"
              :role="tongZhi.yi_du ? undefined : 'button'"
              :tabindex="tongZhi.yi_du ? undefined : 0"
              @click="dianJiTongZhi(tongZhi)"
              @keydown.enter.prevent="dianJiTongZhi(tongZhi)"
              @keydown.space.prevent="dianJiTongZhi(tongZhi)"
            >
              <span v-if="!tongZhi.yi_du" class="weidu-yuandian" aria-hidden="true" />
              <div class="tongzhi-xiang-shen">
                <div class="tongzhi-xiang-dingbu">
                  <span class="tongzhi-xiang-biaoti">{{ tongZhi.biao_ti }}</span>
                  <span class="tongzhi-shijian">{{ geShiHuaShiJian(tongZhi.chuang_jian_shi_jian) }}</span>
                </div>
                <div class="tongzhi-leixing-hang">
                  <span class="tongzhi-leixing-biaoqian">{{ leiXingWenBen(tongZhi.lei_xing) }}</span>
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
        </section>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="tongzhi-xiangqing">
        <div
          v-if="xiangQingTongZhi"
          class="tongzhi-xiangqing-fuceng"
          role="dialog"
          aria-modal="true"
          :aria-label="huoQuFanYi('tongZhi', 'xiangQing')"
          @click.self="guanBiXiangQing"
        >
          <div class="tongzhi-xiangqing-ka">
            <header class="tongzhi-xiangqing-dingbu">
              <h2 class="tongzhi-xiangqing-biaoti">{{ xiangQingTongZhi.biao_ti }}</h2>
              <button
                class="tongzhi-xiangqing-guanbi"
                type="button"
                :aria-label="huoQuFanYi('tongZhi', 'guanBi')"
                @click="guanBiXiangQing"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M7 7l10 10M17 7L7 17" />
                </svg>
              </button>
            </header>
            <div class="tongzhi-xiangqing-yuanxinxi">
              <span class="tongzhi-leixing-biaoqian">{{ leiXingWenBen(xiangQingTongZhi.lei_xing) }}</span>
              <span class="tongzhi-shijian">{{ geShiHuaShiJian(xiangQingTongZhi.chuang_jian_shi_jian) }}</span>
            </div>
            <p class="tongzhi-xiangqing-neirong">
              {{ xiangQingTongZhi.nei_rong || huoQuFanYi('tongZhi', 'zanWuXiangQing') }}
            </p>
            <div
              v-if="shiQunYaoQingXiangQing"
              class="tongzhi-yaoqing-cao"
              data-testid="tongzhi-yaoqing-cao"
            >
              <template v-if="qunYaoQingQunId">
                <p class="tongzhi-yaoqing-tishi">
                  {{ huoQuFanYi('tongZhi', 'qunYaoQingDaiQueRenTiShi') }}
                </p>
                <p
                  v-if="qunYaoQingCuoWu"
                  class="tongzhi-yaoqing-cuowu"
                  role="alert"
                  data-testid="tongzhi-yaoqing-cuowu"
                >
                  {{ qunYaoQingCuoWu }}
                </p>
                <div class="tongzhi-yaoqing-anniu-zu">
                  <AnNiu
                    层级="主"
                    尺寸="紧凑"
                    :disabled="qunYaoQingChuLiZhong"
                    data-testid="tongzhi-yaoqing-jieshou"
                    @click="jieShouQunYaoQingDianJi"
                  >
                    {{
                      qunYaoQingChuLiZhong
                        ? huoQuFanYi('tongZhi', 'qunYaoQingJieShouZhong')
                        : huoQuFanYi('tongZhi', 'qunYaoQingJieShou')
                    }}
                  </AnNiu>
                  <AnNiu
                    层级="弱"
                    尺寸="紧凑"
                    :disabled="qunYaoQingChuLiZhong"
                    data-testid="tongzhi-yaoqing-jujue"
                    @click="juJueQunYaoQingDianJi"
                  >
                    {{ huoQuFanYi('tongZhi', 'qunYaoQingJuJue') }}
                  </AnNiu>
                </div>
              </template>
              <p v-else class="tongzhi-yaoqing-tishi" data-testid="tongzhi-yaoqing-queshi">
                {{ huoQuFanYi('tongZhi', 'qunYaoQingQueQunXinXi') }}
              </p>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="tongzhi-shezhi">
        <div
          v-if="sheZhiXianShi"
          class="tongzhi-shezhi-fuceng"
          role="dialog"
          aria-modal="true"
          :aria-label="huoQuFanYi('tongZhi', 'tongZhiSheZhi')"
          @click.self="guanBiSheZhi"
        >
          <div class="tongzhi-shezhi-ka">
            <header class="tongzhi-shezhi-dingbu">
              <h2 class="tongzhi-shezhi-biaoti">{{ huoQuFanYi('tongZhi', 'tongZhiSheZhi') }}</h2>
              <button
                class="tongzhi-shezhi-guanbi"
                type="button"
                :aria-label="huoQuFanYi('tongZhi', 'guanBi')"
                @click="guanBiSheZhi"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M7 7l10 10M17 7L7 17" />
                </svg>
              </button>
            </header>
            <p class="tongzhi-shezhi-shuoming">{{ huoQuFanYi('tongZhi', 'sheZhiShuoMing') }}</p>
            <p v-if="caoZuoTiShi" class="tongzhi-shezhi-tishi" role="status">{{ caoZuoTiShi }}</p>
            <section
              v-for="fenQu in pianHaoFenQu"
              :key="fenQu.leiXing"
              class="shezhi-fenqu"
              :data-testid="`shezhi-fenqu-${fenQu.leiXing}`"
            >
              <h3 class="shezhi-fenqu-biaoti">{{ fenQu.biaoTi }}</h3>
              <p class="shezhi-fenqu-shuoming" :data-testid="`shezhi-moren-${fenQu.leiXing}`">
                {{ fenQu.shuoMing }}
              </p>
              <p v-if="fenQu.duiXiang.length === 0" class="shezhi-kong">
                {{ huoQuFanYi('tongZhi', 'zanWuSheZhiDuiXiang') }}
              </p>
              <div
                v-for="duiXiang in fenQu.duiXiang"
                :key="duiXiang.id"
                class="shezhi-duixiang"
                :data-testid="`${fenQu.testid}-${duiXiang.id}`"
              >
                <span class="shezhi-duixiang-ming">{{ duiXiang.ming_cheng }}</span>
                <div class="shezhi-zhuangtai-zu" role="group" :aria-label="duiXiang.ming_cheng">
                  <AnNiu
                    v-for="zhuangTaiXiang in zhuangTaiXuanXiang"
                    :key="zhuangTaiXiang.zhi"
                    :层级="dangQianZhuangTai(fenQu.leiXing, duiXiang.id) === zhuangTaiXiang.zhi ? '主' : '弱'"
                    尺寸="紧凑"
                    class="shezhi-zhuangtai-an"
                    :class="{ 'shezhi-zhuangtai--xuan': dangQianZhuangTai(fenQu.leiXing, duiXiang.id) === zhuangTaiXiang.zhi }"
                    :data-testid="`${fenQu.testid}-${duiXiang.id}-${zhuangTaiXiang.zhi}`"
                    :aria-pressed="dangQianZhuangTai(fenQu.leiXing, duiXiang.id) === zhuangTaiXiang.zhi"
                    :disabled="pianHaoBaoCunZhong"
                    @click="sheZhiDuiXiang(fenQu.leiXing, duiXiang.id, zhuangTaiXiang.zhi)"
                  >
                    {{ zhuangTaiXiang.wenZi }}
                  </AnNiu>
                </div>
              </div>
            </section>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { 使用通知仓库 } from '@/stores/通知'
import { 使用反馈仓库 } from '@/stores/反馈'
import { jieShouQunYaoQing, juJueQunYaoQing } from '@/api/群聊'
import { huoQuFanYi } from '@/config/翻译表'
import { weiDuFengDing } from '@/utils/未读封顶'
import { 归一前台错误 } from '@/utils/前台错误'
import AnNiu from '@/components/按钮.vue'
import RequestError from '@/components/请求错误.vue'
import ZhuangTaiJuZhongKe from '@/components/状态居中壳.vue'
import { use前台错误 } from '@/composables/use前台错误'
import { use页面就绪 } from '@/composables/use页面就绪'
import type {
  TongZhiDuiXiangLeiXing,
  TongZhiLeiXing,
  TongZhiPianHaoZhuangTai,
  TongZhiXiang,
} from '@/api/通知'

const 通知仓库 = 使用通知仓库()
const router = useRouter()
const caoZuoZhong = ref(false)
const sheZhiXianShi = ref(false)
const pianHaoBaoCunZhong = ref(false)
const caoZuoTiShi = ref('')
const xiangQingTongZhi = ref<TongZhiXiang | null>(null)
const qunYaoQingChuLiZhong = ref(false)
const qunYaoQingCuoWu = ref('')
const qunYaoQingTiShi = ref('')
const { cuoWu: qianTaiCuoWu, zhuangTai: qianTaiZhuangTai, yunXing, chongShi } = use前台错误()
const 页根 = ref<HTMLElement | null>(null)
const { 首屏就绪 } = use页面就绪(() => 页根.value)

const leiXingShunXu: TongZhiLeiXing[] = [
  'haoYouShenQing',
  'haoYouShenQingJieGuo',
  'xiTongGongGao',
  'zhangHaoAnQuan',
  'fanKuiJieGuo',
  'qunYaoQing',
  'qunRuQunTongZhi',
  'qunTiJi',
  'qunGongGao',
  'qunShenQing',
  'qunShenQingJieGuo',
  'qunBeiYiChu',
  'qunJieSan',
  'qunZhuanRang',
  'qunTuiQun',
  'haoYouXiaoXi',
  'aiXiaoXi',
  'qunXiaoXi',
]

const leiXingWenZiBiao: Record<TongZhiLeiXing, string> = {
  haoYouShenQing: 'leiXingHaoYouShenQing',
  haoYouShenQingJieGuo: 'leiXingHaoYouShenQingJieGuo',
  xiTongGongGao: 'leiXingXiTongGongGao',
  zhangHaoAnQuan: 'leiXingZhangHaoAnQuan',
  fanKuiJieGuo: 'leiXingFanKuiJieGuo',
  qunYaoQing: 'leiXingQunYaoQing',
  qunRuQunTongZhi: 'leiXingQunRuQunTongZhi',
  qunTiJi: 'leiXingQunTiJi',
  qunGongGao: 'leiXingQunGongGao',
  qunShenQing: 'leiXingQunShenQing',
  qunShenQingJieGuo: 'leiXingQunShenQingJieGuo',
  qunBeiYiChu: 'leiXingQunBeiYiChu',
  qunJieSan: 'leiXingQunJieSan',
  qunZhuanRang: 'leiXingQunZhuanRang',
  qunTuiQun: 'leiXingQunTuiQun',
  haoYouXiaoXi: 'leiXingHaoYouXiaoXi',
  aiXiaoXi: 'leiXingAiXiaoXi',
  qunXiaoXi: 'leiXingQunXiaoXi',
}

const zhuangTaiXuanXiang: Array<{ zhi: TongZhiPianHaoZhuangTai; wenZi: string }> = [
  { zhi: 'genSui', wenZi: huoQuFanYi('tongZhi', 'genSuiMoRen') },
  { zhi: 'qiangZhiKai', wenZi: huoQuFanYi('tongZhi', 'qiangZhiKai') },
  { zhi: 'qiangZhiGuan', wenZi: huoQuFanYi('tongZhi', 'qiangZhiGuan') },
]

const moRenShuoMing: Record<TongZhiDuiXiangLeiXing, string> = {
  ai: huoQuFanYi('tongZhi', 'sheZhiMoRenAi'),
  haoYou: huoQuFanYi('tongZhi', 'sheZhiMoRenHaoYou'),
  qun: huoQuFanYi('tongZhi', 'sheZhiMoRenQun'),
}

const fenQuBiaoTi: Record<TongZhiDuiXiangLeiXing, string> = {
  ai: huoQuFanYi('tongZhi', 'aiJiaoSe'),
  haoYou: huoQuFanYi('tongZhi', 'haoYou'),
  qun: huoQuFanYi('qunLiao', 'yeMianBiaoTi'),
}

const fenQuTestId: Record<TongZhiDuiXiangLeiXing, string> = {
  ai: 'shezhi-ai',
  haoYou: 'shezhi-haoYou',
  qun: 'shezhi-qun',
}

const jiaoChiShu = computed(() => weiDuFengDing(通知仓库.weiDuShu))
const dangQianLeiXing = computed(() => 通知仓库.dangQianLeiXing ?? '')
const shiQunYaoQingXiangQing = computed(() => xiangQingTongZhi.value?.lei_xing === 'qunYaoQing')
const qunYaoQingQunId = computed(
  () => xiangQingTongZhi.value?.mu_biao_id || xiangQingTongZhi.value?.dui_xiang_id || '',
)
const xianShiLieBiao = computed<TongZhiXiang[]>(() => 通知仓库.tongZhiLieBiao ?? [])
const pianHaoLieBiao = computed(() => 通知仓库.pianHaoLieBiao ?? [])
const pianHaoDuiXiang = computed(() => {
  const yuan = 通知仓库.pianHaoDuiXiang
  return {
    ai: yuan?.ai ?? [],
    hao_you: yuan?.hao_you ?? [],
    qun: yuan?.qun ?? [],
  }
})

const pianHaoFenQu = computed(() =>
  (['ai', 'haoYou', 'qun'] as TongZhiDuiXiangLeiXing[]).map((leiXing) => ({
    leiXing,
    testid: fenQuTestId[leiXing],
    biaoTi: fenQuBiaoTi[leiXing],
    shuoMing: moRenShuoMing[leiXing],
    duiXiang: leiXing === 'ai' ? pianHaoDuiXiang.value.ai : leiXing === 'haoYou' ? pianHaoDuiXiang.value.hao_you : pianHaoDuiXiang.value.qun,
  })),
)

const leiXingXuanXiang = computed(() => [
  { zhi: '', wenZi: huoQuFanYi('tongZhi', 'quanBu') },
  ...leiXingShunXu.map((zhi) => ({
    zhi,
    wenZi: huoQuFanYi('tongZhi', leiXingWenZiBiao[zhi] as never),
  })),
])

const fenZuLieBiao = computed(() => {
  const zuMap = new Map<string, TongZhiXiang[]>()
  for (const tongZhi of xianShiLieBiao.value) {
    const leiXing =
      tongZhi.lei_xing && tongZhi.lei_xing in leiXingWenZiBiao
        ? tongZhi.lei_xing
        : 'xiTongGongGao'
    const yiCun = zuMap.get(leiXing)
    if (yiCun) yiCun.push(tongZhi)
    else zuMap.set(leiXing, [tongZhi])
  }
  return [...zuMap.entries()].map(([lei_xing, lie_biao]) => ({ lei_xing, lie_biao }))
})

function leiXingWenBen(leiXing?: string): string {
  const jian =
    leiXing && leiXing in leiXingWenZiBiao
      ? leiXingWenZiBiao[leiXing as TongZhiLeiXing]
      : 'leiXingXiTongGongGao'
  return huoQuFanYi('tongZhi', jian as never)
}

function shiQunLeiXing(leiXing?: string): boolean {
  return (
    leiXing === 'qunYaoQing' ||
    leiXing === 'qunRuQunTongZhi' ||
    leiXing === 'qunTiJi' ||
    leiXing === 'qunXiaoXi' ||
    leiXing === 'qunGongGao' ||
    leiXing === 'qunShenQing' ||
    leiXing === 'qunShenQingJieGuo' ||
    leiXing === 'qunBeiYiChu' ||
    leiXing === 'qunJieSan' ||
    leiXing === 'qunZhuanRang' ||
    leiXing === 'qunTuiQun'
  )
}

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

async function qieHuanLeiXing(leiXing: string) {
  if (typeof 通知仓库.qieHuanLeiXing === 'function') {
    await yunXing(() => 通知仓库.qieHuanLeiXing(leiXing), {
      chongShi: () => qieHuanLeiXing(leiXing),
    })
    return
  }
  await yunXing(() => 通知仓库.jiaZaiTongZhi(leiXing), {
    chongShi: () => qieHuanLeiXing(leiXing),
  })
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

function tiaoZhuanTongZhi(tongZhi: TongZhiXiang) {
  const leiXing = tongZhi.lei_xing ?? 'xiTongGongGao'
  if (leiXing === 'haoYouShenQing' || leiXing === 'haoYouShenQingJieGuo') {
    void router?.push({ path: '/hao-you', query: { mianban: 'shenQing' } })
    return
  }
  if (leiXing === 'fanKuiJieGuo') {
    try {
      const fanKuiCangKu = 使用反馈仓库()
      fanKuiCangKu.daKaiFanKui('woDe')
    } catch {
      void router?.push('/tong-zhi')
    }
    return
  }
  if (leiXing === 'zhangHaoAnQuan') {
    void router?.push('/zhang-hao-an-quan')
    return
  }
  if (leiXing === 'haoYouXiaoXi') {
    if (tongZhi.mu_biao_id) {
      void router?.push(`/hao-you/${encodeURIComponent(tongZhi.mu_biao_id)}`)
    } else {
      xiangQingTongZhi.value = tongZhi
    }
    return
  }
  if (leiXing === 'aiXiaoXi') {
    if (tongZhi.mu_biao_id) {
      void router?.push(`/chat/${encodeURIComponent(tongZhi.mu_biao_id)}`)
    } else {
      xiangQingTongZhi.value = tongZhi
    }
    return
  }
  if (shiQunLeiXing(leiXing)) {
    if (leiXing === 'qunBeiYiChu' || leiXing === 'qunJieSan' || leiXing === 'qunYaoQing') {
      xiangQingTongZhi.value = tongZhi
      return
    }
    const qunLuYou = router?.getRoutes?.().find((lu) => lu.path.startsWith('/qun/'))
    if (qunLuYou && tongZhi.mu_biao_id) {
      const muBiao = encodeURIComponent(tongZhi.mu_biao_id)
      if (leiXing === 'qunShenQing') {
        void router?.push(`/qun/${muBiao}/zi-liao`)
      } else {
        void router?.push(`/qun/${muBiao}`)
      }
      return
    }
    xiangQingTongZhi.value = tongZhi
    return
  }
  xiangQingTongZhi.value = tongZhi
}

async function dianJiTongZhi(tongZhi: TongZhiXiang) {
  qunYaoQingTiShi.value = ''
  qunYaoQingCuoWu.value = ''
  if (!tongZhi.yi_du) {
    await yunXing(() => 通知仓库.biaoJiYiDu(tongZhi.id), {
      xianShiJiaZai: false,
      chongShi: () => biaoJiYiDu(tongZhi.id),
    })
  }
  tiaoZhuanTongZhi(tongZhi)
}

function guanBiXiangQing() {
  xiangQingTongZhi.value = null
  qunYaoQingCuoWu.value = ''
}

function quQunYaoQingCuoWuWenAn(cuoWu: unknown): string {
  if (cuoWu instanceof Error && /[\u4e00-\u9fff]/.test(cuoWu.message)) return cuoWu.message
  const guiYi = 归一前台错误(cuoWu)
  return guiYi.lianAiWenAn || huoQuFanYi('tongZhi', 'qunYaoQingCaoZuoShiBai')
}

async function chuliQunYaoQing(jieGuo: 'jieShou' | 'juJue') {
  if (qunYaoQingChuLiZhong.value) return
  const qunId = qunYaoQingQunId.value
  if (!qunId) return
  qunYaoQingChuLiZhong.value = true
  qunYaoQingCuoWu.value = ''
  try {
    if (jieGuo === 'jieShou') {
      const jieXi = await jieShouQunYaoQing(qunId)
      qunYaoQingTiShi.value = jieXi.qun_ming
        ? huoQuFanYi('tongZhi', 'qunYaoQingJieShouChengGongMing').replace('{ming}', jieXi.qun_ming)
        : huoQuFanYi('tongZhi', 'qunYaoQingJieShouChengGong')
    } else {
      await juJueQunYaoQing(qunId)
      qunYaoQingTiShi.value = huoQuFanYi('tongZhi', 'qunYaoQingJuJueChengGong')
    }
  } catch (cuoWu: unknown) {
    qunYaoQingCuoWu.value = quQunYaoQingCuoWuWenAn(cuoWu)
    return
  } finally {
    qunYaoQingChuLiZhong.value = false
  }
  xiangQingTongZhi.value = null
  qunYaoQingCuoWu.value = ''
  try {
    if (typeof 通知仓库.jiaZaiTongZhi === 'function') await 通知仓库.jiaZaiTongZhi()
  } catch {
    void 0
  }
}

function jieShouQunYaoQingDianJi() {
  void chuliQunYaoQing('jieShou')
}

function juJueQunYaoQingDianJi() {
  void chuliQunYaoQing('juJue')
}

function dangQianZhuangTai(
  leiXing: TongZhiDuiXiangLeiXing,
  duiXiangId: string,
): TongZhiPianHaoZhuangTai {
  return (
    pianHaoLieBiao.value.find(
      (xiang) => xiang.dui_xiang_lei_xing === leiXing && xiang.dui_xiang_id === duiXiangId,
    )?.zhuang_tai ?? 'genSui'
  )
}

async function daKaiSheZhi() {
  sheZhiXianShi.value = true
  caoZuoTiShi.value = ''
  if (typeof 通知仓库.jiaZaiPianHao === 'function') await 通知仓库.jiaZaiPianHao()
}

function guanBiSheZhi() {
  sheZhiXianShi.value = false
}

async function sheZhiDuiXiang(
  leiXing: TongZhiDuiXiangLeiXing,
  duiXiangId: string,
  zhuangTai: TongZhiPianHaoZhuangTai,
) {
  if (pianHaoBaoCunZhong.value) return
  pianHaoBaoCunZhong.value = true
  caoZuoTiShi.value = ''
  try {
    if (typeof 通知仓库.sheZhiPianHao === 'function') {
      await 通知仓库.sheZhiPianHao(leiXing, duiXiangId, zhuangTai)
      caoZuoTiShi.value = huoQuFanYi('tongZhi', 'sheZhiBaoCunChengGong')
    }
  } catch {
    caoZuoTiShi.value = huoQuFanYi('tongZhi', 'sheZhiBaoCunShiBai')
  } finally {
    pianHaoBaoCunZhong.value = false
  }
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

.tongzhi-dingbu-cao {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  flex-wrap: wrap;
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

.shezhi-anniu,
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

.shezhi-anniu svg,
.quanbu-anniu svg {
  width: 14px;
  height: 14px;
}

.shezhi-anniu:hover:not(:disabled),
.quanbu-anniu:hover:not(:disabled) {
  filter: brightness(1.08);
}

.quanbu-anniu:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.leixing-shai {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  margin-bottom: var(--jiange-zhong);
  overflow-x: auto;
  padding-bottom: var(--jiange-2);
  scrollbar-width: none;
}

.leixing-shai::-webkit-scrollbar {
  display: none;
}

.leixing-chip {
  flex-shrink: 0;
  padding: var(--jiange-6) var(--jiange-12);
  border-radius: 999px;
  border: 1px solid var(--tongzhi-mian-biankuang);
  background: var(--tongzhi-xiang-mian);
  color: var(--wenben-ciuse);
  font-size: 13px;
  font-weight: 600;
  transition:
    background var(--dongxiao-biaozhun) ease,
    color var(--dongxiao-biaozhun) ease,
    border-color var(--dongxiao-biaozhun) ease;
}

.leixing-chip:hover {
  color: var(--wenben-zhuse);
}

.leixing-chip--xuan {
  background: color-mix(in srgb, var(--yanse-biaobai) 18%, transparent);
  border-color: color-mix(in srgb, var(--yanse-biaobai) 40%, transparent);
  color: var(--wenben-zhuse);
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

.tongzhi-fenzu-liebiao {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-zhong);
}

.tongzhi-fenzu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.fenzu-biaoti {
  margin: 0;
  padding-left: var(--jiange-2);
  font-size: 13px;
  font-weight: 700;
  color: var(--wenben-ciuse);
  letter-spacing: 0.04em;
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

.tongzhi-leixing-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  margin-bottom: var(--jiange-xiao);
}

.tongzhi-leixing-biaoqian {
  display: inline-flex;
  align-items: center;
  padding: var(--jiange-2) var(--jiange-xiao);
  border-radius: 999px;
  background: color-mix(in srgb, var(--yanse-biaobai) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--yanse-biaobai) 24%, transparent);
  color: var(--wenben-ciuse);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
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

.tongzhi-xiangqing-fuceng,
.tongzhi-shezhi-fuceng {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--jiange-zhong);
  background: rgba(0, 0, 0, 0.52);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.tongzhi-xiangqing-ka,
.tongzhi-shezhi-ka {
  width: 100%;
  max-width: 480px;
  max-height: 82vh;
  overflow-y: auto;
  padding: var(--jiange-zhong);
  border-radius: var(--yuanjiao-da);
  background: var(--tongzhi-xiang-mian);
  border: 1px solid var(--tongzhi-mian-biankuang);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.36);
}

.tongzhi-shezhi-ka {
  max-width: 560px;
}

.tongzhi-xiangqing-dingbu,
.tongzhi-shezhi-dingbu {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--jiange-12);
  margin-bottom: var(--jiange-xiao);
}

.tongzhi-xiangqing-biaoti,
.tongzhi-shezhi-biaoti {
  margin: 0;
  color: var(--wenben-zhuse);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
  word-break: break-word;
}

.tongzhi-xiangqing-guanbi,
.tongzhi-shezhi-guanbi {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--tongzhi-mian-biankuang);
  background: transparent;
  color: var(--wenben-ciuse);
}

.tongzhi-xiangqing-guanbi svg,
.tongzhi-shezhi-guanbi svg {
  width: 16px;
  height: 16px;
}

.tongzhi-xiangqing-yuanxinxi {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-12);
  margin-bottom: var(--jiange-zhong);
}

.tongzhi-xiangqing-neirong {
  margin: 0;
  color: var(--wenben-zhuse);
  font-size: 14px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
}

.tongzhi-yaoqing-cao {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  margin-top: var(--jiange-zhong);
  padding-top: var(--jiange-zhong);
  border-top: 1px solid var(--tongzhi-mian-biankuang);
}

.tongzhi-yaoqing-tishi {
  margin: 0;
  color: var(--wenben-ciuse);
  font-size: 13px;
  line-height: 1.6;
}

.tongzhi-yaoqing-cuowu {
  margin: 0;
  color: var(--weixian-di);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.6;
}

.tongzhi-yaoqing-anniu-zu {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--jiange-xiao);
  flex-wrap: wrap;
}

.tongzhi-yaoqing-jieguo {
  margin: 0 0 var(--jiange-zhong);
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: var(--yuanjiao-xiao);
  border: 1px solid var(--tongzhi-mian-biankuang);
  background: var(--tongzhi-xiang-mian);
  color: var(--wenben-zhuse);
  font-size: 13px;
  line-height: 1.6;
}

.tongzhi-xiangqing-fuzhu {
  margin: var(--jiange-12) 0 0;
  color: var(--wenben-ciuse);
  font-size: 12px;
  line-height: 1.6;
}

.tongzhi-shezhi-shuoming {
  margin: 0 0 var(--jiange-12);
  color: var(--wenben-ciuse);
  font-size: 12px;
  line-height: 1.6;
}

.tongzhi-shezhi-tishi {
  margin: 0 0 var(--jiange-12);
  color: var(--tongzhi-fen-wenben);
  font-size: 12px;
  font-weight: 600;
}

.shezhi-fenqu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  margin-bottom: var(--jiange-zhong);
}

.shezhi-fenqu-biaoti {
  margin: 0;
  color: var(--wenben-zhuse);
  font-size: 14px;
  font-weight: 700;
}

.shezhi-fenqu-shuoming {
  margin: 0;
  color: var(--wenben-ciuse);
  font-size: 12px;
  line-height: 1.5;
}

.shezhi-kong {
  margin: 0;
  color: var(--wenben-ciuse);
  font-size: 12px;
}

.shezhi-duixiang {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-12);
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: var(--yuanjiao-zhong);
  background: var(--tongzhi-xiang-xuanfu-mian);
  border: 1px solid var(--tongzhi-mian-biankuang);
  flex-wrap: wrap;
}

.shezhi-duixiang-ming {
  min-width: 0;
  color: var(--wenben-zhuse);
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shezhi-zhuangtai-zu {
  display: flex;
  align-items: center;
  gap: var(--jiange-4);
  flex-wrap: wrap;
}

.shezhi-zhuangtai-an {
  min-height: 32px;
  padding: var(--jiange-4) var(--jiange-xiao);
  font-size: 12px;
}

.shezhi-zhuangtai--xuan {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--yanse-biaobai) 30%, transparent);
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

.tongzhi-xiangqing-enter-active,
.tongzhi-xiangqing-leave-active,
.tongzhi-shezhi-enter-active,
.tongzhi-shezhi-leave-active {
  transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
}

.tongzhi-xiangqing-enter-from,
.tongzhi-xiangqing-leave-to,
.tongzhi-shezhi-enter-from,
.tongzhi-shezhi-leave-to {
  opacity: 0;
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
  .shezhi-anniu,
  .quanbu-anniu,
  .leixing-chip,
  .yidu-anniu,
  .yidu-anniu:hover {
    transition: none;
    transform: none;
  }

  .liebiao-guodu-enter-active,
  .liebiao-guodu-leave-active,
  .liebiao-guodu-move,
  .tongzhi-xiangqing-enter-active,
  .tongzhi-xiangqing-leave-active,
  .tongzhi-shezhi-enter-active,
  .tongzhi-shezhi-leave-active {
    transition: none;
  }
}
</style>
