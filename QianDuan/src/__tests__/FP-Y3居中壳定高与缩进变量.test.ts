import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent, h } from 'vue'

vi.mock('vue-draggable-plus', () => ({
  VueDraggable: defineComponent({
    name: 'VueDraggable',
    props: {
      modelValue: { type: Array, default: () => [] },
      disabled: { type: Boolean, default: false },
      animation: { type: Number, default: 0 },
      delay: { type: Number, default: 0 },
      delayOnTouchOnly: { type: Boolean, default: false },
      filter: { type: String, default: '' },
      preventOnFilter: { type: Boolean, default: false },
      ghostClass: { type: String, default: '' },
      chosenClass: { type: String, default: '' },
      dragClass: { type: String, default: '' },
      fallbackClass: { type: String, default: '' },
      forceFallback: { type: Boolean, default: false },
      fallbackOnBody: { type: Boolean, default: false },
    },
    emits: ['start', 'update:modelValue', 'end'],
    setup(_props: Record<string, unknown>, { slots }) {
      return () => h('div', { class: 'draggable-stub' }, slots.default?.())
    },
  }),
}))

import 过往战绩 from '@/views/过往战绩.vue'
import { 使用战绩仓库 } from '@/stores/战绩'

const 源码根 = resolve(__dirname, '..')

function 读(相对: string): string {
  return readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')
}

const 战绩源 = 读('views/过往战绩.vue')
const 通知源 = 读('views/通知页面.vue')
const 排行源 = 读('views/挑战积分榜.vue')
const 聊天源 = 读('views/好友聊天.vue')

function 规则体(源: string, 选择器: string): string {
  const 转义 = 选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const 匹配 = new RegExp(`(?:^|[}\\s])${转义}\\s*\\{([^}]*)\\}`).exec(源)
  expect(匹配, `缺少规则 ${选择器}`).not.toBeNull()
  return (匹配 as RegExpMatchArray)[1]
}

function 台账() {
  return {
    id: '2b0f9d16-1c8a-4e0e-9a1f-6c1a4f0c9d21',
    jiao_se_id: '9c3a0f52-9e5e-4c47-8b6c-3c8d6c0b1a55',
    jiao_se_ming_zi: '沈知夏',
    tou_xiang: null,
    tou_xiang_biao_ji: 'pu',
    jie_guo_lei_xing: '你们走到了最后',
    jie_guo_lei_xing_yuan: 'sheng_li_ai_qing',
    shi_fou_feng_cun: false,
    liao_tian_tian_shu: 3,
    xiao_xi_zong_shu: 40,
    fu_pan_shu_ju: null,
    chuang_jian_shi_jian: '2026-11-20T10:00:00.000Z',
    zui_hou_xiao_xi_shi_jian: '2026-11-21T10:00:00.000Z',
    you_xi_jie_shu_shi_jian: '2026-11-21T10:00:00.000Z',
    sui_ji_xing_ge: false,
    mbti_lei_xing: 'INTJ',
    jun_shi_ji_lu: [],
    category_id: '3d2f7a9e-1b2c-4d5e-8f90-1234567890ab',
    sort_order: 0,
    zui_hou_liang_tiao: [],
  }
}

describe('落位门禁：四个接入点宿主的定高链成立', () => {
  it('过往战绩：页面定高，列表 flex:1 拿走剩余高度', () => {
    expect(规则体(战绩源, '.zhanji-yemian')).toContain('height: 100%')
    expect(规则体(战绩源, '.zhanji-liebiao')).toContain('flex: 1')
  })

  it('通知页面：页面定高，容器 flex:1 且壳吃掉剩余高度', () => {
    const 页 = 规则体(通知源, '.tongzhi-yemian')
    expect(页).toContain('display: flex')
    expect(页).toContain('flex-direction: column')
    expect(页).toMatch(/height:\s*calc\(var\(--shi-jiao-kou-gao-du\)/)
    const 容器 = 规则体(通知源, '.tongzhi-rongqi')
    expect(容器).toContain('display: flex')
    expect(容器).toContain('flex: 1')
    expect(容器).toContain('min-height: 0')
    const 壳 = 规则体(通知源, '.tongzhi-rongqi > .tongzhi-cuowu-ke')
    expect(壳).toContain('flex: 1 1 auto')
    expect(壳).toContain('min-height: 0')
    expect(通知源).toContain('<ZhuangTaiJuZhongKe v-if="qianTaiCuoWu" class="tongzhi-cuowu-ke">')
    expect(规则体(通知源, '.tongzhi-cuowu-ke :deep(.zhuangtai-ju-zhong-nei)')).toContain(
      'max-width: 100%',
    )
  })

  it('挑战积分榜：错误态撑满预留面板并抵掉表头内边距', () => {
    expect(排行榜面板()).toContain('min-height: calc(var(--tz-tou-gao) + var(--tz-liebiao-gao))')
    expect(排行源).toContain('class="bangdan-zai bangdan-zai--ju-zhong"')
    const 错误态 = 规则体(排行源, '.bangdan-zai--ju-zhong')
    expect(错误态).toContain('display: flex')
    expect(错误态).toContain('flex: 1')
    expect(错误态).toContain('min-height: 0')
    expect(错误态).toContain('padding-top: 0')
    expect(规则体(排行源, '.bangdan-zai--ju-zhong > .zhuangtai-ju-zhong-ke')).toContain('flex: 1')
  })

  it('好友聊天：空态块撑满聊天页并整体居中，壳不再顶出宿主高度', () => {
    expect(规则体(聊天源, '.liaotian-yemian')).toContain('height: 100%')
    const 空态 = 规则体(聊天源, '.liaotian-yemian > .kong-tai')
    expect(空态).toContain('flex: 1')
    expect(空态).toContain('min-height: 0')
    expect(空态).toContain('justify-content: center')
    const 壳 = 规则体(聊天源, '.liaotian-yemian > .kong-tai > .zhuangtai-ju-zhong-ke')
    expect(壳).toContain('height: auto')
    expect(壳).toContain('min-height: 0')
  })

  function 排行榜面板(): string {
    const 起 = 排行源.indexOf('.bangdan-ceng {')
    return 排行源.slice(起, 排行源.indexOf('}', 起))
  }
})

describe('样式下沉到卡片：克隆在真 CSS 下读得到缩进变量', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('卡片克隆的计算值里 --zhanji-yi-dong-zuo-kuan 是 74px', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const 仓库 = 使用战绩仓库()
    仓库.fenLeiZhuangTai = 'chengGong'
    仓库.dangAnLieBiao = [台账()] as never
    const 路由 = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<div />' } }],
    })
    await 路由.push('/')
    await 路由.isReady()
    const 包 = mount(过往战绩, {
      global: { plugins: [pinia, 路由] },
      attachTo: document.body,
    })
    await new Promise<void>((解决) => setTimeout(解决, 20))

    const 卡 = document.querySelector('.zhanji-kapian') as HTMLElement
    expect(卡, '战绩页应渲染出卡片').not.toBeNull()
    const 克隆 = 卡.cloneNode(true) as HTMLElement
    document.body.appendChild(克隆)
    expect(getComputedStyle(克隆).getPropertyValue('--zhanji-yi-dong-zuo-kuan').trim()).toBe('74px')

    包.unmount()
  })
})
