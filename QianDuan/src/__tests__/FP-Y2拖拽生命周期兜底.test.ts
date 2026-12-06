import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { use拖拽兜底, type 拖拽兜底接口 } from '@/composables/use拖拽兜底'

interface 挂载结果 {
  接口: 拖拽兜底接口
  复位: ReturnType<typeof vi.fn>
  卸载: () => void
}

const 已挂载: Array<() => void> = []

function 挂载兜底(): 挂载结果 {
  const 复位 = vi.fn()
  let 暴露: 拖拽兜底接口 | null = null
  const 应用 = createApp({
    setup() {
      暴露 = use拖拽兜底({
        容器选择器: '.ce-shi-rong-qi',
        拖拽类名: 'sortable-drag',
        幽灵类名: 'sortable-ghost',
        选中类名: 'sortable-chosen',
        复位,
      })
      return () => null
    },
  })
  const 宿主 = document.createElement('div')
  document.body.appendChild(宿主)
  应用.mount(宿主)
  const 卸载 = () => {
    应用.unmount()
    宿主.remove()
  }
  已挂载.push(卸载)
  return { 接口: 暴露 as unknown as 拖拽兜底接口, 复位, 卸载 }
}

interface 舞台 {
  卡: HTMLElement
  克隆: HTMLElement
}

function 布置舞台(): 舞台 {
  const 容器 = document.createElement('div')
  容器.className = 'ce-shi-rong-qi'
  const 卡 = document.createElement('div')
  卡.className = 'ce-shi-ka sortable-ghost sortable-chosen'
  容器.appendChild(卡)
  document.body.appendChild(容器)
  const 克隆 = document.createElement('div')
  克隆.className = 'ce-shi-ka sortable-drag'
  document.body.appendChild(克隆)
  return { 卡, 克隆 }
}

function 残留克隆(): Element[] {
  return Array.from(document.body.children).filter((节点) => 节点.classList.contains('sortable-drag'))
}

afterEach(() => {
  while (已挂载.length) 已挂载.pop()?.()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('拖拽兜底：失焦与指针取消都能把库留下的克隆与标记清掉', () => {
  it('pointercancel 命中后清副本、清真卡标记、复位页面状态，并合成 mouseup 让库走 _onDrop', () => {
    const { 接口, 复位 } = 挂载兜底()
    const { 卡 } = 布置舞台()
    const 鼠标松开 = vi.fn()
    document.addEventListener('mouseup', 鼠标松开)

    接口.记录拖拽开始()
    window.dispatchEvent(new Event('pointercancel'))

    expect(残留克隆(), 'body 直接子元素里不得留 .sortable-drag 副本').toEqual([])
    expect(卡.classList.contains('sortable-ghost')).toBe(false)
    expect(卡.classList.contains('sortable-chosen')).toBe(false)
    expect(鼠标松开).toHaveBeenCalledTimes(1)
    expect(复位).toHaveBeenCalledTimes(1)
    document.removeEventListener('mouseup', 鼠标松开)
  })

  it('窗口失焦走提交路径：清克隆、复位页面状态并合成 mouseup 落库', () => {
    const { 接口, 复位 } = 挂载兜底()
    const { 卡 } = 布置舞台()
    const 鼠标松开 = vi.fn()
    document.addEventListener('mouseup', 鼠标松开)

    接口.记录拖拽开始()
    window.dispatchEvent(new Event('blur'))

    expect(残留克隆()).toEqual([])
    expect(卡.classList.contains('sortable-ghost')).toBe(false)
    expect(复位).toHaveBeenCalledTimes(1)
    expect(复位).toHaveBeenCalledWith('提交')
    expect(鼠标松开).toHaveBeenCalledTimes(1)
    document.removeEventListener('mouseup', 鼠标松开)
  })

  it('页面转入后台只回滚不提交：清克隆但不合成 mouseup', () => {
    const { 接口, 复位 } = 挂载兜底()
    const { 卡 } = 布置舞台()
    const 鼠标松开 = vi.fn()
    document.addEventListener('mouseup', 鼠标松开)
    const 原状态 = Object.getOwnPropertyDescriptor(document, 'visibilityState')
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })

    接口.记录拖拽开始()
    document.dispatchEvent(new Event('visibilitychange'))

    expect(鼠标松开, '后台冻结时不得替库收尾提交，否则中途序被当作最终序').not.toHaveBeenCalled()
    expect(复位).toHaveBeenCalledTimes(1)
    expect(复位).toHaveBeenCalledWith('回滚')
    expect(残留克隆()).toEqual([])
    expect(卡.classList.contains('sortable-ghost')).toBe(false)
    if (原状态) Object.defineProperty(document, 'visibilityState', 原状态)
    document.removeEventListener('mouseup', 鼠标松开)
  })

  it('回滚之后再失焦不重复复位，也不补提交', () => {
    const { 接口, 复位 } = 挂载兜底()
    布置舞台()
    const 鼠标松开 = vi.fn()
    document.addEventListener('mouseup', 鼠标松开)
    const 原状态 = Object.getOwnPropertyDescriptor(document, 'visibilityState')
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })

    接口.记录拖拽开始()
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('blur'))

    expect(复位).toHaveBeenCalledTimes(1)
    expect(鼠标松开).not.toHaveBeenCalled()
    if (原状态) Object.defineProperty(document, 'visibilityState', 原状态)
    document.removeEventListener('mouseup', 鼠标松开)
  })

  it('容器选择器命中多个实例时逐个清理，不只清第一个', () => {
    const { 接口, 复位 } = 挂载兜底()
    布置舞台()
    const 第二容器 = document.createElement('div')
    第二容器.className = 'ce-shi-rong-qi'
    const 第二卡 = document.createElement('div')
    第二卡.className = 'ce-shi-ka sortable-ghost'
    第二容器.appendChild(第二卡)
    const 第二克隆 = document.createElement('div')
    第二克隆.className = 'ce-shi-ka sortable-drag'
    第二容器.appendChild(第二克隆)
    document.body.appendChild(第二容器)

    接口.记录拖拽开始()
    window.dispatchEvent(new Event('blur'))

    expect(第二容器.querySelectorAll('.sortable-drag')).toHaveLength(0)
    expect(第二卡.classList.contains('sortable-ghost')).toBe(false)
    expect(复位).toHaveBeenCalledTimes(1)
  })

  it('兜底已命中一次后，同一次拖拽里的后续事件只补清理，不重复复位也不再合成 mouseup', () => {
    const { 接口, 复位 } = 挂载兜底()
    const { 卡 } = 布置舞台()
    const 鼠标松开 = vi.fn()
    document.addEventListener('mouseup', 鼠标松开)

    接口.记录拖拽开始()
    window.dispatchEvent(new Event('blur'))
    const 二次残留 = document.createElement('div')
    二次残留.className = 'ce-shi-ka sortable-drag'
    document.body.appendChild(二次残留)
    卡.classList.add('sortable-ghost')
    window.dispatchEvent(new Event('pointercancel'))

    expect(残留克隆(), '第二次命中仍要清掉新冒出的副本').toEqual([])
    expect(卡.classList.contains('sortable-ghost')).toBe(false)
    expect(复位).toHaveBeenCalledTimes(1)
    expect(鼠标松开, '库已经走过一次 _onDrop，不得再补第二次').toHaveBeenCalledTimes(1)
  })

  it('没进入拖拽时监听不挂，失焦不误伤页面里其它拖拽', () => {
    const { 复位 } = 挂载兜底()
    布置舞台()
    const 鼠标松开 = vi.fn()
    document.addEventListener('mouseup', 鼠标松开)

    window.dispatchEvent(new Event('blur'))
    window.dispatchEvent(new Event('pointercancel'))

    expect(鼠标松开).not.toHaveBeenCalled()
    expect(复位).not.toHaveBeenCalled()
    expect(残留克隆()).toHaveLength(1)
  })

  it('组件卸载时把遗留副本一起带走', () => {
    const { 接口, 卸载 } = 挂载兜底()
    布置舞台()
    接口.记录拖拽开始()
    卸载()

    expect(残留克隆()).toEqual([])
  })
})

describe('拖拽兜底接入点：过往战绩与战绩分类管理', () => {
  const 战绩源 = readFileSync(resolve(__dirname, '../views/过往战绩.vue'), 'utf8')
  const 分类源 = readFileSync(resolve(__dirname, '../components/战绩分类管理.vue'), 'utf8')
  const 战绩脚本 = /<script[^>]*>([\s\S]*?)<\/script>/.exec(战绩源)?.[1] ?? ''
  const 战绩模板 = /<template>([\s\S]*)<\/template>/.exec(战绩源)?.[1] ?? ''
  const 气泡源 = readFileSync(resolve(__dirname, '../components/气泡主题选择器.vue'), 'utf8')
  const 背景源 = readFileSync(resolve(__dirname, '../components/聊天背景设置.vue'), 'utf8')
  const 战绩样式 = [...战绩源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((匹) => 匹[1]).join('\n')

  it('战绩页在 @start 挂兜底、在 @end 摘兜底，收尾一处写全五项且 @end 与兜底共用', () => {
    expect(战绩源).toContain("import { use拖拽兜底 } from '@/composables/use拖拽兜底'")
    expect(战绩脚本).toContain('复位: (原因) => {')
    expect(战绩脚本).toContain("后台回滚中 = 原因 === '回滚'")
    const 收尾函数 = 战绩脚本.slice(
      战绩脚本.indexOf('function 收尾拖拽'),
      战绩脚本.indexOf('const { 记录拖拽开始'),
    )
    expect(收尾函数).toContain('tuoZhuaiZhong.value = false')
    expect(收尾函数).toContain('yuLanShunXu.value = []')
    expect(收尾函数).toContain('window.getSelection()?.removeAllRanges()')
    expect(收尾函数).toContain('boFangFuZheng(luoWeiId)')
    expect(收尾函数).toContain('tuoZhuaiKaPianId = null')
    const 开始函数 = 战绩脚本.slice(
      战绩脚本.indexOf('function onTuoZhuaiKaiShi'),
      战绩脚本.indexOf('function qingChuFuZheng'),
    )
    expect(开始函数).toContain('后台回滚中 = false')
    expect(开始函数).toContain('记录拖拽开始()')
    const 结束函数 = 战绩脚本.slice(
      战绩脚本.indexOf('function onTuoZhuaiJieShu'),
      战绩脚本.indexOf('async function yidongJiLu'),
    )
    expect(结束函数).toContain('记录拖拽结束()')
    expect(结束函数).toContain('if (后台回滚中) {')
    expect(结束函数.indexOf('if (后台回滚中) {')).toBeLessThan(
      结束函数.indexOf('tiJiaoWanZhengPaiXu(quanBuIds, false)'),
    )
    expect(结束函数).toContain('收尾拖拽(luoWeiId)')
    expect(收尾函数.length).toBeGreaterThan(0)
  })

  it('战绩页兜底范围钉在本页卡片容器，避免误伤其它页面的 Sortable', () => {
    const 选项 = 战绩脚本.slice(
      战绩脚本.indexOf('const { 记录拖拽开始'),
      战绩脚本.indexOf('function buTiFuZhiTuoZhuaiXuanZhong'),
    )
    expect(选项).toContain("容器选择器: '.zhanji-liebiao-neirong'")
    expect(选项).toContain('拖拽类名,')
    expect(选项).toContain('幽灵类名: 拖拽幽灵类名')
    expect(选项).toContain('选中类名: 拖拽选中类名')
  })

  it('类名字面量只写一次：常量同时喂模板与 composable', () => {
    expect(战绩源).toContain("const 拖拽类名 = 'sortable-drag'")
    expect(战绩源).toContain("const 拖拽幽灵类名 = 'sortable-ghost'")
    expect(战绩源).toContain("const 拖拽选中类名 = 'sortable-chosen'")
    expect(战绩源.match(/'sortable-drag'/g) ?? []).toHaveLength(1)
    expect(战绩源.match(/'sortable-ghost'/g) ?? []).toHaveLength(1)
    expect(战绩源.match(/'sortable-chosen'/g) ?? []).toHaveLength(1)
    expect(战绩模板).toContain(':drag-class="拖拽类名"')
    expect(战绩模板).toContain(':fallback-class="拖拽类名"')
    expect(战绩模板).toContain(':ghost-class="拖拽幽灵类名"')
    expect(战绩模板).toContain(':chosen-class="拖拽选中类名"')
  })

  it('战绩分类标签的拖拽同样接兜底，用的是它自己的 fenlei-sortable-* 类名', () => {
    expect(分类源).toContain("import { use拖拽兜底 } from '@/composables/use拖拽兜底'")
    expect(分类源).toContain('@start="记录拖拽开始"')
    expect(分类源).toContain('@end="记录拖拽结束"')
    expect(分类源).toContain("容器选择器: '.fenlei-tuoyuan-zu'")
    expect(分类源).toContain("const 拖拽类名 = 'fenlei-sortable-drag'")
    expect(分类源).toContain("const 拖拽幽灵类名 = 'fenlei-sortable-ghost'")
    expect(分类源).toContain("const 拖拽选中类名 = 'fenlei-sortable-chosen'")
    expect(分类源).toContain('拖拽类名,')
    expect(分类源).toContain('幽灵类名: 拖拽幽灵类名')
    expect(分类源).toContain('选中类名: 拖拽选中类名')
    expect(分类源.match(/'fenlei-sortable-drag'/g) ?? []).toHaveLength(1)
    expect(分类源).toContain(':drag-class="拖拽类名"')
  })

  it('外观两处 force-fallback 拖拽也接兜底，无复位回调', () => {
    for (const 源 of [气泡源, 背景源]) {
      expect(源).toContain("import { use拖拽兜底 } from '@/composables/use拖拽兜底'")
      expect(源).toContain('@start="记录拖拽开始"')
      expect(源).toContain('@end="记录拖拽结束"')
      expect(源).toMatch(/拖拽类名: 'sortable-drag'/)
      expect(源).not.toContain('复位:')
    }
    expect(气泡源).toContain("容器选择器: '.qi-pao-tuo-qu'")
    expect(背景源).toContain("容器选择器: '.bei-jing-tuo-qu'")
  })

  it('卡片缩进变量下沉到 .zhanji-kapian，克隆随卡片继承，窄屏按钮组不再左移', () => {
    const 卡片规则 = /\.zhanji-kapian\s*\{([^}]*)\}/.exec(战绩样式)?.[1] ?? ''
    expect(卡片规则).toContain('--zhanji-yi-dong-zuo-kuan: 74px')
    const 页面规则 = /\.zhanji-yemian\s*\{([^}]*)\}/.exec(战绩样式)?.[1] ?? ''
    expect(页面规则).not.toContain('--zhanji-yi-dong-zuo-kuan')
  })
})
