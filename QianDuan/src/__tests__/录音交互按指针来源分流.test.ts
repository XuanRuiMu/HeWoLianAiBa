import { describe, it, expect, vi, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import 语音录音条 from '@/components/聊天/语音录音条.vue'
import 输入工具栏 from '@/components/聊天/输入工具栏.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { 粗指针媒体查询, 录音交互方式, 是触摸指针, 预测触摸设备 } from '@/utils/录音交互'

const 粗指针媒体查询值 = 粗指针媒体查询
const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')
const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')
const 器源 = 读('composables/use录音.ts')

function 造指针(lei: string): { pointerType: string } {
  return { pointerType: lei }
}

function 八卦指针(元素: Element, 型: string, 指针类型: string): void {
  const 事 = new Event(型, { bubbles: true, cancelable: true })
  Object.defineProperty(事, 'pointerType', { value: 指针类型 })
  Object.defineProperty(事, 'clientX', { value: 90 })
  Object.defineProperty(事, 'clientY', { value: 90 })
  元素.dispatchEvent(事)
}

function 造捕获探针(元素: Element) {
  const setPointerCapture = vi.fn()
  const releasePointerCapture = vi.fn()
  Object.defineProperty(元素, 'setPointerCapture', { value: setPointerCapture, configurable: true })
  Object.defineProperty(元素, 'releasePointerCapture', { value: releasePointerCapture, configurable: true })
  Object.defineProperty(元素, 'hasPointerCapture', { value: () => true, configurable: true })
  return { setPointerCapture, releasePointerCapture }
}

function 派发完整指针(
  元素: Element,
  型: string,
  指针类型: string,
  x: number,
  y: number,
): void {
  const 事 = new Event(型, { bubbles: true, cancelable: true })
  Object.defineProperty(事, 'pointerType', { value: 指针类型 })
  Object.defineProperty(事, 'pointerId', { value: 7 })
  Object.defineProperty(事, 'clientX', { value: x })
  Object.defineProperty(事, 'clientY', { value: y })
  元素.dispatchEvent(事)
}

const 工具栏基础属性 = {
  faSongWenZi: '发送',
  luYinBiaoTi: '语音',
  biaoQingBiaoTi: '表情',
  gengDuoBiaoTi: '更多',
  luYinDaiJi: true,
}

function 挂工具栏() {
  return mount(输入工具栏, { props: { ...工具栏基础属性 } })
}

function 挂录音条(补: Record<string, unknown> = {}) {
  return mount(语音录音条, {
    props: {
      luYinMoShi: true,
      luYinZhong: true,
      luYinShangHuaQuXiao: false,
      luYinHuaDongZhuanWenZi: false,
      luYinBoXing: [0, 0, 0, 0],
      luYinMiao: 2,
      ...补,
    },
    global: { stubs: { teleport: true } },
  })
}

describe('录音交互按指针来源分流', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('触摸指针走按住说话', () => {
    expect(是触摸指针(造指针('touch'))).toBe(true)
    expect(录音交互方式(造指针('touch'))).toBe('anZhu')
  })

  it('鼠标指针走点一次开始', () => {
    expect(是触摸指针(造指针('mouse'))).toBe(false)
    expect(录音交互方式(造指针('mouse'))).toBe('dianJi')
  })

  it('触控笔按鼠标处理，不做长按滑动', () => {
    expect(录音交互方式(造指针('pen'))).toBe('dianJi')
  })

  it('缺指针类型时退回粗指针媒体查询', () => {
    vi.stubGlobal('matchMedia', undefined)
    expect(预测触摸设备()).toBe(false)
    expect(录音交互方式(null)).toBe('dianJi')
  })

  it('媒体查询命中时无指针类型的事件按触摸处理', () => {
    vi.stubGlobal('matchMedia', (ti: string) => ({
      matches: ti === '(hover: none) and (pointer: coarse)',
      media: ti,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
    expect(预测触摸设备()).toBe(true)
    expect(录音交互方式(undefined)).toBe('anZhu')
  })
})

describe('录音条与录音器接线', () => {
  const 条源 = 读('components/聊天/语音录音条.vue')

  it('录音条只监听指针事件，不再双绑触摸事件', () => {
    expect(条源).toContain('@pointerdown.prevent="chuLiAnXia"')
    expect(条源).toContain('@pointermove="chuLiYiDong"')
    expect(条源).toContain('@pointerup.prevent="chuLiSongKai"')
    expect(条源).not.toContain('@touchstart')
    expect(条源).not.toContain('@touchmove')
    expect(条源).not.toContain('@touchend')
    expect(条源).not.toContain('@touchcancel')
  })

  it('点按模式短路上滑取消与滑动转文字，鼠标移动不会丢掉录音', () => {
    expect(条源).toContain("if (!anZhuMoShi.value) return")
    expect(器源).toContain('function dianJiLuYin()')
    expect(器源).toContain('if (luYinZhong.value) void wanChengLuYin(true)')
  })

  it('鼠标模式下即使转文字态为真，也不显示滑动手势文案', async () => {
    const 包 = 挂录音条({ luYinHuaDongZhuanWenZi: true, luYinShangHuaQuXiao: true })
    八卦指针(包.find('.luyin-anzhu-an').element, 'pointerdown', 'mouse')
    await 包.vm.$nextTick()
    const 文 = 包.find('.luyin-anzhu-an').text()
    expect(文).toBe(huoQuFanYi('duoMeiTi', 'dianJiJieShuFaSong'))
    expect(文).not.toContain(huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi'))
    expect(文).not.toContain(huoQuFanYi('duoMeiTi', 'shangHuaQuXiao'))
    expect(包.find('.luyin-anzhu-an').classes()).not.toContain('zhuan-wen-zi')
    expect(包.find('.luyin-anzhu-an').classes()).not.toContain('yao-quxiao')
    包.unmount()
  })

  it('转文字按钮与滑动手势提示用不同文案键', () => {
    expect(条源).toContain("huoQuFanYi('duoMeiTi', 'zhuanWenZi')")
    expect(条源).toContain("huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi')")
    expect(条源).toContain("huoQuFanYi('duoMeiTi', 'dianJiShuoHua')")
    expect(条源).toContain("huoQuFanYi('duoMeiTi', 'dianJiJieShuFaSong')")
  })

  it('两页都把点按事件接到录音器', () => {
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页).toContain('@dian-ji="dianJiLuYin"')
      expect(页).toMatch(/dianJiLuYin,[\s\S]{0,320}?\} = use录音\(/)
    }
  })
})

describe('FP04 可见按钮同一次按住手势', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('触摸按下真实可见按钮直接启动录音，不依赖指针捕获也能收到后续指针', async () => {
    vi.stubGlobal('matchMedia', (ti: string) => ({
      matches: ti === 粗指针媒体查询值,
      media: ti,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
    const 包 = 挂工具栏()
    const 按钮 = 包.find('.yuyin-zhunbei-an')
    const 探针 = 造捕获探针(按钮.element)
    派发完整指针(按钮.element, 'pointerdown', 'touch', 100, 300)
    await 包.vm.$nextTick()
    expect(包.emitted('kaiShi')).toHaveLength(1)
    expect(包.emitted('zhunBei')).toBeUndefined()
    expect(探针.setPointerCapture).not.toHaveBeenCalled()
    派发完整指针(按钮.element, 'pointermove', 'touch', 240, 300)
    派发完整指针(按钮.element, 'pointerup', 'touch', 240, 300)
    expect(包.emitted('yiDong')).toHaveLength(1)
    expect(包.emitted('songKai')).toHaveLength(1)
    expect(包.emitted('quXiao')).toBeUndefined()
    包.unmount()
  })

  it('指针类型缺失时按设备预测回退为按住手势', async () => {
    vi.stubGlobal('matchMedia', (ti: string) => ({
      matches: ti === 粗指针媒体查询值,
      media: ti,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
    const 包 = 挂工具栏()
    const 按钮 = 包.find('.yuyin-zhunbei-an')
    造捕获探针(按钮.element)
  派发完整指针(按钮.element, 'pointerdown', '', 100, 300)
    await 包.vm.$nextTick()
    expect(包.emitted('kaiShi')).toHaveLength(1)
    expect(包.emitted('zhunBei')).toBeUndefined()
    包.unmount()
  })

  it('上滑取消与横滑转文字由捕获元素转发出去', async () => {
    vi.stubGlobal('matchMedia', (ti: string) => ({
      matches: ti === 粗指针媒体查询值,
      media: ti,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
    const 包 = 挂工具栏()
    const 按钮 = 包.find('.yuyin-zhunbei-an')
    造捕获探针(按钮.element)
    派发完整指针(按钮.element, 'pointerdown', 'touch', 100, 300)
    派发完整指针(按钮.element, 'pointermove', 'touch', 100, 200)
    派发完整指针(按钮.element, 'pointercancel', 'touch', 100, 200)
    expect(包.emitted('yiDong')).toHaveLength(1)
    expect(包.emitted('quXiao')).toHaveLength(1)
    expect(包.emitted('songKai')).toBeUndefined()
    包.unmount()
  })

  it('桌面鼠标按下只走待机预备，不捕获也不直接启动，保持两段式', async () => {
    vi.stubGlobal('matchMedia', (ti: string) => ({
      matches: false,
      media: ti,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
    const 包 = 挂工具栏()
    const 按钮 = 包.find('.yuyin-zhunbei-an')
    const 探针 = 造捕获探针(按钮.element)
    派发完整指针(按钮.element, 'pointerdown', 'mouse', 100, 300)
    派发完整指针(按钮.element, 'pointermove', 'mouse', 240, 300)
    派发完整指针(按钮.element, 'pointerup', 'mouse', 240, 300)
    await 包.vm.$nextTick()
    expect(包.emitted('zhunBei')).toHaveLength(1)
    expect(包.emitted('kaiShi')).toBeUndefined()
    expect(包.emitted('yiDong')).toBeUndefined()
    expect(包.emitted('songKai')).toBeUndefined()
    expect(探针.setPointerCapture).not.toHaveBeenCalled()
    包.unmount()
  })

  it('两页在输入工具栏上把按住全序列接到同一录音入口', () => {
    for (const 源 of [聊天页源, 好友页源]) {
      const 起点 = 源.indexOf('<ShuRuGongJuLan')
      expect(起点).toBeGreaterThan(-1)
      const 片段 = 源.slice(起点, 源.indexOf('>', 起点))
      expect(片段).toContain('@zhun-bei="zhunBeiLuYin"')
      expect(片段).toContain('@kai-shi="kaiShiLuYin"')
      expect(片段).toContain('@yi-dong="chuLiLuYinYiDong"')
      expect(片段).toContain('@song-kai="songKaiLuYin"')
      expect(片段).toContain('@qu-xiao="quXiaoLuYin"')
    }
  })

  it('两条 kaiShi 路径汇入同一个带启动保护的函数', () => {
    expect(器源).toContain('if (luYinZhong.value || luYinQiBuChuLiZhong) return')
    expect(器源).toContain('async function kaiShiLuYin()')
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页.match(/@kai-shi="kaiShiLuYin"/g) ?? []).toHaveLength(2)
    }
  })
})
