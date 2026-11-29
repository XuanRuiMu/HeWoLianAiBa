import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ref } from 'vue'
import { use长按菜单, type CaiDanXiaoXi } from '@/composables/use长按菜单'

interface 造消息参数 {
  id?: string
  nei_rong?: string
  lei_xing?: string
  fa_song_zhe_lei_xing?: string
  shi_jian_chuo?: number
}

function 造消息(参数: 造消息参数 = {}): CaiDanXiaoXi {
  return {
    id: 参数.id ?? 'x-1',
    nei_rong: 参数.nei_rong ?? '整条气泡文本',
    lei_xing: 参数.lei_xing ?? 'wenben',
    fa_song_zhe_lei_xing: 参数.fa_song_zhe_lei_xing ?? 'jiaose',
    shi_jian_chuo: 参数.shi_jian_chuo ?? Date.now() - 10_000_000,
  }
}

function 建行(文本: string): HTMLElement {
  const 行 = document.createElement('div')
  行.className = 'xiaoxi-xiangmu jiaose-xiaoxi'
  const 气泡 = document.createElement('div')
  气泡.className = 'qipao-waike'
  const 内容 = document.createElement('div')
  内容.className = 'qipao-neirong'
  内容.textContent = 文本
  气泡.appendChild(内容)
  行.appendChild(气泡)
  document.body.appendChild(行)
  return 行
}

function 选区内(节点: Node, 起: number, 止: number): void {
  const 选区 = window.getSelection()
  if (!选区) throw new Error('无选区能力')
  const 范围 = document.createRange()
  const 文本 = 节点.firstChild
  if (!文本) throw new Error('无文本节点')
  范围.setStart(文本, 起)
  范围.setEnd(文本, 止)
  选区.removeAllRanges()
  选区.addRange(范围)
}

function 收选区(): void {
  window.getSelection()?.removeAllRanges()
}

function 右键(目标: Node, x = 200, y = 100): MouseEvent {
  const 事 = new MouseEvent('contextmenu', { bubbles: true, clientX: x, clientY: y })
  Object.defineProperty(事, 'target', { value: 目标 })
  return 事
}

function 挂菜单(收: string[]): ReturnType<typeof use长按菜单> {
  return use长按菜单({
    dangQianShiJian: ref(Date.now()),
    cheHuiXiaoXi: async () => undefined,
    xiaoZhunShiJian: () => Date.now(),
    fuZhiWenBen: async (文: string) => {
      收.push(文)
      return true
    },
  })
}

describe('右键复制取选区文本', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  afterEach(() => {
    收选区()
    document.body.innerHTML = ''
  })

  it('未选中任何文字时复制整条气泡文本', async () => {
    const 行 = 建行('整条气泡文本')
    收选区()
    const 收: string[] = []
    const 菜单 = 挂菜单(收)
    菜单.daKaiCaiDan(造消息(), 右键(行.querySelector('.qipao-neirong')!))
    await 菜单.zhiXingCaiDanXiang('fuZhi')
    expect(收).toEqual(['整条气泡文本'])
  })

  it('选中片段时只复制片段，不复制整条', async () => {
    const 行 = 建行('整条气泡文本')
    const 内容 = 行.querySelector('.qipao-neirong')!
    选区内(内容, 2, 4)
    const 收: string[] = []
    const 菜单 = 挂菜单(收)
    菜单.daKaiCaiDan(造消息(), 右键(内容))
    await 菜单.zhiXingCaiDanXiang('fuZhi')
    expect(收).toEqual(['气泡'])
  })

  it('选区落在另一条消息里时不串到本条，回落整条文本', async () => {
    const 本条 = 建行('本条文本')
    const 别条 = 建行('别条文本')
    选区内(别条.querySelector('.qipao-neirong')!, 0, 2)
    const 收: string[] = []
    const 菜单 = 挂菜单(收)
    菜单.daKaiCaiDan(造消息({ nei_rong: '本条文本' }), 右键(本条.querySelector('.qipao-neirong')!))
    await 菜单.zhiXingCaiDanXiang('fuZhi')
    expect(收).toEqual(['本条文本'])
  })

  it('连续两次打开菜单时按当次选区重算，不继承上一次片段', async () => {
    const 行 = 建行('整条气泡文本')
    const 内容 = 行.querySelector('.qipao-neirong')!
    const 收: string[] = []
    const 菜单 = 挂菜单(收)
    选区内(内容, 0, 2)
    菜单.daKaiCaiDan(造消息(), 右键(内容))
    await 菜单.zhiXingCaiDanXiang('fuZhi')
    收选区()
    菜单.daKaiCaiDan(造消息(), 右键(内容))
    await 菜单.zhiXingCaiDanXiang('fuZhi')
    expect(收).toEqual(['整条', '整条气泡文本'])
  })

  it('纯空白选区视为未选中，回落整条文本', async () => {
    const 行 = 建行('a b')
    const 内容 = 行.querySelector('.qipao-neirong')!
    选区内(内容, 1, 2)
    const 收: string[] = []
    const 菜单 = 挂菜单(收)
    菜单.daKaiCaiDan(造消息({ nei_rong: 'a b' }), 右键(内容))
    await 菜单.zhiXingCaiDanXiang('fuZhi')
    expect(收).toEqual(['a b'])
  })

  it('关闭菜单后再开（选区已撤销）不残留上一次片段', async () => {
    const 行 = 建行('整条气泡文本')
    const 内容 = 行.querySelector('.qipao-neirong')!
    const 收: string[] = []
    const 菜单 = 挂菜单(收)
    选区内(内容, 0, 2)
    菜单.daKaiCaiDan(造消息(), 右键(内容))
    菜单.guanBiCaiDan()
    收选区()
    菜单.daKaiCaiDan(造消息(), 右键(内容))
    await 菜单.zhiXingCaiDanXiang('fuZhi')
    expect(收).toEqual(['整条气泡文本'])
  })

  it('触摸长按也读选区，与右键同源', async () => {
    const 行 = 建行('整条气泡文本')
    const 内容 = 行.querySelector('.qipao-neirong')!
    const 收: string[] = []
    const 菜单 = 挂菜单(收)
    选区内(内容, 2, 4)
    const 触 = new Event('touchstart', { bubbles: true })
    Object.defineProperty(触, 'target', { value: 内容 })
    Object.defineProperty(触, 'touches', {
      value: [{ clientX: 100, clientY: 100 }],
    })
    菜单.chuMoKaiShi(造消息(), 触 as unknown as TouchEvent)
    await new Promise((决) => setTimeout(决, 700))
    await 菜单.zhiXingCaiDanXiang('fuZhi')
    expect(收).toEqual(['气泡'])
  })
})
