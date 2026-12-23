import { beforeEach, describe, expect, it, vi } from 'vitest'

const huanJing = vi.hoisted(() => ({
  peiZhi: {
    yuYinLiJieQiYong: false,
    guiJiLiuDongJiChuUrl: '',
    guiJiLiuDongYuYinMoXing: '',
    ttsTiGongFang: 'dashscope',
    ttsMoXing: '',
    ttsHuiTuiQiYong: false,
    ttsDashScopeUrl: '',
    ttsQingQiuChaoShiHaoMiao: 60000,
    音频理解启用: false,
    音频理解基础地址: '',
    音频理解模型: '',
    音频理解最大字节: 0,
    shiPinLiJieQiYong: false,
    tuXiangShengChengQiYong: false,
    tuXiangShengChengJiChuUrl: '',
    tuXiangShengChengMoXing: '',
    shiPinShengChengQiYong: true,
    shiPinShengChengJiChuUrl: '',
    shiPinShengChengMoXing: '',
    shiPinShengChengFangShi: 'wan' as 'wan' | 'guiji',
    wanShiPinQiYong: true,
    wanShiPinJiChuUrl: 'https://wan.example/api/v1',
    wanShiPinMoXing: 'wan3.0-video',
    wanShiPinFenBianLv: '480P',
    wanShiPinZuiDaMiao: 6,
    wanShiPinMoRenMiao: 5,
    wanShiPinLunXunJianGeHaoMiao: 6000,
    wanShiPinZongChaoShiHaoMiao: 300000,
    shiPinMeiRiShangXian: 3,
    meiRiShengChengShangXian: 10,
    qingQiuChaoShiHaoMiao: 8000,
    shengTuTiShiCiZuiDaZiFu: 200,
    shiPinTiShiCiZuiDaZiFu: 200,
    zhuDongShengTuZuiDiZongFen: 300,
    zhuDongShengTuGaiLv: 0.08,
    zhuDongShengTuRiShangXian: 3,
    zhuDongShengShiPinGaiLv: 0,
    zhuDongShengShiPinRiShangXian: 1,
    zhuDongShengShiPinZuiDiZongFen: 300,
  },
  haoGanDu: vi.fn(async () => ({ zong_fen: 500 })),
  shuJuKu: vi.fn(async () => ({ rows: [{ 封存: false }] })),
  redisGet: vi.fn(async () => null as string | null),
  redisIncr: vi.fn(async () => 1),
  redisExpire: vi.fn(async () => 1),
  shiPinKeYong: vi.fn(() => true),
  tiJiao: vi.fn(async () => ({ cheng_gong: true, task_id: 'task-1', zhuang_tai: 'PENDING' })),
}))

vi.mock('../../redis', () => ({
  redis: {
    get: (...canShu: unknown[]) => huanJing.redisGet(...(canShu as [])),
    incr: (...canShu: unknown[]) => huanJing.redisIncr(...(canShu as [])),
    expire: (...canShu: unknown[]) => huanJing.redisExpire(...(canShu as [])),
  },
}))

vi.mock('../../config/多模态配置', () => ({
  huoQuDuoMoTaiPeiZhi: vi.fn(() => huanJing.peiZhi),
}))

vi.mock('../../config/时间场景配置', () => ({
  huoQuShiJianChangJingWenBen: vi.fn(() => ''),
}))

vi.mock('../../数据库', () => ({
  数据库: { query: (...canShu: unknown[]) => huanJing.shuJuKu(...(canShu as [])) },
}))

vi.mock('../好感度', () => ({
  huoQuWanZhengHaoGanDu: (...canShu: unknown[]) => huanJing.haoGanDu(...(canShu as [])),
}))

vi.mock('../图像生成', () => ({
  diaoYongShengTuJieKou: vi.fn(async () => ({ cheng_gong: false })),
}))

vi.mock('../媒体存储', () => ({
  liuShiBaoCunMeiTi: vi.fn(),
}))

vi.mock('../消息', () => ({
  保存角色媒体消息: vi.fn(),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: () => null,
}))

vi.mock('../../socket/事件出口', () => ({
  发出角色事件: vi.fn(),
}))

vi.mock('../消息出参收口', () => ({
  转对外消息列表: vi.fn((lie: unknown[]) => lie),
}))

vi.mock('../视频生成', () => ({
  shiPinShengChengKeYong: () => huanJing.shiPinKeYong(),
  tiJiaoShiPinShengCheng: (...canShu: unknown[]) => huanJing.tiJiao(...(canShu as [])),
}))

import { changShiZhuDongShengShiPin } from '../主动多模态'

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = '22222222-2222-4222-8222-222222222222'

beforeEach(() => {
  vi.clearAllMocks()
  huanJing.peiZhi.zhuDongShengShiPinGaiLv = 0
  huanJing.peiZhi.zhuDongShengShiPinRiShangXian = 1
  huanJing.peiZhi.zhuDongShengShiPinZuiDiZongFen = 300
  huanJing.haoGanDu.mockResolvedValue({ zong_fen: 500 })
  huanJing.shuJuKu.mockResolvedValue({ rows: [{ 封存: false }] })
  huanJing.redisGet.mockResolvedValue(null)
  huanJing.redisIncr.mockResolvedValue(1)
  huanJing.shiPinKeYong.mockReturnValue(true)
  huanJing.tiJiao.mockResolvedValue({ cheng_gong: true, task_id: 'task-1', zhuang_tai: 'PENDING' })
})

describe('AI 主动发视频触发', () => {
  it('默认概率 0：不触发、不调用视频生成', async () => {
    const jieGuo = await changShiZhuDongShengShiPin({
      用户ID,
      jiaoSeId: 角色ID,
      huiFuWenBen: '今天的晚霞真好看',
      suiJiShu: 0,
    })
    expect(jieGuo).toBe(false)
    expect(huanJing.tiJiao).not.toHaveBeenCalled()
  })

  it('概率命中且场景/好感度/额度满足：以 5 秒 16:9 主动来源提交并计数', async () => {
    huanJing.peiZhi.zhuDongShengShiPinGaiLv = 1
    const jieGuo = await changShiZhuDongShengShiPin({
      用户ID,
      jiaoSeId: 角色ID,
      huiFuWenBen: '你看窗外的晚霞',
      suiJiShu: 0.2,
    })
    expect(jieGuo).toBe(true)
    expect(huanJing.tiJiao).toHaveBeenCalledWith(
      expect.objectContaining({
        yong_hu_id: 用户ID,
        jiao_se_id: 角色ID,
        shi_chang_miao: 5,
        bi_li: '16:9',
        lai_yuan: 'zhu_dong',
      }),
    )
    expect(huanJing.redisIncr).toHaveBeenCalledWith(
      expect.stringContaining(`zhu_dong_sheng_shi_pin:${用户ID}:`),
    )
  })

  it('随机数未命中概率：不触发', async () => {
    huanJing.peiZhi.zhuDongShengShiPinGaiLv = 0.1
    const jieGuo = await changShiZhuDongShengShiPin({
      用户ID,
      jiaoSeId: 角色ID,
      huiFuWenBen: '晚霞真好看',
      suiJiShu: 0.5,
    })
    expect(jieGuo).toBe(false)
    expect(huanJing.tiJiao).not.toHaveBeenCalled()
  })

  it('今日主动视频已达上限：不触发', async () => {
    huanJing.peiZhi.zhuDongShengShiPinGaiLv = 1
    huanJing.redisGet.mockResolvedValue('1')
    const jieGuo = await changShiZhuDongShengShiPin({
      用户ID,
      jiaoSeId: 角色ID,
      huiFuWenBen: '晚霞真好看',
      suiJiShu: 0,
    })
    expect(jieGuo).toBe(false)
    expect(huanJing.tiJiao).not.toHaveBeenCalled()
  })

  it('角色已封存或好感度不足：不触发', async () => {
    huanJing.peiZhi.zhuDongShengShiPinGaiLv = 1
    huanJing.shuJuKu.mockResolvedValue({ rows: [{ 封存: true }] })
    expect(
      await changShiZhuDongShengShiPin({ 用户ID, jiaoSeId: 角色ID, huiFuWenBen: '晚霞', suiJiShu: 0 }),
    ).toBe(false)
    huanJing.shuJuKu.mockResolvedValue({ rows: [{ 封存: false }] })
    huanJing.haoGanDu.mockResolvedValue({ zong_fen: 100 })
    expect(
      await changShiZhuDongShengShiPin({ 用户ID, jiaoSeId: 角色ID, huiFuWenBen: '晚霞', suiJiShu: 0 }),
    ).toBe(false)
    expect(huanJing.tiJiao).not.toHaveBeenCalled()
  })

  it('非风景场景或视频服务不可用：不触发', async () => {
    huanJing.peiZhi.zhuDongShengShiPinGaiLv = 1
    expect(
      await changShiZhuDongShengShiPin({ 用户ID, jiaoSeId: 角色ID, huiFuWenBen: '今天吃什么', suiJiShu: 0 }),
    ).toBe(false)
    huanJing.shiPinKeYong.mockReturnValue(false)
    expect(
      await changShiZhuDongShengShiPin({ 用户ID, jiaoSeId: 角色ID, huiFuWenBen: '晚霞真好看', suiJiShu: 0 }),
    ).toBe(false)
    expect(huanJing.tiJiao).not.toHaveBeenCalled()
  })

  it('视频服务拒绝受理时不计数', async () => {
    huanJing.peiZhi.zhuDongShengShiPinGaiLv = 1
    huanJing.tiJiao.mockResolvedValue({ cheng_gong: false, zhuang_tai_ma: 409 })
    const jieGuo = await changShiZhuDongShengShiPin({
      用户ID,
      jiaoSeId: 角色ID,
      huiFuWenBen: '晚霞真好看',
      suiJiShu: 0,
    })
    expect(jieGuo).toBe(false)
    expect(huanJing.redisIncr).not.toHaveBeenCalled()
  })
})
