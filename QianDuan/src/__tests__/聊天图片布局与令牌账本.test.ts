import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import 图片气泡 from '@/components/聊天/图片气泡.vue'
import { 计算墨迹裁边 } from '@/utils/图片墨迹'

const 源码根 = resolve(__dirname, '..')
const 读 = (相对: string): string => readFileSync(resolve(源码根, 相对), 'utf8')

const 好友页源 = 读('views/好友聊天.vue')
const 聊天页源 = 读('views/聊天页面.vue')
const 图片气泡源 = 读('components/聊天/图片气泡.vue')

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

  it('图片气泡按媒体类别判定表情包，改由数据驱动', () => {
    expect(好友页源).toContain(':lei-bie="xiaoXi.mei_ti_lei_bie"')
    expect(图片气泡源).toContain('shiBiaoQingBaoMeiTiLeiBie(props.leiBie)')
  })
})

describe('表情包骨架不再用 120 方盒占位', () => {
  it('表情包不渲染方骨架，照片骨架按 4:3 占位', () => {
    expect(图片气泡源).toContain("v-if=\"!yiJiaZai && !shiBiaoQingBao\"")
    const 骨架 = /\.tupian-gujia\s*\{[^}]*\}/.exec(图片气泡源)
    expect(骨架?.[0]).toContain('aspect-ratio: 4 / 3')
    expect(骨架?.[0]).not.toMatch(/^\s*height:/m)
  })

  it('挂载表情包消息时不出现方骨架，照片消息出现 4:3 骨架', () => {
    const 表情包 = mount(图片气泡, { props: { url: '/验收素材/方形.png', leiBie: 'biaoqingshu' } })
    expect(表情包.find('.tupian-gujia').exists()).toBe(false)
    表情包.unmount()
    const 照片 = mount(图片气泡, { props: { url: '/验收素材/照片.png', leiBie: 'tupian' } })
    expect(照片.find('.tupian-gujia').exists()).toBe(true)
    照片.unmount()
  })
})

describe('墨迹裁边几何：6px 保护与 30% 上限', () => {
  const 度量基准 = {
    原图宽: 400,
    原图高: 400,
    最大边长: 120,
    最小留白: 6,
    最大留白比: 0.3,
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
})
