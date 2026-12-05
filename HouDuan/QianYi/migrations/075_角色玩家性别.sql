ALTER TABLE "角色" ADD COLUMN IF NOT EXISTS "玩家性别" VARCHAR(10);

COMMENT ON COLUMN "角色"."玩家性别" IS '本局玩家自选性别（nan/nv）；账户默认性别只在账号设置里改，局内选择只写这一列';

DO $q$
BEGIN
    IF to_regclass('public."挑战对局"') IS NULL THEN
        RAISE NOTICE '075：本库尚无 挑战对局 表，跳过存量回填';
        RETURN;
    END IF;
    EXECUTE 'UPDATE "角色" AS j
                SET "玩家性别" = d."玩家性别"
               FROM "挑战对局" AS d
              WHERE d."角色ID" = j."ID"
                AND j."玩家性别" IS NULL
                AND d."玩家性别" IS NOT NULL';
    RAISE NOTICE '075：已按挑战对局回填存量角色玩家性别';
END;
$q$;

CREATE OR REPLACE FUNCTION hanShu_guiYiJiaoSeXingBie()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW."性别" := hanShu_xingBieErZhi(NEW."性别");
    IF NEW."玩家性别" IS NOT NULL THEN
        NEW."玩家性别" := hanShu_xingBieErZhi(NEW."玩家性别");
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_角色_归一性别 ON "角色";
CREATE TRIGGER trg_角色_归一性别
BEFORE INSERT OR UPDATE OF "性别", "玩家性别" ON "角色"
FOR EACH ROW
EXECUTE FUNCTION hanShu_guiYiJiaoSeXingBie();

ALTER TABLE "角色" DROP CONSTRAINT IF EXISTS "ck_角色_玩家性别";
ALTER TABLE "角色" ADD CONSTRAINT "ck_角色_玩家性别"
  CHECK ("玩家性别" IS NULL OR "玩家性别" IN ('nan', 'nv'));
