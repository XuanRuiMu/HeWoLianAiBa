import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import 语音录音条 from '@/components/聊天/语音录音条.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { LuYinPeiZhi } from '@/config/消息配置'
import { 粗指针媒体查询, qingChuJiaoHuLaiYuan } from '@/utils/录音交互'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')
const 录音条源 = 读('components/聊天/语音录音条.vue')
const 工具栏源 = 读('components/聊天/输入工具栏.vue')

const 基础属性 = {
  luYinMoShi: true,
  luYinZhong: false,
  luYinShangHuaQuXiao: false,
  luYinHuaDongZhuanWenZi: false,
  luYinBoXing: Array.from({ length: LuYinPeiZhi.dianPingTiaoShu }, () => 0),
  luYinMiao: 0,
}

function 挂载(chuanShu: Partial<typeof 基础属性> = {}) {
  return mount(语音录音条, {
    props: { ...基础属性, ...chuanShu },
    global: { stubs: { teleport: true } },
  })
}

function 派发指针(元素: Element, 类型: string, 指针类型: string): void {
  const 事件 = new Event(类型, { bubbles: true, cancelable: true })
  Object.defineProperty(事件, 'pointerType', { value: 指针类型 })
  Object.defineProperty(事件, 'clientX', { value: 100 })
  Object.defineProperty(事件, 'clientY', { value: 100 })
  元素.dispatchEvent(事件)
}

describe('语音交互重做', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    qingChuJiaoHuLaiYuan()
  })

  function anZhuangMeiTiChaXun(): void {
    if (typeof window.matchMedia !== 'function') {
      vi.stubGlobal('matchMedia', () => ({
        matches: false,
        media: '',
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }))
    }
  }

  function moNiChuMoSheBei(): void {
    anZhuangMeiTiChaXun()
    vi.spyOn(window, 'matchMedia').mockImplementation((chaXun: string) => ({
      matches: chaXun === 粗指针媒体查询,
      media: chaXun,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList)
  }

  function moNiDianNaoSheBei(): void {
    anZhuangMeiTiChaXun()
    vi.spyOn(window, 'matchMedia').mockImplementation((chaXun: string) => ({
      matches: false,
      media: chaXun,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList)
  }

  it('待机态只在输入框原位显示按住说话，不渲染整页遮罩', () => {
    const 包 = 挂载({ luYinMoShi: false })
    expect(包.find('.luyin-zhezhao').exists()).toBe(false)
    expect(包.find('.luyin-huifan-ceng').exists()).toBe(false)
    const 待机区 = 包.find('.luyin-dai-ji-qu')
    expect(待机区.exists()).toBe(true)
    expect(待机区.find('.yuyin-zhunbei-an').exists()).toBe(true)
    包.unmount()
  })

  it('手机待机态按钮文案来自翻译表，点击派发预备事件而不是立即录音', async () => {
    moNiChuMoSheBei()
    const 包 = 挂载({ luYinMoShi: false })
    const 按钮 = 包.find('.yuyin-zhunbei-an')
    expect(按钮.exists()).toBe(true)
    expect(按钮.text()).toContain(huoQuFanYi('duoMeiTi', 'anZhuShuoHua'))
    await 按钮.trigger('pointerdown')
    expect(包.emitted('zhunBei')).toHaveLength(1)
    expect(包.emitted('kaiShi')).toBeUndefined()
    expect(包.emitted('dianJi')).toBeUndefined()
    包.unmount()
  })

  it('电脑录音只显示计时与点击结束文案，不出现滑动手势提示', () => {
    const 包 = 挂载({
      luYinZhong: true,
      luYinMiao: 7,
      luYinBoXing: Array.from({ length: LuYinPeiZhi.dianPingTiaoShu }, () => 0.5),
    })
    expect(包.find('.luyin-huifan-ceng').exists()).toBe(true)
    expect(包.find('.luyin-bo-xing-qi-pao').exists()).toBe(true)
    expect(包.findAll('.luyin-bo-xing-tiao')).toHaveLength(LuYinPeiZhi.dianPingTiaoShu)
    expect(包.find('.luyin-fa-song-ti-shi').text()).toBe(
      huoQuFanYi('duoMeiTi', 'dianJiJieShuFaSong'),
    )
    expect(包.find('.luyin-zhuan-wen-zi-an').exists()).toBe(false)
    expect(包.find('.luyin-qu-xiao-an').text()).toBe(huoQuFanYi('duoMeiTi', 'quXiaoLuYin'))
    包.unmount()
  })

  it('手机按住录音才显示松手发语音，气泡只留声波，转文字只出现在底部按钮', async () => {
    moNiChuMoSheBei()
    const 待机 = 挂载({ luYinMoShi: true, luYinZhong: false })
    派发指针(待机.find('.luyin-anzhu-an.luyin-zhu-bei-an').element, 'pointerdown', 'touch')
    await 待机.vm.$nextTick()
    expect(待机.emitted('kaiShi')).toHaveLength(1)
    待机.unmount()

    const 包 = 挂载({
      luYinZhong: false,
      luYinMiao: 7,
      luYinBoXing: Array.from({ length: LuYinPeiZhi.dianPingTiaoShu }, () => 0.5),
    })
    派发指针(包.find('.luyin-anzhu-an.luyin-zhu-bei-an').element, 'pointerdown', 'touch')
    await 包.vm.$nextTick()
    expect(包.find('.luyin-fa-song-ti-shi').text()).toBe(
      huoQuFanYi('duoMeiTi', 'songKaiFaYuYin'),
    )
    expect(包.find('.luyin-bo-xing-qi-pao .luyin-zhuan-wen-zi-an').exists()).toBe(false)
    expect(包.find('.luyin-bo-xing-qi-pao').text()).toBe('')
    expect(包.find('.luyin-caozuo-an.zhuanwenzi').text()).toBe(
      huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi'),
    )
    包.unmount()
  })

  it('录音中点击空白派发关闭，点击反馈气泡和操作按钮不误关', async () => {
    const 包 = 挂载({ luYinZhong: true })
    await 包.find('.luyin-huifan-ceng').trigger('click')
    await 包.find('.luyin-bo-xing-qi-pao').trigger('click')
    await 包.find('.luyin-qu-xiao-an').trigger('click')
    expect(包.emitted('guanBi')).toHaveLength(1)
    expect(包.emitted('quXiao')).toHaveLength(1)
    包.unmount()
  })

  it('触屏按下开始、移动和松开发送，鼠标点击开始结束', async () => {
    moNiChuMoSheBei()
    const 手机 = 挂载({ luYinMoShi: false })
    派发指针(手机.find('.luyin-anzhu-an.luyin-zhu-bei-an').element, 'pointerdown', 'touch')
    await 手机.vm.$nextTick()
    expect(手机.emitted('kaiShi')).toHaveLength(1)
    派发指针(手机.find('.luyin-anzhu-an').element, 'pointermove', 'touch')
    派发指针(手机.find('.luyin-anzhu-an').element, 'pointerup', 'touch')
    expect(手机.emitted('yiDong')).toHaveLength(1)
    expect(手机.emitted('songKai')).toHaveLength(1)
    手机.unmount()

    vi.restoreAllMocks()
    moNiDianNaoSheBei()
    const 电脑 = 挂载({ luYinMoShi: false })
    派发指针(电脑.find('.luyin-anzhu-an.luyin-zhu-bei-an').element, 'pointerdown', 'mouse')
    await 电脑.vm.$nextTick()
    expect(电脑.emitted('dianJi')).toHaveLength(1)
    电脑.unmount()
  })

  it('上滑与右滑分别标注取消和转文字', async () => {
    moNiChuMoSheBei()
    const 取消 = 挂载({ luYinZhong: false, luYinShangHuaQuXiao: true })
    派发指针(取消.find('.luyin-anzhu-an.luyin-zhu-bei-an').element, 'pointerdown', 'touch')
    await 取消.vm.$nextTick()
    expect(取消.find('.luyin-qu-xiao-an').classes()).toContain('huo-yue')
    取消.unmount()
    const 转文字 = 挂载({ luYinZhong: false, luYinHuaDongZhuanWenZi: true })
    派发指针(转文字.find('.luyin-anzhu-an.luyin-zhu-bei-an').element, 'pointerdown', 'touch')
    await 转文字.vm.$nextTick()
    expect(转文字.find('.luyin-caozuo-an.zhuanwenzi').classes()).toContain('huo-yue')
    转文字.unmount()
  })

  it('两聊天页使用同一套语音控件状态和关闭接线', () => {
    for (const 源 of [聊天页源, 好友页源]) {
      expect(源).toContain("import YuYinLuYinTiao from '@/components/聊天/语音录音条.vue'")
      expect(源).toContain(':lu-yin-mo-shi="luYinMoShi"')
      expect(源).toContain('@guan-bi="guanBiLuYinMoShi"')
      expect(源).toContain('@kai-shi="kaiShiLuYin"')
      expect(源).toContain('@song-kai="songKaiLuYin"')
    }
    expect(工具栏源).toContain("huoQuFanYi('duoMeiTi', 'anZhuShuoHua')")
  })

  it('输入工具栏在语音待机态把文本输入框替换为按住说话按钮', () => {
    expect(工具栏源).toContain('luYinDaiJi')
    expect(工具栏源).toContain('yuyin-zhunbei-an')
    expect(工具栏源).toContain('待机按钮文案')
    expect(工具栏源).toContain('预测触摸设备')
    expect(工具栏源).toContain("dianJiShuoHua")
  })

  it('输入工具栏可见按钮触摸按下直接启动，后续指针交给常驻接力层，鼠标保持两段式', () => {
    expect(工具栏源).toContain('@pointerdown="chuLiAnXia"')
    expect(工具栏源).toContain('@pointermove="chuLiYiDong"')
    expect(工具栏源).toContain('@pointerup="chuLiSongKai"')
    expect(工具栏源).toContain('@pointercancel="chuLiQuXiao"')
    expect(工具栏源).not.toContain('setPointerCapture')
    expect(录音条源).toContain("window.addEventListener('pointermove'")
    expect(录音条源).toContain("window.addEventListener('pointerup'")
    expect(录音条源).toContain("window.addEventListener('pointercancel'")
    expect(录音条源).toContain('@pointermove="chuLiYiDong"')
    expect(录音条源).toContain('@pointerup.prevent="chuLiSongKai"')
    expect(录音条源).toContain('@pointercancel="chuLiQuXiao"')
    expect(工具栏源).toContain("录音交互方式(shiJian) !== 'anZhu'")
    expect(工具栏源).toContain("emit('kaiShi')")
    expect(工具栏源).toContain("emit('yiDong', shiJian)")
    expect(工具栏源).toContain("emit('songKai')")
    expect(工具栏源).toContain("emit('quXiao')")
    expect(录音条源).toContain('@pointerdown="chuLiYuBei"')
  })

  it('两个聊天页把可见按钮的按住全序列接入同一录音入口', () => {
    for (const 源 of [聊天页源, 好友页源]) {
      const 起点 = 源.indexOf('<ShuRuGongJuLan')
      const 片段 = 源.slice(起点, 源.indexOf('>', 起点))
      for (const 接线 of [
        '@zhun-bei="zhunBeiLuYin"',
        '@kai-shi="kaiShiLuYin"',
        '@yi-dong="chuLiLuYinYiDong"',
        '@song-kai="songKaiLuYin"',
        '@qu-xiao="quXiaoLuYin"',
      ]) {
        expect(片段).toContain(接线)
      }
    }
  })

  it('页面切走与卸载都清理录音资源，聊天页空白点击不影响待机态', () => {
    expect(聊天页源).toContain("document.addEventListener('visibilitychange', chuLiYeMianKeJianXing)")
    expect(聊天页源).toContain('qingLiLuYinZiYuan()')
    expect(好友页源).toContain('qingLiLuYinZiYuan()')
    expect(聊天页源).not.toContain('if (luYinMoShi.value)')
    expect(录音条源).not.toContain('luyin-mianban')
  })
})

describe('U7 语音双区胶囊（方案 C-1）', () => {
  const 录音样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(录音条源)?.[1] ?? ''
  const 录音模板 = /<template>([\s\S]*)<\/template>/.exec(录音条源)?.[1] ?? ''

  it('底部胶囊宽高/圆角/毛玻璃与三区布局走令牌', () => {
    const 包 = 挂载({
      luYinZhong: true,
      luYinMiao: 3,
      luYinBoXing: Array.from({ length: LuYinPeiZhi.dianPingTiaoShu }, () => 0.5),
    })
    try {
      const 胶囊 = 包.find('.luyin-caozuo-hang')
      expect(胶囊.exists()).toBe(true)
      expect(胶囊.classes()).toContain('luyin-caozuo-nang')
      expect(包.find('.luyin-caozuo-hang .luyin-caozuo-an.quxiao').exists()).toBe(true)
      expect(包.find('.luyin-caozuo-hang .luyin-caozuo-an.zhuanwenzi').exists()).toBe(true)
      expect(包.findAll('.luyin-caozuo-hang .luyin-caozuo-tiao').length).toBeGreaterThanOrEqual(12)
      expect(
        包.find('.luyin-caozuo-hang .luyin-caozuo-an.quxiao').find('svg.lucide-chevron-up').exists(),
      ).toBe(true)
      expect(
        包.find('.luyin-caozuo-hang .luyin-caozuo-an.zhuanwenzi').find('svg.lucide-type').exists(),
      ).toBe(true)
    } finally {
      包.unmount()
    }
    expect(录音样式).toMatch(
      /\.luyin-caozuo-hang\s*\{[^}]*width:\s*min\(calc\(100% - var\(--jiange-da\) \* 2\), var\(--zhuangtai-ke-nei-kuan\)\);/,
    )
    expect(录音样式).toMatch(/\.luyin-caozuo-hang\s*\{[^}]*height:\s*56px;/)
    expect(录音样式).toMatch(/\.luyin-caozuo-hang\s*\{[^}]*border-radius:\s*var\(--yuanjiao-da\);/)
    expect(录音样式).toContain('backdrop-filter: blur(')
    expect(录音样式).toContain('var(--beijing-ciuse)')
    expect(录音样式).toContain('var(--zhuse)')
  })

  it('上滑命中切取消主题、右滑命中切转文字主题，类名与命中判定保留', async () => {
    const 取消 = 挂载({ luYinZhong: true, luYinShangHuaQuXiao: true })
    try {
      派发指针(取消.find('.luyin-anzhu-an').element, 'pointerdown', 'touch')
      await 取消.vm.$nextTick()
      expect(取消.find('.luyin-caozuo-hang').classes()).toContain('luyin-caozuo-hang--quxiao')
      expect(取消.find('.luyin-qu-xiao-an').classes()).toContain('huo-yue')
    } finally {
      取消.unmount()
    }
    const 转文字 = 挂载({ luYinZhong: true, luYinHuaDongZhuanWenZi: true })
    try {
      派发指针(转文字.find('.luyin-anzhu-an').element, 'pointerdown', 'touch')
      await 转文字.vm.$nextTick()
      expect(转文字.find('.luyin-caozuo-hang').classes()).toContain('luyin-caozuo-hang--zhuanwenzi')
      expect(转文字.find('.luyin-caozuo-an.zhuanwenzi').classes()).toContain('huo-yue')
    } finally {
      转文字.unmount()
    }
    expect(录音样式).toMatch(/\.luyin-caozuo-hang--quxiao[\s\S]{0,200}var\(--cuowu-yanse\)/)
    expect(录音样式).toMatch(/\.luyin-caozuo-hang--zhuanwenzi[\s\S]{0,200}var\(--chenggong-yanse\)/)
    expect(录音条源).toContain("closest('.luyin-caozuo-an')")
    expect(录音条源).toContain("classList.contains('quxiao')")
    expect(录音条源).toContain("classList.contains('zhuanwenzi')")
  })

  it('AnimatePresence 与 420/34 弹簧回弹，reduced-motion 降级为仅颜色切换', () => {
    expect(录音条源).toContain("from 'motion-v'")
    expect(录音条源).toContain('AnimatePresence')
    expect(录音模板).toMatch(/<AnimatePresence/)
    expect(录音模板).toMatch(/<motion\.div/)
    expect(录音条源).toMatch(/type:\s*'spring'/)
    expect(录音条源).toContain('stiffness: 420')
    expect(录音条源).toContain('damping: 34')
    expect(录音条源).toContain('useReducedMotion')
    expect(录音条源).toMatch(/减少动效\.value\s*\?\s*\{\s*duration:\s*0\s*\}/)
    expect(录音条源).toContain("from '@lucide/vue'")
    expect(录音条源).toContain('ChevronUp')
    expect(录音条源).toContain('Type')
    expect(录音模板).toMatch(/<Type\b/)
    expect(录音条源).not.toContain("content: 'Aa'")
    expect(录音样式).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('离场期间遮罩禁用指针事件，避免吞掉后续点击', async () => {
    const 包 = 挂载({ luYinZhong: true })
    try {
      await 包.setProps({ luYinZhong: false })
      await 包.vm.$nextTick()
      expect(包.find('.luyin-ceng-zu').classes()).toContain('luyin-zheng-zai-li-chang')
      expect(录音样式).toMatch(
        /\.luyin-zheng-zai-li-chang\s+\.luyin-huifan-ceng\s*\{[^}]*pointer-events:\s*none;/,
      )
    } finally {
      包.unmount()
    }
  })
})
