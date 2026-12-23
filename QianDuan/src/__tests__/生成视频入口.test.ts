import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import 更多面板 from '@/components/聊天/更多面板.vue'
import { 使用聊天仓库 } from '@/stores/聊天'
import { qingQiuShengChengShiPin } from '@/api/聊天'
import type { 消息 } from '@/types/类型定义'

const { 套接字处理器 } = vi.hoisted(() => ({ 套接字处理器: new Map<string, (shuJu: unknown) => void>() }))

vi.mock('socket.io-client', () => ({
  io: () => ({
    connected: false,
    on: (shiJian: string, chuLi: (shuJu: unknown) => void) => {
      套接字处理器.set(shiJian, chuLi)
    },
    emit: () => undefined,
    disconnect: () => undefined,
    removeAllListeners: () => undefined,
    io: { on: () => undefined },
  }),
}))

vi.mock('@/api/聊天', async (yuanShi) => {
  const 实际 = await yuanShi<typeof import('@/api/聊天')>()
  return {
    ...实际,
    qingQiuShengChengShiPin: vi.fn(),
  }
})

function 视频消息(fuGai: Partial<消息> = {}): 消息 {
  return {
    id: 'shi-pin-1',
    hui_hua_id: 'hui-1',
    fa_song_zhe_id: 'jue-se-1',
    fa_song_zhe_lei_xing: 'jiaose',
    nei_rong: '傍晚的海边',
    lei_xing: 'wenJian',
    mei_ti_id: 'mei-ti-1',
    mei_ti_url: '/api/媒体/abc',
    mei_ti_yuan_shi_wen_jian_ming: 'shengcheng-1.mp4',
    shi_jian_chuo: Date.now(),
    yi_du: true,
    ...fuGai,
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  sessionStorage.clear()
  套接字处理器.clear()
  vi.clearAllMocks()
})

describe('更多面板生成视频入口', () => {
  it('入口有生成视频，点开有 prompt、时长 2~6 秒与比例选项，提交发出事件', async () => {
    const 面板 = mount(更多面板, { props: { zhanKai: true } })
    const ruKou = 面板.findAll('.gengduo-rukou')
    expect(ruKou).toHaveLength(4)
    expect(ruKou.map((anNiu) => anNiu.text())).toContain('生成视频')
    await ruKou[3].trigger('click')
    const shuRu = 面板.find('.shengcheng-xuqiu')
    expect(shuRu.exists()).toBe(true)
    const xuanZe = 面板.findAll('.shipin-canshu-xuan')
    expect(xuanZe).toHaveLength(2)
    const shiChangZhi = xuanZe[0].findAll('option').map((xiang) => xiang.text())
    expect(shiChangZhi).toEqual(['2秒', '3秒', '4秒', '5秒', '6秒'])
    expect((xuanZe[0].element as HTMLSelectElement).value).toBe('5')
    const biLiZhi = xuanZe[1].findAll('option').map((xiang) => xiang.text())
    expect(biLiZhi).toEqual(['横屏16:9', '竖屏9:16', '方形1:1'])
    await shuRu.setValue('傍晚的海边')
    await xuanZe[0].setValue('6')
    await xuanZe[1].setValue('9:16')
    await 面板.find('.shengcheng-kaishi').trigger('click')
    expect(面板.emitted('sheng-cheng-shi-pin')?.[0]).toEqual([
      { tiShiCi: '傍晚的海边', shiChang: 6, biLi: '9:16' },
    ])
  })

  it('生成中按钮禁用并显示生成中状态，返回与收起复位', async () => {
    const 面板 = mount(更多面板, {
      props: { zhanKai: true, shiPinShengChengZhong: true },
    })
    await 面板.findAll('.gengduo-rukou')[3].trigger('click')
    const anNiu = 面板.find('.shengcheng-kaishi')
    expect(anNiu.attributes('disabled')).toBeDefined()
    expect(anNiu.text()).toBe('视频生成中……')
    expect(面板.find('.shipin-zhuangtai').text()).toContain('大约需要1分钟')
    await 面板.find('.shengcheng-fanhui').trigger('click')
    expect(面板.findAll('.gengduo-rukou')).toHaveLength(4)
    await 面板.findAll('.gengduo-rukou')[3].trigger('click')
    await 面板.setProps({ zhanKai: false })
    await 面板.setProps({ zhanKai: true })
    expect(面板.findAll('.gengduo-rukou')).toHaveLength(4)
  })
})

describe('聊天仓库视频生成状态', () => {
  it('受理后进入生成中，重复提交被拦截；视频消息到达后清除状态', async () => {
    vi.mocked(qingQiuShengChengShiPin).mockResolvedValue({ task_id: 'task-1', zhuang_tai: 'PENDING' })
    const 仓库 = 使用聊天仓库()
    仓库.dangQianHuiHuaId = 'hui-1'
    仓库.lianJieSocket('hui-1')
    const chengGong = await 仓库.shengChengShiPin({ tiShiCi: '傍晚的海边', shiChang: 5, biLi: '9:16' })
    expect(chengGong).toBe(true)
    expect(仓库.shiPinShengChengZhong).toBe(true)
    expect(qingQiuShengChengShiPin).toHaveBeenCalledWith('hui-1', {
      prompt: '傍晚的海边',
      duration: 5,
      ratio: '9:16',
    })
    const chongFu = await 仓库.shengChengShiPin({ tiShiCi: '再来一条' })
    expect(chongFu).toBe(false)
    expect(qingQiuShengChengShiPin).toHaveBeenCalledTimes(1)
    expect(仓库.cuoWuXinXi).toContain('视频生成中')
    套接字处理器.get('角色回复')?.({ 角色ID: 'hui-1', 消息列表: [视频消息()] })
    expect(仓库.shiPinShengChengZhong).toBe(false)
    expect(仓库.xiaoXiLieBiao.some((xiaoXi) => xiaoXi.id === 'shi-pin-1')).toBe(true)
  })

  it('收到视频生成失败事件：退出生成中、提示失败并追加系统消息', async () => {
    vi.mocked(qingQiuShengChengShiPin).mockResolvedValue({ task_id: 'task-1', zhuang_tai: 'PENDING' })
    const 仓库 = 使用聊天仓库()
    仓库.dangQianHuiHuaId = 'hui-1'
    仓库.lianJieSocket('hui-1')
    await 仓库.shengChengShiPin({ tiShiCi: '傍晚的海边' })
    expect(仓库.shiPinShengChengZhong).toBe(true)
    套接字处理器.get('视频生成失败')?.({ 角色ID: 'hui-1', ti_shi: '这次视频生成等太久了，请稍后重试' })
    expect(仓库.shiPinShengChengZhong).toBe(false)
    expect(仓库.cuoWuXinXi).toBe('这次视频生成等太久了，请稍后重试')
    expect(仓库.xiaoXiLieBiao.some((xiaoXi) => xiaoXi.lei_xing === 'xitong' && xiaoXi.nei_rong.includes('等太久'))).toBe(true)
  })

  it('空描述在前端拦截，后端拒绝时展示后端提示并退出生成中', async () => {
    const 仓库 = 使用聊天仓库()
    仓库.dangQianHuiHuaId = 'hui-1'
    const kong = await 仓库.shengChengShiPin({ tiShiCi: '   ' })
    expect(kong).toBe(false)
    expect(仓库.cuoWuXinXi).toBe('先说说想生成什么画面吧')
    expect(qingQiuShengChengShiPin).not.toHaveBeenCalled()
    vi.mocked(qingQiuShengChengShiPin).mockRejectedValueOnce({
      response: { data: { ti_shi: '今日生成额度已用完，明天再试' } },
    })
    const juJue = await 仓库.shengChengShiPin({ tiShiCi: '傍晚的海边' })
    expect(juJue).toBe(false)
    expect(仓库.shiPinShengChengZhong).toBe(false)
    expect(仓库.cuoWuXinXi).toBe('今日生成额度已用完，明天再试')
  })
})
