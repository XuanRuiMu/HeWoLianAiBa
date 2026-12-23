<template>
  <Teleport to="body">
    <Transition name="fankui-guodu">
      <div
        v-if="反馈仓库.tanChuangXianShi"
        class="fankui-zhezhao"
        data-testid="fankui-tanchuang"
        @click.self="guanBi"
        @keydown="chuLiJianPan"
      >
        <div
          ref="kuang"
          class="fankui-kuang"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="biaoTiBiaoShi"
          tabindex="-1"
        >
          <div class="fankui-tou">
            <h3 :id="biaoTiBiaoShi" class="fankui-biaoti">{{ huoQuFanYi('yiJianFanKui', 'biaoTi') }}</h3>
            <button
              type="button"
              class="fankui-guanbi"
              :aria-label="huoQuFanYi('tongYong', 'guanBi')"
              data-testid="fankui-guanbi"
              @click="guanBi"
            >
              ×
            </button>
          </div>

          <div v-if="!已登录" class="fankui-weidenglu" data-testid="fankui-weidenglu">
            <span class="weidenglu-tubiao" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20a7 7 0 0 1 14 0" />
              </svg>
            </span>
            <p class="weidenglu-biaoti">{{ huoQuFanYi('yiJianFanKui', 'weiDengLuBiaoTi') }}</p>
            <p class="weidenglu-tishi">{{ huoQuFanYi('yiJianFanKui', 'weiDengLuTiShi') }}</p>
            <button type="button" class="fankui-zhugongneng-an" data-testid="fankui-denglu" @click="quDengLu">
              {{ huoQuFanYi('yiJianFanKui', 'weiDengLuDengLuAnNiu') }}
            </button>
          </div>

          <template v-else>
            <div class="fankui-biaoqianye" role="tablist" :aria-label="huoQuFanYi('yiJianFanKui', 'biaoTi')">
              <button
                type="button"
                role="tab"
                class="biaoqianye-an"
                :class="{ 'biaoqianye-an--huo': dangQianBiaoQianYe === 'tiJiao' }"
                :aria-selected="dangQianBiaoQianYe === 'tiJiao'"
                data-testid="fankui-tab-tijiao"
                @click="qieHuanBiaoQianYe('tiJiao')"
              >
                {{ huoQuFanYi('yiJianFanKui', 'tiJiaoBiaoQian') }}
              </button>
              <button
                type="button"
                role="tab"
                class="biaoqianye-an"
                :class="{ 'biaoqianye-an--huo': dangQianBiaoQianYe === 'woDe' }"
                :aria-selected="dangQianBiaoQianYe === 'woDe'"
                data-testid="fankui-tab-wode"
                @click="qieHuanBiaoQianYe('woDe')"
              >
                {{ huoQuFanYi('yiJianFanKui', 'woDeBiaoQian') }}
              </button>
            </div>

            <div ref="juanZhou" class="fankui-juanshou" data-testid="fankui-juanshou">
              <component
                :is="横滑切换过渡"
                高度="外层"
                :键="页签键"
                :方向="页签方向"
                @页高="内容自然高 = $event"
                @切换完成="页签切换完成"
              >
              <div v-if="dangQianBiaoQianYe === 'tiJiao'" class="fankui-neirong" role="tabpanel">
              <div v-if="chengGongBianHao" class="fankui-chenggong" data-testid="fankui-chenggong">
                <span class="chenggong-tubiao" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M8 12.5l2.8 2.8L16.5 9" />
                  </svg>
                </span>
                <p class="chenggong-biaoti">{{ huoQuFanYi('yiJianFanKui', 'tiJiaoChengGongBiaoTi') }}</p>
                <p class="chenggong-tishi">{{ huoQuFanYi('yiJianFanKui', 'tiJiaoChengGongTiShi') }}</p>
                <div class="chenggong-bianhao">
                  <span class="bianhao-biaoqian">{{ huoQuFanYi('yiJianFanKui', 'fanKuiBianHaoBiaoQian') }}</span>
                  <span class="bianhao-zhi">{{ chengGongBianHao.slice(0, 8) }}</span>
                  <button
                    type="button"
                    class="bianhao-fuzhi"
                    :aria-label="huoQuFanYi('yiJianFanKui', 'fanKuiBianHaoFuZhi')"
                    @click="fuZhiBianHao"
                  >
                    {{ yiFuZhi ? huoQuFanYi('yiJianFanKui', 'fanKuiBianHaoYiFuZhi') : huoQuFanYi('yiJianFanKui', 'fanKuiBianHaoFuZhi') }}
                  </button>
                </div>
                <div class="chenggong-anniu-zu">
                  <button type="button" class="fankui-cigongneng-an" data-testid="fankui-chakan-wode" @click="chengGongChaKanWoDe">
                    {{ huoQuFanYi('yiJianFanKui', 'chengGongChaKanWoDe') }}
                  </button>
                  <button type="button" class="fankui-cigongneng-an" data-testid="fankui-jixu-tijiao" @click="chongZhiBiaoDan">
                    {{ huoQuFanYi('yiJianFanKui', 'chengGongJiXuTiJiao') }}
                  </button>
                </div>
              </div>

              <template v-else>
                <div class="fankui-buzou" :aria-label="buZouTiShi">
                  <span
                    v-for="(bu, suoYin) in buZouMingLieBiao"
                    :key="bu"
                    class="buzou-xiang"
                    :class="{ 'buzou-xiang--huo': dangQianBuZou === suoYin + 1, 'buzou-xiang--wan': dangQianBuZou > suoYin + 1 }"
                  >
                    <span class="buzou-xu">{{ suoYin + 1 }}</span>
                    <span class="buzou-ming">{{ bu }}</span>
                  </span>
                </div>

                <component :is="横滑切换过渡" 高度="外层" :键="步骤键" :方向="步骤方向">
                <div v-if="xuanZeMianBan === 'xiaoXi'" class="fankui-mianban-kuai">
                  <XiaoXiXuanZeMianBan :mo-ren-yu-yin-gu-lv="yiXuanFenLei === 'yuYin'" @fan-hui="关闭步骤面板" />
                </div>

                <div v-else-if="xuanZeMianBan === 'biaoQing'" class="fankui-mianban-kuai">
                  <BiaoQingXuanZeWangGe />
                </div>

                <div v-else-if="dangQianBuZou === 1" class="fankui-buzou-neirong">
                  <div class="manyidu-qu">
                    <p class="qu-biaoti">{{ huoQuFanYi('yiJianFanKui', 'manYiDuBiaoTi') }}</p>
                    <div class="manyidu-liangbiao" role="radiogroup" :aria-label="huoQuFanYi('yiJianFanKui', 'manYiDuBiaoTi')">
                      <button
                        v-for="fen in manYiDuXuanXiang"
                        :key="fen"
                        type="button"
                        role="radio"
                        class="manyidu-an"
                        :class="{ 'manyidu-an--xuan': yiXuanManYiDu === fen }"
                        :style="{ '--manyidu-se': manYiDuSe(fen) }"
                        :aria-checked="yiXuanManYiDu === fen"
                        :aria-label="huoQuFanYi('yiJianFanKui', 'manYiDuXuanXiang').replace('{fen}', String(fen))"
                        :data-testid="`fankui-manyidu-${fen}`"
                        @click="xuanManYiDu(fen)"
                      >
                        <span class="manyidu-lian" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="8.5" />
                            <circle cx="9" cy="10" r="0.6" fill="currentColor" />
                            <circle cx="15" cy="10" r="0.6" fill="currentColor" />
                            <path :d="zuiBaLuJing(fen)" />
                          </svg>
                        </span>
                      </button>
                    </div>
                    <div class="manyidu-liangduan">
                      <span :style="{ color: manYiDuSe(1) }">{{ huoQuFanYi('yiJianFanKui', 'manYiDuHenCha') }}</span>
                      <span :style="{ color: manYiDuSe(5) }">{{ huoQuFanYi('yiJianFanKui', 'manYiDuHenHao') }}</span>
                    </div>
                  </div>

                  <div class="fenlei-qu">
                    <p class="qu-biaoti">{{ huoQuFanYi('yiJianFanKui', 'fenLeiXuanZeBiaoTi') }}</p>
                    <div class="fenlei-ka-pian">
                      <button
                        v-for="fenLei in fenLeiLieBiao"
                        :key="fenLei.zhi"
                        type="button"
                        class="fenlei-ka"
                        :class="{ 'fenlei-ka--xuan': yiXuanFenLei === fenLei.zhi }"
                        :aria-pressed="yiXuanFenLei === fenLei.zhi"
                        :data-testid="`fankui-fenlei-${fenLei.zhi}`"
                        @click="xuanFenLei(fenLei.zhi)"
                      >
                        <span class="fenlei-tubiao" aria-hidden="true">
                          <svg v-if="fenLei.zhi === 'aiLiaoTian'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.4 0-2.8-.3-4-.9L3 21l1.9-5.5A8.5 8.5 0 1 1 21 11.5Z" />
                            <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" />
                          </svg>
                          <svg v-else-if="fenLei.zhi === 'biaoQingBao'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="8.5" />
                            <path d="M9 10h.01M15 10h.01" />
                            <path d="M8.5 14.5c2 1.6 5 1.6 7 0" />
                          </svg>
                          <svg v-else-if="fenLei.zhi === 'yuYin'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="9" y="3" width="6" height="11" rx="3" />
                            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                          </svg>
                          <svg v-else-if="fenLei.zhi === 'qiTa'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="8.5" />
                            <path d="M8 12h.01M12 12h.01M16 12h.01" />
                          </svg>
                          <svg v-else-if="fenLei.zhi === 'gongNengYiChang'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 4L2.5 20h19L12 4Z" />
                            <path d="M12 10v4M12 17h.01" />
                          </svg>
                          <svg v-else-if="fenLei.zhi === 'jieMianXianShi'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4.5" width="18" height="12" rx="2" />
                            <path d="M9 20h6M12 16.5V20" />
                          </svg>
                          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 18h6M10 21h4" />
                            <path d="M12 3a6.5 6.5 0 0 1 4 11.6c-.8.6-1 1.4-1 2.4h-6c0-1-.2-1.8-1-2.4A6.5 6.5 0 0 1 12 3Z" />
                          </svg>
                        </span>
                        <span class="fenlei-ming">{{ fenLei.ming }}</span>
                        <span class="fenlei-miaoshu">{{ fenLei.miaoShu }}</span>
                      </button>
                    </div>
                  </div>

                  <div class="buzou-anniu-zu">
                    <button
                      type="button"
                      class="fankui-zhugongneng-an"
                      data-testid="fankui-buzou-xiayibu"
                      :disabled="!yiXuanFenLei"
                      @click="切换步骤(2)"
                    >
                      {{ huoQuFanYi('yiJianFanKui', 'buZouNeiRongMing') }}
                    </button>
                  </div>
                </div>

                <div v-else-if="dangQianBuZou === 2" class="fankui-buzou-neirong">
                  <div v-if="keXuanBiaoQian.length > 0" class="biaoqian-qu">
                    <p class="qu-biaoti">{{ huoQuFanYi('yiJianFanKui', 'biaoQianBiaoTi') }}</p>
                    <div class="biaoqian-zu" role="group" :aria-label="huoQuFanYi('yiJianFanKui', 'biaoQianBiaoTi')">
                      <button
                        v-for="biaoQian in keXuanBiaoQian"
                        :key="biaoQian.jian"
                        type="button"
                        class="biaoqian-an"
                        :class="{ 'biaoqian-an--xuan': yiXuanBiaoQian.includes(biaoQian.jian) }"
                        :aria-pressed="yiXuanBiaoQian.includes(biaoQian.jian)"
                        :data-testid="`fankui-biaoqian-${biaoQian.jian}`"
                        @click="qieHuanBiaoQian(biaoQian.jian)"
                      >
                        {{ biaoQian.wenZi }}
                      </button>
                    </div>
                  </div>

                  <div v-if="xianShiFuJianQu" class="fujian-qu" data-testid="fankui-fujian-qu">
                    <p class="qu-biaoti">{{ huoQuFanYi('yiJianFanKui', 'fuJianQuBiaoTi') }}</p>
                    <div v-if="youFuJian" class="fujian-chips">
                      <span
                        v-for="kuaiZhao in 反馈仓库.fuJianXiaoXi"
                        :key="kuaiZhao.xiao_xi_id"
                        class="fujian-chip"
                      >
                        <span class="chip-leixing">{{ leiXingWenAn(kuaiZhao.lei_xing) }}</span>
                        <span class="chip-zhaiyao">{{ kuaiZhao.zhai_yao }}</span>
                        <button
                          type="button"
                          class="chip-yichu"
                          :aria-label="huoQuFanYi('yiJianFanKui', 'fuJianYiChuBiaoQian')"
                          @click="反馈仓库.yiChuFuJian(kuaiZhao.xiao_xi_id)"
                        >
                          ×
                        </button>
                      </span>
                      <span
                        v-for="biaoQing in 反馈仓库.biaoQingXuanZe"
                        :key="biaoQing.mei_ti_id"
                        class="fujian-chip fujian-chip--biaoqing"
                      >
                        <img class="chip-tu" :src="biaoQing.mei_ti_url" alt="" />
                        <button
                          type="button"
                          class="chip-yichu"
                          :aria-label="huoQuFanYi('yiJianFanKui', 'fuJianYiChuBiaoQian')"
                          @click="反馈仓库.yiChuBiaoQing(biaoQing.mei_ti_id)"
                        >
                          ×
                        </button>
                      </span>
                    </div>
                    <div class="fujian-anniu-zu">
                      <button
                        v-if="shiLiaoTianYe"
                        type="button"
                        class="fankui-cigongneng-an"
                        data-testid="fankui-xuanze-xiaoxi"
                        @click="打开步骤面板('xiaoXi')"
                      >
                        {{ huoQuFanYi('yiJianFanKui', 'fuJianCongLiaoTianXuanZe') }}
                      </button>
                      <button
                        v-if="shiLiaoTianYe && yiXuanFenLei === 'biaoQingBao'"
                        type="button"
                        class="fankui-cigongneng-an"
                        data-testid="fankui-xuanze-biaoqing"
                        @click="打开步骤面板('biaoQing')"
                      >
                        {{ huoQuFanYi('yiJianFanKui', 'fuJianCongBiaoQingXuanZe') }}
                      </button>
                    </div>
                  </div>

                  <div class="zhengwen-qu">
                    <ChangFangShuRuKuang
                      :模型值="zhengWen"
                      :多行="true"
                      :行数="5"
                      :最大长度="FanKuiZhengWenZuiDuoZiShu"
                      :标签="huoQuFanYi('yiJianFanKui', 'queRenZhengWenBiaoQian')"
                      :占位文字="huoQuFanYi('yiJianFanKui', 'zhengWenZhanWei')"
                      :aria-invalid="zhengWenTiShiCuoWu ? 'true' : undefined"
                      data-testid="fankui-zhengwen"
                      @geng-xin="zhengWen = $event"
                    />
                    <div class="zhengwen-fuzhu">
                      <span v-if="zhengWenTiShiCuoWu" class="zhengwen-cuowu" data-testid="fankui-zhengwen-cuowu">
                        {{ zhengWenTiShiCuoWu }}
                      </span>
                      <span class="zhengwen-zishu">{{ zhengWenZiShuWenAn }}</span>
                    </div>
                  </div>

                  <div class="buzou-anniu-zu">
                    <button type="button" class="fankui-cigongneng-an" data-testid="fankui-buzou-shangyibu" @click="切换步骤(1)">
                      {{ huoQuFanYi('yiJianFanKui', 'queRenShangYiBu') }}
                    </button>
                    <button
                      type="button"
                      class="fankui-zhugongneng-an"
                      data-testid="fankui-buzou-queren"
                      :disabled="!zhengWenHeFa"
                      @click="切换步骤(3)"
                    >
                      {{ huoQuFanYi('yiJianFanKui', 'buZouQueRenMing') }}
                    </button>
                  </div>
                </div>

                <div v-else class="fankui-buzou-neirong">
                  <p class="qu-biaoti">{{ huoQuFanYi('yiJianFanKui', 'queRenBiaoTi') }}</p>
                  <dl class="queren-liebiao">
                    <div class="queren-hang">
                      <dt>{{ huoQuFanYi('yiJianFanKui', 'queRenFenLeiBiaoQian') }}</dt>
                      <dd>{{ fenLeiMingWenAn }}</dd>
                    </div>
                    <div class="queren-hang">
                      <dt>{{ huoQuFanYi('yiJianFanKui', 'queRenManYiDuBiaoQian') }}</dt>
                      <dd>{{ manYiDuMingWenAn }}</dd>
                    </div>
                    <div class="queren-hang">
                      <dt>{{ huoQuFanYi('yiJianFanKui', 'queRenBiaoQianBiaoQian') }}</dt>
                      <dd>{{ biaoQianMingWenAn }}</dd>
                    </div>
                    <div class="queren-hang">
                      <dt>{{ huoQuFanYi('yiJianFanKui', 'queRenFuJianBiaoQian') }}</dt>
                      <dd>{{ fuJianMingWenAn }}</dd>
                    </div>
                    <div class="queren-hang queren-hang--duohang">
                      <dt>{{ huoQuFanYi('yiJianFanKui', 'queRenZhengWenBiaoQian') }}</dt>
                      <dd>{{ zhengWenZhanShi }}</dd>
                    </div>
                  </dl>
                  <p class="yinsi-pilu" data-testid="fankui-yinsi">{{ huoQuFanYi('yiJianFanKui', 'yinSiPiLu') }}</p>
                  <p v-if="tiJiaoCuoWu" class="tijiao-cuowu" role="alert" data-testid="fankui-tijiao-cuowu">
                    {{ tiJiaoCuoWu }}
                  </p>
                  <div class="buzou-anniu-zu">
                    <button type="button" class="fankui-cigongneng-an" data-testid="fankui-buzou-huibu2" @click="切换步骤(2)">
                      {{ huoQuFanYi('yiJianFanKui', 'queRenShangYiBu') }}
                    </button>
                    <button
                      type="button"
                      class="fankui-zhugongneng-an"
                      data-testid="fankui-tijiao"
                      :disabled="反馈仓库.tiJiaoZhong"
                      @click="tiJiaoFanKui"
                    >
                      {{ 反馈仓库.tiJiaoZhong ? huoQuFanYi('yiJianFanKui', 'tiJiaoZhong') : huoQuFanYi('yiJianFanKui', 'tiJiaoAnNiu') }}
                    </button>
                  </div>
                </div>
                </component>
              </template>
            </div>

              <div
                v-else
                class="fankui-neirong fankui-neirong--wode"
                role="tabpanel"
                data-testid="fankui-wode-liebiao"
              >
              <component :is="横滑切换过渡" 高度="外层" 过渡="淡化" :键="我的反馈状态键">
              <div v-if="反馈仓库.woDeJiaZaiShiBai" class="wode-cuowu" role="alert">
                <span>{{ huoQuFanYi('yiJianFanKui', 'woDeJiaZaiShiBai') }}</span>
                <button type="button" class="fankui-cigongneng-an" @click="jiaZaiWoDeLieBiao(true)">
                  {{ huoQuFanYi('liaoTian', 'chongShi') }}
                </button>
              </div>
              <div v-else-if="反馈仓库.woDeJiaZaiZhong && 反馈仓库.woDeLieBiao.length === 0" class="wode-dengdai">
                {{ huoQuFanYi('yiJianFanKui', 'woDeJiaZaiZhong') }}
              </div>
              <div v-else-if="反馈仓库.woDeLieBiao.length === 0" class="wode-kong" role="status">
                <p class="kong-biaoti">{{ huoQuFanYi('yiJianFanKui', 'woDeLieBiaoKong') }}</p>
                <p class="kong-fuwen">{{ huoQuFanYi('yiJianFanKui', 'woDeLieBiaoKongTiShi') }}</p>
              </div>
              <ul v-else class="wode-liebiao">
                <li
                  v-for="xiang in 反馈仓库.woDeLieBiao"
                  :key="xiang.id"
                  class="wode-xiang"
                  :class="{ 'wode-xiang--chehui': xiang.zhuang_tai === 'yiCheHui' }"
                  :data-testid="`fankui-wode-${xiang.id}`"
                >
                  <div class="wode-xiang-dingbu">
                    <FanKuiZhuangTaiHuiZhang :zhuang-tai="xiang.zhuang_tai" />
                    <span
                      v-if="xiang.guan_li_bei_zhu && xiang.hui_fu_wei_du"
                      class="wode-xinhuifu-biaoqian"
                      data-testid="fankui-wode-xinhuifu"
                    >
                      {{ huoQuFanYi('yiJianFanKui', 'woDeHuiFuWeiDu') }}
                    </span>
                    <span class="wode-fenlei">{{ fenLeiMingAnZhi(xiang.fen_lei) }}</span>
                    <span class="wode-shijian">{{ geShiHuaShiJian(xiang.chuang_jian_shi_jian) }}</span>
                  </div>
                  <p class="wode-zhengwen">{{ xiang.zheng_wen_zhai_yao }}</p>

                  <p
                    v-if="xiang.zhuang_tai === 'yiCheHui'"
                    class="wode-chehui-tishi"
                    :data-testid="`fankui-wode-chehui-tishi-${xiang.id}`"
                  >
                    {{ huoQuFanYi('yiJianFanKui', 'woDeYiCheHuiTiShi') }}
                  </p>

                  <div
                    v-if="xiang.guan_li_bei_zhu"
                    class="wode-beizhu"
                    :class="{ 'wode-beizhu--weidu': xiang.hui_fu_wei_du }"
                    :role="xiang.hui_fu_wei_du ? 'button' : undefined"
                    :tabindex="xiang.hui_fu_wei_du ? 0 : undefined"
                    :data-testid="`fankui-wode-huifu-${xiang.id}`"
                    @click="biaoJiHuiFuYiDu(xiang)"
                    @keydown.enter.prevent="biaoJiHuiFuYiDu(xiang)"
                    @keydown.space.prevent="biaoJiHuiFuYiDu(xiang)"
                  >
                    <div class="beizhu-tou">
                      <span class="beizhu-biaoqian">
                        <span v-if="xiang.hui_fu_wei_du" class="beizhu-weidian" aria-hidden="true" />
                        {{ huoQuFanYi('yiJianFanKui', 'woDeBeiZhuBiaoQian') }}
                      </span>
                      <span v-if="xiang.hui_fu_shi_jian" class="beizhu-shijian">
                        {{ geShiHuaShiJian(xiang.hui_fu_shi_jian) }}
                      </span>
                    </div>
                    <p class="beizhu-neirong">{{ xiang.guan_li_bei_zhu }}</p>
                    <button
                      v-if="xiang.hui_fu_wei_du"
                      type="button"
                      class="beizhu-yidu"
                      :aria-label="huoQuFanYi('yiJianFanKui', 'woDeBiaoWeiYiDu')"
                      :data-testid="`fankui-wode-huifu-yidu-${xiang.id}`"
                      @click.stop="biaoJiHuiFuYiDu(xiang)"
                    >
                      {{ huoQuFanYi('yiJianFanKui', 'woDeBiaoWeiYiDu') }}
                    </button>
                  </div>
                  <p v-else-if="xiang.zhuang_tai !== 'yiCheHui'" class="wode-wu-beizhu">{{ huoQuFanYi('yiJianFanKui', 'woDeZanWuBeiZhu') }}</p>

                  <div v-if="keCheHui(xiang) && cheHuiQueRenId !== xiang.id" class="wode-caozuo">
                    <button
                      type="button"
                      class="wode-chehui-an"
                      :data-testid="`fankui-wode-chehui-${xiang.id}`"
                      @click="daKaiCheHuiQueRen(xiang.id)"
                    >
                      {{ huoQuFanYi('yiJianFanKui', 'woDeCheHuiAnNiu') }}
                    </button>
                  </div>

                  <div
                    v-if="cheHuiQueRenId === xiang.id"
                    class="wode-chehui-queren"
                    role="alertdialog"
                    :aria-label="huoQuFanYi('yiJianFanKui', 'woDeCheHuiQueRenTiShi')"
                    :data-testid="`fankui-wode-chehui-queren-${xiang.id}`"
                  >
                    <p class="chehui-queren-tishi">{{ huoQuFanYi('yiJianFanKui', 'woDeCheHuiQueRenTiShi') }}</p>
                    <div class="chehui-queren-anniu">
                      <button
                        type="button"
                        class="wode-chehui-quxiao"
                        :data-testid="`fankui-wode-chehui-quxiao-${xiang.id}`"
                        @click="guanBiCheHuiQueRen"
                      >
                        {{ huoQuFanYi('yiJianFanKui', 'woDeCheHuiQuXiao') }}
                      </button>
                      <button
                        type="button"
                        class="wode-chehui-queding"
                        :disabled="反馈仓库.cheHuiZhongId !== null"
                        :data-testid="`fankui-wode-chehui-queding-${xiang.id}`"
                        @click="queRenCheHui(xiang.id)"
                      >
                        {{ 反馈仓库.cheHuiZhongId === xiang.id ? huoQuFanYi('yiJianFanKui', 'woDeCheHuiZhong') : huoQuFanYi('yiJianFanKui', 'woDeCheHuiQueRen') }}
                      </button>
                    </div>
                  </div>

                  <p
                    v-if="caoZuoCuoWu && caoZuoCuoWu.id === xiang.id"
                    class="wode-caozuo-cuowu"
                    role="alert"
                    :data-testid="`fankui-wode-caozuo-cuowu-${xiang.id}`"
                  >
                    {{ caoZuoCuoWu.wenAn }}
                  </p>
                </li>
              </ul>
              </component>
              <button
                v-if="反馈仓库.woDeHaiYouGengDuo && 反馈仓库.woDeLieBiao.length > 0"
                type="button"
                class="wode-gengduo"
                :disabled="反馈仓库.woDeJiaZaiZhong"
                data-testid="fankui-wode-gengduo"
                @click="jiaZaiWoDeLieBiao(false)"
              >
                {{ 反馈仓库.woDeJiaZaiZhong ? huoQuFanYi('yiJianFanKui', 'woDeJiaZaiZhong') : huoQuFanYi('yiJianFanKui', 'woDeJiaZaiGengDuo') }}
              </button>
              <span v-else-if="反馈仓库.woDeLieBiao.length > 0" class="wode-meiyou-gengduo">
                {{ huoQuFanYi('yiJianFanKui', 'woDeMeiYouGengDuo') }}
              </span>
              </div>
              </component>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 使用反馈仓库, chuangJianSheBeiXinXi, FanKuiZhengWenZuiShaoZiShu, FanKuiZhengWenZuiDuoZiShu } from '@/stores/反馈'
import { 使用用户仓库 } from '@/stores/用户'
import { huoQuFanYi, type FanYiZiJian } from '@/config/翻译表'
import { 归一前台错误 } from '@/utils/前台错误'
import { fuZhiWenBen } from '@/composables/use长按菜单'
import type { FanKuiLeiBie, FanKuiXiaoXiLeiXing, WoDeFanKuiXiang } from '@/types/类型定义'
import FanKuiZhuangTaiHuiZhang from './反馈状态徽章.vue'
import XiaoXiXuanZeMianBan from './消息选择面板.vue'
import BiaoQingXuanZeWangGe from './表情选择网格.vue'
import ChangFangShuRuKuang from '@/components/表单/长方框输入框.vue'
import 横滑切换过渡 from '@/components/横滑切换过渡.vue'

const 反馈仓库 = 使用反馈仓库()
const 用户仓库 = 使用用户仓库()
const route = useRoute()
const router = useRouter()

const 已登录 = computed(() => !!用户仓库.dangQianYongHu)

type BiaoQianYe = 'tiJiao' | 'woDe'
type XuanZeMianBan = 'wu' | 'xiaoXi' | 'biaoQing'
type 切换方向 = '前进' | '后退'

const 页签序: Record<BiaoQianYe, number> = { tiJiao: 0, woDe: 1 }

const dangQianBiaoQianYe = ref<BiaoQianYe>('tiJiao')
const dangQianBuZou = ref(1)
const xuanZeMianBan = ref<XuanZeMianBan>('wu')
const 页签方向 = ref<切换方向>('前进')
const 步骤方向 = ref<切换方向>('前进')
const 待定位反馈Id = ref<string | null>(null)
const 步骤键 = computed(() => `${xuanZeMianBan.value}-${dangQianBuZou.value}`)
const 页签键 = computed(
  () => `${dangQianBiaoQianYe.value}-${chengGongBianHao.value ? 'cheng-gong' : 'tian-xie'}`,
)
const 我的反馈状态键 = computed(() => {
  if (反馈仓库.woDeJiaZaiShiBai) return 'cuo-wu'
  if (反馈仓库.woDeJiaZaiZhong && 反馈仓库.woDeLieBiao.length === 0) return 'deng-dai'
  if (反馈仓库.woDeLieBiao.length === 0) return 'kong'
  return 'lie-biao'
})
const yiXuanManYiDu = ref<number | null>(null)
const yiXuanFenLei = ref<FanKuiLeiBie | null>(null)
const yiXuanBiaoQian = ref<string[]>([])
const zhengWen = ref('')
const chengGongBianHao = ref<string | null>(null)
const tiJiaoCuoWu = ref<string | null>(null)
const yiFuZhi = ref(false)
const cheHuiQueRenId = ref<string | null>(null)
const caoZuoCuoWu = ref<{ id: string; wenAn: string } | null>(null)

const kuang = ref<HTMLElement | null>(null)
const juanZhou = ref<HTMLElement | null>(null)
const biaoTiBiaoShi = 'fankui-' + Math.random().toString(36).slice(2, 9)
let xianQianJiaoDian: HTMLElement | null = null
let xianQianYiChu: string | null = null

const 内容自然高 = ref(0)
const 我的反馈骨架中 = computed(
  () =>
    dangQianBiaoQianYe.value === 'woDe' &&
    反馈仓库.woDeJiaZaiZhong &&
    反馈仓库.woDeLieBiao.length === 0,
)
let 窗口尺寸监听 = false

function 取弹窗上限高(框: HTMLElement): number {
  const 值 = Number.parseFloat(getComputedStyle(框).maxHeight)
  return Number.isFinite(值) && 值 > 0 ? 值 : Number.POSITIVE_INFINITY
}

function 刷新弹窗高(): void {
  const 框 = kuang.value
  const 卷 = juanZhou.value
  if (!框) return
  if (!卷 || 内容自然高.value <= 0) {
    框.style.removeProperty('height')
    return
  }
  if (框.offsetHeight <= 0) return
  const 框套高 = 框.offsetHeight - 卷.clientHeight
  const 目标 = Math.min(框套高 + 内容自然高.value, 取弹窗上限高(框))
  const 收缩后高 = Math.max(目标, 我的反馈骨架中.value ? 框.offsetHeight : 0)
  const 写值 = `${Math.round(收缩后高 * 10) / 10}px`
  if (框.style.height !== 写值) 框.style.height = 写值
}

function 停止弹窗测高(): void {
  if (窗口尺寸监听) {
    window.removeEventListener('resize', 刷新弹窗高)
    窗口尺寸监听 = false
  }
}

watch(内容自然高, 刷新弹窗高, { flush: 'post' })
watch(我的反馈骨架中, 刷新弹窗高, { flush: 'post' })

const manYiDuXuanXiang = [1, 2, 3, 4, 5]
const manYiDuSeLie = ['#e5484d', '#ef8a3c', '#d8b83a', '#7cc069', '#2f9e56']

function manYiDuSe(fen: number): string {
  return manYiDuSeLie[fen - 1] ?? manYiDuSeLie[2]
}

const LiaoTianFenLeiZhi: FanKuiLeiBie[] = ['aiLiaoTian', 'biaoQingBao', 'yuYin', 'qiTa']
const TongYongFenLeiZhi: FanKuiLeiBie[] = ['gongNengYiChang', 'jieMianXianShi', 'tiYanJianYi', 'qiTa']

const shiLiaoTianYe = computed(() => route.name === 'liaoTian' || route.name === 'haoYouLiaoTian')

interface FenLeiYuanShuJuXiang {
  zhi: FanKuiLeiBie
  mingJian: FanYiZiJian<'yiJianFanKui'>
  miaoShuJian: FanYiZiJian<'yiJianFanKui'>
}

const FenLeiYuanShuJu: Record<FanKuiLeiBie, FenLeiYuanShuJuXiang> = {
  aiLiaoTian: { zhi: 'aiLiaoTian', mingJian: 'fenLeiAiLiaoTian', miaoShuJian: 'fenLeiAiLiaoTianMiaoShu' },
  biaoQingBao: { zhi: 'biaoQingBao', mingJian: 'fenLeiBiaoQingBao', miaoShuJian: 'fenLeiBiaoQingBaoMiaoShu' },
  yuYin: { zhi: 'yuYin', mingJian: 'fenLeiYuYin', miaoShuJian: 'fenLeiYuYinMiaoShu' },
  qiTa: { zhi: 'qiTa', mingJian: 'fenLeiQiTa', miaoShuJian: 'fenLeiQiTaMiaoShu' },
  gongNengYiChang: { zhi: 'gongNengYiChang', mingJian: 'fenLeiGongNengYiChang', miaoShuJian: 'fenLeiGongNengYiChangMiaoShu' },
  jieMianXianShi: { zhi: 'jieMianXianShi', mingJian: 'fenLeiJieMianXianShi', miaoShuJian: 'fenLeiJieMianXianShiMiaoShu' },
  tiYanJianYi: { zhi: 'tiYanJianYi', mingJian: 'fenLeiTiYanJianYi', miaoShuJian: 'fenLeiTiYanJianYiMiaoShu' },
}

const fenLeiLieBiao = computed(() =>
  (shiLiaoTianYe.value ? LiaoTianFenLeiZhi : TongYongFenLeiZhi).map((zhi) => ({
    zhi,
    ming: huoQuFanYi('yiJianFanKui', FenLeiYuanShuJu[zhi].mingJian),
    miaoShu: huoQuFanYi('yiJianFanKui', FenLeiYuanShuJu[zhi].miaoShuJian),
  })),
)

const FenLeiBiaoQianBiao: Partial<Record<FanKuiLeiBie, readonly FanYiZiJian<'yiJianFanKui'>[]>> = {
  aiLiaoTian: [
    'biaoQianHuiFuZhiLiangCha',
    'biaoQianRenSheBuFu',
    'biaoQianJiYiCuoLuan',
    'biaoQianTaiDuBuDang',
    'biaoQianZhongFuFuYan',
  ],
  biaoQingBao: [
    'biaoQianBiaoQingBuHeShiYi',
    'biaoQianBiaoQingXianShiYiChang',
    'biaoQianXiangYaoXinBiaoQing',
    'biaoQianBiaoQingFaSongShiBai',
  ],
  yuYin: [
    'biaoQianYuYinZhiLiangCha',
    'biaoQianZhuanXieBuZhun',
    'biaoQianYuYinPinLvBuDang',
    'biaoQianYuYinShiChangBuDang',
  ],
}

const keXuanBiaoQian = computed(() => {
  if (!yiXuanFenLei.value) return []
  const jianLieBiao = FenLeiBiaoQianBiao[yiXuanFenLei.value] || []
  return jianLieBiao.map((jian) => ({ jian, wenZi: huoQuFanYi('yiJianFanKui', jian) }))
})

const buZouMingLieBiao = [
  huoQuFanYi('yiJianFanKui', 'buZouFenLeiMing'),
  huoQuFanYi('yiJianFanKui', 'buZouNeiRongMing'),
  huoQuFanYi('yiJianFanKui', 'buZouQueRenMing'),
]

const buZouTiShi = computed(() =>
  huoQuFanYi('yiJianFanKui', 'buZouBiaoQian')
    .replace('{bu}', String(dangQianBuZou.value))
    .replace('{zong}', String(buZouMingLieBiao.length)),
)

const zhengWenChangDu = computed(() => zhengWen.value.trim().length)

const zhengWenHeFa = computed(
  () => zhengWenChangDu.value >= FanKuiZhengWenZuiShaoZiShu && zhengWenChangDu.value <= FanKuiZhengWenZuiDuoZiShu,
)

const zhengWenZiShuWenAn = computed(() =>
  huoQuFanYi('yiJianFanKui', 'zhengWenZiShuTiShi').replace('{dangQian}', String(zhengWenChangDu.value)),
)

const zhengWenTiShiCuoWu = computed(() => {
  if (zhengWenChangDu.value === 0 || zhengWenHeFa.value) return ''
  if (zhengWenChangDu.value < FanKuiZhengWenZuiShaoZiShu) {
    return huoQuFanYi('yiJianFanKui', 'zhengWenZuiShaoTiShi').replace(
      '{zuiShao}',
      String(FanKuiZhengWenZuiShaoZiShu),
    )
  }
  return ''
})

const youFuJian = computed(
  () => 反馈仓库.fuJianXiaoXi.length > 0 || 反馈仓库.biaoQingXuanZe.length > 0,
)

const xianShiFuJianQu = computed(
  () => shiLiaoTianYe.value || youFuJian.value,
)

const zhengWenZhanShi = computed(() => zhengWen.value.trim())

const fenLeiMingWenAn = computed(() =>
  yiXuanFenLei.value
    ? huoQuFanYi('yiJianFanKui', FenLeiYuanShuJu[yiXuanFenLei.value].mingJian)
    : '',
)

const manYiDuMingWenAn = computed(() =>
  yiXuanManYiDu.value !== null
    ? huoQuFanYi('yiJianFanKui', 'manYiDuXuanXiang').replace('{fen}', String(yiXuanManYiDu.value))
    : huoQuFanYi('yiJianFanKui', 'queRenManYiDuWeiDa'),
)

const biaoQianMingWenAn = computed(() => {
  if (yiXuanBiaoQian.value.length === 0) return huoQuFanYi('yiJianFanKui', 'queRenBiaoQianKong')
  return keXuanBiaoQian.value
    .filter((biaoQian) => yiXuanBiaoQian.value.includes(biaoQian.jian))
    .map((biaoQian) => biaoQian.wenZi)
    .join('、')
})

const fuJianMingWenAn = computed(() => {
  if (!youFuJian.value) return huoQuFanYi('yiJianFanKui', 'queRenFuJianKong')
  return huoQuFanYi('yiJianFanKui', 'fuJianKuaiZhaoBiaoTi')
})

function fenLeiMingAnZhi(fenLei: FanKuiLeiBie): string {
  return huoQuFanYi('yiJianFanKui', FenLeiYuanShuJu[fenLei].mingJian)
}

function zuiBaLuJing(fen: number): string {
  if (fen <= 1) return 'M8 16.5c2.5-3 5.5-3 8 0'
  if (fen === 2) return 'M8.5 16c2-1.6 5-1.6 7 0'
  if (fen === 3) return 'M8.5 15.5h7'
  if (fen === 4) return 'M8.5 14.5c2 1.6 5 1.6 7 0'
  return 'M8 14c2.5 3 5.5 3 8 0'
}

function leiXingWenAn(leiXing: FanKuiXiaoXiLeiXing): string {
  if (leiXing === 'tuPian') return huoQuFanYi('yiJianFanKui', 'fuJianLeiXingTuPian')
  if (leiXing === 'biaoQingBao') return huoQuFanYi('yiJianFanKui', 'fuJianLeiXingBiaoQingBao')
  if (leiXing === 'yuYin') return huoQuFanYi('yiJianFanKui', 'fuJianLeiXingYuYin')
  if (leiXing === 'wenJian') return huoQuFanYi('yiJianFanKui', 'fuJianLeiXingWenJian')
  if (leiXing === 'xitong' || leiXing === 'neiXinHuoDong')
    return huoQuFanYi('yiJianFanKui', 'fuJianLeiXingXiTong')
  return huoQuFanYi('yiJianFanKui', 'fuJianLeiXingWenBen')
}

function xuanManYiDu(fen: number): void {
  yiXuanManYiDu.value = yiXuanManYiDu.value === fen ? null : fen
}

function xuanFenLei(fenLei: FanKuiLeiBie): void {
  if (yiXuanFenLei.value === fenLei) return
  yiXuanFenLei.value = fenLei
  yiXuanBiaoQian.value = []
}

function qieHuanBiaoQian(jian: string): void {
  if (yiXuanBiaoQian.value.includes(jian)) {
    yiXuanBiaoQian.value = yiXuanBiaoQian.value.filter((xiang) => xiang !== jian)
    return
  }
  yiXuanBiaoQian.value = [...yiXuanBiaoQian.value, jian]
}

function qieHuanBiaoQianYe(ye: BiaoQianYe): void {
  if (ye !== dangQianBiaoQianYe.value) {
    页签方向.value = 页签序[ye] > 页签序[dangQianBiaoQianYe.value] ? '前进' : '后退'
  }
  if (juanZhou.value && juanZhou.value.scrollTop !== 0) juanZhou.value.scrollTop = 0
  dangQianBiaoQianYe.value = ye
  cheHuiQueRenId.value = null
  caoZuoCuoWu.value = null
  if (ye === 'woDe' && !反馈仓库.woDeJiaZaiZhong) {
    void jiaZaiWoDeLieBiao(true)
  }
}

function 切换步骤(muBiao: number): void {
  if (muBiao !== dangQianBuZou.value) {
    步骤方向.value = muBiao > dangQianBuZou.value ? '前进' : '后退'
  }
  dangQianBuZou.value = muBiao
}

function 打开步骤面板(mianBan: XuanZeMianBan): void {
  步骤方向.value = '前进'
  xuanZeMianBan.value = mianBan
}

function 关闭步骤面板(): void {
  步骤方向.value = '后退'
  xuanZeMianBan.value = 'wu'
}

function chengGongChaKanWoDe(): void {
  待定位反馈Id.value = chengGongBianHao.value
  qieHuanBiaoQianYe('woDe')
}

async function 页签切换完成(): Promise<void> {
  const rongQi = juanZhou.value
  if (!rongQi) return
  const muBiaoId = 待定位反馈Id.value
  待定位反馈Id.value = null
  if (!muBiaoId) {
    rongQi.scrollTop = 0
    return
  }
  await nextTick()
  for (let ci = 0; ci < 20; ci += 1) {
    const jieDian = rongQi.querySelector<HTMLElement>(`[data-testid="fankui-wode-${muBiaoId}"]`)
    if (jieDian) {
      if (typeof jieDian.scrollIntoView === 'function') {
        jieDian.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
      return
    }
    await new Promise((jieshu) => setTimeout(jieshu, 50))
  }
  rongQi.scrollTop = 0
}

function chongZhiBiaoDan(): void {
  chengGongBianHao.value = null
  页签方向.value = '后退'
  步骤方向.value = '后退'
  dangQianBuZou.value = 1
  xuanZeMianBan.value = 'wu'
  yiXuanManYiDu.value = null
  yiXuanFenLei.value = null
  yiXuanBiaoQian.value = []
  zhengWen.value = ''
  tiJiaoCuoWu.value = null
  yiFuZhi.value = false
}

async function jiaZaiWoDeLieBiao(chongZhi: boolean): Promise<void> {
  try {
    await 反馈仓库.jiaZaiWoDe(chongZhi)
  } catch {
    return
  }
}

function keCheHui(xiang: WoDeFanKuiXiang): boolean {
  return xiang.zhuang_tai === 'xinJian' && !xiang.guan_li_bei_zhu
}

function daKaiCheHuiQueRen(fanKuiId: string): void {
  caoZuoCuoWu.value = null
  cheHuiQueRenId.value = fanKuiId
}

function guanBiCheHuiQueRen(): void {
  cheHuiQueRenId.value = null
}

function cheHuiCuoWuWenAn(cuoWu: unknown): string {
  const zhengChang = 归一前台错误(cuoWu)
  if (zhengChang.httpStatus === 409) return huoQuFanYi('yiJianFanKui', 'woDeCheHuiBeiChuLi')
  if (zhengChang.httpStatus === 404) return huoQuFanYi('yiJianFanKui', 'woDeCheHuiBuCunZai')
  if (zhengChang.httpStatus === 429) return huoQuFanYi('yiJianFanKui', 'woDeCheHuiPinFan')
  return zhengChang.yingXiang || huoQuFanYi('yiJianFanKui', 'woDeCheHuiShiBai')
}

async function queRenCheHui(fanKuiId: string): Promise<void> {
  caoZuoCuoWu.value = null
  try {
    await 反馈仓库.cheHui(fanKuiId)
    cheHuiQueRenId.value = null
  } catch (cuoWu: unknown) {
    caoZuoCuoWu.value = { id: fanKuiId, wenAn: cheHuiCuoWuWenAn(cuoWu) }
  }
}

async function biaoJiHuiFuYiDu(xiang: WoDeFanKuiXiang): Promise<void> {
  if (!xiang.hui_fu_wei_du) return
  caoZuoCuoWu.value = null
  try {
    await 反馈仓库.biaoHuiFuYiDu(xiang.id)
  } catch (cuoWu: unknown) {
    const zhengChang = 归一前台错误(cuoWu)
    caoZuoCuoWu.value = {
      id: xiang.id,
      wenAn: zhengChang.yingXiang || huoQuFanYi('yiJianFanKui', 'woDeHuiFuYiDuShiBai'),
    }
  }
}

async function tiJiaoFanKui(): Promise<void> {
  if (!yiXuanFenLei.value || !zhengWenHeFa.value || 反馈仓库.tiJiaoZhong) return
  tiJiaoCuoWu.value = null
  try {
    const bianHao = await 反馈仓库.tiJiao({
      ye_mian_biao_shi: String(route.name || ''),
      fen_lei: yiXuanFenLei.value,
      man_yi_du: yiXuanManYiDu.value,
      zheng_wen: zhengWen.value.trim(),
      biao_qian: yiXuanBiaoQian.value,
      xiao_xi_yin_yong: [...反馈仓库.fuJianXiaoXi],
      biao_qing_bao_yin_yong: [...反馈仓库.biaoQingXuanZe],
      she_bei_xin_xi: chuangJianSheBeiXinXi(route.fullPath),
    })
    chengGongBianHao.value = bianHao
    页签方向.value = '前进'
  } catch (cuoWu: unknown) {
    const zhengChangHua = 归一前台错误(cuoWu)
    tiJiaoCuoWu.value = zhengChangHua.yingXiang || huoQuFanYi('yiJianFanKui', 'tiJiaoShiBai')
  }
}

async function fuZhiBianHao(): Promise<void> {
  if (!chengGongBianHao.value) return
  const chengGong = await fuZhiWenBen(chengGongBianHao.value)
  yiFuZhi.value = chengGong
}

function quDengLu(): void {
  guanBi()
  void router.push('/login').catch(() => {})
}

function guanBi(): void {
  反馈仓库.guanBiFanKui()
}

function geShiHuaShiJian(shiJian: string): string {
  const riQi = new Date(shiJian)
  if (Number.isNaN(riQi.getTime())) return ''
  const shi = String(riQi.getHours()).padStart(2, '0')
  const fen = String(riQi.getMinutes()).padStart(2, '0')
  const jinTian = new Date()
  if (riQi.toDateString() === jinTian.toDateString()) return `${shi}:${fen}`
  return `${riQi.getMonth() + 1}/${riQi.getDate()} ${shi}:${fen}`
}

function quKeJuJiao(): HTMLElement[] {
  if (!kuang.value) return []
  return Array.from(
    kuang.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
}

function jinRu(): void {
  xianQianJiaoDian = document.activeElement instanceof HTMLElement ? document.activeElement : null
  xianQianYiChu = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  void nextTick(() => {
    kuang.value?.focus({ preventScroll: true })
  })
}

function liKai(): void {
  document.body.style.overflow = xianQianYiChu || ''
  xianQianYiChu = null
  xianQianJiaoDian?.focus()
  xianQianJiaoDian = null
}

function chuLiJianPan(shiJian: KeyboardEvent): void {
  if (shiJian.key === 'Escape') {
    shiJian.preventDefault()
    shiJian.stopPropagation()
    guanBi()
    return
  }
  if (shiJian.key !== 'Tab') return
  const lieBiao = quKeJuJiao()
  if (lieBiao.length === 0) {
    shiJian.preventDefault()
    kuang.value?.focus()
    return
  }
  const shou = lieBiao[0]
  const wei = lieBiao[lieBiao.length - 1]
  if (!(document.activeElement instanceof HTMLElement) || !kuang.value?.contains(document.activeElement)) {
    shiJian.preventDefault()
    shou.focus()
    return
  }
  if (shiJian.shiftKey && document.activeElement === shou) {
    shiJian.preventDefault()
    wei.focus()
    return
  }
  if (!shiJian.shiftKey && document.activeElement === wei) {
    shiJian.preventDefault()
    shou.focus()
  }
}

watch(
  () => 反馈仓库.tanChuangXianShi,
  (zhi, jiuZhi) => {
    if (zhi && !jiuZhi) {
      if (chengGongBianHao.value) chongZhiBiaoDan()
      dangQianBiaoQianYe.value = 反馈仓库.daiKaiBiaoQianYe ?? 'tiJiao'
      xuanZeMianBan.value = 'wu'
      cheHuiQueRenId.value = null
      caoZuoCuoWu.value = null
      内容自然高.value = 0
      jinRu()
      void nextTick(刷新弹窗高)
      if (!窗口尺寸监听) {
        window.addEventListener('resize', 刷新弹窗高)
        窗口尺寸监听 = true
      }
    } else if (!zhi && jiuZhi) {
      xuanZeMianBan.value = 'wu'
      cheHuiQueRenId.value = null
      caoZuoCuoWu.value = null
      内容自然高.value = 0
      停止弹窗测高()
      liKai()
    }
  },
)

watch([dangQianBuZou, xuanZeMianBan], () => {
  if (juanZhou.value) juanZhou.value.scrollTop = 0
})

watch(
  () => 用户仓库.dangQianYongHu?.id,
  () => {
    if (!用户仓库.dangQianYongHu) {
      反馈仓库.chongZhiWoDe()
      if (dangQianBiaoQianYe.value === 'woDe') dangQianBiaoQianYe.value = 'tiJiao'
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = xianQianYiChu || ''
  停止弹窗测高()
})
</script>

<style scoped>
.fankui-zhezhao {
  position: fixed;
  inset: 0;
  z-index: var(--ceng-xieyi);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--jiange-zhong);
  background: var(--zhezhao-beijing);
}

.fankui-kuang {
  width: 100%;
  max-width: 560px;
  max-height: 86dvh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  padding: calc(var(--jiange-da) + var(--jiange-4)) var(--jiange-da);
  border: 1.5px solid var(--tanchuang-biankuang);
  border-radius: var(--yuanjiao-da);
  background: var(--tanchuang-beijing);
  box-shadow: var(--tanchuang-yinying);
  color: var(--wenben-zhuse);
  outline: none;
}

.fankui-tou {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--jiange-12);
}

.fankui-biaoti {
  margin: 0;
  font-size: var(--ziti-da);
  font-weight: 600;
  line-height: 1.35;
  color: var(--tanchuang-biaoti);
}

.fankui-guanbi {
  flex: none;
  width: var(--wai-guan-re-ku);
  height: var(--wai-guan-re-ku);
  margin: calc(var(--jiange-10) * -1) calc(var(--jiange-12) * -1) 0 0;
  border: none;
  border-radius: var(--yuanjiao-zhong);
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: var(--ziti-da);
  line-height: 1;
  cursor: pointer;
}

.fankui-guanbi:hover {
  background: var(--tanchuang-fanhui-beijing);
  color: var(--wenben-zhuse);
}

.fankui-guanbi,
.biaoqianye-an,
.fenlei-ka,
.biaoqian-an,
.chip-yichu,
.fankui-zhugongneng-an,
.fankui-cigongneng-an,
.wode-chehui-an,
.wode-chehui-quxiao,
.wode-chehui-queding,
.wode-gengduo,
.bianhao-fuzhi,
.beizhu-yidu {
  transition:
    background-color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    border-color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    color var(--dongxiao-kuai) var(--quxian-biao-zhun),
    box-shadow var(--dongxiao-kuai) var(--quxian-biao-zhun),
    opacity var(--dongxiao-kuai) var(--quxian-biao-zhun),
    transform var(--dongxiao-kuai) var(--quxian-biao-zhun);
}

.fankui-guanbi:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.fankui-weidenglu {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-10);
  padding: var(--jiange-da) var(--jiange-zhong);
  text-align: center;
}

.weidenglu-tubiao {
  display: inline-flex;
  color: var(--wenben-tishi);
}

.weidenglu-tubiao svg {
  width: 40px;
  height: 40px;
}

.weidenglu-biaoti {
  margin: 0;
  font-size: var(--ziti-zhong);
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.weidenglu-tishi {
  margin: 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
}

.fankui-biaoqianye {
  display: flex;
  gap: var(--jiange-xiao);
  padding: var(--jiange-4);
  border-radius: var(--yuanjiao-zhong);
  background: var(--tanchuang-fanhui-beijing);
}

.biaoqianye-an {
  flex: 1;
  padding: var(--jiange-6) var(--jiange-10);
  border: none;
  border-radius: var(--yuanjiao-xiao);
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: var(--ziti-zhong);
  font-weight: 600;
  cursor: pointer;
}

.biaoqianye-an--huo {
  background: var(--tanchuang-beijing);
  color: var(--wenben-zhuse);
  box-shadow: var(--yinying-yanse) 0 1px 3px;
}

.biaoqianye-an:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.fankui-juanshou {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.fankui-neirong {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  min-height: 0;
  min-width: 0;
}

.fankui-buzou {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.buzou-xiang {
  display: flex;
  align-items: center;
  gap: var(--jiange-4);
  font-size: var(--ziti-xiao);
  color: var(--wenben-tishi);
  flex: 1;
  min-width: 0;
}

.buzou-xu {
  flex: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  border: 1.5px solid var(--biankuang-yanse);
  color: var(--wenben-ciuse);
}

.buzou-xiang--huo {
  color: var(--wenben-zhuse);
}

.buzou-xiang--huo .buzou-xu {
  border-color: var(--zhuse);
  background: var(--zhuse);
  color: var(--fasong-anniu-wenben);
}

.buzou-xu {
  transition:
    border-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    background-color var(--dongxiao-biaozhun) var(--quxian-biao-zhun),
    color var(--dongxiao-biaozhun) var(--quxian-biao-zhun);
}

.buzou-xiang--wan .buzou-xu {
  border-color: var(--zhuse);
  color: var(--zhuse);
}

.buzou-ming {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fankui-buzou-neirong,
.fankui-mianban-kuai {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  min-height: 0;
}

.qu-biaoti {
  margin: 0 0 var(--jiange-xiao);
  font-size: var(--ziti-zhong);
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.manyidu-liangbiao {
  display: flex;
  justify-content: space-between;
  gap: var(--jiange-xiao);
}

.manyidu-an {
  --manyidu-se: var(--zhuse);
  flex: 1;
  border: 1.5px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-xiao);
  background: var(--tanchuang-fanhui-beijing);
  padding: var(--jiange-4);
  cursor: pointer;
  color: color-mix(in srgb, var(--manyidu-se) 72%, var(--wenben-ciuse));
  transition:
    border-color var(--dongxiao-kuai) var(--quxian-tan-chu),
    background-color var(--dongxiao-kuai) var(--quxian-tan-chu),
    color var(--dongxiao-kuai) var(--quxian-tan-chu),
    transform var(--dongxiao-kuai) var(--quxian-tan-chu);
}

.manyidu-an:hover {
  background: color-mix(in srgb, var(--manyidu-se) 9%, var(--tanchuang-fanhui-beijing));
  color: var(--manyidu-se);
}

.manyidu-an--xuan {
  border-color: var(--manyidu-se);
  background: color-mix(in srgb, var(--manyidu-se) 14%, transparent);
  color: var(--manyidu-se);
  transform: translateY(-1px);
}

.manyidu-an:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.manyidu-lian {
  display: inline-flex;
}

.manyidu-lian svg {
  width: 32px;
  height: 32px;
}

.manyidu-liangduan {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--wenben-tishi);
}

.fenlei-ka-pian {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--jiange-xiao);
}

.fenlei-ka {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--jiange-2);
  padding: var(--jiange-10);
  border: 1.5px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-zhong);
  background: transparent;
  color: var(--wenben-zhuse);
  text-align: left;
  cursor: pointer;
}

.fenlei-ka:hover {
  background: var(--tanchuang-fanhui-beijing);
}

.fenlei-ka--xuan {
  border-color: var(--zhuse);
  background: color-mix(in srgb, var(--zhuse) 10%, transparent);
}

.fenlei-ka:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.fenlei-tubiao {
  display: inline-flex;
  color: var(--wenben-ciuse);
}

.fenlei-ka--xuan .fenlei-tubiao {
  color: var(--zhuse);
}

.fenlei-tubiao svg {
  width: 22px;
  height: 22px;
}

.fenlei-ming {
  font-size: var(--ziti-zhong);
  font-weight: 600;
}

.fenlei-miaoshu {
  font-size: 11px;
  line-height: 1.5;
  color: var(--wenben-ciuse);
}

.biaoqian-zu {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-xiao);
}

.biaoqian-an {
  padding: var(--jiange-4) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: var(--ziti-xiao);
  cursor: pointer;
}

.biaoqian-an--xuan {
  border-color: var(--zhuse);
  color: var(--zhuse);
  background: color-mix(in srgb, var(--zhuse) 10%, transparent);
}

.biaoqian-an:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.fujian-qu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.fujian-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-xiao);
}

.fujian-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-4);
  padding: var(--jiange-2) var(--jiange-6);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: var(--tanchuang-fanhui-beijing);
  font-size: 11px;
  max-width: 100%;
}

.chip-leixing {
  flex: none;
  color: var(--wenben-tishi);
}

.chip-zhaiyao {
  min-width: 0;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--wenben-zhuse);
}

.chip-tu {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  object-fit: cover;
}

.chip-yichu {
  flex: none;
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.chip-yichu:hover {
  color: var(--cuowu-yanse);
}

.fujian-anniu-zu {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-xiao);
}

.zhengwen-qu {
  --bianKuang: var(--tanchuang-biankuang);
  --kaPian: var(--tanchuang-fanhui-beijing);
}

.zhengwen-fuzhu {
  display: flex;
  justify-content: space-between;
  gap: var(--jiange-xiao);
  font-size: 11px;
  color: var(--wenben-tishi);
}

.zhengwen-cuowu {
  color: var(--cuowu-yanse);
}

.queren-liebiao {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
}

.queren-hang {
  display: flex;
  gap: var(--jiange-10);
  font-size: var(--ziti-xiao);
}

.queren-hang dt {
  flex: none;
  width: 64px;
  color: var(--wenben-ciuse);
}

.queren-hang dd {
  margin: 0;
  flex: 1;
  min-width: 0;
  color: var(--wenben-zhuse);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.yinsi-pilu {
  margin: 0;
  padding: var(--jiange-10);
  border-radius: var(--yuanjiao-xiao);
  background: var(--tanchuang-fanhui-beijing);
  font-size: 11px;
  line-height: 1.6;
  color: var(--wenben-ciuse);
}

.tijiao-cuowu {
  margin: 0;
  font-size: var(--ziti-zhong);
  color: var(--cuowu-yanse);
}

.buzou-anniu-zu {
  position: sticky;
  bottom: 0;
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: var(--jiange-xiao);
  margin-top: auto;
  padding-top: var(--jiange-zhong);
  background: var(--tanchuang-beijing);
}

.fankui-zhugongneng-an {
  padding: var(--jiange-10) var(--jiange-zhong);
  border: none;
  border-radius: var(--yuanjiao-zhong);
  background: var(--zhuse);
  color: var(--fasong-anniu-wenben);
  font-size: var(--ziti-zhong);
  font-weight: 600;
  cursor: pointer;
}

.fankui-zhugongneng-an:not(:disabled):hover {
  background: var(--zhuse-shen);
}

.fankui-zhugongneng-an:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.fankui-zhugongneng-an:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.fankui-cigongneng-an {
  padding: var(--jiange-xiao) var(--jiange-zhong);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-zhong);
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: var(--ziti-zhong);
  font-weight: 500;
  cursor: pointer;
}

.fankui-cigongneng-an:hover {
  background: var(--tanchuang-fanhui-beijing);
}

.fankui-cigongneng-an:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: var(--jujiao-huan-pian-yi);
}

.fankui-chenggong {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-10);
  padding: var(--jiange-da) var(--jiange-zhong);
  text-align: center;
}

.chenggong-tubiao {
  display: inline-flex;
  color: var(--chenggong-yanse);
}

.chenggong-tubiao svg {
  width: 44px;
  height: 44px;
}

.chenggong-biaoti {
  margin: 0;
  font-size: var(--ziti-da);
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.chenggong-tishi {
  margin: 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
}

.chenggong-bianhao {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--jiange-xiao);
  padding: var(--jiange-10);
  border-radius: var(--yuanjiao-xiao);
  background: var(--tanchuang-fanhui-beijing);
  font-size: var(--ziti-xiao);
}

.bianhao-biaoqian {
  color: var(--wenben-ciuse);
}

.bianhao-zhi {
  font-weight: 700;
  color: var(--wenben-zhuse);
  letter-spacing: 0.04em;
}

.bianhao-fuzhi {
  border: none;
  background: transparent;
  color: var(--zhuse);
  font-size: var(--ziti-xiao);
  cursor: pointer;
  padding: 0;
}

.bianhao-fuzhi:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: 2px;
}

.chenggong-anniu-zu {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--jiange-xiao);
}

.fankui-neirong--wode {
  position: relative;
  min-height: 200px;
}

.wode-liebiao {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--jiange-10);
}

.wode-xiang {
  padding: var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-zhong);
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
}

.wode-xiang-dingbu {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  flex-wrap: wrap;
}

.wode-fenlei {
  font-size: var(--ziti-xiao);
  color: var(--wenben-ciuse);
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wode-shijian {
  flex: none;
  font-size: 11px;
  color: var(--wenben-tishi);
}

.wode-zhengwen {
  margin: 0;
  font-size: var(--ziti-xiao);
  line-height: 1.6;
  color: var(--wenben-zhuse);
  overflow-wrap: anywhere;
}

.wode-beizhu {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-2);
  padding: var(--jiange-6) var(--jiange-10);
  border-radius: var(--yuanjiao-xiao);
  background: var(--tanchuang-fanhui-beijing);
  font-size: var(--ziti-xiao);
}

.wode-beizhu--weidu {
  border: 1px solid color-mix(in srgb, var(--zhuse) 45%, transparent);
  background: color-mix(in srgb, var(--zhuse) 8%, var(--tanchuang-fanhui-beijing));
  cursor: pointer;
}

.wode-beizhu--weidu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: 2px;
}

.beizhu-tou {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
}

.beizhu-biaoqian {
  display: inline-flex;
  align-items: center;
  gap: var(--jiange-4);
  color: var(--wenben-ciuse);
  font-size: 11px;
}

.beizhu-weidian {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--cuowu-yanse);
  flex: none;
}

.beizhu-shijian {
  margin-left: auto;
  font-size: 11px;
  color: var(--wenben-tishi);
}

.beizhu-yidu {
  align-self: flex-start;
  margin-top: var(--jiange-2);
  border: none;
  background: transparent;
  padding: 0;
  color: var(--zhuse);
  font-size: 11px;
  cursor: pointer;
}

.beizhu-yidu:hover {
  text-decoration: underline;
}

.wode-xinhuifu-biaoqian {
  flex: none;
  display: inline-flex;
  align-items: center;
  padding: var(--jiange-1) var(--jiange-xiao);
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  color: var(--cuowu-yanse);
  background: color-mix(in srgb, var(--cuowu-yanse) 12%, transparent);
}

.wode-xiang--chehui .wode-zhengwen {
  color: var(--wenben-tishi);
  text-decoration: line-through;
  text-decoration-color: color-mix(in srgb, var(--wenben-tishi) 55%, transparent);
}

.wode-chehui-tishi {
  margin: 0;
  font-size: 11px;
  color: var(--wenben-tishi);
}

.wode-caozuo {
  display: flex;
  justify-content: flex-end;
}

.wode-chehui-an {
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-xiao);
  background: transparent;
  padding: var(--jiange-4) var(--jiange-10);
  font-size: 11px;
  color: var(--wenben-ciuse);
  cursor: pointer;
}

.wode-chehui-an:hover {
  color: var(--cuowu-yanse);
  border-color: color-mix(in srgb, var(--cuowu-yanse) 55%, transparent);
}

.wode-chehui-queren {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
  padding: var(--jiange-9) var(--jiange-10);
  border: 1px solid color-mix(in srgb, var(--cuowu-yanse) 40%, transparent);
  border-radius: var(--yuanjiao-xiao);
  background: color-mix(in srgb, var(--cuowu-yanse) 7%, transparent);
}

.chehui-queren-tishi {
  margin: 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-zhuse);
}

.chehui-queren-anniu {
  display: flex;
  justify-content: flex-end;
  gap: var(--jiange-6);
}

.wode-chehui-quxiao,
.wode-chehui-queding {
  border-radius: var(--yuanjiao-xiao);
  padding: var(--jiange-4) var(--jiange-10);
  font-size: 11px;
  cursor: pointer;
}

.wode-chehui-quxiao {
  border: 1px solid var(--biankuang-yanse);
  background: transparent;
  color: var(--wenben-ciuse);
}

.wode-chehui-queding {
  border: 1px solid color-mix(in srgb, var(--cuowu-yanse) 60%, transparent);
  background: var(--cuowu-yanse);
  color: var(--fasong-anniu-wenben);
}

.wode-chehui-queding:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.wode-caozuo-cuowu {
  margin: 0;
  font-size: 11px;
  color: var(--cuowu-yanse);
}

.beizhu-neirong {
  margin: 0;
  color: var(--wenben-zhuse);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.wode-wu-beizhu {
  margin: 0;
  font-size: 11px;
  color: var(--wenben-tishi);
}

.wode-kong,
.wode-dengdai {
  padding: var(--jiange-da) var(--jiange-zhong);
  text-align: center;
}

.kong-biaoti {
  margin: 0;
  font-size: var(--ziti-zhong);
  color: var(--wenben-ciuse);
}

.kong-fuwen {
  margin: var(--jiange-4) 0 0;
  font-size: var(--ziti-xiao);
  color: var(--wenben-tishi);
}

.wode-dengdai {
  color: var(--wenben-ciuse);
  font-size: var(--ziti-zhong);
}

.wode-cuowu {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--jiange-10);
  padding: var(--jiange-da) var(--jiange-zhong);
  text-align: center;
  color: var(--cuowu-yanse);
  font-size: var(--ziti-xiao);
}

.wode-gengduo {
  align-self: center;
  border: 1px solid var(--biankuang-yanse);
  border-radius: var(--yuanjiao-xiao);
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: var(--ziti-xiao);
  padding: var(--jiange-6) var(--jiange-zhong);
  cursor: pointer;
}

.wode-gengduo:not(:disabled):hover {
  color: var(--zhuse);
  border-color: var(--zhuse);
}

.wode-gengduo:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.wode-meiyou-gengduo {
  align-self: center;
  font-size: 11px;
  color: var(--wenben-tishi);
}

.fankui-guodu-enter-active,
.fankui-guodu-leave-active {
  transition: opacity var(--dongxiao-man) var(--quxian-biao-zhun);
}

.fankui-guodu-enter-from,
.fankui-guodu-leave-to {
  opacity: 0;
}

.fankui-guodu-enter-from .fankui-kuang,
.fankui-guodu-leave-to .fankui-kuang {
  transform: translateY(var(--jiange-xiao));
}

.fankui-kuang {
  transition:
    transform var(--dongxiao-man) var(--quxian-tan-chu),
    height var(--dongxiao-man) var(--quxian-biao-zhun);
}

@media (max-width: 639px) {
  .fankui-zhezhao {
    align-items: flex-end;
    padding: 0;
  }

  .fankui-kuang {
    max-width: none;
    max-height: 92dvh;
    border-radius: var(--yuanjiao-da) var(--yuanjiao-da) 0 0;
    border-bottom: none;
    padding-bottom: calc(var(--jiange-da) + var(--anquan-quyu-xia));
  }

  .fenlei-ka-pian {
    grid-template-columns: 1fr;
  }
}

@media (orientation: landscape) and (max-height: 480px) {
  .fankui-zhezhao {
    padding: var(--jiange-xiao);
  }

  .fankui-kuang {
    max-height: calc(100dvh - var(--jiange-xiao) * 2);
    gap: var(--jiange-zhong);
    padding: var(--jiange-zhong);
  }

  .fenlei-ka-pian {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fankui-guodu-enter-active,
  .fankui-guodu-leave-active,
  .fankui-kuang,
  .fankui-guanbi,
  .biaoqianye-an,
  .fenlei-ka,
  .biaoqian-an,
  .chip-yichu,
  .fankui-zhugongneng-an,
  .fankui-cigongneng-an,
  .wode-chehui-an,
  .wode-chehui-quxiao,
  .wode-chehui-queding,
  .wode-gengduo,
  .bianhao-fuzhi,
  .beizhu-yidu,
  .buzou-xu,
  .manyidu-an {
    transition: none;
  }
}
</style>
