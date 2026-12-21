import { beforeEach, describe, expect, it, vi } from 'vitest'

const 查询 = vi.hoisted(() => vi.fn())

vi.mock('../../数据库', () => ({
  数据库: { query: (...can: unknown[]) => 查询(...can), connect: vi.fn() },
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

vi.mock('../文档文本提取', () => ({
  buQiWenJianTiQuWenBen: vi.fn(async (lieBiao: unknown) => lieBiao),
}))

import { huoQuZuiJinDuiHuaLiShi } from '../AI输入准备'
import { 消息被撤回且未被看到 } from '../消息'
import { gouJianDirectorPrompt, gouJianWriterPrompt } from '../Prompt构建器'
import {
  gouJianCheHuiFanYingQingXiang,
  gouJianBenLunCheHuiShiShi,
  quBenLunCheHuiXiang,
  zhanShiLiShiWenBen,
  zhanShiXiaoXiZhengWen,
} from '../对话渲染'
import type { AIJiaoSeXinXi, AIYinQingShuRu, DuiHuaLiShiXiang } from '../../types'

function 造行(buFen: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ID: 'm-1',
    用户ID: '11111111-1111-4111-8111-111111111111',
    角色ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    发送者: 'yonghu',
    类型: 'wenben',
    内容: '其实我今天很难受',
    原始内容: null,
    已读: false,
    已撤回: false,
    撤回时间: null,
    创建时间: '2026-11-01T12:00:00',
    ...buFen,
  }
}

function 造角色(buFen: Partial<AIJiaoSeXinXi> = {}): AIJiaoSeXinXi {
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
    ...buFen,
  } as unknown as AIJiaoSeXinXi
}

function 造撤回(读过了: boolean): DuiHuaLiShiXiang {
  return {
    id: 'w-1',
    fa_song_zhe_lei_xing: 'yonghu',
    fa_song_zhe_ming: '对方',
    nei_rong: '对方撤回了一条消息',
    shi_jian: '12:00',
    yi_du: 读过了,
    yi_che_hui: true,
    yuanShiNeiRong: '其实我今天很难受',
    che_hui_shi_jian: '12:01',
  }
}

function 造输入(liShi: DuiHuaLiShiXiang[], jiaoSe = 造角色()): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: jiaoSe,
    hao_gan_du: {
      xin_ren_du: 50,
      qin_mi_du: 50,
      qu_wei_du: 50,
      guan_huai_du: 50,
      zong_fen: 200,
      guan_xi_jie_duan: 'shuXi',
    },
    dui_hua_li_shi: liShi,
    benLunJiaoDianId: 'w-1',
    yong_hu_xin_xiao_xi: '（已撤回）其实我今天很难受',
    shi_fou_di_yi_lun: false,
    tu_pian_shou_quan: false,
  } as unknown as AIYinQingShuRu
}

const 角色消息: DuiHuaLiShiXiang = {
  id: 'r-1',
  fa_song_zhe_lei_xing: 'jiaose',
  fa_song_zhe_ming: '糖糖',
  nei_rong: '你怎么啦',
  shi_jian: '11:59',
}

beforeEach(() => {
  查询.mockReset()
})

describe('撤回按已读分流：没读到等于没发生，读到才留证据', () => {
  it('未读撤回整条不进上下文，原文与撤回痕迹都不出现', async () => {
    查询.mockResolvedValueOnce({
      rows: [
        造行({
          ID: 'w-1',
          已读: false,
          已撤回: true,
          原始内容: '其实我今天很难受',
          撤回时间: '2026-11-01T12:00:30',
        }),
        造行({
          ID: 'r-1',
          发送者: 'jiaose',
          内容: '你怎么啦',
          已读: true,
          创建时间: '2026-11-01T11:59:00',
        }),
      ],
    })

    const 历史 = await huoQuZuiJinDuiHuaLiShi('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')

    expect(历史.map((xiang) => xiang.id)).toEqual(['r-1'])
    expect(历史.every((xiang) => xiang.yi_che_hui !== true)).toBe(true)
    expect(JSON.stringify(历史)).not.toContain('其实我今天很难受')
    expect(JSON.stringify(历史)).not.toContain('撤回')
  })

  it('已读撤回保留标记，带原话与撤回时间', async () => {
    查询.mockResolvedValueOnce({
      rows: [
        造行({
          ID: 'w-1',
          已读: true,
          已撤回: true,
          原始内容: '其实我今天很难受',
          撤回时间: '2026-11-01T12:01:00',
        }),
        造行({
          ID: 'r-1',
          发送者: 'jiaose',
          内容: '你怎么啦',
          已读: true,
          创建时间: '2026-11-01T11:59:00',
        }),
      ],
    })

    const 历史 = await huoQuZuiJinDuiHuaLiShi('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
    const 撤回 = 历史.find((xiang) => xiang.id === 'w-1')

    expect(历史).toHaveLength(2)
    expect(撤回?.yi_du).toBe(true)
    expect(撤回?.yi_che_hui).toBe(true)
    expect(撤回?.yuanShiNeiRong).toBe('其实我今天很难受')
    expect(撤回?.che_hui_shi_jian).toBe('12:01')

    const 正文 = zhanShiXiaoXiZhengWen(撤回!)
    expect(正文).toContain('（已撤回）')
    expect(正文).toContain('其实我今天很难受')
    expect(正文).toContain('撤回于 12:01')
  })

  it('撤回后紧跟新消息：新消息在最后，撤回条不参与本轮', async () => {
    查询.mockResolvedValueOnce({
      rows: [
        造行({
          ID: 'm-2',
          内容: '我没事，就是有点累',
          已读: false,
          创建时间: '2026-11-01T12:01:00',
        }),
        造行({
          ID: 'w-1',
          已读: false,
          已撤回: true,
          原始内容: '其实我今天很难受',
          撤回时间: '2026-11-01T12:00:30',
        }),
        造行({
          ID: 'r-1',
          发送者: 'jiaose',
          内容: '你怎么啦',
          已读: true,
          创建时间: '2026-11-01T11:59:00',
        }),
      ],
    })

    const 历史 = await huoQuZuiJinDuiHuaLiShi('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')

    expect(历史.map((xiang) => xiang.id)).toEqual(['r-1', 'm-2'])
    expect(历史.at(-1)?.id).toBe('m-2')
    expect(quBenLunCheHuiXiang(历史, 'm-2')).toEqual([])

    const 历史文本 = zhanShiLiShiWenBen(历史, {
      角色名: '糖糖',
      用户名: '对方',
      现在: new Date('2026-11-01T12:03:00'),
    })
    expect(历史文本.trim().endsWith('对方(今天 12:01 · 2分钟前): 我没事，就是有点累')).toBe(true)
    expect(历史文本).not.toContain('其实我今天很难受')
  })

  it('提示词说明撤回已看过、照样可处理，并给出原文与撤回时间', () => {
    const 历史 = [角色消息, 造撤回(true)]
    const writer = gouJianWriterPrompt(造输入(历史))
    const director = gouJianDirectorPrompt(造输入(历史))

    for (const 提示 of [writer, director]) {
      expect(提示).toContain('撤回在你眼里不是没发生')
      expect(提示).toContain('照样是这一轮你可以处理的一条消息')
      expect(提示).not.toContain('绝不能把它当成正常消息来回答')
      expect(提示).toContain('不主动提、不逐字复述')
      expect(提示).toContain('撤回时间是 12:01')
      expect(提示).toContain('其实我今天很难受')
    }
    expect(gouJianBenLunCheHuiShiShi(历史, 'w-1')).toContain('由你自己判断')
  })

  it('人设差异：黏人的多半想问一句，默认多半当没看见，都不写死', () => {
    const 黏人 = 造角色({ xing_ge: '黏人，容易没安全感' })
    const 独立 = 造角色({ xing_ge: '独立冷静，不爱管闲事' })
    const 历史 = [角色消息, 造撤回(true)]

    const 黏人提示 = gouJianWriterPrompt(造输入(历史, 黏人))
    const 独立提示 = gouJianWriterPrompt(造输入(历史, 独立))

    expect(gouJianCheHuiFanYingQingXiang(黏人)).toContain('想问问刚才撤回了什么')
    expect(gouJianCheHuiFanYingQingXiang(黏人)).toContain('不想提也就算了')
    expect(gouJianCheHuiFanYingQingXiang(独立)).toContain('多半就当没看见')
    expect(gouJianCheHuiFanYingQingXiang(独立)).toContain('真觉得有话要接也可以接')
    expect(黏人提示).toContain('想问问刚才撤回了什么')
    expect(独立提示).not.toContain('想问问刚才撤回了什么')
    expect(独立提示).toContain('多半就当没看见')
  })
})
describe('撤回且没读到时本轮不该生成回复', () => {
  it('用户消息已撤回且没读过，判定为没看过', async () => {
    查询.mockResolvedValue({ rows: [{ 已撤回: true, 已读: false, 发送者: 'yonghu' }] })
    await expect(消息被撤回且未被看到('m-1')).resolves.toBe(true)
  })

  it('读过之后再撤回，不算没看过', async () => {
    查询.mockResolvedValue({ rows: [{ 已撤回: true, 已读: true, 发送者: 'yonghu' }] })
    await expect(消息被撤回且未被看到('m-1')).resolves.toBe(false)
  })

  it('角色自己撤回的、以及没撤回的消息都不算', async () => {
    查询.mockResolvedValue({ rows: [{ 已撤回: true, 已读: false, 发送者: 'jiaose' }] })
    await expect(消息被撤回且未被看到('m-1')).resolves.toBe(false)
    查询.mockResolvedValue({ rows: [{ 已撤回: false, 已读: false, 发送者: 'yonghu' }] })
    await expect(消息被撤回且未被看到('m-1')).resolves.toBe(false)
  })

  it('没有驱动消息时不必判定', async () => {
    await expect(消息被撤回且未被看到(null)).resolves.toBe(false)
  })

  it('驱动消息行已被硬删、查不到行时按已撤回处理，避免守卫放行去生成回复', async () => {
    查询.mockResolvedValue({ rows: [] })
    await expect(消息被撤回且未被看到('m-1')).resolves.toBe(true)
  })
})
