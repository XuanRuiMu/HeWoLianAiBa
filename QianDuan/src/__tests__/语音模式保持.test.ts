import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DuoMeiTiPeiZhi } from '@/config/消息配置'
import { huoQuFanYi } from '@/config/翻译表'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')
const 录音源 = 读('composables/use录音.ts')

function 造录音器() {
  return class 假录音器 {
    static isTypeSupported = () => true
    state = 'inactive'
    mimeType = 'audio/webm'
    ondataavailable: ((事: { data: Blob }) => void) | null = null
    onerror: (() => void) | null = null
    private 停止回调: Array<() => void> = []

    start(): void {
      this.state = 'recording'
      queueMicrotask(() => this.ondataavailable?.({ data: new Blob(['yu-yin'], { type: 'audio/webm' }) }))
    }

    stop(): void {
      this.state = 'inactive'
      queueMicrotask(() => {
        for (const 回调 of [...this.停止回调]) 回调()
      })
    }

    addEventListener(类型: string, 回调: () => void): void {
      if (类型 === 'stop') this.停止回调.push(回调)
    }

    removeEventListener(): void {}
  }
}

async function 造录音环境(录音毫秒: number) {
  vi.doMock('@/composables/use语音播放', () => ({
    ceLiangYinPinShiChang: vi.fn().mockResolvedValue(录音毫秒),
  }))
  vi.stubGlobal('MediaRecorder', 造录音器())
  const 麦克风轨道 = { stop: vi.fn() }
  const 媒体流 = { getTracks: () => [麦克风轨道] }
  const 原描述 = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: vi.fn().mockResolvedValue(媒体流) },
    configurable: true,
  })
  const 报错 = vi.fn()
  const 发语音 = vi.fn().mockResolvedValue(undefined)
  const 发转文字 = vi.fn().mockResolvedValue(true)
  const { use录音 } = await import('@/composables/use录音')
  const 录音 = use录音({
    sheZhiCuoWu: 报错,
    faSongYuYin: 发语音,
    faSongZhuanWenZi: 发转文字,
    gunDongDaoDiBu: vi.fn(),
  })
  录音.luYinMoShi.value = true
  await 录音.kaiShiLuYin()
  return {
    录音,
    报错,
    发语音,
    发转文字,
    收尾: () => {
      if (原描述) Object.defineProperty(navigator, 'mediaDevices', 原描述)
      else delete (navigator as unknown as Record<string, unknown>).mediaDevices
    },
  }
}

describe('语音模式在录音结束后保持', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('取消录音后仍停在语音模式', async () => {
    const 环境 = await 造录音环境(4000)
    try {
      vi.setSystemTime(Date.now() + 4000)
      await 环境.录音.wanChengLuYin(false)
      expect(环境.录音.luYinMoShi.value).toBe(true)
      expect(环境.发语音).not.toHaveBeenCalled()
    } finally {
      环境.收尾()
    }
  })

  it('正常发送语音后仍停在语音模式', async () => {
    const 环境 = await 造录音环境(4000)
    try {
      vi.setSystemTime(Date.now() + 4000)
      await 环境.录音.wanChengLuYin(true)
      expect(环境.发语音).toHaveBeenCalledTimes(1)
      expect(环境.录音.luYinMoShi.value).toBe(true)
    } finally {
      环境.收尾()
    }
  })

  it('说话过短被拦下时仍停在语音模式', async () => {
    const 环境 = await 造录音环境(4000)
    try {
      await 环境.录音.wanChengLuYin(true)
      expect(环境.报错).toHaveBeenCalledWith(huoQuFanYi('duoMeiTi', 'shuoHuaTaiDuan'))
      expect(环境.录音.luYinMoShi.value).toBe(true)
    } finally {
      环境.收尾()
    }
  })

  it('转文字结束后回到文本模式', async () => {
    const 环境 = await 造录音环境(4000)
    try {
      vi.setSystemTime(Date.now() + 4000)
      await 环境.录音.wanChengLuYin(true, true)
      expect(环境.发转文字).toHaveBeenCalledTimes(1)
      expect(环境.录音.luYinMoShi.value).toBe(false)
      expect(环境.发语音).not.toHaveBeenCalled()
    } finally {
      环境.收尾()
    }
  })

  it('最短语音时长与需求一致', () => {
    expect(DuoMeiTiPeiZhi.yuYinZuiDuanMiao).toBe(0.5)
  })
})

describe('语音模式复位点只保留主动关闭与转文字', () => {
  it('发送、取消、过短分支都不写 luYinMoShi', () => {
    const 发送段 = 录音源.split('if (!faSong) return')[1] ?? ''
    const 到转文字 = 发送段.split('if (zhuanWenZi && yiLai.faSongZhuanWenZi)')[0] ?? ''
    expect(到转文字).not.toContain('luYinMoShi.value = false')
    const 转字段 = 录音源.split('if (zhuanWenZi && yiLai.faSongZhuanWenZi)')[1] ?? ''
    expect(转字段.split('} else {')[0]).toContain('luYinMoShi.value = false')
  })

  it('录音器报错分支不再复位语音模式', () => {
    const 段 = 录音源.split('luYinQi.onerror')[1]?.split('luYinKaiShiHaoMiao')[0] ?? ''
    expect(段.length).toBeGreaterThan(0)
    expect(段).not.toContain('luYinMoShi.value = false')
  })

  it('两个聊天页在页面隐藏取消录音时保持语音模式', () => {
    for (const 源 of [聊天页源, 好友页源]) {
      const 段 = 源.split('function chuLiYeMianKeJianXing')[1]?.split('}\n}\n')[0] ?? ''
      expect(段.length).toBeGreaterThan(0)
      expect(段).not.toContain('luYinMoShi.value = false')
    }
  })
})
