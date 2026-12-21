import { describe, expect, it } from 'vitest'
import { guoLvFuPanChuCan, 规范点评文本 } from '../复盘'
import type { 复盘生成结果, FuPanDuan, FuPanJuPiZhu } from '../复盘'

function duan(xu_hao: number, xiao_xi_ids: string[], pi_zhu_ping_lun?: string): FuPanDuan {
  const d: FuPanDuan = {
    xu_hao,
    nei_rong: `段${xu_hao}`,
    fa_song_zhe_lei_xing: 'yonghu',
    fa_song_zhe_ming: '你',
    shi_jian: '12:00',
    shi_jian_chuo: Date.parse('2026-10-28T12:00:00.000Z'),
    xiao_xi_ids,
    yuan_xu_hao: [xu_hao],
  }
  if (pi_zhu_ping_lun) {
    d.pi_zhu = { xu_hao, ping_lun: pi_zhu_ping_lun, xiao_xi_ids: [...xiao_xi_ids] }
  }
  return d
}

function ju(xiao_xi_id: string, ping_lun: string): FuPanJuPiZhu {
  return { xiao_xi_id, ping_lun }
}

function 输入(j: FuPanJuPiZhu[], d: FuPanDuan[]): 复盘生成结果 {
  return {
    fu_pan_nei_rong: '复盘正文',
    fu_pan_pi_zhu: [],
    fu_pan_ju_pi_zhu: j,
    fu_pan_duan: d,
  }
}

describe('规范点评文本', () => {
  it('首尾空白、换行、多余空格与全角标点归一后比较', () => {
    expect(规范点评文本('\n 这句话，有点意思！ \n')).toBe(规范点评文本('这句话, 有点意思!'))
    expect(规范点评文本('……')).toBe(规范点评文本('...'))
  })
})

describe('复盘点评去重：句评与段评同段文本重复', () => {
  it('同一消息句评与段评完全相同 → 段评保留，重复句评移除', () => {
    const 重复文本 = '她刚说晚上打羽毛球，你还在问得空去打一场……'
    const r = guoLvFuPanChuCan(输入(
      [ju('a', 重复文本), ju('b', '这句接得还行')],
      [duan(1, ['a', 'b'], 重复文本)]
    ))
    expect(r.fu_pan_duan_pi_zhu).toHaveLength(1)
    expect(r.fu_pan_duan_pi_zhu[0].ping_lun).toBe(重复文本)
    expect(r.fu_pan_ju_pi_zhu.map((x) => x.ping_lun)).toEqual(['这句接得还行'])
    expect(r.fu_pan_ju_pi_zhu.some((x) => x.xiao_xi_id === 'a')).toBe(false)
  })

  it('文本仅有首尾空白换行差异 → 视同重复，重复句评移除', () => {
    const r = guoLvFuPanChuCan(输入(
      [ju('a', '\n她刚说晚上打羽毛球，你还在问得空去打一场……\n'), ju('b', '这句接得还行')],
      [duan(1, ['a', 'b'], '她刚说晚上打羽毛球，你还在问得空去打一场……')]
    ))
    expect(r.fu_pan_duan_pi_zhu).toHaveLength(1)
    expect(r.fu_pan_ju_pi_zhu.map((x) => x.ping_lun)).toEqual(['这句接得还行'])
  })

  it('标点全半角差异视同重复', () => {
    const r = guoLvFuPanChuCan(输入(
      [ju('a', '这句，有点急！'), ju('b', '这句接得还行')],
      [duan(1, ['a', 'b'], '这句, 有点急!')]
    ))
    expect(r.fu_pan_ju_pi_zhu.map((x) => x.ping_lun)).toEqual(['这句接得还行'])
  })

  it('句评与段评内容不同 → 两条都保留', () => {
    const r = guoLvFuPanChuCan(输入(
      [ju('a', '这句话有点意思')],
      [duan(1, ['a'], '这段节奏有点慢')]
    ))
    expect(r.fu_pan_duan_pi_zhu).toHaveLength(1)
    expect(r.fu_pan_ju_pi_zhu).toHaveLength(1)
    expect(r.fu_pan_ju_pi_zhu[0].ping_lun).toBe('这句话有点意思')
  })

  it('不同消息相同句评文本，段评不同 → 两条句评都保留，不跨消息误删', () => {
    const r = guoLvFuPanChuCan(输入(
      [ju('a', '这句话有点意思'), ju('b', '这句话有点意思')],
      [duan(1, ['a'], '这段不错'), duan(2, ['b'], '这段也不错')]
    ))
    expect(r.fu_pan_ju_pi_zhu).toHaveLength(2)
    expect(r.fu_pan_duan_pi_zhu).toHaveLength(2)
  })

  it('相邻句子各自点评相同但段评不同 → 句评都保留，不误删不同句子的相同短语', () => {
    const r = guoLvFuPanChuCan(输入(
      [ju('a', '回复有点敷衍'), ju('b', '回复有点敷衍')],
      [duan(1, ['a'], '第一段走向还行'), duan(2, ['b'], '第二段走向也还行')]
    ))
    expect(r.fu_pan_ju_pi_zhu).toHaveLength(2)
    expect(r.fu_pan_duan_pi_zhu).toHaveLength(2)
  })

  it('唯一一条句评与段评同文时不清空句评，至少留一条交给展示层决定显示', () => {
    const 重复文本 = '这句话有点意思'
    const r = guoLvFuPanChuCan(输入(
      [ju('a', 重复文本)],
      [duan(1, ['a'], 重复文本)]
    ))
    expect(r.fu_pan_duan_pi_zhu).toHaveLength(1)
    expect(r.fu_pan_duan_pi_zhu[0].ping_lun).toBe(重复文本)
    expect(r.fu_pan_ju_pi_zhu).toHaveLength(1)
    expect(r.fu_pan_ju_pi_zhu[0].xiao_xi_id).toBe('a')
  })

  it('同消息重复句评只保留第一条', () => {
    const r = guoLvFuPanChuCan(输入(
      [ju('a', '这句话有点意思'), ju('a', '这句话有点意思'), ju('b', '另一句')],
      [duan(1, ['a', 'b'], '这段点评')]
    ))
    expect(r.fu_pan_ju_pi_zhu.filter((x) => x.xiao_xi_id === 'a')).toHaveLength(1)
  })
})
