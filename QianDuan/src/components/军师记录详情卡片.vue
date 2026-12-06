<template>
  <div class="jilu-xiangqing-kapian">
    <div class="jilu-tou">
      <div class="jilu-jiaose-xinxi">
        <span class="jilu-shijian">{{ jiLu.shi_jian }}</span>
        <span class="jilu-jiaose-ming">{{ jiLu.jiao_se_ming_zi }}</span>
      </div>
      <div class="jilu-junshi-xinxi">
        <div class="jilu-junshi-wei">
          <TouXiang
            :tou-xiang="touXiangShiBai ? null : shengChengTouXiangURL(jiLu.jun_shi_tou_xiang)"
            :mo-ren-zi="junShiMoRenTouXiang(jiLu.jun_shi_ming_chen || huoQuFanYi('junShi', 'junShiMingCheng'))"
            @error="touXiangShiBai = true"
          />
        </div>
        <span class="jilu-junshi-ming">{{ jiLu.jun_shi_ming_chen }}</span>
      </div>
    </div>

    <div v-if="jiLu.liao_tian_ji_lu && jiLu.liao_tian_ji_lu.length > 0" class="liaotian-jilu">
      <h3 class="quyu-biaoti">{{ huoQuFanYi('junShi', 'liaoTianJiLu') }}</h3>
      <div class="jilu-liebiao">
        <div
          v-for="(xiaoXi, suoYin) in jiLu.liao_tian_ji_lu"
          :key="suoYin"
          class="jilu-hang"
          :class="{ 'jilu-chehui': xiaoXi.yi_che_hui }"
        >
          <span class="jilu-jiaose">{{ xiaoXi.jiao_se }}</span>
          <div class="jilu-neirong-qu">
            <span class="jilu-neirong">{{ xiaoXi.nei_rong }}</span>
            <div v-if="xiaoXi.yi_che_hui && xiaoXi.che_hui_shi_jian" class="chehui-shijian">
              {{ huoQuFanYi('junShi', 'cheHuiYu') }}{{ xiaoXi.che_hui_shi_jian }}
            </div>
          </div>
          <span v-if="xiaoXi.shi_jian" class="jilu-shijian">{{ xiaoXi.shi_jian }}</span>
        </div>
      </div>
    </div>

    <div class="jianyi-quyu">
      <h3 class="quyu-biaoti">{{ huoQuFanYi('junShi', 'zhiDaoJianYi') }}</h3>
      <component
        :is="军师指导分段"
        :fen-duan="jiLu.jian_yi_fen_duan ?? null"
        :zheng-duan="jiLu.jian_yi"
      />
      <component :is="提示带" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import { junShiMoRenTouXiang, shengChengTouXiangURL } from '@/utils/头像'
import TouXiang from '@/components/头像.vue'
import 军师指导分段 from '@/components/军师指导分段.vue'
import 提示带 from '@/components/提示带.vue'
import type { JunShiJiLu } from '@/types/类型定义'

defineProps<{
  jiLu: JunShiJiLu
}>()

const touXiangShiBai = ref(false)
</script>

<style scoped>
.jilu-xiangqing-kapian {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(var(--jiange-zhong) + var(--jiange-4));
  color: var(--wenben-zhuse);
}

.jilu-tou {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.jilu-jiaose-xinxi {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.jilu-shijian {
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
  flex-shrink: 0;
}

.jilu-jiaose-ming {
  font-size: var(--ziti-zhong);
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.jilu-junshi-xinxi {
  display: flex;
  align-items: center;
  gap: var(--jiange-10);
  margin-top: var(--jiange-4);
}

.jilu-junshi-wei {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--ziti-da);
  font-weight: 700;
  color: var(--junshi-touxiang-wenben);
  background: var(--junshi-touxiang-jianbian);
}

.jilu-junshi-ming {
  font-size: var(--ziti-zhong);
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.quyu-biaoti {
  font-size: var(--ziti-zhong);
  font-weight: 700;
  color: var(--junshi-zhuse);
  margin: 0 0 var(--jiange-xiao);
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
}

.jianyi-quyu {
  padding: var(--jiange-zhong);
  background: var(--junshi-anniu-beijing);
  border-radius: 12px;
  border: 1px solid var(--junshi-biankuang);
}

.liaotian-jilu {
  padding: var(--jiange-zhong);
  background: var(--beijing-kaopian);
  border-radius: 12px;
  border: 1px solid var(--biankuang-yanse);
}

.jilu-liebiao {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.jilu-hang {
  display: flex;
  align-items: baseline;
  gap: var(--jiange-xiao);
  font-size: var(--ziti-xiao);
  line-height: 1.6;
}

.jilu-hang.jilu-chehui {
  opacity: 0.6;
}

.jilu-jiaose {
  font-weight: 600;
  color: var(--wenben-ciuse);
  flex-shrink: 0;
  min-width: 24px;
}

.jilu-neirong-qu {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-2);
}

.jilu-neirong {
  color: var(--wenben-zhuse);
  word-break: break-word;
}

.chehui-shijian {
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
}
</style>
