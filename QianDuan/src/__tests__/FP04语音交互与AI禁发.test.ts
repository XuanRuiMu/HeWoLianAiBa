import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import 语音录音条 from '@/components/聊天/语音录音条.vue'
import { huoQuFanYi } from '@/config/翻译表'
import { LuYinPeiZhi } from '@/config/消息配置'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')
const 录音源 = 读('composables/use录音.ts')
const 录音条源 = 读('components/聊天/语音录音条.vue')

const chuanShu = {
  luYinMoShi: true,
  luYinZhong: true,
  luYinShangHuaQuXiao: false,
  luYinHuaDongZhuanWenZi: false,
  luYinBoXing: [0, 0, 0, 0],
  luYinMiao: 3,
}

function guaZai(chuan: Partial<typeof chuanShu> = {}) {
  return mount(语音录音条, {
    props: { ...chuanShu, ...chuan },
    global: { stubs: { teleport: true } },
  })
}

function 派发指针(元素: Element, 类型: string, 指针类型: string): void {
  const 事 = new Event(类型, { bubbles: true, cancelable: true })
  Object.defineProperty(事, 'pointerType', { value: 指针类型 })
  Object.defineProperty(事, 'clientX', { value: 100 })
  Object.defineProperty(事, 'clientY', { value: 100 })
  元素.dispatchEvent(事)
}

describe('FP04 语音录音条取消与转文字按钮', () => {
  it('录音中渲染底部取消与转文字两个按钮并派发事件，文案来自翻译表', async () => {
    const 包 = guaZai()
    const 取消 = 包.find('.luyin-caozuo-an.quxiao')
    const 转文字 = 包.find('.luyin-caozuo-an.zhuanwenzi')
    expect(取消.exists()).toBe(true)
    expect(转文字.exists()).toBe(true)
    expect(取消.text()).toContain(huoQuFanYi('duoMeiTi', 'quXiaoLuYin'))
    expect(转文字.text()).toBe(huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi'))
    expect(转文字.attributes('aria-label')).toBe(huoQuFanYi('duoMeiTi', 'zhuanWenZi'))
    expect(包.find('.luyin-bo-xing-qi-pao .luyin-zhuan-wen-zi-an').exists()).toBe(false)
    await 取消.trigger('click')
    await 转文字.trigger('click')
    expect(包.emitted('quXiao')).toHaveLength(1)
    expect(包.emitted('zhuanWenZi')).toHaveLength(1)
    包.unmount()
  })

  it('横向滑动态显示滑到这里转文字并加 zhuan-wen-zi 样式', async () => {
    const 包 = guaZai({ luYinHuaDongZhuanWenZi: true })
    派发指针(包.find('.luyin-anzhu-an').element, 'pointerdown', 'touch')
    await 包.vm.$nextTick()
    expect(包.find('.luyin-anzhu-an').classes()).toContain('zhuan-wen-zi')
    expect(包.find('.luyin-anzhu-an').text()).toContain(
      huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi'),
    )
    包.unmount()
  })

  it('上滑取消态仍优先显示上滑取消文案', async () => {
    const 包 = guaZai({ luYinShangHuaQuXiao: true, luYinHuaDongZhuanWenZi: true })
    派发指针(包.find('.luyin-anzhu-an').element, 'pointerdown', 'touch')
    await 包.vm.$nextTick()
    expect(包.find('.luyin-anzhu-an').classes()).toContain('yao-quxiao')
    expect(包.find('.luyin-anzhu-an').text()).toContain(huoQuFanYi('duoMeiTi', 'shangHuaQuXiao'))
    包.unmount()
  })

  it('非录音态不显示底部操作行', () => {
    const 包 = guaZai({ luYinZhong: false })
    expect(包.find('.luyin-caozuo-hang').exists()).toBe(false)
    包.unmount()
  })
})

function zaoJiaMediaRecorder() {
  class Jia {
    static isTypeSupported = vi.fn().mockReturnValue(true)
    state = 'inactive'
    mimeType = 'audio/webm;codecs=opus'
    ondataavailable: ((e: { data: Blob }) => void) | null = null
    onerror: ((e: Event) => void) | null = null
    private _listeners = new Map<string, Set<() => void>>()
    addEventListener(type: string, fn: () => void) {
      if (!this._listeners.has(type)) this._listeners.set(type, new Set())
      this._listeners.get(type)!.add(fn)
    }
    start() {
      this.state = 'recording'
      queueMicrotask(() => this.ondataavailable?.({ data: new Blob(['x'], { type: 'audio/webm' }) }))
    }
    stop() {
      this.state = 'inactive'
      queueMicrotask(() => {
        for (const fn of [...(this._listeners.get('stop') ?? [])]) fn()
      })
    }
  }
  return Jia
}

async function kaiLuYin() {
  vi.stubGlobal('MediaRecorder', zaoJiaMediaRecorder())
  const jiaGuiDao = { stop: vi.fn() }
  const jiaLiuPian = { getTracks: () => [jiaGuiDao] }
  const yuanDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: vi.fn().mockResolvedValue(jiaLiuPian) },
    configurable: true,
  })
  const jieGuo = await import('@/composables/use录音')
  return { ...jieGuo, yuanDescriptor }
}

function huanYuan(yuanDescriptor: PropertyDescriptor | undefined) {
  if (yuanDescriptor) Object.defineProperty(navigator, 'mediaDevices', yuanDescriptor)
  else delete (navigator as unknown as Record<string, unknown>).mediaDevices
}

describe('FP04 命中结果决定松手结果', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  function jiaAudio() {
    class JiaAudio {
      duration = Number.NaN
      currentTime = 0
      addEventListener(): void {}
      removeEventListener(): void {}
      pause(): void {}
      load(): void {}
      removeAttribute(): void {}
    }
    vi.stubGlobal('Audio', JiaAudio as unknown as typeof Audio)
  }

  it('命中转文字进入转文字态，松手走转文字', async () => {
    jiaAudio()
    const { use录音, yuanDescriptor } = await kaiLuYin()
    const faSongYuYin = vi.fn().mockResolvedValue(undefined)
    const faSongZhuanWenZi = vi.fn().mockResolvedValue(true)
    const lu = use录音({
      sheZhiCuoWu: vi.fn(),
      faSongYuYin,
      faSongZhuanWenZi,
      gunDongDaoDiBu: vi.fn(),
    })
    await lu.kaiShiLuYin()
    lu.chuLiLuYinYiDong({ shangHuaQuXiao: false, zhuanWenZi: true })
    expect(lu.luYinHuaDongZhuanWenZi.value).toBe(true)
    expect(lu.luYinShangHuaQuXiao.value).toBe(false)
    vi.advanceTimersByTime(1500)
    lu.songKaiLuYin()
    await vi.runAllTimersAsync()
    expect(faSongZhuanWenZi).toHaveBeenCalledTimes(1)
    expect(faSongYuYin).not.toHaveBeenCalled()
    huanYuan(yuanDescriptor)
  })

  it('命中取消走取消，既不发送也不转文字', async () => {
    jiaAudio()
    const { use录音, yuanDescriptor } = await kaiLuYin()
    const faSongYuYin = vi.fn().mockResolvedValue(undefined)
    const faSongZhuanWenZi = vi.fn().mockResolvedValue(true)
    const lu = use录音({
      sheZhiCuoWu: vi.fn(),
      faSongYuYin,
      faSongZhuanWenZi,
      gunDongDaoDiBu: vi.fn(),
    })
    await lu.kaiShiLuYin()
    lu.chuLiLuYinYiDong({ shangHuaQuXiao: true, zhuanWenZi: false })
    expect(lu.luYinShangHuaQuXiao.value).toBe(true)
    expect(lu.luYinHuaDongZhuanWenZi.value).toBe(false)
    vi.advanceTimersByTime(1500)
    lu.songKaiLuYin()
    await vi.runAllTimersAsync()
    expect(faSongYuYin).not.toHaveBeenCalled()
    expect(faSongZhuanWenZi).not.toHaveBeenCalled()
    huanYuan(yuanDescriptor)
  })

  it('两个按钮都不命中时松手按语音发送', async () => {
    jiaAudio()
    const { use录音, yuanDescriptor } = await kaiLuYin()
    const faSongYuYin = vi.fn().mockResolvedValue(undefined)
    const faSongZhuanWenZi = vi.fn().mockResolvedValue(true)
    const lu = use录音({
      sheZhiCuoWu: vi.fn(),
      faSongYuYin,
      faSongZhuanWenZi,
      gunDongDaoDiBu: vi.fn(),
    })
    await lu.kaiShiLuYin()
    lu.chuLiLuYinYiDong({ shangHuaQuXiao: false, zhuanWenZi: false })
    expect(lu.luYinHuaDongZhuanWenZi.value).toBe(false)
    vi.advanceTimersByTime(1500)
    lu.songKaiLuYin()
    await vi.runAllTimersAsync()
    expect(faSongYuYin).toHaveBeenCalledTimes(1)
    expect(faSongZhuanWenZi).not.toHaveBeenCalled()
    huanYuan(yuanDescriptor)
  })

  it('先命中取消再滑出两个按钮，状态回到不取消也不转文字', async () => {
    jiaAudio()
    const { use录音, yuanDescriptor } = await kaiLuYin()
    const faSongYuYin = vi.fn().mockResolvedValue(undefined)
    const lu = use录音({
      sheZhiCuoWu: vi.fn(),
      faSongYuYin,
      faSongZhuanWenZi: vi.fn().mockResolvedValue(true),
      gunDongDaoDiBu: vi.fn(),
    })
    await lu.kaiShiLuYin()
    lu.chuLiLuYinYiDong({ shangHuaQuXiao: true, zhuanWenZi: false })
    expect(lu.luYinShangHuaQuXiao.value).toBe(true)
    lu.chuLiLuYinYiDong({ shangHuaQuXiao: false, zhuanWenZi: false })
    expect(lu.luYinShangHuaQuXiao.value).toBe(false)
    vi.advanceTimersByTime(1500)
    lu.songKaiLuYin()
    await vi.runAllTimersAsync()
    expect(faSongYuYin).toHaveBeenCalledTimes(1)
    huanYuan(yuanDescriptor)
  })

  it('转文字回调返回 false 时给出翻译表错误文案且不发语音', async () => {
    jiaAudio()
    const { use录音, yuanDescriptor } = await kaiLuYin()
    const sheZhiCuoWu = vi.fn()
    const faSongYuYin = vi.fn().mockResolvedValue(undefined)
    const lu = use录音({
      sheZhiCuoWu,
      faSongYuYin,
      faSongZhuanWenZi: vi.fn().mockResolvedValue(false),
      gunDongDaoDiBu: vi.fn(),
    })
    await lu.kaiShiLuYin()
    vi.advanceTimersByTime(1500)
    lu.zhuanWenZiLuYin()
    await vi.runAllTimersAsync()
    expect(sheZhiCuoWu).toHaveBeenCalledWith(huoQuFanYi('liaoTian', 'yuYinZhuanWenZiShiBai'))
    expect(faSongYuYin).not.toHaveBeenCalled()
    huanYuan(yuanDescriptor)
  })
})

const 原取落点 = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')

function 桩取落点(命中表: Array<[number, number, Element]>): () => Array<[number, number]> {
  const 调用: Array<[number, number]> = []
  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value: (x: number, y: number) => {
      调用.push([x, y])
      return 命中表.find(([横, 纵]) => 横 === x && 纵 === y)?.[2] ?? null
    },
  })
  return () => 调用
}

function 还原取落点(): void {
  if (原取落点) Object.defineProperty(document, 'elementFromPoint', 原取落点)
  else delete (document as Document & { elementFromPoint?: unknown }).elementFromPoint
}

function 派发坐标(
  元素: Element,
  类型: string,
  x: number,
  y: number,
  指针类型 = 'touch',
  指针号?: number,
): void {
  const 事 = new Event(类型, { bubbles: true, cancelable: true })
  Object.defineProperty(事, 'pointerType', { value: 指针类型 })
  Object.defineProperty(事, 'clientX', { value: x })
  Object.defineProperty(事, 'clientY', { value: y })
  if (typeof 指针号 === 'number') Object.defineProperty(事, 'pointerId', { value: 指针号 })
  元素.dispatchEvent(事)
}

describe('FP04 录音条按落点元素判定取消与转文字', () => {
  type 命中 = { shangHuaQuXiao: boolean; zhuanWenZi: boolean }

  afterEach(还原取落点)

  function 最后一次命中(包: ReturnType<typeof guaZai>): 命中 {
    const 全部 = (包.emitted('yiDong') ?? []) as Array<[命中]>
    expect(全部.length).toBeGreaterThan(0)
    return 全部[全部.length - 1][0]
  }

  function 落点表(包: ReturnType<typeof guaZai>): Array<[number, number, Element]> {
    return [
      [50, 730, 包.find('.luyin-caozuo-an.quxiao').element],
      [250, 730, 包.find('.luyin-caozuo-an.zhuanwenzi').element],
    ]
  }

  it('滑到取消按钮上标记取消，滑到转文字按钮上标记转文字，滑到空白处两个都不命中', () => {
    const 包 = guaZai()
    const 接力 = 包.find('.luyin-anzhu-an')
    const 取点 = 桩取落点(落点表(包))
    派发坐标(接力.element, 'pointerdown', 120, 300)
    派发坐标(接力.element, 'pointermove', 50, 730)
    expect(最后一次命中(包)).toEqual({ shangHuaQuXiao: true, zhuanWenZi: false })
    派发坐标(接力.element, 'pointermove', 250, 730)
    expect(最后一次命中(包)).toEqual({ shangHuaQuXiao: false, zhuanWenZi: true })
    派发坐标(接力.element, 'pointermove', 120, 300)
    expect(最后一次命中(包)).toEqual({ shangHuaQuXiao: false, zhuanWenZi: false })
    expect(取点()).toEqual([
      [50, 730],
      [250, 730],
      [120, 300],
    ])
    包.unmount()
  })

  it('松手把最终命中随松手事件一起下发，落点在取消按钮上命中取消态', () => {
    const 包 = guaZai()
    const 接力 = 包.find('.luyin-anzhu-an')
    桩取落点([[60, 720, 包.find('.luyin-caozuo-an.quxiao').element]])
    派发坐标(接力.element, 'pointerdown', 120, 300)
    派发坐标(接力.element, 'pointerup', 60, 720)
    const 松手 = (包.emitted('songKai') ?? []) as Array<[命中]>
    expect(松手).toHaveLength(1)
    expect(松手[0][0]).toEqual({ shangHuaQuXiao: true, zhuanWenZi: false })
    包.unmount()
  })

  it('松手落点落在两个按钮之外时命中全空，按发送收尾', () => {
    const 包 = guaZai()
    const 接力 = 包.find('.luyin-anzhu-an')
    桩取落点(落点表(包))
    派发坐标(接力.element, 'pointerdown', 120, 300)
    派发坐标(接力.element, 'pointerup', 120, 300)
    const 松手 = (包.emitted('songKai') ?? []) as Array<[命中]>
    expect(松手).toHaveLength(1)
    expect(松手[0][0]).toEqual({ shangHuaQuXiao: false, zhuanWenZi: false })
    包.unmount()
  })

  it('落点落在覆盖层其它元素上（全屏按住按钮、波形气泡）一律不命中', () => {
    const 包 = guaZai()
    const 接力 = 包.find('.luyin-anzhu-an')
    桩取落点([
      [10, 10, 包.find('.luyin-anzhu-an').element],
      [120, 400, 包.find('.luyin-nei-rong').element],
      [120, 430, 包.find('.luyin-bo-xing-qi-pao').element],
    ])
    派发坐标(接力.element, 'pointerdown', 120, 300)
    派发坐标(接力.element, 'pointermove', 10, 10)
    expect(最后一次命中(包)).toEqual({ shangHuaQuXiao: false, zhuanWenZi: false })
    派发坐标(接力.element, 'pointermove', 120, 400)
    expect(最后一次命中(包)).toEqual({ shangHuaQuXiao: false, zhuanWenZi: false })
    派发坐标(接力.element, 'pointermove', 120, 430)
    expect(最后一次命中(包)).toEqual({ shangHuaQuXiao: false, zhuanWenZi: false })
    包.unmount()
  })

  it('浏览器没有返回落点元素时一律不命中，不会误判成取消', () => {
    const 包 = guaZai()
    const 接力 = 包.find('.luyin-anzhu-an')
    桩取落点([])
    派发坐标(接力.element, 'pointerdown', 0, 0)
    派发坐标(接力.element, 'pointermove', 0, 0)
    expect(最后一次命中(包)).toEqual({ shangHuaQuXiao: false, zhuanWenZi: false })
    派发坐标(接力.element, 'pointerup', 0, 0)
    const 松手 = (包.emitted('songKai') ?? []) as Array<[命中]>
    expect(松手).toHaveLength(1)
    expect(松手[0][0]).toEqual({ shangHuaQuXiao: false, zhuanWenZi: false })
    包.unmount()
  })

  it('手指停在待机按钮上不滑动就松手：即便落点压在取消按钮覆盖带上也按发送收尾', () => {
    const 包 = guaZai()
    const 取消元素 = 包.find('.luyin-caozuo-an.quxiao').element
    const 取点 = 桩取落点([[100, 800, 取消元素]])
    派发坐标(document.body, 'pointerdown', 100, 800)
    派发坐标(document.body, 'pointerup', 100, 803)
    const 松手 = (包.emitted('songKai') ?? []) as Array<[命中]>
    expect(松手).toHaveLength(1)
    expect(松手[0][0], '静止松手不得命中取消').toEqual({ shangHuaQuXiao: false, zhuanWenZi: false })
    expect(取点(), '位移不足阈值时不做落点判定').toEqual([])
    包.unmount()
  })

  it('位移超过阈值才按落点判定，正好等于阈值也算滑动过', () => {
    const 包 = guaZai()
    const 取消元素 = 包.find('.luyin-caozuo-an.quxiao').element
    桩取落点([[50, 730, 取消元素]])
    const 阈值 = LuYinPeiZhi.anZhuYiDongYuZhi
    派发坐标(document.body, 'pointerdown', 50 + 阈值 - 1, 730)
    派发坐标(document.body, 'pointermove', 50, 730)
    expect(最后一次命中(包), '位移比阈值少 1px 不上报命中').toEqual({
      shangHuaQuXiao: false,
      zhuanWenZi: false,
    })
    派发坐标(document.body, 'pointerup', 50, 730)
    派发坐标(document.body, 'pointerdown', 50 + 阈值, 730)
    派发坐标(document.body, 'pointermove', 50, 730)
    expect(最后一次命中(包), '位移正好等于阈值就照常判定').toEqual({
      shangHuaQuXiao: true,
      zhuanWenZi: false,
    })
    包.unmount()
  })

  it('按住期间第二触点不覆盖原点：只认首个 pointerId 的位移基准', () => {
    const 包 = guaZai()
    const 取消元素 = 包.find('.luyin-caozuo-an.quxiao').element
    桩取落点([[50, 730, 取消元素]])
    派发坐标(document.body, 'pointerdown', 52, 726, 'touch', 1)
    派发坐标(document.body, 'pointerdown', 300, 900, 'touch', 3)
    派发坐标(document.body, 'pointermove', 50, 730, 'touch', 3)
    expect(包.emitted('yiDong'), '第二触点的移动不参与本次录音').toBeUndefined()
    派发坐标(document.body, 'pointermove', 50, 730, 'touch', 1)
    expect(最后一次命中(包), '首触点位移仍按原点 52,726 计算，未到阈值').toEqual({
      shangHuaQuXiao: false,
      zhuanWenZi: false,
    })
    派发坐标(document.body, 'pointerup', 50, 730, 'touch', 3)
    expect(包.emitted('songKai'), '第二触点松手不得结束本次录音').toBeUndefined()
    包.unmount()
  })

  it('滑动过再松手：落点在取消按钮上仍然命中取消', () => {
    const 包 = guaZai()
    const 取消元素 = 包.find('.luyin-caozuo-an.quxiao').element
    桩取落点([[50, 730, 取消元素]])
    派发坐标(document.body, 'pointerdown', 120, 800)
    派发坐标(document.body, 'pointerup', 50, 730)
    const 松手 = (包.emitted('songKai') ?? []) as Array<[命中]>
    expect(松手).toHaveLength(1)
    expect(松手[0][0]).toEqual({ shangHuaQuXiao: true, zhuanWenZi: false })
    包.unmount()
  })

  it('阈值取自既有配置对象，落点判定里不出现散落字面量', () => {
    expect(录音条源).toContain('LuYinPeiZhi.anZhuYiDongYuZhi')
    expect(录音条源).toContain("window.addEventListener('pointerdown', 记指针按下, true)")
    expect(录音条源).not.toMatch(/Math\.hypot\([^)]*\)\s*[<>]=?\s*\d/)
  })

  it('尚未进入按住态时指针事件不产生命中，点按模式不被滑动污染', () => {
    const 包 = guaZai({ luYinHuaDongZhuanWenZi: true })
    const 取点 = 桩取落点([[20, 720, 包.find('.luyin-caozuo-an.quxiao').element]])
    派发坐标(包.find('.luyin-anzhu-an').element, 'pointerdown', 20, 720, 'mouse')
    expect(包.emitted('dianJi')).toHaveLength(1)
    expect(包.emitted('yiDong')).toBeUndefined()
    expect(取点()).toEqual([])
    包.unmount()
  })
})

describe('FP04 AI禁发语音前端兜底与父页接线', () => {
  it('聊天页对角色语音消息降级为文本，不再渲染可播放语音气泡', () => {
    expect(聊天页源).toContain("function shiJinYongYuYin(xiaoXi: 消息): boolean")
    expect(聊天页源).toContain("xiaoXi.lei_xing === 'yuYin' && shiJinYongYuYin(xiaoXi)")
    expect(聊天页源).toContain("huoQuFanYi('liaoTian', 'aiYuYinFallback')")
    expect(huoQuFanYi('liaoTian', 'aiYuYinFallback')).toBeTruthy()
  })

  it('聊天页实现上传转写后把文字填进输入框，不落语音气泡也不自动发送', () => {
    expect(聊天页源).toContain('shangChuanMeiTi(huiHuaId, blob')
    expect(聊天页源).toContain('zhuanXieYuYin(shangChuan.mediaId)')
    expect(聊天页源).toContain('return tianRuZhuanWenZi(wenBen)')
    expect(聊天页源).not.toContain('聊天仓库.faSongXiaoXi(wenBen')
    expect(聊天页源).toContain('function tianRuZhuanWenZi(wenBen: string): boolean')
    expect(聊天页源).toContain('@zhuan-wen-zi="zhuanWenZiLuYin"')
  })

  it('好友聊天页同样接线转文字，且只回填输入框不发送', () => {
    expect(好友页源).toContain('@zhuan-wen-zi="zhuanWenZiLuYin"')
    expect(好友页源).toContain('faSongZhuanWenZi: faSongLuYinZhuanWenZi')
    expect(好友页源).toContain('zhuanXieYuYin(shangChuan.mediaId)')
    expect(好友页源).toContain('return tianRuZhuanWenZi(wenBen)')
    expect(好友页源).not.toContain('faSongYiDuanWenBen(wenBen.trim()')
    expect(好友页源).toContain('function tianRuZhuanWenZi(wenBen: string): boolean')
  })

  it('录音源不碰 DOM 与像素阈值，命中由录音条按落点元素判定', () => {
    expect(录音源).not.toContain('LuYinShangHuaQuXiaoJuLi')
    expect(录音源).not.toContain('LuYinHuaDongZhuanWenZiJuLi')
    expect(录音源).not.toMatch(/clientX|clientY|getBoundingClientRect|elementFromPoint/)
    expect(录音源).toContain('function chuLiLuYinYiDong(mingZhong: 录音命中结果')
    expect(录音条源).toContain('document.elementFromPoint(shiJian.clientX, shiJian.clientY)')
    expect(录音条源).toContain("closest('.luyin-caozuo-an')")
    expect(录音条源).toContain("classList.contains('quxiao')")
    expect(录音条源).toContain("classList.contains('zhuanwenzi')")
    expect(录音条源, '不再按按钮矩形做像素算术').not.toContain('getBoundingClientRect')
    expect(录音条源).not.toContain('点落在矩形内')
    expect(录音源).toContain('wanChengLuYin(!luYinShangHuaQuXiao.value, luYinHuaDongZhuanWenZi.value)')
  })

  it('预备与开始路径共用同一启动保护，避免重复启动且桌面手机分流', () => {
    expect(录音源).toContain('if (luYinZhong.value || luYinQiBuChuLiZhong) return')
    expect(录音源).toContain('async function kaiShiLuYin()')
    expect(录音源).toContain('if (luYinZhong.value || luYinQiBuChuLiZhong) return\n    luYinQiBuChuLiZhong = true')
    expect(录音源.match(/void kaiShiLuYin\(\)/g) ?? []).toHaveLength(2)
    expect(录音源, '手机按住态只预热权限并进待机，由输入工具栏 kaiShi 驱动').toContain(
      'void yuReMaiKeFengQuanXian()',
    )
    expect(录音源).toContain('async function yuReMaiKeFengQuanXian()')
  })
})

describe('语音配置形状', () => {
  it('LuYinPeiZhi 只有落点判定与波形两条配置，阈值是正整数像素且不超过一指宽', () => {
    expect(Object.keys(LuYinPeiZhi).sort()).toEqual(['anZhuYiDongYuZhi', 'dianPingTiaoShu'])
    expect(Number.isInteger(LuYinPeiZhi.anZhuYiDongYuZhi)).toBe(true)
    expect(LuYinPeiZhi.anZhuYiDongYuZhi).toBeGreaterThan(0)
    expect(LuYinPeiZhi.anZhuYiDongYuZhi).toBeLessThanOrEqual(40)
    expect(Number.isInteger(LuYinPeiZhi.dianPingTiaoShu)).toBe(true)
    expect(LuYinPeiZhi.dianPingTiaoShu).toBeGreaterThan(0)
    expect(LuYinPeiZhi.dianPingTiaoShu).toBeLessThanOrEqual(120)
  })
})
