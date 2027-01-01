import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import 结算层 from '@/components/结算层.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { congDangAnZhuangTai, congJieJuShiJian, type JieSuanZhuangTai } from '@/stores/聊天'

const 彩纸桩 = vi.hoisted(() => vi.fn())
vi.mock('canvas-confetti', () => ({ default: 彩纸桩 }))

const 层源 = readFileSync(resolve(__dirname, '../components/结算层.vue'), 'utf8').replace(/\r\n/g, '\n')
const 层样式 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(层源)?.[1] ?? ''
const 层模板 = /<template>([\s\S]*)<\/template>/.exec(层源)?.[1] ?? ''
const 动画令牌 = readFileSync(resolve(__dirname, '../styles/动画令牌.css'), 'utf8')
const 后端判定源 = readFileSync(resolve(__dirname, '../../../HouDuan/src/services/胜利失败条件.ts'), 'utf8')

function 样本(覆盖: Partial<JieSuanZhuangTai> = {}): JieSuanZhuangTai {
  return {
    角色ID: 'JS000000000000A001',
    jie_guo_lei_xing: 'sheng_li_ai_qing',
    wen_an: '月老正在祝福你们俩……',
    tong_guan: true,
    zha_xing: false,
    dang_an_id: 'dang-an-1',
    ke_ji_xu_liao_tian: true,
    mbti_lei_xing: 'ENFP',
    sui_ji_xing_ge: false,
    ...覆盖,
  }
}

let 壳: VueWrapper | null = null

function 挂(结算: JieSuanZhuangTai | null, boDongHua = false): VueWrapper {
  壳 = mount(结算层, {
    props: { jieSuan: 结算, boDongHua },
    attachTo: document.body,
  })
  return 壳
}

async function 等弹窗(): Promise<HTMLElement> {
  await vi.waitFor(
    () => {
      expect(document.querySelector('[data-testid="jie-suan-tan-chuang"]')).toBeTruthy()
    },
    { timeout: 2500 },
  )
  return document.querySelector('[data-testid="jie-suan-tan-chuang"]') as HTMLElement
}

function 取文本(testid: string): string {
  return (document.querySelector(`[data-testid="${testid}"]`)?.textContent ?? '').replace(/\s+/g, ' ').trim()
}

afterEach(() => {
  if (壳) {
    壳.unmount()
    壳 = null
  }
  document.body.innerHTML = ''
  document.body.style.overflow = ''
  document.documentElement.style.removeProperty('--ceng-jiesuan')
})

describe('仪式感结局卡：内容只显示四项', () => {
  it('胜利 + 正常 + ENFP：只显示胜负、对象类型、对象性格与趣味文字', async () => {
    挂(样本(), false)
    await nextTick()
    const 卡 = await 等弹窗()
    await nextTick()

    expect(卡.getAttribute('role')).toBe('dialog')
    expect(卡.getAttribute('aria-modal')).toBe('true')
    const 标题Id = 卡.getAttribute('aria-labelledby')
    expect(标题Id).toBeTruthy()
    expect(document.getElementById(标题Id as string)?.textContent?.trim()).toBe('胜利')
    const 说明Id = 卡.getAttribute('aria-describedby')
    expect(说明Id).toBeTruthy()
    expect(document.getElementById(说明Id as string)?.textContent?.trim()).toBe('月老正在祝福你们俩……')

    expect(取文本('jie-suan-sheng-fu')).toBe('胜利')
    expect(取文本('jie-suan-dui-xiang-lei-xing')).toContain('对象类型')
    expect(取文本('jie-suan-dui-xiang-lei-xing')).toContain('正常')
    expect(取文本('jie-suan-dui-xiang-lei-xing')).not.toContain('渣型')
    expect(取文本('jie-suan-dui-xiang-xing-ge')).toContain('对象性格')
    expect(取文本('jie-suan-dui-xiang-xing-ge')).toContain('ENFP')
    expect(取文本('jie-suan-wen-an')).toBe('月老正在祝福你们俩……')

    const 全文 = 卡.textContent ?? ''
    for (const 旧文案 of ['真面目', 'TA是渣型', 'TA不是渣型', '恋爱成功！', '这次没成', '你把这段关系谈成了', '缘分到此为止']) {
      expect(全文, `旧内容不该出现：${旧文案}`).not.toContain(旧文案)
    }

    const 按钮们 = Array.from(卡.querySelectorAll<HTMLButtonElement>('button'))
    expect(按钮们).toHaveLength(3)
    const 主 = 卡.querySelector<HTMLButtonElement>('[data-testid="jie-suan-qu-fupan"]')
    const 次 = 卡.querySelector<HTMLButtonElement>('[data-testid="jie-suan-qu-zhan-ji"]')
    const 弱 = 卡.querySelector<HTMLButtonElement>('[data-testid="jie-suan-hui-shou-ye"]')
    expect(主?.tagName).toBe('BUTTON')
    expect(主?.textContent?.trim()).toBe('去复盘')
    expect(主?.classList.contains('anniu-yuan')).toBe(true)
    expect(主?.classList.contains('anniu-yuan--zhu')).toBe(true)
    expect(次?.textContent?.trim()).toBe('查看战绩')
    expect(次?.classList.contains('anniu-yuan--ci')).toBe(true)
    expect(弱?.textContent?.trim()).toBe('返回首页')
    expect(弱?.classList.contains('anniu-yuan--ruo')).toBe(true)
  })

  it('失败 + 渣型 + 随机性格：对象性格带「随机：」前缀', async () => {
    挂(
      样本({
        jie_guo_lei_xing: 'shi_bai_bei_qi_pian',
        tong_guan: false,
        zha_xing: true,
        mbti_lei_xing: 'INFP',
        sui_ji_xing_ge: true,
        wen_an: '你被这个花花公子骗了……',
      }),
      false,
    )
    await nextTick()
    await 等弹窗()
    expect(取文本('jie-suan-sheng-fu')).toBe('失败')
    expect(取文本('jie-suan-dui-xiang-lei-xing')).toContain('对象类型')
    expect(取文本('jie-suan-dui-xiang-lei-xing')).toContain('渣型')
    expect(取文本('jie-suan-dui-xiang-xing-ge')).toContain('对象性格')
    expect(取文本('jie-suan-dui-xiang-xing-ge')).toContain('随机：INFP')
    expect(取文本('jie-suan-wen-an')).toBe('你被这个花花公子骗了……')
  })

  it('对象性格缺失时回落：非随机显示未知，随机显示随机', async () => {
    挂(样本({ mbti_lei_xing: '', sui_ji_xing_ge: false }), false)
    await nextTick()
    await 等弹窗()
    expect(取文本('jie-suan-dui-xiang-xing-ge')).toContain('未知')

    await 壳!.setProps({ jieSuan: 样本({ mbti_lei_xing: '', sui_ji_xing_ge: true }) })
    await nextTick()
    expect(取文本('jie-suan-dui-xiang-xing-ge')).toContain('随机')
    expect(取文本('jie-suan-dui-xiang-xing-ge')).not.toContain('未知')
  })
})

describe('仪式感结局卡：Dialog 壳、按钮原语与蓝粉令牌', () => {
  it('使用 U4 的 Animate UI Dialog 壳与 260ms 动效档位', () => {
    const 导入 = /import\s*\{([^}]*)\}\s*from\s*'@animate-ui\/vue\/primitives\/reka-ui'/.exec(层源)?.[1] ?? ''
    for (const 名 of ['DialogRoot', 'DialogPortal', 'DialogOverlay', 'DialogContent', 'DialogTitle', 'DialogDescription']) {
      expect(导入, `缺导入 ${名}`).toContain(名)
      expect(层模板, `模板缺 ${名}`).toContain(`<${名}`)
    }
    expect(层源).toContain("import AnNiu from '@/components/按钮.vue'")
    expect(层模板).toContain('<AnNiu')
    expect(层源).toMatch(/const 过渡时长秒 = 0\.26/)
    expect(层源).toMatch(/duration:\s*过渡时长秒/)
    expect(层源).toMatch(/\[0\.4,\s*0,\s*0\.2,\s*1\]/)
    expect(层源).toMatch(/\[0\.16,\s*1,\s*0\.3,\s*1\]/)
    expect(层源).toMatch(/duration:\s*0/)
    expect(动画令牌).toMatch(/--dongxiao-man:\s*260ms/)
    expect(层样式).toContain('var(--dongxiao-man)')
    expect(层源).toContain('jianShaoDongXiaoGuo()')
    expect(层源).toContain('boDongHua')
  })

  it('遮罩/卡片不静默关闭：Esc、遮罩点击与外部交互全部阻止', async () => {
    expect(层源).toContain('@keydown.esc.stop.prevent')
    expect(层源).toContain('@escape-key-down.prevent')
    expect(层源).toContain('@pointer-down-outside.prevent')
    expect(层源).toContain('@interact-outside.prevent')
    expect(层模板).not.toMatch(/jiesuan-ceng[^>]*@click/)
    expect(层模板).not.toContain('fu-ceng-guan-bi')
    挂(样本(), false)
    await nextTick()
    const 卡 = await 等弹窗()

    const 主按钮 = 卡.querySelector<HTMLButtonElement>('[data-testid="jie-suan-qu-fupan"]')!
    主按钮.focus()
    主按钮.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.querySelector('[data-testid="jie-suan-tan-chuang"]')).toBeTruthy()

    const 文档Esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    document.dispatchEvent(文档Esc)
    await new Promise((解) => setTimeout(解, 60))
    expect(document.querySelector('[data-testid="jie-suan-tan-chuang"]')).toBeTruthy()

    const 遮罩 = document.querySelector<HTMLElement>('.jiesuan-ceng')!
    遮罩.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }))
    遮罩.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    遮罩.click()
    await new Promise((解) => setTimeout(解, 60))
    expect(document.querySelector('[data-testid="jie-suan-tan-chuang"]')).toBeTruthy()

    for (const 标记 of ['jie-suan-qu-fupan', 'jie-suan-qu-zhan-ji', 'jie-suan-hui-shou-ye']) {
      const 钮 = 卡.querySelector<HTMLButtonElement>(`[data-testid="${标记}"]`)!
      钮.click()
    }
    expect(壳!.emitted('qu-fu-pan')).toHaveLength(1)
    expect(壳!.emitted('qu-zhan-ji')).toHaveLength(1)
    expect(壳!.emitted('hui-shou-ye')).toHaveLength(1)
  })

  it('弹窗出现即把焦点交给主按钮，Tab 在弹窗内循环', async () => {
    挂(样本(), false)
    await nextTick()
    const 卡 = await 等弹窗()
    await vi.waitFor(
      () => {
        expect(document.activeElement?.getAttribute('data-testid')).toBe('jie-suan-qu-fupan')
      },
      { timeout: 2500 },
    )

    const 按钮们 = Array.from(卡.querySelectorAll<HTMLButtonElement>('button'))
    const 首 = 按钮们[0]
    const 末 = 按钮们[按钮们.length - 1]
    末.focus()
    末.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.activeElement).toBe(首)
    首.focus()
    首.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.activeElement).toBe(末)
  })

  it('减少动效偏好与同一次结局只播一次时立即出现', async () => {
    const 原 = window.matchMedia
    window.matchMedia = ((查询: string) => ({
      matches: 查询.includes('prefers-reduced-motion'),
      media: 查询,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
    try {
      挂(样本(), true)
      await nextTick()
      expect(document.querySelector('[data-testid="jie-suan-tan-chuang"]')).toBeTruthy()
    } finally {
      if (壳) {
        壳.unmount()
        壳 = null
      }
      document.body.innerHTML = ''
      window.matchMedia = 原
    }
    挂(样本(), false)
    await nextTick()
    expect(document.querySelector('[data-testid="jie-suan-tan-chuang"]')).toBeTruthy()
  })

  it('样式只走蓝粉语义令牌：无裸色值、无裸时长、无 blur，保留层级与响应式安全区', () => {
    const 层级段 = 层样式.split('.jiesuan-ceng {')[1]?.split('}')[0] ?? ''
    expect(层级段).toContain('position: fixed')
    expect(层级段).toContain('z-index: var(--ceng-jiesuan)')
    const 遮罩段 = 层样式.split('.jiesuan-zhezhao {')[1]?.split('}')[0] ?? ''
    expect(遮罩段).toContain('background: var(--zhezhao-beijing)')
    expect(层样式).not.toContain('backdrop-filter')
    expect(层样式).not.toContain('blur(')
    expect(层样式).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(层样式).not.toMatch(/rgba?\(/)
    const 裸时长 = [...层样式.matchAll(/(?:transition|animation)(?:-[a-z-]+)?\s*:\s*([^;}]+)/g)]
      .map((项) => 项[1].replace(/var\([^)]*\)/g, ''))
      .filter((值) => /\b\d+(?:\.\d+)?m?s\b/.test(值))
    expect(裸时长).toEqual([])
    for (const 令牌 of ['--zhuse', '--zhuse-rou', '--zhuse-dan', '--zhuse-guangyun', '--fuse', '--fuse-rou', '--fuse-dan', '--qiangdiao', '--lan-500', '--fen-500']) {
      expect(层样式, `缺蓝粉令牌消费 ${令牌}`).toContain(`var(${令牌})`)
    }
    expect(层样式).toContain('var(--anquan-quyu-shang)')
    expect(层样式).toContain('var(--anquan-quyu-xia)')
    expect(层样式).toContain('max-height: calc(100dvh - var(--jiange-da) * 2)')
    expect(层样式).toContain('overflow-y: auto')
    expect(层样式).toMatch(/@media\s*\(max-width:\s*480px\)/)
    expect(层样式).toContain('@media (prefers-reduced-motion: reduce)')
    expect(层模板).not.toMatch(/[>]\s*[\u4e00-\u9fa5]{2,}\s*</)
  })

  it('胜利与失败卡面改为不透明实体面，子层不再叠半透明底色', () => {
    const 取规则块 = (选择器: string): string => {
      const 起 = 层样式.indexOf(`${选择器} {`)
      expect(起, `缺规则 ${选择器}`).toBeGreaterThan(-1)
      return 层样式.slice(起, 层样式.indexOf('}', 起))
    }
    const 不透明令牌 = [
      '--mian-1',
      '--mian-2',
      '--mian-3',
      '--mian-4',
      '--mian-5',
      '--lan-300',
      '--lan-400',
      '--lan-500',
      '--lan-600',
      '--fen-400',
      '--fen-500',
      '--fen-600',
      '--qiangdiao',
      '--tanchuang-fanhui-beijing',
    ]
    const 卡面令牌定义 = 取规则块('.jiesuan-ka')
    const 本地定义 = [...卡面令牌定义.matchAll(/(--jiesuan-[a-z0-9-]+)\s*:\s*([^;]+);/g)]
    expect(本地定义.length).toBeGreaterThanOrEqual(20)
    for (const [, 名, 值] of 本地定义) {
      expect(值, `${名} 必须是不透明实色`).not.toMatch(/transparent|rgba?\(|#[0-9a-fA-F]{3,8}\b|--zhuse-dan|--fuse-dan|--tanchuang-beijing/)
      for (const 引用 of 值.matchAll(/var\(\s*(--[a-z0-9-]+)\s*\)/g)) {
        expect(不透明令牌, `${名} 引用了非不透明来源 ${引用[1]}`).toContain(引用[1])
      }
    }
    const 面规则 = [
      '.jiesuan-ka',
      '.jiesuan-ka--sheng',
      '.jiesuan-ka--bai',
      '.jiesuan-xin-xi-ka',
      '.jiesuan-ka--sheng .jiesuan-xin-xi-ka',
      '.jiesuan-ka--bai .jiesuan-xin-xi-ka',
      '.jiesuan-yin-wen',
      '.jiesuan-ka--sheng .jiesuan-yin-wen',
      '.jiesuan-ka--bai .jiesuan-yin-wen',
    ]
    for (const 选择器 of 面规则) {
      const 块 = 取规则块(选择器)
      const 涂色声明 = 块.match(/(?:background|border(?:-color)?|border-left(?:-color)?)\s*:[^;]+;/g) ?? []
      expect(涂色声明.length, `${选择器} 缺涂色声明`).toBeGreaterThan(0)
      for (const 声明 of 涂色声明) {
        expect(声明, `${选择器} 的面色不得含半透明来源`).not.toMatch(
          /transparent|rgba?\(|#[0-9a-fA-F]{3,8}\b|--zhuse-dan|--fuse-dan|--tanchuang-beijing|--tanchuang-biankuang|--biankuang-yanse/,
        )
      }
    }
    expect(层样式).not.toContain('linear-gradient(168deg, var(--tanchuang-beijing)')
    expect(层样式).not.toMatch(/\.jiesuan-xin-xi-ka \{[^}]*background:\s*var\(--tanchuang-fanhui-beijing\)/)
    const 分隔线块 = 取规则块('.jiesuan-fen-ge::before,\n.jiesuan-fen-ge::after')
    expect(分隔线块).toContain('var(--jiesuan-xian-lan)')
    expect(分隔线块).toContain('var(--jiesuan-xian-fen)')
    expect(分隔线块).not.toMatch(/--zhuse-dan|--fuse-dan/)
    const 令牌源 = readFileSync(resolve(__dirname, '../styles/设计令牌.css'), 'utf8')
    for (const 令牌 of 不透明令牌) {
      const 名 = 令牌.replace(/^--/, '')
      if (令牌 === '--tanchuang-fanhui-beijing') {
        expect(令牌源).toContain('--tanchuang-fanhui-beijing: var(--mian-4)')
      } else if (令牌 === '--qiangdiao') {
        expect(令牌源).toContain('--qiangdiao: var(--zi-400)')
        expect(令牌源.match(/--zi-400:\s*#[0-9A-Fa-f]{6}/g)?.length).toBeGreaterThanOrEqual(2)
      } else {
        expect(令牌源.match(new RegExp(`--${名}:\\s*#[0-9A-Fa-f]{6}`, 'g'))?.length, `${令牌} 必须是双主题实色`).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('面向玩家的文案全部走翻译表，只追加键', () => {
    for (const 键 of ['jieSuanShengLi', 'jieSuanShiBai', 'jieSuanDuiXiangLeiXing', 'jieSuanDuiXiangXingGe', 'jieSuanXingGeSuiJi', 'jieSuanXingGeWeiZhi', 'jieSuanQuFuPan']) {
      expect(层源, `未消费翻译键 ${键}`).toContain(`huoQuFanYi('liaoTian', '${键}')`)
    }
    expect(层源).toContain("huoQuFanYi('zhanJi', 'duiXiangLeiXingZha')")
    expect(层源).toContain("huoQuFanYi('zhanJi', 'duiXiangLeiXingZhengChang')")
    expect(huoQuFanYi('liaoTian', 'jieSuanShengLi')).toBe('胜利')
    expect(huoQuFanYi('liaoTian', 'jieSuanShiBai')).toBe('失败')
    expect(huoQuFanYi('liaoTian', 'jieSuanDuiXiangLeiXing')).toBe('对象类型')
    expect(huoQuFanYi('liaoTian', 'jieSuanDuiXiangXingGe')).toBe('对象性格')
    expect(huoQuFanYi('liaoTian', 'jieSuanXingGeSuiJi')).toBe('随机：{xingGe}')
    expect(huoQuFanYi('liaoTian', 'jieSuanXingGeWeiZhi')).toBe('未知')
    expect(huoQuFanYi('liaoTian', 'jieSuanQuFuPan')).toBe('去复盘')
    expect(huoQuFanYi('liaoTian', 'chaKanZhanJi')).toBe('查看战绩')
    expect(huoQuFanYi('liaoTian', 'fanHuiShouYe')).toBe('返回首页')
  })
})

describe('仪式感结局卡：对象性格数据链路', () => {
  it('实时事件把对象性格带入结算态，缺省给空值', () => {
    const 甲 = congJieJuShiJian({
      角色ID: 'r1',
      lei_xing: 'sheng_li_ai_qing',
      xiao_xi: '通关',
      jie_guo_wen_an: '月老正在祝福你们俩……',
      shi_fou_tong_guan: true,
      shi_fou_zha_xing: false,
      mbti_lei_xing: 'ENFP',
      sui_ji_xing_ge: true,
    })
    expect(甲.mbti_lei_xing).toBe('ENFP')
    expect(甲.sui_ji_xing_ge).toBe(true)

    const 乙 = congJieJuShiJian({ 角色ID: 'r1', lei_xing: 'shi_bai_bei_qi_pian', xiao_xi: '被骗了' })
    expect(乙.mbti_lei_xing).toBe('')
    expect(乙.sui_ji_xing_ge).toBe(false)
  })

  it('刷新重建优先读档案字段，缺失时从同响应的角色资料回退', () => {
    const 档案 = {
      jie_guo_lei_xing_yuan: 'sheng_li_ai_qing',
      you_xi_yi_jie_shu: true,
      shi_fou_tong_guan: true,
      jie_guo_wen_an: '月老正在祝福你们俩……',
      shi_fou_zha_xing: false,
      dang_an_id: 'd1',
      ke_ji_xu_liao_tian: true,
    }
    const 回退 = congDangAnZhuangTai('r1', 档案, { mbti_lei_xing: 'INFP', sui_ji_xing_ge: true })
    expect(回退?.mbti_lei_xing).toBe('INFP')
    expect(回退?.sui_ji_xing_ge).toBe(true)

    const 优先 = congDangAnZhuangTai(
      'r1',
      { ...档案, mbti_lei_xing: 'ENTJ', sui_ji_xing_ge: false },
      { mbti_lei_xing: 'INFP', sui_ji_xing_ge: true },
    )
    expect(优先?.mbti_lei_xing).toBe('ENTJ')
    expect(优先?.sui_ji_xing_ge).toBe(false)
  })

  it('刷新重建时角色资料 MBTI 为空串（无 MBTI 历史角色），结算态保持空串并显示未知', async () => {
    const 档案 = {
      jie_guo_lei_xing_yuan: 'sheng_li_ai_qing',
      you_xi_yi_jie_shu: true,
      shi_fou_tong_guan: true,
      jie_guo_wen_an: '月老正在祝福你们俩……',
      shi_fou_zha_xing: false,
      dang_an_id: 'd1',
      ke_ji_xu_liao_tian: true,
    }
    const 重建 = congDangAnZhuangTai('r1', 档案, { mbti_lei_xing: '', sui_ji_xing_ge: false })
    expect(重建?.mbti_lei_xing).toBe('')
    挂(重建, false)
    await nextTick()
    await 等弹窗()
    expect(取文本('jie-suan-dui-xiang-xing-ge')).toContain('未知')
    expect(取文本('jie-suan-dui-xiang-xing-ge')).not.toContain('INTJ')
  })

  it('后端结算事件补选角色 MBTI/预设类型/随机性格并随事件下发，无需迁移', () => {
    expect(后端判定源).toContain('r."MBTI"')
    expect(后端判定源).toContain('r."预设类型"')
    expect(后端判定源).toContain('r."随机性格"')
    expect(后端判定源).toContain("mbti_lei_xing: jie_guo.mbti_lei_xing ?? ''")
    expect(后端判定源).toContain('sui_ji_xing_ge: jie_guo.sui_ji_xing_ge === true')
    expect(后端判定源).toContain('mbti_lei_xing:')
    expect(后端判定源).toContain('sui_ji_xing_ge:')
  })
})

describe('U7 结局勋章揭晓（方案 D-1）', () => {
  it('双层径向徽章 88×88、Lucide 图标、胜利 --zhuse 渐变与 Shine 扫光，失败灰调', () => {
    expect(层源).toContain("from '@lucide/vue'")
    expect(层源).toContain("from '@animate-ui/vue/primitives/effects/shine'")
    expect(层模板).not.toContain('<svg')
    expect(层模板).not.toContain('<path')
    expect(层模板).toContain('<Trophy')
    expect(层模板).toContain('<HeartCrack')
    expect(层模板).toContain('<Shine')
    expect(层模板).toContain(':enable="通关 && 播入场"')
    expect(层样式).toMatch(/\.jiesuan-huizhang\s*\{[^}]*width:\s*88px;/)
    expect(层样式).toMatch(/\.jiesuan-huizhang\s*\{[^}]*height:\s*88px;/)
    expect(层样式).toMatch(/\.jiesuan-huizhang\s*\{[^}]*radial-gradient\(/)
    expect(层样式).toContain('var(--zhuse)')
    expect(层样式).toMatch(/\.jiesuan-ka--bai\s+\.jiesuan-huizhang\s*\{[^}]*var\(--wenben-tishi\)/)
    expect(层样式).toMatch(/\.jiesuan-sheng-fu\s*\{[^}]*font-size:\s*var\(--ziti-da\);/)
    const 移动标题块 = /@media\s*\(max-width:\s*480px\)[\s\S]*?\.jiesuan-sheng-fu\s*\{([^}]*)\}/.exec(
      层样式,
    )?.[1] ?? ''
    expect(移动标题块).toContain('font-size: var(--ziti-da);')
    expect(移动标题块).not.toContain('* 1.35')
    expect(层样式).toContain('var(--jiesuan-xinxi-sheng)')
    expect(层样式).toContain('var(--jiesuan-wenan-sheng)')
  })

  it('按钮组 stagger 入场，总动画 ≤1.1s，减少动效走 duration: 0', () => {
    const 数 = (名: string): number => {
      const 匹 = new RegExp(`const ${名} = ([0-9.]+)`).exec(层源)
      expect(匹, `缺常量 ${名}`).not.toBeNull()
      return Number((匹 as RegExpMatchArray)[1])
    }
    expect(数('总动画上限秒')).toBeLessThanOrEqual(1.1)
    expect(数('按钮起始延迟秒') + 数('按钮错峰秒') * 2 + 0.26).toBeLessThanOrEqual(
      数('总动画上限秒'),
    )
    expect(数('徽章延迟秒') + 0.42).toBeLessThanOrEqual(数('总动画上限秒'))
    expect(数('彩纸延迟毫秒') / 1000).toBeLessThanOrEqual(数('总动画上限秒'))
    expect(层源).toMatch(/type:\s*'spring'/)
    expect(层源).toContain('stiffness: 380')
    expect(层源).toContain('damping: 28')
    expect(层源).toMatch(/播入场\.value\s*\?\s*\{/)
    expect(层源).toContain('{ duration: 0 }')
    expect(层模板.match(/按钮过渡\(/g)?.length).toBeGreaterThanOrEqual(3)
    expect(层模板.match(/<motion\.div/g)?.length).toBeGreaterThanOrEqual(3)
    expect(层样式).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none/)
  })

  it('胜利播一次 60 粒彩纸并尊重减少动效，失败与减少动效不触发', async () => {
    const 令牌源 = readFileSync(resolve(__dirname, '../styles/设计令牌.css'), 'utf8')
    const 结局层级 = Number(/--ceng-jiesuan:\s*(\d+)/.exec(令牌源)?.[1] ?? 0)
    expect(结局层级).toBeGreaterThan(0)
    expect(层源).toContain("getPropertyValue('--ceng-jiesuan')")
    document.documentElement.style.setProperty('--ceng-jiesuan', String(结局层级))
    彩纸桩.mockClear()
    挂(样本(), true)
    await vi.waitFor(() => expect(彩纸桩).toHaveBeenCalledTimes(1), { timeout: 1500 })
    const 选项 = 彩纸桩.mock.calls[0][0] as Record<string, unknown>
    expect(选项.particleCount).toBe(60)
    expect(选项.disableForReducedMotion).toBe(true)
    expect(选项.spread).toBe(70)
    expect(选项.startVelocity).toBe(38)
    expect(选项.origin).toEqual({ x: 0.5, y: 0.35 })
    expect(typeof 选项.zIndex).toBe('number')
    expect(选项.zIndex as number).toBeGreaterThan(结局层级)
    expect(选项.zIndex).toBe(结局层级 + 1)
    expect(壳).not.toBeNull()
    壳!.unmount()
    壳 = null
    document.body.innerHTML = ''

    彩纸桩.mockClear()
    挂(样本({ jie_guo_lei_xing: 'shi_bai_bei_qi_pian', tong_guan: false }), true)
    await nextTick()
    await new Promise((解) => setTimeout(解, 450))
    expect(彩纸桩).not.toHaveBeenCalled()
    expect(壳).not.toBeNull()
    壳!.unmount()
    壳 = null
    document.body.innerHTML = ''

    彩纸桩.mockClear()
    const 原 = window.matchMedia
    window.matchMedia = ((查询: string) => ({
      matches: 查询.includes('prefers-reduced-motion'),
      media: 查询,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
    try {
      挂(样本(), true)
      await nextTick()
      await new Promise((解) => setTimeout(解, 450))
      expect(彩纸桩).not.toHaveBeenCalled()
      expect(document.querySelector('[data-testid="jie-suan-tan-chuang"]')).toBeTruthy()
    } finally {
      if (壳) {
        壳.unmount()
        壳 = null
      }
      document.body.innerHTML = ''
      window.matchMedia = 原
    }
  })
})
