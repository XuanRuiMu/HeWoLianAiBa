-- 070 主动关怀排期表。
--
-- 背景：主动关怀此前把排期挂在 Redis 定时器上（进程内存 setTimeout），重启即丢；
--       而排期锁留在 Redis 里，重启后仍在锁期内，巡检想重排会被自己挡住，不会自愈。
--       本迁移把排期落成一张表：写表即排期，巡检读表取到期行，重启后照常补发。
--
-- 语义：
--   · "状态" = 待发 → 已发 / 已放弃；同一对（用户ID, 角色ID）同时只允许有一条待发，
--     由部分唯一索引进库兜底，替代原来的「排期锁」。
--   · "断点类型" 记录上一轮断在哪儿（jiaoSeWenJuWeiDa / wanJiaQingXuJu / mingQueShouWei / wu），
--     发送时按它注入不同反应，不是单纯按「断了多久」。
--   · "降级试探" 标记这条是否是「已读不回」冷却满 7 天后的那一次低强度试探。
--   · "来源" 固定写主动关怀，和用户自己聊出来的消息区分开。
--
-- 同时给 "消息" 补一列 "来源"：主动关怀发出去的消息必须能在库里认出「这是主动发的」，
-- 而不是靠标题或时间反推。
--
-- 幂等：全部 IF NOT EXISTS，重复执行不报错、不重复建列。

BEGIN;

CREATE TABLE IF NOT EXISTS "主动关怀排期" (
  "ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "用户ID" UUID NOT NULL,
  "角色ID" UUID NOT NULL,
  "计划发送时间" TIMESTAMPTZ NOT NULL,
  "状态" VARCHAR(16) NOT NULL DEFAULT '待发',
  "断点类型" VARCHAR(32) NOT NULL DEFAULT 'wu',
  "静默毫秒" BIGINT NOT NULL DEFAULT 0,
  "时区" VARCHAR(64) NOT NULL DEFAULT 'Asia/Shanghai',
  "降级试探" BOOLEAN NOT NULL DEFAULT FALSE,
  "来源" VARCHAR(32) NOT NULL DEFAULT '主动关怀',
  "尝试次数" INTEGER NOT NULL DEFAULT 0,
  "失败原因" TEXT,
  "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "完成时间" TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS "主动关怀排期_待发唯一"
  ON "主动关怀排期" ("用户ID", "角色ID") WHERE "状态" = '待发';

CREATE INDEX IF NOT EXISTS "主动关怀排期_状态计划"
  ON "主动关怀排期" ("状态", "计划发送时间");

COMMENT ON TABLE "主动关怀排期" IS '主动关怀的排期账：写表即排期，巡检按 状态=待发 且 计划发送时间<=now 取行发送，重启不丢';
COMMENT ON COLUMN "主动关怀排期"."断点类型" IS '上一轮断点：jiaoSeWenJuWeiDa=角色问句没被答，wanJiaQingXuJu=玩家情绪句，mingQueShouWei=明确收尾，wu=无特别断点';
COMMENT ON COLUMN "主动关怀排期"."降级试探" IS '已读不回冷却满 7 天后允许的那一次低强度试探，发送时按降级语气生成';
COMMENT ON COLUMN "主动关怀排期"."来源" IS '固定为主动关怀，和玩家自己聊出来的消息区分';

ALTER TABLE "消息" ADD COLUMN IF NOT EXISTS "来源" VARCHAR(32);

COMMENT ON COLUMN "消息"."来源" IS '消息来源：NULL=聊天产出，主动关怀=系统按排期主动发出的关心';

COMMIT;
