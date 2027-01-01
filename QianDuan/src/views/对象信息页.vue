<template>
  <div ref="页根" class="dui-xiang-xin-xi">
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
        <h1 class="zi-liao-biaoti">{{ huoQuFanYi('ziLiao', 'duiXiangXinXi') }}</h1>
      </header>

      <div v-if="!yiJiaZai || (资料仓库.jiaZaiZhong && !资料)" class="zi-liao-zhuangtai" role="status">
        {{ huoQuFanYi('ziLiao', 'jiaZaiZhong') }}
      </div>

      <div v-else-if="资料仓库.cuoWu" class="zi-liao-zhuangtai zi-liao-zhuangtai--cuowu" role="alert">
        <p class="zi-liao-zhuangtai-wen">{{ huoQuFanYi('ziLiao', 'jiaZaiShiBai') }}</p>
        <AnNiu 层级="次" 尺寸="紧凑" data-testid="chong-xin-jia-zai" @click="chongXinJiaZai">
          {{ huoQuFanYi('ziLiao', 'chongXinJiaZai') }}
        </AnNiu>
      </div>

      <div v-else-if="!资料" class="zi-liao-zhuangtai" role="status">
        {{ huoQuFanYi('ziLiao', 'buCunZai') }}
      </div>

      <template v-else>
        <section class="zi-liao-ka" :aria-label="huoQuFanYi('ziLiao', 'duiXiangXinXi')">
          <div class="zi-liao-toubu">
            <div class="zi-liao-touxiang">
              <TouXiang
                :tou-xiang="资料.tou_xiang"
                :mo-ren-zi="touXiangShouZi"
                :shen-fen="资料.lei_xing === 'ai' ? 'jiaose' : 'yonghu'"
              />
            </div>
            <div class="zi-liao-mingcheng-qu">
              <p class="zi-liao-mingcheng">{{ xianShiMing || huoQuFanYi('ziLiao', 'yongHuJiaoSe') }}</p>
              <div class="zi-liao-biaoqian-hang">
                <span class="zi-liao-leixing">
                  {{ 资料.lei_xing === 'ai' ? huoQuFanYi('ziLiao', 'aiJiaoSe') : huoQuFanYi('ziLiao', 'yongHuJiaoSe') }}
                </span>
                <span v-for="biaoQian in 资料.biao_qian" :key="biaoQian" class="zi-liao-biaoqian">{{ biaoQian }}</span>
              </div>
              <p class="zi-liao-bianhao-hang">
                <span class="zi-liao-bianhao-biaoqian">{{ huoQuFanYi('ziLiao', 'bianHao') }}</span>
                <span class="zi-liao-bianhao" data-testid="bian-hao">{{ 资料.bian_hao }}</span>
              </p>
            </div>
          </div>

          <p v-if="jiBenXinXi" class="zi-liao-jiben" data-testid="ji-ben-xin-xi">{{ jiBenXinXi }}</p>

          <div class="zi-liao-qianming-qu">
            <p class="zi-liao-qianming-biaoqian">{{ huoQuFanYi('ziLiao', 'qianMing') }}</p>
            <p class="zi-liao-qianming" data-testid="qian-ming">{{ qianMingWenBen }}</p>
          </div>

          <div v-if="资料.lei_xing === 'ai' && 资料.geng_duo_zi_liao" class="zi-liao-gengduo">
            <button
              type="button"
              class="zi-liao-gengduo-anniu"
              data-testid="geng-duo-zi-liao"
              :aria-expanded="gengDuoZhanKai"
              aria-controls="dui-xiang-geng-duo-nei-rong"
              @click="gengDuoZhanKai = !gengDuoZhanKai"
            >
              <span>{{ gengDuoZhanKai ? huoQuFanYi('ziLiao', 'shouQiGengDuo') : huoQuFanYi('ziLiao', 'zhanKaiGengDuo') }}</span>
              <svg
                class="zi-liao-jiantou"
                :class="{ 'zi-liao-jiantou--zhankai': gengDuoZhanKai }"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <dl
              v-if="gengDuoZhanKai"
              id="dui-xiang-geng-duo-nei-rong"
              class="zi-liao-gengduo-neirong"
              data-testid="geng-duo-nei-rong"
            >
              <div v-for="xiang in gengDuoXiang" :key="xiang.jian" class="zi-liao-gengduo-xiang">
                <dt class="zi-liao-gengduo-biaoqian">{{ xiang.biaoQian }}</dt>
                <dd class="zi-liao-gengduo-zhi">{{ xiang.zhi }}</dd>
              </div>
            </dl>
          </div>

          <div v-if="xianShiCaoZuo" class="zi-liao-anniu-zu">
            <AnNiu v-if="xianShiFaXiaoXi" 层级="主" 尺寸="标准" data-testid="fa-xiao-xi" @click="faXiaoXi">
              {{ huoQuFanYi('ziLiao', 'faXiaoXi') }}
            </AnNiu>
            <AnNiu
              v-if="xianShiJiaHaoYou"
              层级="主"
              尺寸="标准"
              data-testid="jia-hao-you"
              :加载中="jiaHaoYouZhong"
              @click="dianJiJiaHaoYou"
            >
              {{ huoQuFanYi('ziLiao', 'jiaHaoYou') }}
            </AnNiu>
            <AnNiu
              v-if="xianShiZhenRenCaoZuo"
              层级="次"
              尺寸="标准"
              data-testid="la-hei-anniu"
              :禁用="laHeiZhong"
              @click="dianJiLaHei"
            >
              {{ 资料.shi_la_hei ? huoQuFanYi('ziLiao', 'yiChuLaHei') : huoQuFanYi('ziLiao', 'laHei') }}
            </AnNiu>
            <AnNiu
              v-if="xianShiZhenRenCaoZuo"
              层级="次"
              尺寸="标准"
              data-testid="ju-bao-anniu"
              @click="daKaiJuBao"
            >
              {{ huoQuFanYi('ziLiao', 'juBao') }}
            </AnNiu>
          </div>

          <p v-if="caoZuoTiShi" class="zi-liao-tishi" role="status" data-testid="cao-zuo-ti-shi">{{ caoZuoTiShi }}</p>
        </section>
      </template>
    </div>

    <FuCengDuiHuaKuang
      :xian-shi="jiaHaoYouDuiHuaXianShi"
      :biao-ti="huoQuFanYi('ziLiao', 'jiaHaoYou')"
      @guan-bi="guanBiJiaHaoYou"
    >
      <div class="zi-liao-biaodan">
        <template v-if="jiaHaoYouFangShi === 'wen_ti_yan_zheng'">
          <p class="zi-liao-biaodan-biaoqian">{{ huoQuFanYi('ziLiao', 'yanZhengWenTi') }}</p>
          <p class="zi-liao-yanzheng-wenti" data-testid="yan-zheng-wen-ti">{{ 资料?.yan_zheng_wen_ti }}</p>
          <label class="zi-liao-biaodan-biaoqian" for="yan-zheng-da-an">{{ huoQuFanYi('ziLiao', 'yanZhengDaAn') }}</label>
          <input
            id="yan-zheng-da-an"
            v-model="yanZhengDaAn"
            class="zi-liao-shuru"
            data-testid="yan-zheng-da-an"
            type="text"
            maxlength="50"
            autocomplete="off"
            :placeholder="huoQuFanYi('ziLiao', 'yanZhengDaAnZhanWei')"
          />
        </template>
        <template v-else>
          <label class="zi-liao-biaodan-biaoqian" for="yan-zheng-xiao-xi">{{ huoQuFanYi('ziLiao', 'yanZhengXiaoXi') }}</label>
          <input
            id="yan-zheng-xiao-xi"
            v-model="yanZhengXiaoXi"
            class="zi-liao-shuru"
            data-testid="yan-zheng-xiao-xi"
            type="text"
            maxlength="50"
            autocomplete="off"
            :placeholder="huoQuFanYi('ziLiao', 'yanZhengXiaoXiZhanWei')"
          />
        </template>
        <p v-if="jiaHaoYouCuoWu" class="zi-liao-tishi zi-liao-tishi--cuowu" role="alert">{{ jiaHaoYouCuoWu }}</p>
      </div>
      <template #jiaoBu>
        <AnNiu 层级="次" 尺寸="标准" :禁用="jiaHaoYouZhong" @click="guanBiJiaHaoYou">
          {{ huoQuFanYi('ziLiao', 'quXiao') }}
        </AnNiu>
        <AnNiu 层级="主" 尺寸="标准" data-testid="ti-jiao-jia-hao-you" :加载中="jiaHaoYouZhong" @click="tiJiaoJiaHaoYou">
          {{ huoQuFanYi('ziLiao', 'tiJiao') }}
        </AnNiu>
      </template>
    </FuCengDuiHuaKuang>

    <FuCengDuiHuaKuang
      :xian-shi="juBaoDuiHuaXianShi"
      :biao-ti="huoQuFanYi('ziLiao', 'juBao')"
      @guan-bi="guanBiJuBao"
    >
      <div class="zi-liao-biaodan">
        <p class="zi-liao-biaodan-biaoqian">{{ huoQuFanYi('ziLiao', 'juBaoYuanYin') }}</p>
        <div class="zi-liao-jubao-yuanyin">
          <button
            v-for="yuanYin in JuBaoYuanYinLieBiao"
            :key="yuanYin.zhi"
            type="button"
            class="zi-liao-jubao-yuan"
            :class="{ 'zi-liao-jubao-yuan--xuan': juBaoYuanYin === yuanYin.zhi }"
            :data-testid="`ju-bao-yuan-yin-${yuanYin.zhi}`"
            :aria-pressed="juBaoYuanYin === yuanYin.zhi"
            @click="juBaoYuanYin = yuanYin.zhi"
          >
            {{ huoQuFanYi('ziLiao', yuanYin.wenZi) }}
          </button>
        </div>
        <textarea
          v-model="juBaoShuoMing"
          class="zi-liao-jubao-shuoming"
          data-testid="ju-bao-shuo-ming"
          maxlength="500"
          autocomplete="off"
          :placeholder="huoQuFanYi('ziLiao', 'juBaoShuoMingZhanWei')"
        ></textarea>
        <p v-if="juBaoCuoWu" class="zi-liao-tishi zi-liao-tishi--cuowu" role="alert">{{ juBaoCuoWu }}</p>
      </div>
      <template #jiaoBu>
        <AnNiu 层级="次" 尺寸="标准" :禁用="juBaoZhong" @click="guanBiJuBao">
          {{ huoQuFanYi('ziLiao', 'quXiao') }}
        </AnNiu>
        <AnNiu 层级="主" 尺寸="标准" data-testid="ti-jiao-ju-bao" :加载中="juBaoZhong" @click="tiJiaoJuBao">
          {{ huoQuFanYi('ziLiao', 'tiJiaoJuBao') }}
        </AnNiu>
      </template>
    </FuCengDuiHuaKuang>

    <QueRenDuiHuaKuang
      :xian-shi="laHeiQueRenXianShi"
      :biao-ti="huoQuFanYi('ziLiao', 'laHeiQueRenBiaoTi')"
      :miao-shu="huoQuFanYi('ziLiao', 'laHeiQueRenMiaoShu')"
      :que-ren-wen-an="huoQuFanYi('ziLiao', 'laHei')"
      :qu-xiao-wen-an="huoQuFanYi('ziLiao', 'quXiao')"
      :cao-zuo-zhong="laHeiZhong"
      @que-ren="zhiXingLaHei"
      @qu-xiao="laHeiQueRenXianShi = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import { use页面就绪 } from '@/composables/use页面就绪'
import TouXiang from '@/components/头像.vue'
import AnNiu from '@/components/按钮.vue'
import FuCengDuiHuaKuang from '@/components/浮层对话框.vue'
import QueRenDuiHuaKuang from '@/components/确认对话框.vue'
import { 使用资料仓库 } from '@/stores/资料'
import { faSongHaoYouShenQing, juBaoYongHu, laHeiYongHu, yiChuHeiMingDan } from '@/api/社交'

const JuBaoYuanYinLieBiao = [
  { zhi: 'zha_pian', wenZi: 'juBaoYuanYinZhaPian' },
  { zhi: 'yan_han', wenZi: 'juBaoYuanYinYanHan' },
  { zhi: 'se_qing', wenZi: 'juBaoYuanYinSeQing' },
  { zhi: 'guang_gao', wenZi: 'juBaoYuanYinGuangGao' },
  { zhi: 'wei_xian', wenZi: 'juBaoYuanYinWeiXian' },
  { zhi: 'qi_ta', wenZi: 'juBaoYuanYinQiTa' },
] as const

const route = useRoute()
const router = useRouter()
const 资料仓库 = 使用资料仓库()
const 页根 = ref<HTMLElement | null>(null)
const { 首屏就绪 } = use页面就绪(() => 页根.value)

const duiXiangId = computed(() => String(route.params.id || ''))
const 资料 = computed(() => 资料仓库.ziLiao)
const yiJiaZai = ref(false)
const gengDuoZhanKai = ref(false)
const caoZuoTiShi = ref('')

const xianShiMing = computed(() => 资料.value?.wei_xin_ming || 资料.value?.ming_zi || '')
const touXiangShouZi = computed(() => xianShiMing.value.slice(0, 1) || '?')

const jiBenXinXi = computed(() => {
  const d = 资料.value
  if (!d || d.lei_xing !== 'ai') return ''
  const buFen: string[] = []
  if (d.xing_bie === 'nan') buFen.push(huoQuFanYi('ziLiao', 'xingBieNan'))
  else if (d.xing_bie === 'nv') buFen.push(huoQuFanYi('ziLiao', 'xingBieNv'))
  if (typeof d.nian_ling === 'number' && d.nian_ling > 0) {
    buFen.push(huoQuFanYi('ziLiao', 'nianLing').replace('{n}', String(d.nian_ling)))
  }
  if (d.mbti) buFen.push(d.mbti)
  return buFen.join(' · ')
})

const qianMingWenBen = computed(() => {
  const d = 资料.value
  if (!d) return ''
  if (d.qian_ming) return d.qian_ming
  if (d.lei_xing === 'ai' && !d.qian_ming_gong_kai) return huoQuFanYi('ziLiao', 'qianMingYiYinCang')
  return huoQuFanYi('ziLiao', 'zanWuQianMing')
})

const gengDuoXiang = computed(() => {
  const g = 资料.value?.geng_duo_zi_liao
  if (!g) return []
  const zanWu = huoQuFanYi('ziLiao', 'zanWu')
  return [
    { jian: 'wai_mao', biaoQian: huoQuFanYi('ziLiao', 'waiMao'), zhi: g.wai_mao || zanWu },
    { jian: 'xing_ge', biaoQian: huoQuFanYi('ziLiao', 'xingGe'), zhi: g.xing_ge || zanWu },
    { jian: 'ai_hao', biaoQian: huoQuFanYi('ziLiao', 'aiHao'), zhi: g.xi_hao?.length ? g.xi_hao.join('、') : zanWu },
    { jian: 'jia_ting_bei_jing', biaoQian: huoQuFanYi('ziLiao', 'jiaTingBeiJing'), zhi: g.jia_ting_bei_jing || zanWu },
    { jian: 'qing_gan_jing_li', biaoQian: huoQuFanYi('ziLiao', 'qingGanJingLi'), zhi: g.qing_gan_jing_li || zanWu },
    { jian: 'yan_yu_feng_ge', biaoQian: huoQuFanYi('ziLiao', 'yanYuFengGe'), zhi: g.yan_yu_feng_ge || zanWu },
  ]
})

const xianShiFaXiaoXi = computed(() => {
  const d = 资料.value
  if (!d) return false
  if (d.lei_xing === 'ai') return d.shi_zi_ji
  if (d.shi_zi_ji) return false
  return d.shi_hao_you
})

const xianShiJiaHaoYou = computed(() => {
  const d = 资料.value
  if (!d || d.lei_xing !== 'yong_hu') return false
  return !d.shi_zi_ji && !d.shi_hao_you && !d.shi_la_hei
})

const xianShiZhenRenCaoZuo = computed(() => {
  const d = 资料.value
  return Boolean(d && d.lei_xing === 'yong_hu' && !d.shi_zi_ji)
})

const xianShiCaoZuo = computed(
  () => xianShiFaXiaoXi.value || xianShiJiaHaoYou.value || xianShiZhenRenCaoZuo.value,
)

const jiaHaoYouDuiHuaXianShi = ref(false)
const jiaHaoYouZhong = ref(false)
const jiaHaoYouCuoWu = ref('')
const yanZhengXiaoXi = ref('')
const yanZhengDaAn = ref('')

const jiaHaoYouFangShi = computed(() => 资料.value?.jia_hao_you_fang_shi || 'yan_zheng_xiao_xi')

const laHeiQueRenXianShi = ref(false)
const laHeiZhong = ref(false)

const juBaoDuiHuaXianShi = ref(false)
const juBaoYuanYin = ref('')
const juBaoShuoMing = ref('')
const juBaoZhong = ref(false)
const juBaoCuoWu = ref('')

function fanHui(): void {
  router.back()
}

function faXiaoXi(): void {
  const d = 资料.value
  if (!d) return
  if (d.lei_xing === 'ai') {
    void router.push(`/chat/${encodeURIComponent(duiXiangId.value)}`)
    return
  }
  void router.push(`/hao-you/${encodeURIComponent(duiXiangId.value)}`)
}

async function faSongShenQing(canShu: { yanZhengXiaoXi?: string; yanZhengDaAn?: string }): Promise<void> {
  const d = 资料.value
  if (!d || jiaHaoYouZhong.value) return
  jiaHaoYouZhong.value = true
  jiaHaoYouCuoWu.value = ''
  try {
    const jieGuo = await faSongHaoYouShenQing(duiXiangId.value, canShu)
    if (jieGuo.jie_guo === 'da_an_cuo_wu') {
      jiaHaoYouCuoWu.value = huoQuFanYi('ziLiao', 'yanZhengDaAnCuoWu')
      return
    }
    jiaHaoYouDuiHuaXianShi.value = false
    if (jieGuo.jie_guo === 'zi_dong_tong_guo') {
      d.shi_hao_you = true
      d.shi_la_hei = false
      caoZuoTiShi.value = huoQuFanYi('ziLiao', 'yiChengWeiHaoYou')
    } else {
      caoZuoTiShi.value = huoQuFanYi('ziLiao', 'yiFaSongShenQing')
    }
  } catch {
    if (jiaHaoYouDuiHuaXianShi.value) jiaHaoYouCuoWu.value = huoQuFanYi('ziLiao', 'jiaHaoYouShiBai')
    else caoZuoTiShi.value = huoQuFanYi('ziLiao', 'jiaHaoYouShiBai')
  } finally {
    jiaHaoYouZhong.value = false
  }
}

async function dianJiJiaHaoYou(): Promise<void> {
  const d = 资料.value
  if (!d || jiaHaoYouZhong.value) return
  caoZuoTiShi.value = ''
  if (d.jia_hao_you_fang_shi === 'wu_xu_yan_zheng') {
    await faSongShenQing({})
    return
  }
  jiaHaoYouCuoWu.value = ''
  jiaHaoYouDuiHuaXianShi.value = true
}

function guanBiJiaHaoYou(): void {
  if (jiaHaoYouZhong.value) return
  jiaHaoYouDuiHuaXianShi.value = false
  jiaHaoYouCuoWu.value = ''
}

async function tiJiaoJiaHaoYou(): Promise<void> {
  if (jiaHaoYouFangShi.value === 'wen_ti_yan_zheng') {
    const daAn = yanZhengDaAn.value.trim()
    if (!daAn) {
      jiaHaoYouCuoWu.value = huoQuFanYi('sheZhi', 'yanZhengDaAnBiXu')
      return
    }
    await faSongShenQing({ yanZhengDaAn: daAn })
    return
  }
  await faSongShenQing({ yanZhengXiaoXi: yanZhengXiaoXi.value.trim() })
}

function dianJiLaHei(): void {
  const d = 资料.value
  if (!d || laHeiZhong.value) return
  caoZuoTiShi.value = ''
  if (d.shi_la_hei) {
    void zhiXingYiChuLaHei()
    return
  }
  laHeiQueRenXianShi.value = true
}

async function zhiXingLaHei(): Promise<void> {
  const d = 资料.value
  if (!d || laHeiZhong.value) return
  laHeiZhong.value = true
  try {
    const jieGuo = await laHeiYongHu(duiXiangId.value)
    d.shi_la_hei = true
    if (jieGuo.jie_chu_hao_you) d.shi_hao_you = false
    laHeiQueRenXianShi.value = false
  } catch {
    laHeiQueRenXianShi.value = false
    caoZuoTiShi.value = huoQuFanYi('ziLiao', 'laHeiShiBai')
  } finally {
    laHeiZhong.value = false
  }
}

async function zhiXingYiChuLaHei(): Promise<void> {
  const d = 资料.value
  if (!d || laHeiZhong.value) return
  laHeiZhong.value = true
  try {
    await yiChuHeiMingDan(duiXiangId.value)
    d.shi_la_hei = false
  } catch {
    caoZuoTiShi.value = huoQuFanYi('ziLiao', 'yiChuLaHeiShiBai')
  } finally {
    laHeiZhong.value = false
  }
}

function daKaiJuBao(): void {
  juBaoCuoWu.value = ''
  juBaoYuanYin.value = ''
  juBaoShuoMing.value = ''
  juBaoDuiHuaXianShi.value = true
}

function guanBiJuBao(): void {
  if (juBaoZhong.value) return
  juBaoDuiHuaXianShi.value = false
  juBaoCuoWu.value = ''
}

async function tiJiaoJuBao(): Promise<void> {
  if (juBaoZhong.value) return
  if (!juBaoYuanYin.value) {
    juBaoCuoWu.value = huoQuFanYi('ziLiao', 'qingXuanZeJuBaoYuanYin')
    return
  }
  juBaoZhong.value = true
  juBaoCuoWu.value = ''
  try {
    await juBaoYongHu({
      beiJuBaoZheId: duiXiangId.value,
      yuanYin: juBaoYuanYin.value,
      buChongShuoMing: juBaoShuoMing.value.trim(),
    })
    juBaoDuiHuaXianShi.value = false
    caoZuoTiShi.value = huoQuFanYi('ziLiao', 'juBaoYiTiJiao')
  } catch {
    juBaoCuoWu.value = huoQuFanYi('ziLiao', 'juBaoTiJiaoShiBai')
  } finally {
    juBaoZhong.value = false
  }
}

async function jiaZai(): Promise<void> {
  gengDuoZhanKai.value = false
  caoZuoTiShi.value = ''
  jiaHaoYouDuiHuaXianShi.value = false
  laHeiQueRenXianShi.value = false
  juBaoDuiHuaXianShi.value = false
  await 资料仓库.jiaZai(duiXiangId.value)
  yiJiaZai.value = true
}

function chongXinJiaZai(): void {
  void jiaZai()
}

onMounted(async () => {
  await jiaZai()
  await 首屏就绪()
})

watch(duiXiangId, (xinId, jiuId) => {
  if (xinId && xinId !== jiuId) void jiaZai()
})
</script>

<style scoped>
.dui-xiang-xin-xi {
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

.zi-liao-zhuangtai {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-12);
  padding: var(--jiange-da);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-da);
  background: var(--beijing-kaopian);
  color: var(--wenben-ciuse);
  font-size: var(--ziti-zhong);
  text-align: center;
}

.zi-liao-zhuangtai--cuowu {
  color: var(--cuowu-yanse);
}

.zi-liao-zhuangtai-wen {
  margin: 0;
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

.zi-liao-biaoqian-hang {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--jiange-6);
}

.zi-liao-leixing {
  padding: var(--jiange-2) var(--jiange-xiao);
  border-radius: 999px;
  background: var(--zhuse-dan);
  color: var(--zhuse);
  font-size: var(--ziti-xiao);
  font-weight: 600;
}

.zi-liao-biaoqian {
  padding: var(--jiange-2) var(--jiange-xiao);
  border-radius: 999px;
  border: 1px solid var(--biankuang-yanse);
  background: var(--beijing-ciuse);
  color: var(--wenben-ciuse);
  font-size: var(--ziti-xiao);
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

.zi-liao-jiben {
  margin: 0;
  font-size: var(--ziti-zhong);
  color: var(--wenben-ciuse);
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

.zi-liao-gengduo {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
}

.zi-liao-gengduo-anniu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-xiao);
  width: 100%;
  padding: var(--jiange-12);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-zhong);
  background: var(--beijing-ciuse);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-zhong);
  font-weight: 600;
  cursor: pointer;
  transition: background var(--dongxiao-kuai) var(--quxian-biao-zhun);
}

.zi-liao-gengduo-anniu:hover {
  background: var(--zhuse-dan);
}

.zi-liao-gengduo-anniu:focus-visible {
  outline: 2px solid var(--zhuse);
  outline-offset: 2px;
}

.zi-liao-jiantou {
  width: 18px;
  height: 18px;
  flex: none;
  transition: transform var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.zi-liao-jiantou--zhankai {
  transform: rotate(180deg);
}

.zi-liao-gengduo-neirong {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  margin: 0;
  padding: var(--jiange-12);
  border-radius: var(--yuanjiao-zhong);
  background: var(--beijing-ciuse);
}

.zi-liao-gengduo-xiang {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
}

.zi-liao-gengduo-biaoqian {
  font-size: var(--ziti-xiao);
  color: var(--wenben-tishi);
}

.zi-liao-gengduo-zhi {
  margin: 0;
  font-size: var(--ziti-zhong);
  line-height: 1.7;
  color: var(--wenben-zhuse);
  word-break: break-word;
}

.zi-liao-anniu-zu {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-12);
}

.zi-liao-tishi {
  margin: 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
  text-align: center;
}

.zi-liao-tishi--cuowu {
  color: var(--cuowu-yanse);
  text-align: left;
}

.zi-liao-biaodan {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.zi-liao-biaodan-biaoqian {
  margin: 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-tishi);
}

.zi-liao-yanzheng-wenti {
  margin: 0;
  font-size: var(--ziti-zhong);
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.zi-liao-shuru {
  width: 100%;
  box-sizing: border-box;
  padding: var(--jiange-10) var(--jiange-12);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-ciuse);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-zhong);
  font-family: inherit;
}

.zi-liao-shuru:focus-visible {
  outline: 2px solid var(--zhuse);
  outline-offset: 1px;
}

.zi-liao-jubao-yuanyin {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-6);
}

.zi-liao-jubao-yuan {
  padding: var(--jiange-6) var(--jiange-10);
  border-radius: 999px;
  border: 1px solid var(--biankuang-yanse);
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: var(--ziti-xiao);
  cursor: pointer;
  transition: background var(--dongxiao-kuai) var(--quxian-biao-zhun);
}

.zi-liao-jubao-yuan--xuan {
  border-color: var(--zhuse);
  background: var(--zhuse-dan);
  color: var(--zhuse);
}

.zi-liao-jubao-shuoming {
  width: 100%;
  min-height: 80px;
  box-sizing: border-box;
  padding: var(--jiange-xiao);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-xiao);
  background: var(--beijing-ciuse);
  color: var(--wenben-zhuse);
  font-size: var(--ziti-zhong);
  font-family: inherit;
  resize: vertical;
}
</style>
