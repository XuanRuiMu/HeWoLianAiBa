import { describe, expect, it } from 'vitest'
import type { DuiHuaLiShiXiang } from '../../types'
import { CheHuiXinXiZhuRuJiLv, ZaiTiBiaoJiShuoMing, gouJianBenLunCheHuiShiShi, zhanShiXiaoXiZhengWen } from '../对话渲染'

function 造撤回消息(buFen: Partial<DuiHuaLiShiXiang> = {}): DuiHuaLiShiXiang {
  return {
    id: 'w-1',
    fa_song_zhe_lei_xing: 'yonghu',
    fa_song_zhe_ming: '对方',
    nei_rong: '对方撤回了一条消息',
    shi_jian: '12:00',
    yi_che_hui: true,
    yuanShiNeiRong: '其实我今天很难受',
    ...buFen,
  }
}

const liShi: DuiHuaLiShiXiang[] = [
  {
    id: 'r-0',
    fa_song_zhe_lei_xing: 'jiaose',
    fa_song_zhe_ming: '糖糖',
    nei_rong: '你怎么啦',
    shi_jian: '11:58',
  },
  造撤回消息(),
]

describe('Y5 撤回事实层：可见性给足，不替 AI 下结论', () => {
  it('事实层同时给出撤回状态与撤回前原文', () => {
    const shiShi = gouJianBenLunCheHuiShiShi(liShi, 'w-1')
    expect(shiShi).toContain('其实我今天很难受')
    expect(shiShi).toContain('已经撤回')
  })

  it('事实层把决定权留给 AI，不写“不要回复”这类结论', () => {
    const shiShi = gouJianBenLunCheHuiShiShi(liShi, 'w-1')
    expect(shiShi).toContain('由你自己判断')
    expect(shiShi).not.toContain('不要回复')
    expect(shiShi).not.toContain('别回')
    expect(shiShi).not.toContain('不许回')
  })

  it('撤回的是语音时事实层给秒数与“听不出内容”，不给假原文', () => {
    const shiShi = gouJianBenLunCheHuiShiShi(
      [
        {
          id: 'w-v',
          fa_song_zhe_lei_xing: 'yonghu',
          fa_song_zhe_ming: '对方',
          nei_rong: '',
          shi_jian: '12:00',
          yi_che_hui: true,
          yuanShiNeiRong: null,
          meiTiLeiBie: 'yuyin',
          meiTiShiChangHaoMiao: 7000,
        },
      ],
      'w-v',
    )
    expect(shiShi).toContain('7秒')
    expect(shiShi).toContain('听不出具体内容')
    expect(shiShi).not.toContain('原文是')
  })

  it('没有撤回时事实层为空，不给提示词加噪声', () => {
    expect(gouJianBenLunCheHuiShiShi([{ ...liShi[0] }], 'r-0')).toBe('')
  })
})

describe('Y5 撤回纪律文案：只管出站，不否认可见性', () => {
  it('明说原文已看到，只把不提与不逐字复述写成倾向', () => {
    expect(CheHuiXinXiZhuRuJiLv).toContain('原文你确实看到了')
    expect(CheHuiXinXiZhuRuJiLv).toContain('不主动提、不逐字复述')
    expect(CheHuiXinXiZhuRuJiLv).toContain('不把撤回本身当话题去追问')
  })

  it('不写“你没看到原文”“别猜”，也不把撤回当成不能回应的消息', () => {
    expect(CheHuiXinXiZhuRuJiLv).not.toContain('原文你没有看到')
    expect(CheHuiXinXiZhuRuJiLv).not.toContain('别猜')
    expect(CheHuiXinXiZhuRuJiLv).not.toContain('不要回复')
    expect(CheHuiXinXiZhuRuJiLv).not.toContain('绝不能把它当成正常消息来回答')
    expect(CheHuiXinXiZhuRuJiLv).not.toContain('不是一条等你回应的正常消息')
    expect(CheHuiXinXiZhuRuJiLv).toContain('照样是这一轮你可以处理的一条消息')
    expect(CheHuiXinXiZhuRuJiLv).toContain('按你自己这会儿的状态和人设来定')
  })

  it('载体标记说明与撤回纪律同源，避免两处口径打架', () => {
    expect(ZaiTiBiaoJiShuoMing).toContain(CheHuiXinXiZhuRuJiLv)
  })
})

describe('Y5 统一渲染入口：三要素齐全', () => {
  it('文本撤回：撤回标记 + 原文', () => {
    expect(zhanShiXiaoXiZhengWen(造撤回消息())).toBe('（已撤回）其实我今天很难受')
  })

  it('语音撤回：秒数 + 无法辨认 + 撤回标记，三者同现', () => {
    const jieGuo = zhanShiXiaoXiZhengWen(
      造撤回消息({ nei_rong: '', yuanShiNeiRong: null, meiTiLeiBie: 'yuyin', meiTiShiChangHaoMiao: 5000 }),
    )
    expect(jieGuo).toContain('5秒')
    expect(jieGuo).toContain('无法识别具体内容')
    expect(jieGuo).toContain('（已撤回）')
  })

  it('图片撤回：载体 + 撤回标记', () => {
    const jieGuo = zhanShiXiaoXiZhengWen(造撤回消息({ nei_rong: '', yuanShiNeiRong: null, meiTiLeiBie: 'tupian' }))
    expect(jieGuo).toContain('图片')
    expect(jieGuo).toContain('（已撤回）')
  })

  it('只在历史里撤回、没有后续新消息时，这条仍能被单独渲染出来', () => {
    const jieGuo = zhanShiXiaoXiZhengWen(造撤回消息())
    expect(jieGuo.trim()).not.toBe('')
    expect(jieGuo).toContain('（已撤回）')
  })
})
