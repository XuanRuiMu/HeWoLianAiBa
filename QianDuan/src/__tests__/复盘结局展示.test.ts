import { afterEach, describe, expect, it, vi } from 'vitest'

const { 拉取复盘, 生成复盘 } = vi.hoisted(() => ({ 拉取复盘: vi.fn(), 生成复盘: vi.fn() }))

vi.mock('@/api/聊天', async () => ({
  ...await vi.importActual<typeof import('@/api/聊天')>('@/api/聊天'),
  huoQuFuPan: 拉取复盘,
  shengChengFuPan: 生成复盘,
}))

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { 复盘状态, type 复盘响应 } from '@/api/聊天'
import { use复盘 } from '@/composables/use复盘'
import { huoQuFanYi } from '@/config/翻译表'
import type { 消息 } from '@/types/类型定义'

function xiangYing(fuGai: Partial<复盘响应> = {}): 复盘响应 {
  return { fu_pan_nei_rong: null, fu_pan_shi_jian_xian: [], fu_pan_pi_zhu: [], jun_shi_zhi_dao_ji_lu: [], guan_jian_shi_jian: [], jia_zai_zhong: false, fu_pan_zhuang_tai: 复盘状态.已完成, ...fuGai }
}

function chuangJian(lieBiao: 消息[] = []) {
  return use复盘({ luYou: { push: vi.fn() }, huoQuXiaoXiLieBiao: () => lieBiao, qingKongZhuangTai: vi.fn() })
}

async function jiaZai(fuPan: ReturnType<typeof chuangJian>, huiFu: Partial<复盘响应>) {
  拉取复盘.mockResolvedValueOnce(xiangYing(huiFu))
  await fuPan.jiaZaiFuPanShuJu('d-1')
}

const 小结 = [
  '本局结局：对方被你搞懵了（胜利）',
  '结局原因：两条消息都太跳，对方没看懂',
  '对象类型：正常',
  '用户表现：发得太随意',
  '改进建议：先说清楚在聊什么',
].join('\n')

afterEach(() => {
  拉取复盘.mockReset()
  生成复盘.mockReset()
})

describe('复盘总结要讲明白本局怎么结束的', () => {
  it('结局与原因被识别成独立分块，并排在最前面', async () => {
    const fuPan = chuangJian()
    await jiaZai(fuPan, { fu_pan_nei_rong: 小结 })

    const fenKuai = fuPan.fuPanZongJieFenKuai.value
    expect(fenKuai?.map((x) => x.biaoTi)).toEqual([
      huoQuFanYi('zhanJi', 'jieJuLeiXing'),
      huoQuFanYi('zhanJi', 'jieJuYuanYin'),
      huoQuFanYi('zhanJi', 'duiXiangLeiXing'),
      huoQuFanYi('zhanJi', 'yongHuBiaoXian'),
      huoQuFanYi('zhanJi', 'gaiJinJianYi'),
    ])
    expect(fenKuai?.[0].neiRong).toBe('对方被你搞懵了（胜利）')
    expect(fenKuai?.[1].neiRong).toBe('两条消息都太跳，对方没看懂')
  })

  it('结局两块单独抽出，其余分块照旧，渣型警示仍在对象类型块', async () => {
    const fuPan = chuangJian()
    await jiaZai(fuPan, { fu_pan_nei_rong: 小结.replace('对象类型：正常', '对象类型：渣型') })

    expect(fuPan.fuPanJieJuFenKuai.value.map((x) => x.biaoTi)).toEqual([
      huoQuFanYi('zhanJi', 'jieJuLeiXing'),
      huoQuFanYi('zhanJi', 'jieJuYuanYin'),
    ])
    const qiTa = fuPan.fuPanQiTaFenKuai.value
    expect(qiTa.map((x) => x.biaoTi)).toEqual([
      huoQuFanYi('zhanJi', 'duiXiangLeiXing'),
      huoQuFanYi('zhanJi', 'yongHuBiaoXian'),
      huoQuFanYi('zhanJi', 'gaiJinJianYi'),
    ])
    expect(qiTa[0].jingGao).toBe(true)
    expect(fuPan.fuPanJieJuFenKuai.value.every((x) => x.jingGao === false)).toBe(true)
  })

  it('只有结局字段时也照常分块显示，不回落成整段文本', async () => {
    const fuPan = chuangJian()
    await jiaZai(fuPan, { fu_pan_nei_rong: '本局结局：TA把你删了（失败）\n结局原因：你连着发了十条' })

    expect(fuPan.fuPanJieJuFenKuai.value).toHaveLength(2)
    expect(fuPan.fuPanJieJuFenKuai.value[0].neiRong).toBe('TA把你删了（失败）')
    expect(fuPan.fuPanQiTaFenKuai.value).toEqual([])
    expect(fuPan.fuPanZongJieFenKuai.value).toHaveLength(2)
  })

  it('旧文稿没有结局字段时仍按原分块工作，不报错也不凭空造结局', async () => {
    const fuPan = chuangJian()
    await jiaZai(fuPan, { fu_pan_nei_rong: '对象类型：正常\n用户表现：稳\n改进建议：继续' })

    expect(fuPan.fuPanJieJuFenKuai.value).toEqual([])
    expect(fuPan.fuPanQiTaFenKuai.value.map((x) => x.biaoTi)).toEqual([
      huoQuFanYi('zhanJi', 'duiXiangLeiXing'),
      huoQuFanYi('zhanJi', 'yongHuBiaoXian'),
      huoQuFanYi('zhanJi', 'gaiJinJianYi'),
    ])
  })
})

describe('聊天页把结局放在显眼位置', () => {
  it('总结区先渲染结局块，再渲染其余分块', async () => {
    const yuan = readFileSync(resolve(__dirname, '../views/聊天页面.vue'), 'utf8')
    const jieJuWeiZhi = yuan.indexOf('data-testid="fu-pan-jie-ju"')
    const qiTaWeiZhi = yuan.indexOf('v-for="(fenKuai, suoYin) in fuPanQiTaFenKuai"')
    expect(jieJuWeiZhi).toBeGreaterThan(0)
    expect(qiTaWeiZhi).toBeGreaterThan(jieJuWeiZhi)
    expect(yuan).toContain('fuPanJieJuFenKuai')
  })

  it('结局块有独立样式，不是纯文本堆在一起', async () => {
    const yuan = readFileSync(resolve(__dirname, '../views/聊天页面.vue'), 'utf8')
    expect(yuan).toContain('.fupan-jieju-kuai')
    expect(yuan).toContain('.fupan-jieju-biaoqian')
    expect(yuan).toContain('.fupan-jieju-neirong')
  })
})
