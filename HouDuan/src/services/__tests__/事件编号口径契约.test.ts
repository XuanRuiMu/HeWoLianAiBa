import { describe, it, expect, vi } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const 源码根 = resolve(__dirname, '..', '..')
const 角色键 = /(角色ID|角色id|jiao_se_id|jiaoSeId|jiaose_id|jiaoseId|roleId|role_id|hui_hua_id|huiHuaId|dui_wai|duiWai)/

interface 发射点 {
  文件: string
  行号: number
  事件名: string
  载荷: string
  语句: string
}

function 列源码文件(目录: string): string[] {
  const 结果: string[] = []
  for (const 名 of readdirSync(目录)) {
    if (名 === '__tests__' || 名 === 'node_modules') continue
    const 全 = join(目录, 名)
    if (statSync(全).isDirectory()) 结果.push(...列源码文件(全))
    else if (名.endsWith('.ts')) 结果.push(全)
  }
  return 结果
}

function 取平衡段(文: string, 起: number): string {
  let 深 = 0
  let 引: string | null = null
  for (let i = 起; i < 文.length; i += 1) {
    const 字 = 文[i]
    if (引) {
      if (字 === '\\') i += 1
      else if (字 === 引) 引 = null
      continue
    }
    if (字 === '"' || 字 === "'" || 字 === '`') {
      引 = 字
      continue
    }
    if (字 === '(') 深 += 1
    else if (字 === ')') {
      深 -= 1
      if (深 === 0) return 文.slice(起, i + 1)
    }
  }
  return 文.slice(起)
}

function 扫描发射点(): 发射点[] {
  const 结果: 发射点[] = []
  for (const 全 of 列源码文件(源码根)) {
    const 文 = readFileSync(全, 'utf8')
    const 正则 = /\.emit\(/g
    let 命中: RegExpExecArray | null
    while ((命中 = 正则.exec(文)) !== null) {
      const 起 = 命中.index
      const 段 = 取平衡段(文, 起 + '.emit'.length)
      const 事件名 = (段.match(/^\s*\(\s*['"`]([^'"`]+)['"`]/) ?? [])[1] ?? '?'
      const 语句起 = Math.max(文.lastIndexOf('\n', 起), 0)
      const 语句止 = 文.indexOf('\n', 起 + 段.length)
      const 语句 = 文.slice(语句起, 语句止 < 0 ? 文.length : 语句止)
      let 载荷 = 段
      if (语句.includes('构造载荷')) {
        const 载荷起 = 语句.indexOf('构造载荷')
        载荷 = 语句.slice(载荷起)
      }
      结果.push({
        文件: relative(源码根, 全).split('\\').join('/'),
        行号: 文.slice(0, 起).split('\n').length,
        事件名,
        载荷,
        语句,
      })
    }
  }
  return 结果
}

const 全部发射点 = 扫描发射点()

const 已知遗留: Array<{ 文件: string; 事件名: string; 理由: string }> = []

function 是出口自身(点: 发射点): boolean {
  return 点.文件 === 'socket/事件出口.ts'
}

const 统一出口调用 = /(?:发出角色事件|发出角色事件即发)\(\s*\{/

function 经过统一出口(点: 发射点): boolean {
  return 是出口自身(点) || 统一出口调用.test(点.语句)
}

function 命中已知遗留(点: 发射点): boolean {
  return 已知遗留.some((项) => 项.文件 === 点.文件 && 项.事件名 === 点.事件名)
}

function 统计源码emit出现次数(): number {
  let 次数 = 0
  for (const 全 of 列源码文件(源码根)) {
    const 文 = readFileSync(全, 'utf8')
    次数 += (文.match(/\.emit\(/g) ?? []).length
  }
  return 次数
}

describe('扫描口径自证', () => {
  it('全仓 emit 调用点被真正扫到，扫描数等于源码实际出现次数', () => {
    expect(全部发射点.length).toBeGreaterThan(15)
    expect(全部发射点.length).toBe(统计源码emit出现次数())
    const 文件名 = new Set(全部发射点.map((点) => 点.文件))
    expect(文件名.has('services/AI回复调度器.ts')).toBe(true)
    expect(文件名.has('socket/事件出口.ts')).toBe(true)
    expect(文件名.has('socket/聊天.ts')).toBe(true)
  })

  it('已出口化的文件不再裸 emit 任何带角色 ID 的事件，只剩管理员监控事件', () => {
    const 已出口化 = [
      'services/胜利失败条件.ts',
      'services/AI引擎.ts',
      'services/主动多模态.ts',
      'services/消息.ts',
      'socket/夺舍.ts',
      'routes/消息.ts',
    ]
    const 残留 = 全部发射点.filter((点) => 已出口化.includes(点.文件))
    expect(残留.filter((点) => 角色键.test(点.载荷)).map((点) => `${点.文件}:${点.行号}`)).toEqual([])
    for (const 点 of 残留) expect(点.事件名.startsWith('管理员_'), `${点.文件}:${点.行号} ${点.事件名}`).toBe(true)
  })
})

describe('载荷带角色 ID 的事件必须经过统一出口', () => {
  it('除已知遗留外，没有任何一处绕过 事件出口 直接带角色 ID emit', () => {
    const 违规 = 全部发射点
      .filter((点) => 角色键.test(点.载荷))
      .filter((点) => !经过统一出口(点))
      .filter((点) => !命中已知遗留(点))
    expect(违规.map((点) => `${点.文件}:${点.行号} ${点.事件名}`)).toEqual([])
  })

  it('已知遗留之外没有新的绕行，清单每一条都指向真实存在的发射点', () => {
    const 实际遗留 = 全部发射点
      .filter((点) => 角色键.test(点.载荷))
      .filter((点) => !经过统一出口(点))
      .map((点) => `${点.文件}|${点.事件名}`)
      .sort()
    const 期望 = 已知遗留.map((项) => `${项.文件}|${项.事件名}`).sort()
    expect(实际遗留.filter((项) => !期望.includes(项))).toEqual([])
    for (const 项 of 已知遗留) {
      const 文 = readFileSync(join(源码根, 项.文件), 'utf8')
      expect(文).toContain(`.emit('${项.事件名}'`)
      expect(项.理由.length).toBeGreaterThan(0)
    }
  })

  it('角色事件高频名没有一个在出口之外直接 emit', () => {
    const 受管事件 = new Set([
      '角色回复',
      '游戏事件',
      'AI状态',
      '好感度增量',
      '已读不回',
      '用户消息',
      '消息撤回',
      '对方正在输入',
      '夺舍消息',
    ])
    const 直接发射 = 全部发射点
      .filter((点) => !是出口自身(点))
      .filter((点) => 受管事件.has(点.事件名))
      .filter((点) => !命中已知遗留(点))
    expect(直接发射.map((点) => `${点.文件}:${点.行号} ${点.事件名}`)).toEqual([])
  })
})

describe('已知同类错口径四处逐个补上用例', () => {
  const 读 = (相对: string): string => readFileSync(join(源码根, 相对), 'utf8')

  it('两处警告反应（神经病警告、删除警告）走统一出口', () => {
    const 文 = 读('services/胜利失败条件.ts')
    const 段 = 文.slice(文.indexOf('async function chuLiShenJingBing'), 文.indexOf('export async function chuLiBeiChaQu'))
    expect(段.match(/await 发出角色事件\(/g)?.length ?? 0).toBeGreaterThanOrEqual(1)
    const 警告段 = 文.slice(文.indexOf('async function zhaoShuBeiChaQuJingGao'), 文.indexOf('export async function chuLiBeiChaQu'))
    expect(警告段).toContain('await 发出角色事件(')
    expect(段).toContain("事件名: '角色回复'")
    expect(警告段).toContain("事件名: '角色回复'")
  })

  it('主动生图走统一出口', () => {
    const 文 = 读('services/主动多模态.ts')
    expect(文).toContain("import { 发出角色事件 } from '../socket/事件出口'")
    expect(文).toContain('await 发出角色事件(')
    expect(文).not.toContain("io.to(canShu.用户ID).emit('角色回复'")
  })

  it('引擎提示的角色回复走统一出口', () => {
    const 文 = 读('services/AI引擎.ts')
    expect(文).toContain("import { 发出角色事件即发 } from '../socket/事件出口'")
    const 段 = 文.slice(文.indexOf('function tuiSongXiTongTiShi'), 文.indexOf('const yuSuanNeiCunJiShu'))
    expect(段).toContain('发出角色事件即发(')
    expect(段).not.toContain('.emit(')
  })

  it('结局事件本身走统一出口且不再回退内部 UUID', () => {
    const 文 = 读('services/胜利失败条件.ts')
    expect(文).toContain("import { 发出角色事件 } from '../socket/事件出口'")
    expect(文).not.toContain('读取角色公开编号失败，游戏事件降级使用内部 ID')
    expect(文).not.toContain('return bianHao || jiao_se_id')
  })

  it('调试与运营广播里的角色相关事件也已出口化', () => {
    expect(读('socket/夺舍.ts')).toContain("import { 发出角色事件 } from './事件出口'")
    expect(读('services/消息.ts')).toContain("import { 发出角色事件, 发出角色事件即发 } from '../socket/事件出口'")
    expect(读('routes/消息.ts')).toContain("import { 发出角色事件, 发出角色事件即发 } from '../socket/事件出口'")
  })
})

describe('出口自身行为：查不到编号绝不回退内部 UUID', () => {
  it('公开编号可解析时按公开编号发事件', async () => {
    vi.resetModules()
    vi.doMock('../公开编号', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../公开编号')>()),
      huoQuJiaoSeBianHao: vi.fn(async () => 'JS3240C0103E80AE41'),
    }))
    const 日志 = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
    vi.doMock('../../utils/debug日志', () => ({ debugLogo: undefined, debug日志: 日志 }))
    const { 发出角色事件 } = await import('../../socket/事件出口')
    const 发射 = vi.fn()
    const 成功 = await 发出角色事件({
      io: { to: () => ({ emit: 发射 }) } as never,
      房间: 'u-1',
      事件名: '游戏事件',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      构造载荷: (编号) => ({ 角色ID: 编号 }),
    })
    expect(成功).toBe(true)
    expect(发射).toHaveBeenCalledWith('游戏事件', { 角色ID: 'JS3240C0103E80AE41' })
  })

  it('回源结果仍是内部 UUID 时不发事件并记 error', async () => {
    vi.resetModules()
    const 内部 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    vi.doMock('../公开编号', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../公开编号')>()),
      huoQuJiaoSeBianHao: vi.fn(async () => 内部),
    }))
    const 日志 = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
    vi.doMock('../../utils/debug日志', () => ({ debug日志: 日志 }))
    const { 发出角色事件 } = await import('../../socket/事件出口')
    const 发射 = vi.fn()
    const 成功 = await 发出角色事件({
      io: { to: () => ({ emit: 发射 }) } as never,
      房间: 'u-1',
      事件名: '游戏事件',
      角色ID: 内部,
      构造载荷: (编号) => ({ 角色ID: 编号 }),
    })
    expect(成功).toBe(false)
    expect(发射).not.toHaveBeenCalled()
    expect(日志.error).toHaveBeenCalled()
  })

  it('回源抛错时不发事件并记 error', async () => {
    vi.resetModules()
    vi.doMock('../公开编号', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../公开编号')>()),
      huoQuJiaoSeBianHao: vi.fn(async () => {
        throw new Error('库不可用')
      }),
    }))
    const 日志 = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
    vi.doMock('../../utils/debug日志', () => ({ debug日志: 日志 }))
    const { 发出角色事件 } = await import('../../socket/事件出口')
    const 发射 = vi.fn()
    const 成功 = await 发出角色事件({
      io: { to: () => ({ emit: 发射 }) } as never,
      房间: 'u-1',
      事件名: '角色回复',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      构造载荷: (编号) => ({ 角色ID: 编号 }),
    })
    expect(成功).toBe(false)
    expect(发射).not.toHaveBeenCalled()
    expect(日志.error).toHaveBeenCalled()
  })

  it('调用方已持有公开编号时直接用，不再回源查库', async () => {
    vi.resetModules()
    const 回源 = vi.fn(async () => 'JS0000000000000001')
    vi.doMock('../公开编号', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../公开编号')>()),
      huoQuJiaoSeBianHao: 回源,
    }))
    vi.doMock('../../utils/debug日志', () => ({
      debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
    }))
    const { 发出角色事件 } = await import('../../socket/事件出口')
    const 发射 = vi.fn()
    await 发出角色事件({
      io: { to: () => ({ emit: 发射 }) } as never,
      房间: 'u-1',
      事件名: 'AI状态',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      已知公开编号: 'JS3240C0103E80AE41',
      构造载荷: (编号) => ({ jiao_se_id: 编号 }),
    })
    expect(回源).not.toHaveBeenCalled()
    expect(发射).toHaveBeenCalledWith('AI状态', { jiao_se_id: 'JS3240C0103E80AE41' })
  })

  it('已知编号不是公开编号格式时不采信，按内部 ID 回源', async () => {
    vi.resetModules()
    const 回源 = vi.fn(async () => 'JS3240C0103E80AE42')
    vi.doMock('../公开编号', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../公开编号')>()),
      huoQuJiaoSeBianHao: 回源,
    }))
    vi.doMock('../../utils/debug日志', () => ({
      debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
    }))
    const { 发出角色事件 } = await import('../../socket/事件出口')
    const 发射 = vi.fn()
    const 成功 = await 发出角色事件({
      io: { to: () => ({ emit: 发射 }) } as never,
      房间: 'u-1',
      事件名: 'AI状态',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      已知公开编号: '角色-1',
      构造载荷: (编号) => ({ jiao_se_id: 编号 }),
    })
    expect(成功).toBe(true)
    expect(回源).toHaveBeenCalledTimes(1)
    expect(发射).toHaveBeenCalledWith('AI状态', { jiao_se_id: 'JS3240C0103E80AE42' })
  })

  it('回源拿到的不是公开编号格式时不发事件并记 error', async () => {
    vi.resetModules()
    const 日志 = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
    vi.doMock('../公开编号', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../公开编号')>()),
      huoQuJiaoSeBianHao: vi.fn(async () => 'dui-wai-1'),
    }))
    vi.doMock('../../utils/debug日志', () => ({ debugLog: undefined, debug日志: 日志 }))
    const { 发出角色事件 } = await import('../../socket/事件出口')
    const 发射 = vi.fn()
    const 成功 = await 发出角色事件({
      io: { to: () => ({ emit: 发射 }) } as never,
      房间: 'u-1',
      事件名: '角色回复',
      角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      构造载荷: (编号) => ({ 角色ID: 编号 }),
    })
    expect(成功).toBe(false)
    expect(发射).not.toHaveBeenCalled()
    expect(日志.error).toHaveBeenCalled()
  })

  it('已知编号只是内部 UUID 时不采信，按内部 ID 回源', async () => {
    vi.resetModules()
    const 内部 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    const 回源 = vi.fn(async () => 'JS3240C0103E80AE43')
    vi.doMock('../公开编号', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../公开编号')>()),
      huoQuJiaoSeBianHao: 回源,
    }))
    vi.doMock('../../utils/debug日志', () => ({
      debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
    }))
    const { 发出角色事件 } = await import('../../socket/事件出口')
    const 发射 = vi.fn()
    await 发出角色事件({
      io: { to: () => ({ emit: 发射 }) } as never,
      房间: 'u-1',
      事件名: '游戏事件',
      角色ID: 内部,
      已知公开编号: 内部,
      构造载荷: (编号) => ({ 角色ID: 编号 }),
    })
    expect(发射).toHaveBeenCalledWith('游戏事件', { 角色ID: 'JS3240C0103E80AE43' })
  })
})
