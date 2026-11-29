import { describe, it, expect, vi, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import 语音录音条 from '@/components/聊天/语音录音条.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { 录音交互方式, 是触摸指针, 预测触摸设备 } from '@/utils/录音交互'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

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
  const 器源 = 读('composables/use录音.ts')
  const 聊天页源 = 读('views/聊天页面.vue')
  const 好友页源 = 读('views/好友聊天.vue')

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
    expect(条源).toContain("huoQuFanYi('duoMeiTi', 'dianJiLuYin')")
    expect(条源).toContain("huoQuFanYi('duoMeiTi', 'dianJiJieShuFaSong')")
  })

  it('两页都把点按事件接到录音器', () => {
    for (const 页 of [聊天页源, 好友页源]) {
      expect(页).toContain('@dian-ji="dianJiLuYin"')
      expect(页).toMatch(/dianJiLuYin,[\s\S]{0,320}?\} = use录音\(/)
    }
  })
})
