import { describe, it, expect } from 'vitest'
import {
  执行分组竞速,
  计算竞速总预算毫秒,
  读取流式首字与正文,
  huoQuJingSuPeiZhi,
  type JingSuPeiZhi,
  type JingSuChengYuan,
} from '../竞速模型路由'

const 基础配置: JingSuPeiZhi = {
  每组成员数: 5,
  首字窗口毫秒: 300,
  全程窗口毫秒: 1000,
  重试窗口毫秒: 600,
  最多重试轮数: 1,
}

function 阻塞到取消(signal: AbortSignal): Promise<string> {
  return new Promise((_, reject) => {
    if (signal.aborted) reject(new DOMException('aborted', 'AbortError'))
    signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true })
  })
}

describe('竞速配置', () => {
  it('缺省配置符合五模型一组、十秒首字和二十秒重试', () => {
    expect(huoQuJingSuPeiZhi({})).toEqual({
      每组成员数: 5,
      首字窗口毫秒: 10000,
      全程窗口毫秒: 30000,
      重试窗口毫秒: 20000,
      最多重试轮数: 1,
    })
  })

  it('二十个候选的完整预算覆盖四组和二十秒重试窗口', () => {
    expect(计算竞速总预算毫秒(20, {
      每组成员数: 5,
      首字窗口毫秒: 10000,
      全程窗口毫秒: 30000,
      重试窗口毫秒: 20000,
      最多重试轮数: 1,
    })).toBe(365000)
  })

  it('非法配置回退到安全默认值', () => {
    expect(huoQuJingSuPeiZhi({
      AI_JING_SU_MEI_ZU_CHENG_YUAN_SHU: '0',
      AI_JING_SU_SHOU_ZI_CHUANG_KOU_HAO_MIAO: 'abc',
      AI_JING_SU_QUAN_CHENG_CHUANG_KOU_HAO_MIAO: '-1',
      AI_JING_SU_CHONG_SHI_CHUANG_KOU_HAO_MIAO: '20',
      AI_JING_SU_ZUI_DUO_CHONG_SHI_LUN_SHU: '8',
    })).toEqual(huoQuJingSuPeiZhi({}))
  })
})

describe('执行分组竞速', () => {
  it('首个候选完成时立即胜出并取消同组其余候选', async () => {
    const 取消记录: string[] = []
    const members: JingSuChengYuan[] = ['m1', 'm2', 'm3'].map((ming, i) => ({
      标识: ming,
      async 执行(signal) {
        if (i === 1) return '结果-m2'
        try {
          return await 阻塞到取消(signal)
        } catch (错误) {
          取消记录.push(ming)
          throw 错误
        }
      },
    }))
    const 结果 = await 执行分组竞速(members, 基础配置)
    expect(结果.正文).toBe('结果-m2')
    expect(结果.胜出标识).toBe('m2')
    expect(取消记录).toEqual(expect.arrayContaining(['m1', 'm3']))
  })

  it('第一组超时后全部取消并换第二组', async () => {
    const 取消记录: string[] = []
    const members: JingSuChengYuan[] = ['a', 'b', 'c', 'd', 'e', 'f'].map((标识, 序号) => ({
      标识,
      async 执行(signal) {
        if (序号 < 5) {
          try { return await 阻塞到取消(signal) } catch (错误) { 取消记录.push(标识); throw 错误 }
        }
        return '第二组胜出'
      },
    }))
    const 结果 = await 执行分组竞速(members, { ...基础配置, 首字窗口毫秒: 40 })
    expect(结果.正文).toBe('第二组胜出')
    expect(结果.组序号).toBe(1)
    expect(取消记录).toHaveLength(5)
  })

  it('单成员完成时仍受首字窗口限制', async () => {
    await expect(执行分组竞速([
      { 标识: 'only', async 执行(信号) { return await 阻塞到取消(信号) } },
    ], { ...基础配置, 首字窗口毫秒: 40, 最多重试轮数: 0 })).rejects.toThrow(/所有模型/)
  })

  it('空成员列表抛出明确错误', async () => {
    await expect(执行分组竞速([], 基础配置)).rejects.toThrow(/没有可用成员/)
  })

  it('失败成员立即计失败，其他候选可获胜', async () => {
    const 结果 = await 执行分组竞速([
      { 标识: '失败', async 执行() { throw new Error('失败') } },
      { 标识: '成功', async 执行() { return '正文' } },
    ], 基础配置)
    expect(结果.胜出标识).toBe('成功')
  })

  it('首轮全部超时后重试一轮，第二轮使用放宽窗口', async () => {
    let 次数 = 0
    const 结果 = await 执行分组竞速([
      { 标识: '慢热', async 执行() { 次数++; await new Promise(resolve => setTimeout(resolve, 100)); return `结果${次数}` } },
    ], { ...基础配置, 首字窗口毫秒: 30, 重试窗口毫秒: 150 })
    expect(结果.正文).toBe('结果2')
    expect(结果.轮次).toBe(1)
  })

  it('首轮候选失败可进入后续组，不必等待首字窗口结束', async () => {
    const 结果 = await 执行分组竞速([
      { 标识: 'a1', async 执行() { throw new Error('失败') } },
      { 标识: 'a2', async 执行() { throw new Error('失败') } },
      { 标识: 'b1', async 执行() { return '后续组' } },
    ], { ...基础配置, 每组成员数: 2 })
    expect(结果.正文).toBe('后续组')
    expect(结果.组序号).toBe(1)
  })

  it('首段先到但完整回复更慢时仍选首段快的候选', async () => {
    const members: JingSuChengYuan[] = [
      { 标识: '首段快', async 执行(_信号, 通知) { 通知(); await new Promise(resolve => setTimeout(resolve, 100)); return '首段快完整结果' } },
      { 标识: '完整快', async 执行() { await new Promise(resolve => setTimeout(resolve, 10)); return '完整快结果' } },
    ]
    const 结果 = await 执行分组竞速(members, { ...基础配置, 每组成员数: 1 })
    expect(结果.正文).toBe('首段快完整结果')
    expect(结果.胜出标识).toBe('首段快')
  })

  it('胜出者首字后卡住会被淘汰并换下一组', async () => {
    const members: JingSuChengYuan[] = [
      { 标识: '快但卡', async 执行(信号, 通知) { 通知(); return await 阻塞到取消(信号) } },
      { 标识: '同组慢', async 执行() { await new Promise(resolve => setTimeout(resolve, 100)); return '同组结果' } },
      { 标识: '下一组', async 执行() { return '下一组结果' } },
    ]
    const 结果 = await 执行分组竞速(members, { ...基础配置, 每组成员数: 2, 全程窗口毫秒: 40, 首字窗口毫秒: 300 })
    expect(结果.正文).toBe('下一组结果')
    expect(结果.组序号).toBe(1)
  })

  it('候选忽略取消信号时仍按窗口换组，不等待僵住的任务', async () => {
    const 开始 = Date.now()
    const 结果 = await 执行分组竞速([
      { 标识: '僵住', async 执行() { return await new Promise<string>(() => undefined) } },
      { 标识: '后续组', async 执行() { return '后续结果' } },
    ], { ...基础配置, 每组成员数: 1, 首字窗口毫秒: 40, 最多重试轮数: 0 })
    expect(结果.正文).toBe('后续结果')
    expect(Date.now() - 开始).toBeLessThan(1000)
  })

  it('已取消候选迟到完成不能顶替首段胜者', async () => {
    const 结果 = await 执行分组竞速([
      { 标识: '先首段', async 执行(_信号, 通知) { 通知(); await new Promise(resolve => setTimeout(resolve, 100)); return '先首段完整结果' } },
      { 标识: '迟到', async 执行() { await new Promise(resolve => setTimeout(resolve, 10)); return '迟到结果' } },
    ], { ...基础配置, 每组成员数: 2, 全程窗口毫秒: 300 })
    expect(结果.正文).toBe('先首段完整结果')
    expect(结果.胜出标识).toBe('先首段')
  })

  it('胜出者失败时直接换组，迟到候选不能补位', async () => {
    const 结果 = await 执行分组竞速([
      { 标识: '失败胜者', async 执行(_信号, 通知) { 通知(); await new Promise(resolve => setTimeout(resolve, 10)); throw new Error('失败') } },
      { 标识: '迟到', async 执行() { await new Promise(resolve => setTimeout(resolve, 30)); return '迟到结果' } },
      { 标识: '下一组', async 执行() { return '下一组结果' } },
    ], { ...基础配置, 每组成员数: 2, 全程窗口毫秒: 300 })
    expect(结果.正文).toBe('下一组结果')
    expect(结果.组序号).toBe(1)
  })

  it('外部取消会取消当前组并立即结束', async () => {
    const 外部 = new AbortController()
    const 请求 = 执行分组竞速([
      { 标识: 'a', async 执行(信号) { return await 阻塞到取消(信号) } },
    ], { ...基础配置, 首字窗口毫秒: 5000, 最多重试轮数: 1 }, 外部.signal)
    setTimeout(() => 外部.abort(), 30)
    await expect(请求).rejects.toThrow(/已取消/)
  })
})

describe('读取流式首字与正文', () => {
  it('忽略心跳和事件帧，只把正文增量作为有效响应', async () => {
    const 流 = new ReadableStream<Uint8Array>({
      start(控制器) {
        const 文本 = ': keepalive\n\ndata: {"type":"response.created"}\n\n' +
          'data: {"type":"response.output_text.delta","delta":"你好"}\n\n' +
          'data: {"type":"response.output_text.delta","delta":"世界"}\n\n' +
          'data: {"type":"response.completed","response":{"model":"真实模型"}}\n\n'
        控制器.enqueue(new TextEncoder().encode(文本))
        控制器.close()
      },
    })
    const 结果 = await 读取流式首字与正文(流, '配置模型')
    expect(结果.正文).toBe('你好世界')
    expect(结果.模型).toBe('真实模型')
    expect(结果.有正文).toBe(true)
  })

  it('思考片段不计入有效正文', async () => {
    const 流 = new ReadableStream<Uint8Array>({
      start(控制器) {
        控制器.enqueue(new TextEncoder().encode('data: {"type":"response.reasoning_summary_text.delta","delta":"思考"}\n\n'))
        控制器.close()
      },
    })
    const 结果 = await 读取流式首字与正文(流, '配置模型')
    expect(结果.有正文).toBe(false)
    expect(结果.正文).toBe('')
  })

  it('完整事件跨网络分片到达时只拼接一次正文', async () => {
    const 流 = new ReadableStream<Uint8Array>({
      start(控制器) {
        const 文本 = 'data: {"type":"response.output_text.delta","delta":"甲"}\n\n' +
          'data: {"type":"response.output_text.delta","delta":"乙"}\n\n'
        const 字节 = new TextEncoder().encode(文本)
        控制器.enqueue(字节.slice(0, 17))
        控制器.enqueue(字节.slice(17, 49))
        控制器.enqueue(字节.slice(49))
        控制器.close()
      },
    })
    const 结果 = await 读取流式首字与正文(流, '配置模型')
    expect(结果.正文).toBe('甲乙')
  })

  it('失败事件后的迟到正文不会被当成有效结果', async () => {
    const 流 = new ReadableStream<Uint8Array>({
      start(控制器) {
        控制器.enqueue(new TextEncoder().encode('data: {"type":"response.failed","response":{"error":{"message":"上游失败"}}}\n\n' +
          'data: {"type":"response.output_text.delta","delta":"迟到正文"}\n\n'))
        控制器.close()
      },
    })
    await expect(读取流式首字与正文(流, '配置模型')).rejects.toThrow('上游失败')
  })

  it('流结束时不完整的事件帧不计入正文', async () => {
    const 流 = new ReadableStream<Uint8Array>({
      start(控制器) {
        控制器.enqueue(new TextEncoder().encode('data: {"type":"response.output_text.delta","delta":"不完整"}'))
        控制器.close()
      },
    })
    const 结果 = await 读取流式首字与正文(流, '配置模型')
    expect(结果.正文).toBe('')
  })
})
