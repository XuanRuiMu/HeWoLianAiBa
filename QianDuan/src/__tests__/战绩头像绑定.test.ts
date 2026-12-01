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
import type { DangAnXiangQing } from '@/types/类型定义'

const 源码根 = resolve(__dirname, '..')
const 战绩源 = readFileSync(resolve(源码根, 'views/过往战绩.vue'), 'utf8').replace(/\r\n/g, '\n')
const 战绩模板 = /<template>([\s\S]*)<\/template>/.exec(战绩源)?.[1] ?? ''

const 签名头像 = '/api/%E5%AA%92%E4%BD%93/' + 'c'.repeat(64) + '?e=1&u=6ef2a94a-67be-4e9b-9c93-f0a2c9df6f21&t=2&s=abc'

function 台账(覆盖: Partial<DangAnXiangQing> = {}): DangAnXiangQing {
  return {
    id: '2b0f9d16-1c8a-4e0e-9a1f-6c1a4f0c9d21',
    jiao_se_id: '9c3a0f52-9e5e-4c47-8b6c-3c8d6c0b1a55',
    jiao_se_ming_zi: '沈知夏',
    tou_xiang: 签名头像,
    shi_fou_zha_xing: undefined,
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
    ...覆盖,
  }
}

async function 挂载战绩(台账列表: DangAnXiangQing[]) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const 仓库 = 使用战绩仓库()
  仓库.fenLeiZhuangTai = 'chengGong'
  仓库.dangAnLieBiao = 台账列表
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
  return 包
}

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('过往战绩头像：模板不再写死 null，绑定真实字段', () => {
  it('模板里不存在写死的 :tou-xiang="null"（这就是所有卡片都显示 ? 的直接原因）', () => {
    expect(战绩模板).not.toContain(':tou-xiang="null"')
    expect(战绩源).not.toContain(':tou-xiang="null"')
  })

  it('头像位绑定档案上的 tou_xiang 字段，且显式声明角色身份', () => {
    const 头像位 = /<TouXiang([\s\S]*?)\/>/.exec(战绩模板)?.[1] ?? ''
    expect(头像位, '缺战绩卡头像位').not.toBe('')
    expect(头像位).toContain('class="zhanji-touxiang"')
    expect(头像位).toContain(':tou-xiang="dangAn.tou_xiang"')
    expect(头像位).toContain('shen-fen="jiaose"')
    expect(头像位).toContain(':mo-ren-zi="touXiangMoRenZi(dangAn)"')
  })

  it('兜底字取角色名首字，名字缺失才退回组件兜底常量', () => {
    const 兜底函数 = /function touXiangMoRenZi\(dangAn: 档案详情\): string \{([\s\S]*?)\n\}/.exec(战绩源)?.[1] ?? ''
    expect(兜底函数).not.toBe('')
    expect(兜底函数).toContain('jiao_se_ming_zi')
    expect(兜底函数).toContain('MoRenZi.jiaose')
  })
})

describe('过往战绩头像：底板彻底删除，头像直接站在卡片上', () => {
  it('模板与样式里都不再有包头像的 zhanji-wei 底板，不留空壳', () => {
    expect(战绩模板).not.toContain('zhanji-wei')
    expect(战绩源).not.toContain('zhanji-wei')
  })

  it('头像元素是左栏的直接子元素，中间不再夹一层装饰方块', () => {
    expect(战绩模板).toMatch(/<div class="zhanji-zuo">\s*<TouXiang[\s\S]*?class="zhanji-touxiang"/)
  })

  it('头像槽规则只负责尺寸与不收缩，不带底色、描边、投影（不是调透明，是不画）', () => {
    const 头像槽规则 = /\.zhanji-zuo > \.zhanji-touxiang \{([^}]*)\}/.exec(战绩源)?.[1] ?? ''
    expect(头像槽规则, '缺 .zhanji-zuo > .zhanji-touxiang 尺寸规则').not.toBe('')
    expect(头像槽规则).toContain('width: 44px')
    expect(头像槽规则).toContain('height: 44px')
    expect(头像槽规则).toContain('flex-shrink: 0')
    expect(头像槽规则).not.toMatch(/background/)
    expect(头像槽规则).not.toMatch(/(?:^|;|\s)border/)
    expect(头像槽规则).not.toMatch(/box-shadow/)
    expect(战绩源).not.toMatch(/\.zhanji-touxiang[^{]*\{[^}]*background/)
  })
})

describe('过往战绩头像：有值时就真渲染图片', () => {
  it('档案带签名地址时渲染 img，且 src 就是该地址', async () => {
    const 包 = await 挂载战绩([台账()])
    const 头像 = 包.find('.zhanji-zuo > .zhanji-touxiang')
    expect(头像.exists()).toBe(true)
    expect(头像.element.tagName).toBe('IMG')
    expect(头像.classes()).toContain('touxiang')
    const 图 = 包.find('img.zhanji-touxiang')
    expect(图.exists(), '有头像却不渲染 img ⇒ 绑定没生效').toBe(true)
    expect(图.attributes('src')).toBe(签名头像)
    expect(包.find('span.touxiang--zi').exists()).toBe(false)
    expect(包.find('.zhanji-wei').exists()).toBe(false)
    包.unmount()
  })

  it('所有卡片都各自取自己的头像，不是共用一个空值', async () => {
    const 第二张 = '/api/%E5%AA%92%E4%BD%93/' + 'd'.repeat(64) + '?e=1&u=6ef2a94a-67be-4e9b-9c93-f0a2c9df6f21&t=3&s=def'
    const 包 = await 挂载战绩([
      台账(),
      台账({ id: '4c1d2e3f-5a6b-4c7d-8e9f-0a1b2c3d4e5f', jiao_se_ming_zi: '林见月', tou_xiang: 第二张 }),
    ])
    const 图们 = 包.findAll('img.zhanji-touxiang')
    expect(图们).toHaveLength(2)
    expect(图们.map((项) => 项.attributes('src'))).toEqual([签名头像, 第二张])
    包.unmount()
  })

  it('头像为空时退回首字，不渲染破图', async () => {
    const 包 = await 挂载战绩([台账({ tou_xiang: null, jiao_se_ming_zi: '沈知夏' })])
    expect(包.find('img.zhanji-touxiang').exists()).toBe(false)
    const 字 = 包.find('span.zhanji-touxiang')
    expect(字.exists()).toBe(true)
    expect(字.classes()).toContain('touxiang--zi')
    expect(字.text()).toBe('沈')
    包.unmount()
  })

  it('名字也缺失时退到 ? 兜底常量，不出现空元素', async () => {
    const 包 = await 挂载战绩([台账({ tou_xiang: null, jiao_se_ming_zi: '' })])
    const 字 = 包.find('span.zhanji-touxiang.touxiang--zi')
    expect(字.exists()).toBe(true)
    expect(字.text()).toBe('?')
    包.unmount()
  })

  it('图片加载失败后退回首字（优雅退化，不留破图）', async () => {
    const 包 = await 挂载战绩([台账()])
    const 图 = 包.find('img.zhanji-touxiang')
    expect(图.exists()).toBe(true)
    await 图.trigger('error')
    expect(包.find('img.zhanji-touxiang').exists()).toBe(false)
    expect(包.find('span.zhanji-touxiang.touxiang--zi').text()).toBe('沈')
    包.unmount()
  })
})
