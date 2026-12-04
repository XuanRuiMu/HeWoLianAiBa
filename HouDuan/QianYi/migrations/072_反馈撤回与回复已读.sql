ALTER TABLE "意见反馈" DROP CONSTRAINT IF EXISTS "意见反馈_状态枚举";
ALTER TABLE "意见反馈" ADD CONSTRAINT "意见反馈_状态枚举"
  CHECK ("状态" IN ('xinJian', 'chuLiZhong', 'yiJieJue', 'yiJuJue', 'yiCheHui'));

ALTER TABLE "意见反馈" ADD COLUMN IF NOT EXISTS "回复已读时间" TIMESTAMPTZ;

ALTER TABLE "通知" ADD COLUMN IF NOT EXISTS "关联反馈ID" UUID;
ALTER TABLE "通知" DROP CONSTRAINT IF EXISTS "通知_关联反馈ID_外键";
ALTER TABLE "通知" ADD CONSTRAINT "通知_关联反馈ID_外键"
  FOREIGN KEY ("关联反馈ID") REFERENCES "意见反馈"("ID") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "通知_关联反馈ID_idx"
  ON "通知" ("关联反馈ID")
  WHERE "关联反馈ID" IS NOT NULL;

COMMENT ON COLUMN "意见反馈"."状态" IS 'xinJian 新建、chuLiZhong 处理中、yiJieJue 已解决、yiJuJue 未采纳、yiCheHui 用户撤回';
COMMENT ON COLUMN "意见反馈"."回复已读时间" IS '用户读完管理员回复的时间；为空表示未读（没有关联通知时用于兜底）';
COMMENT ON COLUMN "通知"."关联反馈ID" IS '这条通知对应的意见反馈；管理员回复反馈时填写，用户端据此关联回复与已读状态';
