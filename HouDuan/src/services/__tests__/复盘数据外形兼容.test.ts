import { describe, expect, it, vi } from 'vitest'

vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import { 解析复盘数据对象, 是否复盘已完成 } from '../战绩'

describe('复盘数据外形兼容', () => {
  it('数组包裹的对象被合并成一个对象，后写的非空值覆盖先写的空值', () => {
    const jieXi = 解析复盘数据对象([
      { duan: [{ xu_hao: 1 }], pi_zhu: [{ xu_hao: 1, ping_lun: '旧段评' }], zhuang_tai: 'yi_wan_cheng' },
      { duan: [], pi_zhu: [], zhuang_tai: 'sheng_cheng_shi_bai' },
    ])

    expect(jieXi?.duan).toHaveLength(1)
    expect(jieXi?.pi_zhu).toHaveLength(1)
    expect(jieXi?.zhuang_tai).toBe('sheng_cheng_shi_bai')
  })

  it('字符串 JSON 与纯对象都能解析，空值返回 null', () => {
    expect(解析复盘数据对象('{"duan":[]}')).toEqual({ duan: [] })
    expect(解析复盘数据对象({ duan: [] })).toEqual({ duan: [] })
    expect(解析复盘数据对象(null)).toBeNull()
    expect(解析复盘数据对象([])).toBeNull()
  })
})

describe('复盘完成判据', () => {
  const duan = [{
    xu_hao: 1,
    nei_rong: '你好',
    fa_song_zhe_lei_xing: 'yonghu' as const,
    fa_song_zhe_ming: '用户',
    shi_jian: '12:00',
    shi_jian_chuo: null,
    xiao_xi_ids: ['m-1'],
    yuan_xu_hao: [1],
    pi_zhu: { xu_hao: 1, ping_lun: '段评', xiao_xi_ids: ['m-1'] },
  }]

  it('有正文、已完成、段评与句评都在才算完成', () => {
    expect(是否复盘已完成({
      fu_pan_nei_rong: '总结',
      fu_pan_zhuang_tai: 'yi_wan_cheng',
      fu_pan_duan: duan,
      fu_pan_ju_pi_zhu: [{ xiao_xi_id: 'm-1', ping_lun: '句评' }],
    })).toBe(true)
  })

  it('缺句评的旧复盘不算完成，会被后台重新生成', () => {
    expect(是否复盘已完成({
      fu_pan_nei_rong: '总结',
      fu_pan_zhuang_tai: 'yi_wan_cheng',
      fu_pan_duan: duan,
      fu_pan_ju_pi_zhu: [],
    })).toBe(false)
  })

  it('只有部分段带段评的抽样式复盘不算完成', () => {
    expect(是否复盘已完成({
      fu_pan_nei_rong: '总结',
      fu_pan_zhuang_tai: 'yi_wan_cheng',
      fu_pan_duan: [
        duan[0],
        { ...duan[0], xu_hao: 2, pi_zhu: undefined },
        { ...duan[0], xu_hao: 3, pi_zhu: undefined },
      ],
      fu_pan_ju_pi_zhu: [{ xiao_xi_id: 'm-1', ping_lun: '句评' }],
    })).toBe(false)
  })

  it('句评条目有空文案同样不算完成', () => {
    expect(是否复盘已完成({
      fu_pan_nei_rong: '总结',
      fu_pan_zhuang_tai: 'yi_wan_cheng',
      fu_pan_duan: duan,
      fu_pan_ju_pi_zhu: [{ xiao_xi_id: 'm-1', ping_lun: '  ' }],
    })).toBe(false)
  })

  it('生成中与空正文都不算完成', () => {
    expect(是否复盘已完成({
      fu_pan_nei_rong: '总结',
      fu_pan_zhuang_tai: 'sheng_cheng_zhong',
      fu_pan_duan: duan,
      fu_pan_ju_pi_zhu: [{ xiao_xi_id: 'm-1', ping_lun: '句评' }],
    })).toBe(false)
    expect(是否复盘已完成({ fu_pan_nei_rong: null })).toBe(false)
  })
})
