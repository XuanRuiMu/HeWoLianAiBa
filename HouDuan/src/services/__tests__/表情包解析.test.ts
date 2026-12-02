import { beforeEach, describe, expect, it, vi } from 'vitest'

const 按短名查Mock = vi.hoisted(() => vi.fn())

const 取全部启用Mock = vi.hoisted(() => vi.fn())

vi.mock('../表情包库', () => ({
  按短名查: (...canShu: unknown[]) => 按短名查Mock(...canShu),
  取全部启用: (...canShu: unknown[]) => 取全部启用Mock(...canShu),
}))

import { 归一短名, 推断情绪, 未命中兜底表情, 解析短名 } from '../表情包解析'
import { 微信表情按情绪 } from '../表情码表'
import type { 表情包条目 } from '../表情包库'

function 造条目(duanMing: string, gengDuo: Partial<表情包条目> = {}): 表情包条目 {
  return {
    duanMing,
    miaoShu: `${duanMing} 的描述`,
    qingXuBiaoQian: '好笑',
    shiYongChangJing: '接梗',
    qiYong: true,
    sha256: 'a'.repeat(64),
    mime: 'image/png',
    ziJieShu: 1024,
    wenJianMing: `${duanMing}.png`,
    wenJianLuJing: `/tmp/${duanMing}.png`,
    ...gengDuo,
  }
}

beforeEach(() => {
  按短名查Mock.mockReset()
  按短名查Mock.mockResolvedValue(null)
  取全部启用Mock.mockReset()
  取全部启用Mock.mockResolvedValue([])
})

describe('归一短名', () => {
  it('去包裹括号、去尾标点、全角冒号转半角', () => {
    expect(归一短名(' [就这？] ')).toBe('就这')
    expect(归一短名('【猫猫歪头杀】')).toBe('猫猫歪头杀')
    expect(归一短名('表情包：狗头')).toBe('表情包:狗头')
  })

  it('空输入返回空串，非字符串不抛错', () => {
    expect(归一短名('')).toBe('')
    expect(归一短名('   ')).toBe('')
    expect(归一短名(null as unknown as string)).toBe('')
  })
})

describe('解析阶梯', () => {
  it('一级：原串精确命中图库', async () => {
    按短名查Mock.mockImplementation(async (ming: string) => (ming === '熊猫你这人挺搞笑' ? 造条目(ming) : null))
    const jieGuo = await 解析短名(' 熊猫你这人挺搞笑 ')
    expect(jieGuo.laiYuan).toBe('图库')
    expect(jieGuo.jieXiFangShi).toBe('精确')
    expect(jieGuo.duanMing).toBe('熊猫你这人挺搞笑')
  })

  it('二级：归一后命中图库（就这？→就这）', async () => {
    按短名查Mock.mockImplementation(async (ming: string) => (ming === '就这' ? 造条目('就这') : null))
    const jieGuo = await 解析短名('就这？')
    expect(jieGuo.laiYuan).toBe('图库')
    expect(jieGuo.jieXiFangShi).toBe('归一')
    expect(jieGuo.duanMing).toBe('就这')
  })

  it('三级：微信小表情名走表情协议，不猜图库', async () => {
    按短名查Mock.mockResolvedValue(null)
    取全部启用Mock.mockResolvedValue([造条目('真人捂嘴偷笑'), 造条目('吗喽捂脸难过')])
    for (const [shuRu, yuQi] of [
      ['wx_偷笑', '偷笑'],
      ['wx_捂脸', '捂脸'],
      ['wx_转圈', '转圈'],
      ['wx_握手', '握手'],
      ['抓狂', '抓狂'],
    ] as const) {
      const jieGuo = await 解析短名(shuRu)
      expect(jieGuo.laiYuan).toBe('微信表情')
      expect(jieGuo.mingCheng).toBe(yuQi)
      expect(jieGuo.jieXiFangShi).toBe('微信名')
    }
  })

  it('五级：唯一子串命中；多义一律不猜', async () => {
    按短名查Mock.mockResolvedValue(null)
    取全部启用Mock.mockResolvedValue([造条目('熊猫头哎无奈'), 造条目('猫猫握手'), 造条目('猫猫握手感谢')])
    const weiYi = await 解析短名('无奈')
    expect(weiYi.laiYuan).toBe('图库')
    expect(weiYi.duanMing).toBe('熊猫头哎无奈')
    expect(weiYi.jieXiFangShi).toBe('唯一子串')

    const duoYi = await 解析短名('猫猫')
    expect(duoYi.laiYuan).toBe('未命中')
    expect(duoYi.shuoMing).toContain('多义')
  })

  it('六级：图库与微信名单都没有就明确未命中', async () => {
    按短名查Mock.mockResolvedValue(null)
    取全部启用Mock.mockResolvedValue([造条目('熊猫头哎无奈')])
    const jieGuo = await 解析短名('镇库之宝')
    expect(jieGuo.laiYuan).toBe('未命中')
    expect(jieGuo.shuoMing).toBe('图库与微信表情都没有')
  })

  it('空短名直接未命中，不查库', async () => {
    const jieGuo = await 解析短名('   ')
    expect(jieGuo.laiYuan).toBe('未命中')
    expect(按短名查Mock).not.toHaveBeenCalled()
  })
})

describe('情绪兜底', () => {
  it('从自造短名里认出情绪', () => {
    expect(推断情绪('笑到打鸣')).toBe('好笑')
    expect(推断情绪('猫猫歪头杀')).toBe('卖萌')
    expect(推断情绪('镇库之宝')).toBe('')
  })

  it('兜底表情来自微信表情名单，不硬编码字符', () => {
    expect(未命中兜底表情('笑到打鸣')).toBe(微信表情按情绪('好笑'))
    expect(未命中兜底表情('笑到打鸣')).not.toBe('')
    expect(未命中兜底表情('镇库之宝')).toBe('')
  })
})
