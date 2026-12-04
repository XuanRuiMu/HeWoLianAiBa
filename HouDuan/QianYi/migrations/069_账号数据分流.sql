-- 069 账号数据分流：项目专属的用户列与账号列分开存放，并把项目外键改指向用户编号镜像表
--
-- 背景：账号数据统一到 RanShaoZhiYun 库，项目专属数据留在 HeWoLianAiBa 库（GTA6 另有自己的库）。
-- 跨库外键在 PostgreSQL 不支持，因此每个项目库各放一张只含 ID 的 "用户编号" 镜像表，
-- 项目侧全部外键改指向它：删除镜像行即可级联清空该项目库的全部关联行。
--
-- 本迁移只做「项目库内的结构收敛」，不动账号表、不建库、不搬数据：
--   1) 建 "用户编号"，从 "用户" 回填；
--   2) 建 "用户恋爱资料"，从 "用户" 回填 6 个项目专属列；
--   3) 把指向 "用户" 的外键全部改指 "用户编号"（保留原 ON DELETE 动作）；
--   4) 建 "用户完整资料" 视图（用户列 + 用户恋爱资料列）。此前读 "用户" 的查询改走它，链内跑完即可用。
--      注意："用户设置完整" 不在本迁移内建，它要 join 账号库的 "账号公开设置"，那表归 账号库建表.sql 管，
--      拆分前后位置不同，只能由 拆分项目库.sql 在映射建好之后再建。只跑迁移链的环境里
--      "用户设置完整" 会缺失，启动结构自检会直接拒绝启动并指出该视图，不会带病对外服务。
-- 破坏性动作（建账号库、搬数据、删本地账号表、建 FDW 映射）在链外的
--   ShuJuKu/拆分账号库/执行.sh 里，由放行脚本执行并写台账。
--
-- 顺序：000_baseline → 001…068 → 069 → 链外拆分脚本。全新库与存量库同样适用。
-- 幂等：重复执行不报错、不重复回填、不重复改指。
-- 死列登记：pending/038_删除用户性别死列.sql 若放行，目标库改为 RanShaoZhiYun；
--   "性别" 与 "图片授权" 本次按现状原样保留，不做隐式 schema 变更。

BEGIN;

CREATE TABLE IF NOT EXISTS "用户编号" (
  "ID" uuid NOT NULL,
  CONSTRAINT "用户编号_pkey" PRIMARY KEY ("ID")
);

INSERT INTO "用户编号" ("ID")
SELECT "ID" FROM "用户"
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "用户恋爱资料" (
  "用户ID" uuid NOT NULL,
  "目标性别" character varying(10),
  "默认性别" character varying(10),
  "性格选择" character varying(50),
  "人设标签" character varying(50),
  "渣男渣女变体" boolean DEFAULT false,
  "活跃角色ID" uuid,
  CONSTRAINT "用户恋爱资料_pkey" PRIMARY KEY ("用户ID"),
  CONSTRAINT "用户恋爱资料_用户ID_fkey" FOREIGN KEY ("用户ID") REFERENCES "用户编号"("ID") ON DELETE CASCADE
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = '用户' AND column_name = '目标性别'
  ) THEN
    INSERT INTO "用户恋爱资料" ("用户ID","目标性别","默认性别","性格选择","人设标签","渣男渣女变体","活跃角色ID")
    SELECT "ID","目标性别","默认性别","性格选择","人设标签","渣男渣女变体","活跃角色ID" FROM "用户"
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

DO $$
DECLARE
  行 record;
  新定义 text;
BEGIN
  FOR 行 IN
    SELECT c.conrelid::regclass AS 子表, c.conname AS 约束名, pg_get_constraintdef(c.oid) AS 定义
      FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.confrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
     WHERE c.contype = 'f'
       AND t.relname = '用户'
       AND n.nspname = 'public'
  LOOP
    新定义 := regexp_replace(行.定义, 'REFERENCES\s+"用户"\s*\(\s*"ID"\s*\)', 'REFERENCES "用户编号"("ID")');
    IF 新定义 = 行.定义 THEN
      RAISE EXCEPTION '069 外键定义未匹配：% %', 行.子表, 行.约束名;
    END IF;
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', 行.子表, 行.约束名);
    EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s', 行.子表, 行.约束名, 新定义);
  END LOOP;
END $$;

CREATE OR REPLACE VIEW "用户完整资料" AS
SELECT u."ID", u."手机号", u."用户名", u."密码哈希", u."昵称", u."性别", u."图片授权", u."头像",
       u."生日", u."签名", u."管理员", u."测试", u."创建时间", u."更新时间",
       u."签名可见性", u."签名白名单", u."运营", u."审核员", u."公开编号", u."时区",
       z."目标性别", z."默认性别", z."性格选择", z."人设标签", z."渣男渣女变体", z."活跃角色ID"
  FROM "用户" u
  LEFT JOIN "用户恋爱资料" z ON z."用户ID" = u."ID";

COMMIT;
