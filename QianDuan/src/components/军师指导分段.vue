<template>
  <div v-if="youFenDuan && fenDuan" class="junshi-fenduan">
    <section class="junshi-duan junshi-duan-zhidian" data-duan="xiaYiBuZenMeHui">
      <h4 class="duan-biaoti">{{ huoQuFanYi('junShi', 'xiaYiBuZenMeHui') }}</h4>
      <p class="duan-neirong zhidian-neirong">{{ zhiDianHua }}</p>
      <div class="duan-caozuo">
        <button
          class="fuzhi-anniu"
          type="button"
          @click="fuZhiZheJuHua(zhiDianHua)"
        >
          {{ huoQuFanYi('junShi', 'fuZhiZheJuHua') }}
        </button>
        <span v-if="fuZhiTiShi" class="fuzhi-tishi" role="status">{{ fuZhiTiShi }}</span>
      </div>
    </section>
    <section
      v-for="duan in ciYaoDuan"
      :key="duan.ziDuan"
      class="junshi-duan junshi-duan-canyao"
      :data-duan="duan.ziDuan"
    >
      <h4 class="duan-biaoti">{{ huoQuFanYi('junShi', duan.fanYiJian) }}</h4>
      <p class="duan-neirong">{{ duan.neiRong }}</p>
    </section>
  </div>
  <p v-else class="jieguo-neirong">{{ zhengDuan }}</p>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { huoQuFanYi } from '@/config/翻译表'
import type { FanYiZiJian } from '@/config/翻译表'
import type { JunShiZhiDaoFenDuan } from '@/types/类型定义'

const props = defineProps<{
  fenDuan: JunShiZhiDaoFenDuan | null
  zhengDuan: string
}>()

const FuZhiTiShiHaoMiao = 2000

type JunShiCiYaoJian = FanYiZiJian<'junShi'>

const CiYaoDuan: Array<{ ziDuan: keyof JunShiZhiDaoFenDuan; fanYiJian: JunShiCiYaoJian }> = [
  { ziDuan: 'dangQianJuMian', fanYiJian: 'dangQianJuMian' },
  { ziDuan: 'weiShenMeZheMeLiao', fanYiJian: 'weiShenMeZheMeLiao' },
  { ziDuan: 'kanDaoDeJiXiang', fanYiJian: 'kanDaoDeJiXiang' },
  { ziDuan: 'guLi', fanYiJian: 'guLi' },
]

const zhiDianHua = computed(
  () =>
    (props.fenDuan?.xiaYiBuZenMeHui || '')
      .split('\n')
      .map((hang) => hang.trim())
      .find((hang) => hang.length > 0) ?? '',
)

const ciYaoDuan = computed(() =>
  CiYaoDuan.map((duan) => ({
    ziDuan: duan.ziDuan,
    fanYiJian: duan.fanYiJian,
    neiRong: (props.fenDuan?.[duan.ziDuan] || '').trim(),
  })).filter((duan) => duan.neiRong.length > 0),
)

const youFenDuan = computed(
  () => !!props.fenDuan && (zhiDianHua.value.length > 0 || ciYaoDuan.value.length > 0),
)

const fuZhiTiShi = ref('')
let fuZhiJiShiQi: ReturnType<typeof setTimeout> | null = null

function xianShiTiShi(tiShi: string) {
  fuZhiTiShi.value = tiShi
  if (fuZhiJiShiQi) clearTimeout(fuZhiJiShiQi)
  fuZhiJiShiQi = setTimeout(() => {
    fuZhiTiShi.value = ''
  }, FuZhiTiShiHaoMiao)
}

async function keFuZhi(wenBen: string): Promise<boolean> {
  try {
    const daoHang = globalThis.navigator as Navigator & {
      clipboard?: { writeText: (wenBen: string) => Promise<void> }
    }
    if (daoHang?.clipboard?.writeText) {
      await daoHang.clipboard.writeText(wenBen)
      return true
    }
    if (typeof document !== 'undefined') {
      const wenBenYu = document.createElement('textarea')
      wenBenYu.value = wenBen
      wenBenYu.style.position = 'fixed'
      wenBenYu.style.opacity = '0'
      document.body.appendChild(wenBenYu)
      wenBenYu.select()
      const jieGuo =
        typeof document.execCommand === 'function' ? document.execCommand('copy') : false
      document.body.removeChild(wenBenYu)
      return !!jieGuo
    }
    return false
  } catch {
    return false
  }
}

async function fuZhiZheJuHua(huaShu: string) {
  const zhi = (huaShu || '').trim()
  if (!zhi) return
  const chengGong = await keFuZhi(zhi)
  xianShiTiShi(
    chengGong ? huoQuFanYi('junShi', 'yiFuZhi') : huoQuFanYi('junShi', 'fuZhiShiBai'),
  )
}

onUnmounted(() => {
  if (fuZhiJiShiQi) clearTimeout(fuZhiJiShiQi)
})
</script>

<style scoped>
.junshi-fenduan {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
}

.junshi-duan {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
}

.junshi-duan-zhidian {
  padding: var(--jiange-12);
  background: var(--beijing-kaopian);
  border: 1px solid var(--junshi-zhuse);
  border-radius: 12px;
}

.duan-biaoti {
  font-size: var(--ziti-xiao);
  font-weight: 700;
  color: var(--junshi-zhuse);
  margin: 0;
}

.duan-neirong {
  font-size: var(--ziti-xiao-jia);
  color: var(--wenben-ciuse);
  line-height: 1.6;
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.zhidian-neirong {
  font-size: var(--ziti-da-biao-shu);
  font-weight: 600;
  color: var(--wenben-zhuse);
  line-height: 1.6;
}

.duan-caozuo {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  margin-top: var(--jiange-4);
}

.fuzhi-anniu {
  padding: var(--jiange-6) var(--jiange-12);
  background: var(--junshi-zhuse);
  color: #ffffff;
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: var(--ziti-xiao);
  font-weight: 600;
  transition: all var(--dongxiao-biaozhun) ease;
}

.fuzhi-anniu:hover {
  opacity: 0.9;
}

.fuzhi-tishi {
  font-size: var(--ziti-xiao);
  color: var(--junshi-jinggao-wenben);
}

.jieguo-neirong {
  font-size: var(--ziti-zhong);
  color: var(--wenben-zhuse);
  line-height: 1.6;
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
