import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { 声明位置, 按档解析全部, 主题档, 声明块清单 } from './主题令牌真源'

function 解析色值(令牌: string, 表: Map<string, string>, 深度 = 0): string {
  const 值 = 表.get(令牌)
  if (值 === undefined) throw new Error(`未定义令牌 ${令牌}`)
  const 匹配 = /^var\(\s*(--[A-Za-z0-9-]+)\s*\)$/.exec(值.trim())
  if (!匹配) return 值.trim()
  if (深度 > 8) throw new Error(`令牌嵌套过深 ${令牌}`)
  return 解析色值(匹配[1], 表, 深度 + 1)
}

function 转为RGB(色: string): [number, number, number] {
  const 净 = 色.trim().toLowerCase()
  const 六位 = /^#([0-9a-f]{6})$/.exec(净)
  if (六位) {
    const 原 = 六位[1]
    return [0, 2, 4].map((i) => parseInt(原.slice(i, i + 2), 16)) as [number, number, number]
  }
  const 三位 = /^#([0-9a-f]{3})$/.exec(净)
  if (三位) {
    return 三位[1].split('').map((c) => parseInt(c + c, 16)) as [number, number, number]
  }
  const 透明 = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/.exec(净)
  if (透明) return [Number(透明[1]), Number(透明[2]), Number(透明[3])]
  throw new Error(`无法解析色值 ${色}`)
}

function 亮暗(色: string): number {
  const 通道 = 转为RGB(色).map((值) => {
    const 归 = 值 / 255
    return 归 <= 0.03928 ? 归 / 12.92 : ((归 + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * 通道[0] + 0.7152 * 通道[1] + 0.0722 * 通道[2]
}

function 对比度(前: string, 后: string): number {
  const 甲 = 亮暗(前)
  const 乙 = 亮暗(后)
  return (Math.max(甲, 乙) + 0.05) / (Math.min(甲, 乙) + 0.05)
}

function 透明Alpha(色: string): number {
  const 透明 = /^rgba?\(\s*[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+[\s,/]+([\d.]+)\s*\)$/.exec(色.trim().toLowerCase())
  return 透明 ? Number(透明[1]) : 1
}

const 块们 = 声明块清单()
const 浅 = 按档解析全部('light', 块们)
const 深 = 按档解析全部('dark', 块们)
const 档表: Array<{ 名: string; 表: Map<string, string> }> = [
  { 名: 'light', 表: 浅 },
  { 名: 'dark', 表: 深 },
]

const 成对新令牌 = [
  '--lan-100',
  '--lan-300',
  '--lan-400',
  '--lan-500',
  '--lan-600',
  '--lan-700',
  '--fen-100',
  '--fen-400',
  '--fen-500',
  '--fen-600',
  '--fen-700',
  '--fen-800',
  '--zi-400',
  '--mian-1',
  '--mian-2',
  '--mian-3',
  '--mian-4',
  '--mian-5',
  '--bian-1',
  '--bian-2',
  '--wenzi-1',
  '--wenzi-2',
  '--wenzi-3',
  '--yinying-1',
  '--yinying-2',
  '--yinying-3',
  '--yinying-4',
  '--yinying-5',
  '--zhuse',
  '--zhuse-shen',
  '--zhuse-rou',
  '--zhuse-dan',
  '--zhuse-wenben',
  '--zhuse-guangyun',
  '--fuse',
  '--fuse-shen',
  '--fuse-rou',
  '--fuse-dan',
  '--lan-dan',
  '--lan-bian',
  '--qiangdiao',
  '--weixian-di',
  '--weixian-di-hover',
  '--gouxuan-lan-di',
  '--gouxuan-lan-bian',
  '--gouxuan-lan-gou',
  '--gouxuan-fen-di',
  '--gouxuan-fen-bian',
  '--gouxuan-fen-gou',
  '--xieyi-zhidao-wenben',
  '--gundong-tiao-yuanjiao',
]

describe('U4 设计令牌：暮色星恋与奶油粉蓝', () => {
  it('新增原始色阶与语义令牌全部明暗成对声明', () => {
    for (const 令牌 of 成对新令牌) {
      const 位置 = 声明位置(令牌, 块们)
      expect(位置.浅色, `${令牌} 缺浅色声明`).toBe(true)
      expect(位置.深色, `${令牌} 缺深色声明`).toBe(true)
      expect(位置.共用, `${令牌} 不应放在共用 :root`).toBe(false)
    }
  })

  it('深色为暮色星恋（蓝主），浅色为奶油粉蓝（粉主）', () => {
    expect(解析色值('--zhuse', 深).toLowerCase()).toBe('#2751ee')
    expect(解析色值('--zhuse-shen', 深).toLowerCase()).toBe('#0d2ed0')
    expect(解析色值('--zhuse-rou', 深).toLowerCase()).toBe('#76b0ff')
    expect(解析色值('--zhuse-wenben', 深).toLowerCase()).toBe('#ffffff')
    expect(解析色值('--beijing-zhuse', 深).toLowerCase()).toBe('#0a0f24')
    expect(解析色值('--beijing-ciuse', 深).toLowerCase()).toBe('#111834')
    expect(解析色值('--beijing-kaopian', 深).toLowerCase()).toBe('#182142')
    expect(解析色值('--mian-1', 深).toLowerCase()).toBe('#0a0f24')
    expect(解析色值('--mian-3', 深).toLowerCase()).toBe('#182142')
    expect(解析色值('--fen-500', 深).toLowerCase()).toBe('#f26ca7')
    expect(解析色值('--lan-600', 深).toLowerCase()).toBe('#2751ee')

    expect(解析色值('--zhuse', 浅).toLowerCase()).toBe('#c23353')
    expect(解析色值('--zhuse-shen', 浅).toLowerCase()).toBe('#961b2e')
    expect(解析色值('--zhuse-rou', 浅).toLowerCase()).toBe('#3252e8')
    expect(解析色值('--zhuse-wenben', 浅).toLowerCase()).toBe('#ffffff')
    expect(解析色值('--beijing-zhuse', 浅).toLowerCase()).toBe('#fff8f3')
    expect(解析色值('--beijing-ciuse', 浅).toLowerCase()).toBe('#fceff2')
    expect(解析色值('--beijing-kaopian', 浅).toLowerCase()).toBe('#ffffff')
    expect(解析色值('--mian-1', 浅).toLowerCase()).toBe('#fff8f3')
    expect(解析色值('--mian-3', 浅).toLowerCase()).toBe('#ffffff')
    expect(解析色值('--fen-500', 浅).toLowerCase()).toBe('#f58bb0')
    expect(解析色值('--fen-700', 浅).toLowerCase()).toBe('#c23353')
    expect(解析色值('--lan-600', 浅).toLowerCase()).toBe('#3252e8')
  })

  it('强调色为经紫，危险操作红独立于品牌色', () => {
    expect(解析色值('--qiangdiao', 深).toLowerCase()).toBe('#a78bfa')
    expect(解析色值('--qiangdiao', 浅).toLowerCase()).toBe('#8b7cf6')
    expect(解析色值('--weixian-di', 深).toLowerCase()).toBe('#d4292d')
    expect(解析色值('--weixian-di', 浅).toLowerCase()).toBe('#d4292d')
    expect(解析色值('--weixian-di-hover', 深).toLowerCase()).toBe('#b4181c')
    expect(解析色值('--weixian-di-hover', 浅).toLowerCase()).toBe('#b4181c')
  })

  it('三档正文与主按钮白字在明暗两档都达到 WCAG AA 4.5:1', () => {
    for (const { 名, 表 } of 档表) {
      for (const 底 of ['--beijing-zhuse', '--beijing-ciuse', '--beijing-kaopian']) {
        for (const 字 of ['--wenben-zhuse', '--wenben-ciuse', '--wenben-tishi']) {
          const 比 = 对比度(解析色值(字, 表), 解析色值(底, 表))
          expect(比, `${名} ${字} on ${底} = ${比.toFixed(2)}`).toBeGreaterThanOrEqual(4.5)
        }
      }
      for (const 底 of ['--zhuse', '--zhuse-shen', '--fuse-shen', '--weixian-di', '--weixian-di-hover']) {
        const 比 = 对比度(解析色值('--zhuse-wenben', 表), 解析色值(底, 表))
        expect(比, `${名} 白字 on ${底} = ${比.toFixed(2)}`).toBeGreaterThanOrEqual(4.5)
      }
      for (const 字 of ['--chenggong-yanse', '--cuowu-yanse', '--jinggao-yanse']) {
        const 比 = 对比度(解析色值(字, 表), 解析色值('--beijing-kaopian', 表))
        expect(比, `${名} ${字} on 卡 = ${比.toFixed(2)}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('勾选框蓝粉两档底色与勾画对比度达标', () => {
    for (const { 名, 表 } of 档表) {
      const 蓝比 = 对比度(解析色值('--gouxuan-lan-gou', 表), 解析色值('--gouxuan-lan-di', 表))
      expect(蓝比, `${名} 蓝勾对比 ${蓝比.toFixed(2)}`).toBeGreaterThanOrEqual(4.5)
      const 粉比 = 对比度(解析色值('--gouxuan-fen-gou', 表), 解析色值('--gouxuan-fen-di', 表))
      expect(粉比, `${名} 粉勾对比 ${粉比.toFixed(2)}`).toBeGreaterThanOrEqual(4.5)
      expect(解析色值('--gouxuan-lan-di', 表).toLowerCase()).not.toBe(解析色值('--gouxuan-fen-di', 表).toLowerCase())
    }
  })

  it('阴影为五级柔和层叠，不出现 8px 8px 硬投影', () => {
    for (const { 名, 表 } of 档表) {
      const 清单 = ['--yinying-1', '--yinying-2', '--yinying-3', '--yinying-4', '--yinying-5'].map((令牌) => {
        const 值 = 表.get(令牌)
        expect(值, `${名} 缺 ${令牌}`).toBeTruthy()
        expect(值).not.toMatch(/8px\s+8px/)
        return 值 as string
      })
      expect(new Set(清单).size).toBe(5)
    }
  })

  it('全局滚动条令牌 6px 圆角 999、滑块蓝 hover 粉、轨道极轻，明暗互异', () => {
    for (const { 名, 表 } of 档表) {
      expect(表.get('--gundong-tiao-kuan-du')?.trim()).toBe('6px')
      expect(表.get('--gundong-tiao-yuanjiao')?.trim()).toBe('999px')
      const 滑块 = 解析色值('--gundong-tiao-huakuai', 表)
      const 悬停 = 解析色值('--gundong-tiao-huakuai-hover', 表)
      const 轨道 = 解析色值('--gundong-tiao-guidao', 表)
      expect(表.get('--gundong-tiao-beijing')?.trim()).toBe(表.get('--gundong-tiao-huakuai')?.trim())
      expect(表.get('--gundong-tiao-hover')?.trim()).toBe(表.get('--gundong-tiao-huakuai-hover')?.trim())
      expect(透明Alpha(滑块)).toBeGreaterThanOrEqual(0.85)
      expect(透明Alpha(悬停)).toBeGreaterThanOrEqual(0.85)
      expect(透明Alpha(轨道)).toBeLessThanOrEqual(0.2)
      const [滑块红, , 滑块蓝] = 转为RGB(滑块)
      const [悬停红, , 悬停蓝] = 转为RGB(悬停)
      expect(滑块蓝, `${名} 默认滑块应偏蓝`).toBeGreaterThan(滑块红)
      expect(悬停红, `${名} 悬停滑块应偏粉`).toBeGreaterThan(悬停蓝)
    }
    expect(浅.get('--gundong-tiao-huakuai')).not.toBe(深.get('--gundong-tiao-huakuai'))
    expect(浅.get('--gundong-tiao-huakuai-hover')).not.toBe(深.get('--gundong-tiao-huakuai-hover'))
  })

  it('协议规格依赖的暗色变量解析值保持不变', () => {
    expect(解析色值('--wenben-zhuse', 深).toLowerCase()).toBe('#f5f5f7')
    expect(解析色值('--tanchuang-biaoti', 深).toLowerCase()).toBe('#ffffff')
    expect(解析色值('--wen-zi-ci-se', 深).toLowerCase()).toBe('#b0b0b0')
    expect(解析色值('--xieyi-zhidao-wenben', 深).toLowerCase()).toBe('#000000')
    expect(解析色值('--xieyi-zhidao-wenben', 浅).toLowerCase()).toBe('#ffffff')
  })

  it('保留既有受保护令牌：性别四色、焦点环、卡内说明文字、聊天气泡绿', () => {
    expect(深.get('--yemian-di-beijing')?.trim()).toBe('rgba(41, 41, 41, 0.6)')
    expect(浅.get('--yemian-di-beijing')?.trim()).toBe('rgba(245, 245, 245, 0.7)')
    expect(解析色值('--kapian-shuoming-wenben', 深).toLowerCase()).toBe('#ffffff')
    expect(解析色值('--kapian-shuoming-wenben', 浅).toLowerCase()).toBe('#191919')
    expect(解析色值('--xiaoxi-yonghu-beijing', 深).toLowerCase()).toBe('#95ec69')
    expect(解析色值('--xiaoxi-yonghu-beijing', 浅).toLowerCase()).toBe('#95ec69')
    expect(解析色值('--zhuse-wenben', 深).toLowerCase()).toBe('#ffffff')
    expect(浅.get('--jujiao-huan-yanse')?.trim()).toBe('#5a7a94')
    expect(深.get('--jujiao-huan-yanse')?.trim()).toBe('#8eafc5')
    for (const 令牌 of ['--xingbie-nan-1', '--xingbie-nan-2', '--xingbie-nv-1', '--xingbie-nv-2', '--xingbie-zhongxing-1', '--xingbie-zhongxing-2']) {
      expect(深.get(令牌), `深色缺 ${令牌}`).toBeTruthy()
      expect(浅.get(令牌), `浅色缺 ${令牌}`).toBeTruthy()
    }
  })

  it('军师角色色保持 U4 前原值，不随品牌主色改写', () => {
    expect(浅.get('--junshi-zhuse')?.trim()).toBe('#8B6914')
    expect(深.get('--junshi-zhuse')?.trim()).toBe('#d4a843')
    expect(浅.get('--junshi-zhuse-touming')?.trim()).toBe('rgba(212, 165, 116, 0.1)')
    expect(深.get('--junshi-zhuse-touming')?.trim()).toBe('rgba(212, 168, 67, 0.08)')
  })

  it('动效四档仍为 120/180/260/420ms，另增勾选专用 0.5s 令牌', () => {
    const 动效源 = readFileSync(resolve(__dirname, '../styles/动画令牌.css'), 'utf8')
    const 档位 = [...动效源.matchAll(/(--dongxiao-[a-z-]+)\s*:\s*(\d+)ms/g)].map((m) => `${m[1]}:${m[2]}`)
    expect(档位).toEqual(['--dongxiao-kuai:120', '--dongxiao-biaozhun:180', '--dongxiao-man:260', '--dongxiao-te-man:420'])
    expect(动效源).toMatch(/--gouxuan-dongxiao\s*:\s*500ms\s*;/)
    const 令牌源 = readFileSync(resolve(__dirname, '../styles/设计令牌.css'), 'utf8')
    expect(令牌源).toMatch(/--quxian-tan-chu\s*:\s*cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\)/)
    expect(令牌源).toMatch(/--quxian-biao-zhun\s*:\s*cubic-bezier\(0\.4,\s*0,\s*0\.2,\s*1\)/)
  })
})

