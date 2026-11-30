import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import 语音录音条 from '@/components/聊天/语音录音条.vue'
import { huoQuFanYi } from '@/config/翻译表'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

const 聊天页源 = 读('views/聊天页面.vue')
const 好友页源 = 读('views/好友聊天.vue')
const 录音源 = 读('composables/use录音.ts')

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
    expect(转文字.text()).toContain(huoQuFanYi('duoMeiTi', 'zhuanWenZi'))
    expect(转文字.text()).not.toContain(huoQuFanYi('duoMeiTi', 'huaDaoZheLiZhuanWenZi'))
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

describe('FP04 手机横向滑动转文字', () => {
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

  it('横向位移超过阈值进入转文字态，上滑仍优先取消', async () => {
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
    lu.chuLiLuYinYiDong({ clientX: 100, clientY: 300 } as PointerEvent)
    lu.chuLiLuYinYiDong({ clientX: 250, clientY: 300 } as PointerEvent)
    expect(lu.luYinHuaDongZhuanWenZi.value).toBe(true)
    expect(lu.luYinShangHuaQuXiao.value).toBe(false)
    vi.advanceTimersByTime(1500)
    lu.songKaiLuYin()
    await vi.runAllTimersAsync()
    expect(faSongZhuanWenZi).toHaveBeenCalledTimes(1)
    expect(faSongYuYin).not.toHaveBeenCalled()
    huanYuan(yuanDescriptor)
  })

  it('上滑超过阈值仍走取消，不受横向位移干扰', async () => {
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
    lu.chuLiLuYinYiDong({ clientX: 100, clientY: 300 } as PointerEvent)
    lu.chuLiLuYinYiDong({ clientX: 250, clientY: 190 } as PointerEvent)
    expect(lu.luYinShangHuaQuXiao.value).toBe(true)
    expect(lu.luYinHuaDongZhuanWenZi.value).toBe(false)
    lu.songKaiLuYin()
    await vi.runAllTimersAsync()
    expect(faSongYuYin).not.toHaveBeenCalled()
    expect(faSongZhuanWenZi).not.toHaveBeenCalled()
    huanYuan(yuanDescriptor)
  })

  it('横向位移不足阈值松手按语音发送', async () => {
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
    lu.chuLiLuYinYiDong({ clientX: 100, clientY: 300 } as PointerEvent)
    lu.chuLiLuYinYiDong({ clientX: 150, clientY: 300 } as PointerEvent)
    expect(lu.luYinHuaDongZhuanWenZi.value).toBe(false)
    vi.advanceTimersByTime(1500)
    lu.songKaiLuYin()
    await vi.runAllTimersAsync()
    expect(faSongYuYin).toHaveBeenCalledTimes(1)
    expect(faSongZhuanWenZi).not.toHaveBeenCalled()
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

describe('FP04 AI禁发语音前端兜底与父页接线', () => {
  it('聊天页对角色语音消息降级为文本，不再渲染可播放语音气泡', () => {
    expect(聊天页源).toContain("function shiJinYongYuYin(xiaoXi: 消息): boolean")
    expect(聊天页源).toContain("xiaoXi.lei_xing === 'yuYin' && shiJinYongYuYin(xiaoXi)")
    expect(聊天页源).toContain("huoQuFanYi('liaoTian', 'aiYuYinFallback')")
    expect(huoQuFanYi('liaoTian', 'aiYuYinFallback')).toBeTruthy()
  })

  it('聊天页实现上传转写后按文本发送，不落语音气泡', () => {
    expect(聊天页源).toContain('shangChuanMeiTi(huiHuaId, blob')
    expect(聊天页源).toContain('zhuanXieYuYin(shangChuan.mediaId)')
    expect(聊天页源).toContain('聊天仓库.faSongXiaoXi(wenBen.trim().slice(0, 500))')
    expect(聊天页源).toContain('@zhuan-wen-zi="zhuanWenZiLuYin"')
  })

  it('好友聊天页同样接线转文字', () => {
    expect(好友页源).toContain('@zhuan-wen-zi="zhuanWenZiLuYin"')
    expect(好友页源).toContain('faSongZhuanWenZi: faSongLuYinZhuanWenZi')
    expect(好友页源).toContain('zhuanXieYuYin(shangChuan.mediaId)')
    expect(好友页源).toContain('faSongYiDuanWenBen(wenBen.trim().slice(0, 500)')
  })

  it('录音源保留上滑取消阈值并新增横向滑动阈值', () => {
    expect(录音源).toContain('const LuYinShangHuaQuXiaoJuLi = 80')
    expect(录音源).toContain('const LuYinHuaDongZhuanWenZiJuLi = 100')
    expect(录音源).toContain('event.clientX - luYinQiDianX > LuYinHuaDongZhuanWenZiJuLi')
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
