import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import 更多面板 from '@/components/聊天/更多面板.vue'
import { huoQuFanYi } from '@/config/翻译表'

function 挂载(props: Record<string, unknown> = {}) {
  return mount(更多面板, {
    props: { zhanKai: true, keShengTu: true, ...props },
    attachTo: document.body,
  })
}

function 找生图入口(包: ReturnType<typeof 挂载>) {
  return 包
    .findAll('.gengduo-rukou')
    .find((anNiu) => anNiu.text().includes(huoQuFanYi('duoMeiTi', 'shengTu')))
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('更多面板生图入口', () => {
  it('允许生图时显示入口，点击进入生图面板', async () => {
    const 包 = 挂载({ canKaoTuLieBiao: [{ meiTiId: 'm1', meiTiUrl: '/img1.png' }] })
    try {
      const 入口 = 找生图入口(包)
      expect(入口).toBeTruthy()
      await 入口!.trigger('click')
      expect(包.find('.shengtu-cankao').exists()).toBe(true)
      expect(包.find('.shengtu-cankao-tu').exists()).toBe(true)
      expect(包.find('.shengcheng-kaishi').attributes('disabled')).toBeDefined()
    } finally {
      包.unmount()
    }
  })

  it('未开启生图时（好友聊天）不显示入口', () => {
    const 包 = 挂载({ keShengTu: false })
    try {
      expect(找生图入口(包)).toBeUndefined()
    } finally {
      包.unmount()
    }
  })

  it('输入描述并选择聊天参考图后提交事件', async () => {
    const 包 = 挂载({ canKaoTuLieBiao: [{ meiTiId: 'm1', meiTiUrl: '/img1.png' }] })
    try {
      await 找生图入口(包)!.trigger('click')
      await 包.find('.shengcheng-xuqiu').setValue('一只橘猫坐在窗台上')
      await 包.find('.shengtu-cankao-tu').trigger('click')
      expect(包.find('.shengtu-cankao-tu').classes()).toContain('shengtu-cankao-tu--xuan')
      await 包.find('.shengcheng-kaishi').trigger('click')
      const 事件 = 包.emitted('sheng-cheng-tu')
      expect(事件).toHaveLength(1)
      expect(事件?.[0]?.[0]).toEqual({ tiShiCi: '一只橘猫坐在窗台上', canKaoMeiTiId: 'm1' })
    } finally {
      包.unmount()
    }
  })

  it('从相册选择本地参考图后随事件提交文件', async () => {
    const 创建URL = vi.fn(() => 'blob:preview')
    const 释放URL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: 创建URL })
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: 释放URL })
    const 包 = 挂载()
    try {
      await 找生图入口(包)!.trigger('click')
      await 包.find('.shengcheng-xuqiu').setValue('把背景换成海边')
      const 文件 = new File(['x'], 'ref.png', { type: 'image/png' })
      const 输入 = 包.find('input[type="file"]')
      Object.defineProperty(输入.element, 'files', { configurable: true, value: [文件] })
      await 输入.trigger('change')
      expect(创建URL).toHaveBeenCalledWith(文件)
      expect(包.find('.shengtu-cankao-yulan').exists()).toBe(true)
      await 包.find('.shengcheng-kaishi').trigger('click')
      const 事件 = 包.emitted('sheng-cheng-tu')
      expect(事件?.[0]?.[0]).toEqual({ tiShiCi: '把背景换成海边', canKaoWenJian: 文件 })
    } finally {
      包.unmount()
      delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL
      delete (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL
    }
  })

  it('生成中禁用按钮并显示生成中文案，返回入口后重置', async () => {
    const 包 = 挂载({ shengTuZhong: true })
    try {
      await 找生图入口(包)!.trigger('click')
      await 包.find('.shengcheng-xuqiu').setValue('一只橘猫')
      const 按钮 = 包.find('.shengcheng-kaishi')
      expect(按钮.attributes('disabled')).toBeDefined()
      expect(按钮.text()).toBe(huoQuFanYi('duoMeiTi', 'shengTuShengChengZhong'))
      await 包.find('.shengcheng-fanhui').trigger('click')
      expect(包.find('.shengtu-cankao').exists()).toBe(false)
    } finally {
      包.unmount()
    }
  })
})
