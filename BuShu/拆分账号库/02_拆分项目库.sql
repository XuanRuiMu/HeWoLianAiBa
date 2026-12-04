\set ON_ERROR_STOP on
SET client_encoding = 'UTF8';

\getenv 账号库密码 PG_FDW_PASSWORD

BEGIN;

DO $$
BEGIN
  IF to_regclass('public."用户编号"') IS NULL THEN
    RAISE EXCEPTION '069_账号数据分流 尚未应用：请先跑迁移链再执行拆分脚本';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public' AND table_name = '用户设置' AND column_name = '公开账号') = false
     AND to_regclass('public."账号公开设置"') IS NULL THEN
    RAISE EXCEPTION '账号公开设置 既不在本地表也不在外部表：请检查账号库映射';
  END IF;
END $$;

ALTER TABLE "用户设置" DROP COLUMN IF EXISTS "公开账号";
ALTER TABLE "用户设置" DROP COLUMN IF EXISTS "公开手机号";
ALTER TABLE "用户设置" DROP COLUMN IF EXISTS "公开邮箱";
ALTER TABLE "用户设置" DROP COLUMN IF EXISTS "绑定邮箱";

DROP VIEW IF EXISTS "用户完整资料";
DROP VIEW IF EXISTS "用户设置完整";
DROP TABLE IF EXISTS "协议留痕";
DROP TABLE IF EXISTS "账号封禁";
DROP TABLE IF EXISTS "好友申请";
DROP TABLE IF EXISTS "用户";

DROP SERVER IF EXISTS "账号库服务器" CASCADE;
CREATE EXTENSION IF NOT EXISTS postgres_fdw;

CREATE SERVER "账号库服务器" FOREIGN DATA WRAPPER postgres_fdw
  OPTIONS (host :'账号库地址', port :'账号库端口', dbname :'账号库名', fetch_size '200');

CREATE USER MAPPING FOR PUBLIC SERVER "账号库服务器"
  OPTIONS (user :'账号库用户', password :'账号库密码');

IMPORT FOREIGN SCHEMA public
  LIMIT TO ("用户","账号公开设置","好友申请","账号封禁","协议留痕","账号权限")
  FROM SERVER "账号库服务器" INTO public
  OPTIONS (import_default 'true');

CREATE OR REPLACE VIEW "用户完整资料" AS
SELECT u."ID", u."手机号", u."用户名", u."密码哈希", u."昵称", u."性别", u."图片授权", u."头像",
       u."生日", u."签名", u."管理员", u."测试", u."创建时间", u."更新时间",
       u."签名可见性", u."签名白名单", u."运营", u."审核员", u."公开编号", u."时区",
       z."目标性别", z."默认性别", z."性格选择", z."人设标签", z."渣男渣女变体", z."活跃角色ID"
  FROM "用户" u
  LEFT JOIN "用户恋爱资料" z ON z."用户ID" = u."ID";

CREATE OR REPLACE VIEW "用户设置完整" AS
SELECT s."用户ID", s."聊天背景", s."气泡自己", s."气泡AI", s."清空排位时间",
       s."创建时间", s."更新时间", s."聊天背景浅色", s."聊天背景深色",
       s."外观自定义", s."气泡已显式设置",
       a."公开账号", a."公开手机号", a."公开邮箱", a."绑定邮箱"
  FROM "用户设置" s
  LEFT JOIN "账号公开设置" a ON a."用户ID" = s."用户ID";

COMMIT;
