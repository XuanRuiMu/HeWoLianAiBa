import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string =>
  readFileSync(resolve(根, xiangDui), 'utf8').replace(/\r\n/g, '\n')

const 过渡源 = 读('components/页面过渡载入.vue')
const 预取源 = 读('router/预取.ts')
const 渲染源 = 读('components/页面过渡/过渡渲染.ts')

describe('过渡退场只认目标页完全加载', () => {
  it('就绪探测覆盖节点、页面过渡、字体、首屏图片与两帧，最后才上报', () => {
    const 探测段 = 过渡源.split('async function ceJiuXu')[1]?.split('watch(')[0] ?? ''
    expect(探测段.length).toBeGreaterThan(0)
    expect(探测段).toContain('await nextTick()')
    expect(探测段).toContain('dengDaiXinJieDian(')
    expect(探测段).toContain('dengDaiGuoChang(')
    expect(探测段).toContain('dengDaiZiTi(')
    expect(探测段).toContain('dengDaiShouPingTuPian(')
    expect(探测段.match(/await dengDaiYiZhen\(\)/g)?.length, '至少两帧').toBeGreaterThanOrEqual(2)
    const 上报位置 = 探测段.indexOf('shangBaoJiuXu(')
    expect(上报位置).toBeGreaterThan(探测段.indexOf('dengDaiShouPingTuPian('))
  })

  it('图片等待只看视口内真实占位的图，每张有上限，不做整页扫描阻塞', () => {
    const 图片段 = 过渡源.split('async function dengDaiShouPingTuPian')[1]?.split('async function ceJiuXu')[0] ?? ''
    expect(图片段).toContain('getBoundingClientRect')
    expect(图片段).toContain('视口高')
    expect(图片段).toContain('TuPianDengDaiShangXianHaoMiao')
    expect(图片段).toContain('complete')
  })

  it('没有第二套就绪判据，也没有超时放行', () => {
    expect(过渡源).not.toContain('GuoDuJiuXuPeiZhi')
    expect(过渡源).not.toContain('跳过就绪')
    expect(过渡源).not.toMatch(/shangBaoJiuXu\([\s\S]{0,80}上行.*超时/)
    expect(预取源).toContain('chaoShi: true')
    const 超时段 = 预取源.split('function anPaiChaoShiShangBao')[1]?.split('async function tuiChuDengDai')[0] ?? ''
    expect(超时段, '超时只上报，不许写退场').not.toContain('tuiChang')
  })

  it('退场以真实批次起点计进度，淡出期间暂停视频', () => {
    expect(渲染源).toContain('if (退场进度 !== null || 进 >= 1)')
    expect(渲染源).toContain('if (!视频.paused) 视频.pause()')
    expect(渲染源).toContain('1 - 夹(退场进度)')
    expect(预取源).toContain('GuoDuTuiChangHaoMiao')
    expect(预取源).toContain('shouHuiTuiChangQiDian')
  })
})

describe('遮罩在入场第一帧就是实心不透明', () => {
  it('覆盖层有独立的不透明底色层，颜色随主题切换，退场才淡出', () => {
    expect(过渡源).toContain('class="guodu-di"')
    expect(过渡源).toContain('取配色(shiQianSe.value).底')
    expect(过渡源).toMatch(/底透明\.value = 1 - tuiJinDu/)
    const 样式段 = 过渡源.split('.guodu-di {')[1]?.split('}')[0] ?? ''
    expect(样式段).toContain('position: absolute')
    expect(样式段).toContain('inset: 0')
    expect(过渡源, '覆盖层根节点自身保持透明，由不透明的底色层负责遮挡').toMatch(/\.guodu-fugai \{[\s\S]{0,200}background: transparent/)
  })
})
