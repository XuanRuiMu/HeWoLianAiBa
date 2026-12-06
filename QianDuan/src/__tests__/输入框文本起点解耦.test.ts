import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import 输入工具栏 from '@/components/聊天/输入工具栏.vue'

const 根 = resolve(__dirname, '..')
const 读 = (xiangDui: string): string => readFileSync(resolve(根, xiangDui), 'utf8')
const 输入区源 = 读('components/聊天/图文输入区.vue')
const 输入栏源 = 读('components/聊天/输入工具栏.vue')
const 令牌源 = 读('styles/设计令牌.css')

function 取规则(源: string, xuanZeQi: string): string {
  const 位 = 源.indexOf(xuanZeQi + ' {')
  if (位 < 0) return ''
  const 末 = 源.indexOf('}', 位)
  return 源.slice(位 + xuanZeQi.length + 1, 末 + 1)
}

describe('输入框文本起点与尾部控件解耦', () => {
  it('编辑区左右内缩只用文本内缩一个令牌，不再叠加热区宽度', () => {
    const 规则 = 取规则(输入区源, '.shuru-kuang')
    expect(规则).toContain('padding: var(--shuru-kuang-shang-xia-neidian) var(--shuru-kuang-zuo-you-neidian)')
    expect(规则).not.toContain('--wai-guan-re-ku')
  })

  it('占位符与正文共用同一内缩，起点一致', () => {
    const 规则 = 取规则(输入区源, '.shuru-kuang.wei-kong::before')
    expect(规则).toContain('left: var(--shuru-kuang-zuo-you-neidian)')
    expect(规则).toContain('top: var(--shuru-kuang-shang-xia-neidian)')
  })

  it('展开按钮改驻工具栏表情左侧，未展开时透明占位且不可交互', () => {
    expect(输入区源).not.toContain('zhan-kai-anniu')
    const 展开位 = 输入栏源.indexOf('class="zhan-kai-anniu"')
    const 表情位 = 输入栏源.indexOf('class="biaoqing-anniu"')
    expect(展开位).toBeGreaterThan(-1)
    expect(表情位).toBeGreaterThan(展开位)
    const 按钮 = 取规则(输入栏源, '.zhan-kai-anniu')
    expect(按钮).toContain('position: relative')
    expect(按钮).toContain('width: var(--shuru-zhan-kai-kuan-du)')
    expect(按钮).toContain('min-width: var(--shuru-zhan-kai-kuan-du)')
    expect(按钮).toContain('flex-shrink: 0')
    expect(按钮).toContain('opacity: 0')
    expect(按钮).toContain('pointer-events: none')
    expect(按钮).not.toContain('position: absolute')
    const 可见 = 取规则(输入栏源, '.zhan-kai-anniu.ke-jian')
    expect(可见).toContain('opacity: 1')
    expect(可见).toContain('pointer-events: auto')
    expect(可见).not.toContain('width:')
    expect(输入栏源).toContain('<path d="M6 13.8l6 5.6 6-5.6" />')
    expect(输入栏源).not.toContain('scaleY(-1)')
    expect(输入栏源).not.toContain('v-if="!zhanKai"')
    expect(输入栏源).not.toContain('v-if="zhanKai"')
    expect(输入栏源.match(/<g class="zhan-kai-hua"/g) ?? []).toHaveLength(2)
    const 图标 = 取规则(输入栏源, '.zhan-kai-hua')
    expect(图标).toContain('transform-box: fill-box')
    expect(图标).toContain('transform-origin: center')
    expect(图标).toContain('transition: transform var(--moshi-kapian-dong-xiao) var(--quxian-tan-chu)')
    expect(取规则(输入栏源, '.zhan-kai-hua--shou')).toContain('transform: rotate(180deg)')
    expect(输入栏源).toContain('const 可收起 = computed(() => props.keZhanKai && !props.luYinDaiJi)')
    expect(输入栏源).toContain(':class="{ \'ke-jian\': 可收起 }"')
    expect(输入栏源).toContain(':aria-hidden="!可收起"')
    expect(输入栏源).toContain(':tabindex="可收起 ? 0 : -1"')
  })

  it('语音待机态收起按钮隐藏且让出键盘焦点，宽度占位不变', async () => {
    const 文本态 = mount(输入工具栏, {
      props: {
        faSongWenZi: '发送',
        luYinBiaoTi: '语音',
        biaoQingBiaoTi: '表情',
        gengDuoBiaoTi: '更多',
        zhanKaiBiaoTi: '展开',
        shouQiBiaoTi: '收起',
        keZhanKai: true,
        zhanKai: true,
        luYinDaiJi: false,
      },
      attachTo: document.body,
    })
    const 语音态 = mount(输入工具栏, {
      props: {
        faSongWenZi: '发送',
        luYinBiaoTi: '语音',
        biaoQingBiaoTi: '表情',
        gengDuoBiaoTi: '更多',
        zhanKaiBiaoTi: '展开',
        shouQiBiaoTi: '收起',
        keZhanKai: true,
        zhanKai: true,
        luYinDaiJi: true,
      },
      attachTo: document.body,
    })
    try {
      const 文本钮 = 文本态.get('[data-testid="zhan-kai-anniu"]')
      const 语音钮 = 语音态.get('[data-testid="zhan-kai-anniu"]')
      expect(文本钮.classes()).toContain('ke-jian')
      expect(文本钮.attributes('aria-hidden')).toBe('false')
      expect(文本钮.attributes('tabindex')).toBe('0')
      expect(语音钮.classes()).not.toContain('ke-jian')
      expect(语音钮.attributes('aria-hidden')).toBe('true')
      expect(语音钮.attributes('tabindex')).toBe('-1')
      expect(语音钮.classes()).toEqual(['zhan-kai-anniu'])
      expect(取规则(输入栏源, '.zhan-kai-anniu')).toContain('width: var(--shuru-zhan-kai-kuan-du)')
    } finally {
      文本态.unmount()
      语音态.unmount()
    }
  })

  it('文本右侧不再为按钮留白，滚动条常态上色且不随 hover、焦点或滚动变化', () => {
    const 规则 = 取规则(输入区源, '.shuru-kuang')
    expect(规则).toContain('padding: var(--shuru-kuang-shang-xia-neidian) var(--shuru-kuang-zuo-you-neidian)')
    expect(规则).not.toContain('padding-right')
    expect(规则).not.toContain('--shuru-zhan-kai-anniu')
    expect(规则).toContain('overflow-y: auto')
    expect(取规则(输入区源, '.shuru-kuang::-webkit-scrollbar-track')).toContain(
      'background: var(--gundong-tiao-guidao)',
    )
    expect(取规则(输入区源, '.shuru-kuang::-webkit-scrollbar-thumb')).toContain(
      'background: var(--gundong-tiao-huakuai)',
    )
    expect(输入区源, '滚动条不再跟 hover 走').not.toContain(':hover::-webkit-scrollbar')
    expect(输入区源, '滚动条不再跟焦点走，点别处不会消失').not.toContain(
      '.shuru-kuang:focus::-webkit-scrollbar',
    )
    expect(输入区源, '不再有滚动中临时上色').not.toContain('gun-dong-zhong')
    expect(输入区源).toContain('scrollbar-color: var(--gundong-tiao-huakuai) var(--gundong-tiao-guidao)')
    expect(输入区源, '不再有透明兜底').not.toContain('scrollbar-color: transparent transparent')
    expect(取规则(输入区源, '.shuru-kuang'), '滚动条常态占位').toContain(
      'scrollbar-gutter: stable',
    )
    expect(令牌源).not.toContain('--shuru-zhan-kai-anniu-')
    expect(令牌源).toContain('--shuru-tubiao-chicun:')
  })

  it('点击展开按钮通过事件接回共享状态，两聊天页共用同一状态源', () => {
    expect(输入区源).not.toContain('qie-huan-zhan-kai')
    expect(输入栏源).toContain('data-testid="zhan-kai-anniu"')
    expect(输入栏源).toContain("emit('qie-huan-zhan-kai')")
    expect(输入栏源).toContain('@click="emit(\'qie-huan-zhan-kai\')"')
    for (const 页面 of ['views/聊天页面.vue', 'views/好友聊天.vue']) {
      const 页源 = 读(页面)
      expect(页源).toContain(':zhan-kai="shuRuKuangZhanKai"')
      expect(页源).toContain(':ke-zhan-kai="zhanKaiKeJian"')
      expect(页源).toContain('@qie-huan-zhan-kai="qieHuanZhanKaiDang"')
      expect(页源).toContain('use输入区展开档')
      expect(页源).toContain('duoHang: shuRuQuDuoHang')
      expect(页源).toContain('const zhanKaiKeJian = computed(() => !danHangDang())')
    }
    const 展开档源 = 读('composables/use输入区展开档.ts')
    expect(展开档源).toContain('shuRuKuangZhanKai.value = !shuRuKuangZhanKai.value')
    expect(展开档源).toContain('if (shuRuKuangZhanKai.value && danHangDang())')
  })

  it('输入框高度令牌未被挪用为热区，热区令牌保持原值', () => {
    expect(令牌源).toContain('--shuru-danxing-gao-du: 35px;')
    expect(令牌源).toContain('--shuru-anniu-re-ku: 44px;')
    expect(令牌源).toContain('--shuru-kuang-zuo-you-neidian: 12px;')
  })

  it('通用热区令牌仍服务于浮层关闭按钮，未被改写语义', () => {
    const 浮层 = 读('components/浮层对话框.vue')
    expect(浮层).toContain('--wai-guan-re-ku')
  })
})
