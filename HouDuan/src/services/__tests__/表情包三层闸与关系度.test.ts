import { describe, expect, it } from 'vitest'
import {
  panDuanBiaoQingChangHe,
  panDuanBiaoQingZaiTi,
  panDuanFaTu,
  type BiaoQingZaiTiJueCe,
} from '../表情包载体'
import {
  计算表情度,
  计算爱用图偏好系数,
  推导近期行为信号,
  推演冷场值,
  累加爱用图权重,
  衰减爱用图权重,
} from '../表情包频率'
import { 推导人设种子键, 挑选爱用图种子 } from '../表情口味'
import { 取允许集, 打分排序, type ShaiXuanCanShu } from '../表情包筛选'
import { 规范关系阶段下限 } from '../表情包库'
import { 取表情时段常识 } from '../表情包时段'
import { 清空进程内记录, 登记爱用图发送, 读取爱用图权重 } from '../表情包限流'
import { 表情爱用图配置, 表情关系阶段顺序 } from '../../config/表情包配置'
import type { 表情包条目 } from '../表情包库'
import type { AIYinQingShuRu, DirectorCeLue, DuiHuaLiShiXiang } from '../../types'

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
    ...gengDuo,
  } as unknown as 表情包条目
}

function 文(faSongZhe: 'yonghu' | 'jiaose', neiRong: string, id = `${faSongZhe}-${neiRong.length}`): DuiHuaLiShiXiang {
  return {
    id,
    fa_song_zhe_lei_xing: faSongZhe,
    fa_song_zhe_ming: 'x',
    nei_rong: neiRong,
    shi_jian: '00:00',
    lei_xing: 'wenben',
  } as unknown as DuiHuaLiShiXiang
}

function 输入(gengDuo: Record<string, unknown> = {}): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: { nian_ling: 24, ie_lei_xing: 'E', re_shen_lei_xing: '快热' },
    hao_gan_du: { guan_xi_jie_duan: '暧昧', zong_fen: 500 },
    dui_hua_li_shi: [],
    yong_hu_xin_xiao_xi: '今天挺开心的',
    shi_fou_di_yi_lun: false,
    tu_pian_shou_quan: false,
    ...gengDuo,
  } as unknown as AIYinQingShuRu
}

function 策(gengDuo: Record<string, unknown> = {}): DirectorCeLue {
  return { biao_qing_yi_tu: '闲聊', qing_gan_fen_xi: '平静', ...gengDuo } as unknown as DirectorCeLue
}

function 决策(gengDuo: Partial<BiaoQingZaiTiJueCe> = {}): BiaoQingZaiTiJueCe {
  return {
    geiHouXuan: true,
    yuanYin: '放行',
    yunXuFengGe: ['黄脸', '祝福', '日常', '梗图'],
    guanXiJieDuanXuHao: 6,
    nianLingDang: '青年',
    qiWangJianGeLunShu: 12,
    shangCiFaTuLunShu: null,
    quXiang: '正常',
    renSheQiZhi: ['通用'],
    yong_hu_xin_xiao_xi: '哈哈哈笑死',
    faTuQuanZhong: 1.6,
    gangFaGuoTu: false,
    du: 0.5,
    duFenXi: { jieDuanFen: 0.667, siWeiFen: 0, xingWeiFen: 0.5 },
    lengChangZhi: 0,
    yunXuQingXu: null,
    renSheZhongZiJian: '',
    ...gengDuo,
  }
}

function 筛选参数(gengDuo: Partial<ShaiXuanCanShu> = {}): ShaiXuanCanShu {
  return {
    yunXuFengGe: ['黄脸', '祝福', '日常', '梗图'],
    guanXiJieDuanXuHao: 6,
    renSheQiZhi: ['通用'],
    yiTu: '',
    zuiJinDuanMing: [],
    ...gengDuo,
  }
}

describe('第一层：关系与场合', () => {
  it('关系未到时不给候选', () => {
    const 冷 = panDuanBiaoQingZaiTi(输入({ hao_gan_du: { guan_xi_jie_duan: '冷淡' } }), 策())
    expect(冷.geiHouXuan).toBe(false)
    expect(冷.yuanYin).toBe('关系未到')
  })

  it('正经事不给候选，玩笑说法不误伤', () => {
    const 正经 = panDuanBiaoQingChangHe(
      输入({ yong_hu_xin_xiao_xi: '我明天要面试了，有点紧张' }),
      策(),
      new Date(2026, 11, 4, 14, 0, 0),
    )
    expect(正经.yunXu).toBe(false)
    expect(正经.yuanYin).toBe('正经事')
    const 玩笑 = panDuanBiaoQingChangHe(
      输入({ yong_hu_xin_xiao_xi: '面试？我随便说说的玩笑' }),
      策(),
      new Date(2026, 11, 4, 14, 0, 0),
    )
    expect(玩笑.yunXu).toBe(true)
  })

  it('深夜倾诉不给候选，白天同一句话放行', () => {
    const 深夜 = panDuanBiaoQingChangHe(
      输入({ yong_hu_xin_xiao_xi: '我跟你说个事，我最近心里挺乱的' }),
      策(),
      new Date(2026, 11, 4, 23, 30, 0),
    )
    expect(深夜.yunXu).toBe(false)
    expect(深夜.yuanYin).toBe('深夜倾诉')
    const 白天 = panDuanBiaoQingChangHe(
      输入({ yong_hu_xin_xiao_xi: '我跟你说个事，我最近心里挺乱的' }),
      策(),
      new Date(2026, 11, 4, 12, 0, 0),
    )
    expect(白天.yunXu).toBe(true)
  })

  it('深夜普通闲聊照发，不压成倾诉', () => {
    const 放行 = panDuanBiaoQingChangHe(输入({ yong_hu_xin_xiao_xi: '今天挺开心的' }), 策(), new Date(2026, 11, 4, 23, 30, 0))
    expect(放行.yunXu).toBe(true)
  })
})

describe('第二层：情绪', () => {
  it('强负面不发，也不拿安慰图凑数', () => {
    const 强 = panDuanBiaoQingZaiTi(
      输入({ yong_hu_xin_xiao_xi: '我今天特别难受，什么都提不起劲' }),
      策({ qing_gan_fen_xi: '对方情绪很低落', qing_gan_nong_du: 82 }),
    )
    expect(强.geiHouXuan).toBe(false)
    expect(强.yuanYin).toBe('强负面')
    expect(强.yunXuQingXu).toBe(null)
  })

  it('轻难过只放开安慰类，别的图不进来', () => {
    const 轻 = panDuanBiaoQingChangHe(
      输入({ yong_hu_xin_xiao_xi: '我有点不太开心' }),
      策(),
      new Date(2026, 11, 4, 14, 0, 0),
    )
    expect(轻.yunXu).toBe(true)
    expect(轻.yunXuQingXu).toEqual(['安慰'])
    const 条目 = [
      造条目('抱抱', { qingXuBiaoQian: '安慰' }),
      造条目('大笑', { qingXuBiaoQian: '好笑' }),
    ]
    expect(取允许集(条目, 筛选参数({ yunXuQingXu: 轻.yunXuQingXu })).map((x) => x.duanMing)).toEqual([
      '抱抱',
    ])
  })

  it('正向情绪任何强度都放行', () => {
    const 高 = panDuanBiaoQingChangHe(
      输入({ yong_hu_xin_xiao_xi: '我今天升职了！！！' }),
      策({ qing_gan_fen_xi: '极度兴奋', qing_gan_nong_du: 95 }),
      new Date(2026, 11, 4, 14, 0, 0),
    )
    expect(高.yunXu).toBe(true)
  })
})

describe('第三层：允许抽不到（no_match）', () => {
  function 抽签(id: string, yiTu = '闲聊') {
    return panDuanFaTu(
      输入({ dui_hua_li_shi: [文('yonghu', '普通一句话', id)] }),
      策({ biao_qing_yi_tu: yiTu }),
      决策({ faTuQuanZhong: 1.6 }),
    )
  }

  it('抽签命中就发，未命中就是 no_match，不是异常也不是硬性不发', () => {
    const 结果 = Array.from({ length: 400 }, (_, xu) => 抽签(`k-${xu}`))
    expect(结果.some((xiang) => xiang.fa)).toBe(true)
    expect(结果.some((xiang) => !xiang.fa)).toBe(true)
    const 未中 = 结果.find((xiang) => !xiang.fa)
    expect(未中?.yuanYin).toBe('no_match')
    const 命中 = 结果.find((xiang) => xiang.fa)
    expect(命中?.yuanYin).toBe('判定发图')
  })

  it('同一轮同一句判定稳定，不抖动', () => {
    expect(抽签('stable-id')).toEqual(抽签('stable-id'))
  })

  it('命中率随权重单调上升，权重为 0 时一律不发', () => {
    function 命中率(quanZhong: number): number {
      let 命中 = 0
      for (let xu = 0; xu < 200; xu += 1) {
        if (panDuanFaTu(输入({ dui_hua_li_shi: [文('yonghu', '普通一句话', `r-${xu}`)] }), 策(), 决策({ faTuQuanZhong: quanZhong })).fa) 命中 += 1
      }
      return 命中 / 200
    }
    expect(命中率(0.2)).toBeLessThan(命中率(1.0))
    expect(命中率(1.0)).toBeLessThan(命中率(1.8))
    expect(命中率(0)).toBe(0)
  })
})

describe('度 = 关系阶段 + 四维 + 近期行为信号（带记忆）', () => {
  const 平静信号 = 推导近期行为信号([文('yonghu', '今天在公司被夸了，心情挺好'), 文('jiaose', '真的吗')])

  it('关系阶段升高，度单调上升', () => {
    const 分 = 表情关系阶段顺序.map((_, 序) => 计算表情度({ jieDuanXuHao: 序, xinHao: 平静信号 }).du)
    for (let 序 = 1; 序 < 分.length; 序 += 1) expect(分[序]).toBeGreaterThanOrEqual(分[序 - 1])
    expect(分[分.length - 1]).toBeGreaterThan(分[0])
  })

  it('四维越高，度越高', () => {
    const 低 = 计算表情度({ jieDuanXuHao: 6, xinRenDu: 0, qinMiDu: 0, quWeiDu: 0, guanHuaiDu: 0, xinHao: 平静信号 }).du
    const 高 = 计算表情度({ jieDuanXuHao: 6, xinRenDu: 90, qinMiDu: 90, quWeiDu: 90, guanHuaiDu: 90, xinHao: 平静信号 }).du
    expect(高).toBeGreaterThan(低)
  })

  it('她回得短、开始回避话题时，度明显掉下来', () => {
    const 热 = 推导近期行为信号([
      文('yonghu', '我今天想跟你多说两句，你最近怎么样呀'),
      文('jiaose', '挺好的'),
      文('yonghu', '那你有没有想我，我今天一直在想你'),
      文('jiaose', '嗯'),
    ])
    const 冷 = 推导近期行为信号([
      文('yonghu', '我今天想跟你多说两句，你最近怎么样呀'),
      文('yonghu', '算了，不想聊这个，换个话题吧'),
      文('yonghu', '嗯'),
    ])
    expect(冷.huiBi).toBe(true)
    expect(冷.changDuQuShi).toBeLessThanOrEqual(热.changDuQuShi)
    expect(计算表情度({ jieDuanXuHao: 6, xinHao: 冷 }).du).toBeLessThan(
      计算表情度({ jieDuanXuHao: 6, xinHao: 热 }).du,
    )
  })

  it('冷场之后慢慢回升，不会一轮重置', () => {
    let 冷场值 = 推演冷场值(0, true, 0)
    冷场值 = 推演冷场值(冷场值, true, 0)
    expect(冷场值).toBeGreaterThan(0.5)
    const 回升序列 = [冷场值]
    for (let 轮 = 0; 轮 < 4; 轮 += 1) {
      冷场值 = 推演冷场值(冷场值, false, 0)
      回升序列.push(冷场值)
    }
    for (let 轮 = 1; 轮 < 回升序列.length; 轮 += 1) {
      expect(回升序列[轮]).toBeLessThan(回升序列[轮 - 1])
    }
    expect(回升序列[1]).toBeGreaterThan(0)
    expect(回升序列[回升序列.length - 1]).toBe(0)
    const 度序列 = 回升序列.map((值) => 计算表情度({ jieDuanXuHao: 6, xinHao: 平静信号, lengChangZhi: 值 }).du)
    for (let 轮 = 1; 轮 < 度序列.length; 轮 += 1) expect(度序列[轮]).toBeGreaterThanOrEqual(度序列[轮 - 1])
  })
})

describe('她爱用那几张：人设播种 + 累加 + 衰减', () => {
  const 库 = [
    造条目('狗头', { fengGe: '梗图' }),
    造条目('捂脸', { fengGe: '黄脸' }),
    造条目('晚安兔', { fengGe: '日常' }),
    造条目('玫瑰', { fengGe: '祝福' }),
    造条目('猫猫', { fengGe: '日常' }),
  ]

  it('按人设播种：同人设稳定，换人设换一批', () => {
    const 甲 = 推导人设种子键({ nian_ling: 24, ie_lei_xing: 'E', xing_ge: '沙雕搞怪，爱整活' })
    const 乙 = 推导人设种子键({ nian_ling: 65, ie_lei_xing: 'I', xing_ge: '温柔体贴，安静' })
    const 甲种 = 挑选爱用图种子(库, 甲, 3)
    expect(甲种).toEqual(挑选爱用图种子(库, 甲, 3))
    expect(甲种).toHaveLength(3)
    expect(挑选爱用图种子(库, 乙, 3)).not.toEqual(甲种)
  })

  it('每发一次累加，超过半衰期后衰减回基础值', () => {
    let 权重: number = 表情爱用图配置.jiChuQuanZhong
    for (let 次 = 0; 次 < 4; 次 += 1) 权重 = 累加爱用图权重(权重, 0)
    expect(权重).toBeGreaterThan(表情爱用图配置.jiChuQuanZhong)
    expect(衰减爱用图权重(权重, 表情爱用图配置.banShuaiHaoMiao)).toBeLessThan(权重)
    expect(衰减爱用图权重(权重, 表情爱用图配置.banShuaiHaoMiao * 10)).toBeCloseTo(
      表情爱用图配置.jiChuQuanZhong,
      2,
    )
  })

  it('同一张连发多次后权重下降，不会被刷成唯一一张', async () => {
    清空进程内记录('u-连发', 'j-连发')
    const 序列: number[] = []
    for (let 次 = 0; 次 < 5; 次 += 1) {
      await 登记爱用图发送('u-连发', 'j-连发', '狗头')
      序列.push(读取爱用图权重('u-连发', 'j-连发').get('狗头') ?? 0)
    }
    for (let 次 = 1; 次 < 序列.length; 次 += 1) expect(序列[次]).toBeLessThan(序列[次 - 1])
    expect(读取爱用图权重('u-连发', 'j-连发').size).toBe(1)
    清空进程内记录('u-连发', 'j-连发')
  })

  it('爱用图偏好系数：没数据是 1，用得越勤间隔越短', () => {
    expect(计算爱用图偏好系数(new Map())).toBe(1)
    const 重 = 计算爱用图偏好系数(new Map([['a', 2.4], ['b', 2.0]]))
    const 轻 = 计算爱用图偏好系数(new Map([['a', 1.1], ['b', 1.0]]))
    expect(重).toBeLessThan(轻)
    expect(轻).toBeLessThanOrEqual(1)
  })
})

describe('关系门槛单调性：玩家关系阶段升高，可发图集合只增不减', () => {
  const 素材 = [
    造条目('大众-冷淡', { guanXiJieDuanXiaXian: 0 }),
    造条目('大众-认识', { guanXiJieDuanXiaXian: 2 }),
    造条目('大众-熟悉', { guanXiJieDuanXiaXian: 3 }),
    造条目('亚文化-熟悉', { quanCengMenKan: '亚文化', guanXiJieDuanXiaXian: 3 }),
    造条目('大众-暧昧', { guanXiJieDuanXiaXian: 6 }),
    造条目('深度梗-热恋', { quanCengMenKan: '深度梗', guanXiJieDuanXiaXian: 8 }),
  ]

  function 各档(额外: Partial<ShaiXuanCanShu> = {}): Set<string>[] {
    return 表情关系阶段顺序.map(
      (_, 序) =>
        new Set(
          取允许集(
            素材,
            筛选参数({
              guanXiJieDuanXuHao: 序,
              shiDuanChangShi: 取表情时段常识(new Date(2026, 11, 4, 12, 0, 0)),
              ...额外,
            }),
          ).map((xiang) => xiang.duanMing),
        ),
    )
  }

  it('后一档必须包含前一档，且数量不减少', () => {
    const 档 = 各档()
    for (let 序 = 1; 序 < 档.length; 序 += 1) {
      for (const 短名 of 档[序 - 1]) expect(档[序].has(短名)).toBe(true)
      expect(档[序].size).toBeGreaterThanOrEqual(档[序 - 1].size)
    }
  })

  it('加了情绪白名单与爱用图权重也不破坏单调性（新轴按同一阶段求交）', () => {
    const 档 = 各档({
      yunXuQingXu: ['好笑'],
      aiYongTuQuanZhong: new Map([
        ['大众-认识', 1.8],
        ['深度梗-热恋', 0.6],
      ]),
    })
    for (let 序 = 1; 序 < 档.length; 序 += 1) {
      for (const 短名 of 档[序 - 1]) expect(档[序].has(短名)).toBe(true)
    }
  })

  it('时段冲突与重复抑制是减分不是禁止，不参与关系门槛', () => {
    const 中午 = 取表情时段常识(new Date(2026, 11, 4, 12, 0, 0))
    const 晚安图 = 造条目('只适合睡前', { shiYongChangJing: '睡前互道晚安', guanXiJieDuanXiaXian: 2 })
    const 允许 = 取允许集([晚安图], 筛选参数({ shiDuanChangShi: 中午 }))
    expect(允许.map((x) => x.duanMing)).toEqual(['只适合睡前'])
    const 排 = 打分排序(
      [
        { tiaoMu: 晚安图, juLi: 0.1 },
        { tiaoMu: 造条目('中午合适的', { shiYongChangJing: '中午闲聊' }), juLi: 0.4 },
      ],
      筛选参数({ shiDuanChangShi: 中午 }),
    )
    expect(排.map((x) => x.duanMing)).toEqual(['中午合适的', '只适合睡前'])
  })
})

describe('标注重判后的数据形态能接得上（字段不变）', () => {
  it('情绪标签不认识的图不会被误判成安慰，也不会让筛选崩', () => {
    const 脏 = [造条目('标签乱写', { qingXuBiaoQian: '笑死到打鸣' })]
    expect(() => 取允许集(脏, 筛选参数())).not.toThrow()
    expect(取允许集(脏, 筛选参数()).map((x) => x.duanMing)).toEqual(['标签乱写'])
    expect(取允许集(脏, 筛选参数({ yunXuQingXu: ['安慰'] }))).toEqual([])
  })

  it('关系下限是数字或脏值时能归一，脏值按最严档处理，不炸也不放宽', () => {
    expect(规范关系阶段下限(6)).toBe(6)
    expect(规范关系阶段下限('熟悉')).toBe(3)
    expect(规范关系阶段下限('暧昧吧')).toBe(表情关系阶段顺序.length - 1)
    expect(规范关系阶段下限(undefined)).toBe(0)
    expect(规范关系阶段下限(999)).toBe(表情关系阶段顺序.length - 1)
    const 过渡 = 造条目('过渡图', { guanXiJieDuanXiaXian: 规范关系阶段下限('暧昧吧') })
    expect(取允许集([过渡], 筛选参数({ guanXiJieDuanXuHao: 8 }))).toEqual([])
    expect(取允许集([过渡], 筛选参数({ guanXiJieDuanXuHao: 9 }))).toHaveLength(1)
  })

  it('字段没变：只靠 短名/描述/情绪/场景 也能走完筛选与候选块', () => {
    const 条目 = [造条目('笑哭', { miaoShu: '笑哭的脸', shiYongChangJing: '接梗' })]
    const 允许 = 取允许集(条目, 筛选参数())
    expect(允许).toHaveLength(1)
    expect(打分排序([{ tiaoMu: 允许[0], juLi: 0.2 }], 筛选参数()).map((x) => x.duanMing)).toEqual([
      '笑哭',
    ])
  })
})
