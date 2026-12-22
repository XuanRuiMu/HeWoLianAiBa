import { Readable } from 'stream'
import path from 'path'
import { debug日志 } from '../utils/debug日志'
import { huoQuFanYi } from '../config/translations'
import { 数据库 } from '../数据库'
import {
  WenJianShengChengPeiZhi,
  shiWenJianShengChengGeShi,
  净化文件基名,
  文件生成格式表,
  type 文件生成格式名,
} from '../config/文件生成配置'
import { liuShiBaoCunMeiTi, MeiTiCunChuCuoWu } from './媒体存储'
import { 取消息列表, 保存角色媒体消息, 取角色所有者, type 消息信息 } from './消息'
import { 保存角色XiaoXi } from './AI输入准备'
import { shenHeNeiRongAnQuan } from './安全审核'
import { 规划文件内容 } from './文件生成/内容规划'
import { 渲染纯文本, type 文件内容 } from './文件生成/内容结构'
import { 渲染Word文档 } from './文件生成/渲染文档'
import { 渲染Excel表格 } from './文件生成/渲染表格'
import { 渲染PDF文档 } from './文件生成/渲染PDF'
import { huoQuIo } from '../socket/io'
import { 发出角色事件 } from '../socket/事件出口'
import { 转对外消息列表 } from './消息出参收口'

export interface 生成文件参数 {
  yong_hu_id: string
  jiao_se_id: string
  ge_shi: string
  xu_qiu: string
}

export interface 生成文件结果 {
  cheng_gong: boolean
  ju_jue?: boolean
  xiao_xi?: 消息信息
  cuo_wu_ma?: string
  ti_shi?: string
  zhuang_tai_ma?: number
}

const 对话摘录消息数 = 20
const 对话摘录单条最大字符 = 120

let 全局占用Shu = 0
const 等待队列: Array<() => void> = []
const 用户占用 = new Set<string>()

async function 申请全局并发(): Promise<void> {
  if (全局占用Shu < WenJianShengChengPeiZhi.quanJuBingFa) {
    全局占用Shu += 1
    return
  }
  await new Promise<void>((jieJue) => 等待队列.push(jieJue))
  全局占用Shu += 1
}

function 释放全局并发(): void {
  全局占用Shu = Math.max(0, 全局占用Shu - 1)
  const xiaYiGe = 等待队列.shift()
  if (xiaYiGe) xiaYiGe()
}

export function 当前文件生成并发(): { quanJu: number; dengDai: number; yongHuShu: number } {
  return { quanJu: 全局占用Shu, dengDai: 等待队列.length, yongHuShu: 用户占用.size }
}

export function 重置文件生成并发(): void {
  全局占用Shu = 0
  等待队列.length = 0
  用户占用.clear()
}

async function 清理需求文本(yuan: unknown): Promise<string> {
  const wenBen = typeof yuan === 'string' ? yuan.trim() : ''
  const 去控制字符 = wenBen.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
  return 去控制字符.slice(0, WenJianShengChengPeiZhi.xuQiuZuiDaZiShu)
}

async function 取最近对话摘录(yong_hu_id: string, jiao_se_id: string): Promise<string> {
  const jieGuo = await 取消息列表({
    yong_hu_id,
    jiao_se_id,
    ye_ma: 1,
    mei_ye_tiao_shu: 对话摘录消息数,
  })
  const 行 = jieGuo.lie_biao
    .filter((xiaoXi) => xiaoXi.fa_song_zhe_lei_xing !== 'xitong')
    .filter((xiaoXi) => !xiaoXi.yi_che_hui)
    .map((xiaoXi) => {
      const shei = xiaoXi.fa_song_zhe_lei_xing === 'jiaose' ? '角色' : '玩家'
      const neiRong = String(xiaoXi.nei_rong || '').replace(/\s+/g, ' ').trim()
      return neiRong === '' ? '' : `${shei}：${neiRong.slice(0, 对话摘录单条最大字符)}`
    })
    .filter((hang) => hang !== '')
  return 行.reverse().join('\n')
}

async function 取自定角色名(jiao_se_id: string): Promise<string> {
  const jieGuo = await 数据库.query(
    `SELECT "微信昵称", "名字" FROM "角色" WHERE "ID" = $1 LIMIT 1`,
    [jiao_se_id],
  )
  const hang = jieGuo.rows[0] as { 微信昵称?: string; 名字?: string } | undefined
  return String(hang?.微信昵称 ?? hang?.名字 ?? '').trim()
}

async function 渲染文件(neiRong: 文件内容, 格式: 文件生成格式名): Promise<Buffer> {
  if (格式 === 'docx') return 渲染Word文档(neiRong)
  if (格式 === 'xlsx') return 渲染Excel表格(neiRong)
  return 渲染PDF文档(neiRong)
}

function 带超时<T>(renWu: Promise<T>, haoMiao: number, cuoWuWenBen: string): Promise<T> {
  return new Promise<T>((jieJue, juJue) => {
    const dingShi = setTimeout(() => juJue(new Error(cuoWuWenBen)), haoMiao)
    renWu.then(
      (jieGuo) => {
        clearTimeout(dingShi)
        jieJue(jieGuo)
      },
      (cuoWu) => {
        clearTimeout(dingShi)
        juJue(cuoWu)
      },
    )
  })
}

async function 推送角色消息(xiaoXi: 消息信息, jiao_se_id: string, yong_hu_id: string): Promise<void> {
  try {
    const io = huoQuIo()
    if (!io) return
    await 发出角色事件({
      io,
      房间: yong_hu_id,
      事件名: '角色回复',
      角色ID: jiao_se_id,
      构造载荷: (gongKaiBianHao) => ({
        角色ID: gongKaiBianHao,
        消息列表: 转对外消息列表([xiaoXi], jiao_se_id, gongKaiBianHao),
      }),
    })
  } catch (cuoWu) {
    debug日志.warn('文件生成', '文件消息实时推送失败，已落库可刷新获取', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { cuo_wu: String(cuoWu) },
    })
  }
}

export async function 生成文件消息(canShu: 生成文件参数): Promise<生成文件结果> {
  const yong_hu_id = String(canShu.yong_hu_id || '')
  const jiao_se_id = String(canShu.jiao_se_id || '')
  if (!shiWenJianShengChengGeShi(canShu.ge_shi)) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'GE_SHI_BU_ZHI_CHI',
      ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengGeShiBuZhiChi'),
      zhuang_tai_ma: 400,
    }
  }
  const 格式 = canShu.ge_shi
  const 格式项 = 文件生成格式表[格式]
  const 需求 = await 清理需求文本(canShu.xu_qiu)
  if (需求 === '') {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'XU_QIU_WEI_KONG',
      ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengXuQiuWeiKong'),
      zhuang_tai_ma: 400,
    }
  }

  const suoYouZhe = await 取角色所有者(jiao_se_id)
  if (!suoYouZhe) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'JIAO_SE_BU_CUN_ZAI',
      ti_shi: huoQuFanYi('liaoTian', 'jiaoSeBuCunZai'),
      zhuang_tai_ma: 404,
    }
  }
  if (suoYouZhe.yong_hu_id !== yong_hu_id) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'WU_QUAN_XIAN',
      ti_shi: huoQuFanYi('liaoTian', 'wuQuanXian'),
      zhuang_tai_ma: 403,
    }
  }

  if (用户占用.has(yong_hu_id)) {
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHENG_CHENG_ZHONG',
      ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengZhong'),
      zhuang_tai_ma: 409,
    }
  }

  用户占用.add(yong_hu_id)
  await 申请全局并发()
  const 开始时间 = Date.now()
  const 控制器 = new AbortController()
  try {
    const 角色名 = await 取自定角色名(jiao_se_id)
    const 对话摘要 = await 取最近对话摘录(yong_hu_id, jiao_se_id)
    const 模型时限 = Math.min(
      WenJianShengChengPeiZhi.moXingChaoShiHaoMiao,
      WenJianShengChengPeiZhi.zongChaoShiHaoMiao,
    )
    const 模型超时 = setTimeout(() => 控制器.abort(), 模型时限)
    let 规划: Awaited<ReturnType<typeof 规划文件内容>>
    try {
      规划 = await 带超时(
        规划文件内容({
          格式,
          需求,
          角色名,
          对话摘要,
          chaoShiXinHao: 控制器.signal,
        }),
        模型时限,
        '内容规划超时',
      )
    } catch (cuoWu) {
      if (!String(cuoWu).includes('超时')) throw cuoWu
      debug日志.warn('文件生成', '内容规划超时，已终止', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { ge_shi: 格式, chao_shi_hao_miao: 模型时限 },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'NEI_RONG_GUI_HUA_CHAO_SHI',
        ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengChaoShi'),
        zhuang_tai_ma: 504,
      }
    } finally {
      clearTimeout(模型超时)
    }
    if (规划.chengGong && 规划.juJue) {
      const huiFu = (规划.juJueHuiFu || '').trim() || '这个我排不了，我又去不了。'
      const xiaoXi = await 保存角色XiaoXi({
        yong_hu_id,
        jiao_se_id,
        nei_rong: huiFu,
      })
      await 推送角色消息(xiaoXi, jiao_se_id, yong_hu_id)
      debug日志.info('文件生成', '线下计划类需求已拒绝，改为角色口吻回复', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { ge_shi: 格式, hao_miao: Date.now() - 开始时间, hui_fu: huiFu },
      })
      return { cheng_gong: true, ju_jue: true, xiao_xi: xiaoXi }
    }
    if (!规划.chengGong || !规划.neiRong) {
      debug日志.warn('文件生成', '内容规划最终失败，已向用户报错', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { ge_shi: 格式, yuan_yin: 规划.yuanYin ?? '', hao_miao: Date.now() - 开始时间 },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'NEI_RONG_GUI_HUA_SHI_BAI',
        ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengShiBai'),
        zhuang_tai_ma: 502,
      }
    }
    const 内容 = 规划.neiRong

    const 审核 = await shenHeNeiRongAnQuan(渲染纯文本(内容).slice(0, 4000))
    if (审核.wei_gui) {
      debug日志.warn('文件生成', '文件内容未通过安全审核，已拦截', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { ge_shi: 格式, lei_xing: 审核.lei_xing ?? '' },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'NEI_RONG_WEI_GUI',
        ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengShenHe'),
        zhuang_tai_ma: 400,
      }
    }

    let 二进制: Buffer
    try {
      二进制 = await 带超时(
        渲染文件(内容, 格式),
        WenJianShengChengPeiZhi.zongChaoShiHaoMiao,
        '文件渲染超时',
      )
    } catch (cuoWu) {
      debug日志.error('文件生成', '文件渲染失败', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { ge_shi: 格式, cuo_wu: String(cuoWu) },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'XUAN_RAN_SHI_BAI',
        ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengShiBai'),
        zhuang_tai_ma: 500,
      }
    }

    if (二进制.length === 0) {
      debug日志.error('文件生成', '渲染结果为空', { yong_hu_id, jiao_se_id, xiang_qing: { ge_shi: 格式 } })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'XUAN_RAN_WEI_KONG',
        ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengShiBai'),
        zhuang_tai_ma: 500,
      }
    }
    if (二进制.length > WenJianShengChengPeiZhi.zuiDaZiJie) {
      debug日志.warn('文件生成', '生成的文件超出大小上限，已拦截', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { ge_shi: 格式, zi_jie: 二进制.length, shang_xian: WenJianShengChengPeiZhi.zuiDaZiJie },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: 'WEN_JIAN_GUO_DA',
        ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengChaoXian'),
        zhuang_tai_ma: 413,
      }
    }

    const 文件名 = 净化文件基名(内容.biaoTi, 格式项.kuoZhan)
    let cunChu: Awaited<ReturnType<typeof liuShiBaoCunMeiTi>>
    try {
      cunChu = await liuShiBaoCunMeiTi(
        Readable.from(二进制),
        文件名,
        格式项.mime,
        'wenjian',
        yong_hu_id,
      )
    } catch (cuoWu) {
      const shiMeiTiCuoWu = cuoWu instanceof MeiTiCunChuCuoWu
      debug日志.error('文件生成', '生成文件入库失败', {
        yong_hu_id,
        jiao_se_id,
        xiang_qing: { ge_shi: 格式, zi_jie: 二进制.length, cuo_wu: String(cuoWu) },
      })
      return {
        cheng_gong: false,
        cuo_wu_ma: shiMeiTiCuoWu ? 'MEI_TI_CUN_CHU_SHI_BAI' : 'WEN_JIAN_LUO_KU_SHI_BAI',
        ti_shi:
          cuoWu instanceof MeiTiCunChuCuoWu
            ? huoQuFanYi('liaoTian', cuoWu.fanYiJian)
            : huoQuFanYi('liaoTian', 'wenJianShengChengShiBai'),
        zhuang_tai_ma: 500,
      }
    }

    const xiaoXi = await 保存角色媒体消息({
      yong_hu_id,
      jiao_se_id,
      nei_rong: 文件名,
      lei_xing: 'wenJian',
      mei_ti_id: cunChu.mediaId,
    })

    await 推送角色消息(xiaoXi, jiao_se_id, yong_hu_id)

    debug日志.info('文件生成', '文件生成成功', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: {
        ge_shi: 格式,
        zi_jie: cunChu.daXiao,
        hao_miao: Date.now() - 开始时间,
        chong_shi_guo: 规划.chongShiGuo,
        wen_jian_ming: path.basename(文件名),
      },
    })
    return { cheng_gong: true, xiao_xi: xiaoXi }
  } catch (cuoWu) {
    debug日志.error('文件生成', '文件生成异常', {
      yong_hu_id,
      jiao_se_id,
      xiang_qing: { ge_shi: 格式, cuo_wu: String(cuoWu), hao_miao: Date.now() - 开始时间 },
    })
    return {
      cheng_gong: false,
      cuo_wu_ma: 'SHENG_CHENG_YI_CHANG',
      ti_shi: huoQuFanYi('liaoTian', 'wenJianShengChengShiBai'),
      zhuang_tai_ma: 500,
    }
  } finally {
    用户占用.delete(yong_hu_id)
    释放全局并发()
  }
}
