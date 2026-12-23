-- 081 社交验证与黑名单（R12）
--
-- 1) "社交隐私设置"：每用户一行，独立于账号库 "账号公开设置"（后者是账号库外部表，不能在此加列）。
--    "可被搜索" 默认 TRUE；"加好友方式" 三选一：wu_xu_yan_zheng 无需验证直接通过 /
--    yan_zheng_xiao_xi 验证消息（默认）/ wen_ti_yan_zheng 问题验证；"验证问题" 与 "验证答案" 各 ≤50 字（应用层校验）。
-- 2) "黑名单"：拉黑者→被拉黑者 复合主键，双向唯一关系由应用层事务维护：
--    拉黑时同事务解除好友关系（好友申请 accepted/pending 改 rejected）并拒收消息/申请，搜索双向过滤。
-- 3) "好友申请验证"：与 "好友申请" 一对一（不改既有表结构，避免仅补迁移列登记门禁）：
--    "验证消息" ≤50 字；"验证状态" wu 无 / dai_yan_zheng 问题验证答错 1 次待重试 /
--    dai_ren_gong 答错 2 次转人工 / zi_dong_tong_guo 自动通过；"答错次数" 记录问题验证失败次数。
-- 4) "举报记录"：记录举报者/被举报者/原因分类/补充说明/关联对象/处理状态，配合既有审计日志走管理员处理链路。
--
-- 外键指向项目库本地 "用户编号"（069/077 口径），注销账号级联清空；"好友申请" 是账号库 FDW 外部表，
-- 无法建跨库外键，"好友申请验证" 以 "申请ID" 为主键由应用层随申请写入与清理。
-- 幂等：全部 CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS，重复执行空操作。
-- 无 DOWN：与 032/033/035/037/038/076/079 同族，撤销只能人工 DROP TABLE（会丢社交验证与黑名单状态）。

CREATE TABLE IF NOT EXISTS "社交隐私设置" (
    "用户ID" UUID PRIMARY KEY REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "可被搜索" BOOLEAN NOT NULL DEFAULT TRUE,
    "加好友方式" VARCHAR(20) NOT NULL DEFAULT 'yan_zheng_xiao_xi',
    "验证问题" VARCHAR(100) NOT NULL DEFAULT '',
    "验证答案" VARCHAR(100) NOT NULL DEFAULT '',
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "社交隐私设置_加好友方式合法" CHECK ("加好友方式" IN ('wu_xu_yan_zheng', 'yan_zheng_xiao_xi', 'wen_ti_yan_zheng'))
);

CREATE TABLE IF NOT EXISTS "黑名单" (
    "用户ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "被拉黑者ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "黑名单_pkey" PRIMARY KEY ("用户ID", "被拉黑者ID"),
    CONSTRAINT "黑名单_不得拉黑自己" CHECK ("用户ID" <> "被拉黑者ID")
);

CREATE INDEX IF NOT EXISTS "idx_黑名单_被拉黑者" ON "黑名单" ("被拉黑者ID");

CREATE TABLE IF NOT EXISTS "好友申请验证" (
    "申请ID" UUID PRIMARY KEY,
    "验证消息" VARCHAR(50) NOT NULL DEFAULT '',
    "验证方式" VARCHAR(20) NOT NULL DEFAULT 'yan_zheng_xiao_xi',
    "验证状态" VARCHAR(20) NOT NULL DEFAULT 'wu',
    "答错次数" INTEGER NOT NULL DEFAULT 0,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "好友申请验证_验证方式合法" CHECK ("验证方式" IN ('wu_xu_yan_zheng', 'yan_zheng_xiao_xi', 'wen_ti_yan_zheng')),
    CONSTRAINT "好友申请验证_验证状态合法" CHECK ("验证状态" IN ('wu', 'dai_yan_zheng', 'dai_ren_gong', 'zi_dong_tong_guo')),
    CONSTRAINT "好友申请验证_答错次数范围" CHECK ("答错次数" >= 0)
);

CREATE TABLE IF NOT EXISTS "举报记录" (
    "ID" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "举报者ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "被举报者ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "原因分类" VARCHAR(30) NOT NULL,
    "补充说明" VARCHAR(500) NOT NULL DEFAULT '',
    "关联类型" VARCHAR(20) NOT NULL DEFAULT '',
    "关联ID" VARCHAR(64) NOT NULL DEFAULT '',
    "状态" VARCHAR(20) NOT NULL DEFAULT 'dai_chu_li',
    "处理备注" TEXT NOT NULL DEFAULT '',
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "举报记录_不得举报自己" CHECK ("举报者ID" <> "被举报者ID"),
    CONSTRAINT "举报记录_原因合法" CHECK ("原因分类" IN ('zha_pian', 'yan_han', 'se_qing', 'guang_gao', 'wei_xian', 'qi_ta')),
    CONSTRAINT "举报记录_状态合法" CHECK ("状态" IN ('dai_chu_li', 'chu_li_zhong', 'yi_chu_li', 'yi_bo_hui'))
);

CREATE INDEX IF NOT EXISTS "idx_举报记录_被举报者" ON "举报记录" ("被举报者ID", "创建时间" DESC);
CREATE INDEX IF NOT EXISTS "idx_举报记录_状态" ON "举报记录" ("状态", "创建时间" DESC);
CREATE INDEX IF NOT EXISTS "idx_举报记录_举报者" ON "举报记录" ("举报者ID", "创建时间" DESC);

COMMENT ON TABLE "社交隐私设置" IS '社交隐私：可被搜索开关、默认加好友方式（无需验证/验证消息/问题验证）、问题验证的题目与答案';
COMMENT ON TABLE "黑名单" IS '拉黑关系：拉黑=解除好友+拒收消息申请+搜索双向过滤，可移除恢复';
COMMENT ON TABLE "好友申请验证" IS '好友申请验证扩展：验证消息、验证方式、验证状态与问题验证答错次数';
COMMENT ON TABLE "举报记录" IS '用户举报台账：举报原因/对象/补充说明/处理状态，供管理员处理链路读取';
