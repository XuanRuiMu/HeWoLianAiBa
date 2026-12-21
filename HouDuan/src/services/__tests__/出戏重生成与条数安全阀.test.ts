import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AIYinQingShuRu, AIYinQingShuChu, DirectorCeLue } from '../../types'

const directorMock = vi.hoisted(() => vi.fn())
const writerMock = vi.hoisted(() => vi.fn())
const huiXiangMock = vi.hoisted(() => vi.fn())

vi.mock('../Director', () => ({
  shengChengDirectorCeLue: (...canShu: unknown[]) => directorMock(...canShu),
}))
vi.mock('../Writer', () => ({
  shengChengWriterHuiFu: (...canShu: unknown[]) => writerMock(...canShu),
}))
vi.mock('../历史回想', async (importOriginal) => {
  const shiJi = await importOriginal<typeof import('../历史回想')>()
  return { ...shiJi, huiXiangLiShiYuanWen: (...canShu: unknown[]) => huiXiangMock(...canShu) }
})
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    lpush: vi.fn(async () => 1),
    ltrim: vi.fn(async () => 'OK'),
    lrange: vi.fn(async () => []),
  },
}))
vi.mock('../../数据库', () => ({
  数据库: { query: vi.fn(async () => ({ rows: [] })) },
}))
vi.mock('../../utils/debug日志', () => ({
  debug日志: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

import { yunXingAIYinQing, qieGeXiaoXi } from '../AI引擎'
import { 检查出戏 } from '../../config/去AI味配置'
import { XiaoXiPeiZhi } from '../../config/消息配置'
import { 沉默配置 } from '../../config/沉默配置'

function 造输入(eWai: Partial<AIYinQingShuRu> = {}): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', ming_zi: '陈雨桐', wei_xin_ming: '小懒猫', xing_bie: 'nv', mbti_lei_xing: 'INFP', ie_lei_xing: 'I',
      re_shen_lei_xing: '慢热', nian_ling: 20, shen_fen: '大学生', wai_mao: '长发温柔', xing_ge: '安静内向',
      bei_jing_gu_shi: '来自杭州的大学生', xi_hao: ['阅读'], yan_yu_feng_ge: '轻声细语', xing_wei_te_dian: '',
      tou_xiang: '🌙', xi_huan_de_lei_xing: '温柔的人', jia_ting_bei_jing: '独生女', qing_gan_jing_li: '没谈过恋爱',
      shi_fou_zha_xing: false, shi_jie_xin_xi: { cheng_shi: '杭州' },
      ba_da_mo_kuai: { ji_ben_xin_xi: '', wai_mao: '', xing_ge: '', bei_jing: '', yan_yu: '', xing_wei: '', guan_xi: '', xi_tong_ti_shi: '' },
    },
    hao_gan_du: { xin_ren_du: 100, qin_mi_du: 100, qu_wei_du: 100, guan_huai_du: 100, zong_fen: 400, guan_xi_jie_duan: 'renShi' },
    dui_hua_li_shi: [
      { id: 'm-1', fa_song_zhe_lei_xing: 'yonghu', fa_song_zhe_ming: '对方', nei_rong: '今天好累啊', shi_jian: '', shi_jian_chuo: Date.now() - 60_000, yi_che_hui: false },
    ],
    yong_hu_xin_xiao_xi: '今天好累啊',
    shi_fou_di_yi_lun: false,
    tu_pian_shou_quan: false,
    ...eWai,
  } as unknown as AIYinQingShuRu
}

function 造策略(): DirectorCeLue {
  return {
    yong_hu_yi_tu: 'unknown',
    qing_gan_fen_xi: 'unknown',
    hui_fu_ce_lue: '轻轻接住',
    shi_fou_hui_fu: true,
    hui_fu_tiao_shu: 1,
    shi_jian_qing_xu: '平静',
    shi_fou_che_hui: false,
  } as DirectorCeLue
}

beforeEach(() => {
  directorMock.mockReset()
  writerMock.mockReset()
  huiXiangMock.mockReset()
  directorMock.mockResolvedValue({ cheng_gong: true, ce_lue: 造策略(), yuan_wen: '' })
})

describe('出戏检测', () => {
  it.each(['我是AI', '我是一个AI助手', '我是程序', '我是模型', '我被设定成她的朋友', '我的设定是个慢热的人', '我是语言模型'])(
    '%s 命中',
    (ju) => {
      expect(检查出戏(ju).命中).toBe(true)
    },
  )

  it.each(['我是程序员', '我是程序猿', '今天好累啊', '我也刚吃完', '我是学生'])('%s 不命中', (ju) => {
    expect(检查出戏(ju).命中).toBe(false)
  })
})

describe('出戏就整条重新生成一次，第二次仍出戏这一轮就不发', () => {
  it('第一次命中 → 带纠正重生成一次', async () => {
    writerMock
      .mockResolvedValueOnce({ xiao_xi_lie_biao: ['我是AI模型，不能回应这个'], yuan_wen: '' })
      .mockResolvedValueOnce({ xiao_xi_lie_biao: ['那你早点睡吧'], yuan_wen: '' })

    const jieGuo = await yunXingAIYinQing(造输入())

    expect(writerMock).toHaveBeenCalledTimes(2)
    const chongShengShuRu = writerMock.mock.calls[1][0] as AIYinQingShuRu
    expect(String(chongShengShuRu.shengChengJiuCuo || '')).toContain('你就是这个人')
    expect((jieGuo as AIYinQingShuChu).xiao_xi_lie_biao).toEqual(['那你早点睡吧'])
    expect((jieGuo as AIYinQingShuChu).shi_fou_hui_fu).toBe(true)
  })

  it('两次都命中 → 这一轮一条都不发，走沉默', async () => {
    writerMock
      .mockResolvedValueOnce({ xiao_xi_lie_biao: ['我是AI，被设定成这样'], yuan_wen: '' })
      .mockResolvedValueOnce({ xiao_xi_lie_biao: ['我的设定是个女孩子'], yuan_wen: '' })

    const jieGuo = await yunXingAIYinQing(造输入())

    expect(writerMock).toHaveBeenCalledTimes(2)
    expect((jieGuo as AIYinQingShuChu).xiao_xi_lie_biao).toEqual([])
    expect((jieGuo as AIYinQingShuChu).shi_fou_hui_fu).toBe(false)
  })

  it('不删句：第一次命中的原句不会被截短后发出去', async () => {
    writerMock
      .mockResolvedValueOnce({ xiao_xi_lie_biao: ['先别走，我是AI但不影响聊天'], yuan_wen: '' })
      .mockResolvedValueOnce({ xiao_xi_lie_biao: [], yuan_wen: '' })

    const jieGuo = await yunXingAIYinQing(造输入())

    expect((jieGuo as AIYinQingShuChu).xiao_xi_lie_biao).toEqual([])
  })
})

describe('条数安全阀是 10，不是 5', () => {
  it('配置层：文字条数上限是 10', () => {
    expect(XiaoXiPeiZhi.wenZiTiaoShuShangXian).toBe(10)
  })

  it('七条照发，不按五条砍', () => {
    const qi = ['一', '二', '三', '四', '五', '六', '七']
    expect(qieGeXiaoXi(qi, 10)).toEqual(qi)
  })

  it('超过十条才截断到十条', () => {
    const shiEr = Array.from({ length: 12 }, (_, xuHao) => `第${xuHao + 1}条`)
    expect(qieGeXiaoXi(shiEr, 12)).toHaveLength(10)
  })

  it('导演说几条就按几条，不超过安全阀', () => {
    const ba = Array.from({ length: 8 }, (_, xuHao) => `第${xuHao + 1}条`)
    expect(qieGeXiaoXi(ba, 8)).toHaveLength(8)
  })
})

describe('调度器不再用原文补发，整轮空输出交给沉默判定', () => {
  const 源 = require('fs').readFileSync(require('path').resolve(__dirname, '../../services/AI回复调度器.ts'), 'utf8') as string

  it('不残留「用清洗后的原文补一条兜底文字」', () => {
    expect(源).not.toContain('兜底文字')
    expect(源).not.toContain('douDiWenBen')
  })

  it('整轮没发出去时记一次连续沉默并执行沉默表现', () => {
    const 块 = 源.slice(源.indexOf('if (benLunYiFaChuTiaoShu === 0)'))
    expect(块.slice(0, 800)).toContain('this.连续沉默轮数 += 1')
    expect(块.slice(0, 800)).toContain('this.执行沉默表现(轮次)')
  })

  it('沉默判定配置允许的最长连续沉默是 1 轮，第二轮必须说话', () => {
    expect(沉默配置.连续沉默最多次数).toBe(1)
  })
})
