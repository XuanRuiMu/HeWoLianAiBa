CREATE TABLE IF NOT EXISTS "意见反馈" (
  "ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "用户ID" UUID NOT NULL REFERENCES "用户"("ID") ON DELETE CASCADE,
  "页面标识" TEXT NOT NULL DEFAULT '',
  "分类" TEXT NOT NULL,
  "满意度" INTEGER,
  "正文" TEXT NOT NULL,
  "标签" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "消息引用" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "表情包引用" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "设备信息" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "状态" TEXT NOT NULL DEFAULT 'xinJian',
  "管理备注" TEXT,
  "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE "意见反馈" DROP CONSTRAINT IF EXISTS "意见反馈_满意度范围";
ALTER TABLE "意见反馈" ADD CONSTRAINT "意见反馈_满意度范围"
  CHECK ("满意度" IS NULL OR ("满意度" >= 1 AND "满意度" <= 5));

ALTER TABLE "意见反馈" DROP CONSTRAINT IF EXISTS "意见反馈_状态枚举";
ALTER TABLE "意见反馈" ADD CONSTRAINT "意见反馈_状态枚举"
  CHECK ("状态" IN ('xinJian', 'chuLiZhong', 'yiJieJue', 'yiJuJue'));

ALTER TABLE "意见反馈" DROP CONSTRAINT IF EXISTS "意见反馈_正文不空";
ALTER TABLE "意见反馈" ADD CONSTRAINT "意见反馈_正文不空"
  CHECK (char_length("正文") > 0);

ALTER TABLE "意见反馈" DROP CONSTRAINT IF EXISTS "意见反馈_标签是数组";
ALTER TABLE "意见反馈" ADD CONSTRAINT "意见反馈_标签是数组"
  CHECK (jsonb_typeof("标签") = 'array');

ALTER TABLE "意见反馈" DROP CONSTRAINT IF EXISTS "意见反馈_消息引用是数组";
ALTER TABLE "意见反馈" ADD CONSTRAINT "意见反馈_消息引用是数组"
  CHECK (jsonb_typeof("消息引用") = 'array');

ALTER TABLE "意见反馈" DROP CONSTRAINT IF EXISTS "意见反馈_表情包引用是数组";
ALTER TABLE "意见反馈" ADD CONSTRAINT "意见反馈_表情包引用是数组"
  CHECK (jsonb_typeof("表情包引用") = 'array');

ALTER TABLE "意见反馈" DROP CONSTRAINT IF EXISTS "意见反馈_设备信息是对象";
ALTER TABLE "意见反馈" ADD CONSTRAINT "意见反馈_设备信息是对象"
  CHECK (jsonb_typeof("设备信息") = 'object');

CREATE INDEX IF NOT EXISTS "意见反馈_用户_创建_idx"
  ON "意见反馈" ("用户ID", "创建时间" DESC);

CREATE INDEX IF NOT EXISTS "意见反馈_状态_创建_idx"
  ON "意见反馈" ("状态", "创建时间" DESC);

CREATE INDEX IF NOT EXISTS "意见反馈_分类_创建_idx"
  ON "意见反馈" ("分类", "创建时间" DESC);

COMMENT ON TABLE "意见反馈" IS '玩家意见反馈台账：正文、分类、满意度、消息与表情包快照、设备信息、处理状态与管理备注';
COMMENT ON COLUMN "意见反馈"."页面标识" IS '提交时所在的路由名，用于区分聊天页与通用页的分类校验';
COMMENT ON COLUMN "意见反馈"."消息引用" IS '用户随反馈附上的聊天消息快照数组';
COMMENT ON COLUMN "意见反馈"."表情包引用" IS '用户随反馈附上的表情包快照数组';
COMMENT ON COLUMN "意见反馈"."状态" IS 'xinJian 新建、chuLiZhong 处理中、yiJieJue 已解决、yiJuJue 未采纳';
COMMENT ON COLUMN "意见反馈"."管理备注" IS '管理员回复，反馈者在「我的反馈」可见';
