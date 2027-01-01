<template>
  <div class="ziliaoka-zhezhao" @click.self="guanBi">
    <div class="ziliaoka-rongqi" role="dialog" aria-modal="true" :aria-label="huoQuFanYi('haoYou', 'ziLiaoKa')">
      <button class="ziliaoka-guanbi" :aria-label="huoQuFanYi('tongYong', 'guanBi')" @click="guanBi">×</button>
      <component :is="横滑切换过渡" :键="资料卡状态键" 过渡="淡化">
      <div v-if="qianTaiZhuangTai === 'loading'" class="ziliaoka-jiazai" role="status">
        {{ huoQuFanYi('liaoTian', 'jiaZaiZhong') }}
      </div>
      <div v-else-if="qianTaiCuoWu" class="ziliaoka-cuowu">
        <RequestError :cuo-wu="qianTaiCuoWu" mi-xi @chong-shi="chongShi" />
      </div>
      <div v-else-if="mingPian" class="ziliaoka-neirong">
        <div class="ziliaoka-hang">
          <div class="ziliaoka-wei">
            <TouXiang
              :tou-xiang="mingPian.tou_xiang"
              :mo-ren-zi="mingPian.ni_cheng?.slice(0, 1) || mingPian.yong_hu_ming?.slice(0, 1) || '友'"
            />
          </div>
          <div class="ziliaoka-mingcheng-qu">
            <p class="ziliaoka-mingcheng">{{ mingPian.ni_cheng || mingPian.yong_hu_ming || huoQuFanYi('haoYou', 'weiMingMing') }}</p>
            <p class="ziliaoka-uid">{{ huoQuFanYi('ziLiao', 'bianHao') }}：{{ mingPian.bian_hao }}</p>
          </div>
        </div>
        <p v-if="mingPian.qian_ming" class="ziliaoka-qianming">{{ mingPian.qian_ming }}</p>
        <p v-else class="ziliaoka-qianming-kong">{{ huoQuFanYi('haoYou', 'zanWuQianMing') }}</p>
        <div class="ziliaoka-anniu-zu">
          <button v-if="mingPian.shi_hao_you && !mingPian.shi_zi_ji" class="anniu-que-ren" @click="faXiaoXi">
            {{ huoQuFanYi('haoYou', 'faXiaoXi') }}
          </button>
          <button v-if="!mingPian.shi_hao_you && !mingPian.shi_zi_ji && !shiLaHei" class="anniu-que-ren" @click="tianJiaHaoYou">
            {{ huoQuFanYi('haoYou', 'faSongShenQing') }}
          </button>
        </div>
        <div v-if="!mingPian.shi_zi_ji" class="ziliaoka-cao-zuo-hang">
          <button
            v-if="!queRenLaHei"
            class="anniu-fu-zhu"
            type="button"
            data-testid="la-hei-anniu"
            :disabled="laHeiZhong"
            @click="dianJiLaHei"
          >
            {{ shiLaHei ? huoQuFanYi('haoYou', 'yiChuLaHei') : huoQuFanYi('haoYou', 'laHei') }}
          </button>
          <button class="anniu-fu-zhu" type="button" data-testid="ju-bao-anniu" @click="dianJiJuBao">
            {{ huoQuFanYi('haoYou', 'juBao') }}
          </button>
        </div>
        <p v-if="laHeiTiShi" class="ziliaoka-tishi" role="status">{{ laHeiTiShi }}</p>
        <div v-if="queRenLaHei" class="ziliaoka-queren">
          <p class="ziliaoka-queren-biaoti">{{ huoQuFanYi('haoYou', 'laHeiQueRenBiaoTi') }}</p>
          <p class="ziliaoka-queren-miaoshu">{{ huoQuFanYi('haoYou', 'laHeiQueRenMiaoShu') }}</p>
          <div class="ziliaoka-queren-anniu">
            <button class="anniu-fu-zhu" type="button" :disabled="laHeiZhong" @click="quXiaoLaHei">
              {{ huoQuFanYi('haoYou', 'quXiao') }}
            </button>
            <button class="anniu-wei-xian" type="button" :disabled="laHeiZhong" @click="zhiXingLaHei">
              {{ huoQuFanYi('haoYou', 'laHei') }}
            </button>
          </div>
        </div>
        <div v-if="juBaoXianShi" class="ziliaoka-jubao">
          <p class="ziliaoka-jubao-biaoti">{{ huoQuFanYi('haoYou', 'juBaoYuanYin') }}</p>
          <div class="ziliaoka-jubao-yuanyin">
            <button
              v-for="yuanYin in JuBaoYuanYinLieBiao"
              :key="yuanYin.zhi"
              class="ziliaoka-jubao-yuan"
              :class="{ 'ziliaoka-jubao-yuan--xuan': juBaoYuanYin === yuanYin.zhi }"
              type="button"
              :data-testid="`ju-bao-yuan-yin-${yuanYin.zhi}`"
              :aria-pressed="juBaoYuanYin === yuanYin.zhi"
              @click="xuanZeJuBaoYuanYin(yuanYin.zhi)"
            >
              {{ huoQuFanYi('haoYou', yuanYin.wenZi) }}
            </button>
          </div>
          <textarea
            v-model="juBaoShuoMing"
            class="ziliaoka-jubao-shuoming"
            data-testid="ju-bao-shuo-ming"
            maxlength="500"
            autocomplete="off"
            :placeholder="huoQuFanYi('haoYou', 'juBaoShuoMingZhanWei')"
          ></textarea>
          <p v-if="juBaoCuoWu" class="ziliaoka-tishi ziliaoka-tishi--cuowu" role="alert">{{ juBaoCuoWu }}</p>
          <div class="ziliaoka-queren-anniu">
            <button class="anniu-fu-zhu" type="button" @click="guanBiJuBao">
              {{ huoQuFanYi('haoYou', 'quXiao') }}
            </button>
            <button class="anniu-que-ren" type="button" :disabled="juBaoZhong" @click="tiJiaoJuBao">
              {{ huoQuFanYi('haoYou', 'tiJiaoJuBao') }}
            </button>
          </div>
        </div>
        <p v-if="juBaoTiShi" class="ziliaoka-tishi" role="status">{{ juBaoTiShi }}</p>
      </div>
      </component>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { huoQuMingPian, type MingPian } from '@/api/资料'
import {
  juBaoYongHu,
  laHeiYongHu,
  yiChuHeiMingDan,
  type JiaHaoYouFangShi,
} from '@/api/社交'
import TouXiang from '@/components/头像.vue'
import RequestError from '@/components/请求错误.vue'
import 横滑切换过渡 from '@/components/横滑切换过渡.vue'
import { use前台错误 } from '@/composables/use前台错误'

type MingPianKuoZhan = MingPian & {
  shi_la_hei?: boolean
  jia_hao_you_fang_shi?: JiaHaoYouFangShi
  yan_zheng_wen_ti?: string
}

const JuBaoYuanYinLieBiao = [
  { zhi: 'zha_pian', wenZi: 'juBaoYuanYinZhaPian' },
  { zhi: 'yan_han', wenZi: 'juBaoYuanYinYanHan' },
  { zhi: 'se_qing', wenZi: 'juBaoYuanYinSeQing' },
  { zhi: 'guang_gao', wenZi: 'juBaoYuanYinGuangGao' },
  { zhi: 'wei_xian', wenZi: 'juBaoYuanYinWeiXian' },
  { zhi: 'qi_ta', wenZi: 'juBaoYuanYinQiTa' },
] as const

const props = defineProps<{
  yongHuId: string
}>()

const emit = defineEmits<{
  (e: 'guan-bi'): void
  (e: 'fa-xiao-xi', yongHuId: string): void
  (e: 'tian-jia', yongHuId: string, fangShi?: JiaHaoYouFangShi, wenTi?: string): void
  (e: 'la-hei', yongHuId: string): void
  (e: 'yi-chu-la-hei', yongHuId: string): void
}>()

const mingPian = ref<MingPianKuoZhan | null>(null)
const 资料卡状态键 = computed(() => {
  if (qianTaiZhuangTai.value === 'loading') return 'jia-zai'
  if (qianTaiCuoWu.value) return 'cuo-wu'
  return mingPian.value ? 'ming-pian' : 'kong'
})
const { cuoWu: qianTaiCuoWu, zhuangTai: qianTaiZhuangTai, yunXing, chongShi } = use前台错误()

const shiLaHei = ref(false)
const queRenLaHei = ref(false)
const laHeiZhong = ref(false)
const laHeiTiShi = ref('')
const juBaoXianShi = ref(false)
const juBaoYuanYin = ref('')
const juBaoShuoMing = ref('')
const juBaoZhong = ref(false)
const juBaoCuoWu = ref('')
const juBaoTiShi = ref('')

async function jiaZai() {
  await yunXing(
    async () => {
      mingPian.value = await huoQuMingPian(props.yongHuId)
      shiLaHei.value = mingPian.value.shi_la_hei === true
    },
    { chongShi: jiaZai },
  )
}

function guanBi() {
  emit('guan-bi')
}

function faXiaoXi() {
  emit('fa-xiao-xi', props.yongHuId)
}

function tianJiaHaoYou() {
  emit(
    'tian-jia',
    props.yongHuId,
    mingPian.value?.jia_hao_you_fang_shi || 'yan_zheng_xiao_xi',
    mingPian.value?.yan_zheng_wen_ti || '',
  )
}

async function dianJiLaHei() {
  if (laHeiZhong.value) return
  laHeiTiShi.value = ''
  if (shiLaHei.value) {
    await zhiXingYiChuLaHei()
    return
  }
  queRenLaHei.value = true
}

function quXiaoLaHei() {
  queRenLaHei.value = false
}

async function zhiXingLaHei() {
  if (laHeiZhong.value) return
  laHeiZhong.value = true
  laHeiTiShi.value = ''
  try {
    const jieGuo = await laHeiYongHu(props.yongHuId)
    shiLaHei.value = true
    queRenLaHei.value = false
    if (mingPian.value) {
      mingPian.value.shi_la_hei = true
      if (jieGuo.jie_chu_hao_you) mingPian.value.shi_hao_you = false
    }
    emit('la-hei', props.yongHuId)
  } catch {
    laHeiTiShi.value = huoQuFanYi('haoYou', 'laHeiShiBai')
  } finally {
    laHeiZhong.value = false
  }
}

async function zhiXingYiChuLaHei() {
  if (laHeiZhong.value) return
  laHeiZhong.value = true
  laHeiTiShi.value = ''
  try {
    await yiChuHeiMingDan(props.yongHuId)
    shiLaHei.value = false
    if (mingPian.value) mingPian.value.shi_la_hei = false
    emit('yi-chu-la-hei', props.yongHuId)
  } catch {
    laHeiTiShi.value = huoQuFanYi('haoYou', 'yiChuLaHeiShiBai')
  } finally {
    laHeiZhong.value = false
  }
}

function dianJiJuBao() {
  juBaoXianShi.value = !juBaoXianShi.value
  juBaoCuoWu.value = ''
  if (juBaoXianShi.value) juBaoTiShi.value = ''
}

function guanBiJuBao() {
  juBaoXianShi.value = false
  juBaoCuoWu.value = ''
}

function xuanZeJuBaoYuanYin(zhi: string) {
  juBaoYuanYin.value = zhi
  juBaoCuoWu.value = ''
}

async function tiJiaoJuBao() {
  if (juBaoZhong.value) return
  if (!juBaoYuanYin.value) {
    juBaoCuoWu.value = huoQuFanYi('haoYou', 'qingXuanZeJuBaoYuanYin')
    return
  }
  juBaoZhong.value = true
  juBaoCuoWu.value = ''
  try {
    await juBaoYongHu({
      beiJuBaoZheId: props.yongHuId,
      yuanYin: juBaoYuanYin.value,
      buChongShuoMing: juBaoShuoMing.value.trim(),
    })
    juBaoXianShi.value = false
    juBaoTiShi.value = huoQuFanYi('haoYou', 'juBaoYiTiJiao')
  } catch {
    juBaoCuoWu.value = huoQuFanYi('haoYou', 'juBaoTiJiaoShiBai')
  } finally {
    juBaoZhong.value = false
  }
}

onMounted(() => {
  void jiaZai()
})
</script>

<style scoped>

.ziliao-ka-fu-ceng-enter-active,
.ziliao-ka-fu-ceng-leave-active {
  transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
}

.ziliao-ka-fu-ceng-leave-active {
  pointer-events: none;
}

.ziliao-ka-fu-ceng-enter-active .ziliaoka-rongqi,
.ziliao-ka-fu-ceng-leave-active .ziliaoka-rongqi {
  transition: transform var(--dongxiao-man) var(--quxian-tan-chu);
}

.ziliao-ka-fu-ceng-enter-from,
.ziliao-ka-fu-ceng-leave-to {
  opacity: 0;
}

.ziliao-ka-fu-ceng-enter-from .ziliaoka-rongqi,
.ziliao-ka-fu-ceng-leave-to .ziliaoka-rongqi {
  transform: translateY(14px) scale(0.97);
}

@media (prefers-reduced-motion: reduce) {
  .ziliao-ka-fu-ceng-enter-active,
  .ziliao-ka-fu-ceng-leave-active,
  .ziliao-ka-fu-ceng-enter-active .ziliaoka-rongqi,
  .ziliao-ka-fu-ceng-leave-active .ziliaoka-rongqi {
    transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
  }

  .ziliao-ka-fu-ceng-enter-from .ziliaoka-rongqi,
  .ziliao-ka-fu-ceng-leave-to .ziliaoka-rongqi {
    transform: none;
  }
}
.ziliaoka-zhezhao {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: calc(var(--jiange-da) + var(--anquan-quyu-shang)) var(--jiange-da) calc(var(--jiange-da) + var(--anquan-quyu-xia));
  overflow-y: auto;
  z-index: var(--ceng-xieyi);
}

.ziliaoka-rongqi {
  position: relative;
  margin: auto;
  background: rgba(20, 24, 40, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: calc(var(--jiange-da) + var(--jiange-4)) var(--jiange-da) var(--jiange-da);
  max-width: 360px;
  width: 100%;
  max-height: calc(var(--shi-jiao-kou-gao-du) - var(--jiange-da) * 2 - var(--anquan-quyu-shang) - var(--anquan-quyu-xia));
  overflow-y: auto;
  flex-shrink: 0;
}

.ziliaoka-guanbi {
  position: absolute;
  top: 10px;
  right: 12px;
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.55);
  font-size: 22px;
  cursor: pointer;
  line-height: 1;
}

.ziliaoka-jiazai,
.ziliaoka-cuowu {
  text-align: center;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.ziliaoka-hang {
  display: flex;
  gap: calc(var(--jiange-12) + var(--jiange-2));
  align-items: center;
  margin-bottom: calc(var(--jiange-12) + var(--jiange-2));
}

.ziliaoka-wei {
  width: 64px;
  height: 64px;
  border-radius: 10px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-size: 26px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #07c160, #0a8a44);
}

.ziliaoka-mingcheng-qu {
  min-width: 0;
}

.ziliaoka-mingcheng {
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  margin: 0 0 var(--jiange-4);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ziliaoka-uid {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.45);
  margin: 0;
}

.ziliaoka-qianming {
  font-size: 14px;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.85);
  margin: 0 0 var(--jiange-zhong);
  word-break: break-word;
  white-space: pre-wrap;
  max-height: 160px;
  overflow-y: auto;
}

.ziliaoka-qianming-kong {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.35);
  margin: 0 0 var(--jiange-zhong);
}

.ziliaoka-anniu-zu {
  display: flex;
  gap: var(--jiange-12);
  justify-content: center;
}

.anniu-fu-zhu {
  padding: var(--jiange-12) var(--jiange-da);
  background: transparent;
  color: rgba(255, 255, 255, 0.7);
  border: 1.5px solid rgba(255, 255, 255, 0.2);
  border-radius: 14px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.anniu-que-ren {
  padding: var(--jiange-12) calc(var(--jiange-da) + var(--jiange-4));
  background: linear-gradient(135deg, #07c160, #05a050);
  color: #fff;
  border: none;
  border-radius: 14px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.anniu-wei-xian {
  padding: var(--jiange-12) calc(var(--jiange-da) + var(--jiange-4));
  background: #d9534f;
  color: #fff;
  border: none;
  border-radius: 14px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.ziliaoka-cao-zuo-hang {
  display: flex;
  gap: var(--jiange-12);
  justify-content: center;
  margin-top: var(--jiange-12);
}

.ziliaoka-tishi {
  margin: var(--jiange-12) 0 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.75);
  text-align: center;
}

.ziliaoka-tishi--cuowu {
  color: #ff8a8a;
}

.ziliaoka-queren,
.ziliaoka-jubao {
  margin-top: var(--jiange-12);
  padding: var(--jiange-12);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  gap: var(--jiange-10);
}

.ziliaoka-queren-biaoti,
.ziliaoka-jubao-biaoti {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
}

.ziliaoka-queren-miaoshu {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.65);
}

.ziliaoka-queren-anniu {
  display: flex;
  gap: var(--jiange-10);
  justify-content: flex-end;
}

.ziliaoka-jubao-yuanyin {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-6);
}

.ziliaoka-jubao-yuan {
  padding: var(--jiange-6) var(--jiange-10);
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: transparent;
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  cursor: pointer;
}

.ziliaoka-jubao-yuan--xuan {
  border-color: #07c160;
  background: rgba(7, 193, 96, 0.18);
  color: #fff;
}

.ziliaoka-jubao-shuoming {
  width: 100%;
  min-height: 72px;
  box-sizing: border-box;
  padding: var(--jiange-xiao);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  font-size: 13px;
  font-family: inherit;
  resize: vertical;
}
</style>
