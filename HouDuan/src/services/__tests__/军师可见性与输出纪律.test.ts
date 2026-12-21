import { afterEach, describe, expect, it } from 'vitest'
import { 构建军师可见性, 判分析模式, 构建默认军师可见性 } from '../分析可见性'
import { gouJianJunShiQiuZhuPrompt } from '../Prompt构建器'
import { shengChengJunShiZhiDao } from '../军师求助'
import { 整理军师输入 } from '../军师输入'
import { huoQuFanYi } from '../../config/translations'
import { sheZhiMockTiaoYong } from '../../utils/通用模型调用'
import { JunShiPeiZhi } from '../../config/军师配置'
import type { DuiHuaLiShiXiang, JunShiQiuZhuCanShu } from '../../types'
import type { 分析可见性, 角色可见性来源 } from '../分析可见性'

const 好感度 = {
  xin_ren_du: 150,
  qin_mi_du: 110,
  qu_wei_du: 90,
  guan_huai_du: 80,
  zong_fen: 430,
  guan_xi_jie_duan: '熟悉',
}

const 历史: DuiHuaLiShiXiang[] = [
  { id: '11111111-1111-4111-8111-111111111111', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '用户', nei_rong: '在干嘛', shi_jian: '12:00' },
  { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', fa_song_zhe_lei_xing: 'jiaose', fa_song_zhe_ming: '对方', nei_rong: '刚忙完，你呢', shi_jian: '12:01' },
]

function 造参数(keJianXing: 分析可见性): JunShiQiuZhuCanShu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se_ming: '',
    dui_hua_li_shi: 历史,
    hao_gan_du: 好感度,
    ke_jian_xing: keJianXing,
    jun_shi_pei_zhi: {
      id: 'xuanRuiMu',
      mingCheng: '玄锐暮',
      xiTongTiShi: JunShiPeiZhi.xuanRuiMu.xiTongTiShi,
    },
  }
}

function 造提示(来源: 角色可见性来源): string {
  return gouJianJunShiQiuZhuPrompt('E1 [用户] 在干嘛\nE2 [对方] 刚忙完，你呢', '', 好感度, 构建军师可见性(来源, 好感度))
}

afterEach(() => {
  sheZhiMockTiaoYong(null)
})

describe('分析模式判定', () => {
  it('手选性格是普通，随机性格是随机，挑战对局优先算排位', () => {
    expect(判分析模式({ 对局模式: 'putong', 随机性格: false })).toBe('puTong')
    expect(判分析模式({ 对局模式: 'putong', 随机性格: true })).toBe('suiJi')
    expect(判分析模式({ 对局模式: 'tiaozhan', 随机性格: false })).toBe('paiWei')
    expect(判分析模式({ 对局模式: 'tiaozhan', 随机性格: true })).toBe('paiWei')
  })

  it('没有角色来源时按最保守的未知处理，不给身份词开口子', () => {
    const 可见性 = 构建默认军师可见性(好感度)
    const 提示 = gouJianJunShiQiuZhuPrompt('E1 [用户] 在干嘛', '', 好感度, 可见性)
    expect(提示).toContain('不许明说')
    expect(提示).not.toContain('[玩家已知] 渣型')
  })
})

describe('军师输入按已知与未知分区', () => {
  it('普通模式把性格与渣型放进玩家已知，可以明说', () => {
    const 提示 = 造提示({ 是否渣型: true, 性格: 'ISTJ', 随机性格: false, 对局模式: 'putong' })
    const [已知段, 未知段] = 提示.split('【玩家不知道的事实')
    expect(已知段).toContain('- [玩家已知] 性格：ISTJ')
    expect(已知段).toContain('- [玩家已知] 渣型：是')
    expect(未知段).not.toContain('[玩家已知] 渣型')
    expect(提示).toContain('可以明说、可以直接分析')
    expect(提示).toContain('不许说关系阶段名')
  })

  it('随机模式把性格与渣型放进玩家不知道，只许暗示且不许与真相相反', () => {
    const 提示 = 造提示({ 是否渣型: true, 性格: 'ISTJ', 随机性格: true, 对局模式: 'putong' })
    const [已知段, 未知段] = 提示.split('【玩家不知道的事实')
    expect(已知段).not.toContain('[玩家已知] 渣型')
    expect(已知段).not.toContain('[玩家已知] 性格')
    expect(未知段).toContain('[玩家不知道] 性格：ISTJ')
    expect(未知段).toContain('[玩家不知道] 渣型：是')
    expect(提示).toContain('不许明说、不许点名')
    expect(提示).toContain('绝不能劝玩家放心投入')
  })

  it('排位把玩家看不到的消息单独列出，标注玩家不知道并只用于归因', () => {
    const 可见性 = 构建军师可见性({ 对局模式: 'tiaozhan', 是否渣型: false }, 好感度)
    const 带隐藏 = {
      ...可见性,
      隐藏消息: [{ 说话者: '用户' as const, 文本: '我其实早就想表白了', 来源: '已撤回' }],
    }
    const 提示 = gouJianJunShiQiuZhuPrompt('E1 [用户] 在干嘛', '', 好感度, 带隐藏)
    expect(提示).toContain('【玩家看不到的消息（玩家不知道；只用于正确归因')
    expect(提示).toContain('H1 [玩家不知道] [用户] 我其实早就想表白了（已撤回）')
    expect(提示).toContain('不许引用原文')
  })

  it('好感度四维、总分与阶段一律落在未知分区', () => {
    const 提示 = 造提示({ 是否渣型: false, 随机性格: false, 对局模式: 'putong' })
    const 未知段 = 提示.split('【玩家不知道的事实')[1]
    expect(未知段).toContain('好感度四维')
    expect(未知段).toContain('430')
    expect(未知段).toContain('关系阶段')
    expect(未知段).toContain('熟悉')
  })
})

describe('军师输出层与纪律一致', () => {
  function 造回复(内容: Record<string, string>) {
    sheZhiMockTiaoYong(async () => ({
      neiRong: JSON.stringify(内容),
      yuanShuJu: null,
      xinXi: { role: 'assistant', neiRong: '' },
    }))
  }

  it('普通模式允许明说渣型与渣女，不再当后台身份词删掉', async () => {
    造回复({
      当前局面: 'TA是渣女，你自己勾的渣型',
      下一步怎么回: '先约一次看看',
      关键提醒: 'TA回得越来越慢',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: true, 性格: 'ISTJ', 随机性格: false, 对局模式: 'putong' }, 好感度)),
    )
    expect(结果.zhi_dao_fen_duan?.dangQianJuMian).toContain('渣女')
    expect(结果.zhi_dao_fen_duan?.dangQianJuMian).toContain('渣型')
  })

  it('随机模式拦下渣型、渣男、渣女等身份词', async () => {
    造回复({
      当前局面: 'TA是渣女，你自己勾的渣型',
      下一步怎么回: '先约一次看看',
      关键提醒: 'TA回得越来越慢',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: true, 随机性格: true, 对局模式: 'putong' }, 好感度)),
    )
    const 正文 = JSON.stringify(结果)
    expect(正文).not.toContain('渣女')
    expect(正文).not.toContain('渣型')
    expect(结果.zhi_dao_fen_duan?.xiaYiBuZenMeHui).toContain('先约一次看看')
  })

  it('随机模式对象是渣型时，劝放心投入与直接表白的句子被兜底删掉', async () => {
    造回复({
      当前局面: 'TA挺主动',
      下一步怎么回: '你可以放心投入\n直接表白吧\n先多聊两天',
      关键提醒: '',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: true, 随机性格: true, 对局模式: 'putong' }, 好感度)),
    )
    expect(结果.zhi_dao_fen_duan?.xiaYiBuZenMeHui).toBe('先多聊两天')
  })

  it('随机模式对象是正常角色时，不误删正常的鼓励话术', async () => {
    造回复({
      当前局面: 'TA挺主动',
      下一步怎么回: '你可以放心投入\n先多聊两天',
      关键提醒: '',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: false, 随机性格: true, 对局模式: 'putong' }, 好感度)),
    )
    expect(结果.zhi_dao_fen_duan?.xiaYiBuZenMeHui).toContain('你可以放心投入')
  })

  it('只留一条成品话术：多行候选里只保留第一条存活行', async () => {
    造回复({
      当前局面: 'TA问你去哪玩了',
      下一步怎么回: '那个地方我也去过\n周末要不要一起去看看',
      关键提醒: '',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: false, 随机性格: false, 对局模式: 'putong' }, 好感度)),
    )
    expect(结果.zhi_dao_fen_duan?.xiaYiBuZenMeHui).toBe('那个地方我也去过')
    expect(结果.zhi_dao_zheng_duan).not.toContain('周末要不要一起去看看')
  })

  it('阶段名与裸分数在输出层被拦下，正常时间数字保留', async () => {
    造回复({
      当前局面: '你们已经到暧昧期了',
      下一步怎么回: '你们这关系都430分了\n先约个饭',
      关键提醒: '聊了20分钟就回了，节奏还行',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: false, 随机性格: false, 对局模式: 'putong' }, 好感度)),
    )
    const 正文 = JSON.stringify(结果)
    expect(正文).toContain('暧昧')
    expect(正文).not.toContain('430')
    expect(结果.zhi_dao_fen_duan?.xiaYiBuZenMeHui).toBe('先约个饭')
    expect(结果.zhi_dao_fen_duan?.kanDaoDeJiXiang).toContain('20分钟')
  })

  it('阶段词放开，朋友与表白建议原样通过', async () => {
    造回复({
      当前局面: '你们是朋友，别急着表白。',
      下一步怎么回: '你俩认识这么久了，该主动点了。',
      关键提醒: '',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: false, 性格: 'ISTJ', 随机性格: false, 对局模式: 'putong' }, 好感度)),
    )
    expect(结果.zhi_dao_fen_duan?.dangQianJuMian).toBe('你们是朋友，别急着表白。')
    expect(结果.zhi_dao_fen_duan?.xiaYiBuZenMeHui).toContain('认识这么久了')
  })

  it('玩家自己太急时不被甩锅给渣型', async () => {
    造回复({
      当前局面: '你刚认识就表白了',
      下一步怎么回: '先退一步，慢慢聊',
      关键提醒: '',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: true, 随机性格: true, 对局模式: 'putong' }, 好感度)),
    )
    expect(结果.zhi_dao_fen_duan?.dangQianJuMian).toContain('你刚认识就表白了')
  })
})

describe('撤回原文一律不进军师，只留玩家可见的撤回提示', () => {
  function 造撤回记录(原文: string) {
    return [
      {
        id: 'w-1',
        fa_song_zhe_lei_xing: 'yonghu' as const,
        fa_song_zhe_ming: '用户',
        nei_rong: '对方撤回了一条消息',
        shi_jian: '12:00',
        yi_che_hui: true,
        neiRongYuanWen: 原文,
      },
      { id: '11111111-1111-4111-8111-111111111111', fa_song_zhe_lei_xing: 'yonghu' as const, fa_song_zhe_ming: '用户', nei_rong: '在吗', shi_jian: '12:01' },
    ]
  }

  it('撤回消息渲染成撤回提示，原文不进证据', () => {
    const 输入 = 整理军师输入(造撤回记录('我其实早就想表白了'))
    expect(输入.证据段.map((段) => 段.原始消息ID)).toEqual(['w-1', '11111111-1111-4111-8111-111111111111'])
    expect(输入.证据段[0].文本).toBe(huoQuFanYi('liaoTian', 'ninCheHuiLeYiTiaoXiaoXi'))
    expect(输入.证据段[0].是撤回提示).toBe(true)
    expect(输入.文本).not.toContain('我其实早就想表白了')
  })

  it('排位模式同样只看到撤回提示，不再有隐藏原文通道', () => {
    const 输入 = 整理军师输入(造撤回记录('我其实早就想表白了'))
    expect(输入.证据段.some((段) => 段.文本.includes('想表白'))).toBe(false)
    expect(对象属性(输入)).not.toContain('隐藏消息')
  })

  it('只有撤回提示时没有可分析内容，原文变化不影响指纹', () => {
    const 甲 = 整理军师输入([
      { id: 'w-1', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '用户', nei_rong: '撤回', shi_jian: '12:00', yi_che_hui: true, neiRongYuanWen: '版本一' },
    ])
    const 乙 = 整理军师输入([
      { id: 'w-1', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '用户', nei_rong: '撤回', shi_jian: '12:00', yi_che_hui: true, neiRongYuanWen: '版本二' },
    ])
    expect(甲.可分析).toBe(false)
    expect(甲.指纹).toBe(乙.指纹)
  })
})

function 对象属性(zhi: unknown): string {
  return Object.keys(zhi as Record<string, unknown>).join(',')
}
