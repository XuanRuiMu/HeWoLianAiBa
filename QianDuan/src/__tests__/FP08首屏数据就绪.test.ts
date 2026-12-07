import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { 开始等待页面就绪, 撤销页面就绪, 标记页面就绪 } from '@/router/页面就绪'

const 根 = resolve(__dirname, '..')
const 读源 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8').replace(/\r\n/g, '\n')

describe('首屏数据就绪门', () => {
  it('页面标记就绪后，所有等待者同时放行', async () => {
    const 甲 = 开始等待页面就绪('/qi-pao-she-zhi')
    const 乙 = 开始等待页面就绪('/qi-pao-she-zhi')
    let 甲到 = false
    let 乙到 = false
    void 甲.then(() => {
      甲到 = true
    })
    void 乙.then(() => {
      乙到 = true
    })
    await Promise.resolve()
    expect(甲到).toBe(false)
    标记页面就绪('/qi-pao-she-zhi')
    await Promise.all([甲, 乙])
    expect(甲到).toBe(true)
    expect(乙到).toBe(true)
  })

  it('没有登记的路径标记就绪是空操作，不会卡住别人', async () => {
    标记页面就绪('/lu-jing-mei-you-deng-dai')
    const 等 = 开始等待页面就绪('/lu-jing-mei-you-deng-dai')
    撤销页面就绪('/lu-jing-mei-you-deng-dai')
    let 到 = false
    void 等.then(() => {
      到 = true
    })
    await Promise.resolve()
    expect(到).toBe(false)
  })

  it('需要首屏数据的路由都声明了 shouYeJiuXu，且对应页面在加载完成后标记就绪', () => {
    const 路由 = 读源('router/路由表.ts')
    for (const 名 of ['liaoTian', 'haoYouLiaoTian', 'qiPaoSheZhi', 'shengYin']) {
      const 段 = 路由.split(`name: '${名}'`)[1]?.split("name: '")[0] ?? ''
      expect(段, `${名} 缺 shouYeJiuXu`).toContain('shouYeJiuXu: true')
    }
    for (const [文件, 标记点] of [
      ['views/聊天页面.vue', 'await 聊天仓库.jiaZaiXiaoXi(huiHuaId)'],
      ['views/气泡设置.vue', 'await sheZhi.jiaZai()'],
      ['views/好友聊天.vue', 'await shuaXin(true)'],
    ] as const) {
      const 源 = 读源(文件)
      expect(源).toContain('标记页面就绪')
      expect(源.lastIndexOf('标记页面就绪('), `${文件} 的标记必须晚于 ${标记点}`).toBeGreaterThan(源.lastIndexOf(标记点))
    }
    expect(读源('views/声音设置.vue')).toContain('标记页面就绪')
  })

  it('过渡门在数据就绪前不放行退场', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入).toContain('开始等待页面就绪')
    const 探测段 = 载入.split('async function ceJiuXu')[1]?.split('watch(')[0] ?? ''
    expect(探测段.indexOf('dengDaiShouYeShuJu')).toBeLessThan(探测段.indexOf('shangBaoJiuXu'))
    expect(探测段).toContain('dengDaiShouPingTuPian')
  })
})
