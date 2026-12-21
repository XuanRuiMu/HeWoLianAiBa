import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 源码根 = resolve(__dirname, '..')

function 遍历(目录: string, 累加: string[] = []): string[] {
  for (const 项 of readdirSync(目录, { withFileTypes: true })) {
    const 路径 = join(目录, 项.name)
    if (项.isDirectory()) {
      if (项.name === 'node_modules' || 项.name === '__tests__') continue
      遍历(路径, 累加)
    } else if (项.name.endsWith('.css') || 项.name.endsWith('.vue')) {
      累加.push(路径)
    }
  }
  return 累加
}

function 取样式块(路径: string, 源: string): string {
  if (路径.endsWith('.css')) return 源
  return [...源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((项) => 项[1]).join('\n')
}

function 剥注释(块: string): string {
  return 块.replace(/\/\*[\s\S]*?\*\//g, '')
}

function 含时长(值: string): boolean {
  return /\b\d+(?:\.\d+)?m?s\b/.test(值.replace(/var\([^)]*\)/g, ''))
}

function 规整(值: string): string {
  return 值.replace(/\s+/g, ' ').trim().replace(/,$/, '')
}

type 裸时长处 = { 键: string; 属性: string; 值: string }

function 扫全站(): 裸时长处[] {
  const 结果: 裸时长处[] = []
  for (const 全路径 of 遍历(源码根)) {
    const 相对 = 全路径.slice(源码根.length + 1).split('\\').join('/')
    const 全文 = readFileSync(全路径, 'utf8')
    const 样式 = 剥注释(取样式块(全路径, 全文))
    for (const 匹配 of 样式.matchAll(/(?:^|[;{}\s])((?:transition|animation)(?:-[a-z-]+)?)\s*:\s*([^;}]+)/g)) {
      const 属性 = 匹配[1]
      const 值 = 规整(匹配[2])
      if (含时长(值)) 结果.push({ 键: `${相对} :: ${属性}: ${值}`, 属性, 值 })
    }
    for (const 匹配 of 样式.matchAll(/(?:^|[;{}\s])(--[A-Za-z0-9-]+)\s*:\s*([^;}]+)/g)) {
      const 属性 = 匹配[1]
      const 值 = 规整(匹配[2])
      if (/^\d+(?:\.\d+)?m?s$/.test(值)) 结果.push({ 键: `${相对} :: ${属性}: ${值}`, 属性, 值 })
    }
    for (const 匹配 of 全文.matchAll(/\bstyle="([^"]*)"/g)) {
      const 值 = 规整(剥注释(匹配[1]))
      if (!/(?:transition|animation)/.test(值) || !含时长(值)) continue
      结果.push({ 键: `${相对} :: 内联 style: ${值}`, 属性: '内联 style', 值 })
    }
    for (const 行 of 剥注释(全文).split('\n')) {
      const 写样式 = /style\??\.[A-Za-z]*[Tt]ransition|style\??\.[A-Za-z]*[Aa]nimation|setProperty\(\s*['"`](?:transition|animation)/.test(行)
      const 字符串式 = /(?:['"`]|[{,]\s*)(?:transition|animation)(?:-[a-z-]+)?\s*:/.test(行)
      if (!写样式 && !字符串式) continue
      if (!含时长(行)) continue
      const 值 = 规整(行)
      结果.push({ 键: `${相对} :: 脚本写入: ${值}`, 属性: '脚本', 值 })
    }
    for (const 匹配 of 全文.matchAll(/<Transition[^>]*?\bduration="([^"]*)"/g)) {
      const 值 = 规整(匹配[1])
      if (!/\d/.test(值)) continue
      结果.push({ 键: `${相对} :: Transition duration: ${值}`, 属性: 'Transition duration', 值 })
    }
  }
  return 结果
}

const 账本: { 键: string; 理由: string }[] = [
  {
    键: 'styles/全局.css :: animation: jianbian-liudong 12s ease infinite',
    理由: '认证卡背景渐变流动，循环装饰（12s 一周期由视觉设计决定，不是切换时长）',
  },
  {
    键: 'styles/全局.css :: transition: background-color 5000s ease-in-out 0s !important',
    理由: '-webkit-autofill 背景瞬时生效的常规 hack：用超长过渡压住浏览器补全底色，非动效',
  },
  {
    键: 'styles/全局.css :: transition-duration: 0s !important',
    理由: 'prefers-reduced-motion 下关闭过渡的夹具值，0 无时长语义',
  },
  {
    键: 'styles/认证卡片.css :: animation: tubiao-fudong 3.6s ease-in-out infinite',
    理由: '认证卡 app 图标上下浮动，循环装饰',
  },
  {
    键: 'styles/认证卡片.css :: transition: background-color 5000s ease-in-out 0s !important',
    理由: '同全局.css，autofill 底色压制的常规 hack',
  },
  {
    键: 'styles/认证卡片.css :: animation-duration: 0.01s',
    理由: 'autofill 补全瞬间触发动画名的 10ms 交接夹具，用户不可见',
  },
  {
    键: 'components/战绩分类管理.vue :: transition-duration: 0.01ms !important',
    理由: 'prefers-reduced-motion 下关闭过渡的夹具值',
  },
  {
    键: 'components/战绩分类管理.vue :: animation-duration: 0.01ms !important',
    理由: 'prefers-reduced-motion 下关闭动画的夹具值',
  },
  {
    键: 'views/过往战绩.vue :: transition-duration: 0.01ms !important',
    理由: 'prefers-reduced-motion 下关闭过渡的夹具值',
  },
  {
    键: 'components/表单/长方框输入框.vue :: transition-duration: 0s',
    理由: '关闭过渡的夹具值，0 无时长语义',
  },
  {
    键: 'components/管理员监控.vue :: animation: jiankong-mao 1.4s ease-in-out infinite',
    理由: '调试面板空态的猫摆尾循环，装饰',
  },
  {
    键: 'components/聊天/图片块.vue :: animation: tupianGujiaShanshuo 1.2s ease-in-out infinite',
    理由: '图片占位块呼吸闪烁，加载态装饰循环（1.2s 与骨架同节奏）',
  },
  {
    键: 'components/聊天/消息行.vue :: animation: xiaoxiHangFasongXuanzhuan 1s linear infinite',
    理由: '发送中圆环旋转，循环装饰，节奏由图形决定',
  },
  {
    键: 'components/聊天/消息骨架.vue :: animation: guJiaShanShuo 1.2s ease-in-out infinite',
    理由: '消息骨架屏闪烁循环，加载态装饰',
  },
  {
    键: 'components/结算层.vue :: animation: jiesuan-po-1 0.62s var(--quxian-biao-zhun) forwards',
    理由: '结算三层墨环爆破的第一环，三段序列 620/540/480ms 由动画编排决定，归 U6',
  },
  {
    键: 'components/结算层.vue :: animation: jiesuan-po-2 0.54s var(--quxian-biao-zhun) forwards',
    理由: '同结算墨环第一环，归 U6',
  },
  {
    键: 'components/结算层.vue :: animation: jiesuan-po-3 0.48s var(--quxian-biao-zhun) forwards',
    理由: '同结算墨环第一环，归 U6',
  },
  {
    键: 'components/结算层.vue :: animation: jiesuan-ka-ru 0.28s var(--quxian-tan-chu) both',
    理由: '结算卡片入场，归 U6',
  },
  {
    键: '根组件.vue :: transition: opacity 0.8s ease',
    理由: '首页落日背景一次性淡入，场景级编排；根组件归 U16（本单元写集外）',
  },
  {
    键: '根组件.vue :: transition: opacity 0.9s ease',
    理由: '首页极光层一次性淡入，场景级编排；根组件归 U16',
  },
  {
    键: '根组件.vue :: transition: opacity 0.9s ease 0.8s',
    理由: '首页星层一次性淡入并延迟 0.8s，场景级编排；根组件归 U16',
  },
  {
    键: '根组件.vue :: animation: jiang-ji-xing-guang 7s ease-in-out infinite alternate',
    理由: '星空光束循环，装饰',
  },
  {
    键: '根组件.vue :: animation: jiang-ji-yue-liang-hu-xi 9s ease-in-out infinite alternate',
    理由: '月亮呼吸循环，装饰',
  },
  {
    键: '根组件.vue :: animation: jiang-ji-ji-guang-piao 18s ease-in-out infinite alternate',
    理由: '极光漂移循环，装饰',
  },
  {
    键: '根组件.vue :: animation-duration: 24s',
    理由: '极光第二层的循环周期，装饰',
  },
  {
    键: '根组件.vue :: animation-delay: -7s',
    理由: '极光两层错相位用的负延迟，装饰',
  },
  {
    键: '根组件.vue :: animation: jiang-ji-di-ping-hu-xi 12s ease-in-out infinite alternate',
    理由: '地平线呼吸循环，装饰',
  },
  {
    键: 'views/资料设置向导.vue :: --xingge-xintiao-zhouqi-xuanguo: 6s',
    理由: '性格心条未选中态的心跳周期，装饰循环',
  },
  {
    键: 'views/资料设置向导.vue :: --xingge-xintiao-zhouqi-xuanzhong: 1.5s',
    理由: '性格心条选中态的心跳周期，装饰循环',
  },
  {
    键: 'views/资料设置向导.vue :: --xingge-piao-zhouqi: 9s',
    理由: '性格飘带漂移周期，装饰循环',
  },
  {
    键: 'styles/设计令牌.css :: --guodu-danchu: 320ms',
    理由: 'U1 过渡淡出时长，与 router/预取.ts 的 GuoDuDanChuHaoMiao 钉等（动画时长令牌收敛.test.ts 已校验）',
  },
  {
    键: 'styles/设计令牌.css :: --guodu-modian-zhouqi: 1200ms',
    理由: 'D4 呼吸墨点周期，与 router/预取.ts 的 GuoDuMoDianZhouQiHaoMiao 钉等',
  },
  {
    键: 'styles/设计令牌.css :: --shuru-gao-liang-shi-chang: 840ms',
    理由: '输入框描边高亮画入，一次性光泽特效，U7 已定稿（性别配色与输入框.test.ts 钉值）',
  },
  {
    键: 'styles/设计令牌.css :: --shuru-gao-liang-tui-chu-shi-chang: 800ms',
    理由: '输入框描边高亮退出，与画入成对，U7 已定稿',
  },
  {
    键: 'styles/设计令牌.css :: --shuru-sao-chu-shi-chang: 1s',
    理由: 'autofill 底色扫除的过渡，扫光特效，U7 已定稿',
  },
  {
    键: 'styles/设计令牌.css :: --yuyin-duan-yin-cang-shi-chang: 100ms',
    理由:
      '语音短音气泡隐藏：语音条本身最长不到 0.5s，隐藏必须快于最快档 120ms 才不会盖住波形收尾；100ms 是实测不闪的阈值，被 语音气泡音量与气泡合并.test.ts:124 钉为字面值',
  },
  {
    键: 'views/账号与安全.vue :: transition: grid-template-rows var(--dongxiao-man) var(--quxian-biao-zhun), overflow 0s linear var(--dongxiao-man)',
    理由:
      '0s 不是动效时长：折叠容器默认 overflow:visible，只在收起态裁剪，展开时用 0s + 延迟 + allow-discrete 让 overflow 在整段高度动画结束后才翻转，避免常驻 overflow:hidden 掩盖溢出',
  },
  {
    键: 'views/账号与安全.vue :: transition: grid-template-rows var(--dongxiao-man) var(--quxian-biao-zhun), visibility var(--dongxiao-man), overflow 0s linear',
    理由: '同一条折叠机制的另一侧：收起时立即裁剪，0s 仅用于离散切换本身，不产生动画',
  },
]

const 实扫 = 扫全站().filter((项) => !项.键.startsWith('styles/动画令牌.css :: '))
const 实扫键 = 实扫.map((项) => 项.键)
const 账本键 = 账本.map((项) => 项.键)

describe('全站裸时长守卫', () => {
  it('transition/animation 声明的时长全部走四档令牌，白名单精确不增不减', () => {
    const 漏网 = 实扫键.filter((键) => !账本键.includes(键))
    const 陈化 = 账本键.filter((键) => !实扫键.includes(键))
    expect(漏网, `新增裸时长，须改走四档动画令牌或进账本登记理由：\n${漏网.join('\n')}`).toEqual([])
    expect(陈化, `账本条目已不存在，须销账：\n${陈化.join('\n')}`).toEqual([])
  })

  it('账本条目互不重复、每条都带非空理由', () => {
    expect(new Set(账本键).size, '账本键重复').toBe(账本键.length)
    for (const 项 of 账本) expect(项.理由.trim(), `${项.键} 缺理由`).not.toBe('')
  })

  it('守卫自证：裸毫秒断言判红，令牌写法放行，JS 编排时长与 <Transition :duration> 不在口径内', () => {
    const 样 = (块: string): string[] => {
      const 结果: string[] = []
      for (const 匹配 of 块.matchAll(/(?:^|[;{}\s])((?:transition|animation)(?:-[a-z-]+)?)\s*:\s*([^;}]+)/g)) {
        const 值 = 规整(匹配[2])
        if (含时长(值)) 结果.push(`${匹配[1]}: ${值}`)
      }
      return 结果
    }
    expect(样('.a { transition: opacity 0.2s ease; }')).toEqual(['transition: opacity 0.2s ease'])
    expect(样('.b { animation: 脉动 1200ms infinite; }')).toEqual(['animation: 脉动 1200ms infinite'])
    expect(样('.c { transition: opacity var(--dongxiao-kuai) var(--quxian-biao-zhun); }')).toEqual([])
    expect(样('.d { transition: none; }')).toEqual([])
    expect(样('.e { transition: opacity var(--dongxiao-biaozhun) var(--quxian-biao-zhun), transform var(--dongxiao-man); }')).toEqual([])
    expect(样('{ duration: 700, easing: quXian.biaoZhun }')).toEqual([])
  })

  it('设计令牌.css 里四枚字面时长保留取值但登记在案，且不再有第五枚', () => {
    const 源 = readFileSync(resolve(源码根, 'styles/设计令牌.css'), 'utf8')
    const 登记: Record<string, string> = {
      '--shuru-gao-liang-shi-chang': '840ms',
      '--shuru-gao-liang-tui-chu-shi-chang': '800ms',
      '--shuru-sao-chu-shi-chang': '1s',
      '--yuyin-duan-yin-cang-shi-chang': '100ms',
    }
    const 实际 = [...源.matchAll(/(--[A-Za-z0-9-]+)\s*:\s*(\d+(?:\.\d+)?m?s)\s*;/g)].map((项) => [
      项[1],
      项[2],
    ])
    const 时长类 = 实际.filter(([名]) => !名.startsWith('--guodu-'))
    expect(Object.fromEntries(时长类), '设计令牌里的字面时长须与账本一一对应').toEqual(登记)
    for (const [名, 值] of Object.entries(登记)) {
      expect(源, `${名} 取值被改动`).toContain(`${名}: ${值};`)
    }
  })

  it('低于最快档的 100ms 有理由，且全站没有第二处低于 120ms 的动作时长', () => {
    const 阈值下 = 实扫.filter((项) => {
      if (项.键.startsWith('styles/设计令牌.css :: ')) return false
      const 数 = /(\d+(?:\.\d+)?)(ms|s)/.exec(项.值)
      if (!数) return false
      const 毫秒 = 数[2] === 'ms' ? Number(数[1]) : Number(数[1]) * 1000
      return 毫秒 >= 20 && 毫秒 < 120
    })
    expect(阈值下.map((项) => 项.键), '低于 120ms 的动作须并入 --dongxiao-kuai').toEqual([])
  })

  it('守卫口径覆盖脚本写入、内联 style 与 <Transition :duration>，改法放行', () => {
    const 判内联 = (块: string): string[] =>
      [...块.matchAll(/style="([^"]*)"/g)]
        .map((项) => 项[1])
        .filter((值) => /(?:transition|animation)/.test(值) && 含时长(值))
    expect(判内联('<div style="transition: opacity 0.2s ease" />')).toHaveLength(1)
    expect(判内联('<div style="transition: opacity var(--dongxiao-kuai) var(--quxian-biao-zhun)" />')).toHaveLength(0)

    const 判脚本 = (行: string): boolean => {
      const 写样式 = /style\??\.[A-Za-z]*[Tt]ransition|setProperty\(\s*['"`](?:transition|animation)/.test(行)
      const 字符串式 = /(?:['"`]|[{,]\s*)(?:transition|animation)(?:-[a-z-]+)?\s*:/.test(行)
      return (写样式 || 字符串式) && 含时长(行)
    }
    expect(判脚本("el.style.transition = 'opacity 200ms'")).toBe(true)
    expect(判脚本("el.style.setProperty('transition', 'opacity 0.2s')")).toBe(true)
    expect(判脚本("const 样式 = { transition: 'opacity 0.2s ease' }")).toBe(true)
    expect(判脚本("el.style.transition = 'opacity var(--dongxiao-kuai) var(--quxian-biao-zhun)'")).toBe(false)

    const 判时长 = (块: string): string[] =>
      [...块.matchAll(/<Transition[^>]*?duration="([^"]*)"/g)]
        .map((项) => 项[1])
        .filter((值) => /\d/.test(值))
    expect(判时长('<Transition :duration="{ enter: 220, leave: 160 }">')).toHaveLength(1)
    expect(判时长('<Transition name="a-b">')).toHaveLength(0)
  })

  it('组件里不再留 <Transition :duration> 的 JS 显式时长', () => {
    const 违规 = 遍历(源码根)
      .map((全路径) => [全路径.slice(源码根.length + 1).split('\\').join('/'), 全路径] as const)
      .filter(([, 全路径]) => /:duration="?\{/.test(readFileSync(全路径, 'utf8')))
      .map(([相对]) => 相对)
    expect(违规, '显式时长会与 CSS 令牌打架，交给 Vue 读过渡时间').toEqual([])
  })
})
