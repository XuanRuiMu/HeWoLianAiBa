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

export interface BuShuAnQuanWeiGui {
  leiBie: 'can_liu_lie' | 'que_biao'
  shuoMing: string
  zuDuan: boolean
}

export const BuShuYanGeHuanJingBianLiang = 'BU_SHU_YAN_GE'

export function shiYanGeBuShu(): boolean {
  return (process.env[BuShuYanGeHuanJingBianLiang] ?? '').trim() === '1'
}

let zuiXinBuShuWeiGui: BuShuAnQuanWeiGui[] = []

export function sheZhiBuShuAnQuanWeiGui(weiGui: readonly BuShuAnQuanWeiGui[]): void {
  zuiXinBuShuWeiGui = [...weiGui]
}

export function quBuShuAnQuanBiaoJi(): string[] {
  return zuiXinBuShuWeiGui.map((xiang) => xiang.leiBie)
}

export async function 查找部署安全违规(): Promise<BuShuAnQuanWeiGui[]> {
  const canLiuLie = await 数据库.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = '角色'
        AND column_name = '回复延迟毫秒'
      LIMIT 1`,
  )
  const cheHuiBiao = await 数据库.query(
    `SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = '撤回意图'
        AND table_type = 'BASE TABLE'
      LIMIT 1`,
  )
  const weiGui: BuShuAnQuanWeiGui[] = []
  if (canLiuLie.rows.length > 0) {
    weiGui.push({
      leiBie: 'can_liu_lie',
      zuDuan: shiYanGeBuShu(),
      shuoMing:
        '库内 角色 表仍保留 078 已删除的 回复延迟毫秒 列，旧副本写入会报 42703；请先执行 QianYi 迁移 078/079',
    })
  }
  if (cheHuiBiao.rows.length === 0) {
    weiGui.push({
      leiBie: 'que_biao',
      zuDuan: true,
      shuoMing: '库内缺少 079 建立的 撤回意图 表，撤回墓碑无法登记，已硬删消息可被同幂等键重放；请先执行 QianYi 迁移 078/079',
    })
  }
  return weiGui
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
