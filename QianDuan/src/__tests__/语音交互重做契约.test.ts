import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import 语音录音条 from '@/components/聊天/语音录音条.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { LuYinPeiZhi } from '@/config/消息配置'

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

  it('录音中显示全屏反馈层，波形气泡和底部操作文案都走翻译表', () => {
    const 包 = 挂载({
      luYinZhong: true,
      luYinMiao: 7,
      luYinBoXing: Array.from({ length: LuYinPeiZhi.dianPingTiaoShu }, () => 0.5),
    })
    expect(包.find('.luyin-huifan-ceng').exists()).toBe(true)
    expect(包.find('.luyin-bo-xing-qi-pao').exists()).toBe(true)
    expect(包.findAll('.luyin-bo-xing-tiao')).toHaveLength(LuYinPeiZhi.dianPingTiaoShu)
    expect(包.find('.luyin-fa-song-ti-shi').text()).toBe(
      huoQuFanYi('duoMeiTi', 'songKaiFaYuYin'),
    )
    expect(包.find('.luyin-qu-xiao-an').text()).toBe(huoQuFanYi('duoMeiTi', 'quXiaoLuYin'))
    expect(包.find('.luyin-zhuan-wen-zi-an').text()).toBe(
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
    const 手机 = 挂载({ luYinMoShi: false })
    派发指针(手机.find('.yuyin-zhunbei-an').element, 'pointerdown', 'touch')
    await 手机.vm.$nextTick()
    expect(手机.emitted('kaiShi')).toHaveLength(1)
    派发指针(手机.find('.luyin-anzhu-an').element, 'pointermove', 'touch')
    派发指针(手机.find('.luyin-anzhu-an').element, 'pointerup', 'touch')
    expect(手机.emitted('yiDong')).toHaveLength(1)
    expect(手机.emitted('songKai')).toHaveLength(1)
    手机.unmount()

    const 电脑 = 挂载({ luYinMoShi: false })
    派发指针(电脑.find('.yuyin-zhunbei-an').element, 'pointerdown', 'mouse')
    await 电脑.vm.$nextTick()
    expect(电脑.emitted('dianJi')).toHaveLength(1)
    电脑.unmount()
  })

  it('上滑与右滑分别标注取消和转文字', async () => {
    const 取消 = 挂载({ luYinZhong: true, luYinShangHuaQuXiao: true })
    expect(取消.find('.luyin-qu-xiao-an').classes()).toContain('huo-yue')
    取消.unmount()
    const 转文字 = 挂载({ luYinZhong: true, luYinHuaDongZhuanWenZi: true })
    expect(转文字.find('.luyin-zhuan-wen-zi-an').classes()).toContain('huo-yue')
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

  it('页面切走与卸载都清理录音资源，聊天页空白点击不影响待机态', () => {
    expect(聊天页源).toContain("document.addEventListener('visibilitychange', chuLiYeMianKeJianXing)")
    expect(聊天页源).toContain('qingLiLuYinZiYuan()')
    expect(好友页源).toContain('qingLiLuYinZiYuan()')
    expect(聊天页源).not.toContain('if (luYinMoShi.value)')
    expect(录音条源).not.toContain('luyin-mianban')
  })
})
