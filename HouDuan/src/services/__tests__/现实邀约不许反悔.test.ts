import { describe, expect, it } from 'vitest'
import { 构建合并提示块, gouJianDirectorPrompt, gouJianWriterPrompt } from '../Prompt构建器'
import * as ChengNuoDuiXian from '../承诺兑现'
import { 构建线下铁律注入 } from '../承诺兑现'
import { 构建规划提示词 } from '../文件生成/内容规划'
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

const 无关历史 = 造历史([
  ['yonghu', '你在干嘛'],
  ['jiaose', '在看剧'],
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

function 三处提示词(shuRu: AIYinQingShuRu): { writer: string; director: string; heBing: string } {
  return {
    writer: gouJianWriterPrompt(shuRu, { shi_fou_hui_fu: true, shi_jian_qing_xu: '正常' }),
    director: gouJianDirectorPrompt(shuRu, undefined, undefined, false),
    heBing: 构建合并提示块(shuRu, undefined, { 禁止发图: true }).xiTong,
  }
}

describe('线下铁律：常驻且不依赖关键词', () => {
  const zhuRu = 构建线下铁律注入()

  it('铁律覆盖全部硬约束', () => {
    expect(zhuRu).toContain('可以说想见 TA、想 TA，这是情绪')
    expect(zhuRu).toContain('绝不答应任何线下邀约')
    expect(zhuRu).toContain('不把邀约排成具体计划')
    expect(zhuRu).toContain('时间/地点/行程/门票/班次/路线/预算表')
    expect(zhuRu).toContain('不声称自己在现实某地')
    expect(zhuRu).toContain('不许编造「上次一起…」这类没发生过的事')
    expect(zhuRu).toContain('角色内拒绝')
    expect(zhuRu).toContain('「我去不了」「我出不去」「这个我真去不了」')
    expect(zhuRu).toContain('不解释原因')
    expect(zhuRu).toContain('不说「我是 AI」')
    expect(zhuRu).toContain('不许先应下再当场翻盘找借口收回')
    expect(zhuRu).toContain('TA 自己去玩可以接情绪和细节，但不说自己也在场')
  })

  it('铁律包含「我查了下」只在真有联网信息时才允许的约束', () => {
    expect(zhuRu).toContain('只有本轮上下文里真有【实时联网信息】时才能说「我查了下/搜了下」')
    expect(zhuRu).toContain('否则不许声称查过看过')
    expect(zhuRu).toContain('也不给具体日期、地点、班次、门票这类现实信息')
  })

  it('铁律保持精简，常驻不膨胀', () => {
    expect(zhuRu.length).toBeGreaterThan(150)
    expect(zhuRu.length).toBeLessThanOrEqual(320)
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
  })

  it('关键词闸门已删除，不再导出需要现实拦截', () => {
    expect('需要现实拦截' in ChengNuoDuiXian).toBe(false)
    expect('构建现实拦截注入' in ChengNuoDuiXian).toBe(false)
  })

  it('Writer、Director、合并三处提示词无条件包含铁律', () => {
    const 邀约三处 = 三处提示词(造输入())
    expect(邀约三处.writer).toContain(zhuRu)
    expect(邀约三处.director).toContain(zhuRu)
    expect(邀约三处.heBing).toContain(zhuRu)

    const 无关三处 = 三处提示词(
      造输入({ dui_hua_li_shi: 无关历史, yong_hu_xin_xiao_xi: '今天天气真好' }),
    )
    expect(无关三处.writer).toContain(zhuRu)
    expect(无关三处.director).toContain(zhuRu)
    expect(无关三处.heBing).toContain(zhuRu)
  })

  it('三处提示词里铁律各只出现一次', () => {
    const 三处 = 三处提示词(造输入({ dui_hua_li_shi: 无关历史, yong_hu_xin_xiao_xi: '今天天气真好' }))
    for (const 提示词 of [三处.writer, 三处.director, 三处.heBing]) {
      expect(提示词.split(zhuRu).length - 1).toBe(1)
    }
  })

  it('联网搜索结果只在本轮真的注入时出现，铁律本身始终在', () => {
    const 无搜索 = 造输入({ dui_hua_li_shi: 无关历史, yong_hu_xin_xiao_xi: '今天天气真好' })
    const 无搜索三处 = 三处提示词(无搜索)
    expect(无搜索三处.writer).not.toContain('以下是刚从网上搜索到的资料')
    expect(无搜索三处.director).not.toContain('以下是刚从网上搜索到的资料')
    expect(无搜索三处.heBing).not.toContain('以下是刚从网上搜索到的资料')

    const 搜索注入 = '【实时联网信息】\n以下是刚从网上搜索到的资料，可能包含最新事实。\n1. 某美术馆本周末有展'
    const 有搜索 = 造输入({
      dui_hua_li_shi: 无关历史,
      yong_hu_xin_xiao_xi: '这周末有什么展',
      lianWangSouSuo: 搜索注入,
    })
    const 有搜索三处 = 三处提示词(有搜索)
    expect(有搜索三处.writer).toContain(搜索注入)
    expect(有搜索三处.director).toContain(搜索注入)
    expect(有搜索三处.heBing).toContain(搜索注入)
    expect(有搜索三处.writer).toContain(zhuRu)
    expect(有搜索三处.director).toContain(zhuRu)
    expect(有搜索三处.heBing).toContain(zhuRu)
  })
})

describe('文件生成提示词：同一条线下铁律与拒绝规则', () => {
  it('三种格式的规划提示词都带铁律与拒绝规则', () => {
    const zhuRu = 构建线下铁律注入()
    for (const 格式 of ['docx', 'xlsx', 'pdf'] as const) {
      const 消息 = 构建规划提示词({
        格式,
        需求: '帮我排个周末约会计划',
        角色名: '林知夏',
        对话摘要: '',
      })
      const xiTong = String(消息[0].neiRong)
      expect(xiTong).toContain(zhuRu)
      expect(xiTong).toContain('【文件需求里的线下铁律】')
      expect(xiTong).toContain('{"juJue": true, "huiFu":')
      expect(xiTong).toContain('这个我排不了，我又去不了')
      expect(xiTong).toContain('不解释原因，不说「我是 AI」')
    }
  })

  it('玩家自用计划可生成，但禁止写成「我们的约会」「我们的行程」', () => {
    const 消息 = 构建规划提示词({
      格式: 'docx',
      需求: '帮我排个周末学习计划',
      角色名: '林知夏',
      对话摘要: '',
    })
    const xiTong = String(消息[0].neiRong)
    expect(xiTong).toContain('若需求只是玩家自己用的')
    expect(xiTong).toContain('照常按上面的结构输出文件内容')
    expect(xiTong).toContain('不得写成「我们的约会」「我们的行程」')
    expect(xiTong).toContain('也不得声称你会在场或参与')
  })
})
