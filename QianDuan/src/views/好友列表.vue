<template>
  <div
    ref="yeGen"
    class="hao-you-ye"
    data-testid="hao-you-ye"
    :style="{ '--hao-you-ding-bu-gao': `${dingBuGao}px` }"
    @scroll.passive="gengXinDingBuFuGai"
  >
    <header ref="dingBu" class="hao-you-ding-bu" :class="{ 'ding-bu-fu-gai': dingBuFuGai }">
      <div class="biao-ti-hang">
        <h1 class="ye-biao-ti">{{ huoQuFanYi('haoYou', 'yeMianBiaoTi') }}</h1>
        <p class="ji-shu">{{ zongShuWenZi }}</p>
        <button
          class="shua-xin-anniu"
          type="button"
          :aria-label="huoQuFanYi('haoYou', 'shuaXinHaoYou')"
          :disabled="shuaXinZhong"
          @click="shuaXinLieBiao"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M20 12a8 8 0 1 1-2.4-5.7" />
            <path d="M20 4v5h-5" />
          </svg>
        </button>
      </div>

      <div class="hao-you-tab-hang" role="tablist">
        <button
          class="hao-you-tab-an"
          :class="{ 'hao-you-tab-an--xuan': dangQianTab === 'haoYou' }"
          type="button"
          role="tab"
          data-testid="hao-you-tab-hao-you"
          :aria-selected="dangQianTab === 'haoYou'"
          @click="qieHuanTab('haoYou')"
        >
          {{ huoQuFanYi('qunLiao', 'haoYouTab') }}
        </button>
        <button
          class="hao-you-tab-an"
          :class="{ 'hao-you-tab-an--xuan': dangQianTab === 'qun' }"
          type="button"
          role="tab"
          data-testid="hao-you-tab-qun"
          :aria-selected="dangQianTab === 'qun'"
          @click="qieHuanTab('qun')"
        >
          {{ huoQuFanYi('qunLiao', 'qunLiaoTab') }}
          <span v-if="qunWeiDuZongShu > 0" class="hao-you-tab-jiaobiao" aria-hidden="true">{{ weiDuFengDing(qunWeiDuZongShu) }}</span>
        </button>
      </div>

      <div v-if="dangQianTab === 'haoYou'" class="hao-you-sou-suo">
        <span class="hao-you-sou-suo-tu" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.6-3.6" />
          </svg>
        </span>
        <input
          ref="souSuoShuRu"
          v-model="guanJianZi"
          class="hao-you-sou-suo-shu-ru"
          type="search"
          autocomplete="off"
          maxlength="50"
          data-testid="hao-you-sou-suo"
          :placeholder="huoQuFanYi('haoYou', 'zhaoRenZhanWei')"
          :aria-label="huoQuFanYi('haoYou', 'zhaoRenZhanWei')"
          @keydown.enter="zhiXingQuanZhanSouSuo"
        />
        <button
          v-if="guanJianZi"
          class="hao-you-sou-suo-qing"
          type="button"
          :aria-label="huoQuFanYi('haoYou', 'qingKongSouSuo')"
          @click="qingKongGuanJianZi"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <path d="M7 7l10 10M17 7L7 17" />
          </svg>
        </button>
      </div>
      <div v-else class="hao-you-sou-suo qun-sou-suo">
        <span class="hao-you-sou-suo-tu" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.6-3.6" />
          </svg>
        </span>
        <input
          v-model="qunSouSuoZi"
          class="hao-you-sou-suo-shu-ru"
          type="search"
          inputmode="numeric"
          autocomplete="off"
          maxlength="9"
          data-testid="qun-sou-suo"
          :placeholder="huoQuFanYi('qunLiao', 'souSuoQunHaoZhanWei')"
          :aria-label="huoQuFanYi('qunLiao', 'souSuoQunHao')"
          @keydown.enter="zhiXingQunSouSuo"
        />
        <button
          v-if="qunSouSuoZi"
          class="hao-you-sou-suo-qing"
          type="button"
          :aria-label="huoQuFanYi('haoYou', 'qingKongSouSuo')"
          @click="qingKongQunSouSuo"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <path d="M7 7l10 10M17 7L7 17" />
          </svg>
        </button>
        <button
          class="qun-sou-suo-an"
          type="button"
          data-testid="qun-sou-suo-an"
          :disabled="qunSouSuoZhong"
          @click="zhiXingQunSouSuo"
        >
          {{ qunSouSuoZhong ? huoQuFanYi('qunLiao', 'souSuoZhong') : huoQuFanYi('qunLiao', 'souSuo') }}
        </button>
      </div>
    </header>

    <RequestError
      v-if="qianTaiCuoWuZhi"
      :cuo-wu="qianTaiCuoWuZhi"
      :zhong-zai="qianTaiZhuangTai === 'loading'"
      @chong-shi="chongShi"
    />

    <p v-if="caoZuoTiShi" class="cao-zuo-ti-shi" role="status">{{ caoZuoTiShi }}</p>

    <nav v-if="dangQianTab === 'haoYou'" class="ru-kou-qu" :aria-label="huoQuFanYi('haoYou', 'haoYouZongLan')">
      <button
        class="ru-kou-ka"
        type="button"
        data-testid="hao-you-xin-de-peng-you"
        @click="qieHuanMianBan('shenQing')"
      >
        <span class="ru-kou-tu" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
        <span class="ru-kou-wen-zi">
          <span class="ru-kou-biao-ti">{{ huoQuFanYi('haoYou', 'xinDePengYouRuKou') }}</span>
          <span class="ru-kou-shuo-ming">{{ xinPengYouShuoMing }}</span>
        </span>
        <span v-if="shouDaoLieBiao.length" class="hong-dian" aria-hidden="true">{{ hongDianShu }}</span>
      </button>

      <button
        class="ru-kou-ka"
        type="button"
        data-testid="hao-you-tong-zhi-ru-kou"
        @click="jinRuTongZhi"
      >
        <span class="ru-kou-tu" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9z" />
            <path d="M10 19a2 2 0 0 0 4 0" />
          </svg>
        </span>
        <span class="ru-kou-wen-zi">
          <span class="ru-kou-biao-ti">{{ huoQuFanYi('haoYou', 'haoYouTongZhiRuKou') }}</span>
          <span class="ru-kou-shuo-ming">{{ tongZhiShuoMing }}</span>
        </span>
        <span v-if="通知仓库.weiDuShu > 0" class="hong-dian" aria-hidden="true">{{ tongZhiHongDian }}</span>
      </button>

      <button
        class="ru-kou-ka"
        type="button"
        data-testid="hao-you-hei-ming-dan-ru-kou"
        @click="dianJiHeiMingDan"
      >
        <span class="ru-kou-tu" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="12" r="8" />
            <path d="M6.5 6.5l11 11" />
          </svg>
        </span>
        <span class="ru-kou-wen-zi">
          <span class="ru-kou-biao-ti">{{ huoQuFanYi('haoYou', 'heiMingDan') }}</span>
          <span class="ru-kou-shuo-ming">{{ heiMingDanShuoMing }}</span>
        </span>
      </button>
    </nav>

    <Transition name="hao-you-mian-ban" mode="out-in">
    <section v-if="zhengZaiSouSuo" class="mian-ban" data-testid="hao-you-sou-suo-mian-ban">
      <h2 class="fen-ku-biao-ti">{{ huoQuFanYi('haoYou', 'souSuoJieGuoBiaoJi') }}</h2>

      <ul v-if="benDiJieGuo.length" class="lie-biao">
        <HaoYouTiao
          v-for="haoYou in benDiJieGuo"
          :key="haoYou.id"
          :hao-you-id="haoYou.id"
          :ming-cheng="xianShiMing(haoYou)"
          :tou-xiang="haoYou.tou_xiang"
          :qian-ming="qianMingWen(haoYou)"
          :bei-zhu="beiZhuWen(haoYou)"
          :huo-yue-tai="huoYueTai(haoYou.id)"
          :huo-yue-wen-zi="huoYueWenZi(haoYou.id)"
          :zui-jin-zhai-yao="zuiJinZhaiYao(haoYou.id)"
          :zui-jin-shi-jian="zuiJinShiJian(haoYou.id)"
          @jin-ru="jinRuLiaoTian"
          @da-kai-zi-liao="daKaiZiLiaoKa"
          @bao-cun-bei-zhu="baoCunBeiZhu"
          @shan-chu="shanChu"
        />
      </ul>
      <p v-else class="wu-jie-guo">{{ huoQuFanYi('haoYou', 'benDiWuPiPei') }}</p>

      <button class="quan-zhan-anniu" type="button" :disabled="souSuoZhong" @click="zhiXingQuanZhanSouSuo">
        {{ souSuoZhong ? huoQuFanYi('haoYou', 'quanZhanSouSuoZhong') : huoQuFanYi('haoYou', 'quanZhanSouSuo') }}
      </button>

      <p v-if="souSuoWuJieGuo" class="wu-jie-guo">{{ huoQuFanYi('haoYou', 'quanZhanWuJieGuo') }}</p>

      <ul v-if="souSuoJieGuo.length" class="jie-guo-lie-biao" :aria-label="huoQuFanYi('haoYou', 'quanZhanJieGuoBiaoJi')">
        <li v-for="yongHu in souSuoJieGuo" :key="yongHu.id" class="jie-guo-tiao">
          <button class="zhi-liao-anniu" type="button" :aria-label="huoQuFanYi('haoYou', 'ziLiaoKa')" @click="daKaiZiLiaoKa(yongHu.id)">
            <span class="zhi-liao-tou-xiang">
              <TouXiang :tou-xiang="yongHu.tou_xiang" :mo-ren-zi="(yongHu.ni_cheng || yongHu.yong_hu_ming || '?').slice(0, 1)" />
            </span>
          </button>
          <span class="jie-guo-wen-zi">
            <span class="jie-guo-ming">{{ yongHu.ni_cheng || yongHu.yong_hu_ming || yongHu.shou_ji_hao }}</span>
            <span class="jie-guo-fu">{{ yongHu.qian_ming || huoQuFanYi('haoYou', 'zanWuQianMing') }}</span>
          </span>
          <button
            class="zhu-anniu"
            type="button"
            data-testid="tian-jia-hao-you-anniu"
            :disabled="yongHu.shi_hao_you || zhengZaiShenQing === yongHu.id"
            @click="dianJiTianJia(yongHu)"
          >
            {{ yongHu.shi_hao_you ? huoQuFanYi('haoYou', 'yiShiHaoYou') : huoQuFanYi('haoYou', 'tianJiaHaoYou') }}
          </button>
        </li>
      </ul>
    </section>

    <section v-else-if="dangQianMianBan === 'shenQing'" class="mian-ban" data-testid="hao-you-shen-qing-mian-ban">
      <div class="mian-ban-tou">
        <button class="fan-hui-anniu" type="button" @click="qieHuanMianBan('haoYou')">
          <span aria-hidden="true">←</span>
          <span>{{ huoQuFanYi('haoYou', 'fanHuiHaoYouLieBiao') }}</span>
        </button>
        <h2 class="mian-ban-biao-ti">{{ huoQuFanYi('haoYou', 'xinDePengYouRuKou') }}</h2>
      </div>

      <h3 class="fen-ku-biao-ti">{{ huoQuFanYi('haoYou', 'shouDaoShenQing') }}</h3>
      <p v-if="haoYouCangKu.shenQingCuoWu" class="cuo-wu-ti-shi" role="status">
        {{ huoQuFanYi('haoYou', 'shenQingJiaZaiShiBai') }}
      </p>
      <HaoYouKongTai
        v-else-if="!shouDaoLieBiao.length"
        :biao-ti="huoQuFanYi('haoYou', 'zanWuShenQing')"
        :ti-shi="huoQuFanYi('haoYou', 'zanWuShenQingTiShi')"
      />
      <TransitionGroup v-else tag="ul" name="hao-you-lie-biao" class="shen-qing-lie-biao">
        <li v-for="shenQing in shouDaoLieBiao" :key="shenQing.id" class="shen-qing-tiao">
          <button class="zhi-liao-anniu" type="button" :aria-label="huoQuFanYi('haoYou', 'ziLiaoKa')" @click="daKaiZiLiaoKa(shenQing.shen_qing_zhe_id || shenQing.id)">
            <span class="zhi-liao-tou-xiang">
              <TouXiang :tou-xiang="shenQing.tou_xiang" :mo-ren-zi="(shenQing.ni_cheng || shenQing.yong_hu_ming || '?').slice(0, 1)" />
            </span>
          </button>
          <span class="jie-guo-wen-zi">
            <span class="jie-guo-ming">{{ shenQing.ni_cheng || shenQing.yong_hu_ming || huoQuFanYi('haoYou', 'weiMingMing') }}</span>
            <span v-if="shenQing.yan_zheng_xiao_xi" class="jie-guo-fu shen-qing-yan-zheng">{{ shenQing.yan_zheng_xiao_xi }}</span>
            <span v-if="shenQing.yan_zheng_zhuang_tai === 'dai_ren_gong'" class="jie-guo-fu shen-qing-dai-rengong">
              {{ huoQuFanYi('haoYou', 'wenTiYanZhengWeiTongGuo') }}
            </span>
            <span class="jie-guo-fu">{{ huoQuFanYi('haoYou', 'shenQingDaiChuLi') }}</span>
          </span>
          <span class="shen-qing-anniu-zu">
            <button class="zhu-anniu" type="button" @click="jieShou(shenQing.id)">{{ huoQuFanYi('haoYou', 'jieShou') }}</button>
            <button class="ci-anniu" type="button" @click="juJue(shenQing.id)">{{ huoQuFanYi('haoYou', 'juJue') }}</button>
          </span>
        </li>
      </TransitionGroup>

      <h3 class="fen-ku-biao-ti">{{ huoQuFanYi('haoYou', 'faChuShenQing') }}</h3>
      <p v-if="haoYouCangKu.shenQingCuoWu" class="cuo-wu-ti-shi" role="status">
        {{ huoQuFanYi('haoYou', 'shenQingJiaZaiShiBai') }}
      </p>
      <HaoYouKongTai
        v-else-if="!faChuLieBiao.length"
        :biao-ti="huoQuFanYi('haoYou', 'zanWuFaChuShenQing')"
        :ti-shi="huoQuFanYi('haoYou', 'zanWuFaChuShenQingTiShi')"
      />
      <TransitionGroup v-else tag="ul" name="hao-you-lie-biao" class="shen-qing-lie-biao">
        <li v-for="shenQing in faChuLieBiao" :key="shenQing.id" class="shen-qing-tiao">
          <button class="zhi-liao-anniu" type="button" :aria-label="huoQuFanYi('haoYou', 'ziLiaoKa')" @click="daKaiZiLiaoKa(shenQing.jie_shou_zhe_id || shenQing.id)">
            <span class="zhi-liao-tou-xiang">
              <TouXiang :tou-xiang="shenQing.tou_xiang" :mo-ren-zi="(shenQing.ni_cheng || shenQing.yong_hu_ming || '?').slice(0, 1)" />
            </span>
          </button>
          <span class="jie-guo-wen-zi">
            <span class="jie-guo-ming">{{ shenQing.ni_cheng || shenQing.yong_hu_ming || huoQuFanYi('haoYou', 'weiMingMing') }}</span>
            <span v-if="shenQing.yan_zheng_zhuang_tai === 'dai_yan_zheng'" class="jie-guo-fu shen-qing-dai-chongshi" data-testid="fa-chu-dai-chongshi">
              {{ huoQuFanYi('haoYou', 'yanZhengDaiChongShi') }}
            </span>
            <span v-else class="jie-guo-fu">{{ huoQuFanYi('haoYou', 'yiFaSongDengDai') }}</span>
          </span>
          <button
            v-if="shenQing.yan_zheng_zhuang_tai === 'dai_yan_zheng'"
            class="ci-anniu"
            type="button"
            data-testid="fa-chu-chong-shi"
            @click="chongShiWenTiYanZheng(shenQing)"
          >
            {{ huoQuFanYi('haoYou', 'chongShi') }}
          </button>
        </li>
      </TransitionGroup>
    </section>

    <section v-else-if="dangQianMianBan === 'heiMingDan'" class="mian-ban" data-testid="hao-you-hei-ming-dan-mian-ban">
      <div class="mian-ban-tou">
        <button class="fan-hui-anniu" type="button" @click="qieHuanMianBan('haoYou')">
          <span aria-hidden="true">←</span>
          <span>{{ huoQuFanYi('haoYou', 'fanHuiHaoYouLieBiao') }}</span>
        </button>
        <h2 class="mian-ban-biao-ti">{{ huoQuFanYi('haoYou', 'heiMingDan') }}</h2>
      </div>

      <p v-if="haoYouCangKu.heiMingDanCuoWu" class="cuo-wu-ti-shi" role="status">
        {{ huoQuFanYi('haoYou', 'heiMingDanJiaZaiShiBai') }}
      </p>
      <HaoYouKongTai
        v-else-if="!heiMingDanLieBiao.length"
        :biao-ti="huoQuFanYi('haoYou', 'heiMingDan')"
        :ti-shi="huoQuFanYi('haoYou', 'heiMingDanShuoMing')"
      />
      <ul v-else class="lie-biao">
        <li v-for="xiang in heiMingDanLieBiao" :key="xiang.id" class="shen-qing-tiao">
          <span class="zhi-liao-tou-xiang">
            <TouXiang :tou-xiang="xiang.tou_xiang" :mo-ren-zi="(xiang.ni_cheng || xiang.yong_hu_ming || '?').slice(0, 1)" />
          </span>
          <span class="jie-guo-wen-zi">
            <span class="jie-guo-ming">{{ xiang.ni_cheng || xiang.yong_hu_ming || huoQuFanYi('haoYou', 'weiMingMing') }}</span>
          </span>
          <button class="ci-anniu" type="button" @click="yiChuLaHei(xiang.id)">
            {{ huoQuFanYi('haoYou', 'yiChuLaHei') }}
          </button>
        </li>
      </ul>
    </section>

    <section v-else-if="dangQianMianBan === 'qun'" class="mian-ban" data-testid="hao-you-qun-mian-ban">
      <div class="qun-mian-ban-caozuo">
        <button class="zhu-anniu" type="button" data-testid="qun-chuangjian-rukou" @click="daKaiChuangJianQun">
          {{ huoQuFanYi('qunLiao', 'chuangJianQunLiao') }}
        </button>
        <button class="ci-anniu" type="button" data-testid="qun-jiaru-rukou" @click="daKaiJiaRuQun">
          {{ huoQuFanYi('qunLiao', 'jiaRuQunLiao') }}
        </button>
      </div>

      <p v-if="qunSouSuoCuoWu" class="cuo-wu-ti-shi" role="status">{{ qunSouSuoCuoWu }}</p>

      <section v-if="qunSouSuoJieGuo" class="qun-sou-suo-jie-guo" data-testid="qun-sou-suo-jie-guo">
        <h2 class="fen-ku-biao-ti">{{ huoQuFanYi('qunLiao', 'qunSouSuoJieGuo') }}</h2>
        <div class="qun-ka-pian">
          <span class="qun-ka-touxiang">
            <img
              v-if="qunSouSuoJieGuo.tou_xiang"
              class="qun-tiao-touxiang-tu"
              :src="qunSouSuoJieGuo.tou_xiang"
              :alt="huoQuFanYi('qunLiao', 'qunTouXiangJiuGongGe')"
            />
            <span v-else class="qun-ka-touxiang-zhan">{{ qunSouSuoJieGuo.ming_cheng.slice(0, 1) }}</span>
          </span>
          <div class="qun-ka-wen">
            <p class="qun-ka-ming">{{ qunSouSuoJieGuo.ming_cheng }}</p>
            <p class="qun-ka-fu">
              {{ huoQuFanYi('qunLiao', 'qunHao') }} {{ qunSouSuoJieGuo.qun_hao }} ·
              {{ huoQuFanYi('qunLiao', 'qunChengYuanShu').replace('{shu}', String(qunSouSuoJieGuo.cheng_yuan_shu)) }}
            </p>
            <p class="qun-ka-fu">{{ qunJiaQunFangShiWenZi(qunSouSuoJieGuo.jia_qun_fang_shi) }}</p>
            <p v-if="qunSouSuoJieGuo.jian_jie" class="qun-ka-jianjie">{{ qunSouSuoJieGuo.jian_jie }}</p>
          </div>
          <button
            class="zhu-anniu"
            type="button"
            data-testid="qun-sousuo-jiaru"
            :disabled="!keJiaRuQun(qunSouSuoJieGuo)"
            @click="dianJiJiaRuQun(qunSouSuoJieGuo)"
          >
            {{ qunJiaRuAnWenZi(qunSouSuoJieGuo) }}
          </button>
        </div>
      </section>

      <p v-if="qunCangKu.cuoWu" class="cuo-wu-ti-shi" role="status">{{ huoQuFanYi('qunLiao', 'jiaZaiShiBai') }}</p>
      <HaoYouKongTai
        v-else-if="!qunPaiXuLieBiao.length"
        :biao-ti="huoQuFanYi('qunLiao', 'zanWuQunLiao')"
        :ti-shi="huoQuFanYi('qunLiao', 'zanWuQunLiaoTiShi')"
      />
      <ul v-else class="qun-lie-biao" data-testid="qun-lie-biao">
        <li v-for="qun in qunPaiXuLieBiao" :key="qun.id" class="qun-tiao">
          <button class="qun-tiao-an" type="button" :data-testid="`qun-tiao-${qun.id}`" @click="jinRuQunLiao(qun.id)">
            <span class="qun-tiao-touxiang">
              <img
                v-if="qun.tou_xiang"
                class="qun-tiao-touxiang-tu"
                :src="qun.tou_xiang"
                :alt="huoQuFanYi('qunLiao', 'qunTouXiangJiuGongGe')"
              />
              <span v-else class="qun-touxiang-jiugong">
                <span v-for="(si, suoYin) in qunTouXiangQianSi(qun)" :key="suoYin" class="qun-touxiang-ge">
                  <img v-if="si" class="qun-touxiang-ge-tu" :src="si" alt="" />
                  <span v-else class="qun-touxiang-ge-kong" aria-hidden="true"></span>
                </span>
              </span>
            </span>
            <span class="qun-tiao-wen">
              <span class="qun-tiao-ming-hang">
                <span class="qun-tiao-ming">{{ qun.ming_cheng }}</span>
                <span v-if="qun.wo_jiao_se === '群主'" class="qun-tiao-biaoji">{{ huoQuFanYi('qunLiao', 'qunQunZhuBiaoJi') }}</span>
                <span v-else-if="qun.wo_jiao_se === '管理员'" class="qun-tiao-biaoji">{{ huoQuFanYi('qunLiao', 'qunGuanLiYuanBiaoJi') }}</span>
                <span v-if="qun.zhi_ding" class="qun-tiao-biaoji qun-tiao-biaoji--zhi">{{ huoQuFanYi('qunLiao', 'qunZhiDing') }}</span>
                <span v-if="qun.mian_da_rao" class="qun-tiao-biaoji qun-tiao-biaoji--mian">{{ huoQuFanYi('qunLiao', 'qunMianDaRao') }}</span>
              </span>
              <span class="qun-tiao-zhaiyao">{{ qunZuiHouZhaiYao(qun) }}</span>
            </span>
            <span class="qun-tiao-you">
              <span class="qun-tiao-shijian">{{ qunShiJianWen(qun.zui_hou_shi_jian) }}</span>
              <span
                v-if="qun.wei_du_shu > 0 && !qun.mian_da_rao"
                class="qun-tiao-weidu"
                :aria-label="huoQuFanYi('qunLiao', 'qunWeiDu').replace('{shu}', String(qun.wei_du_shu))"
              >
                {{ weiDuFengDing(qun.wei_du_shu) }}
              </span>
              <span v-else-if="qun.ti_ji_shu > 0" class="qun-tiao-tiji">{{ huoQuFanYi('qunLiao', 'qunTiJiWo') }}</span>
            </span>
          </button>
        </li>
      </ul>
      <p class="tong-ji">{{ qunTongJiWenZi }}</p>
    </section>

    <section v-else class="mian-ban" data-testid="hao-you-ming-ce">
      <p v-if="haoYouCangKu.haoYouCuoWu" class="cuo-wu-ti-shi" role="status">
        {{ huoQuFanYi('haoYou', 'haoYouJiaZaiShiBai') }}
      </p>

      <nav v-if="fenZuLieBiao.length > 1" class="zi-mu-lan" :aria-label="huoQuFanYi('haoYou', 'ziMuSuoYin')">
        <button
          v-for="fenZu in fenZuLieBiao"
          :key="'zi-mu-' + fenZu.shouZiMu"
          class="zi-mu-anniu"
          type="button"
          :aria-label="`${huoQuFanYi('haoYou', 'tiaoDaoFenZu')} ${fenZu.shouZiMu}`"
          @click="tiaoDaoFenZu(fenZu.shouZiMu)"
        >
          {{ fenZu.shouZiMu }}
        </button>
      </nav>

      <template v-if="haoYouLieBiao.length">
        <section v-if="zuiJinLianXiLieBiao.length" class="fen-zu">
          <h2 class="fen-zu-biao-ti">
            <span class="fen-zu-zi">{{ huoQuFanYi('haoYou', 'zuiJinLianXi') }}</span>
            <span class="fen-zu-xian" aria-hidden="true"></span>
          </h2>
          <TransitionGroup tag="ul" name="hao-you-lie-biao" class="lie-biao">
            <div
              v-for="haoYou in zuiJinLianXiLieBiao"
              :key="'zui-jin-' + haoYou.id"
              class="hao-you-tiao-ke"
              :data-testid="`hao-you-tiao-ke-${haoYou.id}`"
            >
              <span
                v-if="haoYouWeiDu(haoYou.id) > 0"
                class="hao-you-weidu-jiaobiao"
                :aria-label="huoQuFanYi('tongZhi', 'weiDuHongDian').replace('{shu}', String(weiDuFengDing(haoYouWeiDu(haoYou.id))))"
              >
                {{ weiDuFengDing(haoYouWeiDu(haoYou.id)) }}
              </span>
              <HaoYouTiao
                :hao-you-id="haoYou.id"
                :ming-cheng="xianShiMing(haoYou)"
                :tou-xiang="haoYou.tou_xiang"
                :qian-ming="qianMingWen(haoYou)"
                :bei-zhu="beiZhuWen(haoYou)"
                :huo-yue-tai="huoYueTai(haoYou.id)"
                :huo-yue-wen-zi="huoYueWenZi(haoYou.id)"
                :zui-jin-zhai-yao="zuiJinZhaiYao(haoYou.id)"
                :zui-jin-shi-jian="zuiJinShiJian(haoYou.id)"
                @jin-ru="jinRuLiaoTian"
                @da-kai-zi-liao="daKaiZiLiaoKa"
                @bao-cun-bei-zhu="baoCunBeiZhu"
                @shan-chu="shanChu"
              />
              <div
                class="hao-you-tongzhi-san-tai"
                role="group"
                :aria-label="`${xianShiMing(haoYou)} ${huoQuFanYi('tongZhi', 'tongZhiSheZhi')}`"
              >
                <AnNiu
                  v-for="zhuangTaiXiang in haoYouTongZhiZhuangTaiXuanXiang"
                  :key="zhuangTaiXiang.zhi"
                  :层级="dangQianHaoYouTongZhi(haoYou.id) === zhuangTaiXiang.zhi ? '主' : '弱'"
                  尺寸="紧凑"
                  class="hao-you-tongzhi-an"
                  :class="{ 'hao-you-tongzhi-an--xuan': dangQianHaoYouTongZhi(haoYou.id) === zhuangTaiXiang.zhi }"
                  :data-testid="`hao-you-tongzhi-${haoYou.id}-${zhuangTaiXiang.zhi}`"
                  :aria-pressed="dangQianHaoYouTongZhi(haoYou.id) === zhuangTaiXiang.zhi"
                  @click="sheZhiHaoYouTongZhi(haoYou.id, zhuangTaiXiang.zhi)"
                >
                  {{ zhuangTaiXiang.wenZi }}
                </AnNiu>
              </div>
            </div>
          </TransitionGroup>
        </section>

        <section v-for="fenZu in fenZuLieBiao" :key="fenZu.shouZiMu" class="fen-zu" :data-fen-zu="fenZu.shouZiMu">
          <h2 class="fen-zu-biao-ti">
            <span class="fen-zu-zi">{{ fenZu.shouZiMu }}</span>
            <span class="fen-zu-shu">{{ fenZu.lieBiao.length }}</span>
            <span class="fen-zu-xian" aria-hidden="true"></span>
          </h2>
          <TransitionGroup tag="ul" name="hao-you-lie-biao" class="lie-biao">
            <div
              v-for="haoYou in fenZu.lieBiao"
              :key="haoYou.id"
              class="hao-you-tiao-ke"
              :data-testid="`hao-you-tiao-ke-${haoYou.id}`"
            >
              <span
                v-if="haoYouWeiDu(haoYou.id) > 0"
                class="hao-you-weidu-jiaobiao"
                :aria-label="huoQuFanYi('tongZhi', 'weiDuHongDian').replace('{shu}', String(weiDuFengDing(haoYouWeiDu(haoYou.id))))"
              >
                {{ weiDuFengDing(haoYouWeiDu(haoYou.id)) }}
              </span>
              <HaoYouTiao
                :hao-you-id="haoYou.id"
                :ming-cheng="xianShiMing(haoYou)"
                :tou-xiang="haoYou.tou_xiang"
                :qian-ming="qianMingWen(haoYou)"
                :bei-zhu="beiZhuWen(haoYou)"
                :huo-yue-tai="huoYueTai(haoYou.id)"
                :huo-yue-wen-zi="huoYueWenZi(haoYou.id)"
                :zui-jin-zhai-yao="zuiJinZhaiYao(haoYou.id)"
                :zui-jin-shi-jian="zuiJinShiJian(haoYou.id)"
                @jin-ru="jinRuLiaoTian"
                @da-kai-zi-liao="daKaiZiLiaoKa"
                @bao-cun-bei-zhu="baoCunBeiZhu"
                @shan-chu="shanChu"
              />
              <div
                class="hao-you-tongzhi-san-tai"
                role="group"
                :aria-label="`${xianShiMing(haoYou)} ${huoQuFanYi('tongZhi', 'tongZhiSheZhi')}`"
              >
                <AnNiu
                  v-for="zhuangTaiXiang in haoYouTongZhiZhuangTaiXuanXiang"
                  :key="zhuangTaiXiang.zhi"
                  :层级="dangQianHaoYouTongZhi(haoYou.id) === zhuangTaiXiang.zhi ? '主' : '弱'"
                  尺寸="紧凑"
                  class="hao-you-tongzhi-an"
                  :class="{ 'hao-you-tongzhi-an--xuan': dangQianHaoYouTongZhi(haoYou.id) === zhuangTaiXiang.zhi }"
                  :data-testid="`hao-you-tongzhi-${haoYou.id}-${zhuangTaiXiang.zhi}`"
                  :aria-pressed="dangQianHaoYouTongZhi(haoYou.id) === zhuangTaiXiang.zhi"
                  @click="sheZhiHaoYouTongZhi(haoYou.id, zhuangTaiXiang.zhi)"
                >
                  {{ zhuangTaiXiang.wenZi }}
                </AnNiu>
              </div>
            </div>
          </TransitionGroup>
        </section>
      </template>

      <HaoYouKongTai
        v-else
        :biao-ti="huoQuFanYi('haoYou', 'zanWuHaoYou')"
        :ti-shi="huoQuFanYi('haoYou', 'zanWuHaoYouTiShi')"
        :anniu-wen-zi="huoQuFanYi('haoYou', 'quTianJiaHaoYou')"
        @dian-ji="juJiaoSouSuo"
      />

      <p class="tong-ji">{{ jiShuWenZi }}</p>
    </section>
    </Transition>

    <Teleport to="body">
      <Transition name="ziliao-ka-fu-ceng">
        <YongHuZiLiaoKa
          v-if="ziLiaoKaYongHuId"
          :yong-hu-id="ziLiaoKaYongHuId"
          @guan-bi="guanBiZiLiaoKa"
          @fa-xiao-xi="jinRuLiaoTian"
          @tian-jia="chuLiZiLiaoKaTianJia"
          @la-hei="chuLiLaHei"
          @yi-chu-la-hei="chuLiYiChuLaHei"
        />
      </Transition>
    </Teleport>

    <FuCengDuiHuaKuang
      :xian-shi="jiaHaoYouDuiXiang !== null"
      :biao-ti="jiaHaoYouBiaoTi"
      @guan-bi="guanBiJiaHaoYou"
    >
      <template v-if="jiaHaoYouDuiXiang">
        <div v-if="jiaHaoYouDuiXiang.fangShi === 'wen_ti_yan_zheng'" class="yan-zheng-qu">
          <p class="yan-zheng-wen-ti">{{ jiaHaoYouDuiXiang.wenTi }}</p>
          <input
            v-model="yanZhengDaAn"
            class="yan-zheng-shu-ru"
            type="text"
            autocomplete="off"
            maxlength="50"
            data-testid="yan-zheng-da-an-shu-ru"
            :placeholder="huoQuFanYi('haoYou', 'yanZhengDaAnZhanWei')"
            :aria-label="huoQuFanYi('sheZhi', 'yanZhengDaAn')"
          />
        </div>
        <div v-else class="yan-zheng-qu">
          <input
            v-model="yanZhengXiaoXi"
            class="yan-zheng-shu-ru"
            type="text"
            autocomplete="off"
            maxlength="50"
            data-testid="yan-zheng-xiao-xi-shu-ru"
            :placeholder="huoQuFanYi('haoYou', 'yanZhengXiaoXiZhanWei')"
            :aria-label="huoQuFanYi('haoYou', 'yanZhengXiaoXiBiaoTi')"
          />
        </div>
        <p v-if="yanZhengCuoWu" class="yan-zheng-cuo-wu" role="alert">{{ yanZhengCuoWu }}</p>
      </template>
      <template #jiaoBu>
        <button class="ci-anniu" type="button" :disabled="yanZhengTiJiaoZhong" @click="guanBiJiaHaoYou">
          {{ huoQuFanYi('haoYou', 'quXiao') }}
        </button>
        <button
          class="zhu-anniu"
          type="button"
          data-testid="yan-zheng-ti-jiao"
          :disabled="yanZhengTiJiaoZhong"
          @click="tiJiaoJiaHaoYou"
        >
          {{
            jiaHaoYouDuiXiang?.fangShi === 'wen_ti_yan_zheng'
              ? huoQuFanYi('haoYou', 'tiJiaoYanZheng')
              : huoQuFanYi('haoYou', 'faSongShenQing')
          }}
        </button>
      </template>
    </FuCengDuiHuaKuang>

    <FuCengDuiHuaKuang
      :xian-shi="chuangJianQunDuiHua.kai"
      :biao-ti="huoQuFanYi('qunLiao', 'chuangJianQunLiaoBiaoTi')"
      kuan="da"
      @guan-bi="guanBiChuangJianQun"
    >
      <div class="qun-duihua-nei">
        <div class="qun-duihua-tab-hang" role="tablist">
          <button
            class="qun-duihua-tab"
            :class="{ 'qun-duihua-tab--xuan': chuangJianQunDuiHua.fangShi === 'xuanRen' }"
            type="button"
            role="tab"
            data-testid="qun-chuangjian-tab-xuanren"
            :aria-selected="chuangJianQunDuiHua.fangShi === 'xuanRen'"
            @click="chuangJianQunDuiHua.fangShi = 'xuanRen'"
          >
            {{ huoQuFanYi('qunLiao', 'xuanHaoYou') }}
          </button>
          <button
            class="qun-duihua-tab"
            :class="{ 'qun-duihua-tab--xuan': chuangJianQunDuiHua.fangShi === 'mianDuiMian' }"
            type="button"
            role="tab"
            data-testid="qun-chuangjian-tab-mianduimian"
            :aria-selected="chuangJianQunDuiHua.fangShi === 'mianDuiMian'"
            @click="chuangJianQunDuiHua.fangShi = 'mianDuiMian'"
          >
            {{ huoQuFanYi('qunLiao', 'mianDuiMianJianQun') }}
          </button>
        </div>

        <template v-if="chuangJianQunDuiHua.fangShi === 'xuanRen'">
          <label class="qun-duihua-biaoqian" for="qun-chuangjian-ming">{{ huoQuFanYi('qunLiao', 'qunMingBiaoTi') }}</label>
          <input
            id="qun-chuangjian-ming"
            v-model="chuangJianQunDuiHua.mingCheng"
            class="yan-zheng-shu-ru"
            type="text"
            maxlength="50"
            autocomplete="off"
            data-testid="qun-chuangjian-ming"
            :placeholder="huoQuFanYi('qunLiao', 'qunMingZhanWei')"
          />
          <h3 class="qun-duihua-xiao-biaoti">
            {{ huoQuFanYi('qunLiao', 'xuanHaoYou') }}
            <span class="qun-duihua-tishi">{{ huoQuFanYi('qunLiao', 'xuanHaoYouTiShi') }}</span>
          </h3>
          <p v-if="!haoYouLieBiao.length" class="wu-jie-guo">{{ huoQuFanYi('qunLiao', 'zanWuHaoYouKeXuan') }}</p>
          <div v-else class="qun-duihua-xuan-lie">
            <GouXuanKuang
              v-for="haoYou in haoYouLieBiao"
              :key="haoYou.id"
              :模型值="chuangJianQunDuiHua.xuanHaoYouIds.includes(haoYou.id)"
              :文案="xianShiMing(haoYou)"
              @update:模型值="qieHuanChuangJianHaoYou(haoYou.id, $event)"
            />
          </div>
          <h3 class="qun-duihua-xiao-biaoti">
            {{ huoQuFanYi('qunLiao', 'xuanAi') }}
            <span class="qun-duihua-tishi">{{ huoQuFanYi('qunLiao', 'xuanAiTiShi') }}</span>
          </h3>
          <p v-if="!chuangJianQunDuiHua.aiLieBiao.length" class="wu-jie-guo">{{ huoQuFanYi('qunLiao', 'zanWuKeXuanAi') }}</p>
          <div v-else class="qun-duihua-xuan-lie">
            <GouXuanKuang
              v-for="ai in chuangJianQunDuiHua.aiLieBiao"
              :key="ai.id"
              :模型值="chuangJianQunDuiHua.xuanJiaoSeIds.includes(ai.id)"
              :文案="ai.ming_cheng"
              @update:模型值="qieHuanChuangJianAi(ai.id, $event)"
            />
          </div>
        </template>

        <template v-else>
          <p class="qun-duihua-shuo-ming">{{ huoQuFanYi('qunLiao', 'mianDuiMianShuoMing') }}</p>
          <div class="qun-duihua-hang">
            <input
              v-model="chuangJianQunDuiHua.kouLing"
              class="yan-zheng-shu-ru qun-duihua-kouling"
              type="text"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              data-testid="qun-mianduimian-kouling"
              :placeholder="huoQuFanYi('qunLiao', 'mianDuiMianKouLingZhanWei')"
              :aria-label="huoQuFanYi('qunLiao', 'qunMianDuiMianKouLing')"
              @keydown.enter="tiJiaoMianDuiMian"
            />
            <button class="ci-anniu" type="button" data-testid="qun-mianduimian-suiji" @click="suiJiKouLing">
              {{ huoQuFanYi('qunLiao', 'qunMianDuiMianSuiJi') }}
            </button>
          </div>
        </template>

        <p v-if="chuangJianQunDuiHua.cuoWu" class="yan-zheng-cuo-wu" role="alert">{{ chuangJianQunDuiHua.cuoWu }}</p>
      </div>
      <template #jiaoBu>
        <button class="ci-anniu" type="button" :disabled="chuangJianQunDuiHua.tiJiaoZhong" @click="guanBiChuangJianQun">
          {{ huoQuFanYi('qunLiao', 'quXiao') }}
        </button>
        <button
          v-if="chuangJianQunDuiHua.fangShi === 'xuanRen'"
          class="zhu-anniu"
          type="button"
          data-testid="qun-chuangjian-tijiao"
          :disabled="chuangJianQunDuiHua.tiJiaoZhong"
          @click="tiJiaoChuangJianQun"
        >
          {{ chuangJianQunDuiHua.tiJiaoZhong ? huoQuFanYi('qunLiao', 'chuangJianZhong') : huoQuFanYi('qunLiao', 'liJiChuangJian') }}
        </button>
        <button
          v-else
          class="zhu-anniu"
          type="button"
          data-testid="qun-mianduimian-tijiao"
          :disabled="chuangJianQunDuiHua.tiJiaoZhong"
          @click="tiJiaoMianDuiMian"
        >
          {{ chuangJianQunDuiHua.tiJiaoZhong ? huoQuFanYi('qunLiao', 'mianDuiMianZhong') : huoQuFanYi('qunLiao', 'mianDuiMianJiaRu') }}
        </button>
      </template>
    </FuCengDuiHuaKuang>

    <FuCengDuiHuaKuang
      :xian-shi="jiaRuQunDuiHua.kai"
      :biao-ti="huoQuFanYi('qunLiao', 'jiaRuQunLiaoBiaoTi')"
      @guan-bi="guanBiJiaRuQun"
    >
      <div class="qun-duihua-nei">
        <label class="qun-duihua-biaoqian" for="qun-jiaru-hao">{{ huoQuFanYi('qunLiao', 'qunHaoBiaoTi') }}</label>
        <div class="qun-duihua-hang">
          <input
            id="qun-jiaru-hao"
            v-model="jiaRuQunDuiHua.qunHao"
            class="yan-zheng-shu-ru"
            type="text"
            inputmode="numeric"
            maxlength="9"
            autocomplete="off"
            data-testid="qun-jiaru-hao"
            :placeholder="huoQuFanYi('qunLiao', 'qunHaoZhanWei')"
            @keydown.enter="zhiXingJiaRuSouSuo"
          />
          <button
            class="zhu-anniu"
            type="button"
            data-testid="qun-jiaru-sousuo"
            :disabled="jiaRuQunDuiHua.souSuoZhong"
            @click="zhiXingJiaRuSouSuo"
          >
            {{ jiaRuQunDuiHua.souSuoZhong ? huoQuFanYi('qunLiao', 'souSuoZhong') : huoQuFanYi('qunLiao', 'souSuo') }}
          </button>
        </div>
        <template v-if="jiaRuQunDuiHua.kaPian">
          <div class="qun-ka-pian qun-ka-pian--duihua">
            <span class="qun-ka-touxiang">
              <img
                v-if="jiaRuQunDuiHua.kaPian.tou_xiang"
                class="qun-tiao-touxiang-tu"
                :src="jiaRuQunDuiHua.kaPian.tou_xiang"
                :alt="huoQuFanYi('qunLiao', 'qunTouXiangJiuGongGe')"
              />
              <span v-else class="qun-ka-touxiang-zhan">{{ jiaRuQunDuiHua.kaPian.ming_cheng.slice(0, 1) }}</span>
            </span>
            <div class="qun-ka-wen">
              <p class="qun-ka-ming">{{ jiaRuQunDuiHua.kaPian.ming_cheng }}</p>
              <p class="qun-ka-fu">
                {{ huoQuFanYi('qunLiao', 'qunHao') }} {{ jiaRuQunDuiHua.kaPian.qun_hao }} ·
                {{ huoQuFanYi('qunLiao', 'qunChengYuanShu').replace('{shu}', String(jiaRuQunDuiHua.kaPian.cheng_yuan_shu)) }}
              </p>
              <p class="qun-ka-fu">{{ qunJiaQunFangShiWenZi(jiaRuQunDuiHua.kaPian.jia_qun_fang_shi) }}</p>
            </div>
          </div>
          <template v-if="jiaRuQunDuiHua.kaPian.jia_qun_fang_shi === 'wenTiYanZheng'">
            <p class="yan-zheng-wen-ti">{{ jiaRuQunDuiHua.kaPian.yan_zheng_wen_ti }}</p>
            <input
              v-model="jiaRuQunDuiHua.daAn"
              class="yan-zheng-shu-ru"
              type="text"
              maxlength="50"
              autocomplete="off"
              data-testid="qun-jiaru-daan"
              :placeholder="huoQuFanYi('qunLiao', 'yanZhengDaAnZhanWei')"
              :aria-label="huoQuFanYi('qunLiao', 'yanZhengDaAnBiaoTi')"
            />
          </template>
          <template v-else-if="jiaRuQunDuiHua.kaPian.jia_qun_fang_shi === 'yanZhengXiaoXi'">
            <label class="qun-duihua-biaoqian" for="qun-jiaru-xiaoxi">{{ huoQuFanYi('qunLiao', 'yanZhengXiaoXiBiaoTi') }}</label>
            <input
              id="qun-jiaru-xiaoxi"
              v-model="jiaRuQunDuiHua.xiaoXi"
              class="yan-zheng-shu-ru"
              type="text"
              maxlength="50"
              autocomplete="off"
              data-testid="qun-jiaru-xiaoxi"
              :placeholder="huoQuFanYi('qunLiao', 'yanZhengXiaoXiZhanWei')"
            />
          </template>
          <p v-else-if="!keJiaRuQun(jiaRuQunDuiHua.kaPian)" class="qun-duihua-shuo-ming">
            {{ qunJiaRuAnWenZi(jiaRuQunDuiHua.kaPian) }}
          </p>
        </template>
        <p v-if="jiaRuQunDuiHua.cuoWu" class="yan-zheng-cuo-wu" role="alert">{{ jiaRuQunDuiHua.cuoWu }}</p>
      </div>
      <template #jiaoBu>
        <button class="ci-anniu" type="button" :disabled="jiaRuQunDuiHua.tiJiaoZhong" @click="guanBiJiaRuQun">
          {{ huoQuFanYi('qunLiao', 'quXiao') }}
        </button>
        <button
          v-if="jiaRuQunDuiHua.kaPian"
          class="zhu-anniu"
          type="button"
          data-testid="qun-jiaru-tijiao"
          :disabled="jiaRuQunDuiHua.tiJiaoZhong || !keJiaRuQun(jiaRuQunDuiHua.kaPian)"
          @click="tiJiaoJiaRuQun"
        >
          {{ jiaRuQunDuiHua.tiJiaoZhong ? huoQuFanYi('qunLiao', 'jiaRuZhong') : qunJiaRuAnWenZi(jiaRuQunDuiHua.kaPian) }}
        </button>
      </template>
    </FuCengDuiHuaKuang>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import {
  faSongHaoYouShenQing,
  jieShouHaoYouShenQing,
  juJueHaoYouShenQing,
  shanChuHaoYou,
  type HaoYouShenQingJieGuo,
  type HaoYouShenQingXiang,
  type HaoYouSouSuoXiang,
  type HaoYouXiang,
  type JiaHaoYouFangShi,
} from '@/api/社交'
import { QianTaiDaiMa } from '@/config/前台错误码'
import { 归一前台错误 } from '@/utils/前台错误'
import { weiDuFengDing } from '@/utils/未读封顶'
import { jianShaoDongXiaoGuo } from '@/utils/动效偏好'
import RequestError from '@/components/请求错误.vue'
import { use前台错误 } from '@/composables/use前台错误'
import { geShiHuaHaoYouShiJian, use好友概览, type 好友活跃态 } from '@/composables/use好友概览'
import TouXiang from '@/components/头像.vue'
import YongHuZiLiaoKa from '@/components/用户资料卡.vue'
import FuCengDuiHuaKuang from '@/components/浮层对话框.vue'
import HaoYouTiao from '@/components/好友/好友条目.vue'
import HaoYouKongTai from '@/components/好友/好友空态.vue'
import AnNiu from '@/components/按钮.vue'
import GouXuanKuang from '@/components/表单/勾选框.vue'
import { 使用好友仓库 } from '@/stores/好友'
import { 使用通知仓库 } from '@/stores/通知'
import { 使用群聊仓库 } from '@/stores/群聊'
import { 使用用户仓库 } from '@/stores/用户'
import {
  chuangJianQun,
  mianDuiMianJianQun,
  souSuoQun,
  shenQingJiaQun,
  huoQuWoDeAiLieBiao,
  type QunKaPian,
  type QunLieBiaoXiang,
  type WoDeAiXiang,
} from '@/api/群聊'
import { use页面就绪 } from '@/composables/use页面就绪'
import type { TongZhiPianHaoZhuangTai } from '@/api/通知'

const route = useRoute()
const router = useRouter()
const haoYouCangKu = 使用好友仓库()
const 通知仓库 = 使用通知仓库()
const qunCangKu = 使用群聊仓库()
const 用户仓库 = 使用用户仓库()
const gaiLan = use好友概览()

const guanJianZi = ref('')
const souSuoZhong = ref(false)
const souSuoJieGuo = ref<HaoYouSouSuoXiang[]>([])
const souSuoWuJieGuo = ref(false)
const caoZuoTiShi = ref('')
const zhengZaiShenQing = ref<string | null>(null)
const ziLiaoKaYongHuId = ref<string | null>(null)
const dangQianMianBan = ref<'haoYou' | 'shenQing' | 'heiMingDan' | 'qun'>('haoYou')
const dangQianTab = ref<'haoYou' | 'qun'>('haoYou')
const qunSouSuoZi = ref('')
const qunSouSuoZhong = ref(false)
const qunSouSuoCuoWu = ref('')
const qunSouSuoJieGuo = ref<QunKaPian | null>(null)
const chuangJianQunDuiHua = reactive({
  kai: false,
  fangShi: 'xuanRen' as 'xuanRen' | 'mianDuiMian',
  mingCheng: '',
  xuanHaoYouIds: [] as string[],
  xuanJiaoSeIds: [] as string[],
  aiLieBiao: [] as WoDeAiXiang[],
  kouLing: '',
  tiJiaoZhong: false,
  cuoWu: '',
})
const jiaRuQunDuiHua = reactive({
  kai: false,
  qunHao: '',
  souSuoZhong: false,
  kaPian: null as QunKaPian | null,
  xiaoXi: '',
  daAn: '',
  tiJiaoZhong: false,
  cuoWu: '',
})
const jiaHaoYouDuiXiang = ref<{ id: string; fangShi: JiaHaoYouFangShi; wenTi: string } | null>(null)
const yanZhengXiaoXi = ref('')
const yanZhengDaAn = ref('')
const yanZhengCuoWu = ref('')
const yanZhengTiJiaoZhong = ref(false)
const beiZhuBanBen = ref(0)
const shuaXinZhong = ref(false)
const yeGen = ref<HTMLElement | null>(null)
const dingBu = ref<HTMLElement | null>(null)
const dingBuGao = ref(0)
const souSuoShuRu = ref<HTMLInputElement | null>(null)
const dingBuFuGai = ref(false)
let dingBuGuanCha: ResizeObserver | null = null

const { cuoWu: qianTaiCuoWu, zhuangTai: qianTaiZhuangTai, jieShou: jieShouQianTai, chongShi, qingLi } = use前台错误()
const qianTaiCuoWuZhi = computed(() => qianTaiCuoWu.value)
const { 首屏就绪 } = use页面就绪(() => yeGen.value)

const shouDaoLieBiao = computed(() => haoYouCangKu.shouDaoLieBiao ?? [])
const faChuLieBiao = computed(() => haoYouCangKu.faChuLieBiao ?? [])
const haoYouLieBiao = computed(() => haoYouCangKu.haoYouLieBiao ?? [])
const heiMingDanLieBiao = computed(() => haoYouCangKu.heiMingDanLieBiao ?? [])
const fenZuLieBiao = computed(() => haoYouCangKu.haoYouFenQu)
const haoYouWeiDuBiao = computed<Record<string, number>>(() => haoYouCangKu.haoYouWeiDuBiao ?? {})
const haoYouTongZhiLieBiao = computed(() => 通知仓库.pianHaoLieBiao ?? [])
const haoYouTongZhiZhuangTaiXuanXiang: Array<{ zhi: TongZhiPianHaoZhuangTai; wenZi: string }> = [
  { zhi: 'genSui', wenZi: huoQuFanYi('tongZhi', 'genSuiMoRen') },
  { zhi: 'qiangZhiKai', wenZi: huoQuFanYi('tongZhi', 'qiangZhiKai') },
  { zhi: 'qiangZhiGuan', wenZi: huoQuFanYi('tongZhi', 'qiangZhiGuan') },
]
const qunLieBiao = computed(() => qunCangKu.qunLieBiao ?? [])
const qunPaiXuLieBiao = computed<QunLieBiaoXiang[]>(() =>
  [...qunLieBiao.value].sort((a, b) => {
    if (a.zhi_ding !== b.zhi_ding) return a.zhi_ding ? -1 : 1
    return (b.zui_hou_shi_jian || 0) - (a.zui_hou_shi_jian || 0)
  }),
)
const qunWeiDuZongShu = computed(() => qunCangKu.zongWeiDuShu ?? 0)
const qunTongJiWenZi = computed(() => `${qunLieBiao.value.length}${huoQuFanYi('qunLiao', 'qunZongShu')}`)

function haoYouWeiDu(haoYouId: string): number {
  return haoYouWeiDuBiao.value[haoYouId] ?? 0
}

function dangQianHaoYouTongZhi(haoYouId: string): TongZhiPianHaoZhuangTai {
  return (
    haoYouTongZhiLieBiao.value.find(
      (xiang) => xiang.dui_xiang_lei_xing === 'haoYou' && xiang.dui_xiang_id === haoYouId,
    )?.zhuang_tai ?? 'genSui'
  )
}

async function sheZhiHaoYouTongZhi(
  haoYouId: string,
  zhuangTai: TongZhiPianHaoZhuangTai,
): Promise<void> {
  if (typeof 通知仓库.sheZhiPianHao !== 'function') return
  try {
    await 通知仓库.sheZhiPianHao('haoYou', haoYouId, zhuangTai)
    caoZuoTiShi.value = huoQuFanYi('tongZhi', 'sheZhiBaoCunChengGong')
  } catch {
    caoZuoTiShi.value = huoQuFanYi('tongZhi', 'sheZhiBaoCunShiBai')
  }
}
const heiMingDanShuoMing = computed(() => huoQuFanYi('haoYou', 'heiMingDanShuoMing'))
const jiaHaoYouBiaoTi = computed(() =>
  jiaHaoYouDuiXiang.value?.fangShi === 'wen_ti_yan_zheng'
    ? huoQuFanYi('haoYou', 'wenTiYanZhengBiaoTi')
    : huoQuFanYi('haoYou', 'yanZhengXiaoXiBiaoTi'),
)
const guanJianZiQing = computed(() => guanJianZi.value.trim())
const zhengZaiSouSuo = computed(() => guanJianZiQing.value.length > 0)

const zongShuWenZi = computed(
  () =>
    `${haoYouLieBiao.value.length}${huoQuFanYi('haoYou', 'haoYouZongShu')} · ${shouDaoLieBiao.value.length}${huoQuFanYi('haoYou', 'daiChuLiTiao')}`,
)
const jiShuWenZi = computed(
  () =>
    `${huoQuFanYi('haoYou', 'quanBuHaoYou')} ${haoYouLieBiao.value.length} · ${huoQuFanYi('haoYou', 'shouDaoShenQing')} ${shouDaoLieBiao.value.length}`,
)
const xinPengYouShuoMing = computed(() =>
  shouDaoLieBiao.value.length
    ? `${shouDaoLieBiao.value.length}${huoQuFanYi('haoYou', 'daiChuLiTiao')}`
    : huoQuFanYi('haoYou', 'zanWuDaiChuLi'),
)
const tongZhiShuoMing = computed(() =>
  通知仓库.weiDuShu > 0
    ? `${通知仓库.weiDuShu}${huoQuFanYi('haoYou', 'weiDuTiao')}`
    : huoQuFanYi('haoYou', 'zanWuWeiDuTongZhi'),
)
const hongDianShu = computed(() => weiDuFengDing(shouDaoLieBiao.value.length))
const tongZhiHongDian = computed(() => weiDuFengDing(通知仓库.weiDuShu))

const benDiJieGuo = computed<HaoYouXiang[]>(() => {
  const wenBen = guanJianZiQing.value.toLowerCase()
  if (!wenBen) return []
  void beiZhuBanBen.value
  return haoYouLieBiao.value.filter((haoYou) =>
    [xianShiMing(haoYou), beiZhuWen(haoYou), haoYou.yong_hu_ming ?? '', haoYou.qian_ming ?? ''].some((zhi) =>
      zhi.toLowerCase().includes(wenBen),
    ),
  )
})

const zuiJinLianXiLieBiao = computed<HaoYouXiang[]>(() =>
  haoYouLieBiao.value
    .map((haoYou) => ({ haoYou, dongTai: gaiLan.huoQuZuiJin(haoYou.id) }))
    .filter((xiang) => xiang.dongTai !== null)
    .sort((a, b) => (b.dongTai?.shiJianChuo ?? 0) - (a.dongTai?.shiJianChuo ?? 0))
    .slice(0, 5)
    .map((xiang) => xiang.haoYou),
)

function xianShiMing(haoYou: HaoYouXiang): string {
  return haoYouCangKu.huoQuXianShiMing(haoYou) || huoQuFanYi('haoYou', 'weiMingMing')
}

function beiZhuWen(haoYou: HaoYouXiang): string {
  void beiZhuBanBen.value
  return haoYouCangKu.huoQuBeiZhu(haoYou.id)
}

function qianMingWen(haoYou: HaoYouXiang): string {
  return haoYou.qian_ming || huoQuFanYi('haoYou', 'zanWuQianMing')
}

function huoYueTai(haoYouId: string): 好友活跃态 {
  return gaiLan.huoQuHuoYueTai(haoYouId)
}

function huoYueWenZi(haoYouId: string): string {
  return gaiLan.huoQuHuoYueWenZi(haoYouId)
}

function zuiJinZhaiYao(haoYouId: string): string {
  const dongTai = gaiLan.huoQuZuiJin(haoYouId)
  return dongTai ? dongTai.zhaiYao : huoQuFanYi('haoYou', 'zanWuZuiJinXiaoXi')
}

function zuiJinShiJian(haoYouId: string): string {
  const dongTai = gaiLan.huoQuZuiJin(haoYouId)
  return dongTai ? geShiHuaHaoYouShiJian(dongTai.shiJianChuo) : ''
}

function gengXinDingBuGao(): void {
  dingBuGao.value = dingBu.value ? dingBu.value.offsetHeight : 0
}

function gengXinDingBuFuGai(shiJian: Event): void {
  dingBuFuGai.value = (shiJian.target as HTMLElement).scrollTop > 4
}

async function shuaXinLieBiao(): Promise<void> {
  if (shuaXinZhong.value) return
  shuaXinZhong.value = true
  qingLi()
  caoZuoTiShi.value = ''
  try {
    await haoYouCangKu.chuShiHua()
    await gaiLan.jiaZai(haoYouCangKu.haoYouLieBiao)
    if (dangQianTab.value === 'qun') {
      try {
        await qunCangKu.shuaXinQunLieBiao()
      } catch {
        void 0
      }
    }
  } finally {
    shuaXinZhong.value = false
  }
}

function qieHuanMianBan(mianBan: 'haoYou' | 'shenQing' | 'heiMingDan' | 'qun'): void {
  dangQianMianBan.value = mianBan
  dangQianTab.value = mianBan === 'qun' ? 'qun' : 'haoYou'
  qingKongGuanJianZi()
  caoZuoTiShi.value = ''
  yeGen.value?.scrollTo?.({ top: 0, behavior: gunDongXingWei() })
  if (mianBan === 'qun') void chuShiHuaQun()
}

function qieHuanTab(tab: 'haoYou' | 'qun'): void {
  if (dangQianTab.value === tab) return
  dangQianTab.value = tab
  dangQianMianBan.value = tab === 'qun' ? 'qun' : 'haoYou'
  qingKongGuanJianZi()
  qingKongQunSouSuo()
  caoZuoTiShi.value = ''
  yeGen.value?.scrollTo?.({ top: 0, behavior: gunDongXingWei() })
  if (tab === 'qun') void chuShiHuaQun()
}

async function chuShiHuaQun(): Promise<void> {
  qunCangKu.lianJieSocket()
  try {
    if (qunCangKu.yiChuShiHua) await qunCangKu.shuaXinQunLieBiao()
    else await qunCangKu.chuShiHua()
  } catch {
    void 0
  }
}

function qingKongQunSouSuo(): void {
  qunSouSuoZi.value = ''
  qunSouSuoJieGuo.value = null
  qunSouSuoCuoWu.value = ''
}

function qunTouXiangQianSi(qun: QunLieBiaoXiang): string[] {
  const qianSi = (qun.tou_xiang_qian_si || []).filter(Boolean).slice(0, 4)
  return qianSi.length ? qianSi : ['', '', '', '']
}

function qunJiaQunFangShiWenZi(fangShi: string): string {
  if (fangShi === 'yunXuRenHe') return huoQuFanYi('qunLiao', 'jiaRuFangShiYunXuRenHe')
  if (fangShi === 'wenTiYanZheng') return huoQuFanYi('qunLiao', 'jiaRuFangShiWenTiYanZheng')
  if (fangShi === 'buYunXu') return huoQuFanYi('qunLiao', 'jiaRuFangShiBuYunXu')
  return huoQuFanYi('qunLiao', 'jiaRuFangShiYanZhengXiaoXi')
}

function qunZuiHouZhaiYao(qun: QunLieBiaoXiang): string {
  const zuiHou = qun.zui_hou_xiao_xi
  if (!zuiHou) return huoQuFanYi('qunLiao', 'qunZuiHouWuXiaoXi')
  if (zuiHou.yi_che_hui) return huoQuFanYi('qunLiao', 'qunYiCheHui')
  const zhaiYao = zuiHou.zhai_yao || ''
  if (zuiHou.shi_xi_tong) return zhaiYao
  return zuiHou.fa_song_zhe_ming ? `${zuiHou.fa_song_zhe_ming}: ${zhaiYao}` : zhaiYao
}

function qunShiJianWen(shijian: number): string {
  if (!shijian) return ''
  const riQi = new Date(shijian)
  const xianZai = new Date()
  const shi = String(riQi.getHours()).padStart(2, '0')
  const fen = String(riQi.getMinutes()).padStart(2, '0')
  if (riQi.toDateString() === xianZai.toDateString()) {
    return `${huoQuFanYi('qunLiao', 'qunShiJianJinTian')} ${shi}:${fen}`
  }
  if (riQi.toDateString() === new Date(xianZai.getTime() - 86400000).toDateString()) {
    return `${huoQuFanYi('qunLiao', 'qunShiJianZuoTian')} ${shi}:${fen}`
  }
  if (riQi.getFullYear() === xianZai.getFullYear()) return `${riQi.getMonth() + 1}/${riQi.getDate()}`
  return `${riQi.getFullYear()}/${riQi.getMonth() + 1}/${riQi.getDate()}`
}

function jinRuQunLiao(qunId: string): void {
  void router.push(`/qun/${encodeURIComponent(qunId)}`)
}

function keJiaRuQun(ka: QunKaPian): boolean {
  return !ka.yi_zai_qun && !ka.zai_hei_ming_dan && ka.jia_qun_fang_shi !== 'buYunXu'
}

function qunJiaRuAnWenZi(ka: QunKaPian): string {
  if (ka.yi_zai_qun) return huoQuFanYi('qunLiao', 'jinRuQunLiao')
  if (ka.zai_hei_ming_dan) return huoQuFanYi('qunLiao', 'beiQunLaHei')
  if (ka.jia_qun_fang_shi === 'buYunXu') return huoQuFanYi('qunLiao', 'qunBuYunXuJiaRu')
  if (ka.jia_qun_fang_shi === 'yunXuRenHe') return huoQuFanYi('qunLiao', 'jiaRu')
  return huoQuFanYi('qunLiao', 'tiJiaoShenQing')
}

async function zhiXingQunSouSuo(): Promise<void> {
  if (qunSouSuoZhong.value) return
  const hao = qunSouSuoZi.value.trim()
  qunSouSuoCuoWu.value = ''
  qunSouSuoJieGuo.value = null
  if (!/^\d{9}$/.test(hao)) {
    qunSouSuoCuoWu.value = hao ? huoQuFanYi('qunLiao', 'qunHaoXu9Wei') : huoQuFanYi('qunLiao', 'qunQingShuRuQunHao')
    return
  }
  qunSouSuoZhong.value = true
  try {
    qunSouSuoJieGuo.value = await souSuoQun(hao)
  } catch (cuoWu: unknown) {
    qunSouSuoCuoWu.value =
      归一前台错误(cuoWu).code === QianTaiDaiMa.RESOURCE_NOT_FOUND
        ? huoQuFanYi('qunLiao', 'qunWeiZhaoDao')
        : huoQuFanYi('qunLiao', 'qunSouSuoShiBai')
  } finally {
    qunSouSuoZhong.value = false
  }
}

async function dianJiJiaRuQun(ka: QunKaPian): Promise<void> {
  if (ka.yi_zai_qun) {
    jinRuQunLiao(ka.id)
    return
  }
  if (!keJiaRuQun(ka)) return
  if (ka.jia_qun_fang_shi === 'yunXuRenHe') {
    if (jiaRuQunDuiHua.tiJiaoZhong) return
    jiaRuQunDuiHua.tiJiaoZhong = true
    caoZuoTiShi.value = ''
    try {
      const jieGuo = await shenQingJiaQun(ka.id, {})
      await chuLiJiaQunJieGuo(ka.id, jieGuo)
    } catch {
      caoZuoTiShi.value = huoQuFanYi('qunLiao', 'jiaRuShiBai')
    } finally {
      jiaRuQunDuiHua.tiJiaoZhong = false
    }
    return
  }
  kaiJiaRuQunDuiHua(ka)
}

async function chuLiJiaQunJieGuo(
  qunId: string,
  jieGuo: { jie_guo: string; sheng_yu_chong_shi_ci_shu?: number },
): Promise<void> {
  if (jieGuo.jie_guo === 'da_an_cuo_wu') {
    jiaRuQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'daAnCuoWuHaiKeChongShi')
    return
  }
  if (jieGuo.jie_guo === 'bei_ju_jue') {
    jiaRuQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'daAnCuoWuYiJuJue')
    return
  }
  if (jieGuo.jie_guo === 'dai_shen_he') {
    jiaRuQunDuiHua.kai = false
    caoZuoTiShi.value = huoQuFanYi('qunLiao', 'shenQingYiTiJiao')
    return
  }
  jiaRuQunDuiHua.kai = false
  caoZuoTiShi.value = huoQuFanYi('qunLiao', 'yiJiaRuQunLiao')
  try {
    await qunCangKu.shuaXinQunLieBiao()
  } catch {
    void 0
  }
  jinRuQunLiao(qunId)
}

function kaiJiaRuQunDuiHua(ka: QunKaPian): void {
  jiaRuQunDuiHua.kai = true
  jiaRuQunDuiHua.qunHao = ka.qun_hao
  jiaRuQunDuiHua.kaPian = ka
  jiaRuQunDuiHua.xiaoXi = ''
  jiaRuQunDuiHua.daAn = ''
  jiaRuQunDuiHua.cuoWu = ''
}

function daKaiJiaRuQun(): void {
  jiaRuQunDuiHua.kai = true
  jiaRuQunDuiHua.qunHao = qunSouSuoZi.value.trim()
  jiaRuQunDuiHua.kaPian = qunSouSuoJieGuo.value
  jiaRuQunDuiHua.xiaoXi = ''
  jiaRuQunDuiHua.daAn = ''
  jiaRuQunDuiHua.cuoWu = ''
}

function guanBiJiaRuQun(): void {
  if (jiaRuQunDuiHua.tiJiaoZhong) return
  jiaRuQunDuiHua.kai = false
  jiaRuQunDuiHua.cuoWu = ''
}

async function zhiXingJiaRuSouSuo(): Promise<void> {
  if (jiaRuQunDuiHua.souSuoZhong) return
  const hao = jiaRuQunDuiHua.qunHao.trim()
  jiaRuQunDuiHua.cuoWu = ''
  jiaRuQunDuiHua.kaPian = null
  if (!/^\d{9}$/.test(hao)) {
    jiaRuQunDuiHua.cuoWu = hao ? huoQuFanYi('qunLiao', 'qunHaoXu9Wei') : huoQuFanYi('qunLiao', 'qunQingShuRuQunHao')
    return
  }
  jiaRuQunDuiHua.souSuoZhong = true
  try {
    jiaRuQunDuiHua.kaPian = await souSuoQun(hao)
  } catch (cuoWu: unknown) {
    jiaRuQunDuiHua.cuoWu =
      归一前台错误(cuoWu).code === QianTaiDaiMa.RESOURCE_NOT_FOUND
        ? huoQuFanYi('qunLiao', 'qunWeiZhaoDao')
        : huoQuFanYi('qunLiao', 'qunSouSuoShiBai')
  } finally {
    jiaRuQunDuiHua.souSuoZhong = false
  }
}

async function tiJiaoJiaRuQun(): Promise<void> {
  const ka = jiaRuQunDuiHua.kaPian
  if (!ka || jiaRuQunDuiHua.tiJiaoZhong) return
  if (ka.yi_zai_qun) {
    jiaRuQunDuiHua.kai = false
    jinRuQunLiao(ka.id)
    return
  }
  if (!keJiaRuQun(ka)) return
  let canShu: { yanZhengXiaoXi?: string; yanZhengDaAn?: string } = {}
  if (ka.jia_qun_fang_shi === 'wenTiYanZheng') {
    const daAn = jiaRuQunDuiHua.daAn.trim()
    if (!daAn) {
      jiaRuQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'qingTianXieDaAn')
      return
    }
    canShu = { yanZhengDaAn: daAn }
  } else if (ka.jia_qun_fang_shi === 'yanZhengXiaoXi') {
    const xiaoXi = jiaRuQunDuiHua.xiaoXi.trim()
    if (xiaoXi) canShu = { yanZhengXiaoXi: xiaoXi }
  }
  jiaRuQunDuiHua.tiJiaoZhong = true
  jiaRuQunDuiHua.cuoWu = ''
  try {
    const jieGuo = await shenQingJiaQun(ka.id, canShu)
    await chuLiJiaQunJieGuo(ka.id, jieGuo)
  } catch {
    jiaRuQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'shenQingTiJiaoShiBai')
  } finally {
    jiaRuQunDuiHua.tiJiaoZhong = false
  }
}

async function daKaiChuangJianQun(): Promise<void> {
  chuangJianQunDuiHua.kai = true
  chuangJianQunDuiHua.fangShi = 'xuanRen'
  chuangJianQunDuiHua.mingCheng = ''
  chuangJianQunDuiHua.xuanHaoYouIds = []
  chuangJianQunDuiHua.xuanJiaoSeIds = []
  chuangJianQunDuiHua.kouLing = ''
  chuangJianQunDuiHua.cuoWu = ''
  chuangJianQunDuiHua.aiLieBiao = []
  try {
    chuangJianQunDuiHua.aiLieBiao = await huoQuWoDeAiLieBiao()
  } catch {
    chuangJianQunDuiHua.aiLieBiao = []
  }
}

function guanBiChuangJianQun(): void {
  if (chuangJianQunDuiHua.tiJiaoZhong) return
  chuangJianQunDuiHua.kai = false
  chuangJianQunDuiHua.cuoWu = ''
}

function qieHuanChuangJianHaoYou(id: string, xuan: boolean): void {
  chuangJianQunDuiHua.cuoWu = ''
  if (xuan) {
    if (!chuangJianQunDuiHua.xuanHaoYouIds.includes(id)) {
      chuangJianQunDuiHua.xuanHaoYouIds = [...chuangJianQunDuiHua.xuanHaoYouIds, id]
    }
  } else {
    chuangJianQunDuiHua.xuanHaoYouIds = chuangJianQunDuiHua.xuanHaoYouIds.filter((x) => x !== id)
  }
}

function qieHuanChuangJianAi(id: string, xuan: boolean): void {
  chuangJianQunDuiHua.cuoWu = ''
  if (xuan) {
    if (chuangJianQunDuiHua.xuanJiaoSeIds.includes(id)) return
    if (chuangJianQunDuiHua.xuanJiaoSeIds.length >= 5) {
      chuangJianQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'qunAiShangXian')
      return
    }
    chuangJianQunDuiHua.xuanJiaoSeIds = [...chuangJianQunDuiHua.xuanJiaoSeIds, id]
  } else {
    chuangJianQunDuiHua.xuanJiaoSeIds = chuangJianQunDuiHua.xuanJiaoSeIds.filter((x) => x !== id)
  }
}

async function tiJiaoChuangJianQun(): Promise<void> {
  if (chuangJianQunDuiHua.tiJiaoZhong) return
  const mingCheng = chuangJianQunDuiHua.mingCheng.trim()
  if (!mingCheng) {
    chuangJianQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'qingTianQunMing')
    return
  }
  if (!chuangJianQunDuiHua.xuanHaoYouIds.length) {
    chuangJianQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'qingXuanHaoYou')
    return
  }
  chuangJianQunDuiHua.tiJiaoZhong = true
  chuangJianQunDuiHua.cuoWu = ''
  try {
    const qun = await chuangJianQun({
      mingCheng,
      yongHuIds: chuangJianQunDuiHua.xuanHaoYouIds,
      jiaoSeIds: chuangJianQunDuiHua.xuanJiaoSeIds,
    })
    chuangJianQunDuiHua.kai = false
    try {
      await qunCangKu.shuaXinQunLieBiao()
    } catch {
      void 0
    }
    jinRuQunLiao(qun.id)
  } catch {
    chuangJianQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'chuangJianShiBai')
  } finally {
    chuangJianQunDuiHua.tiJiaoZhong = false
  }
}

function suiJiKouLing(): void {
  chuangJianQunDuiHua.kouLing = String(Math.floor(1000 + Math.random() * 9000))
  chuangJianQunDuiHua.cuoWu = ''
}

async function tiJiaoMianDuiMian(): Promise<void> {
  if (chuangJianQunDuiHua.tiJiaoZhong) return
  const kouLing = chuangJianQunDuiHua.kouLing.trim()
  if (!/^\d{4,6}$/.test(kouLing)) {
    chuangJianQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'mianDuiMianKouLingCuoWu')
    return
  }
  chuangJianQunDuiHua.tiJiaoZhong = true
  chuangJianQunDuiHua.cuoWu = ''
  try {
    const jieGuo = await mianDuiMianJianQun(kouLing)
    chuangJianQunDuiHua.kai = false
    caoZuoTiShi.value = huoQuFanYi(
      'qunLiao',
      jieGuo.shi_chuang_jian ? 'mianDuiMianChuangJianChengGong' : 'mianDuiMianJiaRuChengGong',
    )
    try {
      await qunCangKu.shuaXinQunLieBiao()
    } catch {
      void 0
    }
    jinRuQunLiao(jieGuo.qun_id)
  } catch {
    chuangJianQunDuiHua.cuoWu = huoQuFanYi('qunLiao', 'mianDuiMianShiBai')
  } finally {
    chuangJianQunDuiHua.tiJiaoZhong = false
  }
}

function qingKongGuanJianZi(): void {
  guanJianZi.value = ''
  souSuoJieGuo.value = []
  souSuoWuJieGuo.value = false
}

async function juJiaoSouSuo(): Promise<void> {
  qieHuanMianBan('haoYou')
  await nextTick()
  souSuoShuRu.value?.focus()
}

async function zhiXingQuanZhanSouSuo(): Promise<void> {
  const wenBen = guanJianZiQing.value
  if (!wenBen || souSuoZhong.value) return
  souSuoZhong.value = true
  souSuoWuJieGuo.value = false
  qingLi()
  try {
    souSuoJieGuo.value = await haoYouCangKu.souSuo(wenBen)
    if (!souSuoJieGuo.value.length) souSuoWuJieGuo.value = true
  } catch (cuoWu: unknown) {
    if (归一前台错误(cuoWu).code === QianTaiDaiMa.RESOURCE_NOT_FOUND) {
      souSuoWuJieGuo.value = true
    } else {
      jieShouQianTai(cuoWu, zhiXingQuanZhanSouSuo)
    }
    souSuoJieGuo.value = []
  } finally {
    souSuoZhong.value = false
  }
}

function kaiJiaHaoYouDuiHua(yongHuId: string, fangShi: JiaHaoYouFangShi, wenTi: string): void {
  const shiWenTi = fangShi === 'wen_ti_yan_zheng' && wenTi.trim().length > 0
  jiaHaoYouDuiXiang.value = {
    id: yongHuId,
    fangShi: shiWenTi ? 'wen_ti_yan_zheng' : 'yan_zheng_xiao_xi',
    wenTi: shiWenTi ? wenTi : '',
  }
  yanZhengXiaoXi.value = ''
  yanZhengDaAn.value = ''
  yanZhengCuoWu.value = ''
}

function guanBiJiaHaoYou(): void {
  if (yanZhengTiJiaoZhong.value) return
  jiaHaoYouDuiXiang.value = null
  yanZhengCuoWu.value = ''
}

async function chuLiShenQingJieGuo(jieGuo: HaoYouShenQingJieGuo, muBiaoYongHuId?: string): Promise<void> {
  if (jieGuo.jie_guo === 'da_an_cuo_wu') {
    yanZhengCuoWu.value = huoQuFanYi('haoYou', 'yanZhengDaAnCuoWuHaiKeChongShi')
    await haoYouCangKu.shuaXinShenQing()
    return
  }
  jiaHaoYouDuiXiang.value = null
  yanZhengCuoWu.value = ''
  if (jieGuo.jie_guo === 'zi_dong_tong_guo') {
    caoZuoTiShi.value = huoQuFanYi('haoYou', 'yiTianJiaWeiHaoYou')
    if (muBiaoYongHuId) {
      const xiang = souSuoJieGuo.value.find((yongHu) => yongHu.id === muBiaoYongHuId)
      if (xiang) xiang.shi_hao_you = true
    }
    await haoYouCangKu.shuaXinHaoYou()
    await gaiLan.jiaZai(haoYouCangKu.haoYouLieBiao)
    return
  }
  if (jieGuo.jie_guo === 'dai_ren_gong') {
    caoZuoTiShi.value = huoQuFanYi('haoYou', 'yiZhuanRenGong')
    await haoYouCangKu.shuaXinShenQing()
    return
  }
  caoZuoTiShi.value = huoQuFanYi('haoYou', 'shenQingYiFaSong')
  await haoYouCangKu.shuaXinShenQing()
}

async function zhiJieTianJia(yongHuId: string): Promise<void> {
  if (zhengZaiShenQing.value) return
  zhengZaiShenQing.value = yongHuId
  caoZuoTiShi.value = ''
  qingLi()
  try {
    const jieGuo = await faSongHaoYouShenQing(yongHuId, {})
    await chuLiShenQingJieGuo(jieGuo, yongHuId)
  } catch (cuoWu: unknown) {
    jieShouQianTai(cuoWu, () => zhiJieTianJia(yongHuId))
  } finally {
    zhengZaiShenQing.value = null
  }
}

function dianJiTianJia(yongHu: HaoYouSouSuoXiang): void {
  if (yongHu.shi_hao_you) {
    jinRuLiaoTian(yongHu.id)
    return
  }
  if (zhengZaiShenQing.value) return
  const fangShi = yongHu.jia_hao_you_fang_shi || 'yan_zheng_xiao_xi'
  if (fangShi === 'wu_xu_yan_zheng') {
    void zhiJieTianJia(yongHu.id)
    return
  }
  kaiJiaHaoYouDuiHua(yongHu.id, fangShi, yongHu.yan_zheng_wen_ti || '')
}

async function tiJiaoJiaHaoYou(): Promise<void> {
  const duiXiang = jiaHaoYouDuiXiang.value
  if (!duiXiang || yanZhengTiJiaoZhong.value) return
  let canShu: { yanZhengXiaoXi?: string; yanZhengDaAn?: string }
  if (duiXiang.fangShi === 'wen_ti_yan_zheng') {
    const daAn = yanZhengDaAn.value.trim()
    if (!daAn) {
      yanZhengCuoWu.value = huoQuFanYi('haoYou', 'yanZhengDaAnBiXu')
      return
    }
    canShu = { yanZhengDaAn: daAn }
  } else {
    const xiaoXi = yanZhengXiaoXi.value.trim()
    canShu = xiaoXi ? { yanZhengXiaoXi: xiaoXi } : {}
  }
  yanZhengTiJiaoZhong.value = true
  yanZhengCuoWu.value = ''
  try {
    const jieGuo = await faSongHaoYouShenQing(duiXiang.id, canShu)
    await chuLiShenQingJieGuo(jieGuo, duiXiang.id)
  } catch {
    yanZhengCuoWu.value = huoQuFanYi('haoYou', 'yanZhengTiJiaoShiBai')
  } finally {
    yanZhengTiJiaoZhong.value = false
  }
}

function dianJiHeiMingDan(): void {
  qieHuanMianBan('heiMingDan')
  void haoYouCangKu.jiaZaiHeiMingDan()
}

async function yiChuLaHei(yongHuId: string): Promise<void> {
  qingLi()
  try {
    await haoYouCangKu.yiChuHeiMingDan(yongHuId)
  } catch (cuoWu: unknown) {
    jieShouQianTai(cuoWu, () => yiChuLaHei(yongHuId))
  }
}

async function chuLiLaHei(): Promise<void> {
  await haoYouCangKu.shuaXinHaoYou()
  await haoYouCangKu.shuaXinShenQing()
  await gaiLan.jiaZai(haoYouCangKu.haoYouLieBiao)
  if (haoYouCangKu.yiJiaZaiHeiMingDan) await haoYouCangKu.jiaZaiHeiMingDan()
}

async function chuLiYiChuLaHei(): Promise<void> {
  if (haoYouCangKu.yiJiaZaiHeiMingDan) await haoYouCangKu.jiaZaiHeiMingDan()
}

async function jieShou(shenQingId: string): Promise<void> {
  qingLi()
  try {
    await jieShouHaoYouShenQing(shenQingId)
    await haoYouCangKu.shuaXinShenQing()
    await haoYouCangKu.shuaXinHaoYou()
    await gaiLan.jiaZai(haoYouCangKu.haoYouLieBiao)
  } catch (cuoWu: unknown) {
    jieShouQianTai(cuoWu, () => jieShou(shenQingId))
  }
}

async function juJue(shenQingId: string): Promise<void> {
  qingLi()
  try {
    await juJueHaoYouShenQing(shenQingId)
    await haoYouCangKu.shuaXinShenQing()
  } catch (cuoWu: unknown) {
    jieShouQianTai(cuoWu, () => juJue(shenQingId))
  }
}

async function shanChu(haoYouId: string): Promise<void> {
  if (!window.confirm(huoQuFanYi('haoYou', 'queRenShanChuHaoYou'))) return
  qingLi()
  try {
    await shanChuHaoYou(haoYouId)
    await haoYouCangKu.shuaXinHaoYou()
    await gaiLan.jiaZai(haoYouCangKu.haoYouLieBiao)
  } catch (cuoWu: unknown) {
    jieShouQianTai(cuoWu, () => shanChu(haoYouId))
  }
}

function baoCunBeiZhu(haoYouId: string, beiZhu: string): void {
  haoYouCangKu.baoCunBeiZhu(haoYouId, beiZhu)
  beiZhuBanBen.value += 1
}

function jinRuLiaoTian(haoYouId: string): void {
  ziLiaoKaYongHuId.value = null
  void router.push(`/hao-you/${haoYouId}`)
}

function jinRuTongZhi(): void {
  void router.push('/tong-zhi')
}

function daKaiZiLiaoKa(yongHuId: string): void {
  ziLiaoKaYongHuId.value = yongHuId
}

function chongShiWenTiYanZheng(shenQing: HaoYouShenQingXiang): void {
  const muBiaoId = shenQing.jie_shou_zhe_id || shenQing.id
  if (!muBiaoId) return
  void router.push(`/dui-xiang-xin-xi/${encodeURIComponent(muBiaoId)}`)
}

function guanBiZiLiaoKa(): void {
  ziLiaoKaYongHuId.value = null
}

async function chuLiZiLiaoKaTianJia(
  yongHuId: string,
  fangShi?: JiaHaoYouFangShi,
  wenTi?: string,
): Promise<void> {
  guanBiZiLiaoKa()
  if (zhengZaiShenQing.value) return
  const moShi = fangShi || 'yan_zheng_xiao_xi'
  if (moShi === 'wu_xu_yan_zheng') {
    await zhiJieTianJia(yongHuId)
    return
  }
  kaiJiaHaoYouDuiHua(yongHuId, moShi, wenTi || '')
}

function tiaoDaoFenZu(shouZiMu: string): void {
  const gen = yeGen.value
  if (!gen) return
  const muBiao = gen.querySelector<HTMLElement>(`[data-fen-zu="${shouZiMu}"]`)
  if (!muBiao) return
  gen.scrollTo?.({ top: Math.max(0, muBiao.offsetTop - dingBuGao.value - 4), behavior: gunDongXingWei() })
}

function gunDongXingWei() {
  return jianShaoDongXiaoGuo() ? 'auto' : 'smooth'
}

let 概览任务: Promise<void> = Promise.resolve()
let 等首次加载停: (() => void) | null = null
let 概览可接管 = false

watch(
  () => haoYouCangKu.haoYouLieBiao,
  (lieBiao) => {
    if (!概览可接管) return
    概览任务 = gaiLan.jiaZai(lieBiao ?? [])
  },
)

function 等首次加载完成(): Promise<void> {
  if (haoYouCangKu.yiChuShiHua) return Promise.resolve()
  const 等待 = new Promise<void>((jieJue) => {
    等首次加载停 = watch(
      () => haoYouCangKu.yiChuShiHua,
      (完成) => {
        if (!完成) return
        等首次加载停?.()
        等首次加载停 = null
        jieJue()
      },
      { flush: 'sync' },
    )
  })
  void haoYouCangKu.chuShiHua()
  return 等待
}

onMounted(async () => {
  qunCangKu.sheZhiDangQianYongHu(用户仓库.dangQianYongHu?.id || '')
  if (route.query?.mianban === 'shenQing') dangQianMianBan.value = 'shenQing'
  const yuQunHao = typeof route.query?.qunHao === 'string' ? route.query.qunHao.trim() : ''
  if (route.query?.mianban === 'qun' || yuQunHao) {
    dangQianTab.value = 'qun'
    dangQianMianBan.value = 'qun'
    if (yuQunHao) qunSouSuoZi.value = yuQunHao
  }
  if (typeof 通知仓库.shuaXinTongZhiBiao === 'function') 通知仓库.shuaXinTongZhiBiao()
  if (typeof 通知仓库.jiaZaiPianHao === 'function') void 通知仓库.jiaZaiPianHao()
  if (typeof haoYouCangKu.shuaXinWeiDu === 'function') void haoYouCangKu.shuaXinWeiDu()
  gengXinDingBuGao()
  window.addEventListener('resize', gengXinDingBuGao)
  if (typeof ResizeObserver !== 'undefined' && dingBu.value) {
    dingBuGuanCha = new ResizeObserver(gengXinDingBuGao)
    dingBuGuanCha.observe(dingBu.value)
  }
  await 等首次加载完成()
  概览可接管 = true
  概览任务 = gaiLan.jiaZai(haoYouCangKu.haoYouLieBiao ?? [])
  await 概览任务
  if (dangQianTab.value === 'qun') {
    await chuShiHuaQun()
    if (yuQunHao) await zhiXingQunSouSuo()
  }
  await 首屏就绪()
})

onUnmounted(() => {
  window.removeEventListener('resize', gengXinDingBuGao)
  dingBuGuanCha?.disconnect()
  dingBuGuanCha = null
  等首次加载停?.()
  等首次加载停 = null
  haoYouCangKu.qingKong()
  gaiLan.qingKong()
})

defineExpose({ dangQianMianBan, dangQianTab, guanJianZi, benDiJieGuo, haoYouLieBiao, qunLieBiao })
</script>

<style scoped>
.hao-you-ye {
  --hao-you-ye-mian: rgba(18, 18, 20, 0.86);
  --hao-you-ye-bian: rgba(255, 255, 255, 0.1);
  --hao-you-ye-wen-ben: #ffffff;
  --hao-you-ye-ci-wen-ben: #d8d8de;
  --hao-you-ye-ruo-wen-ben: #b4b4bb;
  --hao-you-ka-mian: rgba(32, 32, 37, 0.92);
  --hao-you-ka-bian: rgba(255, 255, 255, 0.12);
  --hao-you-jin: #f0c86a;
  --hao-you-jin-mian: rgba(240, 200, 106, 0.14);
  --hao-you-zhu-beijing: #e8bb55;
  --hao-you-zhu-jianbian: linear-gradient(135deg, #f7d27a, #d9a441);
  --hao-you-zhu-wenben: #2a1d05;
  --hao-you-ding-bu-gao: 0px;
  position: relative;
  width: 100%;
  max-width: 720px;
  height: 100%;
  margin: 0 auto;
  padding: var(--jiange-zhong);
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  border-radius: var(--yuanjiao-da);
  border: 1px solid var(--hao-you-ye-bian);
  background: var(--hao-you-ye-mian);
  color: var(--hao-you-ye-wen-ben);
  scrollbar-width: thin;
  scrollbar-color: var(--gundong-tiao-huakuai) transparent;
}

:root[data-theme='light'] .hao-you-ye {
  --hao-you-ye-mian: rgba(255, 255, 255, 0.88);
  --hao-you-ye-bian: rgba(20, 22, 26, 0.1);
  --hao-you-ye-wen-ben: #14161a;
  --hao-you-ye-ci-wen-ben: #3f434a;
  --hao-you-ye-ruo-wen-ben: #55595f;
  --hao-you-ka-mian: rgba(255, 255, 255, 0.94);
  --hao-you-ka-bian: rgba(20, 22, 26, 0.1);
  --hao-you-jin: #6f4a06;
  --hao-you-jin-mian: rgba(154, 107, 18, 0.12);
}

.hao-you-ye::-webkit-scrollbar {
  width: var(--gundong-tiao-kuan-du);
}

.hao-you-ye::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--gundong-tiao-huakuai);
}

.hao-you-ye::-webkit-scrollbar-track {
  background: transparent;
}

.hao-you-ding-bu {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  padding-bottom: var(--jiange-12);
}

.hao-you-ding-bu.ding-bu-fu-gai {
  background: var(--hao-you-ye-mian);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.biao-ti-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.ye-biao-ti {
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  color: var(--hao-you-ye-wen-ben);
}

.ji-shu {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 12px;
  color: var(--hao-you-ye-ci-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shua-xin-anniu {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 50%;
  background: transparent;
  border: 1px solid transparent;
  color: var(--hao-you-ye-ci-wen-ben);
  cursor: pointer;
  transition: border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun), color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.shua-xin-anniu svg {
  width: 18px;
  height: 18px;
}

.shua-xin-anniu:hover:not(:disabled) {
  border-color: var(--hao-you-jin);
  color: var(--hao-you-jin);
}

.shua-xin-anniu:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.hao-you-sou-suo {
  --hao-you-sou-suo-yuan-jiao: 999px;
  --hao-you-sou-suo-gao: 44px;
  --hao-you-sou-suo-tu-kou: 18px;
  --hao-you-sou-suo-qing-kou: 44px;
  --hao-you-sou-suo-qing-tu: 16px;
  --hao-you-sou-suo-di: rgba(255, 255, 255, 0.08);
  --hao-you-sou-suo-bian: rgba(255, 255, 255, 0.12);
  --hao-you-sou-suo-tu-se: var(--hao-you-ye-ruo-wen-ben);
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  min-height: var(--hao-you-sou-suo-gao);
  padding: 0 var(--jiange-4) 0 var(--jiange-12);
  border-radius: var(--hao-you-sou-suo-yuan-jiao);
  background: var(--hao-you-sou-suo-di);
  border: 1px solid var(--hao-you-sou-suo-bian);
  transition: border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

:root[data-theme='light'] .hao-you-sou-suo {
  --hao-you-sou-suo-di: rgba(20, 22, 26, 0.05);
  --hao-you-sou-suo-bian: rgba(20, 22, 26, 0.1);
}

.hao-you-sou-suo:focus-within {
  border-color: var(--hao-you-jin);
}

.hao-you-sou-suo-tu {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--hao-you-sou-suo-tu-kou);
  height: var(--hao-you-sou-suo-tu-kou);
  color: var(--hao-you-sou-suo-tu-se);
}

.hao-you-sou-suo-tu svg {
  width: 100%;
  height: 100%;
}

.hao-you-ye .hao-you-sou-suo .hao-you-sou-suo-shu-ru {
  flex: 1;
  min-width: 0;
  min-height: var(--hao-you-sou-suo-gao);
  padding: 0;
  background-color: transparent;
  color: var(--hao-you-ye-wen-ben);
  font-size: var(--ziti-zhong);
  appearance: none;
}

#app .hao-you-sou-suo .hao-you-sou-suo-shu-ru,
#app .hao-you-sou-suo .hao-you-sou-suo-shu-ru:focus,
#app .hao-you-sou-suo .hao-you-sou-suo-shu-ru:read-only {
  border: 0 !important;
  border-bottom: 0 !important;
  background-image: none !important;
  background-size: auto !important;
  transition: none !important;
}

.hao-you-ye .hao-you-sou-suo .hao-you-sou-suo-shu-ru::placeholder {
  color: var(--hao-you-sou-suo-tu-se);
}

.hao-you-ye .hao-you-sou-suo .hao-you-sou-suo-shu-ru:focus,
.hao-you-ye .hao-you-sou-suo .hao-you-sou-suo-shu-ru:focus-visible {
  outline: none;
}

.hao-you-ye .hao-you-sou-suo .hao-you-sou-suo-shu-ru::-webkit-search-cancel-button {
  display: none;
}

.hao-you-sou-suo-qing {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--hao-you-sou-suo-qing-kou);
  height: var(--hao-you-sou-suo-qing-kou);
  padding: 0;
  border-radius: var(--hao-you-sou-suo-yuan-jiao);
  color: var(--hao-you-sou-suo-tu-se);
  cursor: pointer;
  transition: color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.hao-you-sou-suo-qing svg {
  width: var(--hao-you-sou-suo-qing-tu);
  height: var(--hao-you-sou-suo-qing-tu);
}

.hao-you-sou-suo-qing:hover {
  color: var(--hao-you-jin);
}

.cao-zuo-ti-shi {
  margin: 0;
  font-size: 13px;
  color: var(--hao-you-jin);
}

.ru-kou-qu {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--jiange-xiao);
}

.ru-kou-ka {
  display: flex;
  align-items: center;
  gap: var(--jiange-10);
  min-height: 64px;
  padding: var(--jiange-10) var(--jiange-12);
  border-radius: var(--yuanjiao-zhong);
  background: var(--hao-you-ka-mian);
  border: 1px solid var(--hao-you-ka-bian);
  text-align: left;
  color: var(--hao-you-ye-wen-ben);
  cursor: pointer;
  transition: border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun), transform var(--dongxiao-biaozhun) var(--quxian-tan-chu);
}

.ru-kou-ka:hover {
  border-color: var(--hao-you-jin);
}

.ru-kou-ka:active {
  transform: scale(0.985);
}

.ru-kou-tu {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--hao-you-jin-mian);
  color: var(--hao-you-jin);
}

.ru-kou-tu svg {
  width: 20px;
  height: 20px;
}

.ru-kou-wen-zi {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-2);
}

.ru-kou-biao-ti {
  font-size: 14px;
  font-weight: 600;
  color: var(--hao-you-ye-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ru-kou-shuo-ming {
  font-size: 12px;
  color: var(--hao-you-ye-ci-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hong-dian {
  flex: none;
  min-width: 20px;
  padding: 0 var(--jiange-6);
  border-radius: 999px;
  background-color: var(--tongzhi-badge-beijing);
  color: #ffffff;
  font-size: 11px;
  line-height: 18px;
  text-align: center;
}

.mian-ban {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  min-width: 0;
}

.mian-ban-tou {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.fan-hui-anniu {
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-6);
  min-height: 44px;
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: var(--yuanjiao-xiao);
  background: var(--hao-you-ka-mian);
  border: 1px solid var(--hao-you-ka-bian);
  color: var(--hao-you-ye-ci-wen-ben);
  font-size: 13px;
  cursor: pointer;
}

.fan-hui-anniu:hover {
  border-color: var(--hao-you-jin);
  color: var(--hao-you-jin);
}

.mian-ban-biao-ti {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--hao-you-ye-wen-ben);
}

.fen-ku-biao-ti {
  margin: var(--jiange-xiao) 0 0;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: var(--hao-you-ye-ci-wen-ben);
}

.zi-mu-lan {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-4);
  padding-bottom: var(--jiange-4);
}

.zi-mu-anniu {
  flex: none;
  min-width: 44px;
  min-height: 44px;
  padding: 0 var(--jiange-6);
  border-radius: var(--yuanjiao-xiao);
  background: var(--hao-you-ka-mian);
  border: 1px solid var(--hao-you-ka-bian);
  color: var(--hao-you-ye-ci-wen-ben);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun), color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.zi-mu-anniu:hover {
  border-color: var(--hao-you-jin);
  color: var(--hao-you-jin);
}

.fen-zu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
}

.fen-zu-biao-ti {
  position: sticky;
  top: var(--hao-you-ding-bu-gao);
  z-index: 1;
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  margin: 0;
  padding: var(--jiange-6) 0;
  background: var(--hao-you-ye-mian);
  font-size: 12px;
  font-weight: 600;
  color: var(--hao-you-ye-ci-wen-ben);
}

.fen-zu-zi {
  color: var(--hao-you-jin);
}

.fen-zu-shu {
  font-size: 11px;
  color: var(--hao-you-ye-ruo-wen-ben);
}

.fen-zu-xian {
  flex: 1;
  height: 1px;
  background: var(--hao-you-ye-bian);
}

.lie-biao,
.shen-qing-lie-biao,
.jie-guo-lie-biao {
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
}

.shen-qing-tiao,
.jie-guo-tiao {
  display: flex;
  align-items: center;
  gap: var(--jiange-10);
  min-height: 60px;
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: var(--yuanjiao-zhong);
  background: var(--hao-you-ka-mian);
  border: 1px solid var(--hao-you-ka-bian);
}

.zhi-liao-anniu {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
}

.zhi-liao-tou-xiang {
  display: block;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  overflow: hidden;
  background: var(--zhuse);
  font-size: 17px;
  color: #ffffff;
}

.jie-guo-wen-zi {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-2);
}

.jie-guo-ming {
  font-size: 14px;
  font-weight: 600;
  color: var(--hao-you-ye-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jie-guo-fu {
  font-size: 12px;
  color: var(--hao-you-ye-ci-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zhu-anniu,
.ci-anniu,
.quan-zhan-anniu {
  flex: none;
  min-height: 44px;
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: var(--yuanjiao-xiao);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: filter var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.zhu-anniu,
.quan-zhan-anniu {
  border: 1px solid transparent;
  background-color: var(--hao-you-zhu-beijing);
  background-image: var(--hao-you-zhu-jianbian);
  color: var(--hao-you-zhu-wenben);
}

.zhu-anniu:hover:not(:disabled),
.quan-zhan-anniu:hover:not(:disabled) {
  filter: brightness(1.06);
}

.zhu-anniu:disabled,
.quan-zhan-anniu:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ci-anniu {
  background: transparent;
  border: 1px solid var(--hao-you-ka-bian);
  color: var(--hao-you-ye-ci-wen-ben);
}

.ci-anniu:hover {
  border-color: var(--cuowu-yanse);
  color: var(--cuowu-yanse);
}

.shen-qing-anniu-zu {
  display: flex;
  gap: var(--jiange-6);
}

.quan-zhan-anniu {
  align-self: flex-start;
  margin-top: var(--jiange-4);
}

.wu-jie-guo {
  margin: 0;
  font-size: 13px;
  color: var(--hao-you-ye-ci-wen-ben);
}

.cuo-wu-ti-shi {
  margin: 0;
  font-size: 13px;
  color: var(--cuowu-yanse);
}

.shen-qing-dai-rengong {
  color: var(--cuowu-yanse);
}

.yan-zheng-qu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.yan-zheng-wen-ti {
  margin: 0;
  font-size: var(--ziti-zhong);
  font-weight: 600;
  line-height: 1.5;
  color: var(--wenben-zhuse);
}

.yan-zheng-shu-ru {
  width: 100%;
  box-sizing: border-box;
  min-height: var(--shuru-anniu-re-ku);
  padding: var(--jiange-xiao) var(--jiange-12);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-xiao);
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: var(--ziti-zhong);
  font-family: inherit;
}

.yan-zheng-shu-ru:focus {
  outline: none;
  border-color: var(--zhuse);
}

.yan-zheng-cuo-wu {
  margin: 0;
  font-size: var(--ziti-xiao-jia);
  color: var(--cuowu-yanse);
}

.tong-ji {
  margin: var(--jiange-xiao) 0 0;
  text-align: center;
  font-size: 12px;
  color: var(--hao-you-ye-ruo-wen-ben);
}

@media (max-width: 420px) {
  .ru-kou-qu {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 767px) {
  .hao-you-ye {
    padding: var(--jiange-12);
    border-radius: 0;
  }

  .ye-biao-ti {
    font-size: 18px;
  }
}

.hao-you-mian-ban-enter-active,
.hao-you-mian-ban-leave-active {
  transition: opacity var(--dongxiao-biaozhun) var(--quxian-biao-zhun), transform var(--dongxiao-biaozhun) var(--quxian-tan-chu);
}

.hao-you-mian-ban-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.hao-you-mian-ban-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .ru-kou-ka,
  .zi-mu-anniu,
  .shua-xin-anniu,
  .hao-you-tab-an,
  .qun-tiao-an,
  .hao-you-mian-ban-enter-active,
  .hao-you-mian-ban-leave-active {
    transition: none;
  }
}

.hao-you-lie-biao-enter-active,
.hao-you-lie-biao-leave-active,
.hao-you-lie-biao-move {
  transition:
    opacity var(--dongxiao-man) var(--quxian-biao-zhun),
    transform var(--dongxiao-man) var(--quxian-biao-zhun);
}

.hao-you-lie-biao-enter-from,
.hao-you-lie-biao-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.hao-you-lie-biao-leave-active {
  position: absolute;
  left: 0;
  right: 0;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .hao-you-lie-biao-enter-active,
  .hao-you-lie-biao-leave-active,
  .hao-you-lie-biao-move {
    transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
  }

  .hao-you-lie-biao-enter-from,
  .hao-you-lie-biao-leave-to {
    transform: none;
  }
}

.hao-you-tiao-ke {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
  list-style: none;
}

.hao-you-tiao-ke > .hao-you-tiao {
  width: 100%;
}

.hao-you-weidu-jiaobiao {
  position: absolute;
  top: var(--jiange-6);
  right: var(--jiange-6);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 var(--jiange-4);
  border-radius: 999px;
  background: #ff4d6d;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 0 0 2px rgba(18, 18, 20, 0.6);
}

:root[data-theme='light'] .hao-you-weidu-jiaobiao {
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.9);
}

.hao-you-tongzhi-san-tai {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--jiange-4);
  flex-wrap: wrap;
  padding: 0 var(--jiange-6);
}

.hao-you-tongzhi-an {
  min-height: 28px;
  padding: var(--jiange-2) var(--jiange-6);
  font-size: 11px;
}

.hao-you-tongzhi-an--xuan {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--yanse-biaobai) 30%, transparent);
}

.hao-you-tab-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
}

.hao-you-tab-an {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-4);
  min-height: 36px;
  padding: var(--jiange-4) var(--jiange-12);
  border-radius: 999px;
  border: 1px solid var(--hao-you-ka-bian);
  background: transparent;
  color: var(--hao-you-ye-ci-wen-ben);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun), color var(--dongxiao-biaozhun) var(--quxian-biao-zhun), background-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.hao-you-tab-an:hover {
  border-color: var(--hao-you-jin);
  color: var(--hao-you-jin);
}

.hao-you-tab-an--xuan {
  border-color: transparent;
  background: var(--hao-you-jin-mian);
  color: var(--hao-you-jin);
}

.hao-you-tab-jiaobiao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 var(--jiange-4);
  border-radius: 999px;
  background: var(--tongzhi-badge-beijing);
  color: #ffffff;
  font-size: 11px;
  line-height: 1;
}

.qun-sou-suo-an {
  flex: none;
  min-height: 36px;
  padding: 0 var(--jiange-12);
  border-radius: 999px;
  border: 1px solid transparent;
  background: var(--hao-you-jin-mian);
  color: var(--hao-you-jin);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.qun-sou-suo-an:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.qun-mian-ban-caozuo {
  display: flex;
  gap: var(--jiange-xiao);
}

.qun-sou-suo-jie-guo {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
}

.qun-ka-pian {
  display: flex;
  align-items: center;
  gap: var(--jiange-10);
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: var(--yuanjiao-zhong);
  background: var(--hao-you-ka-mian);
  border: 1px solid var(--hao-you-ka-bian);
}

.qun-ka-pian--duihua {
  background: transparent;
}

.qun-ka-touxiang {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  overflow: hidden;
  border-radius: 50%;
  background: var(--hao-you-jin-mian);
}

.qun-ka-touxiang-zhan {
  font-size: 18px;
  font-weight: 600;
  color: var(--hao-you-jin);
}

.qun-ka-wen {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-2);
}

.qun-ka-ming {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--hao-you-ye-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qun-ka-fu {
  margin: 0;
  font-size: 12px;
  color: var(--hao-you-ye-ci-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qun-ka-jianjie {
  margin: 0;
  font-size: 12px;
  color: var(--hao-you-ye-ruo-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qun-lie-biao {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
}

.qun-tiao {
  list-style: none;
}

.qun-tiao-an {
  display: flex;
  align-items: center;
  gap: var(--jiange-10);
  width: 100%;
  min-height: 64px;
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: var(--yuanjiao-zhong);
  background: var(--hao-you-ka-mian);
  border: 1px solid var(--hao-you-ka-bian);
  text-align: left;
  color: var(--hao-you-ye-wen-ben);
  cursor: pointer;
  transition: border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.qun-tiao-an:hover {
  border-color: var(--hao-you-jin);
}

.qun-tiao-touxiang {
  flex: none;
  display: inline-flex;
  width: 44px;
  height: 44px;
  overflow: hidden;
  border-radius: 50%;
  background: var(--hao-you-jin-mian);
}

.qun-tiao-touxiang-tu {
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
  background: var(--hao-you-ka-mian);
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
  background: var(--hao-you-ka-bian);
}

.qun-tiao-wen {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-2);
}

.qun-tiao-ming-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-4);
  min-width: 0;
}

.qun-tiao-ming {
  font-size: 14px;
  font-weight: 600;
  color: var(--hao-you-ye-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qun-tiao-biaoji {
  flex: none;
  padding: 0 var(--jiange-4);
  border-radius: 4px;
  background: var(--hao-you-jin-mian);
  color: var(--hao-you-jin);
  font-size: 11px;
  line-height: 16px;
}

.qun-tiao-biaoji--zhi {
  background: var(--hao-you-zhu-beijing);
  color: var(--hao-you-zhu-wenben);
}

.qun-tiao-biaoji--mian {
  background: transparent;
  border: 1px solid var(--hao-you-ka-bian);
  color: var(--hao-you-ye-ruo-wen-ben);
}

.qun-tiao-zhaiyao {
  font-size: 12px;
  color: var(--hao-you-ye-ci-wen-ben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qun-tiao-you {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--jiange-4);
}

.qun-tiao-shijian {
  font-size: 11px;
  color: var(--hao-you-ye-ruo-wen-ben);
  white-space: nowrap;
}

.qun-tiao-weidu {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 var(--jiange-4);
  border-radius: 999px;
  background: #ff4d6d;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.qun-tiao-tiji {
  padding: 0 var(--jiange-4);
  border-radius: 999px;
  background: var(--hao-you-jin-mian);
  color: var(--hao-you-jin);
  font-size: 11px;
  line-height: 16px;
}

.qun-duihua-nei {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.qun-duihua-tab-hang {
  display: flex;
  gap: var(--jiange-6);
}

.qun-duihua-tab {
  padding: var(--jiange-4) var(--jiange-12);
  border-radius: 999px;
  border: 1px solid var(--biankuang-yanse);
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: 13px;
  cursor: pointer;
}

.qun-duihua-tab--xuan {
  border-color: transparent;
  background: var(--zhuse);
  color: #ffffff;
}

.qun-duihua-biaoqian {
  font-size: 13px;
  color: var(--wenben-ciuse);
}

.qun-duihua-xiao-biaoti {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  margin: var(--jiange-4) 0 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.qun-duihua-tishi {
  font-size: 12px;
  font-weight: 400;
  color: var(--wenben-tishi);
}

.qun-duihua-xuan-lie {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
  max-height: 160px;
  overflow-y: auto;
}

.qun-duihua-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.qun-duihua-shuo-ming {
  margin: 0;
  font-size: 13px;
  color: var(--wenben-ciuse);
}

.qun-duihua-kouling {
  flex: 1;
  min-width: 0;
}
</style>
