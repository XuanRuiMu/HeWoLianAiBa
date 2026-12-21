import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ZhanJiLuoWei } from '@/config/设计令牌'

const 战绩源 = readFileSync(resolve(__dirname, '../views/过往战绩.vue'), 'utf8')
const 战绩样式 = [...战绩源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
const 战绩脚本 = /<script[^>]*>([\s\S]*?)<\/script>/.exec(战绩源)?.[1] ?? ''
const 战绩模板 = /<template>([\s\S]*)<\/template>/.exec(战绩源)?.[1] ?? ''

function 匹配右括号(文本: string, 左: number): number {
  let 深度 = 0
  for (let i = 左; i < 文本.length; i++) {
    if (文本[i] === '{') 深度++
    else if (文本[i] === '}') {
      深度--
      if (深度 === 0) return i
    }
  }
  throw new Error('花括号不配对')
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

interface 关键帧 {
  名: string
  帧: { 选: string; transform: string | null }[]
}

function 关键帧体(名: string): 关键帧 {
  const 起 = 战绩样式.indexOf(`@keyframes ${名}`)
  expect(起, `缺少关键帧 ${名}`).toBeGreaterThanOrEqual(0)
  const 开 = 战绩样式.indexOf('{', 起)
  const 闭 = 匹配右括号(战绩样式, 开)
  const 体 = 战绩样式.slice(开 + 1, 闭)
  const 帧: 关键帧['帧'] = []
  const 正 = /([^{}]+)\{([^}]*)\}/g
  let 匹: RegExpExecArray | null
  while ((匹 = 正.exec(体))) {
    const transform = /transform\s*:\s*([^;]+)/.exec(匹[2])
    帧.push({ 选: 匹[1].trim(), transform: transform ? transform[1].trim().replace(/\s+/g, ' ') : null })
  }
  return { 名, 帧 }
}

function 取帧(帧组: 关键帧, 选: string): string | null {
  const 命中 = 帧组.帧.find((一) => 一.选 === 选)
  expect(命中, `关键帧 ${帧组.名} 缺 ${选} 帧`).toBeDefined()
  return (命中 as { transform: string | null }).transform
}

function 切分动画(声明: string): string[] {
  const 段: string[] = []
  let 当前 = ''
  let 深 = 0
  for (const 字 of 声明.trim()) {
    if (字 === '(') 深++
    else if (字 === ')') 深--
    if (/\s/.test(字) && 深 === 0) {
      if (当前) 段.push(当前)
      当前 = ''
      continue
    }
    当前 += 字
  }
  if (当前) 段.push(当前)
  return 段
}

function 归一化变换(变换: string | null): { rotate: number; scale: number } {
  expect(变换, '关键帧缺 transform，无法核对互逆性').not.toBeNull()
  const 旋转 = /rotate\(\s*(-?[\d.]+)deg\s*\)/.exec(String(变换))
  const 缩放 = /scale\(\s*([\d.]+)\s*\)/.exec(String(变换))
  expect(旋转, `transform 缺 rotate(): ${变换}`).not.toBeNull()
  expect(缩放, `transform 缺 scale(): ${变换}`).not.toBeNull()
  return { rotate: Number((旋转 as RegExpExecArray)[1]), scale: Number((缩放 as RegExpExecArray)[1]) }
}

describe('Y1 松手扶正过渡（根因：animation 填充值消失后 transition 接不住）', () => {
  const 基线内层 = 规则体(基线上下文(), '.zhanji-kapian-nei')

  it('基线 .zhanji-kapian-nei 显式声明终态 transform，扶正才有可过渡的起点与终点', () => {
    const transform = /(?:^|;)\s*transform\s*:\s*([^;]+)/.exec(基线内层)?.[1].trim().replace(/\s+/g, ' ')
    expect(transform, '基线缺 transform，松手移除 fill:both 后无可过渡终态').toBeDefined()
    const { rotate, scale } = 归一化变换(String(transform))
    expect(rotate, '基线终态必须是正位 0 度').toBe(0)
    expect(scale, '基线终态必须是原尺寸 1').toBe(1)
  })

  it('基线保留 transform 过渡声明，回归时不会退化成瞬时归位', () => {
    const 过渡 = /(?:^|;)\s*transition\s*:\s*([^;]+)/.exec(基线内层)?.[1] ?? ''
    expect(过渡).toContain('transform')
    expect(过渡).toMatch(/transform\s+var\(--dongxiao-biaozhun\)/)
  })

  it('起手关键帧与松手扶正关键帧严格互逆（首末帧互为镜像）', () => {
    const 起手 = 关键帧体('kapian-qishou-qingxie')
    const 扶正 = 关键帧体('kapian-luo-wei-fu-zheng')

    const 起手首 = 归一化变换(取帧(起手, 'from'))
    const 起手末 = 归一化变换(取帧(起手, 'to'))
    const 扶正首 = 归一化变换(取帧(扶正, 'from'))
    const 扶正末 = 归一化变换(取帧(扶正, 'to'))

    expect(扶正首, '扶正首帧必须等于起手末帧，否则松手瞬间会跳变').toEqual(起手末)
    expect(扶正末, '扶正末帧必须等于起手首帧，否则扶不正直').toEqual(起手首)
    expect(起手首.rotate).toBe(0)
    expect(起手首.scale).toBe(1)
    expect(起手末.rotate).not.toBe(0)
    expect(起手末.scale).toBeGreaterThan(1)
  })

  it('两段倾斜动画共用同一时长来源与同一缓动，不会一快一慢', () => {
    const 起手规则 = 规则体(基线上下文(), '.zhanji-kapian.sortable-drag > .zhanji-kapian-nei')
    const 扶正规则 = 规则体(基线上下文(), ".zhanji-kapian[data-fu-zheng='true'] > .zhanji-kapian-nei")
    const 取动画 = (体: string): string => {
      const 匹 = /(?:^|;)\s*animation\s*:\s*([^;]+)/.exec(体)?.[1].trim().replace(/\s+/g, ' ') ?? ''
      expect(匹, '缺 animation 声明').not.toBe('')
      return 匹
    }
    const 起手动画 = 取动画(起手规则)
    const 扶正动画 = 取动画(扶正规则)

    expect(起手动画).toContain('kapian-qishou-qingxie')
    expect(扶正动画).toContain('kapian-luo-wei-fu-zheng')

    const 拆 = (声明: string): { 名: string; 时长: string; 缓动: string; 填充: string } => {
      const 段 = 切分动画(声明)
      expect(段.length, `动画简写解析失败: ${声明}`).toBeGreaterThanOrEqual(4)
      return { 名: 段[0], 时长: 段[1], 缓动: 段[2], 填充: 段[3] }
    }
    const 起手拆 = 拆(起手动画)
    const 扶正拆 = 拆(扶正动画)
    expect(起手拆.时长, '时长必须由令牌下发而非裸值').toBe('var(--tuo-zhuai-qing-xie)')
    expect(扶正拆.时长, '两段时长必须同源，否则松手节奏与起手不一致').toBe(起手拆.时长)
    expect(扶正拆.缓动, '两段缓动必须同一条曲线').toBe(起手拆.缓动)
    expect(起手拆.缓动).toContain('--quxian-huan-ying')
    expect(起手拆.填充).toBe('both')
    expect(扶正拆.填充, '扶正需要保留末帧，避免尾帧跳回').toBe('both')
  })

  it('扶正时长与脚本清类定时器同源——都取设计令牌，不写裸毫秒', () => {
    expect(ZhanJiLuoWei.qingXieHaoMiao).toBe(260)
    expect(战绩样式).toContain('var(--tuo-zhuai-qing-xie)')
    expect(战绩脚本).toContain('}, ZhanJiLuoWei.qingXieHaoMiao)')
    expect(战绩样式).not.toMatch(/animation:\s*kapian-[a-z-]+\s+\d+m?s/)
  })

  it('局部时长变量声明在卡片根上（拖拽克隆体无祖先链，变量必须跟着卡片自身走）并与 TS 常量逐值对齐', () => {
    const 卡片规则 = 规则体(基线上下文(), '.zhanji-kapian')
    const 时长 = /(?:^|;)\s*--tuo-zhuai-qing-xie\s*:\s*([^;]+)/.exec(卡片规则)?.[1].trim()
    expect(时长, '变量必须声明在 .zhanji-kapian 上，克隆到 body 后仍生效').toBe('var(--dongxiao-man)')
    expect(ZhanJiLuoWei.qingXieHaoMiao).toBe(260)
    expect(战绩源.match(/--tuo-zhuai-qing-xie\s*:/g)?.length, '只允许一处声明点').toBe(1)
  })
})

describe('Y1 松手路径接线（扶正 ≠ 位移落位动画）', () => {
  const 结束函数 = 战绩脚本.slice(
    战绩脚本.indexOf('function onTuoZhuaiJieShu'),
    战绩脚本.indexOf('async function yidongJiLu'),
  )

  const 收尾函数 = 战绩脚本.slice(
    战绩脚本.indexOf('function 收尾拖拽'),
    战绩脚本.indexOf('const { 记录拖拽开始'),
  )

  it('松手确实调用扶正播放且落位卡片 id 可从事件载荷解析', () => {
    expect(结束函数.length).toBeGreaterThan(0)
    expect(结束函数).toContain('收尾拖拽(luoWeiId)')
    expect(收尾函数).toContain('boFangFuZheng(luoWeiId)')
    expect(战绩脚本).toContain('function quTuoZhuaiKaPianId')
    expect(战绩脚本).toContain("shiJian?.item?.getAttribute('data-id')")
  })

  it('扶正与位移落位严格分开：拖拽路径仍关闭位移落位动画，扶正独立播放', () => {
    expect(结束函数, '位移落位动画仍须在拖拽路径关闭（上一轮结论）').toContain(
      'tiJiaoWanZhengPaiXu(quanBuIds, false)',
    )
    expect(结束函数, '扶正由收尾统一播放，不能依赖位移落位动画').toContain('收尾拖拽')
    expect(收尾函数, '收尾里必须先播扶正再交给提交').toContain('boFangFuZheng(luoWeiId)')
    expect(结束函数.indexOf('收尾拖拽(luoWeiId)')).toBeLessThan(
      结束函数.indexOf('tiJiaoWanZhengPaiXu'),
    )
  })

  it('扶正类挂到真实卡片元素上，松手后按同一时长摘除', () => {
    // 需求3：卡片根节点的 class 单一所有权归 Sortable，Vue 只写 data-* 属性，
    // 否则拖拽期间扶正类的变化会让 Vue 整体重写 className，抹掉 sortable-ghost。
    expect(战绩模板).toMatch(/:data-fu-zheng="fuZhengId === dangAn\.id \? 'true' : 'false'"/)
    const 播放 = 战绩脚本.slice(战绩脚本.indexOf('function boFangFuZheng'))
    expect(播放).toContain('fuZhengId.value = recordId')
    expect(播放).toContain('fuZhengId.value = null')
    expect(战绩脚本).toContain('function qingChuFuZheng')
    expect(战绩脚本.slice(战绩脚本.indexOf('onUnmounted('))).toContain('qingChuFuZheng()')
  })

  it('起手时先清残留扶正类，避免上一轮动画与新一次拖拽叠加', () => {
    const 开始函数 = 战绩脚本.slice(
      战绩脚本.indexOf('function onTuoZhuaiKaiShi'),
      战绩脚本.indexOf('function qingChuFuZheng'),
    )
    expect(开始函数).toContain('qingChuFuZheng()')
  })

  it('减少动效偏好下起手与扶正同时被禁用，且不再强制 transform:none 打断基线终态语义', () => {
    const 收尾 = 战绩样式.slice(战绩样式.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(收尾).toContain('.zhanji-kapian.sortable-drag > .zhanji-kapian-nei')
    expect(收尾).toContain(".zhanji-kapian[data-fu-zheng='true'] > .zhanji-kapian-nei")
    expect(收尾.match(/animation:\s*none\s*!important/g)?.length).toBeGreaterThanOrEqual(2)
    expect(收尾.match(/transform:\s*none\s*!important/g)?.length).toBeGreaterThanOrEqual(2)
    expect(战绩脚本).toContain('shiFouJianDongXiao()')
    expect(战绩脚本.slice(战绩脚本.indexOf('function boFangFuZheng'))).toContain(
      'shiFouJianDongXiao()',
    )
  })
})
