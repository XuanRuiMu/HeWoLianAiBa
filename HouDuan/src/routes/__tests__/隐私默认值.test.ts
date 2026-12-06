import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const 数据库桩 = vi.hoisted(() => ({ query: vi.fn() }))

function 放行(_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void): void {
  xiaYiBu()
}

vi.mock('../../数据库', () => ({ 数据库: 数据库桩 }))
vi.mock('../../redis', () => ({
  redis: {
    get: vi.fn(async () => null),
    set: vi.fn(async () => 'OK'),
    del: vi.fn(async () => 1),
    incr: vi.fn(async () => 1),
    expire: vi.fn(async () => 1),
    keys: vi.fn(async () => []),
    status: 'ready',
  },
  dengDaiRedisJiuXu: vi.fn(async () => undefined),
}))
vi.mock('../../middleware/限流', () => ({
  liaoTianXianLiu: 放行,
  dengLuXianLiu: 放行,
  dengLuIPLianLiu: 放行,
  faSongMaXianLiu: 放行,
  zhuCeXianLiu: 放行,
  duanXinRiPeiEZhuJi: 放行,
  jianChaShouJiXianLiu: 放行,
  chongZhiMiMaXianLiu: 放行,
  renJiTiaoZhanXianLiu: 放行,
}))
vi.mock('../../services/媒体存储', () => ({
  liuShiBaoCunMeiTi: vi.fn(async () => ({})),
  MeiTiCunChuCuoWu: class MeiTiCunChuCuoWu extends Error {},
  shengChengMeiTiYinYong: (sha: string) => `/api/媒体/${sha}`,
  shengChengQianMingURL: (sha: string) => `/api/媒体/${sha}`,
  zhongXinQianMingMeiTiURL: () => null,
  qianMingTouXiangChuCan: (cun: unknown) => (cun ? String(cun) : null),
  tiQuMeiTiSha: () => null,
}))
vi.mock('../../services/外观自定义', () => ({
  WaiGuanCuoWu: class WaiGuanCuoWu extends Error {},
  guiYiCunChuShuJu: () => ({}),
  guiYiShangChuanShuJu: () => ({}),
  shengChengChuCan: () => ({}),
  tiQuShuJuNeiSha: () => [],
}))
vi.mock('../../services/媒体审核出参', () => ({
  panDingMeiTiShenHeChuCan: () => ({ xuYaoJiWeiGui: false, zhuangTaiMa: 400, tiShi: '' }),
}))
vi.mock('../../services/账号封禁', () => ({
  chaXunZhangHaoFengJin: vi.fn(async () => ({ beiFengJin: false, jiBie: 'zheng_chang', weiGuiCiShu: 0 })),
  jiLuZhangHaoWeiGui: vi.fn(async () => undefined),
}))
vi.mock('../../services/IP封禁', () => ({ 获取IP: () => '127.0.0.1' }))
vi.mock('../../services/通知', () => ({ chuangJianTongZhi: vi.fn(async () => undefined) }))
vi.mock('../../services/安全审核', () => ({ shenHeNeiRongAnQuan: vi.fn(async () => ({ wei_gui: false })) }))
vi.mock('../../services/消息', () => ({
  HaoYou被引用面向: '好友消息',
  gou块上下文: vi.fn(async () => undefined),
  好友块头像: vi.fn(async () => ''),
  qingLi消息块XieRu: vi.fn(async () => ({ cheng_gong: true })),
  校验被引用: vi.fn(async () => ({ cheng_gong: true })),
  映射块出参: vi.fn(() => ({})),
}))
vi.mock('../../services/消息内容块', () => ({ kuaiShenHeWenBen: () => '' }))
vi.mock('../../services/好友媒体', () => ({
  yanZhengHaoYouMeiTiGuiShu: vi.fn(async () => ({ he_fa: true })),
  shenHeHaoYouMeiTi: vi.fn(async () => ({ wei_gui: false })),
}))

import haoYouLuYou from '../好友'
import yongHuSheZhiLuYou from '../用户设置'

function 建应用() {
  const 应用 = express()
  应用.use(express.json())
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    qingQiu.url = decodeURI(qingQiu.url)
    xiaYiBu()
  })
  应用.use((qingQiu, _xiangYing, xiaYiBu) => {
    ;(qingQiu as unknown as { yong_hu: unknown }).yong_hu = { 用户ID: '00000000-0000-4000-8000-000000000000' }
    xiaYiBu()
  })
  应用.use('/api/好友', haoYouLuYou)
  应用.use('/api/用户设置', yongHuSheZhiLuYou)
  return 应用
}

function 路径(ziLuYou: string): string {
  return encodeURI(`/api/${ziLuYou}`)
}

const 设置行 = {
  用户ID: '00000000-0000-4000-8000-000000000000',
  聊天背景: 'moRen',
  聊天背景浅色: '',
  聊天背景深色: '',
  气泡自己: '',
  气泡AI: '',
  外观自定义: {},
  气泡已显式设置: false,
  公开账号: null as boolean | null,
  公开手机号: null as boolean | null,
  公开邮箱: null as boolean | null,
  绑定邮箱: '',
}

const 用户行 = {
  ID: '00000000-0000-4000-8000-000000000000',
  手机号: '13800000000',
  用户名: 'ceshi',
  昵称: '测试用户',
  头像: null,
  签名: null,
  签名可见性: 'gong_kai',
  签名白名单: [],
}

beforeEach(() => {
  数据库桩.query.mockReset()
})

describe('隐私未设置时按公开处理', () => {
  it('读设置：视图 LEFT JOIN 得到 NULL 时公开账号仍为 true', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('INSERT INTO "用户设置"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('SELECT * FROM "用户设置完整"')) return { rows: [{ ...设置行 }], rowCount: 1 }
      if (wenBen.includes('SELECT "ID", "手机号"')) return { rows: [用户行], rowCount: 1 }
      if (wenBen.includes('SELECT "ID", "头像" FROM "角色"')) return { rows: [], rowCount: 0 }
      return { rows: [], rowCount: 0 }
    })

    const 响应 = await request(建应用()).get(路径('用户设置'))

    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.gong_kai_zhang_hao).toBe(true)
    const 读设置 = 数据库桩.query.mock.calls.filter(([yuJu]) => String(yuJu).includes('用户设置完整'))
    expect(读设置).toHaveLength(1)
  })

  it('读设置：显式 false 才隐藏公开账号', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('SELECT * FROM "用户设置完整"')) {
        return { rows: [{ ...设置行, 公开账号: false }], rowCount: 1 }
      }
      if (wenBen.includes('SELECT "ID", "手机号"')) return { rows: [用户行], rowCount: 1 }
      if (wenBen.includes('SELECT "ID", "头像" FROM "角色"')) return { rows: [], rowCount: 0 }
      return { rows: [], rowCount: 0 }
    })

    const 响应 = await request(建应用()).get(路径('用户设置'))

    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.gong_kai_zhang_hao).toBe(false)
  })

  it('搜用户：公开账号为 NULL 的可见，显式 false 的不可见', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown, canShu?: unknown[]) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('LEFT JOIN "账号公开设置" a')) {
        return {
          rows: [
            { ID: '11111111-1111-4111-8111-111111111111', 手机号: '13900000000', 用户名: 'a', 昵称: '甲', 头像: null, 签名: null, 签名可见性: 'gong_kai', 签名白名单: [], 公开账号: null, 公开手机号: null },
            { ID: '33333333-3333-4333-8333-333333333333', 手机号: '13700000000', 用户名: 'b', 昵称: '乙', 头像: null, 签名: null, 签名可见性: 'gong_kai', 签名白名单: [], 公开账号: false, 公开手机号: null },
          ],
          rowCount: 2,
        }
      }
      if (wenBen.includes('FROM "好友申请"') && String(canShu?.[0]) === '00000000-0000-4000-8000-000000000000') return { rows: [], rowCount: 0 }
      return { rows: [], rowCount: 0 }
    })

    const 响应 = await request(建应用()).get(路径('好友/搜索')).query({ q: 'ceshi' })

    expect(响应.status).toBe(200)
    expect(响应.body.shu_ju.lie_biao.map((xiang: { id: string }) => xiang.id)).toEqual(['11111111-1111-4111-8111-111111111111'])
    const 搜索 = 数据库桩.query.mock.calls.filter(([yuJu]) => String(yuJu).includes('LEFT JOIN "账号公开设置" a'))
    expect(搜索).toHaveLength(1)
    expect(String(搜索[0][0])).not.toContain('JOIN "用户设置"')
  })

  it('加好友：对方公开账号未设置时允许申请，显式 false 时 403', async () => {
    let 对方公开: boolean | null = null
    数据库桩.query.mockImplementation(async (yuJu: unknown, canShu?: unknown[]) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('SELECT "ID" FROM "用户" WHERE "ID" = $1')) {
        return { rows: [{ ID: String(canShu?.[0]) }], rowCount: 1 }
      }
      if (wenBen.includes('SELECT "公开账号" FROM "账号公开设置"')) {
        return { rows: 对方公开 === null ? [] : [{ 公开账号: 对方公开 }], rowCount: 对方公开 === null ? 0 : 1 }
      }
      return { rows: [], rowCount: 0 }
    })

    const 应用 = 建应用()
    const 放行响应 = await request(应用).post(路径('好友/申请')).send({ jieShouZheId: '11111111-1111-4111-8111-111111111111' })
    expect(放行响应.status).toBe(200)

    对方公开 = false
    const 拒绝响应 = await request(应用).post(路径('好友/申请')).send({ jieShouZheId: '11111111-1111-4111-8111-111111111111' })
    expect(拒绝响应.status).toBe(403)
  })

  it('隐私写：先 UPDATE 账号公开设置，0 行再 INSERT，不再写用户设置', async () => {
    数据库桩.query.mockImplementation(async (yuJu: unknown) => {
      const wenBen = String(yuJu)
      if (wenBen.includes('INSERT INTO "用户设置"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('SELECT * FROM "用户设置完整"')) return { rows: [{ ...设置行 }], rowCount: 1 }
      if (wenBen.includes('UPDATE "账号公开设置"')) return { rows: [], rowCount: 0 }
      if (wenBen.includes('INSERT INTO "账号公开设置"')) return { rows: [], rowCount: 1 }
      return { rows: [], rowCount: 0 }
    })

    const 响应 = await request(建应用())
      .put(路径('用户设置/隐私'))
      .send({ gongKaiZhangHao: false, gongKaiShouJiHao: true })

    expect(响应.status).toBe(200)
    const 语句 = 数据库桩.query.mock.calls.map(([yuJu]) => String(yuJu))
    expect(语句.some((wen) => wen.includes('UPDATE "账号公开设置" SET "公开账号" = $1, "公开手机号" = $2'))).toBe(true)
    expect(语句.some((wen) => wen.includes('INSERT INTO "账号公开设置"'))).toBe(true)
    expect(语句.some((wen) => wen.includes('"用户设置" SET "公开账号"'))).toBe(false)
  })
})
