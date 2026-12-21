import { describe, expect, it } from 'vitest'
import { gouJianWriterPrompt, gouJianDirectorPrompt } from '../Prompt构建器'
import type { AIYinQingShuRu } from '../../types'

function zuZhuangShuRu(jiYiZhaiYao?: string): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      ming_zi: '陈雨桐',
      wei_xin_ming: '小懒猫',
      xing_bie: 'nv',
      mbti_lei_xing: 'INFP',
      ie_lei_xing: 'I',
      re_shen_lei_xing: '慢热',
      nian_ling: 20,
      shen_fen: '大学生',
      wai_mao: '长发温柔',
      xing_ge: '安静内向',
      bei_jing_gu_shi: '来自杭州的大学生',
      xi_hao: ['阅读'],
      yan_yu_feng_ge: '轻声细语',
      xing_wei_te_dian: '',
      tou_xiang: '🌙',
      xi_huan_de_lei_xing: '温柔的人',
      jia_ting_bei_jing: '独生女',
      qing_gan_jing_li: '没谈过恋爱',
      shi_fou_zha_xing: false,
      shi_jie_xin_xi: { cheng_shi: '杭州' },
      ba_da_mo_kuai: {
        ji_ben_xin_xi: '', wai_mao: '', xing_ge: '', bei_jing: '', yan_yu: '', xing_wei: '', guan_xi: '', xi_tong_ti_shi: '',
      },
    },
    hao_gan_du: { xin_ren_du: 100, qin_mi_du: 100, qu_wei_du: 100, guan_huai_du: 100, zong_fen: 400, guan_xi_jie_duan: 'renShi' },
    dui_hua_li_shi: [
      { id: 'm-1', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '对方', nei_rong: '今天好累啊', shi_jian: '12:00', yi_che_hui: false },
    ],
    yong_hu_xin_xiao_xi: '今天好累啊',
    tu_pian_shou_quan: false,
    shi_fou_di_yi_lun: false,
    ...(jiYiZhaiYao ? { ji_yi_zhai_yao: jiYiZhaiYao } : {}),
  } as AIYinQingShuRu
}

const ZhaiYaoWenBen = '【此前记住的】他下周三要去出差'

describe('记忆摘要注入', () => {
  it('有摘要就同时注入 Writer 与 Director 提示词，摘要与最近消息并存', () => {
    const writerTiShi = gouJianWriterPrompt(zuZhuangShuRu(ZhaiYaoWenBen))
    expect(writerTiShi).toContain(ZhaiYaoWenBen)
    expect(writerTiShi).toContain('今天好累啊')
    const directorTiShi = gouJianDirectorPrompt(zuZhuangShuRu(ZhaiYaoWenBen))
    expect(directorTiShi).toContain(ZhaiYaoWenBen)
  })

  it('压缩后的分段摘要与最近原文同轮进上下文，最近原话不被摘要吞掉', () => {
    const shuRu = zuZhuangShuRu([
      '【此前记住的】',
      '【关系进展】已经在一起了',
      '【约定与时间点】下周三一起吃饭',
    ].join('\n'))
    shuRu.dui_hua_li_shi = [
      { id: 'm-1', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '对方', nei_rong: '很久以前说好的事', shi_jian: '11:00', yi_che_hui: false },
      { id: 'm-2', fa_song_zhe_lei_xing: 'jiaose', fa_song_zhe_ming: '陈雨桐', nei_rong: '刚刚说的原话还在窗口里', shi_jian: '12:00', yi_che_hui: false },
      { id: 'm-3', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '对方', nei_rong: '这条是最新发来的', shi_jian: '12:01', yi_che_hui: false },
    ]
    shuRu.benLunJiaoDianId = 'm-3'

    const writerTiShi = gouJianWriterPrompt(shuRu)
    expect(writerTiShi).toContain('【约定与时间点】下周三一起吃饭')
    expect(writerTiShi).toContain('刚刚说的原话还在窗口里')
    expect(writerTiShi.indexOf('【约定与时间点】下周三一起吃饭')).toBeLessThan(writerTiShi.indexOf('刚刚说的原话还在窗口里'))
    expect(gouJianDirectorPrompt(shuRu)).toContain('【关系进展】已经在一起了')
  })

  it('没有摘要时不出现记忆段，历史层照常', () => {
    const tiShi = gouJianWriterPrompt(zuZhuangShuRu())
    expect(tiShi).toContain('【刚才聊了什么】')
    expect(tiShi).toContain('今天好累啊')
    expect(tiShi).not.toContain('【此前记住的】')
  })
})
