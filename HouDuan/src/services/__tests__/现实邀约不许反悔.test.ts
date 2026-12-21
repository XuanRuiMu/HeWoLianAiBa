import { describe, expect, it } from 'vitest'
import { gouJianDirectorPrompt, gouJianWriterPrompt } from '../Prompt构建器'
import { 构建现实拦截注入, 需要现实拦截 } from '../承诺兑现'
import type { AIYinQingShuRu } from '../../types'

function 造历史(条目: Array<['yonghu' | 'jiaose', string]>): AIYinQingShuRu['dui_hua_li_shi'] {
  return 条目.map(([leiXing, neiRong], xiaBiao) => ({
    id: `m-${xiaBiao}`,
    fa_song_zhe_lei_xing: leiXing,
    fa_song_zhe_ming: leiXing === 'yonghu' ? '玩家' : '林知夏',
    nei_rong: neiRong,
    shi_jian: '2026-12-02 10:23:00',
  }))
}

const 邀约历史 = 造历史([
  ['yonghu', '今天中午一起吃饭吗？'],
  ['jiaose', '好啊。'],
])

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
    dui_hua_li_shi: 邀约历史,
    yong_hu_xin_xiao_xi: '走吧，去吃饭。',
    shi_fou_di_yi_lun: false,
    tu_pian_shou_quan: false,
    ...追加,
  } as unknown as AIYinQingShuRu
}

describe('现实邀约：不许推翻自己已经应下的事', () => {
  const zhuRu = 构建现实拦截注入()

  it('注入里有不许翻盘、不许找借口撤回的纪律', () => {
    expect(zhuRu).toContain('前面已经应下的事，这一轮不许翻盘')
    expect(zhuRu).toContain('把话收回去')
    expect(zhuRu).toContain('承认自己先前话说得太满')
  })

  it('注入里有不许凭空添第三个人的纪律', () => {
    expect(zhuRu).toContain('只有你和 TA 两个人')
    expect(zhuRu).toContain('不许凭空添出第三个人')
    expect(zhuRu).toContain('前面没出现过的朋友、家人、同事都不是真的存在')
  })

  it('注入里禁用了临时、突然、刚好这类给自己搭台阶的词', () => {
    expect(zhuRu).toContain('不许用临时、突然、刚好这几个词给自己搭台阶')
    expect(zhuRu).toContain('不许演一出被事情绊住的小剧场')
  })

  it('历史里已有承诺 + 本轮再提邀约时触发', () => {
    expect(需要现实拦截(邀约历史, '走吧，去吃饭。')).toBe(true)
  })

  it('本轮没有邀约词，只要历史里邀约和答应都在也触发', () => {
    expect(需要现实拦截(邀约历史, '你刚才说话好慢啊')).toBe(true)
    expect(需要现实拦截(造历史([['yonghu', '你在干嘛'], ['jiaose', '在看剧']]), '今天天气真好')).toBe(false)
    expect(需要现实拦截([], '今天天气真好')).toBe(false)
  })

  it('Writer 和 Director 两侧都按同一触发条件注入', () => {
    const writer = gouJianWriterPrompt(造输入(), { shi_fou_hui_fu: true, shi_jian_qing_xu: '正常' })
    const director = gouJianDirectorPrompt(造输入(), undefined, undefined, false)
    expect(writer).toContain('【现实活动类邀约的处理（重要）】')
    expect(director).toContain('【现实活动类邀约的处理（重要）】')

    const 无关输入 = { dui_hua_li_shi: 造历史([['yonghu', '你在干嘛'], ['jiaose', '在看剧']]), yong_hu_xin_xiao_xi: '今天天气真好' }
    expect(gouJianWriterPrompt(造输入(无关输入), { shi_fou_hui_fu: true, shi_jian_qing_xu: '正常' })).not.toContain('【现实活动类邀约的处理（重要）】')
    expect(gouJianDirectorPrompt(造输入(无关输入), undefined, undefined, false)).not.toContain('【现实活动类邀约的处理（重要）】')
  })

  it('注入里出现的引号原句只出现在禁止清单里', () => {
    const yinHaoJu = zhuRu.match(/「[^」]*」/g) || []
    expect(yinHaoJu.length).toBeGreaterThan(0)
    const jinZhiZiYan = /不许|禁止|不准|不要/
    for (const ju of yinHaoJu) {
      const suoZaiHang = zhuRu.split('\n').find((hang) => hang.includes(ju))
      expect(suoZaiHang, `引号句 ${ju} 必须落在禁止清单所在行`).toBeTruthy()
      expect(jinZhiZiYan.test(String(suoZaiHang))).toBe(true)
    }
    expect(zhuRu).toContain('上面这几句是禁止清单')
  })
})
