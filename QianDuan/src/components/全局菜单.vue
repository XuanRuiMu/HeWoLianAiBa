<template>
  <nav class="quanju-caidan" :class="{ 'shi-liaotian': shiLiaoTianLei }">
    <div
      ref="caiDanNeiRongYuan"
      class="caidan-neirong"
      :data-fu-zhi-ming="xianShiJiaoSeMing"
      :style="{ '--liaotian-biaoti-kuan': `${标题KuanDu}px` }"
    >
      <div class="caidan-zuo">
        <button
          ref="qitaChuFaQi"
          type="button"
          data-ding-lan-yuan="gengDuo"
          class="qita-xuanxiang dian-ji-qu-44"
          :aria-expanded="qitaCaiDanZhanKai"
          :aria-controls="qitaCaiDanId"
          :aria-label="huoQuFanYi('caidan', 'gengDuo')"
          :title="huoQuFanYi('caidan', 'gengDuo')"
          aria-haspopup="menu"
          @click="qieHuanQitaCaiDan"
          @keydown="qitaChuFaQiJianPan"
        >
          <span class="qita-tubiao" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </span>
        </button>
        <button
          v-if="元素可见('fanHui')"
          data-ding-lan-yuan="fanHui"
          class="fanhui-anniu dian-ji-qu-44"
          :title="huoQuFanYi('caidan', 'fanHui')"
          :aria-label="huoQuFanYi('caidan', 'fanHui')"
          @click="fanHuiShangYiYe"
        >
          <span class="fanhui-jiantou" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </span>
        </button>
        <button
          v-if="元素可见('zhuYe')"
          data-ding-lan-yuan="zhuYe"
          class="zhuye-anniu dian-ji-qu-44"
          :title="huoQuFanYi('caidan', 'zhuYe')"
          :aria-label="huoQuFanYi('caidan', 'zhuYe')"
          @click="fanHuiShouYe"
        >
          <span class="zhuye-tubiao" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 11.5 12 4l8 7.5" />
              <path d="M6 10.5V20h12v-9.5" />
            </svg>
          </span>
        </button>
        <button
          v-if="元素可见('cheXiao')"
          data-ding-lan-yuan="cheXiao"
          class="chexiao-anniu dian-ji-qu-44"
          :disabled="!可撤销"
          :aria-disabled="!可撤销"
          :title="huoQuFanYi('caidan', 'cheXiao')"
          :aria-label="huoQuFanYi('caidan', 'cheXiao')"
          @click="撤销上一步"
        >
          <span class="chexiao-jiantou" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </button>
        <button
          v-if="junShiKeYong"
          data-ding-lan-yuan="junShi"
          class="junshi-anniu"
          :class="{ 'junshi-shou-qi': !元素可见('junShi') }"
          :title="huoQuFanYi('caidan', 'junShiZhiDao')"
          :aria-label="huoQuFanYi('caidan', 'junShiZhiDao')"
          @click="tongZhiJunShiZhiDao"
        >
          <span class="junshi-wenzi-quan">{{ huoQuFanYi('caidan', 'junShiZhiDao') }}</span>
          <span class="junshi-wenzi-duan">{{ huoQuFanYi('caidan', 'junShi') }}</span>
        </button>
      </div>

      <div class="caidan-zhong">
        <div v-if="元素可见('biaoTi')" class="liaotian-biaoti-zu" data-ding-lan-yuan="biaoTi">
          <span class="jiaose-mingcheng-caidan" :title="xianShiHuiHuaMing">{{ xianShiHuiHuaMing }}</span>
          <span v-if="xianShiDuiFangShuRu" class="duifang-shuru-tishi bu-ke-xuan-ze">
            {{ duiFangShuRuWenAn }}
          </span>
        </div>
      </div>

      <div class="caidan-you">
        <button
          v-if="元素可见('cuoTiao')"
          type="button"
          class="junshi-kaiGuanWeiQueRen dian-ji-qu-44"
          data-ding-lan-yuan="cuoTiao"
          :title="cuoTiaoTiShi"
          :aria-label="cuoTiaoTiShi"
          @click="chongShiKaiGuan"
        >
          <span class="cuotiao-tubiao" aria-hidden="true">!</span>
        </button>
        <button
          v-if="元素可见('fanKui')"
          data-ding-lan-yuan="fanKui"
          type="button"
          class="fankui-anniu dian-ji-qu-44"
          :title="huoQuFanYi('caidan', 'fanKui')"
          :aria-label="huoQuFanYi('caidan', 'fanKui')"
          @click="daKaiFanKui"
        >
          <span class="fankui-tubiao" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-4 3V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5Z" />
              <path d="M12 8.5v3.5M12 14.5h.01" />
            </svg>
          </span>
        </button>
        <button
          v-if="元素可见('yuShui')"
          data-ding-lan-yuan="yuShui"
          type="button"
          class="yushui-anniu dian-ji-qu-44"
          :title="huoQuFanYi('caidan', 'qieHuanYuShuiZhuangTai')"
          :aria-label="huoQuFanYi('caidan', 'qieHuanYuShuiZhuangTai')"
          :aria-pressed="设置仓库.zhuYeBeiJingYuShui"
          @click="qieHuanZhuYeYuShui"
        >
          <span class="yushui-tubiao" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 15a4 4 0 0 1 .6-7.96A5.5 5.5 0 0 1 18.3 9.5 3.5 3.5 0 0 1 18 16H7Z" />
              <path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2" />
            </svg>
          </span>
        </button>
        <button
          v-if="元素可见('shengYin')"
          data-ding-lan-yuan="shengYin"
          type="button"
          class="shengyin-anniu dian-ji-qu-44"
          :title="huoQuFanYi('sheZhi', 'shengYinBiaoTi')"
          :aria-label="huoQuFanYi('sheZhi', 'shengYinBiaoTi')"
          @click="jinRuShengYin"
        >
          <span class="shengyin-tubiao" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 10v4h4l5 4V6L8 10H4Z" />
              <path d="M16 9a4 4 0 0 1 0 6" />
            </svg>
          </span>
        </button>
        <button
          v-if="元素可见('zhuTi')"
          data-ding-lan-yuan="zhuTi"
          class="zhuti-qiehuan-anniu dian-ji-qu-44"
          :title="zhutiAnNiuBiaoTi"
          :aria-label="zhutiAnNiuBiaoTi"
          @click="qieHuanZhuti"
        >
          <span class="zhuti-tubiao" aria-hidden="true">
            <svg
              v-if="主题仓库.dangQianZhuti === 浅色值"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M19.07 4.93l-1.41 1.41M6.34 17.66l-1.41 1.41" />
            </svg>
          </span>
        </button>
        <button
          v-if="元素可见('tongZhi')"
          data-ding-lan-yuan="tongZhi"
          class="tongzhi-anniu dian-ji-qu-44"
          :aria-label="huoQuFanYi('caidan', 'tongZhi')"
          @click="jinRuTongZhi"
        >
          <span class="tongzhi-tubiao" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
              <path d="M10 21h4" />
            </svg>
          </span>
          <span v-if="通知仓库.weiDuShu > 0" class="tongzhi-badge">{{ xianShiTongZhiShu }}</span>
        </button>
        <span
          v-if="元素可见('banBen')"
          data-ding-lan-yuan="banBen"
          class="banben-wenben"
          :aria-label="`${huoQuFanYi('caidan', 'banBenHao')} ${banBenHao}`"
          >{{ banBenHao }}</span
        >
        <button
          ref="yongHuChuFaQi"
          type="button"
          class="yonghu-xuanxiang dian-ji-qu-44"
          data-ding-lan-yuan="yongHu"
          aria-hidden="false"
          tabindex="0"
          :aria-expanded="yongHuCaiDanZhanKai"
          :aria-controls="yongHuCaiDanId"
          :aria-haspopup="用户仓库.dangQianYongHu ? 'menu' : undefined"
          :aria-label="huoQuFanYi('caidan', 'zhangHaoSheZhi')"
          :title="xianShiNiCheng"
          @click="dianJiYongHuQuYu"
          @keydown="yongHuChuFaQiJianPan"
        >
          <span class="yonghu-xiao-wei">
            <TouXiang :tou-xiang="touXiangDiZhi" :mo-ren-zi="xianShiNiCheng.slice(0, 1)" />
          </span>
          <span class="yonghu-mingcheng">{{ xianShiNiCheng }}</span>
          <span
            v-if="用户仓库.dangQianYongHu"
            class="zhankai-jiantou"
            :class="{ xuanzhuan: yongHuCaiDanZhanKai }"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>

    <component
      :is="协议模态框"
      :xian-shi="xieYiXianShi"
      :lei-xing="xieYiLeiXing"
      @guan-bi="xieYiXianShi = false"
    />

    <Teleport to="body">
      <Transition name="yonghu-caidan-guodu" :duration="{ enter: 220, leave: 160 }">
        <div
          v-if="yongHuCaiDanZhanKai && 用户仓库.dangQianYongHu"
          :id="yongHuCaiDanId"
          ref="yongHuFuCeng"
          class="yonghu-caidan-fuceng"
          role="menu"
          :aria-label="huoQuFanYi('caidan', 'zhangHaoFenZu')"
          :style="yongHuFuCengYangShi"
          tabindex="-1"
          @pointerdown.stop
          @keydown="yongHuCaiDanJianPan"
        >
          <div
            ref="yongHuGunDongQu"
            class="caidan-gundong-qu"
            role="group"
            :aria-label="huoQuFanYi('caidan', 'zhangHaoFenZu')"
            tabindex="0"
            @scroll.passive="yongHuGunDongTiao.同步()"
            @keydown="caidanGunDongJianPan"
          >
            <div class="yonghu-caidan-tou">
              <button
                type="button"
                class="yonghu-caidan-ziliao"
                role="menuitem"
                :aria-label="`${huoQuFanYi('caidan', 'zhangHaoSheZhi')} ${xianShiNiCheng}`"
                @click="tiaoZhuanZhangHao('tou-xiang')"
              >
                <span class="ziliao-wei">
                  <TouXiang :tou-xiang="touXiangDiZhi" :mo-ren-zi="xianShiNiCheng.slice(0, 1)" />
                </span>
                <span class="ziliao-wenzi">
                  <span class="ziliao-mingcheng">{{ xianShiNiCheng }}</span>
                  <span class="ziliao-qianming">{{ qianMingYuLan || huoQuFanYi('haoYou', 'zanWuQianMing') }}</span>
                </span>
                <span class="ziliao-jinru" aria-hidden="true">›</span>
              </button>
            </div>
            <div role="group" :aria-label="huoQuFanYi('caidan', 'zhangHaoFenZu')">
              <button type="button" role="menuitem" class="yonghu-caidan-xiangmu" @click="jinRuZhangHaoAnQuan">
                {{ huoQuFanYi('caidan', 'zhangHaoSheZhi') }}
              </button>
              <button type="button" role="menuitem" class="yonghu-caidan-xiangmu" @click="jinRuZhanJi">
                {{ huoQuFanYi('caidan', 'guoWangZhanJi') }}
              </button>
              <button type="button" role="menuitem" class="yonghu-caidan-xiangmu" @click="jinRuHaoYou">
                {{ huoQuFanYi('caidan', 'haoYou') }}
              </button>
            </div>
            <button type="button" role="menuitem" class="yonghu-caidan-xiangmu yonghu-caidan-tuichu" @click="zhiXingTuiChu">
              {{ huoQuFanYi('caidan', 'tuiChuDengLu') }}
            </button>
          </div>
          <div ref="yongHuGunDongGuiDao" class="caidan-gundong-guidao" aria-hidden="true">
            <div
              ref="yongHuGunDongHuaKuai"
              class="caidan-gundong-huakuai"
              @pointerdown.prevent.stop="yongHuGunDongTiao.开始拖动($event)"
              @pointermove="yongHuGunDongTiao.拖动中($event)"
              @pointerup="yongHuGunDongTiao.结束拖动($event)"
              @pointercancel="yongHuGunDongTiao.结束拖动($event)"
            />
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="qita-caidan-guodu" :duration="{ enter: 200, leave: 160 }">
        <div
          v-if="qitaCaiDanZhanKai"
          :id="qitaCaiDanId"
          ref="qitaFuCeng"
          class="qita-caidan-fuceng"
          role="menu"
          :aria-label="huoQuFanYi('caidan', 'gengDuo')"
          :style="qitaFuCengYangShi"
          tabindex="-1"
          @pointerdown.stop
          @keydown="qitaCaiDanJianPan"
        >
          <div
            ref="qitaGunDongQu"
            class="caidan-gundong-qu"
            role="group"
            :aria-label="huoQuFanYi('caidan', 'gengDuo')"
            tabindex="0"
            @scroll.passive="qitaGunDongTiao.同步()"
            @keydown="caidanGunDongJianPan"
          >
            <template v-if="收入更多('fanHui') || 收入更多('zhuYe') || 收入更多('cheXiao')">
              <button
                v-if="收入更多('fanHui')"
                type="button"
                role="menuitem"
                class="qita-caidan-xiangmu fanhui-anniu"
                data-testid="qita-caidan-fan-hui"
                :aria-label="huoQuFanYi('caidan', 'fanHui')"
                @click="fanHuiShangYiYe"
              >
                <span class="qita-caidan-tubiao" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </span>
                <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'fanHui') }}</span>
              </button>
              <button
                v-if="收入更多('zhuYe')"
                type="button"
                role="menuitem"
                class="qita-caidan-xiangmu zhuye-anniu"
                data-testid="qita-caidan-zhu-ye"
                :aria-label="huoQuFanYi('caidan', 'zhuYe')"
                @click="fanHuiShouYe"
              >
                <span class="qita-caidan-tubiao" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 11.5 12 4l8 7.5" />
                    <path d="M6 10.5V20h12v-9.5" />
                  </svg>
                </span>
                <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'zhuYe') }}</span>
              </button>
              <button
                v-if="收入更多('cheXiao')"
                type="button"
                role="menuitem"
                class="qita-caidan-xiangmu chexiao-anniu"
                data-testid="qita-caidan-che-xiao"
                :disabled="!可撤销"
                :aria-disabled="!可撤销"
                :aria-label="huoQuFanYi('caidan', 'cheXiao')"
                @click="撤销上一步"
              >
                <span class="qita-caidan-tubiao" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
                <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'cheXiao') }}</span>
              </button>
            </template>
            <button
              v-if="收入更多('junShi')"
              type="button"
              role="menuitem"
              class="qita-caidan-xiangmu"
              data-testid="qita-caidan-jun-shi"
              :aria-label="huoQuFanYi('caidan', 'junShiZhiDao')"
              @click="tongZhiJunShiZhiDao"
            >
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 2l2.4 5.4L20 9l-4 3.9.9 5.6L12 15.9 7.1 18.5 8 12.9 4 9l5.6-1.6z" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'junShiZhiDao') }}</span>
            </button>
            <button
              v-if="收入更多('zhuTi')"
              type="button"
              role="menuitem"
              class="qita-caidan-xiangmu"
              data-testid="qita-caidan-zhu-ti"
              :aria-label="zhutiAnNiuBiaoTi"
              @click="qieHuanZhuti"
            >
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ zhutiAnNiuBiaoTi }}</span>
            </button>
            <button
              v-if="收入更多('tongZhi')"
              type="button"
              role="menuitem"
              class="qita-caidan-xiangmu"
              data-testid="qita-caidan-tong-zhi"
              @click="jinRuTongZhi"
            >
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                  <path d="M10 21h4" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'tongZhi') }}</span>
              <span v-if="通知仓库.weiDuShu > 0" class="qita-caidan-shu">{{ xianShiTongZhiShu }}</span>
            </button>
            <button
              v-if="收入更多('yuShui')"
              type="button"
              role="menuitem"
              class="qita-caidan-xiangmu qita-caidan-xiangmu--yu-shui"
              :aria-pressed="设置仓库.zhuYeBeiJingYuShui"
              :aria-label="huoQuFanYi('caidan', 'qieHuanYuShuiZhuangTai')"
              data-testid="qita-caidan-zhu-ye-yu-shui"
              @click="qieHuanZhuYeYuShui"
            >
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M7 15a4 4 0 0 1 .6-7.96A5.5 5.5 0 0 1 18.3 9.5 3.5 3.5 0 0 1 18 16H7Z" />
                  <path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'qieHuanYuShuiZhuangTai') }}</span>
            </button>
            <button
              v-if="收入更多('shengYin')"
              type="button"
              role="menuitem"
              class="qita-caidan-xiangmu"
              data-testid="qita-caidan-sheng-yin"
              :aria-label="huoQuFanYi('sheZhi', 'shengYinBiaoTi')"
              @click="jinRuShengYin"
            >
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 10v4h4l5 4V6L8 10H4Z" />
                  <path d="M16 9a4 4 0 0 1 0 6" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ huoQuFanYi('sheZhi', 'shengYinBiaoTi') }}</span>
            </button>
            <button
              v-if="收入更多('fanKui')"
              type="button"
              role="menuitem"
              class="qita-caidan-xiangmu"
              data-testid="qita-caidan-fan-kui"
              :aria-label="huoQuFanYi('caidan', 'fanKui')"
              @click="daKaiFanKui"
            >
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-4 3V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5Z" />
                  <path d="M12 8.5v3.5M12 14.5h.01" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'fanKui') }}</span>
            </button>
            <div v-if="收入更多('banBen')" class="qita-caidan-banben" data-testid="qita-caidan-ban-ben">
              {{ huoQuFanYi('caidan', 'banBenHao') }} {{ banBenHao }}
            </div>
            <button type="button" role="menuitem" class="qita-caidan-xiangmu" @click="daKaiXieYi('yongHuXieYi')">
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M7 3h7l4 4v14H7z" />
                  <path d="M14 3v4h4M10 12h5M10 16h5" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'yongHuXieYi') }}</span>
            </button>
            <button type="button" role="menuitem" class="qita-caidan-xiangmu" @click="daKaiXieYi('yinSiZhengCe')">
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" />
                  <path d="M9.5 12l1.8 1.8 3.4-3.6" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'yinSiZhengCe') }}</span>
            </button>
            <button
              v-if="用户仓库.令牌 && !用户仓库.dangQianYongHu"
              type="button"
              role="menuitem"
              class="qita-caidan-xiangmu qita-caidan-xiangmu--weixian"
              data-testid="qita-caidan-tui-chu"
              @click="zhiXingTuiChu"
            >
              <span class="qita-caidan-tubiao" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
                  <path d="M10 8l-4 4 4 4M6 12h9" />
                </svg>
              </span>
              <span class="qita-caidan-wenzi">{{ huoQuFanYi('caidan', 'tuiChuDengLu') }}</span>
            </button>
          </div>
          <div ref="qitaGunDongGuiDao" class="caidan-gundong-guidao" aria-hidden="true">
            <div
              ref="qitaGunDongHuaKuai"
              class="caidan-gundong-huakuai"
              @pointerdown.prevent.stop="qitaGunDongTiao.开始拖动($event)"
              @pointermove="qitaGunDongTiao.拖动中($event)"
              @pointerup="qitaGunDongTiao.结束拖动($event)"
              @pointercancel="qitaGunDongTiao.结束拖动($event)"
            />
          </div>
        </div>
      </Transition>
    </Teleport>
  </nav>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import { 使用认证表单仓库 } from '@/stores/认证表单'
import { 使用聊天仓库 } from '@/stores/聊天'
import { 使用会话标题仓库 } from '@/stores/会话标题'
import { 使用主题仓库, 浅色值 } from '@/stores/主题'
import { 使用通知仓库 } from '@/stores/通知'
import { huoQuFanYi } from '@/config/翻译表'
import { 刷新当前页面 } from '@/utils/页面刷新'
import { 使用浮层定位, 使用浮层关闭 } from '@/components/通用菜单.vue'
import { huoQuJunShiKaiGuan, laQuTeZhengKaiGuan, teZhengKaiGuanCuoWu } from '@/utils/TeZhengKaiGuan'
import { weiDuFengDing } from '@/utils/未读封顶'
import { DaoHangPeiZhi, yingYongBanBen } from '@/config/站点配置'
import {
  顶部菜单优先级表,
  取顶栏元素,
  type 顶栏元素项,
  type 顶栏所属,
  type 顶栏显示条件,
} from '@/config/顶部菜单优先级'
import { 使用反馈仓库 } from '@/stores/反馈'
import TouXiang from '@/components/头像.vue'
import 协议模态框 from '@/components/协议模态框.vue'

const 用户仓库 = 使用用户仓库()
const 设置仓库 = 使用用户设置仓库()
const 认证表单仓库 = 使用认证表单仓库()
const 聊天仓库 = 使用聊天仓库()
const 会话标题仓库 = 使用会话标题仓库()
const 主题仓库 = 使用主题仓库()
const 通知仓库 = 使用通知仓库()
const 反馈仓库 = 使用反馈仓库()
const router = useRouter()
const route = useRoute()

const yongHuCaiDanZhanKai = ref(false)
const qitaCaiDanZhanKai = ref(false)
let yongHuCaiDanCaoZuo = 0
let qitaCaiDanCaoZuo = 0
const xieYiXianShi = ref(false)
const xieYiLeiXing = ref<'yongHuXieYi' | 'yinSiZhengCe'>('yongHuXieYi')
const 可撤销 = ref(false)

const yongHuChuFaQi = ref<HTMLButtonElement | null>(null)
const qitaChuFaQi = ref<HTMLButtonElement | null>(null)
const yongHuFuCeng = ref<HTMLElement | null>(null)
const qitaFuCeng = ref<HTMLElement | null>(null)
const yongHuGunDongQu = ref<HTMLElement | null>(null)
const yongHuGunDongGuiDao = ref<HTMLElement | null>(null)
const yongHuGunDongHuaKuai = ref<HTMLElement | null>(null)
const qitaGunDongQu = ref<HTMLElement | null>(null)
const qitaGunDongGuiDao = ref<HTMLElement | null>(null)
const qitaGunDongHuaKuai = ref<HTMLElement | null>(null)

const yongHuCaiDanId = 'quanju-yonghu-caidan'
const qitaCaiDanId = 'quanju-qita-caidan'

const {
  位置: yongHuWeiZhi,
  计算: 计算YongHuWeiZhi,
  开始跟踪: 跟踪YongHuWeiZhi,
  结束跟踪: 停止YongHuWeiZhi,
} = 使用浮层定位(yongHuChuFaQi, yongHuFuCeng, {
  duiQi: 'you',
  jianGe: 8,
  zuiXiaoKuanDu: 240,
  zuiDaKuanDu: 300,
})

const {
  位置: qitaWeiZhi,
  计算: 计算QitaWeiZhi,
  开始跟踪: 跟踪QitaWeiZhi,
  结束跟踪: 停止QitaWeiZhi,
} = 使用浮层定位(qitaChuFaQi, qitaFuCeng, {
  duiQi: 'zuo',
  jianGe: 8,
  zuiXiaoKuanDu: 208,
  zuiDaKuanDu: 260,
})

const yongHuFuCengYangShi = computed(() => ({
  top: `${yongHuWeiZhi.value.top}px`,
  left: `${yongHuWeiZhi.value.left}px`,
  width: `${yongHuWeiZhi.value.kuanDu}px`,
  maxHeight: `${yongHuWeiZhi.value.zuiDaGaoDu}px`,
}))

const qitaFuCengYangShi = computed(() => ({
  top: `${qitaWeiZhi.value.top}px`,
  left: `${qitaWeiZhi.value.left}px`,
  width: `${qitaWeiZhi.value.kuanDu}px`,
  maxHeight: `${qitaWeiZhi.value.zuiDaGaoDu}px`,
}))

interface 菜单滚动条 {
  同步: () => void
  开始观察: () => void
  停止观察: () => void
  开始拖动: (shiJian: PointerEvent) => void
  拖动中: (shiJian: PointerEvent) => void
  结束拖动: (shiJian: PointerEvent) => void
}

const 滑块最小高 = 24

function 创建菜单滚动条(yuanSu: {
  外壳: Ref<HTMLElement | null>
  容器: Ref<HTMLElement | null>
  导轨: Ref<HTMLElement | null>
  滑块: Ref<HTMLElement | null>
}): 菜单滚动条 {
  let 滑块高 = 0
  let 可移动高 = 0
  let 溢出高 = 0
  let 拖动起点: { zuoBiaoY: number; gunDongDingBu: number } | null = null
  let 期望滚动顶 = 0
  let 尺寸观察器: ResizeObserver | null = null
  let 变化观察器: MutationObserver | null = null
  let 外壳观察器: MutationObserver | null = null
  let 帧号 = 0

  function 绘制(gunDongDingBu: number): void {
    const 滑块元素 = yuanSu.滑块.value
    if (!滑块元素 || 可移动高 <= 0 || 溢出高 <= 0) return
    滑块元素.style.transform = `translateY(${Math.round((gunDongDingBu / 溢出高) * 可移动高)}px)`
  }

  function 同步(): void {
    const 滚动区 = yuanSu.容器.value
    const 导轨元素 = yuanSu.导轨.value
    const 滑块元素 = yuanSu.滑块.value
    if (!滚动区 || !导轨元素 || !滑块元素) return
    const 可见高 = 滚动区.clientHeight
    const 内容高 = 滚动区.scrollHeight
    期望滚动顶 = 滚动区.scrollTop
    导轨元素.style.display = ''
    const 轨道高 = 导轨元素.clientHeight
    if (可见高 <= 0 || 轨道高 <= 0 || 内容高 - 可见高 <= 1) {
      溢出高 = 0
      可移动高 = 0
      滑块高 = 0
      导轨元素.style.display = 'none'
      滑块元素.style.display = 'none'
      return
    }
    溢出高 = 内容高 - 可见高
    导轨元素.style.display = ''
    滑块元素.style.display = ''
    滑块高 = Math.min(轨道高, Math.max(滑块最小高, Math.round(轨道高 * (可见高 / 内容高))))
    可移动高 = Math.max(0, 轨道高 - 滑块高)
    滑块元素.style.height = `${滑块高}px`
    绘制(滚动区.scrollTop)
  }

  function 排队同步(): void {
    if (帧号) return
    帧号 = requestAnimationFrame(() => {
      帧号 = 0
      同步()
    })
  }

  function 开始拖动(shiJian: PointerEvent): void {
    const 滚动区 = yuanSu.容器.value
    const 滑块元素 = yuanSu.滑块.value
    if (!滚动区 || !滑块元素 || 可移动高 <= 0 || 溢出高 <= 0) return
    滑块元素.setPointerCapture?.(shiJian.pointerId)
    拖动起点 = { zuoBiaoY: shiJian.clientY, gunDongDingBu: 滚动区.scrollTop }
  }

  function 拖动中(shiJian: PointerEvent): void {
    const 滚动区 = yuanSu.容器.value
    if (!拖动起点 || !滚动区 || 可移动高 <= 0 || 溢出高 <= 0) return
    滚动区.scrollTop =
      拖动起点.gunDongDingBu + ((shiJian.clientY - 拖动起点.zuoBiaoY) / 可移动高) * 溢出高
    期望滚动顶 = 滚动区.scrollTop
    绘制(滚动区.scrollTop)
  }

  function 修正滚动顶(): void {
    const 滚动区 = yuanSu.容器.value
    if (!滚动区) return
    if (滚动区.scrollTop !== 期望滚动顶) 滚动区.scrollTop = 期望滚动顶
  }

  function 结束拖动(shiJian: PointerEvent): void {
    拖动起点 = null
    const 滑块元素 = yuanSu.滑块.value
    if (滑块元素?.hasPointerCapture?.(shiJian.pointerId)) 滑块元素.releasePointerCapture(shiJian.pointerId)
    同步()
  }

  function 停止观察(): void {
    if (尺寸观察器) {
      尺寸观察器.disconnect()
      尺寸观察器 = null
    }
    if (变化观察器) {
      变化观察器.disconnect()
      变化观察器 = null
    }
    if (外壳观察器) {
      外壳观察器.disconnect()
      外壳观察器 = null
    }
    window.removeEventListener('resize', 排队同步)
    if (帧号) {
      cancelAnimationFrame(帧号)
      帧号 = 0
    }
  }

  function 开始观察(): void {
    停止观察()
    const 滚动区 = yuanSu.容器.value
    if (!滚动区) return
    if (typeof ResizeObserver !== 'undefined') {
      尺寸观察器 = new ResizeObserver(排队同步)
      尺寸观察器.observe(滚动区)
      for (const 子元素 of Array.from(滚动区.children)) 尺寸观察器.observe(子元素)
    }
    if (typeof MutationObserver !== 'undefined') {
      变化观察器 = new MutationObserver(排队同步)
      变化观察器.observe(滚动区, { childList: true, subtree: true, characterData: true })
      const 外壳元素 = yuanSu.外壳.value
      if (外壳元素) {
        外壳观察器 = new MutationObserver(修正滚动顶)
        外壳观察器.observe(外壳元素, { attributes: true, attributeFilter: ['style'] })
      }
    }
    window.addEventListener('resize', 排队同步)
    同步()
    排队同步()
  }

  return { 同步, 开始观察, 停止观察, 开始拖动, 拖动中, 结束拖动 }
}

const yongHuGunDongTiao = 创建菜单滚动条({
  外壳: yongHuFuCeng,
  容器: yongHuGunDongQu,
  导轨: yongHuGunDongGuiDao,
  滑块: yongHuGunDongHuaKuai,
})

const qitaGunDongTiao = 创建菜单滚动条({
  外壳: qitaFuCeng,
  容器: qitaGunDongQu,
  导轨: qitaGunDongGuiDao,
  滑块: qitaGunDongHuaKuai,
})

const banBenHao = yingYongBanBen

const xianShiNiCheng = computed(() => {
  if (用户仓库.dangQianYongHu && 用户仓库.mingChengKeJian) {
    return (
      用户仓库.dangQianYongHu.ni_cheng ||
      用户仓库.dangQianYongHu.yong_hu_ming ||
      huoQuFanYi('caidan', 'yongHu')
    )
  }
  return huoQuFanYi('caidan', 'weiDengLu')
})

const 导航三钮可见 = computed(() => route.name !== 'dengLu')

const shiLiaoTianYe = computed(() => route.name === 'liaoTian')
const shiHaoYouLiaoTian = computed(() => route.name === 'haoYouLiaoTian')
const shiLiaoTianLei = computed(() => shiLiaoTianYe.value || shiHaoYouLiaoTian.value)
const shiYongCaoDiBeiJing = computed(() => route.name !== undefined && !shiLiaoTianLei.value)
const junShiKaiQi = computed(() => huoQuJunShiKaiGuan())
const junShiKeYong = computed(
  () => shiLiaoTianYe.value && !!聊天仓库.jiaoSeXinXi && junShiKaiQi.value,
)
const 错误条可见 = computed(
  () =>
    shiLiaoTianYe.value &&
    !!聊天仓库.jiaoSeXinXi &&
    junShiKaiQi.value &&
    !!teZhengKaiGuanCuoWu.value,
)
const xianShiJiaoSeMing = computed(
  () => 聊天仓库.jiaoSeXinXi?.wei_xin_ming || huoQuFanYi('liaoTian', 'duiFang'),
)

const xianShiHuiHuaMing = computed(() => {
  if (shiLiaoTianYe.value) {
    return 聊天仓库.jiaoSeXinXi ? xianShiJiaoSeMing.value : ''
  }
  if (shiHaoYouLiaoTian.value) {
    return 会话标题仓库.biaoTi || huoQuFanYi('yeMianBiaoTi', 'haoYouLiaoTian')
  }
  return ''
})

const xianShiDuiFangShuRu = computed(
  () => shiLiaoTianYe.value && !!聊天仓库.jiaoSeXinXi && 聊天仓库.zhengZaiShuRu,
)
const duiFangShuRuWenAn = computed(() => huoQuFanYi('liaoTian', 'duiFangZhengZaiShuRu'))

const xianShiTongZhiShu = computed(() => weiDuFengDing(通知仓库.weiDuShu))

const zhutiAnNiuBiaoTi = computed(() => {
  return 主题仓库.dangQianZhuti === 浅色值
    ? huoQuFanYi('caidan', 'qieHuanShenSe')
    : huoQuFanYi('caidan', 'qieHuanQianSe')
})


function 焦点XiangMu(rongQi: HTMLElement | null, muBiao: number | 'shou' | 'wei'): void {
  if (!rongQi) return
  const xiangMu = Array.from(rongQi.querySelectorAll<HTMLElement>('[role="menuitem"]'))
  if (!xiangMu.length) return
  const suoYin =
    muBiao === 'shou'
      ? 0
      : muBiao === 'wei'
        ? xiangMu.length - 1
        : ((muBiao % xiangMu.length) + xiangMu.length) % xiangMu.length
  xiangMu[suoYin].focus()
}

function 当前XiangMuSuoYin(rongQi: HTMLElement | null): number {
  if (!rongQi) return -1
  const xiangMu = Array.from(rongQi.querySelectorAll<HTMLElement>('[role="menuitem"]'))
  return xiangMu.indexOf(document.activeElement as HTMLElement)
}

async function 打开YongHuCaiDan(jianPanJinRu: boolean): Promise<void> {
  if (!用户仓库.dangQianYongHu || yongHuCaiDanZhanKai.value) return
  const 本次操作 = ++yongHuCaiDanCaoZuo
  qitaCaiDanZhanKai.value = false
  yongHuCaiDanZhanKai.value = true
  await nextTick()
  if (shouNaYiXieZai || 本次操作 !== yongHuCaiDanCaoZuo || !yongHuCaiDanZhanKai.value) return
  计算YongHuWeiZhi()
  跟踪YongHuWeiZhi()
  await nextTick()
  if (shouNaYiXieZai || 本次操作 !== yongHuCaiDanCaoZuo || !yongHuCaiDanZhanKai.value) return
  yongHuGunDongTiao.开始观察()
  if (jianPanJinRu) 焦点XiangMu(yongHuFuCeng.value, 'shou')
  else yongHuFuCeng.value?.focus()
}

function 关闭YongHuCaiDan(fanHuiJiaoDian: boolean): void {
  yongHuCaiDanCaoZuo += 1
  if (!yongHuCaiDanZhanKai.value) return
  yongHuCaiDanZhanKai.value = false
  停止YongHuWeiZhi()
  yongHuGunDongTiao.停止观察()
  if (fanHuiJiaoDian) void nextTick(() => yongHuChuFaQi.value?.focus())
}

async function 打开QitaCaiDan(jianPanJinRu: boolean): Promise<void> {
  if (qitaCaiDanZhanKai.value) return
  const 本次操作 = ++qitaCaiDanCaoZuo
  yongHuCaiDanZhanKai.value = false
  qitaCaiDanZhanKai.value = true
  await nextTick()
  if (shouNaYiXieZai || 本次操作 !== qitaCaiDanCaoZuo || !qitaCaiDanZhanKai.value) return
  计算QitaWeiZhi()
  跟踪QitaWeiZhi()
  await nextTick()
  if (shouNaYiXieZai || 本次操作 !== qitaCaiDanCaoZuo || !qitaCaiDanZhanKai.value) return
  qitaGunDongTiao.开始观察()
  if (jianPanJinRu) 焦点XiangMu(qitaFuCeng.value, 'shou')
  else qitaFuCeng.value?.focus()
}

function 关闭QitaCaiDan(fanHuiJiaoDian: boolean): void {
  qitaCaiDanCaoZuo += 1
  if (!qitaCaiDanZhanKai.value) return
  qitaCaiDanZhanKai.value = false
  停止QitaWeiZhi()
  qitaGunDongTiao.停止观察()
  if (fanHuiJiaoDian) void nextTick(() => qitaChuFaQi.value?.focus())
}

function dianJiYongHuQuYu(): void {
  if (!用户仓库.dangQianYongHu) {
    jinRuDengLu()
    return
  }
  if (yongHuCaiDanZhanKai.value) 关闭YongHuCaiDan(true)
  else void 打开YongHuCaiDan(false)
}

function qieHuanQitaCaiDan(): void {
  if (qitaCaiDanZhanKai.value) 关闭QitaCaiDan(true)
  else void 打开QitaCaiDan(false)
}

function yongHuChuFaQiJianPan(shiJian: KeyboardEvent): void {
  if (!用户仓库.dangQianYongHu) return
  if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(shiJian.key)) return
  shiJian.preventDefault()
  if (!yongHuCaiDanZhanKai.value) void 打开YongHuCaiDan(true)
  else 焦点XiangMu(yongHuFuCeng.value, shiJian.key === 'ArrowUp' ? 'wei' : 'shou')
}

function qitaChuFaQiJianPan(shiJian: KeyboardEvent): void {
  if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(shiJian.key)) return
  shiJian.preventDefault()
  if (!qitaCaiDanZhanKai.value) void 打开QitaCaiDan(true)
  else 焦点XiangMu(qitaFuCeng.value, shiJian.key === 'ArrowUp' ? 'wei' : 'shou')
}

function chuLiCaiDanJianPan(
  shiJian: KeyboardEvent,
  rongQi: HTMLElement | null,
  guanBi: (fanHuiJiaoDian: boolean) => void,
): void {
  const suoYin = 当前XiangMuSuoYin(rongQi)
  switch (shiJian.key) {
    case 'ArrowDown':
      shiJian.preventDefault()
      焦点XiangMu(rongQi, suoYin < 0 ? 'shou' : suoYin + 1)
      break
    case 'ArrowUp':
      shiJian.preventDefault()
      焦点XiangMu(rongQi, suoYin < 0 ? 'wei' : suoYin - 1)
      break
    case 'Home':
      shiJian.preventDefault()
      焦点XiangMu(rongQi, 'shou')
      break
    case 'End':
      shiJian.preventDefault()
      焦点XiangMu(rongQi, 'wei')
      break
    case 'Escape':
      shiJian.preventDefault()
      shiJian.stopPropagation()
      guanBi(true)
      break
    case 'Tab':
      guanBi(false)
      break
    default:
      break
  }
}

function yongHuCaiDanJianPan(shiJian: KeyboardEvent): void {
  chuLiCaiDanJianPan(shiJian, yongHuFuCeng.value, 关闭YongHuCaiDan)
}

function qitaCaiDanJianPan(shiJian: KeyboardEvent): void {
  chuLiCaiDanJianPan(shiJian, qitaFuCeng.value, 关闭QitaCaiDan)
}

function caidanGunDongJianPan(shiJian: KeyboardEvent): void {
  if (shiJian.target !== shiJian.currentTarget) return
  const 滚动区 = shiJian.currentTarget as HTMLElement
  const 步进 = 44
  const 页高 = Math.max(步进, 滚动区.clientHeight - 步进)
  switch (shiJian.key) {
    case 'ArrowDown':
      滚动区.scrollTop += 步进
      break
    case 'ArrowUp':
      滚动区.scrollTop -= 步进
      break
    case 'PageDown':
      滚动区.scrollTop += 页高
      break
    case 'PageUp':
      滚动区.scrollTop -= 页高
      break
    case 'Home':
      滚动区.scrollTop = 0
      break
    case 'End':
      滚动区.scrollTop = 滚动区.scrollHeight
      break
    default:
      return
  }
  shiJian.preventDefault()
  shiJian.stopPropagation()
}

function qieHuanZhuti(): void {
  主题仓库.qieHuanZhuti(主题仓库.dangQianZhuti === 浅色值 ? '暗色' : 浅色值)
}

function daKaiXieYi(leiXing: 'yongHuXieYi' | 'yinSiZhengCe'): void {
  xieYiLeiXing.value = leiXing
  xieYiXianShi.value = true
  qitaCaiDanZhanKai.value = false
}

function jinRuTongZhi(): void {
  qitaCaiDanZhanKai.value = false
  router.push('/tong-zhi')
}

function jinRuDengLu(): void {
  router.push('/login').catch(() => {})
}

function fanHuiShangYiYe(): void {
  关闭QitaCaiDan(true)
  if (typeof window !== 'undefined' && window.history.length > 1) router.back()
  else router.replace('/')
}

function fanHuiShouYe(): void {
  关闭QitaCaiDan(true)
  if (route.name === 'zhuJieMian') {
    刷新当前页面()
    return
  }
  router.push('/')
}

function 撤销上一步(): void {
  if (!可撤销.value) return
  关闭QitaCaiDan(true)
  router.forward()
}

function 更新撤销可用性(): void {
  if (typeof window === 'undefined') {
    可撤销.value = false
    return
  }
  const 历史状态 = window.history.state as { forward?: unknown } | null
  可撤销.value = typeof 历史状态?.forward === 'string' && 历史状态.forward.length > 0
}

function tongZhiJunShiZhiDao(): void {
  关闭QitaCaiDan(false)
  window.dispatchEvent(new CustomEvent('junshi-zhankai'))
}

const chongShiTeZhengKaiGuan = ref(false)

const cuoTiaoTiShi = computed(() => {
  const 错 = teZhengKaiGuanCuoWu.value
  const 文 = [错?.yingXiang, 错?.xiaYiBu].filter((项) => typeof 项 === 'string' && 项).join(' ')
  return 文 || huoQuFanYi('caidan', 'junShiZhiDao')
})

async function chongShiKaiGuan(): Promise<void> {
  if (chongShiTeZhengKaiGuan.value) return
  chongShiTeZhengKaiGuan.value = true
  try {
    await laQuTeZhengKaiGuan()
  } finally {
    chongShiTeZhengKaiGuan.value = false
  }
}

function jinRuZhanJi(): void {
  qitaCaiDanZhanKai.value = false
  yongHuCaiDanZhanKai.value = false
  router.push('/guo-wang-zhan-ji')
}

function jinRuZhangHaoAnQuan(): void {
  tiaoZhuanZhangHao()
}

function tiaoZhuanZhangHao(maoDian?: string): void {
  qitaCaiDanZhanKai.value = false
  yongHuCaiDanZhanKai.value = false
  router.push(maoDian ? `/zhang-hao-an-quan#${maoDian}` : '/zhang-hao-an-quan')
}

const touXiangDiZhi = computed(() => 设置仓库.touXiang || 用户仓库.dangQianYongHu?.tou_xiang || null)
const qianMingYuLan = computed(() => 设置仓库.qianMing || 用户仓库.dangQianYongHu?.qian_ming || '')

function jinRuHaoYou(): void {
  qitaCaiDanZhanKai.value = false
  yongHuCaiDanZhanKai.value = false
  router.push('/hao-you')
}

function qieHuanZhuYeYuShui(): void {
  设置仓库.qieHuanZhuYeBeiJingYuShui(!设置仓库.zhuYeBeiJingYuShui)
}

function jinRuShengYin(): void {
  qitaCaiDanZhanKai.value = false
  yongHuCaiDanZhanKai.value = false
  router.push('/sheng-yin')
}

function daKaiFanKui(): void {
  qitaCaiDanZhanKai.value = false
  yongHuCaiDanZhanKai.value = false
  反馈仓库.daKaiFanKui()
}

function zhiXingTuiChu(): void {
  yongHuCaiDanZhanKai.value = false
  认证表单仓库.qingKongDengLuZhuCe()
  认证表单仓库.qingKongZiLiao()
  聊天仓库.qingKongZhuangTai()
  if (route.name === 'zhuJieMian') {
    用户仓库.qingQiuTuiChu()
  } else {
    用户仓库.tuiChuDengLu()
    router.push('/login')
  }
}

watch(yongHuCaiDanZhanKai, (zhanKai) => {
  if (!zhanKai) {
    yongHuCaiDanCaoZuo += 1
    停止YongHuWeiZhi()
    yongHuGunDongTiao.停止观察()
  }
})

watch(qitaCaiDanZhanKai, (zhanKai) => {
  if (!zhanKai) {
    qitaCaiDanCaoZuo += 1
    停止QitaWeiZhi()
    qitaGunDongTiao.停止观察()
  }
})

watch(
  () => route.name,
  () => {
    关闭YongHuCaiDan(false)
    关闭QitaCaiDan(false)
  },
)

watch(
  () => route.fullPath,
  更新撤销可用性,
  { immediate: true },
)

watch(
  () => 用户仓库.令牌,
  (lingPai) => {
    if (lingPai) {
      void 设置仓库.jiaZai()
      通知仓库.shuaXinTongZhiBiao()
      通知仓库.lianJieSocket()
    } else {
      关闭YongHuCaiDan(false)
      通知仓库.duanKaiSocket()
    }
  },
)

使用浮层关闭(yongHuFuCeng, yongHuChuFaQi, () => yongHuCaiDanZhanKai.value, 关闭YongHuCaiDan)
使用浮层关闭(qitaFuCeng, qitaChuFaQi, () => qitaCaiDanZhanKai.value, 关闭QitaCaiDan)

const caiDanNeiRongYuan = ref<HTMLElement | null>(null)
const 可见集 = ref<ReadonlySet<string>>(new Set(顶部菜单优先级表.map((项) => 项.标识)))
const 标题KuanDu = ref<number>(DaoHangPeiZhi.biaoTiShouNaKuanDu)

let shouNaGuanCha: ResizeObserver | null = null
let shouNaZhen: number | null = null
let shouNaYiXieZai = false

const 条件判定: Record<顶栏显示条件, () => boolean> = {
  wuTiaoJian: () => true,
  yiDengLu: () => !!用户仓库.dangQianYongHu,
  feiDengLuYe: () => 导航三钮可见.value,
  youHuiHuaMing: () => !!xianShiHuiHuaMing.value,
  liaoTianJunShi: () => junShiKeYong.value,
  liaoTianJunShiCuoWu: () => 错误条可见.value,
  youCaoDiBeiJing: () => shiYongCaoDiBeiJing.value,
}

function 条件成立(项: 顶栏元素项): boolean {
  return 条件判定[项.条件]()
}

function 元素可见(标识: string): boolean {
  const 项 = 取顶栏元素(标识)
  return !!项 && 可见集.value.has(标识) && 条件成立(项)
}

function 收入更多(标识: string): boolean {
  const 项 = 取顶栏元素(标识)
  return !!项 && 条件成立(项) && !可见集.value.has(标识)
}

const ceLiangHuanCun = new Map<string, number>()

function 取需宽(选择器: string, yuSuan: number): number {
  const 元素 = caiDanNeiRongYuan.value?.querySelector<HTMLElement>(选择器)
  if (元素) {
    const kuanDu = 元素.getBoundingClientRect().width
    if (kuanDu > 0) {
      ceLiangHuanCun.set(选择器, kuanDu)
      return kuanDu
    }
  }
  return ceLiangHuanCun.get(选择器) ?? yuSuan
}

const 标题探针类名 = 'jiaose-mingcheng-caidan-biaozhun-kuan'
let 标题CeLiang: { wenBen: string; kuan: number } | null = null

function 量标题自然宽(): number {
  const 元素 = caiDanNeiRongYuan.value?.querySelector<HTMLElement>('.jiaose-mingcheng-caidan')
  const 文 = 元素?.textContent?.trim() ?? ''
  if (!元素 || !文 || typeof document === 'undefined') return 0
  if (标题CeLiang?.wenBen === 文) return 标题CeLiang.kuan
  const 样式 = getComputedStyle(元素)
  const 探针 = document.createElement('span')
  探针.className = 标题探针类名
  探针.textContent = 文
  探针.style.cssText = [
    'position:fixed',
    'left:-10000px',
    'top:0',
    'visibility:hidden',
    'pointer-events:none',
    'white-space:nowrap',
    'word-break:normal',
    `font-family:${样式.fontFamily}`,
    `font-size:${样式.fontSize}`,
    `font-weight:${样式.fontWeight}`,
    `letter-spacing:${样式.letterSpacing}`,
  ].join(';')
  document.body.appendChild(探针)
  const 宽 = 探针.getBoundingClientRect().width
  探针.remove()
  标题CeLiang = { wenBen: 文, kuan: 宽 }
  return 宽
}

function 标题需求宽(): number {
  if (!xianShiHuiHuaMing.value) return 0
  return Math.min(
    DaoHangPeiZhi.biaoTiShouNaKuanDu,
    Math.max(DaoHangPeiZhi.biaoTiZuiXiaoKuanDu, 量标题自然宽()),
  )
}

function 计算可用宽(): number {
  const 元素 = caiDanNeiRongYuan.value
  if (!元素 || 元素.clientWidth <= 0) return 0
  const 样式 = getComputedStyle(元素)
  const 内边距 = (parseFloat(样式.paddingLeft) || 0) + (parseFloat(样式.paddingRight) || 0)
  return 元素.clientWidth - 内边距
}

function 读取间距(选择器: string, 兜底: number): number {
  const 元素 = caiDanNeiRongYuan.value?.querySelector<HTMLElement>(选择器)
  if (!元素 || typeof getComputedStyle !== 'function') return 兜底
  const 值 = Number.parseFloat(getComputedStyle(元素).columnGap)
  return Number.isFinite(值) ? 值 : 兜底
}

interface 装填结果 {
  标识: string[]
  宽: number
}

function 装填侧栏(所属: 顶栏所属, 容宽: number, 间距: number): 装填结果 {
  const 候选 = 顶部菜单优先级表
    .filter((项) => 项.所属 === 所属 && 条件成立(项))
    .sort((甲, 乙) => 甲.编号 - 乙.编号)
  const 入栈: string[] = []
  let 宽 = 0
  for (const 项 of 候选) {
    const 项宽 = 取需宽(项.选择器, 项.预算宽)
    const 加后 = 入栈.length === 0 ? 项宽 : 宽 + 间距 + 项宽
    if (项.常驻 || 加后 <= 容宽) {
      入栈.push(项.标识)
      宽 = 加后
    }
  }
  return { 标识: 入栈, 宽 }
}

function 计算标题宽(余宽: number): number {
  const 可给 = 余宽 - DaoHangPeiZhi.biaoTiYuLiang
  if (可给 >= DaoHangPeiZhi.biaoTiZuiXiaoKuanDu) {
    return Math.min(DaoHangPeiZhi.biaoTiShouNaKuanDu, 可给)
  }
  return DaoHangPeiZhi.biaoTiZuiXiaoKuanDu
}

function 当前焦点标识(): string | null {
  const 活动元素 = document.activeElement as HTMLElement | null
  if (!活动元素 || !caiDanNeiRongYuan.value?.contains(活动元素)) return null
  return 活动元素.dataset.dingLanYuan ?? null
}

function 重算收纳(): void {
  if (shouNaYiXieZai) return
  const 可用宽 = 计算可用宽()
  if (可用宽 <= 0) return
  const 列间距 = 读取间距('.caidan-neirong', DaoHangPeiZhi.lieJianGe)
  const 组间距 = 读取间距('.caidan-zuo', DaoHangPeiZhi.neiJianGe)
  const 标题目标 = 标题需求宽()
  const 侧容宽 = Math.max(0, (可用宽 - 列间距 * 2 - 标题目标) / 2)
  let 左 = 装填侧栏('左', 侧容宽, 组间距)
  let 右 = 装填侧栏('右', 侧容宽, 组间距)
  let 余宽 = 可用宽 - 列间距 * 2 - Math.max(左.宽, 右.宽) * 2
  let 标题可留 = 标题目标 > 0 && 余宽 > 0
  if (!标题可留 && 标题目标 > 0) {
    const 空侧容宽 = Math.max(0, (可用宽 - 列间距 * 2) / 2)
    左 = 装填侧栏('左', 空侧容宽, 组间距)
    右 = 装填侧栏('右', 空侧容宽, 组间距)
    余宽 = 可用宽 - 列间距 * 2 - Math.max(左.宽, 右.宽) * 2
  }
  const 新可见 = new Set([...左.标识, ...右.标识])
  if (标题可留) 新可见.add('biaoTi')
  const 焦点标识 = 当前焦点标识()
  可见集.value = 新可见
  标题KuanDu.value = 标题可留 ? 计算标题宽(余宽) : 0
  if (焦点标识 && !新可见.has(焦点标识)) void nextTick(() => qitaChuFaQi.value?.focus())
}

function paiDingShiCeLiang(): void {
  if (shouNaYiXieZai) return
  if (shouNaZhen !== null) return
  shouNaZhen = requestAnimationFrame(() => {
    shouNaZhen = null
    重算收纳()
  })
}

watch(
  [
    xianShiHuiHuaMing,
    xianShiDuiFangShuRu,
    duiFangShuRuWenAn,
    xianShiNiCheng,
    junShiKeYong,
    导航三钮可见,
    shiYongCaoDiBeiJing,
    teZhengKaiGuanCuoWu,
    () => !!用户仓库.dangQianYongHu,
  ],
  paiDingShiCeLiang,
)

onMounted(() => {
  if (用户仓库.令牌 && !设置仓库.yiJiaZai) void 设置仓库.jiaZai()
  if (用户仓库.令牌) {
    通知仓库.shuaXinTongZhiBiao()
    通知仓库.lianJieSocket()
  }
  window.addEventListener('popstate', 更新撤销可用性)
  更新撤销可用性()
  if (typeof ResizeObserver !== 'undefined' && caiDanNeiRongYuan.value) {
    shouNaGuanCha = new ResizeObserver(paiDingShiCeLiang)
    shouNaGuanCha.observe(caiDanNeiRongYuan.value)
  }
  window.addEventListener('resize', paiDingShiCeLiang)
  重算收纳()
  paiDingShiCeLiang()
})

onBeforeUnmount(() => {
  shouNaYiXieZai = true
  yongHuCaiDanCaoZuo += 1
  qitaCaiDanCaoZuo += 1
  if (shouNaGuanCha) {
    shouNaGuanCha.disconnect()
    shouNaGuanCha = null
  }
  if (shouNaZhen !== null) {
    cancelAnimationFrame(shouNaZhen)
    shouNaZhen = null
  }
  window.removeEventListener('resize', paiDingShiCeLiang)
  window.removeEventListener('popstate', 更新撤销可用性)
  通知仓库.duanKaiSocket()
  yongHuGunDongTiao.停止观察()
  qitaGunDongTiao.停止观察()
})
</script>

<style scoped>
:where(.quanju-caidan) {
  --daohanglan-anniu-chi: 36px;
  --liaotian-biaoti-kuan: 260px;
}

.quanju-caidan {
  position: relative;
  width: 100%;
  flex-shrink: 0;
  z-index: 100;
  height: var(--daohanglan-gao-du);
  min-height: var(--daohanglan-gao-du);
  background: var(--daohanglan-beijing);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--daohanglan-xiabiankuang);
  box-shadow: var(--daohanglan-yinying);
  padding-top: var(--anquan-quyu-shang);
}

.caidan-neirong {
  max-width: 1200px;
  margin: 0 auto;
  height: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--jiange-12);
  padding: 0 calc(var(--jiange-zhong) + var(--jiange-4));
}

.caidan-zuo,
.caidan-zhong,
.caidan-you {
  display: flex;
  align-items: center;
  min-width: 0;
}

.junshi-kaiGuanWeiQueRen {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--daohanglan-anniu-chi);
  height: var(--daohanglan-anniu-chi);
  flex: none;
  padding: 0;
  border: var(--shuru-kuang-biankuang) solid var(--cuowu-yanse);
  border-radius: var(--yuanjiao-xiao);
  background: color-mix(in srgb, var(--cuowu-yanse) 24%, transparent);
  color: var(--cuowu-yanse);
  font-size: var(--ziti-zhong);
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  transition: background var(--moshi-kapian-dong-xiao) var(--quxian-biao-zhun);
}

.junshi-kaiGuanWeiQueRen:hover {
  background: color-mix(in srgb, var(--cuowu-yanse) 36%, transparent);
}

.caidan-zuo {
  justify-content: flex-start;
  gap: var(--jiange-xiao);
}

.fanhui-anniu,
.zhuye-anniu,
.chexiao-anniu {
  width: var(--daohanglan-anniu-chi);
  height: var(--daohanglan-anniu-chi);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--daohanglan-wenben);
  background: transparent;
  border: none;
  border-radius: var(--yuanjiao-xiao);
  cursor: pointer;
  transition: background 0.2s ease;
}

.fanhui-anniu:hover,
.zhuye-anniu:hover,
.chexiao-anniu:not(:disabled):hover {
  background: var(--daohanglan-zhongbeijing);
}

.fanhui-jiantou,
.zhuye-tubiao,
.chexiao-jiantou {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.fanhui-jiantou svg,
.zhuye-tubiao svg,
.chexiao-jiantou svg,
.qita-tubiao svg {
  width: var(--daohanglan-tubiao-chi);
  height: var(--daohanglan-tubiao-chi);
}

.chexiao-anniu:disabled {
  color: var(--daohanglan-ciwenben);
  cursor: not-allowed;
  opacity: 0.38;
}

.caidan-zhong {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-xiao);
  min-width: 0;
}

.caidan-you {
  justify-content: flex-end;
  gap: var(--jiange-xiao);
}

.yonghu-xuanxiang,
.qita-xuanxiang {
  display: flex;
  align-items: center;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.2s ease;
  flex-shrink: 0;
}

.yonghu-xuanxiang {
  gap: var(--jiange-xiao);
  padding: var(--jiange-6) var(--jiange-12);
  border-radius: 10px;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  flex-shrink: 1;
}

.yonghu-xuanxiang:hover,
.qita-xuanxiang:hover {
  background: var(--daohanglan-hover);
}

.yonghu-xuanxiang:focus-visible,
.qita-xuanxiang:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: calc(var(--jujiao-huan-pian-yi) * -1);
}

.yonghu-xiao-wei {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--touxiang-touming-beijing);
  flex-shrink: 0;
  font-size: 11px;
  color: var(--daohanglan-ciwenben);
  font-weight: 600;
}

.yonghu-mingcheng {
  font-size: 13px;
  font-weight: 600;
  color: var(--daohanglan-wenben);
  max-width: 120px;
  min-width: 0;
  flex: 0 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: opacity 0.4s ease;
}

.zhankai-jiantou {
  width: 0;
  height: 0;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-top: 5px solid var(--daohanglan-jiantou);
  transition: transform 0.2s ease;
  flex-shrink: 0;
}

.zhankai-jiantou.xuanzhuan {
  transform: rotate(180deg);
}

.jiaose-mingcheng-caidan {
  font-size: 14px;
  font-weight: 600;
  color: var(--daohanglan-qiangwenben);
  overflow: visible;
  white-space: normal;
  word-break: break-all;
  text-align: center;
  line-height: 1.15;
}

.liaotian-biaoti-zu {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--jiange-2);
  min-width: 0;
  max-width: var(--liaotian-biaoti-kuan);
  flex: 0 1 auto;
}

.jiaose-mingcheng-caidan {
  pointer-events: none;
}

.duifang-shuru-tishi {
  font-size: 11px;
  font-weight: 400;
  color: var(--daohanglan-ciwenben);
  line-height: 1.2;
  white-space: nowrap;
}

.bu-ke-xuan-ze {
  user-select: none;
  -webkit-user-select: none;
}

.zhuti-qiehuan-anniu,
.shengyin-anniu,
.yushui-anniu,
.fankui-anniu {
  width: var(--daohanglan-anniu-chi);
  height: var(--daohanglan-anniu-chi);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: var(--daohanglan-qianbeijing);
  border: 1px solid var(--daohanglan-qianbiankuang);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.shengyin-anniu:hover,
.yushui-anniu:hover,
.fankui-anniu:hover {
  background: var(--daohanglan-zhongbeijing);
}

.yushui-anniu[aria-pressed='true'] {
  background: var(--daohanglan-zhongbeijing);
  color: var(--daohanglan-qiangwenben);
}

.zhuti-qiehuan-anniu:hover {
  background: var(--daohanglan-zhongbeijing);
  transform: scale(1.05);
}

.zhuti-tubiao,
.tongzhi-tubiao,
.shengyin-tubiao,
.yushui-tubiao,
.fankui-tubiao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.zhuti-tubiao svg,
.tongzhi-tubiao svg,
.shengyin-tubiao svg,
.yushui-tubiao svg,
.fankui-tubiao svg {
  width: var(--daohanglan-tubiao-chi);
  height: var(--daohanglan-tubiao-chi);
}

.junshi-anniu {
  font-size: 13px;
  color: var(--yanse-qiangdiao);
  background: var(--junshi-anniu-beijing);
  border: none;
  cursor: pointer;
  padding: var(--jiange-6) calc(var(--jiange-12) + var(--jiange-2));
  border-radius: 8px;
  transition: all 0.2s ease;
  white-space: nowrap;
  font-weight: 500;
  flex-shrink: 0;
  margin-left: auto;
}

.junshi-anniu:hover {
  background: var(--junshi-anniu-hover-beijing);
}

.junshi-anniu.junshi-shou-qi {
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
  pointer-events: none;
}

.junshi-wenzi-duan {
  display: none;
}

.tongzhi-anniu {
  position: relative;
  width: var(--daohanglan-anniu-chi);
  height: var(--daohanglan-anniu-chi);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: var(--daohanglan-qianbeijing);
  border: 1px solid var(--daohanglan-qianbiankuang);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.tongzhi-anniu:hover {
  background: var(--daohanglan-zhongbeijing);
}

.tongzhi-badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 18px;
  height: 18px;
  padding: 0 var(--jiange-5);
  border-radius: 9px;
  background: var(--tongzhi-badge-beijing);
  color: var(--tongzhi-badge-wenben);
  font-size: 11px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
}

.banben-wenben {
  font-size: 12px;
  font-weight: 600;
  color: var(--daohanglan-ciwenben);
  padding: var(--jiange-4) var(--jiange-xiao);
  border-radius: 6px;
  background: var(--daohanglan-qianbeijing);
  border: 1px solid var(--daohanglan-qianbiankuang);
  flex-shrink: 0;
}

.qita-xuanxiang {
  width: var(--daohanglan-anniu-chi);
  height: var(--daohanglan-anniu-chi);
  justify-content: center;
  border-radius: 10px;
}

.qita-tubiao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--daohanglan-ciwenben);
}

.yonghu-caidan-fuceng {
  --quanju-yonghu-ceng: var(--ceng-caidan);
  position: fixed;
  z-index: var(--quanju-yonghu-ceng);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: var(--jiange-6);
  border: 1px solid var(--xiala-biankuang);
  border-radius: 14px;
  background: var(--xiala-beijing);
  color: var(--xiala-wenben);
  box-shadow: var(--xiala-yinying);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  transform-origin: top left;
  outline: none;
}

.yonghu-caidan-tou {
  padding: var(--jiange-2) var(--jiange-2) var(--jiange-6);
  margin-bottom: var(--jiange-2);
  border-bottom: 1px solid var(--xiala-biankuang);
}

.yonghu-caidan-ziliao {
  display: flex;
  align-items: center;
  gap: var(--jiange-10);
  width: 100%;
  padding: var(--jiange-10);
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;
}

.yonghu-caidan-ziliao:hover,
.yonghu-caidan-ziliao:focus-visible {
  background: var(--xiala-hover-beijing);
}

.yonghu-caidan-ziliao:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: -2px;
}

.ziliao-wei {
  width: 44px;
  height: 44px;
  border-radius: 11px;
  overflow: hidden;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--zhuse), var(--zhuse-shen));
  color: var(--fasong-anniu-wenben);
  font-size: 18px;
  font-weight: 700;
}

.ziliao-wenzi {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-2);
  min-width: 0;
  flex: 1;
}

.ziliao-mingcheng {
  font-size: 14px;
  font-weight: 700;
  color: var(--xiala-wenben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ziliao-qianming {
  font-size: 11px;
  color: var(--daohanglan-ciwenben);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 180px;
}

.ziliao-jinru {
  flex: none;
  font-size: 18px;
  line-height: 1;
  color: var(--daohanglan-ciwenben);
  opacity: 0.7;
}

.yonghu-caidan-xiangmu,
.qita-caidan-xiangmu {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 38px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--xiala-wenben);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}

.yonghu-caidan-xiangmu {
  padding: var(--jiange-6) var(--jiange-10);
}

.yonghu-caidan-xiangmu:hover,
.yonghu-caidan-xiangmu:focus-visible,
.qita-caidan-xiangmu:hover,
.qita-caidan-xiangmu:focus-visible {
  background: var(--xiala-hover-beijing);
  color: var(--xiala-hover-wenben);
}

.yonghu-caidan-xiangmu:focus-visible,
.qita-caidan-xiangmu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: -2px;
}

.yonghu-caidan-tuichu {
  color: var(--yanse-weixian);
}

.yonghu-caidan-tuichu:hover,
.yonghu-caidan-tuichu:focus-visible {
  background: var(--tuichu-hover-beijing);
  color: var(--yanse-weixian-shen);
}

.qita-caidan-fuceng {
  --quanju-qita-ceng: var(--ceng-caidan);
  position: fixed;
  z-index: var(--quanju-qita-ceng);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: var(--jiange-6);
  border: 1.5px solid var(--xiala-biankuang);
  border-radius: 12px;
  background: var(--xiala-beijing);
  color: var(--xiala-wenben);
  box-shadow: var(--xiala-yinying);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  transform-origin: top right;
  outline: none;
}

.caidan-gundong-qu {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--jiange-2);
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  outline: none;
}

.caidan-gundong-qu::-webkit-scrollbar {
  width: 0;
  height: 0;
}

.caidan-gundong-qu:focus-visible {
  outline: var(--jujiao-huan-kuan-du) solid var(--jujiao-huan-yanse);
  outline-offset: calc(var(--jujiao-huan-pian-yi) * -1);
}

.caidan-gundong-guidao {
  position: absolute;
  top: var(--jiange-6);
  right: 1px;
  bottom: var(--jiange-6);
  width: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--renzheng-gundong-huakuai-se) 20%, transparent);
  pointer-events: none;
  touch-action: none;
  transition: background-color 0.2s ease;
}

.caidan-gundong-huakuai {
  position: absolute;
  top: 0;
  left: 1px;
  right: 1px;
  border-radius: 999px;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--renzheng-gundong-huakuai-se) 52%, transparent) 0%,
    var(--renzheng-gundong-huakuai-se) 50%,
    color-mix(in srgb, var(--renzheng-gundong-huakuai-se) 52%, transparent) 100%
  );
  opacity: 0.88;
  pointer-events: auto;
  touch-action: none;
  cursor: default;
  will-change: transform;
  transition:
    left 0.18s ease,
    right 0.18s ease,
    opacity 0.18s ease,
    box-shadow 0.18s ease;
}

.caidan-gundong-huakuai::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: -2px;
  right: -2px;
}

.caidan-gundong-huakuai:hover,
.caidan-gundong-huakuai:active {
  left: 0;
  right: 0;
  opacity: 1;
  box-shadow: 0 0 10px color-mix(in srgb, var(--renzheng-gundong-huakuai-se) 55%, transparent);
}

.yonghu-caidan-fuceng:hover .caidan-gundong-huakuai,
.qita-caidan-fuceng:hover .caidan-gundong-huakuai {
  opacity: 1;
}

.qita-caidan-xiangmu {
  gap: var(--jiange-xiao);
  padding: var(--jiange-6) var(--jiange-xiao);
  border-radius: 8px;
}

.qita-caidan-tubiao {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1px solid var(--daohanglan-qianbiankuang);
  border-radius: 6px;
  background: var(--daohanglan-qianbeijing);
  color: var(--daohanglan-ciwenben);
  font-size: 12px;
}

.qita-caidan-tubiao svg {
  width: var(--caidan-tubiao-chi);
  height: var(--caidan-tubiao-chi);
}

.qita-caidan-wenzi {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qita-caidan-banben {
  padding: var(--jiange-6) var(--jiange-10);
  color: var(--daohanglan-ciwenben);
  font-size: 12px;
  line-height: 1.5;
}

.qita-caidan-shu {
  flex: none;
  min-width: 20px;
  padding: 0 var(--jiange-5);
  border-radius: 999px;
  background: var(--tongzhi-badge-beijing);
  color: var(--tongzhi-badge-wenben);
  font-size: 11px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
}

.qita-caidan-xiangmu--weixian {
  color: var(--yanse-weixian);
}

.qita-caidan-xiangmu--weixian .qita-caidan-tubiao {
  color: inherit;
}

.qita-caidan-xiangmu--weixian:hover,
.qita-caidan-xiangmu--weixian:focus-visible {
  background: var(--tuichu-hover-beijing);
  color: var(--yanse-weixian-shen);
}

.qita-caidan-xiangmu--yu-shui {
  min-height: 44px;
}

.yonghu-caidan-guodu-enter-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s var(--quxian-tan-chu);
}

.yonghu-caidan-guodu-leave-active {
  pointer-events: none;
  transition:
    opacity 0.12s ease,
    transform 0.12s ease;
}

.yonghu-caidan-guodu-enter-from {
  opacity: 0;
  transform: translateY(-6px) scale(0.96);
}

.yonghu-caidan-guodu-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}

.qita-caidan-guodu-enter-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s var(--quxian-tan-chu);
}

.qita-caidan-guodu-leave-active {
  pointer-events: none;
  transition:
    opacity 0.12s ease,
    transform 0.12s ease;
}

.qita-caidan-guodu-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}

.qita-caidan-guodu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 767px) {
  .quanju-caidan {
    height: var(--daohanglan-gao-du-zhai);
    min-height: var(--daohanglan-gao-du-zhai);
  }

  .caidan-neirong {
    padding: 0 var(--jiange-10);
    gap: var(--jiange-6);
  }

  .caidan-you {
    gap: var(--jiange-xiao);
  }

  .yonghu-xuanxiang {
    padding: var(--jiange-6) var(--jiange-xiao);
    gap: var(--jiange-6);
  }

  .junshi-anniu {
    padding: var(--jiange-6) var(--jiange-10);
  }

  .junshi-wenzi-quan {
    display: none;
  }

  .junshi-wenzi-duan {
    display: inline;
  }

  .yonghu-caidan-xiangmu,
  .qita-caidan-xiangmu,
  .yonghu-caidan-ziliao {
    min-height: 44px;
  }
}

@media (max-width: 440px) {
  .caidan-neirong {
    gap: var(--jiange-xiao);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fanhui-anniu,
  .zhuye-anniu,
  .chexiao-anniu,
  .yonghu-xuanxiang,
  .qita-xuanxiang,
  .zhuti-qiehuan-anniu,
  .junshi-anniu,
  .tongzhi-anniu,
  .shengyin-anniu,
  .yushui-anniu,
  .fankui-anniu,
  .yonghu-caidan-xiangmu,
  .qita-caidan-xiangmu,
  .caidan-gundong-guidao,
  .caidan-gundong-huakuai,
  .yonghu-caidan-guodu-enter-active,
  .yonghu-caidan-guodu-leave-active,
  .qita-caidan-guodu-enter-active,
  .qita-caidan-guodu-leave-active {
    transition: none;
  }

  .zhuti-qiehuan-anniu:hover {
    transform: none;
  }
}
</style>
