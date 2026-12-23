import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { 开始等待页面就绪 } from '@/router/页面就绪'

const 源码根 = resolve(__dirname, '..')
const 读源 = (相对: string): string =>
  readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')

const 接入页面 = [
  'views/好友列表.vue',
  'views/好友聊天.vue',
  'views/群聊会话.vue',
  'views/群资料页.vue',
  'views/挑战主页.vue',
  'views/挑战积分榜.vue',
  'views/通知页面.vue',
  'views/账号与安全.vue',
  'views/气泡设置.vue',
  'views/声音设置.vue',
  'views/载入聊天.vue',
  'views/添加微信.vue',
  'views/过往战绩.vue',
  'views/个人信息页.vue',
  'views/对象信息页.vue',
] as const

const 静态页面 = [
  'views/主页内容.vue',
  'views/登录内容.vue',
  'views/找回密码.vue',
  'views/资料设置向导.vue',
  'views/过渡展示.vue',
] as const

const 他人单元页面 = ['views/聊天页面.vue'] as const

const 首屏数据锚点: ReadonlyArray<readonly [string, string]> = [
  ['views/好友列表.vue', 'await haoYouCangKu.chuShiHua()'],
  ['views/好友列表.vue', 'await 概览任务'],
  ['views/好友聊天.vue', 'await shuaXin(true)'],
  ['views/群聊会话.vue', 'await 首屏加载()'],
  ['views/群资料页.vue', 'await 首屏加载()'],
  ['views/挑战主页.vue', 'await jiaZaiBangDan()'],
  ['views/挑战积分榜.vue', 'await jiaZaiPaiHang()'],
  ['views/通知页面.vue', 'await jiaZaiTongZhi()'],
  ['views/账号与安全.vue', 'await 设置任务'],
  ['views/气泡设置.vue', 'await sheZhi.jiaZai()'],
  ['views/声音设置.vue', 'duQuShengYinTongDao()'],
  ['views/添加微信.vue', '开始()'],
  ['views/过往战绩.vue', 'await zhanKu.jiaZai()'],
]

function 取路由页面全集(): string[] {
  const 源 = 读源('router/路由表.ts')
  const 全集 = new Set<string>()
  for (const 命中 of 源.matchAll(/@\/views\/([^'"]+\.vue)/g)) 全集.add(`views/${命中[1]}`)
  return Array.from(全集).sort()
}

describe('逐页就绪上报 · 路由表全覆盖', () => {
  it('路由表里的每个页面都被登记为接入页、静态页或他人单元页', () => {
    const 全集 = 取路由页面全集()
    expect(全集.length).toBeGreaterThan(0)
    const 已登记 = new Set<string>([...接入页面, ...静态页面, ...他人单元页面])
    const 漏登记 = 全集.filter((文件) => !已登记.has(文件))
    expect(漏登记, `路由页面未纳入就绪核对：${漏登记.join('、')}`).toEqual([])
    for (const 文件 of 已登记) expect(全集, `${文件} 不在路由表里`).toContain(文件)
  })
})

describe('逐页就绪上报 · 接入面', () => {
  it('每个接入页面都从新能力模块取用，且旧标记调用已清空', () => {
    for (const 文件 of 接入页面) {
      const 源 = 读源(文件)
      expect(源, `${文件} 缺 use页面就绪 导入`).toContain(
        "import { use页面就绪 } from '@/composables/use页面就绪'",
      )
      expect(源, `${文件} 未调用 use页面就绪()`).toContain('use页面就绪(')
      expect(源, `${文件} 未调用首屏就绪`).toContain('首屏就绪')
      expect(源, `${文件} 仍残留旧 标记页面就绪 调用`).not.toContain('标记页面就绪')
    }
  })

  it('上报点在首屏数据 await 之后，不在其之前或挂载即报', () => {
    for (const [文件, 锚点] of 首屏数据锚点) {
      const 源 = 读源(文件)
      const 数据位 = 源.lastIndexOf(锚点)
      const 上报位 = 源.lastIndexOf('首屏就绪()')
      expect(数据位, `${文件} 找不到首屏数据锚点 ${锚点}`).toBeGreaterThan(-1)
      expect(上报位, `${文件} 找不到首屏就绪() 调用`).toBeGreaterThan(-1)
      expect(上报位, `${文件} 的上报必须晚于 ${锚点}`).toBeGreaterThan(数据位)
    }
  })

  it('载入聊天是展示型载入页：先上报再启动预加载，不等预加载完成', () => {
    const 源 = 读源('views/载入聊天.vue')
    const 挂载段 = 源.split('onMounted(() => {')[1] ?? ''
    expect(挂载段.length).toBeGreaterThan(0)
    const 上报位 = 挂载段.indexOf('首屏就绪()')
    const 启动位 = 挂载段.indexOf('开始()')
    expect(上报位).toBeGreaterThan(-1)
    expect(启动位).toBeGreaterThan(-1)
    expect(上报位).toBeLessThan(启动位)
  })

  it('静态页面不硬塞假上报，交给框架挂载后自动就绪', () => {
    for (const 文件 of 静态页面) {
      const 源 = 读源(文件)
      expect(源, `${文件} 不该接入首屏就绪`).not.toContain('首屏就绪')
      expect(源, `${文件} 不该接入旧标记`).not.toContain('标记页面就绪')
      expect(源, `${文件} 不该导入就绪能力模块`).not.toContain('composables/use页面就绪')
    }
  })

  it('解码首屏图片只碰视口内图片且有单项上限，整页容器才安全', () => {
    const 源 = 读源('composables/use页面就绪.ts')
    expect(源).toContain('在视口内')
    expect(源).toContain('单图解码上限毫秒')
  })

  it('未被 KeepAlive 缓存的页面不写激活期补报', () => {
    for (const 文件 of 接入页面) {
      const 源 = 读源(文件)
      expect(源, `${文件} 未被 KeepAlive 缓存，不该有 onActivated 补报`).not.toContain('onActivated')
    }
  })
})

describe('逐页就绪上报 · 能力契约', () => {
  it('首屏就绪先 await nextTick 再解码首屏头像，最后才上报', () => {
    const 源 = 读源('composables/use页面就绪.ts')
    const 体 = 源.split('async function 首屏就绪()')[1] ?? ''
    expect(体.length).toBeGreaterThan(0)
    const 帧位 = 体.indexOf('await nextTick()')
    const 解位 = 体.indexOf('解码首屏图片(')
    const 报位 = 体.indexOf('上报就绪()')
    expect(帧位).toBeGreaterThan(-1)
    expect(解位).toBeGreaterThan(帧位)
    expect(报位).toBeGreaterThan(解位)
  })

  it('卸载时撤销声明，声明与撤销成对', () => {
    const 源 = 读源('composables/use页面就绪.ts')
    expect(源).toContain('onBeforeUnmount')
    expect(源).toContain('撤销页面就绪')
    const 卸载段 = 源.split('onBeforeUnmount(() => {')[1] ?? ''
    expect(卸载段).toContain('撤销页面就绪')
  })

  it('唯一被 KeepAlive 缓存的页面声明缓存名并在激活时重新初始化', () => {
    const 源 = 读源('views/聊天页面.vue')
    expect(源).toContain("name: 'liaoTian'")
    expect(源).toContain('onActivated')
    const 激活段 = 源.split('onActivated(async () => {')[1]?.split('})')[0] ?? ''
    expect(激活段.length).toBeGreaterThan(0)
    expect(激活段).toContain('chuShiHuaLiaoTian')
  })
})

const 网关 = vi.hoisted(() => ({
  好友列表: [] as Array<() => void>,
  封禁状态: [] as Array<() => void>,
  好友列表请求次数: 0,
  概览请求次数: 0,
  封禁请求次数: 0,
  可见性: 'jin_bu_fen_ren',
}))

vi.mock('@/api/社交', () => ({
  huoQuHaoYouLieBiao: () => {
    网关.好友列表请求次数 += 1
    return new Promise((jie) => {
      网关.好友列表.push(() =>
        jie([{ id: '好友-甲', yong_hu_ming: '甲', ni_cheng: null, tou_xiang: null, qian_ming: '' }]),
      )
    })
  },
  huoQuHaoYouXiaoXi: async () => {
    网关.概览请求次数 += 1
    return { lieBiao: [], haiYouGengDuo: false }
  },
  huoQuShouDaoShenQing: async () => [],
  huoQuFaChuShenQing: async () => [],
  souSuoHaoYou: async () => [],
  faSongHaoYouShenQing: async () => undefined,
  jieShouHaoYouShenQing: async () => undefined,
  huoQuYongHuSheZhi: async () => ({}),
  juJueHaoYouShenQing: async () => undefined,
  shanChuHaoYou: async () => undefined,
}))

vi.mock('@/api/聊天', async (元) => {
  const 原: Record<string, unknown> = await (元 as () => Promise<Record<string, unknown>>)()
  return 原
})

vi.mock('@/stores/用户设置', () => ({
  使用用户设置仓库: () => ({
    qianMing: '',
    qianMingKeJianXing: 网关.可见性,
    qianMingBaiMingDan: [] as string[],
    touXiang: null,
    shouJiHao: '',
    yongHuBianHao: '',
    gongKaiShouJiHao: false,
    gongKaiYouXiang: false,
    gongKaiZhangHao: false,
    waiGuan: { beiJing: [] as Array<{ mingCheng: string }>, qiPao: [] as Array<{ mingCheng: string }> },
    beiJingXiangMuLieBiao: () => [] as Array<{ jian: string; ming: string }>,
    liaoTianBeiJing: '',
    dangQianBeiJingBiaoShu: '',
    caoZuoCuoWu: null,
    touXiangShangChuanZhong: false,
    touXiangShangChuanShiBai: false,
    shangChuanTouXiangQingQiu: async () => undefined,
    baoCunYinSi: async () => undefined,
    chongShi: async () => undefined,
    jiaZai: async () => undefined,
  }),
}))

vi.mock('@/api/资料', async (元) => {
  const 原: Record<string, unknown> = await (元 as () => Promise<Record<string, unknown>>)()
  return {
    ...原,
    huoQuFengJinZhuangTai: () => {
      网关.封禁请求次数 += 1
      return new Promise((jie) => {
        网关.封禁状态.push(() =>
          jie({ bei_feng_jin: false, wei_gui_ci_shu: 0, jie_feng_shi_jian: null }),
        )
      })
    },
  }
})

function 放行(列: Array<() => void>): void {
  const 本列 = 列.splice(0, 列.length)
  for (const 放 of 本列) 放()
}

async function 造路由(路径: string, 组件: unknown) {
  const 路由 = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: 路径, component: 组件 as never },
      { path: '/', component: { template: '<div />' } },
    ],
  })
  await 路由.push(路径)
  await 路由.isReady()
  return 路由
}

describe('逐页就绪上报 · 运行时时序', () => {
  it('好友列表 在预取仍在飞时重入，要等这一次加载真结束才上报，且好友与概览各只取一次', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const { 使用好友仓库 } = await import('@/stores/好友')
    const 好友列表 = (await import('@/views/好友列表.vue')).default
    const 仓 = 使用好友仓库()
    void 仓.chuShiHua()
    expect(仓.chuShiJiaZaiZhong).toBe(true)
    const 路由 = await 造路由('/hao-you', 好友列表)
    const 页 = shallowMount(好友列表 as never, { global: { plugins: [pinia, 路由] } })
    const 就绪等待 = 开始等待页面就绪('/hao-you', Date.now() - 1)
    let 已上报 = false
    void 就绪等待.then(() => {
      已上报 = true
    })
    await flushPromises()
    expect(仓.chuShiJiaZaiZhong).toBe(true)
    expect(已上报, '好友数据还没回来就上报了').toBe(false)
    放行(网关.好友列表)
    await flushPromises()
    await flushPromises()
    expect(仓.yiChuShiHua).toBe(true)
    expect(已上报, '好友数据已到齐却没上报').toBe(true)
    expect(网关.好友列表请求次数, '好友列表被重复请求').toBe(1)
    expect(网关.概览请求次数, '最近动态被重复请求').toBe(1)
    页.unmount()
  })

  it('账号与安全 没有预取交接时，封禁与好友可选各只取一次且都在上报前到齐', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const 账号与安全 = (await import('@/views/账号与安全.vue')).default
    const 路由 = await 造路由('/zhang-hao-an-quan', 账号与安全)
    const 封禁前 = 网关.封禁请求次数
    const 好友前 = 网关.好友列表请求次数
    const 页 = shallowMount(账号与安全 as never, { global: { plugins: [pinia, 路由] } })
    const 就绪等待 = 开始等待页面就绪('/zhang-hao-an-quan', Date.now() - 1)
    let 已上报 = false
    void 就绪等待.then(() => {
      已上报 = true
    })
    await flushPromises()
    await flushPromises()
    expect(网关.封禁请求次数 - 封禁前, '封禁状态请求次数').toBe(1)
    expect(网关.好友列表请求次数 - 好友前, '仅部分人可见时好友可选请求次数').toBe(1)
    expect(已上报, '封禁与好友可选还没回来就上报了').toBe(false)
    放行(网关.封禁状态)
    放行(网关.好友列表)
    await flushPromises()
    await flushPromises()
    expect(已上报, '封禁与好友可选已到齐却没上报').toBe(true)
    页.unmount()
  })

  it('账号与安全 公开可见时不拉好友可选，也不为它挡住上报', async () => {
    网关.可见性 = 'gong_kai'
    const pinia = createPinia()
    setActivePinia(pinia)
    const 账号与安全 = (await import('@/views/账号与安全.vue')).default
    const 路由 = await 造路由('/zhang-hao-an-quan', 账号与安全)
    const 封禁前 = 网关.封禁请求次数
    const 好友前 = 网关.好友列表请求次数
    const 页 = shallowMount(账号与安全 as never, { global: { plugins: [pinia, 路由] } })
    const 就绪等待 = 开始等待页面就绪('/zhang-hao-an-quan', Date.now() - 1)
    let 已上报 = false
    void 就绪等待.then(() => {
      已上报 = true
    })
    await flushPromises()
    await flushPromises()
    expect(网关.好友列表请求次数 - 好友前, '公开可见不该拉好友可选').toBe(0)
    expect(已上报, '封禁还没回来就上报了').toBe(false)
    放行(网关.封禁状态)
    await flushPromises()
    await flushPromises()
    expect(网关.封禁请求次数 - 封禁前, '封禁状态请求次数').toBe(1)
    expect(已上报, '封禁已到齐却没上报').toBe(true)
    页.unmount()
    网关.可见性 = 'jin_bu_fen_ren'
  })
})
