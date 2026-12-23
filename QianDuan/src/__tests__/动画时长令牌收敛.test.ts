import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 源码根 = resolve(__dirname, '..')
const 读 = (xiang: string): string =>
  readFileSync(resolve(源码根, xiang), 'utf8').replace(/\r\n/g, '\n')

function 扫裸时长(yangShi: string): string[] {
  const 净源 = yangShi.replace(/\/\*[\s\S]*?\*\//g, '')
  const 结果: string[] = []
  for (const 匹配 of 净源.matchAll(
    /(?:transition|animation)(?:-[a-z-]+)?\s*:\s*([^;}]+)[;}]/g,
  )) {
    const 值 = 匹配[1].replace(/var\([^)]*\)/g, '')
    if (/\b\d+(?:\.\d+)?m?s\b/.test(值)) 结果.push(匹配[0].trim())
  }
  return 结果
}

function 取样式(源: string): string {
  const 匹配 = /<style[^>]*>([\s\S]*?)<\/style>/.exec(源)
  expect(匹配, '缺少 style 块').not.toBeNull()
  return (匹配 as RegExpMatchArray)[1]
}

describe('动画时长令牌收敛', () => {
  it('动画令牌.css 存在且四档时长齐全、取值精确', () => {
    expect(existsSync(resolve(源码根, 'styles/动画令牌.css'))).toBe(true)
    const 源 = 读('styles/动画令牌.css')
    expect(源).toMatch(/--dongxiao-kuai:\s*120ms;/)
    expect(源).toMatch(/--dongxiao-biaozhun:\s*180ms;/)
    expect(源).toMatch(/--dongxiao-man:\s*260ms;/)
    expect(源).toMatch(/--dongxiao-te-man:\s*420ms;/)
    expect([...源.matchAll(/--dongxiao-[a-z-]+\s*:/g)]).toHaveLength(4)
    expect(扫裸时长(源)).toEqual([])
  })

  it('四档时长单调递增', () => {
    const 源 = 读('styles/动画令牌.css')
    const 值们 = ['--dongxiao-kuai', '--dongxiao-biaozhun', '--dongxiao-man', '--dongxiao-te-man'].map(
      (ming) => {
        const 匹配 = new RegExp(`${ming}:\\s*(\\d+)ms;`).exec(源)
        expect(匹配, `${ming} 缺失或不是毫秒`).not.toBeNull()
        return Number((匹配 as RegExpMatchArray)[1])
      },
    )
    for (let i = 1; i < 值们.length; i++) expect(值们[i]).toBeGreaterThan(值们[i - 1] as number)
  })

  it('全局.css 首条规则引入动画令牌，且早于设计令牌', () => {
    const 源 = 读('styles/全局.css')
    const 行们 = 源.split('\n').filter((行) => 行.trim() !== '')
    expect(行们[0]).toBe("@import './动画令牌.css';")
    expect(源.indexOf("@import './动画令牌.css';")).toBeLessThan(
      源.indexOf("@import './设计令牌.css';"),
    )
  })

  it('反馈弹窗已无裸毫秒时长：所有 transition/animation 时长都走令牌', () => {
    const yangShi = 取样式(读('components/意见反馈/反馈弹窗.vue'))
    expect(扫裸时长(yangShi)).toEqual([])
  })

  it('写集内全无裸毫秒：意见反馈目录的每次过渡都走令牌', () => {
    const 漏网 = readdirSync(resolve(源码根, 'components/意见反馈'))
      .filter((名) => 名.endsWith('.vue'))
      .flatMap((名) => {
        const 相对路径 = `components/意见反馈/${名}`
        return 扫裸时长(取样式(读(相对路径))).map((条) => `${相对路径}: ${条}`)
      })
    expect(漏网).toEqual([])
  })

  it('全局.css 裸毫秒只剩三处登记特例，精确不增不减', () => {
    const 特例账本 = [
      'animation: jianbian-liudong 12s ease infinite;',
      'transition: background-color 5000s ease-in-out 0s !important;',
      'transition-duration: 0s !important;',
    ]
    const 实扫 = 扫裸时长(读('styles/全局.css'))
    expect(实扫.filter((条) => !特例账本.includes(条)), '新增裸时长须改走动画令牌').toEqual([])
    expect(特例账本.filter((条) => !实扫.includes(条)), '特例已改走令牌，须从账本删除').toEqual([])
  })

  it('旧时长令牌全部收敛为四档别名，取值不再各自为政', () => {
    const 令牌源 = 读('styles/设计令牌.css')
    const 别名: Record<string, string> = {
      '--moshi-kapian-dong-xiao': '--dongxiao-man',
      '--zhuye-wen-zi-yan-shi': '--dongxiao-biaozhun',
      '--deng-lu-shi-xu': '--dongxiao-man',
      '--renzheng-qiehuan-shi-chang': '--dongxiao-te-man',
      '--yuyin-jindu-yuandian-bian-hua-shi-chang': '--dongxiao-biaozhun',
      '--shuru-gao-du-guodu': '--dongxiao-biaozhun',
    }
    for (const [令牌, 目标] of Object.entries(别名)) {
      expect(令牌源, `${令牌} 未改为 ${目标} 的别名`).toContain(`${令牌}: var(${目标});`)
    }
  })

  it('U1 过渡淡出在令牌里补齐，且与 router/预取.ts 的常量钉等；白色单点令牌已删除', () => {
    const 令牌源 = 读('styles/设计令牌.css')
    const 预取源 = 读('router/预取.ts')
    const 淡出常量 = /export const GuoDuDanChuHaoMiao = (\d+)/.exec(预取源)
    expect(淡出常量, 'router/预取.ts 缺 GuoDuDanChuHaoMiao').not.toBeNull()
    expect(令牌源, '--guodu-danchu 未登记').toContain(
      `--guodu-danchu: ${(淡出常量 as RegExpMatchArray)[1]}ms;`,
    )
    expect(令牌源, '白色单点令牌必须删除').not.toContain('--guodu-modian-zhouqi')
    expect(预取源, '白色单点常量必须删除').not.toContain('GuoDuMoDian')
    const 呼吸常量 = /export const GuoDuHuXiZhouQiHaoMiao = (\d+)/.exec(预取源)
    expect(呼吸常量, 'router/预取.ts 缺 GuoDuHuXiZhouQiHaoMiao').not.toBeNull()
    expect(Number((呼吸常量 as RegExpMatchArray)[1])).toBe(6000)
  })

  it('U6 结算层不做运行时墨径注入，Dialog 过渡走 260ms 档位', () => {
    const 令牌源 = 读('styles/设计令牌.css')
    expect(令牌源, '墨迹已删除，不许留 --jiesuan-mo-jing 这类死变量').not.toContain(
      '--jiesuan-mo-jing',
    )
    const 结算源 = 读('components/结算层.vue')
    expect(结算源, '结算层仍有墨径注入').not.toContain('--jiesuan-mo-jing')
    expect(结算源, '结算层仍有墨迹节点').not.toContain('jiesuan-mo')
    expect(结算源, '遮罩与卡片过渡必须走 260ms 档位').toMatch(/const 过渡时长秒 = 0\.26/)
    expect(结算源, '过渡必须消费 260ms 令牌').toContain('var(--dongxiao-man)')
    expect(读('styles/动画令牌.css'), '260ms 档位令牌被改动').toMatch(/--dongxiao-man:\s*260ms/)
    const 账本 = 读('__tests__/FP20令牌消费者.test.ts')
    expect(账本, 'FP20 幻影账本还留着已删除的 --jiesuan-mo-jing').not.toContain(
      "'--jiesuan-mo-jing'",
    )
    expect(读('__tests__/全站裸时长守卫.test.ts'), '裸时长账本还留着已删除的墨环关键帧').not.toContain(
      'jiesuan-po-',
    )
  })

  it('门禁自证：裸时长反例必须判红，令牌写法放行', () => {
    expect(扫裸时长('.a { transition: opacity 0.2s ease; }')).toHaveLength(1)
    expect(扫裸时长('.b { animation: liudong 3600ms linear; }')).toHaveLength(1)
    expect(
      扫裸时长('.c { transition: opacity var(--dongxiao-kuai) var(--quxian-biao-zhun); }'),
    ).toEqual([])
    expect(扫裸时长('.d { transition: none; }')).toEqual([])
  })
})
