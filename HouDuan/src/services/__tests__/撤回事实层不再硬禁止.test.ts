import { describe, expect, it } from 'vitest'
import {
  CheHuiXinXiZhuRuJiLv,
  gouJianBenLunCheHuiShiShi,
} from '../对话渲染'
import type { DuiHuaLiShiXiang } from '../../types'

const 硬禁止原句 = '绝不当成一条正常消息来回应'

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

describe('撤回事实层与撤回纪律不再自相矛盾', () => {
  const 历史 = [
    造历史('m-1', 'jiaose', '在的', false),
    造历史('m-2', 'yonghu', '我刚才说错话了', true),
  ]

  it('事实层不再写硬禁止原句', () => {
    const 事实层 = gouJianBenLunCheHuiShiShi(历史, null)
    expect(事实层).not.toBe('')
    expect(事实层).not.toContain(硬禁止原句)
  })

  it('事实层给的是倾向而不是禁止：可以轻轻接一声，只是别搬原文', () => {
    const 事实层 = gouJianBenLunCheHuiShiShi(历史, null)
    expect(事实层).toContain('大多数情况别主动提，就当没看见')
    expect(事实层).toContain('想接就轻轻应一声，别把原文搬出来')
  })

  it('纪律段的「照样是这一轮你可以处理的一条消息」仍然在位，两处口径一致', () => {
    expect(CheHuiXinXiZhuRuJiLv).toContain('照样是这一轮你可以处理的一条消息')
    expect(CheHuiXinXiZhuRuJiLv).not.toContain(硬禁止原句)
  })
})
