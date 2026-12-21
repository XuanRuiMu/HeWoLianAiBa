import { 按配置调用 } from '../utils/通用模型调用'
import { 构建合并提示块 } from './Prompt构建器'
import { zhuRuBenLunTuXiangKuai } from './对话渲染'
import { gouJianTouXiangKuai } from './AI视觉辅助'
import * as XiTongBiaoQing from './表情包选取'
import { panDuanBiaoQingZaiTi, panDuanFaTu } from './表情包载体'
import { jieXiDirectorXiangYing } from './Director'
import { qingLiXiaoXi } from './开场候选约束'
import { 角色分桶, 读取合并两跳配置, 是否走合并两跳, type 合并两跳配置 } from '../config/AI配置'
import { debug日志 } from '../utils/debug日志'
import type { 对话块 } from '../utils/通用模型调用'
import type { 通用知识检索结果 } from './通用知识检索'
import type { AIYinQingShuRu, DirectorCeLue, FaTuJueCe } from '../types'
import type { 参数上下文 } from '../config/AI参数策略'

const RiZhiLeiXing = '合并生成'

const 包装键 = ['策略', '回复', '回复正文']

const 必需字段: ReadonlyArray<{ 中文: string; 流程: string }> = [
  { 中文: '回复策略', 流程: 'hui_fu_ce_lue' },
  { 中文: '是否回复', 流程: 'shi_fou_hui_fu' },
  { 中文: '回复条数', 流程: 'hui_fu_tiao_shu' },
  { 中文: '时间情绪', 流程: 'shi_jian_qing_xu' },
]

export type 合并解析失败原因 = 'JSON解析失败' | '缺少必需字段' | '正文为空'

export interface 合并解析结果 {
  ceLue: DirectorCeLue
  xiaoXiLieBiao: string[]
  jieXiChengGong: boolean
  cuoWu?: 合并解析失败原因
  缺字段: string[]
  多余字段: string[]
}

export interface 合并路由决策 {
  zou: boolean
  原因: '总开关关闭' | '角色名单' | '全量' | '比例命中' | '比例未命中'
  分桶: number
}

export interface 合并生成结果 {
  chengGong: boolean
  ceLue?: DirectorCeLue
  正文: string[]
  faTuJueCe?: FaTuJueCe
  yuan_wen: string
  si_kao?: string
  cuoWu?: string
  cuoWuMa?: 'XIAN_LIU_429' | 'YU_E_BU_ZU_402'
  耗时毫秒: number
  缺字段: string[]
  多余字段: string[]
}

export function 判断合并路由(
  jiaoSeId: string,
  配置: 合并两跳配置 = 读取合并两跳配置(),
): 合并路由决策 {
  const 分桶 = 角色分桶(jiaoSeId)
  if (!配置.qiYong) return { zou: false, 原因: '总开关关闭', 分桶 }
  const 种子 = typeof jiaoSeId === 'string' ? jiaoSeId.trim() : ''
  if (种子 !== '' && 配置.huiDuJiaoSe.includes(种子)) return { zou: true, 原因: '角色名单', 分桶 }
  if (配置.huiDuBiLi >= 100) return { zou: true, 原因: '全量', 分桶 }
  if (配置.huiDuBiLi <= 0) return { zou: false, 原因: '比例未命中', 分桶 }
  return 是否走合并两跳(jiaoSeId, 配置)
    ? { zou: true, 原因: '比例命中', 分桶 }
    : { zou: false, 原因: '比例未命中', 分桶 }
}

function 尝试解析JSON(wenBen: string): unknown | null {
  try {
    return JSON.parse(wenBen)
  } catch {
    return null
  }
}

function 剥离代码围栏(wenBen: string): string {
  const piPei = wenBen.match(/```(?:json)?\s*([\s\S]*?)```/i)
  return piPei ? piPei[1].trim() : wenBen
}

function 从最大花括号片段提取(wenBen: string): string | null {
  const qi = wenBen.indexOf('{')
  const zhi = wenBen.lastIndexOf('}')
  if (qi < 0 || zhi <= qi) return null
  return wenBen.slice(qi, zhi + 1)
}

function 取对象(wenBen: string): Record<string, unknown> | null {
  const 候选 = [wenBen, 剥离代码围栏(wenBen), 从最大花括号片段提取(wenBen)]
  for (const 文本 of 候选) {
    if (!文本) continue
    const jieXi = 尝试解析JSON(文本)
    if (jieXi && typeof jieXi === 'object' && !Array.isArray(jieXi)) return jieXi as Record<string, unknown>
  }
  return null
}

function 取策略对象(zong: Record<string, unknown>): Record<string, unknown> {
  const yuan = zong['策略']
  if (yuan && typeof yuan === 'object' && !Array.isArray(yuan)) return yuan as Record<string, unknown>
  if (typeof yuan === 'string') {
    const jieXi = 尝试解析JSON(yuan)
    if (jieXi && typeof jieXi === 'object' && !Array.isArray(jieXi)) return jieXi as Record<string, unknown>
  }
  const 平铺: Record<string, unknown> = {}
  for (const [jian, zhi] of Object.entries(zong)) {
    if (包装键.includes(jian)) continue
    平铺[jian] = zhi
  }
  return 平铺
}

function 取正文(策略源: Record<string, unknown>): string {
  const 回复 = 策略源['回复'] ?? 策略源['回复正文'] ?? 策略源['xiao_xi_lie_biao']
  if (Array.isArray(回复)) {
    return 回复
      .map((xiang) => (typeof xiang === 'string' ? xiang : xiang === null || xiang === undefined ? '' : String(xiang)))
      .join('\n')
  }
  if (typeof 回复 === 'string') return 回复
  return ''
}

function 字段存在(策略: Record<string, unknown>, 字段: { 中文: string; 流程: string }): boolean {
  return 字段.中文 in 策略 || 字段.流程 in 策略
}

export function jieXiHeBingXiangYing(neiRong: string): 合并解析结果 {
  const 清洗后 = typeof neiRong === 'string' ? neiRong.trim() : ''
  const 顶层 = 清洗后 === '' ? null : 取对象(清洗后)
  if (!顶层) {
    return {
      ceLue: jieXiDirectorXiangYing('').ceLue,
      xiaoXiLieBiao: [],
      jieXiChengGong: false,
      cuoWu: 'JSON解析失败',
      缺字段: [],
      多余字段: [],
    }
  }

  const 有包装 = Boolean(顶层['策略'])
  const 策略 = 取策略对象(顶层)
  const 缺字段 = 必需字段.filter((字段) => !字段存在(策略, 字段)).map((字段) => 字段.中文)
  const 多余字段 = 有包装 ? Object.keys(顶层).filter((jian) => !包装键.includes(jian)) : []
  const 正文 = qingLiXiaoXi(取正文(顶层))
  const ceLue = jieXiDirectorXiangYing(JSON.stringify(策略)).ceLue

  if (缺字段.length > 0) {
    return {
      ceLue,
      xiaoXiLieBiao: 正文,
      jieXiChengGong: false,
      cuoWu: '缺少必需字段',
      缺字段,
      多余字段,
    }
  }
  if (ceLue.shi_fou_hui_fu && 正文.length === 0) {
    return { ceLue, xiaoXiLieBiao: [], jieXiChengGong: false, cuoWu: '正文为空', 缺字段, 多余字段 }
  }
  return { ceLue, xiaoXiLieBiao: 正文, jieXiChengGong: true, 缺字段, 多余字段 }
}

const 极简回合 = /^(嗯+|哦+|啊|好|行|在|在吗|哈+|呵+|呃+|额+|ok|OK|。[。]?|…+|\.+)$/

const 敷衍最短正文 = 8

export function 是极简回合(用户消息: string): boolean {
  const 清 = String(用户消息 || '').replace(/\s+/g, '')
  if (清 === '') return true
  return 清.length <= 3 || 极简回合.test(清)
}

export function 判敷衍正文(条们: readonly string[], 用户消息: string): boolean {
  if (是极简回合(用户消息)) return false
  const 字数 = 条们.map((tiao) => String(tiao || '').replace(/\s+/g, '').length).reduce((he, zi) => he + zi, 0)
  return 字数 <= 敷衍最短正文
}

function 取状态码(cuoWu: unknown): number | null {
  const yuan = (cuoWu as { zhuangTaiMa?: unknown } | null)?.zhuangTaiMa
  if (typeof yuan === 'number' && Number.isFinite(yuan)) return yuan
  const wen = cuoWu instanceof Error ? cuoWu.message : String(cuoWu)
  if (/429/.test(wen)) return 429
  if (/402/.test(wen)) return 402
  return null
}

export async function shengChengHeBingHuiFu(
  shuRu: AIYinQingShuRu,
  沉默: { dengJi?: number; shangLunYiBuHui?: boolean; zaiMang?: boolean } | undefined,
  上下文: 参数上下文 | undefined,
  外部信号: AbortSignal | undefined,
  zhiShi: 通用知识检索结果,
  zuiJinDuanMing?: string[],
): Promise<合并生成结果> {
  const kaiShi = Date.now()
  try {
    const 载体决策 = panDuanBiaoQingZaiTi(shuRu, undefined)
    const 表情候选块 = 载体决策.geiHouXuan
      ? await XiTongBiaoQing.生成表情候选文本(null, 载体决策, zuiJinDuanMing)
      : ''
    const 提示块 = 构建合并提示块(shuRu, zhiShi, {
      沉默,
      表情候选块,
      禁止发图: 表情候选块 === '',
    })

    const tuXiangKuai = await zhuRuBenLunTuXiangKuai(shuRu.dui_hua_li_shi)
    const touXiangKuai = await gouJianTouXiangKuai(shuRu.yong_hu_xin_xiao_xi, shuRu.jiao_se.tou_xiang)
    const quanBuKuai = [...tuXiangKuai, ...touXiangKuai]
    const yongHuNeiRong: string | 对话块[] =
      quanBuKuai.length > 0 ? [{ type: 'input_text', text: 提示块.yongHu }, ...quanBuKuai] : 提示块.yongHu

    const xiaoXi = [
      { jiaoSe: 'system' as const, neiRong: 提示块.xiTong },
      { jiaoSe: 'user' as const, neiRong: yongHuNeiRong },
    ]

    const xiangYing = await 按配置调用('HeBing', xiaoXi, 上下文, 外部信号)
    const 解析 = jieXiHeBingXiangYing(xiangYing.neiRong)
    const 复核载体 = panDuanBiaoQingZaiTi(shuRu, 解析.ceLue)
    const 发图决策 = panDuanFaTu(shuRu, 解析.ceLue, 复核载体)

    if (!解析.jieXiChengGong) {
      debug日志.warn(RiZhiLeiXing, '合并输出不可用，本轮判为解析失败', {
        xiang_qing: {
          jiao_se_id: shuRu.jiao_se_id,
          yong_hu_id: shuRu.yong_hu_id,
          yuan_yin: 解析.cuoWu ?? '未知',
          缺字段: 解析.缺字段.join(','),
          多余字段: 解析.多余字段.join(','),
          耗时毫秒: Date.now() - kaiShi,
          yuan_wen_chang_du: xiangYing.neiRong.length,
          原始响应: xiangYing.neiRong.slice(0, 500),
        },
      })
      return {
        chengGong: false,
        ceLue: 解析.ceLue,
        正文: 解析.xiaoXiLieBiao,
        faTuJueCe: 发图决策,
        yuan_wen: xiangYing.neiRong,
        si_kao: xiangYing.siKaoNeiRong || undefined,
        cuoWu: 解析.cuoWu,
        耗时毫秒: Date.now() - kaiShi,
        缺字段: 解析.缺字段,
        多余字段: 解析.多余字段,
      }
    }

    debug日志.info(RiZhiLeiXing, '本轮路径：合并单跳', {
      xiang_qing: {
        jiao_se_id: shuRu.jiao_se_id,
        yong_hu_id: shuRu.yong_hu_id,
        路径: '合并',
        耗时毫秒: Date.now() - kaiShi,
        请求数: 1,
        是否回退: false,
        正文条数: 解析.xiaoXiLieBiao.length,
        是否回复: 解析.ceLue.shi_fou_hui_fu,
        回复条数: 解析.ceLue.hui_fu_tiao_shu,
        表情候选: 表情候选块 !== '',
        发图: 发图决策.fa,
        发图原因: 发图决策.yuanYin,
        多余字段: 解析.多余字段.join(','),
      },
    })

    return {
      chengGong: true,
      ceLue: 解析.ceLue,
      正文: 解析.xiaoXiLieBiao,
      faTuJueCe: 发图决策,
      yuan_wen: xiangYing.neiRong,
      si_kao: xiangYing.siKaoNeiRong || undefined,
      耗时毫秒: Date.now() - kaiShi,
      缺字段: [],
      多余字段: 解析.多余字段,
    }
  } catch (cuoWu) {
    const 耗时毫秒 = Date.now() - kaiShi
    const 错误文本 = cuoWu instanceof Error ? cuoWu.message : String(cuoWu)
    const 状态码 = 取状态码(cuoWu)
    debug日志.error(RiZhiLeiXing, '合并单跳调用失败', {
      xiang_qing: {
        jiao_se_id: shuRu.jiao_se_id,
        yong_hu_id: shuRu.yong_hu_id,
        耗时毫秒,
        zhuang_tai_ma: 状态码,
        cuo_wu: 错误文本.slice(0, 300),
      },
    })
    return {
      chengGong: false,
      正文: [],
      yuan_wen: '',
      cuoWu: 错误文本,
      cuoWuMa: 状态码 === 429 ? 'XIAN_LIU_429' : 状态码 === 402 ? 'YU_E_BU_ZU_402' : undefined,
      耗时毫秒,
      缺字段: [],
      多余字段: [],
    }
  }
}
