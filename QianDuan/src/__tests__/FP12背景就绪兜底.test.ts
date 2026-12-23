import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const 项目根 = resolve(__dirname, '..', '..')
const 读 = (相对: string) => readFileSync(resolve(项目根, 相对), 'utf8')

describe('FP12 草地背景就绪竞态修复', () => {
  it('就绪门严格等待全部条件，不用时间绕过吴昊阳和草地稳定检查', () => {
    const 源码 = 读('public/grass-bg/scripts/block-08.js')
    expect(源码).not.toContain('ZHUN_BEI_JIANG_JI_HAO_MIAO')
    expect(源码).not.toContain('yiJiangJi')
    expect(源码).not.toContain('__caoDiJiangJiJiuXu')
    expect(源码).toContain(
      'var ding = wenDingQianTi.ziYuan && wenDingQianTi.wuPuShe && wenDingQianTi.bareZhuRu',
    )
  })

  it('握手超时只报告失败，不强制就绪或通知父页显示', () => {
    const 源码 = 读('public/grass-bg/scripts/block-09.js')
    expect(源码).toContain("var canShu = canShuMen.get('zhunBeiChaoShi')")
    expect(源码).not.toContain('z.zhunBei = true;')
    expect(源码).not.toContain('chaoShiJiangJi')
    expect(源码).toContain('z.zhunBei !== true')
  })

  it('就绪中有稳定降级背景，不在草地路由时纯黑；聊天页有兜底色', () => {
    const 根 = 读('src/根组件.vue')
    expect(根).toContain(
      'const jiangJiYinCang = computed(() => !shiYongCaoDiBeiJing.value || beiJingJiuXu.value)',
    )
    expect(根).toContain('.cao-di-jiang-ji {')
    expect(根).toContain(
      'background: linear-gradient(180deg, #070b1f 0%, #101a3d 34%, #2b2459 62%, #5a3a73 84%, #8a4a76 100%)',
    )
    expect(根).toMatch(
      /\.app-rongqi\.shi-jian-pan \{[\s\S]*?background: linear-gradient\(180deg, #050814/,
    )
    const 失败兜底块 = /\.cao-di-jia-zai-shi-bai \{[\s\S]*?\}/.exec(根)?.[0] ?? ''
    expect(失败兜底块).toContain(
      'background: linear-gradient(180deg, #070b1f 0%, #101a3d 34%, #2b2459 62%, #5a3a73 84%, #8a4a76 100%)',
    )
  })

  it('父页只接受当前背景窗口消息，显示后不立即取消揭示', () => {
    const 根 = 读('src/根组件.vue')
    expect(根).toContain('if (!grassIframe.value) return')
    expect(根).toContain('if (shiJian.source !== grassIframe.value.contentWindow) return')
    const 显示函数 = 根.indexOf('function xianShiBingBoFang')
    const 重试函数 = 根.indexOf('function chongShiBeiJingJiaZai')
    expect(重试函数).toBeGreaterThan(-1)
    const 显示段 = 根.slice(显示函数, 重试函数)
    expect(显示段).toContain('faBoFangKaiShi()')
    expect(显示段).not.toContain('faJieShiWanCheng()')
    expect(显示段).not.toContain('setTimeout')
    expect(根).not.toContain('grass-reveal-finish')
    expect(根).not.toContain('kaiShiBoFangDengDai')
  })

  it('揭示动画只控制整体画面，吴昊阳与草地同步展开', () => {
    const 源码 = 读('public/grass-bg/scripts/block-06.js')
    expect(源码).not.toContain('__wuSetReveal')
    expect(源码).toContain("faWanCheng('zhengChang')")
  })
})
