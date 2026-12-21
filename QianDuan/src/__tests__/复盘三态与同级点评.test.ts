import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { 拉取复盘, 触发生成 } = vi.hoisted(() => ({ 拉取复盘: vi.fn(), 触发生成: vi.fn() }))

vi.mock('@/api/聊天', async (yuanShi) => {
  const yuan = await yuanShi<typeof import('@/api/聊天')>()
  return { ...yuan, huoQuFuPan: 拉取复盘, shengChengFuPan: 触发生成 }
})

import { 复盘状态 } from '@/api/聊天'
import { huoQuFanYi } from '@/config/翻译表'
import {
  归一复盘入口状态,
  打开复盘入口,
  轮询复盘入口,
  FuPanRuKouQiBuHaoMiao,
} from '@/composables/use复盘'

function 响应(fuGai: Record<string, unknown> = {}) {
  return {
    fu_pan_nei_rong: null,
    fu_pan_pi_zhu: null,
    fu_pan_ju_pi_zhu: [],
    fu_pan_duan: [],
    jun_shi_zhi_dao_ji_lu: [],
    guan_jian_shi_jian: [],
    fu_pan_zhuang_tai: 复盘状态.已完成,
    ...fuGai,
  } as never
}

function 回调() {
  return { jinRu: vi.fn(), tiShi: vi.fn(), dengDaiBianHua: vi.fn() }
}

beforeEach(() => {
  拉取复盘.mockReset()
  触发生成.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('复盘入口三态', () => {
  it('已完成直接进', () => {
    expect(归一复盘入口状态(响应())).toEqual({ zhuang_tai: 'keJinRu', shi_bai_yuan_yin: null })
  })

  it('生成中留在战绩页', () => {
    expect(归一复盘入口状态(响应({ fu_pan_zhuang_tai: 复盘状态.生成中 })).zhuang_tai).toBe('shengChengZhong')
  })

  it('未生成也按生成中等待', () => {
    expect(归一复盘入口状态(响应({ fu_pan_zhuang_tai: 复盘状态.未生成 })).zhuang_tai).toBe('shengChengZhong')
  })

  it('生成失败带可读原因', () => {
    const jian = 归一复盘入口状态(
      响应({ fu_pan_zhuang_tai: 复盘状态.生成失败, fu_pan_shi_bai_yuan_yin: '复盘生成失败，请重试' }),
    )
    expect(jian.zhuang_tai).toBe('shengChengShiBai')
    expect(jian.shi_bai_yuan_yin).toBe('复盘生成失败，请重试')
  })

  it('无聊天记录单独终态', () => {
    expect(归一复盘入口状态(响应({ fu_pan_zhuang_tai: 复盘状态.无聊天记录 })).zhuang_tai).toBe('wuLiaoTianJiLu')
  })
})

describe('入口轮询参数与清理', () => {
  it('3 秒起步、间隔递增，完成后自动进入', async () => {
    vi.useFakeTimers()
    拉取复盘
      .mockResolvedValueOnce(响应({ fu_pan_zhuang_tai: 复盘状态.生成中 }))
      .mockResolvedValueOnce(响应())
    const huiDiao = 回调()
    const jieShu = 轮询复盘入口('d-1', huiDiao)
    expect(huiDiao.jinRu).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(FuPanRuKouQiBuHaoMiao)
    expect(拉取复盘).toHaveBeenCalledTimes(1)
    expect(huiDiao.jinRu).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(4500)
    expect(拉取复盘).toHaveBeenCalledTimes(2)
    expect(huiDiao.jinRu).toHaveBeenCalledTimes(1)
    expect(huiDiao.dengDaiBianHua).toHaveBeenLastCalledWith(false)
    jieShu()
  })

  it('请求失败按未完成继续轮询', async () => {
    vi.useFakeTimers()
    拉取复盘.mockRejectedValueOnce(new Error('网络抖动')).mockResolvedValueOnce(响应())
    const huiDiao = 回调()
    const jieShu = 轮询复盘入口('d-1', huiDiao)
    await vi.advanceTimersByTimeAsync(FuPanRuKouQiBuHaoMiao)
    expect(huiDiao.jinRu).not.toHaveBeenCalled()
    expect(huiDiao.tiShi).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(4500)
    expect(huiDiao.jinRu).toHaveBeenCalledTimes(1)
    jieShu()
  })

  it('上限 15 秒后提示并停表，不再一直转', async () => {
    vi.useFakeTimers()
    拉取复盘.mockResolvedValue(响应({ fu_pan_zhuang_tai: 复盘状态.生成中 }))
    const huiDiao = 回调()
    const jieShu = 轮询复盘入口('d-1', huiDiao)
    for (let ci = 0; ci < 8; ci += 1) await vi.advanceTimersByTimeAsync(3000)
    expect(拉取复盘).toHaveBeenCalledTimes(3)
    expect(huiDiao.tiShi).toHaveBeenCalledWith(huoQuFanYi('zhanJi', 'fuPanShengChengChaoShi'))
    expect(huiDiao.dengDaiBianHua).toHaveBeenLastCalledWith(false)
    expect(huiDiao.jinRu).not.toHaveBeenCalled()
    jieShu()
  })

  it('停止函数立刻清掉定时器，离开页面不再请求', async () => {
    vi.useFakeTimers()
    拉取复盘.mockResolvedValue(响应({ fu_pan_zhuang_tai: 复盘状态.生成中 }))
    const huiDiao = 回调()
    const jieShu = 轮询复盘入口('d-1', huiDiao)
    await vi.advanceTimersByTimeAsync(FuPanRuKouQiBuHaoMiao)
    expect(拉取复盘).toHaveBeenCalledTimes(1)
    jieShu()
    await vi.advanceTimersByTimeAsync(60000)
    expect(拉取复盘).toHaveBeenCalledTimes(1)
  })

  it('已完成时打开就进入，不发起轮询', async () => {
    vi.useFakeTimers()
    拉取复盘.mockResolvedValueOnce(响应())
    const huiDiao = 回调()
    const jieShu = await 打开复盘入口('d-1', huiDiao)
    expect(huiDiao.jinRu).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(60000)
    expect(拉取复盘).toHaveBeenCalledTimes(1)
    jieShu()
  })

  it('无聊天记录只提示一次，不进等待态也不起轮询', async () => {
    vi.useFakeTimers()
    拉取复盘.mockResolvedValue(响应({ fu_pan_zhuang_tai: 复盘状态.无聊天记录 }))
    const huiDiao = 回调()
    const jieShu = await 打开复盘入口('d-1', huiDiao)
    expect(huiDiao.tiShi).toHaveBeenCalledTimes(1)
    expect(huiDiao.tiShi).toHaveBeenCalledWith(huoQuFanYi('zhanJi', 'fuPanWuLiaoTianJiLu'))
    expect(huiDiao.dengDaiBianHua).not.toHaveBeenCalledWith(true)
    expect(huiDiao.jinRu).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(60000)
    expect(拉取复盘).toHaveBeenCalledTimes(1)
    jieShu()
  })

  it('生成失败先提示并触发重试，随后轮询到完成自动进入', async () => {
    vi.useFakeTimers()
    拉取复盘
      .mockResolvedValueOnce(响应({ fu_pan_zhuang_tai: 复盘状态.生成失败, fu_pan_shi_bai_yuan_yin: '复盘生成失败，请重试' }))
      .mockResolvedValueOnce(响应())
    触发生成.mockResolvedValue(响应({ fu_pan_zhuang_tai: 复盘状态.生成中 }))
    const huiDiao = 回调()
    const jieShu = await 打开复盘入口('d-1', huiDiao)
    expect(huiDiao.tiShi).toHaveBeenCalledWith('复盘生成失败，请重试')
    expect(huiDiao.dengDaiBianHua).toHaveBeenCalledWith(true)
    expect(触发生成).toHaveBeenCalledWith('d-1')
    await vi.advanceTimersByTimeAsync(FuPanRuKouQiBuHaoMiao)
    expect(huiDiao.jinRu).toHaveBeenCalledTimes(1)
    jieShu()
  })
})

describe('同级点评与文案落表', () => {
  const 源目录 = resolve(__dirname, '..')

  it('点评组件只有一种外观，不再区分句评段评', () => {
    const yuan = readFileSync(resolve(源目录, 'components/聊天/复盘点评.vue'), 'utf8')
    expect(yuan).not.toContain('leiXing')
    expect(yuan).not.toContain('pizhu-ju-ji')
    expect(yuan).not.toContain('pizhu-duan-ji')
    expect(yuan).toContain('data-testid="fu-pan-dian-ping"')
    expect(yuan).toContain("'fuPanPiZhuBiaoQian'")
  })

  it('聊天页不再传点评类型，两类点评同一个组件', () => {
    const yuan = readFileSync(resolve(源目录, 'views/聊天页面.vue'), 'utf8')
    expect(yuan).not.toContain('lei-xing="ju"')
    expect(yuan).not.toContain('lei-xing="duan"')
    expect(yuan).toContain('fuPanShengChengZhong')
    expect(yuan).toContain('fuPanShiBaiYuanYin')
  })

  it('句评/段评标签键已删，批注键保留', () => {
    const yuan = readFileSync(resolve(源目录, 'config/翻译表.ts'), 'utf8')
    expect(yuan).not.toContain('fuPanJuPiZhuBiaoQian')
    expect(yuan).not.toContain('fuPanDuanPiZhuBiaoQian')
    expect(yuan).toContain('fuPanPiZhuBiaoQian')
    expect(yuan).toContain('fuPanShengChengShiBai')
  })

  it('入口文案缺失即报错，且生成中文案走翻译表', () => {
    expect(huoQuFanYi('zhanJi', 'fuPanShengChengZhong')).toBe('复盘正在生成...')
    expect(huoQuFanYi('zhanJi', 'fuPanShengChengShiBai')).toBeTruthy()
  })

  it('复盘页不再自起第二次过渡，只按 U1 的页面就绪上报', () => {
    const yuan = readFileSync(resolve(源目录, 'views/聊天页面.vue'), 'utf8')
    expect(yuan).not.toContain('boFangYanShiGuoDu')
    expect(yuan).not.toContain('jieShuGuoDu')
    expect(yuan).not.toContain('标记页面就绪')
    expect(yuan).toContain('use页面就绪')
    expect(yuan).toContain('await 首屏就绪()')
  })

  it('复盘数据与消息列表渲染完之后才上报就绪', () => {
    const yuan = readFileSync(resolve(源目录, 'views/聊天页面.vue'), 'utf8')
    const qiDong = yuan.slice(yuan.indexOf('async function qiDongFuPanJiaZai'))
    const qiDongTi = qiDong.slice(0, qiDong.indexOf('\n}'))
    const 上报位置 = qiDongTi.lastIndexOf('首屏就绪')
    expect(qiDongTi.indexOf('yingYongFuPanShuJu')).toBeGreaterThan(-1)
    expect(qiDongTi.indexOf('yingYongFuPanShuJu')).toBeLessThan(上报位置)
    expect(qiDongTi.indexOf('jiaZaiXiaoXi')).toBeLessThan(上报位置)
  })

  it('过往战绩入口先查状态，并在卸载时清理轮询', () => {
    const yuan = readFileSync(resolve(源目录, 'views/过往战绩.vue'), 'utf8')
    expect(yuan).toContain('打开复盘入口')
    expect(yuan).toContain('fuPanDengDaiDangAnId')
    expect(yuan).toContain('tingZhiFuPanRuKouLunXunAnQuan')
    expect(yuan).toContain("'fuPanShengChengZhong'")
  })
})
