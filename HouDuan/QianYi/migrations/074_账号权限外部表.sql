CREATE FOREIGN TABLE IF NOT EXISTS "账号权限" (
  "用户ID" UUID NOT NULL,
  "产品" VARCHAR(16) NOT NULL,
  "角色" VARCHAR(16) NOT NULL,
  "授予人ID" UUID,
  "授予时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
) SERVER "账号库服务器" OPTIONS (schema_name 'public', table_name '账号权限');

COMMENT ON FOREIGN TABLE "账号权限" IS '账号库 RanShaoZhiYun."账号权限" 的 postgres_fdw 映射：一行 = 某账号在某产品里的角色，三站管理身份唯一真源';

CREATE OR REPLACE VIEW "用户完整资料" AS
SELECT u."ID", u."手机号", u."用户名", u."密码哈希", u."昵称", u."性别", u."图片授权", u."头像",
       u."生日", u."签名", u."管理员", u."测试", u."创建时间", u."更新时间",
       u."签名可见性", u."签名白名单", u."运营", u."审核员", u."公开编号", u."时区",
       z."目标性别", z."默认性别", z."性格选择", z."人设标签", z."渣男渣女变体", z."活跃角色ID",
       p."角色"
  FROM "用户" u
  LEFT JOIN "用户恋爱资料" z ON z."用户ID" = u."ID"
  LEFT JOIN "账号权限" p ON p."用户ID" = u."ID" AND p."产品" = '恋爱吧';
