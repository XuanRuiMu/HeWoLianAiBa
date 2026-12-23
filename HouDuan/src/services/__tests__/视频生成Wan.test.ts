import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'

const huanJing = vi.hoisted(() => {
  const jiShu = new Map<string, number>()
  const suo = new Set<string>()
  const incr = vi.fn(async (jian: string) => {
    const zhi = (jiShu.get(jian) ?? 0) + 1
    jiShu.set(jian, zhi)
    return zhi
  })
  const decr = vi.fn(async (jian: string) => {
    const zhi = (jiShu.get(jian) ?? 0) - 1
    jiShu.set(jian, zhi)
    return zhi
  })
  const expire = vi.fn(async () => 1)
  const set = vi.fn(async (jian: string) => {
    if (suo.has(jian)) return null
    suo.add(jian)
    return 'OK'
  })
  const del = vi.fn(async (jian: string) => {
    suo.delete(jian)
    return 1
  })
  const get = vi.fn(async () => null)
  return {
    jiShu,
    suo,
    redis: { incr, decr, expire, set, del, get },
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
      shiPinShengChengJiChuUrl: 'https://guiji.example/v1',
      shiPinShengChengMoXing: 'MiniMaxAI/MiniMax-H3',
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
    shenHe: vi.fn(async () => ({ wei_gui: false })),
    baoCunMeiTi: vi.fn(async () => ({
      mediaId: '33333333-3333-4333-8333-333333333333',
      sha256: 'a'.repeat(64),
      mime: 'video/mp4',
      daXiao: 1024,
      leiBie: 'wenjian',
      yuanShiWenJianMing: 'shengcheng-1.mp4',
      kuan: null,
      gao: null,
    })),
    baoCunXiaoXi: vi.fn(async () => ({
      id: '44444444-4444-4444-8444-444444444444',
      hui_hua_id: '22222222-2222-4222-8222-222222222222',
      fa_song_zhe_id: '22222222-2222-4222-8222-222222222222',
      fa_song_zhe_lei_xing: 'jiaose',
      nei_rong: '一只猫在窗台上看雨',
      lei_xing: 'wenJian',
      mei_ti_id: '33333333-3333-4333-8333-333333333333',
      mei_ti_yuan_shi_wen_jian_ming: 'shengcheng-1.mp4',
      shi_jian_chuo: 1,
      yi_du: true,
    })),
    faChu: vi.fn(async (qingQiu: { io: { to: (fang: string) => { emit: (ming: string, zai: unknown) => void } }; 房间: string; 事件名: string; 构造载荷: (bianHao: string) => unknown }) => {
      const zai = qingQiu.构造载荷('JS-PUBLIC-1')
      qingQiu.io.to(qingQiu.房间).emit(qingQiu.事件名, zai)
      return true
    }),
    emit: vi.fn(),
    shengChengShiPin: vi.fn(async () => ({
      cheng_gong: true,
      shiPinZiJie: Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(64)]),
      mime: 'video/mp4',
    })),
    xiaZai: vi.fn(async (_url: string, luJing: string) => {
      const fs = await import('fs')
      const ziJie = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(128)])
      await fs.promises.writeFile(luJing, ziJie)
      return { cheng_gong: true, zi_jie: ziJie.length, mime: 'video/mp4' }
    }),
  }
})

vi.mock('../../redis', () => ({ redis: huanJing.redis }))

vi.mock('../../config/多模态配置', () => ({
  huoQuDuoMoTaiPeiZhi: vi.fn(() => huanJing.peiZhi),
  huoQuWanShiPinMiYao: vi.fn(() => 'wan-key'),
  huoQuShiPinShengChengMiYao: vi.fn(() => 'guiji-key'),
}))

vi.mock('../安全审核', () => ({
  shenHeNeiRongAnQuan: (...canShu: unknown[]) => huanJing.shenHe(...canShu),
}))

vi.mock('../媒体存储', () => {
  class MeiTiCunChuCuoWu extends Error {
    fanYiJian: string
    constructor(jian: string) {
      super(jian)
      this.fanYiJian = jian
    }
  }
  return {
    MeiTiCunChuCuoWu,
    liuShiBaoCunMeiTi: (...canShu: unknown[]) => huanJing.baoCunMeiTi(...canShu),
  }
})

vi.mock('../消息', () => ({
  保存角色媒体消息: (...canShu: unknown[]) => huanJing.baoCunXiaoXi(...canShu),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: () => ({ to: () => ({ emit: huanJing.emit }) }),
}))

vi.mock('../../socket/事件出口', () => ({
  发出角色事件: (...canShu: unknown[]) => huanJing.faChu(...(canShu as [never])),
}))

vi.mock('../../utils/远端拉取', () => ({
  yanZhengYuanChengURL: vi.fn(async () => ({ he_fa: true, ti_shi: '' })),
  liuShiXiaZaiYuanChengWenJian: (...canShu: unknown[]) => huanJing.xiaZai(...(canShu as [string, string])),
}))

vi.mock('../视频多模态', () => ({
  shengChengShiPin: (...canShu: unknown[]) => huanJing.shengChengShiPin(...(canShu as [])),
}))

import { debug日志 } from '../../utils/debug日志'
import {
  dengDaiShiPinRenWu,
  tiJiaoShiPinShengCheng,
  重置视频生成状态,
} from '../视频生成'

const yuanShiFetch = globalThis.fetch
const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = '22222222-2222-4222-8222-222222222222'
let 日志: { info: MockInstance; warn: MockInstance; error: MockInstance }

function 造响应(zhuangTai: number, shuJu: unknown): Response {
  return {
    ok: zhuangTai >= 200 && zhuangTai < 300,
    status: zhuangTai,
    json: async () => shuJu,
  } as unknown as Response
}

function 造WanFetch(lunXunLieBiao: Array<Record<string, unknown>>) {
  let lunXunCiShu = 0
  return vi.fn(async (url: unknown, _chuShi?: { method?: string; body?: string; headers?: Record<string, string> }) => {
    if (String(url).endsWith('/services/aigc/video-generation/video-synthesis')) {
      return 造响应(200, { output: { task_id: 'task-1', task_status: 'PENDING' } })
    }
    const xiaYiGe = lunXunLieBiao[Math.min(lunXunCiShu, lunXunLieBiao.length - 1)]
    lunXunCiShu += 1
    return 造响应(200, xiaYiGe)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  huanJing.jiShu.clear()
  huanJing.suo.clear()
  huanJing.peiZhi.shiPinShengChengFangShi = 'wan'
  huanJing.peiZhi.shiPinMeiRiShangXian = 3
  huanJing.shenHe.mockResolvedValue({ wei_gui: false })
  huanJing.baoCunMeiTi.mockResolvedValue({
    mediaId: '33333333-3333-4333-8333-333333333333',
    sha256: 'a'.repeat(64),
    mime: 'video/mp4',
    daXiao: 1024,
    leiBie: 'wenjian',
    yuanShiWenJianMing: 'shengcheng-1.mp4',
    kuan: null,
    gao: null,
  })
  huanJing.shengChengShiPin.mockResolvedValue({
    cheng_gong: true,
    shiPinZiJie: Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(64)]),
    mime: 'video/mp4',
  })
  重置视频生成状态()
  日志 = {
    info: vi.spyOn(debug日志, 'info'),
    warn: vi.spyOn(debug日志, 'warn'),
    error: vi.spyOn(debug日志, 'error'),
  }
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  globalThis.fetch = yuanShiFetch
})

describe('Wan 3.0 异步视频生成', () => {
  it('创建任务 → 轮询 RUNNING → SUCCEEDED → 下载落库并 socket 推送视频消息', async () => {
    const diaoYong = 造WanFetch([
      { output: { task_status: 'RUNNING' } },
      { output: { task_status: 'SUCCEEDED', video_url: 'https://oss.example/v.mp4' } },
    ])
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const jieGuo = await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只猫在窗台上看雨',
      shi_chang_miao: 5,
      bi_li: '16:9',
    })
    expect(jieGuo).toMatchObject({ cheng_gong: true, task_id: 'task-1', zhuang_tai: 'PENDING' })
    const tiJiao = diaoYong.mock.calls[0] as unknown as [string, { headers: Record<string, string>; body: string }]
    expect(tiJiao[0]).toBe('https://wan.example/api/v1/services/aigc/video-generation/video-synthesis')
    expect(tiJiao[1].headers.Authorization).toBe('Bearer wan-key')
    expect(tiJiao[1].headers['X-DashScope-Async']).toBe('enable')
    expect(JSON.parse(tiJiao[1].body)).toEqual({
      model: 'wan3.0-video',
      input: { prompt: '一只猫在窗台上看雨' },
      parameters: { resolution: '480P', duration: 5, ratio: '16:9' },
    })
    const deng = dengDaiShiPinRenWu('task-1')
    await vi.advanceTimersByTimeAsync(6000)
    await vi.advanceTimersByTimeAsync(6000)
    await deng
    expect(diaoYong).toHaveBeenCalledTimes(3)
    expect(String((diaoYong.mock.calls[1] as unknown as [string])[0])).toBe('https://wan.example/api/v1/tasks/task-1')
    expect(huanJing.baoCunMeiTi).toHaveBeenCalledTimes(1)
    const meiTiCanShu = huanJing.baoCunMeiTi.mock.calls[0] as unknown as unknown[]
    expect(meiTiCanShu[2]).toBe('video/mp4')
    expect(meiTiCanShu[3]).toBe('wenjian')
    expect(meiTiCanShu[4]).toBe(用户ID)
    expect(meiTiCanShu[5]).toBe(5000)
    expect(huanJing.baoCunXiaoXi).toHaveBeenCalledWith(
      expect.objectContaining({
        yong_hu_id: 用户ID,
        jiao_se_id: 角色ID,
        lei_xing: 'wenJian',
        mei_ti_id: '33333333-3333-4333-8333-333333333333',
      }),
    )
    expect(huanJing.emit).toHaveBeenCalledWith(
      '角色回复',
      expect.objectContaining({
        角色ID: 'JS-PUBLIC-1',
        消息列表: [expect.objectContaining({ lei_xing: 'wenJian', mei_ti_yuan_shi_wen_jian_ming: 'shengcheng-1.mp4' })],
      }),
    )
    expect(日志.info.mock.calls.some((xiang) => xiang[0] === '视频生成' && String(xiang[1]).includes('成功'))).toBe(true)
  })

  it('轮询超过 5 分钟总超时：退额度、推失败事件、记 warn、释放并发', async () => {
    const diaoYong = 造WanFetch([{ output: { task_status: 'RUNNING' } }])
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const jieGuo = await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '海边日落',
    })
    expect(jieGuo.cheng_gong).toBe(true)
    const deng = dengDaiShiPinRenWu('task-1')
    await vi.advanceTimersByTimeAsync(300000 + 6000)
    await deng
    expect(huanJing.baoCunMeiTi).not.toHaveBeenCalled()
    expect(huanJing.redis.decr).toHaveBeenCalled()
    expect(huanJing.emit).toHaveBeenCalledWith(
      '视频生成失败',
      expect.objectContaining({ 角色ID: 'JS-PUBLIC-1', ti_shi: expect.stringContaining('等太久') }),
    )
    expect(日志.warn.mock.calls.some((xiang) => xiang[0] === '视频生成' && String(xiang[1]).includes('失败'))).toBe(true)
    expect(huanJing.suo.size).toBe(0)
  })

  it('任务 FAILED：退额度并推失败事件', async () => {
    const diaoYong = 造WanFetch([{ output: { task_status: 'FAILED', code: 'DataInspectionFailed', message: '内容不合规' } }])
    globalThis.fetch = diaoYong as unknown as typeof fetch
    await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '一只猫' })
    const deng = dengDaiShiPinRenWu('task-1')
    await vi.advanceTimersByTimeAsync(6000)
    await deng
    expect(huanJing.baoCunMeiTi).not.toHaveBeenCalled()
    expect(huanJing.redis.decr).toHaveBeenCalled()
    expect(huanJing.emit).toHaveBeenCalledWith('视频生成失败', expect.objectContaining({ 角色ID: 'JS-PUBLIC-1' }))
  })

  it('创建任务返回非 200：返回 502、退额度、不轮询', async () => {
    const diaoYong = vi.fn(async () => 造响应(400, { code: 'InvalidParameter', message: 'bad' }))
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const jieGuo = await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '一只猫' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(502)
    expect(diaoYong).toHaveBeenCalledTimes(1)
    expect(huanJing.redis.decr).toHaveBeenCalled()
    expect(huanJing.suo.size).toBe(0)
  })

  it('每日上限默认 3 条：第 4 条返回 429 且不调用百炼', async () => {
    huanJing.peiZhi.shiPinMeiRiShangXian = 3
    huanJing.jiShu.set(`sheng_cheng_ji_fei:${用户ID}:${new Date().toISOString().slice(0, 10)}:shipin`, 3)
    const diaoYong = vi.fn()
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const jieGuo = await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '一只猫' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(429)
    expect(jieGuo.cuo_wu_ma).toBe('SHI_PIN_PEI_E_YONG_JIN')
    expect(diaoYong).not.toHaveBeenCalled()
    expect(huanJing.suo.size).toBe(0)
  })

  it('单用户并发 1：进行中再次提交返回 409，完成后可再次提交', async () => {
    const diaoYong = 造WanFetch([
      { output: { task_status: 'RUNNING' } },
      { output: { task_status: 'SUCCEEDED', video_url: 'https://oss.example/v.mp4' } },
    ])
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const diYi = await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '一只猫' })
    expect(diYi.cheng_gong).toBe(true)
    const diEr = await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '第二只猫' })
    expect(diEr.cheng_gong).toBe(false)
    expect(diEr.zhuang_tai_ma).toBe(409)
    expect(diEr.cuo_wu_ma).toBe('SHI_PIN_REN_WU_JIN_XING_ZHONG')
    const deng = dengDaiShiPinRenWu('task-1')
    await vi.advanceTimersByTimeAsync(6000)
    await vi.advanceTimersByTimeAsync(6000)
    await deng
    const diSan = await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '第三只猫' })
    expect(diSan.cheng_gong).toBe(true)
    await vi.advanceTimersByTimeAsync(12000)
    await dengDaiShiPinRenWu()
  })

  it('内容安全审核拦截：返回 400，不调用百炼、不占额度', async () => {
    huanJing.shenHe.mockResolvedValue({ wei_gui: true, lei_xing: '涉政有害' })
    const diaoYong = vi.fn()
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const jieGuo = await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '违规画面' })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(400)
    expect(jieGuo.cuo_wu_ma).toBe('SHI_PIN_SHENG_CHENG_SHEN_HE')
    expect(diaoYong).not.toHaveBeenCalled()
    expect(huanJing.redis.incr).not.toHaveBeenCalled()
    expect(huanJing.suo.size).toBe(0)
  })

  it('prompt 为空、超长、时长越界、比例非法都被拒绝', async () => {
    const diaoYong = vi.fn()
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const kong = await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '   ' })
    expect(kong.cuo_wu_ma).toBe('SHI_PIN_TI_SHI_CI_WEI_KONG')
    const taiChang = await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '猫'.repeat(201),
    })
    expect(taiChang.cuo_wu_ma).toBe('SHI_PIN_TI_SHI_CI_TAI_CHANG')
    const taiJiu = await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只猫',
      shi_chang_miao: 7,
    })
    expect(taiJiu.cuo_wu_ma).toBe('SHI_PIN_SHI_CHANG_BU_HE_FA')
    const taiDuan = await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只猫',
      shi_chang_miao: 1,
    })
    expect(taiDuan.cuo_wu_ma).toBe('SHI_PIN_SHI_CHANG_BU_HE_FA')
    const xiaoShu = await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只猫',
      shi_chang_miao: 3.5,
    })
    expect(xiaoShu.cuo_wu_ma).toBe('SHI_PIN_SHI_CHANG_BU_HE_FA')
    const biLi = await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只猫',
      bi_li: '2:1',
    })
    expect(biLi.cuo_wu_ma).toBe('SHI_PIN_BI_LI_BU_HE_FA')
    expect(diaoYong).not.toHaveBeenCalled()
    expect(huanJing.shenHe).not.toHaveBeenCalled()
  })

  it('下载内容不是合法 MP4：失败并退额度，不落库', async () => {
    const diaoYong = 造WanFetch([{ output: { task_status: 'SUCCEEDED', video_url: 'https://oss.example/v.mp4' } }])
    globalThis.fetch = diaoYong as unknown as typeof fetch
    huanJing.xiaZai.mockImplementationOnce(async (_url: string, luJing: string) => {
      const fs = await import('fs')
      await fs.promises.writeFile(luJing, Buffer.from('not-a-mp4'))
      return { cheng_gong: true, zi_jie: 8, mime: 'video/mp4' }
    })
    await tiJiaoShiPinShengCheng({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '一只猫' })
    const deng = dengDaiShiPinRenWu('task-1')
    await vi.advanceTimersByTimeAsync(6000)
    await deng
    expect(huanJing.baoCunMeiTi).not.toHaveBeenCalled()
    expect(huanJing.redis.decr).toHaveBeenCalled()
    expect(huanJing.emit).toHaveBeenCalledWith('视频生成失败', expect.objectContaining({ 角色ID: 'JS-PUBLIC-1' }))
  })

  it('主动来源失败只记日志，不向用户推失败事件', async () => {
    const diaoYong = 造WanFetch([{ output: { task_status: 'FAILED' } }])
    globalThis.fetch = diaoYong as unknown as typeof fetch
    await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只猫',
      lai_yuan: 'zhu_dong',
    })
    const deng = dengDaiShiPinRenWu('task-1')
    await vi.advanceTimersByTimeAsync(6000)
    await deng
    expect(huanJing.emit).not.toHaveBeenCalledWith('视频生成失败', expect.anything())
    expect(日志.warn.mock.calls.some((xiang) => xiang[0] === '视频生成')).toBe(true)
  })

  it('配置为硅基回退时走旧链路并落库推送', async () => {
    huanJing.peiZhi.shiPinShengChengFangShi = 'guiji'
    const diaoYong = vi.fn()
    globalThis.fetch = diaoYong as unknown as typeof fetch
    const jieGuo = await tiJiaoShiPinShengCheng({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只猫',
      shi_chang_miao: 5,
    })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(String(jieGuo.task_id)).toMatch(/^guiji-/)
    await dengDaiShiPinRenWu(jieGuo.task_id)
    expect(diaoYong).not.toHaveBeenCalled()
    expect(huanJing.shengChengShiPin).toHaveBeenCalledWith({ tiShiCi: '一只猫', 用户ID })
    expect(huanJing.baoCunMeiTi).toHaveBeenCalledTimes(1)
    expect(huanJing.emit).toHaveBeenCalledWith('角色回复', expect.objectContaining({ 角色ID: 'JS-PUBLIC-1' }))
    expect(huanJing.suo.size).toBe(0)
  })
})
