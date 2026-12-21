import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'
import { peiZhi } from '../config'
import { xieRuRiZhi } from './debug日志'

interface GaoJingYouJian {
  biao_ti: string
  nei_rong: string
}

let chuanShuQi: Transporter | null = null
let ceShiFaSongGouZi: ((youJian: GaoJingYouJian) => Promise<boolean>) | null = null

const lengQueBiao = new Map<string, number>()

function huoQuChuanShuQi(): Transporter | null {
  if (chuanShuQi) return chuanShuQi
  const { smtpZhuJi, smtpDuanKou, smtpYongHuMing, smtpMiMa } = peiZhi.gaoJing
  if (!smtpZhuJi) return null
  chuanShuQi = nodemailer.createTransport({
    host: smtpZhuJi,
    port: smtpDuanKou,
    secure: smtpDuanKou === 465,
    auth: smtpYongHuMing ? { user: smtpYongHuMing, pass: smtpMiMa } : undefined,
  })
  return chuanShuQi
}

export async function faSongGaoJing(
  lengQueJian: string,
  biaoTi: string,
  neiRong: string,
  lengQueHaoMiao = 10 * 60 * 1000,
): Promise<boolean> {
  const shangCi = lengQueBiao.get(lengQueJian)
  if (shangCi && Date.now() - shangCi < lengQueHaoMiao) {
    return false
  }
  lengQueBiao.set(lengQueJian, Date.now())

  const shouJianRen = peiZhi.gaoJing.shouJianRenLieBiao
  if (!shouJianRen.length) {
    xieRuRiZhi('warn', '运维告警', `${biaoTi}（GAO_JING_SHOU_JIAN_REN未配置，仅记录日志）`, {
      xiang_qing: { nei_rong: neiRong },
    })
    return false
  }

  if (ceShiFaSongGouZi) {
    try {
      const chengGong = await ceShiFaSongGouZi({ biao_ti: biaoTi, nei_rong: neiRong })
      if (chengGong) {
        xieRuRiZhi('warn', '运维告警', biaoTi, { xiang_qing: { tong_dao: 'email', nei_rong: neiRong } })
      }
      return chengGong
    } catch (cuoWu) {
      xieRuRiZhi('error', '运维告警发送失败', String(cuoWu), { xiang_qing: { biao_ti: biaoTi } })
      return false
    }
  }

  const qi = huoQuChuanShuQi()
  if (!qi) {
    xieRuRiZhi('warn', '运维告警', `${biaoTi}（SMTP_ZHU_JI未配置，仅记录日志）`, {
      xiang_qing: { nei_rong: neiRong },
    })
    return false
  }

  try {
    await qi.sendMail({
      from: peiZhi.gaoJing.faJianRen || peiZhi.gaoJing.smtpYongHuMing,
      to: shouJianRen.join(','),
      subject: `【和我恋爱吧】${biaoTi}`,
      text: neiRong,
    })
    xieRuRiZhi('warn', '运维告警', biaoTi, { xiang_qing: { tong_dao: 'email', nei_rong: neiRong } })
    return true
  } catch (cuoWu) {
    xieRuRiZhi('error', '运维告警发送失败', String(cuoWu), { xiang_qing: { biao_ti: biaoTi } })
    return false
  }
}

let lianXuShiBaiCiShu = 0

function huoQuYuDongNeiRong(ciShu: number, zuiJinCuoWu?: string): string {
  return [
    `AI服务已连续失败${ciShu}次（阈值${peiZhi.aiLianXuShiBaiGaoJingYuZhi}），请尽快检查AI模型服务与网络状况。`,
    zuiJinCuoWu ? `最近一次错误：${zuiJinCuoWu.slice(0, 500)}` : '',
    `时间：${new Date().toISOString()}`,
  ]
    .filter(Boolean)
    .join('\n')
}

export function jiLuAIChengGong(): void {
  lianXuShiBaiCiShu = 0
}

export async function jiLuAIShiBai(cuoWuXinXi?: string): Promise<void> {
  lianXuShiBaiCiShu += 1
  if (lianXuShiBaiCiShu < peiZhi.aiLianXuShiBaiGaoJingYuZhi) return
  await faSongGaoJing(
    'ai_lian_xu_shi_bai',
    `AI连续失败${lianXuShiBaiCiShu}次`,
    huoQuYuDongNeiRong(lianXuShiBaiCiShu, cuoWuXinXi),
  )
}

