import fs from 'node:fs'
import path from 'node:path'
import { 数据库 } from '../src/数据库'
import { MeiTiPeiZhi } from '../src/config/媒体配置'
import { 读取图片尺寸 } from '../src/utils/图片尺寸'

const Sha256GeShi = /^[0-9a-f]{64}$/

async function 列媒体文件(muLu: string): Promise<string[]> {
  const jieGuo: string[] = []
  let xiangMu
  try {
    xiangMu = await fs.promises.readdir(muLu, { withFileTypes: true })
  } catch {
    return jieGuo
  }
  for (const xiang of xiangMu) {
    const quanLuJing = path.join(muLu, xiang.name)
    if (xiang.isDirectory()) {
      if (xiang.name === 'tmp') continue
      jieGuo.push(...(await 列媒体文件(quanLuJing)))
      continue
    }
    if (Sha256GeShi.test(xiang.name)) jieGuo.push(quanLuJing)
  }
  return jieGuo
}

async function main(): Promise<void> {
  const genMuLu = MeiTiPeiZhi.cunChuGenMuLu
  const wenJianLieBiao = await 列媒体文件(genMuLu)
  console.log(`扫描目录：${genMuLu}`)
  console.log(`命中媒体文件：${wenJianLieBiao.length} 个\n`)

  let xiRu = 0
  let yiZhi = 0
  let wuHang = 0
  let tiaoGuo = 0

  for (const wenJian of wenJianLieBiao.sort()) {
    const sha256 = path.basename(wenJian)
    const chaXun = await 数据库.query(
      `SELECT "MIME", "类别", "宽", "高" FROM "媒体文件" WHERE "SHA256" = $1 LIMIT 1`,
      [sha256],
    )
    if (chaXun.rows.length === 0) {
      wuHang += 1
      console.log(`[无库行] ${sha256}`)
      continue
    }
    const hang = chaXun.rows[0] as Record<string, unknown>
    const chiCun = await 读取图片尺寸(wenJian)
    if (!chiCun) {
      tiaoGuo += 1
      console.log(
        `[跳过] ${sha256} 类别=${String(hang.类别)} MIME=${String(hang.MIME)} 非受支持图片或尺寸不可解析`,
      )
      continue
    }
    if (hang.宽 === chiCun.宽 && hang.高 === chiCun.高) {
      yiZhi += 1
      console.log(`[已一致] ${sha256} ${chiCun.宽}x${chiCun.高}`)
      continue
    }
    const gengXin = await 数据库.query(
      `UPDATE "媒体文件" SET "宽" = $2, "高" = $3
        WHERE "SHA256" = $1 AND ("宽" IS DISTINCT FROM $2 OR "高" IS DISTINCT FROM $3)`,
      [sha256, chiCun.宽, chiCun.高],
    )
    if ((gengXin.rowCount ?? 0) > 0) xiRu += 1
    else yiZhi += 1
    console.log(
      `[回填] ${sha256} 类别=${String(hang.类别)} MIME=${String(hang.MIME)} ` +
        `${hang.宽 ?? '空'}x${hang.高 ?? '空'} -> ${chiCun.宽}x${chiCun.高} 更新${gengXin.rowCount ?? 0}行`,
    )
  }

  console.log(`\n汇总：回填 ${xiRu}，已一致 ${yiZhi}，非图片跳过 ${tiaoGuo}，库内无行 ${wuHang}`)
}

main()
  .catch((cuoWu) => {
    console.error(cuoWu)
    process.exitCode = 1
  })
  .finally(() => {
    数据库.end().catch(() => undefined)
  })
