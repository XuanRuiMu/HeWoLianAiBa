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
            <p class="ziliaoka-uid">UID：{{ mingPian.id.slice(0, 8) }}</p>
          </div>
        </div>
        <p v-if="mingPian.qian_ming" class="ziliaoka-qianming">{{ mingPian.qian_ming }}</p>
        <p v-else class="ziliaoka-qianming-kong">{{ huoQuFanYi('haoYou', 'zanWuQianMing') }}</p>
        <div class="ziliaoka-anniu-zu">
          <button v-if="mingPian.shi_hao_you && !mingPian.shi_zi_ji" class="anniu-que-ren" @click="faXiaoXi">
            {{ huoQuFanYi('haoYou', 'faXiaoXi') }}
          </button>
          <button v-if="!mingPian.shi_hao_you && !mingPian.shi_zi_ji" class="anniu-que-ren" @click="tianJiaHaoYou">
            {{ huoQuFanYi('haoYou', 'faSongShenQing') }}
          </button>
        </div>
      </div>
      </component>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { huoQuMingPian, type MingPian } from '@/api/资料'
import TouXiang from '@/components/头像.vue'
import RequestError from '@/components/请求错误.vue'
import 横滑切换过渡 from '@/components/横滑切换过渡.vue'
import { use前台错误 } from '@/composables/use前台错误'

const props = defineProps<{
  yongHuId: string
}>()

const emit = defineEmits<{
  (e: 'guan-bi'): void
  (e: 'fa-xiao-xi', yongHuId: string): void
  (e: 'tian-jia', yongHuId: string): void
}>()

const mingPian = ref<MingPian | null>(null)
const 资料卡状态键 = computed(() => {
  if (qianTaiZhuangTai.value === 'loading') return 'jia-zai'
  if (qianTaiCuoWu.value) return 'cuo-wu'
  return mingPian.value ? 'ming-pian' : 'kong'
})
const { cuoWu: qianTaiCuoWu, zhuangTai: qianTaiZhuangTai, yunXing, chongShi } = use前台错误()

async function jiaZai() {
  await yunXing(
    async () => {
      mingPian.value = await huoQuMingPian(props.yongHuId)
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
  emit('tian-jia', props.yongHuId)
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
</style>
