import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import 图文输入区 from '@/components/聊天/图文输入区.vue'
import { use待发图文, type BianJiQiDuan } from '@/composables/use待发图文'
import { XiaoXiKuaiLeiXingZhi } from '@/utils/消息内容块'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')
const 输入区源 = 读('components/聊天/图文输入区.vue')

function 造场景(初始文本 = '') {
  const shuRuNeiRong = ref(初始文本)
  const 待发 = use待发图文({ shuRuNeiRong })
  function 上屏(duan: BianJiQiDuan[], xianShiXuanRanIds: string[]): void {
    待发.tongBuCongBianJiQi(duan, xianShiXuanRanIds)
  }
  const 包 = mount(图文输入区, {
    props: {
      kuaiLieBiao: 待发.kuaiLieBiao.value,
      wenBen: shuRuNeiRong.value,
      guangBiao: 待发.guangBiao.value,
      zhanWeiFu: '输入消息',
      zuiDaChangDu: 500,
      'onBian-ji': 上屏,
    },
    attachTo: document.body,
  })
  包.vm.$watch(
    () => [待发.kuaiLieBiao.value.slice(), shuRuNeiRong.value, 待发.guangBiao.value.pianYi] as const,
    async () => {
      await 包.setProps({
        kuaiLieBiao: [...待发.kuaiLieBiao.value],
        wenBen: shuRuNeiRong.value,
        guangBiao: { ...待发.guangBiao.value },
      })
    },
  )
  return { 包, 待发, shuRuNeiRong }
}

async function 刷新() {
  await nextTick()
  await nextTick()
}

async function 触发输入(编辑区: HTMLElement, wenBen: string) {
  编辑区.textContent = wenBen
  const 范围 = document.createRange()
  范围.selectNodeContents(编辑区)
  范围.collapse(false)
  const 选区 = window.getSelection()
  选区?.removeAllRanges()
  选区?.addRange(范围)
  编辑区.dispatchEvent(new Event('input', { bubbles: true }))
  await 刷新()
}

function 发撤销(编辑区: HTMLElement) {
  const shiJian = new KeyboardEvent('keydown', {
    key: 'z',
    code: 'KeyZ',
    ctrlKey: true,
    bubbles: true,
    cancelable: true,
  })
  编辑区.dispatchEvent(shiJian)
  return shiJian
}

describe('FP-05 富文本输入框原生撤销', () => {
  it('Ctrl+Z 不被拦截，交还浏览器原生撤销栈', async () => {
    const { 包 } = 造场景()
    const 编辑区 = 包.get('[data-testid="tuwen-shuruqu"]').element as HTMLElement
    await 触发输入(编辑区, '你好')
    const shiJian = 发撤销(编辑区)
    expect(shiJian.defaultPrevented, 'Ctrl+Z 必须交给浏览器原生撤销，不得 preventDefault').toBe(false)
    包.unmount()
  })

  it('Ctrl+Y 同样不被拦截，保留浏览器原生重做', async () => {
    const { 包 } = 造场景()
    const 编辑区 = 包.get('[data-testid="tuwen-shuruqu"]').element as HTMLElement
    await 触发输入(编辑区, '你好')
    const shiJian = new KeyboardEvent('keydown', {
      key: 'y',
      code: 'KeyY',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    })
    编辑区.dispatchEvent(shiJian)
    expect(shiJian.defaultPrevented).toBe(false)
    包.unmount()
  })

  it('结构变化重绘时不物理清空编辑区，保留浏览器原生撤销历史', async () => {
    const { 包, 待发 } = 造场景('你好')
    await 刷新()
    const 编辑区 = 包.get('[data-testid="tuwen-shuruqu"]').element as HTMLElement
    expect(编辑区.childNodes.length).toBeGreaterThan(0)

    let 清空次数 = 0
    const 原移除 = 编辑区.removeChild.bind(编辑区)
    编辑区.removeChild = ((jieDian: Node) => {
      清空次数 += 1
      return 原移除(jieDian)
    }) as typeof 编辑区.removeChild

    待发.chaRuTuPian(new Blob(['x'], { type: 'image/png' }))
    await 刷新()

    expect(编辑区.querySelectorAll('.dai-fa-kuai--tu')).toHaveLength(1)
    expect(
      清空次数,
      '重绘走增量同步，不得把既有节点全部摘除（物理清空会清掉浏览器撤销历史）',
    ).toBeLessThanOrEqual(1)
    包.unmount()
  })

  it('插入与删除图片块均不物理清空编辑区，且保留增量属性同步', async () => {
    const { 包, 待发 } = 造场景('你好')
    待发.chaRuTuPian(new Blob(['x'], { type: 'image/png' }))
    await 刷新()
    const 编辑区 = 包.get('[data-testid="tuwen-shuruqu"]').element as HTMLElement
    expect(编辑区.querySelectorAll('.dai-fa-kuai--tu')).toHaveLength(1)

    const 图块 = 待发.kuaiLieBiao.value.find((kuai) => kuai.lei_xing === XiaoXiKuaiLeiXingZhi.tuPian)!
    待发.shanChuKuai(图块.id)
    await 刷新()
    expect(编辑区.querySelectorAll('.dai-fa-kuai--tu')).toHaveLength(0)
    expect(编辑区.textContent).toContain('你好')
    包.unmount()
  })

  it('不自建撤销栈、不接路由撤销、不用 execCommand，并保留 composition 链路', () => {
    expect(输入区源).not.toMatch(/router\.forward|router\.back|this\.\$router/)
    expect(输入区源).not.toMatch(/execCommand\(\s*['"](?:undo|redo)/)
    expect(输入区源, '必须保留原生历史保全实现').toContain('function baoLiuYuanShengCheXiao')
    expect(输入区源).toContain('function tongBuJieDianShuXing')
    expect(输入区源).toContain('function jieDianXiangTong')
    expect(输入区源, '禁止物理清空编辑区').not.toMatch(/while\s*\(\s*cao\.firstChild\s*\)\s*cao\.removeChild/)
    expect(输入区源, '不得自建撤销队列替代浏览器原生撤销').not.toMatch(/lishiDuiLie|weiLaiDuiLie/)
    expect(输入区源).not.toMatch(/huan-yuan-zhuang-tai/)
    expect(输入区源).toContain('function kaiShiZuHe()')
    expect(输入区源).toContain('function jieShuZuHe()')
    expect(输入区源).toMatch(/@compositionstart="kaiShiZuHe"/)
    expect(输入区源).toMatch(/@compositionend="jieShuZuHe"/)
  })

  it('两聊天页复用同一输入组件且不残留撤销回灌接线', () => {
    const 聊天页源 = 读('views/聊天页面.vue')
    const 好友页源 = 读('views/好友聊天.vue')
    for (const [ming, yuan] of [
      ['聊天页', 聊天页源],
      ['好友聊天页', 好友页源],
    ] as const) {
      expect(yuan, `${ming}未复用 TuWenShuRuQu`).toContain(
        "import TuWenShuRuQu from '@/components/聊天/图文输入区.vue'",
      )
      expect(yuan, `${ming}未绑定输入区编辑上屏`).toContain('@bian-ji="chuLiShuRuQuBianJi"')
      expect(yuan, `${ming}残留已删除的撤销回灌接线`).not.toContain('@huan-yuan-zhuang-tai')
    }
  })
})
