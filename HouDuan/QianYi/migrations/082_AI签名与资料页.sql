-- 082 AI签名与资料页（R7）
--
-- 新建 "AI资料卡"：每个 AI 角色一行，保存创建角色时随画像生成的签名与公开开关。
-- 签名由人设（MBTI/性格/名字）决定有无、内容与是否隐藏，用户不可设置对方签名；
-- 公开开关只影响其他用户查看 AI 资料页时是否返回签名内容，本人始终可见。
-- 不改既有 "角色" 表结构，避免仅补迁移列登记门禁；外键指向 "角色"("ID")，角色删除级联清空。
-- 幂等：CREATE TABLE IF NOT EXISTS，重复执行空操作。
-- 无 DOWN：撤销只能人工 DROP TABLE（会丢 AI 签名与公开开关）。

CREATE TABLE IF NOT EXISTS "AI资料卡" (
    "角色ID" UUID PRIMARY KEY REFERENCES "角色"("ID") ON DELETE CASCADE,
    "签名" VARCHAR(100),
    "签名公开" BOOLEAN NOT NULL DEFAULT TRUE,
    "创建时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
