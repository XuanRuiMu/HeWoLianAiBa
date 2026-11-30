import { 数据库 } from './数据库'
import { BiXuJieGou } from './config/必需结构'

export interface QueShiJieGou {
  biao: string
  lie: string
  laiYuanQianYi: string
}

export async function 查找缺失结构(): Promise<QueShiJieGou[]> {
  if (BiXuJieGou.length === 0) return []
  const 表清单 = BiXuJieGou.map((xiang) => xiang.biao)
  const 列清单 = BiXuJieGou.map((xiang) => xiang.lie)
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
  return BiXuJieGou.filter((xiang) => !yiYou.has(`${xiang.biao}.${xiang.lie}`))
}
