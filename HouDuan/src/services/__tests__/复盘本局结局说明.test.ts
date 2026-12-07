import { beforeEach, describe, expect, it, vi } from 'vitest'

const { 查询, 消息列表, 调用模型, 落库 } = vi.hoisted(() => ({
  查询: vi.fn(),
  消息列表: vi.fn(),
  调用模型: vi.fn(),
  落库: vi.fn(async () => undefined),
}))

vi.mock('../../数据库', () => ({
  数据库: {
    query: 查询,
    connect: vi.fn(async () => ({ release: () => undefined, query: vi.fn() })),
  },
}))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    keys: vi.fn(async () => []),
    hget: vi.fn(async () => null),
    hset: vi.fn(async () => 1),
    sadd: vi.fn(async () => 1),
    smembers: vi.fn(async () => []),
    lrange: vi.fn(async () => []),
  },
}))
vi.mock('../../socket/io', () => ({ huoQuIo: vi.fn(() => null) }))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  jiLuAIJiLu: vi.fn(),
  jiLuXiaoXiCaoZuo: vi.fn(),
  jiLuSocketShiJian: vi.fn(),
}))
vi.mock('../消息', () => ({ 取消息列表: 消息列表 }))
vi.mock('../战绩', () => ({ gengXinFuPanNeiRong: 落库 }))
vi.mock('../关键事件提取', () => ({ tiQuBingLuoKuGuanJianShiJian: vi.fn(async () => []) }))
vi.mock('../文档文本提取', () => ({ buQiWenJianTiQuWenBen: vi.fn(async (lieBiao: unknown) => lieBiao) }))
vi.mock('../../utils/通用模型调用', () => ({ 按配置调用: 调用模型 }))

import { shengChengFuPan, shengChengFuPanZongJie, FuPanZongZiShuYuSuan } from '../复盘'
import type { DuiHuaLiShiXiang } from '../../types'

const YongHu = '11111111-1111-4111-8111-111111111111'
const JiaoSe = '22222222-2222-4222-8222-222222222222'
const DangAn = '33333333-3333-4333-8333-333333333333'

function kuShuJuXiaoXi(neiRong: string, faSongZhe: 'yonghu' | 'jiaose' = 'yonghu') {
  return {
    id: neiRong,
    hui_hua_id: JiaoSe,
    fa_song_zhe_id: YongHu,
    fa_song_zhe_lei_xing: faSongZhe,
    ai_biao_shi: false,
    nei_rong: neiRong,
    lei_xing: 'wenBen',
    shi_jian_chuo: Date.parse('2026-11-30T10:40:00.000Z'),
    yi_du: true,
    yi_che_hui: false,
  }
}

interface ZaoJu {
  zhuangTai?: string | null
  zhaiYao?: unknown
  kuaiZhaoZhuangTai?: string | null
  lieBiao?: ReturnType<typeof kuShuJuXiaoXi>[]
}

function zaoChaXun(ju: ZaoJu = {}) {
  查询
    .mockResolvedValueOnce({ rows: [{ 有效消息数: 2 }] })
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({
      rows: [{
        微信昵称: '小海',
        性别: '女',
        MBTI: 'ISTJ',
        是否渣型: false,
        结局状态: ju.zhuangTai === undefined ? 'sheng_li_shen_jing_bing' : ju.zhuangTai,
      }],
    })
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({
      rows: ju.kuaiZhaoZhuangTai === null && ju.zhaiYao === undefined
        ? []
        : [{
            结果状态: ju.kuaiZhaoZhuangTai === undefined ? 'sheng_li_shen_jing_bing' : ju.kuaiZhaoZhuangTai,
            摘要: ju.zhaiYao === undefined ? { lei_xing: '渣型角色诱导用户被视为神经病' } : ju.zhaiYao,
          }],
    })
  消息列表.mockResolvedValueOnce({
    lie_biao: ju.lieBiao ?? [kuShuJuXiaoXi('4'), kuShuJuXiaoXi('一串表情和数字')],
    zong_shu: 2,
  })
}

function moXingFanHui(zongJie: Record<string, unknown>) {
  调用模型.mockImplementationOnce(async () => ({
    neiRong: JSON.stringify({
      pi_zhu: [{ xu_hao: 1, pi_zhu_nei_rong: '这条发得有点跳', qing_gan: '中性' }],
      ju_pi_zhu: [{ xu_hao: 1, pi_zhu_nei_rong: '这句话有点意思', qing_gan: '中性' }],
      zong_jie: zongJie,
    }),
  }))
}

function quPrompt(): string {
  const xiaoXi = 调用模型.mock.calls[0][1] as { jiaoSe: string; neiRong: string }[]
  return xiaoXi.find((x) => x.jiaoSe === 'user')?.neiRong || ''
}

beforeEach(() => {
  查询.mockReset()
  消息列表.mockReset()
  调用模型.mockReset()
  落库.mockClear()
})

describe('复盘必须读到并讲明白本局结局', () => {
  it('复盘真的去读 游戏结局 表，退出稿时带回结果状态与摘要', async () => {
    zaoChaXun()
    moXingFanHui({
      jie_ju_lei_xing: '对方被你搞懵了',
      jie_ju_yuan_yin: '两条消息都太跳，被判成看不懂的人',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '发得太随意',
      gai_jin_jian_yi: '先说清楚在聊什么',
    })

    await shengChengFuPan(YongHu, JiaoSe, DangAn)

    const duJieJu = 查询.mock.calls.some(([yuJu]) => String(yuJu).includes('FROM "游戏结局"'))
    expect(duJieJu).toBe(true)
    const jieJuYuJu = 查询.mock.calls.map(([yuJu]) => String(yuJu)).find((yuJu) => yuJu.includes('FROM "游戏结局"'))
    expect(jieJuYuJu).toContain('"结果状态"')
    expect(jieJuYuJu).toContain('"摘要"')
    expect(jieJuYuJu).toContain('"用户ID" = $1')
    expect(jieJuYuJu).toContain('"角色ID" = $2')
  })

  it('提示词给出本局结局、胜利失败语义与摘要原因，并要求模型讲清怎么结束、为什么', async () => {
    zaoChaXun({ zhaiYao: { lei_xing: '渣型角色诱导用户被视为神经病' } })
    moXingFanHui({
      jie_ju_lei_xing: '对方被你搞懵了',
      jie_ju_yuan_yin: '两条消息都太跳',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '发得太随意',
      gai_jin_jian_yi: '先说清楚在聊什么',
    })

    await shengChengFuPan(YongHu, JiaoSe, DangAn)

    const tiShi = quPrompt()
    expect(tiShi).toContain('【本局结局】')
    expect(tiShi).toContain('对方被你搞懵了')
    expect(tiShi).toContain('胜利')
    expect(tiShi).toContain('判定依据：')
    expect(tiShi).toContain('jie_ju_lei_xing')
    expect(tiShi).toContain('jie_ju_yuan_yin')
  })

  it('失败结局在提示词里标成失败，不会和胜利混为一谈', async () => {
    zaoChaXun({ zhuangTai: 'shi_bai_shen_jing_bing', zhaiYao: { lei_xing: '正常角色判定用户为神经病' } })
    moXingFanHui({
      jie_ju_lei_xing: 'TA觉得你有点莫名其妙',
      jie_ju_yuan_yin: '连发乱码',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '太急',
      gai_jin_jian_yi: '慢一点',
    })

    const jieGuo = await shengChengFuPan(YongHu, JiaoSe, DangAn)

    const tiShi = quPrompt()
    expect(tiShi).toContain('TA觉得你有点莫名其妙')
    expect(tiShi).toContain('失败')
    expect(jieGuo?.fu_pan_nei_rong).toContain('本局结局：TA觉得你有点莫名其妙（失败）')
  })

  it('输出固定含结局类型与原因，且结局名称取真实结算值而非模型自造的名字', async () => {
    zaoChaXun()
    moXingFanHui({
      jie_ju_lei_xing: '莫名其妙结局',
      jie_ju_yuan_yin: '你发的两条消息都太跳，对方没看懂',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '发得太随意',
      gai_jin_jian_yi: '先说清楚在聊什么',
    })

    const jieGuo = await shengChengFuPan(YongHu, JiaoSe, DangAn)
    const zongJie = jieGuo?.fu_pan_nei_rong || ''

    expect(zongJie).toContain('本局结局：对方被你搞懵了（胜利）')
    expect(zongJie).toContain('结局原因：你发的两条消息都太跳')
    expect(zongJie).not.toContain('莫名其妙结局')
  })

  it('结局两条排在最前，五行上限不截断结局字段', async () => {
    zaoChaXun()
    moXingFanHui({
      jie_ju_lei_xing: '对方被你搞懵了',
      jie_ju_yuan_yin: '两条消息都太跳',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '发得太随意',
      gai_jin_jian_yi: '先说清楚在聊什么',
    })

    const jieGuo = await shengChengFuPan(YongHu, JiaoSe, DangAn)
    const hangLie = (jieGuo?.fu_pan_nei_rong || '').split('\n').filter(Boolean)

    // 需求6：用户表现并进结局原因，总结由 5 行收敛为 4 行。
    expect(hangLie).toHaveLength(4)
    expect(hangLie[0]).toContain('本局结局：')
    expect(hangLie[1]).toContain('结局原因：')
    expect(hangLie[2]).toContain('对象类型：')
    expect(hangLie[3]).toContain('改进建议：')
    expect(Array.from(jieGuo?.fu_pan_nei_rong || '').length).toBeLessThanOrEqual(FuPanZongZiShuYuSuan)
  })

  it('模型漏写结局字段时用真实结算值补齐，不让玩家看不到结局', () => {
    const zongJie = shengChengFuPanZongJie(
      {
        zong_jie: {
          dui_xiang_lei_xing: '正常',
          yong_hu_biao_xian: '发得太随意',
          gai_jin_jian_yi: '先说清楚在聊什么',
        },
      },
      {
        leiXing: 'sheng_li_shen_jing_bing',
        leiXingWenAn: '对方被你搞懵了',
        shiFouTongGuan: true,
        yuanYin: '渣型角色诱导用户被视为神经病',
      },
    )

    expect(zongJie).toContain('本局结局：对方被你搞懵了（胜利）')
    expect(zongJie).toContain('结局原因：你发的东西让TA彻底看不懂')
    expect(zongJie).not.toContain('渣型')
    expect(zongJie.split('\n')).toHaveLength(4)
  })

  it('摘要不是对象时也能取出原因，摘要为空时提示词不崩且仍要求讲清结局', async () => {
    zaoChaXun({ zhaiYao: null })
    moXingFanHui({
      jie_ju_lei_xing: '对方被你搞懵了',
      jie_ju_yuan_yin: '说不清在聊什么',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '发得太随意',
      gai_jin_jian_yi: '先说清楚在聊什么',
    })

    const jieGuo = await shengChengFuPan(YongHu, JiaoSe, DangAn)

    expect(quPrompt()).toContain('【本局结局】')
    expect(jieGuo?.fu_pan_nei_rong).toContain('本局结局：对方被你搞懵了')
    expect(jieGuo?.fu_pan_nei_rong).toContain('结局原因：说不清在聊什么')
  })

  it('角色结局状态优先于首次快照，快照摘要原因仍然带上', async () => {
    zaoChaXun({
      zhuangTai: 'shi_bai_mian_da_rao',
      kuaiZhaoZhuangTai: 'sheng_li_shen_jing_bing',
      zhaiYao: { lei_xing: '好感度归零' },
    })
    moXingFanHui({
      jie_ju_lei_xing: '',
      jie_ju_yuan_yin: '',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '发得太随意',
      gai_jin_jian_yi: '先说清楚在聊什么',
    })

    const jieGuo = await shengChengFuPan(YongHu, JiaoSe, DangAn)

    expect(jieGuo?.fu_pan_nei_rong).toContain('本局结局：TA将你设为了免打扰（失败）')
    expect(jieGuo?.fu_pan_nei_rong).toContain('结局原因：你把这局的分耗光了')
  })

  it('读不到任何结局状态时不造结局，提示词要求按聊天真实收场方式写', async () => {
    zaoChaXun({ zhuangTai: null, kuaiZhaoZhuangTai: null, zhaiYao: null })
    moXingFanHui({
      jie_ju_lei_xing: '聊着聊着没下文了',
      jie_ju_yuan_yin: '两边都没接话',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '发得太随意',
      gai_jin_jian_yi: '先说清楚在聊什么',
    })

    const jieGuo = await shengChengFuPan(YongHu, JiaoSe, DangAn)
    const tiShi = quPrompt()

    expect(tiShi).toContain('本局还没有结算出结局状态')
    expect(jieGuo?.fu_pan_nei_rong).toContain('本局结局：聊着聊着没下文了')
    expect(jieGuo?.fu_pan_nei_rong).not.toContain('胜利')
  })
})

describe('结局读物与解析同源', () => {
  it('结局名称直接复用 utils/结局 的映射，不另写一张表', async () => {
    const { 渲染结局文案 } = await import('../../utils/结局')
    expect(渲染结局文案('sheng_li_shen_jing_bing', '女')).toBe('对方被你搞懵了')
    zaoChaXun()
    moXingFanHui({
      jie_ju_lei_xing: '对方被你搞懵了',
      jie_ju_yuan_yin: '太跳',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '随意',
      gai_jin_jian_yi: '慢点',
    })
    const jieGuo = await shengChengFuPan(YongHu, JiaoSe, DangAn)
    expect(jieGuo?.fu_pan_nei_rong).toContain('对方被你搞懵了')
  })

  it('文本型 zong_jie 仍按五行上限保留，不因新增字段被砍到三行', () => {
    const wenBen = ['本局结局：A', '结局原因：B', '对象类型：正常', '用户表现：C', '改进建议：D', '多余第六行：E'].join('\n')
    const jieGuo = shengChengFuPanZongJie({ zong_jie: wenBen })
    expect(jieGuo.split('\n')).toHaveLength(5)
    expect(jieGuo).not.toContain('多余第六行')
  })

  it('提示词里的结局依据来自摘要 lei_xing，且换成玩家能读的说法', async () => {
    zaoChaXun({ zhaiYao: { lei_xing: '渣型角色诱导用户被视为神经病', hao_gan_du: 0 } })
    moXingFanHui({
      jie_ju_lei_xing: '对方被你搞懵了',
      jie_ju_yuan_yin: '太跳',
      dui_xiang_lei_xing: '正常',
      yong_hu_biao_xian: '随意',
      gai_jin_jian_yi: '慢点',
    })
    await shengChengFuPan(YongHu, JiaoSe, DangAn)
    const tiShi = quPrompt()
    expect(tiShi).toContain('判定依据：你发的东西让TA彻底看不懂')
    expect(tiShi).not.toContain('渣型角色诱导用户被视为神经病')
  })
})

describe('结局字段不会被预算截断', () => {
  it('预算上限已放宽到能容纳五个字段', () => {
    expect(FuPanZongZiShuYuSuan).toBeGreaterThanOrEqual(700)
  })

  it('超长结局原因按字段上限收，不影响其它字段', () => {
    const zongJie = shengChengFuPanZongJie(
      {
        zong_jie: {
          jie_ju_lei_xing: '对方被你搞懵了',
          jie_ju_yuan_yin: '很'.repeat(200),
          dui_xiang_lei_xing: '正常',
          yong_hu_biao_xian: '随意',
          gai_jin_jian_yi: '慢点',
        },
      },
      {
        leiXing: 'sheng_li_shen_jing_bing',
        leiXingWenAn: '对方被你搞懵了',
        shiFouTongGuan: true,
        yuanYin: '',
      },
    )
    const hangLie = zongJie.split('\n')
    expect(hangLie).toHaveLength(4)
    // 需求6：结局原因合写了用户表现，字段预算相应是两个小字段之和。
    expect(Array.from(hangLie[1].replace('结局原因：', '')).length).toBeLessThanOrEqual(80)
    expect(hangLie[3]).toContain('改进建议：慢点')
  })
})

describe('结局原因文案走翻译表且不露后台词', () => {
  it('结算摘要里出现的每个 lei_xing 都有玩家可读对照，且不含后台身份词与分数', async () => {
    const { fanYi } = await import('../../config/translations')
    const duiZhao = fanYi.fuPanJieJuYuanYin as Record<string, string>
    const jieSuanLeiXing = [
      '用户向渣型表白',
      '用户主动表白成功',
      '过早表白',
      '用户与渣型互删',
      '用户与正常角色互删',
      '用户识破渣型',
      '用户错误识破正常角色',
      '渣型角色诱导用户被视为神经病',
      '正常角色判定用户为神经病',
      '对方删除用户',
      '对方删除用户（提示词注入）',
      '好感度归零',
      '用户接受渣型表白',
      'AI主动表白成功',
      '用户拒绝正常角色表白',
      '用户主动放弃挑战',
    ]
    for (const leiXing of jieSuanLeiXing) {
      const wenAn = duiZhao[leiXing]
      expect(wenAn, `${leiXing} 缺少玩家可读的结局原因文案`).toBeTruthy()
      expect(wenAn, `${leiXing} 的文案露了后台身份词`).not.toMatch(/渣型|渣男|渣女|MBTI|信任度|亲密度|趣味度|关怀度|好感度|总分|关系阶段/)
      expect(wenAn, `${leiXing} 的文案带分数`).not.toMatch(/\d+\s*分/)
    }
  })

  it('未知摘要口径原样透传，交给模型按聊天记录自行表述', async () => {
    const { zhuanHuanJieJuYuanYin } = await import('../复盘')
    expect(zhuanHuanJieJuYuanYin('某个没见过的新口径')).toBe('某个没见过的新口径')
    expect(zhuanHuanJieJuYuanYin('')).toBe('')
  })
})

describe('类型契约', () => {
  it('DuiHuaLiShiXiang 仍按原契约传入，不被结局改造污染', () => {
    const xiaoXi: DuiHuaLiShiXiang = {
      fa_song_zhe_lei_xing: 'yonghu',
      fa_song_zhe_ming: '你',
      nei_rong: '4',
      shi_jian: '18:40',
    }
    expect(xiaoXi.nei_rong).toBe('4')
  })
})
