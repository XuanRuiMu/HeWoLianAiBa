<template>
  <div class="yemian-rongqi" :class="{ 'quanping-rongqi': shiQuanPing }">
    <div
      class="yemian-buju"
      :class="{
        'zhujiemian-moshi': shiZhuJieMian,
        'quanping-moshi': shiQuanPing,
        'denglu-moshi': shiDengLu,
        'wangji-mima-moshi': shiWangJiMiMa,
        'zhanghaoanquan-moshi': route.name === 'zhangHaoAnQuan',
      }"
    >
      <div v-if="keYiChongShiHuiFu" class="renzheng-huifu-cuo-wu">
        <RequestError :cuo-wu="huiFuQianTaiCuoWu" @chong-shi="chongShiHuiFu" />
      </div>
      <router-view v-slot="{ Component, route: dangQianLuYou }">
        <component
          :is="Component"
          v-if="Component && keXuJinLuYou"
          :key="dangQianLuYou.path"
          @geng-xin-moshi="gengXinMoShi"
        />
      </router-view>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 使用认证表单仓库 } from '@/stores/认证表单'
import { 使用用户仓库 } from '@/stores/用户'
import RequestError from '@/components/请求错误.vue'
import { chuangJianQianTaiCuoWu } from '@/utils/前台错误'

const bd = 使用认证表单仓库()
const user = 使用用户仓库()
const route = useRoute()
const router = useRouter()

type MoShiLeiXing = 'dengLu' | 'zhuCe'
const dangQianMoShi = ref<MoShiLeiXing>(bd.moShi)

provide('denglu-moshi', dangQianMoShi)

const shiZhuJieMian = computed(() => route.name === 'zhuJieMian')
const shiDengLu = computed(() => route.name === 'dengLu')
const shiWangJiMiMa = computed(() => route.name === 'wangJiMiMa')
const xuYaoDengLu = computed(() => route.meta.xuYaoDengLu === true)
const keYiChongShiHuiFu = computed(() => user.认证状态 === '恢复失败可重试')
const huiFuQianTaiCuoWu = computed(
  () => user.恢复错误 || chuangJianQianTaiCuoWu({ retryable: true }),
)
const keXuJinLuYou = computed(
  () => !xuYaoDengLu.value || shiDengLu.value || user.认证状态 === '已认证',
)
const dengLuTuiChangZhong = ref(false)
provide('dengLuTuiChangZhong', dengLuTuiChangZhong)
const shiQuanPing = computed(() => {
  const quanPingLuYou = ['liaoTian', 'tianJiaWeiXin', 'guoWangZhanJi']
  return quanPingLuYou.includes(route.name as string)
})

function gengXinMoShi(moshi: MoShiLeiXing) {
  dangQianMoShi.value = moshi
}

function chongShiHuiFu(): void {
  void user.queBaoShenFenJiuXu(true)
}

watch(
  [() => user.认证状态, () => route.name],
  ([zhuangTai, luYouMingCheng]) => {
    if (luYouMingCheng === 'dengLu' && zhuangTai === '已认证' && bd.ziDongDengLu) {
      if (dengLuTuiChangZhong.value) return
      void router.replace({ name: 'zhuJieMian' })
      return
    }
    if (route.meta.xuYaoDengLu === true && zhuangTai === '匿名') {
      void router.replace({ name: 'dengLu' })
    }
  },
  { immediate: true },
)
</script>

<style scoped>
.yemian-rongqi {
  width: 100%;

  height: 100%;
  min-height: 0;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.yemian-rongqi.quanping-rongqi {
  min-height: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: stretch;
  padding: 0;
}

.yemian-buju {
  --ka-heng-nei-ju-dangqian: var(--renzheng-ka-nei-ju-heng);
  width: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;

  justify-content: flex-start;
  overflow-y: auto;
  overflow-x: hidden;
  overflow-x: clip;
  -webkit-overflow-scrolling: touch;
  position: relative;
  padding: 5vh 0;
  flex: 1;
}

.renzheng-huifu-cuo-wu {
  width: 100%;
  max-width: 400px;
  padding: var(--jiange-zhong) 0;
}

.yemian-buju > * {
  margin-top: auto;
  margin-bottom: auto;
}

.yemian-buju.quanping-moshi > * {
  margin-top: 0;
  margin-bottom: 0;
}

.yemian-buju.zhujiemian-moshi {
  padding: 0;
}

.yemian-buju.zhanghaoanquan-moshi,
.yemian-buju.zhanghaoanquan-moshi:not(.zhujiemian-moshi):not(.quanping-moshi) {
  padding-top: 0;
}

@media (max-width: 767px) {
  .yemian-buju.zhanghaoanquan-moshi,
  .yemian-buju.zhanghaoanquan-moshi:not(.zhujiemian-moshi):not(.quanping-moshi) {
    padding-top: 0;
  }
}

.yemian-buju.quanping-moshi {
  min-height: 0;
  padding: 0;
  overflow-y: auto;
  align-items: stretch;
  justify-content: flex-start;
}

@media (max-width: 767px) {
  .yemian-buju.denglu-moshi,
  .yemian-buju.wangji-mima-moshi {
    --ka-heng-nei-ju-dangqian: var(--jiange-zhong);
  }

  .yemian-buju:not(.zhujiemian-moshi):not(.quanping-moshi) {
    padding: var(--jiange-da) 0;
  }

  .yemian-buju.denglu-moshi :deep(.denglu-neirong) {
    padding-left: var(--jiange-zhong);
    padding-right: var(--jiange-zhong);
  }

  @media (max-width: 380px) {
    .yemian-buju.denglu-moshi :deep(.denglu-neirong) {
      padding-left: var(--jiange-xiao);
      padding-right: var(--jiange-xiao);
    }
  }

  .yemian-buju.wangji-mima-moshi :deep(.zhaohui-ju-ke) {
    padding-left: var(--jiange-zhong);
    padding-right: var(--jiange-zhong);
  }
}
</style>
