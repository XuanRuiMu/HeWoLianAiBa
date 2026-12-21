import { describe, expect, it } from 'vitest'
import { panDuanFaTu, type BiaoQingZaiTiJueCe } from '../表情包载体'
import { BiaoQingMiDu } from '../../config/表情包配置'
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
  return { dui_hua_li_shi: 历史(id), jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', yong_hu_id: '11111111-1111-4111-8111-111111111111' } as unknown as AIYinQingShuRu
}

function 策(意图: string | null): DirectorCeLue {
  return { biao_qing_yi_tu: 意图 } as DirectorCeLue
}

function 命中率(yiTu: string, faTuQuanZhong: number, 次数 = 200, 起 = 0): number {
  let 命中 = 0
  for (let xuHao = 0; xuHao < 次数; xuHao += 1) {
    if (panDuanFaTu(输入(`m-${起 + xuHao}`), 策(yiTu), 决策({ faTuQuanZhong })).fa) 命中 += 1
  }
  return 命中 / 次数
}

describe('发图判定', () => {
  it('门控不给候选时一律不发，原因沿用门控原因', () => {
    const jue = panDuanFaTu(输入(), 策('好笑'), 决策({ geiHouXuan: false, yuanYin: '危机' }))
    expect(jue.fa).toBe(false)
    expect(jue.yuanYin).toBe('危机')
  })

  it('刚发过图不再硬拦，靠权重降概率，回敬例外', () => {
    const 未发过 = 命中率('好笑', 1.6)
    const 刚发过 = 命中率('好笑', 1.6 * BiaoQingMiDu.gangFaGuoTuCheng)
    expect(刚发过).toBeLessThan(未发过)
    expect(刚发过).toBeGreaterThan(0)

    const huiJing = panDuanFaTu(输入(), 策('好笑'), 决策({ shangCiFaTuLunShu: 1, yuanYin: '回敬' }))
    expect(huiJing.fa).toBe(true)
    expect(huiJing.qiangDu).toBe('高')
  })

  it('高意图且关系到了按设计概率抽签：十组 200 次窗口命中率落 0.35~0.55，关系没到一律不发', () => {
    const 窗口 = Array.from({ length: 10 }, (_, xuHao) => 命中率('庆祝', 2, 200, xuHao * 1000))
    const 均值 = 窗口.reduce((甲, 乙) => 甲 + 乙, 0) / 窗口.length
    expect(Math.min(...窗口), `窗口最低 ${Math.min(...窗口)}`).toBeGreaterThanOrEqual(0.35)
    expect(Math.max(...窗口), `窗口最高 ${Math.max(...窗口)}`).toBeLessThanOrEqual(0.55)
    expect(均值, `十组窗口均值 ${均值}`).toBeGreaterThanOrEqual(0.42)
    expect(均值, `十组窗口均值 ${均值}`).toBeLessThanOrEqual(0.52)
    const lengDan = panDuanFaTu(输入(), 策('庆祝'), 决策({ guanXiJieDuanXuHao: 1 }))
    expect(lengDan.fa).toBe(false)
    expect(lengDan.yuanYin).toBe('关系太浅')
  })

  it('中意图按权重抽签：权重为 0 不发，权重越高命中率越高', () => {
    const ling = panDuanFaTu(输入(), 策('安慰'), 决策({ faTuQuanZhong: 0 }))
    expect(ling.fa).toBe(false)
    expect(ling.yuanYin).toBe('判定不发')
    expect(命中率('安慰', 1.6)).toBeGreaterThan(命中率('安慰', 0.4))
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
