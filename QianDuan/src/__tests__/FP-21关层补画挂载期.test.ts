import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const 状态 = ref({ jieDuan: 'guanBi' as string, banBen: 1, dongJieJinDu: 1, tuiChangQiDian: 0, tuiChangShiChang: 420, ruChangQiDian: 0, chaoShi: false, wenAn: '' })
const 画记录: Array<{ 进: number; 退: number | null; 连着: boolean }> = []

vi.mock('@/router/预取', () => ({
  guoDuZhuangTai: 状态,
  jieShuGuoDu: vi.fn(),
  shangBaoJiuXu: vi.fn(),
  shouHuiTuiChangQiDian: vi.fn(() => false),
  首帧落锚: vi.fn(() => false),
  取入场阶段起点: () => 0,
  dengDaiHaoMiao: () => new Promise(() => undefined),
  GuoDuRuChangHaoMiao: 1000,
  GuoDuTuiChangShouWeiHaoMiao: 120,
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ afterEach: () => () => undefined }) }))
vi.mock('@/stores/主题', () => ({
  使用主题仓库: () => ({ dangQianZhuti: 'shen' }),
  浅色值: 'qian',
}))
vi.mock('@/api/请求', () => ({ 等待请求空闲: () => new Promise(() => undefined) }))
vi.mock('@/config/站点配置', () => ({
  GuoDuJiuXuPeiZhi: { qingQiuJingMoCiShu: 1, qingQiuShangXianHaoMiao: 1 },
}))
vi.mock('@/components/页面过渡/过渡渲染', () => ({
  建渲染器: (画布: HTMLCanvasElement) => ({
    设尺寸: () => undefined,
    画: (进: number, 退: number | null) => 画记录.push({ 进, 退, 连着: 画布.isConnected }),
    释放: () => undefined,
  }),
  取配色: () => ({ 带: '#ffffff' }),
  本批落位: () => false,
  预热过渡素材: (): void => undefined,
}))

const 挂载 = async () => {
  const 组件 = (await import('@/components/页面过渡载入.vue')).default
  状态.value = { ...状态.value, jieDuan: 'tuiChang' }
  const 壳 = mount(组件, { attachTo: document.body })
  await new Promise((r) => setTimeout(r, 20))
  画记录.length = 0
  状态.value = { ...状态.value, jieDuan: 'guanBi' }
  await new Promise((r) => setTimeout(r, 20))
  return 壳
}

describe('FP-21 关层补画必须落在还挂着的画布上', () => {
  afterEach(() => {
    画记录.length = 0
    document.body.innerHTML = ''
  })

  it('关层那一笔 画(进, 1, …) 发生时 canvas 仍 isConnected', async () => {
    const 壳 = await 挂载()
    const 补画 = 画记录.filter((x) => x.退 === 1)
    expect(补画.length, '关层没有补画一帧').toBeGreaterThan(0)
    for (const 笔 of 补画) expect(笔.连着, '补画落在已卸载的画布上，等于没画').toBe(true)
    壳.unmount()
  })

  it('补画用的是 退场进度=1，且关层之后画布真的被摘掉', async () => {
    const 壳 = await 挂载()
    expect(画记录.some((x) => x.退 === 1 && Math.abs(x.进 - 状态.value.dongJieJinDu) < 1e-9), '补画没按 退场进度=1 收').toBe(true)
    expect(壳.find('canvas').exists(), '关层后画布应被摘除').toBe(false)
    壳.unmount()
  })
})
