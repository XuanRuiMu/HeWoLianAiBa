import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

const yinQingYuanMa = 读('services/AI引擎.ts')

describe('AI引擎：排比命中触发重生成一次（源码级取证 + 链路契约）', () => {
  it('从去AI味配置导入 jianChaPaiBi', () => {
    expect(yinQingYuanMa).toMatch(/import\s*\{[^}]*jianChaPaiBi[^}]*\}\s*from\s*['"]\.\.\/config\/去AI味配置['"]/)
  })

  it('在回读链路（aiWeiJianCha 附近）调用 jianChaPaiBi 检测', () => {
    const jianChaWei = yinQingYuanMa.indexOf('const aiWeiJianCha = jianChaAiWei')
    const paiBiWei = yinQingYuanMa.indexOf('jianChaPaiBi(')
    expect(jianChaWei).toBeGreaterThan(-1)
    expect(paiBiWei).toBeGreaterThan(-1)
    expect(paiBiWei).toBeGreaterThan(jianChaWei)
  })

  it('命中排比时调用 shengChengWriterHuiFu 重生成一次，而不是仅采样送检', () => {
    const paiBiWei = yinQingYuanMa.indexOf('jianChaPaiBi(')
    const paiBiKuai = yinQingYuanMa.slice(paiBiWei, paiBiWei + 1400)
    expect(paiBiKuai).toContain('shengChengWriterHuiFu')
    expect(paiBiKuai).toMatch(/shengChengJiuCuo/)
  })

  it('重生成后日志分级为 warn，不打印完整正文，只记录命中标签', () => {
    const paiBiWei = yinQingYuanMa.indexOf('jianChaPaiBi(')
    const paiBiKuai = yinQingYuanMa.slice(paiBiWei, paiBiWei + 1400)
    expect(paiBiKuai).toContain("debug日志.warn('AI引擎'")
    expect(paiBiKuai).toContain('ming_zhong')
    expect(paiBiKuai).not.toMatch(/xiang_qing:\s*\{[^}]*wen_ben/)
    expect(paiBiKuai).not.toMatch(/xiang_qing:\s*\{[^}]*zheng_wen/)
  })

  it('排比重生成只执行一次，不存在循环重试', () => {
    const paiBiWei = yinQingYuanMa.indexOf('jianChaPaiBi(')
    const paiBiKuai = yinQingYuanMa.slice(paiBiWei, paiBiWei + 1400)
    const chongShengCiShu = paiBiKuai.split('shengChengWriterHuiFu(').length - 1
    expect(chongShengCiShu).toBe(1)
  })
})
