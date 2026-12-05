import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const 键 = ['MAGPIE_MO_XING_CHI', 'MAGPIE_MO_XING_CHI_JI_CHU', 'MAGPIE_MO_XING_CHI_MI_YAO', 'GONG_GONG_MO_XING_MU_LU', 'MAGPIE_MO_XING_MING']
const 原值: Record<string, string | undefined> = {}
let 临时目录 = ''

function 写母本(组: Record<string, unknown>): void {
  fs.writeFileSync(path.join(临时目录, '路由组.json'), JSON.stringify(组, null, 2), 'utf8')
}

const 示例成员 = [
  'unisound/u2-flash',
  'kilo-key-ernie-5-5/baidu/ernie-5.5-flash-preview:free',
  'amd/MiMo-V2.6-Flash',
]

beforeEach(() => {
  for (const k of 键) 原值[k] = process.env[k]
  delete process.env.MAGPIE_MO_XING_CHI
  delete process.env.MAGPIE_MO_XING_MING
  process.env.MAGPIE_MO_XING_CHI_JI_CHU = 'http://magpie.test'
  process.env.MAGPIE_MO_XING_CHI_MI_YAO = 'magpie-key'
  临时目录 = fs.mkdtempSync(path.join(os.tmpdir(), '模型母本-'))
  process.env.GONG_GONG_MO_XING_MU_LU = 临时目录
  vi.resetModules()
})

afterEach(() => {
  for (const k of 键) {
    if (原值[k] === undefined) delete process.env[k]
    else process.env[k] = 原值[k]
  }
  fs.rmSync(临时目录, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('模型母本读取', () => {
  it('从路由组.json 取出生产竞速池成员', async () => {
    const { 读取生产竞速池成员 } = await import('../模型母本')
    写母本({ 成员: ['a/b'], 生产竞速池: { 成员: 示例成员 } })
    const 结果 = 读取生产竞速池成员()
    expect(结果.是否可用).toBe(true)
    expect(结果.成员).toEqual(示例成员)
    expect(结果.路径.endsWith('路由组.json')).toBe(true)
  })

  it('缺少生产竞速池时给出原因', async () => {
    const { 读取生产竞速池成员 } = await import('../模型母本')
    写母本({ 成员: ['a/b'] })
    const 结果 = 读取生产竞速池成员()
    expect(结果.是否可用).toBe(false)
    expect(结果.原因).toContain('生产竞速池')
  })

  it('目录不存在时给出原因', async () => {
    const { 读取生产竞速池成员 } = await import('../模型母本')
    process.env.GONG_GONG_MO_XING_MU_LU = path.join(临时目录, '不存在')
    const 结果 = 读取生产竞速池成员()
    expect(结果.是否可用).toBe(false)
    expect(结果.原因).not.toBe('')
  })

  it('停用取值时不读磁盘', async () => {
    const { 读取生产竞速池成员 } = await import('../模型母本')
    写母本({ 生产竞速池: { 成员: 示例成员 } })
    process.env.GONG_GONG_MO_XING_MU_LU = 'off'
    const 结果 = 读取生产竞速池成员()
    expect(结果.是否可用).toBe(false)
    expect(结果.原因).toContain('已停用')
  })

  it('成员格式带分隔符时判为不可解析', async () => {
    const { 读取生产竞速池成员 } = await import('../模型母本')
    写母本({ 生产竞速池: { 成员: ['unisound/u2-flash|2'] } })
    const 结果 = 读取生产竞速池成员()
    expect(结果.是否可用).toBe(false)
    expect(结果.原因).toContain('不可解析')
  })
})

describe('模型路由接入公共母本', () => {
  it('未设环境变量模型池时按母本注册并打「模型池来源=公共母本」', async () => {
    写母本({ 生产竞速池: { 成员: 示例成员 } })
    const debug = await import('../../utils/debug日志')
    const infoSpy = vi.spyOn(debug.debug日志, 'info')
    const { chuShiHuaMoXingLuYou } = await import('../模型路由')
    const 通用 = await import('../../utils/通用模型调用')
    chuShiHuaMoXingLuYou()
    expect(通用.模型池规模()).toBe(3)
    expect(通用.模型池快照().map((x) => x['模型'])).toEqual(示例成员)
    expect(infoSpy).toHaveBeenCalledWith('模型路由', '模型池来源=公共母本', expect.objectContaining({
      xiang_qing: expect.objectContaining({ cheng_yuan_shu: 3, mo_xing: 示例成员 }),
    }))
  })

  it('母本路径错误且未设环境变量时打 warn 并回退默认模型', async () => {
    process.env.GONG_GONG_MO_XING_MU_LU = path.join(临时目录, '写错')
    const debug = await import('../../utils/debug日志')
    const warnSpy = vi.spyOn(debug.debug日志, 'warn')
    const infoSpy = vi.spyOn(debug.debug日志, 'info')
    const { chuShiHuaMoXingLuYou } = await import('../模型路由')
    const 通用 = await import('../../utils/通用模型调用')
    chuShiHuaMoXingLuYou()
    expect(通用.模型池规模()).toBe(0)
    expect(warnSpy).toHaveBeenCalledWith('模型路由', '公共母本读取失败，回退到环境变量模型池', expect.objectContaining({
      xiang_qing: expect.objectContaining({ you_qing_dan: false }),
    }))
    expect(infoSpy).toHaveBeenCalledWith('模型路由', '未配置模型池，使用默认模型', expect.anything())
  })

  it('母本路径错误时环境变量模型池照旧生效', async () => {
    process.env.GONG_GONG_MO_XING_MU_LU = path.join(临时目录, '写错')
    process.env.MAGPIE_MO_XING_CHI = 'one,two'
    const { chuShiHuaMoXingLuYou } = await import('../模型路由')
    const 通用 = await import('../../utils/通用模型调用')
    chuShiHuaMoXingLuYou()
    expect(通用.模型池快照().map((x) => x['模型'])).toEqual(['one', 'two'])
  })

  it('环境变量模型池优先于母本', async () => {
    写母本({ 生产竞速池: { 成员: 示例成员 } })
    process.env.MAGPIE_MO_XING_CHI = 'one|2'
    const debug = await import('../../utils/debug日志')
    const infoSpy = vi.spyOn(debug.debug日志, 'info')
    const { chuShiHuaMoXingLuYou } = await import('../模型路由')
    const 通用 = await import('../../utils/通用模型调用')
    chuShiHuaMoXingLuYou()
    expect(通用.模型池快照()).toEqual([expect.objectContaining({ 模型: 'one', 权重: 2 })])
    expect(infoSpy).toHaveBeenCalledWith('模型路由', '模型池来源=环境变量覆盖', expect.anything())
  })

  it('默认模型取母本首个成员', async () => {
    写母本({ 生产竞速池: { 成员: 示例成员 } })
    const { huoQuMoRenMoXingMing } = await import('../../config/AI配置')
    expect(huoQuMoRenMoXingMing()).toBe(示例成员[0])
  })
})
