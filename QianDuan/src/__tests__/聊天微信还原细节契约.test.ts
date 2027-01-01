import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'
import 引用条 from '@/components/聊天/引用条.vue'
import 图片预览 from '@/components/聊天/图片预览.vue'
import 消息行 from '@/components/聊天/消息行.vue'
import 语音气泡 from '@/components/聊天/语音气泡.vue'
import 气泡容器 from '@/components/聊天/气泡容器.vue'
import 文本内联, { 计算字体上升 } from '@/components/聊天/文本内联.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { use输入区展开档 } from '@/composables/use输入区展开档'
import { 声明块清单, 按档解析全部, 声明位置, 求几何算式 } from './主题令牌真源'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 聊天页源 = 读('views/聊天页面.vue')
const 全局样式源 = 读('styles/全局.css')
const 好友页源 = 读('views/好友聊天.vue')
const 引用条源 = 读('components/聊天/引用条.vue')
const 输入区源 = 读('components/聊天/图文输入区.vue')
const 图片气泡源 = 读('components/聊天/图片气泡.vue')
const 图文块源 = 读('components/聊天/图文块.vue')
const 图片块源 = 读('components/聊天/图片块.vue')
const 输入栏源 = 读('components/聊天/输入工具栏.vue')
const 更多面板源 = 读('components/聊天/更多面板.vue')

function 取规则(源: string, 选择器: string): string {
  const 命中 = new RegExp(`${选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[^}]*\\}`).exec(源)
  return 命中 ? 命中[0] : ''
}

function 取函数(源: string, 声明: string): string {
  const 起点 = 源.indexOf(声明)
  if (起点 < 0) return ''
  const 终点 = 源.indexOf('\n}', 起点)
  return 终点 < 0 ? '' : 源.slice(起点, 终点 + 2)
}

describe('聊天页大图预览收编为共享组件', () => {
  it('页面只留一份预览实现，内联遮罩整套删除', () => {
    expect(聊天页源).toContain("import TuPianYuLan from '@/components/聊天/图片预览.vue'")
    expect(聊天页源).toContain('<TuPianYuLan')
    expect(聊天页源).toContain('@geng-xin-xia-biao="yuLanXiaBiao = $event"')
    expect(聊天页源).not.toContain('tuPianYuLanURL')
    expect(聊天页源).not.toContain('tupian-yulan-zhezhao')
    expect(聊天页源).not.toContain('tupian-yulan-da-tu')
    expect(聊天页源).not.toContain('tupian-yulan-guanbi')
  })

  it('预览列表按消息时间收集图文块与独立图片消息', () => {
    expect(聊天页源).toContain('const quanBuTuPianDiZhi = computed')
    const 收集 = 取函数(聊天页源, 'const quanBuTuPianDiZhi = computed')
    expect(收集).toContain('聊天仓库.xiaoXiLieBiao')
    expect(收集).toContain('huoQuXianShiKuai(xiaoXi)')
    expect(收集).toContain("kuai.lei_xing === 'tupian'")
    expect(收集).toContain('TuPianYuLanLeiXing')
    expect(聊天页源).toContain('new Set<string>(TuPianXiaoXiLeiXing)')
    expect(收集).toContain('xiaoXi.yi_che_hui')
    const 打开 = 取函数(聊天页源, 'function daKaiTuPianYuLan')
    expect(打开).toContain('quanBuTuPianDiZhi.value')
    expect(打开).toContain('indexOf(diZhi)')
    expect(打开).toContain('yuLanXiaBiao.value = suoYin >= 0 ? suoYin : 0')
    expect(取函数(聊天页源, 'function guanBiTuPianYuLan')).toContain('yuLanXiaBiao.value = null')
  })

  it('表情包与普通图片共用同一图片块原子，外壳档仍经消息行下发', () => {
    expect(聊天页源).toContain(':wai-ke-lei-ming="qiPaoWaiKeLeiMing(xiaoXi)"')
    expect(聊天页源).toContain("return 'biaoqingbao-waike'")
    expect(聊天页源).toContain('<TuPianQiPao')
    expect(聊天页源).not.toContain('shi-biao-qing-bao')
    expect(聊天页源).toContain('@dian-ji="daKaiTuPianYuLan(xiaoXi, $event)"')
    expect(取规则(图片气泡源, '.tupian-qipao')).toContain('cursor: zoom-in')
    expect(图片气泡源).toContain('<TuPianKuai')
    expect(图片气泡源).not.toContain(':shi-biao-qing-bao')
    expect(图片气泡源).toContain(':lei-bie="leiBie"')
    expect(取规则(图片块源, '.tupian-kuai-tu')).toContain('cursor: zoom-in')
  })

  it('图片块可见边即盒子边：按宽高比自适应，表情包按墨迹 bbox 裁透明留白', () => {
    const 原子 = 取规则(图片块源, '.tupian-kuai-tu')
    expect(原子).toContain('max-height: var(--tuwen-tu-zuidabian)')
    expect(原子).toContain('max-width: var(--tuwen-tu-zuidabian)')
    expect(原子).toContain('border-radius: var(--yuanjiao-xiao)')
    expect(原子).not.toContain('object-fit')
    expect(原子).not.toMatch(/^\s*(width|height):/m)
    const 裁切壳 = 取规则(图片块源, '.tupian-kuai--cai')
    expect(裁切壳).toContain('overflow: hidden')
    expect(图片块源).toContain('读取墨迹边界')
    expect(图片块源).not.toContain('getImageData')
    expect(图片块源).toContain('图片裁边规格.最小留白')
    expect(图片块源).toContain('图片裁边规格.最大留白比')
    expect(读('utils/图片墨迹.ts')).toContain('最大留白比: 0.3')
    for (const 源 of [图片气泡源, 图文块源]) {
      expect(源).toContain('<TuPianKuai')
      expect(源).not.toContain('object-fit')
      expect(源).not.toContain('border-radius: 6px')
    }
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页).toContain('<TuPianQiPao')
      expect(页).toContain('<TuWenKuai')
      expect(页).not.toContain('class="tupian-qipao"')
      expect(页).not.toContain('class="tupian-xianshi"')
      expect(页).not.toContain('.tupian-xianshi {')
      expect(页).not.toContain('.tuwen-kuai-tu {')
    }
    expect(更多面板源).toContain('class="gengduo-rukou"')
  })
})

describe('输入栏还原微信顺序并收成唯一真源', () => {
  function 输入栏片段(): string {
    const 命中 = /<div\s+class="shuru-rongqi"[^>]*>/.exec(输入栏源)
    return 命中 ? 输入栏源.slice(命中.index) : ''
  }

  it('语音在最左，输入框挂载点居中，表情在右，发送在扩展面板左侧', () => {
    const 栏 = 输入栏片段()
    expect(栏.length).toBeGreaterThan(0)
    const 序 = [
      'class="yuyin-anniu"',
      '<slot />',
      'class="biaoqing-anniu"',
      'class="fasong-anniu"',
      'class="gengduo-plus-anniu"',
    ]
    let 上个 = -1
    for (const 记 of 序) {
      const 当前 = 栏.indexOf(记)
      expect(当前, `输入栏缺少或错位：${记}`).toBeGreaterThan(上个)
      上个 = 当前
    }
  })

  it('两页只接线，输入栏与更多面板皮肤各只剩组件一份', () => {
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页).toContain('<ShuRuGongJuLan')
      expect(页).toContain('<GengDuoMianBan')
      expect(页).not.toContain('.shuru-rongqi {')
      expect(页).not.toContain('.meiti-rukou')
      expect(页).not.toContain('.gengduo-rukou')
      expect(页).not.toContain('.fasong-anniu {')
    }
    expect(输入栏源).toContain('.yuyin-anniu')
    expect(输入栏源).toContain('.gengduo-plus-anniu')
    expect(输入栏源).toContain('.fasong-anniu {')
    expect(更多面板源).toContain('.gengduo-mianban {')
    expect(更多面板源).toContain('.gengduo-rukou {')
  })

  it('字数计数器删除，展开按钮移入工具栏表情左侧，未展开时透明占位且不可交互', () => {
    expect(聊天页源).not.toContain('zifu-jishu')
    expect(聊天页源).not.toContain('.zifu-chaochu')
    expect(聊天页源).not.toContain('.shuru-dibu-hang')
    expect(输入区源).not.toContain('>展开<')
    expect(输入区源).not.toContain('>收起<')
    expect(输入区源).not.toContain('zhan-kai-anniu')
    const 栏 = 输入栏片段()
    const 展开位 = 栏.indexOf('class="zhan-kai-anniu"')
    const 表情位 = 栏.indexOf('class="biaoqing-anniu"')
    expect(展开位).toBeGreaterThan(-1)
    expect(表情位).toBeGreaterThan(展开位)
    expect(输入栏源).toContain(
      'const 可收起 = computed(() => props.keZhanKai && !props.luYinDaiJi && !props.luYinZhong)',
    )
    expect(输入栏源).toContain(':class="{ \'ke-jian\': 可收起 }"')
    expect(输入栏源).toContain('data-testid="zhan-kai-anniu"')
    expect(输入栏源).toContain('@click="emit(\'qie-huan-zhan-kai\')"')
    expect(输入栏源).toContain("emit('qie-huan-zhan-kai')")
    expect(输入栏源).toContain(':aria-label="zhanKai ? shouQiBiaoTi : zhanKaiBiaoTi"')
    expect(输入栏源).toContain(':aria-hidden="!可收起"')
    expect(输入栏源).toContain(':tabindex="可收起 ? 0 : -1"')
    expect(输入栏源).toContain('zhanKaiAnRef.value.blur()')
    expect(huoQuFanYi('liaoTian', 'zhanKai')).toBe('展开')
    expect(huoQuFanYi('liaoTian', 'shouQi')).toBe('收起')
    expect(输入栏源).toContain('<path d="M6 10.2 12 4.6l6 5.6" />')
    expect(输入栏源).toContain('<path d="M6 13.8l6 5.6 6-5.6" />')
    const 按钮 = 取规则(输入栏源, '.zhan-kai-anniu')
    expect(按钮).toContain('position: relative')
    expect(按钮, '不可见时保留槽位').toContain('display: flex')
    expect(按钮, '不可见时只隐藏视觉').toContain('visibility: hidden')
    expect(按钮, '显隐不得切 display').not.toContain('display: none')
    expect(按钮).toContain('width: var(--shuru-zhan-kai-kuan-du)')
    expect(按钮).toContain('min-width: var(--shuru-zhan-kai-kuan-du)')
    expect(按钮).toContain('flex-shrink: 0')
    expect(按钮).not.toContain('position: absolute')
    expect(按钮, '显隐不动宽度').not.toContain('width 180ms')
    const 可见 = 取规则(输入栏源, '.zhan-kai-anniu.ke-jian')
    expect(可见).toContain('visibility: visible')
    expect(可见, '可见态不得再改 display').not.toContain('display')
    expect(输入栏源, '展开态由同一组路径旋转得出，不再换图标').not.toContain(
      '<path d="M6 4.6 12 10.2l6-5.6" />',
    )
    expect(输入栏源, '展开态由同一组路径旋转得出，不再换图标').not.toContain(
      '<path d="M6 19.4l6-5.6 6 5.6" />',
    )
    expect(输入栏源.match(/<g class="zhan-kai-hua"/g) ?? []).toHaveLength(2)
    expect(取规则(输入栏源, '.zhan-kai-hua')).toContain('transform-box: fill-box')
    expect(取规则(输入栏源, '.zhan-kai-hua')).toContain('transform-origin: center')
    expect(取规则(输入栏源, '.zhan-kai-hua--shou')).toContain('transform: rotate(180deg)')
    expect(输入栏源).not.toContain('scaleY(-1)')
  })

  it('未展开高度固定整一行，右端滚动条常态上色，展开由按钮手动控制', () => {
    expect(取规则(输入区源, '.shuru-kuang')).toContain('height: var(--shuru-changtai-gao-du)')
    expect(取规则(输入区源, '.shuru-kuang')).toContain('min-height: var(--shuru-changtai-gao-du)')
    expect(取规则(输入区源, '.shuru-kuang')).toContain('max-height: var(--shuru-changtai-gao-du)')
    expect(取规则(输入区源, '.shuru-kuang')).toContain('overflow-y: auto')
    expect(取规则(输入区源, '.shuru-kuang')).not.toContain('padding-right')
    expect(输入区源, '输入框与全局滚动条皮肤只留一份').not.toContain('::-webkit-scrollbar')
    expect(全局样式源, '全局轨道常显').toMatch(
      /::-webkit-scrollbar-track\s*\{\s*background:\s*var\(--gundong-tiao-guidao\)/,
    )
    expect(全局样式源, '全局滑块常显').toMatch(
      /::-webkit-scrollbar-thumb\s*\{\s*background:\s*var\(--gundong-tiao-huakuai\)/,
    )
    expect(全局样式源, '全站共用同一套 hover 配色').toContain('::-webkit-scrollbar-thumb:hover')
    expect(输入区源, '滚动条不再跟 hover 走').not.toContain(':hover::-webkit-scrollbar')
    expect(输入区源, '滚动条不再跟着焦点走，点别处不会消失').not.toContain(
      '.shuru-kuang:focus::-webkit-scrollbar',
    )
    expect(输入区源, '不再有滚动中临时上色').not.toContain('gun-dong-zhong')
    expect(取规则(输入区源, '.shuru-kuang'), '滚动条常态占位').toContain(
      'scrollbar-gutter: stable',
    )
    const 展开规则 = 取规则(输入区源, '.shuru-kuang.zhan-kai')
    expect(展开规则).toContain('height: auto')
    expect(展开规则).toContain(
      'max-height: var(--shuru-zhan-kai-dangqian, var(--shuru-zhan-kai-gao-du))',
    )
    expect(输入区源).toContain('function 应用展开上限')
    expect(输入区源).toContain('function 测量可用高')
    expect(展开规则, '展开只切高度，不得改宽度或字号').not.toMatch(/(?:^|[{;\s])(?:width|min-width|max-width|font-size|padding)\s*:/)
    const 浅色 = 按档解析全部('light', 声明块清单())
    const 基础原值 = 浅色.get('--shuru-changtai-gao-du') ?? ''
    const 展开原值 = 浅色.get('--shuru-zhan-kai-gao-du') ?? ''
    expect(基础原值).toContain('var(--shuru-kuang-hangao)')
    expect(基础原值, '未展开高度必须整一行').not.toContain('var(--shuru-kuang-hangao) * 2')
    expect(基础原值).not.toBe(展开原值)
    expect(求几何算式(基础原值)).toBeGreaterThan(0)
    expect(展开原值).toContain('var(--shi-jiao-kou-gao-du)')
    expect(求几何算式(浅色.get('--shuru-tubiao-chicun') ?? '')).toBeGreaterThan(0)
    expect(浅色.has('--shuru-zhan-kai-anniu-you-jian-ju')).toBe(false)
    expect(浅色.has('--shuru-zhan-kai-anniu-zhan-wei-kuan')).toBe(false)
    expect(浅色.has('--shuru-zhan-kai-anniu-chicun')).toBe(false)
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页).toContain(':zhan-kai="shuRuKuangZhanKai"')
      expect(页).toContain(':ke-zhan-kai="zhanKaiKeJian"')
      expect(页).toContain('@qie-huan-zhan-kai="qieHuanZhanKaiDang"')
      expect(页).toContain('@nei-rong-bian-hua="shuRuQuDuoHang = $event"')
      expect(页).toContain('qieHuanZhanKaiDang } = use输入区展开档')
    }
  })

  it('展开收起走高度过渡，内联高度四处清理且高度变化接回钉底', () => {
    expect(取规则(输入区源, '.shuru-kuang')).toContain(
      'transition: height var(--shuru-gao-du-guodu) var(--quxian-tan-chu)',
    )
    expect(读('styles/设计令牌.css'), '过渡时长进输入区令牌段，组件内不再写裸毫秒').toContain(
      '--shuru-gao-du-guodu: var(--dongxiao-biaozhun);',
    )
    expect(输入区源).not.toMatch(/--shuru-gao-du-guodu:\s*\d/)
    const 目标 = 取函数(输入区源, 'function 目标高')
    expect(目标, '内容高走量内容高，读的是真实内容而不是被撑开的高度').toContain('量内容高(cao)')
    expect(目标).toContain('折叠高(cao)')
    expect(目标).toContain('Math.min(...上限)')
    expect(目标).toContain('可用高')
    expect(取函数(输入区源, 'function 播放高度过渡'), '过渡两端都用像素，auto 只做落位态').toContain(
      '起始高 > 0 ? 起始高',
    )
    const 播放 = 取函数(输入区源, 'function 播放高度过渡')
    expect(播放).toContain("cao.style.maxHeight = 'none'")
    expect(播放).toContain('void cao.offsetHeight')
    expect(播放).toContain('transitionDuration')
    expect(输入区源).toContain('@transitioncancel="处理高度过渡取消"')
    expect(取函数(输入区源, 'function 处理高度过渡取消')).toContain('清理内联高()')
    expect(取函数(输入区源, 'function 处理高度过渡结束')).toContain('清理内联高()')
    expect(输入区源).toContain("window.visualViewport?.addEventListener('resize', 处理视口变化)")
    const 上报 = 取函数(输入区源, 'function 上报高度')
    expect(上报).toContain("emit('gao-bian', 高)")
    expect(上报).toContain('清理内联高()')
    expect(输入区源).toContain('尺寸观察.observe(bianJiQiRef.value)')
    expect(输入区源).toContain("(e: 'gao-bian', gao: number): void")
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页).toContain('@gao-bian="chuLiMianBanGaoBian"')
    }
  })

  it('软折行溢出判据留在输入区，经事件上抛，内部不再持有展开状态', () => {
    expect(输入区源).not.toContain('const duoHang = ref(false)')
    expect(输入区源).toContain("(e: 'nei-rong-bian-hua', duoHang: boolean): void")
    expect(输入区源).toContain("emit('nei-rong-bian-hua', yiChu)")
    const 判定 = 取函数(输入区源, 'function shiFouDuoHang')
    expect(判定).toContain('cao.scrollHeight')
    expect(判定).toContain('parseFloat(fengGe.lineHeight)')
    expect(判定).toContain('danHangGao * 收起可见行数 + 1')
    expect(输入区源).toContain('const 收起可见行数 = 1')
    expect(读('composables/use输入区展开档.ts')).toContain('!yiLai.duoHang?.value')
  })

  it('多行与图片不自动展开，手动展开后回到单行才收起', async () => {
    const 展开档源 = 读('composables/use输入区展开档.ts')
    expect(展开档源).not.toMatch(/if \(yiLai\.youTuPianKuai\.value \|\| yiLai\.duoHang\?\.value\)\s*\{\s*shuRuKuangZhanKai\.value = true/)
    expect(展开档源).toContain('if (shuRuKuangZhanKai.value && danHangDang())')
    const 文本 = ref('第一行\n第二行')
    const 有图 = ref(false)
    const 多行 = ref(true)
    const 展开档 = use输入区展开档({ shuRuNeiRong: 文本, youTuPianKuai: 有图, duoHang: 多行 })
    expect(展开档.danHangDang()).toBe(false)
    await nextTick()
    expect(展开档.shuRuKuangZhanKai.value).toBe(false)
    展开档.qieHuanZhanKaiDang()
    expect(展开档.shuRuKuangZhanKai.value).toBe(true)
    文本.value = '单行'
    多行.value = false
    await nextTick()
    expect(展开档.shuRuKuangZhanKai.value).toBe(false)
  })

  it('展开档单一真源由两页接线，聊天页非输入区状态保持原样', () => {
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页).toContain("import { use输入区展开档 } from '@/composables/use输入区展开档'")
      expect(页).toContain('youTuPianKuai: daiFaYouTuPian')
      expect(页).toContain('duoHang: shuRuQuDuoHang')
    }
    expect(聊天页源).toContain('guanBiWeiJiGanYu()')
    expect(聊天页源).toContain('qieHuanLuYinMoShi')
    expect(聊天页源).toContain('qieHuanEmojiMianBan')
  })

  // 需求2 变更：手机版的加号与发送键改为同槽互斥（有内容才切发送），
  // 桌面与 iPad 维持「发送常驻 + 加号并存」。旧契约「发送与加号并存常驻」
  // 只对桌面成立，故本节改断桌面分支，手机分支由 手机工具栏同槽互斥 测试覆盖。
  it('桌面发送与加号并存常驻，手机改同槽互斥，发送态由禁用滤镜表达', () => {
    const 栏 = 输入栏片段()
    expect(栏).toContain('v-if="!shiShouJi"')
    expect(栏).toContain('class="shou-ji-cao-wei"')
    expect(栏).toContain('v-if="youNeiRong"')
    expect(栏).toContain('class="fasong-anniu shou-ji-fasong-anniu"')
    expect(栏).toContain(':disabled="!keFaSong"')
    expect(栏).toContain("emit('fa-song')")
    expect(栏).toContain("@click.stop=\"emit('dian-ji-geng-duo')\"")
    expect(栏).not.toContain('v-if="keFaSong"')
    expect(取规则(输入栏源, '.fasong-anniu')).toContain('height: var(--shuru-kongzhi-gao-du)')
    expect(取规则(输入栏源, '.fasong-anniu')).toContain('line-height: 1')
    const 禁用规则 = 取规则(输入栏源, '.fasong-anniu:disabled')
    expect(禁用规则).toContain('filter: brightness(var(--fasong-anniu-jinyong-liang-du))')
    expect(禁用规则).not.toContain('--qu-xiao-jia-shen')
    expect(禁用规则).not.toContain('--fasong-anniu-jinyong-beijing')
    expect(禁用规则).not.toMatch(/brightness\(\s*0?\.\d/)
    expect(输入栏源).toContain('.fasong-anniu:hover:not(:disabled)')
    expect(输入栏源).toContain('filter: brightness(1.08)')
    expect(输入栏源).not.toContain('opacity: 0.85')
    expect(聊天页源).toContain(':ke-fa-song="keYiFaSong"')
    expect(好友页源).toContain(':ke-fa-song="youKeFaSong"')
    expect(聊天页源).not.toContain('watch(keYiFaSong')
  })

  it('发送按钮禁用压暗走专用亮度令牌，深浅两档成对且恰为共享加深的两倍', () => {
    const 块们 = 声明块清单()
    const 浅色 = 按档解析全部('light', 块们)
    const 深色 = 按档解析全部('dark', 块们)
    const 浅值 = 浅色.get('--fasong-anniu-jinyong-liang-du')
    const 深值 = 深色.get('--fasong-anniu-jinyong-liang-du')
    expect(浅值, '浅色档未定义发送按钮禁用亮度令牌').toBe('0.64')
    expect(深值, '深色档未定义发送按钮禁用亮度令牌').toBe('0.64')
    expect(声明位置('--fasong-anniu-jinyong-liang-du', 块们)).toEqual({
      共用: false,
      浅色: true,
      深色: true,
    })
    const 浅共享 = 浅色.get('--qu-xiao-jia-shen')
    const 深共享 = 深色.get('--qu-xiao-jia-shen')
    expect(浅共享, '浅色档跨模块共享加深令牌不得被本需求改动').toBe('0.82')
    expect(深共享, '深色档跨模块共享加深令牌不得被本需求改动').toBe('0.82')
    expect(1 - Number(浅值)).toBeCloseTo(2 * (1 - Number(浅共享)), 10)
    expect(1 - Number(深值)).toBeCloseTo(2 * (1 - Number(深共享)), 10)
    expect(输入栏源.match(/\.fasong-anniu:disabled\s*\{/g) ?? []).toHaveLength(1)
    expect(输入栏源.match(/\.fasong-anniu\s*\{/g) ?? []).toHaveLength(1)
    expect(输入栏源).not.toContain('--qu-xiao-jia-shen')
    const 忙碌规则 = 取规则(全局样式源, ".anniu-zhuyao[aria-busy='true']")
    expect(忙碌规则).toContain('filter: brightness(var(--qu-xiao-jia-shen))')
    expect(忙碌规则).not.toContain('--fasong-anniu-jinyong-liang-du')
  })
})

describe('历史消息只留滚动到顶自动加载', () => {
  it('顶部常驻按钮与死样式删除，自动触发保留加载中互斥', () => {
    expect(聊天页源).not.toContain('jiazaigengduo')
    expect(聊天页源).not.toContain('chehui-anniu')
    const 滚动 = 取函数(聊天页源, 'function chuLiGunDong')
    expect(滚动).toContain('scrollTop <= 20')
    expect(滚动).toContain('!聊天仓库.jiaZaiGengDuoZhong')
    expect(滚动).toContain('jiaZaiGengDuo()')
    expect(取函数(聊天页源, 'async function jiaZaiGengDuo')).toContain(
      'if (!聊天仓库.haiYouGengDuo || 聊天仓库.jiaZaiGengDuoZhong) return',
    )
  })
})

describe('引用条只剩昵称与摘要', () => {
  it('不再前置「引用」二字', () => {
    expect(引用条源).not.toContain("huoQuFanYi('liaoTian', 'yinYong')")
    expect(引用条源).not.toContain('yinyong-tiao-biaoti')
    const 包 = mount(引用条, { props: { zhaiYao: '今晚月色真美', faSongZheMing: '林小满' } })
    expect(包.get('.yinyong-tiao-zhaiyao').text()).toBe('林小满: 今晚月色真美')
    expect(包.text()).not.toContain('引用')
  })

  it('缺发送者名时只渲染摘要', () => {
    const 包 = mount(引用条, { props: { zhaiYao: '只在远处凝望' } })
    expect(包.get('.yinyong-tiao-zhaiyao').text()).toBe('只在远处凝望')
  })
})

describe('共享大图预览承担会话内连续翻看', () => {
  const 三张 = ['http://localhost/1.png', 'http://localhost/2.png', 'http://localhost/3.png']

  function 挂预览(tu: string[], xiaBiao: number | null) {
    return mount(图片预览, {
      props: { tu, xiaBiao },
      global: { stubs: { teleport: true } },
      attachTo: document.body,
    })
  }

  it('多张显示页码并支持方向键循环切换', async () => {
    const 包 = 挂预览(三张, 0)
    const 遮罩 = 包.get('.tupian-yulan-zhezhao')
    expect(包.get('.tupian-yulan-da-tu').attributes('src')).toBe(三张[0])
    expect(包.get('.tupian-yulan-ye-ma').text()).toBe('1/3')
    await 遮罩.trigger('keydown.right')
    expect(包.emitted('geng-xin-xia-biao')?.[0]).toEqual([1])
    await 遮罩.trigger('keydown.left')
    await 遮罩.trigger('keydown.left')
    expect(包.emitted('geng-xin-xia-biao')?.[1]).toEqual([2])
    包.unmount()
  })

  it('点背景与关闭按钮都退出预览', async () => {
    const 包 = 挂预览(三张, 1)
    await 包.get('.tupian-yulan-zhezhao').trigger('click')
    expect(包.emitted('guan-bi')).toHaveLength(1)
    await 包.get('.tupian-yulan-guanbi').trigger('click')
    expect(包.emitted('guan-bi')).toHaveLength(2)
    包.unmount()
  })

  it('图片周围空白区域可点击关闭，点击图片本身不关闭', () => {
    const 源 = readFileSync(resolve(根, 'components/聊天/图片预览.vue'), 'utf8')
    const 容器 = /\.tupian-yulan-shi\s*\{([^}]*)\}/.exec(源)?.[1] ?? ''
    expect(容器).toContain('pointer-events: none')
    const 图 = /\.tupian-yulan-da-tu\s*\{([^}]*)\}/.exec(源)?.[1] ?? ''
    expect(图).toContain('pointer-events: auto')
    const 长图 = /\.tupian-yulan-shi--chang-tu\s*\{([^}]*)\}/.exec(源)?.[1] ?? ''
    expect(长图).toContain('pointer-events: auto')
    expect(源).toContain('@click.self="guanBi"')
  })

  it('单张不显示页码，下标为空时不渲染遮罩', () => {
    const 单张 = 挂预览([三张[0]], 0)
    expect(单张.find('.tupian-yulan-ye-ma').exists()).toBe(false)
    单张.unmount()
    const 关闭 = 挂预览(三张, null)
    expect(关闭.find('.tupian-yulan-zhezhao').exists()).toBe(false)
    关闭.unmount()
  })
})

describe('待发图片删除按钮落在右上角', () => {
  it('定位由 left 改为 right，删除入口仍走无障碍按钮', () => {
    const 规则 = 取规则(输入区源, '.dai-fa-kuai-shanchu')
    expect(规则).toContain('right: 0')
    expect(规则).not.toContain('left: 0')
    expect(输入区源).toContain("shanChu.className = 'dai-fa-kuai-shanchu'")
    expect(输入区源).toContain("huoQuFanYi('duoMeiTi', 'kuaiShanChu')")
  })
})

describe('语音转写徽标由语音气泡独占渲染', () => {
  function 挂语音气泡(属性: Record<string, unknown>) {
    return mount(语音气泡, {
      props: {
        xiaoXi: { mei_ti_shi_chang_hao_miao: 5000 },
        boFangZhong: false,
        jinDuMiao: 0,
        zongMiao: 5,
        ...属性,
      },
    })
  }

  it('转写中只出状态行，文案走翻译表', () => {
    const 包 = 挂语音气泡({ zhuanXieZhong: true })
    expect(包.find('.yuyin-zhuanwenzi-zhuangtai').exists()).toBe(true)
    expect(包.get('.yuyin-zhuanwenzi-zhuangtai').text()).toBe(
      huoQuFanYi('liaoTian', 'yuYinZhuanWenZiZhong'),
    )
    expect(包.find('.yuyin-zhuanwenzi').exists()).toBe(false)
    包.unmount()
  })

  it('展开态是可点按钮，点击回到组件的折叠事件并带上折叠读屏文案', async () => {
    const 包 = 挂语音气泡({ zhuanWenZhanKai: true, zhuanWenBen: '今晚月色真美', shiBenRen: true })
    const 按钮 = 包.get('button.yuyin-zhuanwenzi')
    expect(按钮.text()).toBe('今晚月色真美')
    expect(按钮.attributes('aria-label')).toBe(huoQuFanYi('liaoTian', 'zheDie'))
    expect(按钮.classes()).toContain('yuyin-zhuanwenzi--benren')
    await 按钮.trigger('click')
    expect(包.emitted('qieHuanZhuanWenZi')).toHaveLength(1)
    expect(包.emitted('qieHuan')).toBeUndefined()
    包.unmount()
  })

  it('失败态只出红色文本档，不带按钮语义', () => {
    const 包 = 挂语音气泡({ zhuanWenShiBai: true })
    const 徽标 = 包.get('.yuyin-zhuanwenzi')
    expect(徽标.element.tagName).toBe('SPAN')
    expect(徽标.classes()).toContain('yuyin-zhuanwenzi--shibai')
    expect(徽标.text()).toBe(huoQuFanYi('liaoTian', 'yuYinZhuanWenZiShiBai'))
    包.unmount()
  })
})

describe('发送状态角标由消息行独占渲染', () => {
  function 挂行(属性: Record<string, unknown>) {
    return mount(消息行, { props: { shiBenRen: true, xianShiTouXiang: false, ...属性 } })
  }

  it('两个状态都不给时不渲染角标容器', () => {
    const 包 = 挂行({})
    expect(包.find('.fasong-zhuangtai').exists()).toBe(false)
    包.unmount()
  })

  it('发送中渲染转圈，失败渲染可点按钮并派发重新发送', async () => {
    const 圈 = 挂行({ faSongZhong: true, faSongTiShi: huoQuFanYi('liaoTian', 'faSongZhong') })
    expect(圈.get('.fasong-zhuangtai').classes()).toContain('fasong-zhuangtai')
    expect(圈.find('.fasong-zhuangtai-zhuanquan').exists()).toBe(true)
    expect(圈.find('.fasong-shibai-jiaobiao').exists()).toBe(false)
    圈.unmount()

    const 包 = 挂行({ faSongShiBai: true, faSongTiShi: huoQuFanYi('liaoTian', 'chongXinFaSong') })
    const 按钮 = 包.get('button.fasong-shibai-jiaobiao')
    expect(按钮.attributes('type')).toBe('button')
    expect(按钮.attributes('aria-label')).toBe(huoQuFanYi('liaoTian', 'chongXinFaSong'))
    await 按钮.trigger('click')
    expect(包.emitted('chongXinFaSong')).toHaveLength(1)
    包.unmount()
  })
})

describe('FP11 聊天排版守卫', () => {
  const 消息行源 = 读('components/聊天/消息行.vue')
  const 气泡容器源 = 读('components/聊天/气泡容器.vue')
  const 令牌源 = 读('styles/设计令牌.css')

  function 取行规则(选择器: string): string {
    return 取规则(消息行源, 选择器)
  }

  function 取令牌(名: string): string {
    const 命中 = new RegExp(`${名}\\s*:\\s*([^;]+);`).exec(令牌源)
    return 命中?.[1]?.trim() ?? ''
  }

  it('消息行给气泡稳定宽度基准，不再随发送状态有无收缩', () => {
    expect(取行规则('.xiaoxi-xiangmu')).toContain('width: 100%')
    expect(取行规则('.xiaoxi-xiangmu')).toContain('min-width: 0')
    const 状态 = 取行规则('.fasong-zhuangtai')
    expect(状态).toContain('position: absolute')
    expect(状态).not.toContain('flex-shrink')
    expect(状态).toMatch(/top:\s*50%/)
  })

  it('发送失败感叹号贴在气泡内侧，右侧气泡在左、左侧气泡在右', () => {
    const 状态 = 取行规则('.fasong-zhuangtai')
    expect(状态).not.toContain('right: var(--xiaoxi-zhuangtai-pianyi)')
    expect(取行规则('.yonghu-xiaoxi .fasong-zhuangtai')).toMatch(/right:\s*calc\(100%/)
    expect(取行规则('.jiaose-xiaoxi .fasong-zhuangtai')).toMatch(/left:\s*calc\(100%/)
  })

  it('气泡宽度用令牌脱离126px固定预留，头像与本人态同基准', () => {
    const 起 = 消息行源.indexOf(String.fromCharCode(10) + '.qipao-waike {')
    const 普通 = 消息行源.slice(起, 消息行源.indexOf('}', 起) + 1)
    expect(普通).toContain('max-width: var(--xiaoxi-qipao-zuidakuan)')
    expect(普通).toContain('min-width: 0')
    const 令牌 = 取令牌('--xiaoxi-qipao-zuidakuan')
    expect(令牌).toContain('--touxiang-kuan')
    expect(令牌).toContain('--jiange-10')
    expect(令牌).not.toContain('126px')
    expect(取令牌('--touxiang-kuan')).toBe('40px')
  })

  it('待发与已发图片尺寸共用同一令牌', () => {
    const 平面尺寸 = 取令牌('--xiaoxi-tu-pingmian-chicun')
    expect(平面尺寸).toMatch(/^\d+px$/)
    expect(取令牌('--daifa-kuai-tu-kuan')).toBe('var(--xiaoxi-tu-pingmian-chicun)')
    expect(取令牌('--daifa-kuai-tu-gao')).toBe('var(--xiaoxi-tu-pingmian-chicun)')
    expect(取令牌('--tuwen-tu-zuidabian')).toBe('var(--xiaoxi-tu-pingmian-chicun)')
  })

  it('待发与已发字体行高同源，短文本正常断行而非任意折行', () => {
    expect(取令牌('--shuru-kuang-zihao')).toBe('var(--qipao-zihao)')
    expect(取令牌('--shuru-kuang-hangao')).toBe('var(--qipao-hangao)')
    expect(取规则(气泡容器源, '.qipao-neirong')).toContain('overflow-wrap: anywhere')
    expect(气泡容器源).toContain('word-break: normal')
    expect(气泡容器源).not.toContain('word-break: break-word')
  })

  it('排版宽度不写死平台值，跨屏只走视口无关令牌', () => {
    expect(取令牌('--xiaoxi-qipao-zuidakuan')).not.toContain('vw')
    expect(取行规则('.xiaoxi-xiangmu')).not.toMatch(/max-width:\s*\d+px/)
    expect(消息行源).not.toMatch(/calc\(100% - \d+px\)/)
  })
})

describe('R10 气泡首行不出现空行', () => {
  const 气泡源 = 读('components/聊天/气泡容器.vue')
  const 文本内联源 = 读('components/聊天/文本内联.vue')

  function 挂气泡(neiRong: string) {
    return mount(气泡容器, { props: {}, slots: { default: () => h(文本内联, { neiRong }) } })
  }

  it('零宽基线探针脱离行盒，气泡内容器保留整行最小高', () => {
    const 探针 = 取规则(文本内联源, '.wenben-neilian-jixian')
    expect(探针, '探针规则缺失').not.toBe('')
    expect(探针).toContain('position: absolute')
    expect(探针).toContain('width: 0')
    expect(探针).toContain('height: 0')
    expect(探针).toContain('overflow: hidden')
    expect(探针, '原子行内盒会制造换行机会，长串文字被挤到下一行').not.toContain('inline-block')
    const 内容器 = 取规则(气泡源, '.qipao-neirong-neirong')
    expect(内容器, '气泡内容器规则缺失').not.toBe('')
    expect(内容器).toContain('min-height: 1.45em')
    expect(内容器).toContain('min-height: 1lh')
    expect(内容器).not.toContain('min-height: 0')
    const 量测 = 取函数(文本内联源, 'function 量测字体框')
    expect(量测, '基线量测函数缺失').not.toBe('')
    expect(量测).not.toContain('jiXianTanZhen')
    expect(量测).not.toContain('getBoundingClientRect')
    expect(量测).toContain('计算字体上升(首行.height,')
    expect(文本内联源).not.toContain('jiXianTanZhen')
  })

  it('字体上升由首行矩形高与字体度量求出，与旧探针量测逐值等价', () => {
    const 用例 = [
      { 名: '16px*1.45 断点', 首行高: 21, 字体上: 17, 字体下: 4, 垂直偏移: -0.5, 期望上升: 16.5 },
      { 名: '15px*1.45 窄屏断点', 首行高: 20, 字体上: 16, 字体下: 4, 垂直偏移: -0.5, 期望上升: 15.5 },
      { 名: 'Range 矩形高等于行盒高 23.2', 首行高: 23.2, 字体上: 17, 字体下: 4, 垂直偏移: -0.5, 期望上升: 17.6 },
    ]
    for (const 项 of 用例) {
      const 上升 = 计算字体上升(项.首行高, 项.字体上, 项.字体下, 项.垂直偏移)
      expect(上升, 项.名).toBeCloseTo(项.期望上升, 6)
      const 旧探针量得 = (项.首行高 + 项.字体上 - 项.字体下) / 2 + 项.垂直偏移
      expect(Math.abs(上升 - 旧探针量得), `${项.名} 与旧探针量测偏差`).toBeLessThanOrEqual(0.5)
      const 表情框高 = 项.首行高
      const 垂直对齐 = 上升 - 表情框高
      expect(垂直对齐, `${项.名} 表情 vertical-align`).toBeCloseTo(项.期望上升 - 项.首行高, 6)
    }
    const 行高公式 = (23.2 + 17 - 4) / 2 - 0.5
    const 本机首行高公式 = 计算字体上升(21, 17, 4, -0.5)
    expect(
      Math.abs(行高公式 - 本机首行高公式),
      '本机 Chrome Range 矩形高 21 而非行高 23.2，用行高会把表情顶推离文字顶超过 0.5px',
    ).toBeGreaterThan(0.5)
  })

  it('模板标签间无缩进空白节点，pre-wrap 不会放大出空行', () => {
    const 内联模板 = /<template>([\s\S]*?)<\/template>/.exec(文本内联源)?.[1] ?? ''
    expect(内联模板.length, '文本内联模板缺失').toBeGreaterThan(0)
    expect(内联模板, '文本内联模板标签间存在缩进空白').not.toMatch(/>\s+</)
    expect(气泡源).toContain('<div v-if="wenZiNeiJu" class="qipao-neirong-neirong"><slot /></div>')
    const 包 = 挂气泡('第一行\n第二行')
    try {
      const 内容层 = 包.get('.qipao-neirong-neirong').element
      const 纯空白节点 = [...内容层.querySelectorAll('*')]
        .flatMap((元素) => [...元素.childNodes])
        .filter(
          (节点): 节点 is Text =>
            节点.nodeType === 3 && (节点.textContent ?? '') !== '' && /^\s+$/.test(节点.textContent ?? ''),
        )
      expect(纯空白节点).toHaveLength(0)
      expect(内容层.textContent).toBe('第一行\n第二行')
    } finally {
      包.unmount()
    }
  })

  it('首片段前导空行被剥掉，内部真实换行与正常首行空白原样保留', () => {
    const 用例: Array<[string, string]> = [
      ['\n\n第一行\n第二行', '第一行\n第二行'],
      ['\n123456789', '123456789'],
      ['第一行\n\n第二行', '第一行\n\n第二行'],
      ['\n[微笑]你好', '你好'],
      ['\r\n\r\n你好', '你好'],
      [' \n\t\r\n\r\n第一行\n第二行', '第一行\n第二行'],
      ['  \n  \n  你好', '  你好'],
      ['  第一行', '  第一行'],
      ['\r\n[微笑]你好', '你好'],
    ]
    for (const [输入, 期望] of 用例) {
      const 包 = 挂气泡(输入)
      try {
        expect(
          包.get('.wenben-neilian').element.textContent,
          `输入 ${JSON.stringify(输入)} 渲染出前导空行`,
        ).toBe(期望)
        const 首段文本 = 包.get('.wenben-neilian-wenzi').element.textContent ?? ''
        expect(首段文本, `输入 ${JSON.stringify(输入)} 首片段仍带前导空行`).not.toMatch(
          /^[^\S\r\n]*[\r\n]/,
        )
      } finally {
        包.unmount()
      }
    }
  })
})

describe('R11 输入框还原微信绿发送与正常底色', () => {
  const 块们 = 声明块清单()
  const 浅色 = 按档解析全部('light', 块们)
  const 深色 = 按档解析全部('dark', 块们)

  it('明暗两档各有独立聊天输入底色与发送按钮绿色令牌', () => {
    expect(声明位置('--liaotian-shuru-beijing', 块们)).toEqual({
      共用: false,
      浅色: true,
      深色: true,
    })
    expect(声明位置('--liaotian-fasong-beijing', 块们)).toEqual({
      共用: false,
      浅色: true,
      深色: true,
    })
    expect(浅色.get('--liaotian-shuru-beijing')).toBe('#FFFFFF')
    expect(深色.get('--liaotian-shuru-beijing')).toBe('#2C2C2E')
    expect(浅色.get('--liaotian-fasong-beijing')).toBe('#07C160')
    expect(深色.get('--liaotian-fasong-beijing')).toBe('#34C759')
  })

  it('发送按钮与禁用态吃绿色令牌，不再跟随全局主题色', () => {
    const 发送 = 取规则(输入栏源, '.fasong-anniu')
    expect(发送).toContain('background: var(--liaotian-fasong-beijing)')
    expect(发送).not.toContain('var(--zhuse)')
    const 禁用 = 取规则(输入栏源, '.fasong-anniu:disabled')
    expect(禁用).toContain('background: var(--liaotian-fasong-beijing)')
    expect(禁用).not.toContain('var(--zhuse)')
  })

  it('全局主题色保持蓝粉语义，其它按钮继续吃 --zhuse', () => {
    expect(浅色.get('--zhuse')).toBe('var(--fen-700)')
    expect(深色.get('--zhuse')).toBe('var(--lan-600)')
    expect(输入栏源).toContain('color: var(--zhuse)')
  })

  it('文本输入框与语音待机框底色走聊天输入令牌，只作用于输入框自身', () => {
    const 待机框 = 取规则(输入栏源, '.yuyin-zhunbei-waike')
    expect(待机框).toContain('background: var(--liaotian-shuru-beijing)')
    const 覆写选择器 = ':global(.shuru-rongqi .shuru-zhuti-qu .shuru-kuang-waike)'
    expect(输入栏源).toContain(覆写选择器)
    expect(取规则(输入栏源, 覆写选择器)).toContain('background: var(--liaotian-shuru-beijing)')
    expect(输入栏源, '不得在页脚级覆写卡片底色，表情/更多面板在页脚内').not.toContain(
      ':global(.weixin-shuru)',
    )
    expect(输入栏源, '不得覆写全站 --beijing-kaopian').not.toContain('--beijing-kaopian:')
    expect(输入区源).toContain('background: var(--beijing-kaopian)')
  })
})
