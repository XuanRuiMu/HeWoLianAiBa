import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import KaiGuan from '@/components/表单/开关.vue'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8')
const 账号页 = 读('views/账号与安全.vue')
const 开关页 = 读('components/表单/开关.vue')

describe('需求17/18：唯一开关组件', () => {
  it('role=switch、aria-checked 跟随模型值、变更向上发 更新:模型值', async () => {
    const 包 = mount(KaiGuan, { props: { 模型值: false, 标签: '图片与多媒体授权' } })
    const 元素 = 包.get('button[role="switch"]')
    expect(元素.attributes('role')).toBe('switch')
    expect(元素.attributes('aria-checked')).toBe('false')
    expect(元素.attributes('aria-label')).toBe('图片与多媒体授权')

    await 包.setProps({ 模型值: true })
    expect(包.get('button[role="switch"]').attributes('aria-checked')).toBe('true')
    expect(包.get('button[role="switch"]').attributes('data-state')).toBe('checked')

    const 新值 = 包.emitted('更新:模型值')
    expect(新值).toBeUndefined()
    包.unmount()
  })

  it('用户拨动时按控件实际状态回传布尔值', async () => {
    const 包 = mount(KaiGuan, { props: { 模型值: false } })
    const 元素 = 包.get('button[role="switch"]')
    await 元素.trigger('click')
    expect(包.emitted('更新:模型值')).toEqual([[true]])
    包.unmount()
  })

  it('禁用时控件带 disabled，且组件自带 reduced-motion 收口', () => {
    const 包 = mount(KaiGuan, { props: { 模型值: true, 禁用: true } })
    expect(包.get('button[role="switch"]').attributes('disabled')).toBeDefined()
    包.unmount()
    expect(开关页).toContain('@media (prefers-reduced-motion: reduce)')
    expect(开关页).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
  })
})

describe('需求17/18：设置行原语', () => {
  it('四类设置行都走 .she-zhi-hang，旧两套开关样式已删除', () => {
    expect(账号页.match(/class="she-zhi-hang"/g)?.length).toBe(6)
    expect(账号页).not.toContain('kai-guan-hang')
    expect(账号页).not.toContain('kai-guan-rongqi')
    expect(账号页).not.toContain('kai-guan-hua-dong')
  })

  it('行原语保留分隔线与末行去线规则，左右两栏按说明/控件分列', () => {
    const 行段 = 账号页.slice(账号页.indexOf('.she-zhi-hang {'), 账号页.indexOf('.uid-wenben {'))
    expect(行段).toContain('border-bottom: 1px solid var(--bianKuang);')
    expect(行段).toContain('.zhi-wu-ka-pian > .she-zhi-hang:last-child')
    expect(行段).toContain('border-bottom: none;')
    expect(行段).toMatch(/\.she-zhi-hang__shuo-ming \{[^}]*flex: 1;/)
    expect(行段).toMatch(/\.she-zhi-hang__kong-zhi \{[^}]*flex: none;/)
    expect(行段).toContain('min-height: var(--wai-guan-re-ku);')
  })

  it('图片授权行用 label 包整行且描述仍走翻译键字面量', () => {
    const 起 = 账号页.indexOf('id="tu-pian-qu"')
    const 图段 = 账号页.slice(起, 账号页.indexOf('</section>', 起))
    expect(图段).toContain('<label class="she-zhi-hang">')
    expect(图段).toContain("huoQuFanYi('duoMeiTi', 'zhangHaoAnQuanMiaoShu')")
    expect(图段).toContain('<KaiGuan')
  })

  it('我的编号行左编号右复制、注销行左说明右危险按钮，注销按钮紧凑化只覆盖局部', () => {
    const 编号段 = 账号页.slice(账号页.indexOf('id="uid-qu"'), 账号页.indexOf('id="zhu-xiao-qu"'))
    expect(编号段).toContain('she-zhi-hang__shuo-ming')
    expect(编号段).toContain('she-zhi-hang__kong-zhi')
    expect(编号段).toContain("huoQuFanYi('sheZhi', 'fuZhiUID')")

    const 注销段 = 账号页.slice(账号页.indexOf('id="zhu-xiao-qu"'), 账号页.indexOf('</section>', 账号页.indexOf('id="zhu-xiao-qu"')))
    expect(注销段).toContain('anniu-zhu-yao zhu-xiao-an-niu')
    expect(账号页).toMatch(/\.zhu-xiao-an-niu \{[^}]*width: auto;[^}]*max-width: none;[^}]*margin: 0;/)
  })
})

const 图标导入 = /import\s*\{([^}]*)\}\s*from\s*'@lucide\/vue'/.exec(账号页)?.[1] ?? ''
const 图标名集 = new Set(
  图标导入
    .split(',')
    .map((名) => 名.trim())
    .filter(Boolean),
)
const 账号模板 = /<template>([\s\S]*)<\/template>/.exec(账号页)?.[1] ?? ''

describe('U7 账号设置页按钮图标', () => {
  it('逐图标从 @lucide/vue 导入，覆盖安全/密码/通知/注销等语义', () => {
    for (const 名 of [
      'ShieldCheck',
      'KeyRound',
      'Bell',
      'UserX',
      'Copy',
      'Camera',
      'Save',
      'Check',
      'Mars',
      'Venus',
      'Send',
      'ShieldAlert',
      'UserPlus',
      'MessageSquareText',
      'ShieldQuestion',
      'X',
      'UserRound',
      'Lock',
      'Palette',
      'BellRing',
      'BellOff',
    ]) {
      expect(图标名集.has(名), `缺图标导入 ${名}`).toBe(true)
    }
  })

  it('每个自有按钮都带统一 Lucide 图标，图标 size=16、stroke-width=1.8、aria-hidden', () => {
    const 按钮们 = [...账号模板.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((匹) => 匹[0])
    expect(按钮们.length, '自有按钮数量不应减少').toBeGreaterThanOrEqual(19)
    for (const 块 of 按钮们) {
      const 图标 = [...块.matchAll(/<([A-Z][A-Za-z0-9]*)\b[^>]*\/?>/g)].filter((匹) =>
        图标名集.has(匹[1]),
      )
      expect(图标.length, `按钮缺 Lucide 图标：${块.slice(0, 90)}`).toBeGreaterThanOrEqual(1)
      for (const 匹 of 图标) {
        expect(匹[0], `${匹[1]} 缺 size=16`).toContain(':size="16"')
        expect(匹[0], `${匹[1]} 缺 stroke-width=1.8`).toContain(':stroke-width="1.8"')
        expect(匹[0], `${匹[1]} 缺 aria-hidden`).toContain('aria-hidden="true"')
      }
    }
  })

  it('图标走统一令牌间距与容器，按钮层级类保留', () => {
    expect(账号页).toContain('.anniu-tubiao')
    expect(账号页).toMatch(/\.anniu-tubiao\s*\{[^}]*display:\s*inline-flex;/)
    expect(账号页).toMatch(/\.anniu-tubiao\s*\{[^}]*flex:\s*none;/)
    expect(账号页).toMatch(/\.anniu-fu-zhu\s*\{[^}]*gap:\s*var\(--jiange-xiao\);/)
    expect(账号页).toMatch(/\.anniu-zhu-yao\s*\{[^}]*gap:\s*var\(--jiange-xiao\);/)
  })
})

describe('需求17/18：账户页开关取页面色板、按回传目标值写库', () => {
  it('开关在本页按页面色板着色（轨道/滑球/开启态），且不重声明全局开关令牌', () => {
    expect(账号页).toContain('.zhang-hao-an-quan :deep(.kaiguan) {')
    const 轨道段 = 账号页.slice(
      账号页.indexOf('.zhang-hao-an-quan :deep(.kaiguan) {'),
      账号页.indexOf('.zhang-hao-an-quan :deep(.kaiguan:checked)'),
    )
    expect(轨道段).toContain('background: var(--bianKuang);')
    expect(轨道段).toContain('background: var(--kaPian);')
    const 开启段 = 账号页.slice(
      账号页.indexOf('.zhang-hao-an-quan :deep(.kaiguan:checked) {'),
      账号页.indexOf(":root[data-theme='dark'] .zhang-hao-an-quan :deep(.kaiguan::before)"),
    )
    expect(开启段).toContain('background-color: var(--yeLv);')
    expect(开启段).toContain('border-color: var(--yeLv);')
    expect(账号页).not.toMatch(/^\s*--kaiguan-/m)
    const 全局令牌 = 读('styles/设计令牌.css')
    expect(全局令牌).toContain('--kaiguan-gui-dao: var(--biankuang-yanse);')
    expect(全局令牌).toContain('--kaiguan-gui-dao-kai: var(--zhuse);')
  })

  it('模板与回调都直接使用开关回传的目标值，不再自己取反', () => {
    for (const 键 of ['gongKaiZhangHao', 'gongKaiShouJiHao', 'gongKaiYouXiang']) {
      expect(账号页).toContain(`qieHuanGongKai('${键}', $event)`)
    }
    expect(账号页).not.toContain('!设置仓库.gongKaiZhangHao')
    expect(账号页).not.toContain('!设置仓库.gongKaiShouJiHao')
    expect(账号页).not.toContain('!设置仓库.gongKaiYouXiang')
    expect(账号页).toContain('隐私待写目标.set(开关名, 目标值)')
    expect(账号页).toContain('if (隐私写入中.has(开关名)) return')
  })
})

describe('需求11：注销确认走共享确认对话框', () => {
  it('注销确认弹窗改为 确认对话框 组件，手写第三套弹窗与私有样式全部删除', () => {
    expect(账号页).toContain('<QueRenDuiHuaKuang')
    expect(账号页).toContain(':que-ren-wen-an=')
    expect(账号页).toContain('@que-ren="zhiXingZhuXiao"')
    expect(账号页).not.toContain('tan-chuang-')
    expect(账号页).not.toContain('anniu-wei-xian')
    expect(读('styles/zhang-hao-an-quan-rong-cao-di.css')).not.toContain('tan-chuang-rong-qi')
  })

  it('不再有第二套排位清空确认弹窗与排位设置卡', () => {
    expect(账号页).not.toContain('xianShiQingKongQueRen')
    expect(账号页).not.toContain('pai-wei-qu')
    expect(账号页).not.toContain('paiWeiSouSuoWenBen')
  })
})
