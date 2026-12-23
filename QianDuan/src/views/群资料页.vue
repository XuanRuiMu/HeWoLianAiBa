<template>
  <div ref="页根" class="qun-ziliao-ye" data-testid="qun-ziliao-ye">
    <header class="qun-ziliao-ding-bu">
      <button
        class="qun-ziliao-fanhui"
        type="button"
        data-testid="qun-ziliao-fanhui"
        :aria-label="huoQuFanYi('qunLiao', 'fanHui')"
        @click="fanHui"
      >
        ←
      </button>
      <h1 class="qun-ziliao-biaoti">{{ huoQuFanYi('qunLiao', 'qunZiLiaoYeBiaoTi') }}</h1>
    </header>

    <KongTai
      v-if="jiaZaiCuoWu"
      :biao-ti="huoQuFanYi('qunLiao', 'qunBuShiChengYuan')"
      :chong-shi-wen-zi="huoQuFanYi('qunLiao', 'fanHui')"
      @chong-shi="fanHui"
    />
    <template v-else-if="xiangQing">
      <p v-if="tiShiWenZi" class="qun-ziliao-tishi" role="status">{{ tiShiWenZi }}</p>

      <section class="qun-ziliao-ka" data-testid="qun-jiben-ka">
        <div class="qun-ziliao-tou">
          <span class="qun-ziliao-touxiang">
            <img
              v-if="xiangQing.tou_xiang"
              class="qun-ziliao-touxiang-tu"
              :src="xiangQing.tou_xiang"
              :alt="huoQuFanYi('qunLiao', 'qunTouXiangJiuGongGe')"
            />
            <span v-else class="qun-touxiang-jiugong">
              <span v-for="(si, suoYin) in qunTouXiangQianSi" :key="suoYin" class="qun-touxiang-ge">
                <img v-if="si" class="qun-touxiang-ge-tu" :src="si" alt="" />
                <span v-else class="qun-touxiang-ge-kong" aria-hidden="true"></span>
              </span>
            </span>
          </span>
          <div class="qun-ziliao-tou-wen">
            <h2 class="qun-ziliao-ming" data-testid="qun-ziliao-ming">{{ xiangQing.ming_cheng }}</h2>
            <p class="qun-ziliao-hao">
              <span>{{ huoQuFanYi('qunLiao', 'qunHao') }} {{ xiangQing.qun_hao }}</span>
              <button class="qun-ziliao-fuzhi" type="button" data-testid="qun-fuzhi-qunhao" @click="fuZhiQunHao">
                {{ huoQuFanYi('qunLiao', 'qunHaoFuZhi') }}
              </button>
            </p>
            <p class="qun-ziliao-fu">
              {{ huoQuFanYi('qunLiao', 'qunZhu') }} {{ xiangQing.qun_zhu_ming }} ·
              {{ huoQuFanYi('qunLiao', 'qunChengYuanShu').replace('{shu}', String(xiangQing.cheng_yuan_shu)) }}
            </p>
          </div>
          <button
            v-if="shiGuanLiYuan"
            class="qun-ziliao-an"
            type="button"
            data-testid="qun-touxiang-shangchuan"
            :disabled="touXiangShangChuanZhong"
            @click="dianJiShangChuanTouXiang"
          >
            {{ touXiangShangChuanZhong ? huoQuFanYi('qunLiao', 'qunTouXiangShangChuanZhong') : huoQuFanYi('qunLiao', 'qunTouXiangShangChuan') }}
          </button>
          <input
            ref="touXiangShuRu"
            class="qun-yincang-shuru"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            @change="chuLiTouXiangXuanZe"
          />
        </div>
        <p class="qun-ziliao-jianjie">
          {{ xiangQing.jian_jie || huoQuFanYi('qunLiao', 'qunJianJieZhanWei') }}
        </p>
        <div class="qun-ziliao-erweima" data-testid="qun-erweima-ka">
          <div class="qun-ziliao-erweima-tou">
            <span class="qun-ziliao-erweima-biaoti">{{ huoQuFanYi('qunLiao', 'qunErWeiMa') }}</span>
            <button
              class="qun-ziliao-an"
              type="button"
              data-testid="qun-erweima-qiehuan"
              @click="erWeiMaZhanKai = !erWeiMaZhanKai"
            >
              {{ erWeiMaZhanKai ? huoQuFanYi('liaoTian', 'shouQi') : huoQuFanYi('liaoTian', 'zhanKai') }}
            </button>
          </div>
          <div v-if="erWeiMaZhanKai" class="qun-ziliao-erweima-nei">
            <div class="qun-erweima-kuang" data-testid="qun-erweima">
              <svg
                v-if="erWeiMa"
                class="qun-erweima-tu"
                :viewBox="`-4 -4 ${erWeiMa.chiCun + 8} ${erWeiMa.chiCun + 8}`"
                role="img"
                :aria-label="huoQuFanYi('qunLiao', 'qunErWeiMa')"
                shape-rendering="crispEdges"
              >
                <rect :x="-4" :y="-4" :width="erWeiMa.chiCun + 8" :height="erWeiMa.chiCun + 8" fill="#ffffff" />
                <path :d="erWeiMa.luJing" fill="#000000" />
              </svg>
              <p v-else class="qun-ziliao-kong">{{ huoQuFanYi('qunLiao', 'qunErWeiMaShengChengShiBai') }}</p>
            </div>
            <div class="qun-ziliao-erweima-wen">
              <p class="qun-ziliao-erweima-shuo">{{ huoQuFanYi('qunLiao', 'qunErWeiMaShuoMing') }}</p>
              <p class="qun-ziliao-erweima-lianjie" data-testid="qun-yaoqing-lianjie">{{ yaoQingLianJie }}</p>
              <button class="qun-ziliao-an" type="button" data-testid="qun-fuzhi-lianjie" @click="fuZhiYaoQingLianJie">
                {{ huoQuFanYi('qunLiao', 'qunFuZhiLianJie') }}
              </button>
            </div>
          </div>
        </div>
        <p v-if="shiGuanLiYuan" class="qun-ziliao-shuoming">{{ huoQuFanYi('qunLiao', 'qunTouXiangGeShiTiShi') }}</p>
      </section>

      <section class="qun-ziliao-ka" data-testid="qun-gonggao-ka">
        <div class="qun-ziliao-ka-tou">
          <h2 class="qun-ziliao-ka-biaoti">{{ huoQuFanYi('qunLiao', 'qunGongGao') }}</h2>
          <button
            v-if="shiGuanLiYuan"
            class="qun-ziliao-an"
            type="button"
            data-testid="qun-gonggao-fabu"
            @click="daKaiFaBuGongGao"
          >
            {{ huoQuFanYi('qunLiao', 'qunGongGaoFaBu') }}
          </button>
        </div>
        <p v-if="!gongGaoLieBiao.length" class="qun-ziliao-kong">
          {{ huoQuFanYi('qunLiao', 'qunGongGaoZanWu') }}
        </p>
        <article
          v-for="gongGao in gongGaoLieBiao"
          :key="gongGao.id"
          class="qun-gonggao-xiang"
          :data-testid="`qun-ziliao-gonggao-${gongGao.id}`"
        >
          <div class="qun-gonggao-xiang-tou">
            <span>{{ huoQuFanYi('qunLiao', 'qunGongGaoFaBuZhe').replace('{ming}', gongGao.fa_bu_zhe_ming) }}</span>
            <span v-if="gongGao.zhi_ding" class="qun-gonggao-biaoqian">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoZhiDingBiaoJi') }}
            </span>
            <span v-if="gongGao.xu_yao_que_ren" class="qun-gonggao-biaoqian">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoXuYaoQueRenBiaoJi') }}
            </span>
            <span v-if="gongGao.fa_song_gei_xin_cheng_yuan" class="qun-gonggao-biaoqian">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoXinChengYuanBiaoJi') }}
            </span>
          </div>
          <p class="qun-gonggao-xiang-nei-rong">{{ gongGao.nei_rong }}</p>
          <div class="qun-gonggao-xiang-di">
            <span v-if="gongGao.xu_yao_que_ren" class="qun-gonggao-que-ren-shu">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoQueRenShu').replace('{shu}', String(gongGao.que_ren_shu)) }}
            </span>
            <button
              v-if="gongGao.xu_yao_que_ren && !gongGao.wo_yi_que_ren"
              class="qun-ziliao-an"
              type="button"
              :data-testid="`qun-ziliao-gonggao-queren-${gongGao.id}`"
              @click="queRenGongGao(gongGao)"
            >
              {{ huoQuFanYi('qunLiao', 'qunGongGaoQueRen') }}
            </button>
            <span v-else-if="gongGao.xu_yao_que_ren" class="qun-gonggao-yi-que">
              {{ huoQuFanYi('qunLiao', 'qunGongGaoYiQueRen') }}
            </span>
            <template v-if="shiGuanLiYuan">
              <button class="qun-ziliao-an" type="button" @click="daKaiBianJiGongGao(gongGao)">
                {{ huoQuFanYi('qunLiao', 'bianJi') }}
              </button>
              <button class="qun-ziliao-an qun-ziliao-an--wei" type="button" @click="shanChuGongGao(gongGao)">
                {{ huoQuFanYi('qunLiao', 'shanChu') }}
              </button>
            </template>
          </div>
        </article>
      </section>

      <section class="qun-ziliao-ka" data-testid="qun-chengyuan-ka">
        <div class="qun-ziliao-ka-tou">
          <h2 class="qun-ziliao-ka-biaoti">{{ huoQuFanYi('qunLiao', 'qunChengYuanLieBiao') }}</h2>
          <span class="qun-ziliao-ji-shu">
            {{ huoQuFanYi('qunLiao', 'qunChengYuanShuBiaoTi').replace('{shu}', String(chengYuanLieBiao.length)) }}
          </span>
        </div>
        <p v-if="!chengYuanLieBiao.length" class="qun-ziliao-kong">{{ huoQuFanYi('qunLiao', 'qunZanWuChengYuan') }}</p>
        <ul class="qun-chengyuan-lie">
          <li
            v-for="cy in chengYuanLieBiao"
            :key="cy.id"
            class="qun-chengyuan-xiang"
            :data-testid="`qun-chengyuan-${cy.id}`"
          >
            <button class="qun-chengyuan-touxiang-an" type="button" @click="dianJiChengYuanTouXiang(cy)">
              <TouXiang :tou-xiang="cy.tou_xiang" :mo-ren-zi="(xianShiChengYuanMing(cy) || '?').slice(0, 1)" />
            </button>
            <div class="qun-chengyuan-wen">
              <p class="qun-chengyuan-ming">
                <span>{{ xianShiChengYuanMing(cy) }}</span>
                <span v-if="cy.jiao_se === '群主'" class="qun-jiaose-biaoji">{{ huoQuFanYi('qunLiao', 'qunQunZhuBiaoJi') }}</span>
                <span v-else-if="cy.jiao_se === '管理员'" class="qun-jiaose-biaoji">{{ huoQuFanYi('qunLiao', 'qunGuanLiYuanBiaoJi') }}</span>
                <span v-if="cy.shi_wo_de_ai" class="qun-jiaose-biaoji qun-jiaose-biaoji--ai">
                  {{ huoQuFanYi('qunLiao', 'qunWoDeAiBiaoJi') }}
                </span>
                <span v-if="cy.jin_yan_zhong" class="qun-jiaose-biaoji qun-jiaose-biaoji--jin">
                  {{ huoQuFanYi('qunLiao', 'qunJinYanZhongBiaoJi') }}
                </span>
              </p>
              <p v-if="cy.qun_ni_cheng && cy.qun_ni_cheng !== cy.ni_cheng" class="qun-chengyuan-fu">
                {{ cy.ni_cheng }}
              </p>
            </div>
            <div class="qun-chengyuan-caozuo">
              <template v-if="shiQunZhu && cy.cheng_yuan_lei_xing === '用户' && cy.jiao_se !== '群主'">
                <button
                  class="qun-ziliao-an"
                  type="button"
                  :data-testid="`qun-she-guanli-${cy.id}`"
                  @click="qieHuanGuanLi(cy)"
                >
                  {{ cy.jiao_se === '管理员' ? huoQuFanYi('qunLiao', 'qunQuXiaoGuanLiYuan') : huoQuFanYi('qunLiao', 'qunSheWeiGuanLiYuan') }}
                </button>
              </template>
              <template v-if="shiGuanLiYuan && cy.jiao_se !== '群主' && !(cy.cheng_yuan_lei_xing === '用户' && cy.jiao_se === '管理员')">
                <button
                  class="qun-ziliao-an"
                  type="button"
                  :data-testid="`qun-jinyan-${cy.id}`"
                  @click="daKaiJinYan(cy)"
                >
                  {{ cy.jin_yan_zhong ? huoQuFanYi('qunLiao', 'qunJieChuJinYan') : huoQuFanYi('qunLiao', 'qunJinYan') }}
                </button>
                <button
                  class="qun-ziliao-an qun-ziliao-an--wei"
                  type="button"
                  :data-testid="`qun-yichu-${cy.id}`"
                  @click="daKaiYiChu(cy)"
                >
                  {{ huoQuFanYi('qunLiao', 'qunYiChuChengYuan') }}
                </button>
              </template>
              <button
                v-if="cy.cheng_yuan_lei_xing === '角色' && cy.shi_wo_de_ai && !shiGuanLiYuan"
                class="qun-ziliao-an qun-ziliao-an--wei"
                type="button"
                :data-testid="`qun-yichu-wo-ai-${cy.id}`"
                @click="daKaiYiChuWoDeAi(cy)"
              >
                {{ huoQuFanYi('qunLiao', 'qunYiChuWoDeAi') }}
              </button>
            </div>
          </li>
        </ul>
      </section>

      <section class="qun-ziliao-ka" data-testid="qun-wo-shezhi-ka">
        <h2 class="qun-ziliao-ka-biaoti">{{ huoQuFanYi('qunLiao', 'qunWoDeSheZhi') }}</h2>
        <div class="qun-shezhi-hang">
          <label class="qun-shezhi-biaoqian" for="qun-nicheng-shuru">{{ huoQuFanYi('qunLiao', 'qunNiCheng') }}</label>
          <div class="qun-shezhi-kongzhi">
            <input
              id="qun-nicheng-shuru"
              v-model="niCheng"
              class="qun-shezhi-shuru"
              type="text"
              maxlength="30"
              autocomplete="off"
              data-testid="qun-nicheng-shuru"
              :placeholder="huoQuFanYi('qunLiao', 'qunNiChengZhanWei')"
            />
            <button class="qun-ziliao-an" type="button" data-testid="qun-nicheng-baocun" @click="baoCunNiCheng">
              {{ huoQuFanYi('qunLiao', 'qunNiChengBaoCun') }}
            </button>
          </div>
        </div>
        <div class="qun-shezhi-hang">
          <span class="qun-shezhi-biaoqian">{{ huoQuFanYi('qunLiao', 'qunZhiDingQunLiao') }}</span>
          <div class="qun-shezhi-kongzhi">
            <KaiGuan
              :模型值="xiangQing.wo.zhi_ding"
              :标签="huoQuFanYi('qunLiao', 'qunZhiDingQunLiao')"
              @更新:模型值="qieHuanZhiDing"
            />
          </div>
        </div>
        <div class="qun-shezhi-hang">
          <span class="qun-shezhi-biaoqian">{{ huoQuFanYi('qunLiao', 'qunMianDaRaoQun') }}</span>
          <div class="qun-shezhi-kongzhi">
            <KaiGuan
              :模型值="xiangQing.wo.mian_da_rao"
              :标签="huoQuFanYi('qunLiao', 'qunMianDaRaoQun')"
              @更新:模型值="qieHuanMianDaRao"
            />
          </div>
        </div>
        <div class="qun-shezhi-hang">
          <span class="qun-shezhi-biaoqian">{{ huoQuFanYi('qunLiao', 'qunTongZhiSanTai') }}</span>
          <div class="qun-shezhi-kongzhi qun-shezhi-san-tai">
            <button
              v-for="xiang in sanTaiXuanXiang"
              :key="xiang.zhi"
              class="qun-santai-an"
              :class="{ 'qun-santai-an--xuan': xiangQing.wo.tong_zhi_san_tai === xiang.zhi }"
              type="button"
              :data-testid="`qun-santai-${xiang.zhi}`"
              :aria-pressed="xiangQing.wo.tong_zhi_san_tai === xiang.zhi"
              @click="sheZhiSanTai(xiang.zhi)"
            >
              {{ xiang.wenZi }}
            </button>
          </div>
        </div>
        <p class="qun-ziliao-shuoming">{{ huoQuFanYi('qunLiao', 'qunTongZhiShuoMing') }}</p>
      </section>

      <section
        v-if="!shiGuanLiYuan && xiangQing.yun_xu_cheng_yuan_yao_qing"
        class="qun-ziliao-ka"
        data-testid="qun-yaoqing-ka"
      >
        <h2 class="qun-ziliao-ka-biaoti">{{ huoQuFanYi('qunLiao', 'qunYaoQingChengYuan') }}</h2>
        <button class="qun-ziliao-an" type="button" data-testid="qun-yaoqing-rukou" @click="daKaiYaoQing">
          {{ huoQuFanYi('qunLiao', 'qunYaoQingHaoYou') }}
        </button>
      </section>

      <section v-if="shiGuanLiYuan" class="qun-ziliao-ka" data-testid="qun-guanli-ka">
        <h2 class="qun-ziliao-ka-biaoti">{{ huoQuFanYi('qunLiao', 'qunGuanLi') }}</h2>
        <div class="qun-guanli-kuai">
          <h3 class="qun-guanli-biaoti">{{ huoQuFanYi('qunLiao', 'qunGaiQunZiLiao') }}</h3>
          <div class="qun-shezhi-hang">
            <label class="qun-shezhi-biaoqian" for="qun-ming-shuru">{{ huoQuFanYi('qunLiao', 'qunMingCheng') }}</label>
            <div class="qun-shezhi-kongzhi">
              <input
                id="qun-ming-shuru"
                v-model="ziLiaoBiaoDan.mingCheng"
                class="qun-shezhi-shuru"
                type="text"
                maxlength="50"
                autocomplete="off"
                data-testid="qun-ming-shuru"
                :placeholder="huoQuFanYi('qunLiao', 'qunMingChengZhanWei')"
              />
            </div>
          </div>
          <div class="qun-shezhi-hang">
            <label class="qun-shezhi-biaoqian" for="qun-jianjie-shuru">{{ huoQuFanYi('qunLiao', 'qunJianJie') }}</label>
            <div class="qun-shezhi-kongzhi">
              <input
                id="qun-jianjie-shuru"
                v-model="ziLiaoBiaoDan.jianJie"
                class="qun-shezhi-shuru"
                type="text"
                maxlength="200"
                autocomplete="off"
                data-testid="qun-jianjie-shuru"
                :placeholder="huoQuFanYi('qunLiao', 'qunJianJieZhanWei')"
              />
            </div>
          </div>
          <div class="qun-shezhi-hang">
            <span class="qun-shezhi-biaoqian">{{ huoQuFanYi('qunLiao', 'qunJiaQunFangShi') }}</span>
            <div class="qun-shezhi-kongzhi qun-shezhi-san-tai">
              <button
                v-for="xiang in jiaQunFangShiXuanXiang"
                :key="xiang.zhi"
                class="qun-santai-an"
                :class="{ 'qun-santai-an--xuan': ziLiaoBiaoDan.jiaQunFangShi === xiang.zhi }"
                type="button"
                :data-testid="`qun-jiaqun-fangshi-${xiang.zhi}`"
                :aria-pressed="ziLiaoBiaoDan.jiaQunFangShi === xiang.zhi"
                @click="ziLiaoBiaoDan.jiaQunFangShi = xiang.zhi"
              >
                {{ xiang.wenZi }}
              </button>
            </div>
          </div>
          <template v-if="ziLiaoBiaoDan.jiaQunFangShi === 'wenTiYanZheng'">
            <div class="qun-shezhi-hang">
              <label class="qun-shezhi-biaoqian" for="qun-wenti-shuru">{{ huoQuFanYi('qunLiao', 'qunYanZhengWenTi') }}</label>
              <div class="qun-shezhi-kongzhi">
                <input
                  id="qun-wenti-shuru"
                  v-model="ziLiaoBiaoDan.yanZhengWenTi"
                  class="qun-shezhi-shuru"
                  type="text"
                  maxlength="50"
                  autocomplete="off"
                  data-testid="qun-wenti-shuru"
                  :placeholder="huoQuFanYi('qunLiao', 'qunYanZhengWenTiZhanWei')"
                />
              </div>
            </div>
            <div class="qun-shezhi-hang">
              <label class="qun-shezhi-biaoqian" for="qun-daan-shuru">{{ huoQuFanYi('qunLiao', 'qunYanZhengDaAn') }}</label>
              <div class="qun-shezhi-kongzhi">
                <input
                  id="qun-daan-shuru"
                  v-model="ziLiaoBiaoDan.yanZhengDaAn"
                  class="qun-shezhi-shuru"
                  type="text"
                  maxlength="50"
                  autocomplete="off"
                  data-testid="qun-daan-shuru"
                  :placeholder="huoQuFanYi('qunLiao', 'qunYanZhengDaAnZhanWei')"
                />
              </div>
            </div>
          </template>
          <div class="qun-shezhi-hang">
            <span class="qun-shezhi-biaoqian">{{ huoQuFanYi('qunLiao', 'qunYunXuChengYuanYaoQing') }}</span>
            <div class="qun-shezhi-kongzhi">
              <KaiGuan
                :模型值="ziLiaoBiaoDan.yunXuChengYuanYaoQing"
                :标签="huoQuFanYi('qunLiao', 'qunYunXuChengYuanYaoQing')"
                @更新:模型值="ziLiaoBiaoDan.yunXuChengYuanYaoQing = $event"
              />
            </div>
          </div>
          <div class="qun-shezhi-hang">
            <span class="qun-shezhi-biaoqian">{{ huoQuFanYi('qunLiao', 'qunKeBeiSouSuo') }}</span>
            <div class="qun-shezhi-kongzhi">
              <KaiGuan
                :模型值="ziLiaoBiaoDan.keBeiSouSuo"
                :标签="huoQuFanYi('qunLiao', 'qunKeBeiSouSuo')"
                @更新:模型值="ziLiaoBiaoDan.keBeiSouSuo = $event"
              />
            </div>
          </div>
          <div class="qun-shezhi-hang">
            <span class="qun-shezhi-biaoqian">{{ huoQuFanYi('qunLiao', 'qunJinZhiGaiQunNiCheng') }}</span>
            <div class="qun-shezhi-kongzhi">
              <KaiGuan
                :模型值="ziLiaoBiaoDan.jinZhiGaiQunNiCheng"
                :标签="huoQuFanYi('qunLiao', 'qunJinZhiGaiQunNiCheng')"
                @更新:模型值="ziLiaoBiaoDan.jinZhiGaiQunNiCheng = $event"
              />
            </div>
          </div>
          <div class="qun-shezhi-hang">
            <span class="qun-shezhi-biaoqian">{{ huoQuFanYi('qunLiao', 'qunQuanYuanJinYan') }}</span>
            <div class="qun-shezhi-kongzhi">
              <KaiGuan
                :模型值="xiangQing.quan_yuan_jin_yan"
                :标签="huoQuFanYi('qunLiao', 'qunQuanYuanJinYan')"
                @更新:模型值="qieHuanQuanYuanJinYan"
              />
            </div>
          </div>
          <button class="qun-ziliao-an qun-ziliao-an--zhu" type="button" data-testid="qun-ziliao-baocun" @click="baoCunZiLiao">
            {{ huoQuFanYi('qunLiao', 'baoCun') }}
          </button>
        </div>

        <div class="qun-guanli-kuai" data-testid="qun-shenqing-kuai">
          <h3 class="qun-guanli-biaoti">{{ huoQuFanYi('qunLiao', 'qunShenQingLieBiao') }}</h3>
          <p v-if="!shenQingLieBiao.length" class="qun-ziliao-kong">{{ huoQuFanYi('qunLiao', 'qunShenQingZanWu') }}</p>
          <article
            v-for="shenQing in shenQingLieBiao"
            :key="shenQing.id"
            class="qun-shenqing-xiang"
            :data-testid="`qun-shenqing-${shenQing.id}`"
          >
            <div class="qun-shenqing-tou">
              <TouXiang
                :tou-xiang="shenQing.tou_xiang"
                :mo-ren-zi="((shenQing.shen_qing_lei_xing === '角色' ? shenQing.jiao_se_ming : shenQing.shen_qing_zhe_ming) || '?').slice(0, 1)"
              />
              <div class="qun-shenqing-wen">
                <p class="qun-shenqing-ming">
                  {{ shenQing.shen_qing_lei_xing === '角色' ? shenQing.jiao_se_ming : shenQing.shen_qing_zhe_ming }}
                </p>
                <p v-if="shenQing.yan_zheng_xiao_xi" class="qun-shenqing-fu">{{ shenQing.yan_zheng_xiao_xi }}</p>
                <p v-if="shenQing.shen_qing_lei_xing === '角色' && shenQing.ai_ren_she" class="qun-shenqing-ai">
                  <span class="qun-gonggao-biaoqian">
                    {{ shenQing.ai_ren_she.lei_xing === 'zi_ding' ? huoQuFanYi('qunLiao', 'qunShenQingAiRenShe') : huoQuFanYi('qunLiao', 'qunShenQingAiXiTong') }}
                  </span>
                  <span>
                    {{ huoQuFanYi('qunLiao', 'qunShenQingAiMiaoShu')
                      .replace('{mbti}', shenQing.ai_ren_she.mbti || huoQuFanYi('qunLiao', 'zanWu'))
                      .replace('{xingBie}', 选择形态(shenQing.ai_ren_she.xing_bie) || huoQuFanYi('qunLiao', 'zanWu'))
                      .replace('{zhaXing}', shenQing.ai_ren_she.shi_fou_zha_xing ? huoQuFanYi('qunLiao', 'qunShenQingAiZhaXingShi') : huoQuFanYi('qunLiao', 'qunShenQingAiZhaXingFou')) }}
                  </span>
                </p>
                <template v-if="shenQing.shen_qing_lei_xing === '角色' && shenQing.ai_ren_she?.ren_she">
                  <p class="qun-shenqing-ai">
                    {{ huoQuFanYi('qunLiao', 'qunShenQingAiBeiJing').replace('{beiJing}', shenQing.ai_ren_she.ren_she.bei_jing_gu_shi) }}
                  </p>
                  <p v-if="shenQing.ai_ren_she.ren_she.xing_ge" class="qun-shenqing-ai">
                    {{ huoQuFanYi('qunLiao', 'qunShenQingAiXingGe').replace('{xingGe}', shenQing.ai_ren_she.ren_she.xing_ge) }}
                  </p>
                  <p v-if="shenQing.ai_ren_she.ren_she.yan_yu_feng_ge" class="qun-shenqing-ai">
                    {{ huoQuFanYi('qunLiao', 'qunShenQingAiYanYu').replace('{yanYu}', shenQing.ai_ren_she.ren_she.yan_yu_feng_ge) }}
                  </p>
                  <p v-if="shenQing.ai_ren_she.ren_she.ai_hao.length" class="qun-shenqing-ai">
                    {{ huoQuFanYi('qunLiao', 'qunShenQingAiAiHao').replace('{aiHao}', shenQing.ai_ren_she.ren_she.ai_hao.join('、')) }}
                  </p>
                  <p v-if="shenQing.ai_ren_she.ren_she.wai_mao" class="qun-shenqing-ai">
                    {{ huoQuFanYi('qunLiao', 'qunShenQingAiWaiMao').replace('{waiMao}', shenQing.ai_ren_she.ren_she.wai_mao) }}
                  </p>
                  <p v-if="shenQing.ai_ren_she.ren_she.jia_ting_bei_jing" class="qun-shenqing-ai">
                    {{ huoQuFanYi('qunLiao', 'qunShenQingAiJiaTing').replace('{jiaTing}', shenQing.ai_ren_she.ren_she.jia_ting_bei_jing) }}
                  </p>
                  <p v-if="shenQing.ai_ren_she.ren_she.qing_gan_jing_li" class="qun-shenqing-ai">
                    {{ huoQuFanYi('qunLiao', 'qunShenQingAiQingGan').replace('{qingGan}', shenQing.ai_ren_she.ren_she.qing_gan_jing_li) }}
                  </p>
                </template>
              </div>
            </div>
            <div class="qun-shenqing-caozuo">
              <button
                class="qun-ziliao-an qun-ziliao-an--zhu"
                type="button"
                :data-testid="`qun-shenqing-jieshou-${shenQing.id}`"
                @click="shenQingJieShou(shenQing)"
              >
                {{ huoQuFanYi('qunLiao', 'qunShenQingJieShou') }}
              </button>
              <button
                class="qun-ziliao-an"
                type="button"
                :data-testid="`qun-shenqing-jujue-${shenQing.id}`"
                @click="shenQingJuJue(shenQing, false)"
              >
                {{ huoQuFanYi('qunLiao', 'qunShenQingJuJue') }}
              </button>
              <button
                v-if="shenQing.shen_qing_lei_xing === '用户'"
                class="qun-ziliao-an qun-ziliao-an--wei"
                type="button"
                :data-testid="`qun-shenqing-jujue-lahei-${shenQing.id}`"
                @click="shenQingJuJue(shenQing, true)"
              >
                {{ huoQuFanYi('qunLiao', 'qunShenQingJuJueBingLaHei') }}
              </button>
            </div>
          </article>
        </div>

        <div v-if="shiQunZhu" class="qun-guanli-kuai" data-testid="qun-ai-shezhi-kuai">
          <h3 class="qun-guanli-biaoti">{{ huoQuFanYi('qunLiao', 'qunAiSheZhi') }}</h3>
          <p class="qun-ziliao-shuoming">{{ huoQuFanYi('qunLiao', 'qunAiSheZhiShuoMing') }}</p>
          <p v-if="!aiSheZhiLieBiao.length" class="qun-ziliao-kong">{{ huoQuFanYi('qunLiao', 'qunAiSheZhiZanWu') }}</p>
          <div v-for="ai in aiSheZhiLieBiao" :key="ai.jiao_se_id" class="qun-shezhi-hang">
            <span class="qun-shezhi-biaoqian">{{ ai.jiao_se_ming }}</span>
            <div class="qun-shezhi-kongzhi">
              <KaiGuan
                :模型值="ai.zhu_dong_fa_yan"
                :标签="`${ai.jiao_se_ming} ${huoQuFanYi('qunLiao', 'qunAiZhuDongFaYan')}`"
                @更新:模型值="qieHuanAiZhuDong(ai, $event)"
              />
            </div>
          </div>
        </div>

        <div class="qun-guanli-kuai" data-testid="qun-heimingdan-kuai">
          <h3 class="qun-guanli-biaoti">{{ huoQuFanYi('qunLiao', 'qunHeiMingDan') }}</h3>
          <p class="qun-ziliao-shuoming">{{ huoQuFanYi('qunLiao', 'qunHeiMingDanShuoMing') }}</p>
          <p v-if="!heiMingDanLieBiao.length" class="qun-ziliao-kong">{{ huoQuFanYi('qunLiao', 'qunHeiMingDanZanWu') }}</p>
          <div v-for="hei in heiMingDanLieBiao" :key="hei.id" class="qun-shezhi-hang">
            <span class="qun-shezhi-biaoqian">{{ hei.ni_cheng || hei.yong_hu_ming || huoQuFanYi('qunLiao', 'weiMingMing') }}</span>
            <div class="qun-shezhi-kongzhi">
              <button class="qun-ziliao-an" type="button" @click="yiChuHeiMingDan(hei)">
                {{ huoQuFanYi('qunLiao', 'qunYiChuHeiMingDan') }}
              </button>
            </div>
          </div>
        </div>

        <div class="qun-guanli-kuai">
          <h3 class="qun-guanli-biaoti">{{ huoQuFanYi('qunLiao', 'qunYaoQingChengYuan') }}</h3>
          <button class="qun-ziliao-an" type="button" data-testid="qun-yaoqing-rukou" @click="daKaiYaoQing">
            {{ huoQuFanYi('qunLiao', 'qunYaoQingHaoYou') }}
          </button>
        </div>

        <div v-if="shiQunZhu" class="qun-guanli-kuai">
          <h3 class="qun-guanli-biaoti">{{ huoQuFanYi('qunLiao', 'qunZhuanRangQunZhu') }}</h3>
          <p class="qun-ziliao-shuoming">{{ huoQuFanYi('qunLiao', 'qunZhuanRangShuoMing') }}</p>
          <button class="qun-ziliao-an" type="button" data-testid="qun-zhuanrang-rukou" @click="daKaiZhuanRang">
            {{ huoQuFanYi('qunLiao', 'qunXuanZeZhuanRang') }}
          </button>
        </div>
      </section>

      <section class="qun-ziliao-ka">
        <button
          v-if="!shiQunZhu"
          class="qun-ziliao-an qun-ziliao-an--wei qun-ziliao-tuichu"
          type="button"
          data-testid="qun-tuichu"
          @click="daKaiTuiChu"
        >
          {{ huoQuFanYi('qunLiao', 'qunTuiChuQunLiao') }}
        </button>
        <p v-else class="qun-ziliao-shuoming">{{ huoQuFanYi('qunLiao', 'qunQunZhuTuiChuTiShi') }}</p>
        <button
          v-if="shiQunZhu"
          class="qun-ziliao-an qun-ziliao-an--wei qun-ziliao-tuichu"
          type="button"
          data-testid="qun-jiesan"
          @click="daKaiJieSan"
        >
          {{ huoQuFanYi('qunLiao', 'qunJieSanQunLiao') }}
        </button>
      </section>
    </template>

    <FuCengDuiHuaKuang
      :xian-shi="gongGaoDuiHua.kai"
      :biao-ti="gongGaoDuiHua.bianJiId ? huoQuFanYi('qunLiao', 'qunGongGaoBianJi') : huoQuFanYi('qunLiao', 'qunGongGaoFaBu')"
      kuan="da"
      @guan-bi="guanBiGongGaoDuiHua"
    >
      <div class="qun-duihua-nei">
        <textarea
          v-model="gongGaoDuiHua.neiRong"
          class="qun-duihua-wenben"
          rows="5"
          maxlength="500"
          data-testid="qun-gonggao-shuru"
          :placeholder="huoQuFanYi('qunLiao', 'qunGongGaoNeiRongZhanWei')"
        />
        <div class="qun-duihua-hang">
          <GouXuanKuang v-model:模型值="gongGaoDuiHua.zhiDing" :文案="huoQuFanYi('qunLiao', 'qunGongGaoZhiDingKaiGuan')" />
        </div>
        <div class="qun-duihua-hang">
          <GouXuanKuang v-model:模型值="gongGaoDuiHua.xuYaoQueRen" :文案="huoQuFanYi('qunLiao', 'qunGongGaoXuYaoQueRenKaiGuan')" />
        </div>
        <div class="qun-duihua-hang">
          <GouXuanKuang v-model:模型值="gongGaoDuiHua.faSongGeiXinChengYuan" :文案="huoQuFanYi('qunLiao', 'qunGongGaoFaSongXinChengYuanKaiGuan')" />
        </div>
        <p v-if="gongGaoDuiHua.cuoWu" class="qun-duihua-cuowu" role="alert">{{ gongGaoDuiHua.cuoWu }}</p>
      </div>
      <template #jiaoBu>
        <button class="qun-ziliao-an" type="button" :disabled="gongGaoDuiHua.tiJiaoZhong" @click="guanBiGongGaoDuiHua">
          {{ huoQuFanYi('qunLiao', 'quXiao') }}
        </button>
        <button
          class="qun-ziliao-an qun-ziliao-an--zhu"
          type="button"
          data-testid="qun-gonggao-tijiao"
          :disabled="gongGaoDuiHua.tiJiaoZhong"
          @click="tiJiaoGongGao"
        >
          {{ gongGaoDuiHua.tiJiaoZhong ? huoQuFanYi('qunLiao', 'qunGongGaoFaBuZhong') : huoQuFanYi('qunLiao', 'tiJiao') }}
        </button>
      </template>
    </FuCengDuiHuaKuang>

    <FuCengDuiHuaKuang
      :xian-shi="yaoQingDuiHua.kai"
      :biao-ti="huoQuFanYi('qunLiao', 'qunYaoQingChengYuan')"
      kuan="da"
      @guan-bi="yaoQingDuiHua.kai = false"
    >
      <div class="qun-duihua-nei">
        <h3 class="qun-duihua-xiao-biaoti">{{ huoQuFanYi('qunLiao', 'qunYaoQingHaoYou') }}</h3>
        <p v-if="!yaoQingDuiHua.haoYou.length" class="qun-ziliao-kong">{{ huoQuFanYi('qunLiao', 'qunYaoQingWuKeXuan') }}</p>
        <div v-for="haoYou in yaoQingDuiHua.haoYou" :key="haoYou.id" class="qun-duihua-hang">
          <GouXuanKuang
            :模型值="yaoQingDuiHua.xuanHaoYouIds.includes(haoYou.id)"
            :文案="haoYou.ming"
            @update:模型值="qieHuanYaoQingHaoYou(haoYou.id, $event)"
          />
        </div>
        <h3 class="qun-duihua-xiao-biaoti">{{ huoQuFanYi('qunLiao', 'qunYaoQingAi') }}</h3>
        <p v-if="!yaoQingDuiHua.ai.length" class="qun-ziliao-kong">{{ huoQuFanYi('qunLiao', 'zanWuKeXuanAi') }}</p>
        <div v-for="ai in yaoQingDuiHua.ai" :key="ai.id" class="qun-duihua-hang">
          <GouXuanKuang
            :模型值="yaoQingDuiHua.xuanJiaoSeIds.includes(ai.id)"
            :文案="ai.ming_cheng"
            @update:模型值="qieHuanYaoQingAi(ai.id, $event)"
          />
        </div>
        <p v-if="yaoQingDuiHua.tiShi" class="qun-duihua-cuowu" role="alert">{{ yaoQingDuiHua.tiShi }}</p>
      </div>
      <template #jiaoBu>
        <button class="qun-ziliao-an" type="button" :disabled="yaoQingDuiHua.tiJiaoZhong" @click="yaoQingDuiHua.kai = false">
          {{ huoQuFanYi('qunLiao', 'quXiao') }}
        </button>
        <button
          class="qun-ziliao-an qun-ziliao-an--zhu"
          type="button"
          data-testid="qun-yaoqing-tijiao"
          :disabled="yaoQingDuiHua.tiJiaoZhong"
          @click="tiJiaoYaoQing"
        >
          {{ yaoQingDuiHua.tiJiaoZhong ? huoQuFanYi('qunLiao', 'qunYaoQingZhong') : huoQuFanYi('qunLiao', 'qunYaoQingChengYuan') }}
        </button>
      </template>
    </FuCengDuiHuaKuang>

    <FuCengDuiHuaKuang
      :xian-shi="jinYanDuiHua.kai"
      :biao-ti="huoQuFanYi('qunLiao', 'qunJinYanShiChang')"
      @guan-bi="jinYanDuiHua.kai = false"
    >
      <div class="qun-duihua-nei">
        <p class="qun-duihua-shuo-ming">
          {{ jinYanDuiHua.chengYuan ? xianShiChengYuanMing(jinYanDuiHua.chengYuan) : '' }}
        </p>
        <div class="qun-shezhi-san-tai">
          <button
            v-for="xiang in jinYanShiChangXuanXiang"
            :key="xiang.miao"
            class="qun-santai-an"
            :class="{ 'qun-santai-an--xuan': jinYanDuiHua.miao === xiang.miao }"
            type="button"
            :data-testid="`qun-jinyan-shichang-${xiang.miao}`"
            @click="jinYanDuiHua.miao = xiang.miao"
          >
            {{ xiang.wenZi }}
          </button>
        </div>
      </div>
      <template #jiaoBu>
        <button class="qun-ziliao-an" type="button" @click="jinYanDuiHua.kai = false">{{ huoQuFanYi('qunLiao', 'quXiao') }}</button>
        <button
          class="qun-ziliao-an qun-ziliao-an--zhu"
          type="button"
          data-testid="qun-jinyan-tijiao"
          :disabled="caoZuoZhong"
          @click="tiJiaoJinYan"
        >
          {{ huoQuFanYi('qunLiao', 'queDing') }}
        </button>
      </template>
    </FuCengDuiHuaKuang>

    <FuCengDuiHuaKuang
      :xian-shi="zhuanRangDuiHua.kai"
      :biao-ti="huoQuFanYi('qunLiao', 'qunZhuanRangQunZhu')"
      :miao-shu="huoQuFanYi('qunLiao', 'qunQunZhuZhuanRangHou')"
      @guan-bi="zhuanRangDuiHua.kai = false"
    >
      <div class="qun-duihua-nei">
        <p v-if="!keZhuanRangChengYuan.length" class="qun-ziliao-kong">{{ huoQuFanYi('qunLiao', 'qunZanWuKeZhuanRang') }}</p>
        <div v-for="cy in keZhuanRangChengYuan" :key="cy.id" class="qun-duihua-hang">
          <button
            class="qun-zhuanrang-an"
            :class="{ 'qun-zhuanrang-an--xuan': zhuanRangDuiHua.muBiaoId === cy.yong_hu_id }"
            type="button"
            :data-testid="`qun-zhuanrang-${cy.id}`"
            @click="zhuanRangDuiHua.muBiaoId = cy.yong_hu_id || ''"
          >
            {{ xianShiChengYuanMing(cy) }}
          </button>
        </div>
      </div>
      <template #jiaoBu>
        <button class="qun-ziliao-an" type="button" @click="zhuanRangDuiHua.kai = false">{{ huoQuFanYi('qunLiao', 'quXiao') }}</button>
        <button
          class="qun-ziliao-an qun-ziliao-an--zhu"
          type="button"
          data-testid="qun-zhuanrang-tijiao"
          :disabled="!zhuanRangDuiHua.muBiaoId || caoZuoZhong"
          @click="tiJiaoZhuanRang"
        >
          {{ huoQuFanYi('qunLiao', 'queDing') }}
        </button>
      </template>
    </FuCengDuiHuaKuang>

    <FuCengDuiHuaKuang
      :xian-shi="queRen !== null"
      :biao-ti="queRen?.biaoTi || ''"
      :miao-shu="queRen?.miaoShu || ''"
      @guan-bi="guanBiQueRen"
    >
      <div v-if="queRen?.leiXing === 'yi_chu' && queRen.chengYuan?.cheng_yuan_lei_xing === '用户'" class="qun-duihua-nei">
        <GouXuanKuang v-model:模型值="yiChuLaHei" :文案="huoQuFanYi('qunLiao', 'qunYiChuBingLaHei')" />
      </div>
      <template #jiaoBu>
        <button class="qun-ziliao-an" type="button" :disabled="caoZuoZhong" @click="guanBiQueRen">
          {{ huoQuFanYi('qunLiao', 'quXiao') }}
        </button>
        <button
          class="qun-ziliao-an"
          :class="queRen?.weiXian ? 'qun-ziliao-an--wei' : 'qun-ziliao-an--zhu'"
          type="button"
          data-testid="qun-queren-tijiao"
          :disabled="caoZuoZhong"
          @click="zhiXingQueRen"
        >
          {{ queRen?.queRenWenAn || huoQuFanYi('qunLiao', 'queDing') }}
        </button>
      </template>
    </FuCengDuiHuaKuang>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { huoQuFanYi } from '@/config/翻译表'
import { 选择形态 } from '@/utils/性别'
import { 使用用户仓库 } from '@/stores/用户'
import { 使用群聊仓库 } from '@/stores/群聊'
import { use页面就绪 } from '@/composables/use页面就绪'
import { huoQuHaoYouLieBiao } from '@/api/社交'
import {
  huoQuQunShenQingLieBiao,
  shenPiQunShenQing,
  faBuQunGongGao,
  bianJiQunGongGao,
  shanChuQunGongGao,
  queRenQunGongGao,
  gengXinQunZiLiao,
  shangChuanQunTouXiang,
  sheZhiQunChengYuanJiaoSe,
  sheZhiQunChengYuanJinYan,
  sheZhiQuanYuanJinYan,
  sheZhiQunNiCheng,
  sheZhiWoDeQunSheZhi,
  yiChuQunChengYuan,
  yaoQingQunChengYuan,
  huoQuQunHeiMingDan,
  yiChuQunHeiMingDan,
  huoQuQunAiSheZhi,
  sheZhiQunAiZhuDong,
  huoQuWoDeAiLieBiao,
  zhuanRangQunZhu,
  jieSanQun,
  tuiQun,
} from '@/api/群聊'
import type {
  QunAiSheZhiXiang,
  QunChengYuan,
  QunGongGao,
  QunHeiMingDanXiang,
  QunJiaQunFangShi,
  QunShenQing,
  QunTongZhiSanTai,
  WoDeAiXiang,
} from '@/api/群聊'
import TouXiang from '@/components/头像.vue'
import KongTai from '@/components/空态.vue'
import FuCengDuiHuaKuang from '@/components/浮层对话框.vue'
import GouXuanKuang from '@/components/表单/勾选框.vue'
import KaiGuan from '@/components/表单/开关.vue'

const route = useRoute()
const router = useRouter()
const 用户仓库 = 使用用户仓库()
const 群聊仓库 = 使用群聊仓库()
const qunId = String(route.params.qunId || '')
const woDeId = computed(() => 用户仓库.dangQianYongHu?.id || '')

const 页根 = ref<HTMLElement | null>(null)
const { 首屏就绪 } = use页面就绪(() => 页根.value)

const jiaZaiCuoWu = ref(false)
const tiShiWenZi = ref('')
const caoZuoZhong = ref(false)
const touXiangShangChuanZhong = ref(false)
const touXiangShuRu = ref<HTMLInputElement | null>(null)
const niCheng = ref('')
const erWeiMaZhanKai = ref(true)
const shenQingLieBiao = ref<QunShenQing[]>([])
const aiSheZhiLieBiao = ref<QunAiSheZhiXiang[]>([])
const heiMingDanLieBiao = ref<QunHeiMingDanXiang[]>([])
const yiChuLaHei = ref(false)

const ziLiaoBiaoDan = reactive({
  mingCheng: '',
  jianJie: '',
  jiaQunFangShi: 'yanZhengXiaoXi' as QunJiaQunFangShi,
  yanZhengWenTi: '',
  yanZhengDaAn: '',
  yunXuChengYuanYaoQing: true,
  keBeiSouSuo: true,
  jinZhiGaiQunNiCheng: false,
})

const gongGaoDuiHua = reactive({
  kai: false,
  bianJiId: null as string | null,
  neiRong: '',
  zhiDing: false,
  xuYaoQueRen: false,
  faSongGeiXinChengYuan: false,
  tiJiaoZhong: false,
  cuoWu: '',
})

const yaoQingDuiHua = reactive({
  kai: false,
  xuanHaoYouIds: [] as string[],
  xuanJiaoSeIds: [] as string[],
  haoYou: [] as Array<{ id: string; ming: string }>,
  ai: [] as WoDeAiXiang[],
  tiJiaoZhong: false,
  tiShi: '',
})

const jinYanDuiHua = reactive({
  kai: false,
  chengYuan: null as QunChengYuan | null,
  miao: 600,
})

const zhuanRangDuiHua = reactive({
  kai: false,
  muBiaoId: '',
})

interface QueRenXiang {
  biaoTi: string
  miaoShu: string
  queRenWenAn: string
  weiXian: boolean
  leiXing: 'puTong' | 'yi_chu' | 'yi_chu_wo_ai' | 'zhuan_rang' | 'jie_san' | 'tui_chu' | 'shan_chu_gonggao'
  chengYuan?: QunChengYuan
  gongGao?: QunGongGao
  zhiXing: (fuJia: { jiaRuHeiMingDan: boolean }) => Promise<void>
}

const queRen = ref<QueRenXiang | null>(null)

const xiangQing = computed(() => 群聊仓库.dangQianXunQing)
const chengYuanLieBiao = computed(() => 群聊仓库.dangQianChengYuan)
const gongGaoLieBiao = computed<QunGongGao[]>(() => xiangQing.value?.gong_gao_lie_biao ?? [])
const shiGuanLiYuan = computed(() => xiangQing.value?.wo.shi_guan_li_yuan === true)
const shiQunZhu = computed(() => xiangQing.value?.wo.shi_qun_zhu === true)
const qunTouXiangQianSi = computed(() => {
  const qianSi = chengYuanLieBiao.value
    .map((cy) => cy.tou_xiang)
    .filter((tu): tu is string => Boolean(tu))
    .slice(0, 4)
  return qianSi.length ? qianSi : ['', '', '', '']
})
const sanTaiXuanXiang: Array<{ zhi: QunTongZhiSanTai; wenZi: string }> = [
  { zhi: 'genSui', wenZi: huoQuFanYi('qunLiao', 'qunTongZhiGenSui') },
  { zhi: 'qiangZhiKai', wenZi: huoQuFanYi('qunLiao', 'qunTongZhiQiangZhiKai') },
  { zhi: 'qiangZhiGuan', wenZi: huoQuFanYi('qunLiao', 'qunTongZhiQiangZhiGuan') },
]
const jiaQunFangShiXuanXiang: Array<{ zhi: QunJiaQunFangShi; wenZi: string }> = [
  { zhi: 'yunXuRenHe', wenZi: huoQuFanYi('qunLiao', 'qunJiaQunFangShiYunXuRenHe') },
  { zhi: 'yanZhengXiaoXi', wenZi: huoQuFanYi('qunLiao', 'qunJiaQunFangShiYanZhengXiaoXi') },
  { zhi: 'wenTiYanZheng', wenZi: huoQuFanYi('qunLiao', 'qunJiaQunFangShiWenTiYanZheng') },
  { zhi: 'buYunXu', wenZi: huoQuFanYi('qunLiao', 'qunJiaQunFangShiBuYunXu') },
]
const jinYanShiChangXuanXiang = computed(() => [
  { miao: 600, wenZi: huoQuFanYi('qunLiao', 'qunJinYanFenZhong').replace('{shu}', '10') },
  { miao: 3600, wenZi: huoQuFanYi('qunLiao', 'qunJinYanXiaoShi').replace('{shu}', '1') },
  { miao: 86400, wenZi: huoQuFanYi('qunLiao', 'qunJinYanYiTian') },
  { miao: 604800, wenZi: huoQuFanYi('qunLiao', 'qunJinYanQiTian') },
])
const keZhuanRangChengYuan = computed<QunChengYuan[]>(() =>
  chengYuanLieBiao.value.filter(
    (cy) => cy.cheng_yuan_lei_xing === '用户' && cy.yong_hu_id && cy.yong_hu_id !== woDeId.value,
  ),
)
const yaoQingLianJie = computed(() => {
  const hao = xiangQing.value?.qun_hao || ''
  if (!hao) return ''
  const yuan = typeof window !== 'undefined' && window.location ? window.location.origin : ''
  return `${yuan}/qun/jiaru/${hao}`
})
const erWeiMa = computed(() => shengChengQrMa(yaoQingLianJie.value))

const QrLRongLiang = [19, 34, 55, 80, 108]
const QrLJiuCuo = [7, 10, 15, 20, 26]

function qrGfCheng(a: number, b: number): number {
  let p = 0
  for (let i = 0; i < 8; i += 1) {
    if (b & 1) p ^= a
    const gao = a & 0x80
    a = (a << 1) & 0xff
    if (gao) a ^= 0x1d
    b >>= 1
  }
  return p
}

function qrGfPow(a: number, n: number): number {
  let r = 1
  for (let i = 0; i < n; i += 1) r = qrGfCheng(r, a)
  return r
}

function qrJiuCuo(data: number[], ecCount: number): number[] {
  let gen = [1]
  for (let i = 0; i < ecCount; i += 1) {
    const xin = new Array<number>(gen.length + 1).fill(0)
    for (let j = 0; j < gen.length; j += 1) {
      xin[j] ^= gen[j]
      xin[j + 1] ^= qrGfCheng(gen[j], qrGfPow(2, i))
    }
    gen = xin
  }
  const rem = new Array<number>(ecCount).fill(0)
  for (const byte of data) {
    const factor = byte ^ rem[0]
    rem.shift()
    rem.push(0)
    for (let i = 0; i < ecCount; i += 1) rem[i] ^= qrGfCheng(gen[i + 1], factor)
  }
  return rem
}

function qrGeShiWei(eccBits: number, mask: number): number {
  const d = (eccBits << 3) | mask
  let rem = d
  for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
  return (((d << 10) | rem) ^ 0x5412) & 0x7fff
}

function qrYanMa(wenBen: string, banBen: number): number[] {
  const rongLiang = QrLRongLiang[banBen - 1]
  const bytes = Array.from(new TextEncoder().encode(wenBen))
  const bits: number[] = []
  const tui = (zhi: number, wei: number) => {
    for (let i = wei - 1; i >= 0; i -= 1) bits.push((zhi >>> i) & 1)
  }
  tui(4, 4)
  tui(bytes.length, 8)
  for (const b of bytes) tui(b, 8)
  const zongWei = rongLiang * 8
  for (let i = 0; i < 4 && bits.length < zongWei; i += 1) bits.push(0)
  while (bits.length % 8 !== 0) bits.push(0)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0
    for (let j = 0; j < 8; j += 1) v = (v << 1) | bits[i + j]
    data.push(v)
  }
  let pad = 0
  while (data.length < rongLiang) {
    data.push(pad % 2 === 0 ? 0xec : 0x11)
    pad += 1
  }
  return data
}

function qrJuZhen(banBen: number, ma: string, mask: number): boolean[][] {
  const size = 17 + 4 * banBen
  const juZhen: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(-1))
  const sheZhi = (x: number, y: number, an: boolean) => {
    if (x >= 0 && x < size && y >= 0 && y < size) juZhen[y][x] = an ? 1 : 0
  }
  for (let i = 0; i < size; i += 1) {
    sheZhi(6, i, i % 2 === 0)
    sheZhi(i, 6, i % 2 === 0)
  }
  const huaZhao = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const d = Math.max(Math.abs(dx), Math.abs(dy))
        sheZhi(cx + dx, cy + dy, d !== 2 && d !== 4)
      }
    }
  }
  huaZhao(3, 3)
  huaZhao(size - 4, 3)
  huaZhao(3, size - 4)
  if (banBen >= 2) {
    const c = size - 7
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        sheZhi(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
      }
    }
  }
  for (let i = 0; i <= 8; i += 1) {
    if (juZhen[8][i] === -1) juZhen[8][i] = 0
    if (juZhen[i][8] === -1) juZhen[i][8] = 0
  }
  for (let i = 0; i < 8; i += 1) {
    if (juZhen[8][size - 1 - i] === -1) juZhen[8][size - 1 - i] = 0
    if (juZhen[size - 1 - i][8] === -1) juZhen[size - 1 - i][8] = 0
  }
  sheZhi(8, size - 8, true)
  const data = qrYanMa(ma, banBen)
  const ec = qrJiuCuo(data, QrLJiuCuo[banBen - 1])
  const quan = [...data, ...ec]
  const bits: number[] = []
  for (const b of quan) {
    for (let i = 7; i >= 0; i -= 1) bits.push((b >>> i) & 1)
  }
  const yanMa = (x: number, y: number): boolean => {
    switch (mask) {
      case 0:
        return (x + y) % 2 === 0
      case 1:
        return y % 2 === 0
      case 2:
        return x % 3 === 0
      case 3:
        return (x + y) % 3 === 0
      case 4:
        return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0
      case 5:
        return ((x * y) % 2) + ((x * y) % 3) === 0
      case 6:
        return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0
      default:
        return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
    }
  }
  let bi = 0
  let shang = true
  for (let you = size - 1; you >= 1; you -= 2) {
    if (you === 6) you = 5
    for (let i = 0; i < size; i += 1) {
      const y = shang ? size - 1 - i : i
      for (let j = 0; j < 2; j += 1) {
        const x = you - j
        if (juZhen[y][x] !== -1) continue
        let bit = bi < bits.length ? bits[bi] : 0
        bi += 1
        if (yanMa(x, y)) bit ^= 1
        juZhen[y][x] = bit
      }
    }
    shang = !shang
  }
  const fmt = qrGeShiWei(1, mask)
  const wei = (i: number) => ((fmt >>> i) & 1) !== 0
  for (let i = 0; i <= 5; i += 1) juZhen[i][8] = wei(i) ? 1 : 0
  juZhen[7][8] = wei(6) ? 1 : 0
  juZhen[8][8] = wei(7) ? 1 : 0
  juZhen[8][7] = wei(8) ? 1 : 0
  for (let i = 9; i < 15; i += 1) juZhen[8][14 - i] = wei(i) ? 1 : 0
  for (let i = 0; i < 8; i += 1) juZhen[8][size - 1 - i] = wei(i) ? 1 : 0
  for (let i = 8; i < 15; i += 1) juZhen[size - 15 + i][8] = wei(i) ? 1 : 0
  juZhen[size - 8][8] = 1
  return juZhen.map((row) => row.map((v) => v === 1))
}

function qrChengFa(juZhen: boolean[][]): number {
  const size = juZhen.length
  let fa = 0
  for (let y = 0; y < size; y += 1) {
    let run = 1
    for (let x = 1; x < size; x += 1) {
      if (juZhen[y][x] === juZhen[y][x - 1]) run += 1
      else {
        if (run >= 5) fa += 3 + (run - 5)
        run = 1
      }
    }
    if (run >= 5) fa += 3 + (run - 5)
  }
  for (let x = 0; x < size; x += 1) {
    let run = 1
    for (let y = 1; y < size; y += 1) {
      if (juZhen[y][x] === juZhen[y - 1][x]) run += 1
      else {
        if (run >= 5) fa += 3 + (run - 5)
        run = 1
      }
    }
    if (run >= 5) fa += 3 + (run - 5)
  }
  for (let y = 0; y < size - 1; y += 1) {
    for (let x = 0; x < size - 1; x += 1) {
      const v = juZhen[y][x]
      if (v === juZhen[y][x + 1] && v === juZhen[y + 1][x] && v === juZhen[y + 1][x + 1]) fa += 3
    }
  }
  const tuAn1 = [true, false, true, true, true, false, true, false, false, false, false]
  const tuAn2 = [false, false, false, false, true, false, true, true, true, false, true]
  const piPei = (arr: boolean[], qi: number, tuAn: boolean[]) => tuAn.every((v, i) => arr[qi + i] === v)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x <= size - 11; x += 1) {
      if (piPei(juZhen[y], x, tuAn1) || piPei(juZhen[y], x, tuAn2)) fa += 40
    }
  }
  for (let x = 0; x < size; x += 1) {
    const lie = juZhen.map((row) => row[x])
    for (let y = 0; y <= size - 11; y += 1) {
      if (piPei(lie, y, tuAn1) || piPei(lie, y, tuAn2)) fa += 40
    }
  }
  let hei = 0
  for (const row of juZhen) {
    for (const v of row) if (v) hei += 1
  }
  const zong = size * size
  fa += Math.floor(Math.abs((hei * 100) / zong - 50) / 5) * 10
  return fa
}

function shengChengQrMa(wenBen: string): { chiCun: number; luJing: string } | null {
  if (!wenBen) return null
  const ziJieShu = new TextEncoder().encode(wenBen).length
  let banBen = 0
  for (let i = 0; i < QrLRongLiang.length; i += 1) {
    if (ziJieShu + 2 <= QrLRongLiang[i]) {
      banBen = i + 1
      break
    }
  }
  if (!banBen) return null
  let zuiHao: boolean[][] | null = null
  let zuiHaoFa = Infinity
  for (let mask = 0; mask < 8; mask += 1) {
    const juZhen = qrJuZhen(banBen, wenBen, mask)
    const fa = qrChengFa(juZhen)
    if (fa < zuiHaoFa) {
      zuiHaoFa = fa
      zuiHao = juZhen
    }
  }
  if (!zuiHao) return null
  const size = zuiHao.length
  let luJing = ''
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (zuiHao[y][x]) luJing += `M${x} ${y}h1v1h-1z`
    }
  }
  return { chiCun: size, luJing }
}

function xianShiChengYuanMing(cy: QunChengYuan): string {
  return cy.qun_ni_cheng || cy.ni_cheng || huoQuFanYi('qunLiao', 'weiMingMing')
}

function tongBuBiaoDan(): void {
  const xq = xiangQing.value
  if (!xq) return
  niCheng.value = xq.wo.qun_ni_cheng
  ziLiaoBiaoDan.mingCheng = xq.ming_cheng
  ziLiaoBiaoDan.jianJie = xq.jian_jie
  ziLiaoBiaoDan.jiaQunFangShi = xq.jia_qun_fang_shi
  ziLiaoBiaoDan.yanZhengWenTi = xq.yan_zheng_wen_ti
  ziLiaoBiaoDan.yanZhengDaAn = xq.yan_zheng_da_an
  ziLiaoBiaoDan.yunXuChengYuanYaoQing = xq.yun_xu_cheng_yuan_yao_qing
  ziLiaoBiaoDan.keBeiSouSuo = xq.ke_bei_sou_suo
  ziLiaoBiaoDan.jinZhiGaiQunNiCheng = xq.jin_zhi_gai_qun_ni_cheng
}

async function shuaXinGuanLiShuJu(): Promise<void> {
  if (!shiGuanLiYuan.value) return
  try {
    shenQingLieBiao.value = await huoQuQunShenQingLieBiao(qunId)
    heiMingDanLieBiao.value = await huoQuQunHeiMingDan(qunId)
  } catch {
    void 0
  }
  if (shiQunZhu.value) {
    try {
      aiSheZhiLieBiao.value = await huoQuQunAiSheZhi(qunId)
    } catch {
      void 0
    }
  }
}

async function shuaXinQuanBu(): Promise<void> {
  await 群聊仓库.shuaXinDangQianQun()
  await shuaXinGuanLiShuJu()
}

async function 首屏加载(): Promise<void> {
  jiaZaiCuoWu.value = false
  try {
    await 群聊仓库.jinRuQun(qunId)
  } catch {
    jiaZaiCuoWu.value = true
    return
  }
  tongBuBiaoDan()
  await shuaXinGuanLiShuJu()
}

function fanHui(): void {
  void router.push(`/qun/${encodeURIComponent(qunId)}`)
}

async function fuZhiQunHao(): Promise<void> {
  const hao = xiangQing.value?.qun_hao || ''
  if (!hao) return
  try {
    await navigator.clipboard.writeText(hao)
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'yiFuZhi')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'fuZhiShiBai')
  }
}

async function fuZhiYaoQingLianJie(): Promise<void> {
  const lianJie = yaoQingLianJie.value
  if (!lianJie) return
  try {
    await navigator.clipboard.writeText(lianJie)
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunLianJieYiFuZhi')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunLianJieFuZhiShiBai')
  }
}

function dianJiShangChuanTouXiang(): void {
  touXiangShuRu.value?.click()
}

async function chuLiTouXiangXuanZe(shiJian: Event): Promise<void> {
  const shuRu = shiJian.target as HTMLInputElement
  const wenJian = shuRu.files?.[0]
  shuRu.value = ''
  if (!wenJian) return
  touXiangShangChuanZhong.value = true
  tiShiWenZi.value = ''
  try {
    await shangChuanQunTouXiang(qunId, wenJian)
    await 群聊仓库.shuaXinDangQianQun()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunTouXiangShangChuanShiBai')
  } finally {
    touXiangShangChuanZhong.value = false
  }
}

async function baoCunNiCheng(): Promise<void> {
  tiShiWenZi.value = ''
  try {
    await sheZhiQunNiCheng(qunId, niCheng.value)
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunNiChengBaoCunChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunNiChengBaoCunShiBai')
  }
}

async function qieHuanZhiDing(zhi: boolean): Promise<void> {
  try {
    await sheZhiWoDeQunSheZhi(qunId, { zhiDing: zhi })
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunSheZhiBaoCunChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunSheZhiBaoCunShiBai')
  }
}

async function qieHuanMianDaRao(zhi: boolean): Promise<void> {
  try {
    await sheZhiWoDeQunSheZhi(qunId, { mianDaRao: zhi })
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunSheZhiBaoCunChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunSheZhiBaoCunShiBai')
  }
}

async function sheZhiSanTai(zhi: QunTongZhiSanTai): Promise<void> {
  try {
    await sheZhiWoDeQunSheZhi(qunId, { tongZhiSanTai: zhi })
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunSheZhiBaoCunChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunSheZhiBaoCunShiBai')
  }
}

async function baoCunZiLiao(): Promise<void> {
  tiShiWenZi.value = ''
  try {
    await gengXinQunZiLiao(qunId, {
      mingCheng: ziLiaoBiaoDan.mingCheng,
      jianJie: ziLiaoBiaoDan.jianJie,
      jiaQunFangShi: ziLiaoBiaoDan.jiaQunFangShi,
      yanZhengWenTi: ziLiaoBiaoDan.yanZhengWenTi,
      yanZhengDaAn: ziLiaoBiaoDan.yanZhengDaAn,
      yunXuChengYuanYaoQing: ziLiaoBiaoDan.yunXuChengYuanYaoQing,
      keBeiSouSuo: ziLiaoBiaoDan.keBeiSouSuo,
      jinZhiGaiQunNiCheng: ziLiaoBiaoDan.jinZhiGaiQunNiCheng,
    })
    await 群聊仓库.shuaXinDangQianQun()
    tongBuBiaoDan()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunZiLiaoBaoCunChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunZiLiaoBaoCunShiBai')
  }
}

async function qieHuanQuanYuanJinYan(kai: boolean): Promise<void> {
  try {
    await sheZhiQuanYuanJinYan(qunId, kai)
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', kai ? 'qunQuanYuanJinYanKai' : 'qunQuanYuanJinYanGuan')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunQuanYuanJinYanShiBai')
  }
}

function daKaiFaBuGongGao(): void {
  gongGaoDuiHua.kai = true
  gongGaoDuiHua.bianJiId = null
  gongGaoDuiHua.neiRong = ''
  gongGaoDuiHua.zhiDing = false
  gongGaoDuiHua.xuYaoQueRen = false
  gongGaoDuiHua.faSongGeiXinChengYuan = false
  gongGaoDuiHua.cuoWu = ''
}

function daKaiBianJiGongGao(gongGao: QunGongGao): void {
  gongGaoDuiHua.kai = true
  gongGaoDuiHua.bianJiId = gongGao.id
  gongGaoDuiHua.neiRong = gongGao.nei_rong
  gongGaoDuiHua.zhiDing = gongGao.zhi_ding
  gongGaoDuiHua.xuYaoQueRen = gongGao.xu_yao_que_ren
  gongGaoDuiHua.faSongGeiXinChengYuan = gongGao.fa_song_gei_xin_cheng_yuan
  gongGaoDuiHua.cuoWu = ''
}

function guanBiGongGaoDuiHua(): void {
  if (gongGaoDuiHua.tiJiaoZhong) return
  gongGaoDuiHua.kai = false
}

async function tiJiaoGongGao(): Promise<void> {
  if (gongGaoDuiHua.tiJiaoZhong) return
  const neiRong = gongGaoDuiHua.neiRong.trim()
  if (!neiRong) {
    gongGaoDuiHua.cuoWu = huoQuFanYi('qunLiao', 'qunGongGaoWeiKong')
    return
  }
  gongGaoDuiHua.tiJiaoZhong = true
  gongGaoDuiHua.cuoWu = ''
  try {
    if (gongGaoDuiHua.bianJiId) {
      await bianJiQunGongGao(qunId, gongGaoDuiHua.bianJiId, {
        neiRong,
        zhiDing: gongGaoDuiHua.zhiDing,
        xuYaoQueRen: gongGaoDuiHua.xuYaoQueRen,
        faSongGeiXinChengYuan: gongGaoDuiHua.faSongGeiXinChengYuan,
      })
    } else {
      await faBuQunGongGao(qunId, {
        neiRong,
        zhiDing: gongGaoDuiHua.zhiDing,
        xuYaoQueRen: gongGaoDuiHua.xuYaoQueRen,
        faSongGeiXinChengYuan: gongGaoDuiHua.faSongGeiXinChengYuan,
      })
    }
    gongGaoDuiHua.kai = false
    await 群聊仓库.shuaXinDangQianQun()
  } catch {
    gongGaoDuiHua.cuoWu = huoQuFanYi('qunLiao', gongGaoDuiHua.bianJiId ? 'qunGongGaoBianJiShiBai' : 'qunGongGaoFaBuShiBai')
  } finally {
    gongGaoDuiHua.tiJiaoZhong = false
  }
}

function shanChuGongGao(gongGao: QunGongGao): void {
  queRen.value = {
    biaoTi: huoQuFanYi('qunLiao', 'qunGongGaoShanChu'),
    miaoShu: huoQuFanYi('qunLiao', 'qunGongGaoShanChuQueRen'),
    queRenWenAn: huoQuFanYi('qunLiao', 'shanChu'),
    weiXian: true,
    leiXing: 'shan_chu_gonggao',
    gongGao,
    zhiXing: async () => {
      await shanChuQunGongGao(qunId, gongGao.id)
      await 群聊仓库.shuaXinDangQianQun()
    },
  }
}

async function queRenGongGao(gongGao: QunGongGao): Promise<void> {
  try {
    await queRenQunGongGao(qunId, gongGao.id)
    await 群聊仓库.shuaXinDangQianQun()
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunGongGaoQueRenShiBai')
  }
}

function dianJiChengYuanTouXiang(cy: QunChengYuan): void {
  if (cy.cheng_yuan_lei_xing === '角色' && cy.jiao_se_id) {
    void router.push(`/dui-xiang-xin-xi/${encodeURIComponent(cy.jiao_se_id)}`)
    return
  }
  if (cy.cheng_yuan_lei_xing === '用户' && cy.yong_hu_id) {
    void router.push(`/dui-xiang-xin-xi/${encodeURIComponent(cy.yong_hu_id)}`)
  }
}

async function qieHuanGuanLi(cy: QunChengYuan): Promise<void> {
  tiShiWenZi.value = ''
  const xinJiaoSe = cy.jiao_se === '管理员' ? '成员' : '管理员'
  try {
    await sheZhiQunChengYuanJiaoSe(qunId, cy.id, xinJiaoSe)
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', xinJiaoSe === '管理员' ? 'qunSheZhiGuanLiChengGong' : 'qunQuXiaoGuanLiChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunJiaoSeSheZhiShiBai')
  }
}

function daKaiJinYan(cy: QunChengYuan): void {
  if (cy.jin_yan_zhong) {
    void jieChuJinYan(cy)
    return
  }
  jinYanDuiHua.kai = true
  jinYanDuiHua.chengYuan = cy
  jinYanDuiHua.miao = 600
}

async function jieChuJinYan(cy: QunChengYuan): Promise<void> {
  tiShiWenZi.value = ''
  try {
    await sheZhiQunChengYuanJinYan(qunId, cy.id, 0)
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunJieChuJinYanChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunJinYanShiBai')
  }
}

async function tiJiaoJinYan(): Promise<void> {
  const cy = jinYanDuiHua.chengYuan
  if (!cy || caoZuoZhong.value) return
  caoZuoZhong.value = true
  tiShiWenZi.value = ''
  try {
    await sheZhiQunChengYuanJinYan(qunId, cy.id, jinYanDuiHua.miao)
    jinYanDuiHua.kai = false
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunJinYanChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunJinYanShiBai')
  } finally {
    caoZuoZhong.value = false
  }
}

function daKaiYiChu(cy: QunChengYuan): void {
  yiChuLaHei.value = false
  queRen.value = {
    biaoTi: huoQuFanYi('qunLiao', 'qunYiChuChengYuan'),
    miaoShu: huoQuFanYi('qunLiao', 'qunYiChuQueRen').replace('{ming}', xianShiChengYuanMing(cy)),
    queRenWenAn: huoQuFanYi('qunLiao', 'qunYiChuChengYuan'),
    weiXian: true,
    leiXing: 'yi_chu',
    chengYuan: cy,
    zhiXing: async ({ jiaRuHeiMingDan }) => {
      await yiChuQunChengYuan(qunId, cy.id, jiaRuHeiMingDan)
      await shuaXinQuanBu()
    },
  }
}

function daKaiYiChuWoDeAi(cy: QunChengYuan): void {
  queRen.value = {
    biaoTi: huoQuFanYi('qunLiao', 'qunYiChuWoDeAi'),
    miaoShu: huoQuFanYi('qunLiao', 'qunYiChuWoDeAiQueRen').replace('{ming}', xianShiChengYuanMing(cy)),
    queRenWenAn: huoQuFanYi('qunLiao', 'qunYiChuWoDeAi'),
    weiXian: true,
    leiXing: 'yi_chu_wo_ai',
    chengYuan: cy,
    zhiXing: async () => {
      await yiChuQunChengYuan(qunId, cy.id, false)
      await shuaXinQuanBu()
    },
  }
}

function guanBiQueRen(): void {
  if (caoZuoZhong.value) return
  queRen.value = null
}

async function zhiXingQueRen(): Promise<void> {
  const xiang = queRen.value
  if (!xiang || caoZuoZhong.value) return
  caoZuoZhong.value = true
  tiShiWenZi.value = ''
  try {
    await xiang.zhiXing({ jiaRuHeiMingDan: yiChuLaHei.value })
    if (xiang.leiXing === 'yi_chu' || xiang.leiXing === 'yi_chu_wo_ai') {
      tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunYiChuChengGong')
    } else if (xiang.leiXing === 'zhuan_rang') {
      tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunZhuanRangChengGong')
    } else if (xiang.leiXing === 'tui_chu') {
      tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunTuiChuChengGong')
    } else if (xiang.leiXing === 'jie_san') {
      tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunJieSanChengGong')
    }
    queRen.value = null
  } catch {
    tiShiWenZi.value = huoQuFanYi(
      'qunLiao',
      xiang.leiXing === 'yi_chu' || xiang.leiXing === 'yi_chu_wo_ai'
        ? 'qunYiChuShiBai'
        : xiang.leiXing === 'zhuan_rang'
          ? 'qunZhuanRangShiBai'
          : xiang.leiXing === 'tui_chu'
            ? 'qunTuiChuShiBai'
            : xiang.leiXing === 'jie_san'
              ? 'qunJieSanShiBai'
              : 'qunGongGaoShanChuShiBai',
    )
    queRen.value = null
  } finally {
    caoZuoZhong.value = false
  }
}

async function shenQingJieShou(shenQing: QunShenQing): Promise<void> {
  tiShiWenZi.value = ''
  try {
    await shenPiQunShenQing(qunId, shenQing.id, 'accepted')
    await shuaXinQuanBu()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunShenQingChuLiChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunShenQingChuLiShiBai')
  }
}

async function shenQingJuJue(shenQing: QunShenQing, laHei: boolean): Promise<void> {
  tiShiWenZi.value = ''
  try {
    await shenPiQunShenQing(qunId, shenQing.id, 'rejected', laHei)
    await shuaXinQuanBu()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunShenQingChuLiChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunShenQingChuLiShiBai')
  }
}

async function qieHuanAiZhuDong(ai: QunAiSheZhiXiang, zhi: boolean): Promise<void> {
  tiShiWenZi.value = ''
  try {
    await sheZhiQunAiZhuDong(qunId, ai.jiao_se_id, zhi)
    aiSheZhiLieBiao.value = await huoQuQunAiSheZhi(qunId)
    await 群聊仓库.shuaXinDangQianQun()
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunAiSheZhiBaoCunChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunAiSheZhiBaoCunShiBai')
  }
}

async function yiChuHeiMingDan(hei: QunHeiMingDanXiang): Promise<void> {
  tiShiWenZi.value = ''
  try {
    await yiChuQunHeiMingDan(qunId, hei.id)
    heiMingDanLieBiao.value = await huoQuQunHeiMingDan(qunId)
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunYiChuHeiMingDanChengGong')
  } catch {
    tiShiWenZi.value = huoQuFanYi('qunLiao', 'qunYiChuHeiMingDanShiBai')
  }
}

async function daKaiYaoQing(): Promise<void> {
  yaoQingDuiHua.kai = true
  yaoQingDuiHua.xuanHaoYouIds = []
  yaoQingDuiHua.xuanJiaoSeIds = []
  yaoQingDuiHua.tiShi = ''
  try {
    const [haoYouLie, aiLie] = await Promise.all([huoQuHaoYouLieBiao(), huoQuWoDeAiLieBiao()])
    const yiZaiYongHu = new Set(
      chengYuanLieBiao.value.filter((cy) => cy.yong_hu_id).map((cy) => cy.yong_hu_id as string),
    )
    const yiZaiJiaoSe = new Set(
      chengYuanLieBiao.value.filter((cy) => cy.jiao_se_id).map((cy) => cy.jiao_se_id as string),
    )
    yaoQingDuiHua.haoYou = haoYouLie
      .filter((h) => !yiZaiYongHu.has(h.id))
      .map((h) => ({ id: h.id, ming: h.ni_cheng || h.yong_hu_ming || huoQuFanYi('qunLiao', 'weiMingMing') }))
    yaoQingDuiHua.ai = aiLie.filter((a) => !yiZaiJiaoSe.has(a.id))
  } catch {
    yaoQingDuiHua.tiShi = huoQuFanYi('qunLiao', 'jiaZaiShiBai')
  }
}

function qieHuanYaoQingHaoYou(id: string, xuan: boolean): void {
  if (xuan) {
    if (!yaoQingDuiHua.xuanHaoYouIds.includes(id)) yaoQingDuiHua.xuanHaoYouIds = [...yaoQingDuiHua.xuanHaoYouIds, id]
  } else {
    yaoQingDuiHua.xuanHaoYouIds = yaoQingDuiHua.xuanHaoYouIds.filter((x) => x !== id)
  }
}

function qieHuanYaoQingAi(id: string, xuan: boolean): void {
  if (xuan) {
    if (!yaoQingDuiHua.xuanJiaoSeIds.includes(id)) yaoQingDuiHua.xuanJiaoSeIds = [...yaoQingDuiHua.xuanJiaoSeIds, id]
  } else {
    yaoQingDuiHua.xuanJiaoSeIds = yaoQingDuiHua.xuanJiaoSeIds.filter((x) => x !== id)
  }
}

async function tiJiaoYaoQing(): Promise<void> {
  if (yaoQingDuiHua.tiJiaoZhong) return
  if (!yaoQingDuiHua.xuanHaoYouIds.length && !yaoQingDuiHua.xuanJiaoSeIds.length) {
    yaoQingDuiHua.tiShi = huoQuFanYi('qunLiao', 'qunYaoQingWuKeXuan')
    return
  }
  yaoQingDuiHua.tiJiaoZhong = true
  yaoQingDuiHua.tiShi = ''
  try {
    const jieGuo = await yaoQingQunChengYuan(qunId, {
      yongHuIds: yaoQingDuiHua.xuanHaoYouIds,
      jiaoSeIds: yaoQingDuiHua.xuanJiaoSeIds,
    })
    yaoQingDuiHua.kai = false
    await shuaXinQuanBu()
    tiShiWenZi.value = jieGuo.dai_shen_he.length
      ? huoQuFanYi('qunLiao', 'qunYaoQingDaiShenHe')
      : huoQuFanYi('qunLiao', 'qunYaoQingChengGong')
  } catch {
    yaoQingDuiHua.tiShi = huoQuFanYi('qunLiao', 'qunYaoQingShiBai')
  } finally {
    yaoQingDuiHua.tiJiaoZhong = false
  }
}

function daKaiZhuanRang(): void {
  zhuanRangDuiHua.kai = true
  zhuanRangDuiHua.muBiaoId = ''
}

function tiJiaoZhuanRang(): void {
  const muBiaoId = zhuanRangDuiHua.muBiaoId
  if (!muBiaoId) return
  const muBiao = keZhuanRangChengYuan.value.find((cy) => cy.yong_hu_id === muBiaoId)
  zhuanRangDuiHua.kai = false
  queRen.value = {
    biaoTi: huoQuFanYi('qunLiao', 'qunZhuanRangQunZhu'),
    miaoShu: huoQuFanYi('qunLiao', 'qunZhuanRangQueRen').replace('{ming}', muBiao ? xianShiChengYuanMing(muBiao) : ''),
    queRenWenAn: huoQuFanYi('qunLiao', 'qunZhuanRangQunZhu'),
    weiXian: true,
    leiXing: 'zhuan_rang',
    zhiXing: async () => {
      await zhuanRangQunZhu(qunId, muBiaoId)
      await shuaXinQuanBu()
    },
  }
}

function daKaiTuiChu(): void {
  queRen.value = {
    biaoTi: huoQuFanYi('qunLiao', 'qunTuiChuQunLiao'),
    miaoShu: huoQuFanYi('qunLiao', 'qunTuiChuQueRen'),
    queRenWenAn: huoQuFanYi('qunLiao', 'qunTuiChuQunLiao'),
    weiXian: true,
    leiXing: 'tui_chu',
    zhiXing: async () => {
      await tuiQun(qunId)
      try {
        await 群聊仓库.shuaXinQunLieBiao()
      } catch {
        void 0
      }
      void router.replace({ path: '/hao-you', query: { mianban: 'qun' } })
    },
  }
}

function daKaiJieSan(): void {
  queRen.value = {
    biaoTi: huoQuFanYi('qunLiao', 'qunJieSanQunLiao'),
    miaoShu: huoQuFanYi('qunLiao', 'qunJieSanQueRen'),
    queRenWenAn: huoQuFanYi('qunLiao', 'qunJieSanQunLiao'),
    weiXian: true,
    leiXing: 'jie_san',
    zhiXing: async () => {
      await jieSanQun(qunId)
      try {
        await 群聊仓库.shuaXinQunLieBiao()
      } catch {
        void 0
      }
      void router.replace({ path: '/hao-you', query: { mianban: 'qun' } })
    },
  }
}

watch(
  () => 群聊仓库.dangQianXunQing,
  () => {
    tongBuBiaoDan()
  },
)

watch(
  () => 群聊仓库.zuiXinBianGeng,
  (shiJian) => {
    if (!shiJian || shiJian.qun_id !== qunId) return
    if (shiJian.dong_zuo === 'jie_san') return
    void shuaXinQuanBu().catch(() => {})
  },
)

watch(
  () => 群聊仓库.zuiXinShenQing,
  (shiJian) => {
    if (shiJian && shiJian.qun_id === qunId) void shuaXinGuanLiShuJu()
  },
)

watch(
  () => 群聊仓库.zuiXinGongGao,
  (shiJian) => {
    if (shiJian && shiJian.qun_id === qunId) void shuaXinQuanBu().catch(() => {})
  },
)

onMounted(async () => {
  群聊仓库.sheZhiDangQianYongHu(woDeId.value)
  群聊仓库.lianJieSocket()
  await 首屏加载()
  await 首屏就绪()
})

onUnmounted(() => {
  群聊仓库.qingKong()
})
</script>

<style scoped>
.qun-ziliao-ye {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-12);
  min-height: 100%;
  padding: var(--jiange-12);
  background: var(--beijing-qianse);
  color: var(--wenben-zhuse);
}

.qun-ziliao-ding-bu {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.qun-ziliao-fanhui {
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: 18px;
  cursor: pointer;
}

.qun-ziliao-biaoti {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.qun-ziliao-tishi {
  margin: 0;
  padding: var(--jiange-6) var(--jiange-10);
  border-radius: 10px;
  background: var(--beijing-kaopian);
  color: var(--wenben-ciuse);
  font-size: 13px;
}

.qun-ziliao-ka {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  padding: var(--jiange-12);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 14px;
  background: var(--beijing-kaopian);
}

.qun-ziliao-ka-tou {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-xiao);
}

.qun-ziliao-ka-biaoti {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.qun-ziliao-ji-shu {
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-ziliao-tou {
  display: flex;
  align-items: center;
  gap: var(--jiange-12);
}

.qun-ziliao-touxiang {
  flex: none;
  display: inline-flex;
  width: 56px;
  height: 56px;
  overflow: hidden;
  border-radius: 50%;
  background: var(--beijing-qianse);
}

.qun-ziliao-touxiang-tu {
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

.qun-ziliao-tou-wen {
  flex: 1 1 auto;
  min-width: 0;
}

.qun-ziliao-ming {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
}

.qun-ziliao-hao {
  display: flex;
  align-items: center;
  gap: var(--jiange-6);
  margin: var(--jiange-2) 0 0;
  font-size: 13px;
  color: var(--wenben-ciuse);
}

.qun-ziliao-fuzhi {
  padding: 0 var(--jiange-6);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: 11px;
  cursor: pointer;
}

.qun-ziliao-fu {
  margin: var(--jiange-2) 0 0;
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-ziliao-jianjie {
  margin: 0;
  font-size: 13px;
  color: var(--wenben-ciuse);
  white-space: pre-wrap;
}

.qun-ziliao-shuoming {
  margin: 0;
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-ziliao-kong {
  margin: 0;
  font-size: 13px;
  color: var(--wenben-tishi);
}

.qun-ziliao-an {
  flex: none;
  padding: var(--jiange-4) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: 12px;
  cursor: pointer;
}

.qun-ziliao-an:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.qun-ziliao-an--zhu {
  border-color: transparent;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
}

.qun-ziliao-an--wei {
  border-color: transparent;
  background: var(--cuowu-yanse);
  color: var(--wenben-zhuse);
}

.qun-ziliao-tuichu {
  width: 100%;
  padding: var(--jiange-xiao) var(--jiange-12);
  font-size: 14px;
}

.qun-gonggao-xiang {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-4);
  padding: var(--jiange-xiao);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 12px;
  background: var(--beijing-qianse);
}

.qun-gonggao-xiang-tou {
  display: flex;
  flex-wrap: wrap;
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
  margin: 0;
  font-size: 14px;
  white-space: pre-wrap;
  word-break: break-word;
}

.qun-gonggao-xiang-di {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--jiange-6);
}

.qun-gonggao-que-ren-shu {
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-gonggao-yi-que {
  font-size: 12px;
  color: var(--chenggong-yanse);
}

.qun-chengyuan-lie {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  margin: 0;
  padding: 0;
  list-style: none;
}

.qun-chengyuan-xiang {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
  padding: var(--jiange-6) 0;
  border-bottom: 1px solid var(--biankuang-yanse);
}

.qun-chengyuan-touxiang-an {
  flex: none;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

.qun-chengyuan-wen {
  flex: 1 1 auto;
  min-width: 0;
}

.qun-chengyuan-ming {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--jiange-4);
  margin: 0;
  font-size: 14px;
}

.qun-chengyuan-fu {
  margin: var(--jiange-2) 0 0;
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

.qun-jiaose-biaoji--ai {
  background: var(--chenggong-yanse);
}

.qun-jiaose-biaoji--jin {
  background: var(--cuowu-yanse);
}

.qun-chengyuan-caozuo {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--jiange-4);
  max-width: 45%;
}

.qun-shezhi-hang {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-xiao);
  padding: var(--jiange-4) 0;
}

.qun-shezhi-biaoqian {
  flex: none;
  font-size: 13px;
  color: var(--wenben-ciuse);
}

.qun-shezhi-kongzhi {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--jiange-6);
  min-width: 0;
}

.qun-shezhi-shuru {
  width: 200px;
  max-width: 100%;
  padding: var(--jiange-6) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 10px;
  background: var(--beijing-qianse);
  color: var(--wenben-zhuse);
  font-size: 13px;
}

.qun-shezhi-san-tai {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-4);
}

.qun-santai-an {
  padding: var(--jiange-4) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 999px;
  background: transparent;
  color: var(--wenben-ciuse);
  font-size: 12px;
  cursor: pointer;
}

.qun-santai-an--xuan {
  border-color: transparent;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
}

.qun-guanli-kuai {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
  padding: var(--jiange-xiao) 0;
  border-top: 1px solid var(--biankuang-yanse);
}

.qun-guanli-biaoti {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.qun-shenqing-xiang {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-6);
  padding: var(--jiange-xiao);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 12px;
  background: var(--beijing-qianse);
}

.qun-shenqing-tou {
  display: flex;
  align-items: flex-start;
  gap: var(--jiange-xiao);
}

.qun-shenqing-wen {
  flex: 1 1 auto;
  min-width: 0;
}

.qun-shenqing-ming {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.qun-shenqing-fu {
  margin: var(--jiange-2) 0 0;
  font-size: 12px;
  color: var(--wenben-ciuse);
}

.qun-shenqing-ai {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--jiange-4);
  margin: var(--jiange-2) 0 0;
  font-size: 12px;
  color: var(--wenben-tishi);
}

.qun-shenqing-caozuo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--jiange-6);
}

.qun-duihua-nei {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
}

.qun-duihua-xiao-biaoti {
  margin: var(--jiange-4) 0 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--wenben-ciuse);
}

.qun-duihua-wenben {
  width: 100%;
  padding: var(--jiange-xiao);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 10px;
  background: var(--beijing-qianse);
  color: var(--wenben-zhuse);
  font-size: 14px;
  resize: vertical;
}

.qun-duihua-hang {
  display: flex;
  align-items: center;
  gap: var(--jiange-xiao);
}

.qun-duihua-cuowu {
  margin: 0;
  font-size: 12px;
  color: var(--cuowu-yanse);
}

.qun-duihua-shuo-ming {
  margin: 0;
  font-size: 13px;
  color: var(--wenben-ciuse);
}

.qun-zhuanrang-an {
  padding: var(--jiange-6) var(--jiange-10);
  border: 1px solid var(--biankuang-yanse);
  border-radius: 10px;
  background: transparent;
  color: var(--wenben-zhuse);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.qun-zhuanrang-an--xuan {
  border-color: transparent;
  background: var(--qiangdiao);
  color: var(--wenben-zhuse);
}

.qun-yincang-shuru {
  display: none;
}

.qun-ziliao-erweima {
  display: flex;
  flex-direction: column;
  gap: var(--jiange-xiao);
  padding-top: var(--jiange-xiao);
  border-top: 1px solid var(--biankuang-yanse);
}

.qun-ziliao-erweima-tou {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--jiange-xiao);
}

.qun-ziliao-erweima-biaoti {
  font-size: 14px;
  font-weight: 600;
  color: var(--wenben-zhuse);
}

.qun-ziliao-erweima-nei {
  display: flex;
  align-items: center;
  gap: var(--jiange-12);
  flex-wrap: wrap;
}

.qun-erweima-kuang {
  flex: none;
  width: 132px;
  height: 132px;
  padding: var(--jiange-6);
  border-radius: 10px;
  background: var(--beijing-kaopian);
  border: 1px solid var(--biankuang-yanse);
}

.qun-erweima-tu {
  display: block;
  width: 100%;
  height: 100%;
}

.qun-ziliao-erweima-wen {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--jiange-6);
  min-width: 0;
  flex: 1;
}

.qun-ziliao-erweima-shuo {
  margin: 0;
  font-size: 13px;
  color: var(--wenben-ciuse);
}

.qun-ziliao-erweima-lianjie {
  margin: 0;
  max-width: 100%;
  font-size: 12px;
  color: var(--wenben-zhuse);
  word-break: break-all;
}

@media (max-width: 640px) {
  .qun-ziliao-ye {
    padding: var(--jiange-xiao);
  }

  .qun-chengyuan-xiang {
    flex-wrap: wrap;
  }

  .qun-chengyuan-caozuo {
    max-width: 100%;
    justify-content: flex-start;
  }

  .qun-shezhi-hang {
    flex-direction: column;
    align-items: flex-start;
  }

  .qun-shezhi-kongzhi {
    justify-content: flex-start;
  }
}
</style>
