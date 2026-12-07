import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import 载入页 from '@/components/载入页.vue'
import { fanYi, huoQuFanYi } from '@/config/翻译表'

const 根 = resolve(__dirname, '..')
const 读源 = (相对: string): string =>
  readFileSync(resolve(根, 相对), 'utf8').replace(/\r\n/g, '\n')
const 载入页源 = 读源('components/载入页.vue')
const 添加微信源 = 读源('views/添加微信.vue')
const 载入聊天源 = 读源('views/载入聊天.vue')

function 取样式(源: string): string {
  return [...源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
    .map((匹) => 匹[1])
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
}

function 取规则(样式: string, 选择器: string): string {
  return new RegExp(`${选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(样式)?.[1] ?? ''
}

const 载入样式 = 取样式(载入页源)

afterEach(() => {
  document.body.innerHTML = ''
})

function 建壳(): HTMLDivElement {
  const 壳 = document.createElement('div')
  壳.className = 'app-rongqi'
  document.body.appendChild(壳)
  return 壳
}

function 建页(覆盖: Record<string, unknown> = {}) {
  return mount(载入页, {
    props: {
      changJing: 'puTong',
      touXiang: null,
      moRenZi: '?',
      biaoTi: '微信昵称',
      quWeiYu: '正在打开手机...',
      jinDu: 40,
      ...覆盖,
    },
  })
}

describe('FP-04 载入框结束条件三行：文案走翻译表', () => {
  it('翻译表提供标题与两条条件，逐行文本与需求原文一致', () => {
    expect(huoQuFanYi('zaiRuLiaoTian', 'jieShuBiaoTi')).toBe('本游戏结束的条件为：')
    expect(fanYi.zaiRuLiaoTian.jieShuTiaoJian).toEqual([
      '和对象在合适的时机表白或接受表白',
      '或是识别出渣型对象并说出互删',
    ])
  })

  it('说明块位于进度与趣味语之后，三行逐条渲染且不改卡片在流子节点', () => {
    const 壳 = 建壳()
    const 包 = 建页({
      jieShuBiaoTi: huoQuFanYi('zaiRuLiaoTian', 'jieShuBiaoTi'),
      jieShuTiaoJian: fanYi.zaiRuLiaoTian.jieShuTiaoJian,
    })
    const 卡 = 壳.querySelector('.zairu-kaPian') as HTMLElement
    expect(卡).not.toBeNull()
    expect(Array.from(卡.children).map((子) => (子 as HTMLElement).className)).toEqual([
      'zairu-touxiang-wei',
      'zairu-mingcheng-wei',
      'zairu-zhuangtai',
    ])
    const 说明 = 卡.querySelector('.zairu-jieshu') as HTMLElement
    expect(说明).not.toBeNull()
    expect(说明.previousElementSibling?.className).toBe('zairu-tishi')
    expect(Array.from(说明.querySelectorAll('.zairu-jieshu-hang')).map((行) => 行.textContent)).toEqual([
      '本游戏结束的条件为：',
      '和对象在合适的时机表白或接受表白',
      '或是识别出渣型对象并说出互删',
    ])
    包.unmount()
  })

  it('不传说明的入口保持原结构，不出现说明块', () => {
    const 壳 = 建壳()
    const 包 = 建页()
    expect(壳.querySelector('.zairu-jieshu')).toBeNull()
    expect(卡子级(壳)).toEqual(['zairu-touxiang-wei', 'zairu-mingcheng-wei', 'zairu-zhuangtai'])
    包.unmount()
  })

  it('只有产生 AI 对象的添加微信链路传入说明，找回回忆不传', () => {
    expect(添加微信源).toContain(':jie-shu-biao-ti="fanYi.zaiRuLiaoTian.jieShuBiaoTi"')
    expect(添加微信源).toContain(':jie-shu-tiao-jian="fanYi.zaiRuLiaoTian.jieShuTiaoJian"')
    expect(载入聊天源).not.toContain('jie-shu-')
    expect(载入页源).toContain('jieShuBiaoTi?: string')
    expect(载入页源).toContain('jieShuTiaoJian?: readonly string[]')
  })

  it('说明块与既有说明同字号、定行高、占满卡宽，窄屏不撑高换行', () => {
    const 块 = 取规则(载入样式, '.zairu-jieshu')
    expect(块).toContain('width: 100%')
    expect(块).toContain('flex: none')
    const 行 = 取规则(载入样式, '.zairu-jieshu-hang')
    expect(行).toContain('font-size: 13px')
    expect(行).toContain('line-height: calc(var(--jiange-zhong) + var(--jiange-2))')
    expect(行).toContain('color: var(--wenben-ciuse)')
    expect(行).toContain('overflow-wrap: anywhere')
    expect(行).not.toContain('white-space: nowrap')
    expect(行).not.toContain('text-overflow: ellipsis')
  })
})

function 卡子级(壳: HTMLElement): string[] {
  const 卡 = 壳.querySelector('.zairu-kaPian') as HTMLElement
  return Array.from(卡.children).map((子) => (子 as HTMLElement).className)
}
