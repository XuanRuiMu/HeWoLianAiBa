import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import 图片气泡 from '@/components/聊天/图片气泡.vue'
import 图片块 from '@/components/聊天/图片块.vue'
import { 计算墨迹裁边, 图片裁边规格, 取媒体键, 记录媒体比例 } from '@/utils/图片墨迹'
import { 计算图片可见几何 } from '@/utils/聊天可见内容'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

const 好友页源 = 读('views/好友聊天.vue')
const 聊天页源 = 读('views/聊天页面.vue')
const 图片气泡源 = 读('components/聊天/图片气泡.vue')
const 图片块源 = 读('components/聊天/图片块.vue')
const 图文块源 = 读('components/聊天/图文块.vue')

function 遍历(目录: string, 累加: string[] = []): string[] {
  for (const 项 of readdirSync(目录, { withFileTypes: true })) {
    const 全 = join(目录, 项.name)
    if (项.isDirectory()) {
      if (项.name === 'node_modules' || 项.name === '__tests__') continue
      遍历(全, 累加)
    } else if (/\.(css|vue|ts|js)$/.test(项.name)) {
      累加.push(全)
    }
  }
  return 累加
}

const 全源 = 遍历(源码根).map((路径) => readFileSync(路径, 'utf8')).join('\n')

function 有消费者(令牌: string): boolean {
  return new RegExp(`var\\(\\s*${令牌}\\s*[,)]`).test(全源)
}

describe('表情包与气泡边对齐：图片气泡契约', () => {
  it('两页都不再把已删除的表情包开关当 prop 透传', () => {
    for (const 页 of [好友页源, 聊天页源]) {
      expect(页).not.toContain('shi-biao-qing-bao')
    }
  })

  it('两页都把媒体类别下发给图片气泡，表情包判定跟数据走', () => {
    for (const 页 of [好友页源, 聊天页源]) expect(页).toContain(':lei-bie="xiaoXi.mei_ti_lei_bie"')
    expect(图片气泡源).toContain(':lei-bie="leiBie"')
    expect(图片块源).toContain('shiBiaoQingBaoMeiTiLeiBie(props.leiBie)')
  })
})

describe('首帧占位落在真实路径的图片块上', () => {
  const 读媒体块源 = 读('components/聊天/图片块.vue')

  it('图片块自己渲染骨架，两个外壳都不再各留一份', () => {
    expect(读媒体块源).toContain('tupian-kuai-gujia')
    expect(读媒体块源).toContain('v-if="!yiJiaZai"')
    expect(图片气泡源).not.toContain('tupian-gujia')
    expect(图文块源).not.toContain('tupian-gujia')
  })

  it('占位先查媒体台账，查不到才按类别缺省比兜底', () => {
    expect(读媒体块源).toContain('读取媒体比例(地址)')
    expect(读媒体块源).toContain('缺省占位比.表情包')
    expect(读媒体块源).toContain('缺省占位比.图片')
    expect(读媒体块源).toContain('图片裁边规格.最大边长')
    expect(读媒体块源).not.toContain('getComputedStyle')
    const 缺省 = /export const 缺省占位比 = \{([\s\S]*?)\} as const/.exec(
      读('utils/图片墨迹.ts'),
    )
    expect(缺省?.[1]).toContain('表情包: 1')
    expect(缺省?.[1]).toContain('图片: 4 / 3')
  })

  it('未载入时表情包与照片都先占住盒子，不再 0 高', () => {
    const 表情包 = mount(图片块, { props: { 'di-zhi': '/验收素材/方形.png', 'lei-bie': 'biaoqingshu' } })
    expect(表情包.find('.tupian-kuai-gujia').exists()).toBe(true)
    expect(表情包.find('.tupian-kuai').attributes('style')).toContain('aspect-ratio: 1')
    表情包.unmount()
    const 照片 = mount(图片块, { props: { 'di-zhi': '/验收素材/照片.png', 'lei-bie': 'tupian' } })
    expect(照片.find('.tupian-kuai-gujia').exists()).toBe(true)
    expect(照片.find('.tupian-kuai').attributes('style')).toContain('aspect-ratio: 1.333')
    照片.unmount()
  })

  it('台账命中时按墨迹比例占位，与裁边后的尺寸同源', () => {
    const 地址 = '/api/媒体/' + 'a'.repeat(64) + '?e=1&u=2&t=3&s=4'
    记录媒体比例(地址, 400, 400, 0.725, 0.85)
    const 块 = mount(图片块, { props: { 'di-zhi': 地址, 'lei-bie': 'biaoqingshu' } })
    const 样式 = 块.find('.tupian-kuai').attributes('style') ?? ''
    expect(样式).toContain('width: min(var(--tuwen-tu-zuidabian), 87px)')
    expect(样式).toContain('aspect-ratio: 87 / 102')
    块.unmount()
  })
})

describe('首帧使用后端下发的真实宽高', () => {
  it('props 有宽高时按精确比例占位，优先级高于台账与缺省比', () => {
    const 地址 = '/api/媒体/' + 'c'.repeat(64) + '?e=1&u=2&t=3&s=4'
    记录媒体比例(地址, 400, 400)
    const 竖图 = mount(图片块, {
      props: { 'di-zhi': 地址, 'lei-bie': 'tupian', kuan: 600, gao: 800 },
    })
    const 竖图样式 = 竖图.find('.tupian-kuai').attributes('style') ?? ''
    expect(竖图样式).toContain('width: min(var(--tuwen-tu-zuidabian), 90px)')
    expect(竖图样式).toContain('aspect-ratio: 90 / 120')
    竖图.unmount()
    const 横图 = mount(图片块, {
      props: { 'di-zhi': '/api/媒体/' + 'd'.repeat(64), 'lei-bie': 'tupian', kuan: 1280, gao: 720 },
    })
    const 横图样式 = 横图.find('.tupian-kuai').attributes('style') ?? ''
    expect(横图样式).toContain('width: min(var(--tuwen-tu-zuidabian), 120px)')
    expect(横图样式).toContain('aspect-ratio: 120 / 67.5')
    横图.unmount()
  })

  it('宽高缺失时回落到台账与缺省比', () => {
    const 缺省 = mount(图片块, { props: { 'di-zhi': '/验收素材/无尺寸.png', 'lei-bie': 'tupian' } })
    expect(缺省.find('.tupian-kuai').attributes('style')).toContain('aspect-ratio: 1.333')
    缺省.unmount()
  })

  it('两页都把消息尺寸透传到图片块与图文块', () => {
    for (const 页 of [好友页源, 聊天页源]) {
      expect(页).toContain(':kuan="xiaoXi.mei_ti_kuan"')
      expect(页).toContain(':gao="xiaoXi.mei_ti_gao"')
      expect(页).toContain(':tu-kuan="xiaoXi.mei_ti_kuan"')
      expect(页).toContain(':tu-gao="xiaoXi.mei_ti_gao"')
    }
    expect(图文块源).toContain(':kuan="kuai.kuan ?? tuKuan"')
    expect(图文块源).toContain(':gao="kuai.gao ?? tuGao"')
  })
})

describe('换源与动图：裁边状态随地址复位', () => {
  const 读媒体块源 = 读('components/聊天/图片块.vue')

  it('监听地址变化复位已裁与内联几何', () => {
    expect(读媒体块源).toContain('() => props.diZhi')
    expect(读媒体块源).toContain('已裁.value = false')
    expect(读媒体块源).toContain('图样式.value = {}')
    expect(读媒体块源).toContain("回填占位(props.diZhi ?? '')")
    expect(读媒体块源).toContain('载入代数')
  })

  it('动图跳过裁边，静态表情包才走墨迹裁切', () => {
    expect(读媒体块源).toContain('await 判定动图(地址)')
    expect(读媒体块源).toContain('是否表情包.value && !动图 ? 裁透明留白(图) : null')
  })

  it('墨迹缓存键取媒体哈希，不再用带签名的完整地址', () => {
    const 墨迹源 = 读('utils/图片墨迹.ts')
    expect(墨迹源).toContain('取媒体键(图.currentSrc || 图.src)')
    expect(墨迹源).not.toContain('const 地址 = 图.currentSrc || 图.src')
    expect(取媒体键('/api/媒体/' + 'B'.repeat(64) + '?e=9&u=1&t=2&s=3')).toBe('b'.repeat(64))
    expect(取媒体键('/验收素材/方形.png')).toBe('/验收素材/方形.png')
    expect(取媒体键('blob:http://127.0.0.1/abc')).toBe('')
  })
})

describe('裁边规格单源：脚本与组件同取一份', () => {
  it('图片墨迹导出 120/6/0.3，组件不再各留一份', () => {
    expect(图片裁边规格).toEqual({ 最大边长: 120, 最小留白: 6, 最大留白比: 0.3 })
    const 读媒体块源 = 读('components/聊天/图片块.vue')
    expect(读媒体块源).toContain('图片裁边规格.最大边长')
    expect(读媒体块源).not.toContain('最小裁边留白 = 6')
    expect(读媒体块源).not.toContain('最大裁边占比 = 0.3')
  })

  it('设计令牌的图片最大边长与规格一致', () => {
    const 令牌 = 读('styles/设计令牌.css')
    expect(令牌).toContain('--xiaoxi-tu-pingmian-chicun: 120px')
    expect(令牌).toContain('--tuwen-tu-zuidabian: var(--xiaoxi-tu-pingmian-chicun)')
  })

  it('验收脚本从生产模块取规格，不抄常量', () => {
    const 脚本 = readFileSync(resolve(源码根, '..', 'scripts', '验收聊天图片布局.mjs'), 'utf8')
    expect(脚本).toContain('图片裁边规格')
    expect(脚本).not.toContain('const 最大边长 = 120')
    expect(脚本).not.toContain('const 最小留白 = 6')
    expect(脚本).not.toContain('const 最大留白比 = 0.3')
  })
})

describe('墨迹裁边几何：6px 保护与 30% 上限', () => {
  const 度量基准 = {
    原图宽: 400,
    原图高: 400,
    最大边长: 图片裁边规格.最大边长,
    最小留白: 图片裁边规格.最小留白,
    最大留白比: 图片裁边规格.最大留白比,
  }

  it('单边留白 110px（显示 33px）被裁掉，块宽从 120 收到 87', () => {
    const 结果 = 计算墨迹裁边({
      ...度量基准,
      边界: { 上: 0, 下: 400, 左: 110, 右: 400 },
    })
    expect(结果).not.toBeNull()
    expect(结果?.裁左).toBeCloseTo(33, 5)
    expect(结果?.块宽).toBeCloseTo(87, 5)
    expect(结果?.块高).toBeCloseTo(120, 5)
  })

  it('单边留白不足 6px 时保留刻意留白，整图不裁', () => {
    const 结果 = 计算墨迹裁边({
      ...度量基准,
      边界: { 上: 0, 下: 400, 左: 10, 右: 400 },
    })
    expect(结果).toBeNull()
  })

  it('单边留白超过该边长 30% 时视为合法边距，整图不裁', () => {
    const 结果 = 计算墨迹裁边({
      ...度量基准,
      边界: { 上: 0, 下: 400, 左: 150, 右: 400 },
    })
    expect(结果).toBeNull()
  })

  it('竖图与横图无透明留白时原样输出', () => {
    expect(
      计算墨迹裁边({ ...度量基准, 原图宽: 327, 原图高: 640, 边界: { 上: 0, 下: 640, 左: 0, 右: 327 } }),
    ).toBeNull()
    expect(
      计算墨迹裁边({ ...度量基准, 原图宽: 697, 原图高: 371, 边界: { 上: 0, 下: 371, 左: 0, 右: 697 } }),
    ).toBeNull()
  })

  it('四边留白同时计入，块尺寸按实际裁掉量收口', () => {
    const 结果 = 计算墨迹裁边({
      ...度量基准,
      边界: { 上: 20, 下: 380, 左: 20, 右: 380 },
    })
    expect(结果?.裁左).toBeCloseTo(6, 5)
    expect(结果?.裁上).toBeCloseTo(6, 5)
    expect(结果?.块宽).toBeCloseTo(108, 5)
    expect(结果?.块高).toBeCloseTo(108, 5)
  })
})

describe('令牌账本：本单新增令牌必须有消费者', () => {
  it('图片块最大边长与语义白都有 var() 消费口', () => {
    expect(有消费者('--tuwen-tu-zuidabian')).toBe(true)
    expect(有消费者('--chunbai-yanse')).toBe(true)
  })

  it('旧的两个恒等令牌已销账，全库不再引用', () => {
    expect(全源).not.toContain('--tuwen-tu-zuidakuan')
    expect(全源).not.toContain('--tuwen-tu-zuida-gao')
  })

  it('开关球不再硬编码纯白', () => {
    expect(全源).not.toContain('--kaiguan-qiu-se: #ffffff')
  })
})

describe('内联表情垂直对齐由量测结果接管', () => {
  const 文本内联源 = 读('components/聊天/文本内联.vue')

  it('JS 按基线探针量出的字体框定位表情，令牌只做未量测时的兜底', () => {
    expect(文本内联源).toContain('wenben-neilian-jixian')
    expect(文本内联源).toContain('verticalAlign: `${(字体上升 - 框高).toFixed(3)}px`')
    expect(文本内联源).toContain('vertical-align: var(--wenben-biaoqing-chuizhi-duiqi)')
    expect(读('styles/设计令牌.css')).toContain('--wenben-biaoqing-chuizhi-duiqi:')
  })

  it('表情边长按行框高量测，不再停在 1.15em 兜底值', () => {
    expect(文本内联源).toContain('width: `${框高}px`')
    expect(文本内联源).toContain('height: `${框高}px`')
    expect(读('styles/设计令牌.css')).toContain('--wenben-biaoqing-chicun: 1.15em')
    const 几何 = 计算图片可见几何({
      行高: 22,
      目标可见高: 22,
      原图宽: 300,
      原图高: 300,
      透明边界: { 上: 20, 下: 280, 左: 20, 右: 280 },
    })
    expect(几何.外框高).toBeCloseTo(22, 5)
    expect((几何.图片高 * 260) / 300).toBeCloseTo(22, 5)
    expect(几何.图片宽).toBeCloseTo(几何.图片高, 5)
    expect(几何.外框宽).toBeCloseTo(22, 5)
  })
})
