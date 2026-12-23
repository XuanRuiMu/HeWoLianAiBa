<template>
  <FuCengDuiHuaKuang
    :xian-shi="xianShi"
    :biao-ti="biaoTi"
    :miao-shu="miaoShu"
    kuan="zhong"
    :dian-ji-zhe-zhao-guan-bi="!caoZuoZhong"
    @guan-bi="quXiao"
  >
    <template #jiaoBu>
      <AnNiu class="que-ren-an-niu" 层级="次" :禁用="caoZuoZhong" @click="quXiao">
        {{ quXiaoWenAn }}
      </AnNiu>
      <AnNiu class="que-ren-an-niu" :层级="weiXian ? '危险' : '主'" :禁用="caoZuoZhong" @click="queRen">
        {{ queRenWenAn }}
      </AnNiu>
    </template>
  </FuCengDuiHuaKuang>
</template>

<script setup lang="ts">
import FuCengDuiHuaKuang from '@/components/浮层对话框.vue'
import AnNiu from '@/components/按钮.vue'

withDefaults(
  defineProps<{
    xianShi: boolean
    biaoTi: string
    miaoShu: string
    queRenWenAn: string
    quXiaoWenAn: string
    weiXian?: boolean
    caoZuoZhong?: boolean
  }>(),
  {
    weiXian: true,
    caoZuoZhong: false,
  },
)

const faChu = defineEmits<{
  (shiJian: 'que-ren'): void
  (shiJian: 'qu-xiao'): void
}>()

function queRen(): void {
  faChu('que-ren')
}

function quXiao(): void {
  faChu('qu-xiao')
}
</script>

<style>
.que-ren-an-niu {
  min-width: 104px;
}
</style>
