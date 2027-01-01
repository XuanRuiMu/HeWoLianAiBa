<template>
  <div ref="页根" class="liaotian-yemian qun-liao-ye" data-chat-scope="true" data-testid="qun-liao-ye">
    <header class="liaotian-dingbu">
      <div class="qun-ding-bu-nei" data-testid="qun-ding-bu">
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
        <span class="qun-ding-bu-wen-zi">
          <h1 class="qun-ding-bu-ming" data-testid="qun-ming-cheng">{{ qunMingCheng }}</h1>
          <span class="qun-ding-bu-fu">{{ chengYuanShuWenZi }}</span>
        </span>
        <span v-if="zhengZaiShuRuWenZi" class="qun-zhengzai-shuru" role="status">
          {{ zhengZaiShuRuWenZi }}
        </span>
        <button
          class="qun-zi-liao-an"
          type="button"
          data-testid="qun-zi-liao-ru-kou"
          @click="jinRuQunZiLiao"
        >
          {{ huoQuFanYi('qunLiao', 'qunZiLiao') }}
        </button>
      </div>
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
    </header>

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
        class="xiaoxi-quyu"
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
        <TransitionGroup name="xiaoxi-guodu" tag="div" class="xiaoxi-liebiao">
          <template v-for="zu in xiaoXiFenZu" :key="'zu-' + zu.shiJianChuo">
            <ShiJianTiao :shi-jian="zu.shiJian" :shi-jian-chuo="zu.shiJianChuo" />
            <template v-for="xiaoXi in zu.xiaoXiLieBiao" :key="xiaoXi.id">
              <XiaoXiHang
                v-if="xiaoXi.shi_xi_tong"
                :data-testid="`qun-xitong-${xiaoXi.id}`"
                :wu-wai-ke="true"
                :xian-shi-tou-xiang="false"
                lei-ming="xitong-xiaoxi"
              >
                <div class="xitong-neirong">{{ xiaoXi.nei_rong }}</div>
              </XiaoXiHang>
              <XiaoXiHang
                v-else
                :id="yinYongXiangId(xiaoXi)"
                :data-testid="`qun-xiaoxi-${xiaoXi.id}`"
                :shi-ben-ren="shiBenRen(xiaoXi)"
                :lei-ming="{ 'chehui-xiaoxi': xiaoXi.yi_che_hui }"
                :xian-shi-tou-xiang="!xiaoXi.yi_che_hui"
                :tou-xiang="huoQuXiaoXiTouXiang(xiaoXi)"
                :mo-ren-zi="(xianShiMing(xiaoXi) || '?').slice(0, 1)"
                :shen-fen="xiaoXi.fa_song_zhe_lei_xing === 'yonghu' ? 'yonghu' : 'jiaose'"
                :wu-wai-ke="xiaoXi.yi_che_hui"
                :che-hui-wen-ben="xiaoXi.yi_che_hui ? cheHuiWenZi(xiaoXi) : ''"
                :ke-chong-bian="chongBianKeYong(xiaoXi)"
                :wai-ke-lei-ming="qiPaoWaiKeLeiMing(xiaoXi)"
                :ke-dian-ji-tou-xiang="!xiaoXi.yi_che_hui"
                :fa-song-zhe-ming="!shiBenRen(xiaoXi) ? xianShiMing(xiaoXi) : ''"
                :fa-song-zhe-biao-ji="!shiBenRen(xiaoXi) ? xianShiBiaoJi(xiaoXi) : []"
                @dian-ji-tou-xiang="dianJiTouXiang(xiaoXi)"
                @chong-xin-bian-ji="chongXinBianJi(xiaoXi)"
                @contextmenu.prevent="daKaiCaiDan(xiaoXi, $event)"
                @touchstart="chuMoKaiShi(xiaoXi, $event)"
                @touchend="chuMoJieShu"
                @touchcancel="chuMoJieShu"
                @touchmove="chuMoYiDongQuXiao($event)"
              >
                <template
                  v-if="
                    (xiaoXi.lei_xing === 'tuPian' || xiaoXi.lei_xing === 'biaoQingBao') &&
                    !shiXuYaoKuaiXuanRan(weiXiaoXi(xiaoXi))
                  "
                >
                  <TuPianQiPao
                    :url="huoQuQunMeiTiURL(xiaoXi) || ''"
                    :lei-bie="xiaoXi.mei_ti_lei_bie"
                    :kuan="xiaoXi.mei_ti_kuan"
                    :gao="xiaoXi.mei_ti_gao"
                    @dian-ji="daKaiTuPianYuLan"
                  />
                </template>
                <template v-else-if="xiaoXi.lei_xing === 'yuYin'">
                  <YuYinQiPao
                    :xiao-xi="xiaoXi"
                    :bo-fang-zhong="shiYuYinBoFangZhong(weiXiaoXi(xiaoXi))"
                    :xuan-zhong="shiYuYinXuanZhong(weiXiaoXi(xiaoXi))"
                    :jin-du-miao="huoQuBoFangJinDu(weiXiaoXi(xiaoXi))"
                    :zong-miao="huoQuBoFangZongMiao(weiXiaoXi(xiaoXi))"
                    :shi-ben-ren="shiBenRen(xiaoXi)"
                    @qie-huan="chuLiYuYinDianJi(weiXiaoXi(xiaoXi))"
                    @tiao-zhuan="tiaoZhuanYuYinJinDu(weiXiaoXi(xiaoXi), $event)"
                  />
                </template>
                <template v-else-if="xiaoXi.lei_xing === 'wenJian'">
                  <WenJianQiPao
                    :shi-ben-ren="shiBenRen(xiaoXi)"
                    :ming-cheng="xiaoXi.mei_ti_yuan_shi_wen_jian_ming || huoQuFanYi('qunLiao', 'qunWenJianXiaoXi')"
                    :da-xiao="wenJianDaXiao(xiaoXi)"
                    :xia-zai-di-zhi="xiaoXi.mei_ti_url"
                    :xia-zai-ming="xiaoXi.mei_ti_yuan_shi_wen_jian_ming"
                  />
                </template>
                <template v-else>
                  <TuWenKuai
                    v-if="shiChunTuXiaoXi(weiXiaoXi(xiaoXi))"
                    :kuai-lie-biao="huoQuXianShiKuai(weiXiaoXi(xiaoXi))"
                    :tu-di-zhi="huoQuQunMeiTiURL(xiaoXi)"
                    :tu-kuan="xiaoXi.mei_ti_kuan"
                    :tu-gao="xiaoXi.mei_ti_gao"
                    @dian-ji="daKaiTuPianYuLan"
                  />
                  <QiPaoRongQi v-else :shi-ben-ren="shiBenRen(xiaoXi)">
                    <TuWenKuai
                      v-if="shiXuYaoKuaiXuanRan(weiXiaoXi(xiaoXi))"
                      :kuai-lie-biao="huoQuXianShiKuai(weiXiaoXi(xiaoXi))"
                      :tu-di-zhi="huoQuQunMeiTiURL(xiaoXi)"
                      :tu-kuan="xiaoXi.mei_ti_kuan"
                      :tu-gao="xiaoXi.mei_ti_gao"
                      @dian-ji="daKaiTuPianYuLan"
                    />
                    <template v-else>
                      <span v-if="tiJiQianZhui(xiaoXi)" class="qun-tiji-qianzhui">
                        {{ tiJiQianZhui(xiaoXi) }}
                      </span>
                      <WenBenNeiLian :nei-rong="xiaoXi.nei_rong" />
                    </template>
                  </QiPaoRongQi>
                  <YinYongQiPaoKuai
                    v-if="xiaoXi.bei_yong_xiao_xi_id"
                    :bei-yong-xiao-xi-id="xiaoXi.bei_yong_xiao_xi_id"
                    :lie-biao="xiaoXiLieBiao"
                    :gun-dong-rong-qi="xiaoXiGunDongRongQi"
                    :fa-song-zhe-ming="yinYongFaSongZheMing"
                  />
                </template>
              </XiaoXiHang>
            </template>
          </template>
        </TransitionGroup>
      </LiaoTianMianBan>

      <Transition name="xin-xiao-xi-fu-biao">
        <button
          v-if="xinXiaoXiShu > 0"
          class="xin-xiaoxi-fubiao qun-xin-xiaoxi-fubiao"
          type="button"
          data-testid="qun-xin-xiaoxi"
          @click="gunDongDaoDi"
        >
          {{ huoQuFanYi('qunLiao', 'qunXinXiaoXi').replace('{shu}', String(xinXiaoXiShu)) }}
        </button>
      </Transition>

      <footer class="shuru-quyu weixin-shuru">
        <ShuRuGongJuLan
          :ke-fa-song="keFaSong && !faSongZhong"
          :fa-song-wen-zi="huoQuFanYi('qunLiao', 'faSong')"
          :lu-yin-biao-ti="huoQuFanYi('liaoTian', 'yuYin')"
          :biao-qing-biao-ti="huoQuFanYi('liaoTian', 'biaoQing')"
          :geng-duo-biao-ti="huoQuFanYi('duoMeiTi', 'gengDuo')"
          :lu-yin-huoyue="luYinMoShi"
          :lu-yin-dai-ji="luYinMoShi && !luYinZhong"
          :lu-yin-zhong="luYinZhong"
          :biao-qing-huoyue="emojiMianBanZhanKai"
          :geng-duo-huoyue="gengDuoMianBanZhanKai"
          :zhan-kai-biao-ti="huoQuFanYi('liaoTian', 'zhanKai')"
          :shou-qi-biao-ti="huoQuFanYi('liaoTian', 'shouQi')"
          :zhan-kai="shuRuKuangZhanKai"
          :ke-zhan-kai="zhanKaiKeJian"
          :shi-shou-ji="shiShouJiBan"
          :you-nei-rong="youShuRuNeiRong"
          :xian-shi-ti-ji="true"
          :ti-ji-huoyue="tiJiMianBanKai"
          :ti-ji-biao-ti="huoQuFanYi('qunLiao', 'qunTiJi')"
          @dian-ji-ti-ji="qieHuanTiJiMianBan"
          @dian-ji-lu-yin="dianJiLuYinQiehuan"
          @zhun-bei="zhunBeiLuYin"
          @kai-shi="kaiShiLuYin"
          @yi-dong="chuLiLuYinYiDong"
          @song-kai="songKaiLuYin"
          @qu-xiao="quXiaoLuYin"
          @dian-ji-biao-qing="qieHuanBiaoQingMianBan"
          @dian-ji-geng-duo="qieHuanGengDuoMianBan"
          @qie-huan-zhan-kai="qieHuanZhanKaiDang"
          @fa-song="faSong"
        >
          <template #yin-yong>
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
                <button class="qun-tiji-shan" type="button" @click="tiJiQuanTiXuanZhong = false">
                  ×
                </button>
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
          </template>
          <TuWenShuRuQu
            ref="shuRuKuangRef"
            :kuai-lie-biao="daiFaKuai"
            :wen-ben="shuRuNeiRong"
            :guang-biao="daiFaGuangBiao"
            :zhan-wei-fu="huoQuFanYi('qunLiao', 'qunXiaoXiShuRuZhanWei')"
            :zui-da-chang-du="XiaoXiPeiZhi.zuiDaXiaoXiChangDu"
            :zhan-kai="shuRuKuangZhanKai"
            :jin-zhi-ju-jiao="mianBanDangQian !== 'wu'"
            @nei-rong-bian-hua="shuRuQuDuoHang = $event"
            @geng-xin-guang-biao="daiFaGengXinGuangBiao"
            @bian-ji="chuLiShuRuQuBianJi"
            @cha-ru-wen-ben="chaRuShuRuQuWenBen"
            @fa-song="faSong"
            @ju-jiao="guanBiSuoYouMianBan"
            @zhan-tie="chuLiZhanTie"
            @tuo-fang="chuLiTuoLuo"
            @shan-chu="shanChuDaiFaKuai"
            @yi-dong="yiDongDaiFaKuai"
            @gao-bian="chuLiMianBanGaoBian"
          />
        </ShuRuGongJuLan>
        <p v-if="tiShiWenZi" class="fasong-tishi qun-tishi" role="status">{{ tiShiWenZi }}</p>
        <div v-if="biaoQingCaoZuoTiShi" class="shuru-fu-zhu" role="status">
          <span class="biaoqing-tishi">{{ biaoQingCaoZuoTiShi }}</span>
        </div>
        <QieHuanMianBan
          :dang-qian="mianBanDangQian"
          :dan-du-dong-hua="true"
          @gao-bian="chuLiMianBanGaoBian"
        >
          <template #yi>
            <BiaoQingMianBan
              :zhan-kai="!luYinMoShi && emojiMianBanZhanKai"
              :rong-qi="biaoQingMianBanRongQi"
              :que-ren-shou-quan="queRenTuPianShouQuan"
              @guan-bi="emojiMianBanZhanKai = false"
              @fa-song-biao-qing-bao="faSongBiaoQingBao"
              @she-zhi-cuo-wu="tiShiWenZi = $event"
            />
          </template>
          <template #er>
            <GengDuoMianBan
              :zhan-kai="!luYinMoShi && gengDuoMianBanZhanKai"
              @dian-ji-xiang-ce="daKaiXiangCe"
              @dian-ji-wen-jian="daKaiWenJianXuanZe"
            />
          </template>
        </QieHuanMianBan>
        <input
          ref="xiangCeInputRef"
          class="yincang-wenjian-shuru"
          type="file"
          accept="image/*"
          @change="chuLiXiangCeXuanZe"
        />
        <input
          ref="wenJianInputRef"
          class="yincang-wenjian-shuru"
          type="file"
          :accept="WenJianShuruJieShouKuoZhan"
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

    <XiaoXiCaoZuoCaiDan
      :kai-qi="caiDanZhengDaKai"
      :ji-dian="dangQianJiDian"
      :cai-dan-xiang="dangQianCaiDanXiang"
      @guan-bi="guanBiCaiDan"
      @xuan-zhong="zhiXingCaiDanXiang"
    />

    <TuPianYuLan
      :tu="yuLanTuPianLieBiao"
      :xia-biao="yuLanXiaBiao"
      @guan-bi="guanBiTuPianYuLan"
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

    <DuoMeiTiShouQuanDanChuang
      :xian-shi="shouQuanDanChuangXianShi"
      @que-ren="shouQuanQueRen"
      @ju-jue="shouQuanJuJue"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用群聊仓库 } from '@/stores/群聊'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import { use页面就绪 } from '@/composables/use页面就绪'
import { fenZuXiaoXiAnShiJian } from '@/utils/消息时间分组'
import {
  shangChuanQunMeiTi,
  queRenQunGongGao,
  huoQuQunChongBianYuanWen,
} from '@/api/群聊'
import type { QunChengYuan, QunGongGao, QunXiaoXi } from '@/api/群聊'
import type { BiaoQingXiang } from '@/api/表情'
import { use录音 } from '@/composables/use录音'
import { use语音播放 } from '@/composables/use语音播放'
import type { YuYinShiChangZaiTi } from '@/composables/use语音播放'
import { huoQuYinYongZhaiYao as huoQuBiaoZhunYinYongZhaiYao, fuZhiWenBen, type CaiDanXiaoXi } from '@/composables/use长按菜单'
import { use待发图文, type BianJiQiDuan, type DaiFaGuangBiao } from '@/composables/use待发图文'
import { use输入区展开档 } from '@/composables/use输入区展开档'
import { use粘贴图片 } from '@/composables/use粘贴图片'
import { use图片授权门 } from '@/composables/use图片授权门'
import { use手机版 } from '@/composables/use手机版'
import { use表情提示条 } from '@/composables/use表情提示条'
import {
  XiaoXiPeiZhi,
  WenJianShuruJieShouKuoZhan,
  YinYongDingWeiPeiZhi,
  LiaoTianYouJianCaiDanPeiZhi,
  huoQuMeiTiYinYongZhanWei,
  duQuShengYinTongDao,
  heChengDanTongDaoYinLiang,
  xuanZeYuYinTongDao,
  type XiaoXiCaiDanXiang,
} from '@/config/消息配置'
import { yaSuoTuPiang } from '@/utils/图片压缩'
import {
  BiaoQingBaoMeiTiLeiBie,
  huoQuXianShiKuai,
  keTiJiaoKuai,
  kuaiDaoZhengWen,
  kuaiDaoXiaoXiLeiXing,
  shiChunTuXiaoXi,
  shiXuYaoKuaiXuanRan,
} from '@/utils/消息内容块'
import type { XiaoXiKuaiChuCan, 消息 } from '@/types/类型定义'
import LiaoTianMianBan from '@/components/聊天/聊天面板.vue'
import ShiJianTiao from '@/components/聊天/时间条.vue'
import XiaoXiHang from '@/components/聊天/消息行.vue'
import QiPaoRongQi from '@/components/聊天/气泡容器.vue'
import WenBenNeiLian from '@/components/聊天/文本内联.vue'
import TuPianQiPao from '@/components/聊天/图片气泡.vue'
import YuYinQiPao from '@/components/聊天/语音气泡.vue'
import WenJianQiPao from '@/components/聊天/文件气泡.vue'
import TuWenKuai from '@/components/聊天/图文块.vue'
import YinYongTiao from '@/components/聊天/引用条.vue'
import YinYongQiPaoKuai from '@/components/聊天/引用气泡块.vue'
import TuWenShuRuQu from '@/components/聊天/图文输入区.vue'
import ShuRuGongJuLan from '@/components/聊天/输入工具栏.vue'
import QieHuanMianBan from '@/components/聊天/切换面板.vue'
import BiaoQingMianBan from '@/components/聊天/表情面板.vue'
import GengDuoMianBan from '@/components/聊天/更多面板.vue'
import TuPianYuLan from '@/components/聊天/图片预览.vue'
import YuYinLuYinTiao from '@/components/聊天/语音录音条.vue'
import XiaoXiCaoZuoCaiDan from '@/components/聊天/消息操作菜单.vue'
import DuoMeiTiShouQuanDanChuang from '@/components/多媒体授权弹窗.vue'
import FuCengDuiHuaKuang from '@/components/浮层对话框.vue'
import KongTai from '@/components/空态.vue'

const route = useRoute()
const router = useRouter()
const 用户仓库 = 使用用户仓库()
const 群聊仓库 = 使用群聊仓库()
const 设置仓库 = 使用用户设置仓库()
const qunId = String(route.params.qunId || '')
const woDeId = computed(() => 用户仓库.dangQianYongHu?.id || '')

const 页根 = ref<HTMLElement | null>(null)
const mianBanJiaGou = ref<{ $el?: HTMLElement } | null>(null)
const shuRuKuangRef = ref<{
  juJiaoMoWei?: () => void
  huoQuYuansu?: () => HTMLElement | null
} | null>(null)
const xiangCeInputRef = ref<HTMLInputElement | null>(null)
const wenJianInputRef = ref<HTMLInputElement | null>(null)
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
const emojiMianBanZhanKai = ref(false)
const gengDuoMianBanZhanKai = ref(false)
const yinYongXiaoXi = ref<QunXiaoXi | null>(null)
const yiZiDongZhanShiGongGao = new Set<string>()
const queRenZhong = ref(false)
const yuLanTuPianLieBiao = ref<string[]>([])
const yuLanXiaBiao = ref<number | null>(null)
const xinXiaoXiShu = ref(0)
const zaiDiBu = ref(true)
let lunXunDingShi: ReturnType<typeof setInterval> | null = null

const dangQianCaiDanXiang = ref<XiaoXiCaiDanXiang[]>([])
const dangQianJiDian = ref<{ x: number; y: number } | null>(null)
const dangQianCaiDanXiaoXi = ref<QunXiaoXi | null>(null)
const caiDanZhengDaKai = computed(() => dangQianCaiDanXiang.value.length > 0)
let changAnDingShiQi: ReturnType<typeof setTimeout> | null = null
let changAnDengDai: { xiaoXi: QunXiaoXi; x: number; y: number } | null = null
let chuMoTongDaoShiKe = 0

const qunXiangQing = computed(() => 群聊仓库.dangQianXunQing)
const chengYuanLieBiao = computed(() => 群聊仓库.dangQianChengYuan)
const xiaoXiLieBiao = computed(() => 群聊仓库.dangQianXiaoXi)
const xiaoXiFenZu = computed(() => fenZuXiaoXiAnShiJian(xiaoXiLieBiao.value))
const shiGuanLiYuan = computed(() => qunXiangQing.value?.wo.shi_guan_li_yuan === true)
const shiQunZhu = computed(() => qunXiangQing.value?.wo.shi_qun_zhu === true)
const qunMingCheng = computed(
  () => qunXiangQing.value?.ming_cheng || huoQuFanYi('qunLiao', 'qunLiaoYeBiaoTi'),
)
const chengYuanShuWenZi = computed(() =>
  huoQuFanYi('qunLiao', 'qunChengYuanShu').replace(
    '{shu}',
    String(qunXiangQing.value?.cheng_yuan_shu ?? 0),
  ),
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
const ziJiChengYuanId = computed(() => qunXiangQing.value?.wo.cheng_yuan_id || '')
const keTiJiChengYuan = computed<QunChengYuan[]>(() =>
  chengYuanLieBiao.value.filter((cy) => {
    if (cy.cheng_yuan_lei_xing !== '用户') return true
    return cy.id !== ziJiChengYuanId.value && cy.yong_hu_id !== woDeId.value
  }),
)
const tiJiXuanZhong = computed(() => [...tiJiYongHuIds.value, ...tiJiJiaoSeIds.value])
const zhengZaiShuRuWenZi = computed(() => {
  const shuRuIds = Object.entries(群聊仓库.aiShuRuBiao)
    .filter(([, zhi]) => zhi === true)
    .map(([id]) => id)
  if (!shuRuIds.length) return ''
  if (shuRuIds.length > 1) return huoQuFanYi('qunLiao', 'qunDuoRenZhengZaiShuRu')
  const chengYuan = chengYuanLieBiao.value.find(
    (cy) => cy.bian_hao === shuRuIds[0] || cy.jiao_se_id === shuRuIds[0],
  )
  const ming = chengYuan?.qun_ni_cheng || chengYuan?.ni_cheng || ''
  return huoQuFanYi('qunLiao', 'qunZhengZaiShuRu').replace('{ming}', ming)
})

const xiaoxiQuYuRef = computed<HTMLElement | null>(() => mianBanJiaGou.value?.$el ?? null)
const shiShouJiBan = use手机版()
const mianBanDangQian = computed<'wu' | 'yi' | 'er'>(() => {
  if (emojiMianBanZhanKai.value) return 'yi'
  if (gengDuoMianBanZhanKai.value) return 'er'
  return 'wu'
})
const biaoQingMianBanRongQi = {
  chaRuWenZi: chaRuShuRuQuWenBen,
  xiaoxiQuYuRef,
  dingZaiDiBu: zaiDiBu,
}

const shuRuQuDuoHang = ref(false)
const {
  kuaiLieBiao: daiFaKuai,
  guangBiao: daiFaGuangBiao,
  youTuPianKuai: daiFaYouTuPian,
  chaRuTuPian: chaRuDaiFaTuPian,
  chaRuWenZi: daiFaChaRuWenZi,
  gengXinGuangBiao: daiFaGengXinGuangBiao,
  tongBuCongBianJiQi: daiFaTongBuCongBianJiQi,
  daiHuanKuaiWenJian: daiHuanDaiFaKuaiWenJian,
  dengJiYaSuo: dengJiDaiFaYaSuo,
  dengDaiYaSuoWanCheng: dengDaiDaiFaYaSuoWanCheng,
  shanChuKuai: shanChuDaiFaKuai,
  yiDongKuai: yiDongDaiFaKuai,
  daiFaKuaiLieBiao: shouJiDaiFaKuai,
  chaoXianYuJian: daiFaKuaiChaoXian,
  qingKong: qingKongDaiFaKuai,
} = use待发图文({
  shuRuNeiRong,
  chuangJianYuLan: (wenJian) => chuangJianYuLanURL(wenJian),
  huiShouYuLan: huiShouYuLanDiZhi,
})

const { shuRuKuangZhanKai, shouQiZhanKaiDang, qieHuanZhanKaiDang } = use输入区展开档({
  shuRuNeiRong,
  youTuPianKuai: daiFaYouTuPian,
  duoHang: shuRuQuDuoHang,
})
const zhanKaiKeJian = computed(() => shuRuQuDuoHang.value)
const youShuRuNeiRong = computed(
  () =>
    shuRuNeiRong.value.trim().length > 0 ||
    daiFaYouTuPian.value ||
    tiJiQuanTiXuanZhong.value ||
    tiJiXuanZhong.value.length > 0,
)
const keFaSong = computed(
  () =>
    shuRuNeiRong.value.trim().length > 0 ||
    tiJiQuanTiXuanZhong.value ||
    daiFaYouTuPian.value,
)

const yuLanURLJi = new Set<string>()
const {
  xianShi: shouQuanDanChuangXianShi,
  queRenTuPianShouQuan,
  shouQuanQueRen,
  shouQuanJuJue,
} = use图片授权门({
  huoQuYiShouQuan: () => 用户仓库.tuPianShouQuan,
  sheZhiYiShouQuan: (yunXu) => 用户仓库.sheZhiTuPianShouQuan(yunXu),
})

const {
  tiShi: biaoQingCaoZuoTiShi,
  xianShi: xianShiBiaoQingTiShi,
  yinXia: yinXiaBiaoQingTiShi,
} = use表情提示条()

const { chuLiZhanTie, chuLiTuoLuo } = use粘贴图片({
  fanJiaTuPian: (wenJian) => jiaruDaiFaTuPian(wenJian),
  fanJiaWenZi: (wenBen) => chaRuShuRuQuWenBen(wenBen),
  sheZhiCuoWu: (xinXi) => {
    tiShiWenZi.value = xinXi
  },
})

function duQuShengYinYinLiang(xiaoXi: 消息): number | null {
  try {
    return heChengDanTongDaoYinLiang(
      duQuShengYinTongDao(),
      xuanZeYuYinTongDao(xiaoXi.fa_song_zhe_lei_xing),
    )
  } catch {
    return null
  }
}

const {
  shiYuYinBoFangZhong,
  shiYuYinXuanZhong,
  tingZhiYinPinBoFang,
  chuLiYuYinDianJi,
  huoQuBoFangJinDu,
  huoQuBoFangZongMiao,
  tiaoZhuanYuYinJinDu,
} = use语音播放({
  huoQuDiZhi: (xiaoXi) => (xiaoXi as unknown as QunXiaoXi).mei_ti_url || undefined,
  huoQuYinLiang: duQuShengYinYinLiang,
})

function faSongLuYinYuYin(
  erJinZhiDuiXiang: Blob,
  fuJia: { shiChangHaoMiao: number; wenJianMing: string },
): Promise<void> {
  faSongZhong.value = true
  tiShiWenZi.value = ''
  return (async () => {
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
  })()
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

function xianShiBiaoJi(xiaoXi: QunXiaoXi): string[] {
  const lieBiao: string[] = []
  const jiaoSe = jiaoSeWenZi(xiaoXi.fa_song_zhe_jiao_se)
  if (jiaoSe) lieBiao.push(jiaoSe)
  if (xiaoXi.fa_song_zhe_lei_xing === 'jiaose') {
    const chengYuan = chengYuanLieBiao.value.find((cy) =>
      xiaoXi.fa_song_zhe_bian_hao
        ? cy.bian_hao === xiaoXi.fa_song_zhe_bian_hao
        : cy.jiao_se_id === xiaoXi.fa_song_zhe_id,
    )
    if (chengYuan?.shi_wo_de_ai) lieBiao.push(huoQuFanYi('qunLiao', 'qunWoDeAiBiaoJi'))
  }
  return lieBiao
}

function huoQuXiaoXiTouXiang(xiaoXi: QunXiaoXi): string | null {
  if (xiaoXi.fa_song_zhe_tou_xiang) return xiaoXi.fa_song_zhe_tou_xiang
  if (shiBenRen(xiaoXi)) return 用户仓库.dangQianYongHu?.tou_xiang ?? null
  return null
}

function weiXiaoXi(xiaoXi: QunXiaoXi): 消息 {
  return xiaoXi as unknown as 消息
}

function huoQuQunMeiTiURL(xiaoXi: QunXiaoXi): string | undefined {
  return xiaoXi.mei_ti_url || undefined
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

function wenJianDaXiao(xiaoXi: QunXiaoXi): string {
  const ziJie = xiaoXi.mei_ti_da_xiao_zi_jie ?? 0
  if (ziJie < 1024) return `${ziJie}B`
  if (ziJie < 1024 * 1024) return `${(ziJie / 1024).toFixed(1)}KB`
  return `${(ziJie / 1024 / 1024).toFixed(1)}MB`
}

function qiPaoWaiKeLeiMing(xiaoXi: QunXiaoXi): string | undefined {
  if (xiaoXi.yi_che_hui) return undefined
  if (xiaoXi.lei_xing === 'yuYin') return 'yuyin-waike'
  if (shiChunTuXiaoXi(weiXiaoXi(xiaoXi))) return 'chun-tu-waike'
  if (shiXuYaoKuaiXuanRan(weiXiaoXi(xiaoXi))) return undefined
  if (xiaoXi.lei_xing === 'wenJian') return 'wenjian-waike'
  if (xiaoXi.lei_xing === 'tuPian') return 'tupian-waike'
  if (xiaoXi.lei_xing === 'biaoQingBao') return 'biaoqingbao-waike'
  return undefined
}

function mingChengById(id: string): string {
  const cy = chengYuanLieBiao.value.find(
    (x) => x.bian_hao === id || x.yong_hu_id === id || x.jiao_se_id === id,
  )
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

function huoQuYinYongZhaiYao(muBiao: CaiDanXiaoXi): string {
  return (
    huoQuMeiTiYinYongZhanWei(muBiao.lei_xing) ?? huoQuBiaoZhunYinYongZhaiYao(muBiao)
  )
}

function xiaoXiGunDongRongQi(): HTMLElement | null {
  return xiaoxiQuYuRef.value
}

function yinYong(xiaoXi: QunXiaoXi): void {
  yinYongXiaoXi.value = xiaoXi
  void nextTick(() => juJiaoShuRuKuangMoWei())
}

function quXiaoYinYong(): void {
  yinYongXiaoXi.value = null
}

function juJiaoShuRuKuangMoWei(): void {
  shuRuKuangRef.value?.juJiaoMoWei?.()
}

function shouHuiJianPanJiaoChu(): void {
  const yuanSu = shuRuKuangRef.value?.huoQuYuansu?.()
  if (yuanSu && document.activeElement === yuanSu) yuanSu.blur()
}

function chuangJianYuLanURL(neiRong: Blob): string | null {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null
  const diZhi = URL.createObjectURL(neiRong)
  yuLanURLJi.add(diZhi)
  return diZhi
}

function huiShouYuLanDiZhi(diZhi: string | null): void {
  if (!diZhi) return
  if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(diZhi)
  }
  yuLanURLJi.delete(diZhi)
}

function huiShouYuLanURL(): void {
  for (const diZhi of yuLanURLJi) {
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(diZhi)
    }
  }
  yuLanURLJi.clear()
}

function chaRuShuRuQuWenBen(wenBen: string, guangBiao?: DaiFaGuangBiao | null): void {
  const shengYu = XiaoXiPeiZhi.zuiDaXiaoXiChangDu - shuRuNeiRong.value.length
  if (shengYu <= 0) {
    tiShiWenZi.value = huoQuFanYi('liaoTian', 'xiaoXiNeiRongGuoChang')
    return
  }
  daiFaChaRuWenZi(wenBen.slice(0, shengYu), guangBiao ?? null)
}

function chuLiShuRuQuBianJi(duan: BianJiQiDuan[], xianShiXuanRanIds: string[]): void {
  daiFaTongBuCongBianJiQi(duan, xianShiXuanRanIds)
}

function jiaruDaiFaTuPian(wenJian: File | Blob): void {
  const jieGuo = chaRuDaiFaTuPian(wenJian, 'tupian')
  if (jieGuo.yuanYin === 'chao_xian') {
    tiShiWenZi.value = huoQuFanYi('duoMeiTi', 'kuaiChaoXian')
  }
  const zaiTu = yaSuoTuPiang(wenJian)
    .then((daiFa) => {
      daiHuanDaiFaKuaiWenJian(jieGuo.kuaiId, daiFa)
    })
    .catch(() => {
      tiShiWenZi.value = huoQuFanYi('duoMeiTi', 'yaSuoShiBai')
    })
  dengJiDaiFaYaSuo(zaiTu)
}

function dianJiLuYinQiehuan(): void {
  emojiMianBanZhanKai.value = false
  gengDuoMianBanZhanKai.value = false
  tiJiMianBanKai.value = false
  qieHuanLuYinMoShi()
}

function qieHuanTiJiMianBan(): void {
  tiJiMianBanKai.value = !tiJiMianBanKai.value
  if (tiJiMianBanKai.value) {
    emojiMianBanZhanKai.value = false
    gengDuoMianBanZhanKai.value = false
    guanBiLuYinMoShi()
  }
}

function qieHuanBiaoQingMianBan(): void {
  emojiMianBanZhanKai.value = !emojiMianBanZhanKai.value
  if (emojiMianBanZhanKai.value) {
    gengDuoMianBanZhanKai.value = false
    tiJiMianBanKai.value = false
    guanBiLuYinMoShi()
    shouHuiJianPanJiaoChu()
  }
}

function qieHuanGengDuoMianBan(): void {
  gengDuoMianBanZhanKai.value = !gengDuoMianBanZhanKai.value
  if (gengDuoMianBanZhanKai.value) {
    emojiMianBanZhanKai.value = false
    tiJiMianBanKai.value = false
    guanBiLuYinMoShi()
    shouHuiJianPanJiaoChu()
  }
}

function guanBiSuoYouMianBan(): void {
  emojiMianBanZhanKai.value = false
  gengDuoMianBanZhanKai.value = false
  tiJiMianBanKai.value = false
}

function chuLiMianBanGaoBian(): void {
  if (zaiDiBu.value) gunDongDaoDi()
}

function daKaiXiangCe(): void {
  gengDuoMianBanZhanKai.value = false
  xiangCeInputRef.value?.click()
}

function daKaiWenJianXuanZe(): void {
  gengDuoMianBanZhanKai.value = false
  wenJianInputRef.value?.click()
}

async function chuLiXiangCeXuanZe(shiJian: Event): Promise<void> {
  const shuRu = shiJian.target as HTMLInputElement
  const wenJian = shuRu.files?.[0]
  shuRu.value = ''
  if (!wenJian) return
  jiaruDaiFaTuPian(wenJian)
}

async function chuLiWenJianXuanZe(shiJian: Event): Promise<void> {
  const shuRu = shiJian.target as HTMLInputElement
  const wenJian = shuRu.files?.[0]
  shuRu.value = ''
  if (!wenJian) return
  await shangChuanBingFaSong(wenJian, 'wenjian')
}

async function shangChuanBingFaSong(wenJian: File, leiBie: 'tupian' | 'wenjian'): Promise<void> {
  if (faSongZhong.value) return
  const yunXu = await queRenTuPianShouQuan()
  if (!yunXu) {
    tiShiWenZi.value = huoQuFanYi('duoMeiTi', 'shouQuanWeiKaiQiTiShi')
    return
  }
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

async function faSongBiaoQingBao(biaoQing: BiaoQingXiang): Promise<void> {
  emojiMianBanZhanKai.value = false
  if (faSongZhong.value) return
  const yunXu = await queRenTuPianShouQuan()
  if (!yunXu) {
    tiShiWenZi.value = huoQuFanYi('duoMeiTi', 'shouQuanWeiKaiQiTiShi')
    return
  }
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

function qingKongTiJi(): void {
  tiJiYongHuIds.value = []
  tiJiJiaoSeIds.value = []
  tiJiQuanTiXuanZhong.value = false
}

async function faSongWenBen(): Promise<void> {
  if (faSongZhong.value) return
  const neiRong = shuRuNeiRong.value.trim()
  if (!neiRong && !tiJiQuanTiXuanZhong.value) {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunNeiRongWeiKong')
    return
  }
  faSongZhong.value = true
  tiShiWenZi.value = ''
  const yinYongId = yinYongXiaoXi.value?.id ?? null
  try {
    await 群聊仓库.faSongXiaoXi({
      neiRong,
      tiJiYongHuIds: [...tiJiYongHuIds.value],
      tiJiJiaoSeIds: [...tiJiJiaoSeIds.value],
      tiJiQuanTi: tiJiQuanTiXuanZhong.value,
      beiYongXiaoXiId: yinYongId,
    })
    qingKongDaiFaKuai()
    shuRuNeiRong.value = ''
    qingKongTiJi()
    quXiaoYinYong()
    tiJiMianBanKai.value = false
    shouQiZhanKaiDang()
    await nextTick()
    gunDongDaoDi()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunFaSongShiBai')
  } finally {
    faSongZhong.value = false
  }
}

async function faSongDaiFaTuWen(): Promise<void> {
  if (daiFaKuaiChaoXian()) {
    tiShiWenZi.value = huoQuFanYi('duoMeiTi', 'kuaiChaoXian')
    return
  }
  if (faSongZhong.value) return
  const yunXu = await queRenTuPianShouQuan()
  if (!yunXu) {
    tiShiWenZi.value = huoQuFanYi('duoMeiTi', 'shouQuanWeiKaiQiTiShi')
    return
  }
  faSongZhong.value = true
  tiShiWenZi.value = ''
  await dengDaiDaiFaYaSuoWanCheng()
  const kuai = shouJiDaiFaKuai()
  if (kuai.length === 0) {
    faSongZhong.value = false
    return
  }
  const chuCanKuai: XiaoXiKuaiChuCan[] = []
  for (const xiang of kuai) {
    if (xiang.lei_xing === 'wenzi') {
      const wenBen = xiang.nei_rong.trim()
      if (wenBen === '') continue
      chuCanKuai.push({ lei_xing: 'wenzi', nei_rong: wenBen })
      continue
    }
    if (!xiang.wen_jian) continue
    try {
      const shangChuan = await shangChuanQunMeiTi(
        qunId,
        xiang.wen_jian,
        xiang.mei_ti_lei_bie === BiaoQingBaoMeiTiLeiBie ? 'biaoqingshu' : 'tupian',
      )
      chuCanKuai.push({
        lei_xing: 'tupian',
        mei_ti_id: shangChuan.mediaId,
        mei_ti_url: xiang.yu_lan_url || undefined,
        mei_ti_lei_bie: shangChuan.leiBie || undefined,
        kuan: shangChuan.kuan ?? null,
        gao: shangChuan.gao ?? null,
      })
    } catch {
      tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunShangChuanShiBai')
      faSongZhong.value = false
      return
    }
  }
  const tiJiaoKuai = keTiJiaoKuai(chuCanKuai)
  if (tiJiaoKuai.length === 0) {
    faSongZhong.value = false
    return
  }
  const yinYongId = yinYongXiaoXi.value?.id ?? null
  const shouTuKuai = chuCanKuai.find((x) => x.lei_xing === 'tupian')
  const leiXing = kuaiDaoXiaoXiLeiXing(chuCanKuai)
  const zhengWen = kuaiDaoZhengWen(tiJiaoKuai, {
    leiBieOf: (meiTiId) =>
      chuCanKuai.find((x) => x.mei_ti_id === meiTiId)?.mei_ti_lei_bie ?? undefined,
  })
  try {
    await 群聊仓库.faSongXiaoXi({
      neiRong: zhengWen,
      leiXing,
      meiTiId: shouTuKuai?.mei_ti_id ?? null,
      neiRongKuai: tiJiaoKuai,
      beiYongXiaoXiId: yinYongId,
      tiJiYongHuIds: [...tiJiYongHuIds.value],
      tiJiJiaoSeIds: [...tiJiJiaoSeIds.value],
      tiJiQuanTi: tiJiQuanTiXuanZhong.value,
    })
    qingKongDaiFaKuai()
    shuRuNeiRong.value = ''
    qingKongTiJi()
    quXiaoYinYong()
    tiJiMianBanKai.value = false
    shouQiZhanKaiDang()
    await nextTick()
    gunDongDaoDi()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunFaSongShiBai')
  } finally {
    faSongZhong.value = false
  }
}

async function faSong(): Promise<void> {
  if (faSongZhong.value) return
  if (daiFaYouTuPian.value) {
    await faSongDaiFaTuWen()
    return
  }
  await faSongWenBen()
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
    daiFaGengXinGuangBiao({ kuaiId: '', pianYi: yuanWen.length })
    await nextTick()
    juJiaoShuRuKuangMoWei()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunChongXinBianJiShiBai')
  }
}

function xuanTiJi(cy: QunChengYuan): void {
  const biaoShi = cy.bian_hao
  if (biaoShi) {
    if (cy.cheng_yuan_lei_xing === '用户') {
      if (!tiJiYongHuIds.value.includes(biaoShi)) {
        tiJiYongHuIds.value = [...tiJiYongHuIds.value, biaoShi]
      }
    } else if (!tiJiJiaoSeIds.value.includes(biaoShi)) {
      tiJiJiaoSeIds.value = [...tiJiJiaoSeIds.value, biaoShi]
    }
  }
  const shengYuWen = shuRuNeiRong.value.replace(/@$/, '')
  shuRuNeiRong.value = shengYuWen
  daiFaGengXinGuangBiao({ kuaiId: '', pianYi: shengYuWen.length })
  tiJiMianBanKai.value = false
  void nextTick(() => juJiaoShuRuKuangMoWei())
}

function xuanTiJiQuanTi(): void {
  if (!shiGuanLiYuan.value) {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunTiJiQuanTiWuQuanXian')
    return
  }
  tiJiQuanTiXuanZhong.value = true
  const shengYuWen = shuRuNeiRong.value.replace(/@$/, '')
  shuRuNeiRong.value = shengYuWen
  daiFaGengXinGuangBiao({ kuaiId: '', pianYi: shengYuWen.length })
  tiJiMianBanKai.value = false
  void nextTick(() => juJiaoShuRuKuangMoWei())
}

function yiChuTiJi(id: string): void {
  tiJiYongHuIds.value = tiJiYongHuIds.value.filter((x) => x !== id)
  tiJiJiaoSeIds.value = tiJiJiaoSeIds.value.filter((x) => x !== id)
}

function dianJiTouXiang(xiaoXi: QunXiaoXi): void {
  if (xiaoXi.fa_song_zhe_lei_xing !== 'jiaose' && xiaoXi.fa_song_zhe_lei_xing !== 'yonghu') return
  const chengYuan = chengYuanLieBiao.value.find(
    (cy) =>
      (xiaoXi.fa_song_zhe_bian_hao && cy.bian_hao === xiaoXi.fa_song_zhe_bian_hao) ||
      cy.yong_hu_id === xiaoXi.fa_song_zhe_id ||
      cy.jiao_se_id === xiaoXi.fa_song_zhe_id,
  )
  const biaoHao = xiaoXi.fa_song_zhe_bian_hao || chengYuan?.bian_hao || ''
  if (biaoHao) {
    void router.push(`/dui-xiang-xin-xi/${encodeURIComponent(biaoHao)}`)
  }
}

function jinRuQunZiLiao(): void {
  void router.push(`/qun/${encodeURIComponent(qunId)}/zi-liao`)
}

function fanHuiQunLieBiao(): void {
  void router.push({ path: '/hao-you', query: { mianban: 'qun' } })
}

function guanBiDingShiQi(): void {
  if (changAnDingShiQi) {
    clearTimeout(changAnDingShiQi)
    changAnDingShiQi = null
  }
  changAnDengDai = null
}

function guanBiCaiDan(): void {
  dangQianCaiDanXiang.value = []
  dangQianJiDian.value = null
  dangQianCaiDanXiaoXi.value = null
}

function quShiJianDian(shiJian: MouseEvent | TouchEvent): { x: number; y: number } {
  if ('touches' in shiJian) {
    const dian = shiJian.touches[0] ?? shiJian.changedTouches?.[0]
    return { x: dian ? dian.clientX : 0, y: dian ? dian.clientY : 0 }
  }
  return { x: shiJian.clientX, y: shiJian.clientY }
}

function shengChengCaiDanXiang(xiaoXi: QunXiaoXi): XiaoXiCaiDanXiang[] {
  if (xiaoXi.yi_che_hui || xiaoXi.shi_xi_tong) return []
  const xiang: XiaoXiCaiDanXiang[] = []
  if (xiaoXi.nei_rong.trim() !== '') xiang.push('fuZhi')
  xiang.push('yinYong')
  if (keCheHui(xiaoXi)) xiang.push('cheHui')
  return xiang
}

function daKaiCaiDan(xiaoXi: QunXiaoXi, shiJian: MouseEvent | TouchEvent): void {
  const xiang = shengChengCaiDanXiang(xiaoXi)
  if (xiang.length === 0) return
  if ('touches' in shiJian && Date.now() - chuMoTongDaoShiKe < LiaoTianYouJianCaiDanPeiZhi.youJianQuChongHaoMiao) {
    return
  }
  guanBiDingShiQi()
  dangQianCaiDanXiaoXi.value = xiaoXi
  dangQianJiDian.value = quShiJianDian(shiJian)
  dangQianCaiDanXiang.value = xiang
}

function chuMoKaiShi(xiaoXi: QunXiaoXi, shiJian: TouchEvent): void {
  if (shengChengCaiDanXiang(xiaoXi).length === 0) return
  guanBiDingShiQi()
  const dian = quShiJianDian(shiJian)
  changAnDengDai = { xiaoXi, x: dian.x, y: dian.y }
  changAnDingShiQi = setTimeout(() => {
    changAnDingShiQi = null
    const dengDai = changAnDengDai
    changAnDengDai = null
    if (!dengDai) return
    chuMoTongDaoShiKe = Date.now()
    const xiang = shengChengCaiDanXiang(dengDai.xiaoXi)
    if (xiang.length === 0) return
    dangQianCaiDanXiaoXi.value = dengDai.xiaoXi
    dangQianJiDian.value = { x: dengDai.x, y: dengDai.y }
    dangQianCaiDanXiang.value = xiang
  }, LiaoTianYouJianCaiDanPeiZhi.changAnChuFaHaoMiao)
}

function chuMoJieShu(): void {
  guanBiDingShiQi()
}

function chuMoYiDongQuXiao(shiJian: TouchEvent): void {
  if (!changAnDingShiQi || !changAnDengDai) return
  const dian = quShiJianDian(shiJian)
  const pianYi = Math.hypot(dian.x - changAnDengDai.x, dian.y - changAnDengDai.y)
  if (pianYi > 10) guanBiDingShiQi()
}

function zhiXingCaiDanXiang(xiang: XiaoXiCaiDanXiang): void {
  const xiaoXi = dangQianCaiDanXiaoXi.value
  guanBiCaiDan()
  if (!xiaoXi) return
  if (xiang === 'fuZhi') {
    void fuZhiWenBen(xiaoXi.nei_rong || '')
    return
  }
  if (xiang === 'yinYong') {
    yinYong(xiaoXi)
    return
  }
  if (xiang === 'cheHui') {
    void cheHui(xiaoXi)
  }
}

const quanBuTuPianDiZhi = computed<string[]>(() => {
  const diZhi: string[] = []
  for (const xiaoXi of xiaoXiLieBiao.value) {
    if (xiaoXi.yi_che_hui || xiaoXi.shi_xi_tong) continue
    for (const kuai of huoQuXianShiKuai(weiXiaoXi(xiaoXi))) {
      if (kuai.lei_xing === 'tupian' && kuai.mei_ti_url) diZhi.push(kuai.mei_ti_url)
    }
    if (
      !shiXuYaoKuaiXuanRan(weiXiaoXi(xiaoXi)) &&
      ['tuPian', 'biaoQingBao'].includes(xiaoXi.lei_xing)
    ) {
      const meiTiURL = huoQuQunMeiTiURL(xiaoXi)
      if (meiTiURL) diZhi.push(meiTiURL)
    }
  }
  return diZhi
})

function daKaiTuPianYuLan(diZhi?: string | null): void {
  if (!diZhi) return
  const quanBu = quanBuTuPianDiZhi.value
  const suoYin = quanBu.indexOf(diZhi)
  yuLanTuPianLieBiao.value = suoYin >= 0 ? quanBu : [diZhi]
  yuLanXiaBiao.value = suoYin >= 0 ? suoYin : 0
}

function guanBiTuPianYuLan(): void {
  yuLanXiaBiao.value = null
}

function chuLiGongGaoZiDongTanChuang(): void {
  const zhiDing = zhiDingGongGao.value
  if (!zhiDing) return
  if (yiZiDongZhanShiGongGao.has(zhiDing.id)) return
  yiZiDongZhanShiGongGao.add(zhiDing.id)
  gongGaoDuiHuaKai.value = true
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

watch(shuRuNeiRong, (zhi) => {
  if (zhi.endsWith('@')) tiJiMianBanKai.value = true
})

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
  void 设置仓库.jiaZai()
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
  guanBiDingShiQi()
  guanBiCaiDan()
  tingZhiYinPinBoFang()
  qingLiLuYinZiYuan()
  huiShouYuLanURL()
  yinXiaBiaoQingTiShi()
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
.liaotian-yemian {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-height: 0;
  height: calc(100% + 10vh);
  margin-block: -5vh;
  width: 100%;
  overflow: hidden;
  background: var(--beijing-zhuse);
  color: var(--wenben-zhuse);
}

.liaotian-dingbu {
  grid-row: 1 / 2;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.liaotian-yemian > .kong-tai {
  grid-row: 2 / 3;
  align-self: center;
  justify-self: center;
}

.qun-ding-bu-nei {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-6);
  min-width: 0;
  padding: var(--tishi-dai-neidian-shang-xia) var(--tishi-dai-neidian-zuo-you);
  background: var(--beijing-ciuse);
  color: var(--wenben-ciuse);
  font-size: var(--tishi-dai-zihao);
  line-height: 1.4;
}

.qun-ding-bu-touxiang {
  flex: none;
  display: inline-flex;
  width: 18px;
  height: 18px;
  overflow: hidden;
  border-radius: 4px;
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
  gap: var(--jiange-1);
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
  display: inline-flex;
  align-items: baseline;
  gap: var(--jiange-6);
  min-width: 0;
}

.qun-ding-bu-ming {
  margin: 0;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--tishi-dai-zihao);
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.qun-ding-bu-fu {
  flex: none;
  font-size: 11px;
  color: var(--wenben-tishi);
}

.qun-zhengzai-shuru {
  min-width: 0;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--wenben-tishi);
}

.qun-zi-liao-an {
  flex: none;
  padding: var(--jiange-1) var(--jiange-6);
  border: 0.5px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: 11px;
  line-height: 1.5;
  cursor: pointer;
  touch-action: manipulation;
}

.qun-zi-liao-an:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: 2px;
}

.qun-gonggao-tiao {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  padding: var(--jiange-6) var(--jiange-12);
  border-bottom: 0.5px solid var(--shuru-quyu-biankuang);
  background: color-mix(in srgb, var(--zhuse) 8%, var(--beijing-ciuse));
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
  color: var(--zhuse);
  font-size: 12px;
  font-weight: 600;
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
  padding: var(--jiange-2) var(--jiange-10);
  border: none;
  border-radius: 999px;
  background: var(--zhuse);
  color: var(--fasong-anniu-wenben);
  font-size: 12px;
  cursor: pointer;
}

.qun-gonggao-yi-que {
  flex: none;
  font-size: 12px;
  color: var(--chenggong-yanse);
}

.xiaoxi-quyu {
  grid-row: 2 / 3;
  --liaotian-gundong-tiao: rgba(110, 110, 110, 0.85);
  --liaotian-gundong-tiao-hover: rgba(80, 80, 80, 0.95);
  --liaotian-gundong-tiao-track: rgba(140, 140, 140, 0.16);
  overflow-y: auto;
  overflow-x: hidden;
  min-height: 0;
  -webkit-overflow-scrolling: touch;
  scroll-padding-bottom: calc(var(--jiange-zhong) + var(--jiange-4));
  scrollbar-gutter: stable;
}

.xiaoxi-quyu::-webkit-scrollbar-track {
  background: var(--liaotian-gundong-tiao-track);
}

.xiaoxi-quyu::-webkit-scrollbar-thumb {
  background: var(--liaotian-gundong-tiao);
  border-radius: 4px;
}

.xiaoxi-quyu::-webkit-scrollbar-thumb:hover {
  background: var(--liaotian-gundong-tiao-hover);
}

.xiaoxi-liebiao {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin-top: auto;
}

.qun-gengzao-an {
  display: block;
  margin: var(--jiange-6) auto;
  padding: var(--jiange-4) var(--jiange-12);
  border: 0.5px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: 12px;
  cursor: pointer;
}

.xitong-neirong {
  font-size: var(--ziti-xiao);
  color: var(--wenben-tishi);
  text-align: center;
  padding: var(--jiange-4) 0;
}

.qun-tiji-qianzhui {
  color: var(--zhuse);
  font-weight: 500;
  margin-right: var(--jiange-4);
}

.weixin-shuru {
  grid-row: 3 / 4;
  min-width: 0;
  background: var(--shuru-quyu-beijing);
  border-top: 0.5px solid var(--shuru-quyu-biankuang);
  padding: var(--jiange-xiao) var(--jiange-10) calc(var(--jiange-xiao) + var(--anquan-quyu-xia));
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
  border: 0.5px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: var(--beijing-kaopian);
  font-size: 12px;
  color: var(--wenben-zhuse);
}

.qun-tiji-shan {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--wenben-tishi);
  line-height: 1;
  cursor: pointer;
}

.qun-tiji-mianban {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-4);
  max-height: 140px;
  overflow-y: auto;
  padding: var(--jiange-6);
  border: 0.5px solid var(--biankuang-yanse);
  border-radius: 10px;
  background: var(--beijing-kaopian);
}

.qun-tiji-xiangmu {
  padding: var(--jiange-4) var(--jiange-10);
  border: 0.5px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: var(--beijing-qianse);
  color: var(--wenben-zhuse);
  font-size: 12px;
  cursor: pointer;
}

.qun-tiji-xiangmu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: 2px;
}

.fasong-tishi {
  margin: var(--jiange-6) var(--jiange-2) 0;
  font-size: 12px;
  color: var(--cuowu-yanse);
}

.qun-tishi {
  margin: var(--jiange-4) 0 0;
}

.yincang-wenjian-shuru {
  display: none;
}

.xin-xiaoxi-fubiao {
  position: absolute;
  right: var(--jiange-zhong);
  bottom: calc(72px + var(--anquan-quyu-xia));
  z-index: var(--ceng-caidan);
  padding: var(--jiange-6) var(--jiange-12);
  border: 0.5px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: var(--daohanglan-beijing);
  color: var(--zhuse);
  font-size: 12px;
  box-shadow: 0 2px 8px var(--yinying-yanse);
  cursor: pointer;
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
  border: 0.5px solid var(--biankuang-yanse);
  border-radius: 10px;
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
  background: color-mix(in srgb, var(--zhuse) 14%, transparent);
  color: var(--zhuse);
  font-size: 10px;
  line-height: 1.5;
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
  background: var(--zhuse);
  color: var(--fasong-anniu-wenben);
  font-size: 12px;
  cursor: pointer;
}

.qun-gonggao-que-ren-an:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.xiaoxi-guodu-enter-active {
  transition: all var(--dongxiao-man) var(--quxian-biao-zhun);
}

.xiaoxi-guodu-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.xin-xiao-xi-fu-biao-enter-active,
.xin-xiao-xi-fu-biao-leave-active {
  transition:
    opacity var(--dongxiao-man) var(--quxian-biao-zhun),
    transform var(--dongxiao-man) var(--quxian-tan-chu);
}

.xin-xiao-xi-fu-biao-enter-from,
.xin-xiao-xi-fu-biao-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (prefers-reduced-motion: reduce) {
  .xiaoxi-guodu-enter-active,
  .xin-xiao-xi-fu-biao-enter-active,
  .xin-xiao-xi-fu-biao-leave-active {
    transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
  }

  .xiaoxi-guodu-enter-from,
  .xin-xiao-xi-fu-biao-enter-from,
  .xin-xiao-xi-fu-biao-leave-to {
    transform: none;
  }
}

@media (max-width: 767px) {
  .liaotian-yemian {
    height: calc(100% + 2 * var(--jiange-da));
    margin-block: calc(-1 * var(--jiange-da));
  }
}

@media (max-width: 640px) {
  .qun-ding-bu-ming {
    max-width: 140px;
  }

  .qun-zhengzai-shuru {
    max-width: 96px;
  }

  .qun-zi-liao-an {
    padding: var(--jiange-1) var(--jiange-4);
  }
}
</style>
