<template>
  <div ref="页根" class="liaotian-yemian" data-chat-scope="true">
    <div
      v-if="fuPanMoShi && fuPanDengDaiZhuangTai !== 'guanBi'"
      class="fupan-dengdai-men"
      data-testid="fu-pan-deng-dai-men"
      role="status"
      aria-live="polite"
    >
      <p class="fupan-dengdai-wen" data-testid="fu-pan-deng-dai-wen">
        {{
          fuPanDengDaiZhuangTai === 'shiBai'
            ? fuPanShiBaiYuanYin || huoQuFanYi('zhanJi', 'fuPanShengChengShiBai')
            : huoQuFanYi('zhanJi', 'fuPanShengChengZhong')
        }}
      </p>
      <button
        v-if="fuPanDengDaiZhuangTai === 'shiBai'"
        type="button"
        class="fupan-dengdai-tuichu"
        data-testid="fu-pan-deng-dai-chong-shi"
        @click="chongShiFuPanJiaZai"
      >
        {{ huoQuFanYi('zhanJi', 'fuPanChongShi') }}
      </button>
      <button type="button" class="fupan-dengdai-tuichu" @click="tuiChuFuPanAnQuan">
        {{ huoQuFanYi('zhanJi', 'tuiChuFuPan') }}
      </button>
    </div>
    <div class="liaotian-dingbu">
      <TiShiDai :cuo-wu="fuPanMoShi ? null : 聊天仓库.cuoWuXinXi" :zeng-liang="fuPanMoShi ? null : 聊天仓库.haoGanDuZengLiangBiaoQian" />
      <div v-if="!fuPanWuLiaoTianJiLu && 聊天仓库.jiaoSeQianTaiCuoWu">
        <RequestError
          :cuo-wu="聊天仓库.jiaoSeQianTaiCuoWu"
          mi-xi
          @chong-shi="chongShiJiaZai"
        />
      </div>
    </div>
    <LiaoTianMianBan
      ref="mianBanJiaGou"
      yuan-su="main"
      class="xiaoxi-quyu"
      role="log"
      aria-live="polite"
      :shi-gun-dong="true"
      :aria-label="huoQuFanYi('liaoTian', 'xiaoXiLieBiao')"
      @scroll="chuLiGunDong"
    >
      <XiaoXiGuJia
        v-if="!fuPanWuLiaoTianJiLu && 聊天仓库.shouPingJiaZaiZhong && 聊天仓库.xiaoXiLieBiao.length === 0"
        :hang-pei-zhi="GuJiaQiPaoPeiZhi"
        ding-di
      />
      <div v-else-if="!fuPanWuLiaoTianJiLu && 聊天仓库.jiaZaiShiBai" class="jiazai-shibai-qu">
        <svg class="shibai-chahua" viewBox="0 0 72 48" fill="none" aria-hidden="true">
          <circle cx="34" cy="24" r="16" fill="currentColor" />
          <circle cx="28" cy="20" r="4.5" fill="var(--liaotian-beijing)" opacity="0.35" />
          <circle cx="39" cy="28" r="3" fill="var(--liaotian-beijing)" opacity="0.35" />
          <path
            d="M58 10l1.8 3.6L63.5 15l-3.7 1.4L58 20l-1.8-3.6L52.5 15l3.7-1.4z"
            fill="currentColor"
            opacity="0.55"
          />
        </svg>
        <p class="shibai-biaoti">{{ huoQuFanYi('liaoTian', 'jiaZaiShiBai') }}</p>
        <div class="shibai-tishi">
          <RequestError
            :cuo-wu="聊天仓库.shouPingQianTaiCuoWu"
            mi-xi
            @chong-shi="chongShiJiaZai"
          />
        </div>
      </div>
      <TransitionGroup
        v-if="!fuPanWuLiaoTianJiLu"
        name="xiaoxi-guodu"
        tag="div"
        class="xiaoxi-liebiao"
      >
        <template v-for="(zu, suoYin) in xiaoXiFenZu" :key="'zu-' + suoYin">
          <ShiJianTiao :shi-jian="zu.shiJian" :shi-jian-chuo="zu.shiJianChuo" />
          <template v-for="xiaoXi in zu.xiaoXiLieBiao" :key="xiaoXi.ke_hu_duan_id || xiaoXi.id">
            <XiaoXiHang
              v-if="xiaoXi.lei_xing !== 'neiXinHuoDong'"
              :id="yinYongXiangId(xiaoXi)"
              :shi-ben-ren="xiaoXi.fa_song_zhe_lei_xing === 'yonghu'"
              :lei-ming="{
                'xitong-xiaoxi': shiXiTongXiaoXi(xiaoXi),
                'chehui-xiaoxi': xiaoXi.yi_che_hui,
              }"
              :xian-shi-tou-xiang="!xiaoXi.yi_che_hui && !shiXiTongXiaoXi(xiaoXi)"
              :tou-xiang="huoQuXiaoXiTouXiang(xiaoXi)"
              :mo-ren-zi="huoQuXiaoXiTouXiang(xiaoXi)"
              :shen-fen="huoQuXiaoXiShenFen(xiaoXi)"
              :wu-wai-ke="xiaoXi.yi_che_hui || shiXiTongXiaoXi(xiaoXi)"
              :che-hui-wen-ben="xiaoXi.yi_che_hui ? xiaoXi.nei_rong : ''"
              :ke-chong-bian="xiaoXi.yi_che_hui && 聊天仓库.chongBianKeYongJiHe.has(xiaoXi.id)"
              :wai-ke-lei-ming="qiPaoWaiKeLeiMing(xiaoXi)"
              :fa-song-zhong="!fuPanMoShi && xiaoXi.fa_song_zhe_lei_xing === 'yonghu' && xiaoXi.fa_song_zhong === true"
              :fa-song-shi-bai="
                !fuPanMoShi &&
                xiaoXi.fa_song_zhe_lei_xing === 'yonghu' &&
                !xiaoXi.fa_song_zhong &&
                shiFaSongShiBai(xiaoXi)
              "
              :fa-song-ti-shi="huoQuFaSongZhuangTaiTiShi(xiaoXi)"
              :ke-dian-ji-tou-xiang="!xiaoXi.yi_che_hui && !shiXiTongXiaoXi(xiaoXi)"
              @dian-ji-tou-xiang="dianJiXiaoXiTouXiang(xiaoXi)"
              @chong-xin-bian-ji="chuLiChongXinBianJi(xiaoXi)"
              @chong-xin-fa-song="chongShiFaSongXiaoXi(xiaoXi)"
              @contextmenu.prevent="fuPanMoShi ? null : daKaiCaiDan(xiaoXi, $event)"
              @touchstart="fuPanMoShi ? null : chuMoKaiShi(xiaoXi, $event)"
              @touchend="chuMoJieShu"
              @touchcancel="chuMoJieShu"
              @touchmove="fuPanMoShi ? null : chuMoYiDongQuXiao($event)"
            >
              <template v-if="shiXiTongXiaoXi(xiaoXi)">
                <div class="xitong-neirong">
                  {{ xiaoXi.nei_rong }}
                </div>
              </template>
              <template
                v-else-if="
                  (xiaoXi.lei_xing === 'tuPian' || xiaoXi.lei_xing === 'biaoQingBao') &&
                  !shiXuYaoKuaiXuanRan(xiaoXi)
                "
              >
                <TuPianQiPao
                  :url="huoQuXiaoXiMeiTiURL(xiaoXi) || ''"
                  :lei-bie="xiaoXi.mei_ti_lei_bie"
                  :kuan="xiaoXi.mei_ti_kuan"
                  :gao="xiaoXi.mei_ti_gao"
                  @dian-ji="daKaiTuPianYuLan(xiaoXi, $event)"
                  @cuo-wu="shuaXinMeiTiURL(xiaoXi, $event)"
                />
              </template>
              <template v-else-if="xiaoXi.lei_xing === 'yuYin'">
                <YuYinQiPao
                  :xiao-xi="xiaoXi"
                  :bo-fang-zhong="shiYuYinBoFangZhong(xiaoXi)"
                  :xuan-zhong="shiYuYinXuanZhong(xiaoXi)"
                  :jin-du-miao="huoQuBoFangJinDu(xiaoXi)"
                  :zong-miao="huoQuBoFangZongMiao(xiaoXi)"
                  :shi-ben-ren="xiaoXi.fa_song_zhe_lei_xing === 'yonghu'"
                  :zhuan-xie-zhong="shiYuYinZhuanXieZhong(xiaoXi)"
                  :zhuan-wen-zhan-kai="shiZhuanWenZiZhanKai(xiaoXi)"
                  :zhuan-wen-shi-bai="shiZhuanWenZiShiBai(xiaoXi)"
                  :zhuan-wen-ben="huoQuZhuanWenZi(xiaoXi)"
                  @qie-huan="chuLiYuYinDianJi(xiaoXi)"
                  @tiao-zhuan="tiaoZhuanYuYinJinDu(xiaoXi, $event)"
                  @qie-huan-zhuan-wen-zi="qieHuanZhuanWenZiXianShi(xiaoXi)"
                />
              </template>
              <template v-else-if="xiaoXi.lei_xing === 'wenJian'">
                <video
                  v-if="shiShiPinXiaoXi(xiaoXi)"
                  class="shipin-xianshi"
                  :src="huoQuXiaoXiMeiTiURL(xiaoXi)"
                  controls
                  preload="metadata"
                  :aria-label="huoQuFanYi('duoMeiTi', 'boFangShiPin')"
                  @error="shuaXinMeiTiURL(xiaoXi, $event)"
                />
                <WenJianQiPao
                  :shi-ben-ren="xiaoXi.fa_song_zhe_lei_xing === 'yonghu'"
                  :ming-cheng="huoQuWenJianMing(xiaoXi)"
                  :da-xiao="huoQuWenJianDaXiaoWenBen(xiaoXi)"
                  :xia-zai-di-zhi="huoQuXiaoXiMeiTiURL(xiaoXi)"
                  :xia-zai-ming="huoQuWenJianMing(xiaoXi)"
                />
              </template>
              <template v-else>
                <TuWenKuai
                  v-if="shiChunTuXiaoXi(xiaoXi)"
                  :kuai-lie-biao="huoQuXianShiKuai(xiaoXi)"
                  :tu-di-zhi="huoQuXiaoXiMeiTiURL(xiaoXi)"
                  :tu-kuan="xiaoXi.mei_ti_kuan"
                  :tu-gao="xiaoXi.mei_ti_gao"
                  @dian-ji="daKaiTuPianYuLan(xiaoXi, $event)"
                  @cuo-wu="shuaXinMeiTiURL(xiaoXi, $event)"
                />
                <QiPaoRongQi v-else :shi-ben-ren="xiaoXi.fa_song_zhe_lei_xing === 'yonghu'">
                  <TuWenKuai
                    v-if="shiXuYaoKuaiXuanRan(xiaoXi)"
                    :kuai-lie-biao="huoQuXianShiKuai(xiaoXi)"
                    :tu-di-zhi="huoQuXiaoXiMeiTiURL(xiaoXi)"
                    :tu-kuan="xiaoXi.mei_ti_kuan"
                    :tu-gao="xiaoXi.mei_ti_gao"
                    @dian-ji="daKaiTuPianYuLan(xiaoXi, $event)"
                    @cuo-wu="shuaXinMeiTiURL(xiaoXi, $event)"
                  />
                  <WenBenNeiLian v-else :nei-rong="xiaoXi.nei_rong" />
                </QiPaoRongQi>
                <YinYongQiPaoKuai
                  v-if="xiaoXi.bei_yong_xiao_xi_id"
                  :bei-yong-xiao-xi-id="xiaoXi.bei_yong_xiao_xi_id"
                  :lie-biao="聊天仓库.xiaoXiLieBiao"
                  :gun-dong-rong-qi="huoQuXiaoXiGunDongRongQi"
                  :fa-song-zhe-ming="yinYongFaSongZheMing"
                />
                <FanYiJieGuo
                  v-if="
                    shiFanYiZhong(xiaoXi) ||
                    shiFanYiZhanKai(xiaoXi) ||
                    shiFanYiChuCuo(xiaoXi) ||
                    shiFanYiKong(xiaoXi)
                  "
                  :zhuang-tai="huoQuFanYiZhuangTai(xiaoXi)"
                  :jie-guo="huoQuFanYiJieGuo(xiaoXi) || ''"
                  :cuo-wu="huoQuFanYiCuoWu(xiaoXi)"
                  :yuan-yu="fanYiYuanYu"
                  :mu-biao-yu="fanYiMuBiaoYu"
                  :fu-zhi-wen-ben="fuZhiWenBen"
                  @geng-xin-yuan-yu="gaiFanYiYuanYu($event, xiaoXi)"
                  @geng-xin-mu-biao-yu="gaiFanYiMuBiaoYu($event, xiaoXi)"
                  @chong-shi="chongXinFanYi(xiaoXi)"
                />
              </template>
            </XiaoXiHang>
            <FuPanDianPing
              v-if="
                fuPanMoShi &&
                !fuPanWuLiaoTianJiLu &&
                !xiaoXi.yi_che_hui &&
                xiaoXi.lei_xing !== 'xitong' &&
                huoQuJuPiZhu(xiaoXi.id)
              "
              :key="'ju-pizhu-' + xiaoXi.id"
              :xiao-xi-id="xiaoXi.id"
              :xiang="huoQuJuPiZhu(xiaoXi.id)!"
              :fa-song-zhe-lei-xing="xiaoXi.fa_song_zhe_lei_xing"
              :qing-gan-lei-xing="huoQuQingGanLeiXing(huoQuJuPiZhu(xiaoXi.id)?.qing_gan)"
            />
            <FuPanDianPing
              v-if="
                fuPanMoShi &&
                !fuPanWuLiaoTianJiLu &&
                !xiaoXi.yi_che_hui &&
                xiaoXi.lei_xing !== 'xitong' &&
                huoQuDuanPiZhu(xiaoXi.id)
              "
              :key="'duan-pizhu-' + xiaoXi.id"
              :xiao-xi-id="xiaoXi.id"
              :xiang="huoQuDuanPiZhu(xiaoXi.id)!"
              :fa-song-zhe-lei-xing="xiaoXi.fa_song_zhe_lei_xing"
              :qing-gan-lei-xing="huoQuQingGanLeiXing(huoQuDuanPiZhu(xiaoXi.id)?.qing_gan)"
            />
          </template>
        </template>
      </TransitionGroup>
      <div
        v-if="fuPanMoShi && fuPanWuLiaoTianJiLu"
        class="fupan-jiazai-qu"
        role="status"
        data-testid="fu-pan-wu-liao-tian-ji-lu"
      >
        <div class="fupan-jiazai-tishi fupan-wu-liao-tian-ji-lu-tishi">
          {{ huoQuFanYi('zhanJi', 'fuPanWuLiaoTianJiLu') }}
        </div>
      </div>
      <div
        v-if="fuPanMoShi && fuPanZongJie"
        class="fupan-zongjie-qu"
        :class="{ 'you-fen-kuai': fuPanZongJieFenKuai }"
        data-testid="fu-pan-zong-jie"
      >
        <div class="fupan-zongjie-biaoti">{{ huoQuFanYi('zhanJi', 'fuPanZongJie') }}</div>
        <div
          v-if="fuPanGuDingZiDuan.length > 0 || fuPanZhaXingTiShi"
          class="fupan-guding-kuai"
          data-testid="fu-pan-gu-ding-zi-duan"
        >
          <div v-for="xiang in fuPanGuDingZiDuan" :key="'guding-' + xiang.biaoTi" class="fupan-guding-hang">
            <span class="fupan-guding-biaoqian">{{ xiang.biaoTi }}</span>
            <span class="fupan-guding-neirong">{{ xiang.neiRong }}</span>
          </div>
          <div v-if="fuPanZhaXingTiShi" class="fupan-guding-hang fupan-zha-xing-hang">
            <span class="jinggao-tubiao">⚠</span>
            <span class="fupan-guding-neirong">{{ fuPanZhaXingTiShi }}</span>
          </div>
          <div v-if="fuPanZhaXingTiShi" class="fupan-zha-xing-jing-gao">
            {{ huoQuFanYi('zhanJi', 'zhaXingJingGao') }}
          </div>
        </div>
        <template v-if="fuPanZongJieFenKuai">
          <div v-if="fuPanJieJuFenKuai.length > 0" class="fupan-jieju-kuai" data-testid="fu-pan-jie-ju">
            <div v-for="fenKuai in fuPanJieJuFenKuai" :key="'jieju-' + fenKuai.biaoTi" class="fupan-jieju-hang">
              <span class="fupan-jieju-biaoqian">{{ fenKuai.biaoTi }}</span>
              <span class="fupan-jieju-neirong">{{ fenKuai.neiRong }}</span>
            </div>
          </div>
          <div
            v-for="(fenKuai, suoYin) in fuPanQiTaFenKuai"
            :key="'zongjie-' + suoYin"
            class="fupan-zongjie-fenkuai"
            :class="{ 'jinggao-fenkuai': fenKuai.jingGao }"
          >
            <div class="fupan-zongjie-fenkuai-biaoti">
              <span v-if="fenKuai.jingGao" class="jinggao-tubiao">⚠</span>
              <span>{{ fenKuai.biaoTi }}</span>
            </div>
            <div class="fupan-zongjie-fenkuai-neirong">{{ fenKuai.neiRong }}</div>
          </div>
        </template>
        <div v-else class="fupan-zongjie-neirong">{{ fuPanZongJie }}</div>
      </div>
    </LiaoTianMianBan>

    <div
      v-if="聊天仓库.weiJiGanYu"
      class="wei-ji-tan-chuang"
      role="alertdialog"
      aria-modal="true"
      :aria-label="huoQuFanYi('liaoTian', 'weiJiGanYuBiaoTi')"
      data-testid="wei-ji-tan-chuang"
    >
      <div class="wei-ji-nei">
        <h2>{{ huoQuFanYi('liaoTian', 'weiJiGanYuBiaoTi') }}</h2>
        <p>{{ 聊天仓库.weiJiGanYu.ganYuTiShi }}</p>
        <p class="wei-ji-re-xian">{{ 聊天仓库.weiJiGanYu.yuanZhuReXian }}</p>
        <div class="wei-ji-an-niu-zu">
          <a
            class="wei-ji-bo-da"
            :href="`tel:${String(聊天仓库.weiJiGanYu.yuanZhuReXian).split(',')[0]}`"
            data-testid="wei-ji-bo-da"
          >{{ huoQuFanYi('liaoTian', 'weiJiBoDaReXian') }}</a>
          <button
            type="button"
            class="wei-ji-guan-bi"
            data-testid="wei-ji-guan-bi"
            @click="聊天仓库.guanBiWeiJiGanYu()"
          >
            {{ huoQuFanYi('liaoTian', 'weiJiZhiXiao') }}
          </button>
        </div>
      </div>
    </div>

    <footer class="shuru-quyu weixin-shuru">
      <div v-if="fuPanMoShi" class="fupan-dibu-lan">
        <button class="fupan-tuichu-anniu" @click="tuiChuFuPanAnQuan">
          {{ huoQuFanYi('zhanJi', 'tuiChuFuPan') }}
        </button>
      </div>
      <div v-else-if="liaoTianSuoDing" class="suoding-tishi">
        {{ huoQuFanYi('liaoTian', 'youXiYiJieShu') }}
      </div>
      <ShuRuGongJuLan
        v-else
        :ke-fa-song="keYiFaSong"
        :fa-song-wen-zi="huoQuFanYi('liaoTian', 'faSong')"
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
        @dian-ji-lu-yin="qieHuanLuYinMoShi"
        @zhun-bei="zhunBeiLuYin"
        @kai-shi="kaiShiLuYin"
        @yi-dong="chuLiLuYinYiDong"
        @song-kai="songKaiLuYin"
        @qu-xiao="quXiaoLuYin"
        @dian-ji-biao-qing="qieHuanEmojiMianBan"
        @dian-ji-geng-duo="qieHuanGengDuoMianBan"
        @qie-huan-zhan-kai="qieHuanZhanKaiDang"
        @fa-song="faSong"
      >
        <template #yin-yong>
          <YinYongTiao
            v-if="yinYongXiaoXi"
            :zhai-yao="huoQuYinYongZhaiYao(yinYongXiaoXi)"
            :fa-song-zhe-ming="yinYongFaSongZheMing(yinYongXiaoXi)"
            @guan-bi="quXiaoYinYong"
          />
        </template>
        <TuWenShuRuQu
          ref="shuRuKuangRef"
          :kuai-lie-biao="daiFaKuai"
          :wen-ben="shuRuNeiRong"
          :guang-biao="daiFaGuangBiao"
          :zhan-wei-fu="huoQuFanYi('liaoTian', 'shuRuXiaoXi')"
          :zui-da-chang-du="XiaoXiPeiZhi.zuiDaXiaoXiChangDu"
          :zhan-kai="shuRuKuangZhanKai"
          :jin-zhi-ju-jiao="mianBanDangQian !== 'wu'"
          @nei-rong-bian-hua="shuRuQuDuoHang = $event"
          @geng-xin-guang-biao="daiFaGengXinGuangBiao"
          @bian-ji="chuLiShuRuQuBianJi"
          @cha-ru-wen-ben="chaRuShuRuQuWenBen"
          @fa-song="faSong"
          @ju-jiao="chuLiShuRuKuangJuJiao"
          @zhan-tie="chuLiZhanTie"
          @tuo-fang="chuLiTuoFang"
          @shan-chu="shanChuDaiFaKuai"
          @yi-dong="yiDongDaiFaKuai"
          @gao-bian="chuLiMianBanGaoBian"
        />
      </ShuRuGongJuLan>
      <div v-if="caoGaoYiHuiFu" class="shuru-fu-zhu" role="status">
        <span class="fasong-cuowu">{{ huoQuFanYi('tongYong', 'caoGaoYiHuiFu') }}</span>
      </div>
      
      <div v-if="biaoQingCaoZuoTiShi" class="shuru-fu-zhu" role="status">
        <span class="biaoqing-tishi">{{ biaoQingCaoZuoTiShi }}</span>
      </div>
      <div v-if="聊天仓库.shiPinShengChengZhong" class="shuru-fu-zhu" role="status">
        <span class="shipin-shengcheng-tishi">{{ huoQuFanYi('duoMeiTi', 'shiPinShengChengZhongTiShi') }}</span>
      </div>
      <QieHuanMianBan :dang-qian="mianBanDangQian" :dan-du-dong-hua="true" @gao-bian="chuLiMianBanGaoBian">
        <template #yi>
          <BiaoQingMianBan
            :zhan-kai="!fuPanMoShi && emojiMianBanZhanKai"
            :rong-qi="biaoQingMianBanRongQi"
            :que-ren-shou-quan="queRenTuPianShouQuan"
            @guan-bi="emojiMianBanZhanKai = false"
            @fa-song-biao-qing-bao="faSongBiaoQing"
            @she-zhi-cuo-wu="聊天仓库.sheZhiCuoWu"
          />
        </template>
        <template #er>
          <GengDuoMianBan
            :zhan-kai="!fuPanMoShi && gengDuoMianBanZhanKai"
            :sheng-cheng-zhong="聊天仓库.wenJianShengChengZhong"
            :shi-pin-sheng-cheng-zhong="聊天仓库.shiPinShengChengZhong"
            :ke-sheng-tu="true"
            :sheng-tu-zhong="聊天仓库.shengTuShengChengZhong"
            :can-kao-tu-lie-biao="keYongCanKaoTuLieBiao"
            @dian-ji-xiang-ce="daKaiXiangCe"
            @dian-ji-wen-jian="daKaiWenJianXuanZe"
            @sheng-cheng-wen-jian="chuLiShengChengWenJian"
            @sheng-cheng-shi-pin="chuLiShengChengShiPin"
            @sheng-cheng-tu="chuLiShengChengTu"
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

    <Teleport to="body">
      <Transition name="youce-huadong">
        <JunShiZhiDao
          v-if="junShiZhanKai && !fuPanMoShi"
          :jiao-se-id="聊天仓库.jiaoSeXinXi?.id || ''"
          @guan-bi="junShiZhanKai = false"
        />
      </Transition>
    </Teleport>

    <XiaoXiCaoZuoCaiDan
      :kai-qi="caiDanZhengDaKai"
      :ji-dian="dangQianJiDian"
      :cai-dan-xiang="dangQianCaiDanXiang"
      @guan-bi="guanBiCaiDan"
      @xuan-zhong="zhiXingCaiDanXiang"
    />

    <Teleport to="body">
      <Transition name="jiankong-fu-ceng">
        <GuanLiJianKong
          v-if="guanLiJianKongZhanKai && 用户仓库.keGuanLiZhiDu"
          @close="guanLiJianKongZhanKai = false"
        />
      </Transition>
    </Teleport>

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
import {
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  nextTick,
  watch,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 使用聊天仓库, type MeiTiFuJia } from '@/stores/聊天'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用用户设置仓库 } from '@/stores/用户设置'

import { huoQuFanYi } from '@/config/翻译表'
import {
  XiaoXiPeiZhi,
  WenJianShuruJieShouKuoZhan,
  TuPianXiaoXiLeiXing,
  YinYongDingWeiPeiZhi,
  huoQuMeiTiYinYongZhanWei,
  huoQuFaSongZhuangTaiWenAn,
  duQuShengYinTongDao,
  heChengDanTongDaoYinLiang,
  xuanZeYuYinTongDao,
} from '@/config/消息配置'
import { yaSuoTuPiang } from '@/utils/图片压缩'
import { queDingMiDengJian } from '@/utils/发件箱'
import type { BiaoQingXiang } from '@/api/表情'
import type { 消息, DuoMeiTiLeiXing } from '@/types/类型定义'
import JunShiZhiDao from '@/components/军师指导.vue'
import { use页面就绪 } from '@/composables/use页面就绪'
import GuanLiJianKong from '@/components/管理员监控.vue'
import DuoMeiTiShouQuanDanChuang from '@/components/多媒体授权弹窗.vue'
import TuWenShuRuQu from '@/components/聊天/图文输入区.vue'
import TuPianYuLan from '@/components/聊天/图片预览.vue'
import TuPianQiPao from '@/components/聊天/图片气泡.vue'
import TuWenKuai from '@/components/聊天/图文块.vue'
import WenBenNeiLian from '@/components/聊天/文本内联.vue'
import YinYongTiao from '@/components/聊天/引用条.vue'
import YinYongQiPaoKuai from '@/components/聊天/引用气泡块.vue'
import FanYiJieGuo from '@/components/聊天/翻译结果框.vue'
import QiPaoRongQi from '@/components/聊天/气泡容器.vue'
import XiaoXiCaoZuoCaiDan from '@/components/聊天/消息操作菜单.vue'
import YuYinQiPao from '@/components/聊天/语音气泡.vue'
import YuYinLuYinTiao from '@/components/聊天/语音录音条.vue'
import WenJianQiPao from '@/components/聊天/文件气泡.vue'
import ShiJianTiao from '@/components/聊天/时间条.vue'
import LiaoTianMianBan from '@/components/聊天/聊天面板.vue'
import XiaoXiHang from '@/components/聊天/消息行.vue'
import FuPanDianPing from '@/components/聊天/复盘点评.vue'
import XiaoXiGuJia from '@/components/聊天/消息骨架.vue'
import ShuRuGongJuLan from '@/components/聊天/输入工具栏.vue'
import GengDuoMianBan from '@/components/聊天/更多面板.vue'
import BiaoQingMianBan from '@/components/聊天/表情面板.vue'
import QieHuanMianBan from '@/components/聊天/切换面板.vue'
import TiShiDai from '@/components/提示带.vue'
import RequestError from '@/components/请求错误.vue'
import { chongQianMeiTiURL, fanYiWenBen as fanYiWenBenApi, shengChengFuPan, shangChuanMeiTi, zhuanXieYuYin } from '@/api/聊天'
import { shiShiPinXiaoXi, baoCunMeiTiXiaoXi } from '@/utils/多模态'
import { use复盘 } from '@/composables/use复盘'
import { 读取键盘高 } from '@/composables/use键盘高度'
import { use手机版 } from '@/composables/use手机版'
import { fuZhiWenBen, use长按菜单, type CaiDanXiaoXi } from '@/composables/use长按菜单'
import { use添加到表情 } from '@/composables/use添加到表情'
import { use表情提交 } from '@/composables/use表情提交'
import { use表情提示条 } from '@/composables/use表情提示条'
import { use图片授权门 } from '@/composables/use图片授权门'
import { use语音转文字 } from '@/composables/use语音转文字'
import { use录音 } from '@/composables/use录音'
import { use虚拟窗口 } from '@/composables/use虚拟窗口'
import { use语音播放 } from '@/composables/use语音播放'
import { use粘贴图片 } from '@/composables/use粘贴图片'
import { use待发图文, type BianJiQiDuan, type DaiFaGuangBiao } from '@/composables/use待发图文'
import { use输入区展开档 } from '@/composables/use输入区展开档'
import { use气泡全选 } from '@/composables/use气泡全选'
import { huoQuXianShiKuai, shiChunTuXiaoXi, shiXuYaoKuaiXuanRan } from '@/utils/消息内容块'
import { CaoGaoJian, useCaoGao } from '@/composables/use草稿'

defineOptions({
  name: 'liaoTian',
})

const route = useRoute()
const router = useRouter()
const 聊天仓库 = 使用聊天仓库()
const 用户仓库 = 使用用户仓库()
const 设置仓库 = 使用用户设置仓库()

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

const shuRuNeiRong = ref('')
const caoGaoJian = computed(() => {
  const huiHuaId = typeof route.params.huiHuaId === 'string' ? route.params.huiHuaId : ''
  return huiHuaId ? CaoGaoJian.aiLiaoTian(huiHuaId) : ''
})
const { huiFuCaoGao, qingChuCaoGao } = useCaoGao(caoGaoJian, shuRuNeiRong)
const caoGaoYiHuiFu = ref(false)
const faSongZhong = ref(false)
const daiFaTouDiZhong = ref(false)
const junShiZhanKai = ref(false)
const mianBanJiaGou = ref<{ $el?: HTMLElement } | null>(null)
const shuRuKuangRef = ref<{ juJiaoMoWei?: () => void; huoQuYuansu?: () => HTMLElement | null } | null>(null)
const xiaoxiQuYuRef = computed(() => mianBanJiaGou.value?.$el ?? null)
const guanLiJianKongZhanKai = ref(false)
const dangQianShiJian = ref(Date.now())
let cheHuiFanZhuanDingShiQi: ReturnType<typeof setTimeout> | null = null
const CheHuiFanZhuanHuanChongHaoMiao = 1000
let yiTongGuoMountedChuShiHua = false
let benYeHuiHuaId = ''

function jiSuanXiaYiCheHuiDaoQiShiKe(): number | null {
  const lieBiao = Array.isArray(聊天仓库.xiaoXiLieBiao) ? 聊天仓库.xiaoXiLieBiao : []
  let zuiZaoDaoQi: number | null = null
  for (const xiaoXi of lieBiao) {
    if (!xiaoXi || xiaoXi.fa_song_zhe_lei_xing !== 'yonghu') continue
    if (xiaoXi.yi_che_hui) continue
    const chuo = xiaoXi.shi_jian_chuo
    if (typeof chuo !== 'number' || !Number.isFinite(chuo)) continue
    const daoQiShiKe = chuo + XiaoXiPeiZhi.cheHuiShiXian
    if (daoQiShiKe <= Date.now()) continue
    if (zuiZaoDaoQi === null || daoQiShiKe < zuiZaoDaoQi) zuiZaoDaoQi = daoQiShiKe
  }
  return zuiZaoDaoQi
}

function anPaiCheHuiFanZhuan() {
  if (cheHuiFanZhuanDingShiQi) {
    clearTimeout(cheHuiFanZhuanDingShiQi)
    cheHuiFanZhuanDingShiQi = null
  }
  const xiaYiDaoQiShiKe = jiSuanXiaYiCheHuiDaoQiShiKe()
  if (xiaYiDaoQiShiKe === null) return
  cheHuiFanZhuanDingShiQi = setTimeout(
    () => {
      cheHuiFanZhuanDingShiQi = null
      dangQianShiJian.value = Date.now()
      anPaiCheHuiFanZhuan()
    },
    Math.max(0, xiaYiDaoQiShiKe + CheHuiFanZhuanHuanChongHaoMiao - Date.now()),
  )
}

function tingZhiCheHuiFanZhuan() {
  if (cheHuiFanZhuanDingShiQi) {
    clearTimeout(cheHuiFanZhuanDingShiQi)
    cheHuiFanZhuanDingShiQi = null
  }
}

const {
  huoQuZhuanWenZi,
  shiYuYinZhuanXieZhong,
  shiZhuanWenZiZhanKai,
  shiZhuanWenZiShiBai,
  qieHuanZhuanWenZiXianShi,
  jiLuZhuanXie,
} = use语音转文字({
  huoQuYuYinDiZhi: huoQuXiaoXiMeiTiURL,
  zhuanXieQingQiu: async (xiaoXi) => zhuanXieYuYin(xiaoXi.mei_ti_id || ''),
  huoQuYinLiang: duQuShengYinYinLiang,
})

const {
  dangQianCaiDanXiang,
  dangQianJiDian,
  caiDanZhengDaKai,
  chuMoYiDongQuXiao,
  guanBiCaiDan,
  daKaiCaiDan,
  chuMoKaiShi,
  chuMoJieShu,
  zhiXingCaiDanXiang,
  huoQuFanYiJieGuo,
  huoQuFanYiCuoWu,
  shiFanYiZhong,
  shiFanYiZhanKai,
  shiFanYiChuCuo,
  shiFanYiKong,
  qiangZhiFanYi,
  fanYiYuanYu,
  fanYiMuBiaoYu,
  yinYongXiaoXi,
  quXiaoYinYong,
  huoQuYinYongZhaiYao: zhengWenZhaiYaoChuKou,
} = use长按菜单({
  dangQianShiJian,
  zhiChiTuPianYinYong: true,
  xiaoZhunShiJian: () => 聊天仓库.xiaoZhunShiJian(),
  cheHuiXiaoXi: (xiaoXiId) => 聊天仓库.cheHuiXiaoXi(xiaoXiId),
  qieHuanYuYinZhuanWenZi: (xiaoXi) => qieHuanZhuanWenZiXianShi(xiaoXi),
  fanYiQingQiu: (wenBen, yuanYu, muBiaoYu) => fanYiWenBenApi(wenBen, yuanYu, muBiaoYu),
  tianJiaDaoBiaoQing: (xiaoXi) => tianJiaTuPianDaoBiaoQing(xiaoXi),
  baoCunMeiTi: async (xiaoXi) => {
    const chengGong = baoCunMeiTiXiaoXi({
      mei_ti_url: huoQuXiaoXiMeiTiURL(xiaoXi),
      mei_ti_yuan_shi_wen_jian_ming: xiaoXi.mei_ti_yuan_shi_wen_jian_ming,
    })
    if (!chengGong) 聊天仓库.sheZhiCuoWu(huoQuFanYi('liaoTian', 'baoCunTuPianShiBai'))
  },
  sheZhiCuoWu: (xinXi) => 聊天仓库.sheZhiCuoWu(xinXi),
})

function huoQuFanYiZhuangTai(xiaoXi: 消息): 'loading' | 'success' | 'empty' | 'error' {
  if (shiFanYiZhong(xiaoXi)) return 'loading'
  if (shiFanYiChuCuo(xiaoXi)) return 'error'
  if (shiFanYiKong(xiaoXi) || !huoQuFanYiJieGuo(xiaoXi)?.trim()) return 'empty'
  return 'success'
}

function gaiFanYiYuanYu(zhi: string, xiaoXi: 消息): void {
  fanYiYuanYu.value = zhi
  chongXinFanYi(xiaoXi)
}

function gaiFanYiMuBiaoYu(zhi: string, xiaoXi: 消息): void {
  fanYiMuBiaoYu.value = zhi
  chongXinFanYi(xiaoXi)
}

function chongXinFanYi(xiaoXi: 消息) {
  void qiangZhiFanYi(xiaoXi)
}

function yinYongXiangId(xiaoXi: 消息): string {
  return `${YinYongDingWeiPeiZhi.domQianZhui}${xiaoXi.id}`
}

function huoQuXiaoXiGunDongRongQi(): HTMLElement | null {
  return xiaoxiQuYuRef.value
}

function yinYongFaSongZheMing(muBiao: CaiDanXiaoXi): string {
  if (muBiao.fa_song_zhe_lei_xing === 'yonghu') {
    return 用户仓库.dangQianYongHu?.ni_cheng || 用户仓库.dangQianYongHu?.yong_hu_ming || ''
  }
  return 聊天仓库.jiaoSeXinXi?.wei_xin_ming || ''
}

function huoQuYinYongZhaiYao(muBiao: CaiDanXiaoXi): string {
  return huoQuMeiTiYinYongZhanWei(muBiao.lei_xing) ?? zhengWenZhaiYaoChuKou(muBiao)
}


const zaiTuZhiFaMeiTiId = new Set<string>()
const zaiTuZhiFaWenJian = new Set<Blob>()

async function faSongMeiTiZhiFa(
  leiXing: DuoMeiTiLeiXing,
  wenJian: File | Blob | null,
  fuJia?: MeiTiFuJia,
): Promise<消息 | null> {
  const yiYouMeiTiId = fuJia?.yiYouMeiTi?.meiTiId ?? ''
  const zaiTu = yiYouMeiTiId
    ? zaiTuZhiFaMeiTiId.has(yiYouMeiTiId)
    : !!wenJian && zaiTuZhiFaWenJian.has(wenJian)
  if (zaiTu) return null
  if (yiYouMeiTiId) zaiTuZhiFaMeiTiId.add(yiYouMeiTiId)
  else if (wenJian) zaiTuZhiFaWenJian.add(wenJian)
  try {
    const jieGuo = await 聊天仓库.faSongMeiTiXiaoXi(
      leiXing,
      wenJian,
      fuJia ?? {},
      yinYongXiaoXi.value?.id ?? null,
    )
    if (jieGuo) quXiaoYinYong()
    return jieGuo
  } finally {
    if (yiYouMeiTiId) zaiTuZhiFaMeiTiId.delete(yiYouMeiTiId)
    else if (wenJian) zaiTuZhiFaWenJian.delete(wenJian)
  }
}

const yiDingZaiDiBu = ref(true)
const DING_BUYu_Zhi_PX = 40

const emojiMianBanZhanKai = ref(false)
const biaoQingMianBanRongQi = {
  chaRuWenZi: chaRuShuRuQuWenBen,
  xiaoxiQuYuRef,
  dingZaiDiBu: yiDingZaiDiBu,
}

function shouHuiJianPanJiaoChu(): void {
  const yuanSu = shuRuKuangRef.value?.huoQuYuansu?.()
  if (yuanSu && document.activeElement === yuanSu) yuanSu.blur()
}

function qieHuanEmojiMianBan(): void {
  emojiMianBanZhanKai.value = !emojiMianBanZhanKai.value
  if (emojiMianBanZhanKai.value) {
    gengDuoMianBanZhanKai.value = false
    guanBiLuYinMoShi()
    shouHuiJianPanJiaoChu()
  }
}

const gengDuoMianBanZhanKai = ref(false)
const mianBanDangQian = computed<'wu' | 'yi' | 'er'>(() => {
  if (fuPanMoShi.value) return 'wu'
  if (emojiMianBanZhanKai.value) return 'yi'
  if (gengDuoMianBanZhanKai.value) return 'er'
  return 'wu'
})

function chuLiMianBanGaoBian(): void {
  if (yiDingZaiDiBu.value) gunDongDaoDiBu()
}
const xiangCeInputRef = ref<HTMLInputElement | null>(null)
const wenJianInputRef = ref<HTMLInputElement | null>(null)
const yuLanTuPianLieBiao = ref<string[]>([])
const yuLanXiaBiao = ref<number | null>(null)

const {
  xianShi: shouQuanDanChuangXianShi,
  queRenTuPianShouQuan,
  shouQuanQueRen,
  shouQuanJuJue,
} = use图片授权门({
  huoQuYiShouQuan: () => 用户仓库.tuPianShouQuan,
  sheZhiYiShouQuan: (yunXu) => 用户仓库.sheZhiTuPianShouQuan(yunXu),
})

const { tiJiaoBiaoQingWenJian } = use表情提交({
  queRenTuPianShouQuan,
  sheZhiCuoWu: (xinXi) => 聊天仓库.sheZhiCuoWu(xinXi),
})

const { tianJiaTuPianDaoBiaoQing } = use添加到表情({
  huoQuMeiTiURL: (xiaoXi) => huoQuXiaoXiMeiTiURL(xiaoXi),
  huoQuWenJianMing: (xiaoXi) => xiaoXi.mei_ti_yuan_shi_wen_jian_ming || undefined,
  chongQianMeiTiURL: (xiaoXi) => chongQianXiaoXiMeiTiURL(xiaoXi),
  tiJiaoWenJian: (wenJian) => tiJiaoBiaoQingWenJian(wenJian),
  sheZhiCuoWu: (xinXi) => 聊天仓库.sheZhiCuoWu(xinXi),
  sheZhiTiShi: (xinXi) => xianShiBiaoQingTiShi(xinXi),
})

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
  wanChengLuYin,
  kaiShiLuYin,
  dianJiLuYin,
  songKaiLuYin,
  zhuanWenZiLuYin,
  quXiaoLuYin,
  chuLiLuYinYiDong,
} = use录音({
  sheZhiCuoWu: (xinXi) => 聊天仓库.sheZhiCuoWu(xinXi),
  faSongYuYin: async (blob, fuJia) => {
    const xiaoXi = await faSongMeiTiZhiFa('yuYin', blob, fuJia)
    if (xiaoXi?.mei_ti_id) {
      void zhuanXieYuYin(xiaoXi.mei_ti_id).then((wenBen) => {
        if (!wenBen) return
        xiaoXi.nei_rong = wenBen.trim().slice(0, XiaoXiPeiZhi.zuiDaXiaoXiChangDu)
        jiLuZhuanXie(xiaoXi, wenBen)
      })
    }
  },
  faSongZhuanWenZi: async (blob, fuJia) => {
    const huiHuaId = 聊天仓库.dangQianHuiHuaId
    if (!huiHuaId) return false
    try {
      const shangChuan = await shangChuanMeiTi(huiHuaId, blob, 'yuyin', {
        shiChangHaoMiao: fuJia.shiChangHaoMiao,
      })
      const wenBen = await zhuanXieYuYin(shangChuan.mediaId)
      if (!wenBen || !wenBen.trim()) return false
      return tianRuZhuanWenZi(wenBen)
    } catch {
      return false
    }
  },
  gunDongDaoDiBu: () => gunDongDaoDiBu(),
})

const {
  shiYuYinBoFangZhong,
  shiYuYinXuanZhong,
  tingZhiYinPinBoFang,
  chuLiYuYinDianJi,
  huoQuBoFangJinDu,
  huoQuBoFangZongMiao,
  tiaoZhuanYuYinJinDu,
} = use语音播放({
  huoQuDiZhi: huoQuXiaoXiMeiTiURL,
  huoQuYinLiang: duQuShengYinYinLiang,
})

const { chuLiZhanTie, chuLiTuoLuo } = use粘贴图片({
  fanJiaTuPian: (wenJian) => jiaruDaiFaTuPian(wenJian),
  fanJiaWenZi: (wenBen) => chaRuShuRuQuWenBen(wenBen),
  sheZhiCuoWu: (xinXi) => 聊天仓库.sheZhiCuoWu(xinXi),
})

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
  chuangJianYuLan: (wenJian) => URL.createObjectURL(wenJian),
  huiShouYuLan: (diZhi) => {
    if (diZhi) URL.revokeObjectURL(diZhi)
  },
})

const daiFaTouDiZaiTi: { mi_deng_jian?: string | null } = { mi_deng_jian: null }
const daiFaQianMing = computed(() =>
  [
    shouJiDaiFaKuai()
      .map((kuai) => `${kuai.id}\u0001${kuai.nei_rong}\u0001${kuai.mei_ti_id ?? ''}`)
      .join('\u0002'),
    shuRuNeiRong.value,
    yinYongXiaoXi.value?.id ?? '',
  ].join('\u0003'),
)
watch(
  daiFaQianMing,
  () => {
    daiFaTouDiZaiTi.mi_deng_jian = null
  },
  { flush: 'sync' },
)

const shuRuQuDuoHang = ref(false)
const { shuRuKuangZhanKai, shouQiZhanKaiDang, qieHuanZhanKaiDang } = use输入区展开档({
  shuRuNeiRong,
  youTuPianKuai: daiFaYouTuPian,
  duoHang: shuRuQuDuoHang,
})

const zhanKaiKeJian = computed(() => shuRuQuDuoHang.value)

use气泡全选()

function chuLiShuRuQuBianJi(duan: BianJiQiDuan[], xianShiXuanRanIds: string[]): void {
  daiFaTongBuCongBianJiQi(duan, xianShiXuanRanIds)
  chuLiShuRuBianHua()
}

function chaRuShuRuQuWenBen(wenBen: string, guangBiao?: DaiFaGuangBiao | null): void {
  const shengYu = XiaoXiPeiZhi.zuiDaXiaoXiChangDu - shuRuNeiRong.value.length
  if (shengYu <= 0) {
    聊天仓库.sheZhiCuoWu(huoQuFanYi('liaoTian', 'xiaoXiNeiRongGuoChang'))
    return
  }
  daiFaChaRuWenZi(wenBen.slice(0, shengYu), guangBiao ?? null)
}

function juJiaoShuRuKuangMoWei(): void {
  shuRuKuangRef.value?.juJiaoMoWei?.()
}

function tianRuZhuanWenZi(wenBen: string): boolean {
  const qingXi = wenBen.trim().slice(0, XiaoXiPeiZhi.zuiDaXiaoXiChangDu)
  if (qingXi === '') return false
  shuRuNeiRong.value = qingXi
  daiFaGengXinGuangBiao({ kuaiId: '', pianYi: qingXi.length })
  void nextTick(() => juJiaoShuRuKuangMoWei())
  gunDongDaoDiBu()
  return true
}

function chuLiTuoFang(shiJian: DragEvent): void {
  chuLiTuoLuo(shiJian)
}

const 页根 = ref<HTMLElement | null>(null)
const { 首屏就绪 } = use页面就绪(() => 页根.value)


const {
  fuPanMoShi,
  fuPanDangAnId,
  fuPanDengDaiZhuangTai,
  fuPanShiBaiYuanYin,
  qingChuFuPanShiBai,
  huoQuJuPiZhu,
  huoQuDuanPiZhu,
  huoQuQingGanLeiXing,
  fuPanZongJie,
  fuPanZongJieFenKuai,
  fuPanGuDingZiDuan,
  fuPanZhaXingTiShi,
  fuPanJieJuFenKuai,
  fuPanQiTaFenKuai,
  fuPanWuLiaoTianJiLu,
  dengDaiFuPanWanCheng,
  yingYongFuPanShuJu,
  jieShuFuPanDengDai,
  zhongZhiFuPanDengDai,
  tuiChuFuPan,
} = use复盘({
  luYou: router,
  huoQuXiaoXiLieBiao: () => 聊天仓库.xiaoXiLieBiao,
  qingKongZhuangTai: () => 聊天仓库.qingKongZhuangTai(),
})

function xiaoXiKey(xiaoXi: 消息): string {
  return xiaoXi.ke_hu_duan_id || xiaoXi.id
}

function shiXiTongXiaoXi(xiaoXi: 消息): boolean {
  return xiaoXi.lei_xing === 'xitong' || xiaoXi.fa_song_zhe_lei_xing === 'xitong'
}

function huoQuXiaoXiShenFen(xiaoXi: 消息): 'jiaose' | 'yonghu' {
  return xiaoXi.fa_song_zhe_lei_xing === 'yonghu' ? 'yonghu' : 'jiaose'
}

function huoQuXiaoXiTouXiang(xiaoXi: 消息): string | null {
  return xiaoXi.fa_song_zhe_lei_xing === 'yonghu'
    ? (用户仓库.dangQianYongHu?.tou_xiang ?? null)
    : (聊天仓库.jiaoSeXinXi?.tou_xiang ?? null)
}

function dianJiXiaoXiTouXiang(xiaoXi: 消息): void {
  if (xiaoXi.fa_song_zhe_lei_xing === 'yonghu') {
    void router.push('/ge-ren-xin-xi')
    return
  }
  const jiaoSeId = 聊天仓库.jiaoSeXinXi?.id || String(route.params.huiHuaId || '')
  if (!jiaoSeId) return
  void router.push(`/dui-xiang-xin-xi/${encodeURIComponent(jiaoSeId)}`)
}

function qiPaoWaiKeLeiMing(xiaoXi: 消息): string | undefined {
  if (xiaoXi.lei_xing === 'yuYin') return 'yuyin-waike'
  if (xiaoXi.lei_xing === 'wenJian') return 'wenjian-waike'
  if (shiChunTuXiaoXi(xiaoXi)) return 'chun-tu-waike'
  if (shiXuYaoKuaiXuanRan(xiaoXi)) return undefined
  if (xiaoXi.lei_xing === 'tuPian') return 'tupian-waike'
  if (xiaoXi.lei_xing === 'biaoQingBao') return 'biaoqingbao-waike'
  return undefined
}

function huoQuXiaoXiMeiTiURL(xiaoXi: 消息): string | undefined {
  return (xiaoXi.mei_ti_url || xiaoXi.ben_di_yu_lan_url || undefined) as string | undefined
}

const meiTiChongQianJiLu = new Set<string>()
async function shuaXinMeiTiURL(xiaoXi: 消息, shiJian?: Event): Promise<void> {
  const jian = xiaoXiKey(xiaoXi)
  if (!xiaoXi.mei_ti_id || meiTiChongQianJiLu.has(jian)) return
  meiTiChongQianJiLu.add(jian)
  const huiHuaId = 聊天仓库.jiaoSeXinXi?.id || (route.params.huiHuaId as string) || ''
  if (!huiHuaId) return
  const xinURL = await chongQianMeiTiURL(huiHuaId, xiaoXi.mei_ti_id)
  if (xinURL && shiJian?.target instanceof HTMLImageElement) {
    shiJian.target.src = xinURL
    xiaoXi.mei_ti_url = xinURL
  }
}

async function chongQianXiaoXiMeiTiURL(xiaoXi: 消息): Promise<string | null> {
  if (!xiaoXi.mei_ti_id) return null
  const huiHuaId = 聊天仓库.jiaoSeXinXi?.id || (route.params.huiHuaId as string) || ''
  if (!huiHuaId) return null
  const xinURL = await chongQianMeiTiURL(huiHuaId, xiaoXi.mei_ti_id)
  if (xinURL) xiaoXi.mei_ti_url = xinURL
  return xinURL
}

const TuPianYuLanLeiXing = new Set<string>(TuPianXiaoXiLeiXing)

const quanBuTuPianDiZhi = computed<string[]>(() => {
  const lieBiao = Array.isArray(聊天仓库.xiaoXiLieBiao) ? 聊天仓库.xiaoXiLieBiao : []
  const diZhi: string[] = []
  for (const xiaoXi of lieBiao) {
    if (!xiaoXi || xiaoXi.yi_che_hui || xiaoXi.lei_xing === 'neiXinHuoDong' || shiXiTongXiaoXi(xiaoXi))
      continue
    for (const kuai of huoQuXianShiKuai(xiaoXi)) {
      if (kuai.lei_xing === 'tupian' && kuai.mei_ti_url) diZhi.push(kuai.mei_ti_url)
    }
    if (!shiXuYaoKuaiXuanRan(xiaoXi) && TuPianYuLanLeiXing.has(xiaoXi.lei_xing)) {
      const meiTiURL = huoQuXiaoXiMeiTiURL(xiaoXi)
      if (meiTiURL) diZhi.push(meiTiURL)
    }
  }
  return diZhi
})

const keYongCanKaoTuLieBiao = computed<Array<{ meiTiId: string; meiTiUrl: string }>>(() => {
  const lieBiao = Array.isArray(聊天仓库.xiaoXiLieBiao) ? 聊天仓库.xiaoXiLieBiao : []
  const jieGuo: Array<{ meiTiId: string; meiTiUrl: string }> = []
  const yiJian = new Set<string>()
  for (let i = lieBiao.length - 1; i >= 0 && jieGuo.length < 6; i--) {
    const xiaoXi = lieBiao[i]
    if (!xiaoXi || xiaoXi.yi_che_hui || xiaoXi.lei_xing === 'neiXinHuoDong' || shiXiTongXiaoXi(xiaoXi))
      continue
    for (const kuai of huoQuXianShiKuai(xiaoXi)) {
      if (kuai.lei_xing !== 'tupian' || !kuai.mei_ti_id || !kuai.mei_ti_url) continue
      if (yiJian.has(kuai.mei_ti_id)) continue
      yiJian.add(kuai.mei_ti_id)
      jieGuo.push({ meiTiId: kuai.mei_ti_id, meiTiUrl: kuai.mei_ti_url })
      if (jieGuo.length >= 6) break
    }
    if (jieGuo.length >= 6) break
    if (!shiXuYaoKuaiXuanRan(xiaoXi) && TuPianYuLanLeiXing.has(xiaoXi.lei_xing) && xiaoXi.mei_ti_id) {
      const meiTiURL = huoQuXiaoXiMeiTiURL(xiaoXi)
      if (meiTiURL && !yiJian.has(xiaoXi.mei_ti_id)) {
        yiJian.add(xiaoXi.mei_ti_id)
        jieGuo.push({ meiTiId: xiaoXi.mei_ti_id, meiTiUrl: meiTiURL })
      }
    }
  }
  return jieGuo
})

function daKaiTuPianYuLan(xiaoXi?: 消息 | null, kuaiDiZhi?: string | null) {
  if (caiDanZhengDaKai.value) return
  const diZhi = kuaiDiZhi || (xiaoXi ? huoQuXiaoXiMeiTiURL(xiaoXi) : undefined)
  if (!diZhi) return
  const quanBu = quanBuTuPianDiZhi.value
  const suoYin = quanBu.indexOf(diZhi)
  yuLanTuPianLieBiao.value = suoYin >= 0 ? quanBu : [diZhi]
  yuLanXiaBiao.value = suoYin >= 0 ? suoYin : 0
}

function guanBiTuPianYuLan() {
  yuLanXiaBiao.value = null
}

function huoQuFaSongZhuangTaiTiShi(xiaoXi: 消息): string {
  return huoQuFaSongZhuangTaiWenAn({
    leiXing: xiaoXi.lei_xing,
    faSongZhong: xiaoXi.fa_song_zhong === true,
    faSongShiBai: shiFaSongShiBai(xiaoXi),
  })
}

const GuJiaQiPaoPeiZhi = [
  { kuanDu: '150px', shiYouCe: true },
  { kuanDu: '200px', shiYouCe: false },
  { kuanDu: '120px', shiYouCe: true },
  { kuanDu: '220px', shiYouCe: false },
  { kuanDu: '170px', shiYouCe: true },
  { kuanDu: '110px', shiYouCe: false },
]

function shiFaSongShiBai(xiaoXi: 消息): boolean {
  return 聊天仓库.faSongShiBaiJiHe.has(xiaoXiKey(xiaoXi))
}

async function chongShiFaSongXiaoXi(xiaoXi: 消息) {
  await 聊天仓库.chongShiFaSongXiaoXi(xiaoXiKey(xiaoXi))
}

async function chuLiChongXinBianJi(xiaoXi: 消息) {
  if (fuPanMoShi.value) return
  if (shuRuNeiRong.value.trim() !== '' || daiFaYouTuPian.value) {
    if (!window.confirm(huoQuFanYi('liaoTian', 'chongBianFuGaiQueRen'))) return
  }
  const yuanWen = await 聊天仓库.dianJiChongXinBianJi(xiaoXi.id)
  if (typeof yuanWen !== 'string') return
  qingChuCaoGao()
  qingKongDaiFaKuai()
  shuRuNeiRong.value = yuanWen.slice(0, XiaoXiPeiZhi.zuiDaXiaoXiChangDu)
  daiFaGengXinGuangBiao({ kuaiId: '', pianYi: shuRuNeiRong.value.length })
  void nextTick(() => juJiaoShuRuKuangMoWei())
  gunDongDaoDiBu()
}

async function chongShiJiaZai() {
  if (聊天仓库.shouPingJiaZaiZhong) return
  await chuShiHuaLiaoTian()
}

function qieHuanGengDuoMianBan() {
  gengDuoMianBanZhanKai.value = !gengDuoMianBanZhanKai.value
  if (gengDuoMianBanZhanKai.value) {
    emojiMianBanZhanKai.value = false
    guanBiLuYinMoShi()
    shouHuiJianPanJiaoChu()
  }
}

function guanBiGengDuoMianBan() {
  gengDuoMianBanZhanKai.value = false
}


function daKaiXiangCe() {
  guanBiGengDuoMianBan()
  xiangCeInputRef.value?.click()
}

function daKaiWenJianXuanZe() {
  guanBiGengDuoMianBan()
  wenJianInputRef.value?.click()
}

async function chuLiShengChengWenJian(neiRong: { geShi: string; xuQiu: string }) {
  const geShi = neiRong.geShi
  if (geShi !== 'docx' && geShi !== 'xlsx' && geShi !== 'pdf') return
  const xuQiu = neiRong.xuQiu || shuRuNeiRong.value.trim()
  guanBiGengDuoMianBan()
  await 聊天仓库.shengChengWenJian(geShi, xuQiu)
}

async function chuLiShengChengShiPin(neiRong: { tiShiCi: string; shiChang: number; biLi: string }) {
  const tiShiCi = neiRong.tiShiCi || shuRuNeiRong.value.trim()
  await 聊天仓库.shengChengShiPin({ tiShiCi, shiChang: neiRong.shiChang, biLi: neiRong.biLi })
}

async function chuLiShengChengTu(neiRong: {
  tiShiCi: string
  canKaoMeiTiId?: string
  canKaoWenJian?: File
}) {
  const tiShiCi = (neiRong.tiShiCi || '').trim()
  if (!tiShiCi) {
    聊天仓库.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'shengTuMiaoShuWeiKong'))
    return
  }
  const jieGuo = await 聊天仓库.qingQiuShengTu(tiShiCi, {
    meiTiId: neiRong.canKaoMeiTiId,
    wenJian: neiRong.canKaoWenJian,
  })
  if (jieGuo) {
    guanBiGengDuoMianBan()
    gunDongDaoDiBu()
  }
}

function jiaruDaiFaTuPian(wenJian: File | Blob): void {
  if (!聊天仓库.dangQianHuiHuaId) return
  const jieGuo = chaRuDaiFaTuPian(wenJian, 'tupian')
  if (jieGuo.yuanYin === 'chao_xian') {
    聊天仓库.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'kuaiChaoXian'))
  }
  const zaiTu = yaSuoTuPiang(wenJian)
    .then((yaSuoBlob) => {
      daiHuanDaiFaKuaiWenJian(jieGuo.kuaiId, yaSuoBlob)
    })
    .catch(() => {
      聊天仓库.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'yaSuoShiBai'))
    })
  dengJiDaiFaYaSuo(zaiTu)
}

async function chuLiXiangCeXuanZe(event: Event) {
  const shuRu = event.target as HTMLInputElement
  const wenJian = shuRu.files?.[0]
  shuRu.value = ''
  if (!wenJian) return
  jiaruDaiFaTuPian(wenJian)
}

async function chuLiWenJianXuanZe(event: Event) {
  const shuRu = event.target as HTMLInputElement
  const wenJian = shuRu.files?.[0]
  shuRu.value = ''
  if (!wenJian || !聊天仓库.dangQianHuiHuaId) return
  await faSongMeiTiZhiFa('wenJian', wenJian)
  gunDongDaoDiBu()
}

const {
  tiShi: biaoQingCaoZuoTiShi,
  xianShi: xianShiBiaoQingTiShi,
  yinXia: tingZhiBiaoQingTiShi,
} = use表情提示条()

async function faSongBiaoQing(biaoQing: BiaoQingXiang) {
  if (!聊天仓库.dangQianHuiHuaId) return
  const yunXu = await queRenTuPianShouQuan()
  emojiMianBanZhanKai.value = false
  if (!yunXu) {
    聊天仓库.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'shouQuanWeiKaiQiTiShi'))
    return
  }
  await faSongMeiTiZhiFa('biaoQingBao', null, {
    yiYouMeiTi: { meiTiId: biaoQing.mei_ti_id, meiTiUrl: biaoQing.mei_ti_url },
    wenJianMing: biaoQing.duan_ming || undefined,
  })
  gunDongDaoDiBu()
}

function huoQuWenJianMing(xiaoXi: 消息): string {
  return (
    xiaoXi.mei_ti_yuan_shi_wen_jian_ming || xiaoXi.nei_rong || huoQuFanYi('duoMeiTi', 'wenJian')
  )
}

function huoQuWenJianDaXiaoWenBen(xiaoXi: 消息): string {
  const ziJie = xiaoXi.ben_di_da_xiao_zi_jie
  if (!ziJie || ziJie <= 0) return ''
  const MB = 1024 * 1024
  if (ziJie >= MB) return `${(ziJie / MB).toFixed(1)}MB`
  return `${Math.max(1, Math.round(ziJie / 1024))}KB`
}

function chuLiWenDangDianJi(event: MouseEvent) {  const target = event.target as HTMLElement | null
  if (!target) return
  const zaiShuRuQu = !!target.closest('[data-testid="tuwen-shuruqu"]') || !!target.closest('.shuru-rongqi')
  if (emojiMianBanZhanKai.value) {
    if (target.closest('.emoji-mianban') || target.closest('.biaoqing-anniu') || zaiShuRuQu) return
    emojiMianBanZhanKai.value = false
  }
  if (gengDuoMianBanZhanKai.value) {
    if (target.closest('.gengduo-mianban') || target.closest('.gengduo-plus-anniu') || zaiShuRuQu) return
    gengDuoMianBanZhanKai.value = false
  }
}

const liaoTianSuoDing = computed(() => {
  return 聊天仓库.youXiYiJieShu && !聊天仓库.keJiXuLiaoTian
})

const shiShouJiBan = use手机版()
const youShuRuNeiRong = computed(
  () => shuRuNeiRong.value.trim().length > 0 || daiFaYouTuPian.value,
)

const keYiFaSong = computed(() => {
  if (daiFaTouDiZhong.value) return false
  const neiRong = shuRuNeiRong.value.trim()
  if (neiRong.length > XiaoXiPeiZhi.zuiDaXiaoXiChangDu) return false
  return neiRong.length > 0 || daiFaYouTuPian.value
})

const {
  xuNiQiSuoYin,
  xuNiXinHao,
  chongZhiXuNiChuangKou,
  xuNiYinCangQianDiaoShu,
  kuaiSuKuoZhanXiangShang,
  xiaoXiFenZu,
} = use虚拟窗口({
  huoQuXiaoXiLieBiao: () => 聊天仓库.xiaoXiLieBiao,
  xiaoxiQuYuRef,
})

function gengXinDingBuZhuangTai() {
  const el = xiaoxiQuYuRef.value
  if (!el) return
  const juDiJuLi = el.scrollHeight - el.scrollTop - el.clientHeight
  yiDingZaiDiBu.value = juDiJuLi < DING_BUYu_Zhi_PX
}

function gunDongDaoDiBu() {
  nextTick(() => {
    if (xiaoxiQuYuRef.value) {
      xiaoxiQuYuRef.value.scrollTop = xiaoxiQuYuRef.value.scrollHeight
    }
  })
}

function huaDongShuRuLanKeJian() {
  nextTick(() => {
    setTimeout(() => {
      if (xiaoxiQuYuRef.value) {
        xiaoxiQuYuRef.value.scrollTop = xiaoxiQuYuRef.value.scrollHeight
      }
    }, 50)
  })
}

function chuLiShiJiaoKouBianHua() {
  if (读取键盘高() > 0 && yiDingZaiDiBu.value) {
    huaDongShuRuLanKeJian()
  }
}

function chuLiYeMianKeJianXing() {
  if (document.visibilityState === 'visible') {
    gengXinDingBuZhuangTai()
    return
  }
  if (luYinZhong.value) {
    void wanChengLuYin(false)
  }
}

function chuLiShuRuKuangJuJiao() {
  emojiMianBanZhanKai.value = false
  gengDuoMianBanZhanKai.value = false
  if (yiDingZaiDiBu.value) huaDongShuRuLanKeJian()
}

watch(
  () => (Array.isArray(聊天仓库.xiaoXiLieBiao) ? 聊天仓库.xiaoXiLieBiao.length : 0),
  () => {
    if (yiDingZaiDiBu.value) gunDongDaoDiBu()
    anPaiCheHuiFanZhuan()
  },
)

function chuLiShuRuBianHua() {
  if (聊天仓库.cuoWuXinXi) {
    聊天仓库.qingChuCuoWu()
  }
}

const 管理员调试指令 = 'greedisgood'

async function faSongDaiFaTuWen(): Promise<void> {
  if (daiFaTouDiZhong.value) return
  if (daiFaKuaiChaoXian()) {
    聊天仓库.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'kuaiChaoXian'))
    return
  }
  daiFaTouDiZhong.value = true
  try {
    const yunXu = await queRenTuPianShouQuan()
    if (!yunXu) {
      聊天仓库.sheZhiCuoWu(huoQuFanYi('duoMeiTi', 'shouQuanWeiKaiQiTiShi'))
      return
    }
    await dengDaiDaiFaYaSuoWanCheng()
    const daiFa = shouJiDaiFaKuai()
    if (daiFa.length === 0) return
    const faChuQianMing = daiFaQianMing.value
    const faChuMiDengJian = queDingMiDengJian(daiFaTouDiZaiTi)
    const jieGuo = await 聊天仓库.faSongTuWenXiaoXi(
      daiFa,
      yinYongXiaoXi.value?.id ?? null,
      faChuMiDengJian,
    )
    if (jieGuo) {
      if (daiFaQianMing.value === faChuQianMing) {
        qingKongDaiFaKuai()
        qingChuCaoGao()
        shouQiZhanKaiDang()
        quXiaoYinYong()
      }
      if (yiDingZaiDiBu.value) gunDongDaoDiBu()
    }
  } finally {
    daiFaTouDiZhong.value = false
  }
}

async function faSong() {
  const neiRong = shuRuNeiRong.value.trim()
  if (neiRong === 管理员调试指令) {
    await 用户仓库.queBaoShenFenJiuXu()
    if (!用户仓库.keGuanLiZhiDu) {
      await 用户仓库.queBaoShenFenJiuXu(true)
    }
    if (用户仓库.keGuanLiZhiDu) {
      guanLiJianKongZhanKai.value = true
      聊天仓库.queBaoJianKongDingYue()
    } else {
      聊天仓库.sheZhiCuoWu(huoQuFanYi('liaoTian', 'guanLiMianBanWuQuanXian'))
    }
    shuRuNeiRong.value = ''
    return
  }
  if (!keYiFaSong.value) return
  if (neiRong.length > XiaoXiPeiZhi.zuiDaXiaoXiChangDu) {
    聊天仓库.sheZhiCuoWu(huoQuFanYi('liaoTian', 'xiaoXiNeiRongGuoChang'))
    return
  }
  if (daiFaYouTuPian.value) {
    await faSongDaiFaTuWen()
    return
  }
  shuRuNeiRong.value = ''
  qingChuCaoGao()
  shouQiZhanKaiDang()
  faSongZhong.value = true
  try {
    const jieGuo = await 聊天仓库.faSongXiaoXi(neiRong, yinYongXiaoXi.value?.id ?? null)
    if (jieGuo) {
      quXiaoYinYong()
      if (yiDingZaiDiBu.value) {
        gunDongDaoDiBu()
      }
    }
  } finally {
    faSongZhong.value = false
  }
}

async function jiaZaiGengDuo() {
  if (!聊天仓库.haiYouGengDuo || 聊天仓库.jiaZaiGengDuoZhong) return
  const yuanGaoDu = xiaoxiQuYuRef.value ? xiaoxiQuYuRef.value.scrollHeight : 0
  const zhiQianZongShu = Array.isArray(聊天仓库.xiaoXiLieBiao) ? 聊天仓库.xiaoXiLieBiao.length : 0
  const jieGuo = await 聊天仓库.jiaZaiGengDuoXiaoXi()
  if (jieGuo && xiaoxiQuYuRef.value) {
    const xinZengTiaoShu =
      (Array.isArray(聊天仓库.xiaoXiLieBiao) ? 聊天仓库.xiaoXiLieBiao.length : zhiQianZongShu) -
      zhiQianZongShu
    if (xinZengTiaoShu > 0 && xuNiQiSuoYin.value !== null) {
      xuNiQiSuoYin.value += xinZengTiaoShu
      xuNiXinHao.value++
    }
    await nextTick()
    const xinGaoDu = xiaoxiQuYuRef.value.scrollHeight
    xiaoxiQuYuRef.value.scrollTop = xinGaoDu - yuanGaoDu
  }
}

function chuLiGunDong() {
  gengXinDingBuZhuangTai()
  if (!xiaoxiQuYuRef.value) return
  if (xiaoxiQuYuRef.value.scrollTop <= 20) {
    if (!fuPanMoShi.value && 聊天仓库.haiYouGengDuo && !聊天仓库.jiaZaiGengDuoZhong) {
      jiaZaiGengDuo()
    }
    if (xuNiYinCangQianDiaoShu.value > 0) {
      kuaiSuKuoZhanXiangShang()
    }
  }
}

function junShiZhanKaiJianTingQi() {
  if (fuPanMoShi.value) return
  junShiZhanKai.value = true
}

function qingLiUIMianBan() {
  emojiMianBanZhanKai.value = false
  junShiZhanKai.value = false
  guanBiCaiDan()
  tingZhiBiaoQingTiShi()
  shouQiZhanKaiDang()
  gengDuoMianBanZhanKai.value = false
  guanBiTuPianYuLan()
  if (luYinZhong.value) {
    void wanChengLuYin(false)
  }
  luYinMoShi.value = false
  tingZhiYinPinBoFang()
}

async function qiDongFuPanJiaZai(huiHuaId: string, dangAnId: string): Promise<void> {
  const shuJuRenWu = dengDaiFuPanWanCheng(dangAnId)
  const xianLuMen = new Promise<void>((jieJue) => {
    setTimeout(jieJue, 800)
  })
  await Promise.race([shuJuRenWu.then(() => undefined), xianLuMen])
  if (fuPanDengDaiZhuangTai.value !== 'guanBi') await 首屏就绪()
  const shuJu = await shuJuRenWu
  if (!shuJu) {
    await 首屏就绪()
    return
  }
  yingYongFuPanShuJu(shuJu)
  await 聊天仓库.jiaZaiXiaoXi(huiHuaId, undefined, { tanChuJieSuan: false })
  jieShuFuPanDengDai()
  await nextTick()
  chongZhiXuNiChuangKou()
  gunDongDaoDiBu()
  await 首屏就绪()
}

function tuiChuFuPanAnQuan(): void {
  tuiChuFuPan()
}

async function chongShiFuPanJiaZai(): Promise<void> {
  const dangAnId = fuPanDangAnId.value
  const huiHuaId = route.params.huiHuaId as string
  if (!dangAnId || !huiHuaId) return
  qingChuFuPanShiBai()
  await shengChengFuPan(dangAnId).catch(() => undefined)
  await qiDongFuPanJiaZai(huiHuaId, dangAnId)
}

async function jinRuFuPan(huiHuaId: string, dangAnId: string): Promise<void> {
  fuPanMoShi.value = true
  fuPanDangAnId.value = dangAnId
  聊天仓库.meiYeTiaoShu = 999
  await qiDongFuPanJiaZai(huiHuaId, dangAnId)
}

async function chuShiHuaLiaoTian() {
  const huiHuaId = route.params.huiHuaId as string
  if (!huiHuaId) return
  benYeHuiHuaId = huiHuaId
  const queryFuPan = route.query.fuPan
  const queryDangAnId = route.query.dangAnId
  if (queryFuPan === '1' && typeof queryDangAnId === 'string' && queryDangAnId) {
    await jinRuFuPan(huiHuaId, queryDangAnId)
    return
  }
  fuPanMoShi.value = false
  fuPanWuLiaoTianJiLu.value = false
  聊天仓库.meiYeTiaoShu = 50
  await 聊天仓库.jiaZaiXiaoXi(huiHuaId)
  chongZhiXuNiChuangKou()
  聊天仓库.lianJieSocket(huiHuaId)
  gunDongDaoDiBu()
  await 首屏就绪()
}

watch(
  () => route.params.huiHuaId,
  async (xinHuiHua, jiuHuiHua) => {
    if (!xinHuiHua || xinHuiHua === jiuHuiHua) return
    if (!yiTongGuoMountedChuShiHua) return
    if (fuPanMoShi.value && route.query.fuPan === '1') return
    聊天仓库.qingKongJieSuan()
    await chuShiHuaLiaoTian()
  },
)

watch(
  () => route.fullPath,
  async () => {
    const huiHuaId = route.params.huiHuaId as string
    const queryDangAnId = route.query.dangAnId
    if (!huiHuaId || route.query.fuPan !== '1') return
    if (typeof queryDangAnId !== 'string' || !queryDangAnId) return
    if (fuPanMoShi.value && fuPanDangAnId.value === queryDangAnId) return
    await jinRuFuPan(huiHuaId, queryDangAnId)
  },
)

onMounted(async () => {
  void 设置仓库.jiaZai()
  caoGaoYiHuiFu.value = huiFuCaoGao()
  window.addEventListener('junshi-zhankai', junShiZhanKaiJianTingQi)
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', chuLiShiJiaoKouBianHua)
    window.visualViewport.addEventListener('scroll', chuLiShiJiaoKouBianHua)
  }
  document.addEventListener('click', chuLiWenDangDianJi, true)
  document.addEventListener('visibilitychange', chuLiYeMianKeJianXing)
  await chuShiHuaLiaoTian()
  yiTongGuoMountedChuShiHua = true
})

onActivated(async () => {
  anPaiCheHuiFanZhuan()
  if (!yiTongGuoMountedChuShiHua) {
    return
  }
  await chuShiHuaLiaoTian()
})

onDeactivated(() => {
  tingZhiCheHuiFanZhuan()
  qingLiUIMianBan()
  zhongZhiFuPanDengDai()
  聊天仓库.qingKongJieSuan()
  聊天仓库.liKaiLiaoTian(benYeHuiHuaId)
})

onBeforeUnmount(() => {
  tingZhiYinPinBoFang()
  qingLiLuYinZiYuan()
  window.removeEventListener('junshi-zhankai', junShiZhanKaiJianTingQi)
  document.removeEventListener('click', chuLiWenDangDianJi, true)
  document.removeEventListener('visibilitychange', chuLiYeMianKeJianXing)
  if (window.visualViewport) {
    window.visualViewport.removeEventListener('resize', chuLiShiJiaoKouBianHua)
    window.visualViewport.removeEventListener('scroll', chuLiShiJiaoKouBianHua)
  }
  tingZhiCheHuiFanZhuan()
  qingLiUIMianBan()
  zhongZhiFuPanDengDai()
  聊天仓库.qingKongZhuangTai()
})
</script>

<style scoped>
.liaotian-yemian {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-height: 0;
  height: 100%;
  width: 100%;
  overflow: hidden;
  background: var(--beijing-zhuse);
}

.liaotian-dingbu {
  grid-row: 1 / 2;
  min-width: 0;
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

@keyframes fasong-xuanzhuan {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.jiazai-shibai-qu {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: auto 0;
  padding: var(--jiange-da) var(--jiange-zhong);
}

.shibai-chahua {
  width: 72px;
  height: 48px;
  margin-bottom: var(--jiange-12);
  color: var(--wenben-tishi);
  opacity: 0.8;
}

.shibai-biaoti {
  margin: 0 0 var(--jiange-4);
  font-size: 15px;
  color: var(--wenben-ciuse);
}

.shibai-tishi {
  margin: 0 0 var(--jiange-zhong);
  font-size: 13px;
  color: var(--wenben-tishi);
  max-width: 420px;
}

.chongshi-anniu {
  padding: var(--jiange-7) calc(var(--jiange-da) + var(--jiange-4));
  border: none;
  border-radius: 6px;
  background: var(--shijian-biaoqian-beijing);
  color: var(--wenben-zhuse);
  font-size: 14px;
  cursor: pointer;
}

.xitong-neirong {
  font-size: 12px;
  color: var(--wenben-tishi);
  text-align: center;
  padding: var(--jiange-4) 0;
}

.weixin-shuru {
  grid-row: 3 / 4;
  min-width: 0;
  background: var(--shuru-quyu-beijing);
  border-top: 0.5px solid var(--shuru-quyu-biankuang);
  padding: var(--jiange-xiao) var(--jiange-10) calc(var(--jiange-xiao) + var(--anquan-quyu-xia));
}

.suoding-tishi {
  text-align: center;
  font-size: 13px;
  color: var(--wenben-ciuse);
  padding: var(--jiange-10) 0;
  opacity: 0.8;
}

.fasong-cuowu {
  font-size: 12px;
  color: var(--cuowu-yanse);
}

.wei-ji-tan-chuang {
  position: fixed;
  inset: 0;
  z-index: var(--ceng-xieyi);
  background: var(--zhezhao-beijing);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--jiange-da);
}

.wei-ji-nei {
  width: 100%;
  max-width: 340px;
  max-height: calc(var(--shi-jiao-kou-gao-du) - var(--jiange-da) * 2);
  overflow-y: auto;
  background: var(--tanchuang-beijing);
  border: 1px solid var(--cuowu-yanse);
  border-radius: var(--yuanjiao-da);
  padding: var(--jiange-da);
  text-align: center;
  box-shadow: var(--tanchuang-yinying);
}

.wei-ji-nei h2 {
  margin: 0 0 var(--jiange-zhong);
  font-size: var(--ziti-da);
  color: var(--tanchuang-biaoti);
}

.wei-ji-nei p {
  margin: 0 0 var(--jiange-zhong);
  font-size: var(--ziti-zhong);
  line-height: 1.6;
  color: var(--wenben-zhuse);
  word-break: break-word;
}

.wei-ji-re-xian {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--cuowu-yanse);
}

.wei-ji-an-niu-zu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  margin-top: var(--jiange-zhong);
}

.wei-ji-bo-da,
.wei-ji-guan-bi {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: var(--shuru-anniu-re-ku);
  border-radius: var(--yuanjiao-zhong);
  font-size: var(--ziti-zhong);
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.wei-ji-bo-da {
  background: var(--cuowu-yanse);
  color: #ffffff;
  border: none;
}

.wei-ji-guan-bi {
  background: transparent;
  color: var(--wenben-ciuse);
  border: 1px solid var(--biankuang-yanse);
}

@media (max-width: 374px) {
  .wei-ji-nei {
    max-width: 100%;
  }
}

.youce-huadong-enter-active {
  transition: transform var(--dongxiao-man) var(--quxian-tan-chu);
}

.youce-huadong-leave-active {
  transition: transform var(--dongxiao-biaozhun) ease;
}

.youce-huadong-enter-from,
.youce-huadong-leave-to {
  transform: translateX(100%);
}

.zhezhao-xianshi-enter-active {
  transition: opacity var(--dongxiao-man) ease;
}

.zhezhao-xianshi-leave-active {
  transition: opacity var(--dongxiao-biaozhun) ease;
}

.zhezhao-xianshi-enter-from,
.zhezhao-xianshi-leave-to {
  opacity: 0;
}

.xiaoxi-guodu-enter-active {
  transition: all var(--dongxiao-man) var(--quxian-biao-zhun);
}

.xiaoxi-guodu-enter-from {
  opacity: 0;
  transform: translateY(6px);
}


.fupan-dengdai-men {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-zhong);
  padding: calc(var(--jiange-da) + env(safe-area-inset-top, 0px)) var(--jiange-zhong)
    calc(var(--jiange-da) + env(safe-area-inset-bottom, 0px));
  background: var(--liaotian-beijing);
}

.fupan-dengdai-wen {
  margin: 0;
  color: var(--wenben-zhuse);
  font-size: var(--ziti-zhong);
  line-height: 1.6;
}

.fupan-dengdai-tuichu {
  padding: var(--jiange-xiao) var(--jiange-zhong);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-zhong);
  background: transparent;
  color: var(--wenben-tishi);
  font-size: 13px;
}

.fupan-jiazai-qu {
  display: flex;
  justify-content: center;
  padding: var(--jiange-da) var(--jiange-zhong) var(--jiange-zhong);
}

.fupan-jiazai-tishi {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  padding: var(--jiange-xiao) var(--jiange-zhong);
  border-radius: 12px;
  background: var(--shijian-biaoqian-beijing);
  color: var(--wenben-tishi);
  font-size: 13px;
}

.fupan-wu-liao-tian-ji-lu-tishi {
  text-align: center;
  line-height: 1.5;
}

.fupan-zongjie-qu {
  margin: calc(var(--jiange-zhong) + var(--jiange-4)) var(--jiange-zhong) var(--jiange-da);
  padding: var(--jiange-zhong);
  border-radius: 12px;
  background: rgba(108, 92, 231, 0.08);
  border: 1px solid rgba(108, 92, 231, 0.2);
}

.fupan-zongjie-qu.you-fen-kuai {
  background: rgba(108, 92, 231, 0.05);
}

.fupan-zongjie-biaoti {
  font-size: 15px;
  font-weight: 700;
  color: var(--yanse-zhanji, #6c5ce7);
  margin-bottom: var(--jiange-10);
}

.fupan-zongjie-neirong {
  font-size: 14px;
  color: var(--wenben-zhuse);
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}

.fupan-zongjie-fenkuai {
  padding: var(--jiange-10) var(--jiange-12);
  margin-bottom: var(--jiange-xiao);
  border-radius: 8px;
  background: var(--beijing-kaopian, rgba(255, 255, 255, 0.5));
  border: 0.5px solid var(--shuru-quyu-biankuang, rgba(0, 0, 0, 0.08));
}

.fupan-jieju-kuai {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
  padding: var(--jiange-10) var(--jiange-12);
  margin-bottom: var(--jiange-10);
  border-radius: 8px;
  background: rgba(108, 92, 231, 0.12);
  border-left: 3px solid var(--yanse-zhanji, #6c5ce7);
}

.fupan-jieju-hang {
  display: flex;
  align-items: baseline;
  gap: var(--jiange-4);
  font-size: 14px;
  line-height: 1.6;
  word-break: break-word;
}

.fupan-jieju-biaoqian {
  flex: none;
  font-weight: 700;
  color: var(--yanse-zhanji, #6c5ce7);
}

.fupan-jieju-neirong {
  color: var(--wenben-zhuse);
}

.fupan-guding-kuai {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
  padding: var(--jiange-xiao) var(--jiange-10);
  margin-bottom: var(--jiange-10);
  border-radius: 8px;
  background: rgba(108, 92, 231, 0.06);
  border: 0.5px solid rgba(108, 92, 231, 0.28);
}

.fupan-guding-hang {
  display: flex;
  align-items: baseline;
  gap: var(--jiange-4);
  font-size: 14px;
  line-height: 1.6;
  word-break: break-word;
}

.fupan-guding-biaoqian {
  flex: none;
  font-weight: 700;
  color: var(--yanse-zhanji, #6c5ce7);
}

.fupan-guding-neirong {
  color: var(--wenben-zhuse);
}

.fupan-zongjie-fenkuai:last-of-type {
  margin-bottom: 0;
}

.fupan-zongjie-fenkuai.jinggao-fenkuai {
  background: rgba(244, 67, 54, 0.08);
  border: 1px solid rgba(244, 67, 54, 0.4);
  border-left-width: 3px;
  border-left-color: #f44336;
}

.fupan-zongjie-fenkuai-biaoti {
  display: flex;
  align-items: center;
  gap: var(--jiange-4);
  font-size: 13px;
  font-weight: 700;
  color: var(--yanse-zhanji, #6c5ce7);
  margin-bottom: var(--jiange-4);
}

.fupan-zongjie-fenkuai.jinggao-fenkuai .fupan-zongjie-fenkuai-biaoti {
  color: #f44336;
}

.jinggao-tubiao {
  font-size: 14px;
  line-height: 1;
}

.fupan-zongjie-fenkuai-neirong {
  font-size: 14px;
  color: var(--wenben-zhuse);
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.fupan-zongjie-jinggao-tishi {
  margin-top: var(--jiange-10);
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: 6px;
  background: rgba(244, 67, 54, 0.1);
  border-left: 3px solid #f44336;
  font-size: 12px;
  color: #f44336;
  line-height: 1.5;
}

.fupan-dibu-lan {
  display: flex;
  justify-content: center;
  padding: var(--jiange-10) 0;
}

.fupan-tuichu-anniu {
  padding: var(--jiange-xiao) var(--jiange-da);
  border-radius: 8px;
  background: var(--zhuse);
  color: var(--fasong-anniu-wenben);
  border: none;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: opacity var(--dongxiao-biaozhun) ease;
}

@media (hover: hover) {
  .fupan-tuichu-anniu:hover {
    opacity: 0.85;
  }
}


.shipin-xianshi {
  width: 100%;
  max-width: min(calc(100% - 126px), 320px);
  max-height: 240px;
  border-radius: var(--yuanjiao-xiao);
  background: #000;
  margin-bottom: var(--jiange-6);
}

.yincang-wenjian-shuru {
  display: none;
}


</style>
