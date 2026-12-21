import { describe, expect, it, vi } from 'vitest'

vi.mock('../../数据库', () => ({ 数据库: { query: vi.fn() } }))
vi.mock('../../redis', () => ({
  redis: { set: vi.fn(async () => 'OK'), get: vi.fn(async () => null), del: vi.fn(async () => 1), incr: vi.fn(), expire: vi.fn() },
}))

import { 数据库 } from '../../数据库'
import { 构建Writer用户消息 } from '../Prompt构建器'
import type { AIYinQingShuRu, DuiHuaLiShiXiang } from '../../types'

const 撤回倾向标记 = '【TA 撤回这条，你是什么反应】'
const 撤回纪律片段 = '带（已撤回）标记的那条，撤回前的原文你确实看到了'

function 造行(id: string, 发送者: string, 内容: string, 创建时间: string, 客户端序号: number | null): Record<string, unknown> {
  return {
    ID: id,
    发送者,
    内容,
    创建时间,
    客户端序号,
    已撤回: false,
    已读: true,
    类型: 'wenben',
    内容块: null,
  }
}

function 造历史(id: string, 发送者: 'yonghu' | 'jiaose', 内容: string, 已撤回: boolean): DuiHuaLiShiXiang {
  return {
    id,
    fa_song_zhe_lei_xing: 发送者,
    fa_song_zhe_ming: 发送者 === 'jiaose' ? '小懒猫' : '对方',
    nei_rong: 内容,
    shi_jian: '12:00',
    yi_che_hui: 已撤回,
    yuanShiNeiRong: 已撤回 ? 内容 : null,
    che_hui_shi_jian: 已撤回 ? '12:01' : null,
  } as DuiHuaLiShiXiang
}

function 造输入(历史: DuiHuaLiShiXiang[], 驱动消息ID: string | null): AIYinQingShuRu {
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
    dui_hua_li_shi: 历史,
    yong_hu_xin_xiao_xi: 历史.filter((xiang) => xiang.fa_song_zhe_lei_xing === 'yonghu').slice(-1)[0]?.nei_rong || '',
    shi_fou_di_yi_lun: false,
    benLunJiaoDianId: 驱动消息ID,
  } as unknown as AIYinQingShuRu
}

describe('同秒两条用户消息按客户端序号切分焦点', () => {
  it('创建时间相同、客户端序号不同的两条消息按序号升序进入历史，且都落在本轮焦点内', async () => {
    const 同一秒 = '2026-12-06T04:00:00.000Z'
    const 行列表 = [
      造行('m-7', 'jiaose', '我先去买杯咖啡', 同一秒, 7),
      造行('m-6', 'yonghu', '顺便帮我带一杯', 同一秒, 6),
      造行('m-5', 'yonghu', '在吗', 同一秒, 5),
    ]
    const 查询 = 数据库.query as unknown as { mockImplementation: (fn: (sql: string) => Promise<{ rows: Record<string, unknown>[] }>) => void }
    查询.mockImplementation(async (sql: string) => {
      if (String(sql).includes('COUNT(*)')) return { rows: [{ 总数: 3 }] }
      return { rows: 行列表.map((行) => ({ ...行 })) }
    })

    const { huoQuZuiJinDuiHuaLiShi } = await import('../AI输入准备')
    const { quBenLunLianFaJiaoDian } = await import('../对话渲染')

    const 历史 = await huoQuZuiJinDuiHuaLiShi('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')

    expect(历史.map((xiang) => xiang.id)).toEqual(['m-5', 'm-6', 'm-7'])
    const 焦点 = quBenLunLianFaJiaoDian(历史, null)
    expect(焦点?.xiaoXiLieBiao.map((xiang) => xiang.id)).toEqual(['m-5', 'm-6'])
    expect(焦点?.xiaoXiLieBiao[焦点.xiaoXiLieBiao.length - 1]?.id).toBe('m-6')
  })
})

describe('撤回纪律与撤回倾向分层注入', () => {
  it('焦点内无撤回、背景有撤回：注入出站纪律，不注入倾向段', () => {
    const 历史 = [
      造历史('m-1', 'yonghu', '我刚才说错话了', true),
      造历史('m-2', 'jiaose', '没事，我看到了', false),
      造历史('m-3', 'yonghu', '今天吃什么', false),
    ]
    const 提示 = 构建Writer用户消息(造输入(历史, 'm-3'))
    expect(提示).toContain(撤回纪律片段)
    expect(提示).not.toContain(撤回倾向标记)
  })

  it('焦点内有撤回：纪律与倾向段同时出现', () => {
    const 历史 = [
      造历史('m-1', 'jiaose', '在的', false),
      造历史('m-2', 'yonghu', '我刚才说错话了', true),
      造历史('m-3', 'yonghu', '今天吃什么', false),
    ]
    const 提示 = 构建Writer用户消息(造输入(历史, null))
    expect(提示).toContain(撤回纪律片段)
    expect(提示).toContain(撤回倾向标记)
  })
})
