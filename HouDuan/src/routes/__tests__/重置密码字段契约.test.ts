import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { 创建认证路由 } from '@ranshaozhiyun/zhanghao'

function 放行(_qingQiu: unknown, _xiangYing: unknown, xiaYiBu: () => void): void {
  xiaYiBu()
}

const 空结果 = { rows: [], rowCount: 0 }

const 依赖桩 = {
  数据库: {
    query: async () => 空结果,
    connect: async () => ({ query: async () => 空结果, release: () => undefined }),
  },
  redis: {
    status: 'ready',
    get: async () => null,
    set: async () => 'OK',
    del: async () => 1,
    incr: async () => 1,
    expire: async () => 1,
    pexpire: async () => 1,
    setex: async () => 'OK',
    hset: async () => 1,
    hget: async () => null,
    hgetall: async () => null,
    hincrby: async () => 1,
    ttl: async () => -2,
    exists: async () => 0,
    smembers: async () => [],
    sadd: async () => 1,
    srem: async () => 1,
    eval: async () => null,
  },
  配置: {
    kaiFaMoShi: true,
    xieYiBanBen: 'V1.0',
    刷新令牌YouXiaoMiao: 604800,
    yanZhengMa: { youXiaoQi: 300, faSongJianGe: 60, changDu: 6, kaiFaMoShiGuDing: '123456' },
    renJiYanZheng: { youXiaoMiao: 120000, zuiDaChangShi: 5 },
    xingWeiYanZheng: { youXiaoMiao: 600, shiBaiYuZhi: 3 },
    duanXinRiPeiE: { meiShouJiHaoMeiRi: 10, meiIPMeiRi: 30 },
    miMa: { zuiXiaoChangDu: 8, biXuHanZiMuHeShuZi: true },
    yongHuMing: { 白名单: /^[\u4e00-\u9fa5A-Za-z0-9_-]{1,30}$/, teShuZiFu: /[!@#$%^&*]/ },
    shouJiHao: { zhengZe: /^\+\d{4,16}$/ },
    zhuCe: { zuiXiaoNianLing: 18 },
    tiYanBan: { zuiDaYongHuShu: 1000 },
    限流: { 登录: { 窗口: 60000, 上限: 5 } },
  } as never,
  翻译: (_fenLei: string, jian: string) => jian,
  错误码表: {
    CuoWuDaiMa: new Proxy({} as Record<string, string>, { get: (_muBiao, jian) => String(jian) }),
    huoQuCuoWuXianRong: () => ({ httpStatus: 400 }),
  },
  日志: { info: () => undefined, warn: () => undefined, error: () => undefined },
  响应: {
    成功(响应: express.Response, 数据?: unknown, 提示?: string) {
      响应.status(200).json({ cheng_gong: true, shu_ju: 数据 ?? null, ti_shi: 提示 })
    },
    失败(响应: express.Response, 码: number, 提示: string, 错误码: string) {
      响应.status(码).json({ cheng_gong: false, shu_ju: null, ti_shi: 提示, cuo_wu_ma: 错误码 })
    },
  },
  中间件: {
    手机号验证: 放行,
    用户名验证: 放行,
    人机验证: 放行,
    限流: {
      登录: 放行,
      登录IP: 放行,
      发送码: 放行,
      注册: 放行,
      短信日配额: 放行,
      检查手机: 放行,
      重置密码: 放行,
      人机挑战: 放行,
    },
  },
  创建路由器: () => express.Router(),
  真实IP: () => '127.0.0.1',
  手机号: {
    归一化: (值: string) => 值,
    解析: () => ({ heFa: true, guoJiHao: '+8613800138000', guoJia: 'CN' }),
    是大陆号: () => true,
    国际掩码: () => '+86****8000',
  },
  性别: { 解析: () => null, 转展示: () => '未知', 转用户形态: () => null },
  角色: { 取管理角色: () => null, 取角色能力: () => [] },
  掩码: { 隐藏手机号: (值: string) => 值 },
  密码: { 哈希: async () => '', 校验: async () => false },
  令牌: { 密钥: 'x'.repeat(32), 过期: '25m', 签发: () => '', 校验: () => ({}) },
  依赖调用: { 包装: async <T>(_依赖: string, 操作: () => Promise<T>) => 操作() },
  发送验证码短信: async () => ({ cheng_gong: true }),
  媒体: { 重新签名: (值: string) => 值, 本地路径: () => null, 作废用户签名: async () => undefined },
  写审计日志: async () => undefined,
}

function 建应用() {
  const 应用 = express()
  应用.use(express.json())
  应用.use((请求, _响应, 下一步) => {
    请求.url = decodeURI(请求.url)
    下一步()
  })
  应用.use('/api/认证', 创建认证路由(依赖桩 as never) as never)
  return 应用
}

const 基础载荷 = {
  shouJiHao: '+8613800138000',
  yanZhengMa: '123456',
}

async function 重置(载荷: Record<string, unknown>) {
  return request(建应用()).post('/api/认证/重置密码').send({ ...基础载荷, ...载荷 })
}

describe('重置密码字段契约', () => {
  it('规范名 miMa + queRenXinMiMa 可用：进到业务校验，不报缺参', async () => {
    const 响应 = await 重置({ miMa: 'Abcd1234', queRenXinMiMa: 'Abcd1234' })
    expect(响应.status).toBe(400)
    expect(响应.body.cuo_wu_ma).toBe('AUTH_PASSWORD_RESET_FAILED')
  })

  it('兼容入口 xinMiMa + queRenXinMiMa 可用，且与规范名行为完全一致', async () => {
    const 规范 = await 重置({ miMa: 'Abcd1234', queRenXinMiMa: 'Abcd1234' })
    const 兼容 = await 重置({ xinMiMa: 'Abcd1234', queRenXinMiMa: 'Abcd1234' })
    expect(兼容.status).toBe(规范.status)
    expect(兼容.body).toEqual(规范.body)
  })

  it('兼容入口下划线形态 xin_mi_ma + que_ren_xin_mi_ma 与规范名行为完全一致', async () => {
    const 规范 = await 重置({ mi_ma: 'Abcd1234', que_ren_xin_mi_ma: 'Abcd1234' })
    const 兼容 = await 重置({ xin_mi_ma: 'Abcd1234', que_ren_xin_mi_ma: 'Abcd1234' })
    expect(兼容.status).toBe(规范.status)
    expect(兼容.body).toEqual(规范.body)
  })

  it('缺新密码字段（规范名与兼容入口都没有）时明确回 REQUEST_MISSING_PARAMETER', async () => {
    const 响应 = await 重置({ queRenXinMiMa: 'Abcd1234' })
    expect(响应.status).toBe(400)
    expect(响应.body.cuo_wu_ma).toBe('REQUEST_MISSING_PARAMETER')
  })
})
