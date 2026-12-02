import { describe, expect, it } from 'vitest'
import { 取允许集, 打分排序 } from '../表情包筛选'
import { 表情关系阶段顺序, 表情阶段宽松风格 } from '../../config/表情包配置'
import type { 表情包条目 } from '../表情包库'

function 造条目(duanMing: string, gengDuo: Partial<表情包条目> = {}): 表情包条目 {
  return {
    duanMing,
    miaoShu: `${duanMing} 的描述`,
    qingXuBiaoQian: '好笑',
    shiYongChangJing: '接梗',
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

const 冷淡 = 表情关系阶段顺序.indexOf('冷淡')
const 认识 = 表情关系阶段顺序.indexOf('认识')
const 热恋 = 表情关系阶段顺序.indexOf('热恋')

function 参数(gengDuo: Partial<Parameters<typeof 取允许集>[1]> = {}) {
  return {
    yunXuFengGe: ['黄脸', '祝福', '日常', '梗图'],
    guanXiJieDuanXuHao: 认识,
    renSheQiZhi: ['通用'],
    yiTu: '',
    zuiJinDuanMing: [],
    ...gengDuo,
  }
}

describe('取允许集', () => {
  it('阶段宽松开关打开后，低风险风格在冷淡阶段也能进允许集', () => {
    const 全集 = [
      造条目('黄脸笑', { fengGe: '黄脸', guanXiJieDuanXiaXian: 3, quanCengMenKan: '大众' }),
      造条目('梗图笑', { fengGe: '梗图', guanXiJieDuanXiaXian: 3, quanCengMenKan: '大众' }),
      造条目('亚文化笑', { fengGe: '黄脸', guanXiJieDuanXiaXian: 3, quanCengMenKan: '亚文化' }),
    ]
    expect(取允许集(全集, 参数({ guanXiJieDuanXuHao: 冷淡, yunXuFengGe: [] }))).toEqual([])
    const 宽Song = 表情阶段宽松风格 as string[]
    const 原值 = [...宽Song]
    try {
      宽Song.push('黄脸')
      const 宽松 = 取允许集(全集, 参数({ guanXiJieDuanXuHao: 冷淡, yunXuFengGe: ['黄脸'] }))
      expect(宽松.map((xiang) => xiang.duanMing)).toEqual(['黄脸笑'])
    } finally {
      宽Song.length = 0
      宽Song.push(...原值)
    }
  })

  it('关系下限没到的梗图在冷淡阶段被挡掉', () => {
    const ji = 取允许集([造条目('越级梗图', { fengGe: '梗图', guanXiJieDuanXiaXian: 熟悉序() })], 参数({ guanXiJieDuanXuHao: 冷淡 }))
    expect(ji).toEqual([])
  })

  it('风格白名单外的条目被挡掉', () => {
    const ji = 取允许集([造条目('梗图一', { fengGe: '梗图' })], 参数({ yunXuFengGe: ['日常'] }))
    expect(ji).toEqual([])
  })

  it('圈层门槛没到阶段时亚文化被挡掉', () => {
    const ji = 取允许集(
      [造条目('亚文化一', { quanCengMenKan: '亚文化', renSheQiZhi: ['沙雕搞怪'] })],
      参数({ guanXiJieDuanXuHao: 冷淡, renSheQiZhi: ['沙雕搞怪'], yunXuFengGe: ['梗图'] }),
    )
    expect(ji).toEqual([])
  })

  it('人设气质不匹配时挡掉，通用气质一律放行', () => {
    const zhuanShu = 造条目('专属一', { renSheQiZhi: ['温柔治愈'], quanCengMenKan: '大众' })
    const tongYong = 造条目('通用一', { renSheQiZhi: ['通用'] })
    expect(取允许集([zhuanShu], 参数({ renSheQiZhi: ['沙雕搞怪'] }))).toEqual([])
    expect(取允许集([zhuanShu], 参数({ renSheQiZhi: ['温柔治愈'] }))).toHaveLength(1)
    expect(取允许集([tongYong], 参数({ renSheQiZhi: ['沙雕搞怪'] }))).toHaveLength(1)
  })

  it('停用条目与最近发过的条目都被排除', () => {
    const ji = 取允许集(
      [造条目('停用一', { qiYong: false }), 造条目('刚发过')],
      参数({ zuiJinDuanMing: ['刚发过'] }),
    )
    expect(ji).toEqual([])
  })

  it('热恋阶段能放行深度梗，冷淡阶段不能', () => {
    const shenDu = 造条目('深度梗一', { quanCengMenKan: '深度梗', renSheQiZhi: ['沙雕搞怪'] })
    expect(取允许集([shenDu], 参数({ guanXiJieDuanXuHao: 冷淡, renSheQiZhi: ['沙雕搞怪'] }))).toEqual([])
    expect(取允许集([shenDu], 参数({ guanXiJieDuanXuHao: 热恋, renSheQiZhi: ['沙雕搞怪'] }))).toHaveLength(1)
  })
})

describe('打分排序', () => {
  it('向量更近的排在前面', () => {
    const pai = 打分排序(
      [
        { tiaoMu: 造条目('远图'), juLi: 0.5 },
        { tiaoMu: 造条目('近图'), juLi: 0.1 },
      ],
      参数(),
    )
    expect(pai.map((xiang) => xiang.duanMing)).toEqual(['近图', '远图'])
  })

  it('意图与情绪标签一致时加分，能压过略近的无关图', () => {
    const pai = 打分排序(
      [
        { tiaoMu: 造条目('近但无关', { qingXuBiaoQian: '生气' }), juLi: 0.30 },
        { tiaoMu: 造条目('远但同情绪', { qingXuBiaoQian: '好笑' }), juLi: 0.36 },
      ],
      参数({ yiTu: '好笑' }),
    )
    expect(pai[0].duanMing).toBe('远但同情绪')
  })

  it('最近发过的图在允许集阶段就被排除，不会进入打分', () => {
    const quanBu = [造条目('刚发过'), 造条目('没发过')]
    const yunXu = 取允许集(quanBu, 参数({ zuiJinDuanMing: ['刚发过'] }))
    expect(yunXu.map((xiang) => xiang.duanMing)).toEqual(['没发过'])
  })

  it('空输入返回空数组', () => {
    expect(打分排序([], 参数())).toEqual([])
  })
})

function 熟悉序(): number {
  return 表情关系阶段顺序.indexOf('熟悉')
}
