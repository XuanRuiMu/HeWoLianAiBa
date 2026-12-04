import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { 调用参数, 调用结果 } from '../../utils/通用模型调用'
import { sheZhiMockTiaoYong } from '../../utils/通用模型调用'
import type { AIJiaoSeXinXi, DuiHuaLiShiXiang, HaoGanDuXinXi } from '../../types'
import {
  caiYangHuoDongShiKe,
  congRiChengSuanXingZaiShiJian,
} from '../主动关怀时段'
import { panDuanGuanHuaiDuanDian } from '../主动关怀生成'
import {
  jianChaGuanHuaiHouGuo,
  JiangJiLengQueHaoMiao,
  zhiXingDaoDianGuanHuaiFaSong,
  zhiXingGuanHuaiFaSong,
} from '../主动关怀调度器'

const chaXunMock = vi.hoisted(() => vi.fn())
const redisGet = vi.hoisted(() => vi.fn())
const redisSet = vi.hoisted(() => vi.fn())
const redisDel = vi.hoisted(() => vi.fn())
const redisLrange = vi.hoisted(() => vi.fn())
const redisLpush = vi.hoisted(() => vi.fn())
const redisLtrim = vi.hoisted(() => vi.fn())
const redisExpire = vi.hoisted(() => vi.fn())
const jiaoSeMock = vi.hoisted(() => vi.fn())
const liShiMock = vi.hoisted(() => vi.fn())
const haoGanDuMock = vi.hoisted(() => vi.fn())
const baoCunXiaoXiMock = vi.hoisted(() => vi.fn())
const huoQuIoMock = vi.hoisted(() => vi.fn())
const duoSheMock = vi.hoisted(() => vi.fn(async (..._canShu: unknown[]) => false))

vi.mock('../../数据库', () => ({
  数据库: { query: (...c: unknown[]) => chaXunMock(...c) },
}))

vi.mock('../../redis', () => ({
  redis: {
    get: (...c: unknown[]) => redisGet(...c),
    set: (...c: unknown[]) => redisSet(...c),
    del: (...c: unknown[]) => redisDel(...c),
    lrange: (...c: unknown[]) => redisLrange(...c),
    lpush: (...c: unknown[]) => redisLpush(...c),
    ltrim: (...c: unknown[]) => redisLtrim(...c),
    expire: (...c: unknown[]) => redisExpire(...c),
  },
  biaoJiRedisYiTanCeShiBai: vi.fn(),
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  tanCeRedisJiuXu: vi.fn(async () => true),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  daiRongDuanZhiXing: vi.fn(async (_mingCheng: string, dongZuo: () => Promise<unknown>) => dongZuo()),
  gouJianRedisLianJiePeiZhi: vi.fn(() => ({ host: '127.0.0.1', port: 6379 })),
}))

vi.mock('../AI输入准备', () => ({
  huoQuJiaoSeIELeiXing: vi.fn(async () => 'I'),
  huoQuJiaoSeHuiFuYanChiHaoMiao: vi.fn(async () => 10000),
  huoQuAIJiaoSeXinXi: (...c: unknown[]) => jiaoSeMock(...c),
  anZiFuYuSuanJieQu: vi.fn((liShi: unknown) => liShi),
  huoQuZuiJinDuiHuaLiShi: (...c: unknown[]) => liShiMock(...c),
  保存角色XiaoXi: (...c: unknown[]) => baoCunXiaoXiMock(...c),
}))

vi.mock('../好感度', () => ({
  huoQuWanZhengHaoGanDu: (...c: unknown[]) => haoGanDuMock(...c),
  gengXinHaoGanDu: vi.fn(async () => ({ cheng_gong: true })),
}))

vi.mock('../公开编号', () => ({
  huoQuJiaoSeBianHao: vi.fn(async () => 'JS0000000000000001'),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: (...c: unknown[]) => huoQuIoMock(...c),
}))

vi.mock('../夺舍', () => ({
  jiaoSeShiFouBeiDuoShe: (...c: unknown[]) => duoSheMock(...c),
}))

function zaoJiaoSe(): AIJiaoSeXinXi {
  return {
    id: 'j-1',
    ming_zi: '小暖',
    wei_xin_ming: '小暖',
    xing_bie: 'nv' as unknown as AIJiaoSeXinXi['xing_bie'],
    mbti_lei_xing: 'ENFP',
    ie_lei_xing: 'E',
    re_shen_lei_xing: '快热',
    nian_ling: 21,
    shen_fen: '',
    wai_mao: '',
    xing_ge: '活泼，嘴硬心软',
    bei_jing_gu_shi: '',
    xi_hao: [],
    yan_yu_feng_ge: '活泼',
    xing_wei_te_dian: '',
    tou_xiang: '',
    xi_huan_de_lei_xing: '',
    jia_ting_bei_jing: '',
    qing_gan_jing_li: '',
    shi_fou_zha_xing: false,
    shi_jie_xin_xi: {},
    ba_da_mo_kuai: {
      ji_ben_xin_xi: '',
      wai_mao: '',
      xing_ge: '',
      bei_jing: '',
      yan_yu: '',
      xing_wei: '',
      guan_xi: '',
      xi_tong_ti_shi: '',
    },
  }
}

function zaoHaoGanDu(): HaoGanDuXinXi {
  return {
    xin_ren_du: 500,
    qin_mi_du: 500,
    qu_wei_du: 500,
    guan_huai_du: 500,
    zong_fen: 2000,
    guan_xi_jie_duan: 'reLian',
  }
}

function zaoLiShi(wanJiaWenBen = '在忙，晚点说'): DuiHuaLiShiXiang[] {
  return [
    {
      id: 'm-1',
      fa_song_zhe_lei_xing: 'yonghu',
      fa_song_zhe_ming: '对方',
      nei_rong: wanJiaWenBen,
      shi_jian: '09:10',
      shi_jian_chuo: Date.now() - 30 * 3600 * 1000,
    },
  ]
}

function zaoBaoCunJieGuo(neiRong: string): Record<string, unknown> {
  return {
    id: 'x-1',
    hui_hua_id: 'j-1',
    fa_song_zhe_id: 'j-1',
    fa_song_zhe_lei_xing: 'jiaose',
    nei_rong: neiRong,
    lei_xing: 'wenben',
    shi_jian_chuo: Date.now(),
    yi_du: true,
  }
}

function zaoIo(): { to: ReturnType<typeof vi.fn>; emit: ReturnType<typeof vi.fn> } {
  const emit = vi.fn()
  const to = vi.fn(() => ({ emit }))
  return { to, emit }
}

let youXiJieShu: boolean
let beiFengJin: boolean
let jiaoSeFengCun: boolean
let chongTuZhuangTai: string
let chongTuShiYou: string
let zuiHouHaoMiao: number
let shiYongShiQu: string
let 待发排期行: unknown[]

function anZhuangShuJuKuFenFa(): void {
  chaXunMock.mockImplementation(async (yuJu: unknown) => {
    const wen = String(yuJu)
    if (wen.includes('FROM "游戏结局"')) {
      return { rows: youXiJieShu ? [{ 结果状态: 'sheng_li_ai_qing' }] : [] }
    }
    if (wen.includes('FROM "账号封禁"')) {
      return {
        rows: beiFengJin
          ? [{ 违规次数: 1, 级别: 'feng_jin_1_tian', 解封时间: new Date(Date.now() + 3600000).toISOString(), 最后原因: '违规', 申诉状态: 'wu' }]
          : [],
      }
    }
    if (wen.includes('SELECT "封存" FROM "角色"')) {
      return { rows: [{ 封存: jiaoSeFengCun }] }
    }
    if (wen.includes('FROM "好感度"')) {
      return { rows: [{ zhuangTai: chongTuZhuangTai, shiYou: chongTuShiYou, shengJiJiShu: 0 }] }
    }
    if (wen.includes('AS "haoMiao"')) {
      return { rows: [{ haoMiao: zuiHouHaoMiao }] }
    }
    if (wen.includes('FROM "用户"')) {
      return { rows: [{ 时区: shiYongShiQu }] }
    }
    if (wen.includes('FROM "主动关怀排期"') && wen.includes(`"状态" = '待发'`)) {
      return { rows: 待发排期行 }
    }
    return { rows: [] }
  })
}

beforeEach(() => {
  chaXunMock.mockReset()
  redisGet.mockReset()
  redisSet.mockReset()
  redisDel.mockReset()
  redisLrange.mockReset()
  redisLpush.mockReset()
  redisLtrim.mockReset()
  redisExpire.mockReset()
  jiaoSeMock.mockReset()
  liShiMock.mockReset()
  haoGanDuMock.mockReset()
  baoCunXiaoXiMock.mockReset()
  huoQuIoMock.mockReset()
  duoSheMock.mockReset()
  duoSheMock.mockResolvedValue(false)
  sheZhiMockTiaoYong(null)
  redisGet.mockResolvedValue(null)
  redisSet.mockResolvedValue('OK')
  redisDel.mockResolvedValue(1)
  redisLrange.mockResolvedValue([] as string[])
  redisLpush.mockResolvedValue(1)
  redisLtrim.mockResolvedValue('OK')
  redisExpire.mockResolvedValue(1)
  jiaoSeMock.mockResolvedValue(zaoJiaoSe())
  liShiMock.mockResolvedValue(zaoLiShi())
  haoGanDuMock.mockResolvedValue(zaoHaoGanDu())
  baoCunXiaoXiMock.mockImplementation(async (canShu: { nei_rong: string }) => zaoBaoCunJieGuo(canShu.nei_rong))
  const io = zaoIo()
  huoQuIoMock.mockReturnValue({ sockets: { adapter: { rooms: new Map() } }, ...io })
  youXiJieShu = false
  beiFengJin = false
  jiaoSeFengCun = false
  chongTuZhuangTai = 'wu'
  chongTuShiYou = ''
  zuiHouHaoMiao = 25 * 3600 * 1000
  shiYongShiQu = 'Asia/Shanghai'
  待发排期行 = []
  anZhuangShuJuKuFenFa()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('后果闸门', () => {
  const 用户ID = 'u-1'
  const 角色ID = 'j-1'

  it('正常状态放行，且不是降级试探', async () => {
    const panDuan = await jianChaGuanHuaiHouGuo(用户ID, 角色ID)
    expect(panDuan).toMatchObject({ keFa: true, 原因: '', 降级试探: false })
  })

  it('游戏已结束时拦住', async () => {
    youXiJieShu = true
    const panDuan = await jianChaGuanHuaiHouGuo(用户ID, 角色ID)
    expect(panDuan).toMatchObject({ keFa: false, 原因: 'youXiJieShu' })
  })

  it('账号封禁时拦住', async () => {
    beiFengJin = true
    const panDuan = await jianChaGuanHuaiHouGuo(用户ID, 角色ID)
    expect(panDuan).toMatchObject({ keFa: false, 原因: 'zhangHaoFengJin' })
  })

  it('角色封存时拦住', async () => {
    jiaoSeFengCun = true
    const panDuan = await jianChaGuanHuaiHouGuo(用户ID, 角色ID)
    expect(panDuan).toMatchObject({ keFa: false, 原因: 'jiaoSeFengCun' })
  })

  it('已读不回终态：冷却未满 7 天拦住', async () => {
    chongTuZhuangTai = 'yiDuBuHui'
    zuiHouHaoMiao = JiangJiLengQueHaoMiao - 1000
    const panDuan = await jianChaGuanHuaiHouGuo(用户ID, 角色ID)
    expect(panDuan).toMatchObject({ keFa: false, 原因: 'yiDuBuHui', 降级试探: false })
  })

  it('已读不回终态：冷却满 7 天放行一次低强度试探', async () => {
    chongTuZhuangTai = 'yiDuBuHui'
    zuiHouHaoMiao = JiangJiLengQueHaoMiao + 3600 * 1000
    const panDuan = await jianChaGuanHuaiHouGuo(用户ID, 角色ID)
    expect(panDuan).toMatchObject({ keFa: true, 降级试探: true, 冲突状态: 'yiDuBuHui' })
  })

  it('7 天降级出口：试发出的话带低强度层，不追问不索取回应', async () => {
    chongTuZhuangTai = 'yiDuBuHui'
    chongTuShiYou = '上次你敷衍过去了'
    zuiHouHaoMiao = JiangJiLengQueHaoMiao + 3600 * 1000
    const jiLu: 调用参数[] = []
    sheZhiMockTiaoYong(async (canShu) => {
      jiLu.push(canShu)
      const jieGuo: 调用结果 = { neiRong: '还在忙吧，我这边挺好，不用回', yuanShuJu: null, xinXi: { role: 'assistant', neiRong: '' } }
      return jieGuo
    })
    const chengGong = await zhiXingGuanHuaiFaSong('u-1', 'j-1', 30 * 24 * 3600 * 1000)
    expect(chengGong).toBe(true)
    const tiShi = String(jiLu[0].xiaoXi[1].neiRong)
    expect(tiShi).toContain('【这条是低强度试探】')
    expect(tiShi).toContain('不追问去处、不索取回应')
  })
})

describe('断点三分支', () => {
  function 最后一条(leiXing: 'yonghu' | 'jiaose', neiRong: string, qian: DuiHuaLiShiXiang[] = []): DuiHuaLiShiXiang[] {
    return [
      ...qian,
      {
        id: 'm-x',
        fa_song_zhe_lei_xing: leiXing,
        fa_song_zhe_ming: leiXing === 'jiaose' ? '小暖' : '对方',
        nei_rong: neiRong,
        shi_jian: '20:00',
        shi_jian_chuo: Date.now() - 30 * 3600 * 1000,
      },
    ]
  }

  it('上一轮是角色问句没被答', () => {
    expect(panDuanGuanHuaiDuanDian(最后一条('jiaose', '你今天吃饭了吗？'))).toBe('jiaoSeWenJuWeiDa')
    expect(panDuanGuanHuaiDuanDian(最后一条('jiaose', '在干嘛呢'))).toBe('jiaoSeWenJuWeiDa')
  })

  it('上一轮是玩家情绪句', () => {
    expect(panDuanGuanHuaiDuanDian(最后一条('yonghu', '今天真的好累，什么都不想干'))).toBe('wanJiaQingXuJu')
    expect(panDuanGuanHuaiDuanDian(最后一条('yonghu', '有点难过'))).toBe('wanJiaQingXuJu')
  })

  it('上一轮是明确收尾', () => {
    expect(panDuanGuanHuaiDuanDian(最后一条('yonghu', '我先睡了，晚安'))).toBe('mingQueShouWei')
    expect(panDuanGuanHuaiDuanDian(最后一条('yonghu', '先这样，回头聊'))).toBe('mingQueShouWei')
    const xianShouWei = 最后一条('yonghu', '我去上班了', [])
    expect(panDuanGuanHuaiDuanDian(最后一条('jiaose', '好，路上小心', xianShouWei))).toBe('mingQueShouWei')
  })

  it('普通闲聊不给断点分支', () => {
    expect(panDuanGuanHuaiDuanDian(最后一条('yonghu', '今天去图书馆待了一下午'))).toBe('wu')
    expect(panDuanGuanHuaiDuanDian(最后一条('jiaose', '嗯嗯'))).toBe('wu')
    expect(panDuanGuanHuaiDuanDian([])).toBe('wu')
  })

  it('已撤回的消息不参与断点判定', () => {
    const liShi = 最后一条('yonghu', '今天去图书馆了', [
      {
        id: 'm-c',
        fa_song_zhe_lei_xing: 'yonghu',
        fa_song_zhe_ming: '对方',
        nei_rong: '我很难过',
        shi_jian: '19:00',
        shi_jian_chuo: Date.now() - 40 * 3600 * 1000,
        yi_che_hui: true,
      },
    ])
    expect(panDuanGuanHuaiDuanDian(liShi)).toBe('wu')
  })
})

describe('时区与作息', () => {
  it('按用户当地小时选活跃时段，不按服务器小时', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const now = new Date('2026-01-01T16:30:00Z')
    const 计划 = caiYangHuoDongShiKe([{ xiaoShi: 20, quanZhong: 1 }], now, null, 'America/New_York')
    expect(计划).not.toBeNull()
    expect(计划!.toISOString()).toBe('2026-01-02T01:00:00.000Z')
    const dangDi = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(计划!)
    expect(dangDi).toBe('20:00')
  })

  it('活跃时段全在凌晨时改用白天默认时段，不排到凌晨 3 点', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const now = new Date('2026-12-03T20:00:00')
    const 计划 = caiYangHuoDongShiKe([{ xiaoShi: 3, quanZhong: 9 }], now)
    expect(计划).not.toBeNull()
    expect(计划!.getHours()).toBe(12)
    expect(计划!.getTime()).toBeGreaterThan(now.getTime())
    expect(计划!.getTime() - now.getTime()).toBeLessThanOrEqual(48 * 3600 * 1000)
  })

  it('角色作息收窄窗口：日程里最早与最晚的活动决定能发的时段', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const 作息 = congRiChengSuanXingZaiShiJian([
      { shiJian: '22:00' },
      { shiJian: '23:00' },
      { shiJian: '22:30' },
    ])
    expect(作息).toEqual({ qiShiFen: 22 * 60, jieShuFen: 23 * 60 + 59 })
    const now = new Date('2026-12-03T10:00:00')
    const 计划 = caiYangHuoDongShiKe(
      [{ xiaoShi: 9, quanZhong: 5 }, { xiaoShi: 22, quanZhong: 1 }],
      now,
      作息,
    )
    expect(计划!.getHours()).toBe(22)
  })

  it('作息里 7 点前不算醒着，窗口从 7 点起', () => {
    const 作息 = congRiChengSuanXingZaiShiJian([{ shiJian: '05:00' }, { shiJian: '09:00' }])
    expect(作息).toEqual({ qiShiFen: 7 * 60, jieShuFen: 10 * 60 })
  })

  it('没有日程时返回 null，回落到默认 8–23 点', () => {
    expect(congRiChengSuanXingZaiShiJian([])).toBeNull()
  })
})

describe('巡检读库发送', () => {
  function 到点排期(gaoXie: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      ID: 'pai-9',
      用户ID: 'u-1',
      角色ID: 'j-1',
      计划发送时间: new Date(Date.now() - 1000).toISOString(),
      状态: '待发',
      断点类型: 'wanJiaQingXuJu',
      静默毫秒: 30 * 3600 * 1000,
      时区: 'Asia/Shanghai',
      降级试探: false,
      尝试次数: 0,
      ...gaoXie,
    }
  }

  function 排期更新(): unknown[][] {
    return chaXunMock.mock.calls
      .filter(([yuJu]) => String(yuJu).includes('UPDATE "主动关怀排期"'))
      .map(([, canShu]) => canShu as unknown[])
  }

  it('到点排期取出发送，成功后标记已发', async () => {
    待发排期行 = [到点排期()]
    sheZhiMockTiaoYong(async () => {
      const jieGuo: 调用结果 = { neiRong: '今天是不是累坏了，早点睡吧', yuanShuJu: null, xinXi: { role: 'assistant', neiRong: '' } }
      return jieGuo
    })
    const 发出 = await zhiXingDaoDianGuanHuaiFaSong(new Date())
    expect(发出).toBe(1)
    expect(baoCunXiaoXiMock).toHaveBeenCalledTimes(1)
    const gengXin = 排期更新()
    expect(gengXin.some((canShu) => canShu[1] === '已发')).toBe(true)
  })

  it('到点排期被后果闸门拦住时标记已放弃，不生成不落库', async () => {
    待发排期行 = [到点排期()]
    youXiJieShu = true
    const 发出 = await zhiXingDaoDianGuanHuaiFaSong(new Date())
    expect(发出).toBe(0)
    expect(baoCunXiaoXiMock).not.toHaveBeenCalled()
    const gengXin = 排期更新()
    expect(gengXin.some((canShu) => canShu[1] === '已放弃')).toBe(true)
  })
})

describe('静默时长按玩家最后一条算', () => {
  it('角色刚说完话不算静默，静默从玩家上一条开始累加', async () => {
    liShiMock.mockResolvedValue([
      ...zaoLiShi('在忙，晚点说'),
      {
        id: 'm-2',
        fa_song_zhe_lei_xing: 'jiaose',
        fa_song_zhe_ming: '小暖',
        nei_rong: '那你忙完记得吃饭哦',
        shi_jian: '10:00',
        shi_jian_chuo: Date.now() - 3600 * 1000,
      },
    ])
    const jiLu: 调用参数[] = []
    sheZhiMockTiaoYong(async (canShu) => {
      jiLu.push(canShu)
      const jieGuo: 调用结果 = { neiRong: '忙完了吗，今晚别又忘了吃饭', yuanShuJu: null, xinXi: { role: 'assistant', neiRong: '' } }
      return jieGuo
    })
    const chengGong = await zhiXingGuanHuaiFaSong('u-1', 'j-1', 30 * 3600 * 1000)
    console.log('DEBUG_JINGMO', chengGong, jiLu.length, chaXunMock.mock.calls.map(([y]: [unknown]) => String(y).slice(0, 60)))
    expect(chengGong).toBe(true)
    expect(String(jiLu[0].xiaoXi[1].neiRong)).toContain('已经 30 个小时没说话了')
  })
})
