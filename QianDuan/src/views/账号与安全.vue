<template>
  <div ref="页根" class="zhang-hao-an-quan">
    <div class="sou-suo-hang">
      <ChangFangShuRuKuang
        标识="she-zhi-sou-suo"
        :模型值="搜索关键词"
        类型="search"
        :占位文字="huoQuFanYi('sheZhi', 'souSuoZhanWei')"
        @geng-xin="搜索关键词 = $event"
      />
      <button v-if="搜索中" class="anniu-fu-zhu sou-suo-qing-kong" @click="搜索关键词 = ''">
        <span class="anniu-tubiao" aria-hidden="true">
          <X :size="16" :stroke-width="1.8" aria-hidden="true" />
        </span>
        {{ huoQuFanYi('sheZhi', 'qingKongSouSuo') }}
      </button>
    </div>

    <div v-if="无匹配" class="sou-suo-kong-tai" role="status">
      <p class="kapian-miao-shu">{{ huoQuFanYi('sheZhi', 'souSuoKongTai') }}</p>
      <button class="anniu-fu-zhu" @click="搜索关键词 = ''">
        <span class="anniu-tubiao" aria-hidden="true">
          <X :size="16" :stroke-width="1.8" aria-hidden="true" />
        </span>
        {{ huoQuFanYi('sheZhi', 'qingKongSouSuo') }}
      </button>
    </div>

    <RequestError
      v-if="dingCengCuoWu"
      :cuo-wu="dingCengCuoWu"
      @chong-shi="chongShiDingCeng"
    />

    <section class="ming-pian" :aria-label="huoQuFanYi('sheZhi', 'geRenSheZhiBiaoTi')">
      <div class="ming-pian-nei">
        <div class="blob-tou">
          <TouXiang :tou-xiang="dangQianTouXiang" :mo-ren-zi="touXiangShouZi" />
        </div>
        <div class="ming-pian-wen">
          <h1 class="xing-ming">{{ dangQianMingCheng }}</h1>
          <p class="qian-ming-dan">{{ 设置仓库.qianMing || huoQuFanYi('haoYou', 'zanWuQianMing') }}</p>
          <div class="uid-hang">
            <span class="uid-wenben">
              {{ 设置仓库.yongHuBianHao || 用户编号 || huoQuFanYi('sheZhi', 'uidWeiZaiFuZhouZhong') }}
            </span>
            <button class="anniu-fu-zhu uid-fu-zhi" @click="fuZhiYongHuBianHao">
              <span class="anniu-tubiao" aria-hidden="true">
                <Copy :size="16" :stroke-width="1.8" aria-hidden="true" />
              </span>
              {{ huoQuFanYi('sheZhi', 'fuZhiBianHao') }}
            </button>
          </div>
          <div class="shu-zu">
            <div>
              <b>{{ 好友数 }}</b
              ><span>{{ huoQuFanYi('sheZhi', 'haoYouJiShu') }}</span>
            </div>
            <div>
              <b>{{ qianMingZiShu }}</b
              ><span>{{ huoQuFanYi('sheZhi', 'qianMingJiShu') }}</span>
            </div>
            <div>
              <b>{{ 完成百分比 }}%</b
              ><span>{{ huoQuFanYi('sheZhi', 'ziLiaoWanChengDu') }}</span>
            </div>
          </div>
          <div class="wan-cheng">
            <div class="wan-cheng-wen">
              <span>{{ huoQuFanYi('sheZhi', 'ziLiaoWanChengDu') }}</span
              ><span>{{ 完成数 }}/{{ 完成总数 }}·{{ 完成百分比 }}%</span>
            </div>
            <div
              class="jin-du-cao"
              role="progressbar"
              :aria-valuenow="完成百分比"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-label="huoQuFanYi('sheZhi', 'ziLiaoWanChengDu')"
            >
              <div class="jin-du-tiao" :style="{ width: 完成百分比 + '%' }"></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <nav class="biao-qian-lan" role="tablist" :aria-label="huoQuFanYi('sheZhi', 'biaoQianLanBiaoTi')">
      <button
        v-for="标签 in 标签列表"
        :id="`biao-qian-${标签.键}`"
        :key="标签.键"
        role="tab"
        :aria-selected="当前标签 === 标签.值"
        :aria-controls="`mian-ban-${标签.键}`"
        :tabindex="当前标签 === 标签.值 ? 0 : -1"
        :class="{ 'biao-qian-huo-yue': 当前标签 === 标签.值 }"
        @click="切换标签(标签.值)"
        @keydown="标签键盘"
      >
        <UserRound v-if="标签.值 === '形象'" :size="16" :stroke-width="1.8" aria-hidden="true" />
        <ShieldCheck v-else-if="标签.值 === '账号'" :size="16" :stroke-width="1.8" aria-hidden="true" />
        <Lock v-else-if="标签.值 === '隐私'" :size="16" :stroke-width="1.8" aria-hidden="true" />
        <Palette v-else :size="16" :stroke-width="1.8" aria-hidden="true" />
        {{ 标签.文案 }}
      </button>
    </nav>

    <div class="shezhi-ye-wei" :class="{ 'shezhi-ye-wei--shou': !(形象可见) }">
      <section
        v-show="!搜索中 ? 当前标签 === '形象' : 形象有命中"
        id="mian-ban-xingXiang"
        role="tabpanel"
        aria-labelledby="biao-qian-xingXiang"
      >
      <div
        v-show="命中搜索(touXiangSouSuoWenBen)"
        id="tou-xiang"
        class="zhi-wu-ka-pian mao-dian"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(touXiangSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('sheZhi', 'touXiangBiaoTi') }}</h2>
        <div class="yulan-hang">
          <div class="yulan-wei">
            <TouXiang :tou-xiang="dangQianTouXiang" :mo-ren-zi="touXiangShouZi" />
          </div>
          <button class="anniu-fu-zhu xiao-anniu" :disabled="touXiangShangChuanZhong" @click="daKaiTouXiangXuanZe">
            <span class="anniu-tubiao" aria-hidden="true">
              <Camera :size="16" :stroke-width="1.8" aria-hidden="true" />
            </span>
            {{ touXiangShangChuanZhong ? huoQuFanYi('sheZhi', 'shangChuanZhong') : huoQuFanYi('sheZhi', 'gengHuanTouXiang') }}
          </button>
        </div>
        <RequestError
          v-if="fenQuanCuoWu.touXiang"
          :cuo-wu="fenQuanCuoWu.touXiang || undefined"
          :zhong-zai="touXiangShangChuanZhong"
          @chong-shi="chongShiFenQuan('touXiang')"
        />
        <p v-if="touXiangTiShi" class="ti-shi-wen" :class="{ 'ti-shi-cuowu': touXiangShiBai }">
          {{ touXiangTiShi }}
        </p>
        <input ref="touXiangInputRef" class="yincang-wenjian-shuru" type="file" accept="image/*" @change="chuLiTouXiangXuanZe" />
      </div>

      <div
        v-show="命中搜索(qianMingSouSuoWenBen)"
        id="qian-ming"
        class="zhi-wu-ka-pian mao-dian"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(qianMingSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('sheZhi', 'qianMingBiaoTi') }}</h2>
        <ChangFangShuRuKuang
          :模型值="qianMingCaoGao"
          :多行="true"
          :行数="3"
          :占位文字="huoQuFanYi('sheZhi', 'qianMingZhanWei')"
          :最大长度="QianMingZuiDaZiFu"
          :错误提示文字="fenQuanCuoWu.qianMing?.lianAiWenAn || ''"
          @geng-xin="qianMingCaoGao = $event"
        />
        <p class="zi-fu-ji-shu">{{ qianMingZiShu }}/{{ QianMingZuiDaZiFu }}</p>
        <p v-if="qianMingCaoGaoYiHuiFu" class="ti-shi-wen" role="status">{{ huoQuFanYi('tongYong', 'caoGaoYiHuiFu') }}</p>
        <label class="ke-jian-xing-hang">
          <span>{{ huoQuFanYi('sheZhi', 'keJianXingBiaoTi') }}</span>
          <TongYongXiaLa
            mo-shi="keJianXing"
            :aria-biao-qian="huoQuFanYi('sheZhi', 'keJianXingBiaoTi')"
            :xuan-xiang="keJianXingXuanXiang"
            :mo-xing-zhi="qianMingKeJianXing"
            @geng-xin="qianMingKeJianXing = $event as KeJianXing"
          />
        </label>
        <div v-if="qianMingKeJianXing === 'jin_bu_fen_ren'" class="bai-ming-dan-qu">
          <p class="kapian-miao-shu">{{ huoQuFanYi('sheZhi', 'baiMingDanTiShi') }}</p>
          <p v-if="!haoYouKeXuan.length" class="kapian-miao-shu">{{ huoQuFanYi('sheZhi', 'zanWuHaoYouKeXuan') }}</p>
          <GouXuanKuang
            v-for="haoYou in haoYouKeXuan"
            :key="haoYou.id"
            class="bai-ming-dan-xiang"
            :模型值="qianMingBaiMingDan.includes(haoYou.id)"
            :文案="haoYou.ni_cheng || haoYou.yong_hu_ming"
            @update:模型值="qieHuanBaiMingDan(haoYou.id, $event)"
          />
        </div>
        <button class="anniu-fu-zhu xiao-anniu" :disabled="qianMingBaoCunZhong" @click="baoCunQianMing">
          <span class="anniu-tubiao" aria-hidden="true">
            <Save :size="16" :stroke-width="1.8" aria-hidden="true" />
          </span>
          {{ qianMingBaoCunZhong ? huoQuFanYi('sheZhi', 'baoCunZhong') : huoQuFanYi('sheZhi', 'baoCunQianMing') }}
        </button>
        <p v-if="qianMingTiShi" class="ti-shi-wen" :class="{ 'ti-shi-cuowu': qianMingShiBai }">
          {{ qianMingTiShi }}
        </p>
      </div>

      <div class="shuang-lie">
      <div
        v-show="命中搜索(yongHuMingSouSuoWenBen)"
        id="yong-hu-ming"
        class="zhi-wu-ka-pian mao-dian yongHuMingDuZhan"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(yongHuMingSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('caidan', 'xiuGaiYongHuMing') }}</h2>
        <p class="kapian-miao-shu">{{ huoQuFanYi('sheZhi', 'yongHuMingMiaoShu') }}</p>
          <ChangFangShuRuKuang
            :模型值="yongHuMingCaoGao"
            :占位文字="huoQuFanYi('ui', 'xinYongHuMing')"
            :最大长度="30"
            :错误提示文字="fenQuanCuoWu.yongHuMing?.lianAiWenAn || ''"
            @geng-xin="yongHuMingCaoGao = $event"
          />
          <button
            class="anniu-fu-zhu xiao-anniu yonghuming-baocun"
            :disabled="yongHuMingBaoCunZhong || !yongHuMingCaoGao.trim()"
            @click="baoCunYongHuMing"
          >
            <span class="anniu-tubiao" aria-hidden="true">
              <Check :size="16" :stroke-width="1.8" aria-hidden="true" />
            </span>
            {{ yongHuMingBaoCunZhong ? huoQuFanYi('sheZhi', 'baoCunZhong') : huoQuFanYi('renZheng', 'queRen') }}
          </button>
        <p v-if="yongHuMingTiShi" class="ti-shi-wen" :class="{ 'ti-shi-cuowu': yongHuMingShiBai }">
            {{ yongHuMingTiShi }}
          </p>
        </div>

        <div
          v-show="命中搜索(moRenXingBieSouSuoWenBen)"
          id="mo-ren-xing-bie"
          class="zhi-wu-ka-pian mao-dian xingbie-she-zhi-ka"
          :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(moRenXingBieSouSuoWenBen) }"
        >
          <h2 class="kapian-biao-ti">{{ huoQuFanYi('caidan', 'sheZhiMoRenXingBie') }}</h2>
          <p class="kapian-miao-shu">{{ huoQuFanYi('caidan', 'moRenXingBieMiaoShu') }}</p>
          <div
            class="xingbie-wangge"
            role="radiogroup"
            :aria-label="huoQuFanYi('caidan', 'sheZhiMoRenXingBie')"
          >
            <button
              class="xingbie-kapian"
              data-xuan-xing-bie="nan"
              role="radio"
              :aria-checked="moRenXingBieXuanZhong === 'male'"
              :class="{ beiXuanZhong: moRenXingBieXuanZhong === 'male' }"
              @click="点选默认性别('male')"
            >
              <Mars :size="16" :stroke-width="1.8" aria-hidden="true" />
              {{ huoQuFanYi('ziLiaoSheZhi', 'xingBieNan') }}
            </button>
            <button
              class="xingbie-kapian"
              data-xuan-xing-bie="nv"
              role="radio"
              :aria-checked="moRenXingBieXuanZhong === 'female'"
              :class="{ beiXuanZhong: moRenXingBieXuanZhong === 'female' }"
              @click="点选默认性别('female')"
            >
              <Venus :size="16" :stroke-width="1.8" aria-hidden="true" />
              {{ huoQuFanYi('ziLiaoSheZhi', 'xingBieNv') }}
            </button>
          </div>
          <p v-if="moRenXingBieXuanZhong === null" class="kapian-miao-shu" role="status">
            {{ huoQuFanYi('caidan', 'moRenXingBieWeiSheZhi') }}
          </p>
        </div>

        <div
          v-show="命中搜索(moRenDuiXiangSouSuoWenBen)"
          id="mo-ren-dui-xiang-xing-bie"
          class="zhi-wu-ka-pian mao-dian xingbie-she-zhi-ka"
          :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(moRenDuiXiangSouSuoWenBen) }"
        >
          <h2 class="kapian-biao-ti">{{ huoQuFanYi('caidan', 'sheZhiMoRenDuiXiangXingBie') }}</h2>
          <p class="kapian-miao-shu">{{ huoQuFanYi('caidan', 'moRenDuiXiangMiaoShu') }}</p>
          <div
            class="xingbie-wangge"
            role="radiogroup"
            :aria-label="huoQuFanYi('caidan', 'sheZhiMoRenDuiXiangXingBie')"
          >
            <button
              class="xingbie-kapian"
              data-xuan-xing-bie="nan"
              role="radio"
              :aria-checked="moRenDuiXiangXuanZhong === 'male'"
              :class="{ beiXuanZhong: moRenDuiXiangXuanZhong === 'male' }"
              @click="点选默认对象性别('male')"
            >
              <Mars :size="16" :stroke-width="1.8" aria-hidden="true" />
              {{ huoQuFanYi('ziLiaoSheZhi', 'xingBieNan') }}
            </button>
            <button
              class="xingbie-kapian"
              data-xuan-xing-bie="nv"
              role="radio"
              :aria-checked="moRenDuiXiangXuanZhong === 'female'"
              :class="{ beiXuanZhong: moRenDuiXiangXuanZhong === 'female' }"
              @click="点选默认对象性别('female')"
            >
              <Venus :size="16" :stroke-width="1.8" aria-hidden="true" />
              {{ huoQuFanYi('ziLiaoSheZhi', 'xingBieNv') }}
            </button>
          </div>
          <p v-if="moRenDuiXiangXuanZhong === null" class="kapian-miao-shu" role="status">
            {{ huoQuFanYi('caidan', 'moRenXingBieWeiSheZhi') }}
          </p>
        </div>
      </div>
    </section>
    </div>

    <div class="shezhi-ye-wei" :class="{ 'shezhi-ye-wei--shou': !(账号可见) }">
      <section
        v-show="!搜索中 ? 当前标签 === '账号' : 账号有命中"
        id="mian-ban-zhangHao"
        role="tabpanel"
        aria-labelledby="biao-qian-zhangHao"
      >
      <div class="shuang-lie">
        <div
          v-show="命中搜索(miMaSouSuoWenBen)"
          id="mi-ma"
          class="zhi-wu-ka-pian mao-dian"
          :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(miMaSouSuoWenBen) }"
        >
          <h2 class="kapian-biao-ti">{{ huoQuFanYi('caidan', 'xiuGaiMiMa') }}</h2>
          <p class="kapian-miao-shu">{{ huoQuFanYi('sheZhi', 'miMaMiaoShu') }}</p>
          <form class="mima-biaodan" data-form-mode="gaiMiMa" @submit.prevent="baoCunMiMa">
            <ChangFangShuRuKuang
              :模型值="jiuMiMa"
              标识="gaimi-jiumima"
              name="gaimi-jiumima"
              类型="password"
              自动完成="current-password"
              :占位文字="huoQuFanYi('ui', 'jiuMiMa')"
              @geng-xin="jiuMiMa = $event"
            />
            <ChangFangShuRuKuang
              :模型值="xinMiMa"
              标识="gaimi-xinmima"
              name="gaimi-xinmima"
              类型="password"
              自动完成="new-password"
              :占位文字="huoQuFanYi('ui', 'xinMiMa')"
              @geng-xin="xinMiMa = $event"
            />
            <ChangFangShuRuKuang
              :模型值="queRenXinMiMa"
              标识="gaimi-querenxinmima"
              name="gaimi-querenxinmima"
              类型="password"
              自动完成="new-password"
              :占位文字="huoQuFanYi('ui', 'queRenXinMiMa')"
              :错误提示文字="fenQuanCuoWu.miMa?.lianAiWenAn || ''"
              @geng-xin="queRenXinMiMa = $event"
            />
            <div class="yanzhengma-hang">
              <ChangFangShuRuKuang
                :模型值="miMaYanZhengMa"
                标识="gaimi-yanzhengma"
                name="gaimi-yanzhengma"
                类型="tel"
                自动完成="one-time-code"
                :最大长度="6"
                :占位文字="huoQuFanYi('ui', 'yanZhengMa')"
                @geng-xin="miMaYanZhengMa = $event"
              />
              <button
                type="button"
                class="anniu-fu-zhu xiao-anniu mima-fasong"
                :disabled="!keYiFaSongMiMaMa || miMaFaSongZhong"
                @click="zhiXingFaSongMiMaMa"
              >
                <span class="anniu-tubiao" aria-hidden="true">
                  <Send :size="16" :stroke-width="1.8" aria-hidden="true" />
                </span>
                {{ miMaFaSongWenBen }}
              </button>
            </div>
            <button
              type="submit"
              class="anniu-fu-zhu xiao-anniu mima-baocun"
              :disabled="miMaBaoCunZhong || !keYiBaoCunMiMa"
            >
              <span class="anniu-tubiao" aria-hidden="true">
                <KeyRound :size="16" :stroke-width="1.8" aria-hidden="true" />
              </span>
              {{ miMaBaoCunZhong ? huoQuFanYi('sheZhi', 'baoCunZhong') : huoQuFanYi('renZheng', 'queRen') }}
            </button>
            <p v-if="miMaTiShi" class="ti-shi-wen" :class="{ 'ti-shi-cuowu': miMaShiBai }">
              {{ miMaTiShi }}
            </p>
          </form>
        </div>

        <div
          v-show="命中搜索(bangDingSouSuoWenBen)"
          id="bang-ding-qu"
          class="zhi-wu-ka-pian"
          :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(bangDingSouSuoWenBen) }"
        >
          <h2 class="kapian-biao-ti">{{ huoQuFanYi('sheZhi', 'bangDingBiaoTi') }}</h2>
          <p class="kapian-miao-shu">{{ huoQuFanYi('sheZhi', 'shouJiHaoYiBangDing') }}：{{ 脱敏手机号 }}</p>
          <p class="kapian-miao-shu">{{ huoQuFanYi('sheZhi', 'youXiangBangDing') }}：{{ huoQuFanYi('sheZhi', 'zanWeiKaiFang') }}</p>
          <p class="kapian-miao-shu">{{ huoQuFanYi('sheZhi', 'douYinBangDing') }}：{{ huoQuFanYi('sheZhi', 'zanWeiKaiFang') }}</p>
        </div>
      </div>

      <div
        v-if="fengJinXianShi"
        v-show="命中搜索(fengJinSouSuoWenBen)"
        id="feng-jin-qu"
        class="zhi-wu-ka-pian"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(fengJinSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('sheZhi', 'fengJinBiaoTi') }}</h2>
        <p class="kapian-miao-shu">{{ fengJinWenAn }}</p>
        <p v-if="fengJinZhuangTai?.jie_feng_shi_jian" class="kapian-miao-shu">
          {{ huoQuFanYi('sheZhi', 'fengJinJieFengShiJian') }}：{{ geShiHuaJieFengShiJian }}
        </p>
        <p class="kapian-miao-shu">
          {{ huoQuFanYi('sheZhi', 'fengJinWeiGuiCiShu') }}{{ fengJinZhuangTai?.wei_gui_ci_shu || 0 }}{{ huoQuFanYi('sheZhi', 'fengJinCi') }}
        </p>
        <template v-if="fengJinZhuangTai?.bei_feng_jin">
          <p class="kapian-miao-shu">{{ shenSuWenAn }}</p>
          <template v-if="keTiJiaoShenSu">
            <ChangFangShuRuKuang
              :模型值="shenSuLiYou"
              :多行="true"
              :行数="2"
              :占位文字="huoQuFanYi('sheZhi', 'shenSuZhanWei')"
              :最大长度="500"
              :错误提示文字="fenQuanCuoWu.shenSu?.lianAiWenAn || ''"
              @geng-xin="shenSuLiYou = $event"
            />
            <button class="anniu-fu-zhu xiao-anniu" :disabled="shenSuTiJiaoZhong" @click="tiJiaoShenSu">
              <span class="anniu-tubiao" aria-hidden="true">
                <ShieldAlert :size="16" :stroke-width="1.8" aria-hidden="true" />
              </span>
              {{ huoQuFanYi('sheZhi', 'tiJiaoShenSu') }}
            </button>
            <p v-if="shenSuCaoGaoYiHuiFu" class="ti-shi-wen" role="status">{{ huoQuFanYi('tongYong', 'caoGaoYiHuiFu') }}</p>
          </template>
        </template>
        <p v-if="shenSuTiShi" class="ti-shi-wen" :class="{ 'ti-shi-cuowu': shenSuShiBai }">
          {{ shenSuTiShi }}
        </p>
      </div>

      <div
        v-show="命中搜索(uidSouSuoWenBen)"
        id="uid-qu"
        class="zhi-wu-ka-pian"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(uidSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('sheZhi', 'uidBiaoTi') }}</h2>
        <div class="she-zhi-hang">
          <p class="kapian-miao-shu uid-wenben she-zhi-hang__shuo-ming">
            {{ 设置仓库.yongHuBianHao || 用户编号 || huoQuFanYi('sheZhi', 'uidWeiZaiFuZhouZhong') }}
          </p>
          <span class="she-zhi-hang__kong-zhi">
            <button class="anniu-fu-zhu xiao-anniu" @click="fuZhiYongHuBianHao">
              <span class="anniu-tubiao" aria-hidden="true">
                <Copy :size="16" :stroke-width="1.8" aria-hidden="true" />
              </span>
              {{ huoQuFanYi('sheZhi', 'fuZhiUID') }}
            </button>
          </span>
        </div>
      </div>

      <div
        v-show="命中搜索(zhuXiaoSouSuoWenBen)"
        id="zhu-xiao-qu"
        class="zhi-wu-ka-pian"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(zhuXiaoSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('renZheng', 'zhuXiaoBiaoTi') }}</h2>
        <div class="she-zhi-hang">
          <p class="kapian-miao-shu she-zhi-hang__shuo-ming">{{ huoQuFanYi('renZheng', 'zhuXiaoMiaoShu') }}</p>
          <span class="she-zhi-hang__kong-zhi">
            <button
              class="anniu-zhu-yao zhu-xiao-an-niu"
              :disabled="zhuangTai.deng_lu_zhong"
              @click="xianShiQueRen = true"
            >
              <span class="anniu-tubiao" aria-hidden="true">
                <UserX :size="16" :stroke-width="1.8" aria-hidden="true" />
              </span>
              {{
                zhuangTai.deng_lu_zhong
                  ? huoQuFanYi('renZheng', 'zhuXiaoZhong')
                  : huoQuFanYi('renZheng', 'zhuXiao')
              }}
            </button>
          </span>
        </div>
      </div>
    </section>
    </div>

    <div class="shezhi-ye-wei" :class="{ 'shezhi-ye-wei--shou': !(隐私可见) }">
      <section
        v-show="!搜索中 ? 当前标签 === '隐私' : 隐私有命中"
        id="mian-ban-yinSi"
        role="tabpanel"
        aria-labelledby="biao-qian-yinSi"
      >
      <div
        v-show="命中搜索(yinSiSouSuoWenBen)"
        id="yin-si-qu"
        class="zhi-wu-ka-pian"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(yinSiSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('sheZhi', 'yinSiBiaoTi') }}</h2>
        <label class="she-zhi-hang">
          <span class="she-zhi-hang__shuo-ming">{{ huoQuFanYi('sheZhi', 'gongKaiZhangHao') }}</span>
          <span class="she-zhi-hang__kong-zhi">
            <KaiGuan :模型值="设置仓库.gongKaiZhangHao" :标签="huoQuFanYi('sheZhi', 'gongKaiZhangHao')" @更新:模型值="qieHuanGongKai('gongKaiZhangHao', $event)" />
          </span>
        </label>
        <label class="she-zhi-hang">
          <span class="she-zhi-hang__shuo-ming">{{ huoQuFanYi('sheZhi', 'gongKaiShouJiHao') }}</span>
          <span class="she-zhi-hang__kong-zhi">
            <KaiGuan :模型值="设置仓库.gongKaiShouJiHao" :标签="huoQuFanYi('sheZhi', 'gongKaiShouJiHao')" @更新:模型值="qieHuanGongKai('gongKaiShouJiHao', $event)" />
          </span>
        </label>
        <label class="she-zhi-hang">
          <span class="she-zhi-hang__shuo-ming">{{ huoQuFanYi('sheZhi', 'gongKaiYouXiang') }}</span>
          <span class="she-zhi-hang__kong-zhi">
            <KaiGuan :模型值="设置仓库.gongKaiYouXiang" :标签="huoQuFanYi('sheZhi', 'gongKaiYouXiang')" @更新:模型值="qieHuanGongKai('gongKaiYouXiang', $event)" />
          </span>
        </label>
        <div v-if="当前标签 === '隐私' || 搜索中" class="she-jiao-yin-si">
          <label class="she-zhi-hang she-zhi-hang--she-jiao">
            <span class="she-zhi-hang__shuo-ming">
              <span class="she-jiao-biao-ti">{{ huoQuFanYi('sheZhi', 'keBeiSouSuo') }}</span>
              <span class="she-jiao-shuo-ming">{{ huoQuFanYi('sheZhi', 'keBeiSouSuoShuoMing') }}</span>
            </span>
            <span class="she-zhi-hang__kong-zhi">
              <KaiGuan :模型值="keBeiSouSuo" :标签="huoQuFanYi('sheZhi', 'keBeiSouSuo')" @更新:模型值="qieHuanKeBeiSouSuo($event)" />
            </span>
          </label>
          <div class="she-zhi-hang she-zhi-hang--she-jiao she-zhi-hang--fang-shi">
            <span class="she-zhi-hang__shuo-ming">
              <span class="she-jiao-biao-ti">{{ huoQuFanYi('sheZhi', 'jiaHaoYouFangShi') }}</span>
              <span class="she-jiao-shuo-ming">{{ jiaHaoYouFangShiShuoMing }}</span>
            </span>
            <span class="she-zhi-hang__kong-zhi she-jiao-fang-shi-zu">
              <button
                v-for="fangShi in JiaHaoYouFangShiLieBiao"
                :key="fangShi.zhi"
                class="fang-shi-an-niu"
                :class="{ 'fang-shi-an-niu--xuan': jiaHaoYouFangShi === fangShi.zhi }"
                type="button"
                :data-testid="`fang-shi-${fangShi.zhi}`"
                :aria-pressed="jiaHaoYouFangShi === fangShi.zhi"
                @click="dianJiFangShi(fangShi.zhi)"
              >
                <UserPlus v-if="fangShi.zhi === 'wu_xu_yan_zheng'" :size="16" :stroke-width="1.8" aria-hidden="true" />
                <MessageSquareText v-else-if="fangShi.zhi === 'yan_zheng_xiao_xi'" :size="16" :stroke-width="1.8" aria-hidden="true" />
                <ShieldQuestion v-else :size="16" :stroke-width="1.8" aria-hidden="true" />
                {{ huoQuFanYi('sheZhi', fangShi.wenZi) }}
              </button>
            </span>
          </div>
          <div v-if="jiaHaoYouFangShi === 'wen_ti_yan_zheng'" class="she-jiao-wen-ti-qu">
            <label class="she-jiao-shu-ru-hang">
              <span class="she-jiao-shu-ru-biao-ti">{{ huoQuFanYi('sheZhi', 'yanZhengWenTi') }}</span>
              <input
                v-model="yanZhengWenTi"
                class="she-jiao-shu-ru"
                type="text"
                autocomplete="off"
                maxlength="50"
                data-testid="yan-zheng-wen-ti-shu-ru"
                :placeholder="huoQuFanYi('sheZhi', 'yanZhengWenTiZhanWei')"
              />
            </label>
            <label class="she-jiao-shu-ru-hang">
              <span class="she-jiao-shu-ru-biao-ti">{{ huoQuFanYi('sheZhi', 'yanZhengDaAn') }}</span>
              <input
                v-model="yanZhengDaAn"
                class="she-jiao-shu-ru"
                type="text"
                autocomplete="off"
                maxlength="50"
                data-testid="yan-zheng-da-an-shu-ru"
                :placeholder="huoQuFanYi('sheZhi', 'yanZhengDaAnZhanWei')"
              />
            </label>
            <p v-if="yanZhengWenTiCuoWu" class="ti-shi-wen ti-shi-cuowu" role="alert">{{ yanZhengWenTiCuoWu }}</p>
            <button
              class="anniu-fu-zhu xiao-anniu"
              type="button"
              data-testid="bao-cun-yan-zheng-wen-ti"
              :disabled="sheJiaoBaoCunZhong"
              @click="baoCunYanZhengWenTi"
            >
              <span class="anniu-tubiao" aria-hidden="true">
                <Save :size="16" :stroke-width="1.8" aria-hidden="true" />
              </span>
              {{ huoQuFanYi('sheZhi', 'baoCunYanZhengWenTi') }}
            </button>
          </div>
          <p v-if="sheJiaoTiShi" class="ti-shi-wen" :class="{ 'ti-shi-cuowu': sheJiaoShiBai }">
            {{ sheJiaoTiShi }}
          </p>
          <div class="she-zhi-hang she-zhi-hang--she-jiao she-zhi-hang--bian-hao">
            <span class="she-zhi-hang__shuo-ming">{{ huoQuFanYi('sheZhi', 'gongKaiBianHao') }}</span>
            <span class="she-zhi-hang__kong-zhi she-jiao-bianhao-zu">
              <span class="she-jiao-bianhao" data-testid="gong-kai-bian-hao">{{ gongKaiBianHaoWen }}</span>
              <button class="anniu-fu-zhu xiao-anniu" type="button" @click="fuZhiGongKaiBianHao">
                <span class="anniu-tubiao" aria-hidden="true">
                  <Copy :size="16" :stroke-width="1.8" aria-hidden="true" />
                </span>
                {{ huoQuFanYi('sheZhi', 'gongKaiBianHaoFuZhi') }}
              </button>
            </span>
          </div>
        </div>
      </div>

      <div
        v-show="命中搜索(tongZhiSouSuoWenBen)"
        id="tong-zhi-qu"
        class="zhi-wu-ka-pian"
        data-testid="tong-zhi-she-zhi-ru-kou"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(tongZhiSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('tongZhi', 'tongZhiSheZhi') }}</h2>
        <p class="kapian-miao-shu">{{ huoQuFanYi('tongZhi', 'sheZhiShuoMing') }}</p>
        <p v-if="tongZhiTiShi" class="ti-shi-wen" :class="{ 'ti-shi-cuowu': tongZhiShiBai }" role="status">
          {{ tongZhiTiShi }}
        </p>
        <section
          v-for="xiang in tongZhiFenQu"
          :key="xiang.leiXing"
          class="tongzhi-fenqu"
          :data-testid="`tongzhi-fenqu-${xiang.leiXing}`"
        >
          <h3 class="tongzhi-fenqu-biaoti">{{ xiang.biaoTi }}</h3>
          <p class="kapian-miao-shu" :data-testid="`tongzhi-moren-${xiang.leiXing}`">{{ xiang.shuoMing }}</p>
          <p v-if="xiang.duiXiang.length === 0" class="kapian-miao-shu">
            {{ huoQuFanYi('tongZhi', 'zanWuSheZhiDuiXiang') }}
          </p>
          <div
            v-for="duiXiang in xiang.duiXiang"
            :key="duiXiang.id"
            class="tongzhi-duixiang"
            :data-testid="`tongzhi-duixiang-${xiang.leiXing}-${duiXiang.id}`"
          >
            <span class="tongzhi-duixiang-ming">{{ duiXiang.ming_cheng }}</span>
            <div class="tongzhi-zhuangtai-zu" role="group" :aria-label="duiXiang.ming_cheng">
              <button
                v-for="zt in tongZhiSanTai"
                :key="zt.zhi"
                type="button"
                class="tongzhi-zhuangtai-an"
                :class="{ 'tongzhi-zhuangtai-an--xuan': tongZhiDangQian(xiang.leiXing, duiXiang.id) === zt.zhi }"
                :data-testid="`tongzhi-${xiang.leiXing}-${duiXiang.id}-${zt.zhi}`"
                :aria-pressed="tongZhiDangQian(xiang.leiXing, duiXiang.id) === zt.zhi"
                :disabled="tongZhiBaoCunZhong"
                @click="sheZhiTongZhi(xiang.leiXing, duiXiang.id, zt.zhi)"
              >
                <Bell v-if="zt.zhi === 'genSui'" :size="16" :stroke-width="1.8" aria-hidden="true" />
                <BellRing v-else-if="zt.zhi === 'qiangZhiKai'" :size="16" :stroke-width="1.8" aria-hidden="true" />
                <BellOff v-else :size="16" :stroke-width="1.8" aria-hidden="true" />
                {{ zt.wenZi }}
              </button>
            </div>
          </div>
        </section>
      </div>

      <div
        v-show="命中搜索(tuPianSouSuoWenBen)"
        id="tu-pian-qu"
        class="zhi-wu-ka-pian"
        :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(tuPianSouSuoWenBen) }"
      >
        <h2 class="kapian-biao-ti">{{ huoQuFanYi('duoMeiTi', 'sheZhiTuPianShouQuan') }}</h2>
        <label class="she-zhi-hang">
          <span class="she-zhi-hang__shuo-ming">{{ huoQuFanYi('duoMeiTi', 'zhangHaoAnQuanMiaoShu') }}</span>
          <span class="she-zhi-hang__kong-zhi">
            <KaiGuan :模型值="tuPianShouQuan" :标签="huoQuFanYi('duoMeiTi', 'sheZhiTuPianShouQuan')" @更新:模型值="tuPianShouQuan = $event" />
          </span>
        </label>
      </div>
    </section>
    </div>

    <div class="shezhi-ye-wei" :class="{ 'shezhi-ye-wei--shou': !(外观可见) }">
      <section
        v-show="!搜索中 ? 当前标签 === '外观' : 外观有命中"
        id="mian-ban-waiGuan"
        role="tabpanel"
        aria-labelledby="biao-qian-waiGuan"
      >
      <div
        v-show="!搜索中 || 外观有命中"
        id="wai-guan-da-kuang"
        class="zhi-wu-ka-pian mao-dian wai-guan-da-kuang"
      >
        <div
          v-show="命中搜索(beiJingSouSuoWenBen)"
          id="liao-tian-bei-jing"
          class="wai-guan-fen-duan"
          :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(beiJingSouSuoWenBen) }"
        >
          <LiaoTianBeiJingSheZhi />
        </div>

        <div
          v-show="命中搜索(qiPaoSouSuoWenBen)"
          id="qi-pao-xuan-ze"
          class="wai-guan-fen-duan"
          :class="{ 'sou-zhong-gao-liang': 搜索中 && 命中搜索(qiPaoSouSuoWenBen) }"
        >
          <h2 class="kapian-biao-ti">{{ QiPaoWenAn.biaoTi }}</h2>
          <QiPaoXuanZeQi />
        </div>

        <div id="liao-tian-yu-lan" class="wai-guan-fen-duan">
          <LiaoTianYuLan
            :biao-ti="huoQuFanYi('sheZhi', 'liaoTianYuLan')"
            :dang-qian-ming="设置仓库.dangQianBeiJingBiaoShu"
          />
        </div>
      </div>
    </section>
    </div>

    <QueRenDuiHuaKuang
      :xian-shi="xianShiQueRen"
      :biao-ti="huoQuFanYi('renZheng', 'zhuXiaoQueRen')"
      :miao-shu="huoQuFanYi('renZheng', 'zhuXiaoMiaoShu')"
      :que-ren-wen-an="zhuangTai.deng_lu_zhong ? huoQuFanYi('renZheng', 'zhuXiaoZhong') : huoQuFanYi('renZheng', 'queRen')"
      :qu-xiao-wen-an="huoQuFanYi('renZheng', 'quXiao')"
      :cao-zuo-zhong="zhuangTai.deng_lu_zhong"
      @que-ren="zhiXingZhuXiao"
      @qu-xiao="xianShiQueRen = false"
    />
    <Teleport to="body">
      <Transition name="caijian-fu-ceng">
        <TuPianCaiJian
          v-if="caiJianXianShi"
          :tu-yuan="caiJianTuYuan"
          :yuan-mime="caiJianYuanMIME"
          :biao-ti="huoQuFanYi('sheZhi', 'touXiangCaiJian')"
          :ti-shi="huoQuFanYi('sheZhi', 'tuPianCaiJianTiShi')"
          :wen-jian-ming="'touxiang'"
          @que-ren="queRenCaiJian"
          @qu-xiao="guanBiCaiJian"
        />
      </Transition>
    </Teleport>
    <RenJiYanZheng
      ref="renJiZuJian"
      :xian-shi="renJiXianShi"
      :yong-tu="YanZhengMaYongTu.chongZhiMiMa"
      :deng-dai-zhong="miMaFaSongZhong"
      @guan-bi="renJiXianShi = false"
      @ti-jiao="tiJiaoRenJi"
    />
  </div>
</template>

<script setup lang="ts">
import { 前端日志 } from '@/utils/前端日志'
import { ref, computed, onMounted, onBeforeUnmount, watch, defineAsyncComponent } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import { 使用通知仓库 } from '@/stores/通知'
import type { TongZhiDuiXiangLeiXing, TongZhiPianHaoZhuangTai } from '@/api/通知'
import { huoQuFanYi } from '@/config/翻译表'
import TouXiang from '@/components/头像.vue'
import ChangFangShuRuKuang from '@/components/表单/长方框输入框.vue'
import RequestError from '@/components/请求错误.vue'
import { 用户形态 } from '@/utils/性别'
import {
  chuangJianQianTaiCuoWu,
  归一前台错误,
  type QianTaiCuoWu,
} from '@/utils/前台错误'
import { QianTaiDaiMa } from '@/config/前台错误码'
import { gengGaiYongHuMing, gengGaiMiMa, gengGaiMoRenXingBie, gengGaiMoRenDuiXiangXingBie, faSongMa, YanZhengMaYongTu, type 人机验证答案 } from '@/api/认证'
import RenJiYanZheng from '@/components/认证/人机测试.vue'
import { shiRenJiYanZhengShiBai, type 人机测试实例 } from '@/utils/人机验证'
import type { XingBie } from '@/types/类型定义'
import {
  baoCunQianMing as baoCunQianMingApi,
  huoQuFengJinZhuangTai,
  tiJiaoShenSu as tiJiaoShenSuApi,
  KeJianXingLieBiao,
  shiHeFaKeJianXing,
  type KeJianXing,
  type FengJinZhuangTai,
} from '@/api/资料'
import {
  huoQuHaoYouLieBiao,
  huoQuYongHuSheZhi,
  baoCunYinSiSheZhi,
  type HaoYouXiang,
  type JiaHaoYouFangShi,
} from '@/api/社交'
import { quYuQuJiaoJie } from '@/router/预取'
import { use页面就绪 } from '@/composables/use页面就绪'
import { yaSuoTuPiang } from '@/utils/图片压缩'
import {
  Bell,
  BellOff,
  BellRing,
  Camera,
  Check,
  Copy,
  KeyRound,
  Lock,
  Mars,
  MessageSquareText,
  Palette,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  UserPlus,
  UserRound,
  UserX,
  Venus,
  X,
} from '@lucide/vue'
const TuPianCaiJian = defineAsyncComponent(() => import('@/components/图片裁剪.vue'))
import TongYongXiaLa from '@/components/通用菜单.vue'
import QiPaoXuanZeQi from '@/components/气泡主题选择器.vue'
import LiaoTianBeiJingSheZhi from '@/components/聊天背景设置.vue'
import LiaoTianYuLan from '@/components/聊天/聊天预览.vue'
import KaiGuan from '@/components/表单/开关.vue'
import GouXuanKuang from '@/components/表单/勾选框.vue'
import QueRenDuiHuaKuang from '@/components/确认对话框.vue'
import { QiPaoWenAn, QiPaoMingChengWenAn } from '@/config/气泡主题文案'
import { CaoGaoJian, useCaoGao } from '@/composables/use草稿'
import { yanZhengMiMa } from '@/utils/输入验证'

const QianMingZuiDaZiFu = 500

const 用户仓库 = 使用用户仓库()
const 设置仓库 = 使用用户设置仓库()
const 通知仓库 = 使用通知仓库()
const router = useRouter()
const LuYouMing = 'zhangHaoAnQuan'
const 页根 = ref<HTMLElement | null>(null)
const { 首屏就绪 } = use页面就绪(() => 页根.value)

type BiaoQianZhi = '形象' | '账号' | '隐私' | '外观'
const 搜索关键词 = ref('')
const 当前标签 = ref<BiaoQianZhi>('形象')

function 切换标签(标签: BiaoQianZhi) {
  当前标签.value = 标签
}

function 标签键盘(事件: KeyboardEvent) {
  const 顺序: BiaoQianZhi[] = ['形象', '账号', '隐私', '外观']
  const 下标 = 顺序.indexOf(当前标签.value)
  if (事件.key === 'ArrowRight') {
    const 下一个 = 顺序[(下标 + 1) % 顺序.length]
    切换标签(下一个)
    document.getElementById(`biao-qian-${标签键(下一个)}`)?.focus()
  }
  if (事件.key === 'ArrowLeft') {
    const 上一个 = 顺序[(下标 + 顺序.length - 1) % 顺序.length]
    切换标签(上一个)
    document.getElementById(`biao-qian-${标签键(上一个)}`)?.focus()
  }
}

function 标签键(标签: BiaoQianZhi): string {
  if (标签 === '形象') return 'xingXiang'
  if (标签 === '账号') return 'zhangHao'
  if (标签 === '隐私') return 'yinSi'
  return 'waiGuan'
}

const 标签列表 = computed(() => [
  {
    值: '形象' as BiaoQianZhi,
    键: 'xingXiang',
    文案: huoQuFanYi('sheZhi', 'xingXiangFenZu'),
  },
  {
    值: '账号' as BiaoQianZhi,
    键: 'zhangHao',
    文案: huoQuFanYi('sheZhi', 'zhangHaoFenZu'),
  },
  {
    值: '隐私' as BiaoQianZhi,
    键: 'yinSi',
    文案: huoQuFanYi('sheZhi', 'yinSiFenZu'),
  },
  {
    值: '外观' as BiaoQianZhi,
    键: 'waiGuan',
    文案: huoQuFanYi('sheZhi', 'waiGuanFenZu'),
  },
])

const xianShiQueRen = ref(false)

const 用户编号 = computed(() => 用户仓库.dangQianYongHu?.id || '')
async function fuZhiYongHuBianHao(): Promise<void> {
  const wenBen = 设置仓库.yongHuBianHao || 用户编号.value
  if (!wenBen) return
  try {
    await navigator.clipboard.writeText(wenBen)
  } catch {
    jieShouBenDiQingQiuCuoWu('uid', huoQuFanYi('sheZhi', 'fuZhiShiBai'))
  }
}

const 脱敏手机号 = computed(() => {
  const hao = 设置仓库.shouJiHao || 用户仓库.dangQianYongHu?.shou_ji_hao || ''
  if (/^1[3-9]\d{9}$/.test(hao)) return `${hao.slice(0, 3)}****${hao.slice(7)}`
  if (hao.length > 7) return `${hao.slice(0, 3)}****${hao.slice(-4)}`
  return '—'
})

type 隐私开关项 = 'gongKaiZhangHao' | 'gongKaiShouJiHao' | 'gongKaiYouXiang'

const 隐私待写目标 = new Map<隐私开关项, boolean>()
const 隐私写入中 = new Set<隐私开关项>()

function 隐私写入参数(
  开关名: 隐私开关项,
  目标值: boolean,
): { gongKaiZhangHao?: boolean; gongKaiShouJiHao?: boolean; gongKaiYouXiang?: boolean } {
  if (开关名 === 'gongKaiZhangHao') return { gongKaiZhangHao: 目标值 }
  if (开关名 === 'gongKaiShouJiHao') return { gongKaiShouJiHao: 目标值 }
  return { gongKaiYouXiang: 目标值 }
}

async function qieHuanGongKai(开关名: 隐私开关项, 目标值: boolean): Promise<void> {
  qingFenQuanCuoWu('gongKai')
  隐私待写目标.set(开关名, 目标值)
  if (隐私写入中.has(开关名)) return
  隐私写入中.add(开关名)
  try {
    while (隐私待写目标.has(开关名)) {
      const 本次目标 = 隐私待写目标.get(开关名) as boolean
      隐私待写目标.delete(开关名)
      await 设置仓库.baoCunYinSi(隐私写入参数(开关名, 本次目标))
      if (开关名 === 'gongKaiZhangHao' && 本次目标 === false) keBeiSouSuo.value = false
    }
  } finally {
    隐私写入中.delete(开关名)
  }
}

const JiaHaoYouFangShiLieBiao = [
  { zhi: 'wu_xu_yan_zheng', wenZi: 'fangShiWuXuYanZheng' },
  { zhi: 'yan_zheng_xiao_xi', wenZi: 'fangShiYanZhengXiaoXi' },
  { zhi: 'wen_ti_yan_zheng', wenZi: 'fangShiWenTiYanZheng' },
] as const

const sheJiaoYiJiaZai = ref(false)
const sheJiaoJiaZaiZhong = ref(false)
const keBeiSouSuo = ref(true)
const jiaHaoYouFangShi = ref<JiaHaoYouFangShi>('yan_zheng_xiao_xi')
const yanZhengWenTi = ref('')
const yanZhengDaAn = ref('')
const gongKaiBianHao = ref('')
const yanZhengWenTiCuoWu = ref('')
const sheJiaoBaoCunZhong = ref(false)
const sheJiaoTiShi = ref('')
const sheJiaoShiBai = ref(false)

const jiaHaoYouFangShiShuoMing = computed(() => {
  if (jiaHaoYouFangShi.value === 'wu_xu_yan_zheng') return huoQuFanYi('sheZhi', 'fangShiShuoMingWuXu')
  if (jiaHaoYouFangShi.value === 'wen_ti_yan_zheng') return huoQuFanYi('sheZhi', 'fangShiShuoMingWenTi')
  return huoQuFanYi('sheZhi', 'fangShiShuoMingYanZhengXiaoXi')
})

const gongKaiBianHaoWen = computed(
  () => gongKaiBianHao.value || huoQuFanYi('sheZhi', 'gongKaiBianHaoWeiQuDao'),
)

async function jiaZaiSheJiaoYinSi(): Promise<void> {
  if (sheJiaoYiJiaZai.value || sheJiaoJiaZaiZhong.value) return
  sheJiaoJiaZaiZhong.value = true
  try {
    const sheZhi = await huoQuYongHuSheZhi()
    keBeiSouSuo.value = sheZhi.ke_bei_sou_suo !== false
    jiaHaoYouFangShi.value = sheZhi.jia_hao_you_fang_shi || 'yan_zheng_xiao_xi'
    yanZhengWenTi.value = sheZhi.yan_zheng_wen_ti || ''
    yanZhengDaAn.value = sheZhi.yan_zheng_da_an || ''
    gongKaiBianHao.value = sheZhi.gong_kai_bian_hao || ''
    sheJiaoYiJiaZai.value = true
  } catch (cuoWu: unknown) {
    jieShouFenQuanCuoWu('sheJiao', cuoWu, jiaZaiSheJiaoYinSi)
  } finally {
    sheJiaoJiaZaiZhong.value = false
  }
}

async function qieHuanKeBeiSouSuo(muBiao: boolean): Promise<void> {
  qingFenQuanCuoWu('sheJiao')
  sheJiaoTiShi.value = ''
  sheJiaoShiBai.value = false
  try {
    await baoCunYinSiSheZhi({ keBeiSouSuo: muBiao })
    keBeiSouSuo.value = muBiao
    if (muBiao) 设置仓库.gongKaiZhangHao = true
    sheJiaoTiShi.value = huoQuFanYi('sheZhi', 'sheJiaoYiBaoCun')
  } catch (cuoWu: unknown) {
    sheJiaoShiBai.value = true
    jieShouFenQuanCuoWu('sheJiao', cuoWu, () => qieHuanKeBeiSouSuo(muBiao))
  }
}

async function dianJiFangShi(zhi: JiaHaoYouFangShi): Promise<void> {
  if (zhi === 'wen_ti_yan_zheng') {
    jiaHaoYouFangShi.value = 'wen_ti_yan_zheng'
    yanZhengWenTiCuoWu.value = ''
    sheJiaoTiShi.value = ''
    return
  }
  const jiuZhi = jiaHaoYouFangShi.value
  if (jiuZhi === zhi) return
  qingFenQuanCuoWu('sheJiao')
  sheJiaoTiShi.value = ''
  sheJiaoShiBai.value = false
  jiaHaoYouFangShi.value = zhi
  yanZhengWenTiCuoWu.value = ''
  try {
    await baoCunYinSiSheZhi({ jiaHaoYouFangShi: zhi })
    sheJiaoTiShi.value = huoQuFanYi('sheZhi', 'sheJiaoYiBaoCun')
  } catch (cuoWu: unknown) {
    jiaHaoYouFangShi.value = jiuZhi
    sheJiaoShiBai.value = true
    jieShouFenQuanCuoWu('sheJiao', cuoWu, () => dianJiFangShi(zhi))
  }
}

async function baoCunYanZhengWenTi(): Promise<void> {
  if (sheJiaoBaoCunZhong.value) return
  const wenTi = yanZhengWenTi.value.trim()
  const daAn = yanZhengDaAn.value.trim()
  if (!wenTi || !daAn) {
    yanZhengWenTiCuoWu.value = huoQuFanYi('sheZhi', 'yanZhengWenTiBiXu')
    return
  }
  qingFenQuanCuoWu('sheJiao')
  sheJiaoTiShi.value = ''
  sheJiaoShiBai.value = false
  sheJiaoBaoCunZhong.value = true
  try {
    await baoCunYinSiSheZhi({
      jiaHaoYouFangShi: 'wen_ti_yan_zheng',
      yanZhengWenTi: wenTi,
      yanZhengDaAn: daAn,
    })
    jiaHaoYouFangShi.value = 'wen_ti_yan_zheng'
    yanZhengWenTi.value = wenTi
    yanZhengDaAn.value = daAn
    yanZhengWenTiCuoWu.value = ''
    sheJiaoTiShi.value = huoQuFanYi('sheZhi', 'sheJiaoYiBaoCun')
  } catch (cuoWu: unknown) {
    sheJiaoShiBai.value = true
    jieShouFenQuanCuoWu('sheJiao', cuoWu, baoCunYanZhengWenTi)
  } finally {
    sheJiaoBaoCunZhong.value = false
  }
}

async function fuZhiGongKaiBianHao(): Promise<void> {
  if (!gongKaiBianHao.value) return
  try {
    await navigator.clipboard.writeText(gongKaiBianHao.value)
    sheJiaoShiBai.value = false
    sheJiaoTiShi.value = huoQuFanYi('sheZhi', 'yiFuZhi')
  } catch {
    sheJiaoShiBai.value = true
    sheJiaoTiShi.value = huoQuFanYi('sheZhi', 'fuZhiShiBai')
  }
}

const tongZhiBaoCunZhong = ref(false)
const tongZhiTiShi = ref('')
const tongZhiShiBai = ref(false)
const tongZhiMoRenShuoMing: Record<TongZhiDuiXiangLeiXing, string> = {
  ai: huoQuFanYi('tongZhi', 'sheZhiMoRenAi'),
  haoYou: huoQuFanYi('tongZhi', 'sheZhiMoRenHaoYou'),
  qun: huoQuFanYi('tongZhi', 'sheZhiMoRenQun'),
}
const tongZhiFenQuBiaoTi: Record<TongZhiDuiXiangLeiXing, string> = {
  ai: huoQuFanYi('tongZhi', 'aiJiaoSe'),
  haoYou: huoQuFanYi('tongZhi', 'haoYou'),
  qun: huoQuFanYi('qunLiao', 'yeMianBiaoTi'),
}
const tongZhiSanTai: Array<{ zhi: TongZhiPianHaoZhuangTai; wenZi: string }> = [
  { zhi: 'genSui', wenZi: huoQuFanYi('tongZhi', 'genSuiMoRen') },
  { zhi: 'qiangZhiKai', wenZi: huoQuFanYi('tongZhi', 'qiangZhiKai') },
  { zhi: 'qiangZhiGuan', wenZi: huoQuFanYi('tongZhi', 'qiangZhiGuan') },
]
const tongZhiPianHaoDuiXiang = computed(() => {
  const yuan = 通知仓库.pianHaoDuiXiang
  return {
    ai: yuan?.ai ?? [],
    hao_you: yuan?.hao_you ?? [],
    qun: yuan?.qun ?? [],
  }
})
const tongZhiPianHaoLieBiao = computed(() => 通知仓库.pianHaoLieBiao ?? [])
const tongZhiFenQu = computed(() =>
  (['ai', 'haoYou', 'qun'] as TongZhiDuiXiangLeiXing[]).map((leiXing) => ({
    leiXing,
    biaoTi: tongZhiFenQuBiaoTi[leiXing],
    shuoMing: tongZhiMoRenShuoMing[leiXing],
    duiXiang:
      leiXing === 'ai'
        ? tongZhiPianHaoDuiXiang.value.ai
        : leiXing === 'haoYou'
          ? tongZhiPianHaoDuiXiang.value.hao_you
          : tongZhiPianHaoDuiXiang.value.qun,
  })),
)
function tongZhiDangQian(leiXing: TongZhiDuiXiangLeiXing, duiXiangId: string): TongZhiPianHaoZhuangTai {
  return (
    tongZhiPianHaoLieBiao.value.find(
      (xiang) => xiang.dui_xiang_lei_xing === leiXing && xiang.dui_xiang_id === duiXiangId,
    )?.zhuang_tai ?? 'genSui'
  )
}
async function jiaZaiTongZhiPianHao(): Promise<void> {
  if (typeof 通知仓库.jiaZaiPianHao === 'function') await 通知仓库.jiaZaiPianHao()
}
async function sheZhiTongZhi(
  leiXing: TongZhiDuiXiangLeiXing,
  duiXiangId: string,
  zhuangTai: TongZhiPianHaoZhuangTai,
): Promise<void> {
  if (tongZhiBaoCunZhong.value) return
  tongZhiBaoCunZhong.value = true
  tongZhiTiShi.value = ''
  try {
    if (typeof 通知仓库.sheZhiPianHao === 'function') {
      await 通知仓库.sheZhiPianHao(leiXing, duiXiangId, zhuangTai)
      tongZhiTiShi.value = huoQuFanYi('tongZhi', 'sheZhiBaoCunChengGong')
      tongZhiShiBai.value = false
    }
  } catch {
    tongZhiTiShi.value = huoQuFanYi('tongZhi', 'sheZhiBaoCunShiBai')
    tongZhiShiBai.value = true
  } finally {
    tongZhiBaoCunZhong.value = false
  }
}

watch(当前标签, (zhi) => {
  if (zhi === '隐私') {
    void jiaZaiSheJiaoYinSi()
    void jiaZaiTongZhiPianHao()
  }
})

const dangQianTouXiang = computed(() => 设置仓库.touXiang || 用户仓库.dangQianYongHu?.tou_xiang || null)

function huiTuiGuoQiTouXiang(): void {
  if (设置仓库.touXiang) 设置仓库.touXiang = null
}
const touXiangShouZi = computed(() => {
  const ming = 用户仓库.dangQianYongHu?.ni_cheng || 用户仓库.dangQianYongHu?.yong_hu_ming || '我'
  return ming.trim().slice(0, 1)
})
const touXiangInputRef = ref<HTMLInputElement | null>(null)
const touXiangShangChuanZhong = computed(() => 设置仓库.touXiangShangChuanZhong)
const touXiangShiBai = computed(() => 设置仓库.touXiangShangChuanShiBai)
const touXiangTiShi = ref('')
const caiJianTuYuan = ref('')
const caiJianYuanMIME = ref('image/png')
const caiJianXianShi = ref(false)

function daKaiTouXiangXuanZe() {
  touXiangTiShi.value = ''
  qingFenQuanCuoWu('touXiang')
  touXiangInputRef.value?.click()
}

function chuLiTouXiangXuanZe() {
  const wenJian = touXiangInputRef.value?.files?.[0]
  if (touXiangInputRef.value) touXiangInputRef.value.value = ''
  if (!wenJian) return
  if (!wenJian.type.startsWith('image/')) {
    jieShouBenDiQingQiuCuoWu('touXiang', huoQuFanYi('sheZhi', 'touXiangLeiXingBuZhichi'))
    return
  }
  if (caiJianTuYuan.value) URL.revokeObjectURL(caiJianTuYuan.value)
  caiJianTuYuan.value = URL.createObjectURL(wenJian)
  caiJianYuanMIME.value = wenJian.type || 'image/png'
  caiJianXianShi.value = true
}

function guanBiCaiJian() {
  caiJianXianShi.value = false
  if (caiJianTuYuan.value) URL.revokeObjectURL(caiJianTuYuan.value)
  caiJianTuYuan.value = ''
  caiJianYuanMIME.value = 'image/png'
}

async function queRenCaiJian(wenJian: Blob) {
  caiJianXianShi.value = false
  touXiangTiShi.value = ''
  qingFenQuanCuoWu('touXiang')
  const chengGong = await 设置仓库.shangChuanTouXiangQingQiu(wenJian)
  if (chengGong) {
    const diZhi = 设置仓库.touXiang
    if (diZhi) 用户仓库.tongBuZiLiao({ tou_xiang: diZhi })
    touXiangTiShi.value = huoQuFanYi('sheZhi', 'baoCunChengGong')
    return
  }
  if (设置仓库.touXiangShangChuanShiBai) {
    jieShouBenDiQingQiuCuoWu('touXiang', huoQuFanYi('sheZhi', 'touXiangShangChuanShiBai'))
  }
}

const qianMingCaoGao = ref('')
const { huiFuCaoGao: huiFuQianMingCaoGao, qingChuCaoGao: qingChuQianMingCaoGao } = useCaoGao(CaoGaoJian.qianMing, qianMingCaoGao)
const qianMingCaoGaoYiHuiFu = ref(false)
const qianMingKeJianXing = ref<KeJianXing>('gong_kai')
const qianMingBaiMingDan = ref<string[]>([])
function qieHuanBaiMingDan(haoYouId: string, xuanZhong: boolean): void {
  if (xuanZhong) {
    if (!qianMingBaiMingDan.value.includes(haoYouId)) {
      qianMingBaiMingDan.value = [...qianMingBaiMingDan.value, haoYouId]
    }
    return
  }
  qianMingBaiMingDan.value = qianMingBaiMingDan.value.filter((id) => id !== haoYouId)
}
const qianMingBaoCunZhong = ref(false)
const qianMingTiShi = ref('')
const qianMingShiBai = ref(false)
const haoYouKeXuan = ref<HaoYouXiang[]>([])

const qianMingZiShu = computed(() => qianMingCaoGao.value.length)

const keJianXingXuanXiang = computed(() =>
  (KeJianXingLieBiao as readonly KeJianXing[]).map((zhi) => ({
    zhi,
    wenZi: keJianXingWenZi(zhi),
  })),
)

function keJianXingWenZi(zhi: KeJianXing): string {
  switch (zhi) {
    case 'gong_kai':
      return huoQuFanYi('sheZhi', 'keJianXingGongKai')
    case 'jin_hao_you':
      return huoQuFanYi('sheZhi', 'keJianXingJinHaoYou')
    case 'jin_bu_fen_ren':
      return huoQuFanYi('sheZhi', 'keJianXingJinBuFenRen')
    case 'bu_ke_jian':
      return huoQuFanYi('sheZhi', 'keJianXingBuKeJian')
    default:
      return huoQuFanYi('sheZhi', 'keJianXingJinZiJi')
  }
}

const fenQuanCuoWu = ref<Record<string, QianTaiCuoWu | null>>({})
const fenQuanChongShi: Record<string, (() => unknown) | undefined> = {}

function jieShouFenQuanCuoWu(fenQuan: string, cuoWu: unknown, chongShi?: () => unknown): void {
  const zhengChangHua = 归一前台错误(cuoWu)
  if (!zhengChangHua.xianShi) return
  fenQuanCuoWu.value = { ...fenQuanCuoWu.value, [fenQuan]: zhengChangHua }
  fenQuanChongShi[fenQuan] = chongShi
}

function jieShouBenDiQingQiuCuoWu(fenQuan: string, yingXiang: string): void {
  jieShouFenQuanCuoWu(fenQuan, chuangJianQianTaiCuoWu({
    code: QianTaiDaiMa.REQUEST_PARAMETER_INVALID,
    retryable: false,
    yingXiang,
    xiaYiBu: huoQuFanYi('tongYong', 'qingQiuWenTiXiaYiBu'),
  }))
}

function chongShiFenQuan(fenQuan: string): void {
  const daiZhi = fenQuanChongShi[fenQuan]
  if (!daiZhi) return
  fenQuanCuoWu.value = { ...fenQuanCuoWu.value, [fenQuan]: null }
  void daiZhi()
}

function qingFenQuanCuoWu(fenQuan: string): void {
  fenQuanCuoWu.value = { ...fenQuanCuoWu.value, [fenQuan]: null }
  delete fenQuanChongShi[fenQuan]
}

const BangFenQuan = ['uid', 'fengJin', 'gongKai', 'zhuXiao', 'beiJing', 'touXiang', 'qianMing', 'yongHuMing', 'miMa', 'shenSu', 'sheJiao'] as const

function tongYiShiBai(cuoWu: QianTaiCuoWu | null | undefined, lingYi: QianTaiCuoWu | null | undefined): boolean {
  if (!cuoWu || !lingYi) return false
  return cuoWu.lianAiMa === lingYi.lianAiMa && cuoWu.code === lingYi.code
}

const dingCengCuoWu = computed<QianTaiCuoWu | null>(() => {
  const quanJu = 设置仓库.caoZuoCuoWu
  for (const fenQuan of BangFenQuan) {
    const cuoWu = fenQuanCuoWu.value[fenQuan]
    if (!cuoWu) continue
    if (quanJu && tongYiShiBai(quanJu, cuoWu)) continue
    return cuoWu
  }
  return quanJu
})

function chongShiDingCeng(): void {
  const quanJu = 设置仓库.caoZuoCuoWu
  const xianZai = BangFenQuan.find((fenQuan) => fenQuanCuoWu.value[fenQuan])
  if (!xianZai) {
    void 设置仓库.chongShi()
    return
  }
  const benDi = fenQuanCuoWu.value[xianZai]
  if (quanJu && benDi && tongYiShiBai(quanJu, benDi)) {
    void 设置仓库.chongShi()
    chongShiFenQuan(xianZai)
    return
  }
  chongShiFenQuan(xianZai)
}

let haoYouKeXuanJinXingZhong: Promise<void> | null = null

function jiaZaiHaoYouKeXuan(): Promise<void> {
  if (haoYouKeXuanJinXingZhong) return haoYouKeXuanJinXingZhong
  haoYouKeXuanJinXingZhong = huoQuHaoYouLieBiao()
    .then((lieBiao) => {
      haoYouKeXuan.value = lieBiao
    })
    .catch(() => {
      haoYouKeXuan.value = []
    })
    .finally(() => {
      haoYouKeXuanJinXingZhong = null
    })
  return haoYouKeXuanJinXingZhong
}

async function baoCunQianMing() {
  qianMingBaoCunZhong.value = true
  qianMingShiBai.value = false
  qianMingTiShi.value = ''
  qingFenQuanCuoWu('qianMing')
  try {
    await baoCunQianMingApi({
      qianMing: qianMingCaoGao.value.trim(),
      keJianXing: qianMingKeJianXing.value,
      bai_ming_dan: qianMingKeJianXing.value === 'jin_bu_fen_ren' ? qianMingBaiMingDan.value : [],
    })
    设置仓库.qianMing = qianMingCaoGao.value.trim() || null
    设置仓库.qianMingKeJianXing = qianMingKeJianXing.value
    设置仓库.qianMingBaiMingDan = [...qianMingBaiMingDan.value]
    用户仓库.tongBuZiLiao({ qian_ming: qianMingCaoGao.value.trim() || null })
    qingChuQianMingCaoGao()
    qianMingTiShi.value = huoQuFanYi('sheZhi', 'baoCunChengGong')
  } catch (cuoWu: unknown) {
    qianMingShiBai.value = true
    jieShouFenQuanCuoWu('qianMing', cuoWu, baoCunQianMing)
  } finally {
    qianMingBaoCunZhong.value = false
  }
}

const dangQianMingCheng = computed(
  () => 用户仓库.dangQianYongHu?.ni_cheng || 用户仓库.dangQianYongHu?.yong_hu_ming || '',
)

const yongHuMingCaoGao = ref('')
const yongHuMingBaoCunZhong = ref(false)
const yongHuMingTiShi = ref('')
const yongHuMingShiBai = ref(false)

const jiuMiMa = ref('')
const xinMiMa = ref('')
const queRenXinMiMa = ref('')
const miMaYanZhengMa = ref('')
const miMaBaoCunZhong = ref(false)
const miMaTiShi = ref('')
const miMaShiBai = ref(false)
const miMaFaSongZhong = ref(false)
const miMaDaoJiShi = ref(0)
const renJiXianShi = ref(false)
const renJiZuJian = ref<人机测试实例 | null>(null)
let miMaDaoJiShiQi: ReturnType<typeof setInterval> | null = null

const moRenXingBieXuanZhong = ref<XingBie | null>(null)
const moRenDuiXiangXuanZhong = ref<XingBie | null>(null)
const xingBieFuWuQiKuaiZhao = { moRenXingBie: null as XingBie | null, moRenDuiXiang: null as XingBie | null }
let xingBieJingMoBaoCunZhong = false

function 切换性别选择(当前值: XingBie | null, 目标值: XingBie): XingBie | null {
  return 当前值 === 目标值 ? null : 目标值
}

function 点选默认性别(值: XingBie): void {
  moRenXingBieXuanZhong.value = 切换性别选择(moRenXingBieXuanZhong.value, 值)
}

function 点选默认对象性别(值: XingBie): void {
  moRenDuiXiangXuanZhong.value = 切换性别选择(moRenDuiXiangXuanZhong.value, 值)
}

function 回填默认性别卡(): void {
  const 账号 = 用户仓库.dangQianYongHu
  if (!账号) return
  const 服务端自身性别 = 用户形态(账号.mo_ren_xing_bie)
  const 服务端对象性别 = 用户形态(账号.mu_biao_xing_bie)
  if (moRenXingBieXuanZhong.value === xingBieFuWuQiKuaiZhao.moRenXingBie) {
    moRenXingBieXuanZhong.value = 服务端自身性别
  }
  if (moRenDuiXiangXuanZhong.value === xingBieFuWuQiKuaiZhao.moRenDuiXiang) {
    moRenDuiXiangXuanZhong.value = 服务端对象性别
  }
  xingBieFuWuQiKuaiZhao.moRenXingBie = 服务端自身性别
  xingBieFuWuQiKuaiZhao.moRenDuiXiang = 服务端对象性别
}

function xingBieYouWeiBaoCun(): { xingBie: boolean; duiXiang: boolean } {
  return {
    xingBie: moRenXingBieXuanZhong.value !== xingBieFuWuQiKuaiZhao.moRenXingBie,
    duiXiang: moRenDuiXiangXuanZhong.value !== xingBieFuWuQiKuaiZhao.moRenDuiXiang,
  }
}

async function jingMoBaoCunXingBie(): Promise<void> {
  if (xingBieJingMoBaoCunZhong) return
  if (!用户仓库.dangQianYongHu) return
  const daiBaoCun = xingBieYouWeiBaoCun()
  const gengXingBie = daiBaoCun.xingBie
  const gengDuiXiang = daiBaoCun.duiXiang
  if (!gengXingBie && !gengDuiXiang) return
  xingBieJingMoBaoCunZhong = true
  try {
    if (gengXingBie) {
      const xinXi = await gengGaiMoRenXingBie(moRenXingBieXuanZhong.value)
      用户仓库.tongBuZiLiao({ mo_ren_xing_bie: xinXi.mo_ren_xing_bie })
      xingBieFuWuQiKuaiZhao.moRenXingBie = 用户形态(xinXi.mo_ren_xing_bie)
    }
    if (gengDuiXiang) {
      const xinXi = await gengGaiMoRenDuiXiangXingBie(moRenDuiXiangXuanZhong.value)
      用户仓库.tongBuZiLiao({ mu_biao_xing_bie: xinXi.mu_biao_xing_bie })
      xingBieFuWuQiKuaiZhao.moRenDuiXiang = 用户形态(xinXi.mu_biao_xing_bie)
    }
  } catch (cuoWu: unknown) {
    前端日志.error('账号与安全', '离页保存性别设置失败', cuoWu)
  } finally {
    xingBieJingMoBaoCunZhong = false
  }
}

const keYiBaoCunMiMa = computed(
  () =>
    jiuMiMa.value.length > 0 &&
    xinMiMa.value.length > 0 &&
    queRenXinMiMa.value.length > 0 &&
    /^\d{6}$/.test(miMaYanZhengMa.value),
)

const keYiFaSongMiMaMa = computed(
  () => /^1[3-9]\d{9}$/.test(用户仓库.dangQianYongHu?.shou_ji_hao || '') && miMaDaoJiShi.value === 0,
)

const miMaFaSongWenBen = computed(() => {
  if (miMaFaSongZhong.value) return huoQuFanYi('renZheng', 'faSongZhong')
  if (miMaDaoJiShi.value > 0) return `${miMaDaoJiShi.value}s`
  return huoQuFanYi('renZheng', 'huoQuYanZhengMa')
})

async function baoCunYongHuMing() {
  if (!yongHuMingCaoGao.value.trim()) return
  yongHuMingBaoCunZhong.value = true
  yongHuMingShiBai.value = false
  yongHuMingTiShi.value = ''
  qingFenQuanCuoWu('yongHuMing')
  try {
    await gengGaiYongHuMing(yongHuMingCaoGao.value.trim())
    await 用户仓库.jiaZaiYongHu()
    yongHuMingTiShi.value = huoQuFanYi('sheZhi', 'baoCunChengGong')
  } catch (cuoWu: unknown) {
    yongHuMingShiBai.value = true
    jieShouFenQuanCuoWu('yongHuMing', cuoWu, baoCunYongHuMing)
  } finally {
    yongHuMingBaoCunZhong.value = false
  }
}

function zhiXingFaSongMiMaMa() {
  if (!keYiFaSongMiMaMa.value || miMaFaSongZhong.value || renJiXianShi.value) return
  renJiXianShi.value = true
}

async function tiJiaoRenJi(yanZheng: 人机验证答案) {
  if (miMaFaSongZhong.value) return
  miMaFaSongZhong.value = true
  miMaShiBai.value = false
  miMaTiShi.value = ''
  qingFenQuanCuoWu('miMa')
  try {
    await faSongMa(用户仓库.dangQianYongHu!.shou_ji_hao, YanZhengMaYongTu.chongZhiMiMa, undefined, yanZheng)
    renJiXianShi.value = false
    miMaDaoJiShi.value = 60
    if (miMaDaoJiShiQi) clearInterval(miMaDaoJiShiQi)
    miMaDaoJiShiQi = setInterval(() => {
      miMaDaoJiShi.value--
      if (miMaDaoJiShi.value <= 0) {
        miMaDaoJiShi.value = 0
        if (miMaDaoJiShiQi) {
          clearInterval(miMaDaoJiShiQi)
          miMaDaoJiShiQi = null
        }
      }
    }, 1000)
  } catch (cuoWu: unknown) {
    if (shiRenJiYanZhengShiBai(cuoWu)) {
      renJiZuJian.value?.biaoShiYanZhengShiBai()
      return
    }
    renJiXianShi.value = false
    miMaShiBai.value = true
    jieShouFenQuanCuoWu('miMa', cuoWu, zhiXingFaSongMiMaMa)
  } finally {
    miMaFaSongZhong.value = false
  }
}

async function baoCunMiMa() {
  if (!keYiBaoCunMiMa.value) return
  if (xinMiMa.value !== queRenXinMiMa.value) {
    miMaShiBai.value = true
    miMaTiShi.value = ''
    jieShouBenDiQingQiuCuoWu('miMa', huoQuFanYi('renZheng', 'miMaBuYiZhi'))
    return
  }
  const xinMiMaJieGuo = yanZhengMiMa(xinMiMa.value)
  if (!xinMiMaJieGuo.heFa) {
    miMaShiBai.value = true
    miMaTiShi.value = ''
    jieShouBenDiQingQiuCuoWu('miMa', xinMiMaJieGuo.xiaoXi ?? '')
    return
  }
  miMaBaoCunZhong.value = true
  miMaShiBai.value = false
  miMaTiShi.value = ''
  qingFenQuanCuoWu('miMa')
  try {
    await gengGaiMiMa(jiuMiMa.value, xinMiMa.value, queRenXinMiMa.value, miMaYanZhengMa.value)
    jiuMiMa.value = ''
    xinMiMa.value = ''
    queRenXinMiMa.value = ''
    miMaYanZhengMa.value = ''
    miMaTiShi.value = huoQuFanYi('sheZhi', 'baoCunChengGong')
  } catch (cuoWu: unknown) {
    miMaShiBai.value = true
    jieShouFenQuanCuoWu('miMa', cuoWu, baoCunMiMa)
  } finally {
    miMaBaoCunZhong.value = false
  }
}

const 完成总数 = 6
const 头像完成 = computed(() => !!dangQianTouXiang.value)
const 签名完成 = computed(() => !!(设置仓库.qianMing?.trim() || qianMingCaoGao.value.trim()))
const 用户名完成 = computed(() => !!dangQianMingCheng.value.trim())
const 密码完成 = computed(() => !!用户仓库.dangQianYongHu)
const 性别完成 = computed(() => !!(moRenXingBieXuanZhong.value || 用户仓库.dangQianYongHu?.mo_ren_xing_bie))
const 背景完成 = computed(() => !!设置仓库.liaoTianBeiJing)
const 完成数 = computed(
  () =>
    (头像完成.value ? 1 : 0) +
    (签名完成.value ? 1 : 0) +
    (用户名完成.value ? 1 : 0) +
    (密码完成.value ? 1 : 0) +
    (性别完成.value ? 1 : 0) +
    (背景完成.value ? 1 : 0),
)
const 完成百分比 = computed(() => Math.round((完成数.value / 完成总数) * 100))
const 好友数 = computed(() => haoYouKeXuan.value.length)
const 搜索中 = computed(() => 搜索关键词.value.trim().length > 0)

function 命中搜索(文本: string): boolean {
  if (!搜索中.value) return true
  return 文本.toLowerCase().includes(搜索关键词.value.trim().toLowerCase())
}

const touXiangSouSuoWenBen = computed(
  () => `${huoQuFanYi('sheZhi', 'touXiangBiaoTi')} ${huoQuFanYi('sheZhi', 'gengHuanTouXiang')}`,
)
const qianMingSouSuoWenBen = computed(
  () =>
    `${huoQuFanYi('sheZhi', 'qianMingBiaoTi')} ${huoQuFanYi('sheZhi', 'keJianXingBiaoTi')} ${huoQuFanYi('sheZhi', 'baoCunQianMing')}`,
)
const yongHuMingSouSuoWenBen = computed(
  () =>
    `${huoQuFanYi('caidan', 'xiuGaiYongHuMing')} ${huoQuFanYi('sheZhi', 'yongHuMingMiaoShu')}`,
)
const moRenXingBieSouSuoWenBen = computed(
  () =>
    `${huoQuFanYi('caidan', 'sheZhiMoRenXingBie')} ${huoQuFanYi('caidan', 'moRenXingBieMiaoShu')} ${huoQuFanYi('ziLiaoSheZhi', 'xingBieNan')} ${huoQuFanYi('ziLiaoSheZhi', 'xingBieNv')}`,
)
const moRenDuiXiangSouSuoWenBen = computed(
  () =>
    `${huoQuFanYi('caidan', 'sheZhiMoRenDuiXiangXingBie')} ${huoQuFanYi('caidan', 'moRenDuiXiangMiaoShu')} ${huoQuFanYi('ziLiaoSheZhi', 'xingBieNan')} ${huoQuFanYi('ziLiaoSheZhi', 'xingBieNv')}`,
)
const miMaSouSuoWenBen = computed(
  () => `${huoQuFanYi('caidan', 'xiuGaiMiMa')} ${huoQuFanYi('sheZhi', 'miMaMiaoShu')}`,
)
const fengJinSouSuoWenBen = computed(
  () => `${huoQuFanYi('sheZhi', 'fengJinBiaoTi')} ${huoQuFanYi('sheZhi', 'shenSuBiaoTi')}`,
)
const uidSouSuoWenBen = computed(
  () => `${huoQuFanYi('sheZhi', 'uidBiaoTi')} ${huoQuFanYi('sheZhi', 'fuZhiUID')} ${设置仓库.yongHuBianHao || ''}`,
)
const bangDingSouSuoWenBen = computed(
  () =>
    `${huoQuFanYi('sheZhi', 'bangDingBiaoTi')} ${huoQuFanYi('sheZhi', 'shouJiHaoYiBangDing')} ${huoQuFanYi('sheZhi', 'youXiangBangDing')} ${huoQuFanYi('sheZhi', 'douYinBangDing')}`,
)
const yinSiSouSuoWenBen = computed(
  () =>
    `${huoQuFanYi('sheZhi', 'yinSiBiaoTi')} ${huoQuFanYi('sheZhi', 'gongKaiZhangHao')} ${huoQuFanYi('sheZhi', 'gongKaiShouJiHao')} ${huoQuFanYi('sheZhi', 'gongKaiYouXiang')} ${huoQuFanYi('sheZhi', 'keBeiSouSuo')} ${huoQuFanYi('sheZhi', 'jiaHaoYouFangShi')} ${huoQuFanYi('sheZhi', 'fangShiWuXuYanZheng')} ${huoQuFanYi('sheZhi', 'fangShiYanZhengXiaoXi')} ${huoQuFanYi('sheZhi', 'fangShiWenTiYanZheng')} ${huoQuFanYi('sheZhi', 'yanZhengWenTi')} ${huoQuFanYi('sheZhi', 'yanZhengDaAn')} ${huoQuFanYi('sheZhi', 'gongKaiBianHao')}`,
)
const beiJingSouSuoWenBen = computed(() => {
  const yuSheMing = 设置仓库
    .beiJingXiangMuLieBiao('qian')
    .filter((xiang) => xiang.leiXing === 'yuShe')
    .map((xiang) => xiang.mingCheng)
    .join(' ')
  return `${huoQuFanYi('sheZhi', 'liaoTianBeiJing')} ${huoQuFanYi('sheZhi', 'liaoTianYuLan')} ${huoQuFanYi('sheZhi', 'dangQianBeiJing')} ${huoQuFanYi('sheZhi', 'ziDingYiShangChuan')} ${huoQuFanYi('sheZhi', 'shanChuZiDingYiBeiJing')} ${设置仓库.dangQianBeiJingBiaoShu} ${yuSheMing} ${设置仓库.waiGuan.beiJing.map((xiang) => xiang.mingCheng).join(' ')}`
})
const qiPaoSouSuoWenBen = computed(
  () =>
    `${QiPaoWenAn.biaoTi} ${QiPaoWenAn.ziJiBiaoTi} ${QiPaoWenAn.aiBiaoTi} ${Object.values(QiPaoMingChengWenAn).join(' ')} ${huoQuFanYi('sheZhi', 'qiPaoMingCheng')} ${huoQuFanYi('sheZhi', 'shangChuanZiDingYiQiPao')} ${huoQuFanYi('sheZhi', 'shanChuZiDingYiQiPao')} ${设置仓库.waiGuan.qiPao.map((xiang) => xiang.mingCheng).join(' ')}`,
)
const tuPianSouSuoWenBen = computed(
  () => `${huoQuFanYi('duoMeiTi', 'sheZhiTuPianShouQuan')} ${huoQuFanYi('duoMeiTi', 'zhangHaoAnQuanMiaoShu')}`,
)
const tongZhiSouSuoWenBen = computed(
  () =>
    `${huoQuFanYi('tongZhi', 'tongZhiSheZhi')} ${huoQuFanYi('tongZhi', 'sheZhiShuoMing')} ${tongZhiMoRenShuoMing.ai} ${tongZhiMoRenShuoMing.haoYou} ${tongZhiMoRenShuoMing.qun} ${tongZhiPianHaoDuiXiang.value.ai.map((xiang) => xiang.ming_cheng).join(' ')} ${tongZhiPianHaoDuiXiang.value.hao_you.map((xiang) => xiang.ming_cheng).join(' ')} ${tongZhiPianHaoDuiXiang.value.qun.map((xiang) => xiang.ming_cheng).join(' ')}`,
)
const zhuXiaoSouSuoWenBen = computed(
  () => `${huoQuFanYi('renZheng', 'zhuXiaoBiaoTi')} ${huoQuFanYi('renZheng', 'zhuXiaoMiaoShu')}`,
)

const 形象可见 = computed(() => (!搜索中.value ? 当前标签.value === '形象' : 形象有命中.value))
const 账号可见 = computed(() => (!搜索中.value ? 当前标签.value === '账号' : 账号有命中.value))
const 隐私可见 = computed(() => (!搜索中.value ? 当前标签.value === '隐私' : 隐私有命中.value))
const 外观可见 = computed(() => (!搜索中.value ? 当前标签.value === '外观' : 外观有命中.value))

const 形象有命中 = computed(
  () =>
    命中搜索(touXiangSouSuoWenBen.value) ||
    命中搜索(qianMingSouSuoWenBen.value) ||
    命中搜索(yongHuMingSouSuoWenBen.value) ||
    命中搜索(moRenXingBieSouSuoWenBen.value) ||
    命中搜索(moRenDuiXiangSouSuoWenBen.value),
)
const 账号有命中 = computed(
  () =>
    命中搜索(miMaSouSuoWenBen.value) ||
    命中搜索(fengJinSouSuoWenBen.value) ||
    命中搜索(uidSouSuoWenBen.value) ||
    命中搜索(bangDingSouSuoWenBen.value) ||
    命中搜索(zhuXiaoSouSuoWenBen.value),
)
const 隐私有命中 = computed(
  () =>
    命中搜索(yinSiSouSuoWenBen.value) ||
    命中搜索(tongZhiSouSuoWenBen.value) ||
    命中搜索(tuPianSouSuoWenBen.value),
)
const 外观有命中 = computed(() => 命中搜索(beiJingSouSuoWenBen.value) || 命中搜索(qiPaoSouSuoWenBen.value))
const 无匹配 = computed(
  () => 搜索中.value && !形象有命中.value && !账号有命中.value && !隐私有命中.value && !外观有命中.value,
)

let 好友可选已由预取交接 = false

async function yingYongYuZaiFengJinYuHaoYouKeXuan(): Promise<void> {
  const yuQu = quYuQuJiaoJie<{
    fengJin: Promise<FengJinZhuangTai>
    haoYouKeXuan: Promise<HaoYouXiang[]>
  }>(LuYouMing)
  if (!yuQu) {
    await jiaZaiFengJinZhuangTai().then(
      () => undefined,
      () => undefined,
    )
    return
  }
  好友可选已由预取交接 = true
  const fengJinRenWu = yuQu.fengJin
    .then((zhi) => {
      fengJinZhuangTai.value = zhi
      qingFenQuanCuoWu('fengJin')
    })
    .catch((cuoWu: unknown) => {
      fengJinZhuangTai.value = null
      jieShouFenQuanCuoWu('fengJin', cuoWu, jiaZaiFengJinZhuangTai)
    })
  const haoYouRenWu = yuQu.haoYouKeXuan
    .then((lieBiao) => {
      haoYouKeXuan.value = lieBiao
    })
    .catch(() => {
      haoYouKeXuan.value = []
    })
  await Promise.all([fengJinRenWu, haoYouRenWu])
}

onMounted(async () => {
  shenSuCaoGaoYiHuiFu.value = huiFuShenSuCaoGao()
  const 设置任务 = 设置仓库.jiaZai().then(() => {
    if (!qianMingCaoGao.value) qianMingCaoGao.value = 设置仓库.qianMing || ''
    qianMingCaoGaoYiHuiFu.value = huiFuQianMingCaoGao()
    if (shiHeFaKeJianXing(设置仓库.qianMingKeJianXing)) {
      qianMingKeJianXing.value = 设置仓库.qianMingKeJianXing
    }
    qianMingBaiMingDan.value = [...设置仓库.qianMingBaiMingDan]
  })
  yongHuMingCaoGao.value = 用户仓库.dangQianYongHu?.yong_hu_ming || ''
  回填默认性别卡()
  const 权限任务 = yingYongYuZaiFengJinYuHaoYouKeXuan()
  try {
    await 设置任务
    if (设置仓库.qianMingKeJianXing === 'jin_bu_fen_ren' && !好友可选已由预取交接) {
      await jiaZaiHaoYouKeXuan()
    }
    await 权限任务
  } finally {
    await 首屏就绪()
  }
})

watch(
  () => 用户仓库.dangQianYongHu,
  () => {
    回填默认性别卡()
  },
)

onBeforeUnmount(() => {
  if (miMaDaoJiShiQi) {
    clearInterval(miMaDaoJiShiQi)
    miMaDaoJiShiQi = null
  }
  void jingMoBaoCunXingBie()
})

onBeforeRouteLeave(() => {
  void jingMoBaoCunXingBie()
})

const fengJinZhuangTai = ref<FengJinZhuangTai | null>(null)
const shenSuLiYou = ref('')
const { huiFuCaoGao: huiFuShenSuCaoGao, qingChuCaoGao: qingChuShenSuCaoGao } = useCaoGao(CaoGaoJian.shenSu, shenSuLiYou)
const shenSuCaoGaoYiHuiFu = ref(false)
const shenSuTiJiaoZhong = ref(false)
const shenSuTiShi = ref('')
const shenSuShiBai = ref(false)

async function jiaZaiFengJinZhuangTai() {
  try {
    fengJinZhuangTai.value = await huoQuFengJinZhuangTai()
    qingFenQuanCuoWu('fengJin')
  } catch (cuoWu: unknown) {
    fengJinZhuangTai.value = null
    jieShouFenQuanCuoWu('fengJin', cuoWu, jiaZaiFengJinZhuangTai)
  }
}

const fengJinXianShi = computed(() => {
  const zhuangTai = fengJinZhuangTai.value
  if (!zhuangTai) return false
  return zhuangTai.bei_feng_jin || zhuangTai.wei_gui_ci_shu > 0
})

const fengJinWenAn = computed(() => {
  const zhuangTai = fengJinZhuangTai.value
  if (!zhuangTai || !zhuangTai.bei_feng_jin) {
    return huoQuFanYi('sheZhi', 'fengJinZhengChang')
  }
  if (zhuangTai.ji_bie === 'feng_jin_1_fen') return huoQuFanYi('sheZhi', 'fengJinYiFen')
  if (zhuangTai.ji_bie === 'feng_jin_1_tian') return huoQuFanYi('sheZhi', 'fengJinYiTian')
  return huoQuFanYi('sheZhi', 'fengJinYongJiu')
})

const geShiHuaJieFengShiJian = computed(() => {
  const shiJian = fengJinZhuangTai.value?.jie_feng_shi_jian
  if (!shiJian) return ''
  const riQi = new Date(shiJian)
  return Number.isNaN(riQi.getTime()) ? '' : riQi.toLocaleString()
})

const shenSuWenAn = computed(() => {
  const zhuangTai = fengJinZhuangTai.value?.shen_su_zhuang_tai
  if (zhuangTai === 'shen_su_zhong') return huoQuFanYi('sheZhi', 'shenSuZhong')
  if (zhuangTai === 'yi_jie_chu') return huoQuFanYi('sheZhi', 'shenSuYiJieChu')
  if (zhuangTai === 'bo_hui') return huoQuFanYi('sheZhi', 'shenSuBoHui')
  return huoQuFanYi('sheZhi', 'shenSuBiaoTi')
})

const keTiJiaoShenSu = computed(() => {
  const zhuangTai = fengJinZhuangTai.value?.shen_su_zhuang_tai
  return zhuangTai !== 'shen_su_zhong' && zhuangTai !== 'yi_jie_chu'
})

async function tiJiaoShenSu() {
  if (!shenSuLiYou.value.trim()) {
    shenSuShiBai.value = true
    shenSuTiShi.value = ''
    jieShouBenDiQingQiuCuoWu('shenSu', huoQuFanYi('sheZhi', 'shenSuLiYouWeiXie'))
    return
  }
  shenSuTiJiaoZhong.value = true
  shenSuShiBai.value = false
  shenSuTiShi.value = ''
  qingFenQuanCuoWu('shenSu')
  try {
    await tiJiaoShenSuApi(shenSuLiYou.value.trim())
    shenSuLiYou.value = ''
    qingChuShenSuCaoGao()
    await jiaZaiFengJinZhuangTai()
  } catch (cuoWu: unknown) {
    shenSuShiBai.value = true
    jieShouFenQuanCuoWu('shenSu', cuoWu, tiJiaoShenSu)
  } finally {
    shenSuTiJiaoZhong.value = false
  }
}

watch(qianMingKeJianXing, (xinZhi) => {
  if (xinZhi === 'jin_bu_fen_ren' && !haoYouKeXuan.value.length) void jiaZaiHaoYouKeXuan()
})

const zhuangTai = computed(() => 用户仓库.zhuangTai)

const tuPianShouQuan = computed({
  get: () => 用户仓库.tuPianShouQuan,
  set: (val) => {
    用户仓库.sheZhiTuPianShouQuan(val)
  },
})

async function zhiXingZhuXiao() {
  xianShiQueRen.value = false
  qingFenQuanCuoWu('zhuXiao')
  try {
    await 用户仓库.zhiXingZhuXiao()
    router.push('/login')
  } catch (cuoWu: unknown) {
    jieShouFenQuanCuoWu('zhuXiao', cuoWu, () => {
      xianShiQueRen.value = true
    })
  }
}
</script>

<style scoped>
.zhang-hao-an-quan {
  --miZhi: #f6f1e7;
  --kaPian: #fffdf7;
  --bianKuang: #e7dcc8;
  --taoTu: #d97757;
  --taoTuShen: #b85a3e;
  --yeLv: #5b8c5a;
  --yeLvShen: #3e6b3e;
  --moSe: #2e2a24;
  --huiSe: #6f695e;
  --danLv: #eaf2e8;
  --weiXian: #a83a2e;
  --yuanJiao: 20px;
  --biaoTiZi: 'Noto Serif SC', 'Songti SC', 'SimSun', Georgia, serif;
  --zhengWenZi: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  
  padding: 5vh var(--jiange-zhong) calc(var(--jiange-da) * 2 + var(--jiange-zhong));
  display: flex;
  flex-direction: column;
  gap: var(--jiange-zhong);
  min-width: 0;
  background-color: var(--miZhi);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.38 0 0 0 0 0.28 0 0 0 0.06 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
  color: var(--moSe);
  font-family: var(--zhengWenZi);
}


:root[data-theme='dark'] .zhang-hao-an-quan,
:root:not([data-theme]) .zhang-hao-an-quan {
  --miZhi: #1e1b16;
  --kaPian: #2a251e;
  --bianKuang: #4a4238;
  --taoTu: #e89572;
  --taoTuShen: #e89572;
  --yeLv: #7baf7a;
  --yeLvShen: #7baf7a;
  --moSe: #f3ede0;
  --huiSe: #a79e8e;
  --danLv: #2e3a2e;
  
  --weiXian: #ef8577;
}

.sou-suo-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-10);
  margin-top: calc(var(--jiange-zhong) + var(--jiange-4));
  flex-wrap: wrap;
}

.sou-suo-qing-kong {
  flex: none;
}

.sou-suo-kong-tai {
  background-color: var(--kaPian);
  border: 1.5px solid var(--bianKuang);
  border-radius: var(--yuanJiao);
  padding: calc(var(--jiange-zhong) + var(--jiange-4)) calc(var(--jiange-zhong) + var(--jiange-2));
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  align-items: center;
}

.ming-pian {
  margin-top: var(--jiange-4);
  background-color: var(--kaPian);
  border: 1.5px solid var(--bianKuang);
  border-radius: var(--yuanJiao);
  padding: var(--jiange-da) calc(var(--jiange-zhong) + var(--jiange-6));
  position: relative;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(46, 42, 36, 0.08);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.38 0 0 0 0 0.28 0 0 0 0.05 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
}

.ming-pian-nei {
  display: flex;
  gap: calc(var(--jiange-zhong) + var(--jiange-4));
  align-items: center;
  min-width: 0;
}

.blob-tou {
  width: 104px;
  height: 104px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--biaoTiZi);
  font-size: 42px;
  color: var(--kaPian);
  background-color: var(--taoTu);
  border-radius: 6px;
  overflow: hidden;
}

.ming-pian-wen {
  min-width: 0;
  flex: 1;
}

.xing-ming {
  font-family: var(--biaoTiZi);
  font-size: 28px;
  margin: var(--jiange-4) 0 0;
  color: var(--moSe);
}

.qian-ming-dan {
  font-size: 14px;
  color: var(--huiSe);
  margin: var(--jiange-6) 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.uid-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  margin-top: var(--jiange-xiao);
  font-size: 13px;
  color: var(--huiSe);
  flex-wrap: wrap;
}

.shu-zu {
  display: flex;
  gap: calc(var(--jiange-zhong) + var(--jiange-6));
  margin-top: calc(var(--jiange-xiao) + var(--jiange-6));
}

.shu-zu div b {
  font-family: var(--biaoTiZi);
  font-size: 20px;
  display: block;
  color: var(--moSe);
}

.shu-zu div span {
  font-size: 12px;
  color: var(--huiSe);
}

.wan-cheng {
  margin-top: calc(var(--jiange-xiao) + var(--jiange-6));
}

.wan-cheng-wen {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--huiSe);
  margin-bottom: var(--jiange-6);
}

.jin-du-cao {
  height: 10px;
  border-radius: 999px;
  background: var(--bianKuang);
  overflow: hidden;
  border: 1px solid var(--bianKuang);
}

.jin-du-tiao {
  height: 100%;
  background-color: var(--yeLv);
  border-radius: 999px;
}

.biao-qian-lan {
  position: sticky;
  top: 0;
  z-index: 50;
  background-color: var(--miZhi);
  border: 1.5px solid var(--bianKuang);
  border-radius: var(--yuanJiao);
  padding: var(--jiange-6);
  display: flex;
  gap: var(--jiange-4);
}

.biao-qian-lan button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-6);
  flex: 1;
  border: none;
  background: transparent;
  font-family: var(--biaoTiZi);
  font-size: 16px;
  color: var(--huiSe);
  padding: var(--jiange-12) var(--jiange-4);
  border-radius: 14px;
  cursor: pointer;
  min-width: 0;
  border-bottom: 3px solid transparent;
  white-space: nowrap;
}

.biao-qian-lan button.biao-qian-huo-yue {
  color: var(--taoTuShen);
  background-color: var(--kaPian);
  border-bottom-color: var(--taoTu);
}

.biao-qian-lan button:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.zhi-wu-ka-pian {
  scroll-margin-top: var(--biaoqian-lan-gao-du);
  background-color: var(--kaPian);
  border: 1.5px solid var(--bianKuang);
  border-radius: var(--yuanJiao);
  padding: calc(var(--jiange-zhong) + var(--jiange-4)) calc(var(--jiange-zhong) + var(--jiange-2));
  margin-bottom: calc(var(--jiange-xiao) + var(--jiange-6));
  box-shadow: 0 4px 14px rgba(46, 42, 36, 0.06);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.38 0 0 0 0 0.28 0 0 0 0.04 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  min-width: 0;
}

.zhi-wu-ka-pian.sou-zhong-gao-liang {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.wai-guan-da-kuang {
  gap: 0;
}

.wai-guan-fen-duan {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  min-width: 0;
}

.wai-guan-fen-duan + .wai-guan-fen-duan {
  margin-top: var(--jiange-da);
  padding-top: var(--jiange-da);
  border-top: 1px solid var(--bianKuang);
}

.wai-guan-fen-duan.sou-zhong-gao-liang {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
  border-radius: var(--yuanjiao-xiao);
}

.kapian-biao-ti {
  font-family: var(--biaoTiZi);
  font-size: 19px;
  color: var(--moSe);
  margin: 0;
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.kapian-biao-ti::before {
  content: '';
  width: 8px;
  height: 22px;
  border-radius: 4px;
  background-color: var(--taoTu);
  flex: none;
}

.kapian-miao-shu {
  font-size: 14px;
  color: var(--huiSe);
  line-height: 1.6;
  margin: 0;
}

.mima-biaodan {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  min-width: 0;
  margin: 0;
}

.yanzhengma-hang {
  display: flex;
  gap: var(--jiange-10);
}

.yanzhengma-hang .xiao-anniu {
  flex: none;
}

.xingbie-wangge {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--jiange-10);
  min-width: 0;
}

.xingbie-kapian {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-6);
  padding: calc(var(--jiange-xiao) + var(--jiange-6));
  border-radius: 16px;
  border: 2px solid var(--bianKuang);
  background-color: var(--kaPian);
  font-family: var(--biaoTiZi);
  font-size: 16px;
  cursor: pointer;
  color: var(--moSe);
  min-width: 0;
}

.xingbie-kapian.beiXuanZhong[data-xuan-xing-bie='nan'] {
  background-color: var(--xingbie-nan-tan-beijing);
  border-color: var(--xingbie-nan-shen-biankuang);
  color: var(--xingbie-nan-tan-wenben);
  font-weight: 600;
  box-shadow: inset 0 0 0 var(--kuang-huan-kuan) var(--xingbie-nan-xuan-huan);
}

.xingbie-kapian.beiXuanZhong[data-xuan-xing-bie='nv'] {
  background-color: var(--xingbie-nv-tan-beijing);
  border-color: var(--xingbie-nv-shen-biankuang);
  color: var(--xingbie-nv-tan-wenben);
  font-weight: 600;
  box-shadow: inset 0 0 0 var(--kuang-huan-kuan) var(--xingbie-nv-xuan-huan);
}

.shuang-lie {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
}


.yongHuMingDuZhan {
  grid-column: 1 / -1;
}

.yulan-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-zhong);
  flex-wrap: wrap;
}

.yulan-wei {
  width: 72px;
  height: 72px;
  border-radius: 6px;
  overflow: hidden;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  font-family: var(--biaoTiZi);
  color: var(--kaPian);
  background-color: var(--taoTu);
}

.ti-shi-wen {
  font-size: 13px;
  color: var(--yeLvShen);
  margin: 0;
  min-height: 18px;
}

.ti-shi-cuowu {
  color: var(--weiXian);
}

.yincang-wenjian-shuru {
  display: none;
}

.zi-fu-ji-shu {
  font-size: 12px;
  color: var(--huiSe);
  margin: 0;
  text-align: right;
}

.ke-jian-xing-hang {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-12);
  font-size: 14px;
  color: var(--moSe);
  flex-wrap: wrap;
}

.ke-jian-xing-hang :deep(.tongyong-xiala-biao--keJianXing) {
  flex: 1;
  min-width: 160px;
}

.bai-ming-dan-qu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  max-height: 180px;
  overflow-y: auto;
  border: 1.5px dashed var(--yeLv);
  border-radius: 14px;
  padding: var(--jiange-12);
}

.bai-ming-dan-xiang {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  font-size: 14px;
  color: var(--moSe);
  cursor: pointer;
}

.bai-ming-dan-xiang :deep(.gou-xuan-wen-an) {
  font-size: 14px;
  color: var(--moSe);
}

.xiao-anniu {
  padding: var(--jiange-12) calc(var(--jiange-zhong) + var(--jiange-6));
  font-size: 14px;
  align-self: flex-start;
}

.she-zhi-hang {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-12);
  padding: var(--jiange-12) var(--jiange-2);
  border-bottom: 1px solid var(--bianKuang);
  font-size: 14px;
  color: var(--moSe);
  min-width: 0;
}

.zhi-wu-ka-pian > .she-zhi-hang:last-child {
  border-bottom: none;
}

.she-zhi-hang__shuo-ming {
  flex: 1;
  min-width: 0;
}

.she-zhi-hang__kong-zhi {
  flex: none;
  display: flex;
  align-items: center;
}

label.she-zhi-hang {
  cursor: pointer;
}

.she-zhi-hang__kong-zhi button {
  min-height: var(--wai-guan-re-ku);
  align-self: center;
}

.she-jiao-yin-si {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.she-jiao-yin-si > .she-zhi-hang:last-child {
  border-bottom: none;
}

.she-zhi-hang--fang-shi {
  align-items: flex-start;
}

.she-jiao-biao-ti {
  display: block;
  color: var(--moSe);
}

.she-jiao-shuo-ming {
  display: block;
  margin-top: var(--jiange-2);
  font-size: 12px;
  color: var(--huiSe);
}

.she-jiao-fang-shi-zu {
  flex-wrap: wrap;
  gap: var(--jiange-6);
  justify-content: flex-end;
}

.fang-shi-an-niu {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-4);
  min-height: var(--wai-guan-re-ku);
  padding: var(--jiange-6) var(--jiange-12);
  border-radius: var(--yuanjiao-xiao);
  border: 1px solid var(--bianKuang);
  background: transparent;
  color: var(--huiSe);
  font-size: 13px;
  cursor: pointer;
}

.fang-shi-an-niu--xuan {
  border-color: var(--yeLv);
  background: var(--danLv);
  color: var(--yeLvShen);
  font-weight: 600;
}

.tongzhi-fenqu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  margin-top: var(--jiange-12);
}

.tongzhi-fenqu-biaoti {
  margin: 0;
  color: var(--moSe);
  font-size: 14px;
  font-weight: 700;
}

.tongzhi-duixiang {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-12);
  padding: var(--jiange-xiao) var(--jiange-12);
  border-radius: var(--yuanjiao-xiao);
  border: 1px solid var(--bianKuang);
  flex-wrap: wrap;
}

.tongzhi-duixiang-ming {
  min-width: 0;
  color: var(--moSe);
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tongzhi-zhuangtai-zu {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  flex-wrap: wrap;
}

.tongzhi-zhuangtai-an {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-4);
  min-height: var(--wai-guan-re-ku);
  padding: var(--jiange-4) var(--jiange-12);
  border-radius: var(--yuanjiao-xiao);
  border: 1px solid var(--bianKuang);
  background: transparent;
  color: var(--huiSe);
  font-size: 12px;
  cursor: pointer;
}

.tongzhi-zhuangtai-an--xuan {
  border-color: var(--yeLv);
  background: var(--danLv);
  color: var(--yeLvShen);
  font-weight: 600;
}

.she-jiao-wen-ti-qu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  padding: var(--jiange-12) var(--jiange-2);
  border-bottom: 1px solid var(--bianKuang);
}

.she-jiao-shu-ru-hang {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
}

.she-jiao-shu-ru-biao-ti {
  font-size: 13px;
  color: var(--moSe);
}

.she-jiao-shu-ru {
  width: 100%;
  box-sizing: border-box;
  min-height: var(--wai-guan-re-ku);
  padding: var(--jiange-xiao) var(--jiange-12);
  border: 1px solid var(--bianKuang);
  border-radius: var(--yuanjiao-xiao);
  background: var(--kaPian);
  color: var(--moSe);
  font-size: 14px;
  font-family: inherit;
}

.she-jiao-shu-ru:focus {
  outline: none;
  border-color: var(--yeLv);
}

.she-jiao-bianhao-zu {
  gap: var(--jiange-xiao);
  flex-wrap: wrap;
  justify-content: flex-end;
}

.she-jiao-bianhao {
  font-size: 13px;
  color: var(--moSe);
  word-break: break-all;
}

.uid-wenben {
  word-break: break-all;
}

.uid-fu-zhi {
  padding: var(--jiange-4) var(--jiange-12);
  font-size: 12px;
  border-radius: 999px;
}

.anniu-zhu-yao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-xiao);
  padding: calc(var(--jiange-xiao) + var(--jiange-6)) calc(var(--jiange-da) + var(--jiange-xiao));
  background-color: var(--weiXian);
  color: var(--kaPian);
  border: 1.5px solid var(--weiXian);
  border-radius: 14px;
  font-size: 15px;
  font-weight: var(--qipao-xuan-zhong-zi-zhong);
  cursor: pointer;
  letter-spacing: 0.5px;
  width: 100%;
  max-width: 280px;
  margin: 0 auto;
}

.anniu-tubiao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  line-height: 0;
}

.anniu-zhu-yao:active:not(:disabled) {
  background-color: var(--taoTuShen);
}

.anniu-zhu-yao:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.anniu-fu-zhu {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-xiao);
  padding: var(--jiange-12) calc(var(--jiange-da) + var(--jiange-4));
  background: transparent;
  color: var(--yeLvShen);
  border: 1.5px solid var(--yeLv);
  border-radius: 14px;
  font-size: 14px;
  font-weight: var(--qipao-xuan-zhong-zi-zhong);
  cursor: pointer;
  font-family: inherit;
}

.anniu-fu-zhu:active:not(:disabled) {
  background-color: var(--danLv);
}

.anniu-fu-zhu:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}


.zhu-xiao-an-niu {
  width: auto;
  max-width: none;
  margin: 0;
}

@media (min-width: 768px) {
  .zhang-hao-an-quan {
    padding: 5vh var(--jiange-da) calc(var(--jiange-da) * 3);
  }

  .shuang-lie {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: calc(var(--jiange-xiao) + var(--jiange-6));
  }

  .shuang-lie .zhi-wu-ka-pian {
    margin-bottom: calc(var(--jiange-xiao) + var(--jiange-6));
  }

  .biao-qian-lan button {
    font-size: 17px;
  }
}

@media (min-width: 1280px) {
  .zhang-hao-an-quan {
    max-width: 1020px;
  }

  .ming-pian-nei {
    gap: calc(var(--jiange-da) + var(--jiange-4));
  }
}

@media (max-width: 767px) {
  .zhang-hao-an-quan {
    padding-top: var(--jiange-da);
  }
}

@media (max-width: 480px) {
  .ming-pian-nei {
    flex-direction: column;
    text-align: center;
  }

  .ming-pian-wen {
    width: 100%;
  }

  .qian-ming-dan {
    white-space: normal;
  }

  .uid-hang,
  .shu-zu {
    justify-content: center;
  }

  .yanzhengma-hang {
    flex-direction: column;
  }

  .yanzhengma-hang .xiao-anniu {
    width: 100%;
  }

  .she-zhi-hang--fang-shi,
  .she-zhi-hang--bian-hao {
    flex-direction: column;
    align-items: stretch;
  }

  .she-zhi-hang--fang-shi .she-jiao-fang-shi-zu,
  .she-zhi-hang--bian-hao .she-jiao-bianhao-zu {
    justify-content: flex-start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .anniu-zhu-yao,
  .anniu-fu-zhu,
  .xingbie-kapian {
    transition: none !important;
  }
}




@keyframes fp03-ru-chang {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.zhang-hao-an-quan :deep(.kaiguan) {
  background: var(--bianKuang);
  border-color: var(--bianKuang);
}

.zhang-hao-an-quan :deep(.kaiguan::before) {
  background: var(--kaPian);
}

.zhang-hao-an-quan :deep(.kaiguan:checked) {
  background-color: var(--yeLv);
  border-color: var(--yeLv);
}

:root[data-theme='dark'] .zhang-hao-an-quan :deep(.kaiguan::before),
:root:not([data-theme]) .zhang-hao-an-quan :deep(.kaiguan::before) {
  background: var(--moSe);
}

.shezhi-ye-wei {
  display: grid;
  grid-template-rows: 1fr;
  min-height: 0;
  overflow: visible;
  transition:
    grid-template-rows var(--dongxiao-man) var(--quxian-biao-zhun),
    overflow 0s linear var(--dongxiao-man);
  transition-behavior: allow-discrete;
}

.shezhi-ye-wei > section {
  margin: 0;
}

.shezhi-ye-wei--shou {
  grid-template-rows: 0fr;
  visibility: hidden;
  overflow: hidden;
  transition:
    grid-template-rows var(--dongxiao-man) var(--quxian-biao-zhun),
    visibility var(--dongxiao-man),
    overflow 0s linear;
}

@media (prefers-reduced-motion: reduce) {
  .shezhi-ye-wei,
  .shezhi-ye-wei--shou {
    transition: none;
  }
}

.zhang-hao-an-quan .ming-pian {
  animation: fp03-ru-chang var(--dongxiao-te-man) ease-out both;
}

.zhang-hao-an-quan .biao-qian-lan {
  animation: fp03-ru-chang var(--dongxiao-te-man) var(--dongxiao-kuai) ease-out both;
}

.zhang-hao-an-quan section[role='tabpanel'] .zhi-wu-ka-pian {
  animation: fp03-ru-chang var(--dongxiao-te-man) ease-out both;
}

.zhang-hao-an-quan section[role='tabpanel'] .shuang-lie .zhi-wu-ka-pian {
  animation-delay: var(--dongxiao-kuai);
}

.zhang-hao-an-quan section[role='tabpanel'] {
  transition:
    opacity var(--dongxiao-man) var(--quxian-biao-zhun),
    transform var(--dongxiao-man) var(--quxian-biao-zhun);
  transition-behavior: allow-discrete;
}

@starting-style {
  .zhang-hao-an-quan section[role='tabpanel'] {
    opacity: 0;
    transform: translateY(8px);
  }
}

.zhang-hao-an-quan .anniu-fu-zhu,
.zhang-hao-an-quan .anniu-zhu-yao,
.zhang-hao-an-quan .xingbie-kapian,
.zhang-hao-an-quan .biao-qian-lan button {
  transition:
    background-color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    border-color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    transform var(--dongxiao-kuai) var(--quxian-biao-zhun);
}

@media (hover: hover) {
  .zhang-hao-an-quan .anniu-fu-zhu:hover:not(:disabled) {
    transform: translateY(-1px);
    border-color: var(--yeLvShen);
  }

  .zhang-hao-an-quan .anniu-zhu-yao:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  .zhang-hao-an-quan .xingbie-kapian:hover {
    transform: translateY(-1px);
  }

  .zhang-hao-an-quan .biao-qian-lan button:hover {
    color: var(--moSe);
  }
}

.zhang-hao-an-quan .anniu-fu-zhu:active:not(:disabled),
.zhang-hao-an-quan .anniu-zhu-yao:active:not(:disabled),
.zhang-hao-an-quan .xingbie-kapian:active {
  transform: scale(0.98);
}

.zhang-hao-an-quan .jin-du-tiao {
  transition: width var(--dongxiao-man) var(--quxian-biao-zhun);
}

.zhang-hao-an-quan .mao-dian:target {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.zhang-hao-an-quan .biao-qian-lan button.biao-qian-huo-yue {
  transition:
    background-color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    border-color var(--dongxiao-kuai) var(--quxian-biao-zhun);
}


.zhang-hao-an-quan .biao-qian-lan {
  max-width: 100%;
  min-width: 0;
}

@media (max-width: 767px) {
  .zhang-hao-an-quan {
    --zhanghao-biaoqian-lan-gao: 124px;
  }

  .zhang-hao-an-quan .zhi-wu-ka-pian {
    scroll-margin-top: var(--zhanghao-biaoqian-lan-gao);
  }

  .zhang-hao-an-quan .biao-qian-lan {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--jiange-4);
    overflow-x: visible;
  }

  .zhang-hao-an-quan .biao-qian-lan button {
    flex: none;
    overflow: visible;
    text-overflow: clip;
    font-size: var(--ziti-zhong);
    padding: var(--jiange-10) var(--jiange-4);
  }
}

.zhang-hao-an-quan .xing-ming {
  overflow-wrap: anywhere;
  min-width: 0;
}

.zhang-hao-an-quan .shu-zu {
  flex-wrap: wrap;
  min-width: 0;
}

.zhang-hao-an-quan .wan-cheng-wen {
  flex-wrap: wrap;
  gap: var(--jiange-xiao);
}

.zhang-hao-an-quan .kapian-miao-shu {
  overflow-wrap: anywhere;
  min-width: 0;
}

.zhang-hao-an-quan img {
  max-width: 100%;
}

@media (prefers-reduced-motion: reduce) {
  .zhang-hao-an-quan .ming-pian,
  .zhang-hao-an-quan .biao-qian-lan,
  .zhang-hao-an-quan section[role='tabpanel'] .zhi-wu-ka-pian {
    animation: none !important;
  }

  .zhang-hao-an-quan section[role='tabpanel'],
  .zhang-hao-an-quan .anniu-fu-zhu,
  .zhang-hao-an-quan .anniu-zhu-yao,
  .zhang-hao-an-quan .xingbie-kapian,
  .zhang-hao-an-quan .biao-qian-lan button,
  .zhang-hao-an-quan .jin-du-tiao {
    transition: none !important;
  }

  .zhang-hao-an-quan .mao-dian:target {
    outline-width: var(--jujiao-huan-kuan-du-wenben);
  }
}
</style>
