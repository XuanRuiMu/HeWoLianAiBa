<template>
  <DialogRoot :open="打开">
    <DialogPortal>
      <DialogOverlay as-child :transition="遮罩过渡" :exit-transition="遮罩退场过渡">
        <div class="jiesuan-ceng" data-testid="jie-suan-ceng">
          <div class="jiesuan-zhezhao" aria-hidden="true"></div>
        </div>
      </DialogOverlay>
      <div class="jiesuan-dingwei">
        <DialogContent
          as-child
          :transition="内容过渡"
          :exit-transition="内容退场过渡"
          @escape-key-down.prevent
          @pointer-down-outside.prevent
          @interact-outside.prevent
          @open-auto-focus="chuLiZiDongJuJiao"
        >
          <div
            v-if="当前结算"
            ref="卡"
            class="jiesuan-ka"
            :class="通关 ? 'jiesuan-ka--sheng' : 'jiesuan-ka--bai'"
            data-testid="jie-suan-tan-chuang"
            role="dialog"
            aria-modal="true"
            @keydown.esc.stop.prevent
          >
            <div class="jiesuan-ding-bu" aria-hidden="true"></div>
            <div class="jiesuan-yi-shi">
              <div class="jiesuan-huizhang" aria-hidden="true">
                <span class="jiesuan-huizhang-xin">
                  <svg v-if="通关" class="jiesuan-tubiao" viewBox="0 0 24 24" focusable="false">
                    <path d="M12 21.2 10.6 19.9C5.5 15.4 2.2 12.4 2.2 8.7 2.2 5.7 4.6 3.4 7.5 3.4c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 2.9 0 5.3 2.3 5.3 5.3 0 3.7-3.3 6.7-8.4 11.2L12 21.2Z" />
                  </svg>
                  <svg v-else class="jiesuan-tubiao" viewBox="0 0 24 24" focusable="false">
                    <path d="M11.2 21.1 10.6 19.9C5.5 15.4 2.2 12.4 2.2 8.7 2.2 5.7 4.6 3.4 7.5 3.4c1.4 0 2.8.6 3.9 1.6L9.7 8.4l2.3 2.2-1.7 2.3 1.9 2.3-1.5 2.2.5 3.7Z" />
                    <path d="M12.8 21.1l.6-1.2c5.1-4.5 8.4-7.5 8.4-11.2 0-3-2.4-5.3-5.3-5.3-1.4 0-2.8.6-3.9 1.6l1.7 3.4-2.3 2.2 1.7 2.3-1.9 2.3 1.5 2.2-.5 3.7Z" />
                  </svg>
                </span>
                <span class="jiesuan-xing jiesuan-xing--yi"></span>
                <span class="jiesuan-xing jiesuan-xing--er"></span>
                <span class="jiesuan-xing jiesuan-xing--san"></span>
              </div>
              <DialogTitle as="h2" class="jiesuan-sheng-fu" data-testid="jie-suan-sheng-fu">{{ 胜负文案 }}</DialogTitle>
            </div>
            <div class="jiesuan-fen-ge" aria-hidden="true">
              <span class="jiesuan-fen-ge-ling"></span>
            </div>
            <div class="jiesuan-xin-xi">
              <div class="jiesuan-xin-xi-ka" data-testid="jie-suan-dui-xiang-lei-xing">
                <span class="jiesuan-xin-xi-biao-qian">{{ 对象类型标签 }}</span>
                <span class="jiesuan-xin-xi-zhi">{{ 对象类型文案 }}</span>
              </div>
              <div class="jiesuan-xin-xi-ka" data-testid="jie-suan-dui-xiang-xing-ge">
                <span class="jiesuan-xin-xi-biao-qian">{{ 对象性格标签 }}</span>
                <span class="jiesuan-xin-xi-zhi">{{ 对象性格文案 }}</span>
              </div>
            </div>
            <div class="jiesuan-yin-wen">
              <DialogDescription as="p" class="jiesuan-wen-an" data-testid="jie-suan-wen-an">{{ 趣味文案 }}</DialogDescription>
            </div>
            <div class="jiesuan-anniu-zu">
              <AnNiu 层级="主" 撑满 class="jiesuan-anniu" data-testid="jie-suan-qu-fupan" @click="faChu('qu-fu-pan')">
                {{ 去复盘文案 }}
              </AnNiu>
              <AnNiu 层级="次" 撑满 class="jiesuan-anniu" data-testid="jie-suan-qu-zhan-ji" @click="faChu('qu-zhan-ji')">
                {{ 查看战绩文案 }}
              </AnNiu>
              <AnNiu 层级="弱" 撑满 class="jiesuan-anniu" data-testid="jie-suan-hui-shou-ye" @click="faChu('hui-shou-ye')">
                {{ 返回首页文案 }}
              </AnNiu>
            </div>
          </div>
        </DialogContent>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from '@animate-ui/vue/primitives/reka-ui'
import AnNiu from '@/components/按钮.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { jianShaoDongXiaoGuo } from '@/utils/动效偏好'
import type { JieSuanZhuangTai } from '@/stores/聊天'

const props = defineProps<{ jieSuan: JieSuanZhuangTai | null; boDongHua: boolean }>()
const 发出 = defineEmits<{
  (shiJian: 'qu-fu-pan' | 'qu-zhan-ji' | 'hui-shou-ye'): void
}>()

const 当前结算 = ref<JieSuanZhuangTai | null>(props.jieSuan)
const 卡 = ref<HTMLElement | null>(null)
const 打开 = computed(() => props.jieSuan !== null)
const 通关 = computed(() => 当前结算.value?.tong_guan === true)

const 过渡时长秒 = 0.26
const 遮罩曲线: [number, number, number, number] = [0.4, 0, 0.2, 1]
const 内容曲线: [number, number, number, number] = [0.16, 1, 0.3, 1]
const 播入场 = computed(() => props.boDongHua && !jianShaoDongXiaoGuo())
const 遮罩过渡 = computed(() => (播入场.value ? { duration: 过渡时长秒, ease: 遮罩曲线 } : { duration: 0 }))
const 内容过渡 = computed(() => (播入场.value ? { duration: 过渡时长秒, ease: 内容曲线 } : { duration: 0 }))
const 遮罩退场过渡 = computed(() => (jianShaoDongXiaoGuo() ? { duration: 0 } : { duration: 过渡时长秒, ease: 遮罩曲线 }))
const 内容退场过渡 = computed(() => (jianShaoDongXiaoGuo() ? { duration: 0 } : { duration: 过渡时长秒, ease: 内容曲线 }))

const 对象类型标签 = huoQuFanYi('liaoTian', 'jieSuanDuiXiangLeiXing')
const 对象性格标签 = huoQuFanYi('liaoTian', 'jieSuanDuiXiangXingGe')
const 去复盘文案 = huoQuFanYi('liaoTian', 'jieSuanQuFuPan')
const 查看战绩文案 = huoQuFanYi('liaoTian', 'chaKanZhanJi')
const 返回首页文案 = huoQuFanYi('liaoTian', 'fanHuiShouYe')

const 胜负文案 = computed(() =>
  通关.value ? huoQuFanYi('liaoTian', 'jieSuanShengLi') : huoQuFanYi('liaoTian', 'jieSuanShiBai'),
)

const 对象类型文案 = computed(() =>
  当前结算.value?.zha_xing
    ? huoQuFanYi('zhanJi', 'duiXiangLeiXingZha')
    : huoQuFanYi('zhanJi', 'duiXiangLeiXingZhengChang'),
)

const 对象性格文案 = computed(() => {
  const mbti = (当前结算.value?.mbti_lei_xing ?? '').trim()
  const suiJi = 当前结算.value?.sui_ji_xing_ge === true
  if (mbti) {
    return suiJi ? huoQuFanYi('liaoTian', 'jieSuanXingGeSuiJi').replace('{xingGe}', mbti) : mbti
  }
  return suiJi ? huoQuFanYi('ziLiaoSheZhi', 'suiJi') : huoQuFanYi('liaoTian', 'jieSuanXingGeWeiZhi')
})

const 趣味文案 = computed(() => 当前结算.value?.wen_an ?? '')

function juJiaoZhuAnNiu(): void {
  卡.value?.querySelector<HTMLElement>('[data-testid="jie-suan-qu-fupan"]')?.focus({ preventScroll: true })
}

function chuLiZiDongJuJiao(shiJian: Event): void {
  shiJian.preventDefault()
  juJiaoZhuAnNiu()
}

function faChu(shiJian: 'qu-fu-pan' | 'qu-zhan-ji' | 'hui-shou-ye'): void {
  发出(shiJian)
}

watch(
  () => props.jieSuan,
  (jieSuan) => {
    if (!jieSuan) return
    当前结算.value = jieSuan
    void nextTick(juJiaoZhuAnNiu)
  },
  { immediate: true },
)
</script>

<style scoped>
.jiesuan-ceng {
  position: fixed;
  inset: 0;
  z-index: var(--ceng-jiesuan);
  background-image: radial-gradient(circle at 50% 42%, var(--zhuse-guangyun), transparent 62%);
  pointer-events: auto;
}

.jiesuan-zhezhao {
  position: absolute;
  inset: 0;
  background: var(--zhezhao-beijing);
}

.jiesuan-dingwei {
  position: fixed;
  inset: 0;
  z-index: var(--ceng-jiesuan);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(var(--anquan-quyu-shang) + var(--jiange-zhong)) var(--jiange-zhong) calc(var(--anquan-quyu-xia) + var(--jiange-zhong));
  pointer-events: none;
}

.jiesuan-ka {
  --jiesuan-sheng-ding: color-mix(in srgb, var(--mian-3) 88%, var(--lan-500) 12%);
  --jiesuan-sheng-zhong: color-mix(in srgb, var(--mian-2) 86%, var(--lan-500) 14%);
  --jiesuan-sheng-di: color-mix(in srgb, var(--mian-1) 88%, var(--lan-600) 12%);
  --jiesuan-sheng-guang: color-mix(in srgb, var(--mian-3) 78%, var(--lan-300) 22%);
  --jiesuan-sheng-bian: color-mix(in srgb, var(--lan-500) 42%, var(--mian-4) 58%);
  --jiesuan-sheng-huan: color-mix(in srgb, var(--lan-400) 34%, var(--mian-4) 66%);
  --jiesuan-sheng-gaoguang: color-mix(in srgb, var(--mian-3) 64%, var(--lan-300) 36%);
  --jiesuan-bai-ding: color-mix(in srgb, var(--mian-3) 88%, var(--fen-500) 12%);
  --jiesuan-bai-zhong: color-mix(in srgb, var(--mian-2) 86%, var(--fen-500) 14%);
  --jiesuan-bai-di: color-mix(in srgb, var(--mian-1) 88%, var(--fen-600) 12%);
  --jiesuan-bai-guang: color-mix(in srgb, var(--mian-3) 78%, var(--fen-400) 22%);
  --jiesuan-bai-bian: color-mix(in srgb, var(--fen-500) 42%, var(--mian-4) 58%);
  --jiesuan-bai-huan: color-mix(in srgb, var(--fen-400) 34%, var(--mian-4) 66%);
  --jiesuan-bai-gaoguang: color-mix(in srgb, var(--mian-3) 64%, var(--fen-400) 36%);
  --jiesuan-xinxi-di: var(--tanchuang-fanhui-beijing);
  --jiesuan-xinxi-sheng: color-mix(in srgb, var(--mian-4) 80%, var(--lan-500) 20%);
  --jiesuan-xinxi-bai: color-mix(in srgb, var(--mian-4) 82%, var(--fen-500) 18%);
  --jiesuan-xinxi-bian-sheng: color-mix(in srgb, var(--lan-500) 36%, var(--mian-5) 64%);
  --jiesuan-xinxi-bian-bai: color-mix(in srgb, var(--fen-500) 36%, var(--mian-5) 64%);
  --jiesuan-wenan-sheng: color-mix(in srgb, var(--mian-4) 82%, var(--lan-500) 18%);
  --jiesuan-wenan-sheng-di: color-mix(in srgb, var(--mian-4) 90%, var(--lan-500) 10%);
  --jiesuan-wenan-bai: color-mix(in srgb, var(--mian-4) 84%, var(--fen-500) 16%);
  --jiesuan-wenan-bai-di: color-mix(in srgb, var(--mian-4) 92%, var(--fen-500) 8%);
  --jiesuan-xian-lan: color-mix(in srgb, var(--lan-500) 60%, var(--mian-4) 40%);
  --jiesuan-xian-zi: color-mix(in srgb, var(--qiangdiao) 60%, var(--mian-4) 40%);
  --jiesuan-xian-fen: color-mix(in srgb, var(--fen-500) 60%, var(--mian-4) 40%);
  position: relative;
  width: min(92vw, 440px);
  max-height: calc(100dvh - var(--jiange-da) * 2);
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-12);
  padding: calc(var(--jiange-da) + var(--jiange-6)) var(--jiange-da) var(--jiange-da);
  border: 1.5px solid var(--jiesuan-sheng-bian);
  border-radius: calc(var(--yuanjiao-da) + var(--yuanjiao-xiao));
  background: linear-gradient(168deg, var(--jiesuan-sheng-ding), var(--jiesuan-sheng-zhong) 56%, var(--jiesuan-sheng-di));
  background-color: var(--jiesuan-sheng-zhong);
  box-shadow: var(--tanchuang-yinying), 0 0 36px var(--zhuse-guangyun);
  color: var(--wenben-zhuse);
  pointer-events: auto;
}

.jiesuan-ka--sheng {
  border-color: var(--jiesuan-sheng-bian);
  background:
    radial-gradient(112% 64% at 50% 0%, var(--jiesuan-sheng-guang), var(--jiesuan-sheng-ding) 68%),
    linear-gradient(168deg, var(--jiesuan-sheng-ding), var(--jiesuan-sheng-zhong) 56%, var(--jiesuan-sheng-di));
  background-color: var(--jiesuan-sheng-zhong);
  box-shadow:
    var(--tanchuang-yinying),
    0 0 36px var(--zhuse-guangyun),
    inset 0 0 0 1px var(--jiesuan-sheng-huan),
    inset 0 1px 0 var(--jiesuan-sheng-gaoguang);
}

.jiesuan-ka--bai {
  border-color: var(--jiesuan-bai-bian);
  background:
    radial-gradient(112% 64% at 50% 0%, var(--jiesuan-bai-guang), var(--jiesuan-bai-ding) 68%),
    linear-gradient(168deg, var(--jiesuan-bai-ding), var(--jiesuan-bai-zhong) 56%, var(--jiesuan-bai-di));
  background-color: var(--jiesuan-bai-zhong);
  box-shadow:
    var(--tanchuang-yinying),
    0 0 36px var(--fuse-dan),
    inset 0 0 0 1px var(--jiesuan-bai-huan),
    inset 0 1px 0 var(--jiesuan-bai-gaoguang);
}

.jiesuan-ding-bu {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: var(--jiange-4);
  background: linear-gradient(90deg, var(--lan-500), var(--qiangdiao), var(--fen-500));
}

.jiesuan-yi-shi {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-10);
  padding-top: var(--jiange-4);
}

.jiesuan-huizhang {
  position: relative;
  display: grid;
  place-items: center;
  width: calc(var(--jiange-da) * 3);
  height: calc(var(--jiange-da) * 3);
  border-radius: 50%;
  background: linear-gradient(140deg, var(--lan-500), var(--qiangdiao), var(--fen-500));
  box-shadow: 0 0 28px var(--zhuse-guangyun);
  animation: jiesuan-huizhang-ru var(--dongxiao-man) var(--quxian-tan-chu) both;
}

.jiesuan-ka--sheng .jiesuan-huizhang {
  background: linear-gradient(140deg, var(--zhuse-rou), var(--qiangdiao), var(--fuse));
}

.jiesuan-ka--bai .jiesuan-huizhang {
  background: linear-gradient(140deg, var(--fuse-rou), var(--qiangdiao), var(--zhuse-rou));
}

.jiesuan-huizhang-xin {
  display: grid;
  place-items: center;
  width: calc(100% - var(--jiange-6));
  height: calc(100% - var(--jiange-6));
  border-radius: 50%;
  background: var(--beijing-kaopian);
  color: var(--zhuse-rou);
  box-shadow: inset 0 0 12px var(--zhuse-dan);
}

.jiesuan-ka--bai .jiesuan-huizhang-xin {
  color: var(--fuse-rou);
  box-shadow: inset 0 0 12px var(--fuse-dan);
}

.jiesuan-tubiao {
  width: calc(var(--jiange-da) + var(--jiange-6));
  height: calc(var(--jiange-da) + var(--jiange-6));
}

.jiesuan-xing {
  position: absolute;
  width: var(--jiange-4);
  height: var(--jiange-4);
  border-radius: 50%;
  background: var(--qiangdiao);
  box-shadow: 0 0 10px var(--zhuse-guangyun);
  animation: jiesuan-xing-shuo calc(var(--dongxiao-te-man) * 6) ease-in-out infinite;
}

.jiesuan-xing--yi {
  top: var(--jiange-2);
  right: calc(var(--jiange-da) * -1);
}

.jiesuan-xing--er {
  bottom: var(--jiange-4);
  left: calc(var(--jiange-da) * -1);
  animation-delay: calc(var(--dongxiao-te-man) * -2);
}

.jiesuan-xing--san {
  top: calc(var(--jiange-da) * 1.5);
  left: var(--jiange-2);
  width: var(--jiange-2);
  height: var(--jiange-2);
  background: var(--fen-500);
  animation-delay: calc(var(--dongxiao-te-man) * -4);
}

@keyframes jiesuan-huizhang-ru {
  from {
    opacity: 0;
    transform: scale(0.82);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes jiesuan-xing-shuo {
  0%,
  100% {
    opacity: 0.25;
    transform: scale(0.8);
  }
  50% {
    opacity: 1;
    transform: scale(1.15);
  }
}

.jiesuan-sheng-fu {
  margin: 0;
  font-size: calc(var(--ziti-da) * 1.5);
  font-weight: 700;
  letter-spacing: 0.18em;
  line-height: 1.2;
  color: var(--zhuse-rou);
  text-shadow: 0 0 18px var(--zhuse-guangyun);
}

.jiesuan-ka--bai .jiesuan-sheng-fu {
  color: var(--fuse-rou);
  text-shadow: 0 0 18px var(--fuse-dan);
}

.jiesuan-fen-ge {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  width: 100%;
}

.jiesuan-fen-ge::before,
.jiesuan-fen-ge::after {
  content: '';
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, var(--jiesuan-xian-lan), var(--jiesuan-xian-zi), var(--jiesuan-xian-fen));
  -webkit-mask-image: linear-gradient(90deg, transparent, black 76%);
  mask-image: linear-gradient(90deg, transparent, black 76%);
}

.jiesuan-fen-ge::after {
  background: linear-gradient(90deg, var(--jiesuan-xian-fen), var(--jiesuan-xian-zi), var(--jiesuan-xian-lan));
  -webkit-mask-image: linear-gradient(90deg, black 24%, transparent);
  mask-image: linear-gradient(90deg, black 24%, transparent);
}

.jiesuan-fen-ge-ling {
  flex: none;
  width: var(--jiange-6);
  height: var(--jiange-6);
  border-radius: var(--jiange-2);
  background: linear-gradient(135deg, var(--lan-500), var(--fen-500));
  transform: rotate(45deg);
}

.jiesuan-xin-xi {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--jiange-12);
  width: 100%;
}

.jiesuan-xin-xi-ka {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-4);
  padding: var(--jiange-12) var(--jiange-10);
  border: 1px solid var(--jiesuan-xinxi-bian-sheng);
  border-radius: var(--yuanjiao-zhong);
  background: linear-gradient(160deg, var(--jiesuan-xinxi-sheng), var(--jiesuan-xinxi-di) 86%);
  text-align: center;
}

.jiesuan-ka--sheng .jiesuan-xin-xi-ka {
  border-color: var(--jiesuan-xinxi-bian-sheng);
  background: linear-gradient(160deg, var(--jiesuan-xinxi-sheng), var(--jiesuan-xinxi-di) 86%);
}

.jiesuan-ka--bai .jiesuan-xin-xi-ka {
  border-color: var(--jiesuan-xinxi-bian-bai);
  background: linear-gradient(160deg, var(--jiesuan-xinxi-bai), var(--jiesuan-xinxi-di) 86%);
}

.jiesuan-xin-xi-biao-qian {
  font-size: var(--ziti-xiao);
  letter-spacing: 0.1em;
  color: var(--wenben-tishi);
}

.jiesuan-xin-xi-zhi {
  font-size: var(--ziti-zhong);
  font-weight: 700;
  line-height: 1.35;
  color: var(--wenben-zhuse);
  word-break: break-word;
}

.jiesuan-yin-wen {
  width: 100%;
  padding: var(--jiange-12) var(--jiange-zhong);
  border-left: 3px solid var(--zhuse);
  border-radius: var(--yuanjiao-zhong);
  background: linear-gradient(135deg, var(--jiesuan-wenan-sheng), var(--jiesuan-wenan-sheng-di));
}

.jiesuan-ka--sheng .jiesuan-yin-wen {
  border-left-color: var(--zhuse);
  background: linear-gradient(135deg, var(--jiesuan-wenan-sheng), var(--jiesuan-wenan-sheng-di));
}

.jiesuan-ka--bai .jiesuan-yin-wen {
  border-left-color: var(--fuse);
  background: linear-gradient(135deg, var(--jiesuan-wenan-bai), var(--jiesuan-wenan-bai-di));
}

.jiesuan-wen-an {
  margin: 0;
  font-size: var(--ziti-zhong);
  line-height: 1.75;
  color: var(--wenben-zhuse);
  text-align: center;
}

.jiesuan-anniu-zu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  width: 100%;
  padding-top: var(--jiange-4);
}

.jiesuan-anniu {
  letter-spacing: 0.04em;
}

@media (max-width: 480px) {
  .jiesuan-ka {
    width: 100%;
    gap: var(--jiange-10);
    padding: calc(var(--jiange-da) + var(--jiange-4)) var(--jiange-zhong) var(--jiange-zhong);
  }

  .jiesuan-xin-xi {
    gap: var(--jiange-xiao);
  }

  .jiesuan-xin-xi-ka {
    padding: var(--jiange-10) var(--jiange-xiao);
  }

  .jiesuan-sheng-fu {
    font-size: calc(var(--ziti-da) * 1.35);
  }
}

@media (prefers-reduced-motion: reduce) {
  .jiesuan-huizhang {
    animation: none;
  }

  .jiesuan-xing {
    animation: none;
  }
}
</style>
