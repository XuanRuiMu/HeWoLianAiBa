import type { 数据库客户端 } from '@ranshaozhiyun/zhanghao'

const 项目库删行清单: ReadonlyArray<{ 表名: string; 语句: string }> = [
  {
    表名: '好感度增量统计',
    语句: `DELETE FROM "好感度增量统计" WHERE "角色ID"::text IN (SELECT "ID"::text FROM "角色" WHERE "用户ID" = $1)`,
  },
  {
    表名: '角色日程',
    语句: `DELETE FROM "角色日程" WHERE "角色ID"::text IN (SELECT "ID"::text FROM "角色" WHERE "用户ID" = $1)`,
  },
  { 表名: '承诺兑现', 语句: `DELETE FROM "承诺兑现" WHERE "用户ID" = $1` },
  { 表名: '主动关怀排期', 语句: `DELETE FROM "主动关怀排期" WHERE "用户ID" = $1` },
  {
    表名: '群消息',
    语句: `DELETE FROM "群消息" WHERE "发送者用户ID" = $1 OR "群ID" IN (SELECT "ID" FROM "群" WHERE "群主ID" = $1)`,
  },
  { 表名: '群公告确认', 语句: `DELETE FROM "群公告确认" WHERE "用户ID" = $1` },
  { 表名: '群公告', 语句: `DELETE FROM "群公告" WHERE "发布者ID" = $1` },
  { 表名: '群加入申请', 语句: `DELETE FROM "群加入申请" WHERE "申请者ID" = $1 OR "邀请人ID" = $1` },
  { 表名: '群黑名单', 语句: `DELETE FROM "群黑名单" WHERE "用户ID" = $1 OR "操作者ID" = $1` },
  {
    表名: '群AI设置',
    语句: `DELETE FROM "群AI设置" WHERE "角色ID" IN (SELECT "ID" FROM "角色" WHERE "用户ID" = $1)`,
  },
  {
    表名: '群AI调用计数',
    语句: `DELETE FROM "群AI调用计数" WHERE "群ID" IN (SELECT "ID" FROM "群" WHERE "群主ID" = $1)`,
  },
  {
    表名: '群面对面口令',
    语句: `DELETE FROM "群面对面口令" WHERE "创建者ID" = $1 OR "群ID" IN (SELECT "ID" FROM "群" WHERE "群主ID" = $1)`,
  },
  {
    表名: '群成员',
    语句: `DELETE FROM "群成员" WHERE "用户ID" = $1 OR "角色归属用户ID" = $1 OR "邀请人ID" = $1`,
  },
  { 表名: '群', 语句: `DELETE FROM "群" WHERE "群主ID" = $1` },
  { 表名: '通知偏好', 语句: `DELETE FROM "通知偏好" WHERE "用户ID" = $1` },
  { 表名: '角色', 语句: `DELETE FROM "角色" WHERE "用户ID" = $1` },
  { 表名: '消息', 语句: `DELETE FROM "消息" WHERE "用户ID" = $1` },
  {
    表名: '好友申请验证',
    语句: `DELETE FROM "好友申请验证" WHERE "申请ID" IN (SELECT "ID" FROM "好友申请" WHERE "申请者ID" = $1 OR "接收者ID" = $1)`,
  },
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

async function 表存在(keHuDuan: 数据库客户端, 表名: string): Promise<boolean> {
  const jieGuo = await keHuDuan.query(`SELECT to_regclass($1) IS NOT NULL AS "存在"`, [`public."${表名}"`])
  return jieGuo.rows[0]?.['存在'] === true
}

export async function 清理注销项目数据(keHuDuan: 数据库客户端, 用户ID: string): Promise<void> {
  if (await 表存在(keHuDuan, '审计日志')) {
    await keHuDuan.query(`UPDATE "审计日志" SET "用户ID" = NULL, "IP" = '' WHERE "用户ID" = $1`, [用户ID])
  }
  for (const { 表名, 语句 } of 项目库删行清单) {
    if (!(await 表存在(keHuDuan, 表名))) continue
    await keHuDuan.query(语句, [用户ID])
  }
}
