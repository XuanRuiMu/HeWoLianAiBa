import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import type { 调用参数, 调用结果 } from '../../utils/通用模型调用'
import {
  shengChengBingLuoKuRiCheng,
  jieXiRiChengShuZu,
  重置日程负缓存,
  type RiChengJiaoSe,
} from '../日程生成'
import { sheZhiMockTiaoYong } from '../../utils/通用模型调用'
import { xieRuRiCheng, duQuRiCheng } from '../角色日程'

vi.mock('../角色日程', async (importActual) => {
  const actual = await importActual<typeof import('../角色日程')>()
  return {
    ...actual,
    xieRuRiCheng: vi.fn(actual.xieRuRiCheng),
    duQuRiCheng: vi.fn(actual.duQuRiCheng),
  }
})

const jiaoSe: RiChengJiaoSe = {
  ming_zi: '糖糖',
  shen_fen: '大学生',
  nian_ling: 20,
  xi_hao: ['摄影'],
  cheng_shi: '长沙',
}

const 调用记录: 调用参数[] = []

function 安装Mock(返回内容: string): void {
  sheZhiMockTiaoYong(async (canShu: 调用参数) => {
    调用记录.push(canShu)
    return {
      neiRong: 返回内容,
      siKaoNeiRong: '',
      yuanShuJu: {},
      xinXi: { role: 'assistant', neiRong: '' },
    }
  })
}

beforeEach(() => {
  重置日程负缓存()
  调用记录.length = 0
  vi.mocked(xieRuRiCheng).mockReset()
  vi.mocked(duQuRiCheng).mockReset()
})

afterEach(() => {
  sheZhiMockTiaoYong(null)
  重置日程负缓存()
  vi.useRealTimers()
})

describe('日程生成使用独立模型配置', () => {
  it('实际调用新模型类型且允许数组格式（text、关闭思考、后台优先级、4000Tokens、温度0）', async () => {
    安装Mock('[{"shi_jian":"07:30","huo_dong":"起床洗漱"}]')
    vi.mocked(xieRuRiCheng).mockResolvedValue(true)

    const 结果 = await shengChengBingLuoKuRiCheng('r-1', jiaoSe, 'Asia/Shanghai')
    expect(结果).toBe(true)
    expect(调用记录.length).toBe(1)

    const c = 调用记录[0]
    expect(c.响应格式?.type).toBe('text')
    expect(c.思考模式).toBe('disabled')
    expect(c.最大Tokens).toBe(4000)
    expect(c.wenDu).toBe(0)
    expect(c.优先级).toBe('后台')
    const 用户消息 = c.xiaoXi.find((m) => m.jiaoSe === 'user')
    expect(用户消息?.neiRong).toContain('只输出 JSON 数组')
  })

  it('顶层 JSON 数组可落库成功', async () => {
    安装Mock('[{"shi_jian":"08:00","huo_dong":"早餐"},{"shi_jian":"12:00","huo_dong":"吃饭"}]')
    vi.mocked(xieRuRiCheng).mockResolvedValue(true)

    const 结果 = await shengChengBingLuoKuRiCheng('r-2', jiaoSe, 'Asia/Shanghai')
    expect(结果).toBe(true)

    const 调用 = vi.mocked(xieRuRiCheng).mock.calls[0]
    expect(调用[0]).toBe('r-2')
    const 段落 = 调用[3]
    expect(段落.length).toBe(2)
    expect(段落[0]).toEqual({ shiJian: '08:00', huoDong: '早餐' })
    expect(段落[1]).toEqual({ shiJian: '12:00', huoDong: '吃饭' })
  })

  it('空响应：一次失败后第二次不再打模型（负缓存命中）', async () => {
    安装Mock('')

    const 第一次 = await shengChengBingLuoKuRiCheng('r-3', jiaoSe, 'Asia/Shanghai')
    expect(第一次).toBe(false)
    expect(调用记录.length).toBe(1)

    const 第二次 = await shengChengBingLuoKuRiCheng('r-3', jiaoSe, 'Asia/Shanghai')
    expect(第二次).toBe(false)
    expect(调用记录.length).toBe(1)
  })

  it('垃圾文本：失败后缓存命中，不再打模型', async () => {
    安装Mock('现在天气真好，不想排日程。')

    await shengChengBingLuoKuRiCheng('r-4', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)

    await shengChengBingLuoKuRiCheng('r-4', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)
  })

  it('不同角色不受其他角色缓存影响', async () => {
    安装Mock('[{"shi_jian":"09:00","huo_dong":"上课"}]')
    vi.mocked(xieRuRiCheng).mockResolvedValue(true)

    await shengChengBingLuoKuRiCheng('r-5-a', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)

    await shengChengBingLuoKuRiCheng('r-5-b', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(2)
  })

  it('不同日期不共享负缓存：跨零点但未过 TTL 仍重新打模型', async () => {
    const 第一日二十三时五十分 = new Date('2026-11-16T15:50:00Z').getTime()
    vi.setSystemTime(第一日二十三时五十分)

    安装Mock('')
    await shengChengBingLuoKuRiCheng('r-6', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)
    await shengChengBingLuoKuRiCheng('r-6', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)

    vi.setSystemTime(第一日二十三时五十分 + 20 * 60 * 1000)
    安装Mock('[{"shi_jian":"09:00","huo_dong":"上课"}]')
    vi.mocked(xieRuRiCheng).mockResolvedValue(true)
    await shengChengBingLuoKuRiCheng('r-6', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(2)
  })

  it('成功落库后不残留负缓存，随后的失败仍会重新打模型', async () => {
    const 基准 = new Date('2026-11-16T02:00:00Z').getTime()
    vi.setSystemTime(基准)

    安装Mock('')
    await shengChengBingLuoKuRiCheng('r-9', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)

    vi.setSystemTime(基准 + 31 * 60 * 1000)
    安装Mock('[{"shi_jian":"10:00","huo_dong":"会议"}]')
    vi.mocked(xieRuRiCheng).mockResolvedValue(true)
    const 成功 = await shengChengBingLuoKuRiCheng('r-9', jiaoSe, 'Asia/Shanghai')
    expect(成功).toBe(true)
    expect(调用记录.length).toBe(2)

    安装Mock('')
    await shengChengBingLuoKuRiCheng('r-9', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(3)
    await shengChengBingLuoKuRiCheng('r-9', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(3)
  })

  it('并发失败写入的负缓存会被随后成功的一次清除', async () => {
    let 放行首次: (结果: 调用结果) => void = () => undefined
    const 首次 = new Promise<调用结果>((jieJue) => {
      放行首次 = jieJue
    })
    let 次数 = 0
    sheZhiMockTiaoYong(() => {
      次数 += 1
      if (次数 === 1) return 首次
      return Promise.resolve({ neiRong: '', siKaoNeiRong: '', yuanShuJu: {}, xinXi: { role: 'assistant', neiRong: '' } })
    })
    vi.mocked(xieRuRiCheng).mockResolvedValue(true)

    const 先到 = shengChengBingLuoKuRiCheng('r-10', jiaoSe, 'Asia/Shanghai')
    const 后到 = await shengChengBingLuoKuRiCheng('r-10', jiaoSe, 'Asia/Shanghai')
    expect(后到).toBe(false)
    expect(次数).toBe(2)

    放行首次({
      neiRong: '[{"shi_jian":"09:00","huo_dong":"上课"}]',
      siKaoNeiRong: '',
      yuanShuJu: {},
      xinXi: { role: 'assistant', neiRong: '' },
    })
    expect(await 先到).toBe(true)

    安装Mock('')
    await shengChengBingLuoKuRiCheng('r-10', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)
  })

  it('负缓存 TTL 过期后重新打模型', async () => {
    const 基准 = new Date('2026-11-15T10:00:00Z').getTime()
    vi.setSystemTime(基准)

    安装Mock('')
    await shengChengBingLuoKuRiCheng('r-8', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)

    await shengChengBingLuoKuRiCheng('r-8', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(1)

    vi.setSystemTime(基准 + 31 * 60 * 1000)
    await shengChengBingLuoKuRiCheng('r-8', jiaoSe, 'Asia/Shanghai')
    expect(调用记录.length).toBe(2)
  })
})

describe('日程 JSON 解析强化', () => {
  it('顶层数组解析', () => {
    const jieGuo = jieXiRiChengShuZu('[{"shi_jian":"07:30","huo_dong":"起床洗漱"}]')
    expect(jieGuo.length).toBe(1)
    expect(jieGuo[0].shiJian).toBe('07:30')
  })

  it('单位数小时归一化为两位小时，如 7:30 变 07:30', () => {
    const jieGuo = jieXiRiChengShuZu('[{"shi_jian":"7:30","huo_dong":"起床"}]')
    expect(jieGuo.length).toBe(1)
    expect(jieGuo[0].shiJian).toBe('07:30')
  })

  it('24:00、25:xx 等非法小时被拒绝', () => {
    const jieGuo = jieXiRiChengShuZu(
      JSON.stringify([
        { shi_jian: '24:00', huo_dong: '非法' },
        { shi_jian: '25:00', huo_dong: '非法' },
        { shi_jian: '08:30', huo_dong: '有效' },
      ]),
    )
    expect(jieGuo.length).toBe(1)
    expect(jieGuo[0].shiJian).toBe('08:30')
  })

  it('{schedule:[]} 包裹形态', () => {
    const jieGuo = jieXiRiChengShuZu('{"schedule":[{"shi_jian":"08:00","huo_dong":"早餐"}]}')
    expect(jieGuo.length).toBe(1)
    expect(jieGuo[0].huoDong).toBe('早餐')
  })

  it('{riCheng:[]} 包裹形态', () => {
    const jieGuo = jieXiRiChengShuZu('{"riCheng":[{"shi_jian":"09:00","huo_dong":"上课"}]}')
    expect(jieGuo.length).toBe(1)
    expect(jieGuo[0].huoDong).toBe('上课')
  })

  it('单对象形态', () => {
    const jieGuo = jieXiRiChengShuZu('{"shi_jian":"07:30","huo_dong":"起床洗漱"}')
    expect(jieGuo.length).toBe(1)
  })

  it('代码围栏包裹的数组', () => {
    const jieGuo = jieXiRiChengShuZu('```json\n[{"shi_jian":"10:00","huo_dong":"上课"}]\n```')
    expect(jieGuo.length).toBe(1)
  })

  it('夹杂文本时提取顶层括号片段再解析', () => {
    const jieGuo = jieXiRiChengShuZu(
      '前面废话 [{"shi_jian":"08:00","huo_dong":"早餐"}] 后面废话',
    )
    expect(jieGuo.length).toBe(1)
    expect(jieGuo[0].huoDong).toBe('早餐')
  })

  it('非法时间和空活动全部跳过，HH:MM 严格校验', () => {
    const jieGuo = jieXiRiChengShuZu(
      JSON.stringify([
        { shi_jian: '08:60', huo_dong: '非法分' },
        { shi_jian: '08:30', huo_dong: '' },
        { shi_jian: '08:30', huo_dong: '有效' },
      ]),
    )
    expect(jieGuo.length).toBe(1)
    expect(jieGuo[0].huoDong).toBe('有效')
  })

  it('坏 JSON、空串、{}、null 都不抛错，返回空', () => {
    expect(jieXiRiChengShuZu('不是JSON')).toEqual([])
    expect(jieXiRiChengShuZu('')).toEqual([])
    expect(jieXiRiChengShuZu('{}')).toEqual([])
    expect(jieXiRiChengShuZu('null')).toEqual([])
  })
})
