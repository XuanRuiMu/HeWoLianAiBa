import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import type { WoDeFanKuiXiang, 用户 } from '@/types/类型定义'

const { moLuYou, fankuiApiJia } = vi.hoisted(() => {
  const luYouHanShu = {
    useRoute: vi.fn(),
    useRouter: vi.fn(),
    createWebHistory: vi.fn(() => ({})),
    createRouter: vi.fn(() => ({
      beforeEach: vi.fn(),
      onError: vi.fn(),
      push: vi.fn(async () => {}),
      replace: vi.fn(async () => {}),
    })),
    RouterLink: { name: 'RouterLink', render: () => null },
  }
  const jieKouJia = {
    tiJiaoFanKui: vi.fn(),
    huoQuWoDeFanKui: vi.fn(),
    cheHuiWoDeFanKui: vi.fn(),
    biaoJiFanKuiHuiFuYiDu: vi.fn(),
  }
  return { moLuYou: luYouHanShu, fankuiApiJia: jieKouJia }
})

vi.mock('vue-router', () => moLuYou)
vi.mock('@/api/意见反馈', () => fankuiApiJia)

import 反馈弹窗 from '@/components/意见反馈/反馈弹窗.vue'
import { 使用反馈仓库 } from '@/stores/反馈'
import { 使用用户仓库 } from '@/stores/用户'
import { QianTaiDaiMa } from '@/config/前台错误码'
import { chuangJianQianTaiCuoWu } from '@/utils/前台错误'

const FanKuiId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

function jiaYongHu(): 用户 {
  return {
    id: 'u-1',
    shou_ji_hao: '13800000000',
    yong_hu_ming: 'ceshi',
    ni_cheng: '测试用户',
  } as unknown as 用户
}

function jiaXiang(zhi: Partial<WoDeFanKuiXiang> = {}): WoDeFanKuiXiang {
  return {
    id: FanKuiId,
    fen_lei: 'qiTa',
    zhuang_tai: 'xinJian',
    zheng_wen_zhai_yao: '这是一条还没被处理的反馈',
    guan_li_bei_zhu: null,
    hui_fu_shi_jian: null,
    hui_fu_tong_zhi_id: null,
    hui_fu_wei_du: false,
    chuang_jian_shi_jian: '2026-12-01T02:00:00.000Z',
    ...zhi,
  }
}

async function daKaiWoDe(xiangs: WoDeFanKuiXiang[]) {
  setActivePinia(createPinia())
  moLuYou.useRoute.mockReturnValue({ name: 'zhuJieMian', fullPath: '/zhuJieMian' })
  moLuYou.useRouter.mockReturnValue({ push: vi.fn() })
  const wrapper = mount(反馈弹窗, {
    global: { stubs: { teleport: true } },
    attachTo: document.body,
  })
  使用用户仓库().dangQianYongHu = jiaYongHu()
  const 反馈仓库 = 使用反馈仓库()
  反馈仓库.daKaiFanKui()
  await nextTick()
  await nextTick()
  fankuiApiJia.huoQuWoDeFanKui.mockResolvedValue({ lie_biao: xiangs, hai_you_geng_duo: false })
  await wrapper.find('[data-testid="fankui-tab-wode"]').trigger('click')
  await flushPromises()
  return { wrapper, 反馈仓库 }
}

beforeEach(() => {
  moLuYou.useRoute.mockReset()
  moLuYou.useRouter.mockReset()
  fankuiApiJia.huoQuWoDeFanKui.mockReset()
  fankuiApiJia.cheHuiWoDeFanKui.mockReset()
  fankuiApiJia.biaoJiFanKuiHuiFuYiDu.mockReset()
  document.body.innerHTML = ''
})

describe('我的反馈展示管理员回复', () => {
  it('回复内容、回复时间与新回复标记同时展示', async () => {
    const { wrapper } = await daKaiWoDe([
      jiaXiang({
        zhuang_tai: 'yiJieJue',
        guan_li_bei_zhu: '这个问题已经在最新版本里修好了',
        hui_fu_shi_jian: '2026-12-03T02:30:00.000Z',
        hui_fu_tong_zhi_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        hui_fu_wei_du: true,
      }),
    ])
    const huifu = wrapper.find(`[data-testid="fankui-wode-huifu-${FanKuiId}"]`)
    expect(huifu.exists()).toBe(true)
    expect(huifu.text()).toContain('这个问题已经在最新版本里修好了')
    expect(huifu.text()).toContain('12/3')
    expect(wrapper.find(`[data-testid="fankui-wode-huifu-yidu-${FanKuiId}"]`).exists()).toBe(true)
    expect(wrapper.find('[data-testid="fankui-wode-xinhuifu"]').exists()).toBe(true)
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-${FanKuiId}"]`).exists()).toBe(false)
    wrapper.unmount()
  })

  it('切回我的反馈时重新拉取，能看见刚到的回复', async () => {
    const { wrapper } = await daKaiWoDe([jiaXiang()])
    fankuiApiJia.huoQuWoDeFanKui.mockClear()
    fankuiApiJia.huoQuWoDeFanKui.mockResolvedValue({
      lie_biao: [
        jiaXiang({
          zhuang_tai: 'yiJieJue',
          guan_li_bei_zhu: '刚刚回复的内容',
          hui_fu_shi_jian: '2026-12-04T07:40:00.000Z',
          hui_fu_wei_du: true,
        }),
      ],
      hai_you_geng_duo: false,
    })
    await wrapper.find('[data-testid="fankui-tab-tijiao"]').trigger('click')
    await wrapper.find('[data-testid="fankui-tab-wode"]').trigger('click')
    await flushPromises()
    expect(fankuiApiJia.huoQuWoDeFanKui).toHaveBeenCalledTimes(1)
    expect(wrapper.find('[data-testid="fankui-wode-xinhuifu"]').exists()).toBe(true)
    expect(wrapper.find(`[data-testid="fankui-wode-huifu-${FanKuiId}"]`).text()).toContain('刚刚回复的内容')
    wrapper.unmount()
  })

  it('点开回复后调已读接口并清掉新回复标记', async () => {
    fankuiApiJia.biaoJiFanKuiHuiFuYiDu.mockResolvedValue(undefined)
    const { wrapper, 反馈仓库 } = await daKaiWoDe([
      jiaXiang({
        zhuang_tai: 'yiJieJue',
        guan_li_bei_zhu: '已经处理完了',
        hui_fu_shi_jian: '2026-12-03T02:30:00.000Z',
        hui_fu_tong_zhi_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        hui_fu_wei_du: true,
      }),
    ])
    await wrapper.find(`[data-testid="fankui-wode-huifu-${FanKuiId}"]`).trigger('click')
    await flushPromises()
    expect(fankuiApiJia.biaoJiFanKuiHuiFuYiDu).toHaveBeenCalledWith(FanKuiId)
    expect(反馈仓库.woDeLieBiao[0].hui_fu_wei_du).toBe(false)
    expect(wrapper.find('[data-testid="fankui-wode-xinhuifu"]').exists()).toBe(false)
    expect(wrapper.find(`[data-testid="fankui-wode-huifu-yidu-${FanKuiId}"]`).exists()).toBe(false)
    wrapper.unmount()
  })

  it('已读接口失败时保留未读状态并提示', async () => {
    fankuiApiJia.biaoJiFanKuiHuiFuYiDu.mockRejectedValue(new Error('接口炸了'))
    const { wrapper, 反馈仓库 } = await daKaiWoDe([
      jiaXiang({
        zhuang_tai: 'yiJieJue',
        guan_li_bei_zhu: '已经处理完了',
        hui_fu_wei_du: true,
      }),
    ])
    await wrapper.find(`[data-testid="fankui-wode-huifu-yidu-${FanKuiId}"]`).trigger('click')
    await flushPromises()
    expect(反馈仓库.woDeLieBiao[0].hui_fu_wei_du).toBe(true)
    expect(wrapper.find(`[data-testid="fankui-wode-caozuo-cuowu-${FanKuiId}"]`).exists()).toBe(true)
    wrapper.unmount()
  })
})

describe('撤回我的反馈', () => {
  it('待处理反馈提供撤回入口，已撤销与已回复的不提供', async () => {
    const yiChuLiId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
    const yiCheHuiId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
    const { wrapper } = await daKaiWoDe([
      jiaXiang(),
      jiaXiang({ id: yiChuLiId, zhuang_tai: 'yiJieJue', guan_li_bei_zhu: '处理完了' }),
      jiaXiang({ id: yiCheHuiId, zhuang_tai: 'yiCheHui' }),
    ])
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-${FanKuiId}"]`).exists()).toBe(true)
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-${yiChuLiId}"]`).exists()).toBe(false)
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-${yiCheHuiId}"]`).exists()).toBe(false)
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-tishi-${yiCheHuiId}"]`).exists()).toBe(true)
    wrapper.unmount()
  })

  it('点撤回先出二次确认，取消不发请求', async () => {
    const { wrapper } = await daKaiWoDe([jiaXiang()])
    await wrapper.find(`[data-testid="fankui-wode-chehui-${FanKuiId}"]`).trigger('click')
    await nextTick()
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-queren-${FanKuiId}"]`).exists()).toBe(true)
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-queren-${FanKuiId}"]`).text()).toContain(
      '撤回后管理员将不再处理',
    )
    await wrapper.find(`[data-testid="fankui-wode-chehui-quxiao-${FanKuiId}"]`).trigger('click')
    await nextTick()
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-queren-${FanKuiId}"]`).exists()).toBe(false)
    expect(fankuiApiJia.cheHuiWoDeFanKui).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('确认撤回后列表即时变成已撤回', async () => {
    fankuiApiJia.cheHuiWoDeFanKui.mockResolvedValue(jiaXiang({ zhuang_tai: 'yiCheHui' }))
    const { wrapper, 反馈仓库 } = await daKaiWoDe([jiaXiang()])
    await wrapper.find(`[data-testid="fankui-wode-chehui-${FanKuiId}"]`).trigger('click')
    await nextTick()
    await wrapper.find(`[data-testid="fankui-wode-chehui-queding-${FanKuiId}"]`).trigger('click')
    await flushPromises()
    expect(fankuiApiJia.cheHuiWoDeFanKui).toHaveBeenCalledWith(FanKuiId)
    expect(反馈仓库.woDeLieBiao[0].zhuang_tai).toBe('yiCheHui')
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-tishi-${FanKuiId}"]`).exists()).toBe(true)
    expect(wrapper.find(`[data-testid="fankui-wode-chehui-${FanKuiId}"]`).exists()).toBe(false)
    expect(wrapper.find(`[data-testid="fankui-wode-${FanKuiId}"]`).text()).toContain('已撤回')
    wrapper.unmount()
  })

  it('已被管理员处理时给出明确提示', async () => {
    fankuiApiJia.cheHuiWoDeFanKui.mockRejectedValue(
      chuangJianQianTaiCuoWu({ code: QianTaiDaiMa.RESOURCE_CONFLICT, httpStatus: 409 }),
    )
    const { wrapper, 反馈仓库 } = await daKaiWoDe([jiaXiang()])
    await wrapper.find(`[data-testid="fankui-wode-chehui-${FanKuiId}"]`).trigger('click')
    await nextTick()
    await wrapper.find(`[data-testid="fankui-wode-chehui-queding-${FanKuiId}"]`).trigger('click')
    await flushPromises()
    const cuoWu = wrapper.find(`[data-testid="fankui-wode-caozuo-cuowu-${FanKuiId}"]`)
    expect(cuoWu.exists()).toBe(true)
    expect(cuoWu.text()).toContain('管理员已经处理过')
    expect(反馈仓库.woDeLieBiao[0].zhuang_tai).toBe('xinJian')
    expect(fankuiApiJia.cheHuiWoDeFanKui).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('撤回太频繁时提示稍后再试', async () => {
    fankuiApiJia.cheHuiWoDeFanKui.mockRejectedValue(
      chuangJianQianTaiCuoWu({ code: QianTaiDaiMa.RATE_LIMITED, httpStatus: 429 }),
    )
    const { wrapper } = await daKaiWoDe([jiaXiang()])
    await wrapper.find(`[data-testid="fankui-wode-chehui-${FanKuiId}"]`).trigger('click')
    await nextTick()
    await wrapper.find(`[data-testid="fankui-wode-chehui-queding-${FanKuiId}"]`).trigger('click')
    await flushPromises()
    expect(wrapper.find(`[data-testid="fankui-wode-caozuo-cuowu-${FanKuiId}"]`).text()).toContain(
      '太频繁',
    )
    wrapper.unmount()
  })
})
