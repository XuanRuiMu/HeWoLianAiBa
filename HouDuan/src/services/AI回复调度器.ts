import { anPaiGuanHuai } from './主动关怀调度器'
import type { Server } from 'socket.io'
import { yunXingAIYinQing } from './AI引擎'

import { pingPanHaoGanDuLunCiPiLiang, pingPanHaoGanDuPiLiangNei, pingPanXiuFu, type 好感度批量轮次 } from './好感度评判'
import type { PingPanJieGuoYuXiShu, XiuFuPanDingMing } from './好感度评判'
import { gengXinHaoGanDu, huoQuWanZhengHaoGanDu } from './好感度'
import {
  ChongTuWanFaPeiZhi,
  ChongTuZhuangTaiZhongWen,
  biaoJiXiaoXiYiDu,
  diZengFuYanJiShu,
  huaJieChongTu,
  huoQuChongTuXinXi,
  huoQuChongTuZhuangTai,
  renSheHuaJieJiaCheng,
  shengJiChongTu,
} from './冲突弧'
import { 尝试头像演化 } from './头像生成'
import { 发送表情包消息 } from './表情包选取'
import { qieFenBiaoQingBao, qingXiBiaoQingBaoCanPian } from './表情包标记'
import { shengChengBingLuoKuZhaiYao } from './对话摘要'
import { shengChengDanFaZhaMenJian } from '../config/单发闸门'
import { 转义表情标记 } from './表情标记'
import { 未命中兜底表情, 解析短名 } from './表情包解析'
import { 取最近表情短名 } from './表情包频率'
import { 读取发图记录, 登记发图, 是重发同一张 } from './表情包限流'
import { BiaoQingBaoYunXing, BiaoQingFaSongYuanYin, BiaoQingPinKong, 表情包标记 } from '../config/表情包配置'
import { chuLiQueXiKouJian } from './亲密度缺席扣减'
import {
  保存角色XiaoXi,
  huoQuAIJiaoSeXinXi,
  huoQuZuiJinDuiHuaLiShi,
} from './AI输入准备'
import { 按ID查用户 } from './认证'
import { 撤回角色消息, 消息被撤回且未被看到 } from './消息'
import { 转对外消息列表 } from './消息出参收口'
import { huoQuHuoJieXiShiPinMiaoShu } from './视频理解'
import { huoQuYinPinShiJianMiaoShu } from './语音理解'
import {
  miaoShuCheHuiYaoSu,
  quBenLunCheHuiXiang,
  quBenLunLianFaJiaoDian,
  zhanShiXiaoXiZhengWen,
  gouJianYinYongChaXun,
} from './对话渲染'
import {
  jianCeYongHuXiaoXiBingChuLi,
  chuLiAIHuiFuHouJieShuJianCha,
  chuLiAIJieShouBiaoBai,
  chuLiYouXiJieShu,
  结算暂存神经病,
  计数结局判定,
} from './胜利失败条件'
import { jiaoSeShiFouBeiDuoShe } from './夺舍'
import { XiaoXiPeiZhi } from '../config/消息配置'
import { debug日志, jiLuSocketShiJian, jiLuXiaoXiCaoZuo } from '../utils/debug日志'
import { 管理监控房间名 } from '../socket/管理通道'
import { 发出角色事件即发 } from '../socket/事件出口'
import { gouJianJiaoSeShangXiaWen, type 参数上下文 } from '../config/AI参数策略'
import { huoQuFanYi } from '../config/translations'
import { shengChengXiTongTiShiId } from '../utils/消息身份'
import type {
  AIYinQingShuChu,
  AIYinQingShuRu,
  AIJiaoSeXinXi,
  ChongTuZhuangTaiMing,
  DuiHuaLiShiXiang,
  HaoGanDuPingPanJieGuo,
  行为键,
  DirectorCeLue,
  YouXiJieShuJieGuo,
} from '../types'
import type { 消息信息 } from './消息'
import { 尝试合成语音 } from './TTS服务'
import { 转换TTS文本 } from './TTS文本预处理'
import { 计算TTS概率 } from './TTS概率计算'
import type { TTS概率计算结果 } from './TTS概率计算'
import { TtsPeiZhi, shiTTSQiYong } from '../config/TTS触发配置'
import { 分配角色专属音色 } from '../config/TTS音色配置'
import { tuiDuanZuoXi, panDuanZuoXi, zuoXiKaiQi } from '../config/角色作息'
import { shengChengBurstJianGeHaoMiao, burstLianFaZuiChangBiJieShu } from '../config/角色配置'
import { duShiChaXiaShi } from '../config/时区'
import { huoQuShiJianChangJingWenBen } from '../config/时间场景配置'
import { duQuDangQianXinQing, jieGuoXinQing as xinQingShuaiJian, xieRuDangQianXinQing } from './当前心情'
import { duQuTongBuZhaiYao, duQuDuiHuaZhaiYao, gouJianZhaiYaoZhuRuWenBen, huanCunTongBuZhaiYao } from './对话摘要'
import * as YuYanGongNeng from '../config/语言与时区'
import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { 用户缓存键前缀 as 键前缀 } from '../config/用户缓存键'
import * as 沉默判定模块 from './沉默判定'
import { 用户形态转内部 } from '../utils/性别'
import type { 性别内部形态 } from '../utils/性别'
import { HaoGanDuPeiZhi } from '../config/好感度配置'
import { 查行为最大跌幅 } from '../config/阶段感知评分'

interface AIHuiFuXiaoXiShiJian {
  角色ID: string
  消息列表: 消息信息[]
  轮次?: number
  驱动消息ID?: string | null
}

export interface LunCiShangXiaWen {
  处理ID: number
  驱动消息ID: string | null
}

interface 回合接管结果 {
  进入方式: '空闲' | '排队' | '打断'
  打断回合ID: number | null
}

const DengDaiBiaoBaiGuoQiShiJian = 30 * 60 * 1000
const 结局判定超时毫秒 = 30 * 1000
const 好感度后台链等待毫秒 = 2 * 1000
const 好感度刷新超时毫秒 = 2500
const 好感度批量默认轮数 = 3
const 角色消息登记保留毫秒 = 30 * 60 * 1000

interface 逐轮行为项 {
  消息ID列表?: string[]
  行为?: 行为键
}

interface 批次结算结果 {
  变化: HaoGanDuPingPanJieGuo | null
  逐轮行为: 逐轮行为项[]
}

export interface 作废回合选项 {
  包含合并成员?: boolean
  清理待批量?: boolean
}

const 活跃调度器表 = new Map<string, WeakRef<AI回复调度器>>()

function 调度器键(yong_hu_id: string, jiao_se_id: string): string {
  return `${yong_hu_id}:${jiao_se_id}`
}

export async function 作废活跃回合(
  yong_hu_id: string,
  jiao_se_id: string,
  xiao_xi_id: string,
  选项?: 作废回合选项,
): Promise<boolean> {
  const 引用 = 活跃调度器表.get(调度器键(yong_hu_id, jiao_se_id))
  const 调度器 = 引用?.deref()
  if (!调度器) {
    if (引用) 活跃调度器表.delete(调度器键(yong_hu_id, jiao_se_id))
    return false
  }
  return 调度器.作废回合(xiao_xi_id, 选项)
}

export interface 回合角色消息查询结果 {
  已登记: boolean
  角色消息ID列表: string[]
}

export function 取出回合角色消息ID(
  yong_hu_id: string,
  jiao_se_id: string,
  xiao_xi_id: string,
): 回合角色消息查询结果 {
  const 引用 = 活跃调度器表.get(调度器键(yong_hu_id, jiao_se_id))
  const 调度器 = 引用?.deref()
  if (!调度器) return { 已登记: false, 角色消息ID列表: [] }
  return 调度器.取出消息对应角色消息ID(xiao_xi_id)
}

function 读取好感度批量轮数(): number {
  const 原值 = Number(process.env['HAO_GAN_DU_PI_LIANG_LUN_SHU'])
  if (!Number.isFinite(原值) || 原值 < 1) return 好感度批量默认轮数
  return Math.min(10, Math.trunc(原值))
}

type 判定闸结论 = '放行' | '结局' | '作废'

interface 结局判定闸 {
  状态: '待定' | 判定闸结论
  处理ID: number
  promise: Promise<判定闸结论>
  决议: (结果: 判定闸结论) => void
}

function 决议判定闸(闸: 结局判定闸 | null, 结果: 判定闸结论): void {
  if (!闸 || 闸.状态 !== '待定') return
  闸.状态 = 结果
  闸.决议(结果)
}

async function 取判定异常累计(): Promise<number> {
  try {
    return await 计数结局判定('异常')
  } catch {
    return 0
  }
}

function 带超时<T>(任务: Promise<T>, 超时毫秒: number): Promise<T> {
  return new Promise<T>((jieJue, juJue) => {
    const 计时器 = setTimeout(() => {
      juJue(new Error('结局判定超时'))
    }, 超时毫秒)
    任务.then(
      (结果) => {
        clearTimeout(计时器)
        jieJue(结果)
      },
      (cuoWu) => {
        clearTimeout(计时器)
        juJue(cuoWu)
      },
    )
  })
}



const 表情包条判定 = new RegExp(
  `^[ 	　]*[${表情包标记.zuoKuoHao.join('')}]{1,${表情包标记.kuoHaoRongCuoCengShu}}[ 	　]*(?:${表情包标记.qianZhuiLieBiao.join('|')})[ 	　]*[:：]`,
  'u',
)

function 保留表情包截文字(xiaoXiLieBiao: string[], wenZiShangXian: number): string[] {
  const 列表 = Array.isArray(xiaoXiLieBiao) ? xiaoXiLieBiao : []
  const 上限 = Math.max(1, Math.floor(wenZiShangXian))
  const 结果: string[] = []
  let 文字条数 = 0
  for (const 条 of 列表) {
    if (typeof 条 !== 'string' || 条.trim() === '') continue
    if (表情包条判定.test(条)) {
      结果.push(条)
      continue
    }
    if (文字条数 >= 上限) continue
    结果.push(条)
    文字条数 += 1
  }
  if (文字条数 === 0) {
    const 首条文字 = 列表.find((条) => typeof 条 === 'string' && 条.trim() !== '' && !表情包条判定.test(条))
    if (首条文字) 结果.push(首条文字)
  }
  return 结果
}

const XiuFuPanDuanPinKongChuangKouHaoMiao = ChongTuWanFaPeiZhi.xiuFuPanDuanPinKongChuangKouHaoMiao
const XiuFuPanDuanPinKongShangXian = ChongTuWanFaPeiZhi.xiuFuPanDuanPinKongShangXian
const XiuFuPanDuanLianXuShiBaiYuZhi = ChongTuWanFaPeiZhi.xiuFuPanDuanLianXuShiBaiYuZhi


let ceShiTiaoGuo = false

export function sheZhiCeShiTiaoGuo(qiYong: boolean): void {
  ceShiTiaoGuo = qiYong
}

interface DengDaiBiaoBaiHuiFuZhuangTai {
  deng_dai_biao_bai: boolean
  chuang_jian_shi_jian: number
}

const dengDaiBiaoBaiHuiFuMap = new Map<string, DengDaiBiaoBaiHuiFuZhuangTai>()

function shengChengDengDaiBiaoBaiJian(yong_hu_id: string, jiao_se_id: string): string {
  return `${yong_hu_id}:${jiao_se_id}`
}

function qingChuGuoQiDengDaiZhuangTai(): void {
  const xianZai = Date.now()
  for (const [jian, zhuangTai] of dengDaiBiaoBaiHuiFuMap.entries()) {
    if (xianZai - zhuangTai.chuang_jian_shi_jian > DengDaiBiaoBaiGuoQiShiJian) {
      dengDaiBiaoBaiHuiFuMap.delete(jian)
    }
  }
}

export class AI回复调度器 {
  private 沉默计时器: NodeJS.Timeout | null = null
  private 当前处理ID = 0
  private 接管序号 = 0
  private 取消控制器: AbortController | null = null
  private 处理中 = false
  private 当前AI状态: 'kong_xian' | 'zheng_zai_shu_ru' = 'kong_xian'
  private 当前角色?: AIJiaoSeXinXi = undefined
  private xu_hao = 0
  private 当前检测ID = 0
  private 判定闸: 结局判定闸 | null = null
  private 结局已定本回合 = false
  private 当前驱动消息ID: string | null = null
  private 自上一条角色消息以来的用户消息计数 = 0
  private 连发剩余条数 = 0
  private 本轮已发送预警 = false
  private 本回合已交付 = false
  private 连发判负累计数 = 0
  private 已送达登记 = new Map<string, number>()
  private 本轮表情包账 = new Map<number, number>()
  private 最近表情包短名: string[] = []
  

  private 本轮睡着中 = false
  private 用户语言 = 'zh'
  private 用户时区: string | null = null
  private 上次关系阶段序号 = -1
  private 连续沉默轮数 = 0
  private 强制语言: string | null = null
  private 已读不回提示中 = false
  private 修复判定调用时刻: number[] = []
  private 修复判定连续失败 = 0
  private 修复判定频控跳过 = false
  private 好感度后台链: Promise<void> = Promise.resolve()
  private 好感度评判落地链: Promise<void> = Promise.resolve()
  private 好感度结算链: Promise<void> = Promise.resolve()
  private 待批量好感度轮次: 好感度批量轮次[] = []
  private 最近逐轮行为: 逐轮行为项[] = []
  private 好感度批次代际 = 0
  private 当前回合用户消息ID列表: string[] = []
  private 已作废用户消息ID = new Map<string, number>()
  private 用户消息角色消息登记 = new Map<string, { 角色消息ID: Set<string>; 登记时刻: number }>()

  private static readonly 去重登记上限 = 12
  private static readonly 去重窗口毫秒 = 15 * 60 * 1000
  constructor(
    private readonly 角色ID: string,
    private readonly 用户ID: string,
    private readonly IE类型: 'I' | 'E',
    private readonly io: Server,
    对外角色ID?: string | null,
  ) {
    const 编号 = typeof 对外角色ID === 'string' ? 对外角色ID.trim() : ''
    this.对外角色ID = 编号 === '' ? null : 编号
    活跃调度器表.set(调度器键(this.用户ID, this.角色ID), new WeakRef(this))
  }

  private 对外角色ID: string | null

  处理用户消息(驱动消息ID?: string | null): Promise<void> {
    void redis.del(shengChengDanFaZhaMenJian(this.用户ID, this.角色ID)).catch(() => null)
    const 接管 = this.接管进行中的回合()
    if (接管.进入方式 === '排队') return Promise.resolve()
    return this.已读不回闸前置检查(驱动消息ID ?? null)
      .catch((cuoWu) => {
        this.修复判定连续失败 += 1
        debug日志.warn('AI调度器', '冲突闸门链异常，降级为直接进入主流程', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
        })
        return false
      })
      .then((lanJie) => {
        if (lanJie) {
          if (接管.打断回合ID !== null && 接管.打断回合ID === this.当前处理ID) this.重置({ 保留待批量: true })
          return undefined
        }
        const 合并焦点 = 接管.进入方式 === '打断' ? null : 驱动消息ID ?? null
        return this.处理用户消息主体(合并焦点, 接管.进入方式 === '打断').catch((cuoWu) => {
          debug日志.error('AI调度器', '主流程异常，本轮不产出回复', {
            xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
          })
        })
      })
  }

  private 接管进行中的回合(): 回合接管结果 {
    if (!this.处理中) {
      this.接管序号 += 1
      return { 进入方式: '空闲', 打断回合ID: null }
    }
    if (this.本回合已交付) {
      debug日志.info('AI调度器', '本回合已把回复交给用户，新消息留到收尾后补答', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: this.当前处理ID },
      })
      return { 进入方式: '排队', 打断回合ID: null }
    }
    this.接管序号 += 1
    this.当前处理ID += 1
    const 控制器 = this.取消控制器
    this.取消控制器 = null
    if (控制器) 控制器.abort()
    debug日志.info('AI调度器', '旧回合还没交付，已打断并改为合并新消息重新处理', {
      xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, zuo_fei_lun_ci: this.当前处理ID - 1 },
    })
    return { 进入方式: '打断', 打断回合ID: this.当前处理ID }
  }

  private async 处理用户消息主体(驱动消息ID: string | null, 由打断进入: boolean): Promise<void> {
    this.自上一条角色消息以来的用户消息计数 += 1
    if (!由打断进入) this.连发判负累计数 += 1

    if (this.自上一条角色消息以来的用户消息计数 === XiaoXiPeiZhi.lianFaYuJingTiaoShu && !this.本轮已发送预警) {
      this.重置({ 保留待批量: true })
      this.当前检测ID += 1
      return this.触发连发预警(驱动消息ID)
    }

    if (!由打断进入 && this.连发判负累计数 >= XiaoXiPeiZhi.lianFaMianDaRaoTiaoShu) {
      this.触发连发免打扰判负()
      return Promise.resolve()
    }

    this.重置({ 保留待批量: true })
    this.当前回合用户消息ID列表 = 驱动消息ID ? [驱动消息ID] : []
    this.登记回合用户消息(this.当前回合用户消息ID列表)
    void chuLiQueXiKouJian(this.用户ID, this.角色ID).catch(() => undefined)
    const benCiJianCeID = ++this.当前检测ID
    return this.检测用户消息并决定后续(benCiJianCeID, 驱动消息ID)
  }

  private async 已读不回闸前置检查(驱动消息ID: string | null): Promise<boolean> {
    this.修复判定频控跳过 = false
    let zhuangTai: ChongTuZhuangTaiMing | null = null
    try {
      zhuangTai = await huoQuChongTuZhuangTai(this.用户ID, this.角色ID)
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '冲突状态读取失败，本轮不启用已读不回闸', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu) },
      })
      return false
    }
    if (zhuangTai !== 'yiDuBuHui') {
      this.已读不回提示中 = false
      return false
    }
    const xianZai = Date.now()
    this.修复判定调用时刻 = this.修复判定调用时刻.filter(
      (shiKe) => xianZai - shiKe < XiuFuPanDuanPinKongChuangKouHaoMiao,
    )
    let xiuFuPanDing: XiuFuPanDingMing | undefined
    if (this.修复判定调用时刻.length >= XiuFuPanDuanPinKongShangXian) {
      debug日志.warn('AI调度器', '修复判定已达每分钟频控上限，本轮改为冷回复而非静默', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID },
      })
      this.已读不回提示中 = false
      this.修复判定频控跳过 = true
      return false
    }
    this.修复判定调用时刻.push(xianZai)
    xiuFuPanDing = await this.判定已读不回修复(驱动消息ID)
    if (this.修复判定连续失败 >= XiuFuPanDuanLianXuShiBaiYuZhi) {
      debug日志.warn('AI调度器', '修复判定连续失败达阈值，本轮放行普通回复，冲突状态保持', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lian_xu_shi_bai: this.修复判定连续失败 },
      })
      return false
    }
    if (xiuFuPanDing === 'chengLi') {
      debug日志.info('AI调度器', '已读不回被用户聊天当场化解，本轮照常回复', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID },
      })
      const yiHuaJie = await this.落实冲突化解('修复判定成立')
      this.已读不回提示中 = false
      if (!yiHuaJie) return false
      const jiaCheng = renSheHuaJieJiaCheng(this.当前角色?.re_shen_lei_xing)
      await gengXinHaoGanDu(this.用户ID, this.角色ID, {
        xin_ren_du_bian_hua: jiaCheng,
        qin_mi_du_bian_hua: jiaCheng,
        qu_wei_du_bian_hua: jiaCheng,
        guan_huai_du_bian_hua: jiaCheng,
      }).catch(() => undefined)
      return false
    }
    if (xiuFuPanDing === 'fuYan') {
      await diZengFuYanJiShu(this.用户ID, this.角色ID).catch(() => 0)
    }
    await this.标记本轮消息已读(驱动消息ID)
    if (!this.已读不回提示中) {
      this.已读不回提示中 = true
      this.推送已读不回()
    }
    jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 0, lei_xing: 'yi_du_bu_hui' })
    debug日志.info('AI调度器', '冲突弧已读不回：跳过生成，仅标记已读', {
      xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, xiu_fu: xiuFuPanDing ?? 'wei_pan_ding' },
    })
    return true
  }

  private async 判定已读不回修复(驱动消息ID: string | null): Promise<XiuFuPanDingMing | undefined> {
    try {
      if (!this.当前角色) {
        this.当前角色 = (await huoQuAIJiaoSeXinXi(this.角色ID).catch(() => null)) ?? undefined
      }
      const 历史消息 = await huoQuZuiJinDuiHuaLiShi(this.用户ID, this.角色ID)
      const wenBen = await this.获取最新消息文本(历史消息, 驱动消息ID)
      if (!wenBen || !wenBen.trim()) return undefined
      const shangXiaWen: 参数上下文 = {
        jiaoSe: gouJianJiaoSeShangXiaWen(this.当前角色),
      }
      const jieGuo = await pingPanXiuFu(wenBen, shangXiaWen, this.用户ID, this.角色ID)
      if (jieGuo === undefined) {
        this.修复判定连续失败 += 1
        debug日志.warn('AI调度器', '修复判定未产出结果，累计失败次数', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lian_xu_shi_bai: this.修复判定连续失败 },
        })
        return undefined
      }
      this.修复判定连续失败 = 0
      return jieGuo
    } catch (cuoWu) {
      this.修复判定连续失败 += 1
      debug日志.warn('AI调度器', '已读不回修复判定失败，本轮继续冷处理', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lian_xu_shi_bai: this.修复判定连续失败, cuo_wu: String(cuoWu) },
      })
      return undefined
    }
  }

  private async 标记本轮消息已读(
    驱动消息ID: string | null,
    历史消息?: DuiHuaLiShiXiang[],
  ): Promise<void> {
    if (ceShiTiaoGuo) return
    try {
      const 已取历史 = 历史消息 ?? await huoQuZuiJinDuiHuaLiShi(this.用户ID, this.角色ID)
      const jiaoDian = quBenLunLianFaJiaoDian(已取历史, 驱动消息ID)
      const jiaoDianIdLieBiao = (jiaoDian?.xiaoXiLieBiao ?? [])
        .map((xiaoXi) => xiaoXi.id)
        .filter((xiaoXiId): xiaoXiId is string => typeof xiaoXiId === 'string' && xiaoXiId.trim() !== '')
      await biaoJiXiaoXiYiDu(this.用户ID, this.角色ID, jiaoDianIdLieBiao)
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '标记已读失败，本轮继续静默', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu) },
      })
    }
  }

  private async 落实冲突化解(laiYuan: string): Promise<boolean> {
    const chengGong = await huaJieChongTu(this.用户ID, this.角色ID).catch(() => false)
    if (!chengGong) {
      debug日志.debug('AI调度器', '冲突化解未生效：状态已被并发化解或本就不在弧内', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lai_yuan: laiYuan },
      })
      return false
    }
    await xieRuDangQianXinQing(this.角色ID, ChongTuWanFaPeiZhi.huaJieXinQingMing, ChongTuWanFaPeiZhi.huaJieXinQingQiangDu, '冲突化解').catch(() => undefined)
    this.io.to(管理监控房间名(this.用户ID)).emit('管理员_隐藏信息', {
      类型: '冲突化解',
      内容: laiYuan,
      时间: Date.now(),
    })
    debug日志.info('AI调度器', '冲突弧化解完成', {
      xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lai_yuan: laiYuan },
    })
    return true
  }

  private async 触发连发预警(驱动消息ID: string | null): Promise<void> {
    const 轮次: LunCiShangXiaWen = {
      处理ID: this.当前处理ID,
      驱动消息ID,
    }
    try {
      const 预警文案 = huoQuFanYi('liaoTian', 'lianFaYuJing')
      const 保存结果 = await 保存角色XiaoXi({
        yong_hu_id: this.用户ID,
        jiao_se_id: this.角色ID,
        nei_rong: 预警文案,
      })
      this.清零连发计数()
      this.本轮已发送预警 = true
      this.推送角色回复([保存结果], 轮次)
      jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 1, xiao_xi_id: 保存结果?.id, lei_xing: 'lian_fa_yu_jing' })
      return
    } catch (cuoWu) {
      debug日志.error('AI调度器', '连发预警轻量通道失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      this.本轮已发送预警 = false
      return
    }
  }

  private 触发连发免打扰判负(): void {
    this.重置()
    this.当前检测ID += 1
    void chuLiYouXiJieShu(this.用户ID, this.角色ID, 'shi_bai_mian_da_rao').catch((cuo_wu) => {
      debug日志.error('AI调度器', '连发免打扰判负结算失败', { xiang_qing: { cuo_wu: String(cuo_wu) } })
    })
  }

  重置(选项?: { 保留待批量?: boolean }): void {
    if (!选项?.保留待批量) this.清空待批量好感度()
    if (this.沉默计时器) {
      clearTimeout(this.沉默计时器)
      this.沉默计时器 = null
    }
    this.当前处理ID += 1
    this.当前驱动消息ID = null
    this.当前回合用户消息ID列表 = []
    this.本轮表情包账.clear()
    if (this.取消控制器) {
      this.取消控制器.abort()
      this.取消控制器 = null
    }
    决议判定闸(this.判定闸, '作废')
    this.判定闸 = null
    this.处理中 = false
    this.发布AI状态('kong_xian')
  }

  private 清空待批量好感度(): void {
    this.待批量好感度轮次.length = 0
    this.最近逐轮行为 = []
    this.好感度批次代际 += 1
  }

  private 移除待批量中消息(消息ID: string): void {
    for (let i = this.待批量好感度轮次.length - 1; i >= 0; i -= 1) {
      const 消息ID列表 = this.待批量好感度轮次[i].消息ID列表 ?? []
      if (消息ID列表.includes(消息ID)) this.待批量好感度轮次.splice(i, 1)
    }
  }

  private 登记回合用户消息(消息ID列表: string[]): void {
    const 现在 = Date.now()
    for (const 消息ID of 消息ID列表) {
      if (!消息ID) continue
      const 已有 = this.用户消息角色消息登记.get(消息ID)
      if (已有) 已有.登记时刻 = 现在
      else this.用户消息角色消息登记.set(消息ID, { 角色消息ID: new Set(), 登记时刻: 现在 })
    }
    this.清理过期角色消息登记()
  }

  private 记录本轮角色消息ID(消息ID: string | undefined | null): void {
    const 编号 = typeof 消息ID === 'string' ? 消息ID.trim() : ''
    if (编号 === '') return
    const 现在 = Date.now()
    for (const 用户消息ID of this.当前回合用户消息ID列表) {
      if (!用户消息ID) continue
      const 已有 = this.用户消息角色消息登记.get(用户消息ID)
      if (已有) {
        已有.角色消息ID.add(编号)
        已有.登记时刻 = 现在
      } else {
        this.用户消息角色消息登记.set(用户消息ID, { 角色消息ID: new Set([编号]), 登记时刻: 现在 })
      }
    }
    this.清理过期角色消息登记()
  }

  private 移除角色消息登记(消息ID: string): void {
    for (const 项 of this.用户消息角色消息登记.values()) 项.角色消息ID.delete(消息ID)
  }

  private 清理过期角色消息登记(): void {
    const 现在 = Date.now()
    for (const [消息ID, 项] of this.用户消息角色消息登记) {
      if (现在 - 项.登记时刻 > 角色消息登记保留毫秒) this.用户消息角色消息登记.delete(消息ID)
    }
  }

  取出消息对应角色消息ID(消息ID: string): 回合角色消息查询结果 {
    this.清理过期角色消息登记()
    const 项 = this.用户消息角色消息登记.get(消息ID)
    if (!项) return { 已登记: false, 角色消息ID列表: [] }
    return { 已登记: true, 角色消息ID列表: [...项.角色消息ID] }
  }

  async 作废回合(消息ID: string, 选项?: 作废回合选项): Promise<boolean> {
    if (!消息ID) return false
    this.移除待批量中消息(消息ID)
    this.记录已作废用户消息(消息ID)
    if (!this.处理中) return false
    const 包含合并成员 = 选项?.包含合并成员 === true
    if (this.当前驱动消息ID === 消息ID || (包含合并成员 && this.当前回合用户消息ID列表.includes(消息ID))) {
      await this.完成作废回合(消息ID, 选项)
      return true
    }
    const 历史消息 = await huoQuZuiJinDuiHuaLiShi(this.用户ID, this.角色ID).catch(() => null)
    if (!历史消息 || !this.处理中) return false
    const 焦点列表 = quBenLunLianFaJiaoDian(历史消息, this.当前驱动消息ID)?.xiaoXiLieBiao
    const 焦点末条 = 焦点列表?.[焦点列表.length - 1]
    const 命中焦点 =
      焦点末条?.id === 消息ID ||
      (包含合并成员 && (焦点列表 ?? []).some((xiang) => xiang.id === 消息ID))
    if (!命中焦点) return false
    await this.完成作废回合(消息ID, 选项)
    return true
  }

  private async 完成作废回合(消息ID: string, 选项?: 作废回合选项): Promise<void> {
    this.重置({ 保留待批量: true })
    this.记录已作废用户消息(消息ID)
    if (选项?.清理待批量) this.移除待批量中消息(消息ID)
    else await this.刷新待批量好感度()
    this.安排在途撤回后续答()
  }

  private 记录已作废用户消息(消息ID: string): void {
    const 现在 = Date.now()
    for (const [编号, 时刻] of this.已作废用户消息ID) {
      if (现在 - 时刻 > 10 * 60 * 1000) this.已作废用户消息ID.delete(编号)
    }
    this.已作废用户消息ID.set(消息ID, 现在)
  }

  private 是已作废用户消息(消息ID: string | undefined): boolean {
    if (!消息ID) return false
    const 时刻 = this.已作废用户消息ID.get(消息ID)
    if (时刻 === undefined) return false
    if (Date.now() - 时刻 > 10 * 60 * 1000) {
      this.已作废用户消息ID.delete(消息ID)
      return false
    }
    return true
  }

  private 安排在途撤回后续答(): void {
    void this.读取未答段首条ID((xiang) => xiang.yi_che_hui !== true).then((首条ID) => {
      if (首条ID === null || this.处理中) return
      debug日志.info('AI调度器', '驱动消息撤回作废后同批还剩未答用户消息，续答一轮', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, qu_dong_xiao_xi_id: 首条ID },
      })
      void this.处理用户消息(首条ID)
    })
  }

  private 取本轮已发表情包数(处理ID: number): number {
    const yiFa = this.本轮表情包账.get(处理ID)
    return typeof yiFa === 'number' && Number.isFinite(yiFa) ? yiFa : 0
  }

  private 记本轮已发表情包(处理ID: number, zhangShu: number): void {
    this.本轮表情包账.set(处理ID, zhangShu)
  }

  private 清理过期表情包账(dangQianChuLiID: number): void {
    for (const jiLuChuLiID of [...this.本轮表情包账.keys()]) {
      if (jiLuChuLiID === dangQianChuLiID) continue
      if (jiLuChuLiID < dangQianChuLiID) {
        this.本轮表情包账.delete(jiLuChuLiID)
      }
    }
  }

  private 推送角色回复(消息列表: 消息信息[], 轮次?: LunCiShangXiaWen | null): void {
    if (消息列表.length > 0) this.本回合已交付 = true
    发出角色事件即发({
      io: this.io,
      房间: this.用户ID,
      事件名: '角色回复',
      角色ID: this.角色ID,
      已知公开编号: this.对外角色ID,
      构造载荷: (gongKaiBianHao) => ({
        角色ID: gongKaiBianHao,
        消息列表: 转对外消息列表(消息列表, this.角色ID, gongKaiBianHao),
        轮次: 轮次?.处理ID,
        驱动消息ID: 轮次?.驱动消息ID ?? null,
      } satisfies AIHuiFuXiaoXiShiJian),
    })
  }

  private 已送达过(内容: string): boolean {
    const 现在 = Date.now()
    for (const [文本, 时刻] of this.已送达登记) {
      if (现在 - 时刻 > AI回复调度器.去重窗口毫秒) this.已送达登记.delete(文本)
    }
    if (this.已送达登记.has(内容)) return true
    const qian = 内容.slice(0, 12)
    for (const yiYou of this.已送达登记.keys()) {
      if (yiYou === 内容) continue
      if (yiYou.startsWith(qian) && Math.abs(yiYou.length - 内容.length) <= 6) return true
    }
    return false
  }

  private 登记送达(内容: string): void {
    this.已送达登记.set(内容, Date.now())
    while (this.已送达登记.size > AI回复调度器.去重登记上限) {
      const 最旧 = this.已送达登记.keys().next().value
      if (最旧 === undefined) break
      this.已送达登记.delete(最旧)
    }
  }

  private 用户信息缓存?: { tu_pian_shou_quan: boolean; yong_hu_xing_bie?: 性别内部形态 | null }

  private 发布AI状态(zhuang_tai: 'kong_xian' | 'zheng_zai_shu_ru'): void {
    this.当前AI状态 = zhuang_tai
    this.xu_hao += 1
    发出角色事件即发({
      io: this.io,
      房间: this.用户ID,
      事件名: 'AI状态',
      角色ID: this.角色ID,
      已知公开编号: this.对外角色ID,
      构造载荷: (gongKaiBianHao) => ({
        jiao_se_id: gongKaiBianHao,
        zhuang_tai,
        xu_hao: this.xu_hao,
        shi_jian: Date.now(),
      }),
    })
  }

  private 清零连发计数(): void {
    this.自上一条角色消息以来的用户消息计数 = 0
    this.连发判负累计数 = 0
  }

  private 本回合已作废(信号: AbortSignal, 处理ID: number): boolean {
    return 信号.aborted || 处理ID !== this.当前处理ID
  }

  private 创建判定闸(): 结局判定闸 {
    决议判定闸(this.判定闸, '作废')
    let 决议: (结果: 判定闸结论) => void = () => undefined
    const promise = new Promise<判定闸结论>((jieJue) => {
      决议 = (结果) => jieJue(结果)
    })
    const 闸: 结局判定闸 = { 状态: '待定', 处理ID: 0, promise, 决议 }
    this.判定闸 = 闸
    return 闸
  }

  private async 取最新好感总分(回退值: number): Promise<number> {
    try {
      await 带超时(this.好感度评判落地链, 好感度后台链等待毫秒)
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '好感度后台链未在时限内落完，判定按当前已落库分数继续', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
    try {
      const 最新 = await huoQuWanZhengHaoGanDu(this.用户ID, this.角色ID)
      return typeof 最新?.zong_fen === 'number' ? 最新.zong_fen : 回退值
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '最新好感总分读取失败，判定沿用本轮开头读到的分值', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
      return 回退值
    }
  }

  private async 等待判定闸(信号: AbortSignal, 处理ID: number): Promise<判定闸结论> {
    const 闸 = this.判定闸
    if (this.本回合已作废(信号, 处理ID)) return '作废'
    if (!闸 || 闸.处理ID !== 处理ID) return '放行'
    if (闸.状态 === '待定') await 闸.promise
    if (闸.状态 === '作废') return '作废'
    if (this.本回合已作废(信号, 处理ID)) return '作废'
    return 闸.状态 === '结局' ? '结局' : '放行'
  }

  private 推送已读不回(): void {
    发出角色事件即发({
      io: this.io,
      房间: this.用户ID,
      事件名: '已读不回',
      角色ID: this.角色ID,
      已知公开编号: this.对外角色ID,
      构造载荷: (gongKaiBianHao) => ({ jiao_se_id: gongKaiBianHao, yuan_yin: 'chongTuYiDuBuHui' }),
    })
  }

  private 发送系统错误提示(cuoWuXinXi: string): void {
    发出角色事件即发({
      io: this.io,
      房间: this.用户ID,
      事件名: '角色回复',
      角色ID: this.角色ID,
      已知公开编号: this.对外角色ID,
      构造载荷: (gongKaiBianHao) => ({
        角色ID: gongKaiBianHao,
        消息列表: [{
          id: shengChengXiTongTiShiId(),
          hui_hua_id: gongKaiBianHao,
          fa_song_zhe_id: 'system',
          fa_song_zhe_lei_xing: 'xitong',
          nei_rong: cuoWuXinXi,
          lei_xing: 'xitong_ti_shi',
          shi_jian_chuo: Date.now(),
          yi_du: false,
        }],
      }),
    })
    jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 1, lei_xing: 'xitong_ti_shi' })
  }

  private async 检测用户消息并决定后续(jianCeID: number, 驱动消息ID: string | null): Promise<void> {
    let tuPianShouQuan = false
    if (!ceShiTiaoGuo) {
      try {
        const 认证结果 = await 按ID查用户(this.用户ID).catch(() => null)
        if (jianCeID !== this.当前检测ID) return
        if (认证结果) {
          tuPianShouQuan = 认证结果.tu_pian_shou_quan === true
          this.用户信息缓存 = {
            tu_pian_shou_quan: tuPianShouQuan,
            yong_hu_xing_bie: 用户形态转内部(认证结果.mo_ren_xing_bie),
          }
        }
      } catch {
        tuPianShouQuan = false
      }
    }

    let 已启动回复 = false
    let 本轮判定闸: 结局判定闸 | null = null
    try {
      const [角色, 好感度, 历史消息] = await Promise.all([
        huoQuAIJiaoSeXinXi(this.角色ID),
        huoQuWanZhengHaoGanDu(this.用户ID, this.角色ID),
        huoQuZuiJinDuiHuaLiShi(this.用户ID, this.角色ID),
      ])
      if (jianCeID !== this.当前检测ID) return

      if (!角色) {
        return
      }

      const 最新用户消息 = await this.获取最新消息文本(历史消息, 驱动消息ID)
      if (!最新用户消息) return
      const 触发消息ID列表 = quBenLunLianFaJiaoDian(历史消息, 驱动消息ID)
        ?.xiaoXiLieBiao.map((xiaoXi) => xiaoXi.id)
        .filter((xiaoXiId): xiaoXiId is string => typeof xiaoXiId === 'string' && xiaoXiId.trim() !== '')
      this.当前回合用户消息ID列表 = 触发消息ID列表 ?? []
      this.登记回合用户消息(this.当前回合用户消息ID列表)

      const 等待表白回复 = await this.异步确认等待表白状态()
      const 判定闸 = this.创建判定闸()
      本轮判定闸 = 判定闸

      已启动回复 = true
      void this.触发AI处理(驱动消息ID)
      判定闸.处理ID = this.当前处理ID

      const 判定用好感度 = await this.取最新好感总分(好感度?.zong_fen || 0)
      if (jianCeID !== this.当前检测ID) {
        决议判定闸(判定闸, '作废')
        return
      }

      let jieShuJieGuo: YouXiJieShuJieGuo | null = null
      try {
        jieShuJieGuo = await 带超时(
          jianCeYongHuXiaoXiBingChuLi(
            this.用户ID,
            this.角色ID,
            最新用户消息,
            判定用好感度,
            等待表白回复,
            角色,
            历史消息,
            tuPianShouQuan,
            触发消息ID列表,
            () => this.刷新待批量好感度并取最新分(判定用好感度),
          ),
          结局判定超时毫秒,
        )
      } catch (cuoWu) {
        const 错误文本 = String(cuoWu)
        const 超时 = 错误文本.includes('结局判定超时')
        const 累计异常 = await 取判定异常累计()
        debug日志.warn('AI调度器', '结局判定超时或异常，按无结局放行本轮回复', {
          yong_hu_id: this.用户ID,
          jiao_se_id: this.角色ID,
          xiang_qing: {
            fen_lei: 超时 ? '判定超时' : '判定异常',
            yong_hu_id: this.用户ID,
            jiao_se_id: this.角色ID,
            lun_ci: this.当前处理ID,
            cuo_wu: 错误文本.slice(0, 200),
            yi_chang_lei_ji: 累计异常,
          },
        })
        决议判定闸(判定闸, '放行')
        return
      }

      if (jianCeID !== this.当前检测ID) {
        决议判定闸(判定闸, '作废')
        return
      }

      if (jieShuJieGuo) {
        this.清空待批量好感度()
        this.清除等待表白回复状态()
        决议判定闸(判定闸, jieShuJieGuo.ke_ji_xu_liao_tian ? '放行' : '结局')
        return
      }

      if (等待表白回复) {
        this.清除等待表白回复状态()
      }

      决议判定闸(判定闸, '放行')
    } catch (cuoWu) {
      debug日志.error('AI调度器', '用户消息检测失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      决议判定闸(本轮判定闸, '放行')
      if (!已启动回复) {
        this.发送系统错误提示(huoQuFanYi('AI', 'aiDiaoYongShiBai'))
        void this.触发AI处理(驱动消息ID)
      }
    }
  }

private 睡着(): boolean {
  const renShe = this.当前角色
  if (!renShe) return false
  const wenBen = `${renShe.bei_jing_gu_shi || ''}${renShe.xing_wei_te_dian || ''}${(renShe.shi_jie_xin_xi?.zhi_ye as string) || ''}`
  const leiXing = tuiDuanZuoXi(wenBen)
  return panDuanZuoXi(this.当地现在小时(), leiXing).shiFuZhe
}

private 当地现在小时(): number {
  const shiQu = this.用户时区
  if (shiQu) {
    const xianZai = YuYanGongNeng.shiQuXianZaiShiJian(shiQu)
    return xianZai.xiaoShi
  }
  const chengShi = (this.当前角色?.shi_jie_xin_xi?.cheng_shi as string) || ''
  const shiCha = duShiChaXiaShi(chengShi)
  if (shiCha !== null) {
    const benDi = new Date()
    return ((benDi.getHours() + benDi.getMinutes() / 60 + shiCha) % 24 + 24) % 24
  }
  return new Date().getHours()
}

  private 内存中是否等待表白回复(): boolean {
    qingChuGuoQiDengDaiZhuangTai()
    const jian = shengChengDengDaiBiaoBaiJian(this.用户ID, this.角色ID)
    const zhuangTai = dengDaiBiaoBaiHuiFuMap.get(jian)
    if (!zhuangTai) return false
    if (Date.now() - zhuangTai.chuang_jian_shi_jian > DengDaiBiaoBaiGuoQiShiJian) {
      dengDaiBiaoBaiHuiFuMap.delete(jian)
      return false
    }
    return zhuangTai.deng_dai_biao_bai
  }

  private 是否等待表白回复(): boolean {
    return this.内存中是否等待表白回复()
  }

  private async 异步确认等待表白状态(): Promise<boolean> {
    if (this.内存中是否等待表白回复()) return true
    const jian = shengChengDengDaiBiaoBaiJian(this.用户ID, this.角色ID)
    try {
      const 值 = await redis.get(`${键前缀.等待表白}${jian}`)
      if (!值) return false
      const 时间 = Number(值)
      if (!Number.isFinite(时间) || Date.now() - 时间 > DengDaiBiaoBaiGuoQiShiJian) return false
      dengDaiBiaoBaiHuiFuMap.set(jian, {
        deng_dai_biao_bai: true,
        chuang_jian_shi_jian: 时间,
      })
      return true
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '等待表白状态回源失败，按未等待处理', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu) },
      })
      return false
    }
  }

  private 构造时间场景提示(): string {
    const jiBen = huoQuShiJianChangJingWenBen()
    if (!this.本轮睡着中) return jiBen
    return `${jiBen}\n（你刚刚睡了，但这条新消息把你叫醒了。先按醒来接话的真实状态回对方，照顾 TA 的来意；别拿已经睡了当不回复的理由，也别展开一大段睡觉找补。）`
  }

  private 设置等待表白回复状态(): void {
    const jian = shengChengDengDaiBiaoBaiJian(this.用户ID, this.角色ID)
    const 时间 = Date.now()
    dengDaiBiaoBaiHuiFuMap.set(jian, {
      deng_dai_biao_bai: true,
      chuang_jian_shi_jian: 时间,
    })
    void redis
      .set(`${键前缀.等待表白}${jian}`, String(时间), 'PX', DengDaiBiaoBaiGuoQiShiJian)
      .catch((cuoWu: unknown) => {
        debug日志.warn('AI调度器', '等待表白状态写 Redis 失败，仅内存生效', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu) },
        })
      })
  }

  private 清除等待表白回复状态(): void {
    const jian = shengChengDengDaiBiaoBaiJian(this.用户ID, this.角色ID)
    dengDaiBiaoBaiHuiFuMap.delete(jian)
    void redis.del(`${键前缀.等待表白}${jian}`).catch(() => undefined)
  }

  private async 触发AI处理(驱动消息ID: string | null): Promise<void> {
    this.取消控制器?.abort()
    const 处理ID = ++this.当前处理ID
    this.当前驱动消息ID = 驱动消息ID
    const 轮次: LunCiShangXiaWen = {
      处理ID,
      驱动消息ID,
    }
    this.清理过期表情包账(处理ID)
    this.处理中 = true
    this.本回合已交付 = false
    this.结局已定本回合 = false
    this.取消控制器 = new AbortController()
    const 信号 = this.取消控制器.signal

    const beiDuoShe = await jiaoSeShiFouBeiDuoShe(this.角色ID)
    if (beiDuoShe) {
      if (处理ID === this.当前处理ID) {
        this.处理中 = false
        this.取消控制器 = null
        this.发布AI状态('kong_xian')
      }
      return
    }

    const yunXingQianChongTu = await huoQuChongTuZhuangTai(this.用户ID, this.角色ID).catch(() => null)
    if (yunXingQianChongTu === 'yiDuBuHui' && this.修复判定连续失败 < XiuFuPanDuanLianXuShiBaiYuZhi) {
      await this.标记本轮消息已读(轮次.驱动消息ID)
      if (!this.已读不回提示中) {
        this.已读不回提示中 = true
        this.推送已读不回()
      }
      jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 0, lei_xing: 'yi_du_bu_hui' })
      debug日志.info('AI调度器', '冲突弧已读不回：运行前闸拦下，本轮不生成回复', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID },
      })
      if (处理ID === this.当前处理ID) {
        this.处理中 = false
        this.取消控制器 = null
        this.发布AI状态('kong_xian')
      }
      return
    }

    try {
      if (处理ID === this.当前处理ID) this.发布AI状态('zheng_zai_shu_ru')
      this.io.to(管理监控房间名(this.用户ID)).emit('管理员_构建过程', {
        阶段: '思考启动',
        说明: 'AI 已收到新消息，开始分析上下文与最新用户消息',
        时间: Date.now(),
        轮次: 处理ID,
      })

      if (信号.aborted || 处理ID !== this.当前处理ID) return
      if (await 消息被撤回且未被看到(轮次.驱动消息ID)) {
        debug日志.info('AI调度器', '驱动消息已撤回且未被看到，本轮当作没有新消息', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID },
        })
        jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 0, lei_xing: 'che_hui_wei_kan_dao' })
        if (处理ID === this.当前处理ID) this.发布AI状态('kong_xian')
        return
      }
      const ai结果 = await this.运行AI(信号, 轮次)
      const 判定结论 = await this.等待判定闸(信号, 处理ID)
      if (判定结论 === '作废') return
      if (判定结论 === '结局') {
        this.结局已定本回合 = true
        this.清空待批量好感度()
        debug日志.info('AI调度器', '结局已成立，丢弃本轮暂存回复', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID },
        })
        if (处理ID === this.当前处理ID) this.发布AI状态('kong_xian')
        return
      }
      if (信号.aborted || 处理ID !== this.当前处理ID) return
      await this.同步当前心情(ai结果.ce_lue, 处理ID, 信号)
      await this.同步冲突弧(ai结果.ce_lue, 处理ID, 信号)
      if (ai结果.cuo_wu_ma === 'XIAN_LIU_429' || ai结果.cuo_wu_ma === 'YU_E_BU_ZU_402') {
        this.发送系统错误提示(ai结果.cuo_wu_xin_xi || huoQuFanYi('AI', 'aiDiaoYongShiBai'))
        if (处理ID === this.当前处理ID) this.发布AI状态('kong_xian')
        return
      }
      this.发送深度思考监控(ai结果, 处理ID)

      if (信号.aborted || 处理ID !== this.当前处理ID) return

      if (ai结果.shi_fou_che_hui) {
        await 撤回角色消息({ yong_hu_id: this.用户ID, jiao_se_id: this.角色ID })
        jiLuXiaoXiCaoZuo('角色消息撤回', this.用户ID, this.角色ID, 'jiaose')
        this.io.to(管理监控房间名(this.用户ID)).emit('管理员_隐藏信息', {
          类型: 'AI撤回',
          内容: 'AI 判定上一条自身回复需撤回（隐藏的内心修正）',
          时间: Date.now(),
          轮次: 处理ID,
        })
      }

    if (!ai结果.shi_fou_hui_fu || ai结果.xiao_xi_lie_biao.length === 0) {
      if (ai结果.cuo_wu_xin_xi && ai结果.cuo_wu_xin_xi !== '') {
        this.发送系统错误提示(ai结果.cuo_wu_xin_xi)
        debug日志.error('AI回复调度器', 'Director要求回复但模型输出为空，按故障提示用户', {
          xiang_qing: { jiao_se_id: this.角色ID, lun: 轮次, cuo_wu: ai结果.cuo_wu_xin_xi },
        })
      } else {
        this.连续沉默轮数 += 1
        this.执行沉默表现(轮次)
      }
      jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 0 })
      if (处理ID === this.当前处理ID) this.发布AI状态('kong_xian')
      return
    }

      if (ai结果.ce_lue?.shi_fou_zhu_dong_biao_bai) {
        const 表白消息 = ai结果.xiao_xi_lie_biao[0]
        if (表白消息) {
          if (信号.aborted || 处理ID !== this.当前处理ID) return
          await this.处理AI主动表白(表白消息, 轮次)
          if (处理ID === this.当前处理ID) this.发布AI状态('kong_xian')
          return
        }
      }

      const 消息列表 = 保留表情包截文字(ai结果.xiao_xi_lie_biao, XiaoXiPeiZhi.wenZiTiaoShuShangXian)
      this.连续沉默轮数 = 0
      await this.发送消息列表(消息列表, 信号, 轮次, ai结果)
      if (信号.aborted || 处理ID !== this.当前处理ID) return
      try {
        const { changShiZhuDongShengTu, changShiZhuDongShengShiPin } = await import('./主动多模态')
        const 首条文本 = ai结果.xiao_xi_lie_biao[0] || ''
        void changShiZhuDongShengTu({ 用户ID: this.用户ID, jiaoSeId: this.角色ID, huiFuWenBen: 首条文本 }).catch((主动错误) => {
          debug日志.warn('AI调度器', '主动多模态偶发失败，本轮跳过', { xiang_qing: { cuo_wu: String(主动错误) } })
        })
        if (typeof changShiZhuDongShengShiPin === 'function') {
          void changShiZhuDongShengShiPin({ 用户ID: this.用户ID, jiaoSeId: this.角色ID, huiFuWenBen: 首条文本 }).catch((主动错误) => {
            debug日志.warn('AI调度器', '主动视频偶发失败，本轮跳过', { xiang_qing: { cuo_wu: String(主动错误) } })
          })
        }
      } catch (主动错误) {
        debug日志.warn('AI调度器', '主动多模态偶发失败，本轮跳过', { xiang_qing: { cuo_wu: String(主动错误) } })
      }
    } catch (错误) {
      if (处理ID !== this.当前处理ID) return
      debug日志.error('AI调度器', 'AI处理失败', { xiang_qing: { cuo_wu: String(错误) } })
      this.推送角色回复([], 轮次)
      jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 0, cuo_wu: true })
      this.发布AI状态('kong_xian')
    } finally {
      if (处理ID === this.当前处理ID) {
        this.处理中 = false
        this.取消控制器 = null
        this.判定闸 = null
        this.触发记忆压缩()
        await this.收尾本回合()
      }
    }
  }

  private async 收尾本回合(): Promise<void> {
    if (this.结局已定本回合) {
      this.结局已定本回合 = false
      return
    }
    const 接管序号 = this.接管序号
    if (this.本回合已交付) {
      const 未答首条ID = await this.读取未答段首条ID()
      if (接管序号 !== this.接管序号) {
        debug日志.info('AI调度器', '收尾读历史期间已有新消息接管，本轮不再续答', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID },
        })
        return
      }
      if (未答首条ID !== null) {
        if (!this.处理中) {
          debug日志.info('AI调度器', '最后一次交付之后还有新消息，续答一轮', {
            xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, qu_dong_xiao_xi_id: 未答首条ID },
          })
          void this.处理用户消息(未答首条ID)
        }
        return
      }
    }
    const guanHuaiQianChongTu = await huoQuChongTuZhuangTai(this.用户ID, this.角色ID).catch(() => null)
    if (接管序号 !== this.接管序号) {
      debug日志.info('AI调度器', '收尾读冲突状态期间已有新消息接管，本轮不安排关怀', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID },
      })
      return
    }
    if (guanHuaiQianChongTu === 'yiDuBuHui') {
      debug日志.info('AI调度器', '冲突弧已读不回中，本轮不安排主动关怀', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID },
      })
      return
    }
    void anPaiGuanHuai(this.用户ID, this.角色ID)
  }

  private async 收敛已作废落库消息(处理ID: number, xiaoXiId: string): Promise<void> {
    try {
      const cheHui = await 撤回角色消息({
        yong_hu_id: this.用户ID,
        jiao_se_id: this.角色ID,
        xiao_xi_id: xiaoXiId,
      })
      if (!cheHui.cheng_gong) {
        debug日志.warn('AI调度器', '落库后判定轮次已作废，但这条消息撤回失败，库中可能残留', {
          xiang_qing: {
            yong_hu_id: this.用户ID,
            jiao_se_id: this.角色ID,
            lun_ci: 处理ID,
            xiao_xi_id: xiaoXiId,
            yuan_yin: cheHui.ti_shi ?? '',
          },
        })
        return
      }
      this.移除角色消息登记(xiaoXiId)
      jiLuXiaoXiCaoZuo('角色消息撤回', this.用户ID, this.角色ID, 'jiaose', { xiao_xi_id: xiaoXiId })
      debug日志.info('AI调度器', '落库后判定轮次已作废，已撤回这条消息收敛库与推送', {
        xiang_qing: {
          yong_hu_id: this.用户ID,
          jiao_se_id: this.角色ID,
          lun_ci: 处理ID,
          xiao_xi_id: xiaoXiId,
        },
      })
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '作废消息撤回异常，库中可能残留一条', {
        xiang_qing: {
          yong_hu_id: this.用户ID,
          jiao_se_id: this.角色ID,
          lun_ci: 处理ID,
          xiao_xi_id: xiaoXiId,
          cuo_wu: String(cuoWu).slice(0, 200),
        },
      })
    }
  }

  private 排入后台好感度结算(
    最新消息文本: string,
    yiFaSongLieBiao: string[],
    处理ID: number,
    信号: AbortSignal,
  ): void {
    const 消息ID列表 = [...this.当前回合用户消息ID列表]
    const 代际 = this.好感度批次代际
    const 可评判 =
      Boolean(最新消息文本) &&
      yiFaSongLieBiao.length > 0 &&
      !信号.aborted &&
      处理ID === this.当前处理ID &&
      !消息ID列表.some((消息ID) => this.是已作废用户消息(消息ID))
    let 评判落地: () => void = () => undefined
    const 本轮评判完成 = new Promise<void>((jieJue) => {
      评判落地 = jieJue
    })
    const 评判 = this.好感度后台链.then(() =>
      this.后台评判与关系阶段(最新消息文本, yiFaSongLieBiao, 处理ID, 信号, 可评判, 消息ID列表, 代际),
    )
    this.好感度后台链 = 评判
      .then(() => undefined)
      .catch((cuoWu) => {
        debug日志.error('AI调度器', '后台好感度评判失败', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID, cuo_wu: String(cuoWu).slice(0, 200) },
        })
      })
      .finally(评判落地)
    this.好感度评判落地链 = this.好感度评判落地链.then(() => 本轮评判完成)
    const 本轮结算 = 评判
      .catch(() => null)
      .then((结果) => this.后台结算检查(结果?.变化 ?? null, 结果?.逐轮行为 ?? []))
    this.好感度结算链 = this.好感度结算链.then(() => 本轮结算).catch((cuoWu) => {
      debug日志.error('AI调度器', '后台好感度结算失败', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    })
  }

  private async 结算好感度批次(
    本批: 好感度批量轮次[],
    处理ID: number,
    信号?: AbortSignal,
    代际 = this.好感度批次代际,
    jinZhiXiuFuPanDing = false,
  ): Promise<批次结算结果> {
    const 有效本批 = 本批.filter((轮) => !(轮.消息ID列表 ?? []).some((消息ID) => this.是已作废用户消息(消息ID)))
    if (有效本批.length === 0) return { 变化: null, 逐轮行为: [] }
    const 仍有效 = () =>
      代际 === this.好感度批次代际 &&
      !有效本批.some((轮) => (轮.消息ID列表 ?? []).some((消息ID) => this.是已作废用户消息(消息ID)))
    if (!仍有效()) return { 变化: null, 逐轮行为: [] }
    let 好感度变化: HaoGanDuPingPanJieGuo | null = null
    let 逐轮行为: 逐轮行为项[] = []
    try {
      if (有效本批.length === 1) {
        好感度变化 = await this.更新好感度(有效本批[0].用户消息, 有效本批[0].角色回复, 仍有效, jinZhiXiuFuPanDing)
        if (好感度变化?.行为) {
          逐轮行为 = [{ 消息ID列表: 有效本批[0].消息ID列表, 行为: 好感度变化.行为 }]
        }
      } else {
        const 批量结果 = await this.批量更新好感度(有效本批, 仍有效, true)
        好感度变化 = 批量结果.变化
        逐轮行为 = 批量结果.逐轮行为
      }
    } catch (cuoWu) {
      debug日志.error('AI调度器', '后台更新好感度失败', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
    if (好感度变化 && !仍有效()) {
      好感度变化 = null
      逐轮行为 = []
    }
    if (逐轮行为.length > 0) {
      this.最近逐轮行为.push(...逐轮行为)
      if (this.最近逐轮行为.length > 20) this.最近逐轮行为.splice(0, this.最近逐轮行为.length - 20)
    }
    if (好感度变化 && 处理ID === this.当前处理ID && !信号?.aborted) {
      this.io.to(管理监控房间名(this.用户ID)).emit('管理员_好感度变化', {
        变化: {
          信任: 好感度变化.xin_ren_du_bian_hua,
          亲密: 好感度变化.qin_mi_du_bian_hua,
          趣味: 好感度变化.qu_wei_du_bian_hua,
          关怀: 好感度变化.guan_huai_du_bian_hua,
        },
        时间: Date.now(),
        轮次: 处理ID,
      })
      if (好感度变化.li_you) {
        this.io.to(管理监控房间名(this.用户ID)).emit('管理员_隐藏信息', {
          类型: '好感度评判理由',
          内容: 好感度变化.li_you,
          时间: Date.now(),
          轮次: 处理ID,
        })
      }
    }
    return { 变化: 好感度变化, 逐轮行为 }
  }

  private async 刷新待批量好感度(): Promise<void> {
    const 任务 = this.好感度后台链.then(async () => {
      if (this.待批量好感度轮次.length === 0) return
      const 本批 = this.待批量好感度轮次.splice(0, this.待批量好感度轮次.length)
      await this.结算好感度批次(本批, this.当前处理ID, undefined, this.好感度批次代际, true)
    })
    this.好感度后台链 = 任务.then(() => undefined).catch((cuoWu) => {
      debug日志.error('AI调度器', '刷新待批量好感度失败', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    })
    await 任务.catch(() => undefined)
  }

  private async 刷新待批量好感度并取最新分(回退分: number): Promise<number> {
    try {
      await 带超时(this.刷新待批量好感度(), 好感度刷新超时毫秒)
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '判定前刷新待批量好感度超时，沿用当前已落库分数', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
    try {
      const 最新 = await huoQuWanZhengHaoGanDu(this.用户ID, this.角色ID)
      return typeof 最新?.zong_fen === 'number' ? 最新.zong_fen : 回退分
    } catch {
      return 回退分
    }
  }

  private async 读取本轮好感度批量轮数(): Promise<number> {
    const 配置批大小 = 读取好感度批量轮数()
    if (配置批大小 <= 1) return 配置批大小
    try {
      const 冲突状态 = await huoQuChongTuZhuangTai(this.用户ID, this.角色ID)
      if (冲突状态 && 冲突状态 !== 'wu') return 1
    } catch {
    }
    try {
      const 暂存神经病 = await redis.get(`${键前缀.神经病暂存}${this.用户ID}:${this.角色ID}`)
      if (暂存神经病) return 1
    } catch {
    }
    return 配置批大小
  }

  private async 后台评判与关系阶段(
    最新消息文本: string,
    yiFaSongLieBiao: string[],
    处理ID: number,
    信号: AbortSignal,
    可评判: boolean,
    消息ID列表: string[] = [],
    代际 = this.好感度批次代际,
  ): Promise<批次结算结果> {
    let 好感度变化: HaoGanDuPingPanJieGuo | null = null
    let 逐轮行为: 逐轮行为项[] = []
    if (可评判 && 代际 === this.好感度批次代际 && !消息ID列表.some((消息ID) => this.是已作废用户消息(消息ID))) {
      this.待批量好感度轮次.push({
        用户消息: 最新消息文本,
        角色回复: [...yiFaSongLieBiao],
        消息ID列表: [...消息ID列表],
      })
      const 批大小 = await this.读取本轮好感度批量轮数()
      if (代际 === this.好感度批次代际 && !消息ID列表.some((消息ID) => this.是已作废用户消息(消息ID))) {
        if (批大小 === 1) {
          const 当前轮 = this.待批量好感度轮次.pop()
          if (this.待批量好感度轮次.length > 0) {
            const 前批 = this.待批量好感度轮次.splice(0, this.待批量好感度轮次.length)
            await this.结算好感度批次(前批, 处理ID, 信号, 代际, true)
          }
          if (当前轮) {
            const 当前结果 = await this.结算好感度批次([当前轮], 处理ID, 信号, 代际)
            好感度变化 = 当前结果.变化
            逐轮行为 = 当前结果.逐轮行为
          }
        } else if (this.待批量好感度轮次.length >= 批大小) {
          const 本批 = this.待批量好感度轮次.splice(0, 批大小)
          const 结果 = await this.结算好感度批次(本批, 处理ID, 信号, 代际)
          好感度变化 = 结果.变化
          逐轮行为 = 结果.逐轮行为
        } else {
          debug日志.debug('AI调度器', '好感度评判按轮次累积，未到批量阈值暂不调用模型', {
            xiang_qing: {
              yong_hu_id: this.用户ID,
              jiao_se_id: this.角色ID,
              lun_ci: 处理ID,
              yi_ji_lun_shu: this.待批量好感度轮次.length,
              pi_liang_lun_shu: 批大小,
            },
          })
        }
      }
      void import('./承诺兑现').then((m) => (m as unknown as Record<string, (a: string, b: string, c: string) => Promise<void>>)['提取承诺'](this.用户ID, this.角色ID, yiFaSongLieBiao.join(' '))).catch(() => undefined)
      const { huoQuJieDuanXinXi } = await import('./好感度')
      const hd = await huoQuWanZhengHaoGanDu(this.用户ID, this.角色ID)
      const xinJieDuan = huoQuJieDuanXinXi(hd ? hd.zong_fen : 0)
      const yueQian = this.上次关系阶段序号 >= 0 && xinJieDuan.xiaXian > this.上次关系阶段序号
      this.上次关系阶段序号 = xinJieDuan.xiaXian
      void 尝试头像演化({
        用户ID: this.用户ID,
        jiaoSeId: this.角色ID,
        laiYuan: '回复完成类',
        guanXiYueQian: yueQian,
      }).catch(() => undefined)
    }
    return { 变化: 好感度变化, 逐轮行为 }
  }

  private async 待批量好感度可能归零(): Promise<boolean> {
    if (this.待批量好感度轮次.length === 0) return false
    try {
      const hd = await huoQuWanZhengHaoGanDu(this.用户ID, this.角色ID)
      if (!hd) return false
      const 最大单轮跌幅 =
        查行为最大跌幅('严重冒犯') *
        HaoGanDuPeiZhi.ceLiangXiShuShangXian *
        Math.max(...Object.values(HaoGanDuPeiZhi.moShiBeiLv))
      return hd.zong_fen <= HaoGanDuPeiZhi.fanWei.zuiDiFen + 最大单轮跌幅 * this.待批量好感度轮次.length
    } catch {
      return false
    }
  }

  private async 后台结算检查(
    好感度变化?: HaoGanDuPingPanJieGuo | null,
    逐轮行为: 逐轮行为项[] = [],
  ): Promise<void> {
    const 候选逐轮行为 = [...逐轮行为, ...this.最近逐轮行为]
    const shenJingBingJieShu = await 结算暂存神经病(
      this.用户ID,
      this.角色ID,
      好感度变化?.行为,
      this.当前角色,
      候选逐轮行为,
    )
    if (shenJingBingJieShu) {
      this.清空待批量好感度()
      this.清除等待表白回复状态()
      return
    }
    if (await this.待批量好感度可能归零()) {
      await this.刷新待批量好感度()
    }
    const jieShuJieGuo = await chuLiAIHuiFuHouJieShuJianCha(this.用户ID, this.角色ID)
    if (jieShuJieGuo) {
      this.清空待批量好感度()
      this.清除等待表白回复状态()
      return
    }
  }

  private async 读取未答段首条ID(
    挑选?: (xiang: DuiHuaLiShiXiang) => boolean,
  ): Promise<string | null> {
    try {
      const 历史消息 = await huoQuZuiJinDuiHuaLiShi(this.用户ID, this.角色ID)
      const 最新一条 = 历史消息[历史消息.length - 1]
      if (最新一条 && 最新一条.fa_song_zhe_lei_xing === 'jiaose' && 最新一条.yi_che_hui !== true) return null
      const 未答段 = quBenLunLianFaJiaoDian(历史消息, null)
      const 首条 = 未答段?.xiaoXiLieBiao.find((xiang) => {
        if (this.是已作废用户消息(xiang.id)) return false
        return 挑选 ? 挑选(xiang) : true
      })
      const 首条ID = 首条?.id
      return typeof 首条ID === 'string' && 首条ID.trim() !== '' ? 首条ID : null
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '读取未答段失败，本轮不安排续答', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
      return null
    }
  }

  private 触发记忆压缩(): void {
    if (ceShiTiaoGuo) return
    const jiaoSeMing = this.当前角色?.ming_zi || ''
    setImmediate(() => {
      void shengChengBingLuoKuZhaiYao(this.用户ID, this.角色ID, jiaoSeMing).catch((cuoWu) => {
        debug日志.warn('AI调度器', '对话摘要压缩任务失败，等待下一轮再试', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu) },
        })
      })
    })
  }

  private async 处理AI主动表白(表白消息: string, 轮次: LunCiShangXiaWen): Promise<void> {
    const 保存结果 = await 保存角色XiaoXi({
      yong_hu_id: this.用户ID,
      jiao_se_id: this.角色ID,
      nei_rong: 表白消息,
    })
    if (轮次.处理ID !== this.当前处理ID) {
      debug日志.info('AI调度器', '表白落库后轮次已作废，撤回这条再退出', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 轮次.处理ID },
      })
      await this.收敛已作废落库消息(轮次.处理ID, 保存结果.id)
      return
    }

    this.记录本轮角色消息ID(保存结果?.id)
    this.清零连发计数()
    this.本轮已发送预警 = false

    this.设置等待表白回复状态()

    this.推送角色回复([保存结果], 轮次)
    this.登记送达(表白消息)
    this.连续沉默轮数 = 0
    jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 1, zhu_dong_biao_bai: true })

    if (this.当前角色?.shi_fou_zha_xing) {
      this.清空待批量好感度()
      this.清除等待表白回复状态()
      void chuLiAIJieShouBiaoBai(this.用户ID, this.角色ID, this.当前角色).catch((cuoWu) => {
        debug日志.error('AI调度器', '渣型表白后即时结算失败', {
          xiang_qing: { jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
        })
      })
    }
  }

  private static readonly 深度思考最大字符数 = 1500

  private 发送深度思考监控(ai结果: AIYinQingShuChu, 轮次: number): void {
    const 思考 = ai结果.si_kao
    if (!思考) return
    const 推送 = (来源: string, 内容?: string) => {
      const 清洗后 = (内容 || '').trim()
      if (!清洗后) return
      this.io.to(管理监控房间名(this.用户ID)).emit('管理员_深度思考', {
        来源,
        内容:
          清洗后.length > AI回复调度器.深度思考最大字符数
            ? `${清洗后.slice(0, AI回复调度器.深度思考最大字符数)}……`
            : 清洗后,
        时间: Date.now(),
        轮次,
      })
    }
    推送('Director', 思考.director)
    推送('Writer', 思考.writer)
  }

  private async 读取用户性别(): Promise<性别内部形态 | null> {
    const 本局性别 = this.当前角色?.wan_jia_xing_bie
    if (本局性别) return 本局性别
    const 已缓存 = this.用户信息缓存?.yong_hu_xing_bie
    if (已缓存 !== undefined) return 已缓存
    if (ceShiTiaoGuo) return null
    try {
      const 认证结果 = await 按ID查用户(this.用户ID).catch(() => null)
      const 账户性别 = 用户形态转内部(认证结果?.mo_ren_xing_bie ?? null)
      if (!账户性别) {
        debug日志.debug('AI调度器', '本局与账户都没有玩家性别，身份层本轮留空', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID },
        })
      }
      return 账户性别
    } catch {
      return null
    }
  }

  private async 读取本轮记忆摘要(): Promise<string> {
    const huanCun = duQuTongBuZhaiYao(this.用户ID, this.角色ID)
    if (huanCun.trim() !== '') return huanCun
    if (ceShiTiaoGuo) return ''
    try {
      const zhaiYao = await duQuDuiHuaZhaiYao(this.用户ID, this.角色ID)
      const zhuRuWenBen = gouJianZhaiYaoZhuRuWenBen(zhaiYao)
      if (zhaiYao) huanCunTongBuZhaiYao(this.用户ID, this.角色ID, zhuRuWenBen)
      return zhuRuWenBen
    } catch (cuoWu) {
      debug日志.warn('AI调度器', '读取对话摘要失败，本轮按无记忆处理', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, cuo_wu: String(cuoWu) },
      })
      return ''
    }
  }

  private async 运行AI(信号: AbortSignal, 轮次: LunCiShangXiaWen): Promise<AIYinQingShuChu> {

    const [角色, 好感度, 历史消息] = await Promise.all([
      huoQuAIJiaoSeXinXi(this.角色ID),
      huoQuWanZhengHaoGanDu(this.用户ID, this.角色ID),
      huoQuZuiJinDuiHuaLiShi(this.用户ID, this.角色ID),
    ])

    if (!角色) {
      throw new Error('角色不存在')
    }

    await this.标记本轮消息已读(轮次.驱动消息ID, 历史消息)

    const tuPianShouQuan = this.用户信息缓存?.tu_pian_shou_quan ?? false

    this.当前角色 = 角色
    this.本轮睡着中 = zuoXiKaiQi() && this.睡着()
    await this.同步用户语言()
    const 用户性别 = await this.读取用户性别()
    if (!ceShiTiaoGuo && 角色) {
      try {
        const { zhunBeiRiCheng } = await import('./Prompt构建器')
        void zhunBeiRiCheng(
          this.角色ID,
          {
            ming_zi: 角色.ming_zi,
            shen_fen: 角色.shen_fen,
            zhi_ye: String((角色.shi_jie_xin_xi?.zhi_ye as string) || ''),
            nian_ling: 角色.nian_ling,
            xi_hao: 角色.xi_hao,
            cheng_shi: String((角色.shi_jie_xin_xi?.cheng_shi as string) || ''),
          },
          this.用户时区 || 'Asia/Shanghai',
        ).catch((e) => {
          debug日志.warn('AI调度器', '日程预热失败，不影响本轮回复', { xiang_qing: { cuo_wu: String(e) } })
        })
      } catch (e) {
        debug日志.warn('AI调度器', '日程准备失败，不影响本轮回复', { xiang_qing: { cuo_wu: String(e) } })
      }
    }
    const xinQingNow = await xinQingShuaiJian(
      await duQuDangQianXinQing(this.角色ID),
    )
    if (xinQingNow.ming) {
      角色.dang_qian_xin_qing = xinQingNow.ming
      角色.xin_qing_qiang_du = xinQingNow.qiangDu
    }
    const chongTuXinXi = await huoQuChongTuXinXi(this.用户ID, this.角色ID).catch(() => null)
    const 最新消息文本 = await this.获取最新消息文本(历史消息, 轮次.驱动消息ID)
    this.记录撤回要素注入(历史消息, 轮次, 最新消息文本)
    const 是第一轮 = !历史消息.some((m) => m.fa_song_zhe_lei_xing === 'jiaose')
    const 最新消息内容 = String(最新消息文本 || '')
    const 本轮连发数 = this.自上一条角色消息以来的用户消息计数
    const 当前睡前 = (() => { const h = this.当地现在小时(); return h >= 22 || h < 6 })()
    const silenceLevel = this.算沉默等级(历史消息, 最新消息内容, 本轮连发数, false, 当前睡前)
    const yuQuZhaiYao = await this.读取本轮记忆摘要()
    const guanJianZhuRu = ''
    let lianWangZhuRu = ""
    try {
      const { huoQuLianWangSouSuoZhuRu } = await import("./联网搜索")
      lianWangZhuRu = await huoQuLianWangSouSuoZhuRu(最新消息文本, 是第一轮)
    } catch (e) {
      debug日志.warn("AI调度器", "联网搜索失败，不影响本轮回复", { xiang_qing: { cuo_wu: String(e) } })
    }

    this.io.to(管理监控房间名(this.用户ID)).emit('管理员_构建过程', {
      阶段: '策略规划',
      说明: 'Director 已完成意图判定，Writer 进入回复生成',
      时间: Date.now(),
      轮次: 轮次.处理ID,
    })

    const 输入: AIYinQingShuRu = {
      yong_hu_id: this.用户ID,
      jiao_se_id: this.角色ID,
      jiao_se: 角色,
      hao_gan_du: 好感度 || {
        xin_ren_du: 0,
        qin_mi_du: 0,
        qu_wei_du: 0,
        guan_huai_du: 0,
        zong_fen: 0,
        guan_xi_jie_duan: '冷淡',
      },
      dui_hua_li_shi: 历史消息,
      benLunJiaoDianId: 轮次.驱动消息ID ?? null,
      yong_hu_xin_xiao_xi: 最新消息文本,
      yong_hu_xing_bie: 用户性别 ?? undefined,
      shi_fou_di_yi_lun: 是第一轮,
      shi_jian_chang_jing: this.构造时间场景提示(),
      tu_pian_shou_quan: tuPianShouQuan,
      ji_yi_zhai_yao: yuQuZhaiYao || undefined,
      guan_jian_shi_jian: guanJianZhuRu || undefined,
      lianWangSouSuo: lianWangZhuRu || undefined,
      dang_qian_xin_qing: xinQingNow.ming || undefined,
      xin_qing_qiang_du: xinQingNow.ming ? xinQingNow.qiangDu : undefined,
      yong_hu_yu_yan: this.用户语言,
      qiang_zhi_yu_yan: this.强制语言 || undefined,
      huiYingDengJi: silenceLevel,
      weiDuiXianChengNuo: await this.取待处理承诺(this.用户ID, this.角色ID),
      zuiJinDuanMing: [...new Set([...this.最近表情包短名, ...取最近表情短名(历史消息, 'yonghu', 2)])],
      chongTuZhuangTai: chongTuXinXi?.zhuangTai,
      chongTuShiYou: chongTuXinXi?.shiYou ? chongTuXinXi.shiYou : undefined,
    }

    return yunXingAIYinQing(输入, 信号)
  }

  private 记录撤回要素注入(
    历史消息: DuiHuaLiShiXiang[],
    轮次: LunCiShangXiaWen,
    最新消息文本: string,
  ): void {
    const cheHuiLie = quBenLunCheHuiXiang(历史消息, 轮次.驱动消息ID)
    if (cheHuiLie.length === 0) return
    debug日志.debug('AI调度器', '撤回要素已注入上下文，回复与否交给 AI 自行判断', {
      xiang_qing: {
        yong_hu_id: this.用户ID,
        jiao_se_id: this.角色ID,
        lun_ci: 轮次.处理ID,
        che_hui_tiao_shu: cheHuiLie.length,
        zhu_ru_yao_su: cheHuiLie.map((xiang) => ({
          xiao_xi_id: xiang.id ?? null,
          载体: miaoShuCheHuiYaoSu(xiang).载体,
          秒数: miaoShuCheHuiYaoSu(xiang).秒数,
          无法辨认: miaoShuCheHuiYaoSu(xiang).无法辨认,
          原文长度: miaoShuCheHuiYaoSu(xiang).原文.length,
        })),
        最新消息文本: 最新消息文本.slice(0, 200),
      },
    })
  }

  private async 获取最新消息文本(
    历史消息: DuiHuaLiShiXiang[],
    驱动消息ID?: string | null,
  ): Promise<string> {
    const 焦点 = quBenLunLianFaJiaoDian(历史消息, 驱动消息ID)
    if (!焦点) return ''
    const 引用回口 = gouJianYinYongChaXun(历史消息)
    const wenBenLieBiao: string[] = []
    for (const 焦点消息 of 焦点.xiaoXiLieBiao) {
      let 增补: { 视频画面描述?: string | null; 视频转写文本?: string | null; 音频事件描述?: string } | undefined
      if (焦点消息.meiTiLeiBie === 'wenjian' && !焦点消息.yi_che_hui) {
        const ming = 焦点消息.yuanShiWenJianMing || ''
        const xiaoMIME = (焦点消息.meiTiMIME || '').toLowerCase()
        if (xiaoMIME.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(ming)) {
          const jieXi = await huoQuHuoJieXiShiPinMiaoShu(焦点消息.meiTiSha256)
          增补 = { 视频画面描述: jieXi.huaMianMiaoShu, 视频转写文本: jieXi.zhuanXieWenBen }
        }
      }
      if (焦点消息.meiTiLeiBie === 'yuyin' && !焦点消息.yi_che_hui) {
        const sha256 = (焦点消息.meiTiSha256 || '').toLowerCase()
        const mime = (焦点消息.meiTiMIME || '').toLowerCase()
        if (/^[0-9a-f]{64}$/.test(sha256) && mime.startsWith('audio/')) {
          const miaoShu = await huoQuYinPinShiJianMiaoShu({ sha256, mime })
          if (miaoShu) 增补 = { 音频事件描述: miaoShu }
        }
      }
      const wenBen = zhanShiXiaoXiZhengWen(焦点消息, 增补, 引用回口)
      if (wenBen.trim()) wenBenLieBiao.push(wenBen)
    }
    return wenBenLieBiao.join('\n')
  }

  private async 发送消息列表(
    消息列表: string[],
    信号: AbortSignal,
    轮次: LunCiShangXiaWen,
    ai结果: Pick<AIYinQingShuChu, 'ce_lue' | 'fa_tu_jue_ce'>,
  ): Promise<void> {
    const 处理ID = 轮次.处理ID
    this.本轮已发送预警 = false
    const benLunLiShi = await huoQuZuiJinDuiHuaLiShi(this.用户ID, this.角色ID)
    if (this.本回合已作废(信号, 处理ID)) return
    const 最新消息文本 = await this.获取最新消息文本(benLunLiShi, 轮次.驱动消息ID)
    if (this.本回合已作废(信号, 处理ID)) return
    const 对方最近短名 = new Set(取最近表情短名(benLunLiShi, 'yonghu', 2))
    const yiFaSongLieBiao: string[] = []
    const yiFaWenZiDuanLieBiao: string[] = []
    this.连发剩余条数 = 0

    const 发图记录 = await 读取发图记录(this.用户ID, this.角色ID)
    if (this.本回合已作废(信号, 处理ID)) return
    let yiFaBiaoQingBaoShu = this.取本轮已发表情包数(处理ID)
    let yiFaXiaoBiaoQingShu = 0
    const jinRuShiBiaoQingBaoShu = yiFaBiaoQingBaoShu
    let chuLiDuanShu = 0
    let benLunYiFaChuNeiRong = false
    let benLunYouBeiXianLiu = false
    let shangYiDuanShiBiaoQingBao = false
    let yiZuoGuoYuYinPanDing = false

    for (const yuanShiXiaoXi of 消息列表) {
      for (const duan of qieFenBiaoQingBao(yuanShiXiaoXi)) {
        if (信号.aborted || 处理ID !== this.当前处理ID) return
        if (chuLiDuanShu > 0) {
          if (shangYiDuanShiBiaoQingBao) {
            await this.等待表情包后短间隔(信号)
          } else {
            await this.等待间隔(信号)
          }
          if (信号.aborted || 处理ID !== this.当前处理ID) return
        }
        chuLiDuanShu += 1

        if (duan.leiXing === 'biaoqingbao') {
          const faTuJueCe = ai结果.fa_tu_jue_ce
          if (!BiaoQingBaoYunXing.daKai) {
            debug日志.debug('AI调度器', '表情包总开关关着，这一段按文字处理，不发出标记', {
              xiang_qing: {
                jiao_se_id: this.角色ID,
                lun_ci: 处理ID,
                duan_ming: duan.neiRong,
                yuan_yin: BiaoQingFaSongYuanYin.daKaiGuanBi,
              },
            })
            shangYiDuanShiBiaoQingBao = false
            continue
          }
          if (faTuJueCe && faTuJueCe.fa === false) {
            debug日志.info('AI调度器', '本轮系统判定不发图，这一段表情包拦下，后面的文字照发', {
              xiang_qing: {
                jiao_se_id: this.角色ID,
                yong_hu_id: this.用户ID,
                lun_ci: 处理ID,
                duan_ming: duan.neiRong,
                yuan_yin: faTuJueCe.yuanYin,
              },
            })
            benLunYouBeiXianLiu = true
            shangYiDuanShiBiaoQingBao = false
            continue
          }
          const benLunJieXi = await 解析短名(duan.neiRong).catch(() => null)
          if (this.本回合已作废(信号, 处理ID)) return
          const guiFanMing =
            benLunJieXi && benLunJieXi.laiYuan === '图库'
              ? benLunJieXi.duanMing
              : benLunJieXi && benLunJieXi.laiYuan === '微信表情'
                ? benLunJieXi.mingCheng
                : duan.neiRong
          if (benLunJieXi && benLunJieXi.laiYuan === '微信表情' && this.已送达过(`[${guiFanMing}]`)) {
            debug日志.info('AI调度器', '这个小表情与最近送达的一条重复，这一段不发', {
              xiang_qing: {
                jiao_se_id: this.角色ID,
                yong_hu_id: this.用户ID,
                lun_ci: 处理ID,
                duan_ming: guiFanMing,
              },
            })
            benLunYouBeiXianLiu = true
            shangYiDuanShiBiaoQingBao = false
            continue
          }
          if (对方最近短名.has(guiFanMing) || 对方最近短名.has(duan.neiRong)) {
            debug日志.info('AI调度器', '这段表情包正是对方刚发过的那张，回敬不抄同一张，已丢弃', {
              xiang_qing: {
                jiao_se_id: this.角色ID,
                yong_hu_id: this.用户ID,
                lun_ci: 处理ID,
                duan_ming: guiFanMing,
              },
            })
            benLunYouBeiXianLiu = true
            shangYiDuanShiBiaoQingBao = false
            continue
          }
          if (是重发同一张(发图记录, guiFanMing) || 是重发同一张(发图记录, duan.neiRong)) {
            debug日志.info('AI调度器', '表情包与最近发过的同名，这一段不发，后面的文字照发', {
              xiang_qing: {
                jiao_se_id: this.角色ID,
                yong_hu_id: this.用户ID,
                lun_ci: 处理ID,
                duan_ming: duan.neiRong,
                qu_chong_xiao_shi: BiaoQingPinKong.tongTuQuChongXiaoShi,
              },
            })
            shangYiDuanShiBiaoQingBao = false
            continue
          }
          if (this.本回合已作废(信号, 处理ID)) return
          const faSongJieGuo = await 发送表情包消息(this.用户ID, this.角色ID, guiFanMing).catch(
            (cuoWu: unknown) => {
              debug日志.warn('AI调度器', '表情包消息发送抛错，这一段丢弃', {
                xiang_qing: {
                  jiao_se_id: this.角色ID,
                  lun_ci: 处理ID,
                  duan_ming: duan.neiRong,
                  cuo_wu: String(cuoWu).slice(0, 200),
                },
              })
              return null
            },
          )
          if (this.本回合已作废(信号, 处理ID)) {
            debug日志.info('AI调度器', '表情包落库后轮次已作废，撤回这条再退出', {
              xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID },
            })
            if (faSongJieGuo) await this.收敛已作废落库消息(处理ID, faSongJieGuo.xiaoXi.id)
            return
          }
          if (!faSongJieGuo) {
            debug日志.warn('AI调度器', '表情包短名没发出去，只丢这一段，后面的文字照发', {
              xiang_qing: {
                jiao_se_id: this.角色ID,
                yong_hu_id: this.用户ID,
                lun_ci: 处理ID,
                duan_ming: duan.neiRong,
                ti_huan_bei_yong: 未命中兜底表情(duan.neiRong),
              },
            })
            shangYiDuanShiBiaoQingBao = false
            continue
          }
          const biaoQingXiaoXi = faSongJieGuo.xiaoXi
          this.记录本轮角色消息ID(biaoQingXiaoXi?.id)
          debug日志.info('AI调度器', '表情包已发出', {
            xiang_qing: {
              jiao_se_id: this.角色ID,
              yong_hu_id: this.用户ID,
              lun_ci: 处理ID,
              duan_ming: faSongJieGuo.jieXi.duanMing || faSongJieGuo.jieXi.mingCheng,
              qing_qiu_duan_ming: duan.neiRong,
              fa_song_lei_xing: faSongJieGuo.leiXing,
              jie_xi_fang_shi: faSongJieGuo.jieXi.jieXiFangShi,
            },
          })
          if (faSongJieGuo.leiXing === '微信表情') {
            yiFaXiaoBiaoQingShu += 1
            this.登记送达(`[${faSongJieGuo.jieXi.mingCheng}]`)
          }
          if (faSongJieGuo.leiXing === '图库') {
            yiFaBiaoQingBaoShu += 1
            const guiFanDuanMing = faSongJieGuo.jieXi.duanMing
            await 登记发图(发图记录, this.用户ID, this.角色ID, guiFanDuanMing)
            if (this.本回合已作废(信号, 处理ID)) {
              await this.收敛已作废落库消息(处理ID, biaoQingXiaoXi.id)
              return
            }
            this.记本轮已发表情包(处理ID, yiFaBiaoQingBaoShu)
            this.最近表情包短名.push(guiFanDuanMing)
            if (this.最近表情包短名.length > 6) this.最近表情包短名.shift()
          }
          benLunYiFaChuNeiRong = true
          shangYiDuanShiBiaoQingBao = true
          this.清零连发计数()
          try {
            this.推送角色回复([biaoQingXiaoXi], 轮次)
          } catch (cuoWu) {
            debug日志.error('AI调度器', '表情包回复推送异常', {
              xiang_qing: { jiao_se_id: this.角色ID, xiao_xi_id: biaoQingXiaoXi.id, cuo_wu: String(cuoWu) },
            })
          }
          jiLuSocketShiJian('角色回复', this.用户ID, {
            jiao_se_id: this.角色ID,
            xiao_xi_shu: 1,
            xiao_xi_id: biaoQingXiaoXi.id,
            duan_ming: duan.neiRong,
          })
          continue
        }

        shangYiDuanShiBiaoQingBao = false
        const qingXiHouWenBen = 转义表情标记(qingXiBiaoQingBaoCanPian(duan.neiRong))
        if (qingXiHouWenBen === '') continue

        if (this.已送达过(qingXiHouWenBen)) {
          debug日志.warn('AI调度器', '本轮回复与刚送达的一条同文本，已丢弃', {
            xiang_qing: { jiao_se_id: this.角色ID, lun_ci: 处理ID, duan_shu: chuLiDuanShu },
          })
          continue
        }

        if (yiFaWenZiDuanLieBiao.length === 0 && !yiZuoGuoYuYinPanDing) {
          yiZuoGuoYuYinPanDing = true
          const yuYinXiaoXi = await this.尝试改走语音(qingXiHouWenBen, 信号, 处理ID, 轮次, ai结果)
          if (信号.aborted || 处理ID !== this.当前处理ID) return
          if (yuYinXiaoXi) {
            this.记录本轮角色消息ID(yuYinXiaoXi?.id)
            this.清零连发计数()
            benLunYiFaChuNeiRong = true
            yiFaSongLieBiao.push(qingXiHouWenBen)
            yiFaWenZiDuanLieBiao.push(qingXiHouWenBen)
            this.登记送达(qingXiHouWenBen)
            try {
              this.推送角色回复([yuYinXiaoXi], 轮次)
            } catch (cuoWu) {
              debug日志.error('AI调度器', '语音回复推送异常', {
                xiang_qing: { jiao_se_id: this.角色ID, xiao_xi_id: yuYinXiaoXi.id, cuo_wu: String(cuoWu) },
              })
            }
            jiLuSocketShiJian('角色回复', this.用户ID, {
              jiao_se_id: this.角色ID,
              xiao_xi_shu: 1,
              xiao_xi_id: yuYinXiaoXi.id,
              lei_xing: 'tts_yu_yin',
            })
            this.io.to(管理监控房间名(this.用户ID)).emit('管理员_构建过程', {
              阶段: '输出回复',
              说明: `第 ${yiFaWenZiDuanLieBiao.length} 段文字改以语音发出`,
              内容: qingXiHouWenBen,
              时间: Date.now(),
              轮次: 处理ID,
            })
            continue
          }
        }

        if (this.本回合已作废(信号, 处理ID)) return
        const 保存结果 = await 保存角色XiaoXi({
          yong_hu_id: this.用户ID,
          jiao_se_id: this.角色ID,
          nei_rong: qingXiHouWenBen,
        })
        if (this.本回合已作废(信号, 处理ID)) {
          debug日志.info('AI调度器', '文字落库后轮次已作废，撤回这条再退出', {
            xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID },
          })
          await this.收敛已作废落库消息(处理ID, 保存结果.id)
          return
        }

        this.记录本轮角色消息ID(保存结果?.id)
        this.清零连发计数()
        benLunYiFaChuNeiRong = true

        yiFaSongLieBiao.push(qingXiHouWenBen)
        yiFaWenZiDuanLieBiao.push(qingXiHouWenBen)
        this.登记送达(qingXiHouWenBen)
        try {
          this.推送角色回复([保存结果], 轮次)
        } catch (cuoWu) {
          debug日志.error('AI调度器', '角色回复推送异常', {
            xiang_qing: { jiao_se_id: this.角色ID, xiao_xi_id: 保存结果?.id, cuo_wu: String(cuoWu) },
          })
        }
        jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 1, xiao_xi_id: 保存结果?.id })
        this.io.to(管理监控房间名(this.用户ID)).emit('管理员_构建过程', {
          阶段: '输出回复',
          说明: `第 ${yiFaWenZiDuanLieBiao.length} 段文字已生成并写入对话`,
          内容: qingXiHouWenBen,
          时间: Date.now(),
          轮次: 处理ID,
        })
      }
    }

    if (信号.aborted || 处理ID !== this.当前处理ID) return

    const benLunYiFaChuTiaoShu =
      yiFaSongLieBiao.length + (yiFaBiaoQingBaoShu - jinRuShiBiaoQingBaoShu) + yiFaXiaoBiaoQingShu
    if (benLunYiFaChuTiaoShu === 0) {
      this.连续沉默轮数 += 1
      this.执行沉默表现(轮次)
      debug日志.info('AI调度器', '整轮一条都没发出去，交给沉默判定，不用原文补发', {
        xiang_qing: {
          jiao_se_id: this.角色ID,
          yong_hu_id: this.用户ID,
          lun_ci: 处理ID,
          yuan_yin: 消息列表.length > 0 ? BiaoQingFaSongYuanYin.zhengLunKong : BiaoQingFaSongYuanYin.douDiBuFa,
          lian_xu_chen_mo_lun_shu: this.连续沉默轮数,
          duan_shu: chuLiDuanShu,
          fa_tu_jue_ce_yuan_yin: ai结果.fa_tu_jue_ce?.yuanYin ?? null,
          bei_xian_liu: benLunYouBeiXianLiu,
        },
      })
      jiLuSocketShiJian('角色回复', this.用户ID, { jiao_se_id: this.角色ID, xiao_xi_shu: 0, lei_xing: 'chen_mo' })
    }
    if (最新消息文本 && benLunYiFaChuNeiRong) {
      this.排入后台好感度结算(最新消息文本, yiFaSongLieBiao, 处理ID, 信号)
    }

    if (处理ID === this.当前处理ID) this.发布AI状态('kong_xian')

    void 尝试头像演化({
      用户ID: this.用户ID,
      jiaoSeId: this.角色ID,
      laiYuan: 'zhaiYaoShengCheng',
    }).catch(() => undefined)
  }

  private async 尝试改走语音(
    首条回复: string,
    信号: AbortSignal,
    处理ID: number,
    轮次: LunCiShangXiaWen,
    ai结果: { ce_lue?: DirectorCeLue },
  ): Promise<消息信息 | null> {
    if (!shiTTSQiYong()) {
      debug日志.info('AI调度器', 'AI语音总开关关闭，本段按文字发出', {
        xiang_qing: { jiao_se_id: this.角色ID, lun_ci: 处理ID },
      })
      return null
    }
    if (!this.当前角色) return null
    const tts文本 = 转换TTS文本(首条回复).slice(0, TtsPeiZhi.tuiSongZuiDaZiFu)
    if (!tts文本) return null
    let 概率结果: TTS概率计算结果
    try {
      概率结果 = 计算TTS概率({
        角色: this.当前角色,
        好感度: await huoQuWanZhengHaoGanDu(this.用户ID, this.角色ID),
        策略: ai结果.ce_lue,
      })
    } catch (cuoWu) {
      debug日志.warn('AI调度器', 'TTS 概率计算失败，这一段按文字发出', {
        xiang_qing: { jiao_se_id: this.角色ID, cuo_wu: String(cuoWu).slice(0, 200) },
      })
      return null
    }
    if (!概率结果.是否触发) return null
    const yinSeId = 分配角色专属音色(this.当前角色)
    const 合成结果 = await 尝试合成语音({
      text: tts文本,
      yinSeId,
      roleId: this.角色ID,
      用户ID: this.用户ID,
    })
    if (!合成结果) return null
    if (信号.aborted || 处理ID !== this.当前处理ID) {
      debug日志.info('AI调度器', '轮次已作废，TTS 语音不再落库推送', {
        xiang_qing: { jiao_se_id: this.角色ID, lun_ci: 处理ID },
      })
      return null
    }
    debug日志.info('AI调度器', 'TTS 语音合成完成', {
      xiang_qing: {
        roleId: this.角色ID,
        mediaId: 合成结果.mediaId,
        durationMs: 合成结果.durationMs,
      },
    })
    try {
      const { 保存角色媒体消息 } = await import('./消息')
      const yuYinXiaoXi = await 保存角色媒体消息({
        yong_hu_id: this.用户ID,
        jiao_se_id: this.角色ID,
        nei_rong: 首条回复.slice(0, XiaoXiPeiZhi.shouTiaoYuLanZuiDaChang),
        lei_xing: 'yuYin',
        mei_ti_id: 合成结果.mediaId,
      })
      if (this.本回合已作废(信号, 处理ID)) {
        debug日志.info('AI调度器', '语音落库后轮次已作废，撤回这条再退出', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, lun_ci: 处理ID, xiao_xi_id: yuYinXiaoXi.id },
        })
        await this.收敛已作废落库消息(处理ID, yuYinXiaoXi.id)
        return null
      }
      return yuYinXiaoXi
    } catch (推送错误) {
      debug日志.warn('AI调度器', 'TTS 语音落库失败，这一段降级为纯文本', {
        xiang_qing: { cuo_wu: String(推送错误).slice(0, 200) },
      })
      return null
    }
  }

  private async 同步用户语言(): Promise<void> {
    try {
      const jieGuo = await 数据库.query(`SELECT "时区" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [
        this.用户ID,
      ])
      const shiQu = jieGuo.rows[0]?.时区
      this.用户时区 = YuYanGongNeng.huoQuShiQu(shiQu)
      this.用户语言 = YuYanGongNeng.shiQuDaoYuYan(shiQu)
    } catch (错误) {
      debug日志.warn('AI调度器', '读取用户时区失败，按中文兜底', {
        xiang_qing: { yong_hu_id: this.用户ID, cuo_wu: String(错误) },
      })
      this.用户语言 = 'zh'
    }
  }



  private async 取待处理承诺(用户ID: string, jiaoSeId: string): Promise<string[]> {
    if (ceShiTiaoGuo) return []
    const m = await import('./承诺兑现')
    const fn = m as unknown as Record<string, (a: string, b: string) => Promise<string[]>>
    const 未兑现 = await fn['获取未兑现承诺'](用户ID, jiaoSeId)
    const 到期 = await fn['获取到期未兑现承诺'](用户ID, jiaoSeId)
    const 合并 = [...到期, ...未兑现.filter((x) => !到期.includes(x))]
    return 合并.slice(0, 5)
  }


private 算沉默等级(历史: DuiHuaLiShiXiang[], 最新消息: string, 连发条数: number, 必答: boolean, 睡前: boolean): number {
    const 消息文本 = String(最新消息 || '')
    const 判定 = 沉默判定模块 as unknown as Record<string, (can: Record<string, unknown>) => number>
    const 升级 = 沉默判定模块 as unknown as Record<string, (...args: unknown[]) => number>
    const 参数: Record<string, unknown> = {}
    参数['用户消息'] = 消息文本
    let 上条角色下标 = -1
    for (let i = 历史.length - 1; i >= 0; i -= 1) {
      const 项 = 历史[i]
      if (项 && 项.fa_song_zhe_lei_xing === 'jiaose') { 上条角色下标 = i; break }
    }
    let 上条用户消息 = ''
    let 上条用户等级: number | null = null
    if (上条角色下标 > 0) {
      const 上条 = 历史[上条角色下标 - 1]
      if (上条 && 上条.fa_song_zhe_lei_xing === 'yonghu') {
        上条用户消息 = String(上条.nei_rong || '')
        上条用户等级 = 2
      }
    }
    参数['上条角色消息存在'] = 上条角色下标 >= 0
    参数['上条用户消息'] = 上条用户消息
    参数['上条用户等级'] = 上条用户等级
    参数['本轮连发条数'] = 连发条数
    参数['必答事实中继'] = 必答
    const 基础等级 = 判定['算回应必要性等级'](参数)
    const 有追问 = 消息文本.includes('?') || 消息文本.includes('？') || 沉默判定模块['是问句'](消息文本)
    return 升级['升级等级'](基础等级, false, 有追问, 睡前, this.连续沉默轮数)
  }


  private 执行沉默表现(轮次: LunCiShangXiaWen): void {
    const lunCiId = 轮次.处理ID
    const yanChiHaoMiao = 沉默判定模块['转换时光毫秒'](沉默判定模块['算时光秒'](2, false, false))
    this.发布AI状态('zheng_zai_shu_ru')
    this.沉默计时器 = setTimeout(() => {
      if (lunCiId !== this.当前处理ID) return
      this.发布AI状态('kong_xian')
      this.沉默计时器 = null
    }, yanChiHaoMiao)
    jiLuSocketShiJian('角色回复', this.用户ID, {
      jiao_se_id: this.角色ID,
      xiao_xi_shu: 0,
      lei_xing: 'chen_mo_biao_xian',
    })
  }



  private async 同步当前心情(
    ceLue: DirectorCeLue | undefined,
    处理ID: number,
    信号: AbortSignal,
  ): Promise<void> {
    if (!ceLue || 信号.aborted) return

    const huanYuYan = ceLue.yao_qiu_huan_yu_yan
    if (typeof huanYuYan === 'string' && huanYuYan !== '') {
      this.强制语言 = huanYuYan
    } else if (huanYuYan === null) {
      this.强制语言 = null
    }
    const ming = ceLue.xin_qing
    if (ming === undefined) return
    if (ming === null) {
      await xieRuDangQianXinQing(this.角色ID, null, 0, '').catch((错误) => {
        debug日志.error('AI调度器', '心情清空失败', { xiang_qing: { jiao_se_id: this.角色ID, cuo_wu: String(错误) } })
      })
      return
    }
    const qiangDu = typeof ceLue.xin_qing_qiang_du === 'number' ? ceLue.xin_qing_qiang_du : 40
    const laiYuan = (ceLue.xin_qing_li_you || '').trim()
    await xieRuDangQianXinQing(this.角色ID, ming, qiangDu, laiYuan).catch((错误) => {
      debug日志.error('AI调度器', '心情写入失败', { xiang_qing: { jiao_se_id: this.角色ID, cuo_wu: String(错误) } })
    })
    this.io.to(管理监控房间名(this.用户ID)).emit('管理员_隐藏信息', {
      类型: '当前心情',
      内容: `${ming}（强度 ${qiangDu}）${laiYuan ? '：' + laiYuan : ''}`,
      时间: Date.now(),
      轮次: 处理ID,
    })
  }

  private async 落实普通生气形态(shiYou: string, 处理ID: number): Promise<void> {
    const yiZaiChongTu = await huoQuChongTuZhuangTai(this.用户ID, this.角色ID).catch(() => null)
    if (yiZaiChongTu === null) return
    if (yiZaiChongTu !== 'wu') {
      debug日志.debug('AI调度器', '已在冲突弧内，普通生气不覆盖当前心情与档位', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, zhuang_tai: yiZaiChongTu },
      })
      return
    }
    const qiangDu = ChongTuWanFaPeiZhi.shengQiXingTaiZuiDiQiangDu
    const laiYuan = (shiYou || '').trim() || '对方说话让你不舒服'
    await xieRuDangQianXinQing(this.角色ID, ChongTuWanFaPeiZhi.shengJiXinQingMing, qiangDu, laiYuan).catch((错误) => {
      debug日志.error('AI调度器', '普通生气心情写入失败', { xiang_qing: { jiao_se_id: this.角色ID, cuo_wu: String(错误) } })
    })
    this.io.to(管理监控房间名(this.用户ID)).emit('管理员_隐藏信息', {
      类型: '当前心情',
      内容: `${ChongTuWanFaPeiZhi.shengJiXinQingMing}（强度 ${qiangDu}）：${laiYuan}`,
      时间: Date.now(),
      轮次: 处理ID,
    })
    debug日志.info('AI调度器', '普通生气形态已落实：心情压到形态阈值，本轮必回但语气冲', {
      xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, qiang_du: qiangDu },
    })
  }

  private async 同步冲突弧(
    ceLue: DirectorCeLue | undefined,
    处理ID: number,
    信号: AbortSignal,
  ): Promise<void> {
    if (!ceLue || 信号.aborted) return
    if (处理ID !== this.当前处理ID) return
    const shiJian = ceLue.chongTuShiJian
    if (!shiJian) return
    if (shiJian.dongZuo === 'shengQi') {
      await this.落实普通生气形态(shiJian.shiYou, 处理ID)
      return
    }
    if (shiJian.dongZuo !== 'yanZhong') return
    const jieGuo = await shengJiChongTu(this.用户ID, this.角色ID, shiJian.shiYou)
    if (!jieGuo.chengGong || !jieGuo.zhuangTai) return
    if (jieGuo.shengJi) {
      await xieRuDangQianXinQing(this.角色ID, ChongTuWanFaPeiZhi.shengJiXinQingMing, ChongTuWanFaPeiZhi.shengJiXinQingQiangDu, (shiJian.shiYou || '').trim() || '严重冒犯').catch((错误) => {
        debug日志.error('AI调度器', '冲突升级心情写入失败', { xiang_qing: { jiao_se_id: this.角色ID, cuo_wu: String(错误) } })
      })
    }
    this.io.to(管理监控房间名(this.用户ID)).emit('管理员_隐藏信息', {
      类型: '冲突升级',
      内容: `${ChongTuZhuangTaiZhongWen[jieGuo.zhuangTai] ?? jieGuo.zhuangTai}${(shiJian.shiYou || '').trim() ? '：' + shiJian.shiYou : ''}`,
      时间: Date.now(),
      轮次: 处理ID,
    })
    debug日志.info('AI调度器', '冲突弧状态同步完成', {
      xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, zhuang_tai: jieGuo.zhuangTai, sheng_ji: jieGuo.shengJi },
    })
  }

  private async 落实好感度评判(评判结果: PingPanJieGuoYuXiShu, 互动次数增量 = 1): Promise<HaoGanDuPingPanJieGuo | null> {
    if (评判结果.jieGuo.li_you === 'unknown') return null
    const jieGuo = await this.应用冲突修复判定(评判结果)
    try {
      const gengXinJieGuo =
        互动次数增量 === 1
          ? await gengXinHaoGanDu(this.用户ID, this.角色ID, jieGuo, 评判结果.xiShu, 评判结果.muBiaoQuXian, 评判结果.lianXuWeiDaBiao)
          : await gengXinHaoGanDu(this.用户ID, this.角色ID, jieGuo, 评判结果.xiShu, 评判结果.muBiaoQuXian, 评判结果.lianXuWeiDaBiao, 互动次数增量)
      if (gengXinJieGuo.cheng_gong && gengXinJieGuo.zeng_liang_shi_jian) {
        发出角色事件即发({
          io: this.io,
          房间: this.用户ID,
          事件名: '好感度增量',
          角色ID: this.角色ID,
          已知公开编号: this.对外角色ID,
          构造载荷: (gongKaiBianHao) => ({
            ...gengXinJieGuo.zeng_liang_shi_jian,
            jiao_se_id: gongKaiBianHao,
          }),
        })
      }
    } catch (缓存错误) {
      debug日志.error('AI调度器', '好感度缓存链路失败', { xiang_qing: { cuo_wu: String(缓存错误) } })
    }
    return jieGuo
  }

  private async 更新好感度(
    用户消息: string,
    角色回复LieBiao: string[],
    仍有效?: () => boolean,
    jinZhiXiuFuPanDing = false,
  ): Promise<HaoGanDuPingPanJieGuo | null> {
    try {
      const shangXiaWen: 参数上下文 = {
        jiaoSe: gouJianJiaoSeShangXiaWen(this.当前角色),
      }
      const 评判结果 = await pingPanHaoGanDuPiLiangNei(
        用户消息,
        角色回复LieBiao,
        '对方',
        shangXiaWen,
        undefined,
        this.用户ID,
        this.角色ID,
        jinZhiXiuFuPanDing,
      )
      if (仍有效 && !仍有效()) return null
      return await this.落实好感度评判(评判结果, 1)
    } catch (错误) {
      debug日志.error('AI调度器', '更新好感度失败', { xiang_qing: { cuo_wu: String(错误) } })
      return null
    }
  }

  private async 批量更新好感度(
    轮次列表: 好感度批量轮次[],
    仍有效?: () => boolean,
    jinZhiXiuFuPanDing = true,
  ): Promise<批次结算结果> {
    try {
      const shangXiaWen: 参数上下文 = {
        jiaoSe: gouJianJiaoSeShangXiaWen(this.当前角色),
      }
      const 评判结果 = await pingPanHaoGanDuLunCiPiLiang(
        轮次列表,
        '对方',
        shangXiaWen,
        undefined,
        this.用户ID,
        this.角色ID,
        jinZhiXiuFuPanDing,
      )
      if (仍有效 && !仍有效()) return { 变化: null, 逐轮行为: [] }
      const 变化 = await this.落实好感度评判(评判结果, 轮次列表.length)
      if (!变化) return { 变化: null, 逐轮行为: [] }
      const 逐轮行为 = 轮次列表.map((轮, xuHao) => ({
        消息ID列表: 轮.消息ID列表,
        行为: 评判结果.逐轮行为
          ? 评判结果.逐轮行为[xuHao]?.行为
          : xuHao === 轮次列表.length - 1
            ? 评判结果.jieGuo.行为
            : undefined,
      }))
      return { 变化, 逐轮行为 }
    } catch (错误) {
      debug日志.error('AI调度器', '批量更新好感度失败', { xiang_qing: { cuo_wu: String(错误) } })
      return { 变化: null, 逐轮行为: [] }
    }
  }

  private async 应用冲突修复判定(评判结果: PingPanJieGuoYuXiShu): Promise<HaoGanDuPingPanJieGuo> {
    const jieGuo = 评判结果.jieGuo
    if (评判结果.xiuFuPanDing === 'chengLi') {
      const huaJieChengGong = await this.落实冲突化解('修复判定成立')
      if (huaJieChengGong) {
        const jiaCheng = renSheHuaJieJiaCheng(this.当前角色?.re_shen_lei_xing)
        debug日志.info('AI调度器', '冲突修复成立，好感度按人设小幅加成', {
          xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, jia_cheng: jiaCheng },
        })
        return {
          xin_ren_du_bian_hua: jieGuo.xin_ren_du_bian_hua + jiaCheng,
          qin_mi_du_bian_hua: jieGuo.qin_mi_du_bian_hua + jiaCheng,
          qu_wei_du_bian_hua: jieGuo.qu_wei_du_bian_hua + jiaCheng,
          guan_huai_du_bian_hua: jieGuo.guan_huai_du_bian_hua + jiaCheng,
          li_you: jieGuo.li_you,
        }
      }
      return jieGuo
    }
    if (评判结果.xiuFuPanDing === 'fuYan') {
      const xinJiShu = await diZengFuYanJiShu(this.用户ID, this.角色ID).catch(() => 0)
      debug日志.info('AI调度器', '修复动作敷衍，冲突维持且敷衍计数递增', {
        xiang_qing: { yong_hu_id: this.用户ID, jiao_se_id: this.角色ID, sheng_ji_ji_shu: xinJiShu },
      })
    }
    return jieGuo
  }

  private async 等待表情包后短间隔(信号: AbortSignal): Promise<void> {
    const { jiZhun, douDong } = BiaoQingBaoYunXing.biaoQingBaoHouDuanJianGe
    const jianGe = Math.floor(jiZhun + Math.random() * douDong)
    const 开始时间 = Date.now()
    while (Date.now() - 开始时间 < jianGe) {
      if (信号.aborted) return
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }

  private async 等待间隔(信号: AbortSignal): Promise<void> {
    let jianGe: number
    if (this.连发剩余条数 > 0) {
      jianGe = shengChengBurstJianGeHaoMiao(this.IE类型, true)
      this.连发剩余条数 -= 1
    } else {
      jianGe = shengChengBurstJianGeHaoMiao(this.IE类型, false)
      this.连发剩余条数 = 1 + Math.floor(Math.random() * burstLianFaZuiChangBiJieShu)
    }
    const 开始时间 = Date.now()
    while (Date.now() - 开始时间 < jianGe) {
      if (信号.aborted) return
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }
}
