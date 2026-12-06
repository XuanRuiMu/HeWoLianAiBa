import { 数据库 } from './数据库'
import { BiXuJieGou, 拆分后必需结构, type BiXuLie } from './config/必需结构'

export interface QueShiJieGou {
  biao: string
  lie: string
  laiYuanQianYi: string
}

async function 查缺失(清单: ReadonlyArray<BiXuLie>): Promise<QueShiJieGou[]> {
  if (清单.length === 0) return []
  const 表清单 = 清单.map((xiang) => xiang.biao)
  const 列清单 = 清单.map((xiang) => xiang.lie)
  const jieGuo = await 数据库.query(
    `SELECT c.table_name AS biao, c.column_name AS lie
       FROM information_schema.columns c
      WHERE c.table_schema = 'public'
        AND (c.table_name, c.column_name) IN (
          SELECT * FROM unnest($1::text[], $2::text[])
        )`,
    [表清单, 列清单],
  )
  const yiYou = new Set(
    jieGuo.rows.map((hang: { biao: string; lie: string }) => `${hang.biao}.${hang.lie}`),
  )
  return 清单.filter((xiang) => !yiYou.has(`${xiang.biao}.${xiang.lie}`))
}

export async function 查找缺失结构(): Promise<QueShiJieGou[]> {
  return 查缺失(BiXuJieGou)
}

export async function 查找缺失拆分结构(): Promise<QueShiJieGou[]> {
  return 查缺失(拆分后必需结构)
}

async function 补镜像行(语句: string): Promise<number> {
  try {
    const jieGuo = await 数据库.query(语句)
    return jieGuo.rowCount || 0
  } catch (cuoWu) {
    const daiMa = (cuoWu as { code?: string }).code
    if (daiMa !== '42P01') throw cuoWu
    return 0
  }
}

export async function 修复账号镜像(): Promise<number> {
  const 项目补 = await 补镜像行(
    `INSERT INTO "用户编号" ("ID")
     SELECT u."ID" FROM "用户" u
      WHERE u."手机号" NOT LIKE '注销\\_%'
        AND NOT EXISTS (SELECT 1 FROM "用户编号" m WHERE m."ID" = u."ID")`,
  )
  const 游戏补 = await 补镜像行(
    `INSERT INTO "游戏用户编号" ("ID")
     SELECT m."ID" FROM "用户编号" m
      JOIN "用户" u ON u."ID" = m."ID"
      WHERE u."手机号" NOT LIKE '注销\\_%'
        AND NOT EXISTS (SELECT 1 FROM "游戏用户编号" g WHERE g."ID" = m."ID")`,
  )
  return 项目补 + 游戏补
}
