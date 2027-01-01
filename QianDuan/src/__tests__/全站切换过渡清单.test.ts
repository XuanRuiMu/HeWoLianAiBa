import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import 切换面板 from '@/components/聊天/切换面板.vue'

const 源码根 = resolve(__dirname, '..')
const 读 = (xiang: string): string =>
  readFileSync(resolve(源码根, xiang), 'utf8').replace(/\r\n/g, '\n')

function 取样式(源: string): string {
  return [...源.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((项) => 项[1]).join('\n')
}

function 取模板(源: string): string {
  const 匹配 = /<template>([\s\S]*)<\/template>/.exec(源)
  expect(匹配, '缺少 template').not.toBeNull()
  return (匹配 as RegExpMatchArray)[1]
}

describe('全站切换过渡清单', () => {
  it('用户资料卡：加载/错误/名片三态交给横滑切换过渡的淡化模式，键随状态变化', () => {
    const 源 = 读('components/用户资料卡.vue')
    expect(源).toContain("import 横滑切换过渡 from '@/components/横滑切换过渡.vue'")
    expect(取模板(源)).toContain('<component :is="横滑切换过渡" :键="资料卡状态键" 过渡="淡化">')
    expect(取模板(源)).toContain('</component>')
    expect(源).toContain("if (qianTaiZhuangTai.value === 'loading') return 'jia-zai'")
    expect(源).toContain("if (qianTaiCuoWu.value) return 'cuo-wu'")
    expect(源).toContain("return mingPian.value ? 'ming-pian' : 'kong'")
  })

  it('找回密码：重置成功态与表单互斥替换走淡出淡入，时长走令牌', () => {
    const 源 = 读('views/找回密码.vue')
    const 模板 = 取模板(源)
    expect(模板).toContain('<Transition name="zhaohui-jie-guo" mode="out-in">')
    expect(模板).toContain('v-if="chongZhiWanCheng" class="zhaohui-cheng-gong"')
    expect(模板).toContain('<form v-else class="zhaohui-biao-dan"')
    const 样式 = 取样式(源)
    expect(样式).toContain('.zhaohui-jie-guo-enter-active')
    expect(样式).toContain('opacity var(--dongxiao-biaozhun) var(--quxian-biao-zhun)')
    expect(样式).toContain('.zhaohui-jie-guo-leave-to')
  })

  it('军师指导：列表↔记录详情是横滑（前进/后退有方向），记录浮层单独淡入', () => {
    const 源 = 读('components/军师指导.vue')
    const 模板 = 取模板(源)
    expect(源).toContain("import 横滑切换过渡 from '@/components/横滑切换过渡.vue'")
    expect(模板).toContain(':is="横滑切换过渡"')
    expect(模板).toContain(`:键="xuanZhongJiLu ? 'xiang-qing' : 'lie-biao'"`)
    expect(模板).toContain(':方向="zhiDaoYeFangXiang"')
    expect(模板).toContain('</component>')
    expect(模板).toContain('<div v-else class="junshi-liebiao-qu">')
    expect(模板).not.toContain('<template v-else>\n          <RequestError')
    expect(模板).toContain('<Transition name="junshi-ji-lu">')
    expect(源).toContain("const zhiDaoYeFangXiang = ref<'前进' | '后退'>('前进')")
    const 前进 = /function daKaiZhiDaoJiLuXiangQing[\s\S]{0,120}?zhiDaoYeFangXiang.value = '前进'/
    const 后退 = /function fanHuiZhiDaoLieBiao[\s\S]{0,120}?zhiDaoYeFangXiang.value = '后退'/
    expect(源).toMatch(前进)
    expect(源).toMatch(后退)
    expect(取样式(源)).toContain('.junshi-ji-lu-enter-active')
  })

  it('管理员监控：两个分区折叠各自淡入淡出，轮次卡列表增删走 TransitionGroup', () => {
    const 源 = 读('components/管理员监控.vue')
    const 模板 = 取模板(源)
    expect(模板.match(/<Transition name="jiankong-fenqu">/g), '人设与轮次两个分区各一次').toHaveLength(2)
    expect(模板.match(/<\/Transition>/g)).toHaveLength(2)
    expect(模板).toContain(
      '<TransitionGroup v-if="轮次卡片列表.length" name="jiankong-liebiao" tag="div" class="lunci-liebiao">',
    )
    expect(模板).toContain('</TransitionGroup>')
    const 样式 = 取样式(源)
    expect(样式).toContain('.jiankong-fenqu-enter-from')
    expect(样式).toContain('.jiankong-liebiao-move')
    expect(样式).toContain('transform var(--dongxiao-man) var(--quxian-biao-zhun)')
  })

  it('三处就地编辑器（气泡、背景、分类）展开时淡入上浮，用 starting-style 不插队 DOM', () => {
    for (const [文件, 选择器] of [
      ['components/气泡主题选择器.vue', '.qi-pao-bian-ji-wei'],
      ['components/聊天背景设置.vue', '.bei-jing-bian-ji-wei'],
      ['components/战绩分类管理.vue', '.fenlei-bian-ji'],
    ]) {
      const 源 = 读(文件)
      const 样式 = 取样式(源)
      expect(样式, `${文件} 编辑器缺入场规则`).toContain(`${选择器} {`)
      expect(样式, `${文件} 编辑器缺 starting-style`).toMatch(
        new RegExp(`@starting-style\\s*\\{\\s*${选择器.replace('.', '\\.')} \\{`),
      )
      expect(样式).toContain('transition-behavior: allow-discrete')
      expect(样式).toContain('opacity var(--dongxiao-man) var(--quxian-biao-zhun)')
      expect(取模板(源), `${文件} 不得用 Transition 包住编辑器，避免插队 DOM 顺序`).not.toContain(
        '<Transition name="jiu-di-bian-ji">',
      )
    }
  })

  it('好友聊天：骨架屏退场淡出、未读浮标进出有动效，且空态/错误态分支保持原样', () => {
    const 源 = 读('views/好友聊天.vue')
    const 模板 = 取模板(源)
    expect(模板).toContain('<Transition name="liaotian-jia-zai">')
    expect(模板).toContain('<XiaoXiGuJia v-if="zaiJiaGengZao"')
    expect(模板).toContain('<Transition name="xin-xiao-xi-fu-biao">')
    expect(模板).toContain('v-if="weiDuXinShu > 0"')
    expect(模板).toContain('v-if="feiHaoYou"')
    expect(模板).toContain('v-else-if="qianTaiCuoWu"')
    const 样式 = 取样式(源)
    expect(样式).toContain('.liaotian-jia-zai-leave-to')
    expect(样式).toContain('.xin-xiao-xi-fu-biao-enter-from')
    expect(样式).toMatch(/\.liaotian-jia-zai-leave-active \{\n {2}position: absolute;/)
    expect(样式).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.liaotian-jia-zai-leave-active,/)
  })

  it('设置页四个主面板各套一层高度容器：切页签时旧面板收起、新面板展开，高度同步过渡', () => {
    const 源 = 读('views/账号与安全.vue')
    const 模板 = 取模板(源)
    expect(模板.match(/section\s*\n?\s*v-show="!搜索中 \? 当前标签 ===/g), '四个页签面板都保留 v-show 保存草稿').toHaveLength(4)
    expect(模板.match(/<div class="shezhi-ye-wei"/g), '四个面板各一层高度容器').toHaveLength(4)
    expect(模板.match(/<\/section>\n {4}<\/div>/g), '每个容器各自闭合').toHaveLength(4)
    for (const 名 of ['形象', '账号', '隐私', '外观']) {
      expect(源, `${名}可见 计算属性缺失`).toContain(`const ${名}可见 = computed(`)
      expect(模板).toContain(`:class="{ 'shezhi-ye-wei--shou': !(${名}可见) }"`)
    }
    const 样式 = 取样式(源)
    expect(样式).toContain('grid-template-rows: 1fr')
    expect(样式).toContain('.shezhi-ye-wei--shou')
    expect(样式).toContain('grid-template-rows: 0fr')
    expect(样式).toContain('visibility var(--dongxiao-man)')
    expect(样式).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.shezhi-ye-wei,/)
    expect(样式).not.toContain(':deep(.heng-hua-ye)')
  })

  it('资料卡、监控浮窗、图片裁剪三处弹层都有进出场过渡，且都声明了减弱动效退化', () => {
    const 好友 = 读('views/好友列表.vue')
    expect(取模板(好友)).toContain('<Transition name="ziliao-ka-fu-ceng">')
    expect(取模板(好友)).toContain('<YongHuZiLiaoKa')
    const 资料卡 = 取样式(读('components/用户资料卡.vue'))
    expect(资料卡).toContain('.ziliao-ka-fu-ceng-enter-active')
    expect(资料卡).toContain('.ziliao-ka-fu-ceng-leave-to')
    expect(资料卡).toContain('opacity var(--dongxiao-man) var(--quxian-biao-zhun)')
    expect(资料卡).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.ziliao-ka-fu-ceng-enter-active/)

    const 聊天页 = 读('views/聊天页面.vue')
    expect(取模板(聊天页)).toContain('<Transition name="jiankong-fu-ceng">')
    expect(取模板(聊天页)).toContain('<GuanLiJianKong')
    const 监控 = 取样式(读('components/管理员监控.vue'))
    expect(监控).toContain('.jiankong-fu-ceng-enter-from')
    expect(监控).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.jiankong-fu-ceng-enter-active/)

    for (const 文件 of ['views/账号与安全.vue', 'components/气泡主题选择器.vue', 'components/聊天背景设置.vue']) {
      expect(取模板(读(文件)), `${文件} 图片裁剪未接过渡`).toContain('<Transition name="caijian-fu-ceng">')
    }
    const 裁剪 = 取样式(读('components/图片裁剪.vue'))
    expect(裁剪).toContain('.caijian-fu-ceng-leave-to')
    expect(裁剪).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.caijian-fu-ceng-enter-active/)
  })

  it('好友列表的最近联系、分组与两处申请列表都走 TransitionGroup，增删有离场与落位', () => {
    const 模板 = 取模板(读('views/好友列表.vue'))
    expect(模板.match(/<TransitionGroup tag="ul" name="hao-you-lie-biao" class="lie-biao">/g)).toHaveLength(2)
    expect(
      模板.match(/<TransitionGroup v-else tag="ul" name="hao-you-lie-biao" class="shen-qing-lie-biao">/g),
    ).toHaveLength(2)
    expect(模板.match(/<\/TransitionGroup>/g)).toHaveLength(4)
    const 样式 = 取样式(读('views/好友列表.vue'))
    expect(样式).toContain('.hao-you-lie-biao-move')
    expect(样式).toContain('.hao-you-lie-biao-leave-active')
    expect(样式).toContain('position: absolute')
    expect(样式).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.hao-you-lie-biao-enter-active/)
  })

  it('战绩档案删除有离场与落位：先标记、按令牌时长等待、再重取列表', () => {
    const 源 = 读('views/过往战绩.vue')
    expect(源).toContain('const 离场中Ids = ref<Set<string>>(new Set())')
    expect(源).toMatch(/async function shanChuZhanJi[\s\S]{0,400}?await 标记离场\(\[dangAn\.id\]\)/)
    expect(源).toMatch(/const ids = Array\.from\(xuanZhongIds\.value\)\n {4}await 标记离场\(ids\)/)
    expect(源).toContain("getPropertyValue('--dongxiao-man')")
    const 模板 = 取模板(源)
    expect(模板).toContain(":data-li-chang=\"离场中Ids.has(dangAn.id) ? 'true' : undefined\"")
    const 样式 = 取样式(源)
    expect(样式).toContain(".zhanji-kapian[data-li-chang='true']")
    expect(样式).toContain('max-height: 0')
    expect(样式).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.zhanji-kapian \{\n {4}transition: none;/)
  })

  it('军师指导的指导结果块有高度+淡入，管理员监控与资料设置向导的折叠块按高度过渡', () => {
    const 军师 = 读('components/军师指导.vue')
    expect(取模板(军师)).toContain('<Transition name="junshi-jie-guo">')
    expect(取模板(军师)).toContain('class="zhidao-jieguo-wei"')
    const 军师样式 = 取样式(军师)
    expect(军师样式).toContain('grid-template-rows: 1fr')
    expect(军师样式).toContain('.junshi-jie-guo-enter-from')
    expect(军师样式).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.zhidao-jieguo-wei \{/)

    const 监控 = 读('components/管理员监控.vue')
    expect(取模板(监控).match(/class="fenqu-neirong-nei"/g)).toHaveLength(2)
    const 监控样式 = 取样式(监控)
    expect(监控样式).toContain('.fenqu-neirong-nei')
    expect(监控样式).toContain('.jiankong-fenqu-enter-from')
    expect(监控样式).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.fenqu-neirong \{/)

    const 向导 = 读('views/资料设置向导.vue')
    expect(取模板(向导)).toContain('<Transition name="xiangmu-biao-dan">')
    expect(取模板(向导)).toContain('class="xinmuzhong-ta-biaodan-nei"')
    const 向导样式 = 取样式(向导)
    expect(向导样式).toContain('.xiangmu-biao-dan-enter-from')
    expect(向导样式).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\n {2}\.xinmuzhong-ta-biaodan \{/)
  })

  it('本单元新增的每条过渡规则里都没有裸时长，时长只有一个来源（四档令牌）', () => {
    const 入口 = [
      'views/找回密码.vue',
      'components/军师指导.vue',
      'components/管理员监控.vue',
      'views/好友聊天.vue',
    ]
    for (const 文件 of 入口) {
      const 样式 = 取样式(读(文件))
      const 新规则 = [...样式.matchAll(/\.(?:zhaohui-jie-guo|junshi-ji-lu|jiankong-fenqu|jiankong-liebiao|liaotian-jia-zai|xin-xiao-xi-fu-biao)-[a-z-]+(?:\s*,[^{]*)?\{([^}]*)\}/g)]
      expect(新规则.length, `${文件} 没有找到本单元新增的过渡规则`).toBeGreaterThan(0)
      for (const 规则 of 新规则) {
        expect(规则[1], `${文件} 新增规则里出现裸时长`).not.toMatch(/\b\d+(?:\.\d+)?m?s\b/)
      }
    }
  })

  it('全站菜单层压在墨层之下，且路由一换就收起，过渡期间不会盖住墨', () => {
    const 源 = 读('components/全局菜单.vue')
    expect(源).toContain('--quanju-yonghu-ceng: calc(var(--ceng-guodu) - 10);')
    expect(源).toContain('--quanju-qita-ceng: calc(var(--ceng-guodu) - 10);')
    expect(源).not.toContain('--quanju-yonghu-ceng: var(--ceng-caidan);')
    expect(源).not.toContain('--quanju-qita-ceng: var(--ceng-caidan);')
    expect(源).toMatch(/watch\(\s*\(\) => route\.name,\s*\(\) => \{\s*关闭YongHuCaiDan\(false\)\s*关闭QitaCaiDan\(false\)/)
    const 令牌 = 读('styles/设计令牌.css')
    expect(令牌).toContain('--ceng-guodu: 1200;')
    expect(令牌).toContain('--ceng-caidan: 1300;')
  })

  it('创建对象步骤：资料设置向导与挑战主页共用轻量步骤过渡（260ms 令牌）与减弱动效退化', () => {
    const 向导 = 读('views/资料设置向导.vue')
    const 挑战 = 读('views/挑战主页.vue')
    const 过渡 = 读('styles/步骤过渡.css')
    expect(取模板(向导)).toContain('<Transition :name="步骤过渡名称">')
    expect(取模板(向导)).toContain('class="buzhou-guo-du-rong-qi"')
    expect(取模板(挑战)).toContain('<Transition :name="buZhouGuoDuMing">')
    expect(取模板(挑战)).toContain('class="buzhou-rong-qi"')
    expect(过渡).toContain('.buZhou-qianJin-enter-active,')
    expect(过渡).toContain('.buZhou-houTui-enter-active,')
    expect(过渡).toContain('transform var(--dongxiao-man) var(--quxian-biao-zhun)')
    expect(过渡).toMatch(
      /\.buZhou-qianJin-enter-from\s*\{\s*opacity:\s*0;\s*transform:\s*translateX\(16px\);/,
    )
    expect(过渡).toMatch(
      /\.buZhou-houTui-enter-from\s*\{\s*opacity:\s*0;\s*transform:\s*translateX\(-16px\);/,
    )
    expect(过渡).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.buZhou-qianJin-enter-active,[\s\S]*?transition:\s*none !important;[\s\S]*?transform:\s*none !important;/,
    )
    expect(读('styles/动画令牌.css')).toMatch(/--dongxiao-man:\s*260ms/)
  })

  it('聊天输入栏文本↔语音互斥过渡：Transition + 同容器叠放，展开键占位与两态外高不变', () => {
    const 源 = 读('components/聊天/输入工具栏.vue')
    const 模板 = 取模板(源)
    expect(模板.match(/<Transition name="shuru-qie-huan">/g)).toHaveLength(2)
    expect(模板).toContain('v-show="!luYinDaiJi"')
    expect(模板).toContain('v-show="luYinDaiJi"')
    expect(模板).toContain('class="shuru-neirong-cao"')
    expect(模板).toContain(":class=\"{ 'yin-cang': luYinDaiJi }\"")
    expect(模板).toContain(":class=\"{ 'xian-shi': luYinDaiJi }\"")
    expect(模板).toContain('class="zhan-kai-anniu"')
    const 样式 = 取样式(源)
    expect(样式).toContain('.shuru-neirong-cao {')
    expect(样式).toMatch(/\.shuru-neirong-cao\s*\{[^}]*position:\s*relative/)
    expect(样式).toContain('.shuru-qie-huan-enter-active')
    expect(样式).toContain('.shuru-qie-huan-leave-active')
    expect(样式).toMatch(
      /\.shuru-qie-huan-enter-active,\s*\.shuru-qie-huan-leave-active\s*\{\s*transition:\s*opacity var\(--dongxiao-biaozhun\) var\(--quxian-tan-chu\),\s*transform var\(--dongxiao-biaozhun\) var\(--quxian-tan-chu\);/,
    )
    expect(样式).toMatch(
      /\.shuru-qie-huan-leave-active\s*\{[^}]*position:\s*absolute/,
    )
    expect(样式).toMatch(
      /\.shuru-qie-huan-enter-from\s*\{\s*opacity:\s*0;\s*transform:\s*translateY\(4px\) scale\(0\.98\);/,
    )
    expect(样式).toMatch(
      /\.shuru-qie-huan-leave-to\s*\{\s*opacity:\s*0;\s*transform:\s*translateY\(-4px\) scale\(0\.98\);/,
    )
    expect(样式).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.shuru-qie-huan-enter-active,\s*\.shuru-qie-huan-leave-active\s*\{\s*transition:\s*none;/,
    )
    expect(样式).toContain('transform: none;')
    expect(样式).toMatch(/\.zhan-kai-anniu\s*\{[^}]*visibility:\s*hidden/)
  })

  it('切换面板：非独立动画场景外层走 Transition 淡入淡出 + 轻量上移，danDuDongHua 契约保留', async () => {
    const 源 = 读('components/聊天/切换面板.vue')
    const 模板 = 取模板(源)
    expect(模板).toContain("'qiehuan-mianban--dan': danDuDongHua")
    expect(模板.match(/<Transition name="qiehuan-mianban-ceng">/g)).toHaveLength(2)
    expect(模板.match(/<\/Transition>/g)).toHaveLength(2)
    expect(模板).toContain("v-show=\"danDuDongHua || dangQian === 'yi'\"")
    expect(模板).toContain("v-show=\"danDuDongHua || dangQian === 'er'\"")
    const 样式 = 取样式(源)
    expect(样式).toContain('.qiehuan-mianban-ceng-enter-active')
    expect(样式).toContain('.qiehuan-mianban-ceng-leave-active')
    expect(样式).toContain('opacity var(--dongxiao-biaozhun) var(--quxian-tan-chu, ease)')
    expect(样式).toContain('transform var(--dongxiao-biaozhun) var(--quxian-tan-chu, ease)')
    expect(样式).toMatch(
      /\.qiehuan-mianban-ceng-enter-from,\s*\.qiehuan-mianban-ceng-leave-to\s*\{\s*opacity:\s*0;\s*transform:\s*translateY\(6px\);/,
    )
    expect(样式).toMatch(
      /\.qiehuan-mianban--dan \.qiehuan-ceng\s*\{\s*opacity:\s*1;\s*transform:\s*none;\s*transition:\s*none;/,
    )
    expect(样式).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.qiehuan-mianban \{/)
    expect(样式).toContain('transition: none')
    expect(读('styles/动画令牌.css')).toMatch(/--dongxiao-biaozhun:\s*180ms/)

    const 独立 = mount(切换面板, {
      props: { dangQian: 'yi', danDuDongHua: true },
      slots: { yi: '<div class="ce-shi-yi">yi</div>', er: '<div class="ce-shi-er">er</div>' },
    })
    try {
      expect(独立.classes()).toContain('qiehuan-mianban--dan')
      for (const 层 of 独立.findAll('.qiehuan-ceng')) {
        expect(层.attributes('style') ?? '', '独立动画态外层不隐藏，避免截断内层离场').not.toContain(
          'display: none',
        )
      }
      await 独立.setProps({ dangQian: 'wu' })
      for (const 层 of 独立.findAll('.qiehuan-ceng')) {
        expect(层.attributes('style') ?? '').not.toContain('display: none')
      }
    } finally {
      独立.unmount()
    }

    const 普通 = mount(切换面板, {
      props: { dangQian: 'wu', danDuDongHua: false },
      slots: { yi: '<div class="ce-shi-yi">yi</div>', er: '<div class="ce-shi-er">er</div>' },
    })
    try {
      expect(普通.classes()).not.toContain('qiehuan-mianban--dan')
      for (const 层 of 普通.findAll('.qiehuan-ceng')) {
        expect(层.attributes('style') ?? '').toContain('display: none')
      }
      await 普通.setProps({ dangQian: 'yi' })
      await 普通.vm.$nextTick()
      expect(普通.findAll('.qiehuan-ceng')[0]?.attributes('style') ?? '').not.toContain(
        'display: none',
      )
    } finally {
      普通.unmount()
    }
  })
})
