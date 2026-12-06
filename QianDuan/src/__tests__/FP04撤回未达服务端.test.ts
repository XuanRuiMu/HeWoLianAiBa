import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { 使用聊天仓库 } from '@/stores/聊天'
import {
  biaoJiYiDu,
  cheHuiWeiSongDaXiaoXi,
  cheHuiXiaoXi,
  faSongXiaoXi,
  huoQuCheHuiChongBianYuanWen,
  huoQuJiaoSeXiangQing,
  huoQuXiaoXi,
} from '@/api/聊天'
import { huoQuFanYi } from '@/config/翻译表'
import { duQuWeiSongDaZuoFei, jiLuWeiSongDaZuoFei } from '@/utils/未送达作废队列'
import type { 消息 } from '@/types/类型定义'

vi.mock('@/api/聊天', async (yuanShi) => {
  const 实际 = await yuanShi<typeof import('@/api/聊天')>()
  return {
    ...实际,
    faSongXiaoXi: vi.fn(),
    cheHuiXiaoXi: vi.fn(),
    cheHuiWeiSongDaXiaoXi: vi.fn(),
    huoQuCheHuiChongBianYuanWen: vi.fn(),
    huoQuXiaoXi: vi.fn(),
    huoQuJiaoSeXiangQing: vi.fn(),
    biaoJiYiDu: vi.fn(),
  }
})

function 延迟信使<T>() {
  let 兑付!: (zhi: T) => void
  let 婉拒!: (yin: unknown) => void
  const 约定 = new Promise<T>((兑, 拒) => {
    兑付 = 兑
    婉拒 = 拒
  })
  return { 约定, 兑付, 婉拒 }
}

function 服务端消息(fuGai: Partial<消息> = {}): 消息 {
  return {
    id: 'fu-wu-qi-xin',
    hui_hua_id: 'hui-1',
    fa_song_zhe_id: 'yong-1',
    fa_song_zhe_lei_xing: 'yonghu',
    nei_rong: '',
    lei_xing: 'wenben',
    shi_jian_chuo: Date.now(),
    yi_du: false,
    ...fuGai,
  }
}

async function 等待微任务(ciShu = 6) {
  for (let ci = 0; ci < ciShu; ci++) await Promise.resolve()
}

async function 载入会话(仓库: ReturnType<typeof 使用聊天仓库>) {
  vi.mocked(huoQuXiaoXi).mockResolvedValue({
    lie_biao: [],
    zong_shu: 0,
    hai_you_geng_duo: false,
    fuWuQiShiJianChuo: Date.now(),
  } as never)
  vi.mocked(huoQuJiaoSeXiangQing).mockResolvedValue({
    jiao_se: null,
    dang_an_zhuang_tai: null,
  } as never)
  vi.mocked(biaoJiYiDu).mockResolvedValue(undefined as never)
  await 仓库.jiaZaiXiaoXi('hui-1')
}

function 本人消息(仓库: ReturnType<typeof 使用聊天仓库>): 消息 {
  const 项 = 仓库.xiaoXiLieBiao.find((m) => m.fa_song_zhe_lei_xing === 'yonghu')
  expect(项).toBeDefined()
  return 项 as 消息
}

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  sessionStorage.clear()
  vi.clearAllMocks()
  vi.mocked(cheHuiXiaoXi).mockResolvedValue(undefined)
  vi.mocked(cheHuiWeiSongDaXiaoXi).mockResolvedValue({
    mingZhong: true,
    yuanYin: null,
    xingShu: 1,
    shanChu: true,
    cheHui: false,
  })
})

describe('FP-04 未达服务端的消息可以直接撤回', () => {
  it('发送中撤回：不打服务端接口，本地收敛为撤回态并保留可重编原文', async () => {
    const 在途 = 延迟信使<{ xiaoXi: 消息 }>()
    vi.mocked(faSongXiaoXi).mockReturnValueOnce(在途.约定 as never)
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    const 发送 = 仓库.faSongXiaoXi('还没到服务端')
    await 等待微任务()
    const 乐观 = 本人消息(仓库)
    expect(乐观.id.startsWith('linshi-')).toBe(true)
    expect(乐观.ke_hu_duan_id).toBe(乐观.id)
    expect(乐观.fa_song_zhong).toBe(true)

    await 仓库.cheHuiXiaoXi(乐观.id)

    expect(cheHuiXiaoXi).not.toHaveBeenCalled()
    const 撤回后 = 本人消息(仓库)
    expect(撤回后.id).toBe(乐观.id)
    expect(撤回后.yi_che_hui).toBe(true)
    expect(撤回后.fa_song_zhong).toBe(false)
    expect(撤回后.nei_rong).toBe(huoQuFanYi('liaoTian', 'ninCheHuiLeYiTiaoXiaoXi'))
    expect([...仓库.chongBianKeYongJiHe]).toContain(乐观.id)
    expect(await 仓库.dianJiChongXinBianJi(乐观.id)).toBe('还没到服务端')
    expect(huoQuCheHuiChongBianYuanWen).not.toHaveBeenCalled()

    const 密等键 = (vi.mocked(faSongXiaoXi).mock.calls[0][0] as { miDengJian: string }).miDengJian
    在途.兑付({
      xiaoXi: 服务端消息({ id: 'fu-1', nei_rong: '还没到服务端', mi_deng_jian: 密等键 }),
      shiMiJi: false,
    } as never)
    await 发送

    const 行 = 仓库.xiaoXiLieBiao.filter((m) => m.fa_song_zhe_lei_xing === 'yonghu')
    expect(行).toHaveLength(1)
    expect(行[0].id).toBe(乐观.id)
    expect(行[0].yi_che_hui).toBe(true)
    expect(行[0].nei_rong).toBe(huoQuFanYi('liaoTian', 'ninCheHuiLeYiTiaoXiaoXi'))
    expect(cheHuiXiaoXi).not.toHaveBeenCalled()
    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenCalledTimes(1)
    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenCalledWith('hui-1', 密等键)
  })

  it('撤回后服务端作废失败时入队，补打成功后队列清空', async () => {
    vi.mocked(cheHuiWeiSongDaXiaoXi).mockRejectedValue(new Error('网络断了'))
    const 在途 = 延迟信使<{ xiaoXi: 消息 }>()
    vi.mocked(faSongXiaoXi).mockReturnValueOnce(在途.约定 as never)
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    const 发送 = 仓库.faSongXiaoXi('要作废的消息')
    await 等待微任务()
    const 乐观 = 本人消息(仓库)
    await 仓库.cheHuiXiaoXi(乐观.id)

    const 密等键 = (vi.mocked(faSongXiaoXi).mock.calls[0][0] as { miDengJian: string }).miDengJian
    在途.兑付({
      xiaoXi: 服务端消息({ id: 'fu-2', nei_rong: '要作废的消息', mi_deng_jian: 密等键 }),
      shiMiJi: false,
    } as never)
    await 发送
    await 等待微任务()

    expect(duQuWeiSongDaZuoFei()).toEqual([{ hui_hua_id: 'hui-1', mi_deng_jian: 密等键 }])

    vi.mocked(cheHuiWeiSongDaXiaoXi).mockResolvedValue({
      mingZhong: true,
      yuanYin: null,
      xingShu: 1,
      shanChu: true,
      cheHui: false,
    })
    仓库.补打未送达作废('hui-1')
    await 等待微任务(12)

    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenLastCalledWith('hui-1', 密等键)
    expect(duQuWeiSongDaZuoFei()).toEqual([])
  })

  it('本端时间校准无效时，本地撤回行仍按本地时钟给出重新编辑', async () => {
    const 在途 = 延迟信使<{ xiaoXi: 消息 }>()
    vi.mocked(faSongXiaoXi).mockReturnValueOnce(在途.约定 as never)
    const 仓库 = 使用聊天仓库()
    vi.mocked(huoQuXiaoXi).mockResolvedValue({
      lie_biao: [],
      zong_shu: 0,
      hai_you_geng_duo: false,
      fuWuQiShiJianChuo: undefined,
    } as never)
    vi.mocked(huoQuJiaoSeXiangQing).mockResolvedValue({
      jiao_se: null,
      dang_an_zhuang_tai: null,
    } as never)
    vi.mocked(biaoJiYiDu).mockResolvedValue(undefined as never)
    await 仓库.jiaZaiXiaoXi('hui-1')
    const 发送 = 仓库.faSongXiaoXi('断网时撤回')
    await 等待微任务()
    const 乐观 = 本人消息(仓库)
    await 仓库.cheHuiXiaoXi(乐观.id)

    expect(仓库.xiaoZhunShiJian()).toBeNull()
    expect([...仓库.chongBianKeYongJiHe]).toContain(乐观.id)
    expect(await 仓库.dianJiChongXinBianJi(乐观.id)).toBe('断网时撤回')

    const 密等键 = (vi.mocked(faSongXiaoXi).mock.calls[0][0] as { miDengJian: string }).miDengJian
    在途.兑付({
      xiaoXi: 服务端消息({ id: 'fu-3', nei_rong: '断网时撤回', mi_deng_jian: 密等键 }),
      shiMiJi: false,
    } as never)
    await 发送
  })

  it('撤回后在途发送失败不弹错、不进重试集合，撤回态不变', async () => {
    const 在途 = 延迟信使<{ xiaoXi: 消息 }>()
    vi.mocked(faSongXiaoXi).mockReturnValueOnce(在途.约定 as never)
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    const 发送 = 仓库.faSongXiaoXi('会失败的消息')
    await 等待微任务()
    const 乐观 = 本人消息(仓库)
    const 客户端句柄 = 乐观.ke_hu_duan_id as string
    await 仓库.cheHuiXiaoXi(乐观.id)

    在途.婉拒(new Error('网络断了'))
    await 发送

    expect(仓库.cuoWuXinXi).toBeNull()
    expect(仓库.faSongShiBaiJiHe.has(客户端句柄)).toBe(false)
    expect(本人消息(仓库).yi_che_hui).toBe(true)
    expect(本人消息(仓库).fa_song_zhong).toBe(false)
    expect(cheHuiXiaoXi).not.toHaveBeenCalled()
  })

  it('已落库的消息仍走服务端撤回，请求失败不改本地', async () => {
    vi.mocked(cheHuiXiaoXi).mockRejectedValueOnce(new Error('服务端拒绝'))
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    仓库.xiaoXiLieBiao = [
      服务端消息({
        id: 'fu-yi-cun',
        ke_hu_duan_id: 'linshi-jiu',
        nei_rong: '已落库',
        shi_jian_chuo: Date.now() - 1000,
      }),
    ]
    await 仓库.cheHuiXiaoXi('fu-yi-cun')
    expect(cheHuiXiaoXi).toHaveBeenCalledWith('hui-1', 'fu-yi-cun')
    expect(本人消息(仓库).yi_che_hui).toBeFalsy()
    expect(本人消息(仓库).nei_rong).toBe('已落库')
  })
})

describe('撤回意向不因发送落定失败而丢', () => {
  it('发送在途被拒（15s 超时）后，幂等键仍留在补打队列里', async () => {
    const 在途 = 延迟信使<{ xiaoXi: 消息 }>()
    vi.mocked(faSongXiaoXi).mockReturnValueOnce(在途.约定 as never)
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    const 发送 = 仓库.faSongXiaoXi('超时要作废的消息')
    await 等待微任务()
    const 乐观 = 本人消息(仓库)
    await 仓库.cheHuiXiaoXi(乐观.id)

    const 密等键 = (vi.mocked(faSongXiaoXi).mock.calls[0][0] as { miDengJian: string }).miDengJian
    在途.婉拒(new Error('timeout of 15000ms exceeded'))
    await 发送
    await 等待微任务()

    expect(cheHuiWeiSongDaXiaoXi).not.toHaveBeenCalled()
    expect(duQuWeiSongDaZuoFei()).toEqual([{ hui_hua_id: 'hui-1', mi_deng_jian: 密等键 }])
  })

  it('撤回意向在发送落定之前就入队，落定成功后同一幂等键出队', async () => {
    const 在途 = 延迟信使<{ xiaoXi: 消息 }>()
    vi.mocked(faSongXiaoXi).mockReturnValueOnce(在途.约定 as never)
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    const 发送 = 仓库.faSongXiaoXi('还没落定就撤回')
    await 等待微任务()
    const 乐观 = 本人消息(仓库)
    await 仓库.cheHuiXiaoXi(乐观.id)
    await 等待微任务()

    const 密等键 = (vi.mocked(faSongXiaoXi).mock.calls[0][0] as { miDengJian: string }).miDengJian
    expect(duQuWeiSongDaZuoFei()).toEqual([{ hui_hua_id: 'hui-1', mi_deng_jian: 密等键 }])

    在途.兑付({
      xiaoXi: 服务端消息({ id: 'fu-9', nei_rong: '还没落定就撤回', mi_deng_jian: 密等键 }),
      shiMiJi: false,
    } as never)
    await 发送
    await 等待微任务()

    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenCalledWith('hui-1', 密等键)
    expect(duQuWeiSongDaZuoFei()).toEqual([])
  })

  it('服务端判定已过撤回时限时出队并给出过期提示', async () => {
    vi.mocked(cheHuiWeiSongDaXiaoXi).mockResolvedValueOnce({
      mingZhong: false,
      yuanYin: 'chao_chuang_kou',
      xingShu: 0,
      shanChu: false,
      cheHui: false,
    })
    const 在途 = 延迟信使<{ xiaoXi: 消息 }>()
    vi.mocked(faSongXiaoXi).mockReturnValueOnce(在途.约定 as never)
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    const 发送 = 仓库.faSongXiaoXi('过期才撤回')
    await 等待微任务()
    const 乐观 = 本人消息(仓库)
    await 仓库.cheHuiXiaoXi(乐观.id)

    const 密等键 = (vi.mocked(faSongXiaoXi).mock.calls[0][0] as { miDengJian: string }).miDengJian
    在途.兑付({
      xiaoXi: 服务端消息({ id: 'fu-10', nei_rong: '过期才撤回', mi_deng_jian: 密等键 }),
      shiMiJi: false,
    } as never)
    await 发送
    await 等待微任务()

    expect(仓库.cuoWuXinXi).toBe(huoQuFanYi('liaoTian', 'cheHuiGuoQiWuFaCheHui'))
    expect(duQuWeiSongDaZuoFei()).toEqual([])
  })

  it('服务端没命中消息时不清队列，也不弹过期提示', async () => {
    vi.mocked(cheHuiWeiSongDaXiaoXi).mockResolvedValue({
      mingZhong: false,
      yuanYin: 'wei_ming_zhong',
      xingShu: 0,
      shanChu: false,
      cheHui: false,
    })
    const 在途 = 延迟信使<{ xiaoXi: 消息 }>()
    vi.mocked(faSongXiaoXi).mockReturnValueOnce(在途.约定 as never)
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    const 发送 = 仓库.faSongXiaoXi('没命中的消息')
    await 等待微任务()
    const 乐观 = 本人消息(仓库)
    await 仓库.cheHuiXiaoXi(乐观.id)

    const 密等键 = (vi.mocked(faSongXiaoXi).mock.calls[0][0] as { miDengJian: string }).miDengJian
    在途.兑付({
      xiaoXi: 服务端消息({ id: 'fu-11', nei_rong: '没命中的消息', mi_deng_jian: 密等键 }),
      shiMiJi: false,
    } as never)
    await 发送
    await 等待微任务()

    expect(仓库.cuoWuXinXi).toBeNull()
    expect(duQuWeiSongDaZuoFei()).toEqual([{ hui_hua_id: 'hui-1', mi_deng_jian: 密等键 }])
  })
})

describe('补打未送达作废按服务端回执分三种结局', () => {
  it('补打命中时出队且不打扰玩家', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    jiLuWeiSongDaZuoFei('hui-1', 'jian-bu-da')
    vi.mocked(cheHuiWeiSongDaXiaoXi).mockResolvedValueOnce({
      mingZhong: true,
      yuanYin: null,
      xingShu: 1,
      shanChu: true,
      cheHui: false,
    })

    仓库.补打未送达作废('hui-1')
    await 等待微任务(12)

    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenCalledWith('hui-1', 'jian-bu-da')
    expect(duQuWeiSongDaZuoFei()).toEqual([])
    expect(仓库.cuoWuXinXi).toBeNull()
  })

  it('补打遇到已超窗时出队并提示该消息已过期', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    jiLuWeiSongDaZuoFei('hui-1', 'jian-bu-da')
    vi.mocked(cheHuiWeiSongDaXiaoXi).mockResolvedValueOnce({
      mingZhong: false,
      yuanYin: 'chao_chuang_kou',
      xingShu: 0,
      shanChu: false,
      cheHui: false,
    })

    仓库.补打未送达作废('hui-1')
    await 等待微任务(12)

    expect(duQuWeiSongDaZuoFei()).toEqual([])
    expect(仓库.cuoWuXinXi).toBe(huoQuFanYi('liaoTian', 'weiSongDaCheHuiGuoQi'))
  })

  it('补打没命中时留在队列里且不提示', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    jiLuWeiSongDaZuoFei('hui-1', 'jian-bu-da')
    vi.mocked(cheHuiWeiSongDaXiaoXi).mockResolvedValueOnce({
      mingZhong: false,
      yuanYin: 'wei_ming_zhong',
      xingShu: 0,
      shanChu: false,
      cheHui: false,
    })

    仓库.补打未送达作废('hui-1')
    await 等待微任务(12)

    expect(duQuWeiSongDaZuoFei()).toEqual([{ hui_hua_id: 'hui-1', mi_deng_jian: 'jian-bu-da' }])
    expect(仓库.cuoWuXinXi).toBeNull()
  })
})

describe('作废去重只记终结态，同会话还能再试', () => {
  it('网络失败后同一幂等键再发起作废仍会请求服务端', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    vi.mocked(cheHuiWeiSongDaXiaoXi).mockRejectedValueOnce(new Error('网络断了'))

    仓库.buFaFuWuQiCheHui('hui-1', 'jian-zhong-shi')
    await 等待微任务(12)
    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenCalledTimes(1)
    expect(duQuWeiSongDaZuoFei()).toEqual([{ hui_hua_id: 'hui-1', mi_deng_jian: 'jian-zhong-shi' }])

    仓库.buFaFuWuQiCheHui('hui-1', 'jian-zhong-shi')
    await 等待微任务(12)
    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenCalledTimes(2)
    expect(duQuWeiSongDaZuoFei()).toEqual([])
  })

  it('未命中后同一幂等键再发起作废仍会请求服务端', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    vi.mocked(cheHuiWeiSongDaXiaoXi).mockResolvedValue({
      mingZhong: false,
      yuanYin: 'wei_ming_zhong',
      xingShu: 0,
      shanChu: false,
      cheHui: false,
    })

    仓库.buFaFuWuQiCheHui('hui-1', 'jian-wei-zhong')
    await 等待微任务(12)
    仓库.buFaFuWuQiCheHui('hui-1', 'jian-wei-zhong')
    await 等待微任务(12)

    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenCalledTimes(2)
    expect(duQuWeiSongDaZuoFei()).toEqual([{ hui_hua_id: 'hui-1', mi_deng_jian: 'jian-wei-zhong' }])
  })

  it('成功后同一幂等键不再重复请求', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)

    仓库.buFaFuWuQiCheHui('hui-1', 'jian-yi-cheng')
    await 等待微任务(12)
    仓库.buFaFuWuQiCheHui('hui-1', 'jian-yi-cheng')
    await 等待微任务(12)

    expect(cheHuiWeiSongDaXiaoXi).toHaveBeenCalledTimes(1)
    expect(duQuWeiSongDaZuoFei()).toEqual([])
  })
})

describe('硬删广播按幂等键认领本端临时行', () => {
  function 临时行(fuGai: Partial<消息> = {}): 消息 {
    return 服务端消息({
      id: 'linshi-1',
      ke_hu_duan_id: 'linshi-1',
      fa_song_zhong: true,
      nei_rong: '刚发出的那句',
      mi_deng_jian: 'jian-lin-shi',
      ...fuGai,
    })
  }

  it('命中临时行时保持已撤回占位并保留重新编辑', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    仓库.xiaoXiLieBiao = [临时行()]

    仓库.jieShouXiaoXiCheHuiTuiSong({
      hui_hua_id: 'hui-1',
      xiao_xi_id: 'fu-wu-qi-9',
      mi_deng_jian: 'jian-lin-shi',
      shan_chu: true,
    })

    const 行 = 仓库.xiaoXiLieBiao
    expect(行).toHaveLength(1)
    expect(行[0].id).toBe('linshi-1')
    expect(行[0].yi_che_hui).toBe(true)
    expect(行[0].fa_song_zhong).toBe(false)
    expect(行[0].nei_rong).toBe(huoQuFanYi('liaoTian', 'ninCheHuiLeYiTiaoXiaoXi'))
    expect([...仓库.chongBianKeYongJiHe]).toContain('linshi-1')
  })

  it('命中的服务端行按硬删移除', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    仓库.xiaoXiLieBiao = [
      服务端消息({
        id: 'fu-wu-qi-9',
        ke_hu_duan_id: 'linshi-9',
        mi_deng_jian: 'jian-fu-wu-qi',
        yi_che_hui: false,
      }),
    ]

    仓库.jieShouXiaoXiCheHuiTuiSong({
      hui_hua_id: 'hui-1',
      xiao_xi_id: 'fu-wu-qi-9',
      mi_deng_jian: 'jian-fu-wu-qi',
      shan_chu: true,
    })

    expect(仓库.xiaoXiLieBiao).toEqual([])
  })

  it('其它会话的硬删广播不动本地行', async () => {
    const 仓库 = 使用聊天仓库()
    await 载入会话(仓库)
    仓库.xiaoXiLieBiao = [临时行()]

    仓库.jieShouXiaoXiCheHuiTuiSong({
      hui_hua_id: 'hui-2',
      xiao_xi_id: 'linshi-1',
      mi_deng_jian: 'jian-lin-shi',
      shan_chu: true,
    })

    expect(仓库.xiaoXiLieBiao).toHaveLength(1)
    expect(仓库.xiaoXiLieBiao[0].yi_che_hui).toBeUndefined()
  })
})
