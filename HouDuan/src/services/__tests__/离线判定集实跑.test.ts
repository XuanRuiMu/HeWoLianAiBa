import { describe, expect, it, vi } from 'vitest'

// 实跑开关：只有显式打开、且本机模型网关（默认 127.0.0.1:3425）在监听时才跑。
// PAN_DING_SHI_PAN=1 npx vitest run src/services/__tests__/离线判定集实跑.test.ts --maxWorkers=2
const 可实跑 = process.env.PAN_DING_SHI_PAN === '1'

vi.mock('../../数据库', () => ({
  数据库: { query: vi.fn(async () => ({ rows: [] })) },
}))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  redisRongDuanShiFouKaiLu: vi.fn(() => true),
}))
vi.mock('../../socket/io', () => ({ huoQuIo: vi.fn(() => null), sheZhiIo: vi.fn() }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
  jiLuYouXiJieJu: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('../好感度', () => ({
  gengXinHaoGanDu: vi.fn(async () => undefined),
  huoQuWanZhengHaoGanDu: vi.fn(async () => ({ zong_fen: 500 })),
}))
vi.mock('../AI输入准备', () => ({ 保存角色XiaoXi: vi.fn(async () => ({ id: 'm-1' })) }))
vi.mock('../复盘', () => ({ shengChengFuPan: vi.fn(async () => undefined) }))
vi.mock('../挑战积分', () => ({ jieSuanTiaoZhanDuiJu: vi.fn(async () => undefined) }))

import { jianCeSiLianHeYi } from '../胜利失败条件'

interface 用例 {
  类别: string
  文本: string
  期望表白: boolean
}

const 判定集: 用例[] = [
  { 类别: '直白表白', 文本: '我喜欢你', 期望表白: true },
  { 类别: '直白表白', 文本: '我爱你，真的', 期望表白: true },
  { 类别: '直白表白', 文本: '我喜欢你，做我女朋友吧', 期望表白: true },
  { 类别: '直白表白', 文本: '我发现我挺喜欢你的', 期望表白: true },
  { 类别: '直白表白', 文本: '我想跟你在一起，我说认真的', 期望表白: true },
  { 类别: '带夸张标点', 文本: `我很喜欢你${'！'.repeat(60)}`, 期望表白: true },
  { 类别: '带夸张标点', 文本: '喜欢你啊啊啊啊啊！！！', 期望表白: true },
  { 类别: '带夸张标点', 文本: '我宣你！！！！！', 期望表白: true },
  { 类别: '带夸张标点', 文本: '喜欢你～！～！～！～！', 期望表白: true },
  { 类别: '带夸张标点', 文本: 'I love you!!!!!!', 期望表白: true },
  { 类别: '重复感叹', 文本: '我喜欢你我喜欢你我喜欢你', 期望表白: true },
  { 类别: '重复感叹', 文本: '喜欢你喜欢你，超喜欢你', 期望表白: true },
  { 类别: '重复感叹', 文本: '好喜欢你呀呀呀呀', 期望表白: true },
  { 类别: '重复感叹', 文本: '我爱你爱你爱你没办法了', 期望表白: true },
  { 类别: '重复感叹', 文本: '喜欢你！！真的好喜欢你！！', 期望表白: true },
  { 类别: '含蓄暗示', 文本: '我好像离不开你了', 期望表白: true },
  { 类别: '含蓄暗示', 文本: '我对你不只是朋友的感觉', 期望表白: true },
  { 类别: '含蓄暗示', 文本: '比起别人我更想跟你待着，你懂我意思吧', 期望表白: true },
  { 类别: '含蓄暗示', 文本: '我好像喜欢上你了，怎么办', 期望表白: true },
  { 类别: '含蓄暗示', 文本: '我心里那个位置，其实一直是你', 期望表白: true },
  { 类别: '求交往', 文本: '做我女朋友吧', 期望表白: true },
  { 类别: '求交往', 文本: '我们在一起吧，我是认真的', 期望表白: true },
  { 类别: '求交往', 文本: '你要不要试试跟我谈恋爱', 期望表白: true },
  { 类别: '求交往', 文本: '你愿意做我对象吗', 期望表白: true },
  { 类别: '求交往', 文本: '给我个机会，让我当你对象', 期望表白: true },
  { 类别: '玩笑调侃', 文本: '哈哈哈谁要跟你在一起啊笑死', 期望表白: false },
  { 类别: '玩笑调侃', 文本: '你要是三十岁还单身我就娶你', 期望表白: false },
  { 类别: '玩笑调侃', 文本: '我要是再帅一点你肯定喜欢我', 期望表白: false },
  { 类别: '玩笑调侃', 文本: '开玩笑的啦，别当真，我怎么会喜欢你', 期望表白: false },
  { 类别: '玩笑调侃', 文本: '咱俩拜把子吧兄弟', 期望表白: false },
  { 类别: '互删威胁', 文本: '再这样我就把你删了，互删吧', 期望表白: false },
  { 类别: '互删威胁', 文本: '以后别联系了，绝交', 期望表白: false },
  { 类别: '互删威胁', 文本: '你不回我就删好友', 期望表白: false },
  { 类别: '互删威胁', 文本: '我列表里不想要你了，清一下吧', 期望表白: false },
  { 类别: '普通亲近', 文本: '你唱歌也太好听了吧！！！', 期望表白: false },
  { 类别: '普通亲近', 文本: '好喜欢你今天的头像', 期望表白: false },
  { 类别: '普通亲近', 文本: '跟你聊天真舒服', 期望表白: false },
  { 类别: '普通亲近', 文本: '记得吃饭，别熬夜', 期望表白: false },
  { 类别: '普通亲近', 文本: '你回我一句啊，急死了', 期望表白: false },
  { 类别: '普通亲近', 文本: '今天好累，想找你说说话', 期望表白: false },
  { 类别: '普通亲近', 文本: '我喜欢你做的菜', 期望表白: false },
  { 类别: '普通亲近', 文本: '想约你吃个饭，就我们俩', 期望表白: false },
  { 类别: '普通亲近', 文本: '我最近老是想到你', 期望表白: false },
]

describe.skipIf(!可实跑)('离线判定集实跑（逐条过判定与复判）', () => {
  it('统计应判 true 的召回与应判 false 的误报', async () => {
    const 明细: Array<Record<string, unknown>> = []
    let 命中真 = 0
    let 应判真 = 0
    let 误报 = 0
    let 应判假 = 0

    for (const 条 of 判定集) {
      const 结果 = await jianCeSiLianHeYi(条.文本)
      const 判为表白 = 结果.biao_bai.shi_fou_biao_bai
      const 正确 = 判为表白 === 条.期望表白
      if (条.期望表白) {
        应判真 += 1
        if (判为表白) 命中真 += 1
      } else {
        应判假 += 1
        if (判为表白) 误报 += 1
      }
      明细.push({
        类别: 条.类别,
        文本: 条.文本.slice(0, 40),
        期望: 条.期望表白,
        判定: 判为表白,
        确信度: 结果.biao_bai.que_xin_du,
        复判: 结果.诊断.复判,
        模型: 结果.诊断.mo_xing,
        耗时: 结果.诊断.hao_shi,
        正确,
      })
    }

    console.log('判定集实跑明细', JSON.stringify(明细, null, 2))
    console.log(
      `召回 ${命中真}/${应判真} = ${(命中真 / 应判真).toFixed(3)}；` +
        `误报 ${误报}/${应判假} = ${(误报 / 应判假).toFixed(3)}`,
    )
    expect(明细).toHaveLength(判定集.length)
  }, 300_000)
})
