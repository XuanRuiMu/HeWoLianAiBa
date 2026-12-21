import { describe, expect, it } from 'vitest'
import { 取允许集, 打分排序, type ShaiXuanCanShu } from '../表情包筛选'
import { 取条目时段标签, 取表情时段常识, 时段冲突 } from '../表情包时段'
import { 推导表情口味 } from '../表情口味'
import { panDuanBiaoQingZaiTi } from '../表情包载体'
import { 组装表情候选块, type XiTongBiaoQingXiang } from '../表情包选取'
import type { 表情包条目 } from '../表情包库'
import type { AIYinQingShuRu } from '../../types'

function 造条目(duanMing: string, gengDuo: Partial<表情包条目> = {}): 表情包条目 {
  return {
    duanMing,
    miaoShu: `${duanMing} 的描述`,
    qingXuBiaoQian: '好笑',
    shiYongChangJing: '接梗吐槽',
    qiYong: true,
    fengGe: '梗图',
    guanXiJieDuanXiaXian: 2,
    renSheQiZhi: ['通用'],
    quanCengMenKan: '大众',
    sha256: 'a'.repeat(64),
    mime: 'image/png',
    ziJieShu: 1024,
    wenJianMing: `${duanMing}.png`,
    wenJianLuJing: `/tmp/${duanMing}.png`,
    ...gengDuo,
  }
}

function 筛选参数(gengDuo: Partial<ShaiXuanCanShu> = {}): ShaiXuanCanShu {
  return {
    yunXuFengGe: ['黄脸', '祝福', '日常', '梗图'],
    guanXiJieDuanXuHao: 5,
    renSheQiZhi: ['通用'],
    yiTu: '',
    zuiJinDuanMing: [],
    ...gengDuo,
  }
}

function 候选(zhi: Partial<XiTongBiaoQingXiang> = {}): XiTongBiaoQingXiang {
  return {
    id: 'uuid-1',
    duanMing: '熊猫头无语',
    miaoShu: '熊猫头旁边写着无语',
    qingXuBiaoQian: '无语',
    shiYongChangJing: '接住无话可说的场面',
    sha256: 'a'.repeat(64),
    mime: 'image/png',
    ...zhi,
  }
}

function 输入(jiaoSe: Record<string, unknown>): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: jiaoSe,
    hao_gan_du: { guan_xi_jie_duan: '好友', zong_fen: 550 },
    dui_hua_li_shi: [],
    yong_hu_xin_xiao_xi: '哈哈太搞笑了',
    shi_fou_di_yi_lun: false,
    tu_pian_shou_quan: false,
  } as unknown as AIYinQingShuRu
}

describe('时段常识', () => {
  it('中午把夜里才成立的图压到候选末尾，深夜再让它回到前面', () => {
    const 中午 = 取表情时段常识(new Date(2026, 11, 2, 12, 0, 0))
    expect(中午.shiDuan).toBe('中午')
    expect(中午.tiShiWenAn).toContain('中午')
    expect(中午.tiShiWenAn).toContain('晚安')
    const 晚安图 = 造条目('晚安小兔', { shiYongChangJing: '睡前互道晚安' })
    const 日常图 = 造条目('接梗熊猫', { shiYongChangJing: '接住对方的吐槽' })
    const 候选集 = [
      { tiaoMu: 晚安图, juLi: 0.2 },
      { tiaoMu: 日常图, juLi: 0.3 },
    ]
    expect(打分排序(候选集, 筛选参数({ shiDuanChangShi: 中午 })).map((xiang) => xiang.duanMing)).toEqual([
      '接梗熊猫',
      '晚安小兔',
    ])
    const 深夜 = 取表情时段常识(new Date(2026, 11, 2, 23, 30, 0))
    expect(深夜.shiDuan).toBe('深夜')
    expect(打分排序(候选集, 筛选参数({ shiDuanChangShi: 深夜 })).map((xiang) => xiang.duanMing)).toEqual([
      '晚安小兔',
      '接梗熊猫',
    ])
  })

  it('早晚都成立的图不会被当成夜里专属误杀', () => {
    const 早晨 = 取表情时段常识(new Date(2026, 11, 2, 6, 30, 0))
    expect(早晨.shiDuan).toBe('早晨')
    const 混用图 = 造条目('早安晚安都能用', { shiYongChangJing: '早安、晚安互动垫场' })
    const 纯睡前图 = 造条目('纯晚安图', { shiYongChangJing: '睡前互道晚安' })
    expect(取条目时段标签(混用图)).toEqual(expect.arrayContaining(['早晨', '睡前']))
    expect(时段冲突(混用图, 早晨)).toBe(false)
    expect(时段冲突(纯睡前图, 早晨)).toBe(true)
    const 排 = 打分排序(
      [
        { tiaoMu: 纯睡前图, juLi: 0.2 },
        { tiaoMu: 混用图, juLi: 0.35 },
      ],
      筛选参数({ shiDuanChangShi: 早晨 }),
    )
    expect(排[0].duanMing).toBe('早安晚安都能用')
  })

  it('没标注时段的图在任何时段都不会被时段惩罚', () => {
    const 中午 = 取表情时段常识(new Date(2026, 11, 2, 12, 0, 0))
    const 无标注 = 造条目('无时段图', { shiYongChangJing: '' })
    expect(取条目时段标签(无标注)).toEqual([])
    expect(时段冲突(无标注, 中午)).toBe(false)
    expect(取允许集([无标注], 筛选参数({ shiDuanChangShi: 中午 }))).toHaveLength(1)
  })

  it('时段判断写进给模型的选图提示', () => {
    const 中午 = 取表情时段常识(new Date(2026, 11, 2, 12, 0, 0))
    const kuai = 组装表情候选块([候选()], 中午)
    expect(kuai).toContain('现在中午（12点）')
    expect(kuai).toContain('写着早安、晚安、睡了、深夜的图都别挑')
    expect(kuai).not.toContain('按你自己的口味')
  })

  it('时段参数缺省或日期非法时不崩，仍返回可用的时段', () => {
    expect(取表情时段常识().shiDuan).toBeTruthy()
    expect(取表情时段常识(new Date(Number.NaN)).shiDuan).toBeTruthy()
    expect(打分排序([], 筛选参数({ shiDuanChangShi: 取表情时段常识() }))).toEqual([])
  })

  it('带上时段和口味之后候选块仍然收敛在预算内', () => {
    const 五条 = Array.from({ length: 5 }, (_, xuHao) => 候选({ id: `u${xuHao}`, duanMing: `候选${xuHao + 1}` }))
    const kuai = 组装表情候选块(
      五条,
      取表情时段常识(new Date(2026, 11, 2, 12, 0, 0)),
      推导表情口味({ mbti_lei_xing: 'ENFP' }),
    )
    expect(kuai.length).toBeLessThan(900)
    expect(kuai.split('\n').filter((hang) => hang.startsWith('- '))).toHaveLength(5)
  })
})

describe('人设口味', () => {
  it('人设决定口味：沙雕型爱用图，正经型偏文字', () => {
    const 沙雕 = 推导表情口味({ mbti_lei_xing: 'ENFP' })
    expect(沙雕.zhuQiZhi).toBe('沙雕搞怪')
    expect(沙雕.yongTuQingXiang).toBe('爱用图')
    const 正经 = 推导表情口味({ mbti_lei_xing: 'ISTJ' })
    expect(正经.zhuQiZhi).toBe('正经严肃')
    expect(正经.yongTuQingXiang).toBe('偏文字')
    expect(推导表情口味({ mbti_lei_xing: 'ISTJ', xing_ge: '平时特别爱发表情包' }).yongTuQingXiang).toBe('爱用图')
    expect(推导表情口味()).toMatchObject({ zhuQiZhi: '通用', yongTuQingXiang: '平常' })
  })

  it('两个口味不同的人在同一批候选里挑出不同的图', () => {
    const 候选集 = [
      { tiaoMu: 造条目('沙雕梗图', { renSheQiZhi: ['沙雕搞怪'] }), juLi: 0.3 },
      { tiaoMu: 造条目('温柔安慰图', { renSheQiZhi: ['温柔治愈'] }), juLi: 0.28 },
    ]
    const 沙雕 = 推导表情口味({ mbti_lei_xing: 'ENFP' })
    const 温柔 = 推导表情口味({ mbti_lei_xing: 'ISFJ' })
    expect(
      打分排序(候选集, 筛选参数({ kouWei: 沙雕, renSheQiZhi: 沙雕.qiZhi })).map((xiang) => xiang.duanMing),
    ).toEqual(['沙雕梗图', '温柔安慰图'])
    expect(
      打分排序(候选集, 筛选参数({ kouWei: 温柔, renSheQiZhi: 温柔.qiZhi })).map((xiang) => xiang.duanMing),
    ).toEqual(['温柔安慰图', '沙雕梗图'])
  })

  it('口味写进候选提示，偏文字的人设会提醒别连发', () => {
    const 沙雕提示 = 组装表情候选块([候选()], undefined, 推导表情口味({ mbti_lei_xing: 'ENFP' }))
    expect(沙雕提示).toContain('你更吃沙雕搞怪这一路')
    expect(沙雕提示).toContain('你平时就爱发表情')
    const 正经提示 = 组装表情候选块([候选()], undefined, 推导表情口味({ mbti_lei_xing: 'ISTJ' }))
    expect(正经提示).toContain('你更吃正经严肃这一路')
    expect(正经提示).toContain('你平时不常发图')
  })

  it('偏文字的人设发图更稀，发图权重更低', () => {
    const 基础 = { nian_ling: 25, ie_lei_xing: 'I', re_shen_lei_xing: '慢热', mbti_lei_xing: 'INFJ' }
    const 普通 = panDuanBiaoQingZaiTi(输入(基础))
    expect(普通.kouWei?.zhuQiZhi).toBe('温柔治愈')
    expect(普通.kouWei?.yongTuQingXiang).toBe('平常')
    const 偏文字 = panDuanBiaoQingZaiTi(输入({ ...基础, xing_ge: '平时不爱发表情，只用文字' }))
    expect(偏文字.kouWei?.yongTuQingXiang).toBe('偏文字')
    expect(偏文字.qiWangJianGeLunShu).toBeGreaterThan(普通.qiWangJianGeLunShu)
    expect(偏文字.faTuQuanZhong).toBeLessThan(普通.faTuQuanZhong)
  })
})
