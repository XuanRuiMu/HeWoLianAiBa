import fs from 'fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const redisMock = vi.hoisted(() => ({
  get: vi.fn(async () => null),
  set: vi.fn(async () => 'OK'),
  del: vi.fn(async () => 1),
  incr: vi.fn(async () => 1),
  expire: vi.fn(async () => 1),
  decr: vi.fn(async () => 0),
}))

vi.mock('../../redis', () => ({ redis: redisMock }))

const 远端拉取Mock = vi.hoisted(() => ({
  yanZhengYuanChengURL: vi.fn(async () => ({ he_fa: true, ti_shi: '' })),
  liuShiXiaZaiYuanChengWenJian: vi.fn(),
}))

vi.mock('../../utils/远端拉取', () => 远端拉取Mock)

import {
  diaoYongShengTuJieKou,
  huiTuiShengTuPeiE,
  jianChaShengTuPeiE,
  shiHuoShanShengTuXieYi,
  xuanZeHuoShanShengTuChiCun,
} from '../图像生成'

const 原始fetch = globalThis.fetch
const pngZiJie = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
])

function 设置火山环境(): void {
  vi.stubEnv('TU_XIANG_SHENG_CHENG_QI_YONG', 'true')
  vi.stubEnv('HUO_SHAN_FANG_ZHOU_API_MI_YAO', 'ark-test-key')
  vi.stubEnv('HUO_SHAN_FANG_ZHOU_JI_CHU_URL', 'https://ark.cn-beijing.volces.com/api/v3')
  vi.stubEnv('HUO_SHAN_FANG_ZHOU_SHENG_TU_MO_XING', 'doubao-seedream-5-5-261028')
  vi.stubEnv('TU_XIANG_SHENG_CHENG_API_MI_YAO', 'sf-test-key')
  vi.stubEnv('TU_XIANG_SHENG_CHENG_JI_CHU_URL', 'https://api.siliconflow.cn/v1')
  vi.stubEnv('TU_XIANG_SHENG_CHENG_MO_XING', 'Kwai-Kolors/Kolors')
  vi.stubEnv('SHENG_TU_CHAO_SHI_HAO_MIAO', '5000')
  vi.stubEnv('SHENG_TU_MO_REN_CHI_CUN', '1536x1536')
  vi.stubEnv('MEI_RI_SHENG_CHENG_SHANG_XIAN', '10')
}

function 设置旧硅基环境(): void {
  设置火山环境()
  vi.stubEnv('HUO_SHAN_FANG_ZHOU_API_MI_YAO', '')
  vi.stubEnv('HUO_SHAN_FANG_ZHOU_SHENG_TU_MO_XING', '')
}

function 成功JSON响应(ti: Record<string, unknown>): Response {
  return { ok: true, json: async () => ti } as unknown as Response
}

describe('Seedream 5.5 火山协议', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    设置火山环境()
    redisMock.incr.mockResolvedValue(1)
    redisMock.decr.mockResolvedValue(0)
    远端拉取Mock.yanZhengYuanChengURL.mockResolvedValue({ he_fa: true, ti_shi: '' })
    远端拉取Mock.liuShiXiaZaiYuanChengWenJian.mockImplementation(
      async (_url: string, muBiao: string) => {
        await fs.promises.writeFile(muBiao, pngZiJie)
        return { cheng_gong: true, zi_jie: pngZiJie.length, mime: 'image/png' }
      },
    )
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    globalThis.fetch = 原始fetch
  })

  it('按基础地址与模型识别火山协议', () => {
    expect(shiHuoShanShengTuXieYi('https://ark.cn-beijing.volces.com/api/v3', 'ep-2026')).toBe(true)
    expect(shiHuoShanShengTuXieYi('https://proxy.example/v1', 'doubao-seedream-5-5-261028')).toBe(true)
    expect(shiHuoShanShengTuXieYi('https://proxy.example/v1', 'seedream-5.5')).toBe(true)
    expect(shiHuoShanShengTuXieYi('https://api.siliconflow.cn/v1', 'Kwai-Kolors/Kolors')).toBe(false)
  })

  it('文生图请求体符合火山协议，返回 url 后走远端下载链路', async () => {
    let buHuoURL = ''
    let buHuoChuShi: RequestInit | null = null
    globalThis.fetch = vi.fn(async (url: unknown, chuShi: RequestInit) => {
      buHuoURL = String(url)
      buHuoChuShi = chuShi
      return 成功JSON响应({ data: [{ url: 'https://ark-content.example/out.png' }] })
    }) as unknown as typeof fetch

    const jieGuo = await diaoYongShengTuJieKou({ tiShiCi: '一只橘猫坐在窗台上' })

    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.tuPianZiJie?.equals(pngZiJie)).toBe(true)
    expect(jieGuo.mime).toBe('image/png')
    expect(buHuoURL).toBe('https://ark.cn-beijing.volces.com/api/v3/images/generations')
    expect((buHuoChuShi?.headers as Record<string, string>).Authorization).toBe('Bearer ark-test-key')
    const qingQiuTi = JSON.parse(String(buHuoChuShi?.body)) as Record<string, unknown>
    expect(qingQiuTi).toEqual({
      model: 'doubao-seedream-5-5-261028',
      prompt: '一只橘猫坐在窗台上',
      size: '1536x1536',
      output_format: 'png',
      response_format: 'url',
      watermark: false,
    })
    expect('image' in qingQiuTi).toBe(false)
    expect('negative_prompt' in qingQiuTi).toBe(false)
    expect('image_size' in qingQiuTi).toBe(false)
    expect('sequential_image_generation' in qingQiuTi).toBe(false)
    expect(远端拉取Mock.yanZhengYuanChengURL).toHaveBeenCalledWith('https://ark-content.example/out.png')
    expect(远端拉取Mock.liuShiXiaZaiYuanChengWenJian).toHaveBeenCalledTimes(1)
  })

  it('响应为 b64_json 时直接解码返回字节', async () => {
    globalThis.fetch = vi.fn(async () =>
      成功JSON响应({ data: [{ b64_json: pngZiJie.toString('base64') }] }),
    ) as unknown as typeof fetch

    const jieGuo = await diaoYongShengTuJieKou({ tiShiCi: '一只猫' })

    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.tuPianZiJie?.equals(pngZiJie)).toBe(true)
    expect(远端拉取Mock.liuShiXiaZaiYuanChengWenJian).not.toHaveBeenCalled()
  })

  it('图编辑带参考图时传 image data URL，并按参考图比例选 1.5K 尺寸', async () => {
    let buHuoTi: Record<string, unknown> | null = null
    globalThis.fetch = vi.fn(async (_url: unknown, chuShi: RequestInit) => {
      buHuoTi = JSON.parse(String(chuShi.body)) as Record<string, unknown>
      return 成功JSON响应({ data: [{ b64_json: pngZiJie.toString('base64') }] })
    }) as unknown as typeof fetch

    const jieGuo = await diaoYongShengTuJieKou({
      tiShiCi: '把背景换成海边',
      canKaoTu: { ziJie: pngZiJie, mime: 'image/png', kuan: 540, gao: 704 },
    })

    expect(jieGuo.cheng_gong).toBe(true)
    expect(buHuoTi?.['image']).toBe(`data:image/png;base64,${pngZiJie.toString('base64')}`)
    expect(buHuoTi?.['size']).toBe('1344x1792')
  })

  it('火山协议把负面提示词并入 prompt，不发送 negative_prompt 字段', async () => {
    let buHuoTi: Record<string, unknown> | null = null
    globalThis.fetch = vi.fn(async (_url: unknown, chuShi: RequestInit) => {
      buHuoTi = JSON.parse(String(chuShi.body)) as Record<string, unknown>
      return 成功JSON响应({ data: [{ b64_json: pngZiJie.toString('base64') }] })
    }) as unknown as typeof fetch

    await diaoYongShengTuJieKou({ tiShiCi: '扁平卡通头像', fuMianTiShiCi: '写实,文字' })

    expect(buHuoTi?.['prompt']).toBe('扁平卡通头像\n画面中不要出现：写实,文字')
    expect('negative_prompt' in (buHuoTi ?? {})).toBe(false)
  })

  it('尺寸选择保持在 2.61M 像素档内，超限回退默认档', () => {
    expect(xuanZeHuoShanShengTuChiCun('1024x1024')).toBe('1024x1024')
    expect(xuanZeHuoShanShengTuChiCun('2048x2048')).toBe('1536x1536')
    expect(xuanZeHuoShanShengTuChiCun(undefined, { kuan: 540, gao: 704 })).toBe('1344x1792')
    expect(xuanZeHuoShanShengTuChiCun(undefined, { kuan: 1280, gao: 720 })).toBe('2048x1152')
    expect(xuanZeHuoShanShengTuChiCun(undefined, undefined, '1024x1024')).toBe('1024x1024')
    expect(xuanZeHuoShanShengTuChiCun(undefined, undefined, '9999x9999')).toBe('1536x1536')
  })

  it('未配置火山时回退旧硅基协议，保留 negative_prompt 与 image_size', async () => {
    设置旧硅基环境()
    let buHuoURL = ''
    let buHuoChuShi: RequestInit | null = null
    globalThis.fetch = vi.fn(async (url: unknown, chuShi: RequestInit) => {
      buHuoURL = String(url)
      buHuoChuShi = chuShi
      return 成功JSON响应({ data: [{ b64_json: pngZiJie.toString('base64') }] })
    }) as unknown as typeof fetch

    const jieGuo = await diaoYongShengTuJieKou({
      tiShiCi: '扁平卡通头像',
      fuMianTiShiCi: '写实,文字',
      tuXiangChiCun: '1024x1024',
    })

    expect(jieGuo.cheng_gong).toBe(true)
    expect(buHuoURL).toBe('https://api.siliconflow.cn/v1/images/generations')
    expect((buHuoChuShi?.headers as Record<string, string>).Authorization).toBe('Bearer sf-test-key')
    expect(JSON.parse(String(buHuoChuShi?.body))).toEqual({
      model: 'Kwai-Kolors/Kolors',
      prompt: '扁平卡通头像',
      negative_prompt: '写实,文字',
      image_size: '1024x1024',
    })
  })

  it('旧硅基协议不支持参考图编辑时明确失败且不外呼', async () => {
    设置旧硅基环境()
    const fetchMock = vi.fn()
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const jieGuo = await diaoYongShengTuJieKou({
      tiShiCi: '把背景换成海边',
      canKaoTu: { ziJie: pngZiJie, mime: 'image/png' },
    })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.cuo_wu_ma).toBe('SHENG_TU_TU_PIAN_BIAN_JI_BU_ZHI_CHI')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('上游返回非成功状态时返回可见失败提示与错误码', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ error: { code: 'InvalidParameter', message: 'size invalid' } }),
    })) as unknown as typeof fetch

    const jieGuo = await diaoYongShengTuJieKou({ tiShiCi: '一只猫' })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.cuo_wu_ma).toBe('SHENG_TU_SHANG_YOU_SHI_BAI')
    expect(jieGuo.ti_shi).toBe('图片生成失败，请重试')
  })

  it('请求超时中止并返回超时错误码', async () => {
    vi.stubEnv('SHENG_TU_CHAO_SHI_HAO_MIAO', '1000')
    globalThis.fetch = vi.fn(
      (_url: unknown, chuShi?: RequestInit) =>
        new Promise((_jieJue, juJue) => {
          chuShi?.signal?.addEventListener('abort', () => {
            const cuoWu = new Error('aborted')
            cuoWu.name = 'AbortError'
            juJue(cuoWu)
          })
        }),
    ) as unknown as typeof fetch

    const kaiShi = Date.now()
    const jieGuo = await diaoYongShengTuJieKou({ tiShiCi: '一只猫' })

    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.cuo_wu_ma).toBe('SHENG_TU_CHAO_SHI')
    expect(Date.now() - kaiShi).toBeLessThan(3000)
  })

  it('每日额度按 MEI_RI_SHENG_CHENG_SHANG_XIAN 判定，失败可返还', async () => {
    redisMock.incr.mockResolvedValueOnce(10).mockResolvedValueOnce(11)

    expect((await jianChaShengTuPeiE('user-1')).yunXu).toBe(true)
    expect((await jianChaShengTuPeiE('user-1')).yunXu).toBe(false)
    await huiTuiShengTuPeiE('user-1')
    expect(redisMock.decr).toHaveBeenCalledWith(expect.stringContaining('sheng_cheng_ji_fei:user-1:'))
  })
})
