<template>
  <section class="guodu-zhanshi">
    <header class="zhanshi-tou">
      <h1 class="zhanshi-biaoti">过渡页独立展示</h1>
      <p class="zhanshi-shuoming">独立观察页：不参与跳转，观察铺墨、呼吸渐变、淡出与就绪握手</p>
    </header>

    <div class="zhanshi-kongzhi">
      <button type="button" class="zhanshi-anniu" @click="puTongBoFang">播放一次</button>
      <button type="button" class="zhanshi-anniu" @click="jiaSuBoFang">极早就绪</button>
      <button type="button" class="zhanshi-anniu" @click="tingZhiBoFang">提前收尾</button>
      <div class="zhanshi-huakua">
        <span>就绪延迟</span>
        <XiaLaXuanZeQi
          v-model.number="就绪延迟秒"
          class="zhanshi-xuanze"
          标签="就绪延迟"
          :选项="就绪延迟选项"
        />
      </div>
    </div>

    <dl class="zhanshi-dushu">
      <div class="dushu-xiang">
        <dt class="dushu-jian">阶段</dt>
        <dd class="dushu-zhi">{{ jieDuanWenBen }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">铺墨进度</dt>
        <dd class="dushu-zhi">{{ puMoJinDuWenBen }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">淡出进度</dt>
        <dd class="dushu-zhi">{{ danChuJinDuWenBen }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">就绪上报</dt>
        <dd class="dushu-zhi">{{ 状.jiuXu ? '已上报' : '等待中' }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">呼吸相位</dt>
        <dd class="dushu-zhi">{{ huXiXiangWeiWenBen }}</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">铺墨时长</dt>
        <dd class="dushu-zhi">{{ Math.round(状.puMoShiChang) }} ms</dd>
      </div>
      <div class="dushu-xiang">
        <dt class="dushu-jian">淡出时长</dt>
        <dd class="dushu-zhi">{{ Math.round(状.danChuShiChang) }} ms</dd>
      </div>
    </dl>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { guoDuZhuangTai, 覆盖, 就绪, 取呼吸相位, 取铺墨进度, 取淡出进度 } from '@/router/预取'
import XiaLaXuanZeQi from '@/components/表单/下拉选择器.vue'

const 状 = guoDuZhuangTai
const 就绪延迟秒 = ref(3)
const 就绪延迟选项 = [
  { 值: 0, 文本: '0秒（缓存命中）' },
  { 值: 0.1, 文本: '0.1秒（半截墨迹）' },
  { 值: 1, 文本: '1秒' },
  { 值: 3, 文本: '3秒' },
  { 值: 8, 文本: '8秒' },
  { 值: -1, 文本: '不报就绪' },
]
const 心跳 = ref(0)
let 延迟定时: ReturnType<typeof setTimeout> | null = null

const 计时 = setInterval(() => {
  心跳.value = Date.now()
}, 80)

const jieDuanWenBen = computed(() => {
  void 心跳.value
  const 段 = 状.value.jieDuan
  if (段 === 'puMo') return '铺墨'
  if (段 === 'yiGaiYan') return '呼吸渐变'
  if (段 === 'danChu') return '淡出'
  return '关闭'
})

const puMoJinDuWenBen = computed(() => {
  void 心跳.value
  return 取铺墨进度(状.value, Date.now()).toFixed(3)
})

const danChuJinDuWenBen = computed(() => {
  void 心跳.value
  const 进 = 取淡出进度(状.value, Date.now())
  return 进 === null ? '0.000' : 进.toFixed(3)
})

const huXiXiangWeiWenBen = computed(() => {
  void 心跳.value
  const 相 = 取呼吸相位(状.value, Date.now())
  return 相 < 0 ? '—' : 相.toFixed(3)
})

function 清延迟(): void {
  if (延迟定时 === null) return
  clearTimeout(延迟定时)
  延迟定时 = null
}

function puTongBoFang(): void {
  if (状.value.jieDuan !== 'guanBi') return
  清延迟()
  void 覆盖().then((banBen) => {
    if (就绪延迟秒.value < 0) return
    延迟定时 = setTimeout(() => {
      延迟定时 = null
      就绪(banBen)
    }, 就绪延迟秒.value * 1000)
  })
}

function jiaSuBoFang(): void {
  if (状.value.jieDuan !== 'guanBi') return
  清延迟()
  void 覆盖()
  const banBen = 状.value.banBen
  就绪(banBen)
}

function tingZhiBoFang(): void {
  if (状.value.jieDuan === 'guanBi') return
  清延迟()
  就绪(状.value.banBen)
}

onBeforeUnmount(() => {
  清延迟()
  clearInterval(计时)
})
</script>

<style scoped>
.guodu-zhanshi {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-zhong);
  width: 100%;
  height: 100%;
  padding: var(--jiange-da);
  box-sizing: border-box;
  overflow: auto;
  color: #f4f1ff;
  background: #0b0a14;
}

.zhanshi-tou {
  display: flex;
  align-items: baseline;
  gap: var(--jiange-zhong);
}

.zhanshi-biaoti {
  margin: 0;
  font-size: var(--ziti-da);
}

.zhanshi-shuoming {
  margin: 0;
  font-size: var(--ziti-xiao);
  opacity: 0.7;
}

.zhanshi-kongzhi {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-xiao);
}

.zhanshi-anniu {
  padding: var(--jiange-xiao) var(--jiange-zhong);
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: var(--yuanjiao-xiao);
  background: rgba(255, 255, 255, 0.08);
  color: inherit;
  font-size: var(--ziti-zhong);
  cursor: pointer;
  transition: background-color var(--dongxiao-kuai) var(--quxian-ruan);
}

.zhanshi-huakua {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  font-size: var(--ziti-xiao);
  white-space: nowrap;
}

.zhanshi-xuanze {
  min-width: 132px;
}

select.zhanshi-xuanze {
  padding: var(--jiange-6) var(--jiange-xiao);
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: var(--yuanjiao-xiao);
  background: rgba(255, 255, 255, 0.08);
  color: inherit;
  font-size: var(--ziti-xiao);
}

.zhanshi-xuanze :deep(.v-field) {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.24);
  color: #f4f1ff;
}

.zhanshi-xuanze :deep(.v-field__input),
.zhanshi-xuanze :deep(.v-select__selection) {
  color: #f4f1ff;
}

.zhanshi-xuanze :deep(.v-select__menu-icon) {
  color: rgba(244, 241, 255, 0.72);
}

.zhanshi-dushu {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: var(--jiange-xiao);
  margin: 0;
}

.dushu-xiang {
  display: flex;
  justify-content: space-between;
  gap: var(--jiange-xiao);
  padding: var(--jiange-6) var(--jiange-10);
  border-radius: var(--yuanjiao-xiao);
  background: rgba(255, 255, 255, 0.06);
}

.dushu-jian {
  font-size: var(--ziti-xiao);
  opacity: 0.72;
}

.dushu-zhi {
  margin: 0;
  font-size: var(--ziti-xiao);
  font-variant-numeric: tabular-nums;
}
</style>
