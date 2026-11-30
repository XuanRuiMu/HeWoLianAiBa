import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import 图文输入区 from '@/components/聊天/图文输入区.vue'
import { use表情面板 } from '@/composables/use表情面板'
import { use待发图文 } from '@/composables/use待发图文'
import type { DaiFaKuai } from '@/composables/use待发图文'
import { 按档解析全部, 声明块清单 } from './主题令牌真源'
import { qieFenWenBenWeiXinBiaoQing } from '@/utils/微信小表情渲染'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 输入区源 = 读('components/聊天/图文输入区.vue')
const 面板源 = 读('composables/use表情面板.ts')
const 表情面板源 = 读('components/聊天/表情面板.vue')
const 文本内联源 = 读('components/聊天/文本内联.vue')
const 切分源 = 读('utils/微信小表情渲染.ts')
const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')

function 取规则(源: string, 选择器: string): string {
  const 位 = 源.indexOf(选择器 + ' {')
  if (位 < 0) return ''
  const 末 = 源.indexOf('}', 位)
  return 源.slice(位 + 选择器.length + 1, 末 + 1)
}

function 造通道() {
  const shuRuNeiRong = ref('')
  const 待发 = use待发图文({ shuRuNeiRong })
  const 面板 = use表情面板({
    chaRuWenZi: (wenBen: string) => 待发.chaRuWenZi(wenBen),
    xiaoxiQuYuRef: ref<HTMLElement | null>(null),
    dingZaiDiBu: ref(true),
  })
  return { shuRuNeiRong, 待发, 面板 }
}

function 挂输入区(属性: Record<string, unknown> = {}) {
  return mount(图文输入区, {
    props: {
      kuaiLieBiao: [] as DaiFaKuai[],
      wenBen: '',
      guangBiao: { kuaiId: '', pianYi: 0 },
      zhanWeiFu: '输入消息',
      zuiDaChangDu: 500,
      ...属性,
    },
    attachTo: document.body,
  })
}

function 取选区(): { jieDian: Node | null; pianYi: number } | null {
  const xuanQu = window.getSelection()
  if (!xuanQu || xuanQu.rangeCount === 0) return null
  return { jieDian: xuanQu.anchorNode, pianYi: xuanQu.anchorOffset }
}

describe('FP-06 表情插入统一走文本光标通道', () => {
  it('点击 emoji 后光标紧跟插入内容之后', () => {
    const { shuRuNeiRong, 待发, 面板 } = 造通道()
    面板.chaRuEmoji('😀')
    expect(shuRuNeiRong.value).toBe('😀')
    expect(待发.guangBiao.value).toEqual({ kuaiId: '', pianYi: 2 })
  })

  it('点击微信表情写入 [名称] 文本并把光标推到 token 之后', () => {
    const { shuRuNeiRong, 待发, 面板 } = 造通道()
    面板.chaRuWeiXinBiaoQing('微笑')
    expect(shuRuNeiRong.value).toBe('[微笑]')
    expect(待发.guangBiao.value).toEqual({ kuaiId: '', pianYi: 4 })
  })

  it('插入到中间时光标也在插入内容之后，前后文本保留', () => {
    const { shuRuNeiRong, 待发, 面板 } = 造通道()
    待发.chaRuWenZi('前后')
    待发.gengXinGuangBiao({ kuaiId: '', pianYi: 1 })
    面板.chaRuWeiXinBiaoQing('微笑')
    expect(shuRuNeiRong.value).toBe('前[微笑]后')
    expect(待发.guangBiao.value).toEqual({ kuaiId: '', pianYi: 5 })
    面板.chaRuEmoji('😀')
    expect(shuRuNeiRong.value).toBe('前[微笑]😀后')
    expect(待发.guangBiao.value).toEqual({ kuaiId: '', pianYi: 7 })
  })

  it('追加到末尾就在最后', () => {
    const { shuRuNeiRong, 待发, 面板 } = 造通道()
    待发.chaRuWenZi('你好')
    面板.chaRuEmoji('😀')
    expect(shuRuNeiRong.value).toBe('你好😀')
    expect(待发.guangBiao.value).toEqual({ kuaiId: '', pianYi: 4 })
  })

  it('表情面板不再直接拼接输入文本，只保留一条插入通道', () => {
    expect(面板源).not.toMatch(/shuRuNeiRong\.value\s*\+=/)
    expect(面板源).toContain('chaRuWenZi')
    expect(面板源.match(/chaRuWenZi\(/g) ?? []).toHaveLength(2)
  })

  it('两聊天页把表情插入接到同一条插入通道', () => {
    for (const [名称, 源] of [
      ['聊天页', 聊天页源],
      ['好友页', 好友页源],
    ] as const) {
      expect(源, `${名称}未把表情插入接到统一通道`).toContain('chaRuWenZi')
      expect(源, `${名称}未复用带字数上限的插入函数`).toContain('chaRuShuRuQuWenBen')
      expect(源, `${名称}表情插入未接到统一通道`).toContain('chaRuWenZi: chaRuShuRuQuWenBen')
    }
    expect(表情面板源).toContain('chaRuWenZi')
    expect(表情面板源).toContain('chaRuWenZi: shuRu.rongQi.chaRuWenZi')
  })
})

describe('FP-07 输入框内渲染微信表情图片', () => {
  it('纯文本态把 [微笑] 渲染成表情图片，不出现字面文字', () => {
    const 包 = 挂输入区({ wenBen: '你好[微笑]' })
    const 图 = 包.element.querySelectorAll('.dai-fa-biaoqing-tu')
    expect(图).toHaveLength(1)
    expect(图[0].getAttribute('src')).toBe('/wechat-emojis/face/微笑.png')
    expect(包.element.textContent ?? '').not.toContain('[微笑]')
    包.unmount()
  })

  it('表情图片与消息气泡共用同一切分真源', () => {
    expect(切分源).toContain('export function qieFenWenBenWeiXinBiaoQing')
    expect(文本内联源).toContain("from '@/utils/微信小表情渲染'")
    expect(输入区源).toContain("from '@/utils/微信小表情渲染'")
    expect(输入区源).toContain('qieFenWenBenWeiXinBiaoQing(')
    expect(输入区源).not.toMatch(/const\s+\w*ZhengZe\s*=\s*\/\\\[/)
  })

  it('带图片块的文本块内同样渲染表情图片', () => {
    const 文块: DaiFaKuai = {
      id: 'kuai-1',
      lei_xing: 'wenzi',
      nei_rong: '你好[微笑]',
      wen_jian: null,
      mei_ti_id: null,
      mei_ti_lei_bie: null,
      yu_lan_url: null,
      mi_deng_jian: '',
    }
    const 包 = 挂输入区({ kuaiLieBiao: [文块], wenBen: '你好[微笑]' })
    expect(包.element.querySelectorAll('.dai-fa-kuai--wen .dai-fa-biaoqing-tu')).toHaveLength(1)
    包.unmount()
  })

  it('表情图片 alt 保留 [名称] 以支撑复制粘贴回环', () => {
    const 包 = 挂输入区({ wenBen: '好[微笑]' })
    const 图 = 包.element.querySelector('.dai-fa-biaoqing-tu')
    expect(图?.getAttribute('alt')).toBe('[微笑]')
    包.unmount()
  })

  it('未登记的方括号内容原样保留为文字', () => {
    const 包 = 挂输入区({ wenBen: '看[不存在]这个' })
    expect(包.element.querySelectorAll('.dai-fa-biaoqing-tu')).toHaveLength(0)
    expect(包.element.textContent ?? '').toContain('[不存在]')
    包.unmount()
  })

  it('复制含表情的选区时还原为 [名称] 文本', () => {
    const 包 = 挂输入区({ wenBen: '你好[微笑]' })
    const 编辑区 = 包.get('.shuru-kuang').element
    const 范围 = document.createRange()
    范围.selectNodeContents(编辑区)
    const 选区 = window.getSelection()
    选区?.removeAllRanges()
    选区?.addRange(范围)
    const 数据 = new Map<string, string>()
    const 事件 = new Event('copy', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(事件, 'clipboardData', {
      value: { setData: (leiXing: string, zhi: string) => 数据.set(leiXing, zhi) },
    })
    编辑区.dispatchEvent(事件)
    expect(数据.get('text/plain')).toBe('你好[微笑]')
    包.unmount()
  })
})

describe('FP-07 光标模型按文本偏移换算', () => {
  async function 定位(偏移: number) {
    const 包 = 挂输入区({ wenBen: 'A[微笑]B' })
    await nextTick()
    包.setProps({ guangBiao: { kuaiId: '', pianYi: 偏移 } })
    await nextTick()
    await nextTick()
    return 包
  }

  it('文本偏移落在表情 token 之前时定位到图片节点前', async () => {
    const 包 = await 定位(1)
    const 选区 = 取选区()
    expect(选区?.jieDian?.textContent).toBe('A')
    expect(选区?.pianYi).toBe(1)
    包.unmount()
  })

  it('文本偏移落在表情 token 之后时定位到图片节点后', async () => {
    const 包 = await 定位(5)
    const 选区 = 取选区()
    expect(选区?.jieDian?.textContent).toBe('B')
    expect(选区?.pianYi).toBe(0)
    包.unmount()
  })

  it('文本偏移落在 token 内部时吸附到图片节点之后', async () => {
    const 包 = await 定位(3)
    const 选区 = 取选区()
    const 编辑区 = 包.get('.shuru-kuang').element
    const 图 = 编辑区.querySelector('.dai-fa-biaoqing')
    expect(选区?.jieDian).toBe(编辑区)
    expect(选区?.jieDian?.childNodes[选区.pianYi - 1]).toBe(图)
    包.unmount()
  })

  it('文本偏移落在末尾时停在最后一段文字末尾', async () => {
    const 包 = await 定位(6)
    const 选区 = 取选区()
    expect(选区?.jieDian?.textContent).toBe('B')
    expect(选区?.pianYi).toBe(1)
    包.unmount()
  })

  it('末尾是表情时偏移落在末尾仍停在图片之后', async () => {
    const 包 = 挂输入区({ wenBen: 'A[微笑]' })
    await nextTick()
    包.setProps({ guangBiao: { kuaiId: '', pianYi: 5 } })
    await nextTick()
    await nextTick()
    const 选区 = 取选区()
    const 编辑区 = 包.get('.shuru-kuang').element as HTMLElement
    const 图 = 编辑区.querySelector('.dai-fa-biaoqing')
    expect(选区?.jieDian).toBe(编辑区)
    expect(选区?.jieDian?.childNodes[选区.pianYi - 1]).toBe(图)
    包.unmount()
  })

  it('光标停在表情图片之后时上报的偏移不重复计算 token', async () => {
    const 包 = 挂输入区({ wenBen: 'A[微笑]B' })
    await nextTick()
    const 编辑区 = 包.get('.shuru-kuang').element as HTMLElement
    const 图 = 编辑区.querySelector('.dai-fa-biaoqing') as HTMLElement
    const 范围 = document.createRange()
    范围.setStart(编辑区, Array.from(编辑区.childNodes).indexOf(图) + 1)
    范围.collapse(true)
    const 选区 = window.getSelection()
    选区?.removeAllRanges()
    选区?.addRange(范围)
    await 包.get('.shuru-kuang').trigger('click')
    const 上报 = 包.emitted('geng-xin-guang-biao')
    expect(上报?.[上报.length - 1]?.[0]).toEqual({ kuaiId: '', pianYi: 5 })
    包.unmount()
  })

  it('外部光标推送时用程序化聚焦，不触发聚焦事件关掉表情面板', () => {
    expect(输入区源).toContain('@focus="chuLiJuJiao"')
    expect(输入区源).toContain('function chuLiJuJiao()')
    expect(输入区源).toContain('chengXuJuJiaoZhong')
    expect(输入区源).toContain('cao.focus({ preventScroll: true })')
    expect(输入区源).toContain('huiYingWaiLaiGuangBiao')
  })
})

describe('FP-07 尺寸令牌与全端无遮挡', () => {
  const 块们 = 声明块清单()
  const 浅色 = 按档解析全部('light', 块们)
  const 深色 = 按档解析全部('dark', 块们)

  it('输入框内表情尺寸走设计令牌且深浅两档同值', () => {
    expect(浅色.get('--shuru-biaoqing-chicun')).toBe('1.2em')
    expect(深色.get('--shuru-biaoqing-chicun')).toBe('1.2em')
    expect(输入区源).toContain('var(--shuru-biaoqing-chicun)')
  })

  it('表情节点留在行内流里，不绝对定位、不遮挡文本', () => {
    const 外壳 = 取规则(输入区源, '.dai-fa-biaoqing')
    expect(外壳).toContain('display: inline-block')
    expect(外壳).toContain('width: var(--shuru-biaoqing-chicun)')
    expect(外壳).toContain('height: var(--shuru-biaoqing-chicun)')
    expect(外壳).not.toContain('position: absolute')
    const 图 = 取规则(输入区源, '.dai-fa-biaoqing-tu')
    expect(图).toContain('object-fit: contain')
    expect(图).not.toContain('position: absolute')
  })

  it('输入框保持可滚动，多行与表情混排不被裁切', () => {
    const 编辑区 = 取规则(输入区源, '.shuru-kuang')
    expect(编辑区).toContain('overflow-y: auto')
    expect(编辑区).toContain('white-space: pre-wrap')
    expect(编辑区).toContain('max-height: var(--shuru-danxing-zui-da-gao-du)')
  })
})

describe('多行判据量纲与空白 token 一致性', () => {
  it('多行判定扣除上下内边距，空输入框不被判为多行', () => {
    const 函数体 = /function shiFouDuoHang\(\)[\s\S]*?\n\}/.exec(输入区源)?.[0] ?? ''
    expect(函数体).toContain('paddingTop')
    expect(函数体).toContain('paddingBottom')
    expect(函数体).toContain('scrollHeight - shangNei - xiaNei')
    expect(函数体).not.toMatch(/cao\.scrollHeight > danHangGao \+ 1/)
  })

  it('切分片段带原文长度，空白 token 不会造成模型与 DOM 错位', () => {
    const 片段 = qieFenWenBenWeiXinBiaoQing('a[ 微笑 ]b')
    const 表情段 = 片段.find((p) => p.leiXing === 'weiXinBiaoQing')
    expect(表情段).toBeDefined()
    expect(表情段?.neiRong).toBe('微笑')
    expect(表情段?.yuanWenChangDu).toBe(6)
    const 总长 = 片段.reduce(
      (he, p) => he + (p.leiXing === 'wenZi' ? p.neiRong.length : (p.yuanWenChangDu ?? p.neiRong.length + 2)),
      0,
    )
    expect(总长).toBe('a[ 微笑 ]b'.length)
  })

  it('渲染前把带空白的表情 token 归一，保证写回文本与渲染一致', () => {
    expect(输入区源).toContain('function guiYiBiaoQingKongBai')
    expect(输入区源).toContain('guiYiBiaoQingKongBai(wenBen).split')
  })
})
