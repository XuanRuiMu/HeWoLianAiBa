import fs from 'fs'
import os from 'os'
import path from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 用户ID2 = '55555555-5555-4555-8555-555555555555'
const 角色ID = '22222222-2222-4222-8222-222222222222'
const 角色ID2 = '66666666-6666-4666-8666-666666666666'
const 媒体ID = '33333333-3333-4333-8333-333333333333'
const 消息ID = '44444444-4444-4444-8444-444444444444'

const redisMock = vi.hoisted(() => ({
  get: vi.fn(async () => null),
  set: vi.fn(async () => 'OK'),
  del: vi.fn(async () => 1),
  incr: vi.fn(async () => 1),
  expire: vi.fn(async () => 1),
  decr: vi.fn(async () => 0),
}))

vi.mock('../../redis', () => ({ redis: redisMock }))

const 数据库Query = vi.hoisted(() => vi.fn())
vi.mock('../../数据库', () => ({
  数据库: { query: (...canShu: unknown[]) => 数据库Query(...canShu) },
}))

const 取角色所有者 = vi.hoisted(() => vi.fn())
const 保存角色媒体消息 = vi.hoisted(() => vi.fn())
vi.mock('../消息', () => ({
  取角色所有者: (...canShu: unknown[]) => 取角色所有者(...canShu),
  保存角色媒体消息: (...canShu: unknown[]) => 保存角色媒体消息(...canShu),
}))

const 保存媒体 = vi.hoisted(() => vi.fn())
const 本地路径 = vi.hoisted(() => vi.fn())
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
    liuShiBaoCunMeiTi: (...canShu: unknown[]) => 保存媒体(...canShu),
    huoQuBenDiLuJing: (...canShu: unknown[]) => 本地路径(...canShu),
  }
})

const 安全审核 = vi.hoisted(() => vi.fn())
vi.mock('../安全审核', () => ({
  shenHeNeiRongAnQuan: (...canShu: unknown[]) => 安全审核(...canShu),
}))

const 生图接口 = vi.hoisted(() => vi.fn())
vi.mock('../图像生成', async (importOriginal) => {
  const 原始 = (await importOriginal()) as Record<string, unknown>
  return {
    ...原始,
    diaoYongShengTuJieKou: (...canShu: unknown[]) => 生图接口(...canShu),
  }
})

const 发出角色事件 = vi.hoisted(() => vi.fn())
vi.mock('../../socket/事件出口', () => ({
  发出角色事件: (...canShu: unknown[]) => 发出角色事件(...canShu),
}))

const huoQuIo = vi.hoisted(() => vi.fn(() => null as unknown))
vi.mock('../../socket/io', () => ({ huoQuIo: () => huoQuIo() }))

import { 生成玩家图片消息, 当前生图并发, 重置生图并发 } from '../玩家生图'

const pngZiJie = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
])

let 临时目录 = ''
let 参考图路径 = ''

function 设置环境(): void {
  vi.stubEnv('TU_XIANG_SHENG_CHENG_QI_YONG', 'true')
  vi.stubEnv('MEI_RI_SHENG_CHENG_SHANG_XIAN', '10')
  vi.stubEnv('SHENG_TU_TI_SHI_CI_ZUI_DA_ZI_FU', '200')
  vi.stubEnv('SHENG_TU_CHAO_SHI_HAO_MIAO', '5000')
  vi.stubEnv('SHENG_TU_QUAN_JU_BING_FA', '2')
  vi.stubEnv('SHENG_TU_CAN_KAO_TU_ZUI_DA_ZI_JIE', '20971520')
}

function 参考图行(覆盖: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    SHA256: 'b'.repeat(64),
    MIME: 'image/png',
    类别: 'tupian',
    宽: 540,
    高: 704,
    大小字节: pngZiJie.length,
    上传者ID: 用户ID,
    ...覆盖,
  }
}

describe('玩家主动生图编排', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    重置生图并发()
    设置环境()
    临时目录 = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'shengtu-test-'))
    参考图路径 = path.join(临时目录, 'ref.png')
    await fs.promises.writeFile(参考图路径, pngZiJie)
    redisMock.incr.mockResolvedValue(1)
    redisMock.decr.mockResolvedValue(0)
    数据库Query.mockResolvedValue({ rows: [] })
    取角色所有者.mockResolvedValue({ yong_hu_id: 用户ID })
    安全审核.mockResolvedValue({ wei_gui: false })
    生图接口.mockResolvedValue({ cheng_gong: true, tuPianZiJie: pngZiJie, mime: 'image/png' })
    保存媒体.mockImplementation(async (_liu: unknown, ming: string, mime: string, leiBie: string) => ({
      mediaId: 媒体ID,
      sha256: 'a'.repeat(64),
      mime,
      daXiao: pngZiJie.length,
      leiBie,
      yuanShiWenJianMing: ming,
      kuan: 1536,
      gao: 1536,
    }))
    保存角色媒体消息.mockResolvedValue({
      id: 消息ID,
      hui_hua_id: 角色ID,
      fa_song_zhe_lei_xing: 'jiaose',
      nei_rong: '一只橘猫坐在窗台上',
      lei_xing: 'tuPian',
      mei_ti_id: 媒体ID,
    })
    本地路径.mockReturnValue(参考图路径)
    huoQuIo.mockReturnValue(null)
    发出角色事件.mockResolvedValue(undefined)
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    if (临时目录) await fs.promises.rm(临时目录, { recursive: true, force: true }).catch(() => undefined)
  })

  it('文生图成功落库为图片消息并推送角色事件', async () => {
    huoQuIo.mockReturnValue({ fake: true })
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '  一只橘猫坐在窗台上  ',
    })

    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.xiao_xi?.id).toBe(消息ID)
    expect(生图接口).toHaveBeenCalledWith({ tiShiCi: '一只橘猫坐在窗台上', canKaoTu: undefined })
    expect(保存媒体).toHaveBeenCalledTimes(1)
    const 保存参数 = 保存媒体.mock.calls[0]
    expect(保存参数[2]).toBe('image/png')
    expect(保存参数[3]).toBe('tupian')
    expect(保存参数[4]).toBe(用户ID)
    expect(保存角色媒体消息).toHaveBeenCalledWith({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      nei_rong: '一只橘猫坐在窗台上',
      lei_xing: 'tuPian',
      mei_ti_id: 媒体ID,
    })
    expect(发出角色事件).toHaveBeenCalledTimes(1)
    const 事件参数 = 发出角色事件.mock.calls[0][0] as {
      事件名: string
      房间: string
      角色ID: string
      构造载荷: (bianHao: string) => { 角色ID: string; 消息列表: unknown[] }
    }
    expect(事件参数.事件名).toBe('角色回复')
    expect(事件参数.房间).toBe(用户ID)
    expect(事件参数.角色ID).toBe(角色ID)
    const 载荷 = 事件参数.构造载荷('pub-role')
    expect(载荷.角色ID).toBe('pub-role')
    expect(载荷.消息列表).toHaveLength(1)
    expect(redisMock.decr).not.toHaveBeenCalled()
    expect(当前生图并发()).toMatchObject({ quanJu: 0, yongHuShu: 0 })
  })

  it('图编辑带参考图时读取媒体字节并传给生图接口', async () => {
    数据库Query.mockResolvedValue({ rows: [参考图行()] })
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '把背景换成海边',
      can_kao_mei_ti_id: 媒体ID,
    })

    expect(jieGuo.cheng_gong).toBe(true)
    expect(数据库Query).toHaveBeenCalledWith(expect.stringContaining('FROM "媒体文件"'), [媒体ID])
    expect(生图接口).toHaveBeenCalledTimes(1)
    const 调用参数 = 生图接口.mock.calls[0][0] as {
      tiShiCi: string
      canKaoTu?: { ziJie: Buffer; mime: string; kuan: number | null; gao: number | null }
    }
    expect(调用参数.tiShiCi).toBe('把背景换成海边')
    expect(调用参数.canKaoTu?.mime).toBe('image/png')
    expect(调用参数.canKaoTu?.kuan).toBe(540)
    expect(调用参数.canKaoTu?.gao).toBe(704)
    expect(调用参数.canKaoTu?.ziJie.equals(pngZiJie)).toBe(true)
  })

  it('参考图不属于当前用户时返回 403 且不扣额度不生成', async () => {
    数据库Query.mockResolvedValue({ rows: [参考图行({ 上传者ID: 用户ID2 })] })
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '把背景换成海边',
      can_kao_mei_ti_id: 媒体ID,
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(403)
    expect(jieGuo.cuo_wu_ma).toBe('CAN_KAO_TU_WU_QUAN_XIAN')
    expect(生图接口).not.toHaveBeenCalled()
    expect(redisMock.incr).not.toHaveBeenCalled()
    expect(保存媒体).not.toHaveBeenCalled()
  })

  it('参考图格式不在白名单时返回 400', async () => {
    数据库Query.mockResolvedValue({ rows: [参考图行({ MIME: 'image/bmp' })] })
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '把背景换成海边',
      can_kao_mei_ti_id: 媒体ID,
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(400)
    expect(jieGuo.cuo_wu_ma).toBe('CAN_KAO_TU_BU_ZHI_CHI')
    expect(生图接口).not.toHaveBeenCalled()
  })

  it('描述为空或超长时返回 400，控制字符被清理', async () => {
    const kong = await 生成玩家图片消息({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '   ' })
    expect(kong.zhuang_tai_ma).toBe(400)
    expect(kong.cuo_wu_ma).toBe('TI_SHI_CI_WEI_KONG')

    const guoChang = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '猫'.repeat(201),
    })
    expect(guoChang.zhuang_tai_ma).toBe(400)
    expect(guoChang.cuo_wu_ma).toBe('TI_SHI_CI_GUO_CHANG')

    const qingLi = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只\u0007猫',
    })
    expect(qingLi.cheng_gong).toBe(true)
    expect(生图接口).toHaveBeenCalledWith({ tiShiCi: '一只 猫', canKaoTu: undefined })
  })

  it('每日上限用尽时返回 429 且不调用生图', async () => {
    redisMock.incr.mockResolvedValue(11)
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只橘猫',
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(429)
    expect(jieGuo.cuo_wu_ma).toBe('SHENG_TU_PEI_E_YONG_JIN')
    expect(jieGuo.ti_shi).toBe('今日生成额度已用完，明天再试')
    expect(生图接口).not.toHaveBeenCalled()
    expect(保存媒体).not.toHaveBeenCalled()
  })

  it('生图超时返回 504、返还额度且释放并发', async () => {
    vi.stubEnv('SHENG_TU_CHAO_SHI_HAO_MIAO', '1000')
    生图接口.mockImplementation(() => new Promise(() => undefined))
    const kaiShi = Date.now()
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只橘猫',
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(504)
    expect(jieGuo.cuo_wu_ma).toBe('SHENG_TU_CHAO_SHI')
    expect(jieGuo.ti_shi).toBe('这次生成等太久了，本次没有生成，请重新发起生成')
    expect(Date.now() - kaiShi).toBeLessThan(3000)
    expect(redisMock.decr).toHaveBeenCalledTimes(1)
    expect(保存媒体).not.toHaveBeenCalled()
    expect(当前生图并发()).toMatchObject({ quanJu: 0, yongHuShu: 0 })
  })

  it('安全审核拦截时返回 400 且不扣额度不生成', async () => {
    安全审核.mockResolvedValue({ wei_gui: true, lei_xing: '涉政有害' })
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '违规描述',
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(400)
    expect(jieGuo.cuo_wu_ma).toBe('NEI_RONG_WEI_GUI')
    expect(jieGuo.ti_shi).toBe('描述没有通过内容安全审核，本次没有生成')
    expect(生图接口).not.toHaveBeenCalled()
    expect(redisMock.incr).not.toHaveBeenCalled()
    expect(保存媒体).not.toHaveBeenCalled()
  })

  it('审核服务不可用时返回 503 且不生成', async () => {
    安全审核.mockResolvedValue({ wei_gui: true, lei_xing: '审核服务不可用' })
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只橘猫',
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(503)
    expect(jieGuo.cuo_wu_ma).toBe('SHEN_HE_FU_WU_BU_KE_YONG')
    expect(生图接口).not.toHaveBeenCalled()
  })

  it('上游失败时返回可见提示、返还额度且不落库', async () => {
    生图接口.mockResolvedValue({
      cheng_gong: false,
      ti_shi: '图片生成失败，请重试',
      cuo_wu_ma: 'SHENG_TU_SHANG_YOU_SHI_BAI',
    })
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只橘猫',
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(502)
    expect(jieGuo.ti_shi).toBe('图片生成失败，请重试')
    expect(redisMock.decr).toHaveBeenCalledTimes(1)
    expect(保存媒体).not.toHaveBeenCalled()
    expect(保存角色媒体消息).not.toHaveBeenCalled()
  })

  it('同一用户并发请求时第二次返回 409', async () => {
    let jieKai: (jieGuo: unknown) => void = () => undefined
    生图接口.mockImplementation(
      () =>
        new Promise((jieJue) => {
          jieKai = jieJue
        }),
    )
    const diYiCi = 生成玩家图片消息({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '第一张' })
    await new Promise((jieJue) => setTimeout(jieJue, 10))
    const diErCi = await 生成玩家图片消息({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '第二张' })
    expect(diErCi.cheng_gong).toBe(false)
    expect(diErCi.zhuang_tai_ma).toBe(409)
    expect(diErCi.cuo_wu_ma).toBe('SHENG_TU_SHENG_CHENG_ZHONG')
    jieKai({ cheng_gong: true, tuPianZiJie: pngZiJie, mime: 'image/png' })
    const jieGuo = await diYiCi
    expect(jieGuo.cheng_gong).toBe(true)
    expect(当前生图并发()).toMatchObject({ quanJu: 0, yongHuShu: 0 })
  })

  it('全局并发满时后续请求排队，释放后继续完成', async () => {
    vi.stubEnv('SHENG_TU_QUAN_JU_BING_FA', '1')
    取角色所有者.mockImplementation(async (jiaoSeId: string) => ({
      yong_hu_id: jiaoSeId === 角色ID ? 用户ID : 用户ID2,
    }))
    let jieKai: (jieGuo: unknown) => void = () => undefined
    生图接口.mockImplementationOnce(
      () =>
        new Promise((jieJue) => {
          jieKai = jieJue
        }),
    )
    const diYiCi = 生成玩家图片消息({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '第一张' })
    await new Promise((jieJue) => setTimeout(jieJue, 10))
    const diErCi = 生成玩家图片消息({ yong_hu_id: 用户ID2, jiao_se_id: 角色ID2, ti_shi_ci: '第二张' })
    await new Promise((jieJue) => setTimeout(jieJue, 10))
    expect(当前生图并发()).toMatchObject({ quanJu: 1, dengDai: 1 })
    jieKai({ cheng_gong: true, tuPianZiJie: pngZiJie, mime: 'image/png' })
    const [jieGuo1, jieGuo2] = await Promise.all([diYiCi, diErCi])
    expect(jieGuo1.cheng_gong).toBe(true)
    expect(jieGuo2.cheng_gong).toBe(true)
    expect(当前生图并发()).toMatchObject({ quanJu: 0, dengDai: 0, yongHuShu: 0 })
  })

  it('角色不存在返回 404，角色不属于当前用户返回 403', async () => {
    取角色所有者.mockResolvedValueOnce(null)
    const buCunZai = await 生成玩家图片消息({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '一只猫' })
    expect(buCunZai.zhuang_tai_ma).toBe(404)

    取角色所有者.mockResolvedValueOnce({ yong_hu_id: 用户ID2 })
    const wuQuan = await 生成玩家图片消息({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ti_shi_ci: '一只猫' })
    expect(wuQuan.zhuang_tai_ma).toBe(403)
    expect(生图接口).not.toHaveBeenCalled()
  })

  it('生成图片入库审核不通过时返还额度且不落消息', async () => {
    const { MeiTiCunChuCuoWu } = (await import('../媒体存储')) as unknown as {
      MeiTiCunChuCuoWu: new (jian: string) => Error
    }
    保存媒体.mockRejectedValue(new MeiTiCunChuCuoWu('tuPianWeiGui'))
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只橘猫',
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(403)
    expect(jieGuo.ti_shi).toContain('违规')
    expect(redisMock.decr).toHaveBeenCalledTimes(1)
    expect(保存角色媒体消息).not.toHaveBeenCalled()
  })

  it('实时推送失败不影响消息已落库的成功结果', async () => {
    huoQuIo.mockReturnValue({ fake: true })
    发出角色事件.mockRejectedValue(new Error('push failed'))
    const jieGuo = await 生成玩家图片消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ti_shi_ci: '一只橘猫',
    })

    expect(jieGuo.cheng_gong).toBe(true)
    expect(保存角色媒体消息).toHaveBeenCalledTimes(1)
  })
})
