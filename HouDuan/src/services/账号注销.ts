import { 数据库 } from '../数据库'
import { redis } from '../redis'
import { huoQuFanYi } from '../config/translations'
import { huoQuBenDiLuJing, cheXiaoYongHuMeiTiQianMing } from './媒体存储'
import fs from 'fs'
import { yanZhengLingPai, xieRuCheXiaoShiJianCuo, cheXiaoYongHuSuoYouRefreshToken } from '../utils/jwt'
import { shanChuYanZhengMa } from './短信'
import { jiLuShenJiRiZhi } from './审计日志'
import { debug日志 } from '../utils/debug日志'

const 账号库删行清单: ReadonlyArray<{ 表名: string; 语句: string }> = [
  { 表名: '好友申请', 语句: `DELETE FROM "好友申请" WHERE "申请者ID" = $1 OR "接收者ID" = $1` },
  { 表名: '账号封禁', 语句: `DELETE FROM "账号封禁" WHERE "用户ID" = $1` },
  { 表名: '协议留痕', 语句: `DELETE FROM "协议留痕" WHERE "用户ID" = $1` },
  { 表名: '账号公开设置', 语句: `DELETE FROM "账号公开设置" WHERE "用户ID" = $1` },
]

interface ShuJuKuKeHuDuan {
  query: (wen: string, can?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>>; rowCount?: number | null }>
  release: () => void
}

async function 表存在(keHuDuan: ShuJuKuKeHuDuan, 表名: string): Promise<boolean> {
  const jieGuo = await keHuDuan.query(`SELECT to_regclass($1) IS NOT NULL AS "存在"`, [`public."${表名}"`])
  return jieGuo.rows[0]?.['存在'] === true
}

async function 收集待删媒体(用户ID: string): Promise<string[]> {
  const daiShanWenJian: string[] = []
  const meiTiJieGuo = await 数据库.query(
    `SELECT "SHA256" FROM "媒体文件" WHERE "上传者ID" = $1`,
    [用户ID],
  )
  for (const row of meiTiJieGuo.rows) {
    const sha256 = String(row.SHA256)
    const yinYongJieGuo = await 数据库.query(
      `SELECT 1 FROM "媒体文件" WHERE "SHA256" = $1 AND "上传者ID" <> $2 LIMIT 1`,
      [sha256, 用户ID],
    )
    if (yinYongJieGuo.rows.length > 0) {
      continue
    }
    const benDiLuJing = huoQuBenDiLuJing(sha256)
    if (benDiLuJing) {
      daiShanWenJian.push(benDiLuJing)
    }
  }
  return daiShanWenJian
}

const 项目库删行清单: ReadonlyArray<{ 表名: string; 语句: string }> = [
  {
    表名: '好感度增量统计',
    语句: `DELETE FROM "好感度增量统计" WHERE "角色ID"::text IN (SELECT "ID"::text FROM "角色" WHERE "用户ID" = $1)`,
  },
  { 表名: '角色', 语句: `DELETE FROM "角色" WHERE "用户ID" = $1` },
  { 表名: '消息', 语句: `DELETE FROM "消息" WHERE "用户ID" = $1` },
  { 表名: '好友消息', 语句: `DELETE FROM "好友消息" WHERE "发送者ID" = $1 OR "接收者ID" = $1` },
  { 表名: '通知', 语句: `DELETE FROM "通知" WHERE "发送者ID" = $1 OR "接收者ID" = $1` },
  { 表名: '用户表情', 语句: `DELETE FROM "用户表情" WHERE "用户ID" = $1` },
  { 表名: '用户人设', 语句: `DELETE FROM "用户人设" WHERE "用户ID" = $1` },
  { 表名: '用户恋爱资料', 语句: `DELETE FROM "用户恋爱资料" WHERE "用户ID" = $1` },
  { 表名: '用户设置', 语句: `DELETE FROM "用户设置" WHERE "用户ID" = $1` },
  { 表名: '战绩分类', 语句: `DELETE FROM "战绩分类" WHERE "用户ID" = $1` },
  { 表名: '挑战积分', 语句: `DELETE FROM "挑战积分" WHERE "用户ID" = $1` },
  { 表名: '挑战对局', 语句: `DELETE FROM "挑战对局" WHERE "用户ID" = $1` },
  { 表名: '意见反馈', 语句: `DELETE FROM "意见反馈" WHERE "用户ID" = $1` },
  { 表名: '用户编号', 语句: `DELETE FROM "用户编号" WHERE "ID" = $1` },
  { 表名: '游戏用户编号', 语句: `DELETE FROM "游戏用户编号" WHERE "ID" = $1` },
]

async function 清理项目库(keHuDuan: ShuJuKuKeHuDuan, 用户ID: string): Promise<void> {
  for (const { 表名, 语句 } of 项目库删行清单) {
    if (!(await 表存在(keHuDuan, 表名))) continue
    await keHuDuan.query(语句, [用户ID])
  }
}

async function 匿名化审计日志(keHuDuan: ShuJuKuKeHuDuan, 用户ID: string): Promise<void> {
  if (!(await 表存在(keHuDuan, '审计日志'))) return
  await keHuDuan.query(`UPDATE "审计日志" SET "用户ID" = NULL, "IP" = '' WHERE "用户ID" = $1`, [用户ID])
}

async function 撤销登录态并清验证码(
  yong_hu_id: string,
  ling_pai: string,
  shouJiHao: string,
): Promise<void> {
  const 步骤: Array<{ 名称: string; 执行: () => Promise<unknown> }> = [
    { 名称: '撤销刷新令牌', 执行: () => cheXiaoYongHuSuoYouRefreshToken(yong_hu_id) },
    {
      名称: '拉黑当前令牌',
      执行: async () => {
        const zaiHe = yanZhengLingPai(ling_pai)
        if (!zaiHe.jti || !zaiHe.exp) return
        const guoQiMiao = Math.floor((zaiHe.exp * 1000 - Date.now()) / 1000)
        if (guoQiMiao <= 0) return
        await redis.set(`jwt_blacklist:${zaiHe.jti}`, '1', 'EX', guoQiMiao)
      },
    },
    { 名称: '写撤销时间戳', 执行: () => xieRuCheXiaoShiJianCuo(yong_hu_id) },
    { 名称: '吊销媒体签名', 执行: () => cheXiaoYongHuMeiTiQianMing(yong_hu_id) },
    { 名称: '清登录失败计数', 执行: () => redis.del(`deng_lu_shi_bai:${shouJiHao}`) },
    { 名称: '清验证码', 执行: () => shanChuYanZhengMa(shouJiHao) },
    { 名称: '清发送间隔', 执行: () => redis.del(`fa_song_jian_ge:${shouJiHao}`) },
  ]
  for (const 一步 of 步骤) {
    try {
      await 一步.执行()
    } catch (cuoWu) {
      debug日志.warn('账号注销', '注销后遗留清理失败，账号数据已清空，不再回滚', {
        xiang_qing: { bu_zhou: 一步.名称, yong_hu_id, cuo_wu: String(cuoWu).slice(0, 200) },
      })
    }
  }
}

async function 清理账号库(
  keHuDuan: ShuJuKuKeHuDuan,
  用户ID: string,
  注销标记: string,
): Promise<void> {
  for (const { 表名, 语句 } of 账号库删行清单) {
    if (!(await 表存在(keHuDuan, 表名))) continue
    await keHuDuan.query(语句, [用户ID])
  }
  if (await 表存在(keHuDuan, '账号权限')) {
    await keHuDuan.query(`DELETE FROM "账号权限" WHERE "用户ID" = $1`, [用户ID])
  }
  if (!(await 表存在(keHuDuan, '用户'))) return
  await keHuDuan.query(
    `UPDATE "用户" SET
       "手机号" = $2,
       "用户名" = $3,
       "密码哈希" = NULL,
       "昵称" = NULL,
       "管理员" = FALSE,
       "头像" = NULL,
       "生日" = NULL,
       "签名" = NULL,
       "签名白名单" = '{}'::uuid[],
       "更新时间" = NOW()
     WHERE "ID" = $1`,
    [用户ID, 注销标记, 注销标记],
  )
}

export async function zhuXiaoYongHu(
  yong_hu_id: string,
  ling_pai: string,
  ip: string,
): Promise<{ cheng_gong: boolean; ti_shi?: string }> {
  const yongHu = await 数据库.query(`SELECT * FROM "用户完整资料" WHERE "ID" = $1 LIMIT 1`, [yong_hu_id])
  if (yongHu.rows.length === 0) {
    return { cheng_gong: false, ti_shi: huoQuFanYi('tongYong', 'ziYuanBuCunZai') }
  }

  const yongHuXinXi = yongHu.rows[0]
  const shouJiHao = String(yongHuXinXi.手机号)
  const zhuXiaoBiaoJi = `注销_${yong_hu_id.slice(0, 8)}`
  const daiShanWenJian = await 收集待删媒体(yong_hu_id)

  const keHuDuan = (await 数据库.connect()) as unknown as ShuJuKuKeHuDuan
  try {
    await keHuDuan.query('BEGIN')
    await 清理项目库(keHuDuan, yong_hu_id)
    await 匿名化审计日志(keHuDuan, yong_hu_id)
    await 清理账号库(keHuDuan, yong_hu_id, zhuXiaoBiaoJi)
    await keHuDuan.query('COMMIT')
  } catch (cuoWu) {
    await keHuDuan.query('ROLLBACK').catch(() => undefined)
    keHuDuan.release()
    debug日志.error('账号注销', '注销事务失败，已回滚，可重试续跑', {
      xiang_qing: { yong_hu_id, cuo_wu: String(cuoWu).slice(0, 300) },
    })
    throw cuoWu
  }
  keHuDuan.release()

  await jiLuShenJiRiZhi({
    yong_hu_id,
    ip,
    shi_jian_lei_xing: huoQuFanYi('shenJi', 'zhuXiaoYongHu'),
    xiang_qing: { yong_hu_id },
    lei_xing: '安全',
  }).catch(() => undefined)

  for (const benDiLuJing of daiShanWenJian) {
    try {
      await fs.promises.unlink(benDiLuJing)
    } catch {
      // 文件不存在或已被并发清理，忽略
    }
  }

  await 撤销登录态并清验证码(yong_hu_id, ling_pai, shouJiHao)

  try {
    const { huoQuIo } = await import('../socket/io')
    const io = huoQuIo()
    if (io) {
      const sockets = await io.in(yong_hu_id).fetchSockets()
      for (const socket of sockets) {
        try {
          socket.disconnect(true)
        } catch {
          // 忽略单连接断开失败
        }
      }
    }
  } catch {
    // 踢线失败不阻断注销
  }

  return { cheng_gong: true, ti_shi: huoQuFanYi('renZheng', 'zhuXiaoChengGong') }
}
