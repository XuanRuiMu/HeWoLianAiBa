import * as fs from 'fs/promises'
import * as path from 'path'
import { debug日志 } from '../utils/debug日志'

interface CiKuLeiBie {
  miaoShu: string
  ciTiao: string[]
  ceShiYangBen: string[]
}

interface CiKuBanBen {
  banBen: string
  gengXinShiJian: string
  leiBie: Record<string, CiKuLeiBie>
}

let huanCunCiKu: CiKuBanBen | null = null
let huanCunShiJian = 0
const HuanCunGengXinJianGe = 60 * 1000

const CiKuMuLu = path.resolve(__dirname, '../config/审核词库')

export function huoQuCiKuMuLu(): string {
  return CiKuMuLu
}

export async function jiaZaiZuiXinCiKu(qiangZhiShuaXin = false): Promise<CiKuBanBen> {
  const xianZai = Date.now()
  if (!qiangZhiShuaXin && huanCunCiKu && xianZai - huanCunShiJian < HuanCunGengXinJianGe) {
    return huanCunCiKu
  }

  try {
    const wenJianLieBiao = await fs.readdir(CiKuMuLu)
    const banBenWenJian = wenJianLieBiao
      .filter((wenJian) => wenJian.endsWith('.json') && wenJian.startsWith('v'))
      .sort((a, b) => {
        const banBenA = parseInt(a.replace('v', '').replace('.json', ''), 10)
        const banBenB = parseInt(b.replace('v', '').replace('.json', ''), 10)
        return banBenB - banBenA
      })

    if (banBenWenJian.length === 0) {
      throw new Error('未找到任何版本化词库文件')
    }

    const zuiXinWenJian = banBenWenJian[0]
    const wenJingLuJing = path.join(CiKuMuLu, zuiXinWenJian)
    const wenJianNeiRong = await fs.readFile(wenJingLuJing, 'utf-8')
    const ciKu = JSON.parse(wenJianNeiRong) as CiKuBanBen

    huanCunCiKu = ciKu
    huanCunShiJian = xianZai

    debug日志.info('审核词库', '已加载最新版本词库', { xiang_qing: { ban_ben: ciKu.banBen, wen_jian: zuiXinWenJian } })
    return ciKu
  } catch (cuoWu) {
    debug日志.error('审核词库', '加载词库失败', { xiang_qing: { cuo_wu: String(cuoWu) } })
    throw cuoWu
  }
}

export function saoMiaoNeiRong(neiRong: string, ciKu: CiKuBanBen): { weiGui: boolean; leiBie?: string; mingZhongCi?: string } {
  const xiaoXieNeiRong = neiRong.toLowerCase()

  for (const [leiBie, leiBieShuJu] of Object.entries(ciKu.leiBie)) {
    for (const ci of leiBieShuJu.ciTiao) {
      if (ci.length > 0 && xiaoXieNeiRong.includes(ci.toLowerCase())) {
        return { weiGui: true, leiBie, mingZhongCi: ci }
      }
    }
  }

  return { weiGui: false }
}

function qingChuHuanCunNeiBu(): void {
  huanCunCiKu = null
  huanCunShiJian = 0
}

export {qingChuHuanCunNeiBu as chongZhiCiKuHuanCun}