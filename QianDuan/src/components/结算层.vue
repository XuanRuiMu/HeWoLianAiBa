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
              <motion.div
                class="jiesuan-huizhang-wei"
                :initial="播入场 ? { opacity: 0, scale: 0.55, rotate: -18 } : false"
                :animate="{ opacity: 1, scale: 1, rotate: 0 }"
                :transition="徽章过渡"
              >
                <div class="jiesuan-huizhang" aria-hidden="true">
                  <Shine
                    :enable="通关 && 播入场"
                    :as-child="true"
                    color="var(--chunbai-yanse)"
                    :opacity="0.55"
                    :duration="900"
                    :deg="-18"
                  >
                    <span class="jiesuan-huizhang-xin">
                      <Trophy v-if="通关" :size="34" :stroke-width="1.8" aria-hidden="true" />
                      <HeartCrack v-else :size="34" :stroke-width="1.8" aria-hidden="true" />
                    </span>
                  </Shine>
                  <span class="jiesuan-xing jiesuan-xing--yi"></span>
                  <span class="jiesuan-xing jiesuan-xing--er"></span>
                  <span class="jiesuan-xing jiesuan-xing--san"></span>
                </div>
              </motion.div>
              <motion.div
                class="jiesuan-biaoti-wei"
                :initial="播入场 ? { opacity: 0, y: 12 } : false"
                :animate="{ opacity: 1, y: 0 }"
                :transition="标题过渡"
              >
                <DialogTitle as="h2" class="jiesuan-sheng-fu" data-testid="jie-suan-sheng-fu">{{ 胜负文案 }}</DialogTitle>
              </motion.div>
            </div>
            <div class="jiesuan-fen-ge" aria-hidden="true">
              <span class="jiesuan-fen-ge-ling"></span>
            </div>
            <motion.div
              class="jiesuan-xin-xi"
              :initial="播入场 ? { opacity: 0, y: 14 } : false"
              :animate="{ opacity: 1, y: 0 }"
              :transition="信息过渡"
            >
              <div class="jiesuan-xin-xi-ka" data-testid="jie-suan-dui-xiang-lei-xing">
                <span class="jiesuan-xin-xi-biao-qian">{{ 对象类型标签 }}</span>
                <span class="jiesuan-xin-xi-zhi">{{ 对象类型文案 }}</span>
              </div>
              <div class="jiesuan-xin-xi-ka" data-testid="jie-suan-dui-xiang-xing-ge">
                <span class="jiesuan-xin-xi-biao-qian">{{ 对象性格标签 }}</span>
                <span class="jiesuan-xin-xi-zhi">{{ 对象性格文案 }}</span>
              </div>
            </motion.div>
            <motion.div
              class="jiesuan-yin-wen"
              :initial="播入场 ? { opacity: 0, y: 14 } : false"
              :animate="{ opacity: 1, y: 0 }"
              :transition="引文过渡"
            >
              <DialogDescription as="p" class="jiesuan-wen-an" data-testid="jie-suan-wen-an">{{ 趣味文案 }}</DialogDescription>
            </motion.div>
            <div class="jiesuan-anniu-zu">
              <motion.div
                class="jiesuan-anniu-wei"
                :initial="播入场 ? { opacity: 0, y: 16 } : false"
                :animate="{ opacity: 1, y: 0 }"
                :transition="按钮过渡(0)"
              >
                <AnNiu 层级="主" 撑满 class="jiesuan-anniu" data-testid="jie-suan-qu-fupan" @click="faChu('qu-fu-pan')">
                  {{ 去复盘文案 }}
                </AnNiu>
              </motion.div>
              <motion.div
                class="jiesuan-anniu-wei"
                :initial="播入场 ? { opacity: 0, y: 16 } : false"
                :animate="{ opacity: 1, y: 0 }"
                :transition="按钮过渡(1)"
              >
                <AnNiu 层级="次" 撑满 class="jiesuan-anniu" data-testid="jie-suan-qu-zhan-ji" @click="faChu('qu-zhan-ji')">
                  {{ 查看战绩文案 }}
                </AnNiu>
              </motion.div>
              <motion.div
                class="jiesuan-anniu-wei"
                :initial="播入场 ? { opacity: 0, y: 16 } : false"
                :animate="{ opacity: 1, y: 0 }"
                :transition="按钮过渡(2)"
              >
                <AnNiu 层级="弱" 撑满 class="jiesuan-anniu" data-testid="jie-suan-hui-shou-ye" @click="faChu('hui-shou-ye')">
                  {{ 返回首页文案 }}
                </AnNiu>
              </motion.div>
            </div>
          </div>
        </DialogContent>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { motion } from 'motion-v'
import { HeartCrack, Trophy } from '@lucide/vue'
import { Shine } from '@animate-ui/vue/primitives/effects/shine'
import 彩纸 from 'canvas-confetti'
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
const 徽章延迟秒 = 0.18
const 按钮起始延迟秒 = 0.42
const 按钮错峰秒 = 0.05
const 彩纸延迟毫秒 = 300
const 总动画上限秒 = 1.1
const 播入场 = computed(() => props.boDongHua && !jianShaoDongXiaoGuo())
const 遮罩过渡 = computed(() => (播入场.value ? { duration: 过渡时长秒, ease: 遮罩曲线 } : { duration: 0 }))
const 内容过渡 = computed(() => (播入场.value ? { duration: 过渡时长秒, ease: 内容曲线 } : { duration: 0 }))
const 遮罩退场过渡 = computed(() => (jianShaoDongXiaoGuo() ? { duration: 0 } : { duration: 过渡时长秒, ease: 遮罩曲线 }))
const 内容退场过渡 = computed(() => (jianShaoDongXiaoGuo() ? { duration: 0 } : { duration: 过渡时长秒, ease: 内容曲线 }))
const 入场弹簧: { type: 'spring'; stiffness: number; damping: number } = {
  type: 'spring',
  stiffness: 380,
  damping: 28,
}
const 徽章过渡 = computed(() =>
  播入场.value ? { ...入场弹簧, delay: 徽章延迟秒 } : { duration: 0 },
)
const 标题过渡 = computed(() =>
  播入场.value ? { ...入场弹簧, delay: 徽章延迟秒 + 0.06 } : { duration: 0 },
)
const 信息过渡 = computed(() =>
  播入场.value ? { ...入场弹簧, delay: 徽章延迟秒 + 0.12 } : { duration: 0 },
)
const 引文过渡 = computed(() =>
  播入场.value ? { ...入场弹簧, delay: 徽章延迟秒 + 0.18 } : { duration: 0 },
)
const 按钮过渡 = (xuHao: number) =>
  播入场.value
    ? { ...入场弹簧, delay: 按钮起始延迟秒 + 按钮错峰秒 * xuHao }
    : { duration: 0 }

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

let 彩纸定时器: ReturnType<typeof setTimeout> | null = null

function 清理彩纸(): void {
  if (彩纸定时器 !== null) {
    clearTimeout(彩纸定时器)
    彩纸定时器 = null
  }
}

function 读取彩纸颜色(): string[] {
  if (typeof window === 'undefined') return []
  const 根样式 = getComputedStyle(document.documentElement)
  return ['--zhuse', '--qiangdiao', '--chenggong-yanse', '--fen-500', '--lan-500', '--wenben-zhuse']
    .map((令牌) => 根样式.getPropertyValue(令牌).trim())
    .filter((色) => 色 !== '')
}

function 读取彩纸层级(): number {
  if (typeof window === 'undefined') return 1
  const 根样式 = getComputedStyle(document.documentElement)
  const 结局层级 = Number.parseInt(根样式.getPropertyValue('--ceng-jiesuan').trim(), 10)
  return Number.isFinite(结局层级) ? 结局层级 + 1 : 1
}

function 播放彩纸(): void {
  const 颜色 = 读取彩纸颜色()
  彩纸({
    particleCount: 60,
    spread: 70,
    startVelocity: 38,
    origin: { x: 0.5, y: 0.35 },
    zIndex: 读取彩纸层级(),
    disableForReducedMotion: true,
    ...(颜色.length ? { colors: 颜色 } : {}),
  })
}

onBeforeUnmount(清理彩纸)

watch(
  () => props.jieSuan,
  (jieSuan) => {
    清理彩纸()
    if (!jieSuan) return
    当前结算.value = jieSuan
    void nextTick(juJiaoZhuAnNiu)
    if (jieSuan.tong_guan && 播入场.value) {
      彩纸定时器 = setTimeout(() => {
        彩纸定时器 = null
        播放彩纸()
      }, 彩纸延迟毫秒)
    }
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
  width: 88px;
  height: 88px;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 28%, color-mix(in srgb, var(--zhuse) 42%, var(--chunbai-yanse)) 0%, transparent 46%),
    radial-gradient(circle at 50% 50%, var(--zhuse) 0%, color-mix(in srgb, var(--zhuse) 72%, var(--qiangdiao)) 62%, color-mix(in srgb, var(--zhuse) 60%, var(--mian-4)) 100%);
  box-shadow: 0 0 28px var(--zhuse-guangyun);
}

.jiesuan-ka--bai .jiesuan-huizhang {
  background:
    radial-gradient(circle at 32% 28%, color-mix(in srgb, var(--wenben-tishi) 35%, var(--mian-1)) 0%, transparent 46%),
    radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--wenben-tishi) 82%, var(--mian-4)) 0%, color-mix(in srgb, var(--wenben-tishi) 58%, var(--mian-2)) 100%);
  box-shadow: 0 0 24px var(--fuse-dan);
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
  font-size: var(--ziti-da);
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

.jiesuan-anniu-wei {
  width: 100%;
}

.jiesuan-anniu {
  letter-spacing: 0.04em;
  transition: transform var(--dongxiao-man) var(--quxian-huan-ying);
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
    font-size: var(--ziti-da);
  }
}

@media (prefers-reduced-motion: reduce) {
  .jiesuan-huizhang {
    animation: none;
  }

  .jiesuan-xing {
    animation: none;
  }

  .jiesuan-anniu {
    transition: none;
  }
}
</style>
