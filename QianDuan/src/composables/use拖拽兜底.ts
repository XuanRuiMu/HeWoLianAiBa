import { onBeforeUnmount } from 'vue'

export interface 拖拽兜底选项 {
  容器选择器: string
  拖拽类名: string
  幽灵类名: string
  选中类名: string
  复位?: () => void
}

export interface 拖拽兜底接口 {
  记录拖拽开始: () => void
  记录拖拽结束: () => void
  清理拖拽残留: () => void
}

export function use拖拽兜底(选项: 拖拽兜底选项): 拖拽兜底接口 {
  let 本次拖拽中 = false
  let 监听已挂 = false

  function 清理拖拽残留(): void {
    if (typeof document === 'undefined') return
    for (const 节点 of Array.from(document.body.children)) {
      if (节点.classList.contains(选项.拖拽类名)) 节点.remove()
    }
    const 容器 = document.querySelector(选项.容器选择器)
    const 卡片们 = 容器?.querySelectorAll<HTMLElement>(`.${选项.幽灵类名}, .${选项.选中类名}`) ?? []
    for (const 卡片 of Array.from(卡片们)) {
      卡片.classList.remove(选项.幽灵类名, 选项.选中类名)
    }
  }

  function 卸载监听(): void {
    if (!监听已挂) return
    监听已挂 = false
    window.removeEventListener('pointercancel', 兜底命中, true)
    window.removeEventListener('blur', 兜底命中)
    document.removeEventListener('visibilitychange', 可见性变化)
  }

  function 兜底命中(): void {
    const 仍在拖拽 = 本次拖拽中
    本次拖拽中 = false
    if (仍在拖拽) document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    清理拖拽残留()
    if (仍在拖拽) 选项.复位?.()
  }

  function 可见性变化(): void {
    if (document.visibilityState === 'hidden') 兜底命中()
  }

  function 记录拖拽开始(): void {
    本次拖拽中 = true
    if (监听已挂) return
    监听已挂 = true
    window.addEventListener('pointercancel', 兜底命中, true)
    window.addEventListener('blur', 兜底命中)
    document.addEventListener('visibilitychange', 可见性变化)
  }

  function 记录拖拽结束(): void {
    本次拖拽中 = false
    卸载监听()
  }

  onBeforeUnmount(() => {
    卸载监听()
    本次拖拽中 = false
    清理拖拽残留()
    选项.复位?.()
  })

  return { 记录拖拽开始, 记录拖拽结束, 清理拖拽残留 }
}
