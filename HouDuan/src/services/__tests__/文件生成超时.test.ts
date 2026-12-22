import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { 调用结果 } from '../../utils/通用模型调用'
import { sheZhiMockTiaoYong } from '../../utils/通用模型调用'

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = '22222222-2222-4222-8222-222222222222'

const 数据库Query = vi.hoisted(() => vi.fn())
const 取角色所有者 = vi.hoisted(() => vi.fn())
const 取消息列表 = vi.hoisted(() => vi.fn())
const 保存角色媒体消息 = vi.hoisted(() => vi.fn())
const 保存媒体 = vi.hoisted(() => vi.fn())
const 安全审核 = vi.hoisted(() => vi.fn())

vi.mock('../../数据库', () => ({
  数据库: { query: (...canShu: unknown[]) => 数据库Query(...canShu) },
}))

vi.mock('../消息', () => ({
  取角色所有者: (...canShu: unknown[]) => 取角色所有者(...canShu),
  取消息列表: (...canShu: unknown[]) => 取消息列表(...canShu),
  保存角色媒体消息: (...canShu: unknown[]) => 保存角色媒体消息(...canShu),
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
    liuShiBaoCunMeiTi: (...canShu: unknown[]) => 保存媒体(...canShu),
  }
})

vi.mock('../安全审核', () => ({
  shenHeNeiRongAnQuan: (...canShu: unknown[]) => 安全审核(...canShu),
}))

vi.mock('../../socket/io', () => ({
  huoQuIo: () => null,
}))

vi.stubEnv('WEN_JIAN_SHENG_CHENG_MO_XING_CHAO_SHI_HAO_MIAO', '120')
vi.stubEnv('WEN_JIAN_SHENG_CHENG_CHAO_SHI_HAO_MIAO', '180')

describe('生成文件超时', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    数据库Query.mockResolvedValue({ rows: [{ 微信昵称: '小暖', 名字: '小暖' }] })
    取角色所有者.mockResolvedValue({ yong_hu_id: 用户ID })
    取消息列表.mockResolvedValue({ lie_biao: [] })
    安全审核.mockResolvedValue({ wei_gui: false })
  })

  it('模型一直不返回时按超时终止并返回 504', async () => {
    sheZhiMockTiaoYong(() => new Promise<调用结果>(() => undefined))
    const { 生成文件消息, 重置文件生成并发, 当前文件生成并发 } = await import('../文件生成')
    重置文件生成并发()
    const kaiShi = Date.now()
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '写一份超时用例',
    })
    const haoShi = Date.now() - kaiShi
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(504)
    expect(haoShi).toBeLessThan(3000)
    expect(保存媒体).not.toHaveBeenCalled()
    expect(当前文件生成并发()).toMatchObject({ quanJu: 0, yongHuShu: 0 })
    sheZhiMockTiaoYong(null)
  })
})
