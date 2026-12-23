import { debug日志 } from '../utils/debug日志'
import { Readable } from 'stream'
import { heChengYuYin } from './多模态工具'
import { 归一QwenYinSe } from '../config/TTS音色配置'

interface TTS合成请求 {
  text: string
  yinSeId: string
  roleId?: string
  用户ID?: string
}

interface TTS合成响应 {
  mediaId: string
  durationMs: number
}

export function guJiShiChangHaoMiao(wenBen: string): number {
  const ziFuShu = Array.from(wenBen).length
  return Math.max(500, Math.round((ziFuShu / 4) * 1000))
}

async function faSongTTSGaoJing(lengQueJian: string, biaoTi: string, neiRong: string): Promise<void> {
  try {
    const { faSongGaoJing } = await import('../utils/邮件告警')
    await faSongGaoJing(lengQueJian, biaoTi, neiRong)
  } catch {
  }
}

async function 合成语音(请求: TTS合成请求): Promise<TTS合成响应> {
  const 开始时间 = Date.now()
  const 音色 = 归一QwenYinSe(请求.yinSeId)
  const 估算时长 = guJiShiChangHaoMiao(请求.text)

  let jieGuo
  try {
    jieGuo = await heChengYuYin({ text: 请求.text, yinSeId: 音色, durationMs: 估算时长 })
  } catch (错误) {
    debug日志.warn('TTS服务', '语音合成异常，已降级为文字', {
      xiang_qing: {
        roleId: 请求.roleId,
        yinSeId: 音色,
        错误: String(错误).slice(0, 200),
        耗时: Date.now() - 开始时间,
      },
    })
    await faSongTTSGaoJing('tts_he_cheng_shi_bai', 'TTS合成失败降级', `TTS合成异常已降级为文字：${String(错误).slice(0, 300)}`)
    throw 错误
  }

  if (!jieGuo.cheng_gong || !jieGuo.yinPin) {
    const 错误 = new Error(jieGuo.ti_shi || 'TTS合成失败')
    debug日志.warn('TTS服务', '语音合成失败，已降级为文字', {
      xiang_qing: {
        roleId: 请求.roleId,
        yinSeId: 音色,
        错误: String(错误).slice(0, 200),
        耗时: Date.now() - 开始时间,
      },
    })
    await faSongTTSGaoJing('tts_he_cheng_shi_bai', 'TTS合成失败降级', `TTS合成失败已降级为文字：${String(错误).slice(0, 300)}`)
    throw 错误
  }

  const 音频二进制 = jieGuo.yinPin
  const 时长毫秒 = jieGuo.shiChangHaoMiao ?? 估算时长
  try {
    const { liuShiBaoCunMeiTi } = await import('./媒体存储')
    const 存储结果 = await liuShiBaoCunMeiTi(
      Readable.from(音频二进制),
      `tts_${请求.roleId || 'unknown'}_${Date.now()}.wav`,
      jieGuo.mime || 'audio/wav',
      'yuyin',
      请求.用户ID ?? 请求.roleId ?? '',
      时长毫秒,
    )

    debug日志.info('TTS服务', '语音合成成功', {
      xiang_qing: {
        roleId: 请求.roleId,
        yinSeId: 音色,
        laiYuan: jieGuo.laiYuan ?? '',
        moXing: jieGuo.moXing ?? '',
        字符数: 请求.text.length,
        计费字符: jieGuo.ziFuShu ?? null,
        音频大小: 音频二进制.length,
        时长: 时长毫秒,
        耗时: Date.now() - 开始时间,
      },
    })

    return {
      mediaId: 存储结果.mediaId,
      durationMs: 时长毫秒,
    }
  } catch (错误) {
    debug日志.error('TTS服务', '语音落库失败，已降级为文字', {
      xiang_qing: {
        roleId: 请求.roleId,
        yinSeId: 音色,
        错误: String(错误).slice(0, 200),
        耗时: Date.now() - 开始时间,
      },
    })
    await faSongTTSGaoJing('tts_luo_ku_shi_bai', 'TTS语音落库失败降级', `TTS语音落库失败已降级为文字：${String(错误).slice(0, 300)}`)
    throw 错误
  }
}

export async function 尝试合成语音(请求: TTS合成请求): Promise<TTS合成响应 | null> {
  try {
    return await 合成语音(请求)
  } catch {
    return null
  }
}
