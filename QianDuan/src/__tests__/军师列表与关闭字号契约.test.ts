import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'
import JunShiZhiDao from '@/components/军师指导.vue'
import { fanYi, huoQuFanYi } from '@/config/翻译表'
import { QianTaiDaiMa } from '@/config/前台错误码'
import { chuangJianQianTaiCuoWu } from '@/utils/前台错误'
import { JunShiPeiZhi } from '../../../HouDuan/src/config/军师配置'
import { huoQuJunShiLieBiao as fuWuJunShiLieBiao } from '../../../HouDuan/src/services/军师'

const 本目录 = dirname(fileURLToPath(import.meta.url))
const 读源 = (...路径段: string[]) => readFileSync(resolve(本目录, '..', ...路径段), 'utf8')
const 组件源 = 读源('components', '军师指导.vue')

function 取样式规则(源: string, 选择器: string): string {
  const 起点 = 源.indexOf(选择器 + ' {')
  if (起点 < 0) return ''
  const 左 = 源.indexOf('{', 起点)
  const 右 = 源.indexOf('}', 左)
  return 源.slice(左 + 1, 右)
}

function 创建路由() {
  return createRouter({
    history: createWebHistory(),
    routes: [{ path: '/', name: 'junShiJiLuXiangQing', component: { template: '<div />' } }],
  })
}

const api = await import('@/api/聊天')

beforeEach(() => {
  vi.restoreAllMocks()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FP-04 军师关闭字号与指导记录一致', () => {
  it('关闭与指导记录都用正文小字号令牌', () => {
    const 关闭规则 = 取样式规则(组件源, '.guanbi-anniu')
    const 记录规则 = 取样式规则(组件源, '.zhidao-jilu-anniu')
    expect(关闭规则).toContain('font-size: var(--ziti-xiao)')
    expect(记录规则).toContain('font-size: var(--ziti-xiao)')
    expect(关闭规则).not.toMatch(/font-size:\s*\d+px/)
    expect(记录规则).not.toMatch(/font-size:\s*\d+px/)
    expect(组件源.match(/class="guanbi-anniu"/g) || []).toHaveLength(2)
  })
})

describe('FP-04 玄锐暮军师链路', () => {
  it('后端配置生成列表时玄锐暮存在且字段完整', async () => {
    const 结果 = await fuWuJunShiLieBiao()
    const 玄锐暮 = 结果.junShiLieBiao.find((xiang) => xiang.mingCheng === '玄锐暮')
    expect(玄锐暮).toBeDefined()
    expect(玄锐暮?.id).toBe('xuanRuiMu')
    expect(玄锐暮?.biaoQian).toBeTruthy()
    expect(玄锐暮?.miaoShu).toBeTruthy()
    expect(JunShiPeiZhi.xuanRuiMu.mingCheng).toBe('玄锐暮')
  })

  it('前端翻译表保留玄锐暮显示名', () => {
    expect(huoQuFanYi('junShi', 'junShiMing')).toBe('玄锐暮')
    expect(fanYi.junShi.junShiLieBiaoJiaZaiShiBai).toBe('加载军师列表失败')
    expect(fanYi.junShi.junShiLieBiaoJiaZaiXiaYiBu.trim().length).toBeGreaterThan(0)
  })

  it('组件引用的军师翻译键全部存在于翻译表', () => {
    const 引用键 = Array.from(组件源.matchAll(/huoQuFanYi\('junShi',\s*'([A-Za-z0-9_]+)'\)/g)).map(
      (piPei) => piPei[1],
    )
    expect(引用键.length).toBeGreaterThan(0)
    const 缺失键 = 引用键.filter((jian) => !(jian in fanYi.junShi))
    expect(缺失键).toEqual([])
  })

  it('接口返回玄锐暮时页面渲染该军师卡片', async () => {
    vi.spyOn(api, 'huoQuJunShiLieBiao').mockResolvedValue([
      {
        id: 'xuanRuiMu',
        mingCheng: '玄锐暮',
        fuBiaoTi: '拥有大量旁观经验的指导老师',
        biaoQian: '损友军师',
        miaoShu: '毒舌但真心，先损你再帮你',
        touXiang: '图片/军师头像/军师玄锐暮头像.webp',
      },
    ])
    vi.spyOn(api, 'huoQuJunShiJiLu').mockResolvedValue([])
    vi.spyOn(api, 'huoQuJunShiZhiDaoZhuangTai').mockResolvedValue({
      zhuangTai: null,
      keZaiCiZhiDao: true,
      youLiaoTianJiLu: true,
    })

    const 包 = mount(JunShiZhiDao, {
      props: { jiaoSeId: '123e4567-e89b-12d3-a456-426614174000' },
      global: { plugins: [createPinia(), 创建路由()] },
    })
    await flushPromises()

    expect(包.find('.junshi-mingcheng').text()).toBe('玄锐暮')
    expect(包.find('.junshi-kapian').exists()).toBe(true)
  })

  it('列表接口失败时显示错误与重试，不退化成军师空态', async () => {
    const 错 = chuangJianQianTaiCuoWu({ code: QianTaiDaiMa.WANG_LUO })
    vi.spyOn(api, 'huoQuJunShiLieBiao').mockRejectedValue(错)
    vi.spyOn(api, 'huoQuJunShiJiLu').mockResolvedValue([])
    vi.spyOn(api, 'huoQuJunShiZhiDaoZhuangTai').mockResolvedValue({
      zhuangTai: null,
      keZaiCiZhiDao: true,
      youLiaoTianJiLu: true,
    })

    const 包 = mount(JunShiZhiDao, {
      props: { jiaoSeId: '123e4567-e89b-12d3-a456-426614174000' },
      global: { plugins: [createPinia(), 创建路由()] },
    })
    await flushPromises()

    const 错误块 = 包.find('.junshi-liebiao-cuowu')
    expect(错误块.exists()).toBe(true)
    expect(错误块.text()).toContain(huoQuFanYi('junShi', 'junShiLieBiaoJiaZaiShiBai'))
    expect(错误块.text()).toContain(huoQuFanYi('tongYong', 'qianTaiCuoWuChongShi'))
    expect(包.text()).not.toContain(huoQuFanYi('junShi', 'zanWuJunShi'))
    expect(组件源).toContain('junShiLieBiaoJiaZaiShiBai')
  })

  it('重试成功时错误消失并显示玄锐暮', async () => {
    const 错 = chuangJianQianTaiCuoWu({ code: QianTaiDaiMa.WANG_LUO })
    const 列表 = vi.spyOn(api, 'huoQuJunShiLieBiao').mockRejectedValueOnce(错)
    vi.spyOn(api, 'huoQuJunShiJiLu').mockResolvedValue([])
    vi.spyOn(api, 'huoQuJunShiZhiDaoZhuangTai').mockResolvedValue({
      zhuangTai: null,
      keZaiCiZhiDao: true,
      youLiaoTianJiLu: true,
    })

    const 包 = mount(JunShiZhiDao, {
      props: { jiaoSeId: '123e4567-e89b-12d3-a456-426614174000' },
      global: { plugins: [createPinia(), 创建路由()] },
    })
    await flushPromises()
    expect(包.find('.junshi-liebiao-cuowu').exists()).toBe(true)

    列表.mockResolvedValueOnce([
      {
        id: 'xuanRuiMu',
        mingCheng: '玄锐暮',
        fuBiaoTi: '拥有大量旁观经验的指导老师',
        biaoQian: '损友军师',
        miaoShu: '毒舌但真心，先损你再帮你',
        touXiang: '图片/军师头像/军师玄锐暮头像.webp',
      },
    ])
    await 包.find('.junshi-liebiao-cuowu .chongshi-anniu').trigger('click')
    await flushPromises()

    expect(包.find('.junshi-liebiao-cuowu').exists()).toBe(false)
    expect(包.find('.junshi-mingcheng').text()).toBe('玄锐暮')
  })

  it('角色对外公开编号时军师列表照常请求并显示玄锐暮', async () => {
    const 列表 = vi.spyOn(api, 'huoQuJunShiLieBiao').mockResolvedValue([
      {
        id: 'xuanRuiMu',
        mingCheng: '玄锐暮',
        fuBiaoTi: '拥有大量旁观经验的指导老师',
        biaoQian: '损友军师',
        miaoShu: '毒舌但真心，先损你再帮你',
        touXiang: '图片/军师头像/军师玄锐暮头像.webp',
      },
    ])
    vi.spyOn(api, 'huoQuJunShiJiLu').mockResolvedValue([])
    vi.spyOn(api, 'huoQuJunShiZhiDaoZhuangTai').mockResolvedValue({
      zhuangTai: null,
      keZaiCiZhiDao: true,
      youLiaoTianJiLu: true,
    })

    const 包 = mount(JunShiZhiDao, {
      props: { jiaoSeId: 'JS0123456789ABCDEF' },
      global: { plugins: [createPinia(), 创建路由()] },
    })
    await flushPromises()

    expect(列表).toHaveBeenCalledTimes(1)
    expect(包.find('.junshi-mingcheng').text()).toBe('玄锐暮')
    expect(包.text()).not.toContain(huoQuFanYi('junShi', 'zanWuJunShi'))
  })
})
