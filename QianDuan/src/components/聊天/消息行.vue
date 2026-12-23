<template>
  <div class="xiaoxi-xiangmu" :class="[shiBenRen ? 'yonghu-xiaoxi' : 'jiaose-xiaoxi', leiMing]" @mousedown="chuLiHangAnXia">
    <div v-if="xianShiTouXiang" class="xiaoxi-wei">
      <button
        v-if="keDianJiTouXiang"
        type="button"
        class="xiaoxi-touxiang-anniu"
        :aria-label="chaKanZiLiaoWenAn"
        @click.stop="emit('dianJiTouXiang')"
      >
        <TouXiang :tou-xiang="touXiang" :mo-ren-zi="moRenZi" :shen-fen="shenFen" />
      </button>
      <TouXiang v-else :tou-xiang="touXiang" :mo-ren-zi="moRenZi" :shen-fen="shenFen" />
      <slot name="tou-xiang-jiao" />
    </div>
    <div v-if="cheHuiWenBen" class="chehui-tishi">
      <span class="chehui-tishi-wen">{{ cheHuiWenBen }}</span>
      <button
        v-if="cheHuiWenBen && keChongBian"
        type="button"
        class="chehui-chongbian-lianjie"
        :aria-label="chongBianWenBen"
        @click.stop="emit('chongXinBianJi')"
      >
        {{ chongBianWenBen }}
      </button>
    </div>
    <div v-else-if="xianShiFaSongZhe" class="xiaoxi-neirong-zhu">
      <p class="xiaoxi-fasongzhe-ming">
        <span v-if="faSongZheMing" class="xiaoxi-fasongzhe-ming-zi">{{ faSongZheMing }}</span>
        <span
          v-for="biaoji in faSongZheBiaoJi"
          :key="biaoji"
          class="xiaoxi-jiaose-biaoji"
        >{{ biaoji }}</span>
      </p>
      <div
        v-if="!wuWaiKe"
        class="qipao-waike"
        :class="[waiKeLeiMing, { 'qipao-fasong-zhong': faSongZhong }]"
      >
        <slot />
        <div v-if="faSongZhong || faSongShiBai" class="fasong-zhuangtai" :aria-label="faSongTiShi">
          <span v-if="faSongZhong" class="fasong-zhuangtai-zhuanquan" />
          <button
            v-else
            type="button"
            class="fasong-shibai-jiaobiao"
            :title="faSongTiShi"
            :aria-label="faSongTiShi"
            @click.stop="emit('chongXinFaSong')"
          >
            !
          </button>
        </div>
      </div>
      <template v-else>
        <slot />
        <div v-if="faSongZhong || faSongShiBai" class="fasong-zhuangtai" :aria-label="faSongTiShi">
          <span v-if="faSongZhong" class="fasong-zhuangtai-zhuanquan" />
          <button
            v-else
            type="button"
            class="fasong-shibai-jiaobiao"
            :title="faSongTiShi"
            :aria-label="faSongTiShi"
            @click.stop="emit('chongXinFaSong')"
          >
            !
          </button>
        </div>
      </template>
    </div>
    <template v-else>
      <div
        v-if="!wuWaiKe"
        class="qipao-waike"
        :class="[waiKeLeiMing, { 'qipao-fasong-zhong': faSongZhong }]"
      >
        <slot />
        <div v-if="faSongZhong || faSongShiBai" class="fasong-zhuangtai" :aria-label="faSongTiShi">
          <span v-if="faSongZhong" class="fasong-zhuangtai-zhuanquan" />
          <button
            v-else
            type="button"
            class="fasong-shibai-jiaobiao"
            :title="faSongTiShi"
            :aria-label="faSongTiShi"
            @click.stop="emit('chongXinFaSong')"
          >
            !
          </button>
        </div>
      </div>
      <template v-else>
        <slot />
        <div v-if="faSongZhong || faSongShiBai" class="fasong-zhuangtai" :aria-label="faSongTiShi">
          <span v-if="faSongZhong" class="fasong-zhuangtai-zhuanquan" />
          <button
            v-else
            type="button"
            class="fasong-shibai-jiaobiao"
            :title="faSongTiShi"
            :aria-label="faSongTiShi"
            @click.stop="emit('chongXinFaSong')"
          >
            !
          </button>
        </div>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TouXiang from '@/components/头像.vue'
import { huoQuFanYi } from '@/config/翻译表'

type LeiMing = string | Record<string, boolean> | Array<string | Record<string, boolean>> | undefined

const props = withDefaults(
  defineProps<{
    shiBenRen?: boolean
    leiMing?: LeiMing
    waiKeLeiMing?: LeiMing
    wuWaiKe?: boolean
    xianShiTouXiang?: boolean
    touXiang?: string | null
    moRenZi?: string
    shenFen?: 'jiaose' | 'yonghu' | 'duiju'
    faSongZhong?: boolean
    faSongShiBai?: boolean
    faSongTiShi?: string | null
    cheHuiWenBen?: string
    keChongBian?: boolean
    keDianJiTouXiang?: boolean
    faSongZheMing?: string
    faSongZheBiaoJi?: string[]
  }>(),
  {
    shiBenRen: false,
    leiMing: undefined,
    waiKeLeiMing: undefined,
    wuWaiKe: false,
    xianShiTouXiang: true,
    touXiang: null,
    moRenZi: undefined,
    shenFen: undefined,
    faSongZhong: false,
    faSongShiBai: false,
    faSongTiShi: null,
    cheHuiWenBen: '',
    keChongBian: false,
    keDianJiTouXiang: false,
    faSongZheMing: '',
    faSongZheBiaoJi: () => [],
  },
)

const xianShiFaSongZhe = computed(
  () => props.faSongZheMing.trim() !== '' || props.faSongZheBiaoJi.length > 0,
)

const chongBianWenBen = huoQuFanYi('liaoTian', 'chongXinBianJi')
const chaKanZiLiaoWenAn = huoQuFanYi('ziLiao', 'chaKanZiLiao')

const KE_XUAN_WEN_BEN_QU = '.qipao-waike'
const KE_BIAN_JI_KONG_JIAN = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'

function chuLiHangAnXia(shiJian: MouseEvent): void {
  if (shiJian.button !== 0) return
  const xuanQu = typeof window === 'undefined' ? null : window.getSelection()
  if (!xuanQu || xuanQu.rangeCount === 0 || xuanQu.isCollapsed) return
  const muBiao = shiJian.target
  if (!(muBiao instanceof Element)) return
  if (muBiao.closest(KE_XUAN_WEN_BEN_QU)) return
  if (muBiao.closest(KE_BIAN_JI_KONG_JIAN)) return
  xuanQu.removeAllRanges()
}

const emit = defineEmits<{
  (e: 'chongXinFaSong'): void
  (e: 'chongXinBianJi'): void
  (e: 'dianJiTouXiang'): void
}>()
</script>

<style scoped>
.xiaoxi-xiangmu {
  display: flex;
  align-items: flex-start;
  position: relative;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  margin-bottom: var(--jiange-zhong);
  -webkit-touch-callout: none;
  user-select: none;
  -webkit-user-select: none;
}

.xiaoxi-xiangmu .qipao-waike {
  user-select: text;
  -webkit-user-select: text;
}

.xiaoxi-xiangmu.yonghu-xiaoxi {
  flex-direction: row-reverse;
  align-self: flex-end;
}

.xiaoxi-xiangmu.jiaose-xiaoxi {
  flex-direction: row;
  align-self: flex-start;
}

.xiaoxi-xiangmu.xitong-xiaoxi,
.xiaoxi-xiangmu.chehui-xiaoxi {
  align-self: center;
  justify-content: center;
  width: 100%;
}

.xiaoxi-wei {
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--touxiang-beijing-moren);
  flex-shrink: 0;
  font-size: 18px;
  color: var(--wenben-zhuse);
}

.yonghu-xiaoxi .xiaoxi-wei {
  margin-left: var(--jiange-10);
}

.xiaoxi-touxiang-anniu {
  width: 100%;
  height: 100%;
  padding: 0;
  margin: 0;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.xiaoxi-touxiang-anniu:focus-visible {
  outline: 2px solid var(--zhuse);
  outline-offset: -2px;
}

.jiaose-xiaoxi .xiaoxi-wei {
  margin-right: var(--jiange-10);
}

.xiaoxi-neirong-zhu {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  max-width: var(--xiaoxi-qipao-zuidakuan);
}

.yonghu-xiaoxi .xiaoxi-neirong-zhu {
  align-items: flex-end;
}

.xiaoxi-neirong-zhu .qipao-waike {
  max-width: 100%;
}

.xiaoxi-fasongzhe-ming {
  display: flex;
  align-items: baseline;
  gap: var(--jiange-4);
  max-width: 100%;
  margin: 0 0 var(--jiange-4) var(--jiange-2);
  font-size: var(--ziti-xiao);
  line-height: 1.3;
  color: var(--wenben-tishi);
}

.xiaoxi-fasongzhe-ming-zi {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.xiaoxi-jiaose-biaoji {
  flex: none;
  padding: 0 var(--jiange-4);
  border-radius: 4px;
  background: color-mix(in srgb, var(--zhuse) 14%, transparent);
  color: var(--zhuse);
  font-size: 10px;
  line-height: 1.5;
}

/* 气泡宽度预算唯一来源：令牌 = min(行宽 - 头像 - 间距, 680px)，缩放到任何视口都只改这一处 */
.qipao-waike {
  position: relative;
  min-width: 0;
  max-width: var(--xiaoxi-qipao-zuidakuan);
}

.qipao-waike.tupian-waike {
  max-width: var(--xiaoxi-qipao-zuidakuan-tupian);
}

.qipao-waike.wenjian-waike {
  max-width: var(--xiaoxi-qipao-zuidakuan-wenjian);
}

.qipao-waike.yuyin-waike {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.yonghu-xiaoxi .qipao-waike.yuyin-waike {
  align-items: flex-end;
}

.qipao-waike.biaoqingbao-waike {
  background: transparent;
}

.qipao-waike.chun-tu-waike {
  max-width: var(--xiaoxi-qipao-zuidakuan-tupian);
  background: transparent;
}

.qipao-waike.qipao-fasong-zhong {
  filter: brightness(var(--xiaoxi-fasong-zhong-liang-du));
}

.chehui-tishi {
  font-size: var(--ziti-xiao);
  color: var(--xiaoxi-chehui-tishi-wenben);
  text-align: center;
  padding: var(--jiange-4) 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-2);
  width: 100%;
}

.chehui-tishi-wen {
  flex-shrink: 0;
}

.chehui-chongbian-lianjie {
  position: relative;
  flex-shrink: 0;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--xiaoxi-chehui-lianjie-wenben);
  font-family: inherit;
  font-size: var(--ziti-xiao);
  line-height: inherit;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.chehui-chongbian-lianjie::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  min-width: var(--wai-guan-re-ku);
  width: calc(100% + var(--jiange-zhong));
  height: var(--wai-guan-re-ku);
  transform: translate(-50%, -50%);
}

.chehui-chongbian-lianjie:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.fasong-zhuangtai {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  transform: translateY(-50%);
  padding: 0 var(--jiange-4);
  pointer-events: none;
  z-index: 1;
}

.yonghu-xiaoxi .fasong-zhuangtai {
  right: calc(100% + var(--jiange-4));
}

.jiaose-xiaoxi .fasong-zhuangtai {
  left: calc(100% + var(--jiange-4));
}

.fasong-zhuangtai > button {
  pointer-events: auto;
}

.fasong-shibai-jiaobiao {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-sizing: border-box;
  width: var(--jiaobiao-chicun);
  height: var(--jiaobiao-chicun);
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--cuowu-yanse);
  color: var(--fasong-anniu-wenben);
  font-family: inherit;
  font-size: var(--jiaobiao-zihao);
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
}

@media (max-width: 767px) {
  .fasong-shibai-jiaobiao::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 44px;
    height: 44px;
    transform: translate(-50%, -50%);
  }
}

.fasong-zhuangtai-zhuanquan {
  display: inline-block;
  flex-shrink: 0;
  box-sizing: border-box;
  width: var(--jiaobiao-chicun);
  height: var(--jiaobiao-chicun);
  border: var(--jiaobiao-biankuang) solid var(--wenben-tishi);
  border-top-color: transparent;
  border-radius: 50%;
  animation: xiaoxiHangFasongXuanzhuan 1s linear infinite;
  opacity: 0.9;
}

@keyframes xiaoxiHangFasongXuanzhuan {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fasong-zhuangtai-zhuanquan {
    animation: none;
    border-top-color: var(--wenben-tishi);
  }
}
</style>
