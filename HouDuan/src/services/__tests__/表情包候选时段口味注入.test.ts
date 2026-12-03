import { beforeEach, describe, expect, it, vi } from 'vitest'

const 语义候选Mock = vi.hoisted(() => vi.fn())

vi.mock('../语义表情检索', () => ({
  语义候选: (...canShu: unknown[]) => 语义候选Mock(...canShu),
}))

import { 生成表情候选文本 } from '../表情包选取'
import { 推导表情口味 } from '../表情口味'
import type { BiaoQingZaiTiJueCe } from '../表情包载体'
import type { 表情包条目 } from '../表情包库'

function 决策(gengDuo: Partial<BiaoQingZaiTiJueCe> = {}): BiaoQingZaiTiJueCe {
  return {
    geiHouXuan: true,
    yuanYin: '放行',
    yunXuFengGe: ['黄脸', '祝福', '日常', '梗图'],
    guanXiJieDuanXuHao: 6,
    nianLingDang: '青年',
    qiWangJianGeLunShu: 20,
    shangCiFaTuLunShu: null,
    quXiang: '正常',
    renSheQiZhi: ['通用'],
    yong_hu_xin_xiao_xi: '今天公司楼下那只猫又来蹭我',
    faTuQuanZhong: 1,
    gangFaGuoTu: false,
    ...gengDuo,
  }
}

function 条目标(): 表情包条目 {
  return {
    duanMing: '熊猫头无语',
    miaoShu: '熊猫头旁边写着无语',
    qingXuBiaoQian: '无语',
    shiYongChangJing: '接住无话可说的场面',
    qiYong: true,
    fengGe: '梗图',
    guanXiJieDuanXiaXian: 2,
    renSheQiZhi: ['沙雕搞怪'],
    quanCengMenKan: '大众',
    sha256: 'a'.repeat(64),
    mime: 'image/png',
    ziJieShu: 4096,
    wenJianMing: 'xiong-mao-tou.png',
    wenJianLuJing: '/tmp/xiong-mao-tou.png',
  }
}

beforeEach(() => {
  语义候选Mock.mockReset()
  语义候选Mock.mockResolvedValue([条目标()])
})

describe('选图链路读取时段与口味', () => {
  it('生成候选时把当前时段和人设口味一起传给检索，并写进提示', async () => {
    const kouWei = 推导表情口味({ mbti_lei_xing: 'ENFP' })
    const wenBen = await 生成表情候选文本('无语', 决策({ kouWei, renSheQiZhi: kouWei.qiZhi }))
    expect(语义候选Mock).toHaveBeenCalledWith(
      expect.objectContaining({
        shiDuanChangShi: expect.objectContaining({
          shiDuan: expect.any(String),
          tiShiWenAn: expect.stringContaining('挑图先看时间'),
        }),
        kouWei: expect.objectContaining({ zhuQiZhi: '沙雕搞怪' }),
        renSheQiZhi: kouWei.qiZhi,
      }),
    )
    expect(wenBen).toContain('挑图先看时间')
    expect(wenBen).toContain('你更吃沙雕搞怪这一路')
    expect(wenBen).toContain('[表情包:熊猫头无语]')
  })

  it('门控拒绝时不触发检索，也不产生时段提示', async () => {
    const wenBen = await 生成表情候选文本('无语', 决策({ geiHouXuan: false }))
    expect(wenBen).toBe('')
    expect(语义候选Mock).not.toHaveBeenCalled()
  })
})
