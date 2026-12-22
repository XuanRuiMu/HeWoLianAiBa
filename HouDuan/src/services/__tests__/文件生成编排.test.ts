import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { 调用参数, 调用结果 } from '../../utils/通用模型调用'
import { sheZhiMockTiaoYong } from '../../utils/通用模型调用'

const 用户ID = '11111111-1111-4111-8111-111111111111'
const 角色ID = '22222222-2222-4222-8222-222222222222'

const 数据库Query = vi.hoisted(() => vi.fn())
const 取角色所有者 = vi.hoisted(() => vi.fn())
const 取消息列表 = vi.hoisted(() => vi.fn())
const 保存角色媒体消息 = vi.hoisted(() => vi.fn())
const 保存角色XiaoXi = vi.hoisted(() => vi.fn())
const 保存媒体 = vi.hoisted(() => vi.fn())
const 安全审核 = vi.hoisted(() => vi.fn())
const 渲染PDF文档 = vi.hoisted(() => vi.fn())

vi.mock('../数据库', () => ({
  数据库: { query: (...canShu: unknown[]) => 数据库Query(...canShu) },
}))

vi.mock('../消息', () => ({
  取角色所有者: (...canShu: unknown[]) => 取角色所有者(...canShu),
  取消息列表: (...canShu: unknown[]) => 取消息列表(...canShu),
  保存角色媒体消息: (...canShu: unknown[]) => 保存角色媒体消息(...canShu),
}))

vi.mock('../AI输入准备', () => ({
  保存角色XiaoXi: (...canShu: unknown[]) => 保存角色XiaoXi(...canShu),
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

vi.mock('../socket/io', () => ({
  huoQuIo: () => null,
}))

vi.mock('../文件生成/渲染PDF', () => ({
  渲染PDF文档: (...canShu: unknown[]) => 渲染PDF文档(...canShu),
}))

import { 生成文件消息, 重置文件生成并发, 当前文件生成并发 } from '../文件生成'

const 合法内容 = JSON.stringify({
  biaoTi: '给玩家的清单',
  zhaiYao: '按你说的整理好了',
  kuai: [
    { leiXing: 'duanLuo', wenBen: '这是正文第一段。' },
    { leiXing: 'biaoGe', biaoTou: ['项目', '备注'], hang: [['早起', '七点']] },
  ],
})

function 构造结果(neiRong: string): 调用结果 {
  return { neiRong, yuanShuJu: {}, xinXi: { role: 'assistant', neiRong } }
}

describe('生成文件消息编排', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    重置文件生成并发()
    sheZhiMockTiaoYong(async () => 构造结果(合法内容))
    数据库Query.mockResolvedValue({ rows: [{ 微信昵称: '小暖', 名字: '小暖' }] })
    取角色所有者.mockResolvedValue({ yong_hu_id: 用户ID })
    取消息列表.mockResolvedValue({
      lie_biao: [
        { fa_song_zhe_lei_xing: 'yonghu', nei_rong: '帮我把约会计划整理成表格', yi_che_hui: false },
      ],
    })
    保存媒体.mockImplementation(async (_liu: unknown, ming: string, mime: string, leiBie: string) => ({
      mediaId: '33333333-3333-4333-8333-333333333333',
      sha256: 'a'.repeat(64),
      mime,
      daXiao: 2048,
      leiBie,
      yuanShiWenJianMing: ming,
      kuan: null,
      gao: null,
    }))
    保存角色媒体消息.mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
      hui_hua_id: 角色ID,
      fa_song_zhe_lei_xing: 'jiaose',
      nei_rong: '给玩家的清单.docx',
      lei_xing: 'wenJian',
      mei_ti_id: '33333333-3333-4333-8333-333333333333',
    })
    保存角色XiaoXi.mockImplementation(async (canShu: { nei_rong: string }) => ({
      id: '55555555-5555-4555-8555-555555555555',
      hui_hua_id: 角色ID,
      fa_song_zhe_lei_xing: 'jiaose',
      nei_rong: canShu.nei_rong,
      lei_xing: 'wenben',
    }))
    安全审核.mockResolvedValue({ wei_gui: false })
  })

  it('本人角色且内容合法时落库为文件消息', async () => {
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'xlsx',
      xu_qiu: '做一个表格',
    })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(保存媒体).toHaveBeenCalledTimes(1)
    const 落库参数 = 保存媒体.mock.calls[0]
    expect(落库参数[1]).toBe('给玩家的清单.xlsx')
    expect(落库参数[2]).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    expect(落库参数[3]).toBe('wenjian')
    expect(保存角色媒体消息).toHaveBeenCalledTimes(1)
    expect(保存角色媒体消息.mock.calls[0][0]).toMatchObject({ lei_xing: 'wenJian', jiao_se_id: 角色ID })
    expect(当前文件生成并发()).toMatchObject({ quanJu: 0, yongHuShu: 0 })
  })

  it('角色不属于当前用户时返回 403 且不渲染', async () => {
    取角色所有者.mockResolvedValue({ yong_hu_id: '99999999-9999-4999-8999-999999999999' })
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '随便写',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(403)
    expect(保存媒体).not.toHaveBeenCalled()
  })

  it('角色不存在时返回 404', async () => {
    取角色所有者.mockResolvedValue(null)
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '随便写',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(404)
  })

  it('不支持的格式与空需求都返回 400', async () => {
    const geShiCuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'exe',
      xu_qiu: '写点东西',
    })
    expect(geShiCuo.zhuang_tai_ma).toBe(400)
    const kongXuQiu = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '   ',
    })
    expect(kongXuQiu.zhuang_tai_ma).toBe(400)
  })

  it('同一用户并发请求时第二次返回 409', async () => {
    let jieKai: (jieGuo: 调用结果) => void = () => undefined
    sheZhiMockTiaoYong(
      () => new Promise<调用结果>((jieJue) => {
        jieKai = jieJue
      }),
    )
    const diYiCi = 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '要不要一起做计划',
    })
    await new Promise((jieJue) => setTimeout(jieJue, 10))
    const diErCi = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '第二份',
    })
    expect(diErCi.zhuang_tai_ma).toBe(409)
    jieKai(构造结果(合法内容))
    await diYiCi
    expect(当前文件生成并发()).toMatchObject({ quanJu: 0 })
  })

  it('渲染结果超过大小上限时返回 413', async () => {
    渲染PDF文档.mockResolvedValue(Buffer.alloc(11 * 1024 * 1024))
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'pdf',
      xu_qiu: '写一份很长的东西',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(413)
    expect(保存媒体).not.toHaveBeenCalled()
  })

  it('安全审核不通过时不落库', async () => {
    安全审核.mockResolvedValue({ wei_gui: true, lei_xing: '涉政' })
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '写点违规内容',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.cuo_wu_ma).toBe('NEI_RONG_WEI_GUI')
    expect(保存媒体).not.toHaveBeenCalled()
  })

  it('模型两次都不合法时返回失败且不落库', async () => {
    sheZhiMockTiaoYong(async () => 构造结果('抱歉我不能'))
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '随便写',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(502)
    expect(保存媒体).not.toHaveBeenCalled()
  })

  it('渲染抛错时返回 500 并可继续下一次请求', async () => {
    渲染PDF文档.mockRejectedValue(new Error('缺少中文字体'))
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'pdf',
      xu_qiu: '写一份总结',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.zhuang_tai_ma).toBe(500)
    expect(当前文件生成并发()).toMatchObject({ quanJu: 0, yongHuShu: 0 })
  })

  it('线下约会计划需求被拒绝：不产出文件，改为角色口吻文本消息落库', async () => {
    const 调用列表: 调用参数[] = []
    sheZhiMockTiaoYong(async (chuanRu: 调用参数) => {
      调用列表.push(chuanRu)
      return 构造结果(JSON.stringify({ juJue: true, huiFu: '这个我排不了，我又去不了' }))
    })
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '帮我排个周末约会计划',
    })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.ju_jue).toBe(true)
    expect(jieGuo.xiao_xi).toMatchObject({
      fa_song_zhe_lei_xing: 'jiaose',
      lei_xing: 'wenben',
      nei_rong: '这个我排不了，我又去不了',
    })
    expect(保存媒体).not.toHaveBeenCalled()
    expect(保存角色媒体消息).not.toHaveBeenCalled()
    expect(保存角色XiaoXi).toHaveBeenCalledTimes(1)
    expect(保存角色XiaoXi).toHaveBeenCalledWith({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      nei_rong: '这个我排不了，我又去不了',
    })
    expect(当前文件生成并发()).toMatchObject({ quanJu: 0, yongHuShu: 0 })
    const xiTong = String(调用列表[0].xiaoXi[0].neiRong)
    expect(xiTong).toContain('【线下铁律（每轮生效）】')
    expect(xiTong).toContain('{"juJue": true, "huiFu":')
  })

  it('拒绝与失败可区分：失败时 cheng_gong=false 且不落文本消息', async () => {
    sheZhiMockTiaoYong(async () => 构造结果('抱歉我不能'))
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '帮我排个周末约会计划',
    })
    expect(jieGuo.cheng_gong).toBe(false)
    expect(jieGuo.ju_jue).toBeUndefined()
    expect(jieGuo.xiao_xi).toBeUndefined()
    expect(保存角色XiaoXi).not.toHaveBeenCalled()
    expect(保存媒体).not.toHaveBeenCalled()
  })

  it('玩家自用计划照常生成文件，不进入拒绝分支', async () => {
    sheZhiMockTiaoYong(async () =>
      构造结果(
        JSON.stringify({
          biaoTi: '周末学习计划',
          zhaiYao: '按你的时间排好了',
          kuai: [
            { leiXing: 'xiaoJie', wenBen: '周六上午' },
            { leiXing: 'duanLuo', wenBen: '先复习两小时，再整理错题。' },
          ],
        }),
      ),
    )
    const jieGuo = await 生成文件消息({
      yong_hu_id: 用户ID,
      jiao_se_id: 角色ID,
      ge_shi: 'docx',
      xu_qiu: '帮我排个周末学习计划',
    })
    expect(jieGuo.cheng_gong).toBe(true)
    expect(jieGuo.ju_jue).toBeUndefined()
    expect(jieGuo.xiao_xi?.lei_xing).toBe('wenJian')
    expect(保存媒体).toHaveBeenCalledTimes(1)
    expect(保存角色媒体消息).toHaveBeenCalledTimes(1)
    expect(保存角色XiaoXi).not.toHaveBeenCalled()
  })
})

describe('生成文件消息的提示词分派', () => {
  it('不同格式的提示词各自带上对应要求', async () => {
    const canShu: Array<调用参数> = []
    sheZhiMockTiaoYong(async (chuanRu: 调用参数) => {
      canShu.push(chuanRu)
      return 构造结果(合法内容)
    })
    await 生成文件消息({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ge_shi: 'docx', xu_qiu: '写文档' })
    await 生成文件消息({ yong_hu_id: 用户ID, jiao_se_id: 角色ID, ge_shi: 'pdf', xu_qiu: '写文档' })
    expect(canShu).toHaveLength(2)
    const docx提示词 = String(canShu[0].xiaoXi[0].neiRong)
    const pdf提示词 = String(canShu[1].xiaoXi[0].neiRong)
    expect(docx提示词).toContain('Word 文档')
    expect(pdf提示词).toContain('PDF')
    expect(docx提示词).not.toBe(pdf提示词)
  })
})
