import { describe, expect, it } from 'vitest'
import { panDuanFaTu, type BiaoQingZaiTiJueCe } from '../表情包载体'
import type { AIYinQingShuRu, DirectorCeLue, DuiHuaLiShiXiang } from '../../types'

function 决策(gengDuo: Partial<BiaoQingZaiTiJueCe> = {}): BiaoQingZaiTiJueCe {
  return {
    geiHouXuan: true,
    yuanYin: '放行',
    yunXuFengGe: ['黄脸', '祝福', '日常', '梗图'],
    guanXiJieDuanXuHao: 3,
    nianLingDang: '青年',
    qiWangJianGeLunShu: 12,
    shangCiFaTuLunShu: null,
    quXiang: '正常',
    renSheQiZhi: ['沙雕搞怪'],
    yong_hu_xin_xiao_xi: '哈哈哈笑死',
    faTuQuanZhong: 1,
    gangFaGuoTu: false,
    ...gengDuo,
  }
}

function 历史(id: string): DuiHuaLiShiXiang[] {
  return [{ id, fa_song_zhe_lei_xing: 'yonghu', nei_rong: '在吗', shi_jian: '刚刚', lei_xing: 'wenben' } as unknown as DuiHuaLiShiXiang]
}

function 输入(id = 'm-1'): AIYinQingShuRu {
  return { dui_hua_li_shi: 历史(id), jiao_se_id: 'j-1', yong_hu_id: 'u-1' } as unknown as AIYinQingShuRu
}

function 策(意图: string | null): DirectorCeLue {
  return { biao_qing_yi_tu: 意图 } as DirectorCeLue
}

describe('发图判定', () => {
  it('门控不给候选时一律不发，原因沿用门控原因', () => {
    const jue = panDuanFaTu(输入(), 策('好笑'), 决策({ geiHouXuan: false, yuanYin: '危机' }))
    expect(jue.fa).toBe(false)
    expect(jue.yuanYin).toBe('危机')
  })

  it('上一轮刚发过图就抑制，回敬例外', () => {
    const yiBan = panDuanFaTu(输入(), 策('好笑'), 决策({ shangCiFaTuLunShu: 1 }))
    expect(yiBan.fa).toBe(false)
    expect(yiBan.yuanYin).toBe('连续发图抑制')

    const huiJing = panDuanFaTu(输入(), 策('好笑'), 决策({ shangCiFaTuLunShu: 1, yuanYin: '回敬' }))
    expect(huiJing.fa).toBe(true)
    expect(huiJing.qiangDu).toBe('高')
  })

  it('高意图且关系到了就发，关系没到不发', () => {
    expect(panDuanFaTu(输入(), 策('庆祝'), 决策()).fa).toBe(true)
    const lengDan = panDuanFaTu(输入(), 策('庆祝'), 决策({ guanXiJieDuanXuHao: 1 }))
    expect(lengDan.fa).toBe(false)
  })

  it('中意图按权重抽签，权重为 0 时不发、为满时必发', () => {
    const ling = panDuanFaTu(输入(), 策('安慰'), 决策({ faTuQuanZhong: 0 }))
    expect(ling.fa).toBe(false)
    expect(ling.yuanYin).toBe('判定不发')
    const man = panDuanFaTu(输入(), 策('安慰'), 决策({ faTuQuanZhong: 2 }))
    expect(man.fa).toBe(true)
  })

  it('同一轮同一输入判定稳定，不随重试抖动', () => {
    const canShu = [输入('m-9'), 策('安慰'), 决策({ faTuQuanZhong: 0.6 })] as const
    const yi = panDuanFaTu(canShu[0], canShu[1], canShu[2])
    const er = panDuanFaTu(canShu[0], canShu[1], canShu[2])
    expect(yi).toEqual(er)
  })

  it('换一条用户消息可以得到不同抽签结果（权重不再是死值）', () => {
    const jieGuo = new Set<boolean>()
    for (let i = 0; i < 40; i += 1) {
      jieGuo.add(panDuanFaTu(输入(`m-${i}`), 策('安慰'), 决策({ faTuQuanZhong: 0.8 })).fa)
    }
    expect(jieGuo.size).toBe(2)
  })

  it('无意图时用低档权重，权重为 0 一律不发', () => {
    expect(panDuanFaTu(输入(), 策(null), 决策({ faTuQuanZhong: 0 })).fa).toBe(false)
  })
})
