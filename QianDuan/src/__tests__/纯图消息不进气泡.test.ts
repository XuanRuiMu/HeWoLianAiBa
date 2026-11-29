import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { shiChunTuXiaoXi, shiXuYaoKuaiXuanRan } from '@/utils/消息内容块'
import type { 消息 } from '@/types/类型定义'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')

function 造消息(kuai: Array<Record<string, unknown>>, 附加: Partial<消息> = {}): 消息 {
  return {
    id: 'm-1',
    lei_xing: 'tuPian',
    fa_song_zhe_lei_xing: 'jiaose',
    shi_jian_chuo: Date.now(),
    nei_rong: '',
    nei_rong_kuai: kuai,
    ...附加,
  } as unknown as 消息
}

const 图 = { lei_xing: 'tupian', mei_ti_id: '11111111-1111-1111-1111-111111111111', mei_ti_url: 'blob:x' }
const 字 = (nei_rong: string) => ({ lei_xing: 'wenzi', nei_rong })

describe('纯图消息不进气泡', () => {
  it('只有图片块的消息判定为纯图', () => {
    expect(shiChunTuXiaoXi(造消息([图]))).toBe(true)
  })

  it('两个图片块仍是纯图', () => {
    expect(shiChunTuXiaoXi(造消息([图, { ...图, mei_ti_id: '22222222-2222-2222-2222-222222222222' }]))).toBe(true)
  })

  it('图 + 文字不是纯图，仍走气泡', () => {
    expect(shiChunTuXiaoXi(造消息([图, 字('你看这个')]))).toBe(false)
  })

  it('只有空白文字块仍视为纯图', () => {
    expect(shiChunTuXiaoXi(造消息([图, 字('   ')]))).toBe(true)
    expect(shiChunTuXiaoXi(造消息([图, 字('')]))).toBe(true)
  })

  it('纯文字消息不是纯图', () => {
    expect(shiChunTuXiaoXi(造消息([字('在吗')], { lei_xing: 'wenben' }))).toBe(false)
  })

  it('纯图消息依旧需要块渲染，两个判定不冲突', () => {
    const 纯图 = 造消息([图])
    expect(shiXuYaoKuaiXuanRan(纯图)).toBe(true)
    expect(shiChunTuXiaoXi(纯图)).toBe(true)
  })

  it('聊天页与好友页都按纯图判定跳过气泡容器', () => {
    const 聊天页 = 读('views/聊天页面.vue')
    const 好友页 = 读('views/好友聊天.vue')
    for (const 页 of [聊天页, 好友页]) {
      expect(页).toContain('shiChunTuXiaoXi')
      expect(页).toMatch(/v-if="shiChunTuXiaoXi[^"]*"[\s\S]{0,400}?<QiPaoRongQi v-else/)
    }
  })

  it('纯图外壳有自己的宽度档，裸图不会突破图片上限', () => {
    const 行 = 读('components/聊天/消息行.vue')
    expect(行).toContain('.qipao-waike.chun-tu-waike {')
    const 块 = 行.slice(行.indexOf('.qipao-waike.chun-tu-waike {'), 行.indexOf('}', 行.indexOf('.qipao-waike.chun-tu-waike {')))
    expect(块).toContain('max-width: var(--xiaoxi-qipao-zuidakuan-tupian)')
    expect(块).toContain('background: transparent')
  })

  it('独立图片消息的 tupian-waike 分支与档位保留，不误删活代码', () => {
    const 聊天页 = 读('views/聊天页面.vue')
    expect(聊天页).toContain("return 'tupian-waike'")
    expect(聊天页).toContain("return 'biaoqingbao-waike'")
    const 行 = 读('components/聊天/消息行.vue')
    expect(行).toContain('.qipao-waike.tupian-waike {')
  })
})
