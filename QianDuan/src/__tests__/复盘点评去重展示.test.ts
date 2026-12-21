import { describe, expect, it, vi } from 'vitest'
import { 复盘状态 } from '@/api/聊天'
import { 规范句评文本, use复盘 } from '@/composables/use复盘'

function chuangJian(xiaoXiLieBiao: { id: string }[]) {
  return use复盘({
    luYou: { push: vi.fn() },
    huoQuXiaoXiLieBiao: () => xiaoXiLieBiao,
    qingKongZhuangTai: vi.fn(),
  })
}

function 应用(fuPan: ReturnType<typeof chuangJian>, juPiZhu: unknown[], duan: unknown[]) {
  fuPan.yingYongFuPanShuJu({
    fu_pan_nei_rong: '复盘正文',
    fu_pan_pi_zhu: [],
    fu_pan_ju_pi_zhu: juPiZhu,
    fu_pan_duan: duan,
    fu_pan_zhuang_tai: 复盘状态.已完成,
  } as never)
}

function 句评(xiao_xi_id: string, ping_lun: string) {
  return { xiao_xi_id, ping_lun }
}

function 段评(xiao_xi_ids: string[], ping_lun: string) {
  return { xu_hao: 1, nei_rong: '段', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '你', shi_jian: '12:00', xiao_xi_ids, pi_zhu: { xu_hao: 1, ping_lun, xiao_xi_ids } }
}

describe('复盘点评去重展示', () => {
  it('规范句评文本去除零宽字符', () => {
    const 零宽 = String.fromCharCode(0x200b)
    expect(规范句评文本(`她刚说${零宽}晚上打羽毛球`)).toBe('她刚说晚上打羽毛球')
  })
  it('句评与段评同文 → 句评返回 null，段评正常返回', () => {
    const fuPan = chuangJian([{ id: 'a' }])
    应用(fuPan, [句评('a', '她刚说晚上打羽毛球，你还在问得空去打一场……')], [段评(['a'], '她刚说晚上打羽毛球，你还在问得空去打一场……')])
    expect(fuPan.huoQuJuPiZhu('a')).toBeNull()
    expect(fuPan.huoQuDuanPiZhu('a')?.nei_rong).toBe('她刚说晚上打羽毛球，你还在问得空去打一场……')
  })

  it('句评与段评文本不同 → 句评照常返回，段评正常返回', () => {
    const fuPan = chuangJian([{ id: 'a' }])
    应用(fuPan, [句评('a', '这句话有点意思')], [段评(['a'], '这段节奏有点慢')])
    expect(fuPan.huoQuJuPiZhu('a')?.nei_rong).toBe('这句话有点意思')
    expect(fuPan.huoQuDuanPiZhu('a')?.nei_rong).toBe('这段节奏有点慢')
  })

  it('仅首尾空白换行差异 → 视同重复，句评返回 null', () => {
    const fuPan = chuangJian([{ id: 'a' }])
    应用(fuPan, [句评('a', '\n她刚说晚上打羽毛球，你还在问得空去打一场……\n')], [段评(['a'], '她刚说晚上打羽毛球，你还在问得空去打一场……')])
    expect(fuPan.huoQuJuPiZhu('a')).toBeNull()
  })

  it('全半角标点差异 → 视同重复，句评返回 null', () => {
    const fuPan = chuangJian([{ id: 'a' }])
    应用(fuPan, [句评('a', '这句，有点急！')], [段评(['a'], '这句, 有点急!')])
    expect(fuPan.huoQuJuPiZhu('a')).toBeNull()
  })

  it('零宽字符差异 → 视同重复，句评返回 null', () => {
    const fuPan = chuangJian([{ id: 'a' }])
    const 零宽 = String.fromCharCode(0x200b)
    应用(fuPan, [句评('a', `她刚说${零宽}上面打羽毛球`)], [段评(['a'], '她刚说上面打羽毛球')])
    expect(fuPan.huoQuJuPiZhu('a')).toBeNull()
  })

  it('不同消息相同句评文本，段评不同 → 不跨消息误删，各自照常返回', () => {
    const fuPan = chuangJian([{ id: 'a' }, { id: 'b' }])
    应用(fuPan, [句评('a', '这句话有点意思'), 句评('b', '这句话有点意思')], [段评(['a'], '这段不错'), 段评(['b'], '这段也不错')])
    expect(fuPan.huoQuJuPiZhu('a')?.nei_rong).toBe('这句话有点意思')
    expect(fuPan.huoQuJuPiZhu('b')?.nei_rong).toBe('这句话有点意思')
  })

  it('同一消息句评自身文本相同但段评不同文本 → 句评仍正常返回（不跨段误删）', () => {
    const fuPan = chuangJian([{ id: 'a' }])
    应用(fuPan, [句评('a', '回复有点敷衍')], [段评(['a'], '第一段走向还行')])
    expect(fuPan.huoQuJuPiZhu('a')?.nei_rong).toBe('回复有点敷衍')
  })
})
