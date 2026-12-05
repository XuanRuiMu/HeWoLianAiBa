import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string =>
  readFileSync(resolve(根, xiangDui), 'utf8').replace(/\r\n/g, '\n')

const 过渡源 = 读('components/页面过渡载入.vue')
const 预取源 = 读('router/预取.ts')
const 渲染源 = 读('components/页面过渡/过渡渲染.ts')

describe('过渡退场只等目标页真实可见，不再等资源', () => {
  it('就绪探测只等真实节点锚点与一次画帧', () => {
    const 探测段 = 过渡源.split('async function ceJiuXu')[1]?.split('watch(')[0] ?? ''
    expect(探测段.length).toBeGreaterThan(0)
    expect(探测段).toContain('await nextTick()')
    expect(探测段).toContain('dengDaiXinJieDian(')
    expect(探测段).toContain('await dengDaiYiZhen()')
    const 上报位置 = 探测段.indexOf('shangBaoJiuXu(')
    expect(上报位置).toBeGreaterThan(探测段.indexOf('dengDaiXinJieDian('))
    expect(探测段).not.toContain('dengDaiZiTi')
    expect(探测段).not.toContain('jieMaGuanJianTuPian')
    expect(探测段).not.toContain('等待请求空闲')
  })

  it('资源等待链与配置上限已删除，不再存在第二套就绪判据', () => {
    expect(过渡源).not.toContain('GuoDuJiuXuPeiZhi')
    expect(过渡源).not.toContain('dengDaiZiTi')
    expect(过渡源).not.toContain('jieMaGuanJianTuPian')
    expect(读('config/站点配置.ts')).not.toContain('GuoDuJiuXuPeiZhi')
    expect(读('api/请求.ts')).not.toContain('export function 等待请求空闲')
  })

  it('退场以真实批次起点计进度，淡出期间暂停视频', () => {
    expect(渲染源).toContain('if (退场进度 !== null || 进 >= 1)')
    expect(渲染源).toContain('if (!视频.paused) 视频.pause()')
    expect(渲染源).toContain('1 - 夹(退场进度)')
    expect(预取源).toContain('GuoDuTuiChangHaoMiao')
    expect(预取源).toContain('shouHuiTuiChangQiDian')
  })
})
