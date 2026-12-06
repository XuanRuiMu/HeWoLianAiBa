import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// 需求1 契约：头像上传任务归设置仓库所有，不挂在页面组件上。
// 页面卸载后任务照常完成并写回地址；失败时前进度不变、旧头像保留。
const 上传结果 = { jieGuo: '' as string | Error }

vi.mock('@/api/资料', async () => {
  const zhenShi = await vi.importActual<typeof import('@/api/资料')>('@/api/资料')
  return {
    ...zhenShi,
    shangChuanTouXiang: vi.fn(async () => {
      if (上传结果.jieGuo instanceof Error) throw 上传结果.jieGuo
      return 上传结果.jieGuo
    }),
  }
})

vi.mock('@/utils/图片压缩', async () => {
  const zhenShi = await vi.importActual<typeof import('@/utils/图片压缩')>('@/utils/图片压缩')
  return {
    ...zhenShi,
    yaSuoTouXiangZhiYuSuan: vi.fn(async (wenJian: Blob) => wenJian),
  }
})

import { 使用用户设置仓库 } from '@/stores/用户设置'

afterEach(() => {
  vi.clearAllMocks()
})

describe('头像静默上传', () => {
  it('上传成功后写入仓库头像，过程态随任务结束复位', async () => {
    setActivePinia(createPinia())
    上传结果.jieGuo = '/api/媒体/abc?u=1&s=2&t=3&e=4'
    const cang = 使用用户设置仓库()
    const renWu = cang.shangChuanTouXiangQingQiu(new Blob(['x'], { type: 'image/png' }))
    expect(cang.touXiangShangChuanZhong).toBe(true)
    const jieGuo = await renWu
    expect(jieGuo).toBe(true)
    expect(cang.touXiang).toBe('/api/媒体/abc?u=1&s=2&t=3&e=4')
    expect(cang.touXiangShangChuanZhong).toBe(false)
    expect(cang.touXiangShangChuanShiBai).toBe(false)
  })

  it('失败时旧头像保留，只置失败标记', async () => {
    setActivePinia(createPinia())
    const cang = 使用用户设置仓库()
    cang.touXiang = '/api/媒体/jiu?u=1&s=2&t=3&e=4'
    上传结果.jieGuo = new Error('shangChuanShiBai')
    const jieGuo = await cang.shangChuanTouXiangQingQiu(new Blob(['x'], { type: 'image/png' }))
    expect(jieGuo).toBe(false)
    expect(cang.touXiang).toBe('/api/媒体/jiu?u=1&s=2&t=3&e=4')
    expect(cang.touXiangShangChuanZhong).toBe(false)
    expect(cang.touXiangShangChuanShiBai).toBe(true)
  })

  it('同一时间只跑一个上传任务', async () => {
    setActivePinia(createPinia())
    上传结果.jieGuo = '/api/媒体/abc?u=1&s=2&t=3&e=4'
    const cang = 使用用户设置仓库()
    const diYi = cang.shangChuanTouXiangQingQiu(new Blob(['x'], { type: 'image/png' }))
    const diEr = await cang.shangChuanTouXiangQingQiu(new Blob(['y'], { type: 'image/png' }))
    expect(diEr).toBe(false)
    expect(await diYi).toBe(true)
  })
})
