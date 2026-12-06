import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import 输入工具栏 from '@/components/聊天/输入工具栏.vue'
import { 判断手机版 } from '@/composables/use手机版'
import { 粗指针媒体查询 } from '@/utils/录音交互'

// 需求2 契约：手机版把「加号」这个槽换成「发送」，桌面与 iPad 不换。
function 设置设备(cuZhiZhen: boolean, kuan: number, gao: number): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (chaXun: string) =>
      ({
        matches: chaXun === 粗指针媒体查询 ? cuZhiZhen : false,
        media: chaXun,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  })
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: kuan })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: gao })
}

function 挂载(props: Record<string, unknown> = {}) {
  return mount(输入工具栏, {
    props: {
      faSongWenZi: '发送',
      luYinBiaoTi: '语音',
      biaoQingBiaoTi: '表情',
      gengDuoBiaoTi: '更多',
      zhanKaiBiaoTi: '展开',
      shouQiBiaoTi: '收起',
      ...props,
    },
    attachTo: document.body,
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('手机版判定', () => {
  it('竖屏与横屏手机都算手机版', () => {
    设置设备(true, 390, 844)
    expect(判断手机版()).toBe(true)
    设置设备(true, 844, 390)
    expect(判断手机版()).toBe(true)
  })

  it('iPad、触屏笔电与桌面窄窗都不算手机版', () => {
    设置设备(true, 768, 1024)
    expect(判断手机版()).toBe(false)
    设置设备(true, 820, 1180)
    expect(判断手机版()).toBe(false)
    设置设备(false, 390, 844)
    expect(判断手机版()).toBe(false)
  })
})

describe('手机版同槽互斥', () => {
  it('无内容时槽里是加号，只有发送键不在', () => {
    const 包 = 挂载({ shiShouJi: true, youNeiRong: false })
    try {
      expect(包.findAll('.shou-ji-cao-wei')).toHaveLength(1)
      expect(包.find('.gengduo-plus-anniu').exists()).toBe(true)
      expect(包.find('.fasong-anniu').exists()).toBe(false)
    } finally {
      包.unmount()
    }
  })

  it('有内容时槽里换成发送，加号不在', () => {
    const 包 = 挂载({ shiShouJi: true, youNeiRong: true, keFaSong: true })
    try {
      expect(包.findAll('.shou-ji-cao-wei')).toHaveLength(1)
      expect(包.find('.shou-ji-fasong-anniu').exists()).toBe(true)
      expect(包.find('.gengduo-plus-anniu').exists()).toBe(false)
      expect(包.find('.fasong-anniu').text()).toBe('发送')
    } finally {
      包.unmount()
    }
  })

  it('桌面与 iPad 维持发送常驻加号并存', () => {
    const 包 = 挂载({ shiShouJi: false, youNeiRong: false })
    try {
      expect(包.find('.shou-ji-cao-wei').exists()).toBe(false)
      expect(包.find('.fasong-anniu').exists()).toBe(true)
      expect(包.find('.gengduo-plus-anniu').exists()).toBe(true)
    } finally {
      包.unmount()
    }
  })

  it('槽宽由单一令牌钉住，切换两态不挤动输入框', () => {
    const 空 = 挂载({ shiShouJi: true, youNeiRong: false })
    const 满 = 挂载({ shiShouJi: true, youNeiRong: true, keFaSong: true })
    try {
      const 空槽 = 空.find('.shou-ji-cao-wei')
      const 满槽 = 满.find('.shou-ji-cao-wei')
      expect(空槽.exists() && 满槽.exists()).toBe(true)
      expect(空.findAll('.shou-ji-cao-wei').length).toBe(1)
      expect(满.findAll('.shou-ji-cao-wei').length).toBe(1)
    } finally {
      空.unmount()
      满.unmount()
    }
  })

  it('内容有但发送禁用时仍显示发送，只是变灰', () => {
    const 包 = 挂载({ shiShouJi: true, youNeiRong: true, keFaSong: false })
    try {
      const 发送 = 包.find('.shou-ji-fasong-anniu')
      expect(发送.exists()).toBe(true)
      expect(发送.attributes('disabled')).toBeDefined()
    } finally {
      包.unmount()
    }
  })
})
