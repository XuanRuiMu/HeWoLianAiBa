-- 077 注销级联外键：让注销时按用户清账由数据库兜底，避免无外键表留下残余行。
-- 承诺兑现、主动关怀排期的 用户ID 与 用户编号(ID) 同为 uuid，直接加 ON DELETE CASCADE 外键；
-- 角色日程、好感度增量统计 的 角色ID 是 VARCHAR 存 uuid 文本，与 角色(ID) uuid 类型不兼容（PostgreSQL 拒绝跨类型外键），
-- 按项目既有口径保持列类型不变，改用 AFTER DELETE 触发器实现级联删除。
-- 幂等：先清孤儿，约束与触发器均先查存在性/先 DROP，重复执行不报错。
-- 注意：首段 4 条 DELETE 在事务里真实删除孤儿行，生产执行会删数据。部署前必须先 pg_dump 三库并确认备份文件存在，
-- 不要在生产直接验证迁移可重复执行；台账 checksum 变化会导致迁移器重放本文件。

BEGIN;

DELETE FROM "承诺兑现" c
 WHERE c."用户ID" IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM "用户编号" u WHERE u."ID" = c."用户ID");

DELETE FROM "主动关怀排期" p
 WHERE p."用户ID" IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM "用户编号" u WHERE u."ID" = p."用户ID");

DELETE FROM "角色日程" d
 WHERE NOT EXISTS (SELECT 1 FROM "角色" r WHERE r."ID"::text = d."角色ID");

DELETE FROM "好感度增量统计" s
 WHERE s."角色ID" IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM "角色" r WHERE r."ID"::text = s."角色ID");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = '承诺兑现_用户ID_fkey' AND conrelid = '"承诺兑现"'::regclass
  ) THEN
    ALTER TABLE "承诺兑现"
      ADD CONSTRAINT "承诺兑现_用户ID_fkey"
      FOREIGN KEY ("用户ID") REFERENCES "用户编号"("ID") ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = '主动关怀排期_用户ID_fkey' AND conrelid = '"主动关怀排期"'::regclass
  ) THEN
    ALTER TABLE "主动关怀排期"
      ADD CONSTRAINT "主动关怀排期_用户ID_fkey"
      FOREIGN KEY ("用户ID") REFERENCES "用户编号"("ID") ON DELETE CASCADE;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION "级联删除角色日程"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM "角色日程" WHERE "角色ID" = OLD."ID"::text;
  RETURN OLD;
END $$;

CREATE OR REPLACE FUNCTION "级联删除好感度增量统计"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM "好感度增量统计" WHERE "角色ID" = OLD."ID"::text;
  RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS "角色_级联删除日程" ON "角色";
CREATE TRIGGER "角色_级联删除日程"
  AFTER DELETE ON "角色"
  FOR EACH ROW EXECUTE FUNCTION "级联删除角色日程"();

DROP TRIGGER IF EXISTS "角色_级联删除好感度增量" ON "角色";
CREATE TRIGGER "角色_级联删除好感度增量"
  AFTER DELETE ON "角色"
  FOR EACH ROW EXECUTE FUNCTION "级联删除好感度增量统计"();

COMMIT;
