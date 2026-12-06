import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import { VueDraggable } from 'vue-draggable-plus'
import { use拖拽兜底 } from '@/composables/use拖拽兜底'

const 已挂载: VueWrapper[] = []

afterEach(() => {
  while (已挂载.length) 已挂载.pop()?.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

interface 真库装置 {
  保存排序: ReturnType<typeof vi.fn>
  复位: ReturnType<typeof vi.fn>
  结束次数: ReturnType<typeof vi.fn>
  开始次数: ReturnType<typeof vi.fn>
  设定结束钩子: (钩子: () => void) => void
}

function 造指针(类型: string, x: number, y: number): PointerEvent {
  return new PointerEvent(类型, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    pointerId: 1,
    pointerType: 'mouse',
  })
}

async function 等帧(): Promise<void> {
  await new Promise<void>((解决) => requestAnimationFrame(() => 解决()))
  await new Promise<void>((解决) => setTimeout(解决, 0))
}

async function 等一拍(): Promise<void> {
  await new Promise<void>((解决) => setTimeout(解决, 10))
}

function body残留(): Element[] {
  return Array.from(document.body.children).filter((节点) => 节点.classList.contains('sortable-drag'))
}

function 挂真库(): 真库装置 & { 包: VueWrapper } {
  const 保存排序 = vi.fn()
  const 复位 = vi.fn()
  const 结束次数 = vi.fn()
  const 开始次数 = vi.fn()
  let 结束钩子: (() => void) | null = null
  const 条目 = ref(['a', 'b', 'c'])
  const 组件 = defineComponent({
    setup() {
      const { 记录拖拽开始, 记录拖拽结束 } = use拖拽兜底({
        容器选择器: '.ce-shi-lie',
        拖拽类名: 'sortable-drag',
        幽灵类名: 'sortable-ghost',
        选中类名: 'sortable-chosen',
        复位,
      })
      return () =>
        h(
          VueDraggable,
          {
            modelValue: 条目.value,
            class: 'ce-shi-lie',
            animation: 0,
            ghostClass: 'sortable-ghost',
            chosenClass: 'sortable-chosen',
            dragClass: 'sortable-drag',
            fallbackClass: 'sortable-drag',
            forceFallback: true,
            fallbackOnBody: true,
            onStart: () => {
              开始次数()
              记录拖拽开始()
            },
            onEnd: () => {
              记录拖拽结束()
              结束次数()
              保存排序(条目.value)
              结束钩子?.()
            },
          },
          {
            default: () =>
              条目.value.map((项) => h('div', { class: 'ce-shi-ka', 'data-id': 项 }, 项)),
          },
        )
    },
  })
  const 包 = mount(组件, { attachTo: document.body })
  已挂载.push(包)
  return {
    包,
    保存排序,
    复位,
    结束次数,
    开始次数,
    设定结束钩子: (钩子: () => void) => {
      结束钩子 = 钩子
    },
  }
}

async function 真库起拖(): Promise<void> {
  await nextTick()
  await new Promise<void>((解决) => setTimeout(解决, 20))
  const 首卡 = document.querySelector('.ce-shi-ka') as HTMLElement
  首卡.dispatchEvent(造指针('pointerdown', 5, 5))
  await 等一拍()
  document.dispatchEvent(造指针('pointermove', 15, 35))
  await 等一拍()
}

describe('真库集成：force-fallback 拖拽中途失焦只收一次尾', () => {
  it('库确实进了 fallback 拖拽，blur 后保存排序恰好一次、@end 一次、body 无副本', async () => {
    const 装置 = 挂真库()
    await 真库起拖()

    expect(装置.开始次数, '库必须真的派发 start，否则本用例等于没测库').toHaveBeenCalledTimes(1)
    expect(body残留(), 'fallback-on-body 的克隆应挂在 body 上').toHaveLength(1)

    window.dispatchEvent(new Event('blur'))
    await 等帧()
    await 等帧()

    expect(装置.保存排序).toHaveBeenCalledTimes(1)
    expect(装置.结束次数, '@end 只能来一次，克隆才会被清干净').toHaveBeenCalledTimes(1)
    expect(装置.复位).toHaveBeenCalledTimes(1)
    expect(body残留()).toEqual([])
    expect(document.querySelectorAll('.sortable-ghost, .sortable-chosen')).toHaveLength(0)
  })

  it('页面转入后台只回滚：保存排序 0 次、@end 不触发、克隆照样清掉', async () => {
    const 装置 = 挂真库()
    await 真库起拖()
    const 原状态 = Object.getOwnPropertyDescriptor(document, 'visibilityState')
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })

    document.dispatchEvent(new Event('visibilitychange'))
    await 等帧()

    expect(装置.保存排序, '后台冻结时不得把中途序提交给服务端').not.toHaveBeenCalled()
    expect(装置.结束次数).not.toHaveBeenCalled()
    expect(装置.复位).toHaveBeenCalledTimes(1)
    expect(body残留()).toEqual([])
    if (原状态) Object.defineProperty(document, 'visibilityState', 原状态)
  })

  it('回滚之后真的松手也不会补提交：页面侧后台回滚闸门接到 @end 更早处', async () => {
    const 装置 = 挂真库()
    await 真库起拖()
    const 原状态 = Object.getOwnPropertyDescriptor(document, 'visibilityState')
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    await 等帧()

    document.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: 25, clientY: 60 }),
    )
    await 等帧()

    expect(装置.保存排序).toHaveBeenCalledTimes(1)
    if (原状态) Object.defineProperty(document, 'visibilityState', 原状态)
  })
})

describe('正常松手也要兜底：@end 之后一帧内清掉残留', () => {
  it('@end 里甩到 body 的 .sortable-drag 下一帧被清，保存排序不受影响', async () => {
    const 装置 = 挂真库()
    装置.设定结束钩子(() => {
      const 残 = document.createElement('div')
      残.className = 'ce-shi-ka sortable-drag'
      document.body.appendChild(残)
    })
    await 真库起拖()

    document.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: 25, clientY: 60 }),
    )
    expect(装置.结束次数).toHaveBeenCalledTimes(1)
    expect(body残留(), '@end 当时副本还在，正说明这条兜底补的是正常松手路径').toHaveLength(1)

    await 等帧()
    expect(body残留()).toEqual([])
    expect(装置.保存排序).toHaveBeenCalledTimes(1)
  })

  it('正常松手后不见残留时才不会被误判：没有拖拽时失焦不动页面其它副本', async () => {
    const 装置 = 挂真库()
    await 真库起拖()
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }))
    await 等帧()
    const 他人副本 = document.createElement('div')
    他人副本.className = 'bie-de-tuo-zhuai'
    document.body.appendChild(他人副本)

    window.dispatchEvent(new Event('blur'))
    await 等帧()

    expect(装置.保存排序).toHaveBeenCalledTimes(1)
    expect(document.body.contains(他人副本)).toBe(true)
  })
})
