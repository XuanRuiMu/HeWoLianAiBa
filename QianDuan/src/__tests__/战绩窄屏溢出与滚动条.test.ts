import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { 声明块清单, 按档解析全部, 求几何算式 } from './主题令牌真源'
import { 拖拽长按毫秒 } from '@/config/设计令牌'

const 块们 = 声明块清单()
const 浅色表 = 按档解析全部('light', 块们)
const 深色表 = 按档解析全部('dark', 块们)
const 战绩源 = readFileSync(resolve(__dirname, '../views/过往战绩.vue'), 'utf8')
const 战绩样式 = [...战绩源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
const 缩进令牌 = '--zhanji-yi-dong-zuo-kuan'
const 触屏判据 = '(hover: none) and (pointer: coarse)'
const 窄视口判据 = '(max-width: 1023px)'

function 匹配右括号(文本: string, 左: number): number {
  let 深度 = 0
  for (let i = 左; i < 文本.length; i++) {
    if (文本[i] === '{') 深度++
    else if (文本[i] === '}') {
      深度--
      if (深度 === 0) return i
    }
  }
  throw new Error('样式块花括号不配对')
}

function 媒体头清单(): string[] {
  return [...战绩样式.matchAll(/@media([^{}]*)\{/g)].map((匹) => 匹[1].trim())
}

function 媒体上下文(头子串: string): string {
  const 出: string[] = []
  const 正 = /@media([^{}]*)\{/g
  let 匹: RegExpExecArray | null
  while ((匹 = 正.exec(战绩样式))) {
    if (!匹[1].includes(头子串)) continue
    const 内 = 匹.index + 匹[0].length
    出.push(战绩样式.slice(内, 匹配右括号(战绩样式, 内 - 1)))
  }
  expect(出.length, `未找到 @media 头含「${头子串}」的上下文`).toBeGreaterThan(0)
  return 出.join('\n')
}

function 基线上下文(): string {
  let 文本 = 战绩样式
  const 正 = /@media[^{}]*\{/g
  let 匹: RegExpExecArray | null
  while ((匹 = 正.exec(文本))) {
    const 尾 = 匹配右括号(文本, 匹.index + 匹[0].length - 1)
    文本 = 文本.slice(0, 匹.index) + 文本.slice(尾 + 1)
    正.lastIndex = 匹.index
  }
  return 文本
}

function 规则体(上下文: string, 选择器: string): string {
  const 转义 = 选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const 匹配 = new RegExp(`(?:^|[}\\s])${转义}\\s*\\{([^}]*)\\}`).exec(上下文)
  expect(匹配, `缺少规则 ${选择器}`).not.toBeNull()
  return (匹配 as RegExpMatchArray)[1]
}

function 声明(体: string, 属性: string): string | null {
  const 匹 = new RegExp(`(?:^|;)\\s*${属性}\\s*:\\s*([^;]+)`).exec(体)
  return 匹 ? 匹[1].trim().replace(/\s+/g, ' ') : null
}

describe('过往战绩窄屏卡片操作区零横向溢出', () => {
  const 窄屏 = 媒体上下文('(max-width: 640px)')
  const 操作区 = 规则体(窄屏, '.zhanji-you')

  it('回归锁：操作区不得再用 width:100% 叠左缩进（旧写法整行多出 74px 被屏幕裁切）', () => {
    expect(声明(操作区, 'width'), 'width:100% 与 margin-left 叠加必然溢出，禁止复活').toBeNull()
  })

  it('外框几何恒等式：margin-left + flex-basis 恰好等于一行（100%）', () => {
    const 缩进字面量 = new RegExp(`${缩进令牌}:\\s*([^;]+);`).exec(战绩样式)?.[1].trim()
    expect(缩进字面量, `${缩进令牌} 必须在 .zhanji-yemian 上声明`).toBeDefined()
    const 缩进 = 求几何算式(String(缩进字面量), 块们)
    expect(缩进, '缩进宽必须是正长度，否则恒等式无意义').toBeGreaterThan(0)
    expect(声明(操作区, 'margin-left')).toBe(`var(${缩进令牌})`)
    expect(声明(操作区, 'flex'), '必须用 flex 简写同时给出收缩性与基准').toBe(
      `1 1 calc(100% - var(${缩进令牌}))`,
    )
  })

  it('操作区横排可换行且不被最小宽度锁死', () => {
    expect(声明(操作区, 'flex-direction')).toBe('row')
    expect(声明(操作区, 'flex-wrap')).toBe('wrap')
    expect(声明(操作区, 'min-width')).toBe('0')
  })

  it('基线 flex-shrink:0 只服务宽屏，窄屏由 flex 简写接管', () => {
    const 基线 = 规则体(基线上下文(), '.zhanji-you')
    expect(声明(基线, 'flex-shrink')).toBe('0')
    expect(声明(基线, 'width')).toBeNull()
    expect(声明(基线, 'flex-direction')).toBe('column')
  })

  it('分类下拉的窄屏收缩规则挂在真实元素上（防死选择器空转）', () => {
    expect(/<TongYongXiaLa[^>]*class="yi-dong-fenlei"/.test(战绩源)).toBe(true)
    const 下拉 = 规则体(窄屏, '.yi-dong-fenlei')
    expect(声明(下拉, 'flex')).toBe('1 1 auto')
    expect(声明(下拉, 'min-width')).toBe('0')
    expect(声明(下拉, 'max-width')).toBe('none')
  })

  it('同类溢出一起收口：卡片内层换行、信息列与左栏允许收缩', () => {
    expect(声明(规则体(窄屏, '.zhanji-kapian-nei'), 'flex-wrap')).toBe('wrap')
    const 基线 = 基线上下文()
    for (const 选择器 of ['.zhanji-zuo', '.zhanji-xinxi', '.zuihou-xiao-xi']) {
      expect(声明(规则体(基线, 选择器), 'min-width'), `${选择器} 缺 min-width:0 会撑破窄屏`).toBe('0')
    }
    expect(声明(规则体(基线, '.zuihou-nei-rong'), 'text-overflow')).toBe('ellipsis')
    expect(声明(规则体(基线, '.paixu-weidu-zu'), 'flex-wrap')).toBe('wrap')
    expect(声明(规则体(基线, '.paixu-biaoqian'), 'flex-shrink')).toBe('0')
    const 头像槽 = 规则体(基线, '.zhanji-zuo > .zhanji-touxiang')
    expect(声明(头像槽, 'flex-shrink'), '头像槽必须挂在真实元素上且不收缩').toBe('0')
    expect(战绩源).toContain('class="zhanji-touxiang"')
  })
})

describe('过往战绩滚动条：手绘实现已彻底删除，只剩一套原生机制', () => {
  const 脚本 = /<script[^>]*>([\s\S]*?)<\/script>/.exec(战绩源)?.[1] ?? ''
  const 模板 = /<template>([\s\S]*)<\/template>/.exec(战绩源)?.[1] ?? ''

  it('模板里不再有手绘滚动条 DOM，也没有滚动条拖拽事件', () => {
    expect(模板).not.toContain('zhanji-gundong-tiao')
    expect(模板).not.toContain('zhanji-gundong-huakuai')
    expect(模板).not.toContain('zi-ding-yi-gundong-tiao')
    expect(模板).not.toContain('onGundongTiaoAnXia')
    expect(模板).not.toContain('gengXinGundongTiao')
  })

  it('脚本里不再有滚动条几何计算、拖拽换算与尺寸观察', () => {
    expect(脚本).not.toContain('ResizeObserver')
    expect(脚本).not.toContain('scrollTop =')
    expect(脚本).not.toContain('gengXinGundongJiHe')
    expect(脚本).not.toContain('panDingXianShiZiDingYiGundongTiao')
    expect(脚本).not.toContain('tuoDongZiDingYiGundongTiao')
    expect(脚本).not.toContain('tingZhiGundongGuanCha')
    expect(脚本).not.toContain('(hover: none) and (pointer: coarse)')
    expect(脚本).not.toContain('(max-width: 1023px)')
  })

  it('样式里不再有手绘滚动条规则，也没有双套并存的类名', () => {
    expect(战绩样式).not.toContain('.zhanji-gundong-tiao')
    expect(战绩样式).not.toContain('.zhanji-gundong-huakuai')
    expect(战绩样式).not.toContain('zi-ding-yi-gundong-tiao')
  })

  it('列表本身仍然可滚：基线 overflow-y:auto + 原生 thin 滚动条', () => {
    const 基线 = 规则体(基线上下文(), '.zhanji-liebiao')
    expect(声明(基线, 'overflow-y')).toBe('auto')
    expect(声明(基线, 'scrollbar-width')).toBe('thin')
    expect(声明(规则体(基线上下文(), '.zhanji-liebiao::-webkit-scrollbar-track'), 'background')).toBe(
      'transparent',
    )
  })

  it('触屏下不画任何滚动条，滚动仍靠手指自然滑动', () => {
    const 头 = 媒体头清单().find((一) => 一.includes(触屏判据))
    expect(头, '缺少触屏媒体查询').toBeDefined()
    expect(头, '触屏判据不得夹带窄视口（电脑端窄窗口仍要保留原生滚动条）').not.toContain(窄视口判据)
    expect(战绩源).not.toMatch(/navigator\.userAgent/i)
    const 体 = 规则体(媒体上下文(触屏判据), '.zhanji-liebiao')
    expect(声明(体, 'scrollbar-width')).toBe('none')
    expect(声明(体, 'overflow-y'), '触屏不得把滚动容器改成非滚动').toBeNull()
    expect(
      声明(规则体(媒体上下文(触屏判据), '.zhanji-liebiao::-webkit-scrollbar'), 'display'),
    ).toBe('none')
  })

  it('滚动条令牌明暗成对：深浅档颜色不塌陷、宽度两档一致', () => {
    for (const 令牌 of ['--gundong-tiao-huakuai', '--gundong-tiao-guidao']) {
      expect(浅色表.get(令牌), `${令牌} 浅色档缺失`).toBeTruthy()
      expect(深色表.get(令牌), `${令牌} 深色档缺失`).toBeTruthy()
      expect(浅色表.get(令牌)).not.toBe(深色表.get(令牌))
    }
    expect(浅色表.get('--gundong-tiao-kuan-du')).toBe('8px')
    expect(深色表.get('--gundong-tiao-kuan-du')).toBe('8px')
    expect(求几何算式('var(--gundong-tiao-kuan-du)', 块们)).toBeGreaterThan(0)
  })
})

describe('过往战绩拖动排序结束不重播动画', () => {
  const 脚本 = /<script[^>]*>([\s\S]*?)<\/script>/.exec(战绩源)?.[1] ?? ''
  const 提交函数 = 脚本.slice(
    脚本.indexOf('async function tiJiaoWanZhengPaiXu'),
    脚本.indexOf('function onTuoZhuaiJieShu'),
  )

  it('排序提交只在允许时取拖动前坐标，拖动结束显式关闭落位动画', () => {
    expect(提交函数).toContain('boFangDongHua = true')
    expect(提交函数).toContain('boFangDongHua ? duQuKaPianWeiZhi() : new Map<string, number>()')
    expect(提交函数).toContain('zhanKu.baoCunPaiXu')
    expect(提交函数).toContain('boFangLuoWeiDongHua(qianWeiZhi)')
    expect(脚本).toContain('tiJiaoWanZhengPaiXu(quanBuIds, false)')
  })

  it('上下按钮、切换排序维度、方向与分类仍保留落位动画', () => {
    for (const 名 of [
      'function qieHuanPaiXuWeiDu',
      'function qieHuanPaiXuFangXiang',
      'async function qieHuanFenLei',
      'async function yidongJiLu',
    ]) {
      expect(脚本).toContain(名)
    }
    expect(脚本.match(/boFangLuoWeiDongHua\(qianWeiZhi\)/g)?.length).toBeGreaterThanOrEqual(4)
  })
})

describe('过往战绩长按才拖动（短按与滑动不进入拖拽）', () => {
  const 模板 = /<template>([\s\S]*)<\/template>/.exec(战绩源)?.[1] ?? ''
  const 拖拽块 = 模板.slice(模板.indexOf('<VueDraggable'), 模板.indexOf('>', 模板.indexOf('<VueDraggable')))

  it('VueDraggable 带长按延迟与仅触屏生效，手碰一下就拖是旧病根', () => {
    expect(拖拽块, '找不到 VueDraggable 开标签').toContain('VueDraggable')
    expect(拖拽块).toContain(':delay="拖拽长按毫秒"')
    expect(拖拽块).toContain(':delay-on-touch-only="true"')
  })

  it('本页延迟走设计令牌常量，模板不写裸毫秒', () => {
    expect(拖拽长按毫秒).toBe(300)
    expect(战绩源).toContain("import { quXian, ZhanJiLuoWei, 拖拽长按毫秒 } from '@/config/设计令牌'")
    expect(战绩源).not.toMatch(/:delay="\d+"/)
  })

  it('三处拖拽同一长按节奏：背景与气泡的现有取值必须等于共享常量 300', () => {
    for (const 相对 of ['components/聊天背景设置.vue', 'components/气泡主题选择器.vue']) {
      const 源 = readFileSync(resolve(__dirname, '..', 相对), 'utf8')
      const 取值 = /:delay="(\d+)"/.exec(源)
      expect(取值, `${相对} 缺 :delay`).not.toBeNull()
      expect(Number((取值 as RegExpExecArray)[1]), `${相对} 长按毫秒与共享常量不一致`).toBe(拖拽长按毫秒)
      expect(源).toContain(':delay-on-touch-only="true"')
    }
  })

  it('长按配置不挤掉既有拖拽能力：动画、过滤与落位事件仍在', () => {
    expect(拖拽块).toContain(':animation="ZhanJiLuoWei.tuoZhuaiHaoMiao"')
    expect(拖拽块).toContain(':filter=')
    expect(战绩源).toContain('@start="onTuoZhuaiKaiShi"')
    expect(战绩源).toContain('@end="onTuoZhuaiJieShu"')
  })
})

describe('过往战绩上下箭头手机端居中', () => {
  const 脚本 = /<script[^>]*>([\s\S]*?)<\/script>/.exec(战绩源)?.[1] ?? ''
  const 基线 = 规则体(基线上下文(), '.paiXu-anniu')

  it('上下按钮统一固定 44px 与 flex 双轴居中', () => {
    expect(声明(基线, 'width')).toBe('44px')
    expect(声明(基线, 'height')).toBe('44px')
    expect(声明(基线, 'display')).toBe('inline-flex')
    expect(声明(基线, 'align-items')).toBe('center')
    expect(声明(基线, 'justify-content')).toBe('center')
    expect(声明(基线, 'line-height')).toBe('1')
    expect(战绩源).toContain('paiXu-anniu shang-yi dian-ji-qu-44')
    expect(战绩源).toContain('paiXu-anniu xia-yi dian-ji-qu-44')
  })

  it('上一页/下一页按钮同属 flex 居中体系，头尾禁用态不改几何', () => {
    expect(声明(规则体(基线上下文(), '.fen-ye-zu'), 'align-items')).toBe('center')
    expect(声明(规则体(基线上下文(), '.fen-ye-anniu'), 'line-height')).toBe('1')
    expect(声明(规则体(基线上下文(), '.paiXu-anniu--shouWei:disabled'), 'box-shadow')).toBe('none')
  })

  it('箭头是几何居中的 SVG，不再依赖字形上下留白', () => {
    const 模板 = /<template>([\s\S]*)<\/template>/.exec(战绩源)?.[1] ?? ''
    expect(模板).not.toMatch(/>\s*↑\s*</)
    expect(模板).not.toMatch(/>\s*↓\s*</)
    expect(模板.match(/class="paiXu-tubiao"/g)).toHaveLength(2)
    expect(模板).toContain('<path d="M12 19V5" />')
    expect(模板).toContain('<path d="M12 5v14" />')
    const 箭头样式 = 规则体(基线上下文(), '.paiXu-tubiao')
    expect(声明(箭头样式, 'width')).toBe('20px')
    expect(声明(箭头样式, 'height')).toBe('20px')
    expect(声明(箭头样式, 'display')).toBe('block')
    expect(声明(箭头样式, 'flex')).toBe('none')
    expect(规则体(基线上下文(), '.paiXu-anniu')).not.toMatch(/margin/)
  })
})
