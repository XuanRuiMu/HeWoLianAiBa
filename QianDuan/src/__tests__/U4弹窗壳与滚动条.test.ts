import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import FuCengDuiHuaKuang from '../components/浮层对话框.vue'
import QueRenDuiHuaKuang from '../components/确认对话框.vue'
import XieyiMoTaiKuang from '../components/协议模态框.vue'

const 浮层源 = readFileSync(resolve(__dirname, '../components/浮层对话框.vue'), 'utf8')
const 浮层样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(浮层源)?.[1] ?? ''
const 确认源 = readFileSync(resolve(__dirname, '../components/确认对话框.vue'), 'utf8')
const 协议源 = readFileSync(resolve(__dirname, '../components/协议模态框.vue'), 'utf8')
const 协议样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(协议源)?.[1] ?? ''
const 全局样式 = readFileSync(resolve(__dirname, '../styles/全局.css'), 'utf8')
const 动效令牌 = readFileSync(resolve(__dirname, '../styles/动画令牌.css'), 'utf8')
const 设计令牌 = readFileSync(resolve(__dirname, '../styles/设计令牌.css'), 'utf8')

async function 等待入场(选择器: string): Promise<void> {
  await vi.waitFor(
    () => {
      const 节点 = document.querySelector(选择器) as HTMLElement | null
      expect(节点, '等待入场节点存在').toBeTruthy()
      expect(节点?.style.opacity, '入场动画完成').toBe('1')
    },
    { timeout: 2500 },
  )
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('U4 浮层对话框：Animate UI Dialog 外壳', () => {
  it('换成 Dialog 原语并覆盖 260ms 令牌时长与项目缓动曲线', () => {
    const 浮层导入 = /import\s*\{([^}]*)\}\s*from\s*'@animate-ui\/vue\/primitives\/reka-ui'/.exec(浮层源)?.[1] ?? ''
    for (const 名 of ['DialogRoot', 'DialogPortal', 'DialogOverlay', 'DialogContent', 'DialogTitle', 'DialogDescription']) {
      expect(浮层导入, `缺导入 ${名}`).toContain(名)
    }
    expect(浮层源).toMatch(/duration:\s*0\.26/)
    expect(浮层源).toMatch(/\[0\.16,\s*1,\s*0\.3,\s*1\]/)
    expect(浮层源).toMatch(/\[0\.4,\s*0,\s*0\.2,\s*1\]/)
    expect(浮层源).toContain('kuang.value?.focus({ preventScroll: true })')
    expect(浮层源).toContain('aria-modal="true"')
    expect(浮层源).toContain('class="fu-ceng-kuang"')
    expect(浮层源).toContain('class="fu-ceng-zhe-zhao"')
    expect(浮层样式).toContain('.fu-ceng-dingwei')
    expect(浮层样式).toContain('pointer-events: none')
    expect(浮层样式).toMatch(/\.fu-ceng-kuang\s*\{[^}]*pointer-events:\s*auto/)
    expect(浮层样式).toContain('var(--wai-guan-re-ku)')
    expect(浮层样式).toContain('var(--zhezhao-beijing)')
    expect(浮层样式).toContain('var(--tanchuang-beijing)')
    expect(浮层样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(浮层样式).not.toMatch(/rgba?\(/)
    expect(浮层样式).not.toMatch(/\b\d+(\.\d+)?m?s\b/)
    expect(动效令牌).toMatch(/--dongxiao-man:\s*260ms/)
    expect(设计令牌).toMatch(/--quxian-tan-chu:\s*cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\)/)
    expect(设计令牌).toMatch(/--quxian-biao-zhun:\s*cubic-bezier\(0\.4,\s*0,\s*0\.2,\s*1\)/)
  })

  it('打开后焦点落到框体，标题/说明通过 ARIA 关联，Tab 循环与 Esc 正常', async () => {
    const 触发 = document.createElement('button')
    document.body.appendChild(触发)
    触发.focus()
    const 包 = mount(FuCengDuiHuaKuang, {
      props: { xianShi: true, biaoTi: '确认标题', miaoShu: '说明文字' },
      slots: { default: '<input id="nei-shu-ru" />', jiaoBu: '<button id="jiao-bu-1">一</button><button id="jiao-bu-2">二</button>' },
      attachTo: document.body,
    })
    await nextTick()
    const 框 = document.querySelector('.fu-ceng-kuang') as HTMLElement
    expect(框).toBeTruthy()
    expect(框.getAttribute('role')).toBe('dialog')
    expect(框.getAttribute('aria-modal')).toBe('true')
    expect(框.classList.contains('fu-ceng-kuang--zhong')).toBe(true)
    const 标题Id = 框.getAttribute('aria-labelledby')
    expect(标题Id).toBeTruthy()
    expect(document.getElementById(标题Id as string)?.textContent?.trim()).toBe('确认标题')
    const 说明Id = 框.getAttribute('aria-describedby')
    expect(说明Id).toBeTruthy()
    expect(document.getElementById(说明Id as string)?.textContent?.trim()).toBe('说明文字')

    await vi.waitFor(() => expect(document.activeElement).toBe(框))

    const 可聚焦 = Array.from(框.querySelectorAll<HTMLElement>('button, input'))
    expect(可聚焦).toHaveLength(4)
    可聚焦[3].focus()
    框.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(可聚焦[0])
    可聚焦[0].focus()
    框.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(可聚焦[3])

    框.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(包.emitted('guan-bi')).toHaveLength(1)

    await 等待入场('.fu-ceng-kuang')
    await 包.setProps({ xianShi: false })
    await vi.waitFor(
      () => {
        expect(document.querySelector('.fu-ceng-kuang')).toBeNull()
        expect(document.activeElement).toBe(触发)
      },
      { timeout: 2500 },
    )
    包.unmount()
  })

  it('关闭钮可关闭，遮罩点击受 dianJiZheZhaoGuanBi 控制，宽版类名生效', async () => {
    const 包 = mount(FuCengDuiHuaKuang, {
      props: { xianShi: true, biaoTi: '宽弹层', kuan: 'da', dianJiZheZhaoGuanBi: false },
      attachTo: document.body,
    })
    await nextTick()
    expect(document.querySelector('.fu-ceng-kuang')?.classList.contains('fu-ceng-kuang--da')).toBe(true)
    const 遮罩 = document.querySelector('.fu-ceng-zhe-zhao') as HTMLElement
    遮罩.click()
    expect(包.emitted('guan-bi')).toBeUndefined()
    const 关闭钮 = document.querySelector('.fu-ceng-guan-bi') as HTMLButtonElement
    关闭钮.click()
    expect(包.emitted('guan-bi')).toHaveLength(1)
    包.unmount()

    const 遮罩关 = mount(FuCengDuiHuaKuang, {
      props: { xianShi: true, biaoTi: '点遮罩关' },
      attachTo: document.body,
    })
    await nextTick()
    await (document.querySelector('.fu-ceng-zhe-zhao') as HTMLElement).click()
    expect(遮罩关.emitted('guan-bi')).toHaveLength(1)
    遮罩关.unmount()
  })
})

describe('U4 确认对话框：改用按钮原语且对外行为不变', () => {
  it('取消为次级按钮、确认为危险或主级按钮，点击按语义回传', async () => {
    const 包 = mount(QueRenDuiHuaKuang, {
      props: { xianShi: true, biaoTi: '注销账号', miaoShu: '不可恢复', queRenWenAn: '确认注销', quXiaoWenAn: '取消' },
      attachTo: document.body,
    })
    await nextTick()
    const 取消 = Array.from(document.querySelectorAll<HTMLButtonElement>('.fu-ceng-kuang button')).find((钮) => 钮.textContent?.trim() === '取消') as HTMLButtonElement
    const 确认 = Array.from(document.querySelectorAll<HTMLButtonElement>('.fu-ceng-kuang button')).find((钮) => 钮.textContent?.trim() === '确认注销') as HTMLButtonElement
    expect(取消.classList.contains('anniu-yuan')).toBe(true)
    expect(取消.classList.contains('anniu-yuan--ci')).toBe(true)
    expect(确认.classList.contains('anniu-yuan')).toBe(true)
    expect(确认.classList.contains('anniu-yuan--wei-xian')).toBe(true)
    取消.click()
    expect(包.emitted('qu-xiao')).toHaveLength(1)
    确认.click()
    expect(包.emitted('que-ren')).toHaveLength(1)
    包.unmount()

    const 主级 = mount(QueRenDuiHuaKuang, {
      props: { xianShi: true, biaoTi: '保存', miaoShu: '说明', queRenWenAn: '保存', quXiaoWenAn: '取消', weiXian: false },
      attachTo: document.body,
    })
    await nextTick()
    const 主确认 = Array.from(document.querySelectorAll<HTMLButtonElement>('.fu-ceng-kuang button')).find((钮) => 钮.textContent?.trim() === '保存') as HTMLButtonElement
    expect(主确认.classList.contains('anniu-yuan--zhu')).toBe(true)
    主级.unmount()
  })

  it('操作中禁用两颗按钮并忽略遮罩点击', async () => {
    const 包 = mount(QueRenDuiHuaKuang, {
      props: { xianShi: true, biaoTi: '删除', miaoShu: '说明', queRenWenAn: '删除', quXiaoWenAn: '取消', caoZuoZhong: true },
      attachTo: document.body,
    })
    await nextTick()
    const 钮们 = Array.from(document.querySelectorAll<HTMLButtonElement>('.fu-ceng-jiao-bu button'))
    expect(钮们).toHaveLength(2)
    expect(钮们.every((钮) => 钮.disabled)).toBe(true)
    ;(document.querySelector('.fu-ceng-zhe-zhao') as HTMLElement).click()
    expect(包.emitted('qu-xiao')).toBeUndefined()
    包.unmount()
  })
})

describe('U4 协议模态框：只换外壳，内部规格不动', () => {
  it('外层换 Dialog 原语，保留 .xieyi-* 结构、规格数值与专用提示文字令牌', () => {
    const 协议导入 = /import\s*\{([^}]*)\}\s*from\s*'@animate-ui\/vue\/primitives\/reka-ui'/.exec(协议源)?.[1] ?? ''
    for (const 名 of ['DialogRoot', 'DialogPortal', 'DialogOverlay', 'DialogContent', 'DialogTitle']) {
      expect(协议导入, `缺导入 ${名}`).toContain(名)
    }
    expect(协议源).toContain('class="xieyi-tanchuang"')
    expect(协议源).toContain('role="dialog"')
    expect(协议源).toContain('aria-modal="true"')
    expect(协议源).toContain('ref="neirongQu"')
    expect(协议源).toContain('tabindex="0"')
    expect(协议源).toMatch(/duration:\s*0\.26/)
    expect(协议样式).toContain('.xieyi-dingwei')
    expect(协议样式).not.toContain('.motaikuang-')
    expect(协议样式).toMatch(/\.xieyi-zhidao\s*\{[^}]*color:\s*var\(--xieyi-zhidao-wenben\)/)
    expect(协议样式).toMatch(/\.xieyi-tanchuang\s*\{[^}]*max-height:\s*calc\(100dvh - 96px\)/)
    expect(协议样式).toContain('var(--tanchuang-beijing)')
    expect(协议样式).toContain('var(--tanchuang-biaoti)')
    expect(协议样式).toContain('var(--wenben-zhuse)')
    expect(协议样式).toContain('var(--wen-zi-ci-se)')
    expect(协议样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(协议样式).not.toMatch(/rgba?\(/)
    expect(协议样式).not.toMatch(/\b\d+(\.\d+)?m?s\b/)
  })

  it('打开聚焦关闭钮，Tab 在弹窗内循环，Esc 关闭并归还焦点，正文滚动重置到顶部', async () => {
    const 触发 = document.createElement('button')
    document.body.appendChild(触发)
    触发.focus()
    const 包 = mount(XieyiMoTaiKuang, {
      props: { xianShi: true, leiXing: 'yongHuXieYi' },
      attachTo: document.body,
    })
    await nextTick()
    const 弹窗 = document.querySelector('.xieyi-tanchuang') as HTMLElement
    expect(弹窗).toBeTruthy()
    expect(弹窗.getAttribute('role')).toBe('dialog')
    expect(弹窗.getAttribute('aria-modal')).toBe('true')
    expect(弹窗.querySelector('h2')?.textContent?.trim()).toBe('燃烧之陨协议')
    const 关闭 = document.querySelector('.xieyi-guanbi') as HTMLElement
    const 底部 = document.querySelector('.xieyi-zhidao') as HTMLElement
    await vi.waitFor(() => expect(document.activeElement).toBe(关闭))

    底部.focus()
    底部.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(关闭)
    关闭.focus()
    关闭.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(底部)

    const 内容 = document.querySelector('.xieyi-neirong') as HTMLElement
    内容.scrollTop = 120
    await 等待入场('.xieyi-tanchuang')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(包.emitted('guanBi')).toHaveLength(1)

    await 包.setProps({ xianShi: false })
    await vi.waitFor(
      () => {
        expect(document.querySelector('.xieyi-tanchuang')).toBeNull()
        expect(document.activeElement).toBe(触发)
      },
      { timeout: 2500 },
    )

    await 包.setProps({ xianShi: true })
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('.xieyi-guanbi')))
    expect((document.querySelector('.xieyi-neirong') as HTMLElement).scrollTop).toBe(0)
    包.unmount()
  })
})

describe('U4 全局滚动条：6px 蓝粉圆角与登录容器豁免', () => {
  it('全局滚动条走 6px 宽度、999 圆角、蓝滑块 hover 粉与极轻轨道', () => {
    expect(全局样式).toMatch(/::-webkit-scrollbar\s*\{[^}]*width:\s*var\(--gundong-tiao-kuan-du\)/)
    expect(全局样式).toMatch(/::-webkit-scrollbar-track\s*\{[^}]*background:\s*var\(--gundong-tiao-guidao\)/)
    expect(全局样式).toMatch(/::-webkit-scrollbar-thumb\s*\{[^}]*background:\s*var\(--gundong-tiao-huakuai\)[^}]*border-radius:\s*var\(--gundong-tiao-yuanjiao\)/)
    expect(全局样式).toMatch(/::-webkit-scrollbar-thumb:hover\s*\{[^}]*background:\s*var\(--gundong-tiao-huakuai-hover\)/)
    expect(全局样式).toMatch(/@supports not selector\(::-webkit-scrollbar\)/)
    expect(全局样式).toContain('scrollbar-color: var(--gundong-tiao-huakuai) var(--gundong-tiao-guidao)')
    expect(全局样式).toContain('--gundong-tiao-yuanjiao')
    expect(全局样式).toMatch(/\.biaodan-gundong::-webkit-scrollbar\s*\{[^}]*display:\s*none/)
    expect(全局样式).toContain('.biaodan-gundong')
    expect(设计令牌).toMatch(/--renzheng-gundong-huakuai-kuan:\s*3px/)
  })
})
