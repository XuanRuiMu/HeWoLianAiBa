import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ShenHeFuWuBuKeYongJian } from '../../config/媒体配置'

const 环境 = vi.hoisted(() => ({
  创建用户消息: vi.fn(),
  撤回用户消息: vi.fn(),
  撤回角色消息: vi.fn(),
  审核: vi.fn(),
  本地审核: vi.fn(),
  危机: vi.fn(),
  记录违规: vi.fn(),
  账号违规: vi.fn(),
  作废回合: vi.fn(),
  取出角色消息ID: vi.fn(),
  触发调度: vi.fn(),
  事件: vi.fn(),
  数据库查询: vi.fn(),
}))

vi.mock('../../数据库', () => ({
  数据库: { query: (...canShu: unknown[]) => 环境.数据库查询(...(canShu as [])) },
}))

vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    decr: vi.fn(async () => 0),
    call: vi.fn(async () => [1, 60000]),
    status: 'ready',
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  daiRongDuanZhiXing: vi.fn(async (_jian: string, zhiXing: () => Promise<unknown>) => zhiXing()),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: vi.fn(() => ({ to: vi.fn(() => ({ emit: vi.fn() })) })),
  sheZhiIo: vi.fn(),
}))

vi.mock('../../socket/事件出口', () => ({
  发出角色事件: vi.fn(async () => true),
  发出角色事件即发: (...canShu: unknown[]) => 环境.事件(...(canShu as [])),
}))

vi.mock('../../socket/聊天', () => ({
  cheHuiHuoZuoFeiJiaoSeTiaoDuQi: (...canShu: unknown[]) => 环境.作废回合(...(canShu as [])),
  luoKuChuFaJiaoSeTiaoDuQi: (...canShu: unknown[]) => 环境.触发调度(...(canShu as [])),
}))

vi.mock('../../services/AI回复调度器', () => ({
  作废活跃回合: (...canShu: unknown[]) => 环境.作废回合(...(canShu as [])),
  取出回合角色消息ID: (...canShu: unknown[]) => 环境.取出角色消息ID(...(canShu as [])),
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuYouXiJieJu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
  jiLuAIJiLu: vi.fn(),
}))

vi.mock('../../middleware/限流', () => ({
  liaoTianXianLiu: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
  aiQingQiuXianLiu: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
}))

vi.mock('../../middleware/输入验证', () => ({
  聊天内容验证中间件: (_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void) => xiaYiBu(),
}))

vi.mock('../../services/安全审核', () => ({
  shenHeNeiRongAnQuan: (...canShu: unknown[]) => 环境.审核(...(canShu as [])),
  jianChaBenDiCiKuAnQuan: (...canShu: unknown[]) => 环境.本地审核(...(canShu as [])),
  jianCeWeiJiXinHao: (...canShu: unknown[]) => 环境.危机(...(canShu as [])),
}))

vi.mock('../../services/账号封禁', () => ({
  chaXunZhangHaoFengJin: vi.fn(async () => ({ beiFengJin: false, jiBie: 'zheng_chang', weiGuiCiShu: 0 })),
  jiLuZhangHaoWeiGui: (...canShu: unknown[]) => 环境.账号违规(...(canShu as [])),
}))

vi.mock('../../services/IP封禁', () => ({
  获取IP: vi.fn(() => '127.0.0.1'),
  记录违规: (...canShu: unknown[]) => 环境.记录违规(...(canShu as [])),
}))

vi.mock('../../services/公开编号', () => ({
  guiYiHuaJiaoSeBiaoShi: vi.fn(async (zhi: string) => zhi),
  huoQuJiaoSeBianHao: vi.fn(async () => 'JS3240C0103E80AE41'),
  huoQuYongHuBianHao: vi.fn(async () => 'GH0000000000000001'),
  jiaoSeBianHaoBiao: vi.fn(async () => new Map()),
}))

vi.mock('../../services/消息出参收口', () => ({
  转对外消息: (xiaoXi: unknown) => xiaoXi,
  shouKouXiaoXiYunYingZiDuan: vi.fn(async (xiaoXi: unknown) => xiaoXi),
  shouKouXiaoXiLieBiaoYunYingZiDuan: vi.fn(async (lieBiao: unknown[]) => lieBiao),
}))

vi.mock('../../services/消息', async (importOriginal) => {
  const yuan = await importOriginal<typeof import('../../services/消息')>()
  return {
    ...yuan,
    创建用户消息: (...canShu: unknown[]) => 环境.创建用户消息(...(canShu as [])),
    撤回用户消息: (...canShu: unknown[]) => 环境.撤回用户消息(...(canShu as [])),
    撤回角色消息: (...canShu: unknown[]) => 环境.撤回角色消息(...(canShu as [])),
    取角色所有者: vi.fn(async () => ({ yong_hu_id: '11111111-1111-4111-8111-111111111111' })),
  }
})

vi.mock('../../services/语音转写', () => ({
  buQiYuYinZhuanXie: vi.fn(async (xiaoXi: unknown) => xiaoXi),
  mianFeiZhuanXieYuYin: vi.fn(async () => ''),
}))

vi.mock('../../services/语音理解', () => ({
  buQiYinPinShiJianMiaoShu: vi.fn(async (xiaoXi: unknown) => xiaoXi),
  gouJianYuYinKeDuWenBen: vi.fn(() => ''),
}))

import luYou from '../../routes/消息'

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const 消息ID = 'm-user-1'

function 造应用() {
  const 应用 = express()
  应用.use(express.json())
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    qingQiu.url = decodeURIComponent(qingQiu.url)
    ;(qingQiu as unknown as { yong_hu: { 用户ID: string } }).yong_hu = { 用户ID }
    xiaYiBu()
  })
  应用.use('/api/聊天', luYou)
  return 应用
}

function 造挂起<T>() {
  let 放行: (值: T) => void = () => undefined
  const promise = new Promise<T>((jieJue) => {
    放行 = jieJue
  })
  return { promise, 放行 }
}

async function 等待(毫秒 = 20): Promise<void> {
  await new Promise((jie) => setTimeout(jie, 毫秒))
}

function 发消息(neiRong = '这是一条测试消息') {
  return request(造应用())
    .post(`/api/聊天/会话/${角色ID}/消息`)
    .send({ neiRong, leiXing: 'wenben' })
}

beforeEach(() => {
  vi.clearAllMocks()
  环境.危机.mockReturnValue(null)
  环境.本地审核.mockResolvedValue(null)
  环境.审核.mockResolvedValue({ wei_gui: false })
  环境.创建用户消息.mockResolvedValue({
    cheng_gong: true,
    xiao_xi: {
      id: 消息ID,
      hui_hua_id: 角色ID,
      fa_song_zhe_id: 用户ID,
      fa_song_zhe_lei_xing: 'yonghu',
      ai_biao_shi: false,
      nei_rong: '这是一条测试消息',
      lei_xing: 'wenben',
      shi_jian_chuo: Date.now(),
      yi_du: false,
    },
  })
  环境.撤回用户消息.mockResolvedValue({ cheng_gong: true })
  环境.撤回角色消息.mockResolvedValue({ cheng_gong: true })
  环境.账号违规.mockResolvedValue({ 已封禁: false })
  环境.记录违规.mockResolvedValue({ 次数: 1, 已封禁: false })
  环境.作废回合.mockResolvedValue(true)
  环境.取出角色消息ID.mockReturnValue({ 已登记: false, 角色消息ID列表: [] })
  环境.触发调度.mockResolvedValue(undefined)
  环境.数据库查询.mockImplementation(async (sql: unknown) => {
    const wen = String(sql)
    if (wen.includes('AS "违规时间"')) {
      return { rows: [{ 违规时间: '2026-12-22T12:00:00.000Z', 上界时间: null }], rowCount: 1 }
    }
    if (wen.includes('FROM "消息"') && wen.includes("'jiaose'")) {
      return { rows: [{ ID: 'r-1' }, { ID: 'r-2' }], rowCount: 2 }
    }
    return { rows: [], rowCount: 0 }
  })
})

describe('Q52 安全审核与回复生成并行', () => {
  it('先落库并触发回复，审核未回时响应已返回；审核命中后作废回合、撤回用户与角色消息、记录违规并提示', async () => {
    const 审核挂起 = 造挂起<{ wei_gui: boolean; lei_xing?: string; li_you?: string; yan_zhong_cheng_du?: string }>()
    环境.审核.mockReturnValue(审核挂起.promise)

    const 响应 = await 发消息('这条消息先落库再审核')
    expect(响应.status).toBe(200)
    await 等待()
    expect(环境.创建用户消息).toHaveBeenCalledTimes(1)
    expect(环境.触发调度).toHaveBeenCalledTimes(1)
    expect(环境.审核).toHaveBeenCalledWith('这条消息先落库再审核')
    expect(环境.作废回合).not.toHaveBeenCalled()
    expect(环境.撤回用户消息).not.toHaveBeenCalled()

    审核挂起.放行({ wei_gui: true, lei_xing: '人身攻击', li_you: '命中', yan_zhong_cheng_du: 'zhong_deng' })
    await 等待(40)

    expect(环境.作废回合).toHaveBeenCalledWith(用户ID, 角色ID, 消息ID, { 包含合并成员: true, 清理待批量: true })
    expect(环境.撤回用户消息).toHaveBeenCalledWith({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, xiao_xi_id: 消息ID })
    expect(环境.撤回角色消息).toHaveBeenCalledTimes(2)
    expect(环境.撤回角色消息).toHaveBeenCalledWith({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, xiao_xi_id: 'r-1' })
    expect(环境.撤回角色消息).toHaveBeenCalledWith({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, xiao_xi_id: 'r-2' })
    expect(环境.账号违规).toHaveBeenCalledTimes(1)
    expect(环境.记录违规).toHaveBeenCalledTimes(1)

    const 事件调用 = 环境.事件.mock.calls[0]?.[0] as {
      事件名?: string
      构造载荷?: (gongKaiBianHao: string) => { 消息列表?: Array<{ nei_rong?: string; lei_xing?: string; fa_song_zhe_lei_xing?: string }> }
    }
    expect(事件调用?.事件名).toBe('角色回复')
    const 载荷 = 事件调用?.构造载荷?.('JS3240C0103E80AE41')
    expect(载荷?.消息列表?.[0]?.lei_xing).toBe('xitong_ti_shi')
    expect(载荷?.消息列表?.[0]?.fa_song_zhe_lei_xing).toBe('xitong')
    expect(载荷?.消息列表?.[0]?.nei_rong).toBe('消息包含违规内容，已被拦截')
  })

  it('审核未命中时不撤回不提示', async () => {
    环境.审核.mockResolvedValue({ wei_gui: false })
    const 响应 = await 发消息('正常聊天')
    expect(响应.status).toBe(200)
    await 等待(30)
    expect(环境.触发调度).toHaveBeenCalledTimes(1)
    expect(环境.作废回合).not.toHaveBeenCalled()
    expect(环境.撤回用户消息).not.toHaveBeenCalled()
    expect(环境.撤回角色消息).not.toHaveBeenCalled()
    expect(环境.账号违规).not.toHaveBeenCalled()
    expect(环境.记录违规).not.toHaveBeenCalled()
    expect(环境.事件).not.toHaveBeenCalled()
  })

  it('本地词库命中仍同步拦截返回 403，不落库不触发回复不调用模型审核', async () => {
    环境.本地审核.mockResolvedValue({ wei_gui: true, lei_xing: '本地词库拦截', li_you: '命中违禁词' })
    const 响应 = await 发消息('本地词库会命中的消息')
    expect(响应.status).toBe(403)
    expect(环境.创建用户消息).not.toHaveBeenCalled()
    expect(环境.触发调度).not.toHaveBeenCalled()
    expect(环境.审核).not.toHaveBeenCalled()
    expect(环境.账号违规).toHaveBeenCalledTimes(1)
    expect(环境.记录违规).toHaveBeenCalledTimes(1)
  })

  it('安全审核服务不可用时沿用既有放行语义，不撤回不提示', async () => {
    环境.审核.mockResolvedValue({
      wei_gui: true,
      lei_xing: ShenHeFuWuBuKeYongJian,
      li_you: '安全审核暂时不可用，请重试当前操作',
    })
    const 响应 = await 发消息('审核服务挂掉时的消息')
    expect(响应.status).toBe(200)
    await 等待(30)
    expect(环境.创建用户消息).toHaveBeenCalledTimes(1)
    expect(环境.触发调度).toHaveBeenCalledTimes(1)
    expect(环境.作废回合).not.toHaveBeenCalled()
    expect(环境.撤回用户消息).not.toHaveBeenCalled()
    expect(环境.账号违规).not.toHaveBeenCalled()
    expect(环境.事件).not.toHaveBeenCalled()
  })

  it('撤回有下界与上界：只撤违规消息之后、下一正常轮之前的角色消息，不误撤更早与后续轮', async () => {
    const 审核挂起 = 造挂起<{ wei_gui: boolean; lei_xing?: string; li_you?: string }>()
    环境.取出角色消息ID.mockReturnValue({ 已登记: false, 角色消息ID列表: [] })
    环境.审核.mockReturnValue(审核挂起.promise)
    环境.数据库查询.mockImplementation(async (sql: unknown, canShu: unknown[]) => {
      const wen = String(sql)
      if (wen.includes('AS "违规时间"')) {
        return {
          rows: [{ 违规时间: '2026-12-22T12:00:00.000Z', 上界时间: '2026-12-22T12:05:00.000Z' }],
          rowCount: 1,
        }
      }
      if (wen.includes('FROM "消息"') && wen.includes("'jiaose'")) {
        const 下界 = String(canShu[2])
        const 上界 = canShu[3] === null || canShu[3] === undefined ? null : String(canShu[3])
        const 角色消息 = [
          { ID: 'r-old', 创建时间: '2026-12-22T11:59:00.000Z' },
          { ID: 'r-1', 创建时间: '2026-12-22T12:01:00.000Z' },
          { ID: 'r-next', 创建时间: '2026-12-22T12:06:00.000Z' },
        ]
        const rows = 角色消息
          .filter((hang) => hang.创建时间 >= 下界 && (上界 === null || hang.创建时间 < 上界))
          .map((hang) => ({ ID: hang.ID }))
        return { rows, rowCount: rows.length }
      }
      return { rows: [], rowCount: 0 }
    })
    await 发消息('触发并行审核的消息')
    await 等待()
    审核挂起.放行({ wei_gui: true, lei_xing: '人身攻击', li_you: '命中' })
    await 等待(40)
    const 撤回查询 = 环境.数据库查询.mock.calls.find(([sql]) =>
      String(sql).includes('SELECT "ID" FROM "消息"') && String(sql).includes("'jiaose'"),
    )
    expect(撤回查询).toBeTruthy()
    expect(String(撤回查询?.[0])).toContain('$4::timestamptz IS NULL OR "创建时间" < $4::timestamptz')
    expect(撤回查询?.[1]).toEqual([
      用户ID,
      角色ID,
      '2026-12-22T12:00:00.000Z',
      '2026-12-22T12:05:00.000Z',
    ])
    expect(环境.撤回角色消息).toHaveBeenCalledTimes(1)
    expect(环境.撤回角色消息).toHaveBeenCalledWith({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, xiao_xi_id: 'r-1' })
  })

  it('连发合并轮没有下一轮上界时，撤回合并轮产生的角色回复', async () => {
    const 审核挂起 = 造挂起<{ wei_gui: boolean; lei_xing?: string; li_you?: string }>()
    环境.取出角色消息ID.mockReturnValue({ 已登记: false, 角色消息ID列表: [] })
    环境.审核.mockReturnValue(审核挂起.promise)
    环境.数据库查询.mockImplementation(async (sql: unknown) => {
      const wen = String(sql)
      if (wen.includes('AS "违规时间"')) {
        return { rows: [{ 违规时间: '2026-12-22T12:00:00.000Z', 上界时间: null }], rowCount: 1 }
      }
      if (wen.includes('FROM "消息"') && wen.includes("'jiaose'")) {
        return { rows: [{ ID: 'r-merged-1' }, { ID: 'r-merged-2' }], rowCount: 2 }
      }
      return { rows: [], rowCount: 0 }
    })
    await 发消息('触发连发合并的消息')
    await 等待()
    审核挂起.放行({ wei_gui: true, lei_xing: '人身攻击', li_you: '命中' })
    await 等待(40)
    const 撤回查询 = 环境.数据库查询.mock.calls.find(([sql]) =>
      String(sql).includes('SELECT "ID" FROM "消息"') && String(sql).includes("'jiaose'"),
    )
    expect(撤回查询?.[1]?.[3]).toBeNull()
    expect(环境.撤回角色消息).toHaveBeenCalledTimes(2)
  })

  it('调度器已登记本轮角色消息时按登记 ID 精确撤回，不走上界 SQL', async () => {
    const 审核挂起 = 造挂起<{ wei_gui: boolean; lei_xing?: string; li_you?: string }>()
    环境.取出角色消息ID.mockReturnValue({ 已登记: true, 角色消息ID列表: ['r-reg-1', 'r-reg-2'] })
    环境.审核.mockReturnValue(审核挂起.promise)

    const 响应 = await 发消息('触发登记撤回的消息')
    expect(响应.status).toBe(200)
    await 等待()
    审核挂起.放行({ wei_gui: true, lei_xing: '人身攻击', li_you: '命中' })
    await 等待(40)

    expect(环境.取出角色消息ID).toHaveBeenCalledWith(用户ID, 角色ID, 消息ID)
    expect(环境.撤回角色消息).toHaveBeenCalledTimes(2)
    expect(环境.撤回角色消息).toHaveBeenCalledWith({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, xiao_xi_id: 'r-reg-1' })
    expect(环境.撤回角色消息).toHaveBeenCalledWith({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, xiao_xi_id: 'r-reg-2' })
    const 消息查询 = 环境.数据库查询.mock.calls.filter(([sql]) =>
      String(sql).includes('AS "违规时间"') || String(sql).includes('FROM "消息"'),
    )
    expect(消息查询).toEqual([])
  })

  it('已登记但本轮尚未产出角色消息时不撤回任何消息，也不走上界 SQL', async () => {
    const 审核挂起 = 造挂起<{ wei_gui: boolean; lei_xing?: string; li_you?: string }>()
    环境.取出角色消息ID.mockReturnValue({ 已登记: true, 角色消息ID列表: [] })
    环境.审核.mockReturnValue(审核挂起.promise)

    const 响应 = await 发消息('触发无角色消息撤回的消息')
    expect(响应.status).toBe(200)
    await 等待()
    审核挂起.放行({ wei_gui: true, lei_xing: '人身攻击', li_you: '命中' })
    await 等待(40)

    expect(环境.撤回角色消息).not.toHaveBeenCalled()
    const 消息查询 = 环境.数据库查询.mock.calls.filter(([sql]) =>
      String(sql).includes('AS "违规时间"') || String(sql).includes('FROM "消息"'),
    )
    expect(消息查询).toEqual([])
  })

  it('审核先于回复返回时先等待作废完成，再撤回用户消息并查询角色消息', async () => {
    const 审核挂起 = 造挂起<{ wei_gui: boolean; lei_xing?: string; li_you?: string }>()
    const 作废挂起 = 造挂起<boolean>()
    const 顺序: string[] = []
    环境.取出角色消息ID.mockReturnValue({ 已登记: false, 角色消息ID列表: [] })
    环境.审核.mockReturnValue(审核挂起.promise)
    环境.作废回合.mockImplementation(() => {
      顺序.push('作废开始')
      return 作废挂起.promise.then((值) => {
        顺序.push('作废完成')
        return 值
      })
    })
    环境.撤回用户消息.mockImplementation(async () => {
      顺序.push('撤回用户')
      return { cheng_gong: true }
    })
    环境.数据库查询.mockImplementation(async (sql: unknown) => {
      if (String(sql).includes('AS "违规时间"')) {
        顺序.push('查询撤回边界')
        return { rows: [{ 违规时间: '2026-12-22T12:00:00.000Z', 上界时间: null }], rowCount: 1 }
      }
      if (String(sql).includes('FROM "消息"') && String(sql).includes("'jiaose'")) {
        顺序.push('查询角色消息')
        return { rows: [{ ID: 'r-1' }], rowCount: 1 }
      }
      return { rows: [], rowCount: 0 }
    })
    const 响应 = await 发消息('这条消息审核先返回违规')
    expect(响应.status).toBe(200)
    await 等待()
    审核挂起.放行({ wei_gui: true, lei_xing: '人身攻击', li_you: '命中' })
    await 等待(30)
    expect(环境.作废回合).toHaveBeenCalledWith(用户ID, 角色ID, 消息ID, { 包含合并成员: true, 清理待批量: true })
    expect(顺序).toEqual(['作废开始'])
    expect(环境.撤回用户消息).not.toHaveBeenCalled()
    作废挂起.放行(true)
    await 等待(40)
    expect(顺序.slice(0, 3)).toEqual(['作废开始', '作废完成', '撤回用户'])
    expect(顺序).toContain('查询角色消息')
    expect(顺序.indexOf('撤回用户')).toBeLessThan(顺序.indexOf('查询撤回边界'))
    expect(环境.撤回角色消息).toHaveBeenCalledTimes(1)
  })
})
