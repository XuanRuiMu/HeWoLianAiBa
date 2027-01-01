import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { chongZhiMiMa, faSongMa } from '@/api/认证'
import { huoQuFanYi } from '@/config/翻译表'
import 找回密码 from '../views/找回密码.vue'

vi.mock('@/api/认证', () => ({
  faSongMa: vi.fn(),
  chongZhiMiMa: vi.fn(),
  YanZhengMaYongTu: { zhuCe: 'zhuCe', chongZhiMiMa: 'chongZhiMiMa' },
}))

vi.mock('@/components/认证/人机测试.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'RenJiYanZheng',
      props: { xianShi: Boolean, yongTu: String, dengDaiZhong: Boolean },
      emits: ['guan-bi', 'ti-jiao'],
      setup(props, { emit }) {
        return () =>
          props.xianShi
            ? h(
                'button',
                {
                  class: 'renji-ti-jiao-stub',
                  type: 'button',
                  onClick: () => emit('ti-jiao', { renJiPiaoJu: 'piao-ju', renJiDaAn: 'ABCD' }),
                },
                '确认',
              )
            : null
      },
    }),
  }
})

const 源码 = readFileSync(resolve(__dirname, '../views/找回密码.vue'), 'utf8')

function 取样式(源: string): string {
  const 匹配 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(源)
  expect(匹配, '找回密码缺少 style 块').not.toBeNull()
  return (匹配 as RegExpMatchArray)[1]
}

function 取块(块: string, 选择器: string): string {
  const 归一 = 块.replace(/\r\n/g, '\n')
  const 裸 = 归一.indexOf(选择器)
  expect(裸, '缺少规则块 ' + 选择器).toBeGreaterThan(-1)
  const 行首 = 归一.indexOf('\n' + 选择器)
  const 起 = 行首 >= 0 ? 行首 : 裸
  const 余 = 归一.slice(起)
  return 余.slice(0, 余.indexOf('}') + 1)
}

function 取值(块: string, 属性: string): string | null {
  const 匹配 = new RegExp('(?:^|[;{\\s])' + 属性.replace(/-/g, '\\-') + ':\\s*([^;}]+)').exec(块)
  return 匹配 ? 匹配[1].trim() : null
}

const 样式 = 取样式(源码)

describe('找回密码返回登录：按钮到链接文字的间距', () => {
  it('链接不再用 12px 外边距加 6px 上下内边距撑空', () => {
    const 链接 = 取块(样式, '.zhaohui-fan-hui {')
    expect(取值(链接, 'margin-top')).toBe('var(--jiange-xiao)')
    expect(取值(链接, 'padding')).toBe('0 var(--jiange-12)')
    expect(取值(链接, 'min-height')).toBeNull()
    expect(取值(链接, 'text-decoration')).toBe('underline')
  })

  it('44px 热区从链接顶边向下外扩，不撑高可见盒也不压住提交按钮', () => {
    const 热区 = 取块(样式, '.zhaohui-fan-hui::before {')
    expect(取值(热区, 'top')).toBe('0')
    expect(取值(热区, 'height')).toBe('var(--shuru-anniu-re-ku)')
    expect(取值(热区, 'min-width')).toBe('var(--shuru-anniu-re-ku)')
    expect(取值(热区, 'transform')).toBe('translateX(-50%)')
    expect(热区是否仍纵向居中(热区)).toBe(false)
  })

  it('外层容器不叠 gap，间距只由表单 24px 与链接 8px 外边距承担', () => {
    expect(取值(取块(样式, '.biaodan-neirong-qu {'), 'gap')).toBe('0')
    expect(取值(取块(样式, '.zhaohui-biao-dan {'), 'gap')).toBe('var(--jiange-da)')
  })

  it('按下返回链接时先标记，输入框失焦不再把链接顶走', () => {
    const 链接起 = 源码.indexOf('class="zhaohui-fan-hui"')
    expect(链接起).toBeGreaterThan(-1)
    const 链接块 = 源码.slice(链接起, 源码.indexOf('</RouterLink>', 链接起))
    expect(链接块).toContain('@pointerdown="zhengZaiFanHui = true"')
    expect(链接块).toContain('@blur="zhengZaiFanHui = false"')
    expect((源码.match(/if \(zhengZaiFanHui\.value\) return/g) ?? []).length).toBeGreaterThanOrEqual(2)
    expect(源码).toContain('@shi-jiao="biaoJiXinMiMaShiJiao"')
  })
})

function 热区是否仍纵向居中(块: string): boolean {
  return 取值(块, 'top') === '50%' || /translate\(-50%,\s*-50%\)/.test(块)
}

describe('找回密码 step2 按钮走具名 #后缀 插槽', () => {
  it('验证码与两枚密码可见性按钮都放在 <template #后缀> 内，不再落进默认插槽', () => {
    const 模板 = 源码.slice(源码.indexOf('<template>'), 源码.indexOf('<script'))
    expect(模板).toContain('<template #前缀>')
    const 后缀块 = [...模板.matchAll(/<template #后缀>([\s\S]*?)<\/template>/g)].map((m) => m[1])
    expect(后缀块).toHaveLength(3)
    expect(后缀块[0]).toContain('class="yanzhengma-anniu"')
    expect(后缀块[1]).toContain('class="mima-qiehuan"')
    expect(后缀块[2]).toContain('class="mima-qiehuan"')
    const 后缀外 = 模板.replace(/<template #后缀>[\s\S]*?<\/template>/g, '')
    expect(后缀外).not.toContain('yanzhengma-anniu')
    expect(后缀外).not.toContain('mima-qiehuan')
  })
})

describe('找回密码运行时：验证码不自动聚焦、手机号固定、step2 按钮可点、重置失败只透出具体 ti_shi', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    vi.mocked(faSongMa).mockReset().mockResolvedValue(undefined)
    vi.mocked(chongZhiMiMa).mockReset()
  })

  async function 挂载页面(): Promise<VueWrapper> {
    const pinia = createPinia()
    setActivePinia(pinia)
    const 路由 = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/login', name: 'dengLu', component: { template: '<div />' } },
        { path: '/forgot-password', name: 'wangJiMiMa', component: { template: '<div />' } },
      ],
    })
    await 路由.push({ name: 'wangJiMiMa', query: { shouJiHao: '16622370059' } })
    await 路由.isReady()
    const 包装 = mount(找回密码, { attachTo: document.body, global: { plugins: [pinia, 路由] } })
    await flushPromises()
    return 包装
  }

  async function 进入第二步(包装: VueWrapper): Promise<void> {
    await 包装.get('form.zhaohui-biao-dan').trigger('submit')
    await flushPromises()
    await 包装.get('.renji-ti-jiao-stub').trigger('click')
    await flushPromises()
  }

  async function 填满重置表单(包装: VueWrapper): Promise<void> {
    await 包装.get('#zhaohui-yanzhengma').setValue('123456')
    await 包装.get('#zhaohui-xinmima').setValue('Abcd1234!')
    await 包装.get('#zhaohui-querenmima').setValue('Abcd1234!')
  }

  function 字段提示(包装: VueWrapper, 输入框标识: string): string {
    const 段 = 包装.get(`#${输入框标识}`).element.closest('.zhaohui-zi-duan')
    return 段?.querySelector('.zhaohui-zi-duan-ti-shi')?.textContent?.trim() ?? ''
  }

  function 表单级提示(包装: VueWrapper): string {
    const 提示 = 包装.find('.zhaohui-biao-dan-ti-shi')
    return 提示.exists() ? 提示.text().trim() : ''
  }

  it('step1 手机号可编辑有动画类；发码成功进入 step2 后不自动聚焦验证码，手机号转固定只读且阻断指针聚焦，后缀按钮真实渲染', async () => {
    const 包装 = await 挂载页面()
    try {
      const 手机号框 = 包装.get('#zhaohui-shoujihao')
      const 手机号组 = () => 手机号框.element.closest('.shuru-zu') as HTMLElement
      expect(手机号框.attributes('readonly')).toBeUndefined()
      expect(手机号组().classList.contains('gu-ding-shu-ru')).toBe(false)
      const 第一步按下 = new Event('pointerdown', { bubbles: true, cancelable: true })
      手机号组().dispatchEvent(第一步按下)
      expect(第一步按下.defaultPrevented).toBe(false)

      await 进入第二步(包装)
      expect(包装.find('#zhaohui-yanzhengma').exists()).toBe(true)
      expect((document.activeElement as HTMLElement | null)?.id ?? '').not.toBe('zhaohui-yanzhengma')

      expect(包装.find('.yanzhengma-anniu').exists()).toBe(true)
      expect(包装.findAll('.mima-qiehuan')).toHaveLength(2)

      expect(手机号框.attributes('readonly')).toBeDefined()
      expect(手机号组().classList.contains('gu-ding-shu-ru')).toBe(true)
      const 第二步按下 = new Event('pointerdown', { bubbles: true, cancelable: true })
      手机号组().dispatchEvent(第二步按下)
      expect(第二步按下.defaultPrevented).toBe(true)
    } finally {
      包装.unmount()
    }
  })

  it('step2「重新获取」验证码按钮渲染在验证码输入行内，倒计时归零后可点击并重新发码', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    try {
      const 包装 = await 挂载页面()
      try {
        await 进入第二步(包装)
        const 按钮 = 包装.get('.yanzhengma-anniu')
        expect(按钮.element.tagName).toBe('BUTTON')
        expect(按钮.element.closest('.shuru-hang')?.querySelector('#zhaohui-yanzhengma')).not.toBeNull()
        expect(按钮.attributes('disabled')).toBeDefined()
        expect(按钮.text()).toMatch(/秒后可重发/)
        expect(按钮.text()).not.toBe(huoQuFanYi('renZheng', 'zhaoHuiChongFa'))
        expect(vi.mocked(faSongMa)).toHaveBeenCalledTimes(1)

        vi.advanceTimersByTime(61000)
        await flushPromises()
        expect(按钮.attributes('disabled')).toBeUndefined()
        expect(按钮.text()).toBe(huoQuFanYi('renZheng', 'zhaoHuiChongFa'))

        await 按钮.trigger('click')
        await flushPromises()
        expect(包装.find('.renji-ti-jiao-stub').exists()).toBe(true)
        await 包装.get('.renji-ti-jiao-stub').trigger('click')
        await flushPromises()
        expect(vi.mocked(faSongMa)).toHaveBeenCalledTimes(2)
        expect(包装.get('.yanzhengma-anniu').attributes('disabled')).toBeDefined()
        expect(包装.get('.yanzhengma-anniu').text()).toMatch(/秒后可重发/)
      } finally {
        包装.unmount()
      }
    } finally {
      vi.useRealTimers()
    }
  })

  it('两枚密码可见性按钮渲染在各自输入行内，点击各自切换明文与密文', async () => {
    const 包装 = await 挂载页面()
    try {
      await 进入第二步(包装)
      const 切换们 = 包装.findAll('.mima-qiehuan')
      expect(切换们).toHaveLength(2)
      const 新密码切换 = 切换们.find(
        (项) => 项.element.closest('.shuru-hang')?.querySelector('#zhaohui-xinmima') != null,
      )
      const 确认切换 = 切换们.find(
        (项) => 项.element.closest('.shuru-hang')?.querySelector('#zhaohui-querenmima') != null,
      )
      expect(新密码切换).toBeTruthy()
      expect(确认切换).toBeTruthy()
      expect(包装.get('#zhaohui-xinmima').attributes('type')).toBe('password')
      expect(包装.get('#zhaohui-querenmima').attributes('type')).toBe('password')

      await (新密码切换 as VueWrapper).trigger('click')
      expect(包装.get('#zhaohui-xinmima').attributes('type')).toBe('text')
      expect(包装.get('#zhaohui-querenmima').attributes('type')).toBe('password')

      await (确认切换 as VueWrapper).trigger('click')
      expect(包装.get('#zhaohui-querenmima').attributes('type')).toBe('text')

      await (新密码切换 as VueWrapper).trigger('click')
      expect(包装.get('#zhaohui-xinmima').attributes('type')).toBe('password')
      expect(包装.get('#zhaohui-querenmima').attributes('type')).toBe('text')
    } finally {
      包装.unmount()
    }
  })

  it('重置失败只把后端具体 ti_shi 显示在表单级提示，不按 message 中文子串归类字段，也不显示码级兜底 message', async () => {
    const 原因 = '验证码错误，请重新输入。这个数我不认。'
    vi.mocked(chongZhiMiMa).mockRejectedValueOnce({
      response: {
        status: 400,
        data: {
          cheng_gong: false,
          code: 'AUTH_PASSWORD_RESET_FAILED',
          cuo_wu_ma: 'AUTH_PASSWORD_RESET_FAILED',
          message: '验证码不正确，或该手机号还没有注册过，请检查后重新提交',
          ti_shi: 原因,
          retryable: false,
        },
      },
    })
    const 包装 = await 挂载页面()
    try {
      await 进入第二步(包装)
      await 填满重置表单(包装)
      await 包装.get('form.zhaohui-biao-dan').trigger('submit')
      await flushPromises()
      expect(vi.mocked(chongZhiMiMa)).toHaveBeenCalledTimes(1)
      expect(表单级提示(包装)).toBe(原因)
      expect(字段提示(包装, 'zhaohui-yanzhengma')).toBe('')
      expect(字段提示(包装, 'zhaohui-querenmima')).toBe('')
      expect(包装.text()).not.toContain('验证码不正确，或该手机号还没有注册过，请检查后重新提交')
      expect(包装.text()).not.toContain('新密码没送到')
    } finally {
      包装.unmount()
    }
  })

  it('密码不一致等具体 ti_shi 同样走表单级提示，不归到确认密码字段；ti_shi 缺失或不可信时回退注册表译文', async () => {
    const 包装 = await 挂载页面()
    try {
      await 进入第二步(包装)
      await 填满重置表单(包装)

      vi.mocked(chongZhiMiMa).mockRejectedValueOnce({
        response: {
          status: 400,
          data: {
            cheng_gong: false,
            code: 'AUTH_PASSWORD_RESET_FAILED',
            cuo_wu_ma: 'AUTH_PASSWORD_RESET_FAILED',
            message: '验证码不正确，或该手机号还没有注册过，请检查后重新提交',
            ti_shi: '两次输入的新密码不一致',
          },
        },
      })
      await 包装.get('form.zhaohui-biao-dan').trigger('submit')
      await flushPromises()
      expect(表单级提示(包装)).toBe('两次输入的新密码不一致')
      expect(字段提示(包装, 'zhaohui-querenmima')).toBe('')
      expect(字段提示(包装, 'zhaohui-yanzhengma')).toBe('')

      vi.mocked(chongZhiMiMa).mockRejectedValueOnce({
        response: {
          status: 400,
          data: {
            cheng_gong: false,
            code: 'AUTH_PASSWORD_RESET_FAILED',
            cuo_wu_ma: 'AUTH_PASSWORD_RESET_FAILED',
            message: '验证码不正确，或该手机号还没有注册过，请检查后重新提交',
            ti_shi: 'Request failed with status code 400',
          },
        },
      })
      await 包装.get('form.zhaohui-biao-dan').trigger('submit')
      await flushPromises()
      const 回退 = huoQuFanYi('lianAi', 'LianAi_067')
      expect(回退).not.toContain('新密码没送到')
      expect(表单级提示(包装)).toBe(回退)
      expect(字段提示(包装, 'zhaohui-querenmima')).toBe('')
      expect(包装.text()).not.toContain('Request failed with status code 400')

      await 包装.get('#zhaohui-xinmima').setValue('Abcd1234!')
      await flushPromises()
      expect(表单级提示(包装)).toBe('')
    } finally {
      包装.unmount()
    }
  })
})
