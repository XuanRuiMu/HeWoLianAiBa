-- 084 群聊（R11，对标 QQ）
--
-- 1) "群"：9 位纯数字群号（唯一索引，内部 UUID 主键）、群名/头像/简介、群主、四档加群方式
--    （yunXuRenHe 允许任何人 / yanZhengXiaoXi 需要验证消息（管理员审批）/ wenTiYanZheng 需要回答问题 /
--    buYunXu 不允许任何人）、验证问题与答案、允许成员邀请好友（默认开）、可被搜索、全员禁言、
--    禁止成员改群昵称、成员上限（默认 200）、解散时间。
-- 2) "群成员"：真人（成员类型='用户'）与 AI 角色（成员类型='角色'）混合；角色（群主/管理员/成员）、
--    群昵称、加入方式、邀请人、禁言至、最后已读序号、置顶、免打扰、状态（在群/已退群/被移出）。
-- 3) "群消息"：序号 BIGSERIAL 做游标与未读；发送者类型 用户/角色/系统；复用好友消息五类 + xiTong；
--    内容块/引用/撤回/撤回者/提及用户IDs/提及角色IDs/提及全体。
-- 4) "群公告" + "群公告确认"：纯文本 ≤500（应用层）、置顶仅一条、发送给新成员仅一条、需确认收到并统计。
-- 5) "群加入申请"：验证消息/问题验证转审批；AI 被邀请且群需审核时也走此表（申请类型='角色'，记录角色ID与邀请人）。
-- 6) "群黑名单"：群级拉黑（移出时勾选），被拉黑者不能申请加群，但可被群主/管理员邀请。
-- 7) "群AI设置"：群主对每个 AI 单独设「可主动发言」（默认 FALSE 仅 @ 回复）。
-- 8) "群AI调用计数"：每群每日 AI 调用上限（默认 100）持久化计数。
-- 9) "群面对面口令"：4–6 位数字口令，3 分钟有效（Redis TTL 为主，本表兜底）。
-- 10) "通知偏好" 对象类型 CHECK 放开 'qun'，供群通知三态（跟随默认/强制开/强制关）使用。
--
-- 幂等：CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS / DO 块先查后改，重复执行空操作。
-- 无 DOWN：撤销只能人工 DROP TABLE / 恢复 CHECK（会丢群聊数据）。

CREATE TABLE IF NOT EXISTS "群" (
    "ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "群号" VARCHAR(12) NOT NULL,
    "名称" VARCHAR(50) NOT NULL,
    "头像" TEXT,
    "简介" VARCHAR(200) NOT NULL DEFAULT '',
    "群主ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "加群方式" VARCHAR(20) NOT NULL DEFAULT 'yanZhengXiaoXi',
    "验证问题" VARCHAR(100) NOT NULL DEFAULT '',
    "验证答案" VARCHAR(100) NOT NULL DEFAULT '',
    "允许成员邀请" BOOLEAN NOT NULL DEFAULT TRUE,
    "可被搜索" BOOLEAN NOT NULL DEFAULT TRUE,
    "全员禁言" BOOLEAN NOT NULL DEFAULT FALSE,
    "禁止成员改群昵称" BOOLEAN NOT NULL DEFAULT FALSE,
    "成员上限" INTEGER NOT NULL DEFAULT 200,
    "解散时间" TIMESTAMPTZ,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "群_加群方式合法" CHECK ("加群方式" IN ('yunXuRenHe', 'yanZhengXiaoXi', 'wenTiYanZheng', 'buYunXu')),
    CONSTRAINT "群_成员上限范围" CHECK ("成员上限" >= 2 AND "成员上限" <= 500)
);

CREATE UNIQUE INDEX IF NOT EXISTS "uk_群_群号" ON "群" ("群号");
CREATE INDEX IF NOT EXISTS "idx_群_群主" ON "群" ("群主ID");

CREATE TABLE IF NOT EXISTS "群成员" (
    "ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "群ID" UUID NOT NULL REFERENCES "群"("ID") ON DELETE CASCADE,
    "成员类型" VARCHAR(10) NOT NULL,
    "用户ID" UUID REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "角色ID" UUID REFERENCES "角色"("ID") ON DELETE CASCADE,
    "角色归属用户ID" UUID REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "角色" VARCHAR(10) NOT NULL DEFAULT '成员',
    "群昵称" VARCHAR(50) NOT NULL DEFAULT '',
    "加入方式" VARCHAR(20) NOT NULL DEFAULT '邀请',
    "邀请人ID" UUID REFERENCES "用户编号"("ID") ON DELETE SET NULL,
    "禁言至" TIMESTAMPTZ,
    "最后已读序号" BIGINT NOT NULL DEFAULT 0,
    "置顶" BOOLEAN NOT NULL DEFAULT FALSE,
    "免打扰" BOOLEAN NOT NULL DEFAULT FALSE,
    "状态" VARCHAR(10) NOT NULL DEFAULT '在群',
    "加入时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "离开时间" TIMESTAMPTZ,
    CONSTRAINT "群成员_成员类型合法" CHECK ("成员类型" IN ('用户', '角色')),
    CONSTRAINT "群成员_角色合法" CHECK ("角色" IN ('群主', '管理员', '成员')),
    CONSTRAINT "群成员_加入方式合法" CHECK ("加入方式" IN ('创建', '邀请', '搜索', '链接', '二维码', '面对面')),
    CONSTRAINT "群成员_状态合法" CHECK ("状态" IN ('在群', '已退群', '被移出')),
    CONSTRAINT "群成员_身份唯一" CHECK (
        ("成员类型" = '用户' AND "用户ID" IS NOT NULL AND "角色ID" IS NULL) OR
        ("成员类型" = '角色' AND "角色ID" IS NOT NULL AND "用户ID" IS NULL AND "角色归属用户ID" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS "uk_群成员_在群_用户"
    ON "群成员" ("群ID", "用户ID") WHERE "状态" = '在群' AND "成员类型" = '用户';
CREATE UNIQUE INDEX IF NOT EXISTS "uk_群成员_在群_角色"
    ON "群成员" ("群ID", "角色ID") WHERE "状态" = '在群' AND "成员类型" = '角色';
CREATE INDEX IF NOT EXISTS "idx_群成员_用户" ON "群成员" ("用户ID") WHERE "状态" = '在群';
CREATE INDEX IF NOT EXISTS "idx_群成员_群" ON "群成员" ("群ID") WHERE "状态" = '在群';
CREATE INDEX IF NOT EXISTS "idx_群成员_角色" ON "群成员" ("角色ID") WHERE "状态" = '在群';

CREATE TABLE IF NOT EXISTS "群消息" (
    "ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "序号" BIGSERIAL NOT NULL UNIQUE,
    "群ID" UUID NOT NULL REFERENCES "群"("ID") ON DELETE CASCADE,
    "发送者类型" VARCHAR(10) NOT NULL,
    "发送者用户ID" UUID REFERENCES "用户编号"("ID") ON DELETE SET NULL,
    "发送者角色ID" UUID REFERENCES "角色"("ID") ON DELETE SET NULL,
    "内容" TEXT NOT NULL DEFAULT '',
    "类型" VARCHAR(20) NOT NULL DEFAULT 'wenben',
    "媒体ID" UUID REFERENCES "媒体文件"("ID") ON DELETE SET NULL,
    "撤回" BOOLEAN NOT NULL DEFAULT FALSE,
    "撤回者ID" UUID REFERENCES "用户编号"("ID") ON DELETE SET NULL,
    "撤回时间" TIMESTAMPTZ,
    "内容块" JSONB,
    "被引用消息ID" UUID REFERENCES "群消息"("ID") ON DELETE SET NULL,
    "提及用户IDs" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
    "提及角色IDs" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
    "提及全体" BOOLEAN NOT NULL DEFAULT FALSE,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "群消息_发送者类型合法" CHECK ("发送者类型" IN ('用户', '角色', '系统')),
    CONSTRAINT "群消息_类型合法" CHECK ("类型" IN ('wenben', 'tuPian', 'yuYin', 'wenJian', 'biaoQingBao', 'xiTong')),
    CONSTRAINT "群消息_不得自引用" CHECK ("ID" <> "被引用消息ID")
);

CREATE INDEX IF NOT EXISTS "idx_群消息_群序号" ON "群消息" ("群ID", "序号" DESC);
CREATE INDEX IF NOT EXISTS "idx_群消息_被引用" ON "群消息" ("被引用消息ID");
CREATE INDEX IF NOT EXISTS "idx_群消息_媒体" ON "群消息" ("媒体ID");
CREATE INDEX IF NOT EXISTS "idx_群消息_提及用户" ON "群消息" USING GIN ("提及用户IDs");
CREATE INDEX IF NOT EXISTS "idx_群消息_提及角色" ON "群消息" USING GIN ("提及角色IDs");

CREATE TABLE IF NOT EXISTS "群公告" (
    "ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "群ID" UUID NOT NULL REFERENCES "群"("ID") ON DELETE CASCADE,
    "发布者ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "内容" TEXT NOT NULL,
    "置顶" BOOLEAN NOT NULL DEFAULT FALSE,
    "需确认" BOOLEAN NOT NULL DEFAULT FALSE,
    "发送给新成员" BOOLEAN NOT NULL DEFAULT FALSE,
    "删除时间" TIMESTAMPTZ,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS "uk_群公告_置顶" ON "群公告" ("群ID")
    WHERE "置顶" = TRUE AND "删除时间" IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "uk_群公告_新成员" ON "群公告" ("群ID")
    WHERE "发送给新成员" = TRUE AND "删除时间" IS NULL;
CREATE INDEX IF NOT EXISTS "idx_群公告_群" ON "群公告" ("群ID", "创建时间" DESC);

CREATE TABLE IF NOT EXISTS "群公告确认" (
    "公告ID" UUID NOT NULL REFERENCES "群公告"("ID") ON DELETE CASCADE,
    "用户ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "确认时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "群公告确认_pkey" PRIMARY KEY ("公告ID", "用户ID")
);

CREATE TABLE IF NOT EXISTS "群加入申请" (
    "ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "群ID" UUID NOT NULL REFERENCES "群"("ID") ON DELETE CASCADE,
    "申请者ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "申请类型" VARCHAR(10) NOT NULL DEFAULT '用户',
    "角色ID" UUID REFERENCES "角色"("ID") ON DELETE CASCADE,
    "邀请人ID" UUID REFERENCES "用户编号"("ID") ON DELETE SET NULL,
    "验证消息" VARCHAR(100) NOT NULL DEFAULT '',
    "问题答案" VARCHAR(100) NOT NULL DEFAULT '',
    "答错次数" INTEGER NOT NULL DEFAULT 0,
    "状态" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "处理人ID" UUID REFERENCES "用户编号"("ID") ON DELETE SET NULL,
    "处理时间" TIMESTAMPTZ,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "群加入申请_申请类型合法" CHECK ("申请类型" IN ('用户', '角色')),
    CONSTRAINT "群加入申请_状态合法" CHECK ("状态" IN ('pending', 'accepted', 'rejected')),
    CONSTRAINT "群加入申请_角色身份" CHECK (
        ("申请类型" = '用户' AND "角色ID" IS NULL) OR
        ("申请类型" = '角色' AND "角色ID" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS "uk_群申请_待处理_用户" ON "群加入申请" ("群ID", "申请者ID")
    WHERE "状态" = 'pending' AND "申请类型" = '用户';
CREATE UNIQUE INDEX IF NOT EXISTS "uk_群申请_待处理_角色" ON "群加入申请" ("群ID", "角色ID")
    WHERE "状态" = 'pending' AND "申请类型" = '角色';
CREATE INDEX IF NOT EXISTS "idx_群申请_群状态" ON "群加入申请" ("群ID", "状态");

CREATE TABLE IF NOT EXISTS "群黑名单" (
    "群ID" UUID NOT NULL REFERENCES "群"("ID") ON DELETE CASCADE,
    "用户ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "操作者ID" UUID REFERENCES "用户编号"("ID") ON DELETE SET NULL,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "群黑名单_pkey" PRIMARY KEY ("群ID", "用户ID")
);

CREATE TABLE IF NOT EXISTS "群AI设置" (
    "群ID" UUID NOT NULL REFERENCES "群"("ID") ON DELETE CASCADE,
    "角色ID" UUID NOT NULL REFERENCES "角色"("ID") ON DELETE CASCADE,
    "主动发言" BOOLEAN NOT NULL DEFAULT FALSE,
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "群AI设置_pkey" PRIMARY KEY ("群ID", "角色ID")
);

CREATE TABLE IF NOT EXISTS "群AI调用计数" (
    "群ID" UUID NOT NULL REFERENCES "群"("ID") ON DELETE CASCADE,
    "日期" DATE NOT NULL,
    "调用次数" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "群AI调用计数_pkey" PRIMARY KEY ("群ID", "日期")
);

CREATE TABLE IF NOT EXISTS "群面对面口令" (
    "口令" VARCHAR(8) PRIMARY KEY,
    "群ID" UUID NOT NULL REFERENCES "群"("ID") ON DELETE CASCADE,
    "创建者ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "过期时间" TIMESTAMPTZ NOT NULL,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_群面对面口令_群" ON "群面对面口令" ("群ID");

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = '"通知偏好"'::regclass AND conname = '通知偏好_对象类型合法'
  ) THEN
    ALTER TABLE "通知偏好" DROP CONSTRAINT "通知偏好_对象类型合法";
  END IF;
  ALTER TABLE "通知偏好" ADD CONSTRAINT "通知偏好_对象类型合法" CHECK ("对象类型" IN ('ai', 'haoYou', 'qun'));
END $$;

COMMENT ON TABLE "群" IS '群聊：9 位纯数字群号、四档加群方式、允许成员邀请/可被搜索/全员禁言/禁止改群昵称开关';
COMMENT ON TABLE "群成员" IS '群成员：真人与 AI 角色混合，含角色、群昵称、禁言至、最后已读序号、置顶、免打扰';
COMMENT ON TABLE "群消息" IS '群消息：文本/图片/语音/文件/表情包/系统消息，含 @ 提及、引用、撤回与撤回者';
COMMENT ON TABLE "群公告" IS '群公告：置顶仅一条、发送给新成员仅一条、需确认收到';
COMMENT ON TABLE "群公告确认" IS '群公告确认收到记录';
COMMENT ON TABLE "群加入申请" IS '加群申请：验证消息/问题验证；AI 被邀请且群需审核时也走此表';
COMMENT ON TABLE "群黑名单" IS '群黑名单：被拉黑者不能申请加群，但可被群主/管理员邀请';
COMMENT ON TABLE "群AI设置" IS '群 AI 设置：群主对每个 AI 单独设可主动发言（默认仅 @ 回复）';
COMMENT ON TABLE "群AI调用计数" IS '群 AI 每日调用计数（每群每日上限默认 100）';
COMMENT ON TABLE "群面对面口令" IS '面对面建群口令：4–6 位数字，3 分钟有效';
