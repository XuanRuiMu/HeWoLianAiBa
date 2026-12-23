import { Router } from 'express'
import type { NextFunction, Response } from 'express'
import Busboy from 'busboy'
import { huoQuFanYi } from '../config/translations'
import { 发出角色事件, 发出角色事件即发 } from '../socket/事件出口'
import { chengGongXiangYing, shiBaiXiangYing } from '../utils/xiangying'
import { debug日志 } from '../utils/debug日志'
import { huoQuTeZhengKaiGuan } from './功能开关'
import { liaoTianXianLiu, aiQingQiuXianLiu } from '../middleware/限流'
import type { RenZhengQingQiu } from '../middleware/认证'
import {
  取消息列表,
  创建用户消息,
  撤回用户消息,
  撤回角色消息,
  作废未送达用户消息,
  huoQuCheHuiYuanWen,
  标记所有维度,
} from '../services/消息'
import type { 消息信息 } from '../services/消息'
import {
  转对外消息,
  shouKouXiaoXiYunYingZiDuan,
  shouKouXiaoXiLieBiaoYunYingZiDuan,
} from '../services/消息出参收口'
import { kuaiShenHeWenBen, qingLiTiJiaoKuai } from '../services/消息内容块'
import { liuShiBaoCunMeiTi, MeiTiCunChuCuoWu, shengChengQianMingURL } from '../services/媒体存储'
import { 按短名查, 短名转UUID } from '../services/表情包库'
import { tiQuBiaoQingBaoDuanMing } from '../services/表情包标记'
import { panDingMeiTiShenHeChuCan } from '../services/媒体审核出参'
import { ShenHeFuWuBuKeYongJian, guiYiHuaShangChuanShiChang, shiHeFaLeiBie, shiHeFaXiaoXiLeiXing } from '../config/媒体配置'
import { shenHeNeiRongAnQuan, jianChaBenDiCiKuAnQuan, jianCeWeiJiXinHao } from '../services/安全审核'
import { peiZhi } from '../config'
import { jiLuShenJiRiZhi } from '../services/审计日志'
import { 获取IP, 记录违规 } from '../services/IP封禁'
import { chaXunZhangHaoFengJin, jiLuZhangHaoWeiGui } from '../services/账号封禁'
import { 聊天内容验证中间件 } from '../middleware/输入验证'
import {
  huoQuJunShiLieBiao,
  qingQiuJunShiZhiDao,
  huoQuJunShiJiLu,
  huoQuJunShiZhiDaoZhuangTaiXinXi,
} from '../services/军师'
import { shanChuJunShiZhiDaoZhuangTai } from '../services/军师缓存'
import { yanZhengUUID } from '../utils/验证'
import {
  guiYiHuaJiaoSeBiaoShi,
  huoQuJiaoSeBianHao,
  huoQuYongHuBianHao,
  jiaoSeBianHaoBiao,
} from '../services/公开编号'
import {
  保存角色XiaoXi,
} from '../services/AI输入准备'
import { 生成文件消息 } from '../services/文件生成'
import { 生成玩家图片消息 } from '../services/玩家生图'
import { tiJiaoShiPinShengCheng } from '../services/视频生成'
import { luoKuChuFaJiaoSeTiaoDuQi } from '../socket/聊天'
import { 作废活跃回合, 取出回合角色消息ID } from '../services/AI回复调度器'
import { huoQuIo } from '../socket/io'
import { 管理监控房间名 } from '../socket/管理通道'
import { jiLuSiKao } from '../services/思考记录'
import { 数据库 } from '../数据库'
import { miJiKouLingPiPei, sheZhiMiJiHaoGanDu } from '../services/好感度'
import { fanYiWenBen } from '../services/翻译'
import { buQiYuYinZhuanXie, mianFeiZhuanXieYuYin } from '../services/语音转写'
import { buQiYinPinShiJianMiaoShu } from '../services/语音理解'
import { huoQuDuoMoTaiQianDuanShiTu, chongZaiDuoMoTaiHuanJing } from '../config/多模态配置'
import { gouJianYuYinKeDuWenBen } from '../services/语音理解'
import { gouJianShiPinKeDuWenBen } from '../services/视频多模态'
import { guanLiGaoWeiMenKong } from '../middleware/管理员'
import { 取角色所有者 } from '../services/消息'
import { 执行落库后副作用 } from '../utils/落库后副作用'
import { shengChengXiTongTiShiId } from '../utils/消息身份'

const luYou = Router()

type 安全审核结果 = Awaited<ReturnType<typeof shenHeNeiRongAnQuan>>

async function 记录内容违规处置(
  yongHuId: string,
  ip: string,
  anQuanJieGuo: 安全审核结果,
): Promise<{ 已封禁: boolean }> {
  await jiLuZhangHaoWeiGui({
    用户ID: yongHuId,
    ip,
    yuanYin: anQuanJieGuo.li_you || anQuanJieGuo.lei_xing || '内容违规',
    leiXing: 'AI聊天',
  })
  const jiLuJieGuo = await 记录违规(
    ip,
    '内容违规',
    anQuanJieGuo.yan_zhong_cheng_du === 'yan_zhong'
      ? '严重'
      : anQuanJieGuo.yan_zhong_cheng_du === 'zhong_deng'
        ? '中等'
        : '轻微',
  )
  return { 已封禁: jiLuJieGuo.已封禁 }
}

async function 撤回本轮已产生角色消息(
  yongHuId: string,
  jiaoSeId: string,
  yongHuXiaoXiId: string,
): Promise<void> {
  try {
    const 登记结果 = 取出回合角色消息ID(yongHuId, jiaoSeId, yongHuXiaoXiId)
    if (登记结果.已登记) {
      for (const xiaoXiId of 登记结果.角色消息ID列表) {
        await 撤回角色消息({ yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, xiao_xi_id: xiaoXiId }).catch(() => undefined)
      }
      return
    }
    const 边界结果 = await 数据库.query(
      `SELECT w."创建时间" AS "违规时间",
              (
                SELECT MIN(m."创建时间")
                FROM "消息" m
                WHERE m."用户ID" = $1 AND m."角色ID" = $2
                  AND m."发送者" = 'yonghu'
                  AND m."创建时间" > w."创建时间"
                  AND EXISTS (
                    SELECT 1 FROM "消息" r
                    WHERE r."用户ID" = $1 AND r."角色ID" = $2
                      AND r."发送者" = 'jiaose'
                      AND r."创建时间" > w."创建时间"
                      AND r."创建时间" < m."创建时间"
                  )
              ) AS "上界时间"
       FROM "消息" w
       WHERE w."ID" = $3 AND w."用户ID" = $1 AND w."角色ID" = $2
       LIMIT 1`,
      [yongHuId, jiaoSeId, yongHuXiaoXiId],
    )
    const 边界行 = 边界结果.rows[0] as { 违规时间?: unknown; 上界时间?: unknown } | undefined
    if (!边界行 || !边界行.违规时间) {
      debug日志.warn('消息接口', '撤回本轮角色消息未找到违规用户消息时间', {
        xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, xiao_xi_id: yongHuXiaoXiId },
      })
      return
    }
    const 违规时间 = 边界行.违规时间
    const 上界时间 = 边界行.上界时间 ?? null
    const jieGuo = await 数据库.query(
      `SELECT "ID" FROM "消息"
       WHERE "用户ID" = $1 AND "角色ID" = $2 AND "发送者" = 'jiaose' AND "已撤回" = false
         AND "创建时间" >= $3::timestamptz
         AND ($4::timestamptz IS NULL OR "创建时间" < $4::timestamptz)
       ORDER BY "创建时间" ASC`,
      [yongHuId, jiaoSeId, 违规时间, 上界时间],
    )
    for (const hang of jieGuo.rows as Array<{ ID?: unknown; id?: unknown }>) {
      const xiaoXiId = String(hang.ID ?? hang.id ?? '').trim()
      if (xiaoXiId === '') continue
      await 撤回角色消息({ yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, xiao_xi_id: xiaoXiId }).catch(() => undefined)
    }
  } catch (cuoWu) {
    debug日志.warn('消息接口', '撤回本轮角色消息查询失败', {
      xiang_qing: { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
  }
}

function 推送安全拦截提示(yongHuId: string, jiaoSeId: string, wenAn: string): void {
  const io = huoQuIo()
  if (!io) return
  发出角色事件即发({
    io,
    房间: yongHuId,
    事件名: '角色回复',
    角色ID: jiaoSeId,
    构造载荷: (gongKaiBianHao) => ({
      角色ID: gongKaiBianHao,
      消息列表: [{
        id: shengChengXiTongTiShiId(),
        hui_hua_id: gongKaiBianHao,
        fa_song_zhe_id: 'system',
        fa_song_zhe_lei_xing: 'xitong',
        nei_rong: wenAn,
        lei_xing: 'xitong_ti_shi',
        shi_jian_chuo: Date.now(),
        yi_du: false,
      }],
    }),
  })
}

async function 执行并行安全审核并处置(参数: {
  yongHuId: string
  jiaoSeId: string
  ip: string
  shenHeWenBen: string
  xiaoXiId: string
}): Promise<void> {
  const anQuanJieGuo = await shenHeNeiRongAnQuan(参数.shenHeWenBen)
  if (!anQuanJieGuo.wei_gui || anQuanJieGuo.lei_xing === ShenHeFuWuBuKeYongJian) return
  debug日志.warn('消息接口', '并行安全审核命中违规，作废本轮并撤回消息', {
    xiang_qing: {
      yong_hu_id: 参数.yongHuId,
      jiao_se_id: 参数.jiaoSeId,
      xiao_xi_id: 参数.xiaoXiId,
      lei_xing: anQuanJieGuo.lei_xing ?? '',
    },
  })
  await 作废活跃回合(参数.yongHuId, 参数.jiaoSeId, 参数.xiaoXiId, { 包含合并成员: true, 清理待批量: true })
  await 撤回用户消息({
    yong_hu_id: 参数.yongHuId,
    jiao_se_id: 参数.jiaoSeId,
    xiao_xi_id: 参数.xiaoXiId,
  }).catch((cuoWu) => {
    debug日志.warn('消息接口', '并行安全审核命中后撤回用户消息失败', {
      xiang_qing: { xiao_xi_id: 参数.xiaoXiId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return { cheng_gong: false }
  })
  await 撤回本轮已产生角色消息(参数.yongHuId, 参数.jiaoSeId, 参数.xiaoXiId)
  const 处置 = await 记录内容违规处置(参数.yongHuId, 参数.ip, anQuanJieGuo).catch((cuoWu) => {
    debug日志.error('消息接口', '并行安全审核违规记录失败', {
      xiang_qing: { yong_hu_id: 参数.yongHuId, cuo_wu: String(cuoWu).slice(0, 200) },
    })
    return { 已封禁: false }
  })
  推送安全拦截提示(
    参数.yongHuId,
    参数.jiaoSeId,
    处置.已封禁 ? huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin') : huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui'),
  )
}

function huoQuZiFuChuan(qingQiuTi: Record<string, unknown>, jian: string, tianChongJian?: string): string {
  const zhi = qingQiuTi[jian]
  if (typeof zhi === 'string') return zhi
  if (tianChongJian && typeof qingQiuTi[tianChongJian] === 'string') return String(qingQiuTi[tianChongJian])
  return ''
}

function huoQuShuZi(zhi: unknown, moRen: number): number {
  if (typeof zhi === 'number') return zhi
  if (typeof zhi === 'string') {
    const jieXi = parseInt(zhi, 10)
    return Number.isNaN(jieXi) ? moRen : jieXi
  }
  return moRen
}

export function huoQuTongYiFuWuQiShiJianHaoMiao(): number {
  return Date.now()
}

function 推送用户撤回留痕(yongHuId: string, jiaoSeId: string, xiaoXiId: string): void {
  const neiRong = `用户撤回了消息（ID: ${xiaoXiId}）；该消息已撤回，未被读到前不再进入 AI 上下文`
  执行落库后副作用('撤回后推送管理监控隐藏信息', () => {
    const io = huoQuIo()
    if (!io) return
    io.to(管理监控房间名(yongHuId)).emit('管理员_隐藏信息', {
      类型: '用户撤回',
      内容: neiRong,
      时间: Date.now(),
    })
  }, { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId })
  执行落库后副作用('撤回后写思考记录', () => jiLuSiKao({
    yong_hu_id: yongHuId,
    jiao_se_id: jiaoSeId,
    shi_jian: 'guan-li-yuan-yin-cang-xin-xi',
    lei_xing: '用户撤回',
    nei_rong: neiRong,
  }), { yong_hu_id: yongHuId, jiao_se_id: jiaoSeId })
}

luYou.get(
  '/会话',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    try {
      const jieGuo = await 数据库.query(
        `SELECT "ID" as id, "名字" as jiao_se_ming, "头像" as tou_xiang, "创建时间" as kai_shi_shi_jian
         FROM "角色" WHERE "用户ID" = $1 ORDER BY "创建时间" DESC`,
        [yongHu.用户ID],
      )
      const bianHaoBiao = await jiaoSeBianHaoBiao(yongHu.用户ID)
      const duiWaiYongHuId = await huoQuYongHuBianHao(yongHu.用户ID)
      const lieBiao = jieGuo.rows.map((row) => {
        const jiaoSeBianHao = bianHaoBiao.get(String(row.id)) ?? String(row.id)
        return {
          id: jiaoSeBianHao,
          jiao_se_id: jiaoSeBianHao,
          yong_hu_id: duiWaiYongHuId,
          kai_shi_shi_jian: row.kai_shi_shi_jian ? new Date(row.kai_shi_shi_jian).getTime() : Date.now(),
          zui_hou_xiao_xi_shi_jian: row.kai_shi_shi_jian ? new Date(row.kai_shi_shi_jian).getTime() : Date.now(),
          wei_du_shu: 0,
        }
      })
      return chengGongXiangYing(xiangYing, lieBiao)
    } catch (cuoWu) {
      debug日志.error('消息接口', '获取会话列表失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.post(
  '/会话',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const qingQiuTi = qingQiu.body as Record<string, unknown>
    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(huoQuZiFuChuan(qingQiuTi, 'jiaoSeId', 'jiao_se_id'))
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    try {
      const jianCha = await 数据库.query(
        `SELECT "ID" FROM "角色" WHERE "ID" = $1 AND "用户ID" = $2 LIMIT 1`,
        [jiaoSeId, yongHu.用户ID],
      )
      if (jianCha.rows.length === 0) {
        return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('tongYong', 'ziYuanBuCunZai'))
      }

      const shiJian = Date.now()
      const duiWaiHuiHuaId = await huoQuJiaoSeBianHao(jiaoSeId)
      return chengGongXiangYing(xiangYing, {
        id: duiWaiHuiHuaId,
        jiao_se_id: duiWaiHuiHuaId,
        yong_hu_id: await huoQuYongHuBianHao(yongHu.用户ID),
        kai_shi_shi_jian: shiJian,
        zui_hou_xiao_xi_shi_jian: shiJian,
        wei_du_shu: 0,
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '创建会话失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.get(
  '/会话/:huiHuaId/消息',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }

    const yeMa = huoQuShuZi(qingQiu.query.ye_ma, 1)
    const meiYeTiaoShu = huoQuShuZi(qingQiu.query.mei_ye_tiao_shu, 50)

    let youBiaoXuHao: number | null = null
    if (qingQiu.query.you_biao_xu_hao !== undefined && /^\d+$/.test(String(qingQiu.query.you_biao_xu_hao))) {
      youBiaoXuHao = Number(qingQiu.query.you_biao_xu_hao)
    }
    let youBiaoShiJianChuo: number | null = null
    if (
      qingQiu.query.you_biao_shi_jian_chuo !== undefined &&
      /^\d+$/.test(String(qingQiu.query.you_biao_shi_jian_chuo))
    ) {
      youBiaoShiJianChuo = Number(qingQiu.query.you_biao_shi_jian_chuo)
    }
    const youBiaoId =
      typeof qingQiu.query.you_biao_id === 'string' && qingQiu.query.you_biao_id.length > 0
        ? qingQiu.query.you_biao_id
        : null

    try {
      const jieGuo = await 取消息列表({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        ye_ma: yeMa,
        mei_ye_tiao_shu: meiYeTiaoShu,
        you_biao_xu_hao: youBiaoXuHao,
        you_biao_shi_jian_chuo: youBiaoShiJianChuo,
        you_biao_id: youBiaoId,
      })
      const duiWaiHuiHuaId = await huoQuJiaoSeBianHao(jiaoSeId)
      const shouKouLieBiao = await shouKouXiaoXiLieBiaoYunYingZiDuan(jieGuo.lie_biao, yongHu.用户ID)
      return chengGongXiangYing(xiangYing, {
        lie_biao: shouKouLieBiao.map(
          (xiaoXi) => 转对外消息(xiaoXi, jiaoSeId, duiWaiHuiHuaId) as 消息信息,
        ).filter((xiaoXi): xiaoXi is 消息信息 => xiaoXi !== undefined),
        zong_shu: jieGuo.zong_shu,
        hai_you_geng_duo: jieGuo.hai_you_geng_duo,
        fuWuQiShiJianChuo: huoQuTongYiFuWuQiShiJianHaoMiao(),
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '获取消息列表失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.post(
  '/会话/:huiHuaId/媒体',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const shangChuanFengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
    if (shangChuanFengJin.beiFengJin) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }

    const qingQiuTi = qingQiu.body as Record<string, unknown>
    const leiBie = typeof qingQiu.query.leiBie === 'string' ? qingQiu.query.leiBie : qingQiuTi['leiBie']
    if (!shiHeFaLeiBie(leiBie)) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiLeiXingFeiFa'))
    }
    const shiChangHaoMiao = leiBie === 'yuyin' ? guiYiHuaShangChuanShiChang(qingQiu.query.shiChangHaoMiao) : null

    const contentType = String(qingQiu.headers['content-type'] || '')
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiQueShaoWenJian'))
    }

    await new Promise<void>((jieJue) => {
      let yiXiangYing = false
      let chuLiGuoWenJian = false

      const busboy = Busboy({ headers: qingQiu.headers, defParamCharset: 'utf8' })

      busboy.on('file', (_fieldMing, wenJianLiu, xinXi) => {
        if (yiXiangYing || chuLiGuoWenJian) {
          wenJianLiu.resume()
          return
        }
        chuLiGuoWenJian = true
        liuShiBaoCunMeiTi(
          wenJianLiu,
          xinXi.filename || 'weimingming',
          xinXi.mimeType || '',
          leiBie,
          yongHu.用户ID,
          shiChangHaoMiao,
        )
          .then((jieGuo) => {
            yiXiangYing = true
            chengGongXiangYing(xiangYing, {
              mediaId: jieGuo.mediaId,
              sha256: jieGuo.sha256,
              mime: jieGuo.mime,
              daXiao: jieGuo.daXiao,
              leiBie: jieGuo.leiBie,
              yuanShiWenJianMing: jieGuo.yuanShiWenJianMing,
              mei_ti_url: shengChengQianMingURL(jieGuo.sha256, yongHu.用户ID),
              kuan: jieGuo.kuan,
              gao: jieGuo.gao,
            })
          })
          .catch(async (cuoWu) => {
            yiXiangYing = true
            if (cuoWu instanceof MeiTiCunChuCuoWu) {
              const chuCan = panDingMeiTiShenHeChuCan(String(cuoWu.fanYiJian))
              if (chuCan.xuYaoJiWeiGui) {
                await jiLuZhangHaoWeiGui({
                  用户ID: yongHu.用户ID,
                  ip: 获取IP(qingQiu),
                  yuanYin: String(cuoWu.fanYiJian),
                  leiXing: 'AI聊天图片',
                })
              }
              shiBaiXiangYing(xiangYing, chuCan.zhuangTaiMa, chuCan.tiShi)
              return
            }
            debug日志.error('消息接口', '媒体上传失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
            shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'meiTiShangChuanShiBai'))
          })
          .finally(() => {
            if (!wenJianLiu.readableEnded) {
              wenJianLiu.resume()
            }
          })
      })

      busboy.on('error', (cuoWu) => {
        if (!yiXiangYing) {
          yiXiangYing = true
          debug日志.error('消息接口', '媒体解析失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
          shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
        }
      })

      busboy.on('close', () => {
        if (!chuLiGuoWenJian && !yiXiangYing) {
          yiXiangYing = true
          shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiQueShaoWenJian'))
        }
        jieJue()
      })

      qingQiu.pipe(busboy)
    })
  },
)

luYou.post(
  '/会话/:huiHuaId/消息',
  liaoTianXianLiu,
  聊天内容验证中间件,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const zhangHaoFengJin = await chaXunZhangHaoFengJin(yongHu.用户ID)
    if (zhangHaoFengJin.beiFengJin) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'zhangHaoYiBeiFengJin'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    const qingQiuTi = qingQiu.body as Record<string, unknown>
    const neiRong = huoQuZiFuChuan(qingQiuTi, 'neiRong', 'nei_rong')
    const yuanLeiXing = huoQuZiFuChuan(qingQiuTi, 'leiXing', 'lei_xing')
    const leiXing = yuanLeiXing || 'wenben'
    if (!shiHeFaXiaoXiLeiXing(leiXing)) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'xiaoXiLeiXingFeiFa'))
    }
    const tiJiaoKuaiZhi = qingQiuTi['nei_rong_kuai'] ?? qingQiuTi['neiRongKuai'] ?? qingQiuTi['内容块']
    const daiKuai = qingLiTiJiaoKuai(tiJiaoKuaiZhi, '消息接口').kuai
    const shenHeWenBen = daiKuai ? kuaiShenHeWenBen(daiKuai) : neiRong
    const shiMeiTi = leiXing !== 'wenben' && daiKuai === null

    let meiTiId: string | null = null
    if (shiMeiTi) {
      const yuanMeiTiId = typeof qingQiuTi['meiTiId'] === 'string'
        ? qingQiuTi['meiTiId']
        : typeof qingQiuTi['mei_ti_id'] === 'string'
          ? qingQiuTi['mei_ti_id']
          : ''
      if (!yuanMeiTiId || !yanZhengUUID(yuanMeiTiId)) {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'meiTiBiXuXianChuanShu'))
      }
      meiTiId = yuanMeiTiId
    }

    const yuanShiBeiYongZhi = qingQiuTi['beiYongXiaoXiId'] ?? qingQiuTi['bei_yong_xiao_xi_id'] ?? qingQiuTi['被引用消息ID']
    let beiYongXiaoXiId: string | null = null
    if (yuanShiBeiYongZhi !== undefined && yuanShiBeiYongZhi !== null && yuanShiBeiYongZhi !== '') {
      if (!yanZhengUUID(yuanShiBeiYongZhi)) {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'yinYongXiaoXiFeiFa'))
      }
      beiYongXiaoXiId = yuanShiBeiYongZhi
    }

    if (!jiaoSeId || (!shiMeiTi && daiKuai === null && !shenHeWenBen.trim())) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }

    const yuanShiXuHao = (qingQiu.body as Record<string, unknown>)['客户端序号']
    let keHuDuanXuHao: number | null = null
    if (yuanShiXuHao !== undefined && yuanShiXuHao !== null) {
      if (typeof yuanShiXuHao === 'number' && Number.isInteger(yuanShiXuHao) && yuanShiXuHao >= 0) {
        keHuDuanXuHao = yuanShiXuHao
      } else if (typeof yuanShiXuHao === 'string' && /^\d+$/.test(yuanShiXuHao)) {
        keHuDuanXuHao = Number(yuanShiXuHao)
      } else {
        return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
      }
    }

    const yuanShiMiDengJian = qingQiuTi['幂等键'] ?? qingQiuTi['miDengJian'] ?? qingQiuTi['mi_deng_jian']
    const miDengJian = typeof yuanShiMiDengJian === 'string' ? yuanShiMiDengJian : null

    const duiWaiHuiHuaId = await huoQuJiaoSeBianHao(jiaoSeId)

    try {
      if (shenHeWenBen.trim()) {
        const weiJi = jianCeWeiJiXinHao(shenHeWenBen)
        if (weiJi) {
          const jieGuo = await 创建用户消息({
            yong_hu_id: yongHu.用户ID,
            jiao_se_id: jiaoSeId,
            nei_rong: shenHeWenBen,
            nei_rong_kuai: tiJiaoKuaiZhi,
            ke_hu_duan_xu_hao: keHuDuanXuHao,
            mi_deng_jian: miDengJian,
            lei_xing: leiXing,
            mei_ti_id: meiTiId,
            bei_yong_xiao_xi_id: beiYongXiaoXiId,
          })
          if (!jieGuo.cheng_gong) {
            return shiBaiXiangYing(xiangYing, jieGuo.zhuang_tai_ma || 400, jieGuo.ti_shi || huoQuFanYi('liaoTian', 'faSongShiBai'))
          }
          执行落库后副作用('危机干预审计落账', () => jiLuShenJiRiZhi({
            yong_hu_id: yongHu.用户ID,
            ip: 获取IP(qingQiu),
            shi_jian_lei_xing: '危机干预',
            xiang_qing: { jiao_se_id: jiaoSeId, ming_zhong_ci: weiJi.ming_zhong_ci },
            lei_xing: '安全',
          }), { yong_hu_id: yongHu.用户ID, jiao_se_id: jiaoSeId })
          const weiJiLuoKuXiaoXi = jieGuo.xiao_xi
          if (weiJiLuoKuXiaoXi) {
            执行落库后副作用(
              '落库后触发AI调度器',
              () => luoKuChuFaJiaoSeTiaoDuQi(yongHu.用户ID, jiaoSeId, weiJiLuoKuXiaoXi),
              { yong_hu_id: yongHu.用户ID, jiao_se_id: jiaoSeId },
            )
          }
          return chengGongXiangYing(xiangYing, {
            ...转对外消息(
              await shouKouXiaoXiYunYingZiDuan(jieGuo.xiao_xi, yongHu.用户ID),
              jiaoSeId,
              duiWaiHuiHuaId,
            ),
            wei_ji_gan_yu: true,
            yuan_zhu_re_xian: weiJi.yuan_zhu_re_xian,
            gan_yu_ti_shi: weiJi.ti_shi,
            chao_shi_ti_xing_miao: peiZhi.weiJiGanYu.chaoShiTiXingMiao,
          })
        }
        const benDiJieGuo = await jianChaBenDiCiKuAnQuan(shenHeWenBen)
        if (benDiJieGuo && benDiJieGuo.wei_gui) {
          const 处置 = await 记录内容违规处置(yongHu.用户ID, 获取IP(qingQiu), benDiJieGuo)
          if (处置.已封禁) {
            return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'ipYiBeiFengJin'))
          }
          return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('anQuan', 'xiaoXiNeiRongWeiGui'))
        }
      }

      const jieGuo = await 创建用户消息({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        nei_rong: shenHeWenBen,
        nei_rong_kuai: tiJiaoKuaiZhi,
        ke_hu_duan_xu_hao: keHuDuanXuHao,
        mi_deng_jian: miDengJian,
        lei_xing: leiXing,
        mei_ti_id: meiTiId,
        bei_yong_xiao_xi_id: beiYongXiaoXiId,
      })
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(xiangYing, jieGuo.zhuang_tai_ma || 400, jieGuo.ti_shi || huoQuFanYi('liaoTian', 'faSongShiBai'))
      }

      执行落库后副作用(
        '清除军师已指导状态',
        () => shanChuJunShiZhiDaoZhuangTai(yongHu.用户ID, jiaoSeId),
        { yong_hu_id: yongHu.用户ID, jiao_se_id: jiaoSeId },
      )

      if (!shiMeiTi && miJiKouLingPiPei(shenHeWenBen.trim().toLowerCase())) {
        const miJiJieGuo = await sheZhiMiJiHaoGanDu(
          yongHu.用户ID,
          jiaoSeId,
          shenHeWenBen.trim().toLowerCase(),
        )
        if (!miJiJieGuo.cheng_gong) {
          return shiBaiXiangYing(
            xiangYing,
            miJiJieGuo.zhuang_tai_ma || 500,
            miJiJieGuo.ti_shi || huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'),
          )
        }

        const huiFuXiaoXi = await 保存角色XiaoXi({
          yong_hu_id: yongHu.用户ID,
          jiao_se_id: jiaoSeId,
          nei_rong: huoQuFanYi('liaoTian', 'miJiQiYongChengGong'),
        })

        执行落库后副作用('秘密指令确认后推送角色回复', () => {
          const io = huoQuIo()
          if (!io) return
          return 发出角色事件({
            io,
            房间: yongHu.用户ID,
            事件名: '角色回复',
            角色ID: jiaoSeId,
            已知公开编号: duiWaiHuiHuaId,
            构造载荷: (gongKaiBianHao) => ({
              角色ID: gongKaiBianHao,
              消息列表: [转对外消息(huiFuXiaoXi, jiaoSeId, gongKaiBianHao) as 消息信息],
            }),
          })
        }, { yong_hu_id: yongHu.用户ID, jiao_se_id: jiaoSeId })

        return chengGongXiangYing(xiangYing, {
          ...转对外消息(
            await shouKouXiaoXiYunYingZiDuan(jieGuo.xiao_xi, yongHu.用户ID),
            jiaoSeId,
            duiWaiHuiHuaId,
          ),
          shi_mi_ji: true,
        })
      }

      const luoKuXiaoXi = jieGuo.xiao_xi
      if (luoKuXiaoXi) {
        执行落库后副作用(
          '落库后触发AI调度器',
          async () => {
            const [zhuanXieJieGuo] = await Promise.allSettled([
              buQiYuYinZhuanXie(luoKuXiaoXi),
              buQiYinPinShiJianMiaoShu(luoKuXiaoXi),
            ])
            const zhunBeiHao = zhuanXieJieGuo.status === 'fulfilled' ? zhuanXieJieGuo.value : luoKuXiaoXi
            await luoKuChuFaJiaoSeTiaoDuQi(yongHu.用户ID, jiaoSeId, zhunBeiHao)
          },
          { yong_hu_id: yongHu.用户ID, jiao_se_id: jiaoSeId },
        )
        if (shenHeWenBen.trim()) {
          执行落库后副作用(
            '并行安全审核',
            () => 执行并行安全审核并处置({
              yongHuId: yongHu.用户ID,
              jiaoSeId,
              ip: 获取IP(qingQiu),
              shenHeWenBen,
              xiaoXiId: luoKuXiaoXi.id,
            }),
            { yong_hu_id: yongHu.用户ID, jiao_se_id: jiaoSeId },
          )
        }
      }
      return chengGongXiangYing(
        xiangYing,
        转对外消息(
          await shouKouXiaoXiYunYingZiDuan(jieGuo.xiao_xi, yongHu.用户ID),
          jiaoSeId,
          duiWaiHuiHuaId,
        ),
      )
    } catch (cuoWu) {
      debug日志.error('消息接口', '发送消息失败', {
        xiang_qing: { cuo_wu: String(cuoWu), zhan: cuoWu instanceof Error ? cuoWu.stack : undefined },
      })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'faSongShiBai'))
    }
  },
)

luYou.put(
  '/会话/:huiHuaId/消息/:xiaoXiId/撤回',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    const xiaoXiId = String(qingQiu.params.xiaoXiId || '')
    if (!jiaoSeId || !xiaoXiId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    try {
      const jieGuo = await 撤回用户消息({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        xiao_xi_id: xiaoXiId,
      })
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(xiangYing, jieGuo.zhuang_tai_ma || 400, jieGuo.ti_shi || huoQuFanYi('liaoTian', 'cheHuiShiBai'))
      }
      执行落库后副作用(
        '撤回后定向作废该回合',
        () => 作废活跃回合(yongHu.用户ID, jiaoSeId, xiaoXiId),
        { yong_hu_id: yongHu.用户ID, jiao_se_id: jiaoSeId },
      )
      推送用户撤回留痕(yongHu.用户ID, jiaoSeId, xiaoXiId)
      return chengGongXiangYing(
        xiangYing,
        转对外消息(
          await shouKouXiaoXiYunYingZiDuan(jieGuo.xiao_xi, yongHu.用户ID),
          jiaoSeId,
          await huoQuJiaoSeBianHao(jiaoSeId),
        ),
      )
    } catch (cuoWu) {
      debug日志.error('消息接口', '撤回消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'cheHuiShiBai'))
    }
  },
)

luYou.post(
  '/会话/:huiHuaId/消息/撤回未送达',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    const qingQiuTi = (qingQiu.body ?? {}) as Record<string, unknown>
    const yuanShiMiDengJian =
      qingQiuTi['miDengJian'] ?? qingQiuTi['幂等键'] ?? qingQiuTi['mi_deng_jian']
    const miDengJian = typeof yuanShiMiDengJian === 'string' ? yuanShiMiDengJian.trim() : ''

    try {
      const jieGuo = await 作废未送达用户消息({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        mi_deng_jian: miDengJian,
      })
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(
          xiangYing,
          jieGuo.zhuang_tai_ma || 400,
          jieGuo.ti_shi || huoQuFanYi('liaoTian', 'cheHuiShiBai'),
        )
      }
      if (jieGuo.xing_shu > 0 && jieGuo.xiao_xi_id) {
        执行落库后副作用(
          '作废未送达后定向作废该回合',
          () => 作废活跃回合(yongHu.用户ID, jiaoSeId, String(jieGuo.xiao_xi_id)),
          { yong_hu_id: yongHu.用户ID, jiao_se_id: jiaoSeId },
        )
      }
      if (jieGuo.che_hui && jieGuo.xiao_xi_id) {
        推送用户撤回留痕(yongHu.用户ID, jiaoSeId, String(jieGuo.xiao_xi_id))
      }
      return chengGongXiangYing(xiangYing, {
        ming_zhong: jieGuo.ming_zhong,
        yuan_yin: jieGuo.yuan_yin ?? null,
        xing_shu: jieGuo.xing_shu,
        shan_chu: jieGuo.shan_chu,
        che_hui: jieGuo.che_hui,
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '作废未送达消息失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'cheHuiShiBai'))
    }
  },
)

luYou.get(
  '/会话/:huiHuaId/消息/:xiaoXiId/重编原文',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    const xiaoXiId = String(qingQiu.params.xiaoXiId || '')
    if (!jiaoSeId || !xiaoXiId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    try {
      const jieGuo = await huoQuCheHuiYuanWen({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        xiao_xi_id: xiaoXiId,
      })
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(
          xiangYing,
          jieGuo.zhuang_tai_ma || 400,
          jieGuo.ti_shi || huoQuFanYi('liaoTian', 'cheHuiShiBai'),
        )
      }
      xiangYing.set('Cache-Control', 'no-store')
      return chengGongXiangYing(xiangYing, {
        yuanWen: jieGuo.yuanWen ?? '',
        fuWuQiShiJianChuo: huoQuTongYiFuWuQiShiJianHaoMiao(),
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '重新编辑原文查询失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'cheHuiShiBai'))
    }
  },
)

luYou.get(
  '/服务器时间',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    if (!qingQiu.yong_hu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    return chengGongXiangYing(xiangYing, {
      fuWuQiShiJianChuo: huoQuTongYiFuWuQiShiJianHaoMiao(),
    })
  },
)

luYou.put(
  '/会话/:huiHuaId/已读',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    try {
      await 标记所有维度(yongHu.用户ID, jiaoSeId)
      return chengGongXiangYing(xiangYing, null)
    } catch (cuoWu) {
      debug日志.error('消息接口', '标记已读失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.get(
  '/军师/列表',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    try {
      const jieGuo = await huoQuJunShiLieBiao()
      return chengGongXiangYing(xiangYing, { junShiLieBiao: jieGuo.junShiLieBiao })
    } catch (cuoWu) {
      debug日志.error('消息接口', '获取军师列表失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.post(
  '/军师',
  aiQingQiuXianLiu,
  (qingQiu: RenZhengQingQiu, xiangYing: Response, xiaYiBu: NextFunction) => {
    if (huoQuTeZhengKaiGuan().junShi === false) {
      return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('tongYong', 'gongNengYiGuanBi'))
    }
    xiaYiBu()
  },
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(huoQuZiFuChuan(qingQiu.body as Record<string, unknown>, 'jiaoSeId', 'jiao_se_id'))
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    const junShiId = huoQuZiFuChuan(qingQiu.body as Record<string, unknown>, 'junShiId', 'jun_shi_id')

    try {
      const jieGuo = await qingQiuJunShiZhiDao({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        jun_shi_id: junShiId,
      })
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(xiangYing, jieGuo.zhuang_tai_ma || 400, jieGuo.ti_shi || huoQuFanYi('junShi', 'shengChengShiBai'), jieGuo.cuo_wu_ma)
      }
      return chengGongXiangYing(xiangYing, jieGuo.jie_guo)
    } catch (cuoWu) {
      debug日志.error('消息接口', '请求军师指导失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.get(
  '/军师/记录/:jiaoSeId',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.jiaoSeId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }

    try {
      const jieGuo = await huoQuJunShiJiLu(yongHu.用户ID, jiaoSeId)
      return chengGongXiangYing(xiangYing, { jiLuLieBiao: jieGuo.jiLuLieBiao })
    } catch (cuoWu) {
      debug日志.error('消息接口', '获取军师记录失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.get(
  '/军师/状态/:jiaoSeId',
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.jiaoSeId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }

    try {
      const jieGuo = await huoQuJunShiZhiDaoZhuangTaiXinXi(yongHu.用户ID, jiaoSeId)
      return chengGongXiangYing(xiangYing, {
        zhuangTai: jieGuo.zhuang_tai,
        keZaiCiZhiDao: jieGuo.ke_zai_ci_zhi_dao,
        youLiaoTianJiLu: jieGuo.you_liao_tian_ji_lu,
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '获取军师指导状态失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.get(
  '/会话/:huiHuaId/媒体签名/:meiTiId',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }

    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    const meiTiId = String(qingQiu.params.meiTiId || '')
    if (!jiaoSeId || !yanZhengUUID(meiTiId)) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }

    try {
      const guiShuJieGuo = await 数据库.query(
        `SELECT 1 FROM "角色" WHERE "ID" = $1 AND "用户ID" = $2 LIMIT 1`,
        [jiaoSeId, yongHu.用户ID],
      )
      if (guiShuJieGuo.rows.length === 0) {
        return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('liaoTian', 'wuQuanXian'))
      }

      const meiTiJieGuo = await 数据库.query(
        `SELECT mf."SHA256"
           FROM "消息" m
           JOIN "媒体文件" mf ON m."媒体ID" = mf."ID"
          WHERE m."媒体ID" = $1 AND m."用户ID" = $2 AND m."角色ID" = $3
          LIMIT 1`,
        [meiTiId, yongHu.用户ID, jiaoSeId],
      )
      if (meiTiJieGuo.rows.length === 0) {
        const tieZhiJieGuo = await 数据库.query(
          `SELECT "内容" FROM "消息"
            WHERE "用户ID" = $1 AND "角色ID" = $2 AND "类型" = 'biaoQingBao' AND "媒体ID" IS NULL
            ORDER BY "创建时间" DESC
            LIMIT 300`,
          [yongHu.用户ID, jiaoSeId],
        )
        let duanMing: string | null = null
        for (const hang of tieZhiJieGuo.rows as Record<string, unknown>[]) {
          const mingLieBiao = tiQuBiaoQingBaoDuanMing(String(hang.内容 || ''))
          if (mingLieBiao.length === 0) continue
          if (短名转UUID(mingLieBiao[0]) === meiTiId) {
            duanMing = mingLieBiao[0]
            break
          }
        }
        if (duanMing) {
          const tiaoMu = await 按短名查(duanMing)
          if (tiaoMu && tiaoMu.sha256) {
            return chengGongXiangYing(xiangYing, {
              mei_ti_url: shengChengQianMingURL(tiaoMu.sha256.toLowerCase(), yongHu.用户ID),
            })
          }
        }
        return shiBaiXiangYing(xiangYing, 404, huoQuFanYi('liaoTian', 'meiTiBuCunZai'))
      }

      return chengGongXiangYing(xiangYing, {
        mei_ti_url: shengChengQianMingURL(String(meiTiJieGuo.rows[0].SHA256).toLowerCase(), yongHu.用户ID),
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '重签媒体URL失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.post(
  '/翻译',
  aiQingQiuXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const qingQiuTi = qingQiu.body as Record<string, unknown>
    const neiRong = huoQuZiFuChuan(qingQiuTi, 'neiRong', 'nei_rong')
    if (!neiRong.trim()) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('liaoTian', 'xiaoXiNeiRongWeiKong'))
    }
    const yuanYu = qingQiuTi['yuanYu'] ?? qingQiuTi['yuan_yu']
    const muBiaoYu = qingQiuTi['muBiaoYu'] ?? qingQiuTi['mu_biao_yu']
    try {
      const jieGuo = await fanYiWenBen(neiRong, yuanYu, muBiaoYu)
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(xiangYing, 500, jieGuo.ti_shi || huoQuFanYi('liaoTian', 'fanYiShiBai'))
      }
      return chengGongXiangYing(xiangYing, { fanYiWenBen: jieGuo.fan_yi })
    } catch (cuoWu) {
      debug日志.error('消息接口', '文本翻译失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'fanYiShiBai'))
    }
  },
)

luYou.post(
  '/语音/转写',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const qingQiuTi = qingQiu.body as Record<string, unknown>
    const meiTiId = huoQuZiFuChuan(qingQiuTi, 'meiTiId', 'mei_ti_id')
    if (!yanZhengUUID(meiTiId.trim())) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'canShuBuHeFa'))
    }
    try {
      const wenBen = await mianFeiZhuanXieYuYin({ meiTiId: meiTiId.trim() })
      if (wenBen === null) {
        return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'yuYinZhuanWenZiShiBai'))
      }
      if (wenBen.trim()) {
        try {
          await 数据库.query(
            `UPDATE "消息" SET "内容" = $2 WHERE "媒体ID" = $1 AND "类型" = 'yuYin' AND "已撤回" = false AND COALESCE(BTRIM("内容"), '') = ''`,
            [meiTiId.trim(), wenBen],
          )
        } catch (huiXie) {
          debug日志.warn('消息接口', '语音转写回写消息内容失败', { xiang_qing: { cuo_wu: String(huiXie) } })
        }
      }
      return chengGongXiangYing(xiangYing, { zhuanXieWenBen: wenBen })
    } catch (cuoWu) {
      debug日志.error('消息接口', '语音转写失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'yuYinZhuanWenZiShiBai'))
    }
  },
)

luYou.get(
  '/多模态配置',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    return chengGongXiangYing(xiangYing, huoQuDuoMoTaiQianDuanShiTu())
  },
)

luYou.post(
  '/多模态配置/重载',
  liaoTianXianLiu,
  guanLiGaoWeiMenKong,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    try {
      const jianLieBiao = chongZaiDuoMoTaiHuanJing()
      return chengGongXiangYing(xiangYing, { yiZhongZaiJianShu: jianLieBiao.length })
    } catch (cuoWu) {
      debug日志.error('消息接口', '多模态配置重载失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

luYou.post(
  '/会话/:huiHuaId/语音理解',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }
    const qingQiuTi = qingQiu.body as Record<string, unknown>
    const zhuanXie = typeof qingQiuTi['zhuanXieWenBen'] === 'string' ? String(qingQiuTi['zhuanXieWenBen']).trim().slice(0, 500) : typeof qingQiuTi['zhuan_xie_wen_ben'] === 'string' ? String(qingQiuTi['zhuan_xie_wen_ben']).trim().slice(0, 500) : ''
    const shiJianMiaoShu = typeof qingQiuTi['yinPinShiJianMiaoShu'] === 'string' ? String(qingQiuTi['yinPinShiJianMiaoShu']).trim().slice(0, 200) : typeof qingQiuTi['yin_pin_shi_jian_miao_shu'] === 'string' ? String(qingQiuTi['yin_pin_shi_jian_miao_shu']).trim().slice(0, 200) : ''
    const yuanShiChang = qingQiuTi['shiChangHaoMiao'] ?? qingQiuTi['shi_chang_hao_miao']
    const shiChang = typeof yuanShiChang === 'number' && Number.isFinite(yuanShiChang) && yuanShiChang > 0 ? yuanShiChang : null
    try {
      const suoYou = await 取角色所有者(jiaoSeId)
      if (!suoYou || suoYou.yong_hu_id !== yongHu.用户ID) {
        return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('liaoTian', 'wuQuanXian'))
      }
      const keDuWenBen = gouJianYuYinKeDuWenBen({ zhuanXieWenBen: zhuanXie || null, yinPinShiJianMiaoShu: shiJianMiaoShu || null, shiChangHaoMiao: shiChang })
      return chengGongXiangYing(xiangYing, { keDuWenBen })
    } catch (cuoWu) {
      debug日志.error('消息接口', '语音理解失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'yuYinLiJieShiBai'))
    }
  },
)

luYou.post(
  '/会话/:huiHuaId/生成文件',
  aiQingQiuXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }
    const qingQiuTi = (qingQiu.body || {}) as Record<string, unknown>
    const geShi = typeof qingQiuTi['geShi'] === 'string'
      ? String(qingQiuTi['geShi']).trim().toLowerCase()
      : typeof qingQiuTi['ge_shi'] === 'string'
        ? String(qingQiuTi['ge_shi']).trim().toLowerCase()
        : ''
    const xuQiu = typeof qingQiuTi['xuQiu'] === 'string'
      ? String(qingQiuTi['xuQiu'])
      : typeof qingQiuTi['xu_qiu'] === 'string'
        ? String(qingQiuTi['xu_qiu'])
        : ''
    try {
      const jieGuo = await 生成文件消息({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        ge_shi: geShi,
        xu_qiu: xuQiu,
      })
      if (!jieGuo.cheng_gong || !jieGuo.xiao_xi) {
        return shiBaiXiangYing(
          xiangYing,
          jieGuo.zhuang_tai_ma || 400,
          jieGuo.ti_shi || huoQuFanYi('liaoTian', 'wenJianShengChengShiBai'),
          jieGuo.cuo_wu_ma,
        )
      }
      const duiWaiHuiHuaId = await huoQuJiaoSeBianHao(jiaoSeId)
      return chengGongXiangYing(xiangYing, {
        ...转对外消息(jieGuo.xiao_xi, jiaoSeId, duiWaiHuiHuaId),
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '生成文件失败', { xiang_qing: { cuo_wu: String(cuoWu), ge_shi: geShi } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'wenJianShengChengShiBai'))
    }
  },
)

luYou.post(
  '/会话/:huiHuaId/生图',
  aiQingQiuXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }
    const qingQiuTi = (qingQiu.body || {}) as Record<string, unknown>
    const tiShiCi = typeof qingQiuTi['tiShiCi'] === 'string'
      ? qingQiuTi['tiShiCi']
      : typeof qingQiuTi['ti_shi_ci'] === 'string'
        ? qingQiuTi['ti_shi_ci']
        : ''
    const canKaoMeiTiId = typeof qingQiuTi['canKaoMeiTiId'] === 'string'
      ? qingQiuTi['canKaoMeiTiId']
      : typeof qingQiuTi['can_kao_mei_ti_id'] === 'string'
        ? qingQiuTi['can_kao_mei_ti_id']
        : typeof qingQiuTi['canKaoTuMeiTiId'] === 'string'
          ? qingQiuTi['canKaoTuMeiTiId']
          : ''
    try {
      const jieGuo = await 生成玩家图片消息({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        ti_shi_ci: tiShiCi,
        can_kao_mei_ti_id: canKaoMeiTiId,
      })
      if (!jieGuo.cheng_gong || !jieGuo.xiao_xi) {
        return shiBaiXiangYing(
          xiangYing,
          jieGuo.zhuang_tai_ma || 400,
          jieGuo.ti_shi || huoQuFanYi('liaoTian', 'shengTuShiBai'),
          jieGuo.cuo_wu_ma,
        )
      }
      const duiWaiHuiHuaId = await huoQuJiaoSeBianHao(jiaoSeId)
      return chengGongXiangYing(xiangYing, {
        ...转对外消息(jieGuo.xiao_xi, jiaoSeId, duiWaiHuiHuaId),
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '生图失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'shengTuShiBai'))
    }
  },
)

luYou.post(
  '/会话/:huiHuaId/生成视频',
  aiQingQiuXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }
    const qingQiuTi = (qingQiu.body || {}) as Record<string, unknown>
    const tiShiCi =
      [qingQiuTi['prompt'], qingQiuTi['tiShiCi'], qingQiuTi['ti_shi_ci']].find(
        (xiang) => typeof xiang === 'string',
      ) ?? ''
    const shiChang = qingQiuTi['duration'] ?? qingQiuTi['shiChang'] ?? qingQiuTi['shi_chang_miao']
    const biLi =
      [qingQiuTi['ratio'], qingQiuTi['biLi'], qingQiuTi['bi_li']].find(
        (xiang) => typeof xiang === 'string',
      ) ?? ''
    try {
      const suoYou = await 取角色所有者(jiaoSeId)
      if (!suoYou || suoYou.yong_hu_id !== yongHu.用户ID) {
        return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('liaoTian', 'wuQuanXian'))
      }
      const jieGuo = await tiJiaoShiPinShengCheng({
        yong_hu_id: yongHu.用户ID,
        jiao_se_id: jiaoSeId,
        ti_shi_ci: String(tiShiCi),
        shi_chang_miao: typeof shiChang === 'number' || typeof shiChang === 'string' ? shiChang : null,
        bi_li: String(biLi),
        lai_yuan: 'wanjia',
      })
      if (!jieGuo.cheng_gong) {
        return shiBaiXiangYing(
          xiangYing,
          jieGuo.zhuang_tai_ma || 400,
          jieGuo.ti_shi || huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'),
          jieGuo.cuo_wu_ma,
        )
      }
      xiangYing.status(202)
      return chengGongXiangYing(xiangYing, {
        task_id: jieGuo.task_id,
        zhuang_tai: jieGuo.zhuang_tai || 'PENDING',
      })
    } catch (cuoWu) {
      debug日志.error('消息接口', '生成视频失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('liaoTian', 'shiPinShengChengShiBai'))
    }
  },
)

luYou.get(
  '/会话/:huiHuaId/视频理解',
  liaoTianXianLiu,
  async (qingQiu: RenZhengQingQiu, xiangYing: Response) => {
    const yongHu = qingQiu.yong_hu
    if (!yongHu) {
      return shiBaiXiangYing(xiangYing, 401, huoQuFanYi('tongYong', 'weiShouQuan'))
    }
    const jiaoSeId = await guiYiHuaJiaoSeBiaoShi(qingQiu.params.huiHuaId)
    if (!jiaoSeId) {
      return shiBaiXiangYing(xiangYing, 400, huoQuFanYi('tongYong', 'queShaoCanShu'))
    }
    try {
      const suoYou = await 取角色所有者(jiaoSeId)
      if (!suoYou || suoYou.yong_hu_id !== yongHu.用户ID) {
        return shiBaiXiangYing(xiangYing, 403, huoQuFanYi('liaoTian', 'wuQuanXian'))
      }
      const wenJianMing = typeof qingQiu.query.wenJianMing === 'string' ? String(qingQiu.query.wenJianMing).slice(0, 100) : '视频'
      const qingQiuTi = (qingQiu.body || {}) as Record<string, unknown>
      const meiTiId = typeof qingQiuTi['meiTiId'] === 'string' ? qingQiuTi['meiTiId'] : typeof qingQiuTi['mei_ti_id'] === 'string' ? String(qingQiuTi['mei_ti_id']) : ''
      let sha256: string | null = null
      if (meiTiId && yanZhengUUID(meiTiId)) {
        const meiTiChaXun = await 数据库.query(`SELECT "SHA256" FROM "媒体文件" WHERE "ID" = $1 AND "上传者ID" = $2 LIMIT 1`, [meiTiId, yongHu.用户ID])
        if (meiTiChaXun.rows.length > 0) sha256 = String(meiTiChaXun.rows[0]['SHA256'] || '').toLowerCase()
      }
      const { huoQuHuoJieXiShiPinMiaoShu } = await import('../services/视频理解')
      const jieXi = await huoQuHuoJieXiShiPinMiaoShu(sha256)
      const keDuWenBen = gouJianShiPinKeDuWenBen({ wenJianMing, huaMianMiaoShu: jieXi.huaMianMiaoShu, zhuanXieWenBen: jieXi.zhuanXieWenBen, shiPinZanBuZhiChi: (jieXi.jiangJiZhaiYao || '').includes('暂不支持') })
      return chengGongXiangYing(xiangYing, { keDuWenBen })
    } catch (cuoWu) {
      debug日志.error('消息接口', '视频理解失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
      return shiBaiXiangYing(xiangYing, 500, huoQuFanYi('tongYong', 'fuWuQiNeiBuCuoWu'))
    }
  },
)

export default luYou
