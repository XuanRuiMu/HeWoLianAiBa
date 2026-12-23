-- 083 通知重构与未读（R10 + R20）
--
-- 1) "通知" 增加四列：类型（默认 xiTongGongGao，兼容历史通知）、目标ID（点击跳转目标：好友/角色公开编号/反馈ID等）、
--    对象类型（ai / haoYou）与对象ID（角色ID / 用户ID），供按对象三态过滤与通知中心分组跳转。
-- 2) 新表 "通知偏好"：每用户每对象一行三态（genSui 跟随默认 / qiangZhiKai 强制开 / qiangZhiGuan 强制关）。
--    重要/需行动类默认开（好友申请、申请结果、系统公告、账号安全、反馈结果、群邀请/@我），
--    消息类默认关（好友消息、AI消息、群消息）；对象三态优先于类型默认。
-- 3) 索引：接收者+类型+创建时间，支撑通知中心按类型筛选与未读计数。
-- 幂等：ADD COLUMN IF NOT EXISTS / CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS，重复执行空操作。
-- 无 DOWN：与 032/033/035/037/038/076/079/081 同族，撤销只能人工 DROP TABLE / DROP COLUMN（会丢通知偏好与类型）。

ALTER TABLE "通知" ADD COLUMN IF NOT EXISTS "类型" VARCHAR(32) NOT NULL DEFAULT 'xiTongGongGao';
ALTER TABLE "通知" ADD COLUMN IF NOT EXISTS "目标ID" VARCHAR(64);
ALTER TABLE "通知" ADD COLUMN IF NOT EXISTS "对象类型" VARCHAR(16);
ALTER TABLE "通知" ADD COLUMN IF NOT EXISTS "对象ID" UUID;

CREATE INDEX IF NOT EXISTS "通知_接收者_类型_idx"
  ON "通知" ("接收者ID", "类型", "创建时间" DESC);

CREATE TABLE IF NOT EXISTS "通知偏好" (
    "用户ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "对象类型" VARCHAR(16) NOT NULL,
    "对象ID" UUID NOT NULL,
    "状态" VARCHAR(16) NOT NULL DEFAULT 'genSui',
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "通知偏好_pkey" PRIMARY KEY ("用户ID", "对象类型", "对象ID"),
    CONSTRAINT "通知偏好_对象类型合法" CHECK ("对象类型" IN ('ai', 'haoYou')),
    CONSTRAINT "通知偏好_状态合法" CHECK ("状态" IN ('genSui', 'qiangZhiKai', 'qiangZhiGuan'))
);

COMMENT ON COLUMN "通知"."类型" IS '通知类型：haoYouShenQing/haoYouShenQingJieGuo/xiTongGongGao/zhangHaoAnQuan/fanKuiJieGuo/qunYaoQing/qunTiJi/haoYouXiaoXi/aiXiaoXi/qunXiaoXi';
COMMENT ON COLUMN "通知"."目标ID" IS '点击通知的跳转目标：好友用户ID、角色公开编号、反馈ID等';
COMMENT ON COLUMN "通知"."对象类型" IS '通知归属对象类型：ai 角色 / haoYou 好友；为空表示不参与对象三态';
COMMENT ON COLUMN "通知"."对象ID" IS '通知归属对象ID：角色ID 或 好友用户ID';
COMMENT ON TABLE "通知偏好" IS '通知偏好：按对象设置三态（genSui 跟随默认 / qiangZhiKai 强制开 / qiangZhiGuan 强制关）';
