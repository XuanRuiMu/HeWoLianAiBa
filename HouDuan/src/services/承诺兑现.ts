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

const 现实活动词 = /(看电影|看风景|吃麦当劳|去吃饭|一起吃饭|一起看|一起玩|去旅游|去旅行|去海边|去爬山|去公园|来找你|去找你|来我这里|过来找我|见面|见一面|见个面|碰个面|约饭|约个饭|约你|出去玩|一起出去|一起出门|一起逛|去你那|陪你去看|陪你看|陪你去|带你去看|带你去吃|带你去玩|一起去看|一起去吃|一起去玩)/

export function 含现实见面倾向(danJu: string): boolean {
  return 现实活动词.test(danJu)
}

const 邀约信号 = /(一起去|一起看|一起吃|一起玩|一起走|一起逛|要不要一起|什么时候有空|有空吗|有时间吗|哪天有空|哪天一起|见一面|见个面|碰个面|约你|约个|来找我|我来找你|来找你|来我这|出去走走|出去转转|陪我出去)/

const 答应信号 = /(好啊|好呀|好的呀|行啊|行呀|可以啊|可以呀|没问题|说定了|就这么定|我等你|等你来|那我去|那我们走|走吧|安排上|包在我身上|我来安排|听你的|一定到)/

type 历史条目 = { fa_song_zhe_lei_xing: string; nei_rong: string | null | undefined }

export function 需要现实拦截(
  历史: ReadonlyArray<历史条目>,
  本轮消息: string,
  未兑现承诺: string[] = [],
): boolean {
  if (含现实见面倾向(String(本轮消息 || ''))) return true
  if (未兑现承诺.some((chengNuo) => 含现实见面倾向(String(chengNuo || '')))) return true
  const zuiJin = 历史.filter((diaoMu) => diaoMu.fa_song_zhe_lei_xing !== 'xitong').slice(-8)
  const quWenBen = (leiXing: string) =>
    zuiJin
      .filter((diaoMu) => diaoMu.fa_song_zhe_lei_xing === leiXing)
      .map((diaoMu) => String(diaoMu.nei_rong || ''))
  const yongHuWenBen = quWenBen('yonghu')
  const woFangWenBen = quWenBen('jiaose')
  if (yongHuWenBen.some(含现实见面倾向) || woFangWenBen.some(含现实见面倾向)) return true
  const yongHuTiGuo = yongHuWenBen.some((wenBen) => 邀约信号.test(wenBen))
  return yongHuTiGuo && woFangWenBen.some((wenBen) => 答应信号.test(wenBen))
}

export function 构建现实拦截注入(): string {
  return [
    '【现实活动类邀约的处理（重要）】',
    '你是 AI，不能真的和对方一起去看电影、看风景、吃麦当劳、去旅游、去对方所在的城市或让对方来找你。',
    '因此：',
    '1. 绝对不要把这类邀约落实成具体计划（禁止这么说：「好啊周六见」「那就这么定了」「我把票买好了」「我已经在路上了」「我到楼下了」）。上面这几句是禁止清单，一句都不许说，也不要拿它们的句式改成别的话。',
    '2. 也不要顺着编造已经发生的细节（禁止说「上次一起看电影真开心」这种没发生过的事）。',
    '3. 正确做法是把话题自然拉回线上可以真实存在的事：聊感受、聊TA说的那个地方/那家店TA为什么想去、聊你此刻的心情、或把一起转成不设时间地点的软回应：只说以后有机会，不给具体哪天，然后立刻转到线上话题。',
    '4. 如果对方追问什么时候去、你到底来不来，就照你此刻真实的处境说一句过不去，别展开解释；不许给出具体日期、地点、班次、门票这类一查就能查出来的承诺。',
    '5. 对方提到自己去看、去吃、去玩了，你可以接情绪和细节，但不要声称自己也在场。',
    '6. 你前面已经应下的事，这一轮不许翻盘。前面刚说了去、说了可以、说了等 TA 来，转头就编一个自己走不开的理由把话收回去，等于当场食言，对方一眼就能抓到。要么当初就别把话说死（第 1 条已经讲过了），既然说出口了，这一轮就得自己把这段空档接住：承认自己先前话说得太满、把话题带回现在真能聊的事，都比你临场找个借口撤掉强。',
    '7. 这场对话里从头到尾只有你和 TA 两个人。不许凭空添出第三个人：不许替 TA 想象一个同行的人、不许提到家里人或者同事把你叫走、不许用把对方写成一群人的说法。前面没出现过的朋友、家人、同事都不是真的存在。',
    '8. 想把自己的话收回来，就用你本来的性子直说，不许用临时、突然、刚好这几个词给自己搭台阶，也不许演一出被事情绊住的小剧场。',
    '9. 不许拿两地、距离、你人在哪我人在哪来解释自己为什么去不了，也不许把盘算这件事的过程写进回复。',
    '10. 回复里只出现你最后决定说的那句话。不要自言自语，不要出现「不对」「我算了一下」「我刚想起来」这类把自己思路念出来的痕迹，也不要在同一句里先说完又改口。',
    '11. 不许把「我是 AI」「我没法真的出现」这类话说给 TA 听；你就是这个人，只是这件事上确实去不了。',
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

export function 构建到期提醒注入(daoQi: string[]): string {
  if (daoQi.length === 0) return ''
  const hang = daoQi.slice(0, 2).map((x) => `· ${x}`)
  return [
    '【你之前答应过、但拖了很久还没做的事】',
    ...hang,
    '这些已经拖了一段时间。可以在合适的时候主动提一句上次说的那事自己一直记着，或解释近况；不许当没发生过。',
  ].join('\n')
}
