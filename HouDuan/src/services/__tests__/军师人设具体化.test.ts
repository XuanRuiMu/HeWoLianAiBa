import { afterEach, describe, expect, it } from 'vitest'
import { JunShiPeiZhi, 玄锐暮人设, 玄锐暮人设文本 } from '../../config/军师配置'
import { 构建军师可见性, 判分析模式, type 分析可见性, type 角色可见性来源 } from '../分析可见性'
import { gouJianJunShiQiuZhuPrompt } from '../Prompt构建器'
import { shengChengJunShiZhiDao } from '../军师求助'
import { sheZhiMockTiaoYong, type 调用参数 } from '../../utils/通用模型调用'
import type { DuiHuaLiShiXiang, JunShiQiuZhuCanShu } from '../../types'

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

function 造回复(内容: Record<string, string>, 捕获?: 调用参数[]): void {
  sheZhiMockTiaoYong(async (canShu) => {
    捕获?.push(canShu)
    return {
      neiRong: JSON.stringify(内容),
      yuanShuJu: null,
      xinXi: { role: 'assistant', neiRong: '' },
    }
  })
}

afterEach(() => {
  sheZhiMockTiaoYong(null)
})

describe('军师是一个写死的具体的人', () => {
  const 系统提示 = JunShiPeiZhi.xuanRuiMu.xiTongTiShi

  it('人设只写天津人、会看人、爱点评这三件事', () => {
    for (const 关键词 of ['天津人', '淡淡的幽默感', '你真正的长处是看人', '点评']) {
      expect(系统提示).toContain(关键词)
    }
    expect(Object.keys(玄锐暮人设).sort()).toEqual(['怎么看人', '怎么点评', '怎么说话', '是谁'].sort())
  })

  it('指出意图靠行为推，不猜对方心里想什么', () => {
    expect(系统提示).toContain('不去猜对方脑子里怎么想')
    expect(系统提示).toContain('看不准就说看不准')
  })

  it('幽默式批评写明边界，骂完要给下一步', () => {
    expect(系统提示).toContain('点评只对事不对人')
    expect(系统提示).toContain('可以说这句话说得笨、这个时机挑得不好，不能说这个人不行')
    expect(系统提示).toContain('朋友正在难受的事，不开玩笑')
    expect(系统提示).toContain('每次点评后面都要跟一句能用的')
  })

  it('旧的身份设定已经删干净', () => {
    for (const 旧词 of ['二十二岁', '程序员', 'AI 相关', 'Minecraft', '燃烧之陨', '谈过两段', '恋爱观', '骂醒']) {
      expect(系统提示).not.toContain(旧词)
    }
  })

  it('天津味留在说法里：不学方言词与口音，也不把幽默一起禁掉', () => {
    expect(系统提示).toContain('天津味在说法上')
    expect(系统提示).toContain('不学方言词、不模仿口音、不堆地域梗')
    expect(系统提示).toContain('天津人的松弛和幽默留在说法里')
    expect(系统提示).not.toContain('不要使用方言腔')
  })

  it('人设只写一份，系统提示从同一份文本展开', () => {
    expect(系统提示.startsWith(玄锐暮人设文本)).toBe(true)
    expect(系统提示.indexOf(玄锐暮人设文本)).toBe(0)
    expect(系统提示.split('性别和性取向都不设定')).toHaveLength(2)
  })

  it('通用模块原文保留在人设后面', () => {
    expect(系统提示).toContain('【表达与格式】')
    expect(系统提示).toContain('【你能知道什么、不能说什么】')
    expect(系统提示.indexOf('【表达与格式】')).toBe(玄锐暮人设文本.length + 2)
    expect(系统提示).toContain('回答必须是且仅是一个 JSON 对象')
    expect(系统提示).toContain('绝对禁止编造对方的心理活动')
    expect(系统提示).toContain('每一条判断都必须能在聊天记录里找到一句具体的话当依据')
    expect(系统提示).toContain('每个键的取值不得超过该键标注的字数上限')
  })

  it('三个模式的判定不受人设影响', () => {
    expect(判分析模式({ 对局模式: 'putong', 随机性格: false })).toBe('puTong')
    expect(判分析模式({ 对局模式: 'putong', 随机性格: true })).toBe('suiJi')
    expect(判分析模式({ 对局模式: 'tiaozhan', 随机性格: false })).toBe('paiWei')
  })
})

describe('人设不含可逐字复读的台词', () => {
  it('人设字段里没有引号包裹的原句，也没有说字加冒号的台词格式', () => {
    const 人设全文 = Object.values(玄锐暮人设).flat().join('\n')
    expect(人设全文).not.toMatch(/[「」“”"]/)
    expect(人设全文).not.toMatch(/说\s*[：:]/)
  })

  it('整份系统提示里没有被引号包住的整句台词', () => {
    const 系统提示 = JunShiPeiZhi.xuanRuiMu.xiTongTiShi
    expect(系统提示).not.toMatch(/说\s*[：:]\s*[「“"]/)
    const 引号片段 = [...系统提示.matchAll(/「([^」]*)」|“([^”]*)”|"([^"]*)"/g)]
    for (const 匹配 of 引号片段) {
      const 片段 = 匹配[1] ?? 匹配[2] ?? 匹配[3] ?? ''
      expect(片段.length).toBeLessThanOrEqual(16)
      expect(片段).not.toMatch(/[。！？…]/)
    }
  })
})

describe('人设只改怎么说，不改看到什么', () => {
  it('普通模式仍把性格与渣型放在玩家已知', () => {
    const 提示 = 造提示({ 是否渣型: true, 性格: 'ISTJ', 随机性格: false, 对局模式: 'putong' })
    const [已知段, 未知段] = 提示.split('【玩家不知道的事实')
    expect(已知段).toContain('- [玩家已知] 性格：ISTJ')
    expect(已知段).toContain('- [玩家已知] 渣型：是')
    expect(未知段).not.toContain('[玩家已知] 渣型')
    expect(提示).toContain('可以明说、可以直接分析')
    expect(提示).toContain('不许说关系阶段名')
  })

  it('随机模式仍只许暗示，且不许和真相相反', () => {
    const 提示 = 造提示({ 是否渣型: true, 性格: 'ISTJ', 随机性格: true, 对局模式: 'putong' })
    const [已知段, 未知段] = 提示.split('【玩家不知道的事实')
    expect(已知段).not.toContain('[玩家已知] 渣型')
    expect(已知段).not.toContain('[玩家已知] 性格')
    expect(未知段).toContain('[玩家不知道] 性格：ISTJ')
    expect(未知段).toContain('[玩家不知道] 渣型：是')
    expect(提示).toContain('不许明说、不许点名')
    expect(提示).toContain('绝不能劝玩家放心投入')
  })

  it('排位模式仍把玩家看不到的消息单独隔离', () => {
    const 可见性 = 构建军师可见性({ 对局模式: 'tiaozhan', 是否渣型: false }, 好感度)
    const 提示 = gouJianJunShiQiuZhuPrompt('E1 [用户] 在干嘛', '', 好感度, {
      ...可见性,
      隐藏消息: [{ 说话者: '用户', 文本: '我其实早就想表白了', 来源: '已撤回' }],
    })
    expect(提示).toContain('【玩家看不到的消息（玩家不知道；只用于正确归因')
    expect(提示).toContain('H1 [玩家不知道] [用户] 我其实早就想表白了（已撤回）')
    expect(提示).toContain('不许引用原文')
  })
})

describe('人设不影响清洗与过滤链路', () => {
  it('后台分数、阶段名与劝进话术照样被清掉，人设化的正常话留下', async () => {
    造回复({
      当前局面: '你们已经到暧昧期了，好感度430分',
      下一步怎么回: '我见过太多这种开局\n先别急着表白\n你可以放心投入',
      关键提醒: 'TA这几次都隔很久才回',
    })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: true, 随机性格: true, 对局模式: 'putong' }, 好感度)),
    )
    const 正文 = JSON.stringify(结果.zhi_dao_fen_duan)
    expect(正文).not.toContain('430')
    expect(正文).toContain('暧昧')
    expect(正文).not.toContain('放心投入')
    expect(结果.zhi_dao_fen_duan?.xiaYiBuZenMeHui).toBe('我见过太多这种开局')
    expect(结果.zhi_dao_fen_duan?.kanDaoDeJiXiang).toContain('隔很久才回')
  })

  it('关键提醒里的口语调侃不被整句过滤吃掉', async () => {
    const 调侃 = '你这几句问得跟查户口似的，急啥，先把话头接住再说'
    造回复({ 当前局面: '刚寒暄完', 下一步怎么回: '你呢', 关键提醒: 调侃 })
    const 结果 = await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: false, 随机性格: false, 对局模式: 'putong' }, 好感度)),
    )
    expect(结果.zhi_dao_fen_duan?.kanDaoDeJiXiang).toBe(调侃)
  })

  it('模型收到的系统消息就是配置里的那份人设原文', async () => {
    const 捕获: 调用参数[] = []
    造回复({ 当前局面: '刚寒暄完', 下一步怎么回: '你呢', 关键提醒: '' }, 捕获)
    await shengChengJunShiZhiDao(
      造参数(构建军师可见性({ 是否渣型: false, 随机性格: false, 对局模式: 'putong' }, 好感度)),
    )
    const 系统消息 = 捕获[0]?.xiaoXi.find((条) => 条.jiaoSe === 'system')
    expect(String(系统消息?.neiRong)).toBe(JunShiPeiZhi.xuanRuiMu.xiTongTiShi)
  })
})
