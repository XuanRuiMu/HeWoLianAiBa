import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { 调用参数, 调用结果 } from '../../../utils/通用模型调用'
import { sheZhiMockTiaoYong } from '../../../utils/通用模型调用'
import { 规划文件内容, 解析内容JSON } from '../内容规划'
import { 校验文件内容 } from '../内容结构'
import { 净化文件基名 } from '../../../config/文件生成配置'

const 正常文档 = JSON.stringify({
  biaoTi: '周末约会计划',
  zhaiYao: '两天一夜的行程安排',
  kuai: [
    { leiXing: 'xiaoJie', wenBen: '第一天' },
    { leiXing: 'duanLuo', wenBen: '上午去美术馆，下午在江边散步。' },
    { leiXing: 'lieBiao', xiang: ['带伞', '带充电宝'] },
    { leiXing: 'biaoGe', biaoTou: ['时间', '安排'], hang: [['10:00', '美术馆'], ['14:00', '江边']] },
  ],
})

const 正常表格 = JSON.stringify({
  biaoTi: '每周预算表',
  zhaiYao: '',
  kuai: [
    { leiXing: 'biaoGe', biaoTou: ['项目', '金额'], hang: [['吃饭', '300'], ['交通', '120']] },
  ],
})

function 构造结果(neiRong: string): 调用结果 {
  return {
    neiRong,
    yuanShuJu: {},
    xinXi: { role: 'assistant', neiRong },
  }
}

describe('文件内容结构校验', () => {
  it('合法内容通过并保留四类块', () => {
    const jieGuo = 校验文件内容(JSON.parse(正常文档), 'docx')
    expect(jieGuo.chengGong).toBe(true)
    if (!jieGuo.chengGong) return
    expect(jieGuo.neiRong.kuai.map((kuai) => kuai.leiXing)).toEqual([
      'xiaoJie',
      'duanLuo',
      'lieBiao',
      'biaoGe',
    ])
  })

  it('缺少标题直接判失败', () => {
    const jieGuo = 校验文件内容({ kuai: [{ leiXing: 'duanLuo', wenBen: '正文' }] }, 'docx')
    expect(jieGuo.chengGong).toBe(false)
  })

  it('表格格式必须至少有一个表格块', () => {
    const jieGuo = 校验文件内容(JSON.parse(正常文档), 'xlsx')
    expect(jieGuo.chengGong).toBe(true)
    const queBiao = 校验文件内容(
      { biaoTi: '只有文字', kuai: [{ leiXing: 'duanLuo', wenBen: '没有表格' }] },
      'xlsx',
    )
    expect(queBiao.chengGong).toBe(false)
  })

  it('表格列数超上限判失败', () => {
    const biaoTou = Array.from({ length: 13 }, (_, hao) => `列${hao}`)
    const jieGuo = 校验文件内容(
      { biaoTi: '超宽表格', kuai: [{ leiXing: 'biaoGe', biaoTou, hang: [biaoTou] }] },
      'xlsx',
    )
    expect(jieGuo.chengGong).toBe(false)
  })

  it('正文总字数超上限判失败', () => {
    const ju = '很长的一段话。'.repeat(400)
    const jieGuo = 校验文件内容(
      { biaoTi: '超长正文', kuai: Array.from({ length: 20 }, () => ({ leiXing: 'duanLuo', wenBen: ju.slice(0, 1900) })) },
      'docx',
    )
    expect(jieGuo.chengGong).toBe(false)
  })

  it('能从代码围栏里解析出 JSON', () => {
    const jieXi = 解析内容JSON(`好的，内容如下：\n\`\`\`json\n${正常文档}\n\`\`\``)
    expect(jieXi).not.toBeNull()
    expect(jieXi?.['biaoTi']).toBe('周末约会计划')
  })
})

describe('内容规划重试', () => {
  beforeEach(() => {
    sheZhiMockTiaoYong(null as unknown as (canShu: 调用参数) => Promise<调用结果>)
  })

  afterEach(() => {
    sheZhiMockTiaoYong(null as unknown as (canShu: 调用参数) => Promise<调用结果>)
    vi.restoreAllMocks()
  })

  it('第一次结构不合法、第二次合法时重试成功', async () => {
    const ciXu: string[] = [
      JSON.stringify({ biaoTi: '', kuai: [] }),
      正常文档,
    ]
    let ciShu = 0
    sheZhiMockTiaoYong(async () => {
      const wenBen = ciXu[Math.min(ciShu, ciXu.length - 1)]
      ciShu += 1
      return 构造结果(wenBen)
    })
    const jieGuo = await 规划文件内容({
      格式: 'docx',
      需求: '把这周末的约会安排写成一个文档',
      角色名: '小暖',
      对话摘要: '玩家：周末有空吗',
    })
    expect(jieGuo.chengGong).toBe(true)
    expect(jieGuo.chongShiGuo).toBe(true)
    expect(ciShu).toBe(2)
  })

  it('两次都不合法时返回失败并带上原因', async () => {
    sheZhiMockTiaoYong(async () => 构造结果('这不是 JSON'))
    const jieGuo = await 规划文件内容({
      格式: 'docx',
      需求: '随便写点什么',
      角色名: '小暖',
      对话摘要: '',
    })
    expect(jieGuo.chengGong).toBe(false)
    expect(jieGuo.yuanYin).toBeTruthy()
  })

  it('表格格式两次都缺表格时返回失败', async () => {
    sheZhiMockTiaoYong(async () =>
      构造结果(JSON.stringify({ biaoTi: '只有文字', kuai: [{ leiXing: 'duanLuo', wenBen: '没有表格' }] })),
    )
    const jieGuo = await 规划文件内容({
      格式: 'xlsx',
      需求: '做一个预算表',
      角色名: '小暖',
      对话摘要: '',
    })
    expect(jieGuo.chengGong).toBe(false)
  })

  it('表格格式输出合法表格时一次通过', async () => {
    sheZhiMockTiaoYong(async () => 构造结果(正常表格))
    const jieGuo = await 规划文件内容({
      格式: 'xlsx',
      需求: '做一个预算表',
      角色名: '小暖',
      对话摘要: '',
    })
    expect(jieGuo.chengGong).toBe(true)
    expect(jieGuo.chongShiGuo).toBe(false)
  })

  it('模型调用被中止时按超时返回失败', async () => {
    const kongZhi = new AbortController()
    sheZhiMockTiaoYong(async () => {
      kongZhi.abort()
      throw new Error('This operation was aborted')
    })
    const jieGuo = await 规划文件内容({
      格式: 'pdf',
      需求: '写一份总结',
      角色名: '小暖',
      对话摘要: '',
      chaoShiXinHao: kongZhi.signal,
    })
    expect(jieGuo.chengGong).toBe(false)
    expect(jieGuo.yuanYin).toContain('超时')
  })
})

describe('内容规划拒绝线下计划', () => {
  beforeEach(() => {
    sheZhiMockTiaoYong(null as unknown as (canShu: 调用参数) => Promise<调用结果>)
  })

  afterEach(() => {
    sheZhiMockTiaoYong(null as unknown as (canShu: 调用参数) => Promise<调用结果>)
    vi.restoreAllMocks()
  })

  it('模型返回 juJue 时带出拒绝文本且不产出文件内容', async () => {
    sheZhiMockTiaoYong(async () =>
      构造结果(JSON.stringify({ juJue: true, huiFu: '这个我排不了，我又去不了' })),
    )
    const jieGuo = await 规划文件内容({
      格式: 'docx',
      需求: '帮我排个周末约会计划',
      角色名: '小暖',
      对话摘要: '',
    })
    expect(jieGuo.chengGong).toBe(true)
    expect(jieGuo.juJue).toBe(true)
    expect(jieGuo.juJueHuiFu).toBe('这个我排不了，我又去不了')
    expect(jieGuo.neiRong).toBeUndefined()
  })

  it('juJue 但 huiFu 为空时重试，第二次补全后成功', async () => {
    let ciShu = 0
    sheZhiMockTiaoYong(async () => {
      ciShu += 1
      return 构造结果(
        ciShu === 1
          ? JSON.stringify({ juJue: true, huiFu: '   ' })
          : JSON.stringify({ juJue: true, huiFu: '我去不了' }),
      )
    })
    const jieGuo = await 规划文件内容({
      格式: 'docx',
      需求: '帮我排个周末约会计划',
      角色名: '小暖',
      对话摘要: '',
    })
    expect(jieGuo.chengGong).toBe(true)
    expect(jieGuo.juJue).toBe(true)
    expect(jieGuo.juJueHuiFu).toBe('我去不了')
    expect(jieGuo.chongShiGuo).toBe(true)
    expect(ciShu).toBe(2)
  })

  it('juJue 为 false 时照常按文件内容校验', async () => {
    sheZhiMockTiaoYong(async () =>
      构造结果(JSON.stringify({ juJue: false, ...JSON.parse(正常文档) })),
    )
    const jieGuo = await 规划文件内容({
      格式: 'docx',
      需求: '帮我排个周末学习计划',
      角色名: '小暖',
      对话摘要: '',
    })
    expect(jieGuo.chengGong).toBe(true)
    expect(jieGuo.juJue).toBeUndefined()
    expect(jieGuo.neiRong?.biaoTi).toBe('周末约会计划')
  })
})

describe('文件名净化', () => {
  it('去掉路径穿越只留基名', () => {
    expect(净化文件基名('../../../etc/passwd', 'docx')).toBe('passwd.docx')
    expect(净化文件基名('..\\..\\windows\\system32\\config', 'pdf')).toBe('config.pdf')
  })

  it('清掉 Windows 非法字符与控制字符', () => {
    expect(净化文件基名('a<b>c:d"e|f?g*h\u0007.docx', 'docx')).toBe('a b c d e f g h.docx')
  })

  it('保留名回退到默认名', () => {
    expect(净化文件基名('CON', 'pdf')).toBe('未命名文档.pdf')
    expect(净化文件基名('nul.docx', 'docx')).toBe('未命名文档.docx')
  })

  it('空名与纯空白回退到默认名', () => {
    expect(净化文件基名('   ', 'xlsx')).toBe('未命名文档.xlsx')
    expect(净化文件基名(null, 'xlsx')).toBe('未命名文档.xlsx')
  })

  it('超长标题截断且扩展名正确', () => {
    const jieGuo = 净化文件基名('长'.repeat(200), 'pdf')
    expect(jieGuo.endsWith('.pdf')).toBe(true)
    expect(jieGuo.length).toBe(60 + '.pdf'.length)
  })

  it('用户自带扩展名不会重复拼接', () => {
    expect(净化文件基名('报告.docx', 'docx')).toBe('报告.docx')
  })
})
