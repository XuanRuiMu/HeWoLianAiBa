import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  QwenTTSHeFaYinSe,
  QwenTTSNanXingYinSe,
  QwenTTSNvXingYinSe,
  QwenTTSYinSeLieBiao,
  分配角色专属音色,
  归一QwenYinSe,
  qwenYinSeZhuanGuiJiYinSe,
  shiHeFaQwenYinSe,
} from '../TTS音色配置'
import { huoQuDuoMoTaiPeiZhi, huoQuTTSMiYao } from '../多模态配置'

function 造角色号(xuHao: number): string {
  return `00000000-0000-4000-8000-${String(xuHao).padStart(12, '0')}`
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('qwen3-tts-flash 官方音色表', () => {
  it('17 个音色、名称唯一、10 女 7 男', () => {
    expect(QwenTTSYinSeLieBiao.length).toBe(17)
    expect(new Set(QwenTTSHeFaYinSe).size).toBe(17)
    expect(QwenTTSNvXingYinSe.length).toBe(10)
    expect(QwenTTSNanXingYinSe.length).toBe(7)
    expect(QwenTTSNvXingYinSe.length + QwenTTSNanXingYinSe.length).toBe(17)
  })

  it('包含官方文档里的核心音色，且每个音色都有中文名与描述', () => {
    for (const ming of ['Cherry', 'Chelsie', 'Momo', 'Vivian', 'Katerina', 'Serena', 'Ethan', 'Moon', 'Kai', 'Eldric Sage']) {
      expect(shiHeFaQwenYinSe(ming)).toBe(true)
    }
    for (const xiang of QwenTTSYinSeLieBiao) {
      expect(xiang.zhongWenMing.trim().length).toBeGreaterThan(0)
      expect(xiang.miaoShu.trim().length).toBeGreaterThan(0)
    }
  })

  it('非法或未知音色名不被接受', () => {
    expect(shiHeFaQwenYinSe('')).toBe(false)
    expect(shiHeFaQwenYinSe('female-shaonv')).toBe(false)
    expect(shiHeFaQwenYinSe('Nini')).toBe(false)
    expect(shiHeFaQwenYinSe(null)).toBe(false)
    expect(shiHeFaQwenYinSe(123)).toBe(false)
  })
})

describe('角色专属音色确定性映射', () => {
  it('同一角色反复调用永远得到同一音色', () => {
    const 角色 = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', xing_bie: 'nv', mbti_lei_xing: 'INFP', xing_ge: '温柔' }
    const 首次 = 分配角色专属音色(角色)
    for (let i = 0; i < 20; i += 1) {
      expect(分配角色专属音色(角色)).toBe(首次)
    }
    expect(shiHeFaQwenYinSe(首次)).toBe(true)
  })

  it('同一 id 即使性格/MBTI 字段变化也保持同一音色', () => {
    const 基准 = 分配角色专属音色({ id: 'role-stable-1', xing_bie: 'nv', mbti_lei_xing: 'INFP', xing_ge: '温柔' })
    expect(分配角色专属音色({ id: 'role-stable-1', xing_bie: 'nv', mbti_lei_xing: 'ENTJ', xing_ge: '强势' })).toBe(基准)
    expect(分配角色专属音色({ id: 'role-stable-1', xing_bie: '女' })).toBe(基准)
  })

  it('不同角色尽量分散：12 个女角色至少 6 种音色，12 个男角色至少 5 种音色', () => {
    const 女角色 = Array.from({ length: 12 }, (_, i) => 分配角色专属音色({ id: 造角色号(i), xing_bie: 'nv' }))
    const 男角色 = Array.from({ length: 12 }, (_, i) => 分配角色专属音色({ id: 造角色号(i), xing_bie: 'nan' }))
    expect(new Set(女角色).size).toBeGreaterThanOrEqual(6)
    expect(new Set(男角色).size).toBeGreaterThanOrEqual(5)
  })

  it('200 个角色能覆盖全部 10 个女声与 7 个男声', () => {
    const 女声集合 = new Set<string>()
    const 男声集合 = new Set<string>()
    for (let i = 0; i < 200; i += 1) {
      女声集合.add(分配角色专属音色({ id: 造角色号(i), xing_bie: 'nv' }))
      男声集合.add(分配角色专属音色({ id: 造角色号(i), xing_bie: 'nan' }))
    }
    expect([...女声集合].sort()).toEqual([...QwenTTSNvXingYinSe].sort())
    expect([...男声集合].sort()).toEqual([...QwenTTSNanXingYinSe].sort())
  })

  it('性别字段决定音色池：女角色只拿女声，男角色只拿男声', () => {
    for (let i = 0; i < 60; i += 1) {
      expect(QwenTTSNvXingYinSe).toContain(分配角色专属音色({ id: 造角色号(i), xing_bie: 'nv' }))
      expect(QwenTTSNvXingYinSe).toContain(分配角色专属音色({ id: 造角色号(i), xing_bie: '女' }))
      expect(QwenTTSNvXingYinSe).toContain(分配角色专属音色({ id: 造角色号(i), xing_bie: 'female' }))
      expect(QwenTTSNanXingYinSe).toContain(分配角色专属音色({ id: 造角色号(i), xing_bie: 'nan' }))
      expect(QwenTTSNanXingYinSe).toContain(分配角色专属音色({ id: 造角色号(i), xing_bie: '男' }))
      expect(QwenTTSNanXingYinSe).toContain(分配角色专属音色({ id: 造角色号(i), xing_bie: 'male' }))
    }
  })

  it('性别缺失时按旧音色 ID 推断性别', () => {
    for (let i = 0; i < 20; i += 1) {
      const 男 = 分配角色专属音色({ id: 造角色号(i), voice_id: 'male-qn-chenqing' })
      const 女 = 分配角色专属音色({ id: 造角色号(i), voice_id: 'female-shaonv' })
      expect(QwenTTSNanXingYinSe).toContain(男)
      expect(QwenTTSNvXingYinSe).toContain(女)
    }
  })

  it('角色已显式配置合法 qwen 音色时直接沿用（人工指定优先）', () => {
    expect(分配角色专属音色({ id: 'role-x', xing_bie: 'nv', voice_id: 'Katerina' })).toBe('Katerina')
    expect(分配角色专属音色({ id: 'role-y', xing_bie: 'nan', voice_id: 'Moon' })).toBe('Moon')
  })

  it('旧 MiniMax 音色 ID 不参与映射，仍按 id 哈希得到 qwen 音色', () => {
    const 无旧音色 = 分配角色专属音色({ id: 'role-legacy', xing_bie: 'nv' })
    const 带旧音色 = 分配角色专属音色({ id: 'role-legacy', xing_bie: 'nv', voice_id: 'female-shaonv' })
    expect(带旧音色).toBe(无旧音色)
    expect(shiHeFaQwenYinSe(带旧音色)).toBe(true)
  })

  it('没有 id 时退化为 MBTI/性格/旧音色组合的稳定种子', () => {
    const 角色 = { xing_bie: 'nv', mbti_lei_xing: 'ISFJ', xing_ge: '温柔体贴', voice_id: 'female-shaonv' }
    const 首次 = 分配角色专属音色(角色)
    expect(分配角色专属音色({ ...角色 })).toBe(首次)
    expect(shiHeFaQwenYinSe(首次)).toBe(true)
  })
})

describe('音色归一与硅基回退映射', () => {
  it('合法 qwen 音色原样保留，旧音色按性别归一到默认音色', () => {
    expect(归一QwenYinSe('Momo')).toBe('Momo')
    expect(归一QwenYinSe('Eldric Sage')).toBe('Eldric Sage')
    expect(归一QwenYinSe('female-shaonv')).toBe('Cherry')
    expect(归一QwenYinSe('male-qn-chenqing')).toBe('Ethan')
    expect(归一QwenYinSe('tide')).toBe('Ethan')
    expect(归一QwenYinSe('')).toBe('Cherry')
    expect(归一QwenYinSe(undefined)).toBe('Cherry')
  })

  it('硅基 CosyVoice2 回退按 qwen 音色性别映射到 anna / benjamin', () => {
    expect(qwenYinSeZhuanGuiJiYinSe('Cherry')).toBe('anna')
    expect(qwenYinSeZhuanGuiJiYinSe('Katerina')).toBe('anna')
    expect(qwenYinSeZhuanGuiJiYinSe('Ethan')).toBe('benjamin')
    expect(qwenYinSeZhuanGuiJiYinSe('Moon')).toBe('benjamin')
    expect(qwenYinSeZhuanGuiJiYinSe('Eldric Sage')).toBe('benjamin')
    expect(qwenYinSeZhuanGuiJiYinSe('female-shaonv')).toBe('anna')
    expect(qwenYinSeZhuanGuiJiYinSe('male-qn-chenqing')).toBe('benjamin')
    expect(qwenYinSeZhuanGuiJiYinSe(undefined)).toBe('anna')
  })
})

describe('TTS 提供方配置', () => {
  it('默认提供方 dashscope、模型 qwen3-tts-flash、回退开启', () => {
    vi.stubEnv('TTS_TI_GONG_FANG', '')
    vi.stubEnv('TTS_MO_XING', '')
    vi.stubEnv('TTS_HUI_TUI_QI_YONG', '')
    vi.stubEnv('TTS_DASH_SCOPE_URL', '')
    const peiZhi = huoQuDuoMoTaiPeiZhi()
    expect(peiZhi.ttsTiGongFang).toBe('dashscope')
    expect(peiZhi.ttsMoXing).toBe('qwen3-tts-flash')
    expect(peiZhi.ttsHuiTuiQiYong).toBe(true)
    expect(peiZhi.ttsDashScopeUrl).toBe(
      'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation',
    )
  })

  it('TTS_TI_GONG_FANG 可切到硅基，TTS_MO_XING / 回退开关 / 地址可覆盖', () => {
    vi.stubEnv('TTS_TI_GONG_FANG', 'siliconflow')
    vi.stubEnv('TTS_MO_XING', 'qwen3-tts-flash-test')
    vi.stubEnv('TTS_HUI_TUI_QI_YONG', 'false')
    vi.stubEnv('TTS_DASH_SCOPE_URL', 'https://dashscope.test/tts')
    const peiZhi = huoQuDuoMoTaiPeiZhi()
    expect(peiZhi.ttsTiGongFang).toBe('siliconflow')
    expect(peiZhi.ttsMoXing).toBe('qwen3-tts-flash-test')
    expect(peiZhi.ttsHuiTuiQiYong).toBe(false)
    expect(peiZhi.ttsDashScopeUrl).toBe('https://dashscope.test/tts')
  })

  it('中文别名「硅基流动」也识别为 siliconflow', () => {
    vi.stubEnv('TTS_TI_GONG_FANG', '硅基流动')
    expect(huoQuDuoMoTaiPeiZhi().ttsTiGongFang).toBe('siliconflow')
  })

  it('百炼密钥缺省复用 YIN_PIN_LI_JIE_API_MI_YAO，TTS_API_MI_YAO 可单独覆盖', () => {
    vi.stubEnv('YIN_PIN_LI_JIE_API_MI_YAO', 'bailian-key')
    vi.stubEnv('TTS_API_MI_YAO', '')
    expect(huoQuTTSMiYao()).toBe('bailian-key')
    vi.stubEnv('TTS_API_MI_YAO', 'tts-only-key')
    expect(huoQuTTSMiYao()).toBe('tts-only-key')
  })
})
