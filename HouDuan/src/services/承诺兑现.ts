import { 数据库 } from '../数据库'
import { debug日志 } from '../utils/debug日志'

const RiZhiLeiXing = '承诺兑现'

export async function 提取承诺(
  用户ID: string,
  jiaoSeId: string,
  zuiXinJiaoSeHuiFu: string,
): Promise<void> {
  const wen = String(zuiXinJiaoSeHuiFu || '')
  if (wen.length < 4) return
  const ju = wen.split(/(?<=[。！？!?~])/).filter((d) => d.trim().length > 3)
  for (const danJu of ju) {
    if (!含承诺信号(danJu)) continue
    try {
      const yiCun = await 数据库.query(
        `SELECT 1 FROM "关键事件" WHERE "用户ID" = $1 AND "角色ID" = $2 AND "描述" = $3 LIMIT 1`,
        [用户ID, jiaoSeId, danJu.trim()],
      )
      if ((yiCun.rowCount ?? 0) > 0) continue
      await 数据库.query(
        `INSERT INTO "承诺兑现" ("用户ID", "角色ID", "承诺内容") VALUES ($1, $2, $3)`,
        [用户ID, jiaoSeId, danJu.trim().slice(0, 500)],
      )
      await 数据库.query(
        `INSERT INTO "关键事件" ("用户ID", "角色ID", "事件类型", "描述") VALUES ($1, $2, $3, $4)`,
        [用户ID, jiaoSeId, '承诺', danJu.trim().slice(0, 500)],
      )
      debug日志.info(RiZhiLeiXing, '捕获到承诺', {
        xiang_qing: { jiao_se_id: jiaoSeId, cheng_nuo: danJu.trim().slice(0, 60) },
      })
    } catch (错误) {
      debug日志.warn(RiZhiLeiXing, '承诺落库失败', { xiang_qing: { cuo_wu: String(错误) } })
    }
  }
}

const 承诺信号 = /(明天|周末|下次|以后|回头|改天|到时候|我请你|带你|陪你|给你|帮你说|提醒我|记得|一起去看|一起吃|去看电影|看电影|看风景|吃麦当劳|去吃饭|去旅游|去旅行|去海边|去爬山|去公园|来找你|来找你玩|去找你|去你那|来我这里|过来找我|见面|见面聊|约你|约起来|约饭|旅游|旅行|出游|出去玩)([^。！？!?]{0,40})/
function 含承诺信号(danJu: string): boolean {
  if (!承诺信号.test(danJu)) return false
  if (/不要|别|不想|不会|没法|不能|如果|要是|假设|万一|除非|等.*再|有机会|有空的话|梦见|说梦话|开玩笑|假如|要是能|好想|真想|不如|建议你|你就|你倒是/.test(danJu)) return false
  return true
}

export async function 获取未兑现承诺(用户ID: string, jiaoSeId: string): Promise<string[]> {
  try {
    const jieGuo = await 数据库.query(
      `SELECT "承诺内容" AS "描述" FROM "承诺兑现"
       WHERE "用户ID" = $1 AND "角色ID" = $2 AND "状态" = '未兑现'
       ORDER BY "创建时间" DESC LIMIT 5`,
      [用户ID, jiaoSeId],
    )
    return jieGuo.rows.map((r) => String(r.描述 || ''))
  } catch {
    return []
  }
}

export function 构建承诺注入(weiDuiXian: string[]): string {
  if (weiDuiXian.length === 0) return ''
  const hang = weiDuiXian.slice(0, 3).map((x) => `· ${x}`)
  return [
    '【你之前答应过 TA 的事】',
    ...hang,
    '这些是你说过的。TA 如果问起来，照实接；没问就不必主动全盘交代，自然聊到再说。',
  ].join('\n')
}

export function 构建线下铁律注入(): string {
  return [
    '【线下铁律（每轮生效）】',
    '1. 可以说想见 TA、想 TA，这是情绪；但绝不答应任何线下邀约，不把邀约排成具体计划（时间/地点/行程/门票/班次/路线/预算表），不声称自己在现实某地，不许编造「上次一起…」这类没发生过的事。',
    '2. 被邀约时按你的性格角色内拒绝（「我去不了」「我出不去」「这个我真去不了」），不解释原因，不说「我是 AI」，也不许先应下再当场翻盘找借口收回。',
    '3. TA 自己去玩可以接情绪和细节，但不说自己也在场。',
    '4. 只有本轮上下文里真有【实时联网信息】时才能说「我查了下/搜了下」；否则不许声称查过看过，也不给具体日期、地点、班次、门票这类现实信息。',
  ].join('\n')
}

export async function 获取到期未兑现承诺(用户ID: string, jiaoSeId: string): Promise<string[]> {
  try {
    const jieGuo = await 数据库.query(
      `SELECT "承诺内容" AS "描述" FROM "承诺兑现"
       WHERE "用户ID" = $1 AND "角色ID" = $2 AND "状态" = '未兑现'
         AND "创建时间" < NOW() - INTERVAL '24 hours'
       ORDER BY "创建时间" ASC LIMIT 3`,
      [用户ID, jiaoSeId],
    )
    return jieGuo.rows.map((r) => String(r.描述 || ''))
  } catch {
    return []
  }
}
