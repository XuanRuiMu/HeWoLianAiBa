import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ZhuangTaiJuZhongKe from '@/components/状态居中壳.vue'

const 壳源 = readFileSync(resolve(__dirname, '../components/状态居中壳.vue'), 'utf8')
const 壳样式 = [...壳源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((匹) => 匹[1]).join('\n')

function 规则体(选择器: string): string {
  const 转义 = 选择器.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const 匹配 = new RegExp(`(?:^|[}\\s])${转义}\\s*\\{([^}]*)\\}`).exec(壳样式)
  expect(匹配, `缺少规则 ${选择器}`).not.toBeNull()
  return (匹配 as RegExpMatchArray)[1]
}

describe('状态居中壳：只做布局，不做语义', () => {
  const 外框 = 规则体('.zhuangtai-ju-zhong-ke')
  const 内层 = 规则体('.zhuangtai-ju-zhong-nei')

  it('单 slot 直通内容，不接管标题、按钮或重试语义', () => {
    expect(壳源).toContain('<slot />')
    expect(壳源).not.toContain('defineProps')
    expect(壳源).not.toContain('<button')
  })

  it('容器铺满并居中：高度撑满宿主、旧版 iOS 有 place-content 回退行', () => {
    expect(外框).toContain('min-height: 100%')
    expect(外框).toContain('height: 100%')
    expect(外框).toMatch(/place-content:\s*center;\s*place-content:\s*safe center/)
    expect(外框).toContain('overflow: auto')
    expect(外框).toContain('width: 100%')
  })

  it('不认识 safe center 的老 WebKit 走 align-content:start，内容超高时顶部不溢出到负向', () => {
    const 回退 = /@supports not \(place-content: safe center\)\s*\{([\s\S]*?)\}\s*$/.exec(壳样式)
    expect(回退, '缺少 @supports not (place-content: safe center) 分支').not.toBeNull()
    expect((回退 as RegExpMatchArray)[1]).toMatch(/\.zhuangtai-ju-zhong-ke\s*\{[^}]*align-content:\s*start/)
  })

  it('内容内层限宽居中，宽度走令牌、调用点可覆盖，通栏报错条不再顶到左边缘', () => {
    expect(内层).toContain('max-width: var(--zhuangtai-ke-nei-kuan')
    expect(内层).not.toMatch(/max-width:\s*\d+px/)
    expect(内层).toContain('margin-inline: auto')
    expect(内层).toContain('width: 100%')
  })

  it('壳只做布局，不再反向依赖 qian-tai-cuo-wu 这类具体组件类', () => {
    expect(壳样式).not.toContain(':deep(')
    expect(壳样式).not.toContain('qian-tai-cuo-wu')
  })

  it('全局 .cuowu-tishi 基类不再自带 margin-top，边距下沉到战绩页两处提示容器', () => {
    const 全局 = readFileSync(resolve(__dirname, '../styles/全局.css'), 'utf8')
    const 基类 = /\.cuowu-tishi\s*\{([^}]*)\}/.exec(全局)?.[1] ?? ''
    expect(基类).not.toContain('margin-top')
    const 战绩 = readFileSync(resolve(__dirname, '../views/过往战绩.vue'), 'utf8')
    expect(战绩).toMatch(/\.zhanji-tishi > \.cuowu-tishi\s*\{[^}]*margin-top:\s*var\(--jiange-xiao\)/)
  })

  it('挂载后内容落在内层，外层只有一层包裹', () => {
    const 包 = mount(ZhuangTaiJuZhongKe, {
      slots: { default: '<p class="ce-shi-nei-rong">内容</p>' },
    })
    const 根 = 包.element as HTMLElement
    expect(根.classList.contains('zhuangtai-ju-zhong-ke')).toBe(true)
    expect(根.children).toHaveLength(1)
    const 内层元素 = 根.firstElementChild as HTMLElement
    expect(内层元素.classList.contains('zhuangtai-ju-zhong-nei')).toBe(true)
    expect(内层元素.querySelector('.ce-shi-nei-rong')?.textContent).toBe('内容')
    包.unmount()
  })
})

describe('状态居中壳接入点', () => {
  const 接入点 = [
    ['views/过往战绩.vue', '过往战绩'],
    ['views/通知页面.vue', '通知页面'],
    ['views/挑战积分榜.vue', '挑战积分榜'],
    ['views/好友聊天.vue', '好友聊天'],
  ] as const

  it.each(接入点)('%s 用壳包住请求错误面', (相对) => {
    const 源 = readFileSync(resolve(__dirname, '..', 相对), 'utf8')
    expect(源).toContain("import ZhuangTaiJuZhongKe from '@/components/状态居中壳.vue'")
    const 壳块 = /<ZhuangTaiJuZhongKe[^>]*>([\s\S]*?)<\/ZhuangTaiJuZhongKe>/.exec(源)
    expect(壳块, '找不到 <ZhuangTaiJuZhongKe> 包裹块').not.toBeNull()
    expect((壳块 as RegExpMatchArray)[1]).toContain('<RequestError')
  })

  it('过往战绩整页报错不再借用空态类，死类 jiaZai-cuoWu-zhuangtai 已删除', () => {
    const 源 = readFileSync(resolve(__dirname, '../views/过往战绩.vue'), 'utf8')
    expect(源).not.toContain('jiaZai-cuoWu-zhuangtai')
    expect(源).toMatch(/<ZhuangTaiJuZhongKe[\s\S]{0,120}zhanKu\.qianTaiCuoWu && dangAnLieBiao\.length === 0/)
  })

  it('战绩页的报错壳交出滚动权：不再与父级滚动容器叠出内层滚动条', () => {
    const 源 = readFileSync(resolve(__dirname, '../views/过往战绩.vue'), 'utf8')
    expect(源).toContain('class="zhanji-cuo-wu-ke"')
    const 规则 = /\.zhanji-yemian \.zhanji-cuo-wu-ke\s*\{([^}]*)\}/.exec(源)?.[1] ?? ''
    expect(规则, '覆盖规则要压过壳自带的 .类[data-v] 特异性').toContain('overflow: visible')
    expect(规则).toContain('height: auto')
  })
})
