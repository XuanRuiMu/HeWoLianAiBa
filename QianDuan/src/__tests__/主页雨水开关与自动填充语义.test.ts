import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import 横条输入框 from '@/components/表单/横条输入框.vue'
import 长方框输入框 from '@/components/表单/长方框输入框.vue'
import { 使用用户设置仓库 } from '@/stores/用户设置'
import { huoQuFanYi } from '@/config/翻译表'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string) => readFileSync(resolve(源码根, 相对), 'utf8').replace(/\r\n/g, '\n')
const 本地产 = (件: string) => `hewolianba_${件}`

describe('主页背景雨水开关：状态镜像三维背景的真实天气', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('不预设雨天，收到背景上报后才显示对应图标', () => {
    const 仓库 = 使用用户设置仓库()
    expect(仓库.zhuYeBeiJingYuShui).toBe(false)
    仓库.tongBuZhuYeBeiJingYuShui(true)
    expect(仓库.zhuYeBeiJingYuShui).toBe(true)
  })

  it('点击切换递增请求计数，背景上报只同步状态不再回发消息', () => {
    const 仓库 = 使用用户设置仓库()
    const 起点 = 仓库.zhuYeBeiJingYuShuiQingQiu
    仓库.tongBuZhuYeBeiJingYuShui(true)
    expect(仓库.zhuYeBeiJingYuShuiQingQiu).toBe(起点)
    仓库.qieHuanZhuYeBeiJingYuShui(false)
    expect(仓库.zhuYeBeiJingYuShui).toBe(false)
    expect(仓库.zhuYeBeiJingYuShuiQingQiu).toBe(起点 + 1)
  })

  it('天气状态不再写入本地存储，刷新后由背景重新上报', () => {
    const 仓库 = 使用用户设置仓库()
    仓库.qieHuanZhuYeBeiJingYuShui(true)
    expect(localStorage.length).toBe(0)
  })

  it('菜单雨水项是单行点击切换，文案精确为切换雨水状态', () => {
    const 菜单 = 读('components/全局菜单.vue')
    expect(huoQuFanYi('caidan', 'qieHuanYuShuiZhuangTai')).toBe('切换雨水状态')
    expect(菜单).toContain('role="menuitem"')
    expect(菜单).toContain(':aria-pressed="设置仓库.zhuYeBeiJingYuShui"')
    expect(菜单).toContain('@click="qieHuanZhuYeYuShui"')
    expect(菜单).toContain("huoQuFanYi('caidan', 'qieHuanYuShuiZhuangTai')")
    expect(菜单).toContain('设置仓库.qieHuanZhuYeBeiJingYuShui(!设置仓库.zhuYeBeiJingYuShui)')
    expect(菜单).not.toContain("'xiaYu'")
    expect(菜单).not.toContain("'tingYu'")
    expect(菜单).not.toContain('menuitemcheckbox')
    expect(菜单).not.toContain('qita-caidan-kaiguan')
  })

  it('雨水菜单项保留 44px 热区，图标走内联 SVG 与设计令牌', () => {
    const 菜单 = 读('components/全局菜单.vue')
    expect(菜单).toContain('.qita-caidan-xiangmu--yu-shui {\n  min-height: 44px;')
    expect(菜单).toContain('width: var(--daohanglan-tubiao-chi)')
    expect(菜单).toContain('height: var(--caidan-tubiao-chi)')
    expect(读('styles/设计令牌.css')).toContain('--daohanglan-tubiao-chi: 18px;')
    expect(读('styles/设计令牌.css')).toContain('--caidan-tubiao-chi: 14px;')
    expect(菜单).toContain('stroke="currentColor"')
  })

  it('晴天与雨天走同一个 Lucide 天气图标组件，雨线只在雨天渲染', () => {
    const 图标 = 读('components/天气图标.vue')
    const 菜单 = 读('components/全局菜单.vue')
    expect(菜单).toContain('<TianQiTuBiao :yu-shui="设置仓库.zhuYeBeiJingYuShui" />')
    expect(菜单.match(/<TianQiTuBiao /g)?.length).toBe(2)
    expect(图标).toContain("from '@lucide/vue'")
    expect(图标).toContain('CloudRain')
    expect(图标).toContain('CloudSun')
    expect(图标).toContain('v-if="yuShui"')
    expect(图标).not.toContain('<svg')
    expect(图标).not.toContain('<path')
  })

  it('父页只在点击时下发天气，背景上报走 tian-qi 单向回流', () => {
    const 根 = 读('根组件.vue')
    expect(根).toContain("type: 'grass-rain'")
    expect(根).toContain("{ type: 'grass-rain-query' }")
    expect(根).toContain("shuJu.zhuangTai === 'tian-qi'")
    expect(根).toContain('设置仓库.tongBuZhuYeBeiJingYuShui(shuJu.yuShui)')
    expect(根).toContain('设置仓库.zhuYeBeiJingYuShuiQingQiu')
    expect(根).not.toContain('() => 设置仓库.zhuYeBeiJingYuShui,')
  })
})

describe('三维背景天气桥：自动轮换不被钉死，点击只临时强制', () => {
  interface 天气控制器 {
    tweaksValue: { forceState: string }
    isTransitioning: () => boolean
    getActiveWeatherId: () => string
  }

  function 执行雨脚本(): void {
    new Function(readFileSync(resolve(源码根, '../public/grass-bg/scripts/block-10.js'), 'utf8'))()
  }

  function 搭建雨系统() {
    const 系统 = {
      当前: 'clear',
      切换中值: false,
      控制器: {
        tweaksValue: { forceState: 'none' },
        isTransitioning: () => 系统.切换中值,
        getActiveWeatherId: () => 系统.当前,
      },
    }
    ;(window as unknown as Record<string, unknown>).__experience = {
      postProcessing: { weatherController: 系统.控制器 },
    }
    return 系统
  }

  function 发送雨消息(kaiQi: boolean): void {
    window.dispatchEvent(new MessageEvent('message', { data: { type: 'grass-rain', enabled: kaiQi }, source: window.parent }))
  }

  it('启动不强制晴雨，自动轮换保持 none 并由上报同步状态', () => {
    vi.useFakeTimers()
    try {
      const 系统 = 搭建雨系统()
      执行雨脚本()
      vi.advanceTimersByTime(400)
      expect(系统.控制器.tweaksValue.forceState).toBe('none')
      expect((window as unknown as Record<string, { tianQi?: string }>).__yuZhuangTai?.tianQi).toBe('clear')
    } finally {
      vi.clearAllTimers()
      vi.useRealTimers()
    }
  })

  it('点击下雨先强制 rain，落定后释放回 none 继续自动轮换', () => {
    vi.useFakeTimers()
    try {
      const 系统 = 搭建雨系统()
      执行雨脚本()
      发送雨消息(true)
      expect(系统.控制器.tweaksValue.forceState).toBe('rain')
      系统.当前 = 'rain'
      vi.advanceTimersByTime(400)
      expect(系统.控制器.tweaksValue.forceState).toBe('none')
    } finally {
      vi.clearAllTimers()
      vi.useRealTimers()
    }
  })

  it('点击转晴强制 clear，落定后释放回 none', () => {
    vi.useFakeTimers()
    try {
      const 系统 = 搭建雨系统()
      执行雨脚本()
      发送雨消息(false)
      expect(系统.控制器.tweaksValue.forceState).toBe('clear')
      vi.advanceTimersByTime(400)
      expect(系统.控制器.tweaksValue.forceState).toBe('none')
    } finally {
      vi.clearAllTimers()
      vi.useRealTimers()
    }
  })

  it('引擎长时间未落定时兜底释放，避免再次锁死自动轮换', () => {
    vi.useFakeTimers()
    try {
      const 系统 = 搭建雨系统()
      系统.切换中值 = true
      执行雨脚本()
      发送雨消息(true)
      vi.advanceTimersByTime(10400)
      expect(系统.控制器.tweaksValue.forceState).toBe('none')
    } finally {
      vi.clearAllTimers()
      vi.useRealTimers()
    }
  })

  it('暂停恢复后重放待落定天气，且不直捅强度接口', () => {
    const 系统 = 搭建雨系统()
    let 重放: (() => void) | null = null
    ;(window as unknown as Record<string, unknown>).__caoDiXunHuan = {
      guiDangChongFang: (_key: string, han: () => void) => {
        重放 = han
      },
    }
    执行雨脚本()
    发送雨消息(true)
    系统.控制器.tweaksValue.forceState = 'none'
    重放?.()
    expect(系统.控制器.tweaksValue.forceState).toBe('rain')
    const 脚本 = readFileSync(resolve(源码根, '../public/grass-bg/scripts/block-10.js'), 'utf8')
    expect(脚本).not.toContain('setIntensity')
    expect(脚本).not.toContain('waterDropsEffect')
    expect(脚本).not.toContain('crossfadeFactor')
  })
})

describe('全站禁止浏览器自动填充：共享输入框默认关闭', () => {
  const 横条 = (属性: Record<string, unknown>) =>
    mount(横条输入框, { props: { 模型值: '', 标识: 'ce-shi', 标签: '测试', ...属性 } })
  const 长方框 = (属性: Record<string, unknown>) =>
    mount(长方框输入框, { props: { 模型值: '', 标识: 'ce-shi', ...属性 } })

  it('横条输入框默认 autocomplete=off', () => {
    expect(横条({}).get('input').attributes('autocomplete')).toBe('off')
    expect(横条({ 类型: 'text' }).get('input').attributes('autocomplete')).toBe('off')
  })

  it('横条输入框密码默认 new-password，显式凭据语义不被覆盖', () => {
    expect(横条({ 类型: 'password' }).get('input').attributes('autocomplete')).toBe('new-password')
    expect(横条({ 自动完成: 'username' }).get('input').attributes('autocomplete')).toBe('username')
    expect(横条({ 类型: 'password', 自动完成: 'current-password' }).get('input').attributes('autocomplete')).toBe(
      'current-password',
    )
  })

  it('长方框输入框默认 off，多行同样关闭，密码默认 new-password', () => {
    expect(长方框({}).get('input').attributes('autocomplete')).toBe('off')
    expect(长方框({ 多行: true }).get('textarea').attributes('autocomplete')).toBe('off')
    expect(长方框({ 类型: 'password' }).get('input').attributes('autocomplete')).toBe('new-password')
    expect(长方框({ 自动完成: 'one-time-code' }).get('input').attributes('autocomplete')).toBe('one-time-code')
  })

  it('搜索类输入框一律关闭自动填充', () => {
    const 好友 = 读('views/好友列表.vue')
    const 搜框 = 好友.match(/<input[\s\S]*?data-testid="hao-you-sou-suo"[\s\S]*?\/>/)
    expect(搜框).not.toBeNull()
    expect(搜框?.[0]).toContain('autocomplete="off"')
    expect(读('views/账号与安全.vue')).toContain(':占位文字="huoQuFanYi(\'sheZhi\', \'souSuoZhanWei\')"')
    expect(读('components/实时日志.vue')).toContain('<ChangFangShuRuKuang')
  })

  it('登录/注册/找回密码保留正确的账号密码语义', () => {
    const 登录 = 读('views/登录内容.vue')
    expect(登录).toContain('id="denglu-shoujihao"')
    expect(登录).toContain('autocomplete="username"')
    expect(登录).toContain('autocomplete="current-password"')
    expect(登录.match(/autocomplete="new-password"/g)?.length).toBe(2)
    expect(登录).toContain('id="feidalu-shoujihao"')
    const 找回 = 读('views/找回密码.vue')
    expect(找回).toContain('自动完成="tel"')
    expect(找回).toContain('自动完成="one-time-code"')
    expect(找回.match(/自动完成="new-password"/g)?.length).toBe(2)
  })

  it('改密页旧密码/新密码/验证码语义正确，搜索框不再被当成账号', () => {
    const 安全 = 读('views/账号与安全.vue')
    expect(安全).toContain('自动完成="current-password"')
    expect(安全.match(/自动完成="new-password"/g)).toHaveLength(2)
    expect(安全).toContain('自动完成="one-time-code"')
    expect(安全).toContain('标识="she-zhi-sou-suo"')
  })
})

describe('全站输入框自动填充语义静态门禁', () => {
  const 免填类型 = /^(checkbox|radio|file|range|color|button|submit|reset|hidden|image)$/

  function 全部Vue文件(目录: string): string[] {
    return readdirSync(目录, { withFileTypes: true }).flatMap((项) => {
      const 路径 = resolve(目录, 项.name)
      if (项.isDirectory()) return 项.name === '__tests__' ? [] : 全部Vue文件(路径)
      return 项.name.endsWith('.vue') ? [路径] : []
    })
  }

  it('所有文本类裸写 input 都带自动填充语义', () => {
    const 违规: string[] = []
    for (const 路径 of 全部Vue文件(源码根)) {
      const 源 = readFileSync(路径, 'utf8')
      for (const 匹配 of 源.matchAll(/<input\b[\s\S]*?\/>/g)) {
        const 标签 = 匹配[0]
        const 类型 = /\stype="([^"]+)"/.exec(标签)?.[1] ?? 'text'
        if (免填类型.test(类型)) continue
        if (!标签.includes('autocomplete')) 违规.push(`${路径.replace(源码根, '')}：${标签.slice(0, 80)}`)
      }
    }
    expect(违规).toEqual([])
  })
})
