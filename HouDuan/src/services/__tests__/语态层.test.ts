import { describe, it, expect, vi } from 'vitest'
import { gouJianYuTaiCeng } from '../语态层'
import * as 语态控制器 from '../语态控制器'
import { quYuTaiZhiLing } from '../语态控制器'
import { gouJianWriterPrompt } from '../Prompt构建器'
import { 构建Writer提示块 } from '../Prompt构建器'
import type { AIYinQingShuRu } from '../../types'

function 造输入(追加: Record<string, unknown> = {}): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: {
      wei_xin_ming: '林知夏', mbti_lei_xing: 'INTP', shen_fen: '大学生', shi_fou_zha_xing: false,
      xing_bie: 'nv', nian_ling: 22, cheng_shi: '杭州', zhi_ye: '学生', xing_ge_biao_qian: [],
      xi_hao: ['手账', '看科普'],
      shi_jie_xin_xi: { zuo_xi_gui_lv: '熬夜冠军但白天困', xian_shang_ai_hao: '刷短视频' },
      ai_hao: [], shuo_hua_feng_ge: '简短', bao_lu_fang_shi: '', hua_shu: [], bei_jing_gu_shi: '', tou_xiang_url: '',
    },
    hao_gan_du: { xin_ren_du: 150, qin_mi_du: 110, qu_wei_du: 90, guan_huai_du: 80, zong_fen: 430, guan_xi_jie_duan: '熟悉' },
    dui_hua_li_shi: [],
    yong_hu_xin_xiao_xi: '今天加班到八点 饿得不行',
    shi_fou_di_yi_lun: false,
    tu_pian_shou_quan: false,
    ...追加,
  } as unknown as AIYinQingShuRu
}

describe('语态层', () => {
  it('有用户消息时给出在忙与语态指令', () => {
    const 块 = gouJianYuTaiCeng(造输入(), () => 0.5)
    expect(块).toContain('【你最近在忙】')
    expect(块).toContain('【这一轮你就这样回】')
    expect(块).toContain('【别复读】')
  })

  it('没有用户消息（角色主动发）时不插语态', () => {
    expect(gouJianYuTaiCeng(造输入({ yong_hu_xin_xiao_xi: '' }))).toBe('')
  })

  it('对方表白时必须回应这件事本身', () => {
    const 块 = gouJianYuTaiCeng(造输入({ yong_hu_xin_xiao_xi: '林知夏 我喜欢你 咱俩在一起吧' }), () => 0.5)
    expect(块).toContain('【这一刻你躲不掉】')
    expect(块).toContain('明确的回应')
  })

  it('普通消息不触发表白约束', () => {
    expect(gouJianYuTaiCeng(造输入(), () => 0.5)).not.toContain('【这一刻你躲不掉】')
  })

  it('同一角色的在忙跨轮稳定', () => {
    const 取忙 = (块: string) => 块.split('【你最近在忙】')[1].split('【这一轮你就这样回】')[0]
    const 甲 = gouJianYuTaiCeng(造输入(), () => 0.1)
    const 乙 = gouJianYuTaiCeng(造输入({ yong_hu_xin_xiao_xi: '周末一般你都在干嘛' }), () => 0.9)
    expect(取忙(甲)).toBe(取忙(乙))
  })

  it('说过的那件事不再出现在在忙里', () => {
    const 首轮 = gouJianYuTaiCeng(造输入(), () => 0.5)
    const 待办 = 首轮.split('【你最近在忙】')[1].split('\n')[1].split('；')
    const 二轮 = gouJianYuTaiCeng(
      造输入({ dui_hua_li_shi: [{ fa_song_zhe_lei_xing: 'jiaose', nei_rong: 待办[0], fa_song_zhe_ming: '她' }] }),
      () => 0.5,
    )
    expect(二轮).not.toContain(待办[0])
  })

  it('在忙的事项来自角色人设，不来自通用随机池', () => {
    const 块 = gouJianYuTaiCeng(造输入(), () => 0.5)
    const 在忙 = 块.split('【你最近在忙】')[1].split('【这一轮你就这样回】')[0]
    expect(在忙).toContain('手账')
    expect(在忙).toContain('看科普')
    expect(在忙).toContain('熬夜冠军但白天困')
    expect(在忙).toContain('刷短视频')
    expect(在忙).not.toContain('社团招新')
    expect(在忙).not.toContain('洗牙')
  })

  it('对方在直接问你一件事时强制接内容，不走澄清', () => {
    const 块 = gouJianYuTaiCeng(造输入({ yong_hu_xin_xiao_xi: '林知夏，你最近在忙些啥' }), () => 0.99)
    expect(块).toContain('这一轮就顺着对方这句话里那个具体的东西说')
    expect(块).not.toContain('这一轮对方话里有个地方你真没跟上')
  })

  it('说自己与另起两档都禁止临场编造新的地点时间安排', () => {
    expect(quYuTaiZhiLing('说自己')).toContain('别临场编出新的地点、时间、安排')
    expect(quYuTaiZhiLing('另起')).toContain('别硬找话题、也别编新的安排')
  })

  it('收尾消息会走收尾语态权重，可能另起', () => {
    const 计: Record<string, number> = {}
    const N = 20000
    for (let i = 0; i < N; i++) {
      const 块 = gouJianYuTaiCeng(造输入({ yong_hu_xin_xiao_xi: '我先睡了，晚安' }), Math.random)
      const 态 = 块.includes('两段式') ? '另起' : '其他'
      计[态] = (计[态] || 0) + 1
    }
    expect((计['另起'] || 0) / N).toBeGreaterThan(0.1)
  })

  it('把角色与好感度倾向传给语态抽样', () => {
    const 抽样 = vi.spyOn(语态控制器, 'chouYuTai').mockReturnValue('接内容')
    try {
      gouJianYuTaiCeng(造输入({
        jiao_se: { ie_lei_xing: 'I', re_shen_lei_xing: '慢热', shi_fou_zha_xing: true },
        hao_gan_du: { zong_fen: 250, guan_xi_jie_duan: '认识' },
      }), () => 0.5)
      expect(抽样).toHaveBeenCalled()
      expect(抽样.mock.calls[0][2]).toEqual({
        ieLeiXing: 'I',
        reShenLeiXing: '慢热',
        shiFouZhaXing: true,
        guanXiJieDuan: '认识',
        zongFen: 250,
      })
    } finally {
      抽样.mockRestore()
    }
  })

  it('低亲密时更容易走另起，高亲密时仍受权重约束', () => {
    const 低分 = gouJianYuTaiCeng(造输入({
      hao_gan_du: { xin_ren_du: 20, qin_mi_du: 10, qu_wei_du: 10, guan_huai_du: 10, zong_fen: 50, guan_xi_jie_duan: '冷淡' },
    }), () => 0.985)
    expect(低分).toContain('两段式')
    const 高分 = gouJianYuTaiCeng(造输入({
      hao_gan_du: { xin_ren_du: 300, qin_mi_du: 250, qu_wei_du: 200, guan_huai_du: 200, zong_fen: 950, guan_xi_jie_duan: '深爱' },
    }), () => 0.3)
    expect(高分).not.toContain('两段式')
  })
})

describe('Writer 提示词接入', () => {
  it('要回时带上语态层', () => {
    expect(gouJianWriterPrompt(造输入(), { shi_fou_hui_fu: true, shi_jian_qing_xu: '正常' })).toContain('【这一轮你就这样回】')
  })

  it('已读不回时不带语态层', () => {
    const 提示 = gouJianWriterPrompt(造输入(), { shi_fou_hui_fu: false, shi_jian_qing_xu: '低' })
    expect(提示).toContain('这次先不回')
    expect(提示).not.toContain('【这一轮你就这样回】')
  })

  it('语态层进 system，历史与本轮消息进 user，本轮消息收尾', () => {
    const 块 = 构建Writer提示块(造输入(), { shi_fou_hui_fu: true })
    expect(块.xiTong).toContain('【你自己】')
    expect(块.xiTong).toContain('【这一轮你就这样回】')
    expect(块.yongHu).not.toContain('【这一轮你就这样回】')
    const 历史位 = 块.yongHu.indexOf('【刚才聊了什么】')
    const 本轮位 = 块.yongHu.indexOf('对方刚发给你的消息')
    expect(历史位).toBeGreaterThan(-1)
    expect(本轮位).toBeGreaterThan(历史位)
    expect(块.yongHu.trimEnd().endsWith('对方已经知道的信息不用重复。')).toBe(false)
  })

  it('Writer 提示词带话题实体硬约束', () => {
    const 提示 = gouJianWriterPrompt(造输入(), {
      shi_fou_hui_fu: true,
      dangQianHuaTiShiTi: ['极限挑战', '黄磊'],
    })
    expect(提示).toContain('【话题实体硬约束】')
    expect(提示).toContain('当前正在聊的话题实体：极限挑战、黄磊')
    expect(提示).toContain('只能是上面清单里的')
    expect(提示).toContain('严禁张冠李戴')
  })

  it('实体清单为空时禁止新增具体作品角色', () => {
    const 提示 = gouJianWriterPrompt(造输入(), { shi_fou_hui_fu: true, dangQianHuaTiShiTi: [] })
    expect(提示).toContain('当前没有已确认的话题实体清单')
    expect(提示).toContain('不要主动新增具体的作品名')
  })

  it('没给实体字段时也保留空清单约束', () => {
    const 提示 = gouJianWriterPrompt(造输入(), { shi_fou_hui_fu: true })
    expect(提示).toContain('当前没有已确认的话题实体清单')
  })
})

describe('语态层性能上限', () => {
  it('历史很长时依然很快', () => {
    const 长历史 = Array.from({ length: 400 }, (_, i) => ({
      fa_song_zhe_lei_xing: 'jiaose', nei_rong: '第' + i + '条消息内容'.repeat(30), fa_song_zhe_ming: '她',
    }))
    const 起 = Date.now()
    gouJianYuTaiCeng(造输入({ dui_hua_li_shi: 长历史 }), () => 0.5)
    expect(Date.now() - 起).toBeLessThan(500)
  })

  it('超长单条消息被截断而不是拖垮', () => {
    const 超长 = [{ fa_song_zhe_lei_xing: 'jiaose', nei_rong: '社团招新'.repeat(5000), fa_song_zhe_ming: '她' }]
    const 起 = Date.now()
    gouJianYuTaiCeng(造输入({ dui_hua_li_shi: 超长 }), () => 0.5)
    expect(Date.now() - 起).toBeLessThan(500)
  })
})
