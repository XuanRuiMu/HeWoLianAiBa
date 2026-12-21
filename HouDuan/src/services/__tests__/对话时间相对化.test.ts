import { describe, expect, it, vi } from 'vitest'

vi.mock('../../数据库', () => ({
  数据库: { query: vi.fn(async () => ({ rows: [] })), connect: vi.fn() },
}))

vi.mock('../../redis', () => ({
  redis: {
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    get: vi.fn(async () => null),
    lrange: vi.fn(async () => []),
    lpush: vi.fn(async () => 1),
    ltrim: vi.fn(async () => 'OK'),
    expire: vi.fn(async () => 1),
  },
  biaoJiRedisYiTanCeShiBai: vi.fn(),
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  tanCeRedisJiuXu: vi.fn(async () => false),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  daiRongDuanZhiXing: vi.fn(async (_ming: string, dong: () => Promise<unknown>) => dong()),
  gouJianRedisLianJiePeiZhi: vi.fn(() => ({ host: '127.0.0.1', port: 6379 })),
}))

vi.mock('../../utils/debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))

import { gouJianDirectorPrompt, gouJianWriterPrompt } from '../Prompt构建器'
import {
  gouJianBenLunJianGeTiShi,
  quBenLunJianGe,
  zhanShiLiShiWenBen,
  zhanShiXiaoXiShiJian,
} from '../对话渲染'
import type { AIJiaoSeXinXi, AIYinQingShuRu, DuiHuaLiShiXiang } from '../../types'

function 造消息(buFen: Partial<DuiHuaLiShiXiang> = {}): DuiHuaLiShiXiang {
  return {
    id: 'm-0',
    fa_song_zhe_lei_xing: 'yonghu',
    fa_song_zhe_ming: '对方',
    nei_rong: '在吗',
    shi_jian: '10:23',
    ...buFen,
  }
}

function 造角色(): AIJiaoSeXinXi {
  return {
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    wei_xin_ming: '糖糖',
    ming_zi: '糖糖',
    xing_bie: 'nv',
    mbti_lei_xing: 'ENFP',
    ie_lei_xing: 'E',
    re_shen_lei_xing: '快热',
    nian_ling: 21,
    shen_fen: '',
    wai_mao: '',
    xing_ge: '活泼',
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
    hua_shu: [],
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
  } as unknown as AIJiaoSeXinXi
}

function 造输入(liShi: DuiHuaLiShiXiang[], jiaoDianId: string): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: 造角色(),
    hao_gan_du: {
      xin_ren_du: 50,
      qin_mi_du: 50,
      qu_wei_du: 50,
      guan_huai_du: 50,
      zong_fen: 200,
      guan_xi_jie_duan: 'shuXi',
    },
    dui_hua_li_shi: liShi,
    benLunJiaoDianId: jiaoDianId,
    yong_hu_xin_xiao_xi: '走吧，去吃饭。',
    shi_fou_di_yi_lun: false,
    tu_pian_shou_quan: false,
  } as unknown as AIYinQingShuRu
}

const 基准时刻 = new Date('2026-12-02T18:56:00')

describe('历史消息时间：同日、跨天、更早，各自能看出远近', () => {
  it('同一天跨几个小时，标出几小时前', () => {
    const 消息 = 造消息({ shi_jian: '10:23', shi_jian_chuo: new Date('2026-12-02T10:23:00').getTime() })
    expect(zhanShiXiaoXiShiJian(消息, 基准时刻)).toBe('今天 10:23 · 8小时前')
  })

  it('昨天发的，标出昨天和小时数', () => {
    const 消息 = 造消息({ shi_jian: '22:14', shi_jian_chuo: new Date('2026-12-01T22:14:00').getTime() })
    expect(zhanShiXiaoXiShiJian(消息, 基准时刻)).toBe('昨天 22:14 · 20小时前')
  })

  it('几天前的，标出月日与天数', () => {
    const 消息 = 造消息({ shi_jian: '20:30', shi_jian_chuo: new Date('2026-11-27T20:30:00').getTime() })
    expect(zhanShiXiaoXiShiJian(消息, 基准时刻)).toBe('11-27 20:30 · 4天前')
  })

  it('几分钟前的标分钟，刚发的标刚刚', () => {
    const 几分钟 = 造消息({ shi_jian: '18:31', shi_jian_chuo: new Date('2026-12-02T18:31:00').getTime() })
    const 刚发 = 造消息({ shi_jian: '18:55', shi_jian_chuo: new Date('2026-12-02T18:55:40').getTime() })
    expect(zhanShiXiaoXiShiJian(几分钟, 基准时刻)).toBe('今天 18:31 · 25分钟前')
    expect(zhanShiXiaoXiShiJian(刚发, 基准时刻)).toBe('今天 18:55 · 刚刚')
  })

  it('没有时间戳的旧数据退回只显示原来的时分', () => {
    expect(zhanShiXiaoXiShiJian(造消息({ shi_jian: '' }), 基准时刻)).toBe('')
  })

  it('历史正文里每条都带上相对时间，而不是只显示时分', () => {
    const 历史 = [
      造消息({ id: 'a', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '今天中午一起吃饭吗？', shi_jian: '10:23', shi_jian_chuo: new Date('2026-12-02T10:23:00').getTime() }),
      造消息({ id: 'b', fa_song_zhe_lei_xing: 'jiaose', nei_rong: '好啊。', shi_jian: '10:24', shi_jian_chuo: new Date('2026-12-02T10:24:00').getTime() }),
      造消息({ id: 'c', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '走吧，去吃饭。', shi_jian: '18:56', shi_jian_chuo: new Date('2026-12-02T18:56:00').getTime() }),
    ]
    const 文本 = zhanShiLiShiWenBen(历史, { 角色名: '糖糖', 用户名: '对方', 现在: 基准时刻 })
    expect(文本).toBe([
      '对方(今天 10:23 · 8小时前): 今天中午一起吃饭吗？',
      '糖糖(今天 10:24 · 8小时前): 好啊。',
      '对方(今天 18:56 · 刚刚): 走吧，去吃饭。',
    ].join('\n'))
  })

  it('条数截断语义不变：超出上限时仍只保留最近的部分', () => {
    const 历史 = Array.from({ length: 20 }, (_, i) => 造消息({
      id: `m-${i}`,
      nei_rong: `第 ${i} 条`,
      shi_jian: '10:00',
      shi_jian_chuo: new Date('2026-12-02T10:00:00').getTime() + i * 60000,
    }))
    const 文本 = zhanShiLiShiWenBen(历史, { 角色名: '糖糖', 用户名: '对方', 最多条数: 5, 现在: 基准时刻 })
    expect(文本.split('\n')).toHaveLength(5)
    expect(文本).toContain('第 19 条')
    expect(文本).not.toContain('第 14 条')
  })
})

describe('本轮新消息的间隔常识', () => {
  const 上一条 = new Date('2026-12-02T10:23:00').getTime()

  function 造历史(间隔毫秒: number): { 历史: DuiHuaLiShiXiang[]; 焦点: string } {
    const 历史 = [
      造消息({ id: '11111111-1111-4111-8111-111111111111', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '今天中午一起吃饭吗？', shi_jian: '10:23', shi_jian_chuo: 上一条 }),
      造消息({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', fa_song_zhe_lei_xing: 'jiaose', nei_rong: '好啊。', shi_jian: '10:24', shi_jian_chuo: 上一条 + 60000 }),
      造消息({ id: '22222222-2222-4222-8222-222222222222', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '走吧，去吃饭。', shi_jian: '18:56', shi_jian_chuo: 上一条 + 60000 + 间隔毫秒 }),
    ]
    return { 历史, 焦点: '22222222-2222-4222-8222-222222222222' }
  }

  it('隔了几小时，明确写出过去多久并点明不是紧接着上一句', () => {
    const { 历史, 焦点 } = 造历史(8 * 60 * 60 * 1000 + 33 * 60 * 1000)
    const 间隔 = quBenLunJianGe(历史, 焦点)
    expect(间隔?.文本).toBe('8 小时 33 分钟')
    const 提示 = gouJianBenLunJianGeTiShi(历史, 焦点)
    expect(提示).toContain('距你上一条消息已经过去 8 小时 33 分钟')
    expect(提示).toContain('这是时间跳过去了，不是紧接着上一句')
    expect(提示).toContain('这期间你们一个字都没说')
    expect(提示).toContain('也别假装这段时间里你们一直在一起')
  })

  it('隔几分钟不出现这句，避免每轮都念经', () => {
    const { 历史, 焦点 } = 造历史(5 * 60 * 1000)
    expect(quBenLunJianGe(历史, 焦点)).toBeNull()
    expect(gouJianBenLunJianGeTiShi(历史, 焦点)).toBe('')
  })

  it('刚好卡在两小时门槛上才出现', () => {
    const 差一秒 = 造历史(2 * 60 * 60 * 1000 - 1000)
    const 刚好 = 造历史(2 * 60 * 60 * 1000)
    expect(gouJianBenLunJianGeTiShi(差一秒.历史, 差一秒.焦点)).toBe('')
    expect(gouJianBenLunJianGeTiShi(刚好.历史, 刚好.焦点)).toContain('2 小时')
  })

  it('跨天间隔写明几天几小时', () => {
    const { 历史, 焦点 } = 造历史(26 * 60 * 60 * 1000 + 15 * 60 * 1000)
    expect(quBenLunJianGe(历史, 焦点)?.文本).toBe('1 天 2 小时 15 分钟')
  })

  it('对话开头的第一条消息没有上一条，不编造间隔', () => {
    const 历史 = [造消息({ id: '11111111-1111-4111-8111-111111111111', shi_jian_chuo: 上一条 })]
    expect(gouJianBenLunJianGeTiShi(历史, '11111111-1111-4111-8111-111111111111')).toBe('')
  })
})

describe('提示词里能看到相对时间、间隔与当前日期', () => {
  it('导演与写手的提示词都带当前月日和时刻', () => {
    const 历史 = [
      造消息({ id: '11111111-1111-4111-8111-111111111111', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '今天中午一起吃饭吗？', shi_jian_chuo: Date.now() - 9 * 60 * 60 * 1000 }),
      造消息({ id: '22222222-2222-4222-8222-222222222222', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '走吧，去吃饭。', shi_jian_chuo: Date.now() - 30 * 60 * 1000 }),
    ]
    const 输入 = 造输入(历史, '22222222-2222-4222-8222-222222222222')
    for (const 提示 of [gouJianWriterPrompt(输入), gouJianDirectorPrompt(输入)]) {
      expect(提示).toMatch(/当前时间是 \d+ 月 \d+ 日 \d{2}:\d{2}/)
      expect(提示).toContain('距上一条的时间')
      expect(提示).toContain('距你上一条消息已经过去 8 小时')
      expect(提示).toContain('小时前')
    }
  })

  it('间隔很小时写手提示词里不出现间隔段', () => {
    const 历史 = [
      造消息({ id: '11111111-1111-4111-8111-111111111111', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '好的', shi_jian_chuo: Date.now() - 6 * 60 * 1000 }),
      造消息({ id: '22222222-2222-4222-8222-222222222222', fa_song_zhe_lei_xing: 'yonghu', nei_rong: '走吧，去吃饭。', shi_jian_chuo: Date.now() - 60 * 1000 }),
    ]
    const 提示 = gouJianWriterPrompt(造输入(历史, '22222222-2222-4222-8222-222222222222'))
    expect(提示).not.toContain('距上一条的时间')
  })
})

describe('上下文预算：条数不变，只多出少量字符', () => {
  it('200 条历史的渲染长度不超过原来的 1.5 倍', () => {
    const 内容 = '今天公司那边临时加了个会，忙到八点多才走，路上买了杯奶茶'
    const 历史 = Array.from({ length: 200 }, (_, i) => 造消息({
      id: `m-${i}`,
      fa_song_zhe_lei_xing: i % 2 === 0 ? 'yonghu' : 'jiaose',
      nei_rong: 内容,
      shi_jian: '10:23',
      shi_jian_chuo: 基准时刻.getTime() - (200 - i) * 20 * 60 * 1000,
    }))
    const 原文本 = 历史.map((x, i) => `${i % 2 === 0 ? '对方' : '糖糖'}(${x.shi_jian}): ${x.nei_rong}`).join('\n')
    const 新文本 = zhanShiLiShiWenBen(历史, { 角色名: '糖糖', 用户名: '对方', 最多条数: 200, 现在: 基准时刻 })
    expect(新文本.split('\n')).toHaveLength(200)
    expect(新文本.length).toBeLessThanOrEqual(原文本.length * 1.5)
    expect(新文本.length - 原文本.length).toBeLessThanOrEqual(200 * 20)
  })
})
