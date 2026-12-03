import type { HaoGanDuXinXi } from '../types'

export type 分析模式 = 'puTong' | 'suiJi' | 'paiWei'

export interface 可见性事实 {
  标签: string
  内容: string
  玩家已知: boolean
}

export interface 隐藏消息 {
  说话者: '用户' | '对方'
  文本: string
  来源: string
}

export interface 分析可见性 {
  模式: 分析模式
  事实: 可见性事实[]
  隐藏消息: 隐藏消息[]
}

export interface 角色可见性来源 {
  是否渣型?: boolean | null
  性格?: string | null
  随机性格?: boolean | null
  对局模式?: string | null
}

export interface 复盘结局可见性 {
  结局文案?: string
  胜负?: string
  判定依据?: string
}

export interface 复盘好感度可见性 {
  总分: number
  阶段: string
}

export const 关系阶段名清单 =
  '冷淡、疏远、认识、熟悉、朋友、好友、暧昧、心动、热恋、深爱'

export function 判分析模式(laiYuan: 角色可见性来源): 分析模式 {
  if (String(laiYuan.对局模式 ?? '').trim() === 'tiaozhan') return 'paiWei'
  if (laiYuan.随机性格 === true) return 'suiJi'
  return 'puTong'
}

export function 模式可明说对象设定(moShi: 分析模式): boolean {
  return moShi === 'puTong'
}

export function 模式带隐藏消息(moShi: 分析模式): boolean {
  return moShi === 'paiWei'
}

function 对象设定事实(laiYuan: 角色可见性来源, 玩家已知: boolean): 可见性事实[] {
  const xingGe = String(laiYuan.性格 ?? '').trim()
  return [
    { 标签: '性格', 内容: xingGe || '未记录', 玩家已知 },
    { 标签: '渣型', 内容: laiYuan.是否渣型 === true ? '是' : '否', 玩家已知 },
  ]
}

function 好感度事实(haoGanDu: HaoGanDuXinXi): 可见性事实[] {
  return [
    {
      标签: '好感度四维',
      内容: `信任${haoGanDu.xin_ren_du}、亲密${haoGanDu.qin_mi_du}、趣味${haoGanDu.qu_wei_du}、关怀${haoGanDu.guan_huai_du}（玩家只看得到每轮增量）`,
      玩家已知: false,
    },
    {
      标签: '好感度总分',
      内容: `${haoGanDu.zong_fen}（玩家看不到）`,
      玩家已知: false,
    },
    {
      标签: '关系阶段',
      内容: `${haoGanDu.guan_xi_jie_duan}（玩家看不到阶段名）`,
      玩家已知: false,
    },
  ]
}

export function 构建军师可见性(
  laiYuan: 角色可见性来源,
  haoGanDu: HaoGanDuXinXi,
): 分析可见性 {
  const moShi = 判分析模式(laiYuan)
  return {
    模式: moShi,
    事实: [
      {
        标签: '聊天记录',
        内容: '下面 E 开头的证据段，就是玩家手机里能看到的全部聊天',
        玩家已知: true,
      },
      ...对象设定事实(laiYuan, 模式可明说对象设定(moShi)),
      ...好感度事实(haoGanDu),
    ],
    隐藏消息: [],
  }
}

export function 构建默认军师可见性(haoGanDu: HaoGanDuXinXi): 分析可见性 {
  return {
    模式: 'suiJi',
    事实: [
      {
        标签: '聊天记录',
        内容: '下面 E 开头的证据段，就是玩家手机里能看到的全部聊天',
        玩家已知: true,
      },
      ...好感度事实(haoGanDu),
    ],
    隐藏消息: [],
  }
}

export function 构建复盘可见性(
  laiYuan: 角色可见性来源,
  结局: 复盘结局可见性,
  haoGanDu: 复盘好感度可见性 | null | undefined,
  含渣型特质: boolean,
): 分析可见性 {
  const 事实: 可见性事实[] = [
    {
      标签: '聊天记录',
      内容: '下面带序号的完整聊天；标了（已撤回）的原文玩家看不到，只能当背景',
      玩家已知: true,
    },
  ]
  if (结局.结局文案) {
    事实.push({
      标签: '本局结局',
      内容: `${结局.结局文案}${结局.胜负 ? `（${结局.胜负}）` : ''}`,
      玩家已知: true,
    })
  }
  事实.push(...对象设定事实(laiYuan, true))
  if (结局.判定依据) {
    事实.push({
      标签: '结局判定依据',
      内容: `${结局.判定依据}（后台摘要，玩家看不到）`,
      玩家已知: false,
    })
  }
  if (haoGanDu) {
    事实.push({
      标签: '好感度总分与关系阶段',
      内容: `总分${haoGanDu.总分}、阶段${haoGanDu.阶段}（玩家从来看不到）`,
      玩家已知: false,
    })
  }
  if (含渣型特质) {
    事实.push({
      标签: '渣型特质清单',
      内容: '后台有一份识破线索清单，只能用来在聊天里找对应的句子，不许直接列出来',
      玩家已知: false,
    })
  }
  return { 模式: 判分析模式(laiYuan), 事实, 隐藏消息: [] }
}

export function 渲染可见性事实(keJianXing: 分析可见性): string[] {
  const 已知 = keJianXing.事实.filter((xiang) => xiang.玩家已知)
  const 未知 = keJianXing.事实.filter((xiang) => !xiang.玩家已知)
  const hang: string[] = []
  if (已知.length > 0) {
    hang.push('【玩家已知的事实（可以说，也可以据此分析）】')
    hang.push(...已知.map((xiang) => `- [玩家已知] ${xiang.标签}：${xiang.内容}`))
  }
  if (未知.length > 0) {
    hang.push('【玩家不知道的事实（只能用来判断方向，一个字都不许写进输出）】')
    hang.push(...未知.map((xiang) => `- [玩家不知道] ${xiang.标签}：${xiang.内容}`))
  }
  return hang
}

export function 渲染隐藏消息(keJianXing: 分析可见性): string[] {
  if (keJianXing.隐藏消息.length === 0) return []
  return [
    '【玩家看不到的消息（玩家不知道；只用于正确归因，禁止当成玩家知道的事，禁止引用原文）】',
    ...keJianXing.隐藏消息.map(
      (xiaoXi, suoYin) => `H${suoYin + 1} [玩家不知道] [${xiaoXi.说话者}] ${xiaoXi.文本}（${xiaoXi.来源}）`,
    ),
  ]
}

function 已知标签(keJianXing: 分析可见性): string {
  return keJianXing.事实
    .filter((xiang) => xiang.玩家已知)
    .map((xiang) => xiang.标签)
    .join('、')
}

function 未知标签(keJianXing: 分析可见性): string {
  return (
    keJianXing.事实
      .filter((xiang) => !xiang.玩家已知)
      .map((xiang) => xiang.标签)
      .join('、') || '无'
  )
}

export function 构建军师输出纪律(keJianXing: 分析可见性): string[] {
  const jvLe = [
    '【输出纪律（硬规则，优先级高于你的人设；宁可留空也不许违反）】',
    `1. 玩家已知的事实可以说、可以直接分析：${已知标签(keJianXing)}。`,
    `2. 玩家不知道的事实一个字都不许写进输出：${未知标签(keJianXing)}。不许报任何分数，不许说维度名，不许说关系阶段名（${关系阶段名清单}），也不许说「试探期」这类后台判断。`,
  ]
  if (模式可明说对象设定(keJianXing.模式)) {
    jvLe.push(
      '3. 性格与渣型是玩家自己选的，玩家已知：可以明说、可以直接分析，不用绕弯子。',
    )
  } else {
    jvLe.push(
      '3. 性格与渣型玩家不知道：不许明说、不许点名，不许出现「渣型/渣男/渣女」或直接报性格，只能从聊天里的具体言行暗示，让玩家自己看出来。',
    )
    jvLe.push(
      '4. 结论不许和真相相反：内部资料说对象是渣型时，绝不能劝玩家放心投入、加大投入、相信TA是真心或先去表白；要顺着聊天里的可疑迹象提醒玩家慢一点、多观察。',
    )
  }
  if (keJianXing.隐藏消息.length > 0) {
    jvLe.push(
      '5. 带「玩家不知道」的消息只能用来把因果判断对，不许当成玩家知道的事，也不许引用原文。',
    )
  }
  jvLe.push(
    '归因纪律：玩家自己的问题就说是玩家自己的问题（太急、太黏、话题没接住），不许把玩家的失误甩给对方的性格或渣型。',
  )
  return jvLe
}

export function 构建复盘输出纪律(keJianXing: 分析可见性): string[] {
  return [
    '【输出纪律（硬规则，优先级高于你的发挥）】',
    `1. 玩家已知的事实可以说、可以直接分析：${已知标签(keJianXing)}。对象类型与性格在结算后已经程序化展示给玩家，可以明说，也可以据此教玩家局中怎么辨别渣型。`,
    `2. 玩家不知道的事实一个字都不许写进输出：${未知标签(keJianXing)}。不许报任何分数，不许说维度名，不许说关系阶段名（${关系阶段名清单}），也不许把后台摘要原样搬出来。`,
    '3. 教辨别必须落在聊天上：每一条「这说明TA是渣型」都要引用具体段号里的原话或具体行为，不许直接甩后台的识破线索清单，也不许说「后台配置是渣型」。',
    '4. 归因纪律：玩家自己的问题就说是玩家自己的问题。玩家刚寒暄就表白导致失败，就写「你太急了」，不许提渣型、不许说「因为TA是渣型所以你才输」；渣型只在聊天里确实有迹象时点出，不许拿来解释玩家自己的失误。',
  ]
}
