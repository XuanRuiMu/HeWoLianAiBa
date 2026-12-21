import { nextTick, onActivated, onBeforeUnmount, onDeactivated } from 'vue'
import { useRoute } from 'vue-router'
import { 免全局过渡 } from '@/router/过渡策略'
import { 声明页面就绪, 标记页面就绪, 撤销页面就绪 } from '@/router/页面就绪'

export const 单图解码上限毫秒 = 1500

type 可解码图 = HTMLImageElement & { decode?: () => Promise<void> }

function 在视口内(图: Element): boolean {
  if (typeof 图.getBoundingClientRect !== 'function') return false
  const 框 = 图.getBoundingClientRect()
  if (!(框.width > 0) || !(框.height > 0)) return false
  const 视高 = typeof window === 'undefined' ? 800 : window.innerHeight || 800
  return 框.top < 视高 && 框.bottom > 0
}

function 解一张(图: 可解码图): Promise<void> {
  if (typeof 图.decode !== 'function') return Promise.resolve()
  let 定时: ReturnType<typeof setTimeout> | null = null
  const 超时 = new Promise<void>((jieJue) => {
    定时 = setTimeout(jieJue, 单图解码上限毫秒)
  })
  return Promise.race([Promise.resolve().then(() => 图.decode?.()).catch(() => undefined), 超时]).finally(
    () => {
      if (定时 !== null) clearTimeout(定时)
    },
  )
}

export async function 解码首屏图片(根: ParentNode = document): Promise<void> {
  const 图列 = Array.from(根.querySelectorAll('img')).filter((图) => 在视口内(图))
  await Promise.all(图列.map((图) => 解一张(图 as 可解码图)))
}

function 取路由对象(): { path?: unknown; meta?: unknown } | undefined {
  try {
    return useRoute() as { path?: unknown; meta?: unknown } | undefined
  } catch {
    return undefined
  }
}

export function use页面就绪(取容器?: () => ParentNode | null): {
  上报就绪: () => void
  首屏就绪: () => Promise<void>
} {
  const 路由 = 取路由对象()
  const 免上报 = 免全局过渡(路由?.meta)
  const 取路径 = (): string => (路由 && typeof 路由.path === 'string' ? 路由.path : '')
  let 已声明路径 = 取路径()
  let 已上报 = false
  if (!免上报 && 已声明路径) 声明页面就绪(已声明路径)

  function 对齐声明(): void {
    const 当前 = 取路径()
    if (!当前 || 当前 === 已声明路径) return
    已声明路径 = 当前
    已上报 = false
    if (免上报) return
    声明页面就绪(当前)
  }

  function 上报就绪(): void {
    if (免上报 || 已上报) return
    对齐声明()
    if (!已声明路径) return
    已上报 = true
    标记页面就绪(已声明路径)
  }

  async function 首屏就绪(): Promise<void> {
    if (免上报) return
    await nextTick()
    await 解码首屏图片(取容器?.() ?? document)
    上报就绪()
  }

  onActivated(() => {
    对齐声明()
  })

  onDeactivated(() => {
    已上报 = false
  })

  onBeforeUnmount(() => {
    if (已声明路径) 撤销页面就绪(已声明路径)
  })

  return { 上报就绪, 首屏就绪 }
}
