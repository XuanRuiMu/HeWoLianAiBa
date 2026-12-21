import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { KeepAlive, defineComponent, h, onMounted, ref } from 'vue'
import {
  声明页面就绪,
  是否声明就绪,
  开始等待页面就绪,
  撤销页面就绪,
  标记页面就绪,
} from '@/router/页面就绪'
import { use页面就绪, 解码首屏图片, 单图解码上限毫秒 } from '@/composables/use页面就绪'

const 根 = resolve(__dirname, '..')
const 读源 = (相对: string): string => readFileSync(resolve(根, 相对), 'utf8').replace(/\r\n/g, '\n')

beforeEach(() => {
  setActivePinia(createPinia())
})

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
    撤销页面就绪('/qi-pao-she-zhi')
  })

  it('标记先于等待到达时仍放行，不会把墨层永久卡在已盖严', async () => {
    const 批起点 = Date.now() - 5
    标记页面就绪('/xian-biao-ji-hou-deng-dai')
    let 到 = false
    void 开始等待页面就绪('/xian-biao-ji-hou-deng-dai', 批起点).then(() => {
      到 = true
    })
    await Promise.resolve()
    expect(到).toBe(true)
    撤销页面就绪('/xian-biao-ji-hou-deng-dai')
  })

  it('上一批的旧标记不得放行新一批，撤销后必须重新标记', async () => {
    标记页面就绪('/jiu-biao-ji')
    const 新批起点 = Date.now() + 1000
    let 到 = false
    void 开始等待页面就绪('/jiu-biao-ji', 新批起点).then(() => {
      到 = true
    })
    await Promise.resolve()
    expect(到).toBe(false)
    标记页面就绪('/jiu-biao-ji')
    await Promise.resolve()
    expect(到).toBe(true)
    撤销页面就绪('/jiu-biao-ji')
    let 撤销后到 = false
    void 开始等待页面就绪('/jiu-biao-ji', Date.now() + 10).then(() => {
      撤销后到 = true
    })
    await Promise.resolve()
    expect(撤销后到).toBe(false)
    撤销页面就绪('/jiu-biao-ji')
  })

  it('声明与撤销成对：声明后框架会等页面上报，撤销后回到框架自动判就绪', () => {
    声明页面就绪('/sheng-ming')
    expect(是否声明就绪('/sheng-ming')).toBe(true)
    标记页面就绪('/sheng-ming')
    expect(是否声明就绪('/sheng-ming')).toBe(true)
    撤销页面就绪('/sheng-ming')
    expect(是否声明就绪('/sheng-ming')).toBe(false)
    expect(是否声明就绪('/cong-wei-sheng-ming')).toBe(false)
  })

  it('需要首屏数据的路由都声明了 shouYeJiuXu，且对应页面在首屏数据之后上报就绪', () => {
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
      const 就绪调用 = '首屏就绪()'
      expect(源, `${文件} 必须走统一就绪 API`).toContain(就绪调用)
      expect(源.lastIndexOf(就绪调用), `${文件} 的就绪上报必须晚于 ${标记点}`).toBeGreaterThan(
        源.lastIndexOf(标记点),
      )
    }
    expect(读源('views/声音设置.vue')).toContain('首屏就绪')
  })

  it('过渡组件在数据就绪前不放行淡出，且四项就绪条件都带上限', () => {
    const 载入 = 读源('components/页面过渡载入.vue')
    expect(载入).toContain('开始等待页面就绪')
    const 探测段 = 载入.split('async function 探测就绪(')[1]?.split('const 清afterEach')[0] ?? ''
    expect(探测段.length).toBeGreaterThan(0)
    expect(探测段).toContain('await nextTick()')
    expect(探测段).toContain('等挂载(')
    expect(探测段).toContain('等字体(')
    expect(探测段).toContain('等首屏图片(')
    expect(载入).toContain('开始等待页面就绪(')
    expect(探测段).toContain('等页面上报(')
    expect(探测段.match(/await 等一帧\(\)/g)?.length, '至少两帧').toBeGreaterThanOrEqual(2)
    expect(探测段.indexOf('shangBaoJiuXu(')).toBeGreaterThan(探测段.indexOf('等首屏图片('))
    expect(探测段.indexOf('shangBaoJiuXu(')).toBeGreaterThan(探测段.indexOf('开始等待页面就绪('))
    for (const 上限 of ['GuoDuZiTiShangXianHaoMiao', 'GuoDuTuPianShangXianHaoMiao', 'GuoDuXinJieDianShangXianHaoMiao', 'GuoDuJiuXuYingDouDiHaoMiao']) {
      expect(载入, `就绪探测缺 ${上限}`).toContain(上限)
    }
  })
})

describe('use页面就绪', () => {
  it('首屏数据返回后上报就绪，离开时撤销声明', async () => {
    const 路由 = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/ce-shi', name: 'ceShi', component: { template: '<div />' } }],
    })
    await 路由.push('/ce-shi')
    await 路由.isReady()
    const 等待 = 开始等待页面就绪('/ce-shi')
    const 组件 = defineComponent({
      setup() {
        const { 首屏就绪 } = use页面就绪()
        onMounted(() => {
          void 首屏就绪()
        })
        return () => h('div', 'ce-shi')
      },
    })
    const 包 = mount(组件, { global: { plugins: [路由] } })
    await flushPromises()
    await 等待
    expect(是否声明就绪('/ce-shi')).toBe(true)
    包.unmount()
    expect(是否声明就绪('/ce-shi'), '离开页面必须撤销声明').toBe(false)
  })

  const 造图 = (解: unknown, 在视口 = true) => {
    const 图: Record<string, unknown> = {}
    if (解) 图.decode = 解
    图.getBoundingClientRect = () =>
      在视口
        ? { width: 40, height: 40, top: 10, bottom: 50, left: 0, right: 40 }
        : { width: 0, height: 0, top: 0, bottom: 0, left: 0, right: 0 }
    return 图
  }

  it('解码首屏图片：无 decode 的图跳过，decode 失败也不阻断上报', async () => {
    const 甲 = 造图(vi.fn(() => Promise.resolve()))
    const 乙 = 造图(vi.fn(() => Promise.reject(new Error('huaiTu'))))
    const 丙 = 造图(null)
    const 根节点 = { querySelectorAll: () => [甲, 乙, 丙] } as unknown as ParentNode
    await expect(解码首屏图片(根节点)).resolves.toBeUndefined()
    expect(甲.decode).toHaveBeenCalledTimes(1)
    expect(乙.decode).toHaveBeenCalledTimes(1)
  })

  it('收起面板里的 lazy 图片（不在视口内）不参与解码，就绪不会被它卡住', async () => {
    const 可见 = 造图(vi.fn(() => Promise.resolve()), true)
    const 收起 = 造图(vi.fn(() => new Promise<void>(() => undefined)), false)
    const 根节点 = { querySelectorAll: () => [可见, 收起] } as unknown as ParentNode
    const 起 = Date.now()
    await 解码首屏图片(根节点)
    expect(收起.decode, '收起面板的 lazy 图不许进入解码').not.toHaveBeenCalled()
    expect(可见.decode).toHaveBeenCalledTimes(1)
    expect(Date.now() - 起).toBeLessThan(200)
  })

  it('可见图片的 decode 永不 settle 时按单项超时了结，绝不满 10 秒硬兜底', async () => {
    vi.useFakeTimers()
    try {
      const 卡死 = 造图(vi.fn(() => new Promise<void>(() => undefined)), true)
      const 正常 = 造图(vi.fn(() => Promise.resolve()), true)
      const 根节点 = { querySelectorAll: () => [卡死, 正常] } as unknown as ParentNode
      let 完成 = false
      const 任务 = 解码首屏图片(根节点).then(() => {
        完成 = true
      })
      await vi.advanceTimersByTimeAsync(0)
      expect(完成).toBe(false)
      await vi.advanceTimersByTimeAsync(单图解码上限毫秒)
      await 任务
      expect(完成).toBe(true)
      expect(单图解码上限毫秒).toBeLessThan(10000)
    } finally {
      vi.useRealTimers()
    }
  })

  it('能力模块不碰 views，逐页接入留给后续单元', () => {
    const 源 = 读源('composables/use页面就绪.ts')
    expect(源).toContain('声明页面就绪')
    expect(源).toContain('标记页面就绪')
    expect(源).toContain('撤销页面就绪')
    expect(源).toContain('onBeforeUnmount')
    expect(源).toContain('await nextTick()')
    expect(源).toContain('decode')
  })
})

describe('KeepAlive 缓存页二次激活：上报闩锁必须复位', () => {
  const 造路由 = async () => {
    const 路由 = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/chat/:jiaoSeId', component: { render: () => h('div') } },
        { path: '/qi-ta', component: { render: () => h('div') } },
      ],
    })
    await 路由.push('/chat/JS73024F44FAD6AF33')
    await 路由.isReady()
    return 路由
  }

  it('二次激活后必须再上报一次，等待者不必等 10 秒兜底', async () => {
    const 路由 = await 造路由()
    let 上报: (() => void) | null = null
    const 缓存页 = defineComponent({
      name: 'huanCunYe',
      setup() {
        const { 上报就绪 } = use页面就绪()
        上报 = 上报就绪
        return () => h('div', 'huan-cun')
      },
    })
    const 别的页 = defineComponent({ name: 'bieDeYe', setup: () => () => h('div', 'bie-de') })
    let 切页: ((回缓存页: boolean) => void) | null = null
    const 壳 = defineComponent({
      setup() {
        const 显缓存 = ref(true)
        切页 = (回缓存页: boolean) => {
          显缓存.value = 回缓存页
        }
        return () => h(KeepAlive, null, { default: () => h(显缓存.value ? 缓存页 : 别的页) })
      },
    })
    const 包 = mount(壳, { global: { plugins: [路由] } })
    await flushPromises()
    上报?.()
    await flushPromises()

    let 到 = false
    void 开始等待页面就绪('/chat/JS73024F44FAD6AF33', Date.now() + 1).then(() => {
      到 = true
    })
    await flushPromises()
    expect(到, '上一批的标记不许放行新一批').toBe(false)

    切页?.(false)
    await flushPromises()
    切页?.(true)
    await flushPromises()
    上报?.()
    await flushPromises()
    expect(到, '二次激活后必须重新上报，不许拖到自盖严起 10 秒兜底').toBe(true)

    包.unmount()
  })
})
