<template>
  <section class="guodu-zhanshi">
    <header class="zhanshi-tou">
      <h1 class="zhanshi-biaoti">过渡页独立展示</h1>
      <p class="zhanshi-shuoming">独立观察页：不参与跳转，观察墨层四步状态机与就绪握手</p>
    </header>

    <div class="zhanshi-kongzhi">
      <button type="button" class="zhanshi-anniu" @click="puTongBoFang">播放一次</button>
      <button type="button" class="zhanshi-anniu" @click="jiaSuBoFang">极早就绪</button>
      <button type="button" class="zhanshi-anniu" @click="tingZhiBoFang">提前收尾</button>
      <label class="zhanshi-huakua">
        就绪延迟
        <select v-model.number="就绪延迟秒" class="zhanshi-xuanze">
          <option :value="0">0秒（缓存命中）</option>
          <option :value="1">1秒</option>
          <option :value="3">3秒</option>
          <option :value="8">8秒</option>
          <option :value="-1">不报就绪</option>
        </select>
      </label>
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
        <dt class="dushu-jian">呼吸墨点</dt>
        <dd class="dushu-zhi">{{ 状.moDian ? '显示中' : '未显示' }}</dd>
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
import { guoDuZhuangTai, 覆盖, 就绪 } from '@/router/预取'

const 状 = guoDuZhuangTai
const 就绪延迟秒 = ref(3)
const 心跳 = ref(0)
let 延迟定时: ReturnType<typeof setTimeout> | null = null

const 计时 = setInterval(() => {
  心跳.value = Date.now()
}, 80)

const jieDuanWenBen = computed(() => {
  void 心跳.value
  const 段 = 状.value.jieDuan
  if (段 === 'puMo') return '铺墨'
  if (段 === 'yiGaiYan') return '已盖严'
  if (段 === 'danChu') return '淡出'
  return '关闭'
})

const puMoJinDuWenBen = computed(() => {
  void 心跳.value
  const 段 = 状.value
  if (段.jieDuan === 'yiGaiYan' || 段.jieDuan === 'danChu') return '1.000'
  if (段.jieDuan !== 'puMo' || !(段.puMoShiChang > 0)) return '0.000'
  const 比 = Math.min(1, Math.max(0, (Date.now() - 段.puMoQiDian) / 段.puMoShiChang))
  return Math.min(1, Math.max(0, 段.puMoJinRu + (1 - 段.puMoJinRu) * 比)).toFixed(3)
})

const danChuJinDuWenBen = computed(() => {
  void 心跳.value
  const 段 = 状.value
  if (段.jieDuan !== 'danChu' || !(段.danChuShiChang > 0)) return '0.000'
  return Math.min(1, Math.max(0, (Date.now() - 段.danChuQiDian) / 段.danChuShiChang)).toFixed(3)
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
}

.zhanshi-huakua {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  font-size: var(--ziti-xiao);
  white-space: nowrap;
}

.zhanshi-xuanze {
  padding: var(--jiange-6) var(--jiange-xiao);
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: var(--yuanjiao-xiao);
  background: rgba(255, 255, 255, 0.08);
  color: inherit;
  font-size: var(--ziti-xiao);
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
