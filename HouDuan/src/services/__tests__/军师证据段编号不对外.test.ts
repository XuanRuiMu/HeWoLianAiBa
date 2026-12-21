import { afterEach, describe, expect, it } from 'vitest'
import { JunShiPeiZhi } from '../../config/军师配置'
import { 构建军师可见性 } from '../分析可见性'
import { 清理军师记录撤回 } from '../军师'
import { shengChengJunShiZhiDao } from '../军师求助'
import { 抹去证据段编号 } from '../../utils/证据段编号过滤'
import { sheZhiMockTiaoYong } from '../../utils/通用模型调用'
import type { DuiHuaLiShiXiang, JunShiQiuZhuCanShu, JunShiZhiDaoFenDuan } from '../../types'

const 好感度 = {
  xin_ren_du: 150,
  qin_mi_du: 110,
  qu_wei_du: 90,
  guan_huai_du: 80,
  zong_fen: 430,
  guan_xi_jie_duan: '熟悉',
}

const 历史: DuiHuaLiShiXiang[] = [
  { id: '11111111-1111-4111-8111-111111111111', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '用户', nei_rong: '你在干嘛', shi_jian: '12:00' },
  { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', fa_song_zhe_lei_xing: 'jiaose', fa_song_zhe_ming: '对方', nei_rong: '刚忙完，你呢', shi_jian: '12:01' },
]

function 造参数(): JunShiQiuZhuCanShu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se_ming: '',
    dui_hua_li_shi: 历史,
    hao_gan_du: 好感度,
    ke_jian_xing: 构建军师可见性({ 是否渣型: false, 性格: 'ISTJ', 随机性格: false, 对局模式: 'putong' }, 好感度),
    jun_shi_pei_zhi: {
      id: 'xuanRuiMu',
      mingCheng: '玄锐暮',
      xiTongTiShi: JunShiPeiZhi.xuanRuiMu.xiTongTiShi,
    },
  }
}

function 造回复(内容: Record<string, string>): void {
  sheZhiMockTiaoYong(async () => ({
    neiRong: JSON.stringify(内容),
    yuanShuJu: null,
    xinXi: { role: 'assistant', neiRong: '' },
  }))
}

afterEach(() => {
  sheZhiMockTiaoYong(null)
})

describe('军师输出不含内部证据段编号', () => {
  it('并列编号在展示字段里被抹平，正文仍然可读', async () => {
    造回复({
      当前局面: 'E2和E6都在纠午饭，别再解释这个点',
      下一步怎么回: '顺着被震醒问',
      关键提醒: 'E4 那句是在找台阶',
    })
    const 结果 = await shengChengJunShiZhiDao(造参数())
    const 正文 = JSON.stringify(结果)
    expect(正文).not.toMatch(/[EeＥ]\s*\d/)
    expect(结果.zhi_dao_fen_duan?.dangQianJuMian).toContain('纠午饭')
    expect(结果.zhi_dao_fen_duan?.kanDaoDeJiXiang).toContain('找台阶')
  })

  it('括号里的区间编号整组消失，不留空括号', () => {
    expect(抹去证据段编号('他一直在纠午饭（E2–E6），顺着问就行。')).toBe(
      '他一直在纠午饭，顺着问就行。',
    )
  })

  it('历史军师记录读取时同样抹平编号', () => {
    const 分段: JunShiZhiDaoFenDuan = {
      dangQianJuMian: 'E2和E6都在纠午饭',
      xiaYiBuZenMeHui: '顺着被震醒问',
      weiShenMeZheMeLiao: 'E3 在找台阶',
      kanDaoDeJiXiang: '',
      guLi: '',
    }
    const 记录 = 清理军师记录撤回({
      jian_yi: 'E2和E6都在纠午饭，别再解释这个点',
      jian_yi_fen_duan: 分段,
      shi_jian: '2026-12-05T00:00:00.000Z',
      jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      jiao_se_ming_zi: '帕帕洛夫',
      jun_shi_id: 'xuanRuiMu',
      jun_shi_ming_chen: '玄锐暮',
      jun_shi_tou_xiang: '',
      dui_hua_zhai_yao: '',
      liao_tian_ji_lu: [],
    })
    expect(记录.jian_yi).not.toMatch(/[EeＥ]\s*\d/)
    expect(JSON.stringify(记录.jian_yi_fen_duan)).not.toMatch(/[EeＥ]\s*\d/)
    expect(记录.jian_yi).toContain('纠午饭')
  })

  it('提示词明确禁止把内部编号写进展示字段', async () => {
    const { gouJianJunShiQiuZhuPrompt } = await import('../Prompt构建器')
    const 提示 = gouJianJunShiQiuZhuPrompt('E1 [用户] 在干嘛', '', 好感度)
    expect(提示).toContain('证据段编号')
    expect(提示).toContain('短锚文本')
  })
})
