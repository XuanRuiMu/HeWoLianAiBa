import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    lrange: vi.fn(async () => []),
    lpush: vi.fn(async () => 1),
    ltrim: vi.fn(async () => 'OK'),
    expire: vi.fn(async () => 1),
  },
  biaoJiRedisYiTanCeShiBai: vi.fn(),
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
  tanCeRedisJiuXu: vi.fn(async () => false),
  redisRongDuanShiFouKaiLu: vi.fn(() => false),
  daiRongDuanZhiXing: vi.fn(async (_mingCheng: string, dongZuo: () => Promise<unknown>) => dongZuo()),
  gouJianRedisLianJiePeiZhi: vi.fn(() => ({ host: '127.0.0.1', port: 6379 })),
}))

import { gouJianDirectorPrompt, gouJianWriterPrompt } from '../Prompt构建器'
import type { AIJiaoSeXinXi, AIYinQingShuRu, DuiHuaLiShiXiang } from '../../types'

function 造角色(): AIJiaoSeXinXi {
  return {
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    wei_xin_ming: '糖糖',
    ming_zi: '糖糖',
    xing_bie: 'nv',
    mbti_lei_xing: 'ENFP',
    ie_lei_xing: 'E',
    re_shen_lei_xing: '快热',
    nian_ling: 21,
    shen_fen: '',
    wai_mao: '',
    xing_ge: '活泼',
    bei_jing_gu_shi: '',
    xi_hao: [],
    yan_yu_feng_ge: '活泼',
    xing_wei_te_dian: '',
    tou_xiang: '',
    xi_huan_de_lei_xing: '',
    jia_ting_bei_jing: '',
    qing_gan_jing_li: '',
    shi_fou_zha_xing: false,
    shi_jie_xin_xi: {},
    hua_shu: [],
    ba_da_mo_kuai: {
      ji_ben_xin_xi: '',
      wai_mao: '',
      xing_ge: '',
      bei_jing: '',
      yan_yu: '',
      xing_wei: '',
      guan_xi: '',
      xi_tong_ti_shi: '',
    },
  } as unknown as AIJiaoSeXinXi
}

const 撤回消息: DuiHuaLiShiXiang = {
  id: 'w-1',
  fa_song_zhe_lei_xing: 'yonghu',
  fa_song_zhe_ming: '对方',
  nei_rong: '对方撤回了一条消息',
  shi_jian: '12:00',
  yi_che_hui: true,
  yuanShiNeiRong: '其实我今天很难受',
}

const 历史: DuiHuaLiShiXiang[] = [
  {
    id: 'r-0',
    fa_song_zhe_lei_xing: 'jiaose',
    fa_song_zhe_ming: '糖糖',
    nei_rong: '你怎么啦',
    shi_jian: '11:58',
  },
  撤回消息,
]

function 造输入(): AIYinQingShuRu {
  return {
    yong_hu_id: '11111111-1111-4111-8111-111111111111',
    jiao_se_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    jiao_se: 造角色(),
    hao_gan_du: {
      xin_ren_du: 50,
      qin_mi_du: 50,
      qu_wei_du: 50,
      guan_huai_du: 50,
      zong_fen: 200,
      guan_xi_jie_duan: 'shuXi',
    },
    dui_hua_li_shi: 历史,
    benLunJiaoDianId: 'w-1',
    yong_hu_xin_xiao_xi: '（已撤回）其实我今天很难受',
    shi_fou_di_yi_lun: false,
  } as unknown as AIYinQingShuRu
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Y5 主聊天提示词：撤回原文可见 + 出站纪律统一', () => {
  it('Writer 能看到撤回原文与撤回状态', () => {
    const tiShi = gouJianWriterPrompt(造输入())
    expect(tiShi).toContain('其实我今天很难受')
    expect(tiShi).toContain('已经撤回')
  })

  it('Writer 里不再出现“这条已撤回”“原文你没有看到”“别猜”', () => {
    const tiShi = gouJianWriterPrompt(造输入())
    expect(tiShi).not.toContain('[这条已撤回]')
    expect(tiShi).not.toContain('原文你没有看到')
    expect(tiShi).not.toContain('别猜')
  })

  it('Writer 不写“这种情况不要回复”这类替 AI 下结论的话', () => {
    const tiShi = gouJianWriterPrompt(造输入())
    expect(tiShi).not.toContain('这种情况不要回复')
    expect(tiShi).toContain('由你自己判断')
  })

  it('Director 同样看到原文与同一条纪律', () => {
    const tiShi = gouJianDirectorPrompt(造输入())
    expect(tiShi).toContain('其实我今天很难受')
    expect(tiShi).toContain('不主动提、不逐字复述')
    expect(tiShi).not.toContain('绝不能把它当成正常消息来回答')
  })
})
