<template>
  <div ref="页根" class="qun-liao-ye" data-testid="qun-liao-ye">
    <header class="qun-ding-bu">
      <button
        class="qun-fan-hui"
        type="button"
        data-testid="qun-fan-hui"
        :aria-label="huoQuFanYi('qunLiao', 'fanHui')"
        @click="fanHuiQunLieBiao"
      >
        ←
      </button>
      <span class="qun-ding-bu-touxiang">
        <img
          v-if="qunXiangQing?.tou_xiang"
          class="qun-touxiang-tu"
          :src="qunXiangQing.tou_xiang"
          :alt="huoQuFanYi('qunLiao', 'qunTouXiangJiuGongGe')"
        />
        <span v-else class="qun-touxiang-jiugong">
          <span
            v-for="(si, suoYin) in qunTouXiangQianSi"
            :key="suoYin"
            class="qun-touxiang-ge"
          >
            <img v-if="si" class="qun-touxiang-ge-tu" :src="si" alt="" />
            <span v-else class="qun-touxiang-ge-kong" aria-hidden="true"></span>
          </span>
        </span>
      </span>
      <div class="qun-ding-bu-wen-zi">
        <h1 class="qun-ding-bu-ming" data-testid="qun-ming-cheng">{{ qunMingCheng }}</h1>
        <p class="qun-ding-bu-fu">{{ chengYuanShuWenZi }}</p>
      </div>
      <button
        class="qun-zi-liao-an"
        type="button"
        data-testid="qun-zi-liao-ru-kou"
        @click="jinRuQunZiLiao"
      >
        {{ huoQuFanYi('qunLiao', 'qunZiLiao') }}
      </button>
    </header>

    <div v-if="zhiDingGongGao" class="qun-gonggao-tiao">
      <button
        class="qun-gonggao-dakai"
        type="button"
        data-testid="qun-gonggao-tiao"
        @click="gongGaoDuiHuaKai = true"
      >
        <span class="qun-gonggao-biaoji">{{ huoQuFanYi('qunLiao', 'qunGongGao') }}</span>
        <span class="qun-gonggao-zhaiyao">{{ zhiDingGongGao.nei_rong }}</span>
      </button>
      <button
        v-if="zhiDingGongGao.xu_yao_que_ren && !zhiDingGongGao.wo_yi_que_ren"
        class="qun-gonggao-wei-que"
        type="button"
        data-testid="qun-gonggao-que-ren"
        @click="queRenGongGao(zhiDingGongGao)"
      >
        {{ huoQuFanYi('qunLiao', 'qunGongGaoQueRen') }}
      </button>
      <span v-else-if="zhiDingGongGao.xu_yao_que_ren" class="qun-gonggao-yi-que">
        {{ huoQuFanYi('qunLiao', 'qunGongGaoYiQueRen') }}
      </span>
    </div>

    <KongTai
      v-if="jiaZaiCuoWu"
      :biao-ti="huoQuFanYi('qunLiao', 'qunBuShiChengYuan')"
      :chong-shi-wen-zi="huoQuFanYi('qunLiao', 'qunFanHuiQunLieBiao')"
      @chong-shi="fanHuiQunLieBiao"
    />
    <template v-else>
      <LiaoTianMianBan
        ref="mianBanJiaGou"
        yuan-su="main"
        class="qun-xiaoxi-quyu"
        role="log"
        aria-live="polite"
        :shi-gun-dong="true"
        :aria-label="huoQuFanYi('qunLiao', 'qunLiaoYeBiaoTi')"
        @scroll.passive="chuLiGunDong"
      >
        <button
          v-if="群聊仓库.haiYouGengDuo"
          class="qun-gengzao-an"
          type="button"
          data-testid="qun-gengzao"
          @click="jiaZaiGengZao"
        >
          {{ huoQuFanYi('qunLiao', 'qunJiaZaiGengZao') }}
        </button>
        <template v-for="zu in xiaoXiFenZu" :key="'zu-' + zu.shiJianChuo">
          <ShiJianTiao :shi-jian="zu.shiJian" :shi-jian-chuo="zu.shiJianChuo" />
          <template v-for="xiaoXi in zu.xiaoXiLieBiao" :key="xiaoXi.id">
            <p
              v-if="xiaoXi.shi_xi_tong"
              class="qun-xitong-xiaoxi"
              :data-testid="`qun-xitong-${xiaoXi.id}`"
            >
              {{ xiaoXi.nei_rong }}
            </p>
            <div
              v-else
              :id="yinYongXiangId(xiaoXi)"
              class="qun-xiaoxi-hang"
              :class="{ 'qun-xiaoxi-hang--benren': shiBenRen(xiaoXi) }"
              :data-testid="`qun-xiaoxi-${xiaoXi.id}`"
            >
              <button
                v-if="!xiaoXi.yi_che_hui"
                class="qun-touxiang-an"
                type="button"
                :aria-label="xianShiMing(xiaoXi)"
                @click="dianJiTouXiang(xiaoXi)"
              >
                <TouXiang
                  :tou-xiang="xiaoXi.fa_song_zhe_tou_xiang"
                  :mo-ren-zi="(xianShiMing(xiaoXi) || '?').slice(0, 1)"
                />
              </button>
              <div class="qun-xiaoxi-zhuti">
                <p v-if="!shiBenRen(xiaoXi)" class="qun-fasongzhe-ming">
                  <span class="qun-fasongzhe-ming-zi">{{ xianShiMing(xiaoXi) }}</span>
                  <span v-if="jiaoSeWenZi(xiaoXi.fa_song_zhe_jiao_se)" class="qun-jiaose-biaoji">
                    {{ jiaoSeWenZi(xiaoXi.fa_song_zhe_jiao_se) }}
                  </span>
                </p>
                <div v-if="xiaoXi.yi_che_hui" class="qun-chehui-tishi">
                  <span>{{ cheHuiWenZi(xiaoXi) }}</span>
                  <button
                    v-if="chongBianKeYong(xiaoXi)"
                    class="qun-chongbian-an"
                    type="button"
                    :data-testid="`qun-chongbian-${xiaoXi.id}`"
                    @click="chongXinBianJi(xiaoXi)"
                  >
                    {{ huoQuFanYi('qunLiao', 'qunChongXinBianJi') }}
                  </button>
                </div>
                <template v-else>
                  <button
                    v-if="xiaoXi.lei_xing === 'yuYin'"
                    class="qun-yuyin-qipao"
                    type="button"
                    :class="{ 'qun-yuyin-qipao--bo': boFangId === xiaoXi.id }"
                    @click="boFangYuYin(xiaoXi)"
                  >
                    <span>{{ huoQuFanYi('qunLiao', 'qunYuYinXiaoXi') }}</span>
                    <span>{{ yuYinMiao(xiaoXi) }}</span>
                  </button>
                  <TuPianQiPao
                    v-else-if="shiTuPian(xiaoXi)"
                    :url="xiaoXi.mei_ti_url || ''"
                    :lei-bie="xiaoXi.mei_ti_lei_bie"
                    :kuan="xiaoXi.mei_ti_kuan"
                    :gao="xiaoXi.mei_ti_gao"
                    @dian-ji="daKaiTuPianYuLan"
                  />
                  <WenJianQiPao
                    v-else-if="shiWenJian(xiaoXi)"
                    :shi-ben-ren="shiBenRen(xiaoXi)"
                    :ming-cheng="xiaoXi.mei_ti_yuan_shi_wen_jian_ming || huoQuFanYi('qunLiao', 'qunWenJianXiaoXi')"
                    :da-xiao="wenJianDaXiao(xiaoXi)"
                    :xia-zai-di-zhi="xiaoXi.mei_ti_url"
                    :xia-zai-ming="xiaoXi.mei_ti_yuan_shi_wen_jian_ming"
                  />
                  <QiPaoRongQi v-else :shi-ben-ren="shiBenRen(xiaoXi)">
                    <span v-if="tiJiQianZhui(xiaoXi)" class="qun-tiji-qianzhui">{{ tiJiQianZhui(xiaoXi) }}</span>
                    <WenBenNeiLian :nei-rong="xiaoXi.nei_rong" />
                  </QiPaoRongQi>
                  <YinYongQiPaoKuai
                    v-if="xiaoXi.bei_yong_xiao_xi_id"
                    :bei-yong-xiao-xi-id="xiaoXi.bei_yong_xiao_xi_id"
                    :lie-biao="xiaoXiLieBiao"
                    :gun-dong-rong-qi="xiaoXiGunDongRongQi"
                    :fa-song-zhe-ming="yinYongFaSongZheMing"
                  />
                  <div class="qun-caozuo-hang">
                    <button
                      class="qun-caozuo-an"
                      type="button"
                      :data-testid="`qun-yinyong-${xiaoXi.id}`"
                      @click="yinYong(xiaoXi)"
                    >
                      {{ huoQuFanYi('qunLiao', 'qunYinYong') }}
                    </button>
                    <button
                      v-if="keCheHui(xiaoXi)"
                      class="qun-caozuo-an"
                      type="button"
                      :data-testid="`qun-chehui-${xiaoXi.id}`"
                      @click="cheHui(xiaoXi)"
                    >
                      {{ huoQuFanYi('qunLiao', 'qunCheHui') }}
                    </button>
                  </div>
                </template>
              </div>
            </div>
          </template>
        </template>
      </LiaoTianMianBan>

      <p v-if="zhengZaiShuRuWenZi" class="qun-zhengzai-shuru" role="status">
        {{ zhengZaiShuRuWenZi }}
      </p>
      <button
        v-if="xinXiaoXiShu > 0"
        class="qun-xin-xiaoxi-fubiao"
        type="button"
        data-testid="qun-xin-xiaoxi"
        @click="gunDongDaoDi"
      >
        {{ huoQuFanYi('qunLiao', 'qunXinXiaoXi').replace('{shu}', String(xinXiaoXiShu)) }}
      </button>

      <footer class="qun-shuru-qu">
        <YinYongTiao
          v-if="yinYongXiaoXi"
          :zhai-yao="huoQuYinYongZhaiYao(yinYongXiaoXi)"
          :fa-song-zhe-ming="xianShiMing(yinYongXiaoXi)"
          @guan-bi="quXiaoYinYong"
        />
        <div v-if="tiJiXuanZhong.length || tiJiQuanTiXuanZhong" class="qun-tiji-tiao">
          <span v-for="id in tiJiXuanZhong" :key="id" class="qun-tiji-xiang">
            {{ mingChengById(id) }}
            <button class="qun-tiji-shan" type="button" @click="yiChuTiJi(id)">×</button>
          </span>
          <span v-if="tiJiQuanTiXuanZhong" class="qun-tiji-xiang">
            {{ huoQuFanYi('qunLiao', 'qunTiJiQuanTi') }}
            <button class="qun-tiji-shan" type="button" @click="tiJiQuanTiXuanZhong = false">×</button>
          </span>
        </div>
        <div
          v-if="tiJiMianBanKai"
          class="qun-tiji-mianban"
          role="listbox"
          :aria-label="huoQuFanYi('qunLiao', 'qunTiJiXuanZe')"
        >
          <button
            v-if="shiGuanLiYuan"
            class="qun-tiji-xiangmu"
            type="button"
            data-testid="qun-tiji-quanti"
            @click="xuanTiJiQuanTi"
          >
            {{ huoQuFanYi('qunLiao', 'qunTiJiQuanTi') }}
          </button>
          <button
            v-for="cy in keTiJiChengYuan"
            :key="cy.id"
            class="qun-tiji-xiangmu"
            type="button"
            :data-testid="`qun-tiji-${cy.id}`"
            @click="xuanTiJi(cy)"
          >
            {{ xianShiChengYuanMing(cy) }}
          </button>
        </div>
        <div class="qun-shuru-hang">
          <button
            class="qun-gongju-an"
            type="button"
            data-testid="qun-tiji-an"
            :aria-label="huoQuFanYi('qunLiao', 'qunTiJi')"
            @click="tiJiMianBanKai = !tiJiMianBanKai"
          >
            @
          </button>
          <button
            class="qun-gongju-an"
            type="button"
            data-testid="qun-yuyin-an"
            :aria-label="huoQuFanYi('liaoTian', 'yuYin')"
            :aria-pressed="luYinMoShi"
            @click="dianJiLuYinQiehuan"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          </button>
          <button
            class="qun-gongju-an"
            type="button"
            data-testid="qun-biaoqing-an"
            :aria-label="huoQuFanYi('duoMeiTi', 'biaoQingMianBan')"
            :aria-pressed="biaoQingMianBanZhanKai"
            @click="qieHuanBiaoQingMianBan"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M8 14s1.5 2 4 2 4-2 4-2" />
              <line x1="9" y1="9" x2="9.01" y2="9" />
              <line x1="15" y1="9" x2="15.01" y2="9" />
            </svg>
          </button>
          <button
            class="qun-gongju-an"
            type="button"
            data-testid="qun-tupian-an"
            :aria-label="huoQuFanYi('qunLiao', 'qunShangChuanTuPian')"
            @click="dianJiShangChuanTuPian"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="8.5" cy="10" r="1.5" />
              <path d="M21 16l-5-5-6 6" />
            </svg>
          </button>
          <button
            class="qun-gongju-an"
            type="button"
            data-testid="qun-wenjian-an"
            :aria-label="huoQuFanYi('qunLiao', 'qunShangChuanWenJian')"
            @click="dianJiShangChuanWenJian"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
            </svg>
          </button>
          <textarea
            v-if="!luYinMoShi"
            ref="shuRuKuang"
            v-model="shuRuNeiRong"
            class="qun-shuru-kuang"
            rows="1"
            :placeholder="huoQuFanYi('qunLiao', 'qunXiaoXiShuRuZhanWei')"
            :aria-label="huoQuFanYi('qunLiao', 'qunXiaoXiShuRuZhanWei')"
            data-testid="qun-shuru-kuang"
            @keydown.enter.exact.prevent="faSong"
            @input="chuLiShuRu"
          />
          <button
            v-else
            class="qun-yuyin-anzhu"
            type="button"
            data-testid="qun-yuyin-anzhu"
            :aria-pressed="luYinMoShi"
            @pointerdown="chuLiYuYinAnXia"
            @pointerup="songKaiLuYin()"
            @pointercancel="quXiaoLuYin()"
          >
            {{ huoQuFanYi('duoMeiTi', 'anZhuShuoHua') }}
          </button>
          <button
            class="qun-fasong-an"
            type="button"
            data-testid="qun-fasong-an"
            :disabled="faSongZhong || !keFaSong"
            @click="faSong"
          >
            {{ faSongZhong ? huoQuFanYi('qunLiao', 'faSongZhong') : huoQuFanYi('qunLiao', 'faSong') }}
          </button>
        </div>
        <BiaoQingMianBan
          :zhan-kai="biaoQingMianBanZhanKai"
          :rong-qi="biaoQingMianBanRongQi"
          :que-ren-shou-quan="queRenTuPianShouQuan"
          @guan-bi="biaoQingMianBanZhanKai = false"
          @fa-song-biao-qing-bao="faSongBiaoQingBao"
          @she-zhi-cuo-wu="tiShiWenZi = $event"
        />
        <p v-if="tiShiWenZi" class="qun-tishi" role="status">{{ tiShiWenZi }}</p>
        <input
          ref="tuPianShuRu"
          class="qun-yincang-shuru"
          type="file"
          accept="image/*"
          @change="chuLiTuPianXuanZe"
        />
        <input
          ref="wenJianShuRu"
          class="qun-yincang-shuru"
          type="file"
          @change="chuLiWenJianXuanZe"
        />
      </footer>
    </template>

    <FuCengDuiHuaKuang
      :xian-shi="gongGaoDuiHuaKai"
      :biao-ti="huoQuFanYi('qunLiao', 'qunGongGao')"
      kuan="da"
      @guan-bi="gongGaoDuiHuaKai = false"
    >
      <div class="qun-gonggao-lie">
        <p v-if="!gongGaoLieBiao.length" class="qun-gonggao-kong">
          {{ huoQuFanYi('qunLiao', 'qunGongGaoZanWu') }}
        </p>
        <article
          v-for="gongGao in gongGaoLieBiao"
          :key="gongGao.id"
          class="qun-gonggao-xiang"
          :data-testid="`qun-gonggao-${gongGao.id}`"
        >
          <div class="qun-gonggao-xiang-tou">
            <span class="qun-gonggao-xiang-ming">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoFaBuZhe').replace('{ming}', gongGao.fa_bu_zhe_ming) }}
            </span>
            <span v-if="gongGao.zhi_ding" class="qun-gonggao-biaoqian">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoZhiDingBiaoJi') }}
            </span>
            <span v-if="gongGao.xu_yao_que_ren" class="qun-gonggao-biaoqian">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoXuYaoQueRenBiaoJi') }}
            </span>
          </div>
          <p class="qun-gonggao-xiang-nei-rong">{{ gongGao.nei_rong }}</p>
          <div class="qun-gonggao-xiang-di">
            <span v-if="gongGao.xu_yao_que_ren" class="qun-gonggao-que-ren-shu">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoQueRenShu').replace('{shu}', String(gongGao.que_ren_shu)) }}
            </span>
            <button
              v-if="gongGao.xu_yao_que_ren && !gongGao.wo_yi_que_ren"
              class="qun-gonggao-que-ren-an"
              type="button"
              :data-testid="`qun-gonggao-que-ren-${gongGao.id}`"
              :disabled="queRenZhong"
              @click="queRenGongGao(gongGao)"
            >
              {{ huoQuFanYi('qunLiao', 'qunGongGaoQueRen') }}
            </button>
            <span v-else-if="gongGao.xu_yao_que_ren" class="qun-gonggao-yi-que">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoYiQueRen') }}
            </span>
          </div>
        </article>
      </div>
    </FuCengDuiHuaKuang>

    <TuPianYuLan
      :tu="yuLanTuPianLieBiao"
      :xia-biao="yuLanXiaBiao"
      @guan-bi="yuLanTuPianLieBiao = []"
      @geng-xin-xia-biao="yuLanXiaBiao = $event"
    />
    <YuYinLuYinTiao
      :lu-yin-mo-shi="luYinMoShi"
      :lu-yin-zhong="luYinZhong"
      :lu-yin-an-xia-zhong="luYinAnXiaZhong"
      :lu-yin-shang-hua-qu-xiao="luYinShangHuaQuXiao"
      :lu-yin-hua-dong-zhuan-wen-zi="luYinHuaDongZhuanWenZi"
      :lu-yin-bo-xing="luYinBoXing"
      :lu-yin-miao="luYinMiao"
      @kai-shi="kaiShiLuYin"
      @dian-ji="dianJiLuYin"
      @yi-dong="chuLiLuYinYiDong"
      @song-kai="songKaiLuYin"
      @qu-xiao="quXiaoLuYin"
      @zhuan-wen-zi="zhuanWenZiLuYin"
      @guan-bi="guanBiLuYinMoShi"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用群聊仓库 } from '@/stores/群聊'
import { use页面就绪 } from '@/composables/use页面就绪'
import { fenZuXiaoXiAnShiJian } from '@/utils/消息时间分组'
import { shangChuanQunMeiTi, queRenQunGongGao, huoQuQunChongBianYuanWen } from '@/api/群聊'
import type { QunChengYuan, QunGongGao, QunXiaoXi } from '@/api/群聊'
import type { BiaoQingXiang } from '@/api/表情'
import { use录音 } from '@/composables/use录音'
import { huoQuYinYongZhaiYao, type CaiDanXiaoXi } from '@/composables/use长按菜单'
import { YinYongDingWeiPeiZhi } from '@/config/消息配置'
import { 录音交互方式 } from '@/utils/录音交互'
import LiaoTianMianBan from '@/components/聊天/聊天面板.vue'
import ShiJianTiao from '@/components/聊天/时间条.vue'
import QiPaoRongQi from '@/components/聊天/气泡容器.vue'
import WenBenNeiLian from '@/components/聊天/文本内联.vue'
import TuPianQiPao from '@/components/聊天/图片气泡.vue'
import WenJianQiPao from '@/components/聊天/文件气泡.vue'
import TuPianYuLan from '@/components/聊天/图片预览.vue'
import YinYongTiao from '@/components/聊天/引用条.vue'
import YinYongQiPaoKuai from '@/components/聊天/引用气泡块.vue'
import YuYinLuYinTiao from '@/components/聊天/语音录音条.vue'
import BiaoQingMianBan from '@/components/聊天/表情面板.vue'
import FuCengDuiHuaKuang from '@/components/浮层对话框.vue'
import KongTai from '@/components/空态.vue'
import TouXiang from '@/components/头像.vue'

const route = useRoute()
const router = useRouter()
const 用户仓库 = 使用用户仓库()
const 群聊仓库 = 使用群聊仓库()
const qunId = String(route.params.qunId || '')
const woDeId = computed(() => 用户仓库.dangQianYongHu?.id || '')

const 页根 = ref<HTMLElement | null>(null)
const mianBanJiaGou = ref<{ $el?: HTMLElement } | null>(null)
const shuRuKuang = ref<HTMLTextAreaElement | null>(null)
const tuPianShuRu = ref<HTMLInputElement | null>(null)
const wenJianShuRu = ref<HTMLInputElement | null>(null)
const { 首屏就绪 } = use页面就绪(() => 页根.value)

const jiaZaiCuoWu = ref(false)
const shuRuNeiRong = ref('')
const faSongZhong = ref(false)
const tiShiWenZi = ref('')
const tiJiMianBanKai = ref(false)
const tiJiYongHuIds = ref<string[]>([])
const tiJiJiaoSeIds = ref<string[]>([])
const tiJiQuanTiXuanZhong = ref(false)
const gongGaoDuiHuaKai = ref(false)
const biaoQingMianBanZhanKai = ref(false)
const yinYongXiaoXi = ref<QunXiaoXi | null>(null)
const yiZiDongZhanShiGongGao = new Set<string>()
const queRenZhong = ref(false)
const boFangId = ref('')
const yuLanTuPianLieBiao = ref<string[]>([])
const yuLanXiaBiao = ref(0)
const xinXiaoXiShu = ref(0)
const zaiDiBu = ref(true)
let lunXunDingShi: ReturnType<typeof setInterval> | null = null
let yinPin: HTMLAudioElement | null = null

const qunXiangQing = computed(() => 群聊仓库.dangQianXunQing)
const chengYuanLieBiao = computed(() => 群聊仓库.dangQianChengYuan)
const xiaoXiLieBiao = computed(() => 群聊仓库.dangQianXiaoXi)
const xiaoXiFenZu = computed(() => fenZuXiaoXiAnShiJian(xiaoXiLieBiao.value))
const shiGuanLiYuan = computed(() => qunXiangQing.value?.wo.shi_guan_li_yuan === true)
const shiQunZhu = computed(() => qunXiangQing.value?.wo.shi_qun_zhu === true)
const qunMingCheng = computed(() => qunXiangQing.value?.ming_cheng || huoQuFanYi('qunLiao', 'qunLiaoYeBiaoTi'))
const chengYuanShuWenZi = computed(() =>
  huoQuFanYi('qunLiao', 'qunChengYuanShu').replace('{shu}', String(qunXiangQing.value?.cheng_yuan_shu ?? 0)),
)
const qunTouXiangQianSi = computed(() => {
  const qianSi = chengYuanLieBiao.value
    .map((cy) => cy.tou_xiang)
    .filter((tu): tu is string => Boolean(tu))
    .slice(0, 4)
  return qianSi.length ? qianSi : ['', '', '', '']
})
const zhiDingGongGao = computed<QunGongGao | null>(
  () => qunXiangQing.value?.gong_gao_zhi_ding ?? qunXiangQing.value?.gong_gao_zui_xin ?? null,
)
const gongGaoLieBiao = computed<QunGongGao[]>(() => qunXiangQing.value?.gong_gao_lie_biao ?? [])
const keTiJiChengYuan = computed<QunChengYuan[]>(() =>
  chengYuanLieBiao.value.filter((cy) => {
    if (cy.cheng_yuan_lei_xing === '用户') return cy.yong_hu_id !== woDeId.value
    return true
  }),
)
const tiJiXuanZhong = computed(() => [...tiJiYongHuIds.value, ...tiJiJiaoSeIds.value])
const keFaSong = computed(
  () => shuRuNeiRong.value.trim().length > 0 || tiJiQuanTiXuanZhong.value,
)
const zhengZaiShuRuWenZi = computed(() => {
  const shuRuIds = Object.entries(群聊仓库.aiShuRuBiao)
    .filter(([, zhi]) => zhi === true)
    .map(([id]) => id)
  if (!shuRuIds.length) return ''
  if (shuRuIds.length > 1) return huoQuFanYi('qunLiao', 'qunDuoRenZhengZaiShuRu')
  const chengYuan = chengYuanLieBiao.value.find((cy) => cy.jiao_se_id === shuRuIds[0])
  const ming = chengYuan?.qun_ni_cheng || chengYuan?.ni_cheng || ''
  return huoQuFanYi('qunLiao', 'qunZhengZaiShuRu').replace('{ming}', ming)
})
const xiaoxiQuYuRef = computed<HTMLElement | null>(() => (mianBanJiaGou.value?.$el as HTMLElement | null) ?? null)
const biaoQingMianBanRongQi = {
  chaRuWenZi: (wenBen: string) => {
    shuRuNeiRong.value = `${shuRuNeiRong.value}${wenBen}`.slice(0, 500)
    void nextTick(() => shuRuKuang.value?.focus())
  },
  xiaoxiQuYuRef,
  dingZaiDiBu: zaiDiBu,
}

function shiBenRen(xiaoXi: QunXiaoXi): boolean {
  return xiaoXi.fa_song_zhe_lei_xing === 'yonghu' && xiaoXi.fa_song_zhe_id === woDeId.value
}

function xianShiMing(xiaoXi: QunXiaoXi): string {
  return xiaoXi.qun_ni_cheng || xiaoXi.fa_song_zhe_ming || huoQuFanYi('qunLiao', 'weiMingMing')
}

function xianShiChengYuanMing(cy: QunChengYuan): string {
  return cy.qun_ni_cheng || cy.ni_cheng || huoQuFanYi('qunLiao', 'weiMingMing')
}

function jiaoSeWenZi(jiaoSe: string): string {
  if (jiaoSe === '群主') return huoQuFanYi('qunLiao', 'qunQunZhuBiaoJi')
  if (jiaoSe === '管理员') return huoQuFanYi('qunLiao', 'qunGuanLiYuanBiaoJi')
  return ''
}

function cheHuiWenZi(xiaoXi: QunXiaoXi): string {
  if (xiaoXi.che_hui_zhe_lei_xing === 'guanliyuan') {
    return huoQuFanYi('qunLiao', 'qunGuanLiYuanCheHui').replace('{ming}', xiaoXi.fa_song_zhe_ming)
  }
  if (shiBenRen(xiaoXi)) return huoQuFanYi('qunLiao', 'qunYiCheHui')
  return huoQuFanYi('qunLiao', 'qunDuiFangCheHui').replace('{ming}', xiaoXi.fa_song_zhe_ming)
}

function keCheHui(xiaoXi: QunXiaoXi): boolean {
  if (xiaoXi.yi_che_hui || xiaoXi.shi_xi_tong) return false
  const cha = Date.now() - xiaoXi.shi_jian_chuo
  if (shiBenRen(xiaoXi)) {
    const xian = xiaoXi.lei_xing === 'wenJian' ? 3 * 60 * 60 * 1000 : 2 * 60 * 1000
    return cha <= xian
  }
  return shiGuanLiYuan.value && cha <= 24 * 60 * 60 * 1000
}

function chongBianKeYong(xiaoXi: QunXiaoXi): boolean {
  if (!xiaoXi.yi_che_hui || !shiBenRen(xiaoXi)) return false
  if (xiaoXi.lei_xing !== 'wenben' && xiaoXi.lei_xing !== 'tuPian') return false
  return Date.now() - xiaoXi.shi_jian_chuo <= 2 * 60 * 1000
}

function shiTuPian(xiaoXi: QunXiaoXi): boolean {
  return (xiaoXi.lei_xing === 'tuPian' || xiaoXi.lei_xing === 'biaoQingBao') && Boolean(xiaoXi.mei_ti_url)
}

function shiWenJian(xiaoXi: QunXiaoXi): boolean {
  return xiaoXi.lei_xing === 'wenJian' && Boolean(xiaoXi.mei_ti_url)
}

function yuYinMiao(xiaoXi: QunXiaoXi): string {
  const miao = Math.max(1, Math.round((xiaoXi.mei_ti_shi_chang_hao_miao ?? 0) / 1000))
  return huoQuFanYi('qunLiao', 'qunYuYinShiChang').replace('{shu}', String(miao))
}

function wenJianDaXiao(xiaoXi: QunXiaoXi): string {
  const ziJie = xiaoXi.mei_ti_da_xiao_zi_jie ?? 0
  if (ziJie < 1024) return `${ziJie}B`
  if (ziJie < 1024 * 1024) return `${(ziJie / 1024).toFixed(1)}KB`
  return `${(ziJie / 1024 / 1024).toFixed(1)}MB`
}

function mingChengById(id: string): string {
  const cy = chengYuanLieBiao.value.find((x) => x.yong_hu_id === id || x.jiao_se_id === id)
  return cy ? xianShiChengYuanMing(cy) : ''
}

function tiJiQianZhui(xiaoXi: QunXiaoXi): string {
  if (xiaoXi.ti_ji_quan_ti) return `@${huoQuFanYi('qunLiao', 'qunTiJiQuanTi')}`
  const mingLie = [...xiaoXi.ti_ji_yong_hu_ids, ...xiaoXi.ti_ji_jiao_se_ids]
    .map(mingChengById)
    .filter(Boolean)
  return mingLie.length ? mingLie.map((ming) => `@${ming}`).join(' ') : ''
}

function yinYongXiangId(xiaoXi: QunXiaoXi): string {
  return `${YinYongDingWeiPeiZhi.domQianZhui}${xiaoXi.id}`
}

function yinYongFaSongZheMing(muBiao: CaiDanXiaoXi): string {
  const xiang = xiaoXiLieBiao.value.find((x) => x.id === muBiao.id)
  return xiang ? xianShiMing(xiang) : ''
}

function yinYong(xiaoXi: QunXiaoXi): void {
  yinYongXiaoXi.value = xiaoXi
  void nextTick(() => shuRuKuang.value?.focus())
}

function quXiaoYinYong(): void {
  yinYongXiaoXi.value = null
}

async function queRenTuPianShouQuan(): Promise<boolean> {
  return true
}

async function faSongLuYinYuYin(
  erJinZhiDuiXiang: Blob,
  fuJia: { shiChangHaoMiao: number; wenJianMing: string },
): Promise<void> {
  faSongZhong.value = true
  tiShiWenZi.value = ''
  try {
    const shangChuan = await shangChuanQunMeiTi(qunId, erJinZhiDuiXiang, 'yuyin', {
      shiChangHaoMiao: fuJia.shiChangHaoMiao,
    })
    await 群聊仓库.faSongXiaoXi({
      neiRong: '',
      leiXing: 'yuYin',
      meiTiId: shangChuan.mediaId,
      beiYongXiaoXiId: yinYongXiaoXi.value?.id ?? null,
    })
    quXiaoYinYong()
    await nextTick()
    gunDongDaoDi()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunFaSongShiBai')
  } finally {
    faSongZhong.value = false
  }
}

const {
  luYinMoShi,
  luYinZhong,
  luYinAnXiaZhong,
  luYinMiao,
  luYinShangHuaQuXiao,
  luYinHuaDongZhuanWenZi,
  luYinBoXing,
  qieHuanLuYinMoShi,
  guanBiLuYinMoShi,
  zhunBeiLuYin,
  qingLiLuYinZiYuan,
  kaiShiLuYin,
  dianJiLuYin,
  songKaiLuYin,
  zhuanWenZiLuYin,
  quXiaoLuYin,
  chuLiLuYinYiDong,
} = use录音({
  sheZhiCuoWu: (xinXi) => {
    tiShiWenZi.value = xinXi
  },
  faSongYuYin: faSongLuYinYuYin,
  gunDongDaoDiBu: () => gunDongDaoDi(),
})

function dianJiLuYinQiehuan(): void {
  biaoQingMianBanZhanKai.value = false
  qieHuanLuYinMoShi()
}

function chuLiYuYinAnXia(shiJian: PointerEvent): void {
  if (录音交互方式(shiJian) === 'anZhu') {
    void kaiShiLuYin()
    return
  }
  zhunBeiLuYin(shiJian)
}

function qieHuanBiaoQingMianBan(): void {
  biaoQingMianBanZhanKai.value = !biaoQingMianBanZhanKai.value
  if (biaoQingMianBanZhanKai.value) guanBiLuYinMoShi()
}

async function faSongBiaoQingBao(biaoQing: BiaoQingXiang): Promise<void> {
  biaoQingMianBanZhanKai.value = false
  faSongZhong.value = true
  tiShiWenZi.value = ''
  try {
    await 群聊仓库.faSongXiaoXi({
      neiRong: '',
      leiXing: 'biaoQingBao',
      meiTiId: biaoQing.mei_ti_id,
      beiYongXiaoXiId: yinYongXiaoXi.value?.id ?? null,
    })
    quXiaoYinYong()
    await nextTick()
    gunDongDaoDi()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunFaSongShiBai')
  } finally {
    faSongZhong.value = false
  }
}

function chuLiGongGaoZiDongTanChuang(): void {
  const zhiDing = zhiDingGongGao.value
  if (!zhiDing) return
  if (yiZiDongZhanShiGongGao.has(zhiDing.id)) return
  yiZiDongZhanShiGongGao.add(zhiDing.id)
  gongGaoDuiHuaKai.value = true
}

function xiaoXiGunDongRongQi(): HTMLElement | null {
  return mianBanJiaGou.value?.$el ?? null
}

function gunDongDaoDi(): void {
  const rongQi = xiaoXiGunDongRongQi()
  if (!rongQi) return
  rongQi.scrollTop = rongQi.scrollHeight
  zaiDiBu.value = true
  xinXiaoXiShu.value = 0
}

function chuLiGunDong(shiJian: Event): void {
  const rongQi = shiJian.target as HTMLElement
  const juLi = rongQi.scrollHeight - rongQi.scrollTop - rongQi.clientHeight
  zaiDiBu.value = juLi < 80
  if (zaiDiBu.value) {
    xinXiaoXiShu.value = 0
    void 群聊仓库.biaoJiYiDu()
  }
}

async function 首屏加载(): Promise<void> {
  jiaZaiCuoWu.value = false
  try {
    await 群聊仓库.jinRuQun(qunId)
  } catch {
    jiaZaiCuoWu.value = true
    return
  }
  await nextTick()
  gunDongDaoDi()
  await 群聊仓库.biaoJiYiDu()
  chuLiGongGaoZiDongTanChuang()
}

async function jiaZaiGengZao(): Promise<void> {
  try {
    await 群聊仓库.jiaZaiGengZao()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'jiaZaiShiBai')
  }
}

function chuLiShuRu(): void {
  if (shuRuNeiRong.value.endsWith('@')) tiJiMianBanKai.value = true
}

function xuanTiJi(cy: QunChengYuan): void {
  if (cy.cheng_yuan_lei_xing === '用户' && cy.yong_hu_id) {
    if (!tiJiYongHuIds.value.includes(cy.yong_hu_id)) tiJiYongHuIds.value = [...tiJiYongHuIds.value, cy.yong_hu_id]
  } else if (cy.jiao_se_id) {
    if (!tiJiJiaoSeIds.value.includes(cy.jiao_se_id)) tiJiJiaoSeIds.value = [...tiJiJiaoSeIds.value, cy.jiao_se_id]
  }
  shuRuNeiRong.value = shuRuNeiRong.value.replace(/@$/, '')
  tiJiMianBanKai.value = false
  shuRuKuang.value?.focus()
}

function xuanTiJiQuanTi(): void {
  if (!shiGuanLiYuan.value) {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunTiJiQuanTiWuQuanXian')
    return
  }
  tiJiQuanTiXuanZhong.value = true
  shuRuNeiRong.value = shuRuNeiRong.value.replace(/@$/, '')
  tiJiMianBanKai.value = false
  shuRuKuang.value?.focus()
}

function yiChuTiJi(id: string): void {
  tiJiYongHuIds.value = tiJiYongHuIds.value.filter((x) => x !== id)
  tiJiJiaoSeIds.value = tiJiJiaoSeIds.value.filter((x) => x !== id)
}

async function faSong(): Promise<void> {
  if (faSongZhong.value) return
  const neiRong = shuRuNeiRong.value.trim()
  if (!neiRong && !tiJiQuanTiXuanZhong.value) {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunNeiRongWeiKong')
    return
  }
  faSongZhong.value = true
  tiShiWenZi.value = ''
  try {
    await 群聊仓库.faSongXiaoXi({
      neiRong,
      tiJiYongHuIds: [...tiJiYongHuIds.value],
      tiJiJiaoSeIds: [...tiJiJiaoSeIds.value],
      tiJiQuanTi: tiJiQuanTiXuanZhong.value,
      beiYongXiaoXiId: yinYongXiaoXi.value?.id ?? null,
    })
    shuRuNeiRong.value = ''
    tiJiYongHuIds.value = []
    tiJiJiaoSeIds.value = []
    tiJiQuanTiXuanZhong.value = false
    quXiaoYinYong()
    await nextTick()
    gunDongDaoDi()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunFaSongShiBai')
  } finally {
    faSongZhong.value = false
  }
}

async function cheHui(xiaoXi: QunXiaoXi): Promise<void> {
  tiShiWenZi.value = ''
  try {
    await 群聊仓库.cheHuiXiaoXi(xiaoXi.id)
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunCheHuiShiBai')
  }
}

async function chongXinBianJi(xiaoXi: QunXiaoXi): Promise<void> {
  try {
    const yuanWen = await huoQuQunChongBianYuanWen(qunId, xiaoXi.id)
    shuRuNeiRong.value = yuanWen
    await nextTick()
    shuRuKuang.value?.focus()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunChongXinBianJiShiBai')
  }
}

function dianJiShangChuanTuPian(): void {
  tuPianShuRu.value?.click()
}

function dianJiShangChuanWenJian(): void {
  wenJianShuRu.value?.click()
}

async function shangChuanBingFaSong(wenJian: File, leiBie: 'tupian' | 'wenjian'): Promise<void> {
  faSongZhong.value = true
  tiShiWenZi.value = ''
  try {
    const jieGuo = await shangChuanQunMeiTi(qunId, wenJian, leiBie)
    await 群聊仓库.faSongXiaoXi({
      neiRong: '',
      leiXing: leiBie === 'tupian' ? 'tuPian' : 'wenJian',
      meiTiId: jieGuo.mediaId,
      beiYongXiaoXiId: yinYongXiaoXi.value?.id ?? null,
    })
    quXiaoYinYong()
    await nextTick()
    gunDongDaoDi()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunShangChuanShiBai')
  } finally {
    faSongZhong.value = false
  }
}

async function chuLiTuPianXuanZe(shiJian: Event): Promise<void> {
  const shuRu = shiJian.target as HTMLInputElement
  const wenJian = shuRu.files?.[0]
  shuRu.value = ''
  if (!wenJian) return
  await shangChuanBingFaSong(wenJian, 'tupian')
}

async function chuLiWenJianXuanZe(shiJian: Event): Promise<void> {
  const shuRu = shiJian.target as HTMLInputElement
  const wenJian = shuRu.files?.[0]
  shuRu.value = ''
  if (!wenJian) return
  await shangChuanBingFaSong(wenJian, 'wenjian')
}

function boFangYuYin(xiaoXi: QunXiaoXi): void {
  if (!xiaoXi.mei_ti_url) return
  if (boFangId.value === xiaoXi.id) {
    yinPin?.pause()
    yinPin = null
    boFangId.value = ''
    return
  }
  yinPin?.pause()
  yinPin = new Audio(xiaoXi.mei_ti_url)
  boFangId.value = xiaoXi.id
  yinPin.onended = () => {
    boFangId.value = ''
  }
  void yinPin.play().catch(() => {
    boFangId.value = ''
  })
}

function daKaiTuPianYuLan(url: string | null | undefined): void {
  if (!url) return
  yuLanTuPianLieBiao.value = [url]
  yuLanXiaBiao.value = 0
}

async function queRenGongGao(gongGao: QunGongGao): Promise<void> {
  if (queRenZhong.value) return
  queRenZhong.value = true
  try {
    await queRenQunGongGao(qunId, gongGao.id)
    await 群聊仓库.shuaXinDangQianQun()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunGongGaoQueRenShiBai')
  } finally {
    queRenZhong.value = false
  }
}

function dianJiTouXiang(xiaoXi: QunXiaoXi): void {
  if (
    (xiaoXi.fa_song_zhe_lei_xing === 'jiaose' || xiaoXi.fa_song_zhe_lei_xing === 'yonghu') &&
    xiaoXi.fa_song_zhe_id
  ) {
    void router.push(`/dui-xiang-xin-xi/${encodeURIComponent(xiaoXi.fa_song_zhe_id)}`)
  }
}

function jinRuQunZiLiao(): void {
  void router.push(`/qun/${encodeURIComponent(qunId)}/zi-liao`)
}

function fanHuiQunLieBiao(): void {
  void router.push({ path: '/hao-you', query: { mianban: 'qun' } })
}

watch(
  () => xiaoXiLieBiao.value.length,
  (xinChang, jiuChang) => {
    if (xinChang > jiuChang) {
      if (zaiDiBu.value) {
        void nextTick(() => gunDongDaoDi())
      } else {
        xinXiaoXiShu.value += xinChang - jiuChang
      }
    }
  },
)

watch(
  () => 群聊仓库.zuiXinQunXiaoXi,
  (xiaoXi) => {
    if (!xiaoXi || xiaoXi.qun_id !== qunId) return
    if (zaiDiBu.value) {
      void nextTick(() => gunDongDaoDi())
      void 群聊仓库.biaoJiYiDu()
    }
  },
)

watch(
  () => 群聊仓库.zuiXinGongGao,
  (shiJian) => {
    if (!shiJian || shiJian.qun_id !== qunId) return
    gongGaoDuiHuaKai.value = true
    if (shiJian.gong_gao_id) yiZiDongZhanShiGongGao.add(shiJian.gong_gao_id)
  },
)

watch(
  () => zhiDingGongGao.value?.id,
  (xinId) => {
    if (!xinId) return
    if (yiZiDongZhanShiGongGao.has(xinId)) return
    yiZiDongZhanShiGongGao.add(xinId)
    if (gongGaoLieBiao.value.length > 0) gongGaoDuiHuaKai.value = true
  },
)

onMounted(async () => {
  群聊仓库.sheZhiDangQianYongHu(woDeId.value)
  群聊仓库.lianJieSocket()
  await 首屏加载()
  await 首屏就绪()
  lunXunDingShi = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return
    void 群聊仓库.shuaXinZuiXinXiaoXi().catch(() => undefined)
  }, 8000)
})

onUnmounted(() => {
  if (lunXunDingShi) {
    clearInterval(lunXunDingShi)
    lunXunDingShi = null
  }
  yinPin?.pause()
  yinPin = null
  qingLiLuYinZiYuan()
  群聊仓库.qingKong()
})

defineExpose({
  qunXiangQing,
  xiaoXiLieBiao,
  faSong,
  cheHui,
  xuanTiJi,
  xuanTiJiQuanTi,
  yinYong,
  quXiaoYinYong,
  faSongBiaoQingBao,
  tiJiQianZhui,
  yinYongXiaoXi,
  luYinMoShi,
})
</script>

<style scoped>
.qun-liao-ye {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--beijing-qianse);
  color: var(--wenben-zhuse);
}

.qun-ding-bu {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  padding: var(--jiange-xiao) var(--jiange-12);
  border-bottom: 1px solid var(--biankuang-yanse);
  background: var(--beijing-kaopian);
}

.qun-fan-hui {
  flex: none;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: 18px;
  cursor: pointer;
}

.qun-ding-bu-touxiang {
  flex: none;
  display: inline-flex;
  width: 36px;
  height: 36px;
  overflow: hidden;
  border-radius: 50%;
  background: var(--beijing-qianse);
}

.qun-touxiang-tu {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.qun-touxiang-jiugong {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  width: 100%;
  height: 100%;
  gap: var(--jiange-2);
}

.qun-touxiang-ge {
  display: block;
  overflow: hidden;
  background: var(--beijing-qianse);
}

.qun-touxiang-ge-tu {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.qun-touxiang-ge-kong {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--biankuang-yanse);
}

.qun-ding-bu-wen-zi {
  flex: 1 1 auto;
  min-width: 0;
}

.qun-ding-bu-ming {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qun-ding-bu-fu {
  margin: 0;
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-zi-liao-an {
  flex: none;
  padding: var(--jiange-4) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: 13px;
  cursor: pointer;
}

.qun-gonggao-tiao {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  padding: var(--jiange-6) var(--jiange-12);
  border-bottom: 1px solid var(--biankuang-yanse);
  background: var(--beijing-kaopian);
}

.qun-gonggao-dakai {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  min-width: 0;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--wenben-zhuse);
  text-align: left;
  cursor: pointer;
}

.qun-gonggao-biaoji {
  flex: none;
  padding: var(--jiange-2) var(--jiange-6);
  border-radius: 6px;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
  font-size: 12px;
}

.qun-gonggao-zhaiyao {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: var(--wenben-ciuse);
}

.qun-gonggao-wei-que {
  flex: none;
  padding: var(--jiange-2) var(--jiange-xiao);
  border: none;
  border-radius: 999px;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
  font-size: 12px;
  cursor: pointer;
}

.qun-xiaoxi-quyu {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

.qun-gengzao-an {
  display: block;
  margin: var(--jiange-6) auto;
  padding: var(--jiange-4) var(--jiange-12);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: 12px;
  cursor: pointer;
}

.qun-xitong-xiaoxi {
  margin: var(--jiange-6) auto;
  padding: var(--jiange-2) var(--jiange-10);
  width: fit-content;
  max-width: 80%;
  border-radius: 999px;
  background: var(--shijian-biaoqian-beijing);
  color: var(--wenben-tishi);
  font-size: 12px;
  text-align: center;
}

.qun-xiaoxi-hang {
  display: flex;
  align-items: flex-start;
  gap: var(--jiange-xiao);
  padding: var(--jiange-4) var(--jiange-12);
}

.qun-xiaoxi-hang--benren {
  flex-direction: row-reverse;
}

.qun-touxiang-an {
  flex: none;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

.qun-xiaoxi-zhuti {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--jiange-2);
  max-width: 72%;
  min-width: 0;
}

.qun-xiaoxi-hang--benren .qun-xiaoxi-zhuti {
  align-items: flex-end;
}

.qun-fasongzhe-ming {
  display: flex;
  align-items: center;
  gap: var(--jiange-4);
  margin: 0;
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-jiaose-biaoji {
  padding: 0 var(--jiange-4);
  border-radius: 4px;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
  font-size: 11px;
}

.qun-chehui-tishi {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-chongbian-an {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--qiangdiao);
  font-size: 12px;
  cursor: pointer;
}

.qun-yuyin-qipao {
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-6);
  padding: var(--jiange-6) var(--jiange-12);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 16px;
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: 13px;
  cursor: pointer;
}

.qun-yuyin-qipao--bo {
  border-color: var(--qiangdiao);
}

.qun-caozuo-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.qun-caozuo-an {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--wenben-tishi);
  font-size: 11px;
  cursor: pointer;
}

.qun-tiji-qianzhui {
  margin-right: var(--jiange-4);
  color: var(--zhuse);
  font-weight: 500;
}

.qun-yuyin-anzhu {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 36px;
  padding: var(--jiange-6) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 12px;
  background: var(--beijing-qianse);
  color: var(--wenben-zhuse);
  font-size: 14px;
  cursor: pointer;
  touch-action: none;
  user-select: none;
}

.qun-zhengzai-shuru {
  margin: 0;
  padding: var(--jiange-2) var(--jiange-12);
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-xin-xiaoxi-fubiao {
  position: absolute;
  right: var(--jiange-12);
  bottom: 96px;
  padding: var(--jiange-4) var(--jiange-12);
  border: none;
  border-radius: 999px;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
  font-size: 12px;
  cursor: pointer;
}

.qun-shuru-qu {
  position: relative;
  flex: none;
  padding: var(--jiange-xiao) var(--jiange-12);
  border-top: 1px solid var(--biankuang-yanse);
  background: var(--beijing-kaopian);
}

.qun-tiji-tiao {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-4);
  padding-bottom: var(--jiange-4);
}

.qun-tiji-xiang {
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-4);
  padding: var(--jiange-2) var(--jiange-6);
  border-radius: 999px;
  background: var(--beijing-qianse);
  font-size: 12px;
}

.qun-tiji-shan {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--wenben-tishi);
  cursor: pointer;
}

.qun-tiji-mianban {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-4);
  max-height: 140px;
  overflow-y: auto;
  padding: var(--jiange-6);
  margin-bottom: var(--jiange-4);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 12px;
  background: var(--beijing-qianse);
}

.qun-tiji-xiangmu {
  padding: var(--jiange-4) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: var(--beijing-kaopian);
  color: var(--wenben-zhuse);
  font-size: 12px;
  cursor: pointer;
}

.qun-shuru-hang {
  display: flex;
  align-items: flex-end;
  gap: var(--jiange-6);
}

.qun-gongju-an {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--biankuang-yanse);
  border-radius: 50%;
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: 15px;
  cursor: pointer;
}

.qun-gongju-an svg {
  width: 18px;
  height: 18px;
}

.qun-shuru-kuang {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 36px;
  max-height: 120px;
  padding: var(--jiange-6) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 12px;
  background: var(--beijing-qianse);
  color: var(--wenben-zhuse);
  font-size: 14px;
  resize: none;
}

.qun-fasong-an {
  flex: none;
  padding: var(--jiange-6) var(--jiange-12);
  border: none;
  border-radius: 12px;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
  font-size: 14px;
  cursor: pointer;
}

.qun-fasong-an:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.qun-tishi {
  margin: var(--jiange-4) 0 0;
  font-size: 12px;
  color: var(--cuowu-yanse);
}

.qun-yincang-shuru {
  display: none;
}

.qun-gonggao-lie {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  max-height: 60vh;
  overflow-y: auto;
}

.qun-gonggao-kong {
  margin: 0;
  color: var(--wenben-tishi);
  font-size: 13px;
}

.qun-gonggao-xiang {
  padding: var(--jiange-xiao);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 12px;
  background: var(--beijing-qianse);
}

.qun-gonggao-xiang-tou {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-gonggao-biaoqian {
  padding: 0 var(--jiange-4);
  border-radius: 4px;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
  font-size: 11px;
}

.qun-gonggao-xiang-nei-rong {
  margin: var(--jiange-4) 0;
  font-size: 14px;
  white-space: pre-wrap;
  word-break: break-word;
}

.qun-gonggao-xiang-di {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.qun-gonggao-que-ren-shu {
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-gonggao-que-ren-an {
  padding: var(--jiange-2) var(--jiange-10);
  border: none;
  border-radius: 999px;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
  font-size: 12px;
  cursor: pointer;
}

.qun-gonggao-yi-que {
  font-size: 12px;
  color: var(--chenggong-yanse);
}

@media (max-width: 640px) {
  .qun-xiaoxi-zhuti {
    max-width: 78%;
  }

  .qun-zi-liao-an {
    padding: var(--jiange-4) var(--jiange-6);
  }
}
</style>
